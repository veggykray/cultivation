// UV Dark: inspect the same stained zine under a forensic blacklight.
// Daylight stays the default weathered-paper look.

export const THEME_KEY = 'cv:uvDark';
export const THEME_EVENT = 'cv-theme';

export function readUvDark(storage = globalThis.localStorage) {
  try {
    const raw = storage?.getItem?.(THEME_KEY);
    if (raw == null) return false;
    if (raw === '1' || raw === 'true') return true;
    if (raw === '0' || raw === 'false') return false;
    return JSON.parse(raw) === true;
  } catch {
    return false;
  }
}

export function writeUvDark(on, storage = globalThis.localStorage) {
  try { storage?.setItem?.(THEME_KEY, JSON.stringify(!!on)); } catch {}
  return !!on;
}

export function uvDarkOn(root = globalThis.document) {
  return root?.documentElement?.getAttribute?.('data-theme') === 'uv';
}

export function themeToggleLabel(on) {
  return on ? 'Daylight' : 'UV Dark';
}

export function themeToggleText(on) {
  return on ? 'Day' : 'UV';
}

export function applyTheme(on, root = globalThis.document) {
  const html = root?.documentElement;
  if (!html) return !!on;
  if (on) html.setAttribute('data-theme', 'uv');
  else html.removeAttribute('data-theme');
  html.style.colorScheme = on ? 'dark' : 'light';
  const meta = root.querySelector?.('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', on ? '#0b0a12' : '#1e1914');
  try {
    root.dispatchEvent?.(new CustomEvent(THEME_EVENT, { detail: { uv: !!on } }));
  } catch {}
  return !!on;
}

export function syncThemeToggles(scope = globalThis.document) {
  const on = uvDarkOn();
  const label = themeToggleLabel(on);
  const text = themeToggleText(on);
  scope.querySelectorAll?.('[data-theme-toggle]').forEach(btn => {
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    btn.setAttribute('aria-label', label);
    btn.setAttribute('title', label);
    btn.textContent = text;
    btn.classList.toggle('on', on);
  });
}

export function themeToggleHTML() {
  const on = readUvDark();
  const label = themeToggleLabel(on);
  return `<button type="button" class="uv-btn${on ? ' on' : ''}" data-theme-toggle="1" aria-pressed="${on ? 'true' : 'false'}" aria-label="${label}" title="${label}">${themeToggleText(on)}</button>`;
}

export function setUvDark(on) {
  writeUvDark(on);
  applyTheme(on);
  syncThemeToggles();
  return !!on;
}

export function initTheme() {
  applyTheme(readUvDark());
  syncThemeToggles();
  document.addEventListener('click', e => {
    const btn = e.target.closest?.('[data-theme-toggle]');
    if (!btn) return;
    setUvDark(!uvDarkOn());
  });
}
