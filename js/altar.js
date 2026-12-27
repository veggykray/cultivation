// Siege the Altar — 4×4 stat-pressure Polaroid match.
// Pure and deterministic from its inputs: no DOM, no database.
import { STAT_KEYS, STAT_LABELS } from './config.js';
import { rng, hash, memberStats, lifeState } from './engine.js';
import { CARD_POOL } from './altar-roster.js';
import { ALTAR_BURN_GEAR_NAME } from './weapons.js';
import {
  PAIR_MOVES, fxNeedsTarget, isFxMove, validFxTargets, fxTargetPrompt, applyFxMove,
} from './altar-fx.js';

export { CARD_POOL, PAIR_MOVES };

export const BOARD_SIZE = 4;
export const DECK_SIZE = 10;
export const HAND_SIZE = 10;
export const TURNS_EACH = 8;
export const TITLE = 'Siege the Altar';
export const SIEGE_MIN_FOLLOWERS = 8;
export const SIEGE_WEAK_MSG = "You're not strong enough — you need at least 8 followers.";

export const ALTAR_SQUARES = [
  { row: 1, col: 1, stat: 'devotion', label: 'DEVOTION', corner: { row: 0, col: 0 } },
  { row: 1, col: 2, stat: 'charm', label: 'CHARM', corner: { row: 0, col: 3 } },
  { row: 2, col: 1, stat: 'menace', label: 'MENACE', corner: { row: 3, col: 0 } },
  { row: 2, col: 2, stat: 'occult', label: 'OCCULT', corner: { row: 3, col: 3 } },
];

const ORTHO = [[-1, 0], [1, 0], [0, -1], [0, 1]];

const LEGACY_TARGET_MOVES = new Set(['hush-the-pew', 'rough-shove', 'seance', 'drag-under', 'mark-of-sin', 'backhander', 'patch-up', 'tangled-thread']);

export function hasSpecialMove(card) {
  return !!(card?.move?.id);
}

function needsTarget(card) {
  const id = card?.move?.id;
  return !!id && (LEGACY_TARGET_MOVES.has(id) || fxNeedsTarget(id));
}

export function cloneMatch(match) {
  return structuredClone(match);
}

export function idx(row, col) {
  return row * BOARD_SIZE + col;
}

export function inBounds(row, col) {
  return row >= 0 && row < BOARD_SIZE && col >= 0 && col < BOARD_SIZE;
}

export function isCentre(row, col) {
  return (row === 1 || row === 2) && (col === 1 || col === 2);
}

export function isCorner(row, col) {
  return (row === 0 || row === 3) && (col === 0 || col === 3);
}

export function isOuterEdge(row, col) {
  return row === 0 || row === 3 || col === 0 || col === 3;
}

export function altarAt(row, col) {
  return ALTAR_SQUARES.find(a => a.row === row && a.col === col) || null;
}

export function cardById(id) {
  return CARD_POOL.find(c => c.id === id) || null;
}

function shuffle(list, rand) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function instantiate(def, owner) {
  const src = typeof def === 'string' ? cardById(def) : def;
  if (!src) throw new Error('Unknown altar card ' + def);
  const stats = { ...src.stats };
  return {
    id: src.id,
    uid: owner + ':' + src.id,
    name: src.name,
    person: src.person,
    owner,
    stats,
    baseStats: { ...stats },
    move: src.move ? { ...src.move } : null,
    burned: false,
    portrait: src.portrait,
    portraitPath: src.portraitPath,
    portraitProvider: src.portraitProvider,
    memberId: src.memberId || null,
    rarity: src.rarity,
    silenced: false,
    locked: false,
    hymnSwell: false,
    sweetTalk: false,
    buffs: [],
    curedTargets: [],
    row: null,
    col: null,
  };
}

function rollDie(rand) {
  return 1 + Math.floor(rand() * 6);
}

export function rollOpening(rand) {
  const rolls = [];
  let player = 0;
  let ai = 0;
  do {
    player = rollDie(rand);
    ai = rollDie(rand);
    rolls.push({ player, ai, tied: player === ai });
  } while (player === ai);
  return { player, ai, winner: player > ai ? 'player' : 'ai', rolls };
}

export function firstRollLine(firstRoll, rivalName = 'The rival', playerName = 'You') {
  if (!firstRoll) return '';
  const them = rivalName || 'The rival';
  const you = String(playerName || 'You').trim() || 'You';
  const YOU = you.toUpperCase();
  const rolled = `${YOU} ROLLED ${firstRoll.player} · ${String(them).toUpperCase()} ROLLED ${firstRoll.ai}`;
  if (!firstRoll.goesFirst) {
    if (firstRoll.winner === 'player') return `${rolled} — ${YOU} WON THE ROLL`;
    if (firstRoll.winner === 'ai') return `${rolled} — THEY WON THE ROLL`;
    return rolled;
  }
  if (firstRoll.goesFirst === 'player') {
    return firstRoll.winner === 'player'
      ? `${rolled} — ${YOU} GO FIRST`
      : `${rolled} — THEY LET YOU GO FIRST`;
  }
  return firstRoll.winner === 'ai'
    ? `${rolled} — THEY GO FIRST`
    : `${rolled} — ${YOU} GO SECOND`;
}

export function aiOpeningChoice(match) {
  const roll = match?.firstRoll;
  if (!roll || roll.winner !== 'ai') return null;
  // Strategic: take the opening lay and occupy a centre square first.
  return 'rival';
}

export function chooseOpening(match, first) {
  const next = cloneMatch(match);
  if (!next || next.phase !== 'opening' || !next.firstRoll || next.firstRoll.player === next.firstRoll.ai) {
    return { ok: false, code: 'opening', match };
  }
  const firstSide = first === 'rival' || first === 'ai' ? 'rival' : first === 'player' ? 'player' : null;
  if (!firstSide) return { ok: false, code: 'choice', match };
  next.turn = firstSide;
  next.phase = 'play';
  next.firstRoll = {
    ...next.firstRoll,
    goesFirst: firstSide,
    chooser: next.firstRoll.winner === 'ai' ? 'ai' : 'player',
  };
  const line = firstRollLine(next.firstRoll, next.rivalName);
  next.log.push({ who: 'table', text: line });
  next.flash = line;
  next.lastPlay = line;
  return { ok: true, match: next };
}

function describeSquare(row, col) {
  const altar = altarAt(row, col);
  if (altar) return `the ${altar.label} centre`;
  if (row === 0 && col === 0) return 'the top-left corner';
  if (row === 0 && col === 3) return 'the top-right corner';
  if (row === 3 && col === 0) return 'the bottom-left corner';
  if (row === 3 && col === 3) return 'the bottom-right corner';
  if (row === 0) return 'the top edge';
  if (row === 3) return 'the bottom edge';
  if (col === 0) return 'the left edge';
  if (col === 3) return 'the right edge';
  return `square ${row + 1},${col + 1}`;
}

function ownerWord(owner, match) {
  if (owner === 'player') return 'You';
  return match?.rivalName || 'They';
}

function findByUid(match, uid) {
  if (!uid) return null;
  return match.board.find(c => c && c.uid === uid) || null;
}

function patchBuffOf(card) {
  return (card?.buffs || []).find(b => b && typeof b === 'object' && b.source === 'patch-up') || null;
}

function snapshotScore(match) {
  return scoreAltar(match);
}

function altarShiftLines(before, after, match) {
  const lines = [];
  for (const sq of after.squares) {
    const prev = before.squares.find(s => s.stat === sq.stat);
    if (!prev || prev.owner === sq.owner) continue;
    if (sq.owner === 'player') {
      lines.push(`You took ${sq.label} (${sq.pressure.player}–${sq.pressure.rival}).`);
    } else if (sq.owner === 'rival') {
      lines.push(`${match?.rivalName || 'They'} took ${sq.label} (${sq.pressure.rival}–${sq.pressure.player}).`);
    } else {
      lines.push(`${sq.label} is tied (${sq.pressure.player}–${sq.pressure.rival}).`);
    }
  }
  return lines;
}

function recordPlay(match, owner, card, row, col, before, detail) {
  const bits = [`${ownerWord(owner, match)} laid ${card.name} on ${describeSquare(row, col)}.`];
  if (detail) bits.push(detail);
  bits.push(...altarShiftLines(before, snapshotScore(match), match));
  const text = bits.join(' ');
  match.lastPlay = text;
  match.flash = text;
  match.log.push({ who: owner, text });
  return text;
}

function drawOne(match, owner) {
  const deck = owner === 'player' ? match.playerDeck : match.rivalDeck;
  const hand = owner === 'player' ? match.playerHand : match.rivalHand;
  if (!deck.length) return null;
  const card = deck.shift();
  hand.push(card);
  return card;
}

export function seatCard(match, cardId, owner, row, col) {
  const next = cloneMatch(match);
  const card = instantiate(cardById(cardId) || cardId, owner);
  setCard(next, row, col, card);
  return next;
}

function pickMixedDeck(rand, used) {
  const want = [
    { rarities: ['common'], n: 3 },
    { rarities: ['uncommon'], n: 2 },
    { rarities: ['rare'], n: 2 },
    { rarities: ['epic'], n: 2 },
    { rarities: ['legendary', 'mythic'], n: 1 },
  ];
  const picked = [];
  for (const slot of want) {
    const pool = shuffle(CARD_POOL.filter(c => slot.rarities.includes(c.rarity) && !used.has(c.id)), rand);
    for (const card of pool.slice(0, slot.n)) {
      picked.push(card);
      used.add(card.id);
    }
  }
  while (picked.length < DECK_SIZE) {
    const rest = shuffle(CARD_POOL.filter(c => !used.has(c.id)), rand);
    if (!rest.length) break;
    picked.push(rest[0]);
    used.add(rest[0].id);
  }
  for (let i = 0; i < picked.length && picked.filter(c => c.move).length < 4; i++) {
    if (picked[i].move) continue;
    const swap = shuffle(CARD_POOL.filter(c => c.move && !used.has(c.id)), rand)[0];
    if (!swap) break;
    used.delete(picked[i].id);
    used.add(swap.id);
    picked[i] = swap;
  }
  return shuffle(picked, rand);
}

export function siegeEligible(member, day = 0) {
  if (!member) return false;
  if (member.status === 'deceased' || member.status === 'retired') return false;
  if (lifeState(member, day).dead) return false;
  return true;
}

export function siegeMoveFor(member) {
  const rarity = member?.rarity || 'common';
  const pool = CARD_POOL.filter(c => c.rarity === rarity && c.move?.id);
  if (!pool.length) return null;
  const key = String(member?.id || member?.seed || member?.name || 'follower');
  return { ...pool[hash('siege-move:' + key) % pool.length].move };
}

export function cardFromFollower(member) {
  const stats = memberStats(member);
  return {
    id: member.id,
    memberId: member.id,
    name: member.name,
    person: member.name,
    stats,
    move: siegeMoveFor(member),
    portrait: member.portrait,
    portraitPath: member.portraitPath,
    portraitProvider: member.portraitProvider,
    rarity: member.rarity || 'common',
  };
}

export function siegeBonusLine(member) {
  const move = siegeMoveFor(member);
  if (!move) return 'Siege card: no special move';
  return `Siege card: ${move.name} — ${move.text}`;
}

export function buildSiegeDeck(members, { day = 0, pad = false, seed = 'siege-deck' } = {}) {
  const living = (members || []).filter(m => siegeEligible(m, day));
  living.sort((a, b) => {
    const pa = STAT_KEYS.reduce((n, k) => n + (memberStats(a)[k] || 0), 0);
    const pb = STAT_KEYS.reduce((n, k) => n + (memberStats(b)[k] || 0), 0);
    return pb - pa || String(a.id).localeCompare(String(b.id));
  });
  const cards = living.slice(0, DECK_SIZE).map(cardFromFollower);
  if (pad && cards.length < SIEGE_MIN_FOLLOWERS) {
    const used = new Set(cards.map(c => c.id));
    const rand = rng(seed);
    const pool = CARD_POOL.filter(c => !used.has(c.id));
    while (cards.length < SIEGE_MIN_FOLLOWERS && pool.length) {
      const i = Math.floor(rand() * pool.length);
      const pick = pool.splice(i, 1)[0];
      cards.push(pick);
    }
  }
  return cards;
}

export function createMatch({ seed = 'altar', playerDeck, rivalDeck, rivalName = 'The rival' } = {}) {
  const rand = rng(seed);
  let pSrc;
  let rSrc;
  if (playerDeck && rivalDeck) {
    pSrc = playerDeck;
    rSrc = rivalDeck;
  } else {
    const used = new Set();
    pSrc = pickMixedDeck(rand, used);
    rSrc = pickMixedDeck(rand, used);
  }
  const firstRoll = rollOpening(rand);
  const match = {
    seed: String(seed),
    board: Array.from({ length: 16 }, () => null),
    playerDeck: pSrc.map(c => instantiate(c, 'player')),
    rivalDeck: rSrc.map(c => instantiate(c, 'rival')),
    playerHand: [],
    rivalHand: [],
    firstRoll,
    turn: null,
    turnsTaken: { player: 0, rival: 0 },
    phase: 'opening',
    pending: null,
    log: [],
    flash: '',
    lastPlay: '',
    revealed: { player: [], rival: [] },
    winner: null,
    result: null,
    placed: 0,
    lighterSpent: false,
  };
  const deal = Math.min(HAND_SIZE, match.playerDeck.length, match.rivalDeck.length);
  for (let i = 0; i < deal; i++) {
    drawOne(match, 'player');
    drawOne(match, 'rival');
  }
  match.log.push({ who: 'table', text: 'The altar is chalked. Capture the four centre squares.' });
  match.rivalName = rivalName;
  match.flash = 'The dice decide who goes first.';
  match.lastPlay = '';
  return match;
}

export function cardAt(match, row, col) {
  if (!inBounds(row, col)) return null;
  return match.board[idx(row, col)];
}

function setCard(match, row, col, card) {
  match.board[idx(row, col)] = card;
  if (card) {
    card.row = row;
    card.col = col;
  }
}

function handOf(match, owner) {
  return owner === 'player' ? match.playerHand : match.rivalHand;
}

function deckOf(match, owner) {
  return owner === 'player' ? match.playerDeck : match.rivalDeck;
}

function other(owner) {
  return owner === 'player' ? 'rival' : 'player';
}

export function effectiveStats(card) {
  if (!card) return { devotion: 0, charm: 0, menace: 0, occult: 0 };
  if (card.silenced) return { devotion: 0, charm: 0, menace: 0, occult: 0 };
  const out = {};
  for (const k of STAT_KEYS) out[k] = Math.max(0, Number(card.stats[k]) || 0);
  return out;
}

export function effectiveStat(card, stat) {
  return effectiveStats(card)[stat] || 0;
}

function bump(card, stat, delta) {
  if (!card || card.silenced) return;
  card.stats[stat] = Math.max(0, (Number(card.stats[stat]) || 0) + delta);
}

function bumpAll(card, delta) {
  for (const k of STAT_KEYS) bump(card, k, delta);
}

function orthoNeighbours(row, col) {
  return ORTHO.map(([dr, dc]) => ({ row: row + dr, col: col + dc })).filter(p => inBounds(p.row, p.col));
}

export function contributorsFor(altar) {
  const cells = [{ row: altar.row, col: altar.col, kind: 'on' }];
  for (const n of orthoNeighbours(altar.row, altar.col)) cells.push({ ...n, kind: 'adj' });
  cells.push({ ...altar.corner, kind: 'corner' });
  return cells;
}

export function feedsFrom(row, col) {
  return ALTAR_SQUARES.filter(altar => contributorsFor(altar).some(c => c.row === row && c.col === col));
}

function sitsOnAltar(card, altar) {
  return !!card && card.row === altar.row && card.col === altar.col;
}

function contributionOf(card, altar) {
  if (!card) return 0;
  let n = effectiveStat(card, altar.stat);
  if (sitsOnAltar(card, altar)) n *= 2;
  if (card.hymnSwell) n *= 2;
  if (card.sweetTalk && altar.stat === 'charm' && feedsFrom(card.row, card.col).some(a => a.stat === 'charm')) n += 1;
  return n;
}

export function scoreAltar(match) {
  const squares = ALTAR_SQUARES.map(altar => {
    const pressure = { player: 0, rival: 0 };
    const parts = [];
    for (const cell of contributorsFor(altar)) {
      const card = cardAt(match, cell.row, cell.col);
      if (!card) continue;
      const amount = contributionOf(card, altar);
      pressure[card.owner] += amount;
      parts.push({
        row: cell.row, col: cell.col, kind: cell.kind, owner: card.owner, amount, name: card.name,
        doubled: cell.kind === 'on',
      });
    }
    let owner = 'tied';
    if (pressure.player > pressure.rival) owner = 'player';
    else if (pressure.rival > pressure.player) owner = 'rival';
    return { ...altar, pressure, owner, parts };
  });
  const control = { player: 0, rival: 0, tied: 0 };
  const total = { player: 0, rival: 0 };
  for (const sq of squares) {
    control[sq.owner] += 1;
    total.player += sq.pressure.player;
    total.rival += sq.pressure.rival;
  }
  return { squares, control, total, net: total.player - total.rival };
}

export function trayShown(square, owner) {
  const you = square?.pressure?.player ?? 0;
  const them = square?.pressure?.rival ?? 0;
  const tied = !square || square.owner === 'tied';
  const value = owner === 'rival' ? them : you;
  return {
    value,
    you,
    them,
    lit: !tied && square.owner === owner,
    tied,
    leading: square?.owner || 'tied',
  };
}

export function siegeCashDiff(score) {
  return Math.abs((score?.total?.player || 0) - (score?.total?.rival || 0));
}

export function siegeStealWanted(score, winner) {
  if (winner !== 'player') return 0;
  if ((score?.control?.player || 0) === 4 && (score?.control?.rival || 0) === 0) return 2;
  return 1;
}

export function trayTooltip(square) {
  if (!square) return '';
  const you = square.pressure?.player ?? 0;
  const them = square.pressure?.rival ?? 0;
  const tag = square.owner === 'player' ? 'Yours' : square.owner === 'rival' ? 'Theirs' : 'Tied';
  const label = square.label ? square.label[0] + square.label.slice(1).toLowerCase() : square.stat;
  const lines = [`${label}: You ${you} – Them ${them} (${tag})`];
  for (const part of square.parts || []) {
    const mark = part.kind === 'on' || part.doubled ? ' (centre ×2)' : '';
    lines.push(`${part.name}${mark}: +${part.amount}`);
  }
  return lines.join('\n');
}

export function previewFeeds(card, row, col) {
  if (!card) return [];
  const ghost = { ...card, stats: { ...card.stats }, row, col, hymnSwell: false, sweetTalk: false, silenced: false };
  return feedsFrom(row, col).map(altar => ({
    row: altar.row,
    col: altar.col,
    stat: altar.stat,
    label: STAT_LABELS[altar.stat],
    amount: contributionOf(ghost, altar),
  }));
}

export function legalSquares(match) {
  if (!match || match.phase === 'done' || match.phase === 'opening') return [];
  const out = [];
  for (let row = 0; row < BOARD_SIZE; row++) {
    for (let col = 0; col < BOARD_SIZE; col++) {
      if (!cardAt(match, row, col)) out.push({ row, col });
    }
  }
  return out;
}

function enemyCanAffect(card) {
  return card && !card.locked;
}

function adjacentCards(match, row, col, pred) {
  return orthoNeighbours(row, col).map(p => cardAt(match, p.row, p.col)).filter(c => c && (!pred || pred(c)));
}

export function validTargets(match, owner, placed) {
  const moveId = placed?.move?.id;
  if (!placed || !moveId) return [];
  if (fxNeedsTarget(moveId)) return validFxTargets(match, owner, placed);
  if (!LEGACY_TARGET_MOVES.has(moveId)) return [];
  const { row, col } = placed;
  if (moveId === 'hush-the-pew' || moveId === 'backhander') {
    return adjacentCards(match, row, col, c => c.owner !== owner && enemyCanAffect(c)).map(c => ({ row: c.row, col: c.col }));
  }
  if (moveId === 'drag-under') {
    return adjacentCards(match, row, col, c => c.owner !== owner && enemyCanAffect(c)).map(c => ({ row: c.row, col: c.col }));
  }
  if (moveId === 'rough-shove') {
    const out = [];
    for (const enemy of adjacentCards(match, row, col, c => c.owner !== owner && enemyCanAffect(c))) {
      const dest = shoveDest(placed, enemy);
      if (dest) out.push({ row: enemy.row, col: enemy.col, dest });
    }
    return out;
  }
  if (moveId === 'seance') {
    return adjacentCards(match, row, col).map(c => ({ row: c.row, col: c.col }));
  }
  if (moveId === 'patch-up') {
    return adjacentCards(match, row, col, c => c.owner === owner).map(c => ({ row: c.row, col: c.col }));
  }
  if (moveId === 'mark-of-sin') {
    return ALTAR_SQUARES.map(a => cardAt(match, a.row, a.col)).filter(c => c && c.owner !== owner && enemyCanAffect(c)).map(c => ({ row: c.row, col: c.col }));
  }
  if (moveId === 'tangled-thread') {
    const occupied = [];
    for (let r = 0; r < BOARD_SIZE; r++) {
      const c = cardAt(match, r, col);
      if (c) occupied.push(c);
    }
    const pairs = [];
    for (let i = 0; i < occupied.length; i++) {
      for (let j = i + 1; j < occupied.length; j++) {
        const a = occupied[i];
        const b = occupied[j];
        if (owner !== a.owner && a.locked) continue;
        if (owner !== b.owner && b.locked) continue;
        pairs.push({ a: { row: a.row, col: a.col }, b: { row: b.row, col: b.col } });
      }
    }
    return pairs;
  }
  return [];
}

function shoveDest(from, enemy) {
  const dr = enemy.row - from.row;
  const dc = enemy.col - from.col;
  if (Math.abs(dr) + Math.abs(dc) !== 1) return null;
  const row = enemy.row + dr;
  const col = enemy.col + dc;
  if (!inBounds(row, col)) return null;
  return { row, col };
}

function highestStatKey(card) {
  const stats = effectiveStats(card);
  let best = STAT_KEYS[0];
  for (const k of STAT_KEYS) if (stats[k] > stats[best]) best = k;
  return best;
}

function logMove(match, owner, text) {
  match.flash = text;
}

function applyAutoMove(match, placed) {
  if (!hasSpecialMove(placed) || placed.burned) {
    logMove(match, placed.owner, `${placed.name} has no special move to play.`);
    return;
  }
  if (isFxMove(placed.move.id)) {
    applyFxMove(match, placed, null);
    return;
  }
  const owner = placed.owner;
  const { row, col } = placed;
  const id = placed.move.id;
  if (id === 'tolling-bell') {
    bump(placed, 'devotion', 2);
    for (const ally of adjacentCards(match, row, col, c => c.owner === owner)) bump(ally, 'devotion', 2);
    logMove(match, owner, `${placed.name} played Tolling Bell: +2 Devotion to this card and adjacent allies.`);
    return;
  }
  if (id === 'red-tape') {
    placed.locked = true;
    logMove(match, owner, `${placed.name} played Red Tape: this square is locked.`);
    return;
  }
  if (id === 'last-orders') {
    for (let c = 0; c < BOARD_SIZE; c++) {
      const card = cardAt(match, row, c);
      if (card && card.owner !== owner && enemyCanAffect(card)) bumpAll(card, -2);
    }
    logMove(match, owner, `${placed.name} played Last Orders: enemy cards in this row lose 2 from every stat.`);
    return;
  }
  if (id === 'hymn-swell') {
    if (isOuterEdge(row, col)) {
      placed.hymnSwell = true;
      placed.buffs.push('hymn-swell');
      logMove(match, owner, `${placed.name} played Hymn Swell: pressure from this edge card is doubled.`);
    } else {
      logMove(match, owner, `${placed.name}: Hymn Swell stays quiet off the outer edge.`);
    }
    return;
  }
  if (id === 'closed-shop') {
    if (isCentre(row, col)) {
      bump(placed, 'menace', 3);
      placed.buffs.push('closed-shop');
      logMove(match, owner, `${placed.name} played Closed Shop: +3 Menace on the altar.`);
    } else {
      logMove(match, owner, `${placed.name}: Closed Shop needs a centre square.`);
    }
    return;
  }
  if (id === 'second-sight') {
    bump(placed, 'occult', 1);
    const foe = other(owner);
    const hand = handOf(match, foe);
    const seen = hand.slice(0, 2).map(c => c.uid);
    match.revealed[foe] = [...new Set([...(match.revealed[foe] || []), ...seen])];
    logMove(match, owner, `${placed.name} played Second Sight: ${seen.length} rival card${seen.length === 1 ? '' : 's'} turned face-up, and this card gains +1 Occult.`);
    return;
  }
  if (id === 'blood-bond') {
    const n = adjacentCards(match, row, col, c => c.owner === owner).length;
    if (n) bumpAll(placed, 2 * n);
    logMove(match, owner, `${placed.name} played Blood Bond: +${2 * n} to all stats from ${n} adjacent ${n === 1 ? 'ally' : 'allies'}.`);
    return;
  }
  if (id === 'lantern-beam') {
    for (let r = 0; r < BOARD_SIZE; r++) {
      const card = cardAt(match, r, col);
      if (!card) continue;
      if (card.owner === owner) {
        bump(card, 'devotion', 1);
        bump(card, 'menace', 1);
      } else if (enemyCanAffect(card)) {
        bump(card, 'devotion', -1);
        bump(card, 'menace', -1);
      }
    }
    logMove(match, owner, `${placed.name} played Lantern Beam: allies in this column gain 1 Devotion and 1 Menace, enemies lose 1.`);
    return;
  }
  if (id === 'cleaver') {
    const notes = [];
    const strippedPatch = new Set();
    const hit = adjacentCards(match, row, col, c => c.owner !== owner && enemyCanAffect(c));
    const stripPatch = (ally, caster) => {
      if (!ally || strippedPatch.has(ally.uid)) return;
      const buff = patchBuffOf(ally);
      if (!buff) return;
      strippedPatch.add(ally.uid);
      const amount = Number(buff.amount) || 2;
      for (const k of STAT_KEYS) {
        ally.stats[k] = Math.max(0, (Number(ally.stats[k]) || 0) - amount);
      }
      ally.buffs = (ally.buffs || []).filter(b => !(b && typeof b === 'object' && b.source === 'patch-up'));
      const tinker = caster || findByUid(match, buff.casterUid);
      if (tinker) {
        tinker.curedTargets = (tinker.curedTargets || []).filter(uid => uid !== ally.uid);
        tinker.buffs = (tinker.buffs || []).filter(b => !(b && typeof b === 'object' && b.source === 'patch-up-cast' && b.targetUid === ally.uid));
      }
      if (buff.restoredSilence) {
        ally.silenced = true;
        notes.push(`${placed.name}'s Cleaver strips ${tinker?.name || 'Tinker'}'s Patch Up — ${ally.name} is silenced again${tinker && hit.some(e => e.uid === tinker.uid) ? `, and ${tinker.name} loses 2 Menace` : ''}.`);
      } else {
        notes.push(`${placed.name}'s Cleaver strips ${tinker?.name || 'Tinker'}'s Patch Up from ${ally.name}.`);
      }
    };
    for (const enemy of hit) {
      stripPatch(enemy);
      for (const uid of enemy.curedTargets || []) {
        stripPatch(findByUid(match, uid), enemy);
      }
      enemy.hymnSwell = false;
      enemy.sweetTalk = false;
      enemy.buffs = [];
      for (const k of STAT_KEYS) {
        if (enemy.stats[k] > enemy.baseStats[k]) enemy.stats[k] = enemy.baseStats[k];
      }
      bump(enemy, 'menace', -2);
    }
    if (!hit.length) {
      logMove(match, owner, `${placed.name} played Cleaver: no adjacent enemy was in reach.`);
    } else if (notes.length) {
      const menaceNames = hit.map(c => c.name).join(', ');
      logMove(match, owner, `${placed.name} played Cleaver: ${notes.join(' ')} Adjacent ${hit.length === 1 ? 'enemy' : 'enemies'} ${menaceNames} lost special-move buffs and 2 Menace.`);
    } else {
      const menaceNames = hit.map(c => c.name).join(', ');
      logMove(match, owner, `${placed.name} played Cleaver: stripped special-move buffs from ${menaceNames} and dealt −2 Menace.`);
    }
    return;
  }
  if (id === 'sweet-talk') {
    bump(placed, 'charm', 3);
    placed.sweetTalk = true;
    placed.buffs.push('sweet-talk');
    logMove(match, owner, `${placed.name} played Sweet Talk: +3 Charm, and +1 extra point to the Charm centre square when touching it.`);
    return;
  }
  if (id === 'cold-mist') {
    if (isCorner(row, col)) {
      bumpAll(placed, 4);
      placed.buffs.push('cold-mist');
      logMove(match, owner, `${placed.name} played Cold Mist: +4 to all stats in the corner.`);
    } else {
      logMove(match, owner, `${placed.name}: Cold Mist only gathers in a corner.`);
    }
    return;
  }
  if (id === 'final-rite') {
    const held = scoreAltar(match).control[owner];
    if (held) bumpAll(placed, held);
    logMove(match, owner, `${placed.name} played Final Rite: +${held} to all stats for ${held} centre square${held === 1 ? '' : 's'} held.`);
    return;
  }
}

function applyTargetMove(match, placed, target) {
  if (!hasSpecialMove(placed) || placed.burned) {
    logMove(match, placed.owner, `${placed.name} has no special move to play.`);
    return { ok: true };
  }
  if (isFxMove(placed.move.id)) return applyFxMove(match, placed, target);
  const owner = placed.owner;
  const id = placed.move.id;
  if (!target) {
    logMove(match, owner, `${placed.name}: ${placed.move.name} finds no mark.`);
    return { ok: true };
  }
  if (id === 'hush-the-pew') {
    const enemy = cardAt(match, target.row, target.col);
    if (!enemy || enemy.owner === owner || !enemyCanAffect(enemy)) return { ok: false, code: 'target' };
    enemy.silenced = true;
    logMove(match, owner, `${placed.name} played Hush the Pew: ${enemy.name} is silenced.`);
    return { ok: true };
  }
  if (id === 'rough-shove') {
    const enemy = cardAt(match, target.row, target.col);
    if (!enemy || enemy.owner === owner || !enemyCanAffect(enemy)) return { ok: false, code: 'target' };
    const dest = shoveDest(placed, enemy);
    if (!dest || cardAt(match, dest.row, dest.col)) return { ok: false, code: 'target' };
    setCard(match, enemy.row, enemy.col, null);
    setCard(match, dest.row, dest.col, enemy);
    logMove(match, owner, `${placed.name} played Rough Shove: ${enemy.name} is pushed back.`);
    return { ok: true };
  }
  if (id === 'seance') {
    const src = cardAt(match, target.row, target.col);
    if (!src) return { ok: false, code: 'target' };
    const key = highestStatKey(src);
    const value = effectiveStat(src, key);
    placed.stats.occult = value;
    logMove(match, owner, `${placed.name} played Séance: Occult copies ${value} from ${src.name}.`);
    return { ok: true };
  }
  if (id === 'drag-under') {
    const enemy = cardAt(match, target.row, target.col);
    if (!enemy || enemy.owner === owner || !enemyCanAffect(enemy)) return { ok: false, code: 'target' };
    const pr = placed.row;
    const pc = placed.col;
    const er = enemy.row;
    const ec = enemy.col;
    setCard(match, pr, pc, enemy);
    setCard(match, er, ec, placed);
    logMove(match, owner, `${placed.name} played Drag Under: ${placed.name} swaps places with ${enemy.name}.`);
    return { ok: true };
  }
  if (id === 'mark-of-sin') {
    const enemy = cardAt(match, target.row, target.col);
    const altar = altarAt(target.row, target.col);
    if (!enemy || !altar || enemy.owner === owner || !enemyCanAffect(enemy)) return { ok: false, code: 'target' };
    bump(enemy, altar.stat, -3);
    logMove(match, owner, `${placed.name} played Mark of Sin: ${enemy.name} loses 3 ${STAT_LABELS[altar.stat]}.`);
    return { ok: true };
  }
  if (id === 'backhander') {
    const enemy = cardAt(match, target.row, target.col);
    if (!enemy || enemy.owner === owner || !enemyCanAffect(enemy)) return { ok: false, code: 'target' };
    const key = highestStatKey(enemy);
    const stolen = Math.min(2, effectiveStat(enemy, key));
    bump(enemy, key, -stolen);
    bump(placed, key, stolen);
    logMove(match, owner, `${placed.name} played Backhander: steals ${stolen} ${STAT_LABELS[key]} from ${enemy.name}.`);
    return { ok: true };
  }
  if (id === 'patch-up') {
    const ally = cardAt(match, target.row, target.col);
    if (!ally || ally.owner !== owner) return { ok: false, code: 'target' };
    const wasSilenced = !!ally.silenced;
    ally.silenced = false;
    for (const k of STAT_KEYS) ally.stats[k] = Math.max(ally.stats[k], ally.baseStats[k]);
    bumpAll(ally, 2);
    ally.buffs = (ally.buffs || []).filter(b => !(b && typeof b === 'object' && b.source === 'patch-up'));
    ally.buffs.push({
      source: 'patch-up',
      casterUid: placed.uid,
      restoredSilence: wasSilenced,
      amount: 2,
    });
    placed.curedTargets = [...new Set([...(placed.curedTargets || []), ally.uid])];
    placed.buffs = (placed.buffs || []).filter(b => !(b && typeof b === 'object' && b.source === 'patch-up-cast' && b.targetUid === ally.uid));
    placed.buffs.push({
      source: 'patch-up-cast',
      casterUid: placed.uid,
      targetUid: ally.uid,
      restoredSilence: wasSilenced,
    });
    const hush = wasSilenced ? ` ${ally.name} is no longer silenced, and` : ` ${ally.name}`;
    logMove(match, owner, `${placed.name} played Patch Up:${hush} gains +2 to all stats.`);
    return { ok: true };
  }
  if (id === 'tangled-thread') {
    const aPos = target.a || target;
    const bPos = target.b;
    if (!aPos || !bPos) return { ok: false, code: 'target' };
    if (aPos.col !== placed.col || bPos.col !== placed.col) return { ok: false, code: 'target' };
    const a = cardAt(match, aPos.row, aPos.col);
    const b = cardAt(match, bPos.row, bPos.col);
    if (!a || !b || a === b) return { ok: false, code: 'target' };
    if ((a.owner !== owner && a.locked) || (b.owner !== owner && b.locked)) return { ok: false, code: 'locked' };
    setCard(match, aPos.row, aPos.col, b);
    setCard(match, bPos.row, bPos.col, a);
    logMove(match, owner, `${placed.name} played Tangled Thread: ${a.name} swaps with ${b.name}.`);
    return { ok: true };
  }
  return { ok: false, code: 'move' };
}

function finishTurn(match, owner) {
  drawOne(match, owner);
  match.turnsTaken[owner] += 1;
  match.pending = null;
  match.placed = match.board.filter(Boolean).length;
  if (match.turnsTaken.player >= TURNS_EACH && match.turnsTaken.rival >= TURNS_EACH) {
    settle(match);
    return;
  }
  match.turn = other(owner);
  match.phase = 'play';
}

function settle(match) {
  const score = scoreAltar(match);
  match.phase = 'done';
  match.turn = null;
  let winner = 'draw';
  let reason = 'The altar stays split.';
  if (score.control.player > score.control.rival) {
    winner = 'player';
    reason = `You hold ${score.control.player} centre squares to their ${score.control.rival}.`;
  } else if (score.control.rival > score.control.player) {
    winner = 'rival';
    reason = `They hold ${score.control.rival} centre squares to your ${score.control.player}.`;
  } else if (score.total.player > score.total.rival) {
    winner = 'player';
    reason = `Centre squares tied ${score.control.player}–${score.control.rival}. Your total pressure ${score.total.player} beats ${score.total.rival}.`;
  } else if (score.total.rival > score.total.player) {
    winner = 'rival';
    reason = `Centre squares tied ${score.control.player}–${score.control.rival}. Their total pressure ${score.total.rival} beats ${score.total.player}.`;
  } else {
    reason = `Centre squares tied ${score.control.player}–${score.control.rival}, and total pressure is level.`;
  }
  match.winner = winner;
  match.result = { winner, reason, score };
  match.flash = winner === 'player' ? 'You take the altar.' : winner === 'rival' ? 'They take the altar.' : 'The altar is drawn.';
  match.log.push({ who: 'table', text: match.flash + ' ' + reason });
}

function takeFromHand(match, owner, cardId) {
  const hand = handOf(match, owner);
  const i = hand.findIndex(c => c.id === cardId || c.uid === cardId);
  if (i < 0) return null;
  return hand.splice(i, 1)[0];
}

export function placeCard(match, owner, cardId, row, col, target = null, opts = {}) {
  const next = cloneMatch(match);
  if (next.phase === 'done') return { ok: false, code: 'done', match };
  if (next.phase === 'opening') return { ok: false, code: 'opening', match };
  if (next.phase === 'target') return { ok: false, code: 'target', match };
  if (next.turn !== owner) return { ok: false, code: 'turn', match };
  if (!inBounds(row, col) || cardAt(next, row, col)) return { ok: false, code: 'square', match };
  const card = takeFromHand(next, owner, cardId);
  if (!card) return { ok: false, code: 'card', match };
  const before = snapshotScore(next);
  setCard(next, row, col, card);
  if (opts.burnMove || opts.negateMove) {
    if (opts.burnMove) {
      if (next.lighterSpent) return { ok: false, code: 'lighter', match };
      next.lighterSpent = true;
    }
    card.burned = true;
    const burned = opts.burnMove
      ? `${ALTAR_BURN_GEAR_NAME} burned ${card.name}'s ${card.move?.name || 'special move'} to ash!`
      : `${card.name}'s special move was burned to ash.`;
    logMove(next, owner, burned);
    recordPlay(next, owner, card, row, col, before, burned);
    finishTurn(next, owner);
    return { ok: true, match: next, burned: true };
  }
  if (!hasSpecialMove(card)) {
    recordPlay(next, owner, card, row, col, before, '');
    finishTurn(next, owner);
    return { ok: true, match: next };
  }
  const needs = needsTarget(card);
  if (needs) {
    const targets = validTargets(next, owner, card);
    if (!targets.length) {
      applyTargetMove(next, card, null);
      recordPlay(next, owner, card, row, col, before, next.flash);
      finishTurn(next, owner);
      return { ok: true, match: next, skipped: true };
    }
    if (target == null) {
      next.phase = 'target';
      next.pending = { owner, uid: card.uid, row, col, moveId: card.move.id, targets, before };
      const laid = `${ownerWord(owner, next)} laid ${card.name} on ${describeSquare(row, col)}. ${targetPrompt(card)}`;
      next.flash = laid;
      next.lastPlay = laid;
      next.log.push({ who: owner, text: laid });
      return { ok: true, match: next, needsTarget: true };
    }
    const applied = applyTargetMove(next, card, target);
    if (!applied.ok) return { ok: false, code: applied.code, match };
    recordPlay(next, owner, card, row, col, before, next.flash);
    finishTurn(next, owner);
    return { ok: true, match: next };
  }
  applyAutoMove(next, card);
  recordPlay(next, owner, card, row, col, before, next.flash);
  finishTurn(next, owner);
  return { ok: true, match: next };
}

export function resolveTarget(match, owner, target) {
  const next = cloneMatch(match);
  if (next.phase !== 'target' || !next.pending || next.pending.owner !== owner) return { ok: false, code: 'target', match };
  const placed = cardAt(next, next.pending.row, next.pending.col);
  if (!placed) return { ok: false, code: 'missing', match };
  const before = next.pending.before || snapshotScore(next);
  const applied = applyTargetMove(next, placed, target);
  if (!applied.ok) return { ok: false, code: applied.code, match };
  recordPlay(next, owner, placed, placed.row, placed.col, before, next.flash);
  finishTurn(next, owner);
  return { ok: true, match: next };
}

export function skipMove(match, owner) {
  const next = cloneMatch(match);
  if (next.phase !== 'target' || !next.pending || next.pending.owner !== owner) return { ok: false, code: 'target', match };
  const placed = cardAt(next, next.pending.row, next.pending.col);
  const before = next.pending.before || snapshotScore(next);
  logMove(next, owner, `${placed?.name || 'That card'} skipped ${placed?.move?.name || 'the special move'}.`);
  if (placed) recordPlay(next, owner, placed, placed.row, placed.col, before, next.flash);
  finishTurn(next, owner);
  return { ok: true, match: next };
}

export function targetPrompt(card) {
  const id = card?.move?.id;
  if (!id) return 'This card has no special move.';
  if (isFxMove(id)) return fxTargetPrompt(card);
  if (id === 'hush-the-pew') return 'Hush the Pew: pick an adjacent enemy to silence.';
  if (id === 'rough-shove') return 'Rough Shove: pick an adjacent enemy to push into an empty square.';
  if (id === 'seance') return 'Séance: pick an adjacent card to copy.';
  if (id === 'drag-under') return 'Drag Under: pick an adjacent enemy to swap with.';
  if (id === 'mark-of-sin') return 'Mark of Sin: pick an enemy on a centre square.';
  if (id === 'backhander') return 'Backhander: pick an adjacent enemy to steal from.';
  if (id === 'patch-up') return 'Patch Up: pick an adjacent ally to mend.';
  if (id === 'tangled-thread') return 'Tangled Thread: pick two cards in this column to swap.';
  return 'Pick a target for the special move.';
}

function scorePosition(match, owner) {
  const score = scoreAltar(match);
  const mine = owner === 'player' ? score.control.player : score.control.rival;
  const theirs = owner === 'player' ? score.control.rival : score.control.player;
  const myP = owner === 'player' ? score.total.player : score.total.rival;
  const thP = owner === 'player' ? score.total.rival : score.total.player;
  return mine * 120 + (myP - thP) * 3 + score.squares.filter(s => s.owner === owner).length * 8;
}

function targetKey(target) {
  if (!target) return '';
  if (target.a && target.b) return `${target.a.row}${target.a.col}${target.b.row}${target.b.col}`;
  return `${target.row},${target.col}`;
}

function enumerateTargets(targets, moveId) {
  if (PAIR_MOVES.has(moveId)) return targets;
  return targets;
}

export function chooseAiMove(match, owner = 'rival') {
  if (!match || match.phase === 'done' || match.turn !== owner) return null;
  const hand = handOf(match, owner);
  const squares = legalSquares(match);
  let best = null;
  for (const card of hand) {
    for (const sq of squares) {
      const first = placeCard(match, owner, card.id, sq.row, sq.col);
      if (!first.ok) continue;
      const consider = (played, target) => {
        const value = scorePosition(played.match, owner) + (isCentre(sq.row, sq.col) ? 6 : 0);
        const key = `${card.id}:${sq.row},${sq.col}:${targetKey(target)}`;
        if (!best || value > best.value || (value === best.value && key < best.key)) {
          best = { cardId: card.id, row: sq.row, col: sq.col, target: target || null, value, key };
        }
      };
      if (first.needsTarget) {
        const pendingCard = cardAt(first.match, sq.row, sq.col);
        const targets = enumerateTargets(validTargets(first.match, owner, pendingCard), pendingCard.move.id);
        for (const t of targets) {
          const resolved = resolveTarget(first.match, owner, t);
          if (resolved.ok) consider(resolved, t);
        }
        const skipped = skipMove(first.match, owner);
        if (skipped.ok) consider(skipped, null);
      } else {
        consider(first, null);
      }
    }
  }
  return best;
}

export function applyAiTurn(match, owner = 'rival', opts = {}) {
  const pick = opts.pick || chooseAiMove(match, owner);
  if (!pick) return { ok: false, code: 'none', match };
  const placed = placeCard(match, owner, pick.cardId, pick.row, pick.col, pick.target, opts);
  if (!placed.ok) return placed;
  if (placed.needsTarget) {
    if (pick.target) return resolveTarget(placed.match, owner, pick.target);
    return skipMove(placed.match, owner);
  }
  return placed;
}

export function canBurnEnemyMove(match, card, ownsLighter) {
  return !!(ownsLighter && match && !match.lighterSpent && hasSpecialMove(card));
}

export function resolveWinner(match) {
  const next = cloneMatch(match);
  settle(next);
  return next;
}

export function resultLabel(winner) {
  if (winner === 'player') return 'You take the altar';
  if (winner === 'rival') return 'They take the altar';
  return 'The altar is drawn';
}

export function deckCount(match, owner) {
  return deckOf(match, owner).length;
}
