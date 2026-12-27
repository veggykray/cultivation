// Presentation prefs that sit beside the hall book: sound effects and moving Polaroids.
// Daylight / UV Dark stays in theme.js. The hall wireless stays in music.js.

export const SFX_MUTE_KEY = 'cv:sfxMuted';
export const POLAROIDS_KEY = 'cv:movingPolaroids';
export const PREFS_EVENT = 'cv-prefs';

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

export function readSfxMuted(storage = globalThis.localStorage) {
  return readFlag(SFX_MUTE_KEY, false, storage);
}

export function writeSfxMuted(muted, storage = globalThis.localStorage) {
  return writeFlag(SFX_MUTE_KEY, muted, storage);
}

export function isSfxMuted(storage = globalThis.localStorage) {
  return readSfxMuted(storage);
}

export function setSfxMuted(muted, storage = globalThis.localStorage) {
  const next = writeSfxMuted(muted, storage);
  try {
    globalThis.document?.dispatchEvent?.(new CustomEvent(PREFS_EVENT, { detail: { sfxMuted: next } }));
  } catch {}
  return next;
}

export function readMovingPolaroids(storage = globalThis.localStorage) {
  return readFlag(POLAROIDS_KEY, true, storage);
}

export function writeMovingPolaroids(on, storage = globalThis.localStorage) {
  return writeFlag(POLAROIDS_KEY, on, storage);
}

export function movingPolaroidsOn(storage = globalThis.localStorage) {
  return readMovingPolaroids(storage);
}

export function setMovingPolaroids(on, storage = globalThis.localStorage) {
  const next = writeMovingPolaroids(on, storage);
  try {
    globalThis.document?.dispatchEvent?.(new CustomEvent(PREFS_EVENT, { detail: { movingPolaroids: next } }));
  } catch {}
  return next;
}

export function multiplayerReady({ mode, claude } = {}) {
  if (mode === 'shared') return true;
  return !!(claude && typeof claude.use === 'function');
}

export function multiplayerNotice() {
  return 'This copy of the valley is not wired for other players. The shared book only opens on a host that keeps it. You can still keep a hall against the rival AI cults.';
}
