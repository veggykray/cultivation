// The Parish Board — practice table. Nothing here writes to the book.
import { CONFIG, STAT_LABELS } from './config.js';
import * as E from './engine.js';
import * as G from './game.js';
import { portraitHTML, resolvePortrait } from './portraits.js';
import { cultEmblem } from './art.js';
import {
  EDGE_LEGEND, EDGE_ORDER, WEIRD_SPOTS,
  buildHand, swapIntoHand, createMatch, startPlay, placeCard, chooseAiTurn, applyAiTurn,
  scoreOf, resultLabel, biggestLine, edgeValue, facingStat, hiddenEdges, edgeHiddenFrom,
  trickBag, trickAvailable, armTrick, TRICK_BY_ID,
  pinCard, curdleTarget, switchCards, finishTurn, handTotal, handStatTotals, rivalHandSeed,
} from './parish.js';
import { musicToggleHTML, sceneForParishPhase, setMusicScene, syncMusicToggles } from './music.js';
import { themeToggleHTML, syncThemeToggles } from './theme.js';

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const RARITY_NAME = { common: 'Common', uncommon: 'Uncommon', rare: 'Rare', epic: 'Epic', legendary: 'Legendary', mythic: 'Mythic' };
function edgeStatName(card, edge) {
  return STAT_LABELS[facingStat(card, edge)] || 'Edge';
}

function edgeBadgeLabel(card, edge, n) {
  const name = edgeStatName(card, edge);
  return n == null ? `${name}: hidden` : `${name}: ${n}`;
}

function edgeStatKeyHTML() {
  return `<div class="pb-edge-key" aria-label="Edge Stat Key">
    <p class="pb-edge-key-kicker">Edge Stat Key</p>
    <div class="pb-edge-compass" role="img" aria-label="Top: Devotion. Right: Charm. Bottom: Menace. Left: Occult.">
      <span class="pb-ek-top">Top: Devotion</span>
      <span class="pb-ek-left">Left: Occult</span>
      <span class="pb-ek-card" aria-hidden="true"></span>
      <span class="pb-ek-right">Right: Charm</span>
      <span class="pb-ek-bot">Bottom: Menace</span>
    </div>
  </div>`;
}

let ctx = null;
let ui = null;

function root() { return $('parish'); }

function hallColour(who) {
  return who === 'player' ? '#2ec4b6' : '#e08a3c';
}

function livingFollowers() {
  return (ctx.S.members || []).filter(m => m.status !== 'deceased');
}

function aiHalls() {
  return Object.values(ctx.S.cults || {}).filter(c => c.ai).sort((a, b) => a.name.localeCompare(b.name));
}

function hashId(id) {
  let h = 2166136261;
  for (const ch of String(id || 'plate')) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return Math.abs(h);
}

function wearOf(id) { return hashId(id) % 4; }

function tiltOf(id) {
  return (((hashId(id) % 25) - 12) / 10).toFixed(1);
}

function cellOf(cardId) {
  return ui?.match?.board.find(c => c.card?.id === cardId) || null;
}

function viewer() { return 'player'; }

function shownEdge(card, edge, cellIndex) {
  if (cellIndex != null && edgeHiddenFrom(card, edge, viewer())) return null;
  const weird = ui?.match?.weird;
  if (cellIndex != null) return edgeValue(card, edge, cellIndex, weird);
  const stat = facingStat(card, edge);
  return card.stats[stat];
}

function edgeNums(card, cellIndex) {
  return {
    top: shownEdge(card, 'top', cellIndex),
    right: shownEdge(card, 'right', cellIndex),
    bottom: shownEdge(card, 'bottom', cellIndex),
    left: shownEdge(card, 'left', cellIndex),
  };
}

function edgeLabel(n) {
  return n == null ? 'ink' : String(n);
}

function cardFace(card, cellIndex, opts = {}) {
  const who = card.owner;
  const colour = hallColour(who);
  const weird = ui?.match?.weird;
  const showBonus = cellIndex != null && weird && !weird.suppressed && cellIndex === weird.cell;
  const nums = edgeNums(card, cellIndex);
  const bonusEdge = showBonus ? weird.edge : null;
  const hidden = new Set(cellIndex != null ? hiddenEdges(card) : []);
  const ownSmudge = card.owner === 'player' && hidden.size;
  const inkMarks = [...hidden].map(edge => `<span class="pb-inkmark pb-ink-${edge}" aria-hidden="true"></span>`).join('');
  const sel = opts.selected ? ' sel' : '';
  const flip = opts.flip ? ' flipping' : '';
  const used = opts.used ? ' used' : '';
  const upside = card.rot === 180 ? ' upside' : '';
  const pinned = card.pinned ? ' pinned' : '';
  const curdled = card.curdled ? ' curdled' : '';
  const inked = hidden.size ? ' inked' : '';
  const tag = opts.button === false ? 'div' : 'button';
  const extra = opts.button === false ? '' : ' type="button"';
  const tilt = cellIndex != null ? tiltOf(card.id) : '0';
  const rarity = card.rarity || 'common';
  const plate = resolvePortrait(card);
  const pick = opts.smudgePick ? ' pick-ink' : '';
  const trick = card.trick;
  const splat = trick ? `<span class="pb-splat" data-splat="${esc(card.id)}" tabindex="0" role="button" aria-haspopup="dialog" aria-label="${esc(trick.name)}. ${esc(trick.reason || '')}"><img src="assets/ui/blood-splat.png" alt="" width="160" height="160"></span>` : '';
  const badge = (edge, cls) => {
    const hide = nums[edge] == null;
    const own = ownSmudge && hidden.has(edge);
    const chosen = opts.smudgePick?.includes(edge);
    const mark = hide ? ' smudge' : own ? ' own-smudge' : '';
    const pickCls = chosen ? ' ink-pick' : '';
    const tap = opts.smudgePick ? ` data-ink="${edge}"` : '';
    const label = edgeBadgeLabel(card, edge, nums[edge]);
    const tip = edgeStatName(card, edge);
    return `<span class="pb-n ${cls}${bonusEdge === edge && !hide ? ' boosted' : ''}${mark}${pickCls}" title="${esc(label)}" aria-label="${esc(label)}"${tap}>${hide ? '' : nums[edge]}<span class="pb-n-tip" aria-hidden="true">${esc(tip)}</span></span>`;
  };
  const pin = card.pinned ? '<span class="pb-pin" aria-hidden="true"></span>' : '';
  const hex = card.curdled ? '<span class="pb-hex" aria-hidden="true">−2</span>' : '';
  const ariaNums = EDGE_ORDER.map(edge => edgeBadgeLabel(card, edge, nums[edge])).join(', ');
  return `<${tag}${extra} class="pb-card hall-${who} rarity-${esc(rarity)}${sel}${flip}${used}${upside}${pinned}${curdled}${inked}${pick}" data-card="${esc(card.id)}" data-wear="${wearOf(card.id)}" style="--hall:${esc(colour)};--tilt:${tilt}deg" aria-label="${esc(card.name)}, ${esc(RARITY_NAME[rarity] || rarity)}, ${ariaNums}${card.rot === 180 ? ', upside down' : ''}${card.pinned ? ', pinned' : ''}${card.curdled ? ', curdled' : ''}${card.standIn ? ', stand-in' : ''}">
    ${badge('top', 'pb-top')}
    ${badge('left', 'pb-left')}
    <span class="pb-polaroid" data-wear="${wearOf(card.id)}">
      <span class="pb-tape" aria-hidden="true"></span>
      <span class="pb-window">${portraitHTML(card, { eager: true, zoom: false })}${splat}</span>
      ${pin}${hex}
      <span class="pb-chin"><span class="pb-nm">${esc(card.short)}${card.standIn ? ' · stand-in' : ''}</span><span class="pb-rarity" aria-hidden="true"></span></span>
    </span>
    ${inkMarks}
    ${badge('right', 'pb-right')}
    ${badge('bottom', 'pb-bot')}
  </${tag}>`;
}

function emptySquare(cell) {
  const weird = ui.match?.weird;
  const marked = weird && cell.i === weird.cell;
  const quiet = marked && weird.suppressed;
  const placeable = ui.selected && ui.match?.turn === 'player' && ui.match?.phase === 'play' && !ui.busy && !ui.smudgePickMode;
  return `<button type="button" class="pb-sq${marked ? ' weird' : ''}${quiet ? ' quiet' : ''}${placeable ? ' placeable' : ''}" data-cell="${cell.i}" aria-label="${marked ? esc(weird.name + ', ' + (quiet ? 'bonus quiet' : weird.label)) : 'Empty square'}">
    ${marked ? `<span class="pb-weird"><b>${esc(weird.name)}</b><small>${quiet ? 'Bonus quiet' : esc(weird.label)}</small></span>` : ''}
  </button>`;
}

function filledSquare(cell, flipIds) {
  const flip = flipIds?.has(cell.card.id);
  const weird = ui.match?.weird && cell.i === ui.match.weird.cell;
  const quiet = weird && ui.match.weird.suppressed;
  const picking = ui.smudgePickMode && ui.lastPlaced === cell.i;
  return `<div class="pb-sq filled${weird ? ' weird' : ''}${quiet ? ' quiet' : ''}${ui.switchPick === cell.i ? ' picked' : ''}" data-cell="${cell.i}">${cardFace(cell.card, cell.i, { button: false, flip, selected: ui.inspectId === cell.card.id || ui.selected === cell.card.id, smudgePick: picking ? ui.smudgePick : null })}${weird ? `<span class="pb-spot">${quiet ? 'Quiet' : esc(ui.match.weird.label)}</span>` : ''}</div>`;
}

function scoreText(score) {
  return `${score.player} – ${score.rival}`;
}

function allKnownCards() {
  if (ui.match) {
    return [
      ...ui.match.playerHand,
      ...ui.match.rivalHand,
      ...ui.match.board.map(c => c.card).filter(Boolean),
    ];
  }
  return [...(ui.playerPack?.hand || []), ...(ui.playerPack?.bench || [])];
}

function inspectCard() {
  const id = ui.inspectId || ui.selected;
  return id ? allKnownCards().find(c => c.id === id) : null;
}

function perkText(card) {
  const list = card.perks || [];
  if (list.length) return list.map(p => `${p.name}: ${p.text}`).join(' ');
  return card.ability || 'No perk recorded.';
}

function trickCopy(card) {
  const trick = card?.trick;
  if (!trick) return '';
  return `<div class="pb-inspect-trick"><b>${esc(trick.name)}</b> · ${esc(trick.reason || '')}</div>`;
}

function inspectInner() {
  const card = inspectCard();
  if (!card) {
    return `<div class="pb-inspect-empty"><b>Selected Polaroid</b><span>Tap a follower to read their edges and any Parish Trick they carry.</span></div>`;
  }
  const cell = cellOf(card.id);
  const nums = edgeNums(card, cell ? cell.i : null);
  const rarity = RARITY_NAME[card.rarity] || card.rarity || 'Common';
  const who = card.owner === 'player' ? 'Your cult' : (ui.rival?.name || 'Rival cult');
  const boosted = cell && ui.match?.weird && !ui.match.weird.suppressed && ui.match.weird.cell === cell.i ? ui.match.weird : null;
  const notes = [];
  if (card.rot === 180) notes.push('Upside down');
  if (card.pinned) notes.push('Pinned');
  if (card.curdled) notes.push('Curdled −2');
  if (hiddenEdges(card).length) notes.push(card.owner === 'player' ? 'Smudged from them' : 'Smudged');
  return `<div class="pb-inspect-art">${portraitHTML(card, { eager: true, zoom: false, living: true })}</div>
    <div class="pb-inspect-copy">
      <div class="pb-inspect-kicker">${esc(who)} · ${esc(rarity)} · ${esc(card.role || 'Acolyte')}${notes.length ? ' · ' + esc(notes.join(' · ')) : ''}</div>
      <b class="pb-inspect-name">${esc(card.name)}</b>
      <div class="pb-inspect-perk">${esc(perkText(card))}</div>
      ${trickCopy(card)}
      <div class="pb-inspect-stats">
        <span>↑ ${edgeLabel(nums.top)}${boosted?.edge === 'top' && nums.top != null ? ' +2' : ''}</span>
        <span>→ ${edgeLabel(nums.right)}${boosted?.edge === 'right' && nums.right != null ? ' +2' : ''}</span>
        <span>↓ ${edgeLabel(nums.bottom)}${boosted?.edge === 'bottom' && nums.bottom != null ? ' +2' : ''}</span>
        <span>← ${edgeLabel(nums.left)}${boosted?.edge === 'left' && nums.left != null ? ' +2' : ''}</span>
      </div>
    </div>`;
}

function inspectBar() {
  return `<div class="pb-inspect" id="pbInspect">${inspectInner()}</div>`;
}

function paintInspect() {
  const bar = $('pbInspect');
  if (bar) bar.innerHTML = inspectInner();
}

function trickEffectText(trick) {
  const spec = TRICK_BY_ID[trick?.id];
  return spec?.text || trick?.name || '';
}

function canArmFromPop(card) {
  if (!card?.trick || !ui?.match || ui.phase !== 'play' || ui.match.phase !== 'play') return false;
  if (ui.busy || ui.match.turn !== 'player' || ui.smudgePickMode) return false;
  const inHand = ui.match.playerHand.some(c => c.id === card.id);
  const onBoard = ui.match.board.some(c => c.card?.id === card.id && c.card.owner === 'player');
  if (!inHand && !onBoard) return false;
  const bag = trickBag(ui.match, 'player');
  if (bag.usedBy?.[card.id]) return false;
  const id = card.trick.id === 'fullSmudge' ? 'smudge' : card.trick.id;
  if ((id === 'smudge' || id === 'upside') && !inHand) return false;
  return true;
}

function trickPopHTML(card) {
  const trick = card?.trick;
  if (!trick) return '';
  const id = trick.id === 'fullSmudge' ? 'smudge' : trick.id;
  const bag = ui.match ? trickBag(ui.match, 'player') : null;
  const spent = !!(bag?.usedBy?.[card.id]);
  const armed = !!(bag?.armedCard === card.id && (bag.armed === id || (trick.id === 'fullSmudge' && bag.armed === 'smudge')));
  const ready = canArmFromPop(card);
  const action = ready
    ? `<button type="button" class="pb-trickpop-arm${armed ? ' armed' : ''}" data-trick="${esc(id)}" data-trick-card="${esc(card.id)}" aria-pressed="${armed}">${armed ? 'Disarm' : 'Arm'} ${esc(trick.name)}</button>`
    : spent ? '<p class="pb-trickpop-state">This trick is already spent.</p>' : '';
  return `<div class="pb-trickpop" id="pbTrickPop" role="dialog" aria-label="${esc(trick.name)}">
    <b class="pb-trickpop-name">${esc(trick.name)}</b>
    <p class="pb-trickpop-effect">${esc(trickEffectText(trick))}</p>
    <p class="pb-trickpop-reason">${esc(trick.reason || '')}</p>
    ${action}
  </div>`;
}

function setupTrickList(cards) {
  return `<div class="pb-setup-tricks">${(cards || []).map(card => {
    const trick = card.trick;
    return `<div class="pb-setup-trick"><b>${esc(card.short || card.name)}</b><span>${trick ? esc(trick.name) + ' — ' + esc(trick.reason || '') : 'No Parish Trick on this plate.'}</span></div>`;
  }).join('')}</div>`;
}

function trickHint() {
  if (!ui.match || ui.match.phase !== 'play') return '';
  const bag = trickBag(ui.match, 'player');
  if (ui.smudgePickMode) return 'Tap two edges to ink, then Confirm smudge.';
  if (bag.armed === 'smudge') {
    const n = bag.smudgeCount;
    return n >= 4 ? 'Full Smudge armed. Lay that follower to hide all four edges.' : 'Smudged Print armed. Lay that follower, then ink two edges.';
  }
  if (bag.armed === 'upside') return 'Play Upside Down armed. Lay that follower and the Polaroid turns 180°.';
  if (bag.armed === 'pin') return 'Tap one of your Polaroids on the board to pin it.';
  if (bag.armed === 'curdle') return 'Tap a rival Polaroid, or the Weird Spot, to curdle it.';
  if (bag.armed === 'switch') return ui.switchPick == null ? 'Tap the first Polaroid to switch.' : 'Tap the second Polaroid to swap them.';
  return '';
}

function leaderPlate(cult) {
  const leader = cult?.leader || {};
  return portraitHTML({
    name: leader.name || cult?.name || 'Leader',
    rarity: leader.rarity || 'uncommon',
    portrait: leader.portrait,
    portraitPath: leader.portraitPath,
    portraitProvider: leader.portraitProvider,
    gender: leader.gender,
  }, { eager: true, zoom: false, living: true });
}

function packFor(uid) {
  return ui.rivalPacks?.[uid] || (ui.rival?.uid === uid ? ui.rivalPack : null);
}

function edgeReadout(hand) {
  const totals = handStatTotals(hand);
  return `↑ ${totals.devotion} · → ${totals.charm} · ↓ ${totals.menace} · ← ${totals.occult}`;
}

function rivalCard(cult, selected) {
  const pack = packFor(cult.uid);
  const total = pack ? handTotal(pack.hand) : null;
  const leader = cult.leader?.name || '';
  const pressed = selected?.uid === cult.uid;
  const label = `${cult.name}${leader ? ', kept by ' + leader : ''}${total != null ? ', hand total ' + total : ''}`;
  return `<button type="button" class="pb-rival" data-rival="${esc(cult.uid)}" aria-pressed="${pressed}" style="--hall:${esc(cult.color)}" aria-label="${esc(label)}">
    <span class="pb-rival-plate">${leaderPlate(cult)}</span>
    <span class="pb-rival-emblem">${cultEmblem(cult, 28)}</span>
    <span class="pb-rival-copy">
      <b>${esc(cult.name)}</b>
      <span class="tiny mute">${esc(leader)}</span>
      <span class="pb-rival-total">${total == null ? 'Hand total: —' : `Hand total: ${total}`}</span>
      ${pack ? `<span class="pb-rival-edges tiny mute">${esc(edgeReadout(pack.hand))}</span>` : ''}
    </span>
  </button>`;
}

function facingSlip(rival, yourTotal) {
  if (!rival) return '';
  const rivalTotal = handTotal(ui.rivalPack?.hand);
  return `<div class="pb-facing" aria-live="polite">
    <span class="pb-facing-plate">${leaderPlate(rival)}</span>
    <div class="pb-facing-copy">
      <p class="tiny mute" style="margin:0">Facing</p>
      <b>${esc(rival.name)}</b>
      <span class="tiny mute">${esc(rival.leader?.name || '')}</span>
      <span class="pb-rival-total">Hand total: ${rivalTotal}</span>
      <span class="pb-rival-edges tiny mute">${esc(edgeReadout(ui.rivalPack?.hand))}</span>
      <span class="pb-strength">Your five: ${yourTotal} vs Rival: ${rivalTotal}</span>
      ${setupTrickList(ui.rivalPack?.hand)}
    </div>
  </div>`;
}

function renderSetup() {
  const halls = aiHalls();
  const rival = ui.rival;
  const padded = ui.playerPack.padded;
  const yourTotal = handTotal(ui.playerPack.hand);
  const rivalTotal = rival ? handTotal(ui.rivalPack?.hand) : null;
  ui.phase = 'setup';
  root().innerHTML = `<div class="pb-shell setup">
    <header class="pb-topbar">
      <button type="button" class="pb-back" id="pbBack">Back</button>
      <div class="grow"><h1>Parish Board</h1><p class="tiny mute">Practice match. Nothing is taken, and there is no cooldown.</p><p class="pb-legend" aria-label="Edge legend">${EDGE_LEGEND}</p></div>
      ${musicToggleHTML()}${themeToggleHTML()}
    </header>
    ${inspectBar()}
    <section class="box">
      <h2>Choose a rival cult</h2>
      <p class="tiny mute">Each slip shows the leader and the five they will lay. Hand total is the sum of all four edges.</p>
      <div class="pb-rivals" role="list">${halls.map(c => rivalCard(c, rival)).join('') || '<p class="mute">The rival cults are still getting ready.</p>'}</div>
      ${facingSlip(rival, yourTotal)}
    </section>
    <section class="box" style="margin-top:10px">
      <div class="pb-five-bar">
        <h2>Your five</h2>
        <span class="pb-five-total" id="pbFiveTotal">Hand total: ${yourTotal}</span>
        <button type="button" id="pbSwapToggle">${ui.swapping ? 'Done swapping' : 'Quick swap'}</button>
      </div>
      <p class="pb-strength" id="pbStrength">${rivalTotal == null ? `Your five: ${yourTotal}` : `Your five: ${yourTotal} vs Rival: ${rivalTotal}`}</p>
      <p class="tiny mute">${padded ? 'A new cult is short of five followers, so stand-in cultists fill the spare places. They leave when the match ends.' : 'Your strongest five followers are already in your hand. Swap any of them before the coin toss.'}</p>
      <div class="pb-hand pick">${ui.playerPack.hand.map(c => cardFace(c, null, { selected: ui.swapHandId === c.id || ui.inspectId === c.id })).join('')}</div>
      <p class="tiny mute" style="margin-top:8px">Each follower may carry one Parish Trick, with the reason they can do it. Tap a plate to read theirs.</p>
      ${setupTrickList(ui.playerPack.hand)}
      ${ui.swapping ? `<p class="tiny mute" style="margin-top:8px">Tap one of yours, then a spare from the bench.</p><div class="pb-bench">${ui.playerPack.bench.map(c => cardFace(c, null, { selected: ui.inspectId === c.id })).join('') || '<p class="mute">No spare Polaroids on the bench.</p>'}</div>` : ''}
    </section>
    <div class="pb-go"><button type="button" class="primary" id="pbToss" ${rival ? '' : 'disabled'}>Toss the coin</button></div>
    ${ui.trickPop ? trickPopHTML(allKnownCards().find(c => c.id === ui.trickPop)) : ''}
  </div>`;
}

function renderToss() {
  const first = ui.match.first;
  const heads = first === 'player';
  const line = heads ? 'The coin says you lay the first Polaroid.' : `${esc(ui.rival.name)} lay the first Polaroid.`;
  root().innerHTML = `<div class="pb-shell">
    <header class="pb-topbar">
      <button type="button" class="pb-back" id="pbBack">Back</button>
      <div class="grow"><h1>Parish Board</h1></div>
      ${musicToggleHTML()}${themeToggleHTML()}
    </header>
    <div class="pb-toss" id="pbTossBanner">
      <div class="pb-coin-stage" aria-hidden="true">
        <div class="pb-coin ${heads ? 'heads' : 'tails'}">
          <span class="pb-coin-face heads"><img src="assets/ui/coin-heads.png" alt="" width="320" height="320"></span>
          <span class="pb-coin-face tails"><img src="assets/ui/coin-tails.png" alt="" width="320" height="320"></span>
        </div>
        <span class="pb-coin-shadow"></span>
      </div>
      <h2>Coin toss</h2>
      <p>${line}</p>
      <p class="tiny mute">${heads ? 'Heads · the Yorkshire rose' : 'Tails · the 1937 shield'} · ${esc(ui.rival.name)} · practice, nothing taken</p>
      <button type="button" class="primary" id="pbStart">Start the match</button>
    </div>
  </div>`;
}

function venueBonus(weird) {
  if (!weird) return '';
  return `${weird.name} · ${weird.suppressed ? 'Bonus quiet' : weird.label}`;
}

function renderTable(flipIds) {
  const m = ui.match;
  const score = scoreOf(m);
  m.score = score;
  const yours = m.turn === 'player' && m.phase === 'play';
  const hint = trickHint();
  const rivalShort = ui.rival.name.replace(/^The\s+/i, '');
  const turn = m.phase === 'done' ? resultLabel(m.winner)
    : ui.busy ? (m.turn === 'rival' ? `${rivalShort} choosing` : 'Turning')
    : hint || (yours ? 'Your turn' : `${rivalShort} to play`);
  const venue = venueBonus(m.weird);
  const popCard = ui.trickPop ? allKnownCards().find(c => c.id === ui.trickPop) : null;
  root().innerHTML = `<div class="pb-shell play${m.phase === 'done' ? ' done' : ''}${ui.smudgePickMode ? ' inking' : ''}">
    <header class="pb-topbar pb-hud">
      <button type="button" class="pb-back" id="pbBack">Back</button>
      <div class="pb-hud-main">
        <div class="pb-score" id="pbScore" aria-live="polite"><span class="pb-score-you">You ${score.player}</span> – <span class="pb-score-riv">${score.rival} ${esc(rivalShort)}</span></div>
        <span class="pb-turn" id="pbTurn">${esc(turn)}</span>
        ${venue ? `<span class="pb-venue" id="pbVenue">${esc(venue)}</span>` : ''}
      </div>
      ${musicToggleHTML()}${themeToggleHTML()}
    </header>
    ${ui.smudgePickMode ? `<div class="pb-inkbar"><button type="button" class="primary" id="pbInkConfirm" ${ui.smudgePick.length === trickBag(m, 'player').smudgeCount || trickBag(m, 'player').smudgeCount >= 4 ? '' : 'disabled'}>Confirm smudge</button></div>` : ''}
    <div class="pb-arena">
      <aside class="pb-side pb-side-you">
        <div class="pb-hand-label">Your hand</div>
        <div class="pb-hand">${m.playerHand.map(c => cardFace(c, null, { selected: ui.selected === c.id })).join('') || '<span class="tiny mute">Hand empty.</span>'}</div>
        ${edgeStatKeyHTML()}
      </aside>
      <div class="pb-centre">
        <div class="pb-call" id="pbCall">${esc(ui.callout || '')}</div>
        <div class="pb-baize pb-wood" id="pbBoard">
          ${m.board.map(cell => cell.card ? filledSquare(cell, flipIds) : emptySquare(cell)).join('')}
        </div>
      </div>
      <aside class="pb-side pb-side-rival">
        <div class="pb-hand-label">${esc(ui.rival.name)}</div>
        <div class="pb-hand rival">${m.rivalHand.map(c => cardFace(c, null, { selected: ui.inspectId === c.id })).join('') || '<span class="tiny mute">Hand empty.</span>'}</div>
      </aside>
    </div>
    ${m.phase === 'done' ? renderResult() : ''}
    ${popCard ? trickPopHTML(popCard) : ''}
  </div>`;
}

function renderResult() {
  const m = ui.match;
  const label = resultLabel(m.winner);
  const halls = aiHalls();
  return `<div class="pb-result box" id="pbResult">
    <h2>${esc(label)} · ${scoreText(m.score)}</h2>
    <p class="small">${esc(biggestLine(m.biggest))}</p>
    <p class="tiny mute">Practice match. No follower changed cults.</p>
    <label class="tiny mute" for="pbRivalPick">Try another cult</label>
    <select id="pbRivalPick">${halls.map(c => `<option value="${esc(c.uid)}" ${ui.rival?.uid === c.uid ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select>
    <div class="row" style="margin-top:10px">
      <button type="button" class="primary grow" id="pbAgain">Play again</button>
      <button type="button" id="pbBack2">Back</button>
    </div>
  </div>`;
}

function setupScroller() {
  return root()?.querySelector('.pb-shell.setup') || null;
}

function syncBoardMusic() {
  setMusicScene(sceneForParishPhase(ui?.phase));
}

function paint(flipIds) {
  if (!ui) return;
  const scroller = setupScroller();
  const keepY = scroller ? scroller.scrollTop : null;
  if (ui.phase === 'setup') renderSetup();
  else if (ui.phase === 'toss') renderToss();
  else renderTable(flipIds);
  placeTrickPop();
  syncBoardMusic();
  syncMusicToggles(root());
  syncThemeToggles(root());
  if (keepY != null) {
    const next = setupScroller();
    if (next) {
      next.scrollTop = keepY;
      requestAnimationFrame(() => {
        if (!next.isConnected) return;
        next.scrollTop = keepY;
        requestAnimationFrame(() => { if (next.isConnected) next.scrollTop = keepY; });
      });
    }
  }
}

async function loadRivalPack(rival) {
  const members = rival ? (await G.membersOf(ctx.S.db, rival.uid)).filter(m => m.status !== 'deceased') : [];
  return buildHand(members, 'rival', rivalHandSeed(rival?.uid, ui.seed));
}

async function loadRivalPacks() {
  const halls = aiHalls();
  const packs = {};
  await Promise.all(halls.map(async hall => {
    packs[hall.uid] = await loadRivalPack(hall);
  }));
  ui.rivalPacks = packs;
  ui.rivalPackSeed = ui.seed;
}

async function prepareHands(rivalUid) {
  const halls = aiHalls();
  ui.rival = halls.find(c => c.uid === rivalUid) || halls.find(c => c.uid === 'ai-soft') || halls[0] || { uid: 'stand-in-hall', name: 'A stand-in cult', color: '#8e2a3a' };
  ui.playerPack = buildHand(livingFollowers(), 'player', `player:${ctx.S.uid}:${ui.seed}`);
  if (!ui.rivalPacks || ui.rivalPackSeed !== ui.seed) await loadRivalPacks();
  ui.rivalPack = ui.rivalPacks?.[ui.rival.uid] || await loadRivalPack(ui.rival);
}

function closeParish() {
  ui = null;
  const el = root();
  el.hidden = true;
  el.classList.remove('on');
  el.innerHTML = '';
  syncBoardMusic();
}

function resetTrickUi() {
  ui.smudgePick = [];
  ui.smudgePickMode = false;
  ui.switchPick = null;
  ui.lastPlaced = null;
  ui.inspectTrick = null;
}

async function openParishBoard(rivalUid) {
  if (!ctx?.S?.cult) { ctx.toast('Create your cult first.'); return; }
  ui = {
    seed: String(Date.now()),
    phase: 'setup',
    swapping: false,
    swapHandId: null,
    selected: null,
    inspectId: null,
    busy: false,
    callout: '',
    match: null,
    rival: null,
    playerPack: { hand: [], bench: [], padded: false },
    rivalPack: { hand: [], bench: [], padded: false },
    rivalPacks: null,
    rivalPackSeed: null,
    smudgePick: [],
    smudgePickMode: false,
    switchPick: null,
    lastPlaced: null,
    inspectTrick: null,
    trickPop: null,
  };
  const el = root();
  el.hidden = false;
  el.classList.add('on');
  syncBoardMusic();
  el.innerHTML = `<div class="pb-shell"><header class="pb-topbar"><button type="button" class="pb-back" id="pbBack">Back</button><div class="grow"><p class="mute">Setting up the board…</p></div>${musicToggleHTML()}${themeToggleHTML()}</header></div>`;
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
    } else if (ev.type === 'smudge') {
      ui.callout = ev.full ? 'Full Smudge' : 'Smudged Print';
      paint();
      if (!reduced()) await sleep(180);
    } else if (ev.type === 'upside') {
      ui.callout = 'Upside down';
      paint();
      if (!reduced()) await sleep(180);
    } else if (ev.type === 'reveal') {
      ui.callout = 'The ink lifts';
      paint();
      if (!reduced()) await sleep(180);
    } else if (ev.type === 'pin') {
      ui.callout = 'Pinned down';
      paint();
      if (!reduced()) await sleep(160);
    } else if (ev.type === 'unpin') {
      paint();
    } else if (ev.type === 'curdle') {
      ui.callout = ev.weird ? 'Weird Spot soured' : 'Curdled';
      paint();
      if (!reduced()) await sleep(180);
    } else if (ev.type === 'switch') {
      ui.callout = 'Board switched';
      paint();
      if (!reduced()) await sleep(200);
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
      ui.callout = ['Conversion Chain!', 'The ink lifts', 'Full Smudge', 'Smudged Print', 'Upside down', 'Pinned down', 'Curdled', 'Weird Spot soured', 'Board switched'].includes(ui.callout) ? ui.callout : '';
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
  const turn = chooseAiTurn(ui.match, E.rng('parish-ai:' + ui.seed + ':' + ui.match.log.length));
  if (!turn) { ui.busy = false; paint(); return; }
  const res = applyAiTurn(ui.match, turn);
  await playEvents(res.events);
  ui.busy = false;
  ui.selected = null;
  resetTrickUi();
  paint();
}

async function startMatch() {
  startPlay(ui.match);
  ui.phase = 'play';
  ui.busy = false;
  ui.selected = null;
  ui.inspectId = null;
  resetTrickUi();
  paint();
  if (ui.match.turn === 'rival') await afterPlayerMove();
}

async function finishPlayerTurn(cell, res) {
  ui.selected = null;
  ui.inspectId = res.state.board[cell].card?.id || null;
  ui.busy = true;
  await playEvents(res.events);
  ui.busy = false;
  paint();
  if (ui.match.phase === 'play' && ui.match.turn === 'rival') await afterPlayerMove();
}

async function onPlayerPlace(cell) {
  if (!ui || ui.busy || ui.match?.phase !== 'play' || ui.match.turn !== 'player') return;
  if (ui.smudgePickMode) return;
  if (!ui.selected) { ctx.toast('Tap a Polaroid in your hand first.'); return; }
  const bag = trickBag(ui.match, 'player');
  const armed = bag.armedCard && bag.armedCard !== ui.selected ? null : bag.armed;
  if (bag.armed && bag.armedCard && bag.armedCard !== ui.selected && (bag.armed === 'smudge' || bag.armed === 'upside')) {
    ctx.toast('Lay the follower whose trick is armed.');
    return;
  }
  const hold = armed === 'smudge' && bag.smudgeCount < 4;
  const res = placeCard(ui.match, 'player', ui.selected, cell, hold ? { hold: true } : (armed ? { trick: armed } : {}));
  if (!res.ok) { ctx.toast(res.error); return; }
  ui.lastPlaced = cell;
  if (hold) {
    ui.smudgePickMode = true;
    ui.smudgePick = hiddenEdges(res.state.board[cell].card);
    ui.busy = false;
    ui.selected = null;
    ui.inspectId = res.state.board[cell].card?.id || null;
    ui.pendingPlace = res;
    paint();
    return;
  }
  resetTrickUi();
  await finishPlayerTurn(cell, res);
}

function confirmSmudge() {
  if (!ui?.match || !ui.smudgePickMode) return;
  const cell = ui.match.board[ui.lastPlaced];
  const need = trickBag(ui.match, 'player').smudgeCount;
  if (!cell?.card) return;
  if (need < 4 && ui.smudgePick.length !== need) { ctx.toast('Ink two edges.'); return; }
  cell.card.smudge = { edges: need >= 4 ? EDGE_ORDER.slice() : ui.smudgePick.slice(), by: 'player' };
  ui.smudgePickMode = false;
  const events = [...(ui.pendingPlace?.events || [])];
  const smudgeEv = events.find(e => e.type === 'smudge');
  if (smudgeEv) smudgeEv.edges = cell.card.smudge.edges;
  finishTurn(ui.match, 'player', events);
  const res = { events, state: ui.match };
  const placedAt = ui.lastPlaced;
  ui.pendingPlace = null;
  resetTrickUi();
  finishPlayerTurn(placedAt, res);
}

async function playAgain(rivalUid) {
  ui.seed = String(Date.now());
  ui.swapping = false;
  ui.swapHandId = null;
  ui.selected = null;
  ui.inspectId = null;
  ui.callout = '';
  ui.match = null;
  resetTrickUi();
  await prepareHands(rivalUid || ui.rival?.uid);
  ui.phase = 'setup';
  paint();
}

function onTrickTap(id, cardId) {
  const card = allKnownCards().find(c => c.id === (cardId || ui.selected || ui.inspectId));
  if (card) { ui.selected = card.owner === 'player' || ui.match?.playerHand.some(c => c.id === card.id) ? card.id : ui.selected; ui.inspectId = card.id; }
  if (ui.phase !== 'play' || !ui.match) { paint(); return; }
  if (ui.busy || ui.match.turn !== 'player' || ui.smudgePickMode) { paint(); return; }
  if (!card?.trick) { ctx.toast('That follower carries no Parish Trick.'); paint(); return; }
  const bag = trickBag(ui.match, 'player');
  if (bag.usedBy?.[card.id]) { ctx.toast('That follower\'s trick is already spent.'); paint(); return; }
  if (id === 'smudge' || id === 'upside') {
    const res = armTrick(ui.match, 'player', id, card.id);
    if (!res.ok) ctx.toast(res.error);
    paint();
    return;
  }
  if (!trickAvailable(ui.match, 'player', id, card.id) && bag.armedCard !== card.id) { ctx.toast('That trick cannot be used yet.'); paint(); return; }
  if (bag.armed === id && bag.armedCard === card.id) {
    bag.armed = null;
    bag.armedCard = null;
  } else {
    bag.armed = id;
    bag.armedCard = card.id;
  }
  ui.switchPick = null;
  paint();
}

function onBoardTarget(cellIndex) {
  const m = ui.match;
  const bag = trickBag(m, 'player');
  const cell = m.board[cellIndex];
  if (bag.armed === 'pin') {
    const res = pinCard(m, 'player', cellIndex, bag.armedCard);
    if (!res.ok) { ctx.toast(res.error); return; }
    bag.armed = null;
    bag.armedCard = null;
    ui.callout = 'Pinned down';
    paint();
    return;
  }
  if (bag.armed === 'curdle') {
    const weirdTap = m.weird && cellIndex === m.weird.cell && (!cell.card || cell.card.owner !== 'player');
    const res = cell.card && cell.card.owner === 'rival'
      ? curdleTarget(m, 'player', { cell: cellIndex, cardId: bag.armedCard })
      : weirdTap || (m.weird && cellIndex === m.weird.cell)
        ? curdleTarget(m, 'player', { weird: true, cardId: bag.armedCard })
        : { ok: false, error: 'Hex a rival Polaroid, or the Weird Spot.' };
    if (!res.ok) { ctx.toast(res.error); return; }
    bag.armed = null;
    bag.armedCard = null;
    ui.callout = res.events[0]?.weird ? 'Weird Spot soured' : 'Curdled';
    paint();
    return;
  }
  if (bag.armed === 'switch') {
    if (!cell.card) { ctx.toast('Pick a Polaroid on the board.'); return; }
    if (ui.switchPick == null) { ui.switchPick = cellIndex; paint(); return; }
    const res = switchCards(m, 'player', ui.switchPick, cellIndex, bag.armedCard);
    if (!res.ok) { ctx.toast(res.error); ui.switchPick = null; paint(); return; }
    bag.armed = null;
    bag.armedCard = null;
    ui.switchPick = null;
    ui.callout = 'Board switched';
    paint();
  }
}

function splatCardId(node) {
  return node?.closest?.('[data-splat]')?.dataset?.splat || null;
}

function showTrickPop(cardId) {
  if (!ui || !cardId) return;
  const card = allKnownCards().find(c => c.id === cardId);
  if (!card?.trick) { closeTrickPop(); return; }
  ui.trickPop = cardId;
  const html = trickPopHTML(card);
  const pop = $('pbTrickPop');
  if (pop) pop.outerHTML = html;
  else root()?.querySelector('.pb-shell')?.insertAdjacentHTML('beforeend', html);
  placeTrickPop();
}

function openTrickPop(cardId) {
  showTrickPop(cardId);
}

function closeTrickPop() {
  if (!ui?.trickPop) return;
  ui.trickPop = null;
  const pop = $('pbTrickPop');
  if (pop) pop.remove();
}

function placeTrickPop() {
  const pop = $('pbTrickPop');
  if (!pop || !ui?.trickPop) return;
  const anchor = root()?.querySelector(`[data-splat="${CSS.escape(ui.trickPop)}"]`);
  if (!anchor) { pop.hidden = true; return; }
  pop.hidden = false;
  const r = anchor.getBoundingClientRect();
  const pw = pop.offsetWidth || 240;
  const ph = pop.offsetHeight || 140;
  let left = r.right + 8;
  let top = r.top - 4;
  if (left + pw > window.innerWidth - 8) left = r.left - pw - 8;
  if (left < 8) left = Math.max(8, Math.min(r.left, window.innerWidth - pw - 8));
  if (top + ph > window.innerHeight - 8) top = window.innerHeight - ph - 8;
  if (top < 8) top = 8;
  pop.style.left = `${Math.round(left)}px`;
  pop.style.top = `${Math.round(top)}px`;
}

let popCloseTimer = 0;
function schedulePopClose() {
  clearTimeout(popCloseTimer);
  popCloseTimer = setTimeout(() => {
    const pop = $('pbTrickPop');
    if (pop?.matches(':hover') || root()?.querySelector('.pb-splat:hover, .pb-splat:focus')) return;
    closeTrickPop();
  }, 180);
}

function onParishClick(e) {
  if (!ui) return;
  if (e.target.closest('[data-music-toggle]')) return;
  const back = e.target.closest('#pbBack, #pbBack2');
  if (back) { closeParish(); return; }
  const splat = e.target.closest('[data-splat]');
  if (splat) {
    e.preventDefault();
    e.stopPropagation();
    const id = splat.dataset.splat;
    const card = allKnownCards().find(c => c.id === id);
    if (ui.trickPop === id && card && canArmFromPop(card)) {
      const trickId = card.trick.id === 'fullSmudge' ? 'smudge' : card.trick.id;
      onTrickTap(trickId, id);
      ui.trickPop = id;
      paint();
      return;
    }
    openTrickPop(id);
    return;
  }
  if (!e.target.closest('#pbTrickPop')) closeTrickPop();
  const trickBtn = e.target.closest('[data-trick]');
  if (trickBtn) { onTrickTap(trickBtn.dataset.trick, trickBtn.dataset.trickCard); ui.trickPop = trickBtn.dataset.trickCard; paint(); return; }
  if (e.target.closest('#pbInkConfirm')) { confirmSmudge(); return; }
  const ink = e.target.closest('[data-ink]');
  if (ink && ui.smudgePickMode) {
    const edge = ink.dataset.ink;
    const need = trickBag(ui.match, 'player').smudgeCount;
    if (ui.smudgePick.includes(edge)) ui.smudgePick = ui.smudgePick.filter(x => x !== edge);
    else if (ui.smudgePick.length < need) ui.smudgePick = ui.smudgePick.concat(edge);
    else ui.smudgePick = ui.smudgePick.slice(1).concat(edge);
    paint();
    return;
  }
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
    ui.inspectId = id;
    ui.inspectTrick = null;
    if (ui.playerPack.hand.some(c => c.id === id)) { ui.swapHandId = id; paint(); return; }
    if (ui.swapHandId && ui.playerPack.bench.some(c => c.id === id)) {
      const next = swapIntoHand(ui.playerPack.hand, ui.playerPack.bench, ui.swapHandId, id);
      if (next.ok) { ui.playerPack.hand = next.hand; ui.playerPack.bench = next.bench; }
      ui.swapHandId = null;
      paint();
    } else paintInspect();
    return;
  }

  if (ui.phase === 'setup') {
    const cardBtn = e.target.closest('[data-card]');
    if (cardBtn) { ui.inspectId = cardBtn.dataset.card; ui.inspectTrick = null; paint(); }
    return;
  }

  if (ui.phase !== 'play' || ui.busy) {
    const peek = e.target.closest('[data-card]');
    if (peek) { ui.inspectId = peek.dataset.card; ui.inspectTrick = null; paintInspect(); }
    return;
  }

  const bag = trickBag(ui.match, 'player');
  const sq = e.target.closest('[data-cell]');
  if (sq && ['pin', 'curdle', 'switch'].includes(bag.armed)) {
    onBoardTarget(+sq.dataset.cell);
    return;
  }

  const handCard = e.target.closest('.pb-side-you .pb-hand [data-card]');
  if (handCard) { ui.selected = handCard.dataset.card; ui.inspectId = handCard.dataset.card; ui.inspectTrick = null; paint(); return; }
  const anyCard = e.target.closest('[data-card]');
  if (anyCard) {
    ui.inspectId = anyCard.dataset.card;
    ui.inspectTrick = null;
    const own = ui.match.playerHand.some(c => c.id === anyCard.dataset.card) || ui.match.board.some(c => c.card?.id === anyCard.dataset.card && c.card.owner === 'player');
    if (own) ui.selected = anyCard.dataset.card;
    paint();
    return;
  }
  if (sq && !sq.classList.contains('filled')) onPlayerPlace(+sq.dataset.cell);
}

function onParishHover(e) {
  if (!ui) return;
  const splat = e.target.closest('[data-splat]');
  if (splat) {
    clearTimeout(popCloseTimer);
    if (ui.trickPop !== splat.dataset.splat) openTrickPop(splat.dataset.splat);
    return;
  }
  if (e.target.closest('#pbTrickPop')) {
    clearTimeout(popCloseTimer);
    return;
  }
  if (typeof matchMedia === 'function' && matchMedia('(hover: none)').matches) return;
  const sq = e.target.closest('.pb-sq.placeable');
  root()?.querySelectorAll('.pb-sq.place-hover').forEach(el => el.classList.remove('place-hover'));
  if (sq) sq.classList.add('place-hover');
  const cardBtn = e.target.closest('[data-card]');
  if (!cardBtn) return;
  const id = cardBtn.dataset.card;
  if (ui.inspectId === id) return;
  ui.inspectId = id;
  ui.inspectTrick = null;
  paintInspect();
}

function onParishHoverOut(e) {
  if (!ui) return;
  const leavingSplat = e.target.closest?.('[data-splat]');
  const leavingPop = e.target.closest?.('#pbTrickPop');
  if (!leavingSplat && !leavingPop) return;
  const next = e.relatedTarget;
  if (next && (next.closest?.('[data-splat]') || next.closest?.('#pbTrickPop'))) return;
  schedulePopClose();
}

export function bindParish(options) {
  ctx = options;
  const el = root();
  if (!el) return;
  el.addEventListener('click', onParishClick);
  el.addEventListener('mouseover', onParishHover);
  el.addEventListener('mouseout', onParishHoverOut);
  el.addEventListener('focusin', e => {
    const splat = e.target.closest?.('[data-splat]');
    if (splat) openTrickPop(splat.dataset.splat);
  });
  el.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeTrickPop();
    const splat = e.target.closest?.('[data-splat]');
    if (splat && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      openTrickPop(splat.dataset.splat);
    }
  });
  el.addEventListener('change', e => {
    if (e.target?.id === 'pbRivalPick' && ui?.phase === 'done') playAgain(e.target.value);
  });
  window.addEventListener('resize', () => placeTrickPop());
}

export { openParishBoard, closeParish };
