// Siege the Altar — pub baize table. Nothing here writes to the book.
import { STAT_KEYS, STAT_LABELS } from './config.js';
import { portraitHTML } from './portraits.js';
import { clipFor, resolveClipSrc } from './animated.js';
import { movingPolaroidsOn, isSfxMuted } from './prefs.js';
import { playDiceRollMp3, unlockAudio, getDiceRollAudio } from './sfx.js';
import {
  createDiceStage, destroyDiceStage, rollStage, settleStage, showReady,
  preloadDiceRollAudio, unlockDiceRollAudio, playDiceRollBuffer, diceRollClockSeconds, stopDiceRollAudio,
} from './altar-dice.js';
import {
  TITLE, ALTAR_SQUARES, TURNS_EACH, createMatch, placeCard, resolveTarget, skipMove,
  applyAiTurn, chooseAiMove, scoreAltar, previewFeeds, targetPrompt,
  cardAt, resultLabel, trayShown, trayTooltip, firstRollLine,
  chooseOpening, aiOpeningChoice, PAIR_MOVES, hasSpecialMove, canBurnEnemyMove,
  SIEGE_MIN_FOLLOWERS, SIEGE_WEAK_MSG, siegeEligible, buildSiegeDeck, siegeMoveFor,
  siegeCashDiff, siegeStealWanted,
} from './altar.js';
import { ownsWeapon, ALTAR_BURN_GEAR_ID } from './weapons.js';
import { consumeHallWeapon, membersOf, settleSiegeCash, stealSiegeFollowers, getCult } from './game.js';
import { formatCash } from './vehicles.js';
import { worldDay } from './engine.js';
import { musicToggleHTML, setMusicScene, syncMusicToggles, unlockMusic } from './music.js';
import { themeToggleHTML, syncThemeToggles, uvDarkOn } from './theme.js';

export const ALTAR_TITLE = TITLE;

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

const EDGE = [
  { key: 'devotion', cls: 'al-tl' },
  { key: 'charm', cls: 'al-tr' },
  { key: 'menace', cls: 'al-bl' },
  { key: 'occult', cls: 'al-br' },
];

const STAT_ICONS = {
  devotion: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2c1.8 3.2 1.2 5.2-.2 6.6 2.6-.4 4.7 1.6 4.7 4.3 0 3.3-2.5 5.6-5.5 5.6S5.5 16.2 5.5 12.9c0-2.4 1.5-4.2 3.4-4.8C7.6 6.6 8.4 4.4 12 2zm0 16.8c1.5 0 2.7-1.1 2.7-2.6 0-1.3-.8-2.2-2-2.6.5 1.1.2 2.1-.7 2.8-.9-.7-1.2-1.8-.6-2.9-1.3.4-2.1 1.4-2.1 2.7 0 1.5 1.2 2.6 2.7 2.6z"/></svg>',
  charm: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 21s-7.2-4.4-9.3-8.3C1.2 9.8 2.6 6.5 6 6.2c1.8-.2 3.3.7 4 2.1.7-1.4 2.2-2.3 4-2.1 3.4.3 4.8 3.6 3.3 6.5C19.2 16.6 12 21 12 21z"/></svg>',
  menace: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M14.8 3.2 20.8 9l-1.5 1.5-1.3-1.3-7.6 7.6 1.4 1.4-1.5 1.5-1.4-1.4-2.2 2.2-1.5-1.5 2.2-2.2-1.4-1.4 1.5-1.5 1.4 1.4 7.6-7.6-1.3-1.3z"/></svg>',
  occult: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M14.6 3.2A8.8 8.8 0 1 0 20.8 16 7.1 7.1 0 0 1 14.6 3.2z"/></svg>',
};

let ctx = null;
let ui = null;
let popEl = null;
let zoomEl = null;
let rulesEl = null;
let rulesReturnFocus = null;
let diceTimer = null;
let diceTick = null;
let diceRun = 0;
let diceWaitResolve = null;
let diceStage = null;

function clearDiceTimer() {
  diceRun += 1;
  if (diceTimer) {
    clearTimeout(diceTimer);
    diceTimer = null;
  }
  if (diceTick) {
    clearInterval(diceTick);
    diceTick = null;
  }
  if (diceWaitResolve) {
    const resolve = diceWaitResolve;
    diceWaitResolve = null;
    resolve(false);
  }
}

function playerCultName() {
  const name = String(ctx?.S?.cult?.name || ctx?.S?.cultName || '').trim();
  return name || 'Your cult';
}

function playerCultTag() {
  return playerCultName().toUpperCase();
}

function diceSlipLine(face, winner) {
  const you = playerCultTag();
  if (face.player === face.ai) return `TIE (${face.player}–${face.ai}) — ROLL AGAIN`;
  if (winner === 'player') return `${you}: ${face.player} · THEM: ${face.ai} — ${you} WON THE ROLL`;
  const choice = ui?.diceAiChoice === 'player' ? 'THEY LET YOU GO FIRST' : 'THEY CHOOSE TO GO FIRST';
  return `${you}: ${face.player} · THEM: ${face.ai} — ${choice}`;
}

function setDiceCopy(result, hint, tumbling) {
  const box = root()?.querySelector('#alDice');
  if (!box) return;
  box.classList.toggle('is-tumbling', !!tumbling);
  box.classList.toggle('is-ready', !!ui?.diceReady);
  const resultEl = box.querySelector('.al-dice-result');
  const hintEl = box.querySelector('.al-dice-hint');
  const slip = box.querySelector('.al-dice-slip');
  const btn = box.querySelector('#alRollDice');
  const again = box.querySelector('#alRollAgain');
  const choice = box.querySelector('.al-dice-choice');
  const begin = box.querySelector('#alBeginMatch');
  if (resultEl) resultEl.textContent = result;
  if (hintEl) hintEl.textContent = hint;
  if (slip) {
    slip.hidden = !result;
    slip.textContent = result;
  }
  const tied = !!(ui?.diceSettled && ui?.diceFace && ui.diceFace.player === ui.diceFace.ai);
  if (btn) btn.hidden = !(ui?.diceReady && !tied);
  if (again) again.hidden = !(ui?.diceReady && tied);
  if (choice) choice.hidden = !ui?.diceChoose;
  if (begin) begin.hidden = !ui?.diceBegin;
}

function mountDiceStage() {
  const canvas = root()?.querySelector('#alDiceCanvas');
  if (!canvas) {
    destroyDiceStage(diceStage);
    diceStage = null;
    return;
  }
  if (diceStage && diceStage.canvas === canvas) {
    if ((ui?.diceSettled || ui?.diceReady) && !ui?.diceRolling) showReady(diceStage, ui.diceFace || { player: 1, ai: 2 });
    return;
  }
  destroyDiceStage(diceStage);
  try {
    diceStage = createDiceStage(canvas);
  } catch {
    diceStage = null;
    return;
  }
  const face = ui?.diceFace || { player: 1, ai: 2 };
  if (ui?.diceSettled || ui?.diceReady) showReady(diceStage, face);
}

function waitDice(ms, run) {
  return new Promise(resolve => {
    diceWaitResolve = resolve;
    diceTimer = setTimeout(() => {
      diceTimer = null;
      diceWaitResolve = null;
      resolve(run === diceRun);
    }, ms);
  });
}

async function tumbleDice(finalFace, run) {
  ui.diceFace = { player: finalFace.player, ai: finalFace.ai };
  if (!diceStage) mountDiceStage();
  if (!diceStage) return run === diceRun;
  if (reduced()) {
    settleStage(diceStage, finalFace);
    return run === diceRun;
  }
  const ok = await rollStage(diceStage, finalFace, {
    reduced: false,
    audio: getDiceRollAudio(),
    clock: diceRollClockSeconds,
  });
  if (run !== diceRun || !ui) return false;
  if (ui.diceSkip) settleStage(diceStage, finalFace);
  return ok || ui.diceSkip;
}

async function startDiceSequence() {
  if (!ui?.match?.firstRoll) return;
  const run = diceRun;
  const rolls = diceRolls(ui.match);
  const index = Math.max(0, Number(ui.diceRollIndex) || 0);
  const roll = rolls[index];
  if (!roll) return;
  ui.diceSkip = false;
  ui.diceSettled = false;
  ui.diceReady = false;
  ui.diceRolling = true;
  ui.diceChoose = false;
  ui.diceBegin = false;
  setDiceCopy('', 'The dice are tumbling across the baize.', true);
  const ok = await tumbleDice(roll, run);
  if (!ok || run !== diceRun || !ui) return;
  ui.diceSettled = true;
  ui.diceRolling = false;
  ui.diceChoose = false;
  ui.diceBegin = false;
  if (roll.tied || roll.player === roll.ai) {
    ui.diceRollIndex = index + 1;
    ui.diceReady = true;
    setDiceCopy(`TIE (${roll.player}–${roll.ai}) — ROLL AGAIN`, 'Click ROLL AGAIN to re-roll.', false);
    return;
  }
  const winner = roll.player > roll.ai ? 'player' : 'ai';
  if (winner === 'player') {
    ui.diceChoose = true;
    setDiceCopy(diceSlipLine(roll, winner), 'Choose who takes the opening lay.', false);
    paintDiceActions();
    return;
  }
  ui.diceAiChoice = aiOpeningChoice(ui.match) || 'rival';
  ui.diceBegin = true;
  setDiceCopy(diceSlipLine(roll, winner), 'Click BEGIN MATCH when you are ready.', false);
  paintDiceActions();
}

function paintDiceActions() {
  const box = root()?.querySelector('#alDice');
  if (!box || !ui) return;
  setDiceCopy(
    ui.diceSettled && ui.diceFace
      ? diceSlipLine(ui.diceFace, ui.diceFace.player > ui.diceFace.ai ? 'player' : 'ai')
      : '',
    ui.diceChoose ? 'Choose who takes the opening lay.' : ui.diceBegin ? 'Click BEGIN MATCH when you are ready.' : '',
    false,
  );
}

function root() { return $('parish'); }

function aiHalls() {
  return Object.values(ctx?.S?.cults || {}).filter(c => c.ai).sort((a, b) => a.name.localeCompare(b.name));
}

function sceneForAltarPhase() {
  return ui ? 'parish' : 'main';
}

function syncBoardMusic() {
  setMusicScene(sceneForAltarPhase());
}

function armAltarAudio() {
  unlockMusic();
  unlockAudio();
  unlockDiceRollAudio();
  preloadDiceRollAudio();
}

function playAltarDiceSound() {
  armAltarAudio();
  const web = playDiceRollBuffer({ muted: isSfxMuted() });
  if (!web.played && !web.muted) playDiceRollMp3();
  return web;
}

function syncUvClass() {
  document.body.classList.toggle('uv-dark', uvDarkOn());
}

function rulesAreOpen() {
  return !!(rulesEl && !rulesEl.hidden);
}

function topbarHTML() {
  const open = rulesAreOpen();
  return `<header class="wh-topbar al-topbar">
    <button type="button" class="wh-back" id="alBack">Back</button>
    <div class="grow"><h1>${esc(ALTAR_TITLE)}</h1></div>
    <button type="button" class="al-rules-btn" id="alRules" aria-haspopup="dialog" aria-expanded="${open ? 'true' : 'false'}" aria-controls="alRulesModal">RULES</button>
    ${musicToggleHTML()}${themeToggleHTML()}
  </header>`;
}

function shownStats(card) {
  return card.silenced ? { devotion: 0, charm: 0, menace: 0, occult: 0 } : card.stats;
}

function badges(card) {
  const bits = [];
  if (card.silenced) bits.push('<em class="al-badge is-silence">HUSHED</em>');
  if (card.locked) bits.push('<em class="al-badge is-lock">LOCKED</em>');
  if (card.hymnSwell) bits.push('<em class="al-badge is-buff">SWELL</em>');
  if (card.sweetTalk) bits.push('<em class="al-badge is-buff">SWEET</em>');
  return bits.length ? `<span class="al-badges">${bits.join('')}</span>` : '';
}

function edgeBadges(card) {
  const stats = shownStats(card);
  const bits = EDGE.map(e =>
    `<span class="al-n ${e.cls}" data-stat="${e.key}" title="${esc(STAT_LABELS[e.key])}" aria-label="${esc(STAT_LABELS[e.key])} ${stats[e.key]}"><span class="al-n-ico">${STAT_ICONS[e.key]}</span><i>${stats[e.key]}</i></span>`
  ).join('');
  return `<span class="al-stats">${bits}</span>`;
}

function rivalLabel() {
  return ui?.rival?.name || 'The rival';
}

function playReadout(match) {
  return ui?.flash || match?.lastPlay || match?.flash || 'The four centre squares are the altar.';
}

function polaroidFace(card) {
  return `<span class="al-polaroid">
    <span class="al-window">
      ${portraitHTML(card, { eager: true, zoom: false })}
      ${edgeBadges(card)}
    </span>
    <span class="al-chin">
      <span class="al-nm">${esc(card.person || card.name)}</span>
    </span>
    ${badges(card)}
  </span>`;
}

function cardFace(card, opts = {}) {
  const selected = !!opts.selected;
  const hand = !!opts.hand;
  const tag = hand ? 'button' : 'div';
  const extra = hand ? ` type="button" data-hand="${esc(card.id)}" aria-pressed="${selected}"` : '';
  const zi = hand || opts.stack ? ` style="--i:${Number(opts.index) || 0};z-index:${selected ? 40 : (Number(opts.index) || 0) + 1}"` : '';
  return `<${tag} class="al-card hall-${card.owner}${selected ? ' is-selected' : ''}${hand ? ' is-hand' : ' is-board'}" data-card-uid="${esc(card.uid)}"${extra}${zi} aria-label="${esc(card.name)}${card.move?.name ? ', ' + esc(card.move.name) : ''}">
    ${polaroidFace(card, opts)}
  </${tag}>`;
}

function findCard(uid) {
  if (!ui?.match || !uid) return null;
  const match = ui.match;
  const fromHand = match.playerHand.find(c => c.uid === uid || c.id === uid);
  if (fromHand) return fromHand;
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const card = cardAt(match, row, col);
      if (card && (card.uid === uid || card.id === uid)) return card;
    }
  }
  return match.rivalHand.find(c => c.uid === uid) || null;
}

function selectedCard(match) {
  if (!ui.selected) return null;
  return match.playerHand.find(c => c.id === ui.selected) || null;
}

function inspectCard() {
  if (!ui?.inspect) return null;
  return findCard(ui.inspect.uid) || ui.inspect;
}

function clearInspect() {
  if (!ui) return;
  ui.selected = null;
  ui.inspect = null;
  ui.inspectKind = null;
  ui.preview = null;
}

function inspectMoveHTML(card) {
  if (!card?.move?.name) return '';
  return `<p class="al-inspect-move"><b>${esc(card.move.name)}</b>${card.move.text ? ` — ${esc(card.move.text)}` : ''}</p>`;
}

function inspectHTML() {
  const card = inspectCard();
  if (!card) return '';
  const stats = shownStats(card);
  const rarity = String(card.rarity || 'common');
  const hint = ui.inspectKind === 'hand'
    ? 'Tap again to put it back.'
    : 'Tap again, or tap the cloth, to close.';
  const statBits = EDGE.map(e =>
    `<span class="al-inspect-stat" data-stat="${e.key}"><span class="al-inspect-ico">${STAT_ICONS[e.key]}</span><b>${esc(STAT_LABELS[e.key])}</b><i>${stats[e.key]}</i></span>`
  ).join('');
  return `<aside class="al-inspect" id="alInspect" data-inspect-close="1" role="dialog" aria-label="Card inspection">
    <span class="wh-tape" aria-hidden="true"></span>
    <span class="al-inspect-art">
      <span class="al-window">${portraitHTML(card, { eager: true, zoom: false })}</span>
    </span>
    <div class="al-inspect-copy">
      <p class="al-inspect-rarity">${esc(rarity.toUpperCase())}</p>
      <b class="al-inspect-name">${esc(card.person || card.name)}</b>
      <div class="al-inspect-stats">${statBits}</div>
      ${inspectMoveHTML(card)}
      <p class="al-inspect-hint">${esc(hint)}</p>
    </div>
  </aside>`;
}

function turnPrompt(match) {
  if (ui?.diceOpen) return 'The winner of the dice chooses who goes first.';
  if (match.phase === 'done') return resultLabel(match.winner);
  if (match.phase === 'target') return match.flash || targetPrompt(cardAt(match, match.pending.row, match.pending.col));
  if (ui.busy) return ui.flash || 'They are laying a Polaroid.';
  if (match.turn === 'rival') return `${rivalLabel()} takes this turn.`;
  if (!ui.selected) return 'Your turn — place a card. Pick a card, then an empty square.';
  return 'Pick a square to place your card, or tap the same card again to put it back.';
}

function feedHTML(match) {
  let lines = (match.log || []).filter(l => l && l.text);
  if (ui?.diceOpen) lines = lines.filter(l => !/ROLLED/.test(l.text));
  lines = lines.slice(-6);
  if (!lines.length) lines.push({ text: 'The altar is chalked. Capture the four centre squares.' });
  return `<ol class="al-feed">${lines.map(l => `<li>${esc(l.text)}</li>`).join('')}</ol>`;
}

function playSlipHTML(match) {
  return `<aside class="al-play-slip" aria-live="polite" aria-label="Latest play">
    <span class="wh-tape" aria-hidden="true"></span>
    <p class="al-play-kicker">LATEST PLAY</p>
    <p class="al-play-text">${esc(playReadout(match))}</p>
  </aside>`;
}

function diceRolls(match) {
  const roll = match?.firstRoll;
  if (!roll) return [];
  if (Array.isArray(roll.rolls) && roll.rolls.length) return roll.rolls;
  return [{ player: roll.player, ai: roll.ai, tied: false }];
}

function diceOverlayHTML(match) {
  if (!ui?.diceOpen || !match?.firstRoll) return '';
  const ready = !!ui.diceReady;
  const settled = !!ui.diceSettled;
  const face = ui.diceFace || { player: 1, ai: 2 };
  const tied = settled && face.player === face.ai;
  const winner = face.player > face.ai ? 'player' : 'ai';
  const line = ready
    ? (settled && tied ? `TIE (${face.player}–${face.ai}) — ROLL AGAIN` : '')
    : (settled ? (tied ? `TIE (${face.player}–${face.ai}) — ROLL AGAIN` : diceSlipLine(face, winner)) : '');
  const hint = ready
    ? (settled && tied ? 'Click ROLL AGAIN to re-roll.' : 'Click ROLL DICE.')
    : (settled
      ? (tied ? 'Click ROLL AGAIN to re-roll.' : (ui.diceChoose ? 'Choose who takes the opening lay.' : 'Click BEGIN MATCH when you are ready.'))
      : 'The dice are tumbling across the baize.');
  const showRoll = ready && !(settled && tied);
  const showAgain = ready && settled && tied;
  return `<div class="al-dice${ready ? ' is-ready' : ''}${ui.diceRolling ? ' is-tumbling' : ''}" id="alDice" role="dialog" aria-label="Opening dice roll">
    <canvas class="al-dice-canvas" id="alDiceCanvas" aria-hidden="true"></canvas>
    <div class="al-dice-stack">
      <p class="al-dice-slip"${line ? '' : ' hidden'}>${esc(line)}</p>
      <button type="button" class="al-roll-btn" id="alRollDice"${showRoll ? '' : ' hidden'}>ROLL DICE</button>
      <button type="button" class="al-roll-btn" id="alRollAgain"${showAgain ? '' : ' hidden'}>ROLL AGAIN</button>
      <div class="al-dice-choice"${ui.diceChoose ? '' : ' hidden'}>
        <button type="button" class="al-roll-btn al-choice-btn" id="alGoFirst">GO FIRST</button>
        <button type="button" class="al-roll-btn al-choice-btn" id="alGoSecond">GO SECOND</button>
      </div>
      <button type="button" class="al-roll-btn" id="alBeginMatch"${ui.diceBegin ? '' : ' hidden'}>BEGIN MATCH</button>
      <p class="al-dice-result" hidden>${esc(line)}</p>
      <p class="al-dice-hint">${esc(hint)}</p>
    </div>
  </div>`;
}

function leftSlipHTML(match, score) {
  const shownTurn = match.phase === 'done' ? TURNS_EACH : Math.max(1, match.turnsTaken.player + (match.turn === 'player' ? 1 : 0));
  const skip = match.phase === 'target'
    ? `<button type="button" id="alSkip" class="al-skip">Skip Move</button>`
    : `<button type="button" id="alSkip" class="al-skip is-wait" disabled>Skip Move</button>`;
  return `<aside class="wh-corner-slip is-left al-slip" aria-label="Altar slip">
    <span class="wh-tape wh-tape-tl" aria-hidden="true"></span>
    <span class="wh-tape wh-tape-br" aria-hidden="true"></span>
    <p class="wh-round-kicker">TURN ${shownTurn} OF ${TURNS_EACH}</p>
    <div class="al-control">
      <p class="wh-slip-kicker">ALTAR CONTROL</p>
      <p class="al-control-n">${esc(playerCultTag())} ${score.control.player} – THEM ${score.control.rival}</p>
      <p class="al-control-p">Pressure ${score.total.player} – ${score.total.rival}</p>
    </div>
    <p class="al-turn-note">${esc(ui.prompt || turnPrompt(match))}</p>
    <p class="al-flash" id="alFlash">${esc(playReadout(match))}</p>
    ${skip}
  </aside>`;
}

const TRAY_ICONS = STAT_ICONS;

const TRAY_SLOTS = [
  { stat: 'devotion', label: 'Devotion' },
  { stat: 'charm', label: 'Charm' },
  { stat: 'menace', label: 'Menace' },
  { stat: 'occult', label: 'Occult' },
];

function trayHTML(match, score, owner) {
  const title = owner === 'player' ? playerCultTag() : (ui.rival?.name || 'RIVAL');
  const slots = TRAY_SLOTS.map((slot, i) => {
    const sq = score.squares.find(s => s.stat === slot.stat);
    const shown = trayShown(sq, owner);
    const youLead = shown.leading === 'player';
    const themLead = shown.leading === 'rival';
    const cls = ['al-tray-slot', shown.tied ? 'is-tied' : '', youLead || themLead ? 'is-held' : ''].filter(Boolean).join(' ');
    const scoreLabel = `You ${shown.you}, Them ${shown.them}`;
    return `<div class="${cls}" data-tray-slot="${i}" data-stat="${slot.stat}" title="${esc(trayTooltip(sq))}" aria-label="${esc(slot.label)}: ${esc(scoreLabel)}">
      <span class="al-tray-ico">${TRAY_ICONS[slot.stat]}</span>
      <span class="al-tray-lab">${esc(slot.label)}</span>
      <span class="al-tray-both">
        <b class="al-tray-side is-you${youLead ? ' is-lead' : ''}" aria-label="You ${shown.you}">${shown.you}</b>
        <b class="al-tray-side is-them${themLead ? ' is-lead' : ''}" aria-label="Them ${shown.them}">${shown.them}</b>
      </span>
    </div>`;
  }).join('');
  return `<div class="al-tray-block is-${owner}">
    <p class="al-tray-slip">${esc(title)}</p>
    <div class="al-tray" aria-label="${esc(title)} score tray">${slots}</div>
  </div>`;
}

function handCardsHTML(match) {
  return match.playerHand.map((c, i) => cardFace(c, { hand: true, selected: ui.selected === c.id, index: i })).join('');
}

function handCountLabel(n) {
  return n === 1 ? '1 card' : `${n} cards`;
}

function handHTML(match) {
  const n = match.playerHand.length;
  return `<div class="al-hand-col is-you" aria-label="Your hand">
    <p class="wh-hand-label">Your hand · ${handCountLabel(n)}</p>
    <div class="al-hand" style="--n:${Math.max(n, 1)}">${handCardsHTML(match)}</div>
  </div>`;
}

function rivalBackHTML(index) {
  return `<div class="al-card-back" style="--i:${index};z-index:${index + 1}" aria-hidden="true">
    <span class="al-back-frame"></span>
  </div>`;
}

function rivalFaceHTML(card, index) {
  return `<div class="al-card hall-rival is-hand is-revealed" data-card-uid="${esc(card.uid)}" style="--i:${index};z-index:${index + 1}" aria-label="${esc(card.name)}${card.move?.name ? ', ' + esc(card.move.name) : ''}">
    ${polaroidFace(card)}
  </div>`;
}

function rivalHandHTML(match) {
  const revealed = new Set(match.revealed?.rival || []);
  const n = match.rivalHand.length;
  const cards = match.rivalHand.map((c, i) => revealed.has(c.uid) ? rivalFaceHTML(c, i) : rivalBackHTML(i)).join('');
  return `<div class="al-hand-col is-them" aria-label="Rival hand">
    <p class="al-count-slip">${esc(handCountLabel(n))}</p>
    <div class="al-hand is-rival" style="--n:${Math.max(n, 1)}">${cards}</div>
  </div>`;
}

function rightSlipHTML(match) {
  return `<aside class="wh-corner-slip is-right al-slip" aria-label="Rival slip">
    <span class="wh-tape wh-tape-tr" aria-hidden="true"></span>
    <span class="wh-tape wh-tape-bl" aria-hidden="true"></span>
    <p class="wh-slip-kicker">LIVE MOVE FEED</p>
    ${feedHTML(match)}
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
  const source = match.phase === 'target' && match.pending && match.pending.row === row && match.pending.col === col;
  const dimmed = match.phase === 'target' && card && !targetable && !source;
  const own = sq ? (sq.owner === 'player' ? ' is-yours' : sq.owner === 'rival' ? ' is-theirs' : ' is-tied') : '';
  const cls = [
    'al-sq',
    altar ? `is-altar is-${altar.stat}` : '',
    own,
    legal ? 'is-legal' : '',
    preview ? 'is-hover' : '',
    fed ? 'is-fed' : '',
    targetable ? 'is-target' : '',
    source ? 'is-source' : '',
    dimmed ? 'is-dimmed' : '',
    card ? `hall-${card.owner} is-filled` : 'is-empty',
  ].filter(Boolean).join(' ');
  const stamp = sq && empty
    ? `<span class="al-altar-lab">${esc(altar.label)}</span>`
    : '';
  const tag = altar
    ? `<span class="al-altar-tag" data-stat="${esc(altar.stat)}" aria-hidden="true">${STAT_ICONS[altar.stat]}</span>`
    : '';
  const badge = preview
    ? `<span class="al-preview">${preview.feeds.map(f => `+${f.amount} ${esc(f.label)}`).join(' · ')}</span>`
    : (fed && ui.preview ? `<span class="al-preview is-fed">${ui.preview.feeds.filter(f => f.row === row && f.col === col).map(f => `+${f.amount} ${esc(f.label)}`).join(' · ')}</span>` : '');
  const clickable = empty || targetable || !!card;
  return `<button type="button" class="${cls}" data-sq="${row},${col}" data-row="${row}" data-col="${col}"${altar ? ` data-stat="${esc(altar.stat)}"` : ''} ${clickable ? '' : 'disabled'}>
    ${stamp}
    ${tag}
    ${card ? cardFace(card) : ''}
    ${badge}
  </button>`;
}

function isTargetSquare(match, row, col) {
  if (match.phase !== 'target' || !match.pending) return false;
  const t = match.pending.targets || [];
  if (PAIR_MOVES.has(match.pending.moveId)) {
    if (ui.threadPick) {
      if (ui.threadPick.row === row && ui.threadPick.col === col) return true;
      return t.some(p =>
        (p.a.row === ui.threadPick.row && p.a.col === ui.threadPick.col && p.b.row === row && p.b.col === col) ||
        (p.b.row === ui.threadPick.row && p.b.col === ui.threadPick.col && p.a.row === row && p.a.col === col)
      );
    }
    return t.some(p => (p.a.row === row && p.a.col === col) || (p.b.row === row && p.b.col === col));
  }
  return t.some(p => p.row === row && p.col === col);
}

function targetCallout(match) {
  const card = match.pending ? cardAt(match, match.pending.row, match.pending.col) : null;
  const name = String(card?.move?.name || 'Special').toUpperCase();
  if (PAIR_MOVES.has(match.pending?.moveId) && ui.threadPick) return `${name} — CLICK THE SECOND CARD`;
  return `${name} — CLICK A HIGHLIGHTED CARD`;
}

function targetBannerHTML(match) {
  if (match.phase !== 'target') return '';
  return `<div class="al-target-banner" role="status" aria-live="assertive">
    <span class="wh-tape" aria-hidden="true"></span>
    <p>${esc(targetCallout(match))}</p>
    <button type="button" id="alSkipBanner" class="al-skip">SKIP</button>
  </div>`;
}

function boardHTML(match, score) {
  const cells = [];
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) cells.push(squareHTML(match, row, col, score));
  }
  return `<div class="al-board${match.phase === 'target' ? ' is-targeting' : ''}" aria-label="4 by 4 altar board">${cells.join('')}</div>`;
}

function revealHTML() {
  const reveal = ui?.reveal;
  if (!reveal?.card) return '';
  const card = reveal.card;
  const stats = shownStats(card);
  const owns = ownsWeapon(ctx?.S?.cult, ALTAR_BURN_GEAR_ID);
  const canBurn = canBurnEnemyMove(ui.match, card, owns) && !reveal.burned;
  const moveLine = card.move?.name
    ? `<p class="al-reveal-rite${reveal.burned ? ' is-burned' : ''}"><b>${esc(card.move.name)}</b> — ${esc(card.move.text)}</p>`
    : '';
  return `<div class="al-reveal" id="alReveal" role="dialog" aria-modal="true" aria-label="Rival card reveal">
    <div class="al-reveal-back" data-reveal-place="1"></div>
    <div class="al-reveal-stage">
      <div class="al-flip${reveal.flipped ? ' is-flipped' : ''}" data-card-uid="${esc(card.uid)}" data-reveal-place="1">
        <div class="al-flip-inner">
          <div class="al-flip-face is-back"><span class="al-back-frame"></span></div>
          <div class="al-flip-face is-front">
            <div class="al-card hall-rival is-board" data-card-uid="${esc(card.uid)}">
              ${polaroidFace(card)}
            </div>
          </div>
        </div>
      </div>
      <div class="al-reveal-copy">
        <p class="al-reveal-kicker">${esc(String(card.rarity || '').toUpperCase())}</p>
        <b>${esc(card.person || card.name)}</b>
        <span>${esc(card.move?.name || '')}</span>
        <p>Devotion ${stats.devotion} · Charm ${stats.charm} · Menace ${stats.menace} · Occult ${stats.occult}</p>
        ${moveLine}
        <p class="al-reveal-slip">${esc(rivalLabel())} plays</p>
        ${canBurn ? '<button type="button" class="al-burn-btn" id="alBurnMove">STRIKE MATCH — BURN MOVE</button>' : ''}
      </div>
    </div>
  </div>`;
}

function stealChoicesHTML() {
  if (!ui?.stakes || ui.match?.winner !== 'player' || ui.stealDone) return '';
  const want = ui.stealWanted || 0;
  if (!want) return '';
  const picked = new Set(ui.stealPick || []);
  const cards = (ui.rivalFollowers || []).filter(m => siegeEligible(m, 0) && !m.protected);
  return `<div class="al-steal" id="alSteal">
    <p><b>Take ${want === 2 ? 'two followers' : 'one follower'} from ${esc(rivalLabel())}.</b> A 4–0 clean sweep takes two.</p>
    <div class="al-steal-list">${cards.map(m => {
      const move = siegeMoveFor(m);
      const stats = m.stats || {};
      return `<button type="button" class="al-steal-card${picked.has(m.id) ? ' is-picked' : ''}" data-steal="${esc(m.id)}">
        <span class="al-steal-plate">${portraitHTML(m, { zoom: false, eager: true })}</span>
        <span><b>${esc(m.name)}</b><br><span class="tiny">${esc((m.rarity || 'common').toUpperCase())} · D${stats.devotion || 0} C${stats.charm || 0} M${stats.menace || 0} O${stats.occult || 0}</span><br><span class="tiny">${esc(move ? move.name + ' — ' + move.text : 'No Siege special')}</span></span>
      </button>`;
    }).join('') || '<p class="tiny mute">They have nobody left who can change cults.</p>'}</div>
    <div class="wh-summary-acts">
      <button type="button" class="primary" id="alStealGo" ${picked.size ? '' : 'disabled'}>Take ${picked.size || ''} chosen</button>
      <button type="button" id="alStealSkip">Skip — take Cash only</button>
    </div>
  </div>`;
}

function resultHTML(match) {
  if (match.phase !== 'done') return '';
  const score = match.result?.score || scoreAltar(match);
  const stakes = ui?.stakes;
  const cash = ui?.stakesCash;
  const stolen = ui?.stolen || [];
  const cashLine = stakes
    ? (match.winner === 'draw'
      ? 'The altar stayed split. No Cash changed hands.'
      : `${match.winner === 'player' ? 'You' : 'They'} took ${formatCash(cash?.cash || 0)} — the pressure difference of ${cash?.diff ?? siegeCashDiff(score)}.`)
    : 'Practice match. No follower changed cults.';
  const stealLine = stolen.length
    ? `<p>${stolen.map(s => esc(s.name)).join(' and ')} changed cults${stolen.some(s => s.slot === 'pending') ? ', waiting as overflow because the hall was full' : ''}.</p>`
    : (stakes && match.winner === 'player' && ui.stealDone ? '<p>You took Cash only. Nobody changed cults.</p>' : '');
  return `<div class="al-result" id="alResult">
    <span class="wh-tape" aria-hidden="true"></span>
    <span class="wh-stamp-mini">${esc(resultLabel(match.winner)).toUpperCase()}</span>
    <h2>${esc(resultLabel(match.winner))}</h2>
    <p class="al-control-n">${esc(playerCultTag())} ${score.control.player} — THEM ${score.control.rival}</p>
    <p>${esc(match.result?.reason || '')}</p>
    <p class="al-stakes-cash">${esc(cashLine)}</p>
    ${stealLine}
    ${stealChoicesHTML()}
    <div class="wh-summary-acts">
      <button type="button" class="primary" id="alAgain">Play again</button>
      <button type="button" id="alBack2">Back</button>
    </div>
  </div>`;
}

function mobileScoreStripHTML(score) {
  const bits = TRAY_SLOTS.map(slot => {
    const sq = score.squares.find(s => s.stat === slot.stat);
    const you = trayShown(sq, 'player');
    const them = trayShown(sq, 'rival');
    return `<span class="al-mscore" data-stat="${esc(slot.stat)}" title="${esc(trayTooltip(sq))}"><i>${esc(slot.label[0])}</i><b class="${you.lit ? 'is-lit' : ''}">${you.value}</b><em>–</em><b class="${them.lit ? 'is-lit' : ''}">${them.value}</b></span>`;
  }).join('');
  return `<div class="al-mobile-scores" aria-label="Altar scores">${bits}</div>`;
}

function mobileStripHTML(match, score) {
  const shownTurn = match.phase === 'done' ? TURNS_EACH : Math.max(1, match.turnsTaken.player + (match.turn === 'player' ? 1 : 0));
  const skip = match.phase === 'target'
    ? `<button type="button" id="alSkipM" class="al-skip">Skip Move</button>`
    : '';
  const prompt = ui.prompt || turnPrompt(match);
  const play = playReadout(match);
  return `<div class="al-mobile-strip">
    <p class="wh-round-kicker">TURN ${shownTurn}/${TURNS_EACH}</p>
    <div class="al-control">
      <p class="wh-slip-kicker">ALTAR CONTROL</p>
      <p class="al-control-n">${esc(playerCultTag())} ${score.control.player} — THEM ${score.control.rival}</p>
    </div>
    ${mobileScoreStripHTML(score)}
    <p class="al-turn-note">${esc(prompt)}</p>
    ${play && play !== prompt ? `<p class="al-mobile-play">${esc(play)}</p>` : ''}
    ${feedHTML(match)}
    ${skip}
  </div>`;
}

function renderMatch() {
  const match = ui.match;
  const score = scoreAltar(match);
  root().innerHTML = `<div class="wh-shell play al-shell">
    ${topbarHTML()}
    <p class="wh-sr-status" role="status">${esc(ui.prompt || turnPrompt(match))}</p>
    ${mobileStripHTML(match, score)}
    <div class="wh-pub al-pub">
      ${handHTML(match)}
      <div class="al-left-col">
        ${trayHTML(match, score, 'player')}
        ${leftSlipHTML(match, score)}
      </div>
      <section class="wh-baize al-baize${ui.diceOpen ? ' is-dice' : ''}" aria-label="Pub baize">
        <div class="al-board-wrap${ui.diceOpen ? ' is-dice' : ''}">
          ${targetBannerHTML(match)}
          ${boardHTML(match, score)}
          ${playSlipHTML(match)}
        </div>
        ${diceOverlayHTML(match)}
        ${revealHTML()}
        ${resultHTML(match)}
      </section>
      <div class="al-right-col">
        ${trayHTML(match, score, 'rival')}
        ${rightSlipHTML(match)}
      </div>
      ${rivalHandHTML(match)}
    </div>
    <div class="al-mobile-hand">
      <p class="wh-hand-label">Your hand · ${handCountLabel(match.playerHand.length)}</p>
      <div class="al-hand">${handCardsHTML(match)}</div>
    </div>
    ${inspectHTML()}
  </div>`;
}

function ensureLayers() {
  if (!popEl) {
    popEl = document.createElement('div');
    popEl.className = 'al-pop';
    popEl.hidden = true;
    popEl.setAttribute('role', 'tooltip');
    document.body.appendChild(popEl);
  }
  if (!zoomEl) {
    zoomEl = document.createElement('div');
    zoomEl.className = 'al-zoom';
    zoomEl.hidden = true;
    zoomEl.setAttribute('role', 'dialog');
    zoomEl.setAttribute('aria-modal', 'true');
    zoomEl.setAttribute('aria-label', 'Enlarged Polaroid');
    document.body.appendChild(zoomEl);
  }
  if (!rulesEl) {
    rulesEl = document.createElement('div');
    rulesEl.className = 'al-rules';
    rulesEl.hidden = true;
    rulesEl.setAttribute('role', 'dialog');
    rulesEl.setAttribute('aria-modal', 'true');
    rulesEl.setAttribute('aria-labelledby', 'alRulesTitle');
    document.body.appendChild(rulesEl);
  }
}

function rulesLegendHTML() {
  return `<ul class="al-rules-legend">${STAT_KEYS.map(key =>
    `<li data-stat="${esc(key)}"><span class="al-rules-ico" aria-hidden="true">${STAT_ICONS[key]}</span><b>${esc(STAT_LABELS[key])}</b></li>`
  ).join('')}</ul>`;
}

function rulesHTML() {
  return `<div class="al-rules-back" data-rules-close="1"></div>
    <article class="al-rules-sheet" id="alRulesModal">
      <span class="wh-tape wh-tape-tl" aria-hidden="true"></span>
      <span class="wh-tape wh-tape-tr" aria-hidden="true"></span>
      <span class="al-rules-staple al-rules-staple-l" aria-hidden="true"></span>
      <span class="al-rules-staple al-rules-staple-r" aria-hidden="true"></span>
      <header class="al-rules-head">
        <p class="al-rules-kicker">West Yorkshire pub pamphlet</p>
        <h2 id="alRulesTitle">RULES</h2>
        <button type="button" class="al-rules-close" id="alRulesClose" data-rules-close="1">CLOSE</button>
      </header>
      <div class="al-rules-body">
        <section>
          <h3>Aim of the game</h3>
          <p>Hold more of the 4 centre Altar squares (<b>Devotion</b>, <b>Charm</b>, <b>Menace</b>, <b>Occult</b>) than your rival after 8 turns each (16 cards placed). Ties go to whoever has the higher total pressure across all 4 squares.</p>
        </section>
        <section>
          <h3>The 4 symbols</h3>
          ${rulesLegendHTML()}
        </section>
        <section>
          <h3>How pressure works</h3>
          <p>Each centre square counts its matching stat from:</p>
          <ul>
            <li>the card placed directly on that centre square (<b>counts double</b>),</li>
            <li>any card touching it straight up, down, left, or right, and</li>
            <li>its matching outer corner square (top-left feeds Devotion, top-right feeds Charm, bottom-left feeds Menace, bottom-right feeds Occult).</li>
          </ul>
          <p>Whoever has the higher total holds that square — their score lights up in their 4×1 oak tray while the other player shows <b>0</b>.</p>
        </section>
        <section>
          <h3>Special moves</h3>
          <p>Uncommon, Rare, Epic, Legendary and Mythic cards may carry a special move that fires when you lay them down. Common cards have no special move. Hover any card to read it before you play. If a special needs a target, valid cards glow gold — click one (or press <b>SKIP</b>).</p>
        </section>
        <section>
          <h3>Hands &amp; first turn</h3>
          <p>Pub dice decide the opening. The winner chooses who goes first. All 10 of your cards are in your left-hand stack (aged cream); your rival's cards are slate-blue.</p>
        </section>
      </div>
      <footer class="al-rules-foot">
        <button type="button" class="al-rules-gotit" id="alRulesGotIt" data-rules-close="1">GOT IT</button>
      </footer>
    </article>`;
}

function syncRulesButton() {
  const btn = root()?.querySelector('#alRules');
  if (btn) btn.setAttribute('aria-expanded', rulesAreOpen() ? 'true' : 'false');
}

function openRules() {
  ensureLayers();
  hidePop();
  closeZoom();
  rulesReturnFocus = document.activeElement;
  rulesEl.innerHTML = rulesHTML();
  rulesEl.hidden = false;
  syncRulesButton();
  rulesEl.querySelector('#alRulesGotIt')?.focus({ preventScroll: true });
}

function closeRules() {
  if (!rulesEl || rulesEl.hidden) {
    syncRulesButton();
    return;
  }
  rulesEl.hidden = true;
  rulesEl.innerHTML = '';
  syncRulesButton();
  const back = rulesReturnFocus && document.contains(rulesReturnFocus) ? rulesReturnFocus : root()?.querySelector('#alRules');
  rulesReturnFocus = null;
  back?.focus?.({ preventScroll: true });
}

function popHTML(card) {
  const stats = shownStats(card);
  return `<div class="al-pop-card">
    <span class="al-window">${portraitHTML(card, { eager: true, zoom: false })}</span>
    <div class="al-pop-copy">
      <b>${esc(card.person || card.name)}</b>
      <span class="tiny">${esc(card.move?.name || '')}</span>
      <p class="al-pop-stats">Devotion ${stats.devotion} · Charm ${stats.charm} · Menace ${stats.menace} · Occult ${stats.occult}</p>
      ${card.move?.name ? `<p class="al-pop-move"><b>${esc(card.move.name)}</b> — ${esc(card.move.text)}</p>` : ''}
    </div>
  </div>`;
}

function placePop(anchor) {
  if (!popEl || !anchor) return;
  const r = anchor.getBoundingClientRect();
  const board = document.querySelector('.al-board-wrap')?.getBoundingClientRect();
  const fromYou = !!anchor.closest('.al-hand-col.is-you');
  const fromThem = !!anchor.closest('.al-hand-col.is-them');
  if (fromYou && board) {
    popEl.style.width = `${Math.max(188, Math.min(280, Math.round(board.left - r.right - 16)))}px`;
  } else if (fromThem && board) {
    popEl.style.width = `${Math.max(188, Math.min(280, Math.round(r.left - board.right - 16)))}px`;
  } else {
    popEl.style.width = '';
  }
  const pw = popEl.offsetWidth || 280;
  const ph = popEl.offsetHeight || 180;
  const preferLeft = fromThem || r.left > window.innerWidth * 0.55;
  let left = preferLeft ? r.left - pw - 10 : r.right + 10;
  let top = r.top;
  if (fromYou && board) left = Math.min(r.right + 8, board.left - pw - 8);
  if (fromThem && board) left = Math.max(r.left - pw - 8, board.right + 8);
  if (left + pw > window.innerWidth - 8) left = r.left - pw - 10;
  if (left < 8) left = Math.min(window.innerWidth - pw - 8, r.right + 10);
  if (left < 8) left = 8;
  if (top + ph > window.innerHeight - 8) top = window.innerHeight - ph - 8;
  if (top < 8) top = 8;
  popEl.style.left = `${Math.round(left)}px`;
  popEl.style.top = `${Math.round(top)}px`;
}

function coarsePointer() {
  return typeof matchMedia === 'function' && (matchMedia('(pointer: coarse)').matches || matchMedia('(max-width: 899px)').matches);
}

function showPop(card, anchor) {
  if (!card || ui?.zoomUid || ui?.inspect || rulesAreOpen() || coarsePointer()) return;
  ensureLayers();
  popEl.innerHTML = popHTML(card);
  popEl.hidden = false;
  placePop(anchor);
  playPolaroidClip(popEl);
}

function showTrayPop(square, anchor) {
  if (!square || ui?.zoomUid || rulesAreOpen()) return;
  ensureLayers();
  const lines = trayTooltip(square).split('\n').map(line => `<p>${esc(line)}</p>`).join('');
  popEl.innerHTML = `<div class="al-pop-tray">${lines}</div>`;
  popEl.hidden = false;
  placePop(anchor);
}

function clipAllowed() {
  if (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  try { return movingPolaroidsOn(); } catch { return true; }
}

function stopPolaroidClip(scope) {
  const vid = scope?.querySelector?.('video.al-clip');
  if (!vid) return;
  vid.pause();
  vid.removeAttribute('src');
  vid.load();
  vid.remove();
}

function mobileClipSurface() {
  return typeof matchMedia === 'function' && (matchMedia('(pointer: coarse)').matches || matchMedia('(max-width: 899px)').matches);
}

function clipAllowedOn(scope) {
  if (!clipAllowed()) return false;
  if (!mobileClipSurface()) return true;
  if (scope?.closest?.('.al-mobile-hand, .al-hand-col')) return false;
  return true;
}

async function playPolaroidClip(scope) {
  if (!scope || !clipAllowedOn(scope)) return;
  const windowEl = scope.querySelector('.al-window');
  const img = windowEl?.querySelector('img');
  const clip = clipFor(img?.getAttribute('src') || '');
  if (!windowEl || !img || !clip) return;
  if (windowEl.querySelector('video.al-clip')) return;
  let src;
  try { src = await resolveClipSrc(clip); } catch { return; }
  if (!src || !scope.isConnected || !clipAllowedOn(scope)) return;
  if (windowEl.querySelector('video.al-clip')) return;
  const vid = document.createElement('video');
  vid.className = 'al-clip';
  vid.muted = true;
  vid.defaultMuted = true;
  vid.loop = true;
  vid.playsInline = true;
  vid.autoplay = true;
  vid.setAttribute('muted', '');
  vid.setAttribute('playsinline', '');
  vid.setAttribute('loop', '');
  vid.setAttribute('autoplay', '');
  vid.setAttribute('aria-hidden', 'true');
  vid.onplaying = () => { vid.classList.add('on'); };
  vid.onerror = () => { stopPolaroidClip(scope); };
  vid.src = src;
  img.after(vid);
  vid.play().catch(() => {});
}

function playAllClips() {
  if (!ui) return;
  if (mobileClipSurface()) {
    root()?.querySelectorAll('.al-mobile-hand video.al-clip, .al-hand-col video.al-clip').forEach(vid => {
      vid.pause();
      vid.removeAttribute('src');
      vid.load();
      vid.remove();
    });
  }
  root()?.querySelectorAll('[data-card-uid]').forEach(playPolaroidClip);
  zoomEl?.querySelectorAll('[data-card-uid]').forEach(playPolaroidClip);
  root()?.querySelectorAll('.al-reveal [data-card-uid]').forEach(playPolaroidClip);
  root()?.querySelectorAll('.al-inspect').forEach(playPolaroidClip);
  if (popEl && !popEl.hidden) playPolaroidClip(popEl);
}

function hidePop() {
  if (popEl) popEl.hidden = true;
}

function zoomHTML(card) {
  const stats = shownStats(card);
  return `<div class="al-zoom-back" data-zoom-close="1"></div>
    <div class="al-zoom-panel">
      ${cardFace(card)}
      <div class="al-zoom-copy">
        <b>${esc(card.person || card.name)}</b>
        <span>${esc(card.move?.name || '')}</span>
        <p>Devotion ${stats.devotion} · Charm ${stats.charm} · Menace ${stats.menace} · Occult ${stats.occult}</p>
        ${card.move?.name ? `<p class="al-zoom-move"><b>${esc(card.move.name)}</b></p><p>${esc(card.move.text || '')}</p>` : ''}
        <p class="tiny">Click anywhere or press Esc to close.</p>
      </div>
    </div>`;
}

function openZoom(card) {
  if (!card) return;
  ensureLayers();
  hidePop();
  ui.zoomUid = card.uid;
  zoomEl.innerHTML = zoomHTML(card);
  zoomEl.hidden = false;
  ui.clipUid = card.uid;
  playAllClips();
}

function closeZoom() {
  if (!zoomEl) return;
  zoomEl.hidden = true;
  zoomEl.innerHTML = '';
  if (ui) ui.zoomUid = null;
}

function paint() {
  if (!ui) return;
  hidePop();
  renderMatch();
  root()?.querySelectorAll('.al-feed').forEach(feed => { feed.scrollTop = feed.scrollHeight; });
  syncBoardMusic();
  syncMusicToggles(root());
  syncThemeToggles(root());
  syncUvClass();
  syncRulesButton();
  if (ui.diceOpen) mountDiceStage();
  else {
    destroyDiceStage(diceStage);
    diceStage = null;
    stopDiceRollAudio();
  }
  if (ui.zoomUid) {
    const card = findCard(ui.zoomUid);
    if (card) openZoom(card);
    else closeZoom();
  }
  playAllClips();
}

function closeAltar() {
  clearDiceTimer();
  destroyDiceStage(diceStage);
  diceStage = null;
  ui = null;
  hidePop();
  closeZoom();
  closeRules();
  stopDiceRollAudio();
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

async function settleOpening(firstSide) {
  if (!ui?.match) return;
  const chosen = chooseOpening(ui.match, firstSide || ui.diceAiChoice || (ui.match.firstRoll?.winner === 'ai' ? 'rival' : 'player'));
  if (!chosen.ok) return;
  ui.match = chosen.match;
  ui.diceOpen = false;
  ui.diceChoose = false;
  ui.diceBegin = false;
  ui.busy = false;
  ui.flash = firstRollLine(ui.match.firstRoll, rivalLabel(), playerCultName());
  ui.prompt = ui.match.turn === 'rival'
    ? `${rivalLabel()} lays first.`
    : 'You lay first. Pick a card, then an empty square.';
  paint();
  if (ui.match.turn === 'rival' && ui.match.phase !== 'done') await runAi();
}

function armDice() {
  clearDiceTimer();
  if (!ui) return;
  ui.diceOpen = true;
  ui.busy = true;
  ui.diceReady = true;
  ui.diceRolling = false;
  ui.diceSettled = false;
  ui.diceSkip = false;
  ui.diceRollIndex = 0;
  ui.diceFace = { player: 1, ai: 2 };
  ui.diceChoose = false;
  ui.diceBegin = false;
  ui.diceAiChoice = null;
}

function unlockDiceAudio() {
  armAltarAudio();
}

async function beginDiceRoll() {
  if (!ui?.diceOpen || ui.diceRolling || !ui.diceReady) return;
  ui.diceReady = false;
  ui.diceSkip = false;
  startDiceSequence();
}

async function dismissDice() {
  if (!ui?.diceOpen) return;
  if (ui.diceReady || ui.diceChoose || ui.diceBegin) return;
  if (!ui.diceSettled) {
    ui.diceSkip = true;
    if (diceStage && ui.diceFace) settleStage(diceStage, ui.diceFace);
  }
}

function playerDay() {
  return typeof ctx?.now === 'function' ? worldDay(ctx.now()) : 0;
}

function playerFollowers() {
  const uid = ctx?.S?.uid;
  const day = playerDay();
  return (ctx?.S?.members || []).filter(m => (!uid || m.owner === uid) && siegeEligible(m, day));
}

async function rivalFollowersOf(rivalUid) {
  if (!rivalUid || !ctx?.S?.db) return [];
  try {
    return (await membersOf(ctx.S.db, rivalUid)).filter(m => siegeEligible(m, playerDay()));
  } catch {
    return [];
  }
}

function siegeDecks(playerMembers, rivalMembers, seed) {
  return {
    playerDeck: buildSiegeDeck(playerMembers, { day: playerDay(), pad: false, seed: seed + ':you' }),
    rivalDeck: buildSiegeDeck(rivalMembers, { day: playerDay(), pad: true, seed: seed + ':them' }),
  };
}

function canLaunchSiege() {
  const n = playerFollowers().length;
  if (n >= SIEGE_MIN_FOLLOWERS) return true;
  ctx?.toast?.(SIEGE_WEAK_MSG);
  return false;
}

async function settleStakesIfDone() {
  if (!ui?.stakes || !ui.match || ui.match.phase !== 'done' || ui.stakesSettled) return;
  ui.stakesSettled = true;
  const score = ui.match.result?.score || scoreAltar(ui.match);
  ui.stealWanted = siegeStealWanted(score, ui.match.winner);
  if (ctx?.S?.db && ctx?.S?.uid && ui.rival?.uid) {
    const res = await settleSiegeCash(ctx.S.db, ctx.S.uid, ui.rival.uid, ui.match.winner, score, typeof ctx.now === 'function' ? ctx.now() : Date.now());
    ui.stakesCash = res.ok ? res : { cash: 0, diff: siegeCashDiff(score) };
    if (ctx.S.cult && res.ok) {
      const cult = await getCult(ctx.S.db, ctx.S.uid);
      if (cult) ctx.S.cult = cult;
    }
  } else {
    ui.stakesCash = { cash: 0, diff: siegeCashDiff(score) };
  }
  if (ui.match.winner !== 'player') ui.stealDone = true;
}

async function openAltar(rivalUid, opts = {}) {
  if (!canLaunchSiege()) return;
  clearDiceTimer();
  const rival = pickRival(typeof rivalUid === 'object' ? rivalUid?.rivalUid : rivalUid);
  const stakes = !!(opts && opts.stakes);
  const playerMembers = playerFollowers();
  const rivalMembers = await rivalFollowersOf(rival.uid);
  ui = {
    seed: String(Date.now()),
    rival,
    match: null,
    stakes,
    stakesSettled: false,
    stakesCash: null,
    stealWanted: 0,
    stealPick: [],
    stealDone: false,
    stolen: [],
    playerMembers,
    rivalFollowers: rivalMembers,
    selected: null,
    inspect: null,
    inspectKind: null,
    preview: null,
    prompt: '',
    flash: '',
    busy: false,
    threadPick: null,
    phase: 'play',
    zoomUid: null,
    clipUid: null,
    reveal: null,
    revealWait: null,
    diceOpen: false,
    diceReady: false,
    diceRolling: false,
    diceSettled: false,
    diceSkip: false,
    diceRollIndex: 0,
    diceFace: null,
    diceChoose: false,
    diceBegin: false,
    diceAiChoice: null,
  };
  const el = root();
  el.hidden = false;
  el.classList.add('on');
  el.setAttribute('aria-label', ALTAR_TITLE);
  const decks = siegeDecks(ui.playerMembers, ui.rivalFollowers, ui.seed);
  ui.match = createMatch({ seed: ui.seed, rivalName: rivalLabel(), playerDeck: decks.playerDeck, rivalDeck: decks.rivalDeck });
  ui.flash = 'The winner of the dice chooses who goes first.';
  ui.prompt = 'The winner of the dice chooses who goes first.';
  ensureLayers();
  armAltarAudio();
  armDice();
  paint();
}

async function startNew() {
  if (!ui) return;
  if (!canLaunchSiege()) return;
  clearDiceTimer();
  ui.seed = String(Date.now());
  ui.stakesSettled = false;
  ui.stakesCash = null;
  ui.stealWanted = 0;
  ui.stealPick = [];
  ui.stealDone = false;
  ui.stolen = [];
  ui.playerMembers = playerFollowers();
  ui.rivalFollowers = await rivalFollowersOf(ui.rival?.uid);
  const decks = siegeDecks(ui.playerMembers, ui.rivalFollowers, ui.seed);
  ui.match = createMatch({ seed: ui.seed, rivalName: rivalLabel(), playerDeck: decks.playerDeck, rivalDeck: decks.rivalDeck });
  ui.selected = null;
  ui.inspect = null;
  ui.inspectKind = null;
  ui.preview = null;
  ui.flash = 'The winner of the dice chooses who goes first.';
  ui.prompt = 'The winner of the dice chooses who goes first.';
  ui.busy = false;
  ui.threadPick = null;
  ui.zoomUid = null;
  ui.clipUid = null;
  ui.reveal = null;
  if (ui.revealWait) finishReveal(false);
  closeZoom();
  closeRules();
  hidePop();
  stopDiceRollAudio();
  armAltarAudio();
  armDice();
  paint();
}

async function consumeAltarBurnGear() {
  const cult = ctx?.S?.cult;
  if (!ownsWeapon(cult, ALTAR_BURN_GEAR_ID)) return false;
  if (ctx?.S?.db && ctx?.S?.uid) {
    const spent = await consumeHallWeapon(ctx.S.db, ctx.S.uid, ALTAR_BURN_GEAR_ID, typeof ctx.now === 'function' ? ctx.now() : Date.now());
    if (!spent.ok) {
      ctx.toast?.(spent.msg || 'The last match would not catch.');
      return false;
    }
  }
  if (cult) cult.weapons = (cult.weapons || []).filter(id => id !== ALTAR_BURN_GEAR_ID);
  return true;
}

function waitReveal() {
  return new Promise(resolve => {
    ui.revealWait = resolve;
  });
}

function finishReveal(burned) {
  if (!ui?.revealWait) return;
  const resolve = ui.revealWait;
  ui.revealWait = null;
  resolve(!!burned);
}

async function runAi() {
  if (!ui?.match || ui.busy || ui.diceOpen) return;
  if (ui.match.phase === 'done' || ui.match.turn !== 'rival') return;
  ui.busy = true;
  ui.prompt = `${ui.rival?.name || 'They'} study the cloth.`;
  paint();
  if (!reduced()) await sleep(480);
  if (!ui?.match) return;
  const pick = chooseAiMove(ui.match, 'rival');
  if (!pick) {
    ui.busy = false;
    paint();
    return;
  }
  const card = ui.match.rivalHand.find(c => c.id === pick.cardId || c.uid === pick.cardId);
  ui.reveal = { pick, card, flipped: false, burned: false };
  ui.prompt = `${rivalLabel()} turned a Polaroid. Tap for ${rivalLabel()}'s play.`;
  paint();
  if (!reduced()) await sleep(40);
  if (ui?.reveal) {
    ui.reveal.flipped = true;
    paint();
  }
  const burned = await waitReveal();
  if (!ui?.match) return;
  const played = applyAiTurn(ui.match, 'rival', { pick, burnMove: !!burned });
  ui.reveal = null;
  if (played.ok) {
    ui.match = played.match;
    ui.flash = ui.match.lastPlay || ui.match.flash;
    ui.prompt = ui.match.phase === 'done' ? resultLabel(ui.match.winner) : 'Your turn — place a card.';
  }
  ui.busy = false;
  if (ui.match?.phase === 'done') await settleStakesIfDone();
  paint();
}

async function afterPlayer(res) {
  if (!res.ok) {
    ui.flash = 'That lay is not allowed.';
    paint();
    return;
  }
  ui.match = res.match;
  ui.flash = ui.match.lastPlay || ui.match.flash;
  ui.preview = null;
  ui.inspect = null;
  ui.inspectKind = null;
  if (res.needsTarget) {
    ui.selected = null;
    ui.prompt = targetPrompt(cardAt(ui.match, ui.match.pending.row, ui.match.pending.col));
    ui.threadPick = null;
    paint();
    return;
  }
  ui.selected = null;
  ui.prompt = ui.match.phase === 'done' ? resultLabel(ui.match.winner) : 'They answer.';
  if (ui.match.phase === 'done') await settleStakesIfDone();
  paint();
  if (ui.match.phase !== 'done') await runAi();
}

async function onSquare(row, col) {
  if (!ui?.match || ui.busy || ui.diceOpen) return;
  const match = ui.match;
  if (match.phase === 'target') {
    if (!isTargetSquare(match, row, col)) return;
    if (PAIR_MOVES.has(match.pending.moveId)) {
      if (!ui.threadPick) {
        ui.threadPick = { row, col };
        ui.prompt = `${cardAt(match, match.pending.row, match.pending.col)?.move?.name || 'Special'}: pick the second card.`;
        paint();
        return;
      }
      if (ui.threadPick.row === row && ui.threadPick.col === col) return;
      const target = { a: ui.threadPick, b: { row, col } };
      ui.threadPick = null;
      await afterPlayer(resolveTarget(match, 'player', target));
      return;
    }
    await afterPlayer(resolveTarget(match, 'player', { row, col }));
    return;
  }
  const seated = cardAt(match, row, col);
  if (seated) {
    if (ui.selected) return;
    ui.clipUid = seated.uid;
    if (ui.inspectKind === 'board' && ui.inspect?.uid === seated.uid) {
      ui.inspect = null;
      ui.inspectKind = null;
    } else {
      ui.inspect = seated;
      ui.inspectKind = 'board';
    }
    paint();
    return;
  }
  if (ui.inspectKind === 'board') {
    ui.inspect = null;
    ui.inspectKind = null;
  }
  if (match.phase !== 'play' || match.turn !== 'player' || !ui.selected) {
    paint();
    return;
  }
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
  if (e.target.closest('#alRules')) { openRules(); return; }
  if (e.target.closest('#alRollDice, #alRollAgain')) {
    playAltarDiceSound();
    unlockDiceAudio();
    await beginDiceRoll();
    return;
  }
  if (e.target.closest('#alGoFirst')) {
    await settleOpening('player');
    return;
  }
  if (e.target.closest('#alGoSecond')) {
    await settleOpening('rival');
    return;
  }
  if (e.target.closest('#alBeginMatch')) {
    await settleOpening(ui.diceAiChoice || 'rival');
    return;
  }
  if (e.target.closest('#alDice')) {
    unlockDiceAudio();
    await dismissDice();
    return;
  }
  if (ui.diceOpen) return;
  if (ui.reveal) {
    if (e.target.closest('#alBurnMove')) {
      e.preventDefault();
      e.stopPropagation();
      const spent = await consumeAltarBurnGear();
      if (!spent) return;
      ui.reveal.burned = true;
      paint();
      if (!reduced()) await sleep(420);
      finishReveal(true);
      return;
    }
    if (e.target.closest('#alReveal, [data-reveal-place]')) {
      e.preventDefault();
      finishReveal(!!ui.reveal.burned);
    }
    return;
  }
  if (e.target.closest('#alBack, #alBack2')) { closeAltar(); return; }
  if (e.target.closest('#alNew, #alAgain')) { await startNew(); return; }
  const stealBtn = e.target.closest('[data-steal]');
  if (stealBtn && ui?.stakes && !ui.stealDone) {
    const id = stealBtn.dataset.steal;
    const pick = ui.stealPick || [];
    const i = pick.indexOf(id);
    if (i >= 0) pick.splice(i, 1);
    else if (pick.length < (ui.stealWanted || 1)) pick.push(id);
    ui.stealPick = pick;
    paint();
    return;
  }
  if (e.target.closest('#alStealSkip') && ui?.stakes) {
    ui.stealDone = true;
    ui.stolen = [];
    paint();
    return;
  }
  if (e.target.closest('#alStealGo') && ui?.stakes && !ui.stealDone) {
    const ids = (ui.stealPick || []).slice(0, ui.stealWanted || 1);
    if (!ids.length) return;
    if (ctx?.S?.db && ctx?.S?.uid && ui.rival?.uid) {
      const res = await stealSiegeFollowers(ctx.S.db, ctx.S.uid, ui.rival.uid, ids, typeof ctx.now === 'function' ? ctx.now() : Date.now());
      ui.stolen = res.stolen || [];
      if (res.ok && ctx.S.db) {
        ctx.S.members = await membersOf(ctx.S.db, ctx.S.uid);
      }
    }
    ui.stealDone = true;
    paint();
    return;
  }
  if (e.target.closest('#alSkip, #alSkipM, #alSkipBanner') && ui.match?.phase === 'target') {
    await afterPlayer(skipMove(ui.match, 'player'));
    return;
  }
  if (e.target.closest('[data-inspect-close]')) {
    if (ui.inspectKind === 'hand') {
      clearInspect();
      ui.prompt = 'Pick a card, then an empty square.';
    } else {
      ui.inspect = null;
      ui.inspectKind = null;
    }
    paint();
    return;
  }
  const handBtn = e.target.closest('[data-hand]');
  if (handBtn && ui.match?.phase === 'play' && ui.match.turn === 'player' && !ui.busy) {
    const id = handBtn.dataset.hand;
    if (ui.selected === id) {
      clearInspect();
      ui.prompt = 'Pick a card, then an empty square.';
    } else {
      ui.selected = id;
      ui.inspect = ui.match.playerHand.find(c => c.id === ui.selected) || null;
      ui.inspectKind = 'hand';
      ui.clipUid = ui.inspect?.uid || null;
      ui.prompt = 'Tap an empty square, or tap the same card again to put it back.';
    }
    paint();
    return;
  }
  const sq = e.target.closest('[data-sq]');
  if (sq) {
    const [row, col] = sq.dataset.sq.split(',').map(Number);
    await onSquare(row, col);
    return;
  }
  if (ui.inspectKind === 'board') {
    ui.inspect = null;
    ui.inspectKind = null;
    paint();
  }
}

function onAltarOver(e) {
  if (!ui?.match) return;
  const tray = e.target.closest('[data-tray-slot], .al-mscore');
  if (tray) {
    const stat = tray.dataset.stat || TRAY_SLOTS.find(s => s.label[0] === tray.querySelector('i')?.textContent)?.stat;
    const sq = scoreAltar(ui.match).squares.find(s => s.stat === (tray.dataset.stat || stat));
    if (sq) showTrayPop(sq, tray);
  }
  const cardEl = e.target.closest('[data-card-uid]');
  if (cardEl) {
    const card = findCard(cardEl.dataset.cardUid);
    if (card) showPop(card, cardEl);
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
  if (!(next && (next.closest?.('[data-card-uid]') || next.closest?.('[data-tray-slot]') || next.closest?.('.al-mscore')))) hidePop();
  if (next && root()?.contains(next) && (next.closest?.('[data-sq]') || next.closest?.('[data-hand]') || next.closest?.('[data-tray-slot]'))) return;
  if (ui.preview) {
    ui.preview = null;
    paintPreview();
  }
}

function onAltarContext(e) {
  const cardEl = e.target.closest('[data-card-uid]');
  if (!cardEl || !ui) return;
  e.preventDefault();
  const card = findCard(cardEl.dataset.cardUid);
  if (!card) return;
  ui.inspect = card;
  ui.inspectKind = cardEl.closest('[data-hand]') ? 'hand' : 'board';
  if (ui.inspectKind === 'hand' && ui.match?.phase === 'play' && ui.match.turn === 'player' && !ui.busy) {
    ui.selected = card.id;
  }
  ui.clipUid = card.uid;
  paint();
}

function onKey(e) {
  if (!ui) return;
  if (e.key === 'Escape') {
    if (rulesAreOpen()) { closeRules(); e.preventDefault(); return; }
    if (ui.diceOpen) { dismissDice(); e.preventDefault(); return; }
    if (ui.zoomUid) { closeZoom(); e.preventDefault(); return; }
    if (ui.inspect) {
      if (ui.inspectKind === 'hand') {
        clearInspect();
        ui.prompt = 'Pick a card, then an empty square.';
      } else {
        ui.inspect = null;
        ui.inspectKind = null;
      }
      paint();
      e.preventDefault();
    }
    return;
  }
  if (e.key === 'i' || e.key === 'I') {
    const card = selectedCard(ui.match) || findCard(ui.inspect?.uid);
    if (card) {
      ui.inspect = card;
      ui.inspectKind = ui.selected ? 'hand' : 'board';
      ui.clipUid = card.uid;
      paint();
      e.preventDefault();
    }
  }
}

function onZoomClick(e) {
  if (!zoomEl || zoomEl.hidden) return;
  if (e.target.closest('[data-zoom-close]') || e.target === zoomEl || e.target.closest('.al-zoom-back')) {
    closeZoom();
    playAllClips();
  }
}

function onRulesClick(e) {
  if (!rulesEl || rulesEl.hidden) return;
  if (e.target.closest('[data-rules-close]')) closeRules();
}

function paintPreview() {
  if (!ui?.match) return;
  const score = scoreAltar(ui.match);
  const board = root()?.querySelector('.al-board');
  if (!board) { paint(); return; }
  board.outerHTML = boardHTML(ui.match, score);
  playAllClips();
}

export function bindAltar(options) {
  ctx = options;
  const el = root();
  if (!el) return;
  el.addEventListener('click', onAltarClick);
  el.addEventListener('mouseover', onAltarOver);
  el.addEventListener('mouseout', onAltarOut);
  el.addEventListener('focusin', onAltarOver);
  el.addEventListener('focusout', onAltarOut);
  el.addEventListener('contextmenu', onAltarContext);
  document.addEventListener('keydown', onKey);
  document.addEventListener('click', onZoomClick);
  document.addEventListener('click', onRulesClick);
}

export function bindParish(options) { return bindAltar(options); }
export async function openParishBoard(rivalUid) { return openAltar(rivalUid); }
export function closeParish() { return closeAltar(); }

export { openAltar, closeAltar };
export { openAltar as openWhist, closeAltar as closeWhist, bindAltar as bindWhist };
