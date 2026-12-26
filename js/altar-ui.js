// Siege the Altar — pub baize table. Nothing here writes to the book.
import { STAT_KEYS, STAT_LABELS } from './config.js';
import { portraitHTML } from './portraits.js';
import {
  TITLE, ALTAR_SQUARES, TURNS_EACH, createMatch, placeCard, resolveTarget, skipMove,
  applyAiTurn, scoreAltar, previewFeeds, targetPrompt,
  cardAt, deckCount, resultLabel,
} from './altar.js';
import { musicToggleHTML, sceneForParishPhase, setMusicScene, syncMusicToggles } from './music.js';
import { themeToggleHTML, syncThemeToggles, uvDarkOn } from './theme.js';

export const ALTAR_TITLE = TITLE;

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

let ctx = null;
let ui = null;

function root() { return $('parish'); }

function aiHalls() {
  return Object.values(ctx?.S?.cults || {}).filter(c => c.ai).sort((a, b) => a.name.localeCompare(b.name));
}

function sceneForAltarPhase(phase) {
  if (phase === 'play' || phase === 'target' || phase === 'done') return 'parish';
  return sceneForParishPhase(phase);
}

function syncBoardMusic() {
  setMusicScene(sceneForAltarPhase(ui?.match?.phase || ui?.phase));
}

function syncUvClass() {
  document.body.classList.toggle('uv-dark', uvDarkOn());
}

function topbarHTML() {
  return `<header class="wh-topbar al-topbar">
    <button type="button" class="wh-back" id="alBack">Back</button>
    <div class="grow"><h1>${esc(ALTAR_TITLE)}</h1></div>
    ${musicToggleHTML()}${themeToggleHTML()}
  </header>`;
}

function statPips(card, compact = false) {
  const stats = card.silenced ? { devotion: 0, charm: 0, menace: 0, occult: 0 } : card.stats;
  return `<span class="al-stats${compact ? ' is-mini' : ''}">${STAT_KEYS.map(k =>
    `<i class="al-stat is-${k}" title="${esc(STAT_LABELS[k])}"><b>${esc(k[0].toUpperCase())}</b>${stats[k]}</i>`
  ).join('')}</span>`;
}

function badges(card) {
  const bits = [];
  if (card.silenced) bits.push('<em class="al-badge is-silence">HUSHED</em>');
  if (card.locked) bits.push('<em class="al-badge is-lock">LOCKED</em>');
  if (card.hymnSwell) bits.push('<em class="al-badge is-buff">SWELL</em>');
  if (card.sweetTalk) bits.push('<em class="al-badge is-buff">SWEET</em>');
  return bits.length ? `<span class="al-badges">${bits.join('')}</span>` : '';
}

function miniCard(card) {
  const peak = STAT_KEYS.reduce((best, k) => (card.stats[k] > card.stats[best] ? k : best), STAT_KEYS[0]);
  const shown = card.silenced ? 0 : card.stats[peak];
  return `<div class="al-mini hall-${card.owner}">
    <span class="al-mini-ribbon">${card.owner === 'player' ? 'YOU' : 'THEM'}</span>
    <span class="wh-polaroid">${portraitHTML(card, { eager: true, zoom: false })}</span>
    <span class="al-mini-name">${esc(card.name)}</span>
    <span class="al-mini-stat">${shown} ${esc(STAT_LABELS[peak])}</span>
    ${badges(card)}
  </div>`;
}

function handCard(card, selected) {
  return `<button type="button" class="al-hand-card${selected ? ' is-selected' : ''}" data-hand="${esc(card.id)}" aria-pressed="${selected}">
    <span class="wh-polaroid">${portraitHTML(card, { eager: true, zoom: false })}</span>
    <span class="al-hand-name">${esc(card.name)}</span>
    ${statPips(card)}
    <span class="al-hand-move"><b>${esc(card.move.name)}</b> ${esc(card.move.text)}</span>
  </button>`;
}

function inspectCard(card) {
  if (!card) {
    return `<div class="al-inspect is-empty">
      <p class="wh-slip-kicker">CARD INSPECTOR</p>
      <p class="al-inspect-empty">Hover or pick a Polaroid. The slip stays put.</p>
    </div>`;
  }
  return `<div class="al-inspect">
    <p class="wh-slip-kicker">CARD INSPECTOR</p>
    <div class="al-inspect-row">
      <span class="wh-polaroid">${portraitHTML(card, { eager: true, zoom: false })}</span>
      <div>
        <b>${esc(card.name)}</b>
        <span class="tiny">${esc(card.person || '')}</span>
        ${statPips(card)}
      </div>
    </div>
    <p class="al-inspect-move"><b>${esc(card.move.name)}</b> — ${esc(card.move.text)}</p>
    <p class="al-inspect-stats">Devotion ${card.stats.devotion} · Charm ${card.stats.charm} · Menace ${card.stats.menace} · Occult ${card.stats.occult}</p>
  </div>`;
}

function leftSlipHTML(match, score) {
  const turnNo = Math.min(TURNS_EACH, (match.turnsTaken.player || 0) + (match.phase === 'done' ? 0 : match.turn === 'player' ? 1 : 0));
  const shownTurn = match.phase === 'done' ? TURNS_EACH : Math.max(1, match.turnsTaken.player + (match.turn === 'player' ? 1 : 0));
  const inspect = ui.inspect || selectedCard(match);
  return `<aside class="wh-corner-slip is-left al-slip" aria-label="Altar slip">
    <span class="wh-tape wh-tape-tl" aria-hidden="true"></span>
    <span class="wh-tape wh-tape-br" aria-hidden="true"></span>
    <p class="wh-round-kicker">TURN ${shownTurn} OF ${TURNS_EACH}</p>
    <div class="al-control">
      <p class="wh-slip-kicker">ALTAR CONTROL</p>
      <p class="al-control-n">YOU ${score.control.player} — THEM ${score.control.rival}</p>
      <p class="al-control-p">Pressure ${score.total.player} – ${score.total.rival}</p>
    </div>
    ${inspectCard(inspect)}
    <p class="al-turn-note">${esc(ui.prompt || turnPrompt(match))}</p>
    <span hidden>${turnNo}</span>
  </aside>`;
}

function selectedCard(match) {
  if (!ui.selected) return null;
  return match.playerHand.find(c => c.id === ui.selected) || null;
}

function turnPrompt(match) {
  if (match.phase === 'done') return resultLabel(match.winner);
  if (match.phase === 'target') return match.flash || targetPrompt(cardAt(match, match.pending.row, match.pending.col));
  if (ui.busy) return ui.flash || 'They are laying a Polaroid.';
  if (!ui.selected) return 'Pick a card, then an empty square.';
  return 'Click an empty square. Hover to preview pressure.';
}

function feedHTML(match) {
  const lines = (match.log || []).slice(-4);
  while (lines.length < 4) lines.unshift({ text: '—' });
  return `<ol class="al-feed">${lines.map(l => `<li>${esc(l.text)}</li>`).join('')}</ol>`;
}

function revealedHTML(match) {
  const ids = match.revealed?.rival || [];
  const cards = match.rivalHand.filter(c => ids.includes(c.uid));
  if (!cards.length) return `<p class="al-reveal-empty">Their hand stays face down.</p>`;
  return `<div class="al-reveal">${cards.map(c => `<span class="al-reveal-card">${esc(c.name)} · ${esc(c.move.name)}</span>`).join('')}</div>`;
}

function rightSlipHTML(match) {
  return `<aside class="wh-corner-slip is-right al-slip" aria-label="Rival slip">
    <span class="wh-tape wh-tape-tr" aria-hidden="true"></span>
    <span class="wh-tape wh-tape-bl" aria-hidden="true"></span>
    <p class="wh-slip-kicker">RIVAL CULT</p>
    <p class="al-rival-name">${esc(ui.rival?.name || 'A rival hall')}</p>
    <p class="al-deck">Deck: ${deckCount(match, 'rival')} left</p>
    ${revealedHTML(match)}
    <p class="wh-slip-kicker">LIVE MOVE FEED</p>
    ${feedHTML(match)}
    <p class="al-how"><b>HOW TO PLAY</b> Capture the 4 centre stat squares. Cards feed touching centres + corners feed their quadrant.</p>
    <button type="button" class="primary" id="alNew">NEW GAME</button>
  </aside>`;
}

function squareHTML(match, row, col, score) {
  const card = cardAt(match, row, col);
  const altar = ALTAR_SQUARES.find(a => a.row === row && a.col === col);
  const sq = altar ? score.squares.find(s => s.row === row && s.col === col) : null;
  const empty = !card;
  const legal = empty && match.phase === 'play' && match.turn === 'player' && ui.selected && !ui.busy;
  const preview = ui.preview && ui.preview.row === row && ui.preview.col === col ? ui.preview : null;
  const fed = ui.preview?.feeds?.some(f => f.row === row && f.col === col);
  const targetable = match.phase === 'target' && isTargetSquare(match, row, col);
  const own = sq ? (sq.owner === 'player' ? ' is-yours' : sq.owner === 'rival' ? ' is-theirs' : ' is-tied') : '';
  const cls = [
    'al-sq',
    altar ? 'is-altar' : '',
    own,
    legal ? 'is-legal' : '',
    preview ? 'is-hover' : '',
    fed ? 'is-fed' : '',
    targetable ? 'is-target' : '',
    card ? `hall-${card.owner}` : 'is-empty',
  ].filter(Boolean).join(' ');
  const stamp = sq
    ? `<span class="al-altar-lab">${esc(altar.label)}</span>
       <span class="al-press">YOU ${sq.pressure.player} — THEM ${sq.pressure.rival}</span>
       <span class="al-own">${sq.owner === 'player' ? 'YOURS' : sq.owner === 'rival' ? 'THEIRS' : 'TIED'}</span>`
    : '';
  const badge = preview
    ? `<span class="al-preview">${preview.feeds.map(f => `+${f.amount} ${esc(f.label)}`).join(' · ')}</span>`
    : (fed && ui.preview ? `<span class="al-preview is-fed">${ui.preview.feeds.filter(f => f.row === row && f.col === col).map(f => `+${f.amount} ${esc(f.label)}`).join(' · ')}</span>` : '');
  return `<button type="button" class="${cls}" data-sq="${row},${col}" ${empty || targetable ? '' : 'disabled'}>
    ${stamp}
    ${card ? miniCard(card) : '<span class="al-empty-mark">·</span>'}
    ${badge}
  </button>`;
}

function isTargetSquare(match, row, col) {
  if (match.phase !== 'target' || !match.pending) return false;
  const t = match.pending.targets || [];
  if (match.pending.moveId === 'tangled-thread') {
    return t.some(p => (p.a.row === row && p.a.col === col) || (p.b.row === row && p.b.col === col));
  }
  return t.some(p => p.row === row && p.col === col);
}

function boardHTML(match, score) {
  const cells = [];
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) cells.push(squareHTML(match, row, col, score));
  }
  return `<div class="al-board" aria-label="4 by 4 altar board">${cells.join('')}</div>`;
}

function resultHTML(match) {
  if (match.phase !== 'done') return '';
  const score = match.result?.score || scoreAltar(match);
  return `<div class="al-result" id="alResult">
    <span class="wh-tape" aria-hidden="true"></span>
    <span class="wh-stamp-mini">${esc(resultLabel(match.winner)).toUpperCase()}</span>
    <h2>${esc(resultLabel(match.winner))}</h2>
    <p class="al-control-n">YOU ${score.control.player} — THEM ${score.control.rival}</p>
    <p>${esc(match.result?.reason || '')}</p>
    <p class="tiny mute">Practice match. No follower changed cults.</p>
    <div class="wh-summary-acts">
      <button type="button" class="primary" id="alAgain">Play again</button>
      <button type="button" id="alBack2">Back</button>
    </div>
  </div>`;
}

function renderMatch() {
  const match = ui.match;
  const score = scoreAltar(match);
  const skip = match.phase === 'target'
    ? `<button type="button" id="alSkip" class="al-skip">Skip Move</button>`
    : `<button type="button" id="alSkip" class="al-skip is-wait" disabled>Skip Move</button>`;
  root().innerHTML = `<div class="wh-shell play al-shell">
    ${topbarHTML()}
    <p class="wh-sr-status" role="status">${esc(ui.prompt || turnPrompt(match))}</p>
    <div class="wh-pub al-pub">
      ${leftSlipHTML(match, score)}
      <section class="wh-baize al-baize" aria-label="Pub baize">
        <span class="wh-tape wh-tape-baize-tl" aria-hidden="true"></span>
        <span class="wh-tape wh-tape-baize-tr" aria-hidden="true"></span>
        <span class="wh-tape wh-tape-baize-bl" aria-hidden="true"></span>
        <span class="wh-tape wh-tape-baize-br" aria-hidden="true"></span>
        <p class="al-flash" id="alFlash">${esc(ui.flash || match.flash || 'The four centre squares are the altar.')}</p>
        ${boardHTML(match, score)}
        <div class="al-prompt-row">
          <p class="al-prompt">${esc(ui.prompt || turnPrompt(match))}</p>
          ${skip}
        </div>
        <p class="wh-hand-label">Your hand · Deck: ${deckCount(match, 'player')} left</p>
        <div class="al-hand">${match.playerHand.map(c => handCard(c, ui.selected === c.id)).join('')}</div>
        ${resultHTML(match)}
      </section>
      ${rightSlipHTML(match)}
    </div>
  </div>`;
}

function paint() {
  if (!ui) return;
  renderMatch();
  syncBoardMusic();
  syncMusicToggles(root());
  syncThemeToggles(root());
  syncUvClass();
}

function closeAltar() {
  ui = null;
  const el = root();
  if (!el) return;
  el.hidden = true;
  el.classList.remove('on');
  el.innerHTML = '';
  syncBoardMusic();
}

function pickRival(rivalUid) {
  const halls = aiHalls();
  return halls.find(c => c.uid === rivalUid) || halls.find(c => c.uid === 'ai-soft') || halls[0] || { uid: 'stand-in-hall', name: 'A stand-in hall' };
}

async function openAltar(rivalUid) {
  ui = {
    seed: String(Date.now()),
    rival: pickRival(rivalUid),
    match: null,
    selected: null,
    inspect: null,
    preview: null,
    prompt: '',
    flash: '',
    busy: false,
    threadPick: null,
    phase: 'play',
  };
  const el = root();
  el.hidden = false;
  el.classList.add('on');
  el.setAttribute('aria-label', ALTAR_TITLE);
  ui.match = createMatch({ seed: ui.seed });
  ui.flash = 'The altar is chalked. Capture the four centre squares.';
  paint();
}

async function startNew() {
  if (!ui) return;
  ui.seed = String(Date.now());
  ui.match = createMatch({ seed: ui.seed });
  ui.selected = null;
  ui.inspect = null;
  ui.preview = null;
  ui.flash = 'A fresh altar is chalked.';
  ui.prompt = '';
  ui.busy = false;
  ui.threadPick = null;
  paint();
}

async function runAi() {
  if (!ui?.match || ui.busy) return;
  if (ui.match.phase === 'done' || ui.match.turn !== 'rival') return;
  ui.busy = true;
  ui.prompt = `${ui.rival?.name || 'They'} study the cloth.`;
  paint();
  if (!reduced()) await sleep(480);
  if (!ui?.match) return;
  const played = applyAiTurn(ui.match, 'rival');
  if (played.ok) {
    ui.match = played.match;
    ui.flash = ui.match.flash;
    ui.prompt = ui.match.phase === 'done' ? resultLabel(ui.match.winner) : 'Your turn.';
  }
  ui.busy = false;
  paint();
}

async function afterPlayer(res) {
  if (!res.ok) {
    ui.flash = 'That lay is not allowed.';
    paint();
    return;
  }
  ui.match = res.match;
  ui.flash = ui.match.flash;
  ui.preview = null;
  if (res.needsTarget) {
    ui.selected = null;
    ui.prompt = targetPrompt(cardAt(ui.match, ui.match.pending.row, ui.match.pending.col));
    ui.threadPick = null;
    paint();
    return;
  }
  ui.selected = null;
  ui.prompt = ui.match.phase === 'done' ? resultLabel(ui.match.winner) : 'They answer.';
  paint();
  if (ui.match.phase !== 'done') await runAi();
}

async function onSquare(row, col) {
  if (!ui?.match || ui.busy) return;
  const match = ui.match;
  if (match.phase === 'target') {
    if (match.pending.moveId === 'tangled-thread') {
      if (!ui.threadPick) {
        ui.threadPick = { row, col };
        ui.prompt = 'Tangled Thread: pick the second card in this column.';
        paint();
        return;
      }
      const target = { a: ui.threadPick, b: { row, col } };
      ui.threadPick = null;
      await afterPlayer(resolveTarget(match, 'player', target));
      return;
    }
    await afterPlayer(resolveTarget(match, 'player', { row, col }));
    return;
  }
  if (match.phase !== 'play' || match.turn !== 'player' || !ui.selected) return;
  if (cardAt(match, row, col)) return;
  await afterPlayer(placeCard(match, 'player', ui.selected, row, col));
}

function setPreview(row, col) {
  if (!ui?.match || ui.match.phase !== 'play' || !ui.selected) {
    ui.preview = null;
    return;
  }
  if (cardAt(ui.match, row, col)) {
    ui.preview = null;
    return;
  }
  const card = ui.match.playerHand.find(c => c.id === ui.selected);
  ui.preview = { row, col, feeds: previewFeeds(card, row, col) };
}

async function onAltarClick(e) {
  if (!ui) return;
  if (e.target.closest('#alBack, #alBack2')) { closeAltar(); return; }
  if (e.target.closest('#alNew, #alAgain')) { await startNew(); return; }
  if (e.target.closest('#alSkip') && ui.match?.phase === 'target') {
    await afterPlayer(skipMove(ui.match, 'player'));
    return;
  }
  const handBtn = e.target.closest('[data-hand]');
  if (handBtn && ui.match?.phase === 'play' && ui.match.turn === 'player' && !ui.busy) {
    ui.selected = handBtn.dataset.hand;
    ui.inspect = ui.match.playerHand.find(c => c.id === ui.selected) || null;
    ui.prompt = 'Click an empty square. Hover to preview pressure.';
    paint();
    return;
  }
  const sq = e.target.closest('[data-sq]');
  if (sq) {
    const [row, col] = sq.dataset.sq.split(',').map(Number);
    await onSquare(row, col);
  }
}

function onAltarOver(e) {
  if (!ui?.match) return;
  const handBtn = e.target.closest('[data-hand]');
  if (handBtn) {
    const card = ui.match.playerHand.find(c => c.id === handBtn.dataset.hand);
    if (card && ui.inspect !== card) {
      ui.inspect = card;
      const slip = root()?.querySelector('.al-inspect');
      if (slip) slip.outerHTML = inspectCard(card);
    }
    return;
  }
  const sq = e.target.closest('[data-sq]');
  if (!sq) return;
  const [row, col] = sq.dataset.sq.split(',').map(Number);
  const before = ui.preview ? `${ui.preview.row},${ui.preview.col}` : '';
  setPreview(row, col);
  const after = ui.preview ? `${ui.preview.row},${ui.preview.col}` : '';
  if (before !== after) paintPreview();
}

function onAltarOut(e) {
  if (!ui) return;
  const next = e.relatedTarget;
  if (next && root()?.contains(next) && (next.closest?.('[data-sq]') || next.closest?.('[data-hand]'))) return;
  if (ui.preview) {
    ui.preview = null;
    paintPreview();
  }
}

function paintPreview() {
  if (!ui?.match) return;
  const score = scoreAltar(ui.match);
  const board = root()?.querySelector('.al-board');
  if (!board) { paint(); return; }
  board.outerHTML = boardHTML(ui.match, score);
}

export function bindAltar(options) {
  ctx = options;
  const el = root();
  if (!el) return;
  el.addEventListener('click', onAltarClick);
  el.addEventListener('mouseover', onAltarOver);
  el.addEventListener('mouseout', onAltarOut);
}

export function bindParish(options) { return bindAltar(options); }
export async function openParishBoard(rivalUid) { return openAltar(rivalUid); }
export function closeParish() { return closeAltar(); }

export { openAltar, closeAltar };
export { openAltar as openWhist, closeAltar as closeWhist, bindAltar as bindWhist };
