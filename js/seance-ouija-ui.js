// Dowsing Ouija Board sitting. Visual play only; outcomes settle through game.js.
import {
  createDowsingSession, currentTargetLetter, revealedWord, tickDowsing, lockLetter,
  missLetter, bailGoodbye, sittingOutcome, dowsingProximity, glassOverTarget, dowsingTell,
  omenForWord, lockRadius, ouijaBoardMarks, ouijaMarkById, resolveOuijaTap,
} from './seance-ouija.js';
import { drawSeanceSpirit, ouijaNameOf, spiritByOuijaName } from './spirits.js';
import { drawOuijaGlass, drawOuijaCandle, syncOuijaGlassRefraction } from './seance-ouija-props.js';

let live = null;

export { ouijaBoardMarks };

function markById(id) {
  return ouijaMarkById(id);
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
      <p class="ouija-kicker">Spell the spirit's name · ${siteName}</p>
      <div class="ouija-slots" id="ouijaSlots" aria-label="Letters of the spirit's name"></div>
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
        <canvas class="ouija-candle-canvas" id="ouijaCandleCanvas" width="144" height="236"></canvas>
      </div>
      <div class="ouija-glass" id="ouijaGlass" aria-hidden="true">
        <i class="ouija-glass-shadow"></i>
        <div class="ouija-glass-refract">
          <img class="ouija-glass-refract-img" src="assets/seance-ouija-parchment.jpg" alt="">
        </div>
        <canvas class="ouija-glass-canvas" id="ouijaGlassCanvas" width="184" height="184"></canvas>
      </div>
      <div class="ouija-crack" id="ouijaCrack" hidden aria-hidden="true"></div>
      <div class="ouija-shards" id="ouijaShards" aria-hidden="true"></div>
    </div>
    <p class="ouija-hint tiny">The glass spells the name of the spirit. Heat means the letter is near. Tap to lock. GOODBYE ends a partial sitting.</p>
  </div>`;
}

function setGlassPos(glass, x, y, rattle = 0) {
  if (!glass) return { jx: 0, jy: 0 };
  const jx = rattle ? (Math.random() - 0.5) * rattle : 0;
  const jy = rattle ? (Math.random() - 0.5) * rattle : 0;
  glass.style.left = `${x + jx}%`;
  glass.style.top = `${y + jy}%`;
  return { jx, jy };
}

function spawnShards(root, x, y) {
  const box = root.querySelector('#ouijaShards');
  if (!box) return;
  box.innerHTML = '';
  const clips = [
    'polygon(12% 0,100% 18%,78% 100%,0 64%)',
    'polygon(0 22%,68% 0,100% 48%,42% 100%)',
    'polygon(18% 8%,100% 0,86% 72%,0 100%,8% 40%)',
    'polygon(0 0,82% 14%,100% 88%,24% 100%)',
    'polygon(30% 0,100% 36%,62% 100%,0 58%)',
  ];
  for (let i = 0; i < 18; i++) {
    const shard = document.createElement('i');
    shard.className = 'ouija-shard';
    const ang = (Math.PI * 2 * i) / 18 + (Math.random() * 0.4 - 0.2);
    const dist = 16 + Math.random() * 32;
    shard.style.setProperty('--sx', `${x}%`);
    shard.style.setProperty('--sy', `${y}%`);
    shard.style.setProperty('--dx', `${Math.cos(ang) * dist}%`);
    shard.style.setProperty('--dy', `${Math.sin(ang) * dist}%`);
    shard.style.setProperty('--rot', `${Math.round(Math.random() * 240 - 120)}deg`);
    shard.style.setProperty('--w', `${9 + Math.random() * 18}px`);
    shard.style.setProperty('--h', `${7 + Math.random() * 20}px`);
    shard.style.clipPath = clips[i % clips.length];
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
  if (outcome === 'held' && typeof state.onChase === 'function') {
    const sitting = document.getElementById('ouijaSitting');
    sitting?.classList.add('is-settled', 'is-held');
    const tell = document.getElementById('ouijaTell');
    if (tell) tell.textContent = state.session.word;
    state.onChase({
      word: state.session.word,
      spirit: state.spirit,
      found: state.session.found.length,
      omen: omenForWord(state.session.word, state.session.found.length),
    });
    return;
  }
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
    if (tell) tell.textContent = state.session.word;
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

function applyMiss(state, letter) {
  const missed = missLetter(state.session, letter);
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

function applyLock(state, letter) {
  const locked = lockLetter(state.session, letter);
  state.session = locked.session;
  document.getElementById('ouijaStage')?.classList.add('is-inkflash');
  setTimeout(() => document.getElementById('ouijaStage')?.classList.remove('is-inkflash'), 280);
  paintHud(state);
  if (state.session.status === 'held') {
    const bye = markById('GOODBYE');
    glideThen(state, bye.x, bye.y, () => finishSitting(state, 'held'));
  }
}

function testAtGlass(state, clickedMark = null) {
  if (!live || state.session.status !== 'playing' || state.settling) return;
  const tap = resolveOuijaTap({
    clickedId: clickedMark?.id || '',
    glassX: state.glass.x / 100,
    glassY: state.glass.y / 100,
    targetLetter: currentTargetLetter(state.session),
    occult: state.session.occult,
  });
  if (tap.goodbye) {
    const bailed = bailGoodbye(state.session);
    if (!bailed.ok) {
      document.getElementById('ouijaTell').textContent = 'Find a letter first.';
      return;
    }
    state.session = bailed.session;
    finishSitting(state, 'partial');
    return;
  }
  if (tap.hit) {
    applyLock(state, tap.letter);
    return;
  }
  if (tap.miss) applyMiss(state, tap.letter);
}

function paintProps(state, rattle, jx, jy) {
  const glass = document.getElementById('ouijaGlass');
  const stage = document.getElementById('ouijaStage');
  const now = (state.lastTs || 0) / 1000;
  const low = state.session.status === 'playing' && state.session.timer <= 4;
  const snuffed = state.session.status === 'shattered' || document.getElementById('ouijaSitting')?.classList.contains('is-snuffed');
  drawOuijaGlass(document.getElementById('ouijaGlassCanvas'), {
    hot: state.proximity,
    rattleX: jx,
    rattleY: jy,
    time: now,
  });
  syncOuijaGlassRefraction(stage, glass, state.glass.x + jx, state.glass.y + jy);
  drawOuijaCandle(document.getElementById('ouijaCandleCanvas'), {
    time: now,
    flick: state.flick || 1,
    shrink: low ? Math.max(0.28, state.session.timer / 8) : 1,
    low,
    snuffed,
    dip: document.getElementById('ouijaCandle')?.classList.contains('is-dip'),
  });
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
  const jitter = setGlassPos(document.getElementById('ouijaGlass'), state.glass.x, state.glass.y, rattle);
  paintHud(state);
  const flame = document.getElementById('ouijaCandle');
  if (flame && state.session.status === 'playing') {
    state.flick = 0.82 + Math.random() * (low ? 0.48 : 0.16);
    flame.style.setProperty('--flick', String(state.flick));
    flame.style.setProperty('--shrink', String(low ? Math.max(0.28, state.session.timer / 8) : 1));
  }
  paintProps(state, rattle, jitter.jx, jitter.jy);
  state.raf = requestAnimationFrame(loop);
}

export function stopSeanceOuija() {
  if (!live) return;
  if (live.raf) cancelAnimationFrame(live.raf);
  live.unbind?.();
  live = null;
}

export function startSeanceOuija({ occult, siteName, sitterName, word, spirit, cult, members, onSettle, onResult, onChase } = {}) {
  stopSeanceOuija();
  const quarry = spirit || spiritByOuijaName(word) || drawSeanceSpirit(cult || {}, members || [], { occult });
  const secret = word || ouijaNameOf(quarry);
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
    flick: 1,
    onSettle,
    onResult,
    onChase,
    spirit: quarry,
    siteName,
    sitterName,
  };
  live = state;
  const root = document.getElementById('ouijaSitting');
  const stage = document.getElementById('ouijaStage');
  if (!root || !stage) return state;
  root.dataset.nameLen = String(session.word.length);
  paintHud(state);

  const onMove = e => {
    if (!live || live.glide) return;
    const p = boardPoint(stage, e.clientX, e.clientY);
    live.pointer = p;
  };
  const onDown = e => {
    if (!live) return;
    stage.setPointerCapture?.(e.pointerId);
    const markEl = e.target.closest?.('[data-ouija-mark]');
    if (markEl) {
      const id = markEl.getAttribute('data-ouija-mark');
      const spot = markById(id);
      if (spot) {
        glideThen(live, spot.x, spot.y, () => testAtGlass(live, spot));
        return;
      }
    }
    const p = boardPoint(stage, e.clientX, e.clientY);
    live.pointer = p;
    live.glass = { ...p };
    testAtGlass(live, null);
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
      testAtGlass(live, target);
      return live.session;
    },
    tapLetter(letter) {
      if (!live) return null;
      const spot = markById(letter);
      if (!spot) return live.session;
      live.glass = { x: spot.x, y: spot.y };
      live.pointer = { ...live.glass };
      testAtGlass(live, spot);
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
      testAtGlass(live, bye);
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
