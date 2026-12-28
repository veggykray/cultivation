// Dowsing Ouija Board — spirit-name bank, shuffle bag, proximity, and sitting state.
// Pure rules so Node tests can drive the Landmark Seance mini-game without a DOM.

export const OUIJA_BAG_KEY = 'cv:seanceOuijaBag';
export const WRONG_LETTER_PENALTY_S = 1.5;
export const LETTER_TIMER_BASE_S = 11;
export const LETTER_TIMER_PER_OCCULT_S = 0.5;
export const LETTER_TIMER_CAP_S = 18;
export const DOWSING_RADIUS_BASE = 0.34;
export const DOWSING_RADIUS_PER_OCCULT = 0.012;
export const DOWSING_RADIUS_CAP = 0.52;
export const LOCK_RADIUS_BASE = 0.016;
export const LOCK_RADIUS_PER_OCCULT = 0.00028;
export const LOCK_RADIUS_CAP = 0.0192;
export const LOCK_RADIUS_NEIGHBOUR_FRAC = 0.46;

const LETTERS_AM = 'ABCDEFGHIJKLM'.split('');
const LETTERS_NZ = 'NOPQRSTUVWXYZ'.split('');
const DIGITS = '1234567890'.split('');

function arcPoint(i, n, cx, cy, rx, ry, a0, a1) {
  const t = n <= 1 ? 0.5 : i / (n - 1);
  const a = a0 + (a1 - a0) * t;
  return { x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry };
}

/** Board marks in 0–100 stage space. Shared by the sitting UI and Node tests. */
export function ouijaBoardMarks() {
  const marks = [];
  LETTERS_AM.forEach((ch, i) => {
    const p = arcPoint(i, LETTERS_AM.length, 50, 40, 37, 15, Math.PI * 1.08, Math.PI * 1.92);
    marks.push({ id: ch, kind: 'letter', label: ch, x: p.x, y: p.y });
  });
  LETTERS_NZ.forEach((ch, i) => {
    const p = arcPoint(i, LETTERS_NZ.length, 50, 58, 39, 13, Math.PI * 1.10, Math.PI * 1.90);
    marks.push({ id: ch, kind: 'letter', label: ch, x: p.x, y: p.y });
  });
  DIGITS.forEach((ch, i) => {
    marks.push({ id: ch, kind: 'digit', label: ch, x: 18 + i * 7.1, y: 74 });
  });
  marks.push({ id: 'YES', kind: 'yes', label: 'YES', x: 16, y: 16 });
  marks.push({ id: 'NO', kind: 'no', label: 'NO', x: 84, y: 16 });
  marks.push({ id: 'GOODBYE', kind: 'goodbye', label: 'GOODBYE', x: 50, y: 88 });
  return marks;
}

export function ouijaMarkById(id, marks = ouijaBoardMarks()) {
  return marks.find(m => m.id === id) || null;
}

export function minAdjacentLetterGap(marks = ouijaBoardMarks()) {
  const letters = marks.filter(m => m.kind === 'letter');
  let min = Infinity;
  for (let i = 0; i < letters.length; i++) {
    for (let j = i + 1; j < letters.length; j++) {
      const d = euclidean(letters[i].x / 100, letters[i].y / 100, letters[j].x / 100, letters[j].y / 100);
      if (d < min) min = d;
    }
  }
  return min;
}

export function adjacentLetterIds(letter, marks = ouijaBoardMarks()) {
  const id = String(letter || '').toUpperCase();
  const rows = [
    marks.filter(m => m.kind === 'letter' && m.id >= 'A' && m.id <= 'M'),
    marks.filter(m => m.kind === 'letter' && m.id >= 'N' && m.id <= 'Z'),
  ];
  for (const letters of rows) {
    const idx = letters.findIndex(m => m.id === id);
    if (idx < 0) continue;
    const out = [];
    if (letters[idx - 1]) out.push(letters[idx - 1].id);
    if (letters[idx + 1]) out.push(letters[idx + 1].id);
    return out;
  }
  return [];
}

export const OUIJA_NAME_MIN = 4;
export const OUIJA_NAME_MAX = 9;
export const OUIJA_NAME_SHAPE = /^[A-Z]{4,9}$/;

export const OUIJA_WORDS = Object.freeze([
  'MAUD', 'OBED', 'EZRA', 'AMOS', 'ENID', 'EDNA', 'NELL', 'RUTH', 'ABEL', 'LEVI',
  'NOAH', 'SETH', 'ADAM', 'IVOR', 'ADAH', 'IDRIS', 'EVAN', 'ESME', 'ENOS', 'JOEL',
  'JUDE', 'ETTA', 'WILF', 'ROSE', 'LILY', 'HUGH', 'OWEN', 'GWEN', 'BESS', 'PUCK',
  'SALT', 'ANNA', 'JANE', 'HOPE', 'CAIN', 'IRIS', 'ASAPH', 'ELMER', 'UNITY', 'MAISIE',
  'AGNES', 'HIRAM', 'MABEL', 'SILAS', 'ENOCH', 'BERYL', 'ALICE', 'EDITH', 'ANNIE', 'CLARA',
  'DORIS', 'EDGAR', 'ELSIE', 'EMILY', 'FLORA', 'GRACE', 'HENRY', 'HILDA', 'ISAAC', 'JESSE',
  'JONAS', 'NANCY', 'OLIVE', 'PERCY', 'RHODA', 'SARAH', 'SIMON', 'CYRIL', 'ETHEL', 'FRANK',
  'HARRY', 'NORAH', 'RALPH', 'SADIE', 'TILLY', 'ABNER', 'CALEB', 'ELIAS', 'HOSEA', 'JABEZ',
  'JONAH', 'MICAH', 'NAHUM', 'TITUS', 'HIRST', 'FIRTH', 'DUNNE', 'KELPIE', 'NIXIE', 'HERNE',
  'MERCY', 'FAITH', 'HONOR', 'LUCY', 'MARTHA', 'GIDEON', 'HESTER', 'ALFRED', 'OSWALD', 'ARTHUR',
  'ALBERT', 'AUBREY', 'BERTHA', 'DORCAS', 'EDWIN', 'EDWARD', 'ELIJAH', 'ESTHER', 'GEORGE', 'HANNAH',
  'HAROLD', 'HUBERT', 'ISAIAH', 'JOSEPH', 'JOSHUA', 'JUDITH', 'LILIAN', 'LOUISA', 'MAGGIE', 'MURIEL',
  'NATHAN', 'NELLIE', 'PHOEBE', 'RACHEL', 'ROBERT', 'SAMUEL', 'SOPHIA', 'THOMAS', 'WALTER', 'WINNIE',
  'REUBEN', 'VIOLET', 'MINNIE', 'BESSIE', 'LISTER', 'KETTLE', 'OBERON', 'MALKIN', 'STANLEY', 'SIDNEY',
  'CECILY', 'HORACE', 'GLADYS', 'LETTIE', 'SYBIL', 'WILBUR', 'ANDREW', 'EUGENE', 'ERNEST', 'EPHRAIM',
  'FLORRIE', 'TABITHA', 'CLARICE', 'MALACHI', 'ABRAHAM', 'BARNABY', 'DOROTHY', 'HERBERT', 'LEONARD', 'MATILDA',
  'OCTAVIA', 'REBECCA', 'ACKROYD', 'BRAMLEY', 'HOLROYD', 'PADFOOT', 'BOGGART', 'GYTRASH', 'SHIPTON', 'TITANIA',
  'CHARITY', 'WILFRED', 'GABRIEL', 'ZACHARY', 'GILBERT', 'PHYLLIS', 'LOTTIE', 'POLLY', 'DAISY', 'BARNABAS',
  'MORWENNA', 'THADDEUS', 'BRAMWELL', 'AUGUSTUS', 'CORDELIA', 'EZEKIEL', 'LAVINIA', 'OCTAVIUS', 'PERCIVAL', 'PHINEAS',
  'ROSAMUND', 'BARGHEST', 'CRABTREE', 'ARMITAGE', 'WHITAKER', 'DEWHURST', 'CROSSLEY', 'EASTWOOD', 'HORSFALL', 'FAIRBANK',
  'WADSWORTH', 'HABAKKUK', 'NEHEMIAH', 'MARGARET', 'BENJAMIN', 'JONATHAN', 'NICHOLAS', 'THEODORE', 'FLORENCE', 'GERTRUDE',
  'WINIFRED', 'CLARENCE', 'REGINALD', 'BEATRICE', 'ROSALIND', 'THEODORA', 'VIRGINIA', 'JEREMIAH', 'HEZEKIAH', 'JEDIDIAH',
  'SUTCLIFFE', 'HELLIWELL', 'CORNELIUS', 'MILLICENT', 'NATHANIEL', 'ZACHARIAH', 'ZECHARIAH', 'ZEPHANIAH', 'ELIZABETH', 'CATHERINE',
  'ALEXANDER', 'FREDERICK', 'SCHOFIELD', 'BROADBENT', 'GREENWOOD', 'ARCHIBALD', 'HOBGOBLIN', 'CERNUNNOS', 'PRUDENCE', 'PATIENCE',
  'WATCHER', 'BOUND', 'PELL', 'WESSENDEN',
]);

const WORD_SET = new Set(OUIJA_WORDS);

export function isOuijaWord(word) {
  return WORD_SET.has(String(word || ''));
}

export function ouijaWordBankIssues(words = OUIJA_WORDS) {
  const issues = [];
  const seen = new Set();
  for (const word of words) {
    if (!OUIJA_NAME_SHAPE.test(word)) issues.push(`bad shape: ${word}`);
    if (seen.has(word)) issues.push(`duplicate: ${word}`);
    seen.add(word);
  }
  if (words.length < 150) issues.push(`too few names: ${words.length}`);
  if (words.length > 250) issues.push(`too many names: ${words.length}`);
  return issues;
}

function clampOccult(occult) {
  return Math.max(0, Number(occult) || 0);
}

export function letterTimerSeconds(occult) {
  return Math.min(LETTER_TIMER_CAP_S, LETTER_TIMER_BASE_S + LETTER_TIMER_PER_OCCULT_S * clampOccult(occult));
}

export function dowsingRadius(occult) {
  return Math.min(DOWSING_RADIUS_CAP, DOWSING_RADIUS_BASE + DOWSING_RADIUS_PER_OCCULT * clampOccult(occult));
}

export function lockRadius(occult) {
  const scaled = Math.min(LOCK_RADIUS_CAP, LOCK_RADIUS_BASE + LOCK_RADIUS_PER_OCCULT * clampOccult(occult));
  const neighbourCap = minAdjacentLetterGap() * LOCK_RADIUS_NEIGHBOUR_FRAC;
  return Math.min(scaled, neighbourCap);
}

export function euclidean(ax, ay, bx, by) {
  return Math.hypot((Number(ax) || 0) - (Number(bx) || 0), (Number(ay) || 0) - (Number(by) || 0));
}

/** 0 cold → 1 dead-on, using real Euclidean distance in board space (0–1). */
export function dowsingProximity(glassX, glassY, targetX, targetY, occult = 0) {
  const radius = dowsingRadius(occult);
  if (!(radius > 0)) return 0;
  const dist = euclidean(glassX, glassY, targetX, targetY);
  if (dist >= radius) return 0;
  return Math.max(0, Math.min(1, 1 - dist / radius));
}

export function glassOverTarget(glassX, glassY, targetX, targetY, occult = 0) {
  return euclidean(glassX, glassY, targetX, targetY) <= lockRadius(occult);
}

/** Clicking a letter mark locks only that letter. Adjacent glyphs never count as the target. */
export function clickedLetterHitsTarget(clickedLetter, targetLetter) {
  const got = String(clickedLetter || '').toUpperCase();
  const want = String(targetLetter || '').toUpperCase();
  return !!got && got === want;
}

/**
 * Resolve a tap on the board.
 * A letter-mark click is judged by the clicked glyph, not by a wide radius.
 * A parchment tap locks only when the glass sits closely over the target.
 */
export function resolveOuijaTap({
  clickedId = '',
  glassX = 0,
  glassY = 0,
  targetLetter = '',
  occult = 0,
  marks = ouijaBoardMarks(),
} = {}) {
  const target = ouijaMarkById(String(targetLetter || '').toUpperCase(), marks);
  const clicked = clickedId ? ouijaMarkById(String(clickedId).toUpperCase(), marks) : null;
  if (clicked?.kind === 'goodbye') return { hit: false, miss: false, goodbye: true, letter: 'GOODBYE' };
  if (clicked?.kind === 'letter') {
    const hit = clickedLetterHitsTarget(clicked.id, target?.id);
    return { hit, miss: !hit, goodbye: false, letter: clicked.id };
  }
  if (!target) return { hit: false, miss: false, goodbye: false, letter: '' };
  const gx = Number(glassX) || 0;
  const gy = Number(glassY) || 0;
  if (glassOverTarget(gx, gy, target.x / 100, target.y / 100, occult)) {
    return { hit: true, miss: false, goodbye: false, letter: target.id };
  }
  let nearest = null;
  let best = 0.085;
  for (const mark of marks) {
    if (mark.kind !== 'letter' && mark.kind !== 'goodbye') continue;
    const d = euclidean(gx, gy, mark.x / 100, mark.y / 100);
    if (d < best) { best = d; nearest = mark; }
  }
  if (nearest?.kind === 'goodbye') return { hit: false, miss: false, goodbye: true, letter: 'GOODBYE' };
  if (nearest?.kind === 'letter') return { hit: false, miss: true, goodbye: false, letter: nearest.id };
  return { hit: false, miss: false, goodbye: false, letter: '' };
}

export function dowsingTell(proximity, { overTarget = false } = {}) {
  const p = Math.max(0, Math.min(1, Number(proximity) || 0));
  if (overTarget || p >= 0.92) return 'Rattling — tap to lock';
  if (p >= 0.68) return 'Close…';
  if (p >= 0.32) return 'A draught…';
  return 'Cold…';
}

function defaultStorage() {
  try {
    if (typeof localStorage !== 'undefined' && localStorage) return localStorage;
  } catch {}
  return null;
}

const memoryBags = new Map();

function readBag(storage) {
  if (!storage) {
    const mem = memoryBags.get('mem');
    return Array.isArray(mem) ? mem.slice() : null;
  }
  try {
    const raw = storage.getItem(OUIJA_BAG_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(w => isOuijaWord(w)) : null;
  } catch {
    return null;
  }
}

function writeBag(storage, bag) {
  if (!storage) {
    memoryBags.set('mem', bag.slice());
    return;
  }
  try { storage.setItem(OUIJA_BAG_KEY, JSON.stringify(bag)); } catch {}
}

export function shuffleOuijaWords(words = OUIJA_WORDS, random = Math.random) {
  const bag = words.slice();
  for (let i = bag.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [bag[i], bag[j]] = [bag[j], bag[i]];
  }
  return bag;
}

export function resetOuijaBag(storage = defaultStorage()) {
  writeBag(storage, []);
  memoryBags.delete('mem');
}

export function nextOuijaWord({ storage = defaultStorage(), random = Math.random, words = OUIJA_WORDS } = {}) {
  let bag = readBag(storage);
  if (!bag || !bag.length) bag = shuffleOuijaWords(words, random);
  const word = bag.shift();
  writeBag(storage, bag);
  return word;
}

export function peekOuijaBag(storage = defaultStorage()) {
  return readBag(storage) || [];
}

export function createDowsingSession({ word, occult = 0, now = 0 } = {}) {
  const secret = String(word || '').toUpperCase();
  if (!OUIJA_NAME_SHAPE.test(secret)) throw new Error('Dowsing needs a spirit name of 4 to 9 letters.');
  const timer = letterTimerSeconds(occult);
  return {
    word: secret,
    occult: clampOccult(occult),
    found: [],
    index: 0,
    timer,
    timerMax: timer,
    startedAt: now,
    status: 'playing',
    lastMiss: null,
    misses: 0,
  };
}

export function currentTargetLetter(session) {
  if (!session || session.status !== 'playing') return '';
  return session.word[session.index] || '';
}

export function revealedWord(session) {
  if (!session) return '____';
  return session.word.split('').map((ch, i) => (i < session.found.length ? ch : '_')).join('');
}

function cloneSession(session) {
  return { ...session, found: session.found.slice() };
}

export function tickDowsing(session, dt) {
  if (!session || session.status !== 'playing') return session;
  const next = cloneSession(session);
  next.timer = Math.max(0, next.timer - Math.max(0, Number(dt) || 0));
  if (next.timer <= 0) {
    next.timer = 0;
    next.status = 'shattered';
  }
  return next;
}

export function lockLetter(session, letter) {
  if (!session || session.status !== 'playing') return { session, ok: false, reason: 'idle' };
  const want = currentTargetLetter(session);
  const got = String(letter || '').toUpperCase();
  if (got !== want) return missLetter(session, got);
  const next = cloneSession(session);
  next.found.push(got);
  next.index += 1;
  next.lastMiss = null;
  if (next.index >= next.word.length) {
    next.status = 'held';
    next.timer = next.timerMax;
  } else {
    next.timer = next.timerMax;
  }
  return { session: next, ok: true, locked: got };
}

export function missLetter(session, letter) {
  if (!session || session.status !== 'playing') return { session, ok: false, reason: 'idle' };
  const next = cloneSession(session);
  next.misses += 1;
  next.lastMiss = String(letter || '').toUpperCase();
  next.timer = Math.max(0, next.timer - WRONG_LETTER_PENALTY_S);
  if (next.timer <= 0) {
    next.timer = 0;
    next.status = 'shattered';
  }
  return { session: next, ok: false, reason: 'wrong', penalty: WRONG_LETTER_PENALTY_S };
}

export function bailGoodbye(session) {
  if (!session || session.status !== 'playing') return { session, ok: false, reason: 'idle' };
  if (session.found.length < 1) return { session, ok: false, reason: 'need-letter' };
  const next = cloneSession(session);
  next.status = 'partial';
  return { session: next, ok: true, outcome: 'partial' };
}

export function sittingOutcome(session) {
  if (!session) return null;
  if (session.status === 'held') return 'held';
  if (session.status === 'partial') return 'partial';
  if (session.status === 'shattered') return 'botched';
  return null;
}

export const OUIJA_OMENS = Object.freeze([
  'The glass spelled the name, then sat still. Somebody in the parish already knew.',
  'The spirit gave its name and nowt else. The cellar kept the rest to itself.',
  'It came through clean. Best not repeat the name on the bus.',
  'The board gave the name and asked for nowt else. Typical.',
  'Held, inked, and done. The pike can keep its weather.',
]);

export function omenForWord(word, seed = 0) {
  const n = Math.abs(Number(seed) || 0) + String(word || '').length;
  return OUIJA_OMENS[n % OUIJA_OMENS.length];
}
