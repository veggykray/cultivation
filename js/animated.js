// Polaroids that move when enlarged. Every follower, spirit and leader can have
// one silent looping clip at assets/animated/<id>.mp4, where id is the portrait,
// spirit or leader id. To add one, drop the file in. With no file, the lightbox
// just keeps the still. The itch.io build stores those clips in
// assets/animated-pack/; GitHub Pages keeps the plain mp4 files.
import { movingPolaroidsOn, PREFS_EVENT } from './prefs.js';

export const PACK_INDEX_URL = 'assets/animated-pack/index.json';

export function clipFor(src) {
  const id = /assets\/(?:portraits\/[a-z]+|spirits|leaders)\/([a-z0-9-]+)\.(?:webp|jpg)$/.exec(src || '')?.[1];
  return id ? `assets/animated/${id}.mp4` : null;
}

let indexPromise = null;
const blobUrls = new Map();
const packBuffers = new Map();
const pending = new Map();

export function resetClipResolution() {
  indexPromise = null;
  for (const url of blobUrls.values()) {
    try { URL.revokeObjectURL(url); } catch {}
  }
  blobUrls.clear();
  packBuffers.clear();
  pending.clear();
}

function packUrl(pack) {
  return `assets/animated-pack/${pack}`;
}

async function loadPackIndex(fetchImpl) {
  if (!indexPromise) {
    indexPromise = (async () => {
      try {
        const res = await fetchImpl(PACK_INDEX_URL);
        if (!res.ok) return null;
        const data = await res.json();
        return data && typeof data === 'object' ? data : null;
      } catch {
        return null;
      }
    })();
  }
  return indexPromise;
}

function entryFor(index, clip) {
  const entry = index?.[clip];
  if (!entry || typeof entry !== 'object') return null;
  if (!entry.pack || !Number.isFinite(entry.offset) || !Number.isFinite(entry.length)) return null;
  return entry;
}

async function wholePack(pack, fetchImpl, already) {
  if (packBuffers.has(pack)) return packBuffers.get(pack);
  const res = already && already.ok && already.status === 200 ? already : await fetchImpl(packUrl(pack));
  if (!res.ok) throw new Error('animated pack missing');
  const buf = new Uint8Array(await res.arrayBuffer());
  packBuffers.set(pack, buf);
  return buf;
}

async function readPackedClip(entry, fetchImpl) {
  const start = entry.offset;
  const end = entry.offset + entry.length - 1;
  let ranged = null;
  try {
    ranged = await fetchImpl(packUrl(entry.pack), { headers: { Range: `bytes=${start}-${end}` } });
  } catch {
    ranged = null;
  }
  if (ranged?.status === 206) {
    const slice = new Uint8Array(await ranged.arrayBuffer());
    if (slice.byteLength === entry.length) return slice;
  }
  const pack = await wholePack(entry.pack, fetchImpl, ranged);
  if (start < 0 || entry.length < 0 || start + entry.length > pack.byteLength) {
    throw new Error('animated clip range is outside its pack');
  }
  return pack.subarray(start, start + entry.length);
}

export async function resolveClipSrc(clip, fetchImpl = globalThis.fetch?.bind(globalThis)) {
  if (!clip) return null;
  if (!fetchImpl) return clip;
  const index = await loadPackIndex(fetchImpl);
  if (!index) return clip;
  const entry = entryFor(index, clip);
  if (!entry) return clip;
  if (blobUrls.has(clip)) return blobUrls.get(clip);
  if (pending.has(clip)) return pending.get(clip);
  const job = (async () => {
    const bytes = await readPackedClip(entry, fetchImpl);
    const blob = new Blob([bytes], { type: entry.type || 'video/mp4' });
    const url = URL.createObjectURL(blob);
    blobUrls.set(clip, url);
    return url;
  })();
  pending.set(clip, job);
  try {
    return await job;
  } finally {
    pending.delete(clip);
  }
}

// Close-up plates (marked data-living) move where they stand. The clip is laid
// over the photograph only while the plate is on screen and only once it is
// really playing, so lists stay cheap and a missing clip leaves the still.
const wakeGen = new WeakMap();

async function wake(plate) {
  if (!movingPolaroidsOn()) return;
  const img = plate.querySelector('img');
  const clip = clipFor(img?.getAttribute('src'));
  if (!clip || plate.querySelector('video')) return;
  const gen = (wakeGen.get(plate) || 0) + 1;
  wakeGen.set(plate, gen);
  let src;
  try { src = await resolveClipSrc(clip); } catch { return; }
  if (!src || wakeGen.get(plate) !== gen) return;
  if (!plate.isConnected || plate.querySelector('video') || !movingPolaroidsOn()) return;
  const vid = document.createElement('video');
  vid.className = 'living';
  vid.muted = vid.loop = vid.playsInline = true;
  vid.setAttribute('playsinline', '');
  vid.setAttribute('muted', '');
  vid.setAttribute('aria-hidden', 'true');
  const fit = () => {
    const { filter, objectFit, objectPosition } = getComputedStyle(img);
    Object.assign(vid.style, {
      left: img.offsetLeft + 'px', top: img.offsetTop + 'px',
      width: img.offsetWidth + 'px', height: img.offsetHeight + 'px',
      filter, objectFit, objectPosition,
    });
  };
  vid.onplaying = () => { fit(); vid.classList.add('on'); };
  vid.onerror = () => { vid.sizes_?.disconnect(); vid.remove(); };
  vid.sizes_ = new ResizeObserver(fit);
  vid.sizes_.observe(img);
  vid.src = src;
  img.before(vid);   // before, not after: the plate-lost fallback must stay the image's next sibling
  vid.play().catch(() => {});
}
function rest(plate) {
  wakeGen.set(plate, (wakeGen.get(plate) || 0) + 1);
  const vid = plate.querySelector('video.living');
  if (!vid) return;
  vid.sizes_?.disconnect();
  vid.pause();
  vid.removeAttribute('src');
  vid.load();
  vid.remove();
}

export function restLivingPlates(root = document.body) {
  root.querySelectorAll?.('[data-living]').forEach(rest);
}

let watching = false;
export function watchLivingPlates(root = document.body) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!movingPolaroidsOn()) restLivingPlates(root);
  if (watching) return;
  watching = true;
  const seen = new IntersectionObserver(entries => {
    for (const e of entries) {
      if (e.isIntersecting) wake(e.target);
      else { rest(e.target); if (!e.target.isConnected) seen.unobserve(e.target); }
    }
  });
  const find = node => {
    if (node.nodeType !== 1) return;
    if (node.matches('[data-living]')) seen.observe(node);
    node.querySelectorAll('[data-living]').forEach(p => seen.observe(p));
  };
  find(root);
  new MutationObserver(list => list.forEach(m => m.addedNodes.forEach(find))).observe(root, { childList: true, subtree: true });
  document.addEventListener(PREFS_EVENT, () => {
    if (!movingPolaroidsOn()) { restLivingPlates(root); return; }
    root.querySelectorAll?.('[data-living]').forEach(plate => {
      const box = plate.getBoundingClientRect();
      if (box.width && box.height && box.bottom > 0 && box.top < (globalThis.innerHeight || 0)) wake(plate);
    });
  });
}
