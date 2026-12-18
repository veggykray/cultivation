// Pure game rules. No DOM, no database: everything here is deterministic from its inputs,
// so it can be unit-tested in Node and every player's device computes the same answer.
import { CONFIG, ROLES, ROLE_LEAN, SYNERGIES } from './config.js';

// ---------- seeded randomness ----------
export function hash(str) {
  let h1 = 0xdeadbeef ^ 0, h2 = 0x41c6ce57 ^ 0;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return 4294967296 * (2097151 & h2) + (h1 >>> 0);
}
export function rng(seed) {
  let a = typeof seed === 'number' ? seed >>> 0 : hash(String(seed)) >>> 0;
  const f = () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.int = (lo, hi) => lo + Math.floor(f() * (hi - lo + 1));
  f.pick = arr => arr[Math.floor(f() * arr.length)];
  f.normal = () => { let u = 0, v = 0; while (!u) u = f(); while (!v) v = f(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  return f;
}
export function roll(expr, r) {
  const m = /^(\d+)d(\d+)([+-]\d+)?$/.exec(expr);
  const n = +m[1], sides = +m[2], mod = +(m[3] || 0);
  const dice = Array.from({ length: n }, () => r.int(1, sides));
  return { expr, dice, total: dice.reduce((a, b) => a + b, 0) + mod };
}
export function sampleWithoutReplacement(arr, k, r) {
  const a = arr.slice(); const out = [];
  for (let i = 0; i < k && a.length; i++) out.push(a.splice(Math.floor(r() * a.length), 1)[0]);
  return out;
}

// ---------- time ----------
export const DAY = 86400000, WEEK = 7 * DAY;
export const worldDay = now => Math.floor((now - CONFIG.worldEpoch) / DAY);
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

// ---------- anomaly cycles & rarity ----------
// Launch variety: most sites start fresh; a few have "lain unclaimed" for longer, so rare sites are rare.
export function initialReadySince(anchorId) {
  const u = (hash('stagger:' + anchorId) % 10000) / 10000;
  const row = CONFIG.launchStagger.find(r => u < r[0]) || CONFIG.launchStagger.at(-1);
  const weeks = row[1] + (hash('stagger2:' + anchorId) % 1000) / 1000 * (row[2] - row[1]);
  return CONFIG.launchAt - Math.round(weeks * WEEK);
}
export function anomalyState(anchorId, doc, now) {
  const cycle = doc?.cycle ?? 0;
  const readySince = doc?.readySince ?? initialReadySince(anchorId);
  if (now < readySince) return { cycle, readySince, ready: false, cooldownLeft: readySince - now, tier: CONFIG.tiers[0], tierIndex: 0 };
  const weeks = (now - readySince) / WEEK;
  let ti = 0; CONFIG.tiers.forEach((t, i) => { if (weeks >= t.weeks) ti = i; });
  const next = CONFIG.tiers[ti + 1];
  return { cycle, readySince, ready: true, weeks, tier: CONFIG.tiers[ti], tierIndex: ti, nextTier: next, nextIn: next ? readySince + next.weeks * WEEK - now : null };
}
export const tierById = id => CONFIG.tiers.find(t => t.id === id) || CONFIG.tiers[0];

// ---------- geography ----------
export const dist = (a, b) => Math.hypot(a.E - b.E, a.N - b.N);
export function checkClaimPosition(pos, anchor, now) {
  if (!pos) return { ok: false, code: 'no_position', msg: 'No position yet. Allow location, or set a development position on the map.' };
  if (now - pos.at > 2 * 60 * 1000) return { ok: false, code: 'stale', msg: 'Your position is more than two minutes old. Refresh it and try again.' };
  if (pos.accuracy > CONFIG.maxAccuracyM) return { ok: false, code: 'inaccurate', msg: `Your fix is only accurate to ${Math.round(pos.accuracy)} m. Step into open sky and retry.` };
  const d = dist(pos, anchor);
  const r = anchor.radius || CONFIG.claimRadiusM;
  if (d > r) return { ok: false, code: 'range', msg: `You are ${Math.round(d)} m away. Come within ${r} m, standing anywhere safe and public.`, d };
  return { ok: true, d };
}
// WGS84 lat/lon -> British National Grid (Helmert + Transverse Mercator), ~5 m accuracy
export function wgs84ToBng(lat, lon) {
  const rad = Math.PI / 180;
  let a = 6378137, b = 6356752.314245, e2 = 1 - (b * b) / (a * a);
  let φ = lat * rad, λ = lon * rad;
  let ν = a / Math.sqrt(1 - e2 * Math.sin(φ) ** 2);
  let x = ν * Math.cos(φ) * Math.cos(λ), y = ν * Math.cos(φ) * Math.sin(λ), z = (1 - e2) * ν * Math.sin(φ);
  const tx = -446.448, ty = 125.157, tz = -542.06, s = 20.4894e-6, rx = -0.1502 / 3600 * rad, ry = -0.247 / 3600 * rad, rz = -0.8421 / 3600 * rad;
  const x2 = tx + (1 + s) * x - rz * y + ry * z, y2 = ty + rz * x + (1 + s) * y - rx * z, z2 = tz - ry * x + rx * y + (1 + s) * z;
  a = 6377563.396; b = 6356256.909; e2 = 1 - (b * b) / (a * a);
  const p = Math.sqrt(x2 * x2 + y2 * y2); φ = Math.atan2(z2, p * (1 - e2)); let φp;
  do { φp = φ; ν = a / Math.sqrt(1 - e2 * Math.sin(φ) ** 2); φ = Math.atan2(z2 + e2 * ν * Math.sin(φ), p); } while (Math.abs(φ - φp) > 1e-12);
  λ = Math.atan2(y2, x2);
  const F0 = 0.9996012717, φ0 = 49 * rad, λ0 = -2 * rad, N0 = -100000, E0 = 400000, n = (a - b) / (a + b);
  ν = a * F0 / Math.sqrt(1 - e2 * Math.sin(φ) ** 2); const ρ = a * F0 * (1 - e2) / Math.pow(1 - e2 * Math.sin(φ) ** 2, 1.5), η2 = ν / ρ - 1;
  const Ma = (1 + n + 5 / 4 * n * n + 5 / 4 * n ** 3) * (φ - φ0), Mb = (3 * n + 3 * n * n + 21 / 8 * n ** 3) * Math.sin(φ - φ0) * Math.cos(φ + φ0);
  const Mc = (15 / 8 * n * n + 15 / 8 * n ** 3) * Math.sin(2 * (φ - φ0)) * Math.cos(2 * (φ + φ0)), Md = 35 / 24 * n ** 3 * Math.sin(3 * (φ - φ0)) * Math.cos(3 * (φ + φ0));
  const M = b * F0 * (Ma - Mb + Mc - Md), c = Math.cos(φ), t = Math.tan(φ);
  const I = M + N0, II = ν / 2 * Math.sin(φ) * c, III = ν / 24 * Math.sin(φ) * c ** 3 * (5 - t * t + 9 * η2), IIIA = ν / 720 * Math.sin(φ) * c ** 5 * (61 - 58 * t * t + t ** 4);
  const IV = ν * c, V = ν / 6 * c ** 3 * (ν / ρ - t * t), VI = ν / 120 * c ** 5 * (5 - 18 * t * t + t ** 4 + 14 * η2 - 58 * t * t * η2);
  const Δλ = λ - λ0;
  return { N: I + II * Δλ ** 2 + III * Δλ ** 4 + IIIA * Δλ ** 6, E: E0 + IV * Δλ + V * Δλ ** 3 + VI * Δλ ** 5 };
}
export function pointInRings(E, N, rings) {
  let inside = false;
  for (const ring of rings) for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > N) !== (yj > N) && E < (xj - xi) * (N - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

// ---------- characters ----------
const FIRST = ['Agnes', 'Albert', 'Ada', 'Bernard', 'Beryl', 'Clifford', 'Constance', 'Dorothy', 'Desmond', 'Edna', 'Ernest', 'Florence', 'Frank', 'Gladys', 'Gordon', 'Hilda', 'Harold', 'Irene', 'Ivor', 'Joan', 'Jack', 'Kathleen', 'Kenneth', 'Lillian', 'Leonard', 'Mabel', 'Malcolm', 'Nora', 'Norman', 'Olive', 'Percy', 'Pauline', 'Ruby', 'Roy', 'Sylvia', 'Stanley', 'Thelma', 'Trevor', 'Una', 'Vera', 'Wilfred', 'Winifred', 'Yvonne', 'Amrit', 'Nasreen', 'Tariq', 'Parveen', 'Delroy', 'Marcia', 'Errol', 'Bronwen', 'Siobhan', 'Declan', 'Halina', 'Stefan', 'Mirela', 'Lloyd', 'Hazel', 'Clive', 'Maureen', 'Brian', 'Shirley', 'Colin', 'Elsie'];
const LAST = ['Ackroyd', 'Barraclough', 'Crabtree', 'Dyson', 'Earnshaw', 'Fielden', 'Greenwood', 'Haigh', 'Holroyd', 'Ingham', 'Jagger', 'Kershaw', 'Lumb', 'Mitchell', 'Naylor', 'Oldroyd', 'Pickles', 'Ramsden', 'Sutcliffe', 'Thornber', 'Uttley', 'Whiteley', 'Wadsworth', 'Hirst', 'Brook', 'Shackleton', 'Sugden', 'Firth', 'Hanson', 'Akhtar', 'Hussain', 'Begum', 'Campbell', 'Kowalski', 'Novak', 'Brennan', 'Lister', 'Hargreaves', 'Bottomley', 'Stansfield'];
const PERSONALITY = ['devout', 'sardonic', 'restless', 'gentle', 'watchful', 'proud', 'curious', 'melancholy', 'blunt', 'secretive', 'warm', 'stubborn', 'dreamy', 'meticulous', 'reckless', 'patient'];
const QUIRKS = ['hums brass-band hymns when nervous', 'keeps a pressed heather sprig in every book', 'counts mill chimneys aloud', 'will not cross a bridge without tapping it', 'collects bus tickets from routes that no longer run', 'talks to rooks as old friends', 'writes letters to a lighthouse keeper who never replies', 'always smells faintly of lanolin', 'knows the tide tables of a sea forty miles away', 'wears odd gloves on purpose', 'sleeps with the window open even in sleet', 'quotes the shipping forecast like scripture'];
const PAST = ['spent twenty years on the looms at a mill that shut in a single afternoon', 'ran a second-hand bookshop with a locked back room', 'drove the last night bus over the tops', 'was a lay preacher until a dream changed the sermon', 'kept bees on a moorland allotment', 'repaired church organs across three valleys', 'worked the canal locks and heard voices in the culverts', 'was a dance-hall singer who lost her voice and found another', 'catalogued the borough library basement alone', 'came north for the textile work and stayed for the silence', 'sold encyclopaedias door to door and read every volume', 'nursed on the night ward at the old infirmary'];
const TURN = ['found a letter addressed to them, dated fifty years before their birth', 'saw the same lantern on the tops three winters running', 'woke beside a circle of stones that was not there at dusk', 'heard their name in the clatter of an empty weaving shed', 'read a page in a ledger that rewrote itself overnight', 'followed a hare that walked upright for a dozen paces'];
const QUOTES = ['The Veil is thinnest where folk stop looking.', 'Every mill remembers its last shift.', 'Keep the lamp low and the ledger honest.', 'There is weather inside some people.', 'Moss grows fastest on secrets.', 'Count the steps up. Never down.', 'The hill keeps what the valley forgets.', 'Some doors are only open in the rain.', 'Ink outlasts the hand that spills it.', 'We are the thread, not the loom.'];
const ABILITIES = { Acolyte: 'Steadfast: +1 loyalty to the hand', Scribe: 'Marginalia: reveals one hidden trait', Enforcer: 'Bulwark: absorbs the first loss', Oracle: 'Foresight: peek at one opposing card', Archivist: 'Recall: retrieve a spent card', Artisan: 'Tinker: +1 to an ally\'s weakest stat', Warden: 'Threshold: protects one member from transfer', Seer: 'Omen: reroll one variance die', Envoy: 'Parley: may offer a draw', Apothecary: 'Remedy: shortens recovery', Cartographer: 'Wayfinding: improves remote recruitment', Chronicler: 'Testament: doubles chronicle XP' };
const RARITY_ORDER = CONFIG.tiers.map(t => t.id);
export const rarityIndex = id => RARITY_ORDER.indexOf(id);

export function genMember(seed, opts = {}) {
  const r = rng('member:' + seed);
  const rarity = opts.rarity || 'common';
  const role = opts.role || r.pick(ROLES);
  const lean = ROLE_LEAN[role];
  const budget = CONFIG.statBudget[rarity];
  const st = [1, 1, 1, 1];
  let pts = budget - 4;
  const w = lean.map(x => x + 1);
  while (pts > 0) {
    let k = r() * w.reduce((a, b) => a + b, 0), i = 0;
    while (k > w[i]) { k -= w[i]; i++; }
    if (st[i] < CONFIG.statMax) { st[i]++; pts--; } else if (st.every(v => v >= CONFIG.statMax)) break; else w[i] = 0.0001;
  }
  const L = CONFIG.lifespan;
  const lifespan = clamp(Math.round(Math.exp(Math.log(L.median) + r.normal() * L.spread)), L.min, L.max);
  const first = r.pick(FIRST), last = r.pick(LAST);
  const pers = sampleWithoutReplacement(PERSONALITY, 2, r);
  const sorted = ['loyalty', 'charisma', 'strength', 'cunning'].map((k, i) => [k, st[i]]).sort((a, b) => b[1] - a[1]);
  const ageYears = r.int(19, 76);
  return {
    id: opts.id || 'm-' + hash(seed).toString(36),
    seed: String(seed),
    name: `${first} ${last}`,
    role, rarity,
    stats: { loyalty: st[0], charisma: st[1], strength: st[2], cunning: st[3] },
    ageYears,
    lifespan,
    bornDay: opts.day ?? 0,
    personality: pers,
    quirk: r.pick(QUIRKS),
    quote: r.pick(QUOTES),
    backstory: `${first} ${r.pick(PAST)}, then ${r.pick(TURN)}.`,
    strength: sorted[0][0], weakness: sorted[3][0],
    ability: ABILITIES[role],
    portrait: r.int(0, 2 ** 30),
    origin: opts.origin || null,
    loreSource: 'template',
  };
}
export const power = m => m.stats.loyalty + m.stats.charisma + m.stats.strength + m.stats.cunning;
export function lifeState(m, day) {
  const age = day - (m.bornDay ?? 0);
  const left = m.lifespan - age;
  if (left <= 0) return { left: 0, label: 'Passed beyond the Veil', dead: true };
  const f = left / m.lifespan;
  return { left, dead: false, label: f > 0.5 ? 'Hale' : f > 0.2 ? 'Weathered' : f > 0.05 ? 'Frail' : 'Fading' };
}
export function rollRarityForRecruit(r, bonus = 0) {
  const x = r() * 100 - bonus;
  return x < 1 ? 'epic' : x < 6 ? 'rare' : x < 28 ? 'uncommon' : 'common';
}

// ---------- onboarding ----------
export function rollLeader(uid, attempt, archetype) {
  const r = rng(`leader:${uid}:${attempt}`);
  const R = CONFIG.rolls;
  const res = { faith: roll(R.faith, r), resources: roll(R.resources, r), mystery: roll(R.mystery, r), followers: roll(R.followers, r), recruitment: roll(R.recruitment, r) };
  const b = archetype?.bonus || {};
  for (const k in b) res[k].total += b[k];
  res.followers.total += CONFIG.yorkshireBonus;
  return res;
}

// ---------- cult rank & capacity ----------
export function rankOf(xp) { let r = 0; CONFIG.rankXp.forEach((t, i) => { if (xp >= t) r = i; }); return r; }
export function capacity(cult) {
  const rooms = cult.rooms || {};
  return {
    active: CONFIG.rosterBase + 2 * (rooms.meeting || 0),
    reserve: CONFIG.reserveBase + 2 * (rooms.quarters || 0),
    protectedSlots: CONFIG.protectedStarters + (rooms.reliquary || 0),
    doctrineSlots: CONFIG.doctrineSlotsAtRank[rankOf(cult.xp || 0)],
  };
}

// ---------- daily actions ----------
// Returns { attrs, xp, resourcesSpent, effects[], text, recruit?, train? } — the caller persists.
export function dailyAction(kind, cult, day, opts = {}) {
  const r = rng(`day:${cult.uid}:${day}:${kind}`);
  const a = { ...cult.attrs };
  const has = d => (cult.doctrines || []).includes(d);
  const rooms = cult.rooms || {};
  const chaosUp = n => Math.max(0, n - (has('secrecy') ? 1 : 0));
  const out = { kind, effects: [], xp: 5 };
  const add = (k, v) => { a[k] = clamp((a[k] || 0) + v, 0, 100); if (v) out.effects.push([k, v]); };
  if (kind === 'ritual') {
    add('faith', r.int(1, 4) + (has('unity') ? 1 : 0)); add('mystery', r.int(0, 2));
    add('doubt', -(r.int(1, 6) + (has('unity') ? 1 : 0))); add('chaos', chaosUp(r.int(0, 3)));
    out.loyaltyBoost = 1; out.text = 'Candles were lit in the meeting room and the old words were said. The order feels closer.';
  } else if (kind === 'recruit') {
    if ((a.resources || 0) < CONFIG.recruit.cost) return { error: 'Not enough Resources (needs 2).' };
    add('resources', -CONFIG.recruit.cost);
    const chance = Math.min(CONFIG.recruit.cap, CONFIG.recruit.base + CONFIG.recruit.perPoint * (a.recruitment || 0));
    const hit = r() < chance; add('chaos', chaosUp(r.int(0, 2)));
    if (hit) { out.recruit = { rarity: rollRarityForRecruit(r), seed: `recruit:${cult.uid}:${day}` }; out.text = 'A newcomer answered the notice pinned in the reading room.'; }
    else { add('doubt', r.int(1, 3)); out.text = `No one came this time (chance was ${Math.round(chance * 100)}%). Doubt stirs.`; }
  } else if (kind === 'research') {
    add('mystery', r.int(1, 4) + (has('knowledge') ? 1 : 0) + (rooms.archive || 0)); add('doubt', r.int(0, 2)); add('chaos', chaosUp(r.int(0, 1)));
    out.xp = 8; out.text = 'Hours among crumbling minute-books. A margin note points somewhere new.';
  } else if (kind === 'train') {
    const m = opts.member; if (!m) return { error: 'Choose a member to train.' };
    if (m.lock) return { error: 'That member is committed to a match.' };
    const stat = opts.stat || m.weakness;
    if (m.stats[stat] >= CONFIG.statMax) return { error: 'That attribute is already at its cap.' };
    if ((a.resources || 0) < 1) return { error: 'Training needs 1 Resource.' };
    add('resources', -1); out.train = { id: m.id, stat, xpGain: 10 + 5 * (rooms.training || 0) };
    out.text = `${m.name} drilled ${stat} until the lamps guttered.`;
  } else if (kind === 'gather') {
    add('resources', r.int(1, 6) + (has('craft') ? 1 : 0) + (rooms.workshop || 0)); add('chaos', chaosUp(r.int(0, 1)));
    out.text = 'Jumble sales, a fen-sale of old loom parts and a generous widow restocked the coffers.';
  } else if (kind === 'upgrade') {
    const id = opts.room; const lvl = rooms[id] || 0;
    if (lvl >= CONFIG.roomMaxLevel) return { error: 'That room is fully built.' };
    const cost = CONFIG.roomCost(lvl);
    if ((a.resources || 0) < cost) return { error: `Needs ${cost} Resources.` };
    add('resources', -cost); out.upgrade = id; out.xp = 10; out.text = `Work on the ${id} is finished: level ${lvl + 1}.`;
  } else if (kind === 'event') {
    const ev = eventFor(cult, day); const ch = ev.choices[opts.choice ?? 0];
    for (const [k, v] of Object.entries(ch.fx)) add(k, v);
    if (ch.recruit) out.recruit = { rarity: ch.recruit, seed: `event:${cult.uid}:${day}` };
    out.xp = 7; out.text = `${ev.title}: ${ch.result}`;
  } else return { error: 'Unknown action' };
  out.attrs = a;
  return out;
}

export const EVENTS = [
  { title: 'A mysterious letter', body: 'An envelope with no stamp lies on the mat, sealed in green wax.', choices: [{ label: 'Open it at once', fx: { mystery: 3, chaos: 2 }, result: 'It holds a map of the tops with one field inked black.' }, { label: 'Burn it unread', fx: { doubt: -2, mystery: -1 }, result: 'The smoke smells of peat. The order feels safer, and poorer for it.' }] },
  { title: 'The forgotten archive', body: 'A sexton\'s nephew offers a crate of parish ledgers from a damp cellar.', choices: [{ label: 'Pay for the crate', fx: { resources: -2, mystery: 4 }, result: 'Water-stained pages, and one entry in a hand you know.' }, { label: 'Decline politely', fx: { doubt: 1 }, result: 'He shrugs. You wonder for weeks.' }] },
  { title: 'A disputed interpretation', body: 'Two members argue over a single line of the founding text.', choices: [{ label: 'Rule for the elder', fx: { faith: 2, doubt: 2 }, result: 'Order holds, but the younger one goes quiet.' }, { label: 'Let them debate it openly', fx: { mystery: 2, chaos: 3, doubt: -1 }, result: 'Voices are raised; something new is understood.' }] },
  { title: 'A wandering scholar', body: 'A woman with a rucksack of rubbings asks about the old stones.', choices: [{ label: 'Invite her in', fx: { resources: -1, mystery: 1 }, recruit: 'uncommon', result: 'She stays the night, and then for good.' }, { label: 'Send her on her way', fx: { chaos: -1 }, result: 'She leaves a rubbing on the gatepost.' }] },
  { title: 'A surprising windfall', body: 'An old member\'s will leaves the order a tin of sovereigns.', choices: [{ label: 'Bank it for the hall', fx: { resources: 5 }, result: 'Builders are booked for spring.' }, { label: 'Give it away anonymously', fx: { faith: 3, doubt: -2 }, result: 'Word gets round of a kindness with no name.' }] },
  { title: 'A quiet departure', body: 'A long-serving member says the work has asked too much.', choices: [{ label: 'Plead with them', fx: { faith: -1, doubt: -1 }, result: 'They stay, for now.' }, { label: 'Let them go with thanks', fx: { doubt: 2, chaos: -2 }, result: 'The hall is quieter, and calmer.' }] },
  { title: 'A research setback', body: 'Rain through the archive roof has ruined a month of notes.', choices: [{ label: 'Repair the roof', fx: { resources: -3, chaos: -1 }, result: 'Slates and lead, and a dry archive again.' }, { label: 'Start the notes again', fx: { mystery: -2, faith: 1 }, result: 'Patience, the elders say, is a rite in itself.' }] },
  { title: 'Lights on the moor', body: 'Three members saw a slow green light crossing Midgley Moor at midnight.', choices: [{ label: 'Hold a vigil', fx: { faith: 2, mystery: 2, chaos: 1 }, result: 'Nothing comes, but no one sleeps afterwards either.' }, { label: 'Call it marsh gas', fx: { doubt: 3, chaos: -2 }, result: 'Sensible, and somehow disappointing.' }] },
];
export const eventFor = (cult, day) => EVENTS[hash(`event:${cult.uid}:${day}`) % EVENTS.length];

// ---------- battle (PROVISIONAL DEMO RESOLVER) ----------
// BattleEngine contract: swap this object for the final card rules later.
export const DemoResolver = {
  id: 'demo-sum-v1', provisional: true,
  validateHand(hand, ownerId, day) {
    if (hand.length !== CONFIG.handSize) return `Choose exactly ${CONFIG.handSize} cards.`;
    if (new Set(hand.map(m => m.id)).size !== hand.length) return 'No duplicates.';
    for (const m of hand) {
      if (m.owner !== ownerId) return `${m.name} is no longer yours.`;
      if (lifeState(m, day).dead) return `${m.name} has passed beyond the Veil.`;
      if (m.lock) return `${m.name} is committed to another match.`;
    }
    return null;
  },
  score(hand, r) {
    const rows = hand.map(m => ({ id: m.id, name: m.name, base: power(m), v: r.int(-CONFIG.demoVariance, CONFIG.demoVariance) }));
    const roles = new Set(hand.map(m => m.role));
    const syn = SYNERGIES.filter(s => s.roles.every(x => roles.has(x)));
    const total = rows.reduce((a, x) => a + x.base + x.v, 0) + syn.reduce((a, s) => a + s.bonus, 0);
    return { rows, syn: syn.map(s => s.name + ' +' + s.bonus), total };
  },
  resolve(handA, handB, seed) {
    const r = rng('battle:' + seed);
    const A = this.score(handA, r), B = this.score(handB, r);
    const margin = Math.abs(A.total - B.total) / Math.max(A.total, B.total, 1);
    const winner = A.total === B.total ? null : A.total > B.total ? 'A' : 'B';
    return { A, B, margin: Math.round(margin * 1000) / 1000, winner, tier: marginTier(winner ? margin : 0, !winner) };
  },
};
export function marginTier(margin, draw) {
  if (draw) return 'draw';
  return margin < CONFIG.margin.narrow ? 'narrow' : margin < CONFIG.margin.solid ? 'solid' : 'decisive';
}
// Which of the loser's members change allegiance. Deterministic from seed.
export function chooseTransfers({ tier, stake, loserMembers, loserId, winnerFree, day, seed }) {
  const want = Math.min(CONFIG.transfersByTier[tier] || 0, stake, CONFIG.maxStake);
  const living = loserMembers.filter(m => m.owner === loserId && !lifeState(m, day).dead);
  const pool = living.filter(m => !m.protected && (!m.lock || m.lock === seed)).sort((a, b) => a.id < b.id ? -1 : 1);
  const floorRoom = Math.max(0, living.length - CONFIG.rosterFloor);
  const n = Math.max(0, Math.min(want, pool.length, floorRoom));
  const picked = sampleWithoutReplacement(pool, n, rng('transfer:' + seed)).map(m => m.id);
  const reasons = [];
  if (n < want) {
    if (floorRoom < want) reasons.push(`the defeated cult keeps a protected floor of ${CONFIG.rosterFloor} members`);
    if (pool.length < want) reasons.push('only ' + pool.length + ' members were eligible');
  }
  return { want, picked, pending: picked.length > winnerFree ? picked.slice(winnerFree) : [], reasons };
}
