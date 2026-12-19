// The Parish Board — practice table. Nothing here writes to the book.
import { CONFIG } from './config.js';
import * as E from './engine.js';
import * as G from './game.js';
import { portraitHTML } from './portraits.js';
import {
  HAND, EDGE_LEGEND, EDGES, WEIRD_SPOTS,
  buildHand, swapIntoHand, createMatch, startPlay, placeCard, chooseAiMove,
  scoreOf, resultLabel, biggestLine, edgeValue,
} from './parish.js';

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

let ctx = null;
let ui = null;

function root() { return $('parish'); }

function hallColour(who) {
  if (who === 'player') return ctx?.S?.cult?.color || '#d3a254';
  return ui?.rival?.color || '#8e2a3a';
}

function livingFollowers() {
  return (ctx.S.members || []).filter(m => m.status !== 'deceased');
}

function aiHalls() {
  return Object.values(ctx.S.cults || {}).filter(c => c.ai).sort((a, b) => a.name.localeCompare(b.name));
}

function cardFace(card, cellIndex, opts = {}) {
  const who = card.owner;
  const colour = hallColour(who);
  const weird = ui?.match?.weird;
  const showBonus = cellIndex != null && weird && cellIndex === weird.cell;
  const nums = {
    top: cellIndex == null ? card.stats.devotion : edgeValue(card, 'top', cellIndex, weird),
    right: cellIndex == null ? card.stats.charm : edgeValue(card, 'right', cellIndex, weird),
    bottom: cellIndex == null ? card.stats.menace : edgeValue(card, 'bottom', cellIndex, weird),
    left: cellIndex == null ? card.stats.occult : edgeValue(card, 'left', cellIndex, weird),
  };
  const bonusEdge = showBonus ? weird.edge : null;
  const sel = opts.selected ? ' sel' : '';
  const flip = opts.flip ? ' flipping' : '';
  const used = opts.used ? ' used' : '';
  const tag = opts.button === false ? 'div' : 'button';
  const extra = opts.button === false ? '' : ` type="button"`;
  return `<${tag}${extra} class="pb-card hall-${who}${sel}${flip}${used}" data-card="${esc(card.id)}" style="--hall:${esc(colour)}" aria-label="${esc(card.name)}, Devotion ${nums.top}, Charm ${nums.right}, Menace ${nums.bottom}, Occult ${nums.left}${card.standIn ? ', stand-in' : ''}">
    <span class="pb-n pb-top${bonusEdge === 'top' ? ' boosted' : ''}">${nums.top}</span>
    <span class="pb-n pb-right${bonusEdge === 'right' ? ' boosted' : ''}">${nums.right}</span>
    <span class="pb-n pb-bot${bonusEdge === 'bottom' ? ' boosted' : ''}">${nums.bottom}</span>
    <span class="pb-n pb-left${bonusEdge === 'left' ? ' boosted' : ''}">${nums.left}</span>
    <span class="pb-art">${portraitHTML(card, { eager: true })}</span>
    <span class="pb-nm">${esc(card.short)}${card.standIn ? ' · stand-in' : ''}</span>
  </${tag}>`;
}

function emptySquare(cell) {
  const weird = ui.match?.weird;
  const marked = weird && cell.i === weird.cell;
  return `<button type="button" class="pb-sq${marked ? ' weird' : ''}" data-cell="${cell.i}" aria-label="${marked ? esc(weird.name + ', ' + weird.label) : 'Empty square'}">
    ${marked ? `<span class="pb-weird"><b>${esc(weird.name)}</b><small>${esc(weird.label)}</small></span>` : ''}
  </button>`;
}

function filledSquare(cell, flipIds) {
  const flip = flipIds?.has(cell.card.id);
  const weird = ui.match?.weird && cell.i === ui.match.weird.cell;
  return `<div class="pb-sq filled${weird ? ' weird' : ''}" data-cell="${cell.i}">${cardFace(cell.card, cell.i, { button: false, flip })}${weird ? `<span class="pb-spot">${esc(ui.match.weird.label)}</span>` : ''}</div>`;
}

function scoreText(score) {
  return `${score.player} – ${score.rival}`;
}

function renderSetup() {
  const halls = aiHalls();
  const rival = ui.rival;
  const padded = ui.playerPack.padded;
  ui.phase = 'setup';
  root().innerHTML = `<div class="pb-shell setup">
    <header class="pb-topbar">
      <button type="button" class="pb-back" id="pbBack">Back</button>
      <div class="grow"><h1>The Parish Board</h1><p class="tiny mute">Practice. Nothing taken, no cooldown.</p></div>
    </header>
    <p class="pb-legend" aria-label="Edge legend">${EDGE_LEGEND}</p>
    <section class="box">
      <h2>Who's across the baize</h2>
      <div class="pb-rivals" role="list">${halls.map(c => `<button type="button" class="pb-rival" data-rival="${esc(c.uid)}" aria-pressed="${rival?.uid === c.uid}" style="--hall:${esc(c.color)}"><b>${esc(c.name)}</b><span class="tiny mute">${esc(c.leader?.name || '')}</span></button>`).join('') || '<p class="mute">The other halls are still putting their coats on.</p>'}</div>
    </section>
    <section class="box" style="margin-top:10px">
      <div class="row"><h2 class="grow" style="margin:0">Your five</h2><button type="button" id="pbSwapToggle">${ui.swapping ? 'Done swapping' : 'Quick swap'}</button></div>
      <p class="tiny mute">${padded ? 'A fresh hall is short of five, so stand-in cultists fill the spare chairs. They leave when the match ends.' : 'The strongest five Polaroids are already in your hand. Swap any of them before the coin.'}</p>
      <div class="pb-hand pick">${ui.playerPack.hand.map(c => cardFace(c, null, { selected: ui.swapHandId === c.id })).join('')}</div>
      ${ui.swapping ? `<p class="tiny mute" style="margin-top:8px">Tap one of yours, then a spare from the bench.</p><div class="pb-bench">${ui.playerPack.bench.map(c => cardFace(c, null, { selected: false })).join('') || '<p class="mute">No spare Polaroids on the bench.</p>'}</div>` : ''}
    </section>
    <div class="pb-go"><button type="button" class="primary" id="pbToss" ${rival ? '' : 'disabled'}>Toss the coin</button></div>
  </div>`;
}

function renderToss() {
  const first = ui.match.first;
  const line = first === 'player' ? 'The coin says you lay the first Polaroid.' : `${esc(ui.rival.name)} lay the first Polaroid.`;
  root().innerHTML = `<div class="pb-shell">
    <header class="pb-topbar">
      <button type="button" class="pb-back" id="pbBack">Back</button>
      <div class="grow"><h1>The Parish Board</h1></div>
    </header>
    <div class="pb-toss" id="pbTossBanner">
      <div class="pb-coin" aria-hidden="true">½</div>
      <h2>Coin toss</h2>
      <p>${line}</p>
      <p class="tiny mute">${esc(ui.rival.name)} · practice, nothing taken</p>
      <button type="button" class="primary" id="pbStart">To the baize</button>
    </div>
  </div>`;
}

function renderTable(flipIds) {
  const m = ui.match;
  const score = scoreOf(m);
  m.score = score;
  const yours = m.turn === 'player' && m.phase === 'play';
  const status = m.phase === 'done' ? resultLabel(m.winner)
    : ui.busy ? (m.turn === 'rival' ? `${ui.rival.name} are considering the baize…` : 'The Polaroids are turning…')
    : yours ? 'Your turn. Tap a Polaroid, then an empty square.'
    : `${ui.rival.name} to play.`;
  const weird = m.weird;
  root().innerHTML = `<div class="pb-shell play${m.phase === 'done' ? ' done' : ''}">
    <header class="pb-topbar">
      <button type="button" class="pb-back" id="pbBack">Back</button>
      <div class="grow">
        <div class="pb-score" id="pbScore" aria-live="polite"><span style="color:${esc(hallColour('player'))}">You ${score.player}</span> – <span style="color:${esc(hallColour('rival'))}">${score.rival} ${esc(ui.rival.name.replace(/^The\s+/i, ''))}</span></div>
        <p class="tiny mute" id="pbStatus">${esc(status)}</p>
      </div>
    </header>
    <p class="pb-legend">${EDGE_LEGEND}</p>
    <p class="pb-legend pb-weird-inline">${esc(weird.name)} · ${esc(weird.label)}</p>
    <div class="pb-call" id="pbCall" ${ui.callout ? '' : 'hidden'}>${esc(ui.callout || '')}</div>
    <div class="pb-baize" id="pbBoard">${m.board.map(cell => cell.card ? filledSquare(cell, flipIds) : emptySquare(cell)).join('')}</div>
    <div class="pb-hands">
      <div>
        <div class="tiny mute">Your Polaroids</div>
        <div class="pb-hand">${m.playerHand.map(c => cardFace(c, null, { selected: ui.selected === c.id })).join('') || '<span class="tiny mute">Hand empty.</span>'}</div>
      </div>
    </div>
    ${m.phase === 'done' ? renderResult() : `<div class="tiny mute">${esc(ui.rival.name)}</div><div class="pb-hand rival">${m.rivalHand.map(c => cardFace(c, null, { button: false })).join('') || '<span class="tiny mute">Hand empty.</span>'}</div>`}
  </div>`;
}

function renderResult() {
  const m = ui.match;
  const label = resultLabel(m.winner);
  const halls = aiHalls();
  return `<div class="pb-result box" id="pbResult">
    <h2>${esc(label)} · ${scoreText(m.score)}</h2>
    <p class="small">${esc(biggestLine(m.biggest))}</p>
    <p class="tiny mute">Practice match. No follower changed halls.</p>
    <label class="tiny mute" for="pbRivalPick">Try another hall</label>
    <select id="pbRivalPick">${halls.map(c => `<option value="${esc(c.uid)}" ${ui.rival?.uid === c.uid ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select>
    <div class="row" style="margin-top:10px">
      <button type="button" class="primary grow" id="pbAgain">Play again</button>
      <button type="button" id="pbBack2">Back</button>
    </div>
  </div>`;
}

function paint(flipIds) {
  if (!ui) return;
  if (ui.phase === 'setup') renderSetup();
  else if (ui.phase === 'toss') renderToss();
  else renderTable(flipIds);
}

async function loadRivalPack(rival) {
  const members = rival ? (await G.membersOf(ctx.S.db, rival.uid)).filter(m => m.status !== 'deceased') : [];
  return buildHand(members, 'rival', `rival:${rival?.uid || 'none'}:${ui.seed}`);
}

async function prepareHands(rivalUid) {
  const halls = aiHalls();
  ui.rival = halls.find(c => c.uid === rivalUid) || halls.find(c => c.uid === 'ai-soft') || halls[0] || { uid: 'stand-in-hall', name: 'A borrowed hall', color: '#8e2a3a' };
  ui.playerPack = buildHand(livingFollowers(), 'player', `player:${ctx.S.uid}:${ui.seed}`);
  ui.rivalPack = await loadRivalPack(ui.rival);
}

function closeParish() {
  ui = null;
  const el = root();
  el.hidden = true;
  el.classList.remove('on');
  el.innerHTML = '';
}

async function openParishBoard(rivalUid) {
  if (!ctx?.S?.cult) { ctx.toast('Put a hall on the books first.'); return; }
  ui = {
    seed: String(Date.now()),
    phase: 'setup',
    swapping: false,
    swapHandId: null,
    selected: null,
    busy: false,
    callout: '',
    match: null,
    rival: null,
    playerPack: { hand: [], bench: [], padded: false },
    rivalPack: { hand: [], bench: [], padded: false },
  };
  const el = root();
  el.hidden = false;
  el.classList.add('on');
  el.innerHTML = `<div class="pb-shell"><p class="mute">Laying the baize…</p></div>`;
  try { await G.syncRivals(ctx.S.db, ctx.S.uid, ctx.liveAnchors(), ctx.now()); } catch { /* halls already on the books will do */ }
  await prepareHands(rivalUid);
  paint();
}

async function beginToss() {
  const weirdRoll = E.rng('parish-weird:' + ui.seed + ':' + ui.rival.uid);
  const firstRoll = E.rng('parish-toss:' + ui.seed + ':' + Date.now());
  ui.match = createMatch({
    playerHand: ui.playerPack.hand,
    rivalHand: ui.rivalPack.hand,
    weird: {
      cell: weirdRoll.int(0, 8),
      ...weirdRoll.pick(WEIRD_SPOTS),
    },
    first: firstRoll() < 0.5 ? 'player' : 'rival',
    seed: ui.seed,
  });
  ui.phase = 'toss';
  paint();
}

async function playEvents(events) {
  const beat = reduced() ? 0 : (CONFIG.parish?.chainBeatMs || 280);
  for (const ev of events) {
    if (ev.type === 'place') {
      ui.callout = '';
      paint();
      if (!reduced()) await sleep(160);
    } else if (ev.type === 'flip' && !ev.chain) {
      paint(new Set([ev.cardId]));
      if (!reduced()) await sleep(280);
    } else if (ev.type === 'chain') {
      ui.callout = 'Conversion Chain!';
      paint();
      if (!reduced()) await sleep(beat + 120);
    } else if (ev.type === 'flip' && ev.chain) {
      paint(new Set([ev.cardId]));
      if (!reduced()) await sleep(beat);
    } else if (ev.type === 'score') {
      ui.callout = ui.callout === 'Conversion Chain!' ? ui.callout : '';
      paint();
    } else if (ev.type === 'done') {
      ui.callout = '';
      ui.phase = 'done';
      paint();
    }
  }
}

async function afterPlayerMove() {
  if (!ui?.match || ui.match.phase !== 'play') return;
  if (ui.match.turn !== 'rival') return;
  ui.busy = true;
  paint();
  const [lo, hi] = CONFIG.parish?.aiPauseMs || [500, 700];
  await sleep(lo + Math.floor(Math.random() * (hi - lo + 1)));
  if (!ui?.match || ui.match.turn !== 'rival') { ui.busy = false; return; }
  const move = chooseAiMove(ui.match, E.rng('parish-ai:' + ui.seed + ':' + ui.match.log.length));
  if (!move) { ui.busy = false; paint(); return; }
  const res = placeCard(ui.match, 'rival', move.cardId, move.cell);
  await playEvents(res.events);
  ui.busy = false;
  ui.selected = null;
  paint();
}

async function startMatch() {
  startPlay(ui.match);
  ui.phase = 'play';
  ui.busy = false;
  ui.selected = null;
  paint();
  if (ui.match.turn === 'rival') await afterPlayerMove();
}

async function onPlayerPlace(cell) {
  if (!ui || ui.busy || ui.match?.phase !== 'play' || ui.match.turn !== 'player') return;
  if (!ui.selected) { ctx.toast('Tap a Polaroid in your hand first.'); return; }
  const res = placeCard(ui.match, 'player', ui.selected, cell);
  if (!res.ok) { ctx.toast(res.error); return; }
  ui.selected = null;
  ui.busy = true;
  await playEvents(res.events);
  ui.busy = false;
  paint();
  if (ui.match.phase === 'play' && ui.match.turn === 'rival') await afterPlayerMove();
}

async function playAgain(rivalUid) {
  ui.seed = String(Date.now());
  ui.swapping = false;
  ui.swapHandId = null;
  ui.selected = null;
  ui.callout = '';
  ui.match = null;
  await prepareHands(rivalUid || ui.rival?.uid);
  ui.phase = 'setup';
  paint();
}

function onParishClick(e) {
  if (!ui) return;
  const back = e.target.closest('#pbBack, #pbBack2');
  if (back) { closeParish(); return; }
  const rivalBtn = e.target.closest('[data-rival]');
  if (rivalBtn && (ui.phase === 'setup' || ui.phase === 'done')) {
    const id = rivalBtn.dataset.rival;
    if (ui.phase === 'done') { playAgain(id); return; }
    prepareHands(id).then(() => paint());
    return;
  }
  if (e.target.closest('#pbSwapToggle')) { ui.swapping = !ui.swapping; ui.swapHandId = null; paint(); return; }
  if (e.target.closest('#pbToss')) { beginToss(); return; }
  if (e.target.closest('#pbStart')) { startMatch(); return; }
  if (e.target.closest('#pbAgain')) { playAgain($('pbRivalPick')?.value); return; }

  if (ui.phase === 'setup' && ui.swapping) {
    const cardBtn = e.target.closest('[data-card]');
    if (!cardBtn) return;
    const id = cardBtn.dataset.card;
    if (ui.playerPack.hand.some(c => c.id === id)) { ui.swapHandId = id; paint(); return; }
    if (ui.swapHandId && ui.playerPack.bench.some(c => c.id === id)) {
      const next = swapIntoHand(ui.playerPack.hand, ui.playerPack.bench, ui.swapHandId, id);
      if (next.ok) { ui.playerPack.hand = next.hand; ui.playerPack.bench = next.bench; }
      ui.swapHandId = null;
      paint();
    }
    return;
  }

  if (ui.phase !== 'play' || ui.busy) return;
  const handCard = e.target.closest('.pb-hands .pb-hand:not(.rival) [data-card]');
  if (handCard) { ui.selected = handCard.dataset.card; paint(); return; }
  const sq = e.target.closest('[data-cell]');
  if (sq && !sq.classList.contains('filled')) onPlayerPlace(+sq.dataset.cell);
}

export function bindParish(options) {
  ctx = options;
  const el = root();
  if (!el) return;
  el.addEventListener('click', onParishClick);
  el.addEventListener('change', e => {
    if (e.target?.id === 'pbRivalPick' && ui?.phase === 'done') playAgain(e.target.value);
  });
}

export { openParishBoard, closeParish };
