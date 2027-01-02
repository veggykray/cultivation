// First-visit hints and stuck nudges. Copy lives in hints-data.js.
// Overlay only: the scrap is position:fixed and never enters page flow.

import {
  HINTS, HINT_DISMISS, HINT_MUTE, HINT_NUDGE_GAP_MS,
} from './hints-data.js';

export const HINTS_ON_KEY = 'cv:hintsOn';
export const HINTS_SEEN_KEY = 'cv:hintsSeen';
export const HINTS_NUDGE_AT_KEY = 'cv:hintsNudgeAt';

export { HINTS, HINT_DISMISS, HINT_MUTE, HINT_NUDGE_GAP_MS };

function readFlag(key, fallback, storage = globalThis.localStorage) {
  try {
    const raw = storage?.getItem?.(key);
    if (raw == null) return fallback;
    if (raw === '1' || raw === 'true') return true;
    if (raw === '0' || raw === 'false') return false;
    return JSON.parse(raw) === true;
  } catch {
    return fallback;
  }
}

function writeFlag(key, on, storage = globalThis.localStorage) {
  try { storage?.setItem?.(key, JSON.stringify(!!on)); } catch {}
  return !!on;
}

export function readHintsOn(storage = globalThis.localStorage) {
  return readFlag(HINTS_ON_KEY, true, storage);
}

export function writeHintsOn(on, storage = globalThis.localStorage) {
  return writeFlag(HINTS_ON_KEY, on, storage);
}

export function readHintsSeen(storage = globalThis.localStorage) {
  try {
    const raw = storage?.getItem?.(HINTS_SEEN_KEY);
    if (raw == null) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export function writeHintsSeen(ids, storage = globalThis.localStorage) {
  const next = [...new Set((ids || []).map(String))];
  try { storage?.setItem?.(HINTS_SEEN_KEY, JSON.stringify(next)); } catch {}
  return next;
}

export function markHintSeen(id, storage = globalThis.localStorage) {
  const seen = readHintsSeen(storage);
  if (!seen.includes(id)) seen.push(id);
  return writeHintsSeen(seen, storage);
}

export function resetHintsSeen(storage = globalThis.localStorage) {
  writeHintsSeen([], storage);
  try { storage?.removeItem?.(HINTS_NUDGE_AT_KEY); } catch {}
  return [];
}

export function readNudgeAt(storage = globalThis.localStorage) {
  try {
    const n = Number(storage?.getItem?.(HINTS_NUDGE_AT_KEY));
    return Number.isFinite(n) ? n : 0;
  } catch {
    return 0;
  }
}

export function writeNudgeAt(at, storage = globalThis.localStorage) {
  try { storage?.setItem?.(HINTS_NUDGE_AT_KEY, String(at || 0)); } catch {}
  return at || 0;
}

export function sentenceCount(text) {
  return String(text || '').split(/(?<=[.!?])\s+/).filter(Boolean).length;
}

export function validateHints(hints = HINTS) {
  const errors = [];
  if (!Array.isArray(hints) || hints.length < 20 || hints.length > 30) {
    errors.push(`expected 20-30 hints, got ${hints?.length ?? 0}`);
  }
  const ids = new Set();
  for (const hint of hints || []) {
    if (!hint?.id) errors.push('hint missing id');
    else if (ids.has(hint.id)) errors.push(`duplicate id ${hint.id}`);
    else ids.add(hint.id);
    if (hint?.kind !== 'visit' && hint?.kind !== 'nudge') errors.push(`${hint?.id || '?'} kind`);
    if (!hint?.trigger) errors.push(`${hint?.id || '?'} trigger`);
    if (!hint?.target) errors.push(`${hint?.id || '?'} target`);
    const text = String(hint?.text || '').trim();
    if (!text) errors.push(`${hint?.id || '?'} empty text`);
    const n = sentenceCount(text);
    if (n < 1 || n > 2) errors.push(`${hint?.id || '?'} should be 1-2 sentences`);
    if (/\b(color|favor|organize|center)\b/i.test(text)) errors.push(`${hint?.id || '?'} US spelling`);
  }
  if (HINT_DISMISS !== 'Righto') errors.push('dismiss copy');
  if (!/no more hints/i.test(HINT_MUTE)) errors.push('mute copy');
  return { ok: errors.length === 0, errors };
}

export function hintsBlocked(ctx = {}) {
  if (ctx.opening) return true;
  if (ctx.minigame) return true;
  if (ctx.settings) return true;
  if (ctx.testRoom) return true;
  if (ctx.lightbox) return true;
  return false;
}

function seenHas(seen, id) {
  return (seen || []).includes(id);
}

export function visitMatches(hint, ctx = {}) {
  if (!hint || hint.kind !== 'visit') return false;
  const t = hint.trigger;
  if (t === 'menu-campaign') return !!ctx.menu && !ctx.cult;
  if (t === 'founding-leader') return !!ctx.founding && !!ctx.hasLeaderGrid;
  if (t === 'founding-roll') return !!ctx.founding && !!ctx.hasFoundStats;
  if (t === 'founding-town') return !!ctx.founding && !!ctx.hasZonePick;
  if (t === 'chapter-brief') return !!ctx.briefing;
  if (!ctx.cult || ctx.menu || ctx.founding) return false;
  if (t === 'hall-hub') return ctx.tab === 'cult' && ctx.hallPage === 'hub' && !ctx.modal && !ctx.sheet;
  if (t === 'map-start') return ctx.tab === 'map' && !ctx.modal && !ctx.sheet;
  if (t === 'map-nearby') return ctx.tab === 'map' && !ctx.modal && !ctx.sheet;
  if (t === 'map-walk') return !!ctx.walkBtn && !ctx.pitch;
  if (t === 'map-enter') return !!ctx.discBtn && !ctx.pitch;
  if (t === 'pitch-talk') return !!ctx.pitch;
  if (t === 'pace-words') return ctx.tab === 'map' && !!ctx.paceWords && !ctx.modal && !ctx.sheet;
  if (t === 'daily-ready') return !!ctx.dailyReady && !!ctx.dailyHud && !ctx.menu && !ctx.founding && !ctx.modal && !ctx.sheet;
  if (t === 'hall-followers') return ctx.tab === 'cult' && ctx.hallPage === 'followers' && !ctx.modal;
  if (t === 'hall-jobs') return ctx.tab === 'cult' && ctx.hallPage === 'jobs' && !ctx.modal;
  if (t === 'hall-turf') return ctx.tab === 'cult' && ctx.hallPage === 'turf' && !ctx.modal;
  if (t === 'hall-rites') return ctx.tab === 'cult' && ctx.hallPage === 'rites' && !ctx.modal;
  if (t === 'yard') return ctx.tab === 'yard' && !ctx.modal;
  if (t === 'followers-tab') return ctx.tab === 'cards' && !ctx.modal;
  if (t === 'rivals') return ctx.tab === 'rivals' && !ctx.modal;
  if (t === 'fog-scout') return ctx.tab === 'map' && !!ctx.scoutFog && !ctx.modal && !ctx.sheet;
  return false;
}

export function nudgeMatches(hint, ctx = {}) {
  if (!hint || hint.kind !== 'nudge') return false;
  if (!ctx.cult || ctx.menu || ctx.founding || ctx.modal || ctx.sheet || ctx.pitch) return false;
  const play = Number(ctx.playMs) || 0;
  const t = hint.trigger;
  if (t === 'nudge-approaches') return play >= 90_000 && ctx.wordsLeft > 0 && ctx.wordsLeft === ctx.wordsBudget;
  if (t === 'nudge-recruit') return play >= 120_000 && (ctx.recruited || 0) <= 0;
  if (t === 'nudge-turf') return play >= 150_000 && (ctx.spots || 0) <= 0;
  if (t === 'nudge-travel') return play >= 120_000 && ctx.travelLeft > 0 && ctx.travelLeft === ctx.travelBudget;
  if (t === 'nudge-chapter') return !!ctx.campaign && !!ctx.chapterOpened;
  if (t === 'nudge-daily') return play >= 90_000 && !!ctx.dailyReady;
  if (t === 'nudge-cash') return play >= 90_000 && (ctx.cash || 0) < (ctx.cashLowAt || 25);
  return false;
}

export function firstVisitHint(ctx = {}, seen = [], enabled = true, hints = HINTS) {
  if (!enabled || hintsBlocked(ctx)) return null;
  return (hints || []).find(h => h.kind === 'visit' && !seenHas(seen, h.id) && visitMatches(h, ctx)) || null;
}

export function stuckNudge(ctx = {}, seen = [], enabled = true, lastNudgeAt = 0, now = Date.now(), hints = HINTS) {
  if (!enabled || hintsBlocked(ctx)) return null;
  if (ctx.showing) return null;
  if (lastNudgeAt && now - lastNudgeAt < HINT_NUDGE_GAP_MS) return null;
  return (hints || []).find(h => h.kind === 'nudge' && !seenHas(seen, h.id) && nudgeMatches(h, ctx)) || null;
}

export function pickHint(ctx = {}, state = {}, hints = HINTS) {
  const enabled = state.enabled !== false;
  const seen = state.seen || [];
  const visit = firstVisitHint(ctx, seen, enabled, hints);
  if (visit) return visit;
  return stuckNudge(ctx, seen, enabled, state.lastNudgeAt || 0, state.now || Date.now(), hints);
}

function hintRoot() {
  return globalThis.document?.getElementById?.('hintLayer') || null;
}

function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}

function rectsOverlap(a, b, gap = 6) {
  return !(a.right + gap < b.left || a.left - gap > b.right || a.bottom + gap < b.top || a.top - gap > b.bottom);
}

function placeScrap(scrap, pin, target) {
  const vw = globalThis.innerWidth || 390;
  const vh = globalThis.innerHeight || 844;
  const pad = 8;
  const scrapW = Math.min(248, vw - pad * 2);
  scrap.style.width = scrapW + 'px';
  const scrapH = scrap.offsetHeight || 120;
  let left = pad;
  let top = Math.max(pad, vh - scrapH - 72);
  let pinX = left + scrapW / 2;
  let pinY = top;
  let pinRot = 0;
  if (target) {
    const r = target.getBoundingClientRect();
    const large = target.id === 'mapc' || r.height > vh * 0.45;
    const cx = large ? clamp(r.left + Math.min(r.width * 0.5, 160), pad + 20, vw - pad - 20) : r.left + r.width / 2;
    const cy = large ? clamp(r.top + Math.min(r.height * 0.42, 180), pad + 20, vh - pad - 20) : r.top + r.height / 2;
    const candidates = large
      ? (target.id === 'mapc'
        ? [
            { left: pad, top: clamp(vh - scrapH - 72, pad, vh - scrapH - pad), side: 'below' },
            { left: clamp((vw - scrapW) / 2, pad, vw - scrapW - pad), top: clamp(vh - scrapH - 72, pad, vh - scrapH - pad), side: 'below' },
          ]
        : [
            { left: clamp((vw - scrapW) / 2, pad, vw - scrapW - pad), top: pad + 52, side: 'below' },
            { left: clamp(cx - scrapW / 2, pad, vw - scrapW - pad), top: r.top - scrapH - 16, side: 'above' },
            { left: pad, top: clamp(vh - scrapH - 72, pad, vh - scrapH - pad), side: 'below' },
          ])
      : (cy > vh * 0.5
        ? [
            { left: clamp(cx - scrapW / 2, pad, vw - scrapW - pad), top: r.top - scrapH - 16, side: 'above' },
            { left: clamp(cx - scrapW / 2, pad, vw - scrapW - pad), top: r.bottom + 16, side: 'below' },
            { left: r.right + 14, top: clamp(cy - scrapH / 2, pad, vh - scrapH - pad), side: 'left' },
            { left: r.left - scrapW - 14, top: clamp(cy - scrapH / 2, pad, vh - scrapH - pad), side: 'right' },
          ]
        : [
            { left: clamp(cx - scrapW / 2, pad, vw - scrapW - pad), top: r.bottom + 16, side: 'below' },
            { left: clamp(cx - scrapW / 2, pad, vw - scrapW - pad), top: r.top - scrapH - 16, side: 'above' },
            { left: r.right + 14, top: clamp(cy - scrapH / 2, pad, vh - scrapH - pad), side: 'left' },
            { left: r.left - scrapW - 14, top: clamp(cy - scrapH / 2, pad, vh - scrapH - pad), side: 'right' },
          ]);
    const fits = box => box.left >= pad && box.top >= pad && box.left + scrapW <= vw - pad && box.top + scrapH <= vh - pad;
    const chosen = candidates.find(box => fits(box) && (large || !rectsOverlap({
      left: box.left, top: box.top, right: box.left + scrapW, bottom: box.top + scrapH,
    }, r))) || candidates.find(fits) || {
      left: clamp(cx - scrapW / 2, pad, vw - scrapW - pad),
      top: pad + 52,
      side: 'below',
    };
    left = chosen.left;
    top = chosen.top;
    if (r.top > vh - 8) {
      pinX = clamp(cx, left + 16, left + scrapW - 16);
      pinY = top + scrapH - 2;
      pinRot = 0;
    } else if (chosen.side === 'below') {
      pinX = clamp(cx, left + 16, left + scrapW - 16);
      pinY = top - 10;
      pinRot = 180;
    } else if (chosen.side === 'above') {
      pinX = clamp(cx, left + 16, left + scrapW - 16);
      pinY = top + scrapH - 2;
      pinRot = 0;
    } else if (chosen.side === 'left') {
      pinX = left - 8;
      pinY = clamp(cy, top + 12, top + scrapH - 12);
      pinRot = 90;
    } else {
      pinX = left + scrapW - 4;
      pinY = clamp(cy, top + 12, top + scrapH - 12);
      pinRot = -90;
    }
  }
  scrap.style.left = Math.round(left) + 'px';
  scrap.style.top = Math.round(top) + 'px';
  if (pin) {
    pin.hidden = !target;
    pin.style.left = Math.round(pinX) + 'px';
    pin.style.top = Math.round(pinY) + 'px';
    pin.style.transform = `rotate(${pinRot}deg)`;
  }
}

export function createHintUi({
  getContext,
  storage = globalThis.localStorage,
  now = () => Date.now(),
} = {}) {
  let current = null;
  let playStarted = 0;
  let startLiving = null;
  let startZones = null;
  let bound = false;

  function playMs() {
    if (!playStarted) return 0;
    return Math.max(0, now() - playStarted);
  }

  function notePlay(ctx) {
    if (!ctx?.cult || ctx.opening || ctx.minigame) return;
    if (!playStarted) playStarted = now();
    if (startLiving == null && Number.isFinite(ctx.living)) startLiving = ctx.living;
    if (startZones == null && Number.isFinite(ctx.unlockedCount)) startZones = ctx.unlockedCount;
  }

  function enrich(ctx) {
    const next = { ...ctx, playMs: playMs() };
    if (startLiving != null) next.recruited = Math.max(0, (ctx.living || 0) - startLiving);
    if (startZones != null) next.chapterOpened = (ctx.unlockedCount || 0) > startZones;
    next.showing = !!current;
    return next;
  }

  function hide() {
    const root = hintRoot();
    if (!root) return;
    root.hidden = true;
    root.classList.remove('on');
    root.innerHTML = '';
    current = null;
  }

  function paint(hint) {
    const root = hintRoot();
    if (!root || !hint) { hide(); return; }
    current = hint;
    root.hidden = false;
    root.classList.add('on');
    root.innerHTML = `<div class="hint-scrap" role="status" aria-live="polite">
      <p class="hint-copy">${String(hint.text).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))}</p>
      <div class="hint-actions">
        <button type="button" class="hint-ok" id="hintOk">${HINT_DISMISS}</button>
        <button type="button" class="hint-mute" id="hintMute">${HINT_MUTE}</button>
      </div>
    </div>
    <div class="hint-pin" id="hintPin" aria-hidden="true"></div>`;
    const scrap = root.querySelector('.hint-scrap');
    const pin = root.querySelector('.hint-pin');
    const target = hint.target ? globalThis.document.querySelector(hint.target) : null;
    placeScrap(scrap, pin, target);
    root.querySelector('#hintOk')?.addEventListener('click', e => {
      e.preventDefault();
      e.stopPropagation();
      dismissCurrent();
    });
    root.querySelector('#hintMute')?.addEventListener('click', e => {
      e.preventDefault();
      e.stopPropagation();
      writeHintsOn(false, storage);
      if (current) markHintSeen(current.id, storage);
      hide();
    });
  }

  function dismissCurrent() {
    if (!current) return;
    markHintSeen(current.id, storage);
    if (current.kind === 'nudge') writeNudgeAt(now(), storage);
    hide();
    queueMicrotask(() => maybeShow());
  }

  function maybeShow() {
    const enabled = readHintsOn(storage);
    const raw = typeof getContext === 'function' ? getContext() : {};
    notePlay(raw);
    const ctx = enrich(raw);
    if (!enabled || hintsBlocked(ctx)) { hide(); return null; }
    if (current) {
      const still = current.kind === 'visit' ? visitMatches(current, ctx) : nudgeMatches(current, ctx);
      const better = current.kind === 'visit' ? firstVisitHint(ctx, readHintsSeen(storage), enabled) : null;
      if (!still || hintsBlocked(ctx) || (better && better.id !== current.id)) hide();
      else {
        const scrap = hintRoot()?.querySelector('.hint-scrap');
        const pin = hintRoot()?.querySelector('.hint-pin');
        const target = current.target ? globalThis.document.querySelector(current.target) : null;
        if (scrap) placeScrap(scrap, pin, target);
        return current;
      }
    }
    const hint = pickHint(ctx, {
      enabled,
      seen: readHintsSeen(storage),
      lastNudgeAt: readNudgeAt(storage),
      now: now(),
    });
    if (!hint) { hide(); return null; }
    paint(hint);
    globalThis.requestAnimationFrame?.(() => {
      if (current?.id !== hint.id) return;
      const scrap = hintRoot()?.querySelector('.hint-scrap');
      const pin = hintRoot()?.querySelector('.hint-pin');
      const target = hint.target ? globalThis.document.querySelector(hint.target) : null;
      if (scrap) placeScrap(scrap, pin, target);
    });
    return hint;
  }

  function bind() {
    if (bound) return;
    bound = true;
    const reanchor = () => { if (current) maybeShow(); };
    globalThis.addEventListener?.('resize', reanchor);
    globalThis.document?.addEventListener?.('scroll', reanchor, true);
    const watch = globalThis.document?.getElementById?.('parish');
    const opening = globalThis.document?.getElementById?.('openingScene');
    if (typeof MutationObserver === 'function') {
      const obs = new MutationObserver(() => maybeShow());
      if (watch) obs.observe(watch, { attributes: true, attributeFilter: ['class', 'hidden'] });
      if (opening) obs.observe(opening, { attributes: true, attributeFilter: ['class', 'hidden'] });
    }
  }

  return {
    maybeShow,
    hide,
    bind,
    current: () => current,
    playMs,
    resetSession() {
      playStarted = 0;
      startLiving = null;
      startZones = null;
    },
  };
}
