// Pluggable portrait provider.
//
// Default: the local manifest at data/portraits.json (240 Polaroid plates today).
// Later: set CONFIG.portraitProvider to PORTRAIT_PROVIDER_HOOK.remote and fill in
// a library URL plus an on-demand generate URL. The UI only ever asks for
// { id, path } and never learns which provider answered.
//
// Remote contract (no secrets in the repo — pass headers at runtime):
//   GET  libraryUrl?tier=rare&exclude=rare-001,rare-002
//        -> { portraits: [{ id, tier, url }] }     // a growing cloud library
//   POST generateUrl  { tier, seed, exclude }
//        -> { id, tier, url }                      // one new plate, then keep it
// If the network fails or nothing comes back, assignment falls through to the
// local manifest so the hall still has a face.

let MANIFEST = null;

function index(list) {
  MANIFEST = Array.isArray(list) ? list : [];
}

function tryLoadSync() {
  if (MANIFEST) return;
  try {
    if (typeof process === 'undefined' || !process.versions?.node || !process.getBuiltinModule) return;
    const fs = process.getBuiltinModule('fs');
    const url = process.getBuiltinModule('url');
    const file = url.fileURLToPath(new URL('../data/portraits.json', import.meta.url));
    index(JSON.parse(fs.readFileSync(file, 'utf8')));
  } catch { /* browser, or the drawer is shut — callers use the plate-lost fallback */ }
}

export function getManifest() {
  if (!MANIFEST) tryLoadSync();
  return MANIFEST;
}

export function setManifest(list) { index(list || []); return MANIFEST; }

export async function loadManifest() {
  if (MANIFEST) return MANIFEST;
  tryLoadSync();
  if (MANIFEST) return MANIFEST;
  const res = await fetch(new URL('../data/portraits.json', import.meta.url));
  if (!res.ok) throw new Error('Portrait manifest answered ' + res.status);
  index(await res.json());
  return MANIFEST;
}

function hashStr(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h >>> 0;
}

export function poolFor(tier) {
  const man = getManifest() || [];
  return man.filter(p => p.tier === tier);
}

function genderFits(plateGender, want) {
  if (want !== 'm' && want !== 'f') return true;
  return plateGender === want || plateGender === 'any' || !plateGender;
}

// rand01 is a function returning [0, 1). One call, so the caller stays deterministic.
// usedIds are skipped while any plate of this tier is still spare.
// gender, when m or f, keeps male plates off female names and the other way round.
export function pickLocal(tier, rand01, usedIds = [], gender = null) {
  let pool = poolFor(tier);
  const u = typeof rand01 === 'function' ? rand01() : Number(rand01) || 0;
  if (!pool.length) return { id: null, tier, path: null, provider: 'fallback', n: u, gender: gender || 'any' };
  if (gender === 'm' || gender === 'f') {
    const gendered = pool.filter(p => genderFits(p.gender, gender));
    if (gendered.length) pool = gendered;
  }
  const used = new Set(usedIds || []);
  const free = pool.filter(p => !used.has(p.id));
  const choices = free.length ? free : pool;
  const rec = choices[Math.floor(u * choices.length) % choices.length];
  return { id: rec.id, tier: rec.tier, path: rec.path, provider: 'local-manifest', vibe: rec.vibe, setting: rec.setting, props: rec.props, gender: rec.gender || 'any' };
}

export function resolvePortrait(member) {
  const tier = member?.rarity || 'common';
  const provider = member?.portraitProvider;
  if (provider && provider !== 'local-manifest' && member?.portraitPath) {
    const id = typeof member.portrait === 'string' ? member.portrait : member.portrait?.id || 'remote';
    return { id, tier, path: member.portraitPath, provider };
  }
  const man = getManifest() || [];
  const id = typeof member?.portrait === 'string' ? member.portrait : member?.portrait?.id;
  if (id) {
    const hit = man.find(p => p.id === id);
    if (hit) return hit;
  }
  if (member?.portraitPath) return { id: id || 'custom', tier, path: member.portraitPath, provider: provider || 'custom' };
  const pool = man.filter(p => p.tier === tier);
  if (!pool.length) return { id: null, tier, path: null, provider: 'fallback' };
  const n = typeof member?.portrait === 'number' ? member.portrait : hashStr(String(member?.seed || member?.id || member?.name || 'plate'));
  return pool[Math.abs(n) % pool.length];
}

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function initials(name) {
  const parts = String(name || 'Unknown').replace(/["']/g, '').split(/\s+/).filter(w => /[A-Za-z]/.test(w[0] || ''));
  const letters = parts.slice(0, 2).map(w => w[0]).join('');
  return (letters || '?').toUpperCase();
}

// Markup for a tactile Polaroid. The plate-lost caption shows if the file 404s
// or the manifest never arrived (offline tests, a stuck drawer).
export function portraitHTML(member, opts = {}) {
  const ref = resolvePortrait(member || {});
  const tier = member?.rarity || ref?.tier || 'common';
  const name = member?.name || 'Unnamed';
  const alt = esc(`${name}, ${tier} portrait`);
  const lost = `<span class="plate-lost"${ref?.path ? ' hidden' : ''}><b>${esc(initials(name))}</b><small>plate lost</small></span>`;
  const label = `<span class="plab">${esc(tier)}</span>`;
  const zoom = opts.zoom !== false;
  const zoomAttrs = zoom && ref?.path
    ? ` data-photo-src="${esc(ref.path)}" data-photo-caption="${esc(name)}" data-photo-meta="${esc(tier)}" role="button" tabindex="0" aria-label="Enlarge photograph of ${alt}"`
    : '';
  if (!ref?.path) return `<span class="polaroid tier-${esc(tier)}">${lost}${label}</span>`;
  const loading = opts.eager ? 'eager' : 'lazy';
  return `<span class="polaroid${zoom ? ' photo-zoom' : ''} tier-${esc(tier)}"${zoomAttrs}${opts.living ? ' data-living' : ''}><img src="${esc(ref.path)}" alt="${alt}" loading="${loading}" width="240" height="320" onerror="this.classList.add('gone');var f=this.nextElementSibling;if(f)f.hidden=false">${lost}${label}</span>`;
}

// Documented hook. Copy this shape into CONFIG.portraitProvider to leave the
// local drawer and start a cloud library. UI and genMember stay put.
export const PORTRAIT_PROVIDER_HOOK = {
  modes: ['local-manifest', 'remote'],
  local: { id: 'local-manifest', remote: null },
  remote: {
    id: 'remote',
    remote: {
      libraryUrl: 'https://example.invalid/v1/portraits',
      generateUrl: 'https://example.invalid/v1/portraits/generate',
      headers: {},
    },
  },
  notes: [
    'libraryUrl grows: every generated plate should appear in later GETs.',
    'generateUrl is only called when the library has no spare plate of that tier.',
    'Pass auth in remote.headers at runtime. Do not commit secrets.',
    'A failed call falls back to data/portraits.json.',
  ],
};

async function fetchJson(url, options, ms = 2500) {
  const res = await fetch(url, { ...options, signal: AbortSignal.timeout(ms) });
  if (!res.ok) throw new Error(String(res.status));
  return res.json();
}

export function createRemoteProvider(remote = {}, localPick = pickLocal) {
  const library = new Map();
  return {
    id: 'remote',
    library,
    async assign({ tier, seed, usedIds = [], rand01 = Math.random, gender = null } = {}) {
      const used = new Set(usedIds || []);
      try {
        if (remote.libraryUrl) {
          const u = new URL(remote.libraryUrl);
          u.searchParams.set('tier', tier || 'common');
          if (gender === 'm' || gender === 'f' || gender === 'any') u.searchParams.set('gender', gender);
          if (used.size) u.searchParams.set('exclude', [...used].slice(0, 80).join(','));
          const data = await fetchJson(u, { headers: remote.headers || {} });
          for (const p of data.portraits || data || []) {
            if (p?.id && (p.url || p.path)) library.set(p.id, p);
          }
        }
        const free = [...library.values()].filter(p => {
          if ((p.tier || tier) !== tier || used.has(p.id)) return false;
          if (gender !== 'm' && gender !== 'f') return true;
          if (p.gender !== 'm' && p.gender !== 'f' && p.gender !== 'any') return false;
          return p.gender === gender || p.gender === 'any';
        });
        if (free.length) {
          const rec = free[Math.floor((typeof rand01 === 'function' ? rand01() : 0) * free.length) % free.length];
          return { id: rec.id, tier: rec.tier || tier, path: rec.url || rec.path, provider: 'remote-library', gender: rec.gender };
        }
        if (remote.generateUrl) {
          const rec = await fetchJson(remote.generateUrl, {
            method: 'POST',
            headers: { 'content-type': 'application/json', ...(remote.headers || {}) },
            body: JSON.stringify({ tier, seed: String(seed ?? ''), exclude: [...used], gender: gender || undefined }),
          });
          if (rec?.id && (rec.url || rec.path)) {
            library.set(rec.id, rec);
            return { id: rec.id, tier: rec.tier || tier, path: rec.url || rec.path, provider: 'remote-generate', gender: rec.gender };
          }
        }
      } catch { /* drawer in the cloud is shut; use the local plates */ }
      return localPick(tier, typeof rand01 === 'function' ? rand01 : () => rand01, usedIds, gender);
    },
  };
}

let remoteSingleton = null;
export function activeRemoteProvider(config) {
  if (!config || config.id !== 'remote') return null;
  if (!remoteSingleton) remoteSingleton = createRemoteProvider(config.remote || {});
  return remoteSingleton;
}

export async function assignPortraitAsync({ tier, seed, usedIds, config, gender = null }) {
  const provider = activeRemoteProvider(config);
  if (!provider) return null;
  const ref = await provider.assign({ tier, seed, usedIds, gender, rand01: () => (hashStr(String(seed) + ':' + (usedIds || []).length) % 10000) / 10000 });
  return ref?.path ? ref : null;
}
