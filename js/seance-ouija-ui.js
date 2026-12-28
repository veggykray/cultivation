// Dowsing Ouija Board sitting. Visual play only; outcomes settle through game.js.
import {
  createDowsingSession, currentTargetLetter, revealedWord, tickDowsing, lockLetter,
  missLetter, bailGoodbye, sittingOutcome, dowsingProximity, glassOverTarget, dowsingTell,
  nextOuijaWord, omenForWord, lockRadius,
} from './seance-ouija.js';

const LETTERS_AM = 'ABCDEFGHIJKLM'.split('');
const LETTERS_NZ = 'NOPQRSTUVWXYZ'.split('');
const DIGITS = '1234567890'.split('');

let live = null;

function arcPoint(i, n, cx, cy, rx, ry, a0, a1) {
  const t = n <= 1 ? 0.5 : i / (n - 1);
  const a = a0 + (a1 - a0) * t;
  return { x: cx + Math.cos(a) * rx, y: cy + Math.sin(a) * ry };
}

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

function markById(id) {
  return ouijaBoardMarks().find(m => m.id === id) || null;
}

function boardPoint(stage, clientX, clientY) {
  const box = stage.getBoundingClientRect();
  const x = ((clientX - box.left) / Math.max(1, box.width)) * 100;
  const y = ((clientY - box.top) / Math.max(1, box.height)) * 100;
  return {
    x: Math.max(4, Math.min(96, x)),
    y: Math.max(6, Math.min(94, y)),
  };
}

function nearestLetter(x, y) {
  let best = null;
  let bestD = 8.5;
  for (const mark of ouijaBoardMarks()) {
    if (mark.kind !== 'letter' && mark.kind !== 'goodbye') continue;
    const d = Math.hypot(mark.x - x, mark.y - y);
    if (d < bestD) { bestD = d; best = mark; }
  }
  return best;
}

function slotsHTML(session) {
  const revealAll = session.status === 'shattered' || session.status === 'held' || session.status === 'partial';
  return session.word.split('').map((ch, i) => {
    const shown = revealAll || i < session.found.length ? session.word[i] : '_';
    const locked = revealAll || i < session.found.length ? ' is-locked' : (i === session.index ? ' is-next' : '');
    const revealed = revealAll && i >= session.found.length ? ' is-revealed' : '';
    return `<span class="ouija-slot${locked}${revealed}" data-ouija-slot="${i}">${shown}</span>`;
  }).join('');
}

function marksHTML() {
  return ouijaBoardMarks().map(mark => {
    const cls = `ouija-mark is-${mark.kind}`;
    return `<span class="${cls}" data-ouija-mark="${mark.id}" style="left:${mark.x}%;top:${mark.y}%">${mark.label}</span>`;
  }).join('');
}

export function ouijaSittingHTML({ siteName, sitterName, occult }) {
  return `<div class="ouija-sitting" id="ouijaSitting">
    <div class="ouija-hud">
      <p class="ouija-kicker">Dowsing Ouija · ${siteName}</p>
      <div class="ouija-slots" id="ouijaSlots" aria-label="Five letter slots"></div>
      <div class="ouija-readout">
        <span id="ouijaTell">Cold…</span>
        <span id="ouijaTimer">0.0</span>
      </div>
      <p class="ouija-sitter tiny">${sitterName} · Occult ${occult}</p>
    </div>
    <div class="ouija-stage" id="ouijaStage">
      <img class="ouija-photo" src="assets/seance-ouija-parchment.jpg" alt="Grimy oily cellar parchment">
      <div class="ouija-patina" aria-hidden="true"></div>
      <div class="ouija-grease" aria-hidden="true"></div>
      <div class="ouija-candlelight" id="ouijaCandlelight" aria-hidden="true"></div>
      <div class="ouija-ink" id="ouijaInk">${marksHTML()}</div>
      <div class="ouija-candle" id="ouijaCandle" aria-hidden="true">
        <i class="ouija-wick"></i>
        <i class="ouija-flame"></i>
        <i class="ouija-smoke"></i>
        <b class="ouija-stub"></b>
      </div>
      <div class="ouija-glass" id="ouijaGlass" aria-hidden="true">
        <i class="ouija-glass-rim"></i>
        <i class="ouija-glass-lens"></i>
        <i class="ouija-glass-shine"></i>
      </div>
      <div class="ouija-crack" id="ouijaCrack" hidden aria-hidden="true"></div>
      <div class="ouija-shards" id="ouijaShards" aria-hidden="true"></div>
    </div>
    <p class="ouija-hint tiny">Move the upturned pint glass. Heat means the letter is near. Tap to lock. GOODBYE ends a partial sitting.</p>
  </div>`;
}

function setGlassPos(glass, x, y, rattle = 0) {
  if (!glass) return;
  const jx = rattle ? (Math.random() - 0.5) * rattle : 0;
  const jy = rattle ? (Math.random() - 0.5) * rattle : 0;
  glass.style.left = `${x + jx}%`;
  glass.style.top = `${y + jy}%`;
}

function spawnShards(root, x, y) {
  const box = root.querySelector('#ouijaShards');
  if (!box) return;
  box.innerHTML = '';
  for (let i = 0; i < 16; i++) {
    const shard = document.createElement('i');
    shard.className = 'ouija-shard';
    const ang = (Math.PI * 2 * i) / 16 + (Math.random() * 0.4 - 0.2);
    const dist = 18 + Math.random() * 28;
    shard.style.setProperty('--sx', `${x}%`);
    shard.style.setProperty('--sy', `${y}%`);
    shard.style.setProperty('--dx', `${Math.cos(ang) * dist}%`);
    shard.style.setProperty('--dy', `${Math.sin(ang) * dist}%`);
    shard.style.setProperty('--rot', `${Math.round(Math.random() * 240 - 120)}deg`);
    shard.style.setProperty('--w', `${10 + Math.random() * 16}px`);
    shard.style.setProperty('--h', `${8 + Math.random() * 18}px`);
    shard.style.animationDelay = `${(i % 5) * 18}ms`;
    box.appendChild(shard);
  }
}

function paintHud(state) {
  const slots = document.getElementById('ouijaSlots');
  const tell = document.getElementById('ouijaTell');
  const timer = document.getElementById('ouijaTimer');
  if (slots) slots.innerHTML = slotsHTML(state.session);
  if (timer) timer.textContent = state.session.timer.toFixed(1);
  const target = markById(currentTargetLetter(state.session));
  const gx = state.glass.x / 100;
  const gy = state.glass.y / 100;
  const tx = (target?.x || 50) / 100;
  const ty = (target?.y || 50) / 100;
  const prox = target ? dowsingProximity(gx, gy, tx, ty, state.session.occult) : 0;
  const over = target ? glassOverTarget(gx, gy, tx, ty, state.session.occult) : false;
  state.proximity = prox;
  state.overTarget = over;
  if (tell) tell.textContent = state.session.status === 'playing' ? dowsingTell(prox, { overTarget: over }) : tell.textContent;
  const sitting = document.getElementById('ouijaSitting');
  if (sitting) {
    sitting.style.setProperty('--dowse', String(prox));
    sitting.style.setProperty('--timer', String(state.session.timerMax ? state.session.timer / state.session.timerMax : 0));
    sitting.classList.toggle('is-low', state.session.status === 'playing' && state.session.timer <= 4);
    sitting.classList.toggle('is-hot', prox >= 0.68);
    sitting.classList.toggle('is-lockable', over);
  }
}

async function finishSitting(state, outcome) {
  if (!live || live.settling) return;
  live.settling = true;
  const result = await state.onSettle({
    outcome,
    word: state.session.word,
    found: state.session.found.length,
    omen: omenForWord(state.session.word, state.session.found.length),
  });
  state.result = result;
  const sitting = document.getElementById('ouijaSitting');
  sitting?.classList.add('is-settled');
  const tell = document.getElementById('ouijaTell');
  if (outcome === 'held') {
    if (tell) tell.textContent = 'GOODBYE';
    sitting?.classList.add('is-held');
  } else if (outcome === 'partial') {
    if (tell) tell.textContent = 'GOODBYE';
    sitting?.classList.add('is-partial');
  } else {
    if (tell) tell.textContent = state.session.word;
    sitting?.classList.add('is-shattered');
  }
  const slots = document.getElementById('ouijaSlots');
  if (slots && outcome !== 'held') {
    slots.innerHTML = state.session.word.split('').map((ch, i) => `<span class="ouija-slot is-revealed" data-ouija-slot="${i}">${ch}</span>`).join('');
  }
  state.onResult?.(result);
}

function shatter(state) {
  const sitting = document.getElementById('ouijaSitting');
  const crack = document.getElementById('ouijaCrack');
  sitting?.classList.add('is-snuffed', 'is-shattering');
  if (crack) {
    crack.hidden = false;
    crack.style.left = `${state.glass.x}%`;
    crack.style.top = `${state.glass.y}%`;
  }
  spawnShards(document.getElementById('ouijaStage'), state.glass.x, state.glass.y);
  const glass = document.getElementById('ouijaGlass');
  if (glass) glass.hidden = true;
}

function glideThen(state, x, y, done) {
  state.glide = { x, y, done };
}

function testAtGlass(state) {
  if (!live || state.session.status !== 'playing' || state.settling) return;
  const near = nearestLetter(state.glass.x, state.glass.y);
  if (near?.kind === 'goodbye') {
    const bailed = bailGoodbye(state.session);
    if (!bailed.ok) {
      document.getElementById('ouijaTell').textContent = 'Find a letter first.';
      return;
    }
    state.session = bailed.session;
    finishSitting(state, 'partial');
    return;
  }
  const target = markById(currentTargetLetter(state.session));
  const overTarget = target && glassOverTarget(state.glass.x / 100, state.glass.y / 100, target.x / 100, target.y / 100, state.session.occult);
  if (overTarget) {
    const locked = lockLetter(state.session, target.id);
    state.session = locked.session;
    document.getElementById('ouijaStage')?.classList.add('is-inkflash');
    setTimeout(() => document.getElementById('ouijaStage')?.classList.remove('is-inkflash'), 280);
    paintHud(state);
    if (state.session.status === 'held') {
      const bye = markById('GOODBYE');
      glideThen(state, bye.x, bye.y, () => finishSitting(state, 'held'));
    }
    return;
  }
  if (near?.kind === 'letter') {
    const missed = missLetter(state.session, near.id);
    state.session = missed.session;
    document.getElementById('ouijaGlass')?.classList.add('is-jolt');
    document.getElementById('ouijaCandle')?.classList.add('is-dip');
    setTimeout(() => {
      document.getElementById('ouijaGlass')?.classList.remove('is-jolt');
      document.getElementById('ouijaCandle')?.classList.remove('is-dip');
    }, 280);
    paintHud(state);
    if (state.session.status === 'shattered') {
      shatter(state);
      finishSitting(state, 'botched');
    }
  }
}

function loop(ts) {
  const state = live;
  if (!state) return;
  const dt = state.lastTs ? Math.min(0.05, (ts - state.lastTs) / 1000) : 0.016;
  state.lastTs = ts;
  if (state.session.status === 'playing' && !state.settling) {
    state.session = tickDowsing(state.session, dt);
    if (state.session.status === 'shattered') {
      shatter(state);
      finishSitting(state, 'botched');
    }
  }
  if (state.glide) {
    state.glass.x += (state.glide.x - state.glass.x) * 0.22;
    state.glass.y += (state.glide.y - state.glass.y) * 0.22;
    if (Math.hypot(state.glide.x - state.glass.x, state.glide.y - state.glass.y) < 0.6) {
      state.glass.x = state.glide.x;
      state.glass.y = state.glide.y;
      const done = state.glide.done;
      state.glide = null;
      done?.();
    }
  } else {
    state.glass.x += (state.pointer.x - state.glass.x) * 0.28;
    state.glass.y += (state.pointer.y - state.glass.y) * 0.28;
  }
  const low = state.session.status === 'playing' && state.session.timer <= 4;
  const rattle = state.session.status === 'playing'
    ? (0.15 + state.proximity * 1.4 + (low ? 1.6 : 0) + (state.overTarget ? 0.8 : 0))
    : 0;
  setGlassPos(document.getElementById('ouijaGlass'), state.glass.x, state.glass.y, rattle);
  paintHud(state);
  const flame = document.getElementById('ouijaCandle');
  if (flame && state.session.status === 'playing') {
    const flick = 0.82 + Math.random() * (low ? 0.48 : 0.16);
    flame.style.setProperty('--flick', String(flick));
    flame.style.setProperty('--shrink', String(low ? Math.max(0.28, state.session.timer / 8) : 1));
  }
  state.raf = requestAnimationFrame(loop);
}

export function stopSeanceOuija() {
  if (!live) return;
  if (live.raf) cancelAnimationFrame(live.raf);
  live.unbind?.();
  live = null;
}

export function startSeanceOuija({ occult, siteName, sitterName, word, onSettle, onResult } = {}) {
  stopSeanceOuija();
  const secret = word || nextOuijaWord();
  const session = createDowsingSession({ word: secret, occult });
  const state = {
    session,
    glass: { x: 50, y: 52 },
    pointer: { x: 50, y: 52 },
    proximity: 0,
    overTarget: false,
    lastTs: 0,
    raf: 0,
    glide: null,
    settling: false,
    onSettle,
    onResult,
    siteName,
    sitterName,
  };
  live = state;
  const root = document.getElementById('ouijaSitting');
  const stage = document.getElementById('ouijaStage');
  if (!root || !stage) return state;
  paintHud(state);

  const onMove = e => {
    if (!live || live.glide) return;
    const p = boardPoint(stage, e.clientX, e.clientY);
    live.pointer = p;
  };
  const onDown = e => {
    if (!live) return;
    stage.setPointerCapture?.(e.pointerId);
    const mark = e.target.closest?.('[data-ouija-mark]');
    if (mark) {
      const id = mark.getAttribute('data-ouija-mark');
      const spot = markById(id);
      if (spot) {
        glideThen(live, spot.x, spot.y, () => testAtGlass(live));
        return;
      }
    }
    const p = boardPoint(stage, e.clientX, e.clientY);
    live.pointer = p;
    live.glass = { ...p };
    testAtGlass(live);
  };
  stage.addEventListener('pointermove', onMove);
  stage.addEventListener('pointerdown', onDown);
  state.unbind = () => {
    stage.removeEventListener('pointermove', onMove);
    stage.removeEventListener('pointerdown', onDown);
  };
  state.raf = requestAnimationFrame(loop);

  state.debug = {
    session: () => live?.session,
    marks: ouijaBoardMarks,
    lockCurrent() {
      if (!live) return null;
      const target = markById(currentTargetLetter(live.session));
      if (!target) return live.session;
      live.glass = { x: target.x, y: target.y };
      live.pointer = { ...live.glass };
      testAtGlass(live);
      return live.session;
    },
    miss(letter) {
      if (!live) return null;
      const spot = markById(letter) || nearestLetter(live.glass.x, live.glass.y);
      if (spot) {
        live.glass = { x: spot.x, y: spot.y };
        live.pointer = { ...live.glass };
      }
      const missed = missLetter(live.session, letter || spot?.id);
      live.session = missed.session;
      paintHud(live);
      if (live.session.status === 'shattered') {
        shatter(live);
        finishSitting(live, 'botched');
      }
      return live.session;
    },
    timeout() {
      if (!live) return null;
      live.session = { ...live.session, timer: 0, status: 'shattered' };
      shatter(live);
      finishSitting(live, 'botched');
      return live.session;
    },
    goodbye() {
      if (!live) return null;
      const bye = markById('GOODBYE');
      live.glass = { x: bye.x, y: bye.y };
      testAtGlass(live);
      return live.session;
    },
    forceLowTimer() {
      if (!live) return;
      live.session = { ...live.session, timer: Math.min(live.session.timer, 3.2) };
      paintHud(live);
    },
    lockRadius: () => lockRadius(live?.session?.occult || 0),
    revealed: () => revealedWord(live?.session),
    outcome: () => sittingOutcome(live?.session),
  };
  return state;
}

export function seanceOuijaDebug() {
  return live?.debug || null;
}
