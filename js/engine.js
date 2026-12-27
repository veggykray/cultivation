// Pure game rules. No DOM, no database: everything here is deterministic from its inputs,
// so it can be unit-tested in Node and every player's device computes the same answer.
import { CONFIG, ROLES, ROLE_LEAN, SYNERGIES, STAT_KEYS, STAT_LABELS, LEADER_TIER, APPROACHES } from './config.js';
import { CASH_UNIT, addCash, formatCash, vehicleBonuses } from './vehicles.js';
import { bedsFor, livingCap, isAwayOnJob } from './halls.js';
import { NAMES, NAME_POOLS, QUIRKS, PASTS, QUOTES, SIGNATURES, LIABILITIES, PERK_POOLS, HAPPENING_LINES, EVENTS, RECRUIT_LINES, PROSPECT_OPENINGS, PROSPECT_TELLS, CONVERSATION_LINES, namesForGender, genderOfName, nameFitsPortrait } from './flavour.js';
import { leaderById, leaderAsSpeaker } from './leaders.js';
import { pickLocal } from './portraits.js';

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
  void now;
  if (!pos) return { ok: false, code: 'no_position', msg: 'The party is not on the map yet. Found the cult, then walk or ride to the spot.' };
  const d = dist(pos, anchor);
  const r = anchor.radius || CONFIG.claimRadiusM;
  if (d > r) return { ok: false, code: 'range', msg: `The party is still ${Math.round(d)} m off on the map. Walk or ride over, then try again.`, d };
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
export function playableRings(geo) {
  const r = geo?.regions || {};
  return [...(r.calderdale || []), ...(r.hudFootprint || []), ...(r.bradford || [])];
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
const PERSONALITY = {
  common: ['gravy-chinned', 'damp', 'vest-clad', 'suspicious', 'pie-pocketed', 'thrifty', 'late', 'overfamiliar', 'nosy', 'chlorine-scented'],
  uncommon: ['watchful', 'vinegar-sharp', 'sidelong', 'patient', 'curtain-bothering', 'unblinking', 'restless', 'drip-tray'],
  rare: ['defrocked', 'unblinking', 'cellar-kept', 'particular', 'jar-minded', 'invasive', 'hushed'],
  epic: ['hook-handed', 'sack-damp', 'lamp-lit', 'exact', 'canal-breathed', 'wrong-footed'],
  legendary: ['peat-breathed', 'TCP-sweet', 'already-dead', 'boarded-up', 'earth-smelling'],
  mythic: ['counted-twice', 'sluice-kin', 'jar-kept', 'photograph-late', 'moor-kept'],
};
const OLD_STAT = { loyalty: 'devotion', charisma: 'charm', strength: 'menace', cunning: 'occult' };
const RARITY_ORDER = CONFIG.tiers.map(t => t.id);
export const rarityIndex = id => RARITY_ORDER.indexOf(id);
export { STAT_KEYS, NAMES, NAME_POOLS, namesForGender, genderOfName, nameFitsPortrait };
export const namePool = tier => NAMES[tier] || [];
export function canonicalStat(k) { return OLD_STAT[k] || k; }
export function statCapFor(rarity) { return CONFIG.statCap[rarity] ?? CONFIG.statCap.common; }

export const SIEGE_MIN_FOLLOWERS = 8;
export const SIEGE_WEAK_MSG = "You're not strong enough — you need at least 8 followers.";

export function siegeEligibleMember(m, day) {
  if (!m) return false;
  if (m.status === 'deceased' || m.status === 'retired') return false;
  if (lifeState(m, day).dead) return false;
  return true;
}

export function memberStats(m) {
  const raw = m?.stats || {};
  const out = {};
  for (const k of STAT_KEYS) {
    const old = Object.keys(OLD_STAT).find(o => OLD_STAT[o] === k);
    const v = raw[k] ?? raw[old];
    out[k] = Number.isFinite(v) ? v : 0;
  }
  return out;
}
export const power = m => STAT_KEYS.reduce((a, k) => a + (Number(memberStats(m)[k]) || 0), 0);

function weightedIndex(r, weights) {
  const sum = weights.reduce((a, b) => a + b, 0);
  if (sum <= 0) return 0;
  let x = r() * sum;
  for (let i = 0; i < weights.length; i++) { x -= weights[i]; if (x <= 0) return i; }
  return weights.length - 1;
}

export const STAT_SHAPES = {
  devotion: { primary: 0 },
  charm: { primary: 1 },
  menace: { primary: 2 },
  occult: { primary: 3 },
  diagonal: { diagonal: true },
};

export function starterShapeFor(index) {
  const shapes = CONFIG.parish?.starterShapes || ['devotion', 'charm', 'menace', 'occult', 'diagonal'];
  return shapes[Math.abs(index | 0) % shapes.length];
}

export function rollStats(r, rarity, role, shape) {
  const range = CONFIG.statBudget[rarity] || CONFIG.statBudget.common;
  const [lo, hi] = range;
  const cap = statCapFor(rarity);
  const budget = r.int(lo, hi);
  const ri = Math.max(0, rarityIndex(rarity));
  const lean = ROLE_LEAN[role] || [1, 1, 1, 1];
  const weights = lean.map(w => Math.max(0.25, w));
  const forced = shape && STAT_SHAPES[shape] ? shape : null;
  let primary;
  let secondary;
  if (forced === 'diagonal') {
    const flip = r() < 0.5;
    primary = flip ? 0 : 1;
    secondary = flip ? 2 : 3;
  } else if (forced) {
    primary = STAT_SHAPES[forced].primary;
    secondary = weightedIndex(r, weights.map((w, i) => i === primary ? 0 : w));
  } else {
    primary = weightedIndex(r, weights);
    secondary = weightedIndex(r, weights.map((w, i) => i === primary ? 0 : w));
  }
  const floor = ri < 2 ? 1 : 0;
  const st = [floor, floor, floor, floor];
  let remain = budget - floor * 4;
  const spike = forced && forced !== 'diagonal' ? 0.92 : forced === 'diagonal' ? 0.48 : ([0.55, 0.6, 0.7, 0.72, 0.75, 0.78][ri] ?? 0.6);
  const givePrimary = Math.min(cap - st[primary], Math.max(0, forced && forced !== 'diagonal' ? remain : Math.round(remain * spike)));
  st[primary] += givePrimary; remain -= givePrimary;
  const secShare = forced === 'diagonal' ? 0.88 : forced ? 0.35 : (ri >= 2 ? 0.8 : 0.6);
  const giveSec = Math.min(cap - st[secondary], Math.max(0, Math.min(remain, Math.round(remain * secShare))));
  st[secondary] += giveSec; remain -= giveSec;
  const others = [0, 1, 2, 3].filter(i => i !== primary && i !== secondary);
  for (let i = others.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [others[i], others[j]] = [others[j], others[i]]; }
  const order = [primary, secondary, ...others];
  let guard = 0;
  while (remain > 0 && guard++ < 80) {
    let placed = false;
    for (const i of order) {
      if (remain <= 0) break;
      if (st[i] < cap) { st[i]++; remain--; placed = true; if (ri >= 2) break; }
    }
    if (!placed) break;
  }
  let best = primary, worst = 0;
  for (let i = 0; i < 4; i++) { if (st[i] > st[best]) best = i; if (st[i] < st[worst]) worst = i; }
  return {
    stats: Object.fromEntries(STAT_KEYS.map((k, i) => [k, st[i]])),
    budget,
    bestStat: STAT_KEYS[best],
    worstStat: STAT_KEYS[worst],
  };
}

function rollPerks(r, rarity, role) {
  const stamp = p => ({ ...p, text: String(p.text).replaceAll('{role}', role), kind: p.kind || 'perk' });
  if (rarity === 'common') {
    const out = [stamp(r.pick(PERK_POOLS.common))];
    if (r() < 0.4) out.push(stamp(r.pick(LIABILITIES)));
    return out;
  }
  if (rarity === 'uncommon' || rarity === 'rare') return [stamp(r.pick(PERK_POOLS[rarity]))];
  if (rarity === 'epic') return [stamp(r.pick(PERK_POOLS.epic))];
  const pool = PERK_POOLS[rarity];
  return [stamp(r.pick(pool.major)), stamp(r.pick(pool.minor))];
}

function flavourForName(name, rarity, r) {
  let quirk = r.pick(QUIRKS[rarity] || QUIRKS.common);
  let quote = r.pick(QUOTES[rarity] || QUOTES.common);
  let backstory = r.pick(PASTS[rarity] || PASTS.common).replaceAll('{name}', name);
  const sig = SIGNATURES[name];
  if (sig) {
    quirk = sig.quirk;
    if (sig.quote) quote = sig.quote;
    if (sig.past) backstory = sig.past.replaceAll('{name}', name);
  }
  quirk = quirk ? quirk.charAt(0).toUpperCase() + quirk.slice(1) : quirk;
  return { quirk, quote, backstory };
}

export function genMember(seed, opts = {}) {
  const r = rng('member:' + seed);
  const rarity = opts.rarity || 'common';
  const role = opts.role || r.pick(ROLES);
  const rolled = rollStats(r, rarity, role, opts.shape);
  const plate = pickLocal(rarity, r, opts.usedPortraits || [], opts.gender || null);
  const portraitGender = plate.gender || 'any';
  const nameGender = opts.gender === 'm' || opts.gender === 'f' ? opts.gender : portraitGender;
  const pool = namesForGender(rarity, nameGender);
  const name = r.pick(pool.length ? pool : (NAMES[rarity] || NAMES.common));
  const pers = sampleWithoutReplacement(PERSONALITY[rarity] || PERSONALITY.common, 2, r);
  const flav = flavourForName(name, rarity, r);
  const perks = rollPerks(r, rarity, role);
  const L = CONFIG.lifespan;
  const lifespan = clamp(Math.round(Math.exp(Math.log(L.median) + r.normal() * L.spread)), L.min, L.max);
  const ageYears = r.int(19, 86);
  return {
    id: opts.id || 'm-' + hash(seed).toString(36),
    seed: String(seed),
    name, role, rarity,
    gender: portraitGender,
    stats: rolled.stats,
    ageYears, lifespan,
    bornDay: opts.day ?? 0,
    personality: pers,
    quirk: flav.quirk, quote: flav.quote, backstory: flav.backstory, perks,
    bestStat: rolled.bestStat,
    worstStat: rolled.worstStat,
    statShape: opts.shape || null,
    ability: perks.map(p => `${p.name}: ${p.text}`).join(' '),
    portrait: plate.id,
    portraitPath: plate.path,
    portraitProvider: plate.provider,
    origin: opts.origin || null,
    loreSource: 'followers',
  };
}

export function rematchMemberName(member, portraitGender) {
  const g = portraitGender === 'm' || portraitGender === 'f' || portraitGender === 'any' ? portraitGender : (member?.gender || 'any');
  if (!member) return member;
  if (nameFitsPortrait(member.name, g)) return { ...member, gender: g };
  const rarity = member.rarity || 'common';
  const r = rng('name-rematch:' + (member.seed || member.id || member.name) + ':' + g);
  const pool = namesForGender(rarity, g);
  const name = r.pick(pool.length ? pool : (NAMES[rarity] || NAMES.common));
  const flav = flavourForName(name, rarity, r);
  return { ...member, name, gender: g, quirk: flav.quirk, quote: flav.quote, backstory: flav.backstory };
}

export function portraitForSeed(seed, rarity = 'uncommon', usedIds = [], gender = null) {
  const r = rng('portrait:' + seed);
  return pickLocal(rarity, r, usedIds, gender);
}
export function leaderTierFor(archetypeId) { return LEADER_TIER[archetypeId] || 'uncommon'; }

export function rosterPerkTotal(members, key) {
  let n = 0;
  for (const m of members || []) {
    if (m?.status === 'deceased') continue;
    for (const p of m?.perks || []) n += Number(p.fx?.[key]) || 0;
  }
  return n;
}

export function lifeState(m, day) {
  const age = day - (m.bornDay ?? 0);
  const left = m.lifespan - age;
  if (left <= 0) return { left: 0, label: 'Deceased', dead: true };
  const f = left / m.lifespan;
  return { left, dead: false, label: f > 0.5 ? 'Healthy' : f > 0.2 ? 'Worn down' : f > 0.05 ? 'Failing' : 'Near death' };
}
export function rollRarityForRecruit(r, bonus = 0) {
  const x = r() * 100 - bonus;
  return x < 1 ? 'epic' : x < 6 ? 'rare' : x < 28 ? 'uncommon' : 'common';
}

// ---------- onboarding ----------
export const FOUNDING_STATS = CONFIG.founding?.stats || ['devotion', 'charm', 'menace', 'occult', 'cash'];

export function rollFoundingStat(uid, leaderId, stat, { reroll = false } = {}) {
  const r = rng(`founding:${uid}:${leaderId || 'anon'}:${stat}:${reroll ? 1 : 0}`);
  const founding = CONFIG.founding || {};
  if (stat === 'cash') {
    const min = founding.cashMin || 30;
    const max = founding.cashMax || 180;
    const step = founding.cashStep || 5;
    const steps = Math.round((max - min) / step);
    const n = r.int(0, steps);
    const value = min + n * step;
    return { stat, value, dice: [n], expr: `£${min}–£${max}`, reroll: !!reroll };
  }
  const d6 = r.int(1, 6);
  const d4 = r.int(1, 4);
  let value = d6 + d4;
  const named = leaderById(leaderId);
  if (named?.lean === stat) value += 1;
  const cap = founding.statCap || 10;
  const floor = founding.statFloor || 2;
  value = clamp(value, floor, cap);
  return { stat, value, dice: [d6, d4], expr: named?.lean === stat ? '1d6+1d4+1' : '1d6+1d4', lean: named?.lean === stat, reroll: !!reroll };
}

export function rollFoundingSet(uid, leaderId, { rerollStat = null } = {}) {
  const out = {};
  for (const stat of FOUNDING_STATS) {
    out[stat] = rollFoundingStat(uid, leaderId, stat, { reroll: rerollStat === stat });
  }
  return out;
}

export function foundingHallAttrs(rolls) {
  const devotion = rolls.devotion?.value ?? 4;
  const charm = rolls.charm?.value ?? 4;
  const occult = rolls.occult?.value ?? 4;
  return {
    faith: clamp(6 + devotion, 0, 100),
    resources: rolls.cash?.value ?? 30,
    mystery: clamp(4 + occult, 0, 100),
    recruitment: clamp(2 + charm, 0, 100),
    chaos: 0,
    doubt: 0,
  };
}

// Kept so older callers still receive a dice-shaped object. New founding uses rollFoundingSet.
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
  const beds = bedsFor(cult || {});
  return {
    active: beds.active,
    reserve: beds.reserve,
    living: beds.living,
    livingCap: livingCap(cult || {}),
    protectedSlots: beds.protectedSlots,
    doctrineSlots: CONFIG.doctrineSlotsAtRank[rankOf(cult?.xp || 0)],
    hallTier: beds.hallTier,
    absoluteCap: beds.absoluteCap,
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
  const add = (k, v) => {
    a[k] = k === 'resources' ? addCash(a[k], v) : clamp((a[k] || 0) + v, 0, 100);
    if (v) out.effects.push([k, v]);
  };
  const perkCap = (key, cap) => Math.min(cap, Math.max(0, rosterPerkTotal(opts.members, key)));
  const fleet = vehicleBonuses(cult);
  const trainCost = CONFIG.cash?.train || 25;
  if (kind === 'ritual') {
    add('faith', r.int(1, 4) + (has('unity') ? 1 : 0) + perkCap('faith', 3)); add('mystery', r.int(0, 2));
    add('doubt', -(r.int(1, 6) + (has('unity') ? 1 : 0))); add('chaos', chaosUp(r.int(0, 3)));
    out.allegianceBoost = 1; out.text = 'The lamps were kept low in the back room and the old words were said, mostly in the right order. The cult feels closer, which is not always a comfort.';
  } else if (kind === 'recruit') {
    const noticeCost = cult.recruitCost || CONFIG.recruit.cost;
    if ((a.resources || 0) < noticeCost) return { error: `Not enough Cash. Recruiting wants ${formatCash(noticeCost)}.` };
    add('resources', -noticeCost);
    const pull = (a.recruitment || 0) + perkCap('recruit', 3);
    const chance = Math.min(CONFIG.recruit.cap, CONFIG.recruit.base + CONFIG.recruit.perPoint * pull);
    const hit = r() < chance; add('chaos', chaosUp(r.int(0, 2)));
    if (hit) { out.recruit = { rarity: rollRarityForRecruit(r), seed: `recruit:${cult.uid}:${day}` }; out.text = 'Somebody answered the card in the newsagent\'s window. They have brought their own mug.'; }
    else { add('doubt', r.int(1, 3)); out.text = `Nobody came (the chance was ${Math.round(chance * 100)}%). The kettle still boiled. Doubt had a cup.`; }
  } else if (kind === 'research') {
    add('mystery', r.int(1, 4) + (has('knowledge') ? 1 : 0) + (rooms.archive || 0) + perkCap('mystery', 4)); add('doubt', r.int(0, 2)); add('chaos', chaosUp(r.int(0, 1)));
    out.xp = 8; out.text = 'Hours of research. A note in a different ink points at a street you already walk.';
  } else if (kind === 'train') {
    const m = opts.member; if (!m) return { error: 'Pick someone to train.' };
    if (m.lock) return { error: 'They are already locked for a contest.' };
    if (isAwayOnJob(m)) return { error: 'They are out on odd work.' };
    const stat = canonicalStat(opts.stat || m.worstStat || m.weakness || 'devotion');
    if (!STAT_KEYS.includes(stat)) return { error: 'That is not a stat you can train.' };
    const cur = memberStats(m)[stat] || 0;
    if (cur >= statCapFor(m.rarity)) return { error: `${m.name} is already at the ${m.rarity} cap for that.` };
    if ((a.resources || 0) < trainCost) return { error: `Training wants ${formatCash(trainCost)}.` };
    add('resources', -trainCost); out.train = { id: m.id, stat, xpGain: 10 + 5 * (rooms.training || 0) };
    out.text = `${m.name} trained ${stat}.`;
  } else if (kind === 'gather') {
    add('resources', (r.int(1, 6) + (has('craft') ? 1 : 0) + (rooms.workshop || 0) + perkCap('resources', 4)) * CASH_UNIT + (fleet.cashGather || 0)); add('chaos', chaosUp(r.int(0, 1)));
    out.text = 'Jumble sales, a sack of loom parts, and a widow who asked no questions. Cash went up.';
  } else if (kind === 'upgrade') {
    const id = opts.room; const lvl = rooms[id] || 0;
    if (lvl >= CONFIG.roomMaxLevel) return { error: 'That room has gone as far as it will.' };
    const cost = CONFIG.roomCost(lvl);
    if ((a.resources || 0) < cost) return { error: `The work wants ${formatCash(cost)}.` };
    add('resources', -cost); out.upgrade = id; out.xp = 10; out.text = `The ${id} is done for now: level ${lvl + 1}. It smells of damp and effort.`;
  } else if (kind === 'event') {
    const ev = eventFor(cult, day); const ch = ev.choices[opts.choice ?? 0];
    for (const [k, v] of Object.entries(ch.fx)) add(k, k === 'resources' ? v * CASH_UNIT : v);
    if (ch.recruit) out.recruit = { rarity: ch.recruit, seed: `event:${cult.uid}:${day}` };
    out.xp = 7; out.text = `${ev.title}: ${ch.result}`;
  } else return { error: 'Unknown action' };
  out.attrs = a;
  return out;
}

export { EVENTS };
export const eventFor = (cult, day) => EVENTS[hash(`event:${cult.uid}:${day}`) % EVENTS.length];

// ---------- weird local happenings ----------
// A handful of anchors misbehave each window. The pick is a pure function of
// the anchor ids and the clock, so every device agrees what is odd.
export function happeningWindow(now) { return Math.floor(now / CONFIG.happening.windowMs); }

function rollHappeningEffect(hr) {
  const u = hr();
  if (u < 0.62) {
    const x = hr();
    const floor = x < 0.5 ? 'rare' : x < 0.8 ? 'epic' : x < 0.95 ? 'legendary' : 'mythic';
    return { kind: 'rarityFloor', floor };
  }
  if (u < 0.84) return { kind: 'bonus', resources: hr.int(2, 5) * CASH_UNIT, mystery: hr.int(1, 3) };
  return { kind: 'omen', xp: hr.int(4, 10), mystery: hr.int(2, 4), faith: 1 };
}

function makeHappening(id, w) {
  const windowMs = CONFIG.happening.windowMs;
  const hr = rng(`hap-body:${w}:${id}`);
  const template = hr.pick(HAPPENING_LINES);
  return {
    id: `hap-${w}-${id}`, anchorId: id, window: w,
    startsAt: w * windowMs, endsAt: (w + 1) * windowMs,
    templateId: template.id, text: template.text, effect: rollHappeningEffect(hr),
  };
}

export function activeHappenings(anchorIds, now) {
  const ids = [...new Set((anchorIds || []).map(a => typeof a === 'string' ? a : a?.id).filter(Boolean))].sort();
  if (!ids.length) return [];
  const w = happeningWindow(now);
  const permille = CONFIG.happening.permille;
  let hot = ids.filter(id => (hash(`hap:${w}:${id}`) % 1000) < permille);
  if (hot.length > CONFIG.happening.max) hot = sampleWithoutReplacement(hot, CONFIG.happening.max, rng('hap-fill:' + w));
  if (!hot.length) hot = [ids[hash(`hap-fallback:${w}`) % ids.length]];
  return hot.map(id => makeHappening(id, w));
}

export function applyHappeningRarity(baseTier, hap) {
  if (!hap || hap.effect?.kind !== 'rarityFloor') return baseTier;
  const floor = hap.effect.floor;
  return rarityIndex(floor) > rarityIndex(baseTier) ? floor : baseTier;
}

export function happeningText(hap, place) {
  return String(hap?.text || '').replaceAll('{place}', place || 'that spot');
}

// ---------- pavement recruitment encounter ----------
export { APPROACHES };
export const approachById = id => APPROACHES.find(a => a.id === id) || APPROACHES[0];
export const encounterSeed = (anchorId, cycle) => `anomaly:${anchorId}:${cycle}`;
export const encounterMemberId = (anchorId, cycle) => `m-${anchorId}-c${cycle}`;
export const encounterRollSeed = (anchorId, cycle, uid, attempt, openedAt = 0) => `enc:${anchorId}:${cycle}:${uid}:${attempt}:${openedAt || 0}`;

export function perkStatBonus(m, stat) {
  let n = 0;
  for (const p of m?.perks || []) n += Number(p.fx?.[stat]) || 0;
  return n;
}
export function recruiterStat(m, stat) {
  return Math.max(0, (Number(memberStats(m)[stat]) || 0) + perkStatBonus(m, stat));
}
export function hallRecruitBonus(cult) {
  const rec = Number(cult?.attrs?.recruitment) || 0;
  return Math.max(0, Math.floor(rec / (CONFIG.encounter.hallBonusDiv || 3)));
}
export function eligibleRecruiters(members, day) {
  return (members || []).filter(m => m && m.status !== 'deceased' && m.status !== 'retired' && m.status !== 'recovering' && !lifeState(m, day).dead && !m.lock && m.slot !== 'pending' && !isAwayOnJob(m));
}
export function bestRecruiter(members, approach, day) {
  const pool = eligibleRecruiters(members, day);
  if (!pool.length) return null;
  return pool.slice().sort((a, b) => recruiterStat(b, approach) - recruiterStat(a, approach) || (a.id < b.id ? -1 : 1))[0];
}
export function temperamentClue(stranger) {
  const s = memberStats(stranger);
  let best = STAT_KEYS[0], worst = STAT_KEYS[0];
  for (const k of STAT_KEYS) {
    if (s[k] > s[best]) best = k;
    if (s[k] < s[worst]) worst = k;
  }
  if (best === worst) return 'They give nothing away. Any approach is equally uncertain.';
  return `They hide behind ${STAT_LABELS[best]}. ${STAT_LABELS[worst]} is their weak point.`;
}

export function prospectLean(stranger) {
  const s = memberStats(stranger);
  let best = STAT_KEYS[0], worst = STAT_KEYS[0];
  for (const k of STAT_KEYS) {
    if (s[k] > s[best]) best = k;
    if (s[k] < s[worst]) worst = k;
  }
  return { best, worst, even: best === worst };
}

export function prospectOpening(stranger) {
  const lean = prospectLean(stranger);
  const pool = PROSPECT_OPENINGS[lean.even ? 'charm' : lean.best] || PROSPECT_OPENINGS.charm;
  const r = rng('opening:' + (stranger?.seed || stranger?.id || stranger?.name || 'prospect'));
  return r.pick(pool);
}

// The line most likely to land is the stranger's thin side, not the armour they speak from.
export function prospectTellAngle(stranger) {
  const lean = prospectLean(stranger);
  return lean.even ? null : lean.worst;
}

export function prospectTell(stranger) {
  const angle = prospectTellAngle(stranger);
  const pool = PROSPECT_TELLS[angle || 'even'] || PROSPECT_TELLS.even;
  const r = rng('tell:' + (stranger?.seed || stranger?.id || stranger?.name || 'prospect'));
  return r.pick(pool);
}

export function bribeCostFor(stranger, opts = {}) {
  const rarity = stranger?.rarity || 'common';
  const idx = Math.max(0, rarityIndex(rarity));
  const min = CONFIG.encounter.bribeMin || 15;
  const max = CONFIG.encounter.bribeMax || 40;
  const base = clamp(min + idx * 5, min, max);
  const mult = Number(opts.multiplier) || 1;
  if (mult === 1) return base;
  return Math.max(1, Math.round(base * mult));
}

export function speakerStats(speaker) {
  if (!speaker) return { devotion: 0, charm: 0, menace: 0, occult: 0 };
  if (speaker.isLeader || speaker.id === 'leader') {
    const s = speaker.stats || {};
    return {
      devotion: Number(s.devotion) || 0,
      charm: Number(s.charm) || 0,
      menace: Number(s.menace) || 0,
      occult: Number(s.occult) || 0,
    };
  }
  return {
    devotion: recruiterStat(speaker, 'devotion'),
    charm: recruiterStat(speaker, 'charm'),
    menace: recruiterStat(speaker, 'menace'),
    occult: recruiterStat(speaker, 'occult'),
  };
}

export function conversationChance({ speaker, cult, stranger, approach, cashOffered = 0, pitchBonus = 0, followUp = false, tension = 0, menacePitch = 0, occultPitch = 0 }) {
  const stats = speakerStats(speaker);
  const lean = prospectLean(stranger);
  const rarity = stranger?.rarity || 'common';
  const rarityHit = { common: 0, uncommon: 4, rare: 8, epic: 12, legendary: 16, mythic: 20 }[rarity] || 0;
  let pct = 22 - rarityHit;
  if (approach === 'cash') {
    const bribe = Math.max(0, Number(cashOffered) || 0);
    const want = bribeCostFor(stranger);
    pct += 8 + Math.max(0, stats.charm) * 3 + Math.min(22, Math.round((bribe / Math.max(1, want)) * 16));
    if (lean.best === 'charm') pct += 6;
    if (lean.worst === 'menace') pct += 4;
  } else {
    const key = STAT_KEYS.includes(approach) ? approach : 'charm';
    pct += Math.max(0, stats[key] || 0) * 5;
    if (key === 'menace') pct += Math.max(0, Number(menacePitch) || 0) * 5;
    if (key === 'occult') pct += Math.max(0, Number(occultPitch) || 0) * 5;
    if (!lean.even && key === lean.worst) pct += 14;
    if (!lean.even && key === lean.best) pct -= 12;
  }
  pct += Math.max(0, Math.min(10, pitchBonus || cult?.pitchBonus || 0)) * 3;
  pct += hallRecruitBonus(cult);
  pct += Number(tension) || 0;
  if (followUp) pct -= 6;
  const floor = CONFIG.encounter.chanceFloor || 8;
  const cap = CONFIG.encounter.chanceCap || 86;
  return clamp(Math.round(pct), floor, cap);
}

export function resolveConversation({ chance, seed, followUp = false }) {
  const r = rng('talk:' + seed);
  const roll = Math.floor(r() * 100) + 1;
  const need = clamp(Math.round(chance), 1, 99);
  if (roll <= need) return { roll, chance: need, outcome: 'success', success: true, nearMiss: false, missBy: 0 };
  const missBy = roll - need;
  const band = CONFIG.encounter.nearBand || 12;
  if (!followUp && missBy <= band) return { roll, chance: need, outcome: 'near', success: false, nearMiss: true, missBy };
  return { roll, chance: need, outcome: 'fail', success: false, nearMiss: false, missBy };
}

function fillCashLine(line, cash) {
  return String(line || '').replaceAll('{cash}', formatCash(cash));
}

export function conversationChoices({ stranger, cash = 0, seed = 'talk', followUp = false, bribeMultiplier = 1 } = {}) {
  const r = rng('lines:' + seed + (followUp ? ':follow' : ''));
  const bribe = bribeCostFor(stranger, { multiplier: bribeMultiplier });
  if (followUp) {
    const pool = [...(CONVERSATION_LINES.follow || [])];
    const picks = sampleWithoutReplacement(pool, Math.min(3, pool.length), r);
    const approaches = ['charm', 'devotion', 'cash'];
    return picks.map((text, i) => ({
      id: 'follow-' + i,
      approach: approaches[i] === 'cash' && cash >= bribe ? 'cash' : (approaches[i] === 'cash' ? 'charm' : approaches[i]),
      cash: approaches[i] === 'cash' && cash >= bribe ? bribe : 0,
      text: approaches[i] === 'cash' && cash >= bribe ? fillCashLine('Put {cash} in their hand and ask once more.', bribe) : text,
      kind: approaches[i] === 'cash' && cash >= bribe ? 'cash' : 'talk',
    }));
  }
  const choices = STAT_KEYS.map(approach => {
    const pool = CONVERSATION_LINES[approach] || [];
    const text = pool.length ? r.pick(pool) : 'Say something ordinary.';
    return { id: approach, approach, cash: 0, text, kind: 'talk' };
  });
  if (cash >= bribe) {
    const pool = CONVERSATION_LINES.cash || [];
    const text = fillCashLine(pool.length ? r.pick(pool) : 'Take {cash} and come as far as the hall.', bribe);
    choices.push({ id: 'cash', approach: 'cash', cash: bribe, text, kind: 'cash' });
  }
  return choices;
}

export function pickConversationSpeaker(cult, members, recruiterId, day) {
  if (!recruiterId || recruiterId === 'leader') return leaderAsSpeaker(cult);
  const pool = eligibleRecruiters(members, day);
  return pool.find(m => m.id === recruiterId) || leaderAsSpeaker(cult);
}
export function encounterTarget(stranger, approach) {
  const rarity = stranger?.rarity || 'common';
  const resist = Number(memberStats(stranger)[approach]) || 0;
  const base = CONFIG.encounter.dcBase[rarity] ?? CONFIG.encounter.dcBase.common;
  return { dc: base + resist, resist, rarity, base };
}
export function twoD6NeedLabel(need) {
  if (need <= 2) return { need: 3, text: 'Need 3+ on 2d6', note: 'A double-1 still bolts.' };
  if (need >= 13) return { need: 12, text: 'Need a double-six', note: 'Only a double-six will do.' };
  if (need === 12) return { need: 12, text: 'Need 12 on 2d6', note: 'A double-six, or they walk.' };
  return { need, text: `Need ${need}+ on 2d6`, note: '' };
}
export function chanceOn2d6(need) {
  let hits = 0;
  for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) {
    const sum = a + b;
    if (sum === 12) hits++;
    else if (sum === 2) continue;
    else if (sum >= need) hits++;
  }
  return hits / 36;
}
export function encounterOdds({ recruiter, cult, stranger, approach, sweetener = false, dcBonus = 0, pitchBonus = 0 }) {
  const stat = recruiter ? recruiterStat(recruiter, approach) : 0;
  const hall = hallRecruitBonus(cult);
  const sweet = sweetener ? CONFIG.encounter.sweetenerBonus : 0;
  const faithPitch = Math.max(0, Math.min(3, pitchBonus || cult?.pitchBonus || 0));
  const mods = stat + hall + sweet + faithPitch;
  const target = encounterTarget(stranger, approach);
  const dc = target.dc + Math.max(0, dcBonus || 0);
  const need = dc - mods;
  const label = twoD6NeedLabel(need);
  const chance = chanceOn2d6(need);
  return {
    approach, stat, hall, sweet, faithPitch, mods, dc, resist: target.resist, rarity: target.rarity,
    need, needText: label.text, needNote: label.note, chance, chancePct: Math.round(chance * 100),
  };
}
export function resolveEncounterRoll({ dice, mods, dc }) {
  const faces = [dice[0] | 0, dice[1] | 0];
  const sum = faces[0] + faces[1];
  const total = sum + mods;
  if (sum === 12) return { dice: faces, sum, total, mods, dc, outcome: 'crit', success: true, nearMiss: false, missBy: 0 };
  if (sum === 2) return { dice: faces, sum, total, mods, dc, outcome: 'flop', success: false, nearMiss: false, missBy: Math.max(0, dc - total) };
  if (total >= dc) return { dice: faces, sum, total, mods, dc, outcome: 'success', success: true, nearMiss: false, missBy: 0 };
  const missBy = dc - total;
  if (missBy > 0 && missBy <= CONFIG.encounter.nearMissBy) return { dice: faces, sum, total, mods, dc, outcome: 'near', success: false, nearMiss: true, missBy };
  return { dice: faces, sum, total, mods, dc, outcome: 'fail', success: false, nearMiss: false, missBy };
}
export function rollEncounterDice(seed) {
  return roll('2d6', rng(seed));
}
export function failCooldownMs() {
  return (CONFIG.encounter.failCooldownHours || 5) * 3600e3;
}

const RECRUIT_LINE_KINDS = { success: 'join', join: 'join', crit: 'crit', flop: 'flop', fail: 'fail', near: 'near' };
export function recruitLineKind(outcome) {
  return RECRUIT_LINE_KINDS[outcome] || 'fail';
}
export function recruitLinePool(approach, outcome = 'success') {
  const kind = recruitLineKind(outcome);
  const pools = RECRUIT_LINES[kind] || RECRUIT_LINES.join;
  const key = STAT_KEYS.includes(approach) ? approach : 'fallback';
  const pool = pools[key] || pools.fallback || [];
  return pool.filter(line => typeof line === 'string' && line.trim());
}
export function pickRecruitLine({ approach, outcome = 'success', seed, avoid } = {}) {
  const pool = recruitLinePool(approach, outcome);
  if (!pool.length) return '';
  const r = rng(seed || `recruit-line:${approach || 'fallback'}:${outcome || 'success'}`);
  let line = r.pick(pool);
  if (avoid && pool.length > 1 && line === avoid) {
    const start = pool.indexOf(line);
    const step = 1 + Math.floor(r() * (pool.length - 1));
    line = pool[(Math.max(0, start) + step) % pool.length];
  }
  return line;
}
export function recruitOutcomeText(last, { rerollCost = CONFIG.encounter.rerollCost } = {}) {
  if (!last) return '';
  const approach = last.approach;
  const line = last.line || pickRecruitLine({
    approach,
    outcome: last.outcome,
    seed: `recruit-line:${approach || 'fallback'}:${last.outcome || 'fail'}:${(last.dice || []).join('-')}:${last.total || 0}:${last.mods || 0}`,
  });
  if (last.outcome === 'crit') return `Double-six. ${line}`;
  if (last.outcome === 'flop') return `Double-one. ${line}`;
  if (last.outcome === 'near') return `Nearly. Missed by ${last.missBy}. ${line} You can push your luck once, by spending ${formatCash(rerollCost)}.`;
  return line;
}

// ---------- battle (PROVISIONAL DEMO RESOLVER) ----------
// BattleEngine contract: swap this object for the final card rules later.
export const DemoResolver = {
  id: 'demo-sum-v1', provisional: true,
  validateHand(hand, ownerId, day) {
    if (hand.length !== CONFIG.handSize) return `Choose exactly ${CONFIG.handSize} cards.`;
    if (new Set(hand.map(m => m.id)).size !== hand.length) return 'No duplicates.';
    for (const m of hand) {
      if (m.owner !== ownerId) return `${m.name} is no longer yours.`;
      if (lifeState(m, day).dead) return `${m.name} has been died.`;
      if (m.lock) return `${m.name} is committed to another match.`;
    }
    return null;
  },
  cardMods(m) {
    const s = memberStats(m);
    const bonus = { devotion: 0, charm: 0, menace: 0, occult: 0 };
    let flat = 0, variance = 0, chaos = 0, synergy = 0;
    const aura = { devotion: 0, charm: 0, menace: 0, occult: 0 };
    let hasAura = false;
    for (const p of m.perks || []) {
      const fx = p.fx || {};
      for (const k of STAT_KEYS) if (typeof fx[k] === 'number') bonus[k] += fx[k];
      if (typeof fx.power === 'number') flat += fx.power;
      if (typeof fx.variance === 'number') variance += fx.variance;
      if (typeof fx.chaos === 'number') chaos += fx.chaos;
      if (typeof fx.synergy === 'number') synergy += fx.synergy;
      if (fx.aura && typeof fx.aura === 'object') {
        hasAura = true;
        for (const k of STAT_KEYS) aura[k] += Number(fx.aura[k]) || 0;
      }
    }
    const base = STAT_KEYS.reduce((a, k) => a + Math.max(0, (Number(s[k]) || 0) + bonus[k]), 0) + flat;
    return { id: m.id, name: m.name, base, variance, chaos, synergy, aura: hasAura ? aura : null };
  },
  score(hand, r) {
    const mods = hand.map(m => this.cardMods(m));
    const aura = { devotion: 0, charm: 0, menace: 0, occult: 0 };
    for (const mod of mods) if (mod.aura) for (const k of STAT_KEYS) aura[k] += mod.aura[k] || 0;
    const auraSum = STAT_KEYS.reduce((a, k) => a + aura[k], 0);
    const rows = mods.map(mod => {
      const spread = Math.max(0, CONFIG.demoVariance + (mod.variance || 0));
      const v = r.int(-spread, spread);
      return { id: mod.id, name: mod.name, base: mod.base + auraSum, v, chaos: mod.chaos || 0 };
    });
    const roles = new Set(hand.map(m => m.role));
    const syn = SYNERGIES.filter(s => s.roles.every(x => roles.has(x)));
    const synExtra = syn.length ? mods.reduce((a, m) => a + (m.synergy || 0), 0) : 0;
    const total = rows.reduce((a, x) => a + x.base + x.v, 0) + syn.reduce((a, s) => a + s.bonus, 0) + synExtra;
    const chaos = rows.reduce((a, x) => a + x.chaos, 0);
    return { rows, syn: syn.map(s => s.name + ' +' + s.bonus), total, chaos, synExtra };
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
