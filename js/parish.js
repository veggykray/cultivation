// The Parish Board — 3×3 Polaroid-flip rules.
// Pure and deterministic from its inputs: no DOM, no database.
// Practice matches never touch followers, contests, or the tin.
import { CONFIG, STAT_KEYS } from './config.js';
import * as E from './engine.js';

export const BOARD = CONFIG.parish?.board || 3;
export const HAND = CONFIG.parish?.handSize || 5;
export const WEIRD_BONUS = CONFIG.parish?.weirdBonus || 2;
const TRICK_CFG = CONFIG.parish?.tricks || {};
export const SMUDGE_EDGES = TRICK_CFG.smudgeEdges || 2;
export const FULL_SMUDGE_EDGES = TRICK_CFG.fullSmudgeEdges || 4;
export const CURDLE_PENALTY = TRICK_CFG.curdlePenalty || 2;
export const AI_UNKNOWN_EDGE = TRICK_CFG.aiUnknownEdge || 4;

export const EDGES = {
  top: 'devotion',
  right: 'charm',
  bottom: 'menace',
  left: 'occult',
};
export const EDGE_ORDER = ['top', 'right', 'bottom', 'left'];
export const OPPOSITE = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' };
export const DIRS = [
  { dr: -1, dc: 0, edge: 'top' },
  { dr: 0, dc: 1, edge: 'right' },
  { dr: 1, dc: 0, edge: 'bottom' },
  { dr: 0, dc: -1, edge: 'left' },
];
export const EDGE_LEGEND = '↑ Dev · → Cha · ↓ Men · ← Occ';

export const WEIRD_SPOTS = [
  { id: 'damp-pew', name: 'The Damp Pew', stat: 'devotion', bonus: WEIRD_BONUS, edge: 'top', label: '+2 Devotion' },
  { id: 'tea-urn', name: 'The Tea Urn', stat: 'charm', bonus: WEIRD_BONUS, edge: 'right', label: '+2 Charm' },
  { id: 'back-alley', name: 'The Back Alley', stat: 'menace', bonus: WEIRD_BONUS, edge: 'bottom', label: '+2 Menace' },
  { id: 'ley-crack', name: 'The Ley Crack', stat: 'occult', bonus: WEIRD_BONUS, edge: 'left', label: '+2 Occult' },
];

export const TRICKS = [
  {
    id: 'smudge',
    name: 'Smudged Print',
    short: 'Smudge',
    starter: true,
    place: true,
    text: 'Once a match, arm before you lay a Polaroid. Two edges go under dark ink until a rival plays beside that card.',
  },
  {
    id: 'upside',
    name: 'Play Upside Down',
    short: 'Upside down',
    place: true,
    text: 'Once a match, arm before you lay a Polaroid. It turns 180°, so Top swaps with Bottom and Left with Right.',
  },
  {
    id: 'pin',
    name: 'Pin It Down',
    short: 'Pin',
    board: true,
    text: 'Once a match, pin one of your Polaroids already on the board. It cannot be flipped on the rival\'s next turn.',
  },
  {
    id: 'curdle',
    name: 'Curdle the Square',
    short: 'Curdle',
    board: true,
    text: 'Once a match, hex a rival Polaroid for −2 on all four edges, or sour the Weird Spot so its bonus stays quiet.',
  },
  {
    id: 'fullSmudge',
    name: 'Full Smudge',
    short: 'Full smudge',
    upgradeOf: 'smudge',
    text: 'Smudged Print now hides all four edges until a rival plays beside that card.',
  },
  {
    id: 'switch',
    name: 'Switch the Board',
    short: 'Switch',
    board: true,
    text: 'Once a match, swap any two Polaroids already on the board to bare a tucked-away weak edge.',
  },
];

export const TRICK_BY_ID = Object.fromEntries(TRICKS.map(t => [t.id, t]));

export const TRICK_REASONS = {
  smudge: [
    'Never washes the darkroom fixer off his thumbs.',
    'Lens fogs over whenever she stands near damp plaster.',
    'Keeps a tin of boot polish in the camera bag, and uses it.',
    'Wipes the plate on a chapel hassock that has never dried.',
  ],
  upside: [
    'Reads the hymn-sheet upside down and swears it makes more sense.',
    'Hangs every vestry calendar backwards.',
    'Turns the parish map to the wall so the reservoir is at the top.',
    'Signs the collection book from the bottom line first.',
  ],
  pin: [
    'Keeps brass carpet tacks tucked behind her gums.',
    'Drives drawing pins straight through the frame and into the lath.',
    'Carries a magnet from the mill loom, wrapped in a bus ticket.',
    'Nails spare hymn numbers to the pew ends after Evensong.',
  ],
  curdle: [
    'Left a sour pint of milk behind the chapel radiator in \'73.',
    'Turns tea grey just by standing near the urn.',
    'Keeps a jar of onion vinegar in the vestry cupboard, lid loose.',
    'Once blessed the font with tap water from the dye-works.',
  ],
  fullSmudge: [
    'Refuses to face a flashbulb — comes out all soot and thumb-grease.',
    'Sleeps in the coke-hole and brings the dust to every sitting.',
    'Has never owned a handkerchief that was not already black.',
    'Stands too close to the paraffin stove when the shutter clicks.',
  ],
  switch: [
    'Moves the brass nameplates on the pews when nobody\'s looking.',
    'Swaps the hymn boards during the second lesson.',
    'Puts the wrong keys back on the vestry hook, every Thursday.',
    'Changes the labels on the biscuit tins after the bring-and-buy.',
  ],
};

const RARITY_RANK = { common: 0, uncommon: 1, rare: 2, epic: 3, legendary: 4, mythic: 5 };

function trickSeed(member) {
  return String(member?.seed || member?.id || member?.name || 'plate');
}

function pickTrickReason(id, member, r) {
  const pool = TRICK_REASONS[id] || TRICK_REASONS.smudge;
  const rand = r || E.rng('parish-reason:' + id + ':' + trickSeed(member));
  return pool[rand.int(0, pool.length - 1)];
}

function trickRecord(id, member, reason) {
  const trick = TRICK_BY_ID[id];
  if (!trick) return null;
  return { id, name: trick.name, short: trick.short, reason: reason || pickTrickReason(id, member) };
}

function trickPoolFor(member) {
  const rarity = RARITY_RANK[member?.rarity] ?? 0;
  const rank = Math.max(0, Number(member?.careerRank) || 0);
  const assigned = member?.departmentId ? 1 : 0;
  const grown = rarity + rank + assigned;
  const pool = ['smudge', 'smudge'];
  if (grown >= 1) pool.push('upside', 'upside');
  if (grown >= 2) pool.push('pin', 'pin');
  if (grown >= 3) pool.push('curdle');
  if (grown >= 4) pool.push('fullSmudge');
  if (grown >= 5) pool.push('switch');
  if (rarity >= 3) pool.push('curdle', 'fullSmudge');
  if (rarity >= 4) pool.push('switch', 'fullSmudge');
  if (rank >= 2) pool.push('pin', 'curdle');
  if (assigned && rank >= 1) pool.push('upside', 'pin');
  return pool;
}

export function deriveParishTrick(member) {
  if (!member) return null;
  const stored = member.parishTrick;
  if (stored) {
    const id = typeof stored === 'string' ? stored : stored.id;
    if (TRICK_BY_ID[id]) return trickRecord(id, member, typeof stored === 'object' ? stored.reason : null);
  }
  const r = E.rng('parish-trick:' + trickSeed(member));
  const rarity = RARITY_RANK[member.rarity] ?? 0;
  const rank = Math.max(0, Number(member.careerRank) || 0);
  const assigned = member.departmentId ? 1 : 0;
  const founding = member.origin?.kind === 'founding' || member.origin?.kind === 'rival-founding' || !!member.protected;
  let chance = 0.38 + rarity * 0.11 + rank * 0.08 + assigned * 0.12;
  if (founding) chance = Math.max(chance, 0.62);
  if (member.standIn) chance = Math.max(chance, 0.7);
  if (r() > Math.min(0.97, chance)) return null;
  const pool = trickPoolFor(member);
  const id = pool[r.int(0, pool.length - 1)];
  return trickRecord(id, member, pickTrickReason(id, member, r));
}

export function parishTrickOf(member) {
  return deriveParishTrick(member);
}

export function withParishTricks(members) {
  const list = (members || []).map(m => m ? { ...m, parishTrick: deriveParishTrick(m) } : m);
  const living = list.filter(m => m && m.status !== 'deceased' && m.status !== 'retired');
  const hasSmudge = living.some(m => m.parishTrick && (m.parishTrick.id === 'smudge' || m.parishTrick.id === 'fullSmudge'));
  if (!hasSmudge && living.length) {
    const starter = living.find(m => m.origin?.kind === 'founding' || m.protected) || living[0];
    starter.parishTrick = trickRecord('smudge', starter);
  }
  return list;
}

export function parishTrickFor(member, roster) {
  if (!member) return null;
  const assigned = withParishTricks(roster && roster.length ? roster : [member]);
  const found = assigned.find(m => m && m.id === member.id);
  return found?.parishTrick || deriveParishTrick(member);
}

export function trickIdOf(card) {
  const raw = card?.trick?.id || card?.trick || card?.parishTrick?.id || card?.parishTrick;
  return TRICK_BY_ID[raw] ? raw : null;
}

export function cardHasTrick(card, trickId) {
  const id = trickIdOf(card);
  if (!id) return false;
  if (trickId === 'smudge') return id === 'smudge' || id === 'fullSmudge';
  if (trickId === 'fullSmudge') return id === 'fullSmudge';
  return id === trickId;
}

const TITLES = /^(?:Old|Father|Doctor|Aunty|Auntie|Sister|Brother|Deacon|Canon|Mother|Uncle|Reverend)\s+/i;

export function shortName(name) {
  const cleaned = String(name || 'Soul').replace(/"[^"]*"/g, '').replace(TITLES, '').trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (!parts.length) return 'Soul';
  const last = parts[parts.length - 1];
  if (last.length <= 11) return last;
  return parts[0].slice(0, 11);
}

export function idx(row, col) { return row * BOARD + col; }
export function rc(i) { return { row: Math.floor(i / BOARD), col: i % BOARD }; }

export function cardFromMember(m, owner, extra = {}) {
  const stats = E.memberStats(m);
  return {
    id: m.id,
    name: m.name,
    short: shortName(m.name),
    role: m.role || 'Acolyte',
    rarity: m.rarity || 'common',
    stats: { devotion: stats.devotion, charm: stats.charm, menace: stats.menace, occult: stats.occult },
    portrait: m.portrait,
    portraitPath: m.portraitPath,
    portraitProvider: m.portraitProvider,
    gender: m.gender,
    seed: m.seed,
    perks: Array.isArray(m.perks) ? m.perks.map(p => ({ id: p.id, name: p.name, text: p.text, kind: p.kind })) : [],
    ability: m.ability || '',
    owner,
    originalOwner: owner,
    standIn: !!extra.standIn,
    sourceId: m.id,
    trick: extra.trick !== undefined ? extra.trick : (m.parishTrick || parishTrickOf(m)),
    departmentId: m.departmentId || null,
    careerRank: m.careerRank || 0,
  };
}

export function standInMember(seed, i, usedPortraits = []) {
  const rarity = i === 0 ? 'uncommon' : 'common';
  const m = E.genMember(`parish-standin:${seed}:${i}`, {
    id: `standin-${seed}-${i}`,
    rarity,
    usedPortraits,
    origin: { kind: 'parish-stand-in' },
    shape: E.starterShapeFor(i),
  });
  m.standIn = true;
  return m;
}

export function padRoster(members, n, seed) {
  const living = withParishTricks((members || []).filter(m => m && m.status !== 'deceased'));
  const used = living.map(m => (typeof m.portrait === 'string' ? m.portrait : m.portrait?.id)).filter(Boolean);
  const out = living.slice();
  let i = 0;
  while (out.length < n) {
    const m = standInMember(seed, i++, used);
    if (m.portrait) used.push(m.portrait);
    out.push(m);
  }
  return withParishTricks(out);
}

function carriesSmudge(member) {
  const trick = member?.parishTrick || parishTrickOf(member);
  return !!(trick && (trick.id === 'smudge' || trick.id === 'fullSmudge'));
}

export function pickStrongHand(members, n = HAND) {
  const ranked = (members || []).slice().sort((a, b) => E.power(b) - E.power(a) || String(a.id).localeCompare(String(b.id)));
  const picked = ranked.slice(0, n);
  if (picked.length && !picked.some(carriesSmudge)) {
    const carrier = ranked.find(carriesSmudge);
    if (carrier) picked[picked.length - 1] = carrier;
  }
  return picked;
}

export function buildHand(members, owner, seed) {
  const padded = padRoster(members, HAND, seed + ':' + owner);
  const picked = pickStrongHand(padded, HAND);
  const pickedIds = new Set(picked.map(m => m.id));
  const bench = padded.filter(m => !pickedIds.has(m.id));
  return {
    hand: picked.map(m => cardFromMember(m, owner, { standIn: !!m.standIn })),
    bench: bench.map(m => cardFromMember(m, owner, { standIn: !!m.standIn })),
    padded: padded.some(m => m.standIn),
  };
}

export function rivalHandSeed(uid, seed) {
  return `rival:${uid || 'none'}:${seed}`;
}

export function cardTotal(card) {
  return STAT_KEYS.reduce((n, k) => n + (Number(card?.stats?.[k]) || 0), 0);
}

export function handTotal(hand) {
  return (hand || []).reduce((n, card) => n + cardTotal(card), 0);
}

export function handStatTotals(hand) {
  const totals = { devotion: 0, charm: 0, menace: 0, occult: 0 };
  for (const card of hand || []) {
    for (const k of STAT_KEYS) totals[k] += Number(card?.stats?.[k]) || 0;
  }
  return totals;
}

export function swapIntoHand(hand, bench, handId, benchId) {
  const hi = hand.findIndex(c => c.id === handId);
  const bi = bench.findIndex(c => c.id === benchId);
  if (hi < 0 || bi < 0) return { hand, bench, ok: false };
  const nextHand = hand.slice();
  const nextBench = bench.slice();
  const tmp = nextHand[hi];
  nextHand[hi] = nextBench[bi];
  nextBench[bi] = tmp;
  return { hand: nextHand, bench: nextBench, ok: true };
}

export function emptyBoard() {
  return Array.from({ length: BOARD * BOARD }, (_, i) => ({ i, ...rc(i), card: null }));
}

export function pickWeird(r) {
  const rand = typeof r === 'function' ? r : E.rng(String(r || 'weird'));
  const cell = rand.int ? rand.int(0, BOARD * BOARD - 1) : Math.floor(rand() * BOARD * BOARD);
  const spot = rand.pick ? rand.pick(WEIRD_SPOTS) : WEIRD_SPOTS[Math.floor(rand() * WEIRD_SPOTS.length)];
  return { cell, ...spot };
}

export function cloneMatch(state) {
  return structuredClone(state);
}

export function scoreOf(state) {
  let player = state.playerHand.length;
  let rival = state.rivalHand.length;
  for (const cell of state.board) {
    if (!cell.card) continue;
    if (cell.card.owner === 'player') player++;
    else rival++;
  }
  return { player, rival };
}

export function facingEdge(card, edge) {
  return card?.rot === 180 ? OPPOSITE[edge] : edge;
}

export function facingStat(card, edge) {
  return EDGES[facingEdge(card, edge)];
}

export function trickBag(state, who) {
  if (!state.tricks) state.tricks = emptyTricks();
  return state.tricks[who] || state.tricks.player;
}

export function emptyTrickSide(unlocked = ['smudge']) {
  const ids = Array.isArray(unlocked) && unlocked.length ? unlocked.slice() : ['smudge'];
  if (!ids.includes('smudge')) ids.unshift('smudge');
  return {
    unlocked: ids,
    used: {},
    usedBy: {},
    armed: null,
    armedCard: null,
    smudgePick: [],
    smudgeCount: ids.includes('fullSmudge') ? FULL_SMUDGE_EDGES : SMUDGE_EDGES,
  };
}

export function emptyTricks(playerUnlocked, rivalUnlocked) {
  return {
    player: emptyTrickSide(playerUnlocked),
    rival: emptyTrickSide(rivalUnlocked),
  };
}

export function trickUnlocked(bag, id) {
  if (id === 'fullSmudge') return (bag?.unlocked || []).includes('fullSmudge');
  if (id === 'smudge') return true;
  return (bag?.unlocked || []).includes(id);
}

export function trickAvailable(state, who, id, cardId) {
  if (!state || state.phase !== 'play' || state.turn !== who) return false;
  const bag = trickBag(state, who);
  if (id === 'fullSmudge') return false;
  if (followerBound(state)) {
    const card = cardId ? findSideCard(state, who, cardId) : carrierFor(state, who, id);
    if (!card || !cardHasTrick(card, id)) return false;
    if (trickSpent(bag, card, id)) return false;
    if (id === 'smudge' || id === 'upside') {
      const hand = who === 'player' ? state.playerHand : state.rivalHand;
      if (!hand.some(c => c.id === card.id)) return false;
    }
    if (id === 'pin') return state.board.some(c => c.card?.owner === who);
    if (id === 'switch') return state.board.filter(c => c.card).length >= 2;
    if (id === 'curdle') {
      const rivalCard = state.board.some(c => c.card && c.card.owner !== who);
      const weirdOpen = state.weird && !state.weird.suppressed;
      return rivalCard || weirdOpen;
    }
    return true;
  }
  if (!trickUnlocked(bag, id)) return false;
  if (bag.used[id]) return false;
  if (id === 'pin') return state.board.some(c => c.card?.owner === who);
  if (id === 'switch') return state.board.filter(c => c.card).length >= 2;
  if (id === 'curdle') {
    const rivalCard = state.board.some(c => c.card && c.card.owner !== who);
    const weirdOpen = state.weird && !state.weird.suppressed;
    return rivalCard || weirdOpen;
  }
  return true;
}

export function unlockReason(id, progress = {}) {
  const living = progress.living || 0;
  const hallTier = progress.hallTier || 0;
  const priest = !!progress.priest;
  const t = TRICK_CFG;
  if (id === 'smudge') return { ok: true, text: 'Yours from the first match. Two edges under the ink.' };
  if (id === 'upside') {
    const need = t.upsideFollowers ?? 3;
    return living >= need
      ? { ok: true, text: `Opened at ${need} living followers.` }
      : { ok: false, text: `Reach ${need} living followers.` };
  }
  if (id === 'pin') {
    const need = t.pinFollowers ?? 6;
    return living >= need
      ? { ok: true, text: `Opened at ${need} living followers.` }
      : { ok: false, text: `Reach ${need} living followers.` };
  }
  if (id === 'curdle') {
    const need = t.curdleFollowers ?? 8;
    if (priest || living >= need) return { ok: true, text: priest ? 'Opened when the hall ordained a Priest.' : `Opened at ${need} living followers.` };
    return { ok: false, text: `Ordain a Priest, or reach ${need} living followers.` };
  }
  if (id === 'fullSmudge') {
    const need = t.fullSmudgeFollowers ?? 12;
    const tier = t.fullSmudgeHallTier ?? 1;
    if (hallTier >= tier || living >= need) {
      return { ok: true, text: hallTier >= tier ? 'Opened when the hall took the Side Rooms.' : `Opened at ${need} living followers.` };
    }
    return { ok: false, text: `Fill the Back Room to ${need} living followers, or expand to the Side Rooms.` };
  }
  if (id === 'switch') {
    const need = t.switchFollowers ?? 15;
    const tier = t.switchHallTier ?? 2;
    if (hallTier >= tier || living >= need) {
      return { ok: true, text: hallTier >= tier ? 'Opened when the hall took the Long Hall.' : `Opened at ${need} living followers.` };
    }
    return { ok: false, text: `Reach ${need} living followers, or expand to the Long Hall.` };
  }
  return { ok: false, text: 'This trick is still in the tin.' };
}

export function trickUnlocks(progress = {}) {
  return TRICKS.filter(t => unlockReason(t.id, progress).ok).map(t => t.id);
}

export function rivalTrickIds(rival = {}, playerUnlocked = ['smudge']) {
  const hostility = Number(rival.hostility) || 0;
  const have = new Set(playerUnlocked || []);
  const ids = ['smudge'];
  const t = TRICK_CFG;
  if (hostility >= (t.rivalUpsideHostility ?? 40) && have.has('upside')) ids.push('upside');
  if (hostility >= (t.rivalPinHostility ?? 44) && have.has('pin')) ids.push('pin');
  if (hostility >= (t.rivalCurdleHostility ?? 50) && have.has('curdle')) ids.push('curdle');
  if (hostility >= (t.rivalFullSmudgeHostility ?? 55) && have.has('fullSmudge')) ids.push('fullSmudge');
  if (hostility >= (t.rivalSwitchHostility ?? 62) && have.has('switch')) ids.push('switch');
  return ids;
}

export function pickSmudgeEdges(seed, count = SMUDGE_EDGES) {
  const n = Math.max(0, Math.min(4, count | 0));
  if (n >= 4) return EDGE_ORDER.slice();
  const r = E.rng(String(seed || 'smudge'));
  const edges = EDGE_ORDER.slice();
  for (let i = edges.length - 1; i > 0; i--) {
    const j = r.int(0, i);
    const tmp = edges[i];
    edges[i] = edges[j];
    edges[j] = tmp;
  }
  return edges.slice(0, n).sort((a, b) => EDGE_ORDER.indexOf(a) - EDGE_ORDER.indexOf(b));
}

export function hiddenEdges(card) {
  return Array.isArray(card?.smudge?.edges) ? card.smudge.edges.slice() : [];
}

export function edgeHiddenFrom(card, edge, viewer) {
  if (!card || !viewer) return false;
  if (card.owner === viewer) return false;
  return hiddenEdges(card).includes(edge);
}

export function edgeValue(card, edge, cellIndex, weird) {
  const stat = facingStat(card, edge);
  let v = Number(card?.stats?.[stat]) || 0;
  if (card?.curdled) v = Math.max(0, v - CURDLE_PENALTY);
  if (weird && !weird.suppressed && cellIndex === weird.cell) {
    const hits = weird.edge ? weird.edge === edge : weird.stat === stat;
    if (hits) v += weird.bonus || WEIRD_BONUS;
  }
  return v;
}

export function neighbour(cellIndex, dir) {
  const { row, col } = rc(cellIndex);
  const r = row + dir.dr, c = col + dir.dc;
  if (r < 0 || c < 0 || r >= BOARD || c >= BOARD) return -1;
  return idx(r, c);
}

function other(who) { return who === 'player' ? 'rival' : 'player'; }

function capturesAgainst(state, fromIndex, who) {
  const from = state.board[fromIndex];
  if (!from?.card) return [];
  const hits = [];
  for (const dir of DIRS) {
    const n = neighbour(fromIndex, dir);
    if (n < 0) continue;
    const dest = state.board[n];
    if (!dest?.card || dest.card.owner === who) continue;
    if (dest.card.pinned) continue;
    const atk = edgeValue(from.card, dir.edge, fromIndex, state.weird);
    const def = edgeValue(dest.card, OPPOSITE[dir.edge], n, state.weird);
    if (atk > def) hits.push({ from: fromIndex, to: n, edge: dir.edge, atk, def, cardId: dest.card.id, name: dest.card.name });
  }
  return hits;
}

function applyFlips(state, hits, who) {
  for (const hit of hits) {
    const cell = state.board[hit.to];
    if (cell?.card) cell.card.owner = who;
  }
}

function revealAdjacentSmudges(state, cellIndex, who, events) {
  for (const dir of DIRS) {
    const n = neighbour(cellIndex, dir);
    if (n < 0) continue;
    const dest = state.board[n];
    if (!dest?.card?.smudge) continue;
    if (dest.card.owner === who) continue;
    const edges = hiddenEdges(dest.card);
    delete dest.card.smudge;
    events.push({ type: 'reveal', who, cell: n, cardId: dest.card.id, name: dest.card.name, edges });
  }
}

function clearPinsAfter(state, whoJustPlayed, events) {
  for (const cell of state.board) {
    if (cell.card?.pinned && cell.card.pinned.until === whoJustPlayed) {
      const name = cell.card.name;
      delete cell.card.pinned;
      events.push({ type: 'unpin', cell: cell.i, cardId: cell.card.id, name });
    }
  }
}

function cloneCard(c, owner) {
  return {
    ...c,
    stats: { ...c.stats },
    trick: c.trick ? { ...c.trick } : c.trick || null,
    owner,
    originalOwner: owner,
    rot: c.rot || 0,
  };
}

function sideCards(state, who) {
  const hand = who === 'player' ? state.playerHand : state.rivalHand;
  const board = (state.board || []).map(c => c.card).filter(c => c && (c.owner === who || c.originalOwner === who));
  return [...(hand || []), ...board];
}

function followerBound(state) {
  const cards = [
    ...(state?.playerHand || []),
    ...(state?.rivalHand || []),
    ...((state?.board || []).map(c => c.card).filter(Boolean)),
  ];
  return cards.some(c => trickIdOf(c));
}

function trickSpent(bag, card, trickId) {
  if (card?.id && bag?.usedBy?.[card.id]) return true;
  const key = trickId === 'fullSmudge' ? 'smudge' : trickId;
  return !!bag?.used?.[key];
}

function markTrickUsed(bag, card, trickId) {
  const key = trickId === 'fullSmudge' ? 'smudge' : trickId;
  bag.used[key] = true;
  if (card?.id) {
    if (!bag.usedBy) bag.usedBy = {};
    bag.usedBy[card.id] = true;
  }
}

function findSideCard(state, who, cardId) {
  if (!cardId) return null;
  return sideCards(state, who).find(c => c.id === cardId) || null;
}

function carrierFor(state, who, trickId) {
  const bag = trickBag(state, who);
  return sideCards(state, who).find(c => cardHasTrick(c, trickId) && !trickSpent(bag, c, trickId)) || null;
}

function tricksFromCards(cards) {
  const ids = [];
  for (const card of cards || []) {
    const id = trickIdOf(card);
    if (id && !ids.includes(id)) ids.push(id);
    if (id === 'fullSmudge' && !ids.includes('smudge')) ids.push('smudge');
  }
  if (!ids.includes('smudge') && (cards || []).some(c => cardHasTrick(c, 'smudge'))) ids.unshift('smudge');
  return ids;
}

export function createMatch({ playerHand, rivalHand, weird, first, seed, playerTricks, rivalTricks } = {}) {
  const r = E.rng(seed || 'parish');
  const state = {
    seed: seed || 'parish',
    board: emptyBoard(),
    playerHand: (playerHand || []).map(c => cloneCard(c, 'player')),
    rivalHand: (rivalHand || []).map(c => cloneCard(c, 'rival')),
    weird: weird || pickWeird(r),
    first: first || (r() < 0.5 ? 'player' : 'rival'),
    turn: null,
    phase: 'toss',
    score: { player: HAND, rival: HAND },
    log: [],
    biggest: { count: 0, chain: false, who: null, name: '', flips: [] },
    winner: null,
    tricks: emptyTricks(
      playerTricks || tricksFromCards(playerHand),
      rivalTricks || tricksFromCards(rivalHand),
    ),
  };
  state.turn = state.first;
  state.score = scoreOf(state);
  return state;
}

export function startPlay(state) {
  state.phase = 'play';
  state.turn = state.first;
  if (!state.tricks) state.tricks = emptyTricks();
  return state;
}

export function legalMoves(state, who = state.turn) {
  if (state.phase !== 'play') return [];
  const hand = who === 'player' ? state.playerHand : state.rivalHand;
  const empty = state.board.filter(c => !c.card).map(c => c.i);
  const moves = [];
  for (const card of hand) for (const cell of empty) moves.push({ cardId: card.id, cell, who });
  return moves;
}

export function isLegalMove(state, who, cardId, cell) {
  if (state.phase !== 'play' || state.turn !== who) return false;
  if (cell < 0 || cell >= state.board.length || state.board[cell].card) return false;
  const hand = who === 'player' ? state.playerHand : state.rivalHand;
  return hand.some(c => c.id === cardId);
}

function takeFromHand(state, who, cardId) {
  const key = who === 'player' ? 'playerHand' : 'rivalHand';
  const i = state[key].findIndex(c => c.id === cardId);
  if (i < 0) return null;
  return state[key].splice(i, 1)[0];
}

function noteBiggest(state, who, card, flips, chain) {
  if (flips.length > state.biggest.count || (flips.length === state.biggest.count && chain && !state.biggest.chain)) {
    state.biggest = { count: flips.length, chain, who, name: card.name, flips: flips.map(f => f.name) };
  }
}

export function armTrick(state, who, trickId, cardId) {
  if (state.phase !== 'play' || state.turn !== who) return { ok: false, error: 'Wait for your turn.', state, events: [] };
  const bag = trickBag(state, who);
  if (trickId !== 'smudge' && trickId !== 'upside') return { ok: false, error: 'Arm that trick by using it on the board.', state, events: [] };
  const boundCard = followerBound(state) ? (cardId || bag.armedCard) : null;
  if (followerBound(state)) {
    const card = findSideCard(state, who, boundCard);
    if (!card || !cardHasTrick(card, trickId)) return { ok: false, error: 'That follower does not carry this trick.', state, events: [] };
    if (trickSpent(bag, card, trickId) && bag.armed !== trickId) return { ok: false, error: 'That trick is spent or still locked.', state, events: [] };
  } else if (!trickAvailable(state, who, trickId) && bag.armed !== trickId) {
    return { ok: false, error: 'That trick is spent or still locked.', state, events: [] };
  }
  if (bag.armed === trickId && (!followerBound(state) || bag.armedCard === boundCard)) {
    bag.armed = null;
    bag.armedCard = null;
    bag.smudgePick = [];
    return { ok: true, state, events: [{ type: 'disarm', who, trick: trickId }] };
  }
  bag.armed = trickId;
  bag.armedCard = boundCard;
  if (trickId === 'smudge') {
    const carrier = boundCard ? findSideCard(state, who, boundCard) : null;
    bag.smudgeCount = carrier && trickIdOf(carrier) === 'fullSmudge' ? FULL_SMUDGE_EDGES
      : (bag.unlocked || []).includes('fullSmudge') && !followerBound(state) ? FULL_SMUDGE_EDGES
      : SMUDGE_EDGES;
  }
  if (trickId !== 'smudge') bag.smudgePick = [];
  return { ok: true, state, events: [{ type: 'arm', who, trick: trickId, cardId: boundCard }] };
}

export function setSmudgePick(state, who, edges) {
  const bag = trickBag(state, who);
  if (bag.armed !== 'smudge') return { ok: false, error: 'Arm Smudged Print first.', state };
  const need = bag.smudgeCount;
  if (need >= 4) {
    bag.smudgePick = EDGE_ORDER.slice();
    return { ok: true, state, edges: bag.smudgePick };
  }
  const clean = [...new Set((edges || []).filter(e => EDGE_ORDER.includes(e)))];
  if (clean.length > need) return { ok: false, error: `Ink only ${need} edges.`, state };
  bag.smudgePick = clean;
  return { ok: true, state, edges: clean };
}

export function pinCard(state, who, cellIndex, cardId) {
  const bag = trickBag(state, who);
  const carrier = followerBound(state) ? (cardId ? findSideCard(state, who, cardId) : (bag.armedCard ? findSideCard(state, who, bag.armedCard) : carrierFor(state, who, 'pin'))) : null;
  if (!trickAvailable(state, who, 'pin', carrier?.id)) return { ok: false, error: 'Pin It Down is not ready.', state, events: [] };
  const cell = state.board[cellIndex];
  if (!cell?.card || cell.card.owner !== who) return { ok: false, error: 'Pin one of your own Polaroids.', state, events: [] };
  if (cell.card.pinned) return { ok: false, error: 'That Polaroid is already pinned.', state, events: [] };
  cell.card.pinned = { by: who, until: other(who) };
  markTrickUsed(bag, carrier, 'pin');
  bag.armed = bag.armed === 'pin' ? null : bag.armed;
  bag.armedCard = bag.armed ? bag.armedCard : null;
  const events = [{ type: 'pin', who, cell: cellIndex, cardId: cell.card.id, name: cell.card.name, by: carrier?.id || null }];
  return { ok: true, state, events };
}

export function curdleTarget(state, who, target = {}) {
  const bag = trickBag(state, who);
  const carrier = followerBound(state) ? (target.cardId ? findSideCard(state, who, target.cardId) : (bag.armedCard ? findSideCard(state, who, bag.armedCard) : carrierFor(state, who, 'curdle'))) : null;
  if (!trickAvailable(state, who, 'curdle', carrier?.id)) return { ok: false, error: 'Curdle the Square is not ready.', state, events: [] };
  if (target.weird) {
    if (!state.weird || state.weird.suppressed) return { ok: false, error: 'The Weird Spot is already quiet.', state, events: [] };
    state.weird.suppressed = true;
    markTrickUsed(bag, carrier, 'curdle');
    bag.armed = bag.armed === 'curdle' ? null : bag.armed;
    bag.armedCard = bag.armed ? bag.armedCard : null;
    return { ok: true, state, events: [{ type: 'curdle', who, weird: true, name: state.weird.name, by: carrier?.id || null }] };
  }
  const cell = state.board[target.cell];
  if (!cell?.card || cell.card.owner === who) return { ok: false, error: 'Hex a rival Polaroid, or the Weird Spot.', state, events: [] };
  if (cell.card.curdled) return { ok: false, error: 'That Polaroid is already curdled.', state, events: [] };
  cell.card.curdled = true;
  markTrickUsed(bag, carrier, 'curdle');
  bag.armed = bag.armed === 'curdle' ? null : bag.armed;
  bag.armedCard = bag.armed ? bag.armedCard : null;
  return { ok: true, state, events: [{ type: 'curdle', who, cell: target.cell, cardId: cell.card.id, name: cell.card.name, by: carrier?.id || null }] };
}

export function switchCards(state, who, a, b, cardId) {
  const bag = trickBag(state, who);
  const carrier = followerBound(state) ? (cardId ? findSideCard(state, who, cardId) : (bag.armedCard ? findSideCard(state, who, bag.armedCard) : carrierFor(state, who, 'switch'))) : null;
  if (!trickAvailable(state, who, 'switch', carrier?.id)) return { ok: false, error: 'Switch the Board is not ready.', state, events: [] };
  if (a === b) return { ok: false, error: 'Pick two different squares.', state, events: [] };
  const left = state.board[a];
  const right = state.board[b];
  if (!left?.card || !right?.card) return { ok: false, error: 'Both squares need a Polaroid.', state, events: [] };
  const tmp = left.card;
  left.card = right.card;
  right.card = tmp;
  markTrickUsed(bag, carrier, 'switch');
  bag.armed = bag.armed === 'switch' ? null : bag.armed;
  bag.armedCard = bag.armed ? bag.armedCard : null;
  return {
    ok: true,
    state,
    events: [{ type: 'switch', who, a, b, leftId: left.card.id, rightId: right.card.id, leftName: left.card.name, rightName: right.card.name }],
  };
}

function consumePlaceTricks(state, who, card, cellIndex, opts, events) {
  const bag = trickBag(state, who);
  const armed = opts.trick || bag.armed;
  const upside = !!(opts.upside || armed === 'upside');
  const smudge = !!(opts.smudge || armed === 'smudge');
  const bound = followerBound(state);
  if (upside) {
    if (bound) {
      if (!cardHasTrick(card, 'upside') || trickSpent(bag, card, 'upside')) return { ok: false, error: 'Play Upside Down belongs to another follower, or is spent.' };
      if (bag.armedCard && bag.armedCard !== card.id) return { ok: false, error: 'Play that follower to use their trick.' };
    } else if (!trickUnlocked(bag, 'upside') || bag.used.upside) {
      return { ok: false, error: 'Play Upside Down is spent or still locked.' };
    }
    card.rot = 180;
    markTrickUsed(bag, card, 'upside');
    events.push({ type: 'upside', who, cell: cellIndex, cardId: card.id, name: card.name });
  } else {
    card.rot = card.rot || 0;
  }
  if (smudge) {
    if (bound) {
      if (!cardHasTrick(card, 'smudge') || trickSpent(bag, card, 'smudge')) return { ok: false, error: 'Smudged Print belongs to another follower, or is spent.' };
      if (bag.armedCard && bag.armedCard !== card.id) return { ok: false, error: 'Play that follower to use their trick.' };
    } else if (bag.used.smudge) {
      return { ok: false, error: 'Smudged Print is already spent.' };
    }
    const need = bound && trickIdOf(card) === 'fullSmudge' ? FULL_SMUDGE_EDGES : bag.smudgeCount;
    let edges = Array.isArray(opts.smudgeEdges) && opts.smudgeEdges.length ? opts.smudgeEdges.slice() : bag.smudgePick.slice();
    edges = [...new Set(edges.filter(e => EDGE_ORDER.includes(e)))];
    if (need >= 4) edges = EDGE_ORDER.slice();
    else if (edges.length !== need) edges = pickSmudgeEdges(`${state.seed}:smudge:${who}:${card.id}:${cellIndex}`, need);
    card.smudge = { edges, by: who };
    markTrickUsed(bag, card, 'smudge');
    events.push({ type: 'smudge', who, cell: cellIndex, cardId: card.id, name: card.name, edges, full: need >= 4 });
  }
  bag.armed = null;
  bag.armedCard = null;
  bag.smudgePick = [];
  return { ok: true };
}

export function placeCard(state, who, cardId, cellIndex, opts = {}) {
  if (!isLegalMove(state, who, cardId, cellIndex)) {
    return { ok: false, error: 'That Polaroid cannot go there.', state, events: [] };
  }
  const card = takeFromHand(state, who, cardId);
  card.owner = who;
  const events = [];
  const tricks = consumePlaceTricks(state, who, card, cellIndex, opts, events);
  if (!tricks.ok) {
    const key = who === 'player' ? 'playerHand' : 'rivalHand';
    state[key].push(card);
    return { ok: false, error: tricks.error, state, events: [] };
  }
  state.board[cellIndex].card = card;
  events.unshift({ type: 'place', who, cell: cellIndex, cardId: card.id, name: card.name, rot: card.rot || 0 });

  revealAdjacentSmudges(state, cellIndex, who, events);

  const initial = capturesAgainst(state, cellIndex, who);
  applyFlips(state, initial, who);
  for (const hit of initial) events.push({ type: 'flip', ...hit, who, chain: false });

  const allFlips = initial.slice();
  let chained = false;
  if (initial.length >= 2) {
    chained = true;
    events.push({ type: 'chain', who, count: initial.length });
    const queue = initial.map(h => h.to);
    const seen = new Set(queue);
    while (queue.length) {
      const from = queue.shift();
      const more = capturesAgainst(state, from, who);
      applyFlips(state, more, who);
      for (const hit of more) {
        events.push({ type: 'flip', ...hit, who, chain: true });
        allFlips.push(hit);
        if (!seen.has(hit.to)) { seen.add(hit.to); queue.push(hit.to); }
      }
    }
  }

  state.score = scoreOf(state);
  events.push({ type: 'score', ...state.score });
  noteBiggest(state, who, card, allFlips, chained);
  state.log.push({ who, cardId: card.id, name: card.name, cell: cellIndex, flips: allFlips.length, chain: chained, rot: card.rot || 0, smudge: !!card.smudge });

  if (opts.hold) {
    state.held = who;
    return { ok: true, state, events, flips: allFlips, chain: chained, held: true };
  }
  finishTurn(state, who, events);
  return { ok: true, state, events, flips: allFlips, chain: chained };
}

export function finishTurn(state, who = state.held || state.turn, events = []) {
  const actor = who || state.turn;
  state.held = null;
  const filled = state.board.every(c => c.card);
  if (filled) {
    state.phase = 'done';
    state.turn = null;
    const { player, rival } = state.score;
    state.winner = player > rival ? 'player' : rival > player ? 'rival' : 'draw';
    events.push({ type: 'done', winner: state.winner, ...state.score, biggest: state.biggest });
  } else if (state.phase === 'play') {
    state.turn = other(actor);
  }
  clearPinsAfter(state, actor, events);
  return { ok: true, state, events };
}

function redactCardFor(card, viewer) {
  if (!card) return card;
  const next = { ...card, stats: { ...card.stats } };
  if (card.owner === viewer) return next;
  for (const edge of hiddenEdges(card)) {
    const stat = facingStat(card, edge);
    next.stats[stat] = AI_UNKNOWN_EDGE;
  }
  return next;
}

export function redactMatch(state, viewer) {
  const sim = cloneMatch(state);
  sim.board = sim.board.map(cell => ({ ...cell, card: redactCardFor(cell.card, viewer) }));
  return sim;
}

function viewEdgeValue(state, card, edge, cellIndex, viewer) {
  if (edgeHiddenFrom(card, edge, viewer)) return AI_UNKNOWN_EDGE;
  return edgeValue(card, edge, cellIndex, state.weird);
}

function exposedWeakness(state, cellIndex, card, who) {
  let risk = 0;
  for (const dir of DIRS) {
    const n = neighbour(cellIndex, dir);
    if (n < 0) continue;
    if (state.board[n].card) continue;
    const v = viewEdgeValue(state, card, dir.edge, cellIndex, who);
    if (v <= 3) risk += 3 - v + 1;
  }
  return risk;
}

function weirdFit(state, cellIndex, card) {
  if (!state.weird || state.weird.suppressed || cellIndex !== state.weird.cell) return 0;
  const edge = state.weird.edge;
  if (edge) return edgeValue(card, edge, cellIndex, state.weird);
  return (Number(card.stats[state.weird.stat]) || 0) + (state.weird.bonus || WEIRD_BONUS);
}

export function scoreMove(state, who, cardId, cellIndex, opts = {}) {
  const view = redactMatch(state, who);
  const sim = view;
  const res = placeCard(sim, who, cardId, cellIndex, opts);
  if (!res.ok) return -Infinity;
  const card = (who === 'player' ? state.playerHand : state.rivalHand).find(c => c.id === cardId);
  const mine = who === 'player' ? res.state.score.player : res.state.score.rival;
  const theirs = who === 'player' ? res.state.score.rival : res.state.score.player;
  const flips = res.flips.length;
  let s = flips * 12 + (mine - theirs) * 3;
  if (res.chain) s += 8;
  s += weirdFit(state, cellIndex, card) * 1.4;
  s -= exposedWeakness(sim, cellIndex, sim.board[cellIndex].card, who) * 1.1;
  const corner = [0, 2, 6, 8].includes(cellIndex);
  const centre = cellIndex === 4;
  if (centre && flips === 0) s += 1.2;
  if (corner && flips === 0) s += 0.6;
  if (opts.upside || opts.trick === 'upside') s += 0.15;
  if (opts.smudge || opts.trick === 'smudge') s += 0.2;
  return s;
}

function bestPlace(state, who, opts = {}) {
  const moves = legalMoves(state, who);
  if (!moves.length) return null;
  const ranked = moves.map(m => ({ ...m, score: scoreMove(state, who, m.cardId, m.cell, opts) }))
    .sort((a, b) => b.score - a.score || a.cell - b.cell || String(a.cardId).localeCompare(String(b.cardId)));
  return ranked;
}

export function chooseAiMove(state, r) {
  const rand = typeof r === 'function' ? r : E.rng(String(r || state.seed + ':ai:' + state.log.length));
  const who = state.turn;
  const ranked = bestPlace(state, who);
  if (!ranked?.length) return null;
  // Slight imperfection: sometimes take the second or third readable line.
  const wobble = rand();
  let pick = ranked[0];
  if (ranked.length > 1 && wobble < 0.28) pick = ranked[1];
  else if (ranked.length > 2 && wobble < 0.4) pick = ranked[2];
  else if (ranked.length > 3 && wobble < 0.46) pick = ranked[3];
  return { cardId: pick.cardId, cell: pick.cell, who, score: pick.score };
}

function maybeAiPin(state, who) {
  if (!trickAvailable(state, who, 'pin')) return null;
  const foe = other(who);
  let best = null;
  for (const cell of state.board) {
    if (cell.card?.owner !== who || cell.card.pinned) continue;
    let threat = 0;
    for (const dir of DIRS) {
      const n = neighbour(cell.i, dir);
      if (n < 0 || state.board[n].card) continue;
      const def = edgeValue(cell.card, dir.edge, cell.i, state.weird);
      if (def <= 4) threat += 5 - def;
    }
    if (!best || threat > best.threat || (threat === best.threat && cell.i < best.cell)) best = { cell: cell.i, threat };
  }
  if (!best || best.threat < 2) return null;
  return best.cell;
}

function maybeAiCurdle(state, who) {
  if (!trickAvailable(state, who, 'curdle')) return null;
  let best = null;
  for (const cell of state.board) {
    if (!cell.card || cell.card.owner === who || cell.card.curdled) continue;
    const power = EDGE_ORDER.reduce((n, edge) => n + edgeValue(cell.card, edge, cell.i, state.weird), 0);
    if (!best || power > best.power || (power === best.power && cell.i < best.cell)) best = { cell: cell.i, power };
  }
  if (state.weird && !state.weird.suppressed) {
    const sit = state.board[state.weird.cell]?.card;
    if (sit && sit.owner !== who) return { cell: state.weird.cell };
    if (!sit && (!best || best.power < 18)) return { weird: true };
  }
  if (best && best.power >= 16) return { cell: best.cell };
  return null;
}

function maybeAiSwitch(state, who) {
  if (!trickAvailable(state, who, 'switch')) return null;
  const filled = state.board.filter(c => c.card);
  let best = null;
  const base = bestPlace(state, who)?.[0]?.score ?? -Infinity;
  for (let i = 0; i < filled.length; i++) {
    for (let j = i + 1; j < filled.length; j++) {
      const a = filled[i].i, b = filled[j].i;
      const sim = redactMatch(state, who);
      const swapped = switchCards(sim, who, a, b);
      if (!swapped.ok) continue;
      const next = bestPlace(sim, who)?.[0]?.score ?? -Infinity;
      const gain = next - base;
      if (!best || gain > best.gain || (gain === best.gain && (a < best.a || (a === best.a && b < best.b)))) best = { a, b, gain };
    }
  }
  if (!best || best.gain < 6) return null;
  return best;
}

export function chooseAiTurn(state, r) {
  const rand = typeof r === 'function' ? r : E.rng(String(r || state.seed + ':ai:' + state.log.length));
  const who = state.turn;
  const turn = { who, pin: null, curdle: null, swap: null, trick: null, smudgeEdges: null, cardId: null, cell: null };
  const pin = maybeAiPin(state, who);
  if (pin != null && rand() < 0.72) turn.pin = pin;
  const curdle = maybeAiCurdle(state, who);
  if (curdle && rand() < 0.64) turn.curdle = curdle;
  const swap = maybeAiSwitch(state, who);
  if (swap && rand() < 0.7) turn.swap = { a: swap.a, b: swap.b };

  const bag = trickBag(state, who);
  const plain = bestPlace(state, who)?.[0];
  let pick = plain;
  const bound = followerBound(state);
  const upsideCard = bound ? carrierFor(state, who, 'upside') : null;
  if (trickAvailable(state, who, 'upside', upsideCard?.id) && rand() < 0.55) {
    const flippedMoves = bestPlace(state, who, { trick: 'upside', upside: true }) || [];
    const flipped = bound && upsideCard ? flippedMoves.find(m => m.cardId === upsideCard.id) : flippedMoves[0];
    if (flipped && plain && flipped.score >= plain.score + 1.5) {
      pick = flipped;
      turn.trick = 'upside';
    }
  }
  const smudgeCard = bound ? carrierFor(state, who, 'smudge') : null;
  if (!turn.trick && trickAvailable(state, who, 'smudge', smudgeCard?.id) && rand() < 0.62) {
    const inkedMoves = bestPlace(state, who, { trick: 'smudge', smudge: true }) || [];
    const inked = bound && smudgeCard ? inkedMoves.find(m => m.cardId === smudgeCard.id) : inkedMoves[0];
    if (inked && (!pick || inked.score >= (pick.score || 0) - 1)) {
      pick = inked;
      turn.trick = 'smudge';
      const need = bound && smudgeCard && trickIdOf(smudgeCard) === 'fullSmudge' ? FULL_SMUDGE_EDGES : bag.smudgeCount;
      turn.smudgeEdges = pickSmudgeEdges(`${state.seed}:ai-smudge:${who}:${state.log.length}`, need);
    }
  }
  if (!pick) {
    const fallback = chooseAiMove(state, rand);
    if (!fallback) return null;
    pick = fallback;
  }
  turn.cardId = pick.cardId;
  turn.cell = pick.cell;
  turn.score = pick.score;
  return turn;
}

export function applyAiTurn(state, turn) {
  const events = [];
  if (!turn) return { ok: false, error: 'No move.', state, events };
  const who = turn.who || state.turn;
  if (turn.pin != null) {
    const res = pinCard(state, who, turn.pin);
    if (res.ok) events.push(...res.events);
  }
  if (turn.curdle) {
    const res = curdleTarget(state, who, turn.curdle);
    if (res.ok) events.push(...res.events);
  }
  if (turn.swap) {
    const res = switchCards(state, who, turn.swap.a, turn.swap.b);
    if (res.ok) events.push(...res.events);
  }
  const opts = {};
  if (turn.trick === 'upside') {
    opts.trick = 'upside';
    armTrick(state, who, 'upside', turn.cardId);
  }
  if (turn.trick === 'smudge') {
    opts.trick = 'smudge';
    opts.smudgeEdges = turn.smudgeEdges;
    armTrick(state, who, 'smudge', turn.cardId);
  }
  const placed = placeCard(state, who, turn.cardId, turn.cell, opts);
  if (!placed.ok) return { ...placed, events: [...events, ...placed.events] };
  return { ...placed, events: [...events, ...placed.events] };
}

export function resultLabel(winner) {
  if (winner === 'player') return 'Victory';
  if (winner === 'rival') return 'Defeat';
  if (winner === 'draw') return 'Draw';
  return '';
}

export function biggestLine(biggest) {
  if (!biggest || !biggest.count) return 'No follower changed sides. A quiet match.';
  const who = biggest.who === 'player' ? 'You' : 'They';
  const chain = biggest.chain ? ' Conversion Chain.' : '';
  const names = (biggest.flips || []).slice(0, 3).join(', ');
  return `${who} turned ${biggest.count} with ${biggest.name}.${chain}${names ? ' ' + names + '.' : ''}`;
}

export { STAT_KEYS };
