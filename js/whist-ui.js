// Yorkshire Nomination Whist — Polaroid table. Nothing here writes to the book.
import { STAT_LABELS } from './config.js';
import * as G from './game.js';
import { portraitHTML } from './portraits.js';
import { cultEmblem } from './art.js';
import {
  SUIT_LABELS, SUIT_SYMBOLS, ROUNDS,
  buildTable, createMatch, placeBid, playCard, clearTrick, nextRound,
  legalBids, legalPlays, forbiddenBid, currentActor, applyAiBid, applyAiPlay,
  cardLabel, resultLabel,
} from './whist.js';
import { musicToggleHTML, sceneForParishPhase, setMusicScene, syncMusicToggles } from './music.js';
import { themeToggleHTML, syncThemeToggles } from './theme.js';

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

let ctx = null;
let ui = null;

function root() { return $('parish'); }

function livingFollowers() {
  return (ctx.S.members || []).filter(m => m.status !== 'deceased');
}

function aiHalls() {
  return Object.values(ctx.S.cults || {}).filter(c => c.ai).sort((a, b) => a.name.localeCompare(b.name));
}

function sceneForWhistPhase(phase) {
  if (phase === 'bid' || phase === 'play' || phase === 'tally' || phase === 'done') return 'parish';
  return sceneForParishPhase(phase);
}

function syncBoardMusic() {
  setMusicScene(sceneForWhistPhase(ui?.phase));
}

function rivalCard(c, selected) {
  const on = selected?.uid === c.uid;
  return `<button type="button" class="wh-rival" data-rival="${esc(c.uid)}" aria-pressed="${on}">
    <span class="wh-rival-plate">${portraitHTML({ name: c.leader?.name, rarity: c.leader?.rarity || 'uncommon', portrait: c.leader?.portrait, portraitPath: c.leader?.portraitPath, portraitProvider: c.leader?.portraitProvider }, { zoom: false, eager: true })}</span>
    <span class="wh-rival-emblem">${cultEmblem(c, 26)}</span>
    <span class="wh-rival-copy"><b>${esc(c.name)}</b><span class="tiny mute">${esc(c.leader?.name || '')}</span></span>
  </button>`;
}

function cardFace(card, opts = {}) {
  if (!card) return `<div class="wh-slot empty" aria-hidden="true"></div>`;
  const trump = ui?.match?.trumpCareer && card.career === ui.match.trumpCareer;
  const locked = !!opts.locked;
  const playable = !!opts.playable;
  const tag = opts.button === false ? 'div' : 'button';
  const extra = opts.button === false ? '' : ' type="button"';
  const cls = [
    'wh-card',
    `hall-${card.owner || 'player'}`,
    trump ? 'is-trump' : '',
    locked ? 'is-locked' : '',
    playable ? 'is-playable' : '',
    opts.winner ? 'is-winner' : '',
  ].filter(Boolean).join(' ');
  const lockCue = locked && opts.ledSuit ? `<span class="wh-lock">Must follow ${esc(SUIT_LABELS[opts.ledSuit] || opts.ledSuit)}</span>` : '';
  return `<${tag}${extra} class="${cls}" data-card="${esc(card.id)}" ${locked ? 'disabled' : ''} aria-label="${esc(card.name)}, ${esc(cardLabel(card))}, ${esc(card.career)}${trump ? ', trump' : ''}${locked ? ', must follow suit' : ''}">
    <span class="wh-corner" aria-hidden="true"><b>${esc(String(card.rank))}</b><i>${esc(card.suitSymbol || SUIT_SYMBOLS[card.suit] || '')}</i><em>${esc(card.suitLabel || SUIT_LABELS[card.suit] || '')}</em></span>
    <span class="wh-polaroid">${portraitHTML(card, { eager: true, zoom: false })}</span>
    <span class="wh-name">${esc(card.standIn ? card.name : (card.short || card.name))}${card.standIn ? ' · stand-in' : ''}</span>
    <span class="wh-career">${esc(card.career)}</span>
    ${trump ? '<span class="wh-trump">TRUMP</span>' : ''}
    ${lockCue}
  </${tag}>`;
}

function scoreboardHTML(match) {
  const rows = [];
  for (let i = 1; i <= ROUNDS; i++) {
    const row = match.rounds.find(r => r.round === i);
    if (!row) {
      rows.push(`<tr><td>${i}</td><td>${i === match.round && match.trumpCareer ? esc(match.trumpCareer) : '—'}</td><td>—</td><td>—</td><td>—</td><td>—</td></tr>`);
    } else {
      rows.push(`<tr><td>${row.round}</td><td>${esc(row.trump)}</td><td>${row.bids.player} / ${row.tricks.player}</td><td>${row.points.player}</td><td>${row.bids.rival} / ${row.tricks.rival}</td><td>${row.points.rival}</td></tr>`);
    }
  }
  return `<table class="wh-score" aria-label="Three-round tally">
    <thead><tr><th>Round</th><th>Trump</th><th>You bid/won</th><th>You</th><th>Them bid/won</th><th>Them</th></tr></thead>
    <tbody>${rows.join('')}</tbody>
    <tfoot><tr><td colspan="3">Total</td><td>${match.totals.player}</td><td></td><td>${match.totals.rival}</td></tr></tfoot>
  </table>`;
}

function bidButtons(match) {
  const who = 'player';
  if (match.phase !== 'bid' || match.bidTurn !== who) {
    if (match.phase === 'bid' && match.bidTurn === 'rival') {
      return `<p class="wh-cue">${esc(ui.rival?.name || 'The other hall')} is writing a bid.</p>`;
    }
    return '';
  }
  const legal = new Set(legalBids(match, who));
  const banned = match.bids[match.firstBidder] != null && match.firstBidder !== who
    ? forbiddenBid(match.handSize, match.bids[match.firstBidder])
    : null;
  const buttons = [];
  for (let i = 0; i <= match.handSize; i++) {
    const blocked = !legal.has(i);
    const label = blocked ? `Can't total ${match.handSize}` : String(i);
    buttons.push(`<button type="button" class="wh-bid" data-bid="${i}" ${blocked ? 'disabled' : ''} aria-label="${blocked ? `Can't total ${match.handSize}` : 'Bid ' + i}">${esc(label)}</button>`);
  }
  const note = banned != null
    ? `<p class="wh-cue">Bids cannot add up to ${match.handSize}. ${banned} is shut.</p>`
    : `<p class="wh-cue">Call how many tricks you mean to take. Highest bid leads the first trick.</p>`;
  return `${note}<div class="wh-bids" role="group" aria-label="Your bid">${buttons.join('')}</div>`;
}

function trickHTML(match) {
  const trick = match.trick || {};
  const lead = trick.leadCard;
  const follow = trick.followCard;
  const playerCard = lead?.owner === 'player' ? lead : follow?.owner === 'player' ? follow : null;
  const rivalCardPlayed = lead?.owner === 'rival' ? lead : follow?.owner === 'rival' ? follow : null;
  const led = trick.ledSuit ? `${SUIT_SYMBOLS[trick.ledSuit] || ''} ${STAT_LABELS[trick.ledSuit] || trick.ledSuit}` : 'Waiting on the lead';
  const winner = trick.winner ? (trick.winner === 'player' ? 'You take the trick' : `${esc(ui.rival?.name || 'They')} take the trick`) : '';
  return `<section class="wh-trick" aria-label="Trick table">
    <p class="wh-led">Led suit: <b>${esc(led)}</b></p>
    <div class="wh-trick-row">
      <div class="wh-trick-side"><p class="tiny mute">Them</p>${cardFace(rivalCardPlayed, { button: false, winner: trick.winner === 'rival' })}</div>
      <div class="wh-trick-mid">${winner ? `<span class="wh-winner">${winner}</span>` : '<span class="tiny mute">Two Polaroids, one trick</span>'}</div>
      <div class="wh-trick-side"><p class="tiny mute">You</p>${cardFace(playerCard, { button: false, winner: trick.winner === 'player' })}</div>
    </div>
  </section>`;
}

function handHTML(match) {
  const legal = new Set((match.phase === 'play' && currentActor(match) === 'player' ? legalPlays(match, 'player') : []).map(c => c.id));
  const mustFollow = match.phase === 'play' && currentActor(match) === 'player' && match.trick.leadCard && match.trick.ledSuit;
  const followLegal = mustFollow && match.playerHand.some(c => c.suit === match.trick.ledSuit);
  return `<div class="wh-hand" aria-label="Your Polaroids">${match.playerHand.map(card => {
    const playable = match.phase === 'play' && currentActor(match) === 'player' && legal.has(card.id);
    const locked = followLegal && !legal.has(card.id);
    return cardFace(card, { playable, locked, ledSuit: match.trick.ledSuit });
  }).join('')}</div>`;
}

function renderSetup() {
  const halls = aiHalls();
  const rival = ui.rival;
  root().innerHTML = `<div class="wh-shell setup">
    <header class="wh-topbar">
      <button type="button" class="wh-back" id="whBack">Back</button>
      <div class="grow"><h1>Nomination Whist</h1><p class="tiny mute">Practice match. Nothing is taken, and there is no cooldown. Nothing here writes to the book.</p></div>
      ${musicToggleHTML()}${themeToggleHTML()}
    </header>
    <section class="box">
      <h2>Choose a rival hall</h2>
      <p class="tiny mute">Each Polaroid is one person. The leader sits in the pack with the living followers. Hands run from three to seven, never with a duplicate face.</p>
      <div class="wh-rivals">${halls.map(c => rivalCard(c, rival)).join('') || '<p class="mute">The rival halls are still getting ready.</p>'}</div>
    </section>
    <section class="box" style="margin-top:10px">
      <h2>Your pack</h2>
      <p class="tiny mute">${ui.table?.padded ? 'The hall is short of three faces, so Local Drifters fill the spare places until the match ends.' : `${ui.table?.playerPool?.length || 0} unique Polaroids. Each round deals ${ui.table?.handSize || 3} at random.`}</p>
      <div class="wh-hand pick">${(ui.table?.playerPool || []).slice(0, 7).map(c => cardFace(c, { button: false })).join('')}</div>
    </section>
    <div class="wh-go"><button type="button" class="primary" id="whDeal" ${rival ? '' : 'disabled'}>Deal the first round</button></div>
  </div>`;
}

function renderMatch() {
  const m = ui.match;
  const trump = m.trumpCareer || '—';
  const phaseLine = m.phase === 'bid'
    ? (m.bidTurn === 'player' ? 'Your bid.' : 'Their bid.')
    : m.phase === 'play'
      ? (currentActor(m) === 'player' ? 'Your lead or follow.' : 'Their Polaroid.')
      : m.phase === 'tally' ? 'Round written in the book.'
        : resultLabel(m.winner);
  root().innerHTML = `<div class="wh-shell play">
    <header class="wh-topbar">
      <button type="button" class="wh-back" id="whBack">Back</button>
      <div class="grow"><h1>Nomination Whist</h1><p class="tiny mute">Round ${m.round} of ${ROUNDS} · ${esc(phaseLine)}</p></div>
      ${musicToggleHTML()}${themeToggleHTML()}
    </header>
    <div class="wh-trump-banner" role="status">Trump Career: <b>${esc(trump)}</b> · Hand of ${m.handSize}</div>
    ${scoreboardHTML(m)}
    ${m.phase === 'bid' ? `<p class="tiny mute">You see your Polaroids and the round's trump. ${m.firstBidder === 'player' ? 'You bid first this round.' : `${esc(ui.rival?.name || 'They')} bid first this round.`}</p>` : ''}
    ${trickHTML(m)}
    ${ui.callout ? `<p class="wh-callout">${esc(ui.callout)}</p>` : ''}
    ${bidButtons(m)}
    ${m.phase === 'play' && currentActor(m) === 'player' && m.trick.leadCard ? `<p class="wh-cue">Must follow ${esc(STAT_LABELS[m.trick.ledSuit] || m.trick.ledSuit)}</p>` : ''}
    <h2 class="wh-hand-label">Your hand</h2>
    ${handHTML(m)}
    ${m.phase === 'tally' ? `<div class="wh-go"><button type="button" class="primary" id="whNext">Deal round ${m.round + 1}</button></div>` : ''}
    ${m.phase === 'done' ? resultHTML(m) : ''}
  </div>`;
}

function resultHTML(m) {
  return `<div class="wh-result box" id="whResult">
    <h2>${esc(resultLabel(m.winner))} · ${m.totals.player}–${m.totals.rival}</h2>
    <p class="tiny mute">Practice match. No follower changed cults.</p>
    <div class="row" style="margin-top:10px">
      <button type="button" class="primary grow" id="whAgain">Play again</button>
      <button type="button" id="whBack2">Back</button>
    </div>
  </div>`;
}

function paint() {
  if (!ui) return;
  if (ui.phase === 'setup') renderSetup();
  else renderMatch();
  syncBoardMusic();
  syncMusicToggles(root());
  syncThemeToggles(root());
}

async function loadRivalMembers(rival) {
  if (!rival) return [];
  try { return (await G.membersOf(ctx.S.db, rival.uid)).filter(m => m.status !== 'deceased'); }
  catch { return []; }
}

async function prepareTable(rivalUid) {
  const halls = aiHalls();
  ui.rival = halls.find(c => c.uid === rivalUid) || halls.find(c => c.uid === 'ai-soft') || halls[0] || { uid: 'stand-in-hall', name: 'A stand-in hall', leader: { name: 'A stand-in' } };
  const rivalMembers = await loadRivalMembers(ui.rival);
  ui.table = buildTable({
    playerCult: ctx.S.cult,
    playerMembers: livingFollowers(),
    rivalCult: ui.rival,
    rivalMembers,
    seed: ui.seed,
  });
}

function closeWhist() {
  ui = null;
  const el = root();
  if (!el) return;
  el.hidden = true;
  el.classList.remove('on');
  el.innerHTML = '';
  syncBoardMusic();
}

async function openWhist(rivalUid) {
  if (!ctx?.S?.cult) { ctx.toast('Create your cult first.'); return; }
  ui = {
    seed: String(Date.now()),
    phase: 'setup',
    rival: null,
    table: null,
    match: null,
    busy: false,
    callout: '',
    contest: false,
  };
  const el = root();
  el.hidden = false;
  el.classList.add('on');
  el.setAttribute('aria-label', 'Nomination Whist');
  syncBoardMusic();
  el.innerHTML = `<div class="wh-shell"><header class="wh-topbar"><button type="button" class="wh-back" id="whBack">Back</button><div class="grow"><p class="mute">Setting the table…</p></div>${musicToggleHTML()}${themeToggleHTML()}</header></div>`;
  try { await G.syncRivals(ctx.S.db, ctx.S.uid, ctx.liveAnchors(), ctx.now()); } catch { /* halls already on the books will do */ }
  await prepareTable(rivalUid);
  paint();
}

async function startMatch() {
  ui.match = createMatch({
    playerPool: ui.table.playerPool,
    rivalPool: ui.table.rivalPool,
    seed: ui.seed,
  });
  ui.phase = ui.match.phase;
  ui.callout = '';
  paint();
  await runAi();
}

async function runAi() {
  if (!ui?.match || ui.busy) return;
  ui.busy = true;
  try {
    while (ui?.match && currentActor(ui.match) === 'rival') {
      if (!reduced()) await sleep(420);
      if (!ui?.match) return;
      if (ui.match.phase === 'bid') {
        const res = applyAiBid(ui.match, 'rival');
        if (!res.ok) break;
        ui.match = res.match;
        ui.callout = `${ui.rival?.name || 'They'} call ${ui.match.bids.rival}.`;
      } else if (ui.match.phase === 'play') {
        const res = applyAiPlay(ui.match, 'rival');
        if (!res.ok) break;
        ui.match = res.match;
        ui.phase = ui.match.phase;
        paint();
        if (res.trickDone) {
          if (!reduced()) await sleep(700);
          if (!ui?.match) return;
          if (ui.match.phase === 'play') ui.match = clearTrick(ui.match);
        }
      } else break;
      ui.phase = ui.match.phase;
      paint();
    }
  } finally {
    if (ui) ui.busy = false;
  }
}

async function onBid(n) {
  if (!ui?.match || ui.busy) return;
  const res = placeBid(ui.match, 'player', n);
  if (!res.ok) {
    ui.callout = res.code === 'total' ? `Can't total ${ui.match.handSize}.` : 'That bid is not allowed.';
    paint();
    return;
  }
  ui.match = res.match;
  ui.phase = ui.match.phase;
  ui.callout = `You call ${n}.`;
  paint();
  await runAi();
}

async function onPlay(cardId) {
  if (!ui?.match || ui.busy) return;
  if (ui.match.trick?.winner) {
    ui.match = clearTrick(ui.match);
  }
  const res = playCard(ui.match, 'player', cardId);
  if (!res.ok) {
    ui.callout = res.code === 'suit' ? `Must follow ${STAT_LABELS[res.ledSuit] || res.ledSuit}.` : 'That Polaroid cannot go down.';
    paint();
    return;
  }
  ui.match = res.match;
  ui.phase = ui.match.phase;
  paint();
  if (res.trickDone) {
    if (!reduced()) await sleep(700);
    if (!ui?.match) return;
    if (ui.match.phase === 'play') ui.match = clearTrick(ui.match);
    paint();
  }
  await runAi();
}

async function playAgain() {
  ui.seed = String(Date.now());
  ui.phase = 'setup';
  ui.match = null;
  ui.callout = '';
  await prepareTable(ui.rival?.uid);
  paint();
}

async function onWhistClick(e) {
  if (!ui) return;
  const back = e.target.closest('#whBack, #whBack2');
  if (back) { closeWhist(); return; }
  const rivalBtn = e.target.closest('[data-rival]');
  if (rivalBtn && ui.phase === 'setup') {
    await prepareTable(rivalBtn.dataset.rival);
    paint();
    return;
  }
  if (e.target.closest('#whDeal')) { await startMatch(); return; }
  const bidBtn = e.target.closest('[data-bid]');
  if (bidBtn && !bidBtn.disabled) { await onBid(Number(bidBtn.dataset.bid)); return; }
  const cardBtn = e.target.closest('[data-card]');
  if (cardBtn && ui.phase === 'play') { await onPlay(cardBtn.dataset.card); return; }
  if (e.target.closest('#whNext') && ui.match?.phase === 'tally') {
    ui.match = nextRound(ui.match);
    ui.phase = ui.match.phase;
    paint();
    await runAi();
    return;
  }
  if (e.target.closest('#whAgain')) { await playAgain(); return; }
}

export function bindWhist(options) {
  ctx = options;
  const el = root();
  if (!el) return;
  el.addEventListener('click', onWhistClick);
}

export function bindParish(options) { return bindWhist(options); }
export async function openParishBoard(rivalUid) { return openWhist(rivalUid); }
export function closeParish() { return closeWhist(); }

export { openWhist, closeWhist };
