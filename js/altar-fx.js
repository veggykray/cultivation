// Extra Siege the Altar special moves beyond the original twenty.
import { STAT_KEYS, STAT_LABELS } from './config.js';

const BOARD_SIZE = 4;
const ORTHO = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const ALTARS = [
  { row: 1, col: 1, stat: 'devotion' },
  { row: 1, col: 2, stat: 'charm' },
  { row: 2, col: 1, stat: 'menace' },
  { row: 2, col: 2, stat: 'occult' },
];

export const PAIR_MOVES = new Set(['tangled-thread', 'across-the-pew', 'board-swap']);

export const FX_MOVES = {
  'pew-nod': { auto: true },
  'small-change': { auto: true },
  'clenched-fist': { auto: true },
  'candle-stub': { auto: true },
  'shared-hymn': { auto: true },
  'quiet-word': { auto: true },
  'doorstep': { auto: true },
  'thin-ward': { auto: true },
  'nudge-sap': { target: 'adj-enemy' },
  'corner-crumb': { auto: true },
  'neighbour-lift': { auto: true },
  'altar-glance': { auto: true },
  'stout-boots': { auto: true },
  'parish-levy': { auto: true },
  'charm-school': { auto: true },
  'pit-prop': { auto: true },
  'glass-eye': { auto: true },
  'hard-word': { target: 'adj-enemy' },
  'row-mutter': { auto: true },
  'col-mutter': { auto: true },
  'side-step': { target: 'adj-ally' },
  'lesser-mark': { target: 'centre-enemy' },
  'edge-lift': { auto: true },
  'hymn-book': { auto: true },
  'locked-pew': { auto: true },
  'alley-pull': { target: 'adj-enemy' },
  'pew-end': { auto: true },
  'snug-corner': { auto: true },
  'column-hush': { auto: true },
  'across-the-pew': { target: 'pair-row' },
  'long-shove': { target: 'adj-enemy' },
  'close-ranks': { auto: true },
  'strip-rite': { auto: true },
  'altar-swell': { auto: true },
  'four-winds': { auto: true },
  'deep-pocket': { target: 'adj-enemy' },
  'centre-sap': { auto: true },
  'ally-rally': { auto: true },
  'corner-claim': { auto: true },
  'double-feed': { auto: true },
  'row-rout': { auto: true },
  'silence-mark': { target: 'adj-enemy' },
  'heavy-swap': { target: 'any-enemy' },
  'vestry-seal': { auto: true },
  'grand-theft': { target: 'adj-enemy' },
  'true-copy': { target: 'adj-any' },
  'mass-hush': { auto: true },
  'elder-aura': { auto: true },
  'board-swap': { target: 'pair-board' },
  'altar-seize': { auto: true },
  'rite-of-four': { auto: true },
  'open-hand': { auto: true },
  'soul-swap': { target: 'any-enemy' },
  'myth-surge': { auto: true },
  'dominate-row': { auto: true },
  'dominate-col': { auto: true },
  'copy-altar': { auto: true },
  'open-book': { auto: true },
  'final-pressure': { auto: true },
  'pressure-flip': { auto: true },
};

export function isFxMove(id) {
  return !!FX_MOVES[id];
}

export function fxNeedsTarget(id) {
  return !!FX_MOVES[id]?.target;
}

function idx(row, col) { return row * BOARD_SIZE + col; }
function inBounds(row, col) { return row >= 0 && row < BOARD_SIZE && col >= 0 && col < BOARD_SIZE; }
function isCentre(row, col) { return (row === 1 || row === 2) && (col === 1 || col === 2); }
function isCorner(row, col) { return (row === 0 || row === 3) && (col === 0 || col === 3); }
function isOuterEdge(row, col) { return row === 0 || row === 3 || col === 0 || col === 3; }
function cardAt(match, row, col) { return inBounds(row, col) ? match.board[idx(row, col)] : null; }
function setCard(match, row, col, card) {
  match.board[idx(row, col)] = card;
  if (card) { card.row = row; card.col = col; }
}
function other(owner) { return owner === 'player' ? 'rival' : 'player'; }
function enemyCanAffect(card) { return card && !card.locked; }
function ortho(row, col) {
  return ORTHO.map(([dr, dc]) => ({ row: row + dr, col: col + dc })).filter(p => inBounds(p.row, p.col));
}
function adjacent(match, row, col, pred) {
  return ortho(row, col).map(p => cardAt(match, p.row, p.col)).filter(c => c && (!pred || pred(c)));
}
function effectiveStats(card) {
  if (!card) return { devotion: 0, charm: 0, menace: 0, occult: 0 };
  if (card.silenced) return { devotion: 0, charm: 0, menace: 0, occult: 0 };
  const out = {};
  for (const k of STAT_KEYS) out[k] = Math.max(0, Number(card.stats[k]) || 0);
  return out;
}
function bump(card, stat, delta) {
  if (!card || card.silenced) return;
  card.stats[stat] = Math.max(0, (Number(card.stats[stat]) || 0) + delta);
}
function bumpAll(card, delta) { for (const k of STAT_KEYS) bump(card, k, delta); }
function highestStatKey(card) {
  const stats = effectiveStats(card);
  let best = STAT_KEYS[0];
  for (const k of STAT_KEYS) if (stats[k] > stats[best]) best = k;
  return best;
}
function feedsCentre(row, col) {
  return ALTARS.some(a => (a.row === row && a.col === col) || ortho(a.row, a.col).some(p => p.row === row && p.col === col) || ((a.stat === 'devotion' && row === 0 && col === 0) || (a.stat === 'charm' && row === 0 && col === 3) || (a.stat === 'menace' && row === 3 && col === 0) || (a.stat === 'occult' && row === 3 && col === 3)));
}
function feedsStat(row, col, stat) {
  const altar = ALTARS.find(a => a.stat === stat);
  if (!altar) return false;
  if (altar.row === row && altar.col === col) return true;
  if (ortho(altar.row, altar.col).some(p => p.row === row && p.col === col)) return true;
  if (stat === 'devotion') return row === 0 && col === 0;
  if (stat === 'charm') return row === 0 && col === 3;
  if (stat === 'menace') return row === 3 && col === 0;
  return row === 3 && col === 3;
}
function heldCentres(match, owner) {
  let n = 0;
  for (const altar of ALTARS) {
    const pressure = { player: 0, rival: 0 };
    const cells = [{ row: altar.row, col: altar.col }, ...ortho(altar.row, altar.col)];
    if (altar.stat === 'devotion') cells.push({ row: 0, col: 0 });
    if (altar.stat === 'charm') cells.push({ row: 0, col: 3 });
    if (altar.stat === 'menace') cells.push({ row: 3, col: 0 });
    if (altar.stat === 'occult') cells.push({ row: 3, col: 3 });
    for (const cell of cells) {
      const card = cardAt(match, cell.row, cell.col);
      if (!card) continue;
      let amount = effectiveStats(card)[altar.stat] || 0;
      if (card.row === altar.row && card.col === altar.col) amount *= 2;
      pressure[card.owner] += amount;
    }
    if (pressure[owner] > pressure[other(owner)]) n += 1;
  }
  return n;
}
function stripBuffs(card) {
  if (!card) return;
  card.hymnSwell = false;
  card.sweetTalk = false;
  card.buffs = [];
  for (const k of STAT_KEYS) {
    if (card.stats[k] > card.baseStats[k]) card.stats[k] = card.baseStats[k];
  }
}
function steal(placed, enemy, n) {
  const key = highestStatKey(enemy);
  const stolen = Math.min(n, effectiveStats(enemy)[key] || 0);
  bump(enemy, key, -stolen);
  bump(placed, key, stolen);
  return { key, stolen };
}
function shoveDest(from, enemy, dist) {
  const dr = Math.sign(enemy.row - from.row);
  const dc = Math.sign(enemy.col - from.col);
  if (Math.abs(enemy.row - from.row) + Math.abs(enemy.col - from.col) !== 1) return null;
  let row = enemy.row;
  let col = enemy.col;
  let last = null;
  for (let i = 0; i < dist; i++) {
    row += dr;
    col += dc;
    if (!inBounds(row, col) || cardAtDummy(row, col)) break;
    last = { row, col };
  }
  return last;
}
let _matchForShove = null;
function cardAtDummy(row, col) { return cardAt(_matchForShove, row, col); }

function log(match, text) { match.flash = text; }

export function validFxTargets(match, owner, placed) {
  const spec = FX_MOVES[placed?.move?.id];
  if (!spec?.target) return [];
  const { row, col } = placed;
  if (spec.target === 'adj-enemy') {
    _matchForShove = match;
    return adjacent(match, row, col, c => c.owner !== owner && enemyCanAffect(c))
      .filter(c => placed.move.id !== 'long-shove' || shoveDest(placed, c, 2))
      .map(c => ({ row: c.row, col: c.col }));
  }
  if (spec.target === 'adj-ally') {
    return adjacent(match, row, col, c => c.owner === owner).map(c => ({ row: c.row, col: c.col }));
  }
  if (spec.target === 'adj-any') {
    return adjacent(match, row, col).map(c => ({ row: c.row, col: c.col }));
  }
  if (spec.target === 'centre-enemy') {
    return ALTARS.map(a => cardAt(match, a.row, a.col)).filter(c => c && c.owner !== owner && enemyCanAffect(c)).map(c => ({ row: c.row, col: c.col }));
  }
  if (spec.target === 'any-enemy') {
    return match.board.filter(c => c && c.owner !== owner && enemyCanAffect(c) && c.uid !== placed.uid).map(c => ({ row: c.row, col: c.col }));
  }
  if (spec.target === 'pair-row' || spec.target === 'pair-board') {
    const occupied = match.board.filter(Boolean).filter(c => spec.target === 'pair-board' || c.row === row);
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

export function fxTargetPrompt(card) {
  const id = card?.move?.id;
  if (id === 'nudge-sap' || id === 'hard-word') return `${card.move.name}: pick an adjacent enemy to sap.`;
  if (id === 'side-step') return 'Side Step: pick an adjacent ally to swap with.';
  if (id === 'lesser-mark') return 'Lesser Mark: pick an enemy on a centre square.';
  if (id === 'alley-pull' || id === 'soul-swap' || id === 'heavy-swap') return `${card.move.name}: pick an enemy to swap with.`;
  if (id === 'long-shove') return 'Long Shove: pick an adjacent enemy to push back.';
  if (id === 'deep-pocket' || id === 'grand-theft') return `${card.move.name}: pick an adjacent enemy to steal from.`;
  if (id === 'silence-mark') return 'Silence Mark: pick an adjacent enemy to silence.';
  if (id === 'true-copy') return 'True Copy: pick an adjacent card to copy.';
  if (id === 'across-the-pew') return 'Across the Pew: pick two cards in this row to swap.';
  if (id === 'board-swap') return 'Board Swap: pick two cards on the board to swap.';
  return 'Pick a target for the special move.';
}

export function applyFxMove(match, placed, target = null) {
  const owner = placed.owner;
  const { row, col } = placed;
  const id = placed.move.id;
  const name = placed.move.name;
  if (id === 'pew-nod') { bump(placed, 'devotion', 1); log(match, `${placed.name} played ${name}: +1 Devotion.`); return { ok: true }; }
  if (id === 'small-change') { bump(placed, 'charm', 1); log(match, `${placed.name} played ${name}: +1 Charm.`); return { ok: true }; }
  if (id === 'clenched-fist') { bump(placed, 'menace', 1); log(match, `${placed.name} played ${name}: +1 Menace.`); return { ok: true }; }
  if (id === 'candle-stub') { bump(placed, 'occult', 1); log(match, `${placed.name} played ${name}: +1 Occult.`); return { ok: true }; }
  if (id === 'shared-hymn') {
    const allies = adjacent(match, row, col, c => c.owner === owner);
    for (const ally of allies) bump(ally, 'devotion', 1);
    log(match, `${placed.name} played ${name}: +1 Devotion to ${allies.length} adjacent ${allies.length === 1 ? 'ally' : 'allies'}.`);
    return { ok: true };
  }
  if (id === 'quiet-word') {
    const allies = adjacent(match, row, col, c => c.owner === owner);
    for (const ally of allies) bump(ally, 'charm', 1);
    log(match, `${placed.name} played ${name}: +1 Charm to ${allies.length} adjacent ${allies.length === 1 ? 'ally' : 'allies'}.`);
    return { ok: true };
  }
  if (id === 'doorstep') {
    if (isOuterEdge(row, col)) {
      const key = highestStatKey(placed);
      bump(placed, key, 2);
      log(match, `${placed.name} played ${name}: +2 ${STAT_LABELS[key]} on the outer edge.`);
    } else log(match, `${placed.name}: Doorstep stays quiet off the outer edge.`);
    return { ok: true };
  }
  if (id === 'thin-ward') { placed.locked = true; log(match, `${placed.name} played ${name}: this square is locked.`); return { ok: true }; }
  if (id === 'corner-crumb') {
    if (isCorner(row, col)) { bump(placed, 'occult', 2); log(match, `${placed.name} played ${name}: +2 Occult in the corner.`); }
    else log(match, `${placed.name}: Corner Crumb only gathers in a corner.`);
    return { ok: true };
  }
  if (id === 'neighbour-lift') {
    const n = adjacent(match, row, col, c => c.owner === owner).length;
    if (n) bumpAll(placed, 1);
    log(match, n ? `${placed.name} played ${name}: +1 to all stats beside an ally.` : `${placed.name}: Neighbour Lift needs an adjacent ally.`);
    return { ok: true };
  }
  if (id === 'altar-glance') {
    if (feedsCentre(row, col)) { bump(placed, 'occult', 1); log(match, `${placed.name} played ${name}: +1 Occult while feeding a centre.`); }
    else log(match, `${placed.name}: Altar Glance finds no centre to feed.`);
    return { ok: true };
  }
  if (id === 'stout-boots') { bump(placed, 'menace', 2); log(match, `${placed.name} played ${name}: +2 Menace.`); return { ok: true }; }
  if (id === 'parish-levy') {
    if (feedsStat(row, col, 'devotion')) { bump(placed, 'devotion', 2); log(match, `${placed.name} played ${name}: +2 Devotion.`); }
    else log(match, `${placed.name}: Parish Levy needs a square that feeds Devotion.`);
    return { ok: true };
  }
  if (id === 'charm-school') {
    if (feedsStat(row, col, 'charm')) { bump(placed, 'charm', 2); log(match, `${placed.name} played ${name}: +2 Charm.`); }
    else log(match, `${placed.name}: Charm School needs a square that feeds Charm.`);
    return { ok: true };
  }
  if (id === 'pit-prop') {
    if (isCentre(row, col)) { bump(placed, 'menace', 2); log(match, `${placed.name} played ${name}: +2 Menace on the altar.`); }
    else log(match, `${placed.name}: Pit Prop needs a centre square.`);
    return { ok: true };
  }
  if (id === 'glass-eye') {
    if (feedsStat(row, col, 'occult')) { bump(placed, 'occult', 2); log(match, `${placed.name} played ${name}: +2 Occult.`); }
    else log(match, `${placed.name}: Glass Eye needs a square that feeds Occult.`);
    return { ok: true };
  }
  if (id === 'row-mutter' || id === 'row-rout') {
    const n = id === 'row-rout' ? 2 : 1;
    for (let c = 0; c < BOARD_SIZE; c++) {
      const card = cardAt(match, row, c);
      if (card && card.owner !== owner && enemyCanAffect(card)) bumpAll(card, -n);
    }
    log(match, `${placed.name} played ${name}: enemy cards in this row lose ${n} from every stat.`);
    return { ok: true };
  }
  if (id === 'col-mutter') {
    for (let r = 0; r < BOARD_SIZE; r++) {
      const card = cardAt(match, r, col);
      if (card && card.owner !== owner && enemyCanAffect(card)) bumpAll(card, -1);
    }
    log(match, `${placed.name} played ${name}: enemy cards in this column lose 1 from every stat.`);
    return { ok: true };
  }
  if (id === 'edge-lift') {
    if (isOuterEdge(row, col)) {
      const key = highestStatKey(placed);
      bump(placed, key, 3);
      log(match, `${placed.name} played ${name}: +3 ${STAT_LABELS[key]} on the outer edge.`);
    } else log(match, `${placed.name}: Edge Lift stays quiet off the outer edge.`);
    return { ok: true };
  }
  if (id === 'hymn-book') { bump(placed, 'devotion', 2); bump(placed, 'charm', 1); log(match, `${placed.name} played ${name}: +2 Devotion and +1 Charm.`); return { ok: true }; }
  if (id === 'locked-pew') { placed.locked = true; bump(placed, 'devotion', 1); log(match, `${placed.name} played ${name}: locked, and +1 Devotion.`); return { ok: true }; }
  if (id === 'pew-end') { bump(placed, 'devotion', 3); log(match, `${placed.name} played ${name}: +3 Devotion.`); return { ok: true }; }
  if (id === 'snug-corner') {
    if (isCorner(row, col)) { bumpAll(placed, 2); log(match, `${placed.name} played ${name}: +2 to all stats in the corner.`); }
    else log(match, `${placed.name}: Snug Corner only gathers in a corner.`);
    return { ok: true };
  }
  if (id === 'column-hush') {
    const hit = [];
    for (let r = 0; r < BOARD_SIZE; r++) {
      const card = cardAt(match, r, col);
      if (card && card.owner !== owner && enemyCanAffect(card)) { card.silenced = true; hit.push(card.name); }
    }
    log(match, hit.length ? `${placed.name} played ${name}: silenced ${hit.join(', ')}.` : `${placed.name} played ${name}: no enemy in this column.`);
    return { ok: true };
  }
  if (id === 'close-ranks') {
    const hit = adjacent(match, row, col, c => c.owner !== owner && enemyCanAffect(c));
    for (const enemy of hit) bumpAll(enemy, -2);
    log(match, `${placed.name} played ${name}: ${hit.length} adjacent ${hit.length === 1 ? 'enemy loses' : 'enemies lose'} 2 from every stat.`);
    return { ok: true };
  }
  if (id === 'strip-rite') {
    const hit = adjacent(match, row, col, c => c.owner !== owner && enemyCanAffect(c));
    for (const enemy of hit) stripBuffs(enemy);
    log(match, `${placed.name} played ${name}: stripped special-move buffs from ${hit.length} adjacent ${hit.length === 1 ? 'enemy' : 'enemies'}.`);
    return { ok: true };
  }
  if (id === 'altar-swell') {
    if (isCentre(row, col)) { placed.hymnSwell = true; placed.buffs.push('altar-swell'); log(match, `${placed.name} played ${name}: centre pressure is doubled.`); }
    else log(match, `${placed.name}: Altar Swell needs a centre square.`);
    return { ok: true };
  }
  if (id === 'four-winds') {
    if (isCentre(row, col)) { bumpAll(placed, 2); log(match, `${placed.name} played ${name}: +2 to all stats on the altar.`); }
    else log(match, `${placed.name}: Four Winds needs a centre square.`);
    return { ok: true };
  }
  if (id === 'centre-sap') {
    const hit = [];
    for (const altar of ALTARS) {
      const card = cardAt(match, altar.row, altar.col);
      if (card && card.owner !== owner && enemyCanAffect(card)) { bump(card, altar.stat, -2); hit.push(card.name); }
    }
    log(match, `${placed.name} played ${name}: ${hit.length ? hit.join(', ') + ' lost 2 from the centre stat' : 'no enemy sat on a centre'}.`);
    return { ok: true };
  }
  if (id === 'ally-rally') {
    const allies = adjacent(match, row, col, c => c.owner === owner);
    for (const ally of allies) bumpAll(ally, 2);
    log(match, `${placed.name} played ${name}: ${allies.length} adjacent ${allies.length === 1 ? 'ally gains' : 'allies gain'} +2 to all stats.`);
    return { ok: true };
  }
  if (id === 'corner-claim') {
    if (isCorner(row, col)) { bumpAll(placed, 3); log(match, `${placed.name} played ${name}: +3 to all stats in the corner.`); }
    else log(match, `${placed.name}: Corner Claim needs a corner square.`);
    return { ok: true };
  }
  if (id === 'double-feed') {
    let n = 0;
    for (const altar of ALTARS) {
      if (!feedsStat(row, col, altar.stat)) continue;
      bump(placed, altar.stat, 2);
      n += 1;
    }
    log(match, `${placed.name} played ${name}: +2 to matching stats for ${n} centre ${n === 1 ? 'square' : 'squares'} fed.`);
    return { ok: true };
  }
  if (id === 'vestry-seal') {
    placed.locked = true;
    const allies = adjacent(match, row, col, c => c.owner === owner);
    for (const ally of allies) bumpAll(ally, 1);
    log(match, `${placed.name} played ${name}: locked, and ${allies.length} adjacent ${allies.length === 1 ? 'ally gains' : 'allies gain'} +1 to all stats.`);
    return { ok: true };
  }
  if (id === 'mass-hush') {
    const hit = adjacent(match, row, col, c => c.owner !== owner && enemyCanAffect(c));
    for (const enemy of hit) enemy.silenced = true;
    log(match, `${placed.name} played ${name}: silenced ${hit.length} adjacent ${hit.length === 1 ? 'enemy' : 'enemies'}.`);
    return { ok: true };
  }
  if (id === 'elder-aura') {
    const allies = match.board.filter(c => c && c.owner === owner);
    for (const ally of allies) bumpAll(ally, 2);
    log(match, `${placed.name} played ${name}: every ally gains +2 to all stats.`);
    return { ok: true };
  }
  if (id === 'altar-seize') {
    const hit = [];
    for (const altar of ALTARS) {
      const card = cardAt(match, altar.row, altar.col);
      if (card && card.owner !== owner && enemyCanAffect(card)) { card.silenced = true; hit.push(card.name); }
    }
    log(match, `${placed.name} played ${name}: ${hit.length ? 'silenced ' + hit.join(', ') : 'no enemy sat on a centre'}.`);
    return { ok: true };
  }
  if (id === 'rite-of-four') {
    const held = heldCentres(match, owner);
    if (held) bumpAll(placed, 2 * held);
    log(match, `${placed.name} played ${name}: +${2 * held} to all stats for ${held} centre ${held === 1 ? 'square' : 'squares'} held.`);
    return { ok: true };
  }
  if (id === 'open-hand' || id === 'open-book') {
    const n = id === 'open-book' ? 99 : 3;
    bump(placed, 'occult', 2);
    const foe = other(owner);
    const hand = foe === 'player' ? match.playerHand : match.rivalHand;
    const seen = hand.slice(0, n).map(c => c.uid);
    match.revealed[foe] = [...new Set([...(match.revealed[foe] || []), ...seen])];
    log(match, `${placed.name} played ${name}: ${seen.length} rival card${seen.length === 1 ? '' : 's'} turned face-up, and this card gains +2 Occult.`);
    return { ok: true };
  }
  if (id === 'myth-surge') { bumpAll(placed, 4); log(match, `${placed.name} played ${name}: +4 to all stats.`); return { ok: true }; }
  if (id === 'dominate-row' || id === 'dominate-col') {
    const line = [];
    if (id === 'dominate-row') for (let c = 0; c < BOARD_SIZE; c++) line.push(cardAt(match, row, c));
    else for (let r = 0; r < BOARD_SIZE; r++) line.push(cardAt(match, r, col));
    for (const card of line) {
      if (!card) continue;
      if (card.owner === owner) bumpAll(card, 2);
      else if (enemyCanAffect(card)) bumpAll(card, -2);
    }
    log(match, `${placed.name} played ${name}: allies +2 all, enemies −2 all along the ${id === 'dominate-row' ? 'row' : 'column'}.`);
    return { ok: true };
  }
  if (id === 'copy-altar') {
    const altar = ALTARS.find(a => a.row === row && a.col === col);
    if (altar) { placed.stats[altar.stat] = 9; log(match, `${placed.name} played ${name}: ${STAT_LABELS[altar.stat]} becomes 9.`); }
    else log(match, `${placed.name}: Copy Altar needs a centre square.`);
    return { ok: true };
  }
  if (id === 'final-pressure') {
    const held = heldCentres(match, owner);
    bumpAll(placed, 3 + held);
    log(match, `${placed.name} played ${name}: +${3 + held} to all stats.`);
    return { ok: true };
  }
  if (id === 'pressure-flip') {
    const hit = adjacent(match, row, col, c => c.owner !== owner && enemyCanAffect(c));
    for (const enemy of hit) steal(placed, enemy, 2);
    log(match, `${placed.name} played ${name}: stole 2 from ${hit.length} adjacent ${hit.length === 1 ? 'enemy' : 'enemies'}.`);
    return { ok: true };
  }

  if (!target) {
    log(match, `${placed.name}: ${name} finds no mark.`);
    return { ok: true };
  }
  if (id === 'nudge-sap' || id === 'hard-word') {
    const enemy = cardAt(match, target.row, target.col);
    if (!enemy || enemy.owner === owner || !enemyCanAffect(enemy)) return { ok: false, code: 'target' };
    const key = highestStatKey(enemy);
    const n = id === 'hard-word' ? 2 : 1;
    bump(enemy, key, -n);
    log(match, `${placed.name} played ${name}: ${enemy.name} loses ${n} ${STAT_LABELS[key]}.`);
    return { ok: true };
  }
  if (id === 'side-step' || id === 'alley-pull' || id === 'heavy-swap' || id === 'soul-swap') {
    const otherCard = cardAt(match, target.row, target.col);
    if (!otherCard) return { ok: false, code: 'target' };
    if (id === 'side-step' && otherCard.owner !== owner) return { ok: false, code: 'target' };
    if (id !== 'side-step' && (otherCard.owner === owner || !enemyCanAffect(otherCard))) return { ok: false, code: 'target' };
    const pr = placed.row; const pc = placed.col;
    setCard(match, pr, pc, otherCard);
    setCard(match, target.row, target.col, placed);
    log(match, `${placed.name} played ${name}: ${placed.name} swaps places with ${otherCard.name}.`);
    return { ok: true };
  }
  if (id === 'lesser-mark') {
    const enemy = cardAt(match, target.row, target.col);
    const altar = ALTARS.find(a => a.row === target.row && a.col === target.col);
    if (!enemy || !altar || enemy.owner === owner || !enemyCanAffect(enemy)) return { ok: false, code: 'target' };
    bump(enemy, altar.stat, -2);
    log(match, `${placed.name} played ${name}: ${enemy.name} loses 2 ${STAT_LABELS[altar.stat]}.`);
    return { ok: true };
  }
  if (id === 'long-shove') {
    const enemy = cardAt(match, target.row, target.col);
    if (!enemy || enemy.owner === owner || !enemyCanAffect(enemy)) return { ok: false, code: 'target' };
    _matchForShove = match;
    const dest = shoveDest(placed, enemy, 2);
    if (!dest) return { ok: false, code: 'target' };
    setCard(match, enemy.row, enemy.col, null);
    setCard(match, dest.row, dest.col, enemy);
    log(match, `${placed.name} played ${name}: ${enemy.name} is pushed back.`);
    return { ok: true };
  }
  if (id === 'deep-pocket' || id === 'grand-theft') {
    const enemy = cardAt(match, target.row, target.col);
    if (!enemy || enemy.owner === owner || !enemyCanAffect(enemy)) return { ok: false, code: 'target' };
    const { key, stolen } = steal(placed, enemy, id === 'grand-theft' ? 4 : 3);
    log(match, `${placed.name} played ${name}: steals ${stolen} ${STAT_LABELS[key]} from ${enemy.name}.`);
    return { ok: true };
  }
  if (id === 'silence-mark') {
    const enemy = cardAt(match, target.row, target.col);
    if (!enemy || enemy.owner === owner || !enemyCanAffect(enemy)) return { ok: false, code: 'target' };
    enemy.silenced = true;
    log(match, `${placed.name} played ${name}: ${enemy.name} is silenced.`);
    return { ok: true };
  }
  if (id === 'true-copy') {
    const src = cardAt(match, target.row, target.col);
    if (!src) return { ok: false, code: 'target' };
    const stats = effectiveStats(src);
    for (const k of STAT_KEYS) if (stats[k] > placed.stats[k]) placed.stats[k] = stats[k];
    log(match, `${placed.name} played ${name}: copied higher stats from ${src.name}.`);
    return { ok: true };
  }
  if (id === 'across-the-pew' || id === 'board-swap') {
    const aPos = target.a || target;
    const bPos = target.b;
    if (!aPos || !bPos) return { ok: false, code: 'target' };
    if (id === 'across-the-pew' && (aPos.row !== placed.row || bPos.row !== placed.row)) return { ok: false, code: 'target' };
    const a = cardAt(match, aPos.row, aPos.col);
    const b = cardAt(match, bPos.row, bPos.col);
    if (!a || !b || a === b) return { ok: false, code: 'target' };
    if ((a.owner !== owner && a.locked) || (b.owner !== owner && b.locked)) return { ok: false, code: 'locked' };
    setCard(match, aPos.row, aPos.col, b);
    setCard(match, bPos.row, bPos.col, a);
    log(match, `${placed.name} played ${name}: ${a.name} swaps with ${b.name}.`);
    return { ok: true };
  }
  return { ok: false, code: 'move' };
}
