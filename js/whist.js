// Yorkshire Nomination Whist — Polaroid trick-taking.
// Pure and deterministic from its inputs: no DOM, no database.
// Practice matches never touch followers, contests, or the tin.
import { STAT_KEYS, STAT_LABELS, ROLES } from './config.js';
import * as E from './engine.js';
import { getManifest } from './portraits.js';
import { leaderById, leaderAsSpeaker } from './leaders.js';

export const SUITS = STAT_KEYS.slice();
export const SUIT_LABELS = { ...STAT_LABELS };
export const SUIT_SYMBOLS = {
  devotion: '✦',
  charm: '♥',
  menace: '♠',
  occult: '☾',
};
export const CAREERS = ['Clergy', 'Medical', 'Civic', 'Trades', 'Occult', 'Locals'];
export const MIN_HAND = 3;
export const MAX_HAND = 7;
export const ROUNDS = 3;
export const DRIFTER_NAME = 'Local Drifter';

const ROLE_CAREER = {
  Acolyte: 'Clergy',
  Scribe: 'Civic',
  Enforcer: 'Trades',
  Oracle: 'Occult',
  Archivist: 'Civic',
  Artisan: 'Trades',
  Warden: 'Civic',
  Seer: 'Occult',
  Envoy: 'Civic',
  Apothecary: 'Medical',
  Cartographer: 'Trades',
  Chronicler: 'Civic',
  'Cult Leader': 'Locals',
};

const LEADER_CAREER = {
  'chapel-preacher': 'Clergy',
  'town-clerk': 'Civic',
  'parish-treasurer': 'Civic',
  'market-hustler': 'Trades',
  'moorland-occultist': 'Occult',
  'mugshot-heavy': 'Trades',
};

const PORTRAIT_CAREER = {
  'rare-050': 'Medical',
  'epic-038': 'Clergy',
  'legendary-032': 'Occult',
  'uncommon-051': 'Medical',
  'rare-048': 'Medical',
  'rare-047': 'Trades',
  'rare-049': 'Occult',
  'epic-037': 'Civic',
  'uncommon-024': 'Civic',
  'uncommon-056': 'Civic',
  'uncommon-050': 'Trades',
};

const OCCULT_RE = /\b(vodou|voodoo|occult|occultist|ritual|ceremonial|séance|seance|witch|medium|chalk ritual|bone bead|plumb-bob|dowsing)\b/i;
const MEDICAL_RE = /\b(doctor|g\.?p\.?|nurse|surgery|stethoscope|herbalist|apothecary|physician|midwife)\b/i;
const CLERGY_RE = /\b(vicar|anglican|cassock|dog collar|clergy|curate|rector|parish church|vestry|hymn|choir|chapel)\b/i;
const CIVIC_RE = /\b(clerk|council|town hall|archivist|police|constable|mayor|ledger|treasurer|post office|librarian|magistrate)\b/i;
const TRADES_RE = /\b(butcher|mill|miner|watchmaker|boiler suit|joiner|mechanic|night-watch|quarry|foreman|apprentice|meat hook|apron)\b/i;

function plateIdOf(person) {
  if (!person) return null;
  if (typeof person.portrait === 'string') return person.portrait;
  if (person.portrait && typeof person.portrait.id === 'string') return person.portrait.id;
  return person.portraitId || null;
}

function plateOf(person) {
  const id = plateIdOf(person);
  const man = getManifest() || [];
  return (id && man.find(p => p.id === id)) || null;
}

function normName(name) {
  return String(name || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function shortName(name) {
  const raw = String(name || 'Unknown').replace(/["“”]/g, '');
  const parts = raw.split(/\s+/).filter(Boolean);
  if (parts.length <= 2) return raw;
  return parts[0] + ' ' + parts[parts.length - 1];
}

export function statsOf(person) {
  const raw = E.memberStats(person || {});
  return {
    devotion: Number(raw.devotion) || 0,
    charm: Number(raw.charm) || 0,
    menace: Number(raw.menace) || 0,
    occult: Number(raw.occult) || 0,
  };
}

// Highest stat wins. Ties break Devotion, then Charm, then Menace, then Occult.
export function leadingStat(stats) {
  const s = statsOf({ stats });
  let best = SUITS[0];
  for (const key of SUITS) {
    if ((s[key] || 0) > (s[best] || 0)) best = key;
  }
  return best;
}

export function careerBlob(person) {
  const plate = plateOf(person);
  const named = person?.isLeader ? (leaderById(person.portrait) || leaderById(plateIdOf(person))) : null;
  return [
    person?.role, person?.job, person?.calling, person?.name, person?.bio, person?.style, person?.styleName,
    named?.style, named?.styleName, named?.bio, named?.flavour,
    plate?.vibe, plate?.setting, plate?.props, plateIdOf(person),
  ].filter(Boolean).join(' ');
}

export function careerOf(person) {
  if (!person) return 'Locals';
  if (person.career && CAREERS.includes(person.career)) return person.career;
  const id = plateIdOf(person);
  if (id && PORTRAIT_CAREER[id]) return PORTRAIT_CAREER[id];
  const named = person.isLeader ? (leaderById(person.id) || leaderById(id) || leaderById(person.portrait)) : null;
  if (named?.style && LEADER_CAREER[named.style]) return LEADER_CAREER[named.style];
  if (person.style && LEADER_CAREER[person.style]) return LEADER_CAREER[person.style];
  const blob = careerBlob(person);
  if (OCCULT_RE.test(blob)) return 'Occult';
  if (MEDICAL_RE.test(blob)) return 'Medical';
  if (CLERGY_RE.test(blob) && !/\b(vodou|voodoo)\b/i.test(blob)) return 'Clergy';
  if (CIVIC_RE.test(blob)) return 'Civic';
  if (TRADES_RE.test(blob)) return 'Trades';
  if (person.role && ROLE_CAREER[person.role]) return ROLE_CAREER[person.role];
  if (ROLES.includes(person.role) && ROLE_CAREER[person.role]) return ROLE_CAREER[person.role];
  return 'Locals';
}

export function cardFromPerson(person, owner, extra = {}) {
  const stats = statsOf(person);
  const suit = leadingStat(stats);
  const rank = stats[suit];
  const career = extra.career || careerOf(person);
  const plate = plateOf(person);
  return {
    id: extra.id || person.id || ('card-' + (person.seed || person.name || 'x')),
    name: extra.name || person.name || DRIFTER_NAME,
    short: shortName(extra.name || person.name || DRIFTER_NAME),
    role: person.role || extra.role || 'Local',
    rarity: person.rarity || extra.rarity || 'common',
    stats,
    suit,
    suitLabel: SUIT_LABELS[suit],
    suitSymbol: SUIT_SYMBOLS[suit],
    rank,
    career,
    portrait: plateIdOf(person) || extra.portrait || null,
    portraitPath: person.portraitPath || plate?.path || extra.portraitPath || null,
    portraitProvider: person.portraitProvider || extra.portraitProvider || null,
    gender: person.gender || plate?.gender || extra.gender || 'any',
    owner,
    standIn: !!extra.standIn || !!person.standIn,
    isLeader: !!person.isLeader,
    seed: person.seed || extra.seed || null,
  };
}

export function cardLabel(card) {
  if (!card) return '';
  return `${card.rank} of ${card.suitLabel || SUIT_LABELS[card.suit]}`;
}

function takeUnique(people) {
  const seenId = new Set();
  const seenPlate = new Set();
  const seenName = new Set();
  const out = [];
  for (const person of people || []) {
    if (!person || person.status === 'deceased') continue;
    const id = String(person.id || '');
    const plate = plateIdOf(person);
    const name = normName(person.name);
    if (id && seenId.has(id)) continue;
    if (plate && seenPlate.has(plate)) continue;
    if (name && seenName.has(name)) continue;
    if (id) seenId.add(id);
    if (plate) seenPlate.add(plate);
    if (name) seenName.add(name);
    out.push(person);
  }
  return out;
}

export function uniquePeople(people) {
  return takeUnique(people);
}

function usedKeys(people) {
  const plates = new Set();
  const names = new Set();
  const ids = new Set();
  for (const p of people || []) {
    const plate = plateIdOf(p) || p.portrait;
    if (plate) plates.add(plate);
    if (p.name) names.add(normName(p.name));
    if (p.id) ids.add(String(p.id));
  }
  return { plates, names, ids };
}

export function localDrifter(seed, i, used = {}) {
  const usedPortraits = [...(used.plates || [])];
  const m = E.genMember(`whist-drifter:${seed}:${i}`, {
    id: `drifter-${seed}-${i}`,
    rarity: 'common',
    usedPortraits,
    origin: { kind: 'whist-drifter' },
  });
  m.name = i === 0 ? DRIFTER_NAME : `${DRIFTER_NAME} (${i + 1})`;
  m.role = 'Local';
  m.standIn = true;
  m.career = 'Locals';
  return m;
}

export function padToPlayable(people, seed, blocked = []) {
  const pool = takeUnique(people);
  const used = usedKeys([...pool, ...blocked]);
  let i = 0;
  while (pool.length < MIN_HAND) {
    let drifter = localDrifter(seed, i++, used);
    let guard = 0;
    while ((used.plates.has(plateIdOf(drifter)) || used.names.has(normName(drifter.name))) && guard < 40) {
      drifter = localDrifter(seed, i++, used);
      guard++;
    }
    pool.push(drifter);
    const plate = plateIdOf(drifter);
    if (plate) used.plates.add(plate);
    used.names.add(normName(drifter.name));
    used.ids.add(drifter.id);
  }
  return pool;
}

export function excludeAgainst(people, blocked) {
  const used = usedKeys(blocked);
  return takeUnique(people).filter(p => {
    const plate = plateIdOf(p);
    const name = normName(p.name);
    if (plate && used.plates.has(plate)) return false;
    if (name && used.names.has(name)) return false;
    return true;
  });
}

export function playerRoster(cult, members) {
  const leader = cult ? leaderAsSpeaker(cult) : null;
  const living = (members || []).filter(m => m && m.status !== 'deceased');
  return takeUnique([leader, ...living].filter(Boolean));
}

export function rivalRoster(cult, members, blocked = []) {
  const leader = cult ? {
    ...leaderAsSpeaker(cult),
    id: 'rival-leader-' + (cult.uid || cult.id || 'hall'),
    name: cult.leader?.name || cult.name || 'Rival leader',
    portrait: cult.leader?.portrait,
    portraitPath: cult.leader?.portraitPath,
    portraitProvider: cult.leader?.portraitProvider,
    gender: cult.leader?.gender,
    isLeader: true,
  } : null;
  const living = (members || []).filter(m => m && m.status !== 'deceased');
  return excludeAgainst([leader, ...living].filter(Boolean), blocked);
}

export function handSizeFor(playerCount, rivalCount) {
  const availableUnique = Math.min(Number(playerCount) || 0, Number(rivalCount) || 0);
  return Math.min(MAX_HAND, Math.max(MIN_HAND, availableUnique));
}

export function forbiddenBid(handSize, firstBid) {
  if (firstBid == null || !Number.isFinite(firstBid)) return null;
  return handSize - firstBid;
}

export function legalBids(match, who) {
  const n = match.handSize;
  const bids = [];
  const first = match.firstBidder;
  const other = first === 'player' ? 'rival' : 'player';
  const banned = who === other && match.bids[first] != null ? forbiddenBid(n, match.bids[first]) : null;
  for (let i = 0; i <= n; i++) {
    if (banned != null && i === banned) continue;
    bids.push(i);
  }
  return bids;
}

export function isLegalBid(match, who, bid) {
  return legalBids(match, who).includes(bid);
}

function shuffle(list, rand) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function dealHands(playerPool, rivalPool, handSize, seed) {
  const rand = E.rng(seed);
  const playerCards = shuffle(playerPool, rand).slice(0, handSize);
  const rivalCards = shuffle(rivalPool, rand).slice(0, handSize);
  return { playerHand: playerCards, rivalHand: rivalCards };
}

export function pickTrump(playerHand, rivalHand, seed) {
  const present = [...new Set([...(playerHand || []), ...(rivalHand || [])].map(c => c.career).filter(c => CAREERS.includes(c)))];
  const bag = present.length ? present : CAREERS.slice();
  const rand = E.rng(seed);
  return bag[Math.floor(rand() * bag.length)];
}

export function firstBidderForRound(round) {
  return round % 2 === 1 ? 'player' : 'rival';
}

export function scoreRound(bid, tricksWon) {
  const b = Number(bid) || 0;
  const t = Number(tricksWon) || 0;
  if (b === t) return 3 + b;
  return t;
}

export function isTrump(card, trumpCareer) {
  return !!(card && trumpCareer && card.career === trumpCareer);
}

export function resolveTrick(leadCard, followCard, trumpCareer, ledSuit) {
  // A trick is never a draw. The lead holds unless the follower strictly beats them.
  if (!leadCard) return null;
  if (!followCard) return 'leader';
  const leadTrump = isTrump(leadCard, trumpCareer);
  const followTrump = isTrump(followCard, trumpCareer);
  if (leadTrump && followTrump) {
    return followCard.rank > leadCard.rank ? 'follower' : 'leader';
  }
  if (followTrump && !leadTrump) return 'follower';
  if (leadTrump && !followTrump) return 'leader';
  if (followCard.suit === ledSuit && followCard.rank > leadCard.rank) return 'follower';
  return 'leader';
}

export function legalPlays(match, who) {
  const hand = who === 'player' ? match.playerHand : match.rivalHand;
  if (!hand?.length) return [];
  const trick = match.trick || {};
  const led = trick.ledSuit;
  const leading = !trick.leadCard;
  if (leading || !led) return hand.slice();
  const suited = hand.filter(c => c.suit === led);
  return suited.length ? suited : hand.slice();
}

export function isLegalPlay(match, who, cardId) {
  return legalPlays(match, who).some(c => c.id === cardId);
}

function cloneMatch(match) {
  return {
    ...match,
    playerPool: match.playerPool.slice(),
    rivalPool: match.rivalPool.slice(),
    playerHand: match.playerHand.slice(),
    rivalHand: match.rivalHand.slice(),
    bids: { ...match.bids },
    tricksWon: { ...match.tricksWon },
    totals: { ...match.totals },
    trick: { ...match.trick },
    rounds: match.rounds.map(r => ({ ...r, bids: { ...r.bids }, tricks: { ...r.tricks }, points: { ...r.points } })),
    log: match.log.slice(),
  };
}

function emptyTrick() {
  return { ledSuit: null, leadWho: null, leadCard: null, followCard: null, winner: null };
}

export function createMatch({ playerPool, rivalPool, seed = 'whist' } = {}) {
  const pPool = (playerPool || []).map(c => c.suit ? c : cardFromPerson(c, 'player'));
  const rPool = (rivalPool || []).map(c => c.suit ? c : cardFromPerson(c, 'rival'));
  const handSize = handSizeFor(pPool.length, rPool.length);
  const match = {
    seed: String(seed),
    round: 1,
    handSize,
    playerPool: pPool,
    rivalPool: rPool,
    playerHand: [],
    rivalHand: [],
    trumpCareer: null,
    firstBidder: 'player',
    bids: { player: null, rival: null },
    bidTurn: 'player',
    phase: 'setup',
    leader: 'player',
    trick: emptyTrick(),
    tricksWon: { player: 0, rival: 0 },
    tricksPlayed: 0,
    totals: { player: 0, rival: 0 },
    rounds: [],
    winner: null,
    log: [],
  };
  return startRound(match);
}

export function startRound(match) {
  const next = cloneMatch(match);
  const dealt = dealHands(next.playerPool, next.rivalPool, next.handSize, `${next.seed}:deal:${next.round}`);
  next.playerHand = dealt.playerHand;
  next.rivalHand = dealt.rivalHand;
  next.trumpCareer = pickTrump(next.playerHand, next.rivalHand, `${next.seed}:trump:${next.round}`);
  next.firstBidder = firstBidderForRound(next.round);
  next.bids = { player: null, rival: null };
  next.bidTurn = next.firstBidder;
  next.phase = 'bid';
  next.leader = next.firstBidder;
  next.trick = emptyTrick();
  next.tricksWon = { player: 0, rival: 0 };
  next.tricksPlayed = 0;
  next.log.push({ type: 'deal', round: next.round, trump: next.trumpCareer, handSize: next.handSize });
  return next;
}

export function placeBid(match, who, bid) {
  if (match.phase !== 'bid') return { ok: false, code: 'phase', match };
  if (match.bidTurn !== who) return { ok: false, code: 'turn', match };
  const n = Number(bid);
  if (!Number.isInteger(n) || n < 0 || n > match.handSize) return { ok: false, code: 'range', match };
  if (!isLegalBid(match, who, n)) return { ok: false, code: 'total', match, forbidden: forbiddenBid(match.handSize, match.bids[match.firstBidder]) };
  const next = cloneMatch(match);
  next.bids[who] = n;
  next.log.push({ type: 'bid', who, bid: n, round: next.round });
  const other = who === 'player' ? 'rival' : 'player';
  if (next.bids[other] == null) {
    next.bidTurn = other;
    return { ok: true, match: next };
  }
  const p = next.bids.player;
  const r = next.bids.rival;
  if (p > r) next.leader = 'player';
  else if (r > p) next.leader = 'rival';
  else next.leader = next.firstBidder;
  next.phase = 'play';
  next.bidTurn = null;
  next.trick = emptyTrick();
  next.log.push({ type: 'lead', who: next.leader, round: next.round });
  return { ok: true, match: next };
}

function removeFromHand(hand, cardId) {
  const i = hand.findIndex(c => c.id === cardId);
  if (i < 0) return null;
  const [card] = hand.splice(i, 1);
  return card;
}

function finishRound(match) {
  const next = match;
  const playerPts = scoreRound(next.bids.player, next.tricksWon.player);
  const rivalPts = scoreRound(next.bids.rival, next.tricksWon.rival);
  next.totals.player += playerPts;
  next.totals.rival += rivalPts;
  next.rounds.push({
    round: next.round,
    trump: next.trumpCareer,
    bids: { ...next.bids },
    tricks: { ...next.tricksWon },
    points: { player: playerPts, rival: rivalPts },
  });
  next.log.push({ type: 'round', round: next.round, points: { player: playerPts, rival: rivalPts } });
  if (next.round >= ROUNDS) {
    next.phase = 'done';
    if (next.totals.player > next.totals.rival) next.winner = 'player';
    else if (next.totals.rival > next.totals.player) next.winner = 'rival';
    else next.winner = 'draw';
    return next;
  }
  next.phase = 'tally';
  return next;
}

export function nextRound(match) {
  if (match.phase !== 'tally') return match;
  const next = cloneMatch(match);
  next.round += 1;
  return startRound(next);
}

export function playCard(match, who, cardId) {
  if (match.phase !== 'play') return { ok: false, code: 'phase', match };
  if (match.trick?.winner) return { ok: false, code: 'trick', match };
  const leader = match.leader;
  const follower = leader === 'player' ? 'rival' : 'player';
  const expecting = match.trick.leadCard ? follower : leader;
  if (who !== expecting) return { ok: false, code: 'turn', match };
  if (!isLegalPlay(match, who, cardId)) return { ok: false, code: 'suit', match, ledSuit: match.trick.ledSuit };
  const next = cloneMatch(match);
  const hand = who === 'player' ? next.playerHand : next.rivalHand;
  const card = removeFromHand(hand, cardId);
  if (!card) return { ok: false, code: 'missing', match };
  if (!next.trick.leadCard) {
    next.trick.leadWho = who;
    next.trick.leadCard = card;
    next.trick.ledSuit = card.suit;
    next.log.push({ type: 'play', who, cardId: card.id, ledSuit: card.suit });
    return { ok: true, match: next };
  }
  next.trick.followCard = card;
  const side = resolveTrick(next.trick.leadCard, next.trick.followCard, next.trumpCareer, next.trick.ledSuit);
  const winner = side === 'follower'
    ? (next.trick.leadWho === 'player' ? 'rival' : 'player')
    : next.trick.leadWho;
  next.trick.winner = winner;
  next.tricksWon[winner] += 1;
  next.tricksPlayed += 1;
  // Whoever takes the trick always leads the next one.
  next.leader = winner;
  next.log.push({ type: 'trick', winner, ledSuit: next.trick.ledSuit });
  if (next.tricksPlayed >= next.handSize) {
    return { ok: true, match: finishRound(next), trickDone: true };
  }
  return { ok: true, match: next, trickDone: true };
}

export function clearTrick(match) {
  if (!match.trick?.winner) return match;
  const next = cloneMatch(match);
  // Keep the trick winner as leader so Trick 2..N always open with lastTrick.winner.
  next.leader = match.trick.winner;
  next.trick = emptyTrick();
  return next;
}

export function estimateTricks(hand, trumpCareer) {
  let n = 0;
  for (const c of hand || []) {
    const trump = isTrump(c, trumpCareer);
    if (trump && c.rank >= 8) n += 1;
    else if (trump && c.rank >= 5) n += 0.7;
    else if (trump) n += 0.4;
    else if (c.rank >= 11) n += 0.9;
    else if (c.rank >= 8) n += 0.55;
    else if (c.rank >= 6) n += 0.25;
  }
  const cap = (hand || []).length;
  return Math.max(0, Math.min(cap, Math.round(n)));
}

export function chooseAiBid(match, who = 'rival') {
  const legal = legalBids(match, who);
  const hand = who === 'player' ? match.playerHand : match.rivalHand;
  let want = estimateTricks(hand, match.trumpCareer);
  if (!legal.includes(want)) {
    const down = [...legal].filter(b => b < want).sort((a, b) => b - a)[0];
    const up = [...legal].filter(b => b > want).sort((a, b) => a - b)[0];
    if (down != null && up != null) want = (want - down) <= (up - want) ? down : up;
    else want = down ?? up ?? legal[0] ?? 0;
  }
  return want;
}

function wouldWinFollow(leadCard, followCard, trumpCareer, ledSuit) {
  return resolveTrick(leadCard, followCard, trumpCareer, ledSuit) === 'follower';
}

export function chooseAiPlay(match, who = 'rival') {
  const legal = legalPlays(match, who);
  if (!legal.length) return null;
  const bid = match.bids[who] ?? 0;
  const won = match.tricksWon[who] ?? 0;
  const need = bid - won;
  const leading = !match.trick.leadCard;
  const byRank = (a, b) => a.rank - b.rank || String(a.id).localeCompare(String(b.id));
  if (leading) {
    const sorted = legal.slice().sort(byRank);
    if (need > 0) {
      const trumps = sorted.filter(c => isTrump(c, match.trumpCareer));
      if (trumps.length) return trumps[trumps.length - 1];
      return sorted[sorted.length - 1];
    }
    return sorted[0];
  }
  const leadCard = match.trick.leadCard;
  const winners = legal.filter(c => wouldWinFollow(leadCard, c, match.trumpCareer, match.trick.ledSuit)).sort(byRank);
  const losers = legal.filter(c => !wouldWinFollow(leadCard, c, match.trumpCareer, match.trick.ledSuit)).sort(byRank);
  if (need > 0) return (winners[0] || losers[0] || legal[0]);
  return (losers[losers.length - 1] || winners[0] || legal[0]);
}

export function applyAiBid(match, who = 'rival') {
  return placeBid(match, who, chooseAiBid(match, who));
}

export function applyAiPlay(match, who = 'rival') {
  const card = chooseAiPlay(match, who);
  if (!card) return { ok: false, code: 'none', match };
  return playCard(match, who, card.id);
}

export function currentActor(match) {
  if (!match) return null;
  if (match.phase === 'bid') return match.bidTurn;
  if (match.phase === 'play') {
    if (match.trick?.winner) return null;
    if (!match.trick.leadCard) return match.leader;
    return match.leader === 'player' ? 'rival' : 'player';
  }
  return null;
}

export function resultLabel(winner) {
  if (winner === 'player') return 'You take the table';
  if (winner === 'rival') return 'The other hall takes the table';
  if (winner === 'draw') return 'The book is level';
  return '';
}

export function buildTable({ playerCult, playerMembers, rivalCult, rivalMembers, seed }) {
  const rawPlayer = playerRoster(playerCult, playerMembers);
  const playerPeople = padToPlayable(rawPlayer, seed + ':player');
  const rawRival = rivalRoster(rivalCult, rivalMembers, playerPeople);
  const rivalPeople = padToPlayable(rawRival, seed + ':rival', playerPeople);
  const playerPool = playerPeople.map(p => cardFromPerson(p, 'player', { standIn: !!p.standIn, career: p.career }));
  const rivalPool = rivalPeople.map(p => cardFromPerson(p, 'rival', { standIn: !!p.standIn, career: p.career }));
  return {
    playerPool,
    rivalPool,
    padded: playerPeople.some(p => p.standIn) || rivalPeople.some(p => p.standIn),
    handSize: handSizeFor(playerPool.length, rivalPool.length),
  };
}
