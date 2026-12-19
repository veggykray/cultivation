// The Parish Board — 3×3 Polaroid-flip rules.
// Pure and deterministic from its inputs: no DOM, no database.
// Practice matches never touch followers, contests, or the tin.
import { CONFIG, STAT_KEYS } from './config.js';
import * as E from './engine.js';

export const BOARD = CONFIG.parish?.board || 3;
export const HAND = CONFIG.parish?.handSize || 5;
export const WEIRD_BONUS = CONFIG.parish?.weirdBonus || 2;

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
  };
}

export function standInMember(seed, i, usedPortraits = []) {
  const rarity = i === 0 ? 'uncommon' : 'common';
  const m = E.genMember(`parish-standin:${seed}:${i}`, {
    id: `standin-${seed}-${i}`,
    rarity,
    usedPortraits,
    origin: { kind: 'parish-stand-in' },
  });
  m.standIn = true;
  return m;
}

export function padRoster(members, n, seed) {
  const living = (members || []).filter(m => m && m.status !== 'deceased');
  const used = living.map(m => (typeof m.portrait === 'string' ? m.portrait : m.portrait?.id)).filter(Boolean);
  const out = living.slice();
  let i = 0;
  while (out.length < n) {
    const m = standInMember(seed, i++, used);
    if (m.portrait) used.push(m.portrait);
    out.push(m);
  }
  return out;
}

export function pickStrongHand(members, n = HAND) {
  return (members || []).slice().sort((a, b) => E.power(b) - E.power(a) || String(a.id).localeCompare(String(b.id))).slice(0, n);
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

export function edgeValue(card, edge, cellIndex, weird) {
  const stat = EDGES[edge];
  let v = Number(card?.stats?.[stat]) || 0;
  if (weird && cellIndex === weird.cell && weird.stat === stat) v += weird.bonus || WEIRD_BONUS;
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

export function createMatch({ playerHand, rivalHand, weird, first, seed } = {}) {
  const r = E.rng(seed || 'parish');
  const state = {
    seed: seed || 'parish',
    board: emptyBoard(),
    playerHand: (playerHand || []).map(c => ({ ...c, stats: { ...c.stats }, owner: 'player', originalOwner: 'player' })),
    rivalHand: (rivalHand || []).map(c => ({ ...c, stats: { ...c.stats }, owner: 'rival', originalOwner: 'rival' })),
    weird: weird || pickWeird(r),
    first: first || (r() < 0.5 ? 'player' : 'rival'),
    turn: null,
    phase: 'toss',
    score: { player: HAND, rival: HAND },
    log: [],
    biggest: { count: 0, chain: false, who: null, name: '', flips: [] },
    winner: null,
  };
  state.turn = state.first;
  state.score = scoreOf(state);
  return state;
}

export function startPlay(state) {
  state.phase = 'play';
  state.turn = state.first;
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

export function placeCard(state, who, cardId, cellIndex) {
  if (!isLegalMove(state, who, cardId, cellIndex)) {
    return { ok: false, error: 'That Polaroid cannot go there.', state, events: [] };
  }
  const card = takeFromHand(state, who, cardId);
  card.owner = who;
  state.board[cellIndex].card = card;
  const events = [{ type: 'place', who, cell: cellIndex, cardId: card.id, name: card.name }];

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
  state.log.push({ who, cardId: card.id, name: card.name, cell: cellIndex, flips: allFlips.length, chain: chained });

  const filled = state.board.every(c => c.card);
  if (filled) {
    state.phase = 'done';
    state.turn = null;
    const { player, rival } = state.score;
    state.winner = player > rival ? 'player' : rival > player ? 'rival' : 'draw';
    events.push({ type: 'done', winner: state.winner, ...state.score, biggest: state.biggest });
  } else {
    state.turn = other(who);
  }
  return { ok: true, state, events, flips: allFlips, chain: chained };
}

function exposedWeakness(state, cellIndex, card, who) {
  let risk = 0;
  for (const dir of DIRS) {
    const n = neighbour(cellIndex, dir);
    if (n < 0) continue;
    if (state.board[n].card) continue;
    const v = edgeValue(card, dir.edge, cellIndex, state.weird);
    if (v <= 3) risk += 3 - v + 1;
  }
  return risk;
}

function weirdFit(state, cellIndex, card) {
  if (!state.weird || cellIndex !== state.weird.cell) return 0;
  return (Number(card.stats[state.weird.stat]) || 0) + (state.weird.bonus || WEIRD_BONUS);
}

export function scoreMove(state, who, cardId, cellIndex) {
  const sim = cloneMatch(state);
  const res = placeCard(sim, who, cardId, cellIndex);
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
  return s;
}

export function chooseAiMove(state, r) {
  const rand = typeof r === 'function' ? r : E.rng(String(r || state.seed + ':ai:' + state.log.length));
  const who = state.turn;
  const moves = legalMoves(state, who);
  if (!moves.length) return null;
  const ranked = moves.map(m => ({ ...m, score: scoreMove(state, who, m.cardId, m.cell) }))
    .sort((a, b) => b.score - a.score || a.cell - b.cell || String(a.cardId).localeCompare(String(b.cardId)));
  // Slight imperfection: sometimes take the second or third readable line.
  const wobble = rand();
  let pick = ranked[0];
  if (ranked.length > 1 && wobble < 0.28) pick = ranked[1];
  else if (ranked.length > 2 && wobble < 0.4) pick = ranked[2];
  else if (ranked.length > 3 && wobble < 0.46) pick = ranked[3];
  return { cardId: pick.cardId, cell: pick.cell, who, score: pick.score };
}

export function resultLabel(winner) {
  if (winner === 'player') return 'Victory';
  if (winner === 'rival') return 'Defeat';
  if (winner === 'draw') return 'Draw';
  return '';
}

export function biggestLine(biggest) {
  if (!biggest || !biggest.count) return 'No Polaroid changed halls. A quiet night on the baize.';
  const who = biggest.who === 'player' ? 'You' : 'They';
  const chain = biggest.chain ? ' Conversion Chain.' : '';
  const names = (biggest.flips || []).slice(0, 3).join(', ');
  return `${who} turned ${biggest.count} with ${biggest.name}.${chain}${names ? ' ' + names + '.' : ''}`;
}

export { STAT_KEYS };
