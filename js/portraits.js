// Pluggable Polaroid portraits.
//
// Default provider: the local manifest at data/portraits.json (240 plates shipped
// with the game). The UI only ever asks this module for a portrait record
// { id, tier, path, vibe, setting, props }. Swap the provider and the cards,
// modals, roster and battle views do not change.
//
// Remote hook (on-demand generation + a growing cloud library):
//
//   import { configurePortraits, acquirePortrait } from './portraits.js';
//   configurePortraits({
//     provider: 'remote',
//     remote: {
//       // GET ?tier=mythic&exclude=mythic-001,mythic-002
//       // -> Portrait[]  or  { portraits: Portrait[] }
//       libraryUrl: 'https://example.test/api/portraits',
//       // POST { tier, seed, exclude } -> Portrait
//       // Portrait.path may be a CDN url. Called when the library has nothing free.
//       generateUrl: 'https://example.test/api/portraits/generate',
//       headers: { authorization: 'Bearer …' }, // from your own secret store
//     },
//   });
//   const plate = await acquirePortrait({ tier, seed, takenIds });
//
// If the remote library and the generator both fail, acquirePortrait falls
// back to the local manifest, then to a path-less fallback record so Node
// tests and a missing image never throw. Point manifestUrl at a larger JSON
// file (thousands of plates) and the same picker works without a UI rewrite.
//
// A Portrait is { id, tier, path, vibe, setting, props }. `path` is either a
// site-relative file ("assets/portraits/rare/rare-016.webp") or an absolute URL.

export const portraitConfig = {
  provider: 'local',
  manifestUrl: 'data/portraits.json',
  remote: null,
};

let cache = null;

function isNode() {
  return typeof process !== 'undefined' && !!process.versions?.node && typeof process.getBuiltinModule === 'function';
}

function mix(seed) {
  let h = 2166136261;
  const s = String(seed);
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

function unitRand(seed) {
  let a = mix(seed) || 1;
  return () => {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function readManifestSync() {
  if (!isNode()) return [];
  try {
    const fs = process.getBuiltinModule('fs');
    const path = process.getBuiltinModule('path');
    const { fileURLToPath } = process.getBuiltinModule('url');
    const file = path.join(path.dirname(fileURLToPath(import.meta.url)), '../data/portraits.json');
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return [];
  }
}

export function setManifest(list) {
  cache = Array.isArray(list) ? list.slice() : [];
  return cache;
}

export function getManifest() {
  if (cache) return cache;
  if (isNode()) {
    cache = readManifestSync();
    return cache;
  }
  return [];
}

export async function loadPortraits(url = portraitConfig.manifestUrl) {
  if (cache && cache.length) return cache;
  if (isNode()) {
    cache = readManifestSync();
    return cache;
  }
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error('manifest ' + res.status);
    const data = await res.json();
    cache = Array.isArray(data) ? data : (data.portraits || []);
  } catch {
    cache = cache || [];
  }
  return cache;
}

export function configurePortraits(cfg = {}) {
  if (cfg.provider) portraitConfig.provider = cfg.provider;
  if (cfg.manifestUrl) portraitConfig.manifestUrl = cfg.manifestUrl;
  if ('remote' in cfg) portraitConfig.remote = cfg.remote;
  if (cfg.manifest) setManifest(cfg.manifest);
  return portraitConfig;
}

function normalise(p, tier, source) {
  if (!p || typeof p !== 'object') return null;
  const path = p.path || p.url || '';
  return {
    id: String(p.id || `${source}-${tier}-${mix(path || tier).toString(36)}`),
    tier: p.tier || tier,
    path,
    vibe: p.vibe || '',
    setting: p.setting || '',
    props: p.props || '',
    fallback: !path,
    source,
  };
}

function fallbackPortrait(tier, seed) {
  return {
    id: `fallback-${tier}-${mix(seed).toString(36)}`,
    tier: tier || 'common',
    path: '',
    vibe: 'the plate never came back from the chemist',
    setting: 'unphotographed',
    props: '',
    fallback: true,
    source: 'fallback',
  };
}

// Pick from a tier pool. Skips ids in takenIds while any unused plate remains
// in that tier; only then does it reuse. `manifest` overrides the loaded library
// (pass [] to force the fallback, for tests).
export function pickPortrait({ tier = 'common', seed = 'x', takenIds = [], manifest } = {}) {
  const source = manifest ?? getManifest();
  const all = (source || []).filter(p => p && p.tier === tier);
  if (!all.length) return fallbackPortrait(tier, seed);
  const taken = new Set(takenIds || []);
  const free = all.filter(p => !taken.has(p.id));
  const pool = free.length ? free : all;
  const rand = unitRand(`plate:${tier}:${seed}:${free.length ? 'free' : 'reuse'}`);
  const picked = pool[Math.floor(rand() * pool.length)];
  return normalise(picked, tier, 'local');
}

async function remotePick({ tier, seed, takenIds }) {
  const remote = portraitConfig.remote;
  if (!remote || typeof fetch !== 'function') return null;
  const exclude = (takenIds || []).filter(Boolean);
  const headers = remote.headers || {};
  if (remote.libraryUrl) {
    const url = new URL(remote.libraryUrl);
    url.searchParams.set('tier', tier);
    if (exclude.length) url.searchParams.set('exclude', exclude.join(','));
    const res = await fetch(url, { headers });
    if (res.ok) {
      const body = await res.json();
      const list = Array.isArray(body) ? body : (body.portraits || []);
      const free = list.filter(p => p && (p.path || p.url) && !exclude.includes(p.id));
      if (free.length) {
        const rand = unitRand(`remote:${tier}:${seed}`);
        return normalise(free[Math.floor(rand() * free.length)], tier, 'remote');
      }
    }
  }
  if (remote.generateUrl) {
    const res = await fetch(remote.generateUrl, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...headers },
      body: JSON.stringify({ tier, seed, exclude }),
    });
    if (res.ok) {
      const one = await res.json();
      const plate = normalise(one.portrait || one, tier, 'remote');
      if (plate?.path) return plate;
    }
  }
  return null;
}

// Async entry the game uses when stamping a new member. Local by default.
// Remote failures (offline tests included) drop through to the manifest.
export async function acquirePortrait(opts = {}) {
  if (!cache) {
    try { await loadPortraits(); } catch { /* fallback below */ }
  }
  if (portraitConfig.provider === 'remote' && portraitConfig.remote) {
    try {
      const got = await remotePick(opts);
      if (got?.path) return got;
    } catch (err) {
      if (typeof console !== 'undefined') console.warn('Portrait remote failed; using the local library.', err?.message || err);
    }
  }
  return pickPortrait(opts);
}

export function portraitsForTier(tier) {
  return getManifest().filter(p => p.tier === tier);
}
