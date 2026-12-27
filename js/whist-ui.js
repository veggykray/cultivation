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

export const WHIST_TITLE = 'Yorkshire Nomination Whist';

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

function fanVars(i, n, extra = 0) {
  const mid = (Math.max(1, n) - 1) / 2;
  const t = n <= 1 ? 0 : (i - mid);
  const spread = n >= 7 ? 5.2 : n >= 5 ? 6.4 : 8.2;
  const deg = (t * spread + extra).toFixed(2);
  const sink = (Math.abs(t) * (n >= 7 ? 3.4 : 5.2)).toFixed(1);
  return `--fan:${deg}deg;--sink:${sink}px;--z:${i + 1}`;
}

function handTilt(i) {
  const tilts = [-0.9, 0.7, -0.4, 1, -0.8, 0.5, -0.6];
  return `--fan:${tilts[i % tilts.length]}deg;--sink:0px;--z:${i + 1}`;
}

function topbarHTML(extra = '') {
  return `<header class="wh-topbar">
    <button type="button" class="wh-back" id="whBack">Back</button>
    <div class="grow"><h1>${esc(WHIST_TITLE)}</h1>${extra}</div>
    ${musicToggleHTML()}${themeToggleHTML()}
  </header>`;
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
  if (!card) return `<div class="wh-slot empty" aria-hidden="true"><span>laid here</span></div>`;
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
    opts.loser ? 'is-loser' : '',
    opts.slapped ? 'is-slapped' : '',
  ].filter(Boolean).join(' ');
  const fan = opts.fan != null ? ` style="${opts.fan}"` : '';
  const suitMark = card.suitSymbol || SUIT_SYMBOLS[card.suit] || '';
  const held = opts.button === false || locked || opts.held;
  const trickLine = opts.trickLine ? `<span class="wh-trick-rank">${esc(cardLabel(card))}</span>` : '';
  const displayName = card.name || card.short || '';
  return `<${tag}${extra} class="${cls}" data-card="${esc(card.id)}"${fan} ${held && tag === 'button' ? 'disabled' : ''} aria-label="${esc(card.name)}, ${esc(cardLabel(card))}, ${esc(card.career)}${trump ? ', trump' : ''}${locked ? ', must follow suit' : ''}${opts.winner ? ', won trick' : ''}">
    <span class="wh-corner" aria-hidden="true"><b>${esc(String(card.rank))}</b><i>${esc(suitMark)}</i><em>${esc(card.suitLabel || SUIT_LABELS[card.suit] || '')}</em></span>
    <span class="wh-corner is-br" aria-hidden="true"><b>${esc(String(card.rank))}</b><i>${esc(suitMark)}</i></span>
    <span class="wh-polaroid">${portraitHTML(card, { eager: true, zoom: false })}</span>
    <span class="wh-chin">
      <span class="wh-name">${esc(displayName)}${card.standIn ? ' · stand-in' : ''}</span>
      <span class="wh-career">${esc(card.career)}</span>
    </span>
    ${trickLine}
    ${trump ? '<span class="wh-trump">TRUMP</span>' : ''}
    ${opts.winner ? '<span class="wh-won-stamp">WON TRICK</span>' : ''}
  </${tag}>`;
}

function cardBack(i, n) {
  return `<div class="wh-back-card" style="${fanVars(i, n, 1.4)}" aria-hidden="true">
    <span class="wh-back-mark">¶</span>
    <span class="wh-back-word">PARISH</span>
  </div>`;
}

function rivalHandHTML(match) {
  const n = match?.rivalHand?.length || 0;
  const label = n ? `${esc(ui.rival?.name || 'They')} · ${n} face down` : 'Their hand is down';
  return `<div class="wh-backs${n ? '' : ' is-empty'}" aria-label="${n ? 'Their Polaroids, face down' : 'Their Polaroids'}">
    <p class="wh-backs-label">${label}</p>
    <div class="wh-backs-fan">${n ? Array.from({ length: n }, (_, i) => cardBack(i, n)).join('') : ''}</div>
  </div>`;
}

function pipsHTML(won, bid, handSize) {
  const n = Math.max(handSize || 0, won || 0, bid || 0);
  return `<span class="wh-pips" aria-hidden="true">${Array.from({ length: n }, (_, i) => {
    const filled = i < won;
    const called = bid != null && i < bid;
    return `<i class="wh-pip${filled ? ' is-won' : ''}${called ? ' is-bid' : ''}"></i>`;
  }).join('')}</span>`;
}

function bidShown(bid) {
  return bid == null ? '—' : String(bid);
}

function roundPtsBit(who, bid, won, pts) {
  const exact = Number(bid) === Number(won) ? ' (exact bid!)' : '';
  return `${who} +${pts}${exact}`;
}

function matchScoreHTML(match) {
  return `<div class="wh-match-score" aria-label="Match score">
    <p class="wh-slip-kicker">MATCH SCORE</p>
    <p class="wh-match-score-n">YOU ${match.totals.player} — THEM ${match.totals.rival}</p>
  </div>`;
}

function liveTallyHTML(match) {
  const youBid = match.bids.player;
  const themBid = match.bids.rival;
  return `<div class="wh-live-tally" aria-label="This round">
    <p class="wh-tally-kicker">THIS ROUND</p>
    <div class="wh-live-side is-you">
      <b>You: ${match.tricksWon.player} won (bid ${bidShown(youBid)})</b>
      ${pipsHTML(match.tricksWon.player, youBid, match.handSize)}
    </div>
    <div class="wh-live-side is-them">
      <b>Them: ${match.tricksWon.rival} won (bid ${bidShown(themBid)})</b>
      ${pipsHTML(match.tricksWon.rival, themBid, match.handSize)}
    </div>
  </div>`;
}

function leftSlipHTML(match) {
  const trump = match.trumpCareer || '—';
  return `<aside class="wh-corner-slip is-left" aria-label="Round slip">
    <span class="wh-tape wh-tape-tl" aria-hidden="true"></span>
    <span class="wh-tape wh-tape-br" aria-hidden="true"></span>
    <p class="wh-round-kicker">ROUND ${match.round} OF ${ROUNDS}</p>
    <div class="wh-trump-box" role="status">
      <span class="wh-stamp-mini is-trump-stamp">TRUMP</span>
      <b>TRUMP: ${esc(trump)}</b>
      <span class="tiny">Trump Career · hand of ${match.handSize}</span>
    </div>
    ${matchScoreHTML(match)}
    ${liveTallyHTML(match)}
  </aside>`;
}

function cardBeatLabel(card, match) {
  if (!card) return '';
  const trump = match.trumpCareer && card.career === match.trumpCareer;
  if (trump) return `Trump ${card.career}`;
  return `${card.rank} of ${SUIT_LABELS[card.suit] || card.suit}`;
}

function trickCallout(match) {
  const trick = match.trick || {};
  if (!trick.winner || !trick.leadCard || !trick.followCard) return '';
  const winCard = trick.winner === trick.leadCard.owner ? trick.leadCard : trick.followCard;
  const loseCard = trick.winner === trick.leadCard.owner ? trick.followCard : trick.leadCard;
  const who = trick.winner === 'player' ? 'YOU' : (ui.rival?.name || 'THEY').toUpperCase();
  const held = trick.winner === trick.leadCard.owner;
  const verb = held ? 'holds against' : 'beats';
  return `${who} TOOK TRICK ${match.tricksPlayed} — ${cardBeatLabel(winCard, match)} ${verb} ${cardBeatLabel(loseCard, match)}`;
}

function bidGridHTML(match, { interactive = false } = {}) {
  const who = 'player';
  const legal = interactive ? new Set(legalBids(match, who)) : null;
  const banned = match.bids[match.firstBidder] != null && match.firstBidder !== who
    ? forbiddenBid(match.handSize, match.bids[match.firstBidder])
    : null;
  const buttons = [];
  for (let i = 0; i <= match.handSize; i++) {
    const blocked = interactive ? !legal.has(i) : banned != null && i === banned && match.bids.player == null;
    const called = match.bids.player === i;
    const disabled = !interactive || blocked;
    const label = blocked ? `Can't total ${match.handSize}` : String(i);
    buttons.push(`<button type="button" class="wh-bid${blocked ? ' is-blocked' : ''}${called ? ' is-called' : ''}" data-bid="${i}" ${disabled ? 'disabled' : ''} aria-label="${blocked ? `Can't total ${match.handSize}` : 'Bid ' + i}"><span class="wh-bid-tape" aria-hidden="true"></span><span class="wh-bid-n">${i}</span>${blocked ? '<span class="wh-bid-x" aria-hidden="true">X</span>' : ''}</button>`);
  }
  return `<div class="wh-bids" role="group" aria-label="Your bid">${buttons.join('')}</div>`;
}

function bidNote(match) {
  if (match.phase === 'bid' && match.bidTurn === 'player') {
    const banned = match.bids[match.firstBidder] != null && match.firstBidder !== 'player'
      ? forbiddenBid(match.handSize, match.bids[match.firstBidder])
      : null;
    return banned != null
      ? `Bids cannot add up to ${match.handSize}. ${banned} is shut. Can't total ${match.handSize}.`
      : 'Call how many tricks you mean to take. Highest bid leads the first trick.';
  }
  if (match.phase === 'bid' && match.bidTurn === 'rival') {
    return `${ui.rival?.name || 'The other hall'} is writing a bid.`;
  }
  return `Bids stand. You called ${match.bids.player ?? '—'}, they called ${match.bids.rival ?? '—'}.`;
}

function bidButtons(match) {
  const interactive = match.phase === 'bid' && match.bidTurn === 'player';
  return bidSlipHTML(`<p class="wh-cue">${esc(bidNote(match))}</p>`, bidGridHTML(match, { interactive }));
}

function bidSlipHTML(note, buttons) {
  return `<aside class="wh-corner-slip is-right wh-bid-slip" aria-label="Nomination bid">
    <span class="wh-tape wh-tape-tr" aria-hidden="true"></span>
    <span class="wh-tape wh-tape-bl" aria-hidden="true"></span>
    <span class="wh-stamp-mini">NOMINATION</span>
    <h2>NOMINATION BID</h2>
    ${note}
    ${buttons}
  </aside>`;
}

function heldBidSlipHTML(match) {
  return bidButtons(match);
}

function trickHTML(match) {
  const trick = match.trick || {};
  const lead = trick.leadCard;
  const follow = trick.followCard;
  const playerCard = lead?.owner === 'player' ? lead : follow?.owner === 'player' ? follow : null;
  const rivalCardPlayed = lead?.owner === 'rival' ? lead : follow?.owner === 'rival' ? follow : null;
  const led = trick.ledSuit ? `${SUIT_SYMBOLS[trick.ledSuit] || ''} ${STAT_LABELS[trick.ledSuit] || trick.ledSuit}` : 'Waiting on the lead';
  const call = trickCallout(match);
  const must = match.phase === 'play' && currentActor(match) === 'player' && trick.leadCard && !trick.winner;
  return `<section class="wh-trick" aria-label="Trick table">
    <p class="wh-led">Led suit: <b>${esc(led)}</b></p>
    <span class="wh-stamp-mini is-must${must ? '' : ' is-wait'}">MUST FOLLOW</span>
    <div class="wh-trick-row">
      <div class="wh-trick-side is-them">${cardFace(rivalCardPlayed, { button: false, winner: trick.winner === 'rival', loser: trick.winner === 'player', slapped: !!rivalCardPlayed, trickLine: !!rivalCardPlayed })}</div>
      <div class="wh-trick-side is-you">${cardFace(playerCard, { button: false, winner: trick.winner === 'player', loser: trick.winner === 'rival', slapped: !!playerCard, trickLine: !!playerCard })}</div>
    </div>
    <p class="wh-trick-call">${call ? '' : 'Two Polaroids, one trick'}</p>
  </section>`;
}

function turnCue(match) {
  if (match.phase === 'tally') return `Round ${match.round} result.`;
  if (match.phase === 'done') return resultLabel(match.winner);
  if (match.trick?.winner) return 'Trick taken. Read the stamp.';
  if (match.phase === 'bid') return match.bidTurn === 'player' ? 'Your bid.' : 'Their bid.';
  if (match.phase === 'play' && currentActor(match) === 'player' && match.trick.leadCard) {
    return `Must follow ${STAT_LABELS[match.trick.ledSuit] || match.trick.ledSuit}`;
  }
  if (match.phase === 'play' && currentActor(match) === 'player') return 'Your lead.';
  if (match.phase === 'play') return 'Their Polaroid.';
  return ui.callout || 'The table is waiting.';
}

function nextTrickHTML(match) {
  const nextReady = !!(match.trick?.winner && match.phase === 'play');
  const cue = turnCue(match);
  return `<div class="wh-next-slot">
    <p class="wh-callout">${esc(ui.callout || cue)}</p>
    <button type="button" class="primary${nextReady ? '' : ' is-wait'}" ${nextReady ? 'id="whNextTrick"' : 'disabled aria-hidden="true" tabindex="-1"'}>Next trick</button>
  </div>`;
}

function handHTML(match) {
  const waiting = !!(match.trick?.winner);
  const legal = new Set((match.phase === 'play' && currentActor(match) === 'player' && !waiting ? legalPlays(match, 'player') : []).map(c => c.id));
  const mustFollow = match.phase === 'play' && currentActor(match) === 'player' && match.trick.leadCard && match.trick.ledSuit && !waiting;
  const followLegal = mustFollow && match.playerHand.some(c => c.suit === match.trick.ledSuit);
  const n = match.playerHand.length;
  const cards = match.playerHand.map((card, i) => {
    const playable = match.phase === 'play' && currentActor(match) === 'player' && !waiting && legal.has(card.id);
    const locked = followLegal && !legal.has(card.id);
    return cardFace(card, { playable, locked, held: waiting || match.phase !== 'play', ledSuit: match.trick.ledSuit, fan: handTilt(i) });
  }).join('');
  return `<div class="wh-hand" aria-label="Your Polaroids">${cards}</div>`;
}

function summaryHTML(match) {
  if (match.phase === 'tally') {
    const row = match.rounds[match.rounds.length - 1];
    return `<div class="wh-summary" id="whSummary">
      <span class="wh-tape" aria-hidden="true"></span>
      <span class="wh-stamp-mini">ROUND ${match.round}</span>
      <h2>ROUND ${match.round} RESULT</h2>
      <p class="wh-summary-line">This round: ${esc(roundPtsBit('You', row?.bids.player ?? 0, row?.tricks.player ?? 0, row?.points.player ?? 0))} · ${esc(roundPtsBit('Them', row?.bids.rival ?? 0, row?.tricks.rival ?? 0, row?.points.rival ?? 0))}</p>
      <p class="wh-summary-total">MATCH SCORE: YOU ${match.totals.player} — THEM ${match.totals.rival}</p>
      <div class="wh-summary-acts">
        <button type="button" class="primary" id="whNext">NEXT ROUND</button>
        <button type="button" id="whBack2">Back</button>
      </div>
    </div>`;
  }
  if (match.phase === 'done') return resultHTML(match);
  return '';
}

function renderSetup() {
  const halls = aiHalls();
  const rival = ui.rival;
  root().innerHTML = `<div class="wh-shell setup">
    <div class="wh-table">
      ${topbarHTML('<p class="tiny mute">Practice match. Nothing is taken, and there is no cooldown. Nothing here writes to the book.</p>')}
      <p class="banner wh-status" role="status">Practice table. Nothing is taken, and the book stays shut.</p>
      <section class="wh-slip">
        <span class="wh-tape" aria-hidden="true"></span>
        <h2>Choose a rival hall</h2>
        <p class="tiny mute">Each Polaroid is one person. The leader sits in the pack with the living followers. Hands run from three to seven, never with a duplicate face.</p>
        <div class="wh-rivals">${halls.map(c => rivalCard(c, rival)).join('') || '<p class="mute">The rival halls are still getting ready.</p>'}</div>
      </section>
      <section class="wh-slip">
        <span class="wh-tape" aria-hidden="true"></span>
        <h2>Your pack</h2>
        <p class="tiny mute">${ui.table?.padded ? 'The hall is short of three faces, so Local Drifters fill the spare places until the match ends.' : `${ui.table?.playerPool?.length || 0} unique Polaroids. Each round deals ${ui.table?.handSize || 3} at random.`}</p>
        <div class="wh-hand pick">${(ui.table?.playerPool || []).slice(0, 7).map((c, i, arr) => cardFace(c, { button: false, fan: fanVars(i, arr.length) })).join('')}</div>
      </section>
      <div class="wh-go"><button type="button" class="primary" id="whDeal" ${rival ? '' : 'disabled'}>Deal the first round</button></div>
    </div>
  </div>`;
}

function renderMatch() {
  const m = ui.match;
  const followLine = m.phase === 'play' && currentActor(m) === 'player' && m.trick.leadCard
    ? `Must follow ${STAT_LABELS[m.trick.ledSuit] || m.trick.ledSuit}`
    : `Round ${m.round} of ${ROUNDS}. ${turnCue(m)}`;
  root().innerHTML = `<div class="wh-shell play">
    ${topbarHTML()}
    <p class="wh-sr-status" role="status">${esc(followLine)}</p>
    <div class="wh-pub">
      ${leftSlipHTML(m)}
      <section class="wh-baize" aria-label="Pub baize">
        <span class="wh-tape wh-tape-baize-tl" aria-hidden="true"></span>
        <span class="wh-tape wh-tape-baize-tr" aria-hidden="true"></span>
        <span class="wh-tape wh-tape-baize-bl" aria-hidden="true"></span>
        <span class="wh-tape wh-tape-baize-br" aria-hidden="true"></span>
        ${rivalHandHTML(m)}
        <div class="wh-arena">
          ${trickHTML(m)}
          ${nextTrickHTML(m)}
          ${summaryHTML(m)}
        </div>
        <p class="wh-note">${m.phase === 'bid'
          ? `You see your Polaroids and the round's trump. ${m.firstBidder === 'player' ? 'You bid first this round.' : `${esc(ui.rival?.name || 'They')} bid first this round.`}`
          : 'Lead holds the trick unless the follower strictly beats them. The winner leads the next trick.'}</p>
        <p class="wh-hand-label">Your hand</p>
        ${handHTML(m)}
      </section>
      ${bidButtons(m) || heldBidSlipHTML(m)}
    </div>
  </div>`;
}

function resultHTML(m) {
  return `<div class="wh-result wh-summary" id="whResult">
    <span class="wh-tape" aria-hidden="true"></span>
    <span class="wh-stamp-mini">${esc(resultLabel(m.winner)).toUpperCase()}</span>
    <h2>${esc(resultLabel(m.winner))}</h2>
    <p class="wh-summary-total">MATCH SCORE: YOU ${m.totals.player} — THEM ${m.totals.rival}</p>
    <p class="tiny mute">Practice match. No follower changed cults.</p>
    <div class="wh-summary-acts">
      <button type="button" class="primary" id="whAgain">Play again</button>
      <button type="button" id="whBack2">Back</button>
    </div>
  </div>`;
}

function paint() {
  if (!ui) return;
  const prev = root()?.querySelector('.wh-shell');
  const y = prev ? prev.scrollTop : 0;
  const fromSetup = !!prev?.classList.contains('setup');
  if (ui.phase === 'setup') renderSetup();
  else renderMatch();
  const next = root()?.querySelector('.wh-shell');
  const keep = fromSetup && next?.classList.contains('play') ? 0 : y;
  if (next) next.scrollTop = keep;
  syncBoardMusic();
  syncMusicToggles(root());
  syncThemeToggles(root());
  if (next) {
    requestAnimationFrame(() => {
      const shell = root()?.querySelector('.wh-shell');
      if (shell) shell.scrollTop = keep;
    });
  }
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
  el.setAttribute('aria-label', WHIST_TITLE);
  syncBoardMusic();
  el.innerHTML = `<div class="wh-shell setup"><div class="wh-table">${topbarHTML('<p class="mute">Setting the table…</p>')}</div></div>`;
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
        if (res.trickDone) ui.callout = trickCallout(ui.match);
        paint();
        if (res.trickDone) return;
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
  if (ui.match.trick?.winner) return;
  const res = playCard(ui.match, 'player', cardId);
  if (!res.ok) {
    ui.callout = res.code === 'suit' ? `Must follow ${STAT_LABELS[res.ledSuit] || res.ledSuit}.` : 'That Polaroid cannot go down.';
    paint();
    return;
  }
  ui.match = res.match;
  ui.phase = ui.match.phase;
  if (res.trickDone) ui.callout = trickCallout(ui.match);
  paint();
  if (res.trickDone) return;
  await runAi();
}

async function onNextTrick() {
  if (!ui?.match || ui.busy) return;
  if (!ui.match.trick?.winner || ui.match.phase !== 'play') return;
  ui.match = clearTrick(ui.match);
  ui.callout = ui.match.leader === 'player' ? 'Your lead.' : `${ui.rival?.name || 'They'} lead.`;
  paint();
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
  if (e.target.closest('#whNextTrick')) { await onNextTrick(); return; }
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
