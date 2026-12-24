// Polaroids that move when enlarged. Every follower, spirit and leader can have
// one silent looping clip at assets/animated/<id>.mp4, where id is the portrait,
// spirit or leader id. To add one, drop the file in. With no file, the lightbox
// just keeps the still.
import { movingPolaroidsOn, PREFS_EVENT } from './prefs.js';
export function clipFor(src) {
  const id = /assets\/(?:portraits\/[a-z]+|spirits|leaders)\/([a-z0-9-]+)\.(?:webp|jpg)$/.exec(src || '')?.[1];
  return id ? `assets/animated/${id}.mp4` : null;
}

// Close-up plates (marked data-living) move where they stand. The clip is laid
// over the photograph only while the plate is on screen and only once it is
// really playing, so lists stay cheap and a missing clip leaves the still.
function wake(plate) {
  if (!movingPolaroidsOn()) return;
  const img = plate.querySelector('img');
  const clip = clipFor(img?.getAttribute('src'));
  if (!clip || plate.querySelector('video')) return;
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
  vid.sizes_ = new ResizeObserver(fit);
  vid.sizes_.observe(img);
  vid.src = clip;
  img.before(vid);   // before, not after: the plate-lost fallback must stay the image's next sibling
  vid.play().catch(() => {});
}
function rest(plate) {
  const vid = plate.querySelector('video.living');
  if (!vid) return;
  vid.sizes_.disconnect();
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
