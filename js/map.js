// Canvas parish survey drawn from bundled open data (BNG metres). No tile server needed.
import { tierPath } from './art.js';
import {
  WATERWAYS, LAND_WASHES, AMBIENT_LANDMARKS, classifySurveySymbol, closeZoomAlpha,
} from './cartography.js';
import { zoneIdForAnchor, campaignBossZone } from './towns.js';
import { pointRevealed, START_ZOOM } from './fog.js';

const INK = '#221a12';
const INK_SOFT = '#3a2c1e';
const VELLUM = '#cfc3a4';
const OCHRE = '#7a6540';
const TEAL_WASH = '#2a7a72';
const IRON_GALL = '#221a12';
const PEAT_UMBER = '#5e4f38';
const DEAD_MOSS = '#4f5742';
const SOOT_GREY = '#4a4640';
const SLATE_RIVER = '#3c4b52';
const DRIED_OCHRE = '#7a6540';

const RELIC_ASSETS = {
  parchment: 'assets/map/parchment-base.jpg',
  compass: 'assets/map/compass-rose.png',
  church: 'assets/map/icon-church.jpg',
  mill: 'assets/map/icon-mill.jpg',
  pub: 'assets/map/icon-pub.jpg',
  stones: 'assets/map/icon-stones.jpg',
  hall: 'assets/map/icon-hall.jpg',
  woods: 'assets/map/icon-woods.jpg',
  ruin: 'assets/map/icon-ruin.jpg',
  town: 'assets/map/icon-town.jpg',
};
const relicImages = Object.create(null);
const relicWaiters = [];
let relicEpoch = 0;
let relicLoadStarted = false;

function canLoadImages() {
  return typeof Image === 'function';
}
function relicImg(key) {
  const img = relicImages[key];
  return img && img.complete && (img.naturalWidth || img.width) ? img : null;
}
function notifyRelicWaiters(key) {
  relicEpoch += 1;
  for (const fn of relicWaiters) {
    try { fn(key); } catch { /* redraw hooks must not break loading */ }
  }
}
function loadRelicImages(onReady) {
  if (onReady) relicWaiters.push(onReady);
  if (!canLoadImages()) return;
  if (relicLoadStarted) {
    if (Object.keys(relicImages).length) onReady?.();
    return;
  }
  relicLoadStarted = true;
  for (const [key, src] of Object.entries(RELIC_ASSETS)) {
    try {
      const img = new Image();
      img.decoding = 'async';
      img.onload = () => {
        relicImages[key] = img;
        notifyRelicWaiters(key);
      };
      img.onerror = () => { notifyRelicWaiters(key); };
      img.src = src;
    } catch {
      notifyRelicWaiters(key);
    }
  }
}
function drawCoverImage(g, img, w, h) {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  if (!iw || !ih || !w || !h) return;
  const scale = Math.max(w / iw, h / ih);
  const dw = iw * scale, dh = ih * scale;
  g.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
}
function relicIconKey(place) {
  const blob = [place?.name, place?.near, place?.kind, place?.category, place?.label, place?.title]
    .filter(Boolean).join(' ');
  if (/\b(pub|inn|tavern|alehouse|beerhouse|hotel|taproom)\b/i.test(blob)) return 'pub';
  if (/\b(ruin|abbey|priory|folly|keep)\b/i.test(blob)) return 'ruin';
  const kind = classifySurveySymbol(place);
  if (kind === 'church' || kind === 'graveyard') return 'church';
  if (kind === 'mill' || kind === 'canal') return 'mill';
  if (kind === 'woods') return 'woods';
  if (kind === 'stone') return 'stones';
  if (kind === 'castle') return 'ruin';
  if (kind === 'masonic' || kind === 'parish' || kind === 'town_hall' || kind === 'manor') return 'hall';
  return 'church';
}

function uvMap() {
  try { return document.documentElement.getAttribute('data-theme') === 'uv'; } catch { return false; }
}
function mapInk() { return uvMap() ? '#f0ecfa' : INK; }
function mapInkSoft() { return uvMap() ? '#d5d0e6' : INK_SOFT; }
function mapVellum() { return uvMap() ? '#15131d' : VELLUM; }
function mapPaper() { return uvMap() ? '#15131d' : '#f3e6c8'; }
function mapHalo() { return uvMap() ? '#100e18' : '#f3e6c8'; }
function mapTone(light, dark) { return uvMap() ? dark : light; }

function hash32(n) {
  n = Math.imul(n ^ (n >>> 16), 2246822507);
  n = Math.imul(n ^ (n >>> 13), 3266489909);
  return (n ^ (n >>> 16)) >>> 0;
}
function hashStr(str) {
  let h = 2166136261;
  const s = String(str || '');
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function hashXY(x, y) {
  return hash32(Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263));
}
function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
function pictorialPal() {
  if (uvMap()) {
    return {
      paper: '#15131d', ink: '#e8e4f6', inkSoft: '#b7b3cc', inkFaded: 'rgba(196,192,220,.56)',
      stone: '#6a6780', stoneSide: '#555268', stoneFaded: 'rgba(132,128,154,.52)',
      roof: '#4e5a72', roofSide: '#3e485c', roofFaded: 'rgba(118,130,156,.46)',
      terra: '#7a5460', terraFaded: 'rgba(148,104,112,.44)',
      water: 'rgba(92,118,150,.42)', waterDeep: 'rgba(70,96,128,.5)', bank: 'rgba(186,182,210,.38)',
      roadFill: 'rgba(118,108,92,.42)', roadInk: 'rgba(206,200,224,.48)',
      moor: 'rgba(92,96,78,.34)', woods: 'rgba(70,96,78,.36)', valley: 'rgba(110,96,72,.22)',
      heather: 'rgba(96,78,98,.24)', tree: 'rgba(120,140,128,.48)', shadow: 'rgba(8,6,14,.28)',
      halo: 'rgba(232,228,246,.55)', mill: '#5a5868',
    };
  }
  return {
    paper: '#cfc3a4', ink: IRON_GALL, inkSoft: '#3a2c1e', inkFaded: 'rgba(34,26,18,.5)',
    stone: '#6a5c48', stoneSide: '#5a4e3c', stoneFaded: 'rgba(90,78,60,.46)',
    roof: SOOT_GREY, roofSide: '#3a3834', roofFaded: 'rgba(74,70,64,.4)',
    terra: '#6a5040', terraFaded: 'rgba(106,80,64,.38)',
    water: 'rgba(60,75,82,.4)', waterDeep: 'rgba(60,75,82,.55)', bank: 'rgba(34,26,18,.78)',
    roadFill: 'rgba(122,101,64,.22)', roadInk: 'rgba(34,26,18,.9)',
    moor: 'rgba(79,87,66,.3)', woods: 'rgba(79,87,66,.34)', valley: 'rgba(94,79,56,.2)',
    heather: 'rgba(74,70,64,.22)', tree: 'rgba(79,87,66,.4)', shadow: 'rgba(34,26,18,.2)',
    halo: 'rgba(214,196,154,.7)', mill: PEAT_UMBER,
  };
}
function pictorialScale(s) {
  return Math.max(0.52, Math.min(1.42, 0.48 + s * 6.4));
}
function zoomBucket(s) {
  if (s < 0.018) return 0;
  if (s < 0.04) return 1;
  if (s < 0.09) return 2;
  return 3;
}
function featureBox(pts) {
  let minE = Infinity, maxE = -Infinity, minN = Infinity, maxN = -Infinity;
  for (const [E, N] of pts) {
    if (E < minE) minE = E; if (E > maxE) maxE = E;
    if (N < minN) minN = N; if (N > maxN) maxN = N;
  }
  return { minE, maxE, minN, maxN };
}
function boxHitsView(box, view, w, h, pad = 80) {
  const x0 = (box.minE - view.E) * view.s + w / 2;
  const x1 = (box.maxE - view.E) * view.s + w / 2;
  const y0 = -(box.maxN - view.N) * view.s + h / 2;
  const y1 = -(box.minN - view.N) * view.s + h / 2;
  return !(x1 < -pad || x0 > w + pad || y1 < -pad || y0 > h + pad);
}
function wobblePoint(x, y, amp, seed) {
  const h = hashXY(Math.round(x * 3) + seed, Math.round(y * 3) - seed);
  return [x + ((h & 255) / 255 - 0.5) * amp, y + (((h >>> 8) & 255) / 255 - 0.5) * amp];
}
function traceScreen(view, w, h, pts, amp = 0, seed = 1) {
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const x = (pts[i][0] - view.E) * view.s + w / 2;
    const y = -(pts[i][1] - view.N) * view.s + h / 2;
    out.push(amp ? wobblePoint(x, y, amp, seed + i * 17) : [x, y]);
  }
  return out;
}
function strokePoly(g, pts) {
  if (pts.length < 2) return;
  g.beginPath();
  pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y));
  g.stroke();
}
function hatchPoly(g, x, y, w, h, ink, step = 3.2) {
  g.save();
  g.beginPath(); g.rect(x, y, w, h); g.clip();
  g.strokeStyle = ink; g.lineWidth = 0.6;
  for (let i = -h; i < w + h; i += step) {
    g.beginPath(); g.moveTo(x + i, y); g.lineTo(x + i + h, y + h); g.stroke();
  }
  g.restore();
}
function drawPitchedHouse(g, x, y, w, h, pal, seed, faded) {
  const rnd = mulberry(seed);
  const ink = faded ? pal.inkFaded : pal.ink;
  const wall = faded ? pal.stoneFaded : pal.stone;
  const side = faded ? pal.stoneFaded : pal.stoneSide;
  const roof = (seed & 1) ? (faded ? pal.roofFaded : pal.roof) : (faded ? pal.terraFaded : pal.terra);
  const roofSide = faded ? pal.roofFaded : pal.roofSide;
  const lean = (rnd() - 0.5) * w * 0.06;
  g.save();
  g.translate(x + lean, y);
  g.fillStyle = pal.shadow;
  g.beginPath(); g.ellipse(w * 0.08, h * 0.42, w * 0.58, h * 0.14, 0, 0, 7); g.fill();
  g.lineJoin = 'round'; g.lineCap = 'round';
  g.lineWidth = faded ? 0.7 : 1.25;
  g.strokeStyle = ink;
  g.fillStyle = wall;
  g.beginPath();
  g.moveTo(-w * 0.5, h * 0.34); g.lineTo(-w * 0.5, -h * 0.04);
  g.lineTo(w * 0.46, -h * 0.04); g.lineTo(w * 0.46, h * 0.34); g.closePath();
  g.fill(); g.stroke();
  g.fillStyle = side;
  g.beginPath();
  g.moveTo(w * 0.46, -h * 0.04); g.lineTo(w * 0.46 + w * 0.28, -h * 0.18);
  g.lineTo(w * 0.46 + w * 0.28, h * 0.2); g.lineTo(w * 0.46, h * 0.34); g.closePath();
  g.fill(); g.stroke();
  g.fillStyle = roof;
  g.beginPath();
  g.moveTo(-w * 0.56, -h * 0.02); g.lineTo(-w * 0.02, -h * 0.52); g.lineTo(w * 0.5, -h * 0.02); g.closePath();
  g.fill(); g.stroke();
  g.fillStyle = roofSide;
  g.beginPath();
  g.moveTo(w * 0.5, -h * 0.02); g.lineTo(-w * 0.02, -h * 0.52);
  g.lineTo(w * 0.26, -h * 0.64); g.lineTo(w * 0.78, -h * 0.16); g.closePath();
  g.fill(); g.stroke();
  if (!faded || w > 9) {
    g.strokeStyle = faded ? pal.inkFaded : pal.inkSoft;
    g.lineWidth = 0.55;
    for (let i = 0; i < 3; i++) {
      const yy = -h * 0.08 - i * h * 0.1;
      g.beginPath(); g.moveTo(-w * 0.28 + i, yy); g.lineTo(w * 0.22, yy - h * 0.04); g.stroke();
    }
  }
  g.fillStyle = faded ? pal.inkFaded : pal.ink;
  const winW = Math.max(1.1, w * 0.12), winH = Math.max(1.4, h * 0.16);
  g.fillRect(-w * 0.28, h * 0.04, winW, winH);
  g.fillRect(w * 0.08, h * 0.04, winW, winH);
  if (h > 10) g.fillRect(-w * 0.06, h * 0.16, winW * 0.9, h * 0.18);
  if (rnd() > 0.62) {
    g.fillStyle = faded ? pal.stoneFaded : pal.stoneSide;
    g.fillRect(w * 0.22, -h * 0.58, Math.max(1.4, w * 0.1), h * 0.28);
    g.strokeRect(w * 0.22, -h * 0.58, Math.max(1.4, w * 0.1), h * 0.28);
  }
  g.restore();
}
function drawTerraceRow(g, x, y, n, w, h, pal, seed, faded) {
  for (let i = 0; i < n; i++) drawPitchedHouse(g, x + i * w * 0.78, y + (i % 2) * 0.6, w, h, pal, seed + i * 19, faded);
}
function drawTreeMark(g, x, y, s, pal, seed) {
  const rnd = mulberry(seed);
  g.save(); g.translate(x, y);
  g.strokeStyle = pal.inkFaded; g.fillStyle = pal.tree; g.lineWidth = 0.7;
  g.beginPath(); g.moveTo(0, s * 0.42); g.lineTo(0, s * 0.08); g.stroke();
  const blobs = 2 + Math.floor(rnd() * 2);
  for (let i = 0; i < blobs; i++) {
    const dx = (rnd() - 0.5) * s * 0.28, dy = -s * (0.08 + rnd() * 0.22);
    g.beginPath(); g.ellipse(dx, dy, s * (0.22 + rnd() * 0.1), s * (0.18 + rnd() * 0.08), rnd(), 0, 7);
    g.fill(); g.stroke();
  }
  g.restore();
}
function drawBridgeMark(g, x, y, ang, pal, scale) {
  g.save(); g.translate(x, y); g.rotate(ang);
  const w = 11 * scale, h = 6 * scale;
  g.fillStyle = pal.stone; g.strokeStyle = pal.inkSoft; g.lineWidth = 1;
  g.beginPath();
  g.moveTo(-w, h * 0.2); g.lineTo(-w, -h * 0.15);
  g.quadraticCurveTo(0, -h * 1.15, w, -h * 0.15);
  g.lineTo(w, h * 0.2); g.closePath();
  g.fill(); g.stroke();
  g.beginPath(); g.moveTo(-w * 0.7, -h * 0.05); g.quadraticCurveTo(0, -h * 0.85, w * 0.7, -h * 0.05); g.stroke();
  g.restore();
}
function drawLandmarkArt(g, kind, pal, crisp) {
  const ink = crisp ? pal.ink : pal.inkFaded;
  const wall = crisp ? pal.stone : pal.stoneFaded;
  const roof = crisp ? pal.roof : pal.roofFaded;
  g.lineJoin = 'round'; g.lineCap = 'round';
  g.strokeStyle = ink; g.fillStyle = wall;
  g.lineWidth = crisp ? 1.45 : 0.85;
  if (kind === 'church') {
    g.fillStyle = pal.shadow; g.beginPath(); g.ellipse(1, 11, 13, 3.4, 0, 0, 7); g.fill();
    g.fillStyle = wall; g.strokeStyle = ink;
    g.fillRect(-11, -1, 16, 12); g.strokeRect(-11, -1, 16, 12);
    g.fillStyle = roof;
    g.beginPath(); g.moveTo(-12.5, -1); g.lineTo(-3, -9); g.lineTo(6.5, -1); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = wall; g.fillRect(-4.2, -12, 7.2, 12); g.strokeRect(-4.2, -12, 7.2, 12);
    g.fillStyle = roof;
    g.beginPath(); g.moveTo(-5.4, -12); g.lineTo(-0.6, -22); g.lineTo(4.2, -12); g.closePath(); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(-0.6, -22); g.lineTo(-0.6, -26); g.moveTo(-2.6, -24.2); g.lineTo(1.4, -24.2); g.stroke();
    g.fillStyle = ink; g.fillRect(-8.4, 3, 2.2, 3.2); g.fillRect(-1.2, 4.4, 2.4, 6.4);
    hatchPoly(g, -11.4, -8.4, 8, 7, crisp ? 'rgba(44,34,24,.28)' : pal.inkFaded, 2.4);
  } else if (kind === 'masonic') {
    g.fillStyle = pal.shadow; g.beginPath(); g.ellipse(0, 11, 12, 3.2, 0, 0, 7); g.fill();
    g.fillStyle = wall; g.fillRect(-10, -2, 20, 13); g.strokeRect(-10, -2, 20, 13);
    g.fillStyle = roof;
    g.beginPath(); g.moveTo(-12, -2); g.lineTo(0, -12); g.lineTo(12, -2); g.closePath(); g.fill(); g.stroke();
    g.beginPath(); g.moveTo(-6, 11); g.lineTo(-6, 3); g.lineTo(6, 3); g.lineTo(6, 11); g.stroke();
    g.beginPath(); g.arc(0, -3.2, 3.4, Math.PI, 0); g.stroke();
    g.fillStyle = ink; g.fillRect(-1.2, 5.2, 2.4, 5.6);
  } else if (kind === 'graveyard') {
    g.fillStyle = pal.shadow; g.beginPath(); g.ellipse(0, 10, 12, 3, 0, 0, 7); g.fill();
    g.strokeStyle = ink;
    for (const [dx, ht] of [[-7, 9], [0, 12], [7, 8]]) {
      g.fillStyle = wall; g.fillRect(dx - 2.1, 8 - ht, 4.2, ht); g.strokeRect(dx - 2.1, 8 - ht, 4.2, ht);
      g.beginPath(); g.arc(dx, 8 - ht, 2.1, Math.PI, 0); g.stroke();
    }
  } else if (kind === 'parish' || kind === 'town_hall') {
    g.fillStyle = pal.shadow; g.beginPath(); g.ellipse(1, 12, 14, 3.4, 0, 0, 7); g.fill();
    g.fillStyle = wall; g.fillRect(-13, -2, 24, 13); g.strokeRect(-13, -2, 24, 13);
    g.fillStyle = roof;
    g.beginPath(); g.moveTo(-14.5, -2); g.lineTo(-1, -10); g.lineTo(12.5, -2); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = wall; g.fillRect(-3.4, -16, 6.8, 14); g.strokeRect(-3.4, -16, 6.8, 14);
    g.fillStyle = roof; g.beginPath(); g.moveTo(-4.4, -16); g.lineTo(0, -22); g.lineTo(4.4, -16); g.closePath(); g.fill(); g.stroke();
    g.beginPath(); g.arc(0, -10.5, 2.1, 0, 7); g.stroke();
    g.fillStyle = ink; g.fillRect(-9, 2, 2.4, 3); g.fillRect(6.4, 2, 2.4, 3); g.fillRect(-1.3, 4, 2.6, 7);
  } else if (kind === 'mill') {
    g.fillStyle = pal.shadow; g.beginPath(); g.ellipse(1, 12, 15, 3.4, 0, 0, 7); g.fill();
    g.fillStyle = crisp ? pal.mill : pal.stoneFaded;
    g.fillRect(-14, -4, 22, 15); g.strokeRect(-14, -4, 22, 15);
    g.fillStyle = roof;
    g.beginPath(); g.moveTo(-15, -4); g.lineTo(-3, -11); g.lineTo(9, -4); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = wall; g.fillRect(8.2, -20, 4.2, 22); g.strokeRect(8.2, -20, 4.2, 22);
    g.fillStyle = ink;
    for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) g.fillRect(-12 + c * 4.4, -1.4 + r * 3.6, 2, 2.2);
  } else if (kind === 'canal') {
    g.strokeStyle = pal.waterDeep; g.lineWidth = 3.2;
    g.beginPath(); g.moveTo(-12, -3); g.lineTo(12, -3); g.moveTo(-12, 5); g.lineTo(12, 5); g.stroke();
    g.strokeStyle = ink; g.lineWidth = crisp ? 1.3 : 0.8;
    g.strokeRect(-3.4, -8, 6.8, 16);
    g.beginPath(); g.moveTo(-8, 1); g.lineTo(8, 1); g.stroke();
  } else if (kind === 'woods') {
    g.fillStyle = pal.shadow; g.beginPath(); g.ellipse(0, 10, 12, 3, 0, 0, 7); g.fill();
    drawTreeMark(g, -6, 4, 14, pal, 11);
    drawTreeMark(g, 5, 5, 16, pal, 29);
    drawTreeMark(g, 0, 2, 18, pal, 47);
  } else if (kind === 'castle') {
    g.fillStyle = pal.shadow; g.beginPath(); g.ellipse(0, 12, 13, 3.2, 0, 0, 7); g.fill();
    g.fillStyle = wall; g.fillRect(-9, -4, 18, 15); g.strokeRect(-9, -4, 18, 15);
    for (const dx of [-9, -2.2, 4.6]) { g.fillRect(dx, -9, 4.4, 6); g.strokeRect(dx, -9, 4.4, 6); }
    g.fillStyle = ink; g.fillRect(-1.6, 4, 3.2, 7);
    g.beginPath(); g.moveTo(-5, 1); g.lineTo(-5, 4); g.moveTo(5, 1); g.lineTo(5, 4); g.stroke();
  } else if (kind === 'manor') {
    g.fillStyle = pal.shadow; g.beginPath(); g.ellipse(1, 12, 14, 3.3, 0, 0, 7); g.fill();
    g.fillStyle = wall; g.fillRect(-12, -1, 22, 12); g.strokeRect(-12, -1, 22, 12);
    g.fillStyle = roof;
    g.beginPath(); g.moveTo(-13.5, -1); g.lineTo(-1, -11); g.lineTo(11.5, -1); g.closePath(); g.fill(); g.stroke();
    g.fillStyle = wall; g.fillRect(6.2, -12, 3.2, 6); g.strokeRect(6.2, -12, 3.2, 6);
    g.fillStyle = ink; g.fillRect(-8, 3, 2.4, 2.8); g.fillRect(4.4, 3, 2.4, 2.8); g.fillRect(-1.4, 4.2, 2.8, 6.6);
  } else if (kind === 'stone') {
    g.fillStyle = pal.shadow; g.beginPath(); g.ellipse(0, 11, 8, 2.6, 0, 0, 7); g.fill();
    g.fillStyle = wall;
    g.beginPath(); g.moveTo(-3.4, 10); g.lineTo(-2.2, -14); g.lineTo(2.8, -12.4); g.lineTo(4.2, 10); g.closePath();
    g.fill(); g.stroke();
    hatchPoly(g, -2.4, -10, 5, 16, crisp ? 'rgba(44,34,24,.3)' : pal.inkFaded, 2.2);
  } else {
    g.beginPath(); g.arc(0, 0, 6, 0, 7); g.stroke();
  }
}
function makeStamp(kind, pal, crisp, size) {
  const c = document.createElement('canvas');
  const pad = 8;
  c.width = size + pad * 2; c.height = size + pad * 2;
  const g = c.getContext('2d');
  g.translate(c.width / 2, c.height / 2 + size * 0.08);
  const sc = size / 32;
  g.scale(sc, sc);
  drawLandmarkArt(g, kind, pal, crisp);
  return c;
}

export class MapView {
  constructor(canvas, geo, hooks) {
    this.c = canvas; this.g = canvas.getContext('2d'); this.geo = geo; this.h = hooks;
    this.view = null; this.dirty = true; this.pointers = new Map(); this.markers = [];
    this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.paper = null; this.userMoved = false; this._fitBox = null; this.hover = null;
    this.fogLayer = null; this._fogKey = null;
    this._pict = null; this._geoIndex = null;
    this._layer = null; this._layerKey = null;
    loadRelicImages(() => {
      this.paper = this.makePaper();
      this._layer = null;
      this._layerKey = null;
      this.dirty = true;
    });
    const ro = new ResizeObserver(() => this.resize()); ro.observe(canvas);
    document.addEventListener('cv-theme', () => {
      this.paper = this.makePaper();
      this.fogLayer = null;
      this._fogKey = null;
      this._fogView = null;
      this._fogPad = 0;
      this._pict = null;
      this._layer = null;
      this._layerKey = null;
      this.dirty = true;
    });
    canvas.addEventListener('pointerdown', e => this.down(e));
    canvas.addEventListener('pointermove', e => this.move(e));
    canvas.addEventListener('pointerup', e => this.up(e));
    canvas.addEventListener('pointercancel', e => this.pointers.delete(e.pointerId));
    canvas.addEventListener('pointerleave', () => { if (this.hover) { this.hover = null; this.dirty = true; } });
    canvas.addEventListener('wheel', e => { e.preventDefault(); this.zoomAt(e.offsetX, e.offsetY, Math.exp(-e.deltaY * 0.0016)); }, { passive: false });
    canvas.tabIndex = 0;
    canvas.addEventListener('keydown', e => { const k = { ArrowLeft: [-60, 0], ArrowRight: [60, 0], ArrowUp: [0, -60], ArrowDown: [0, 60] }[e.key]; if (k) { this.pan(-k[0], -k[1]); e.preventDefault(); } if (e.key === '+' || e.key === '=') this.zoomAt(this.w / 2, this.h2 / 2, 1.4); if (e.key === '-') this.zoomAt(this.w / 2, this.h2 / 2, 1 / 1.4); });
    const loop = t => {
      this.t = t;
      const shown = this.c.getClientRects().length > 0;
      if (shown && (this.dirty || (!this.reduced && this.anim))) this.draw();
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
  resize() {
    const r = this.c.getBoundingClientRect(); if (!r.width) return;
    this.dpr = Math.min(2, devicePixelRatio || 1); this.w = r.width; this.h2 = r.height;
    this.c.width = r.width * this.dpr; this.c.height = r.height * this.dpr;
    this.paper = this.makePaper();
    this._layer = null;
    this._layerKey = null;
    if (this.w < 80 || this.h2 < 60) { this.dirty = true; return; }
    const grew = this._fitBox && (this.w > this._fitBox.w + 48 || this.h2 > this._fitBox.h + 48);
    if (!this.view || this.view.s <= 0 || (!this.userMoved && grew)) this.homeView();
    this.dirty = true;
  }
  makePaper() {
    const c = document.createElement('canvas');
    const dpr = this.dpr || 1;
    c.width = Math.max(2, Math.round((this.w || 2) * dpr));
    c.height = Math.max(2, Math.round((this.h2 || 2) * dpr));
    const g = c.getContext('2d');
    const uv = uvMap();
    g.fillStyle = mapVellum(); g.fillRect(0, 0, c.width, c.height);
    const parchment = relicImg('parchment');
    if (parchment) {
      drawCoverImage(g, parchment, c.width, c.height);
      if (uv) {
        g.fillStyle = 'rgba(12,10,20,.78)';
        g.fillRect(0, 0, c.width, c.height);
      }
    } else {
      const img = g.getImageData(0, 0, c.width, c.height); const d = img.data;
      for (let y = 0, i = 0; y < c.height; y++) for (let x = 0; x < c.width; x++, i += 4) {
        const n = Math.imul(x + 19, 374761393) ^ Math.imul(y + 7, 668265263);
        const grain = ((n >>> 16) & 255) - 128;
        const fibre = Math.imul(x * 3 + y, 1597334677) >>> 24;
        d[i] = Math.max(0, Math.min(255, d[i] + grain * (uv ? 0.045 : 0.08) + (uv ? 0 : (fibre - 128) * 0.03)));
        d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + grain * (uv ? 0.04 : 0.06) - (uv ? 1 : 3)));
        d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + grain * (uv ? 0.06 : 0.035) + (uv ? 4 : -10)));
      }
      g.putImageData(img, 0, 0);
    }
    if (uv) {
      g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 18; i++) {
        const x = ((i * 97) % 100) / 100 * c.width, y = ((i * 53) % 100) / 100 * c.height;
        const rad = (28 + (i * 19) % 90) * dpr;
        const grd = g.createRadialGradient(x, y, 2, x, y, rad);
        grd.addColorStop(0, i % 3 ? 'rgba(210,226,255,.16)' : 'rgba(168,186,230,.12)');
        grd.addColorStop(0.55, 'rgba(120,140,210,.07)');
        grd.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = grd; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill();
      }
      for (let i = 0; i < 90; i++) {
        const n = Math.imul(i + 11, 374761393) ^ Math.imul(i * 7 + 3, 668265263);
        const x = ((n >>> 8) % 1000) / 1000 * c.width;
        const y = ((n >>> 16) % 1000) / 1000 * c.height;
        const rad = (0.6 + ((n >>> 4) % 18) / 10) * dpr;
        g.fillStyle = i % 4 ? 'rgba(226,236,255,.28)' : 'rgba(176,196,240,.18)';
        g.beginPath(); g.ellipse(x, y, rad * (1.1 + (i % 3) * 0.2), rad, (i % 7) * 0.4, 0, 7); g.fill();
      }
      g.globalCompositeOperation = 'source-over';
    } else {
      g.globalAlpha = 0.11;
      for (let i = 0; i < 18; i++) {
        const x = ((i * 97) % 100) / 100 * c.width, y = ((i * 53) % 100) / 100 * c.height;
        const rad = (50 + (i * 17) % 110) * dpr;
        const grd = g.createRadialGradient(x, y, 4, x, y, rad);
        grd.addColorStop(0, i % 3 ? '#c4a46a33' : i % 2 ? '#8a9a7240' : '#a7844a2e'); grd.addColorStop(1, '#0000');
        g.fillStyle = grd; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill();
      }
      g.globalAlpha = 1;
    }
    return c;
  }
  fit() {
    if (!this.w || !this.h2) return;
    const pts = this.playableRings().flat();
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const inset = Math.min(56, Math.max(28, this.h2 * 0.08));
    const s = Math.min((this.w - 28) / (x1 - x0), Math.max(36, this.h2 - inset) / (y1 - y0));
    this.view = { E: (x0 + x1) / 2, N: (y0 + y1) / 2, s: Math.max(0.004, s) };
    this._fitBox = { w: this.w, h: this.h2 }; this.userMoved = false;
    this.dirty = true;
  }
  homeView() {
    const start = this.h.startView?.();
    if (start && Number.isFinite(start.E) && Number.isFinite(start.N)) {
      this.view = { E: start.E, N: start.N, s: Math.max(0.08, start.s || START_ZOOM) };
      this._fitBox = { w: this.w, h: this.h2 };
      this.userMoved = false;
      this.clampView();
      this.dirty = true;
      return;
    }
    this.fit();
  }
  focusStart(E, N, s) {
    if (!this.w || !this.h2) return;
    this.view = { E, N, s: Math.max(0.08, s || START_ZOOM) };
    this._fitBox = { w: this.w, h: this.h2 };
    this.userMoved = false;
    this.clampView();
    this.dirty = true;
  }
  centerOn(E, N, s) { this.view.E = E; this.view.N = N; if (s) this.view.s = s; this.clampView(); this.userMoved = true; this.dirty = true; }
  toScreen(E, N) { const v = this.view; return [(E - v.E) * v.s + this.w / 2, -(N - v.N) * v.s + this.h2 / 2]; }
  toWorld(x, y) { const v = this.view; return { E: (x - this.w / 2) / v.s + v.E, N: -(y - this.h2 / 2) / v.s + v.N }; }
  playableRings() {
    const r = this.geo.regions || {};
    return [...(r.calderdale || []), ...(r.hudFootprint || []), ...(r.bradford || [])];
  }
  playableBox() {
    const rings = this.playableRings();
    const pts = rings.flat();
    if (!pts.length) return { minE: 388000, maxE: 429000, minN: 404000, maxN: 440000 };
    return {
      minE: Math.min(...pts.map(p => p[0])), maxE: Math.max(...pts.map(p => p[0])),
      minN: Math.min(...pts.map(p => p[1])), maxN: Math.max(...pts.map(p => p[1])),
    };
  }
  clampView() {
    if (!this.view) return;
    const b = this.playableBox();
    const pad = 2200;
    this.view.E = Math.min(b.maxE + pad, Math.max(b.minE - pad, this.view.E));
    this.view.N = Math.min(b.maxN + pad, Math.max(b.minN - pad, this.view.N));
  }
  pan(dx, dy) { this.view.E -= dx / this.view.s; this.view.N += dy / this.view.s; this.clampView(); this.userMoved = true; this.dirty = true; }
  zoomAt(x, y, f) { const before = this.toWorld(x, y); this.view.s = Math.max(0.004, Math.min(1.2, this.view.s * f)); const after = this.toWorld(x, y); this.view.E += before.E - after.E; this.view.N += before.N - after.N; this.clampView(); this.userMoved = true; this.dirty = true; }
  zoomBy(f) { this.zoomAt(this.w / 2, this.h2 / 2, f); }
  down(e) { this.c.setPointerCapture(e.pointerId); this.pointers.set(e.pointerId, { x: e.offsetX, y: e.offsetY, x0: e.offsetX, y0: e.offsetY }); this.moved = false; }
  move(e) {
    const p = this.pointers.get(e.pointerId); if (!p) return;
    if (this.pointers.size === 2) {
      const [a, b] = [...this.pointers.values()]; const d0 = Math.hypot(a.x - b.x, a.y - b.y);
      p.x = e.offsetX; p.y = e.offsetY; const d1 = Math.hypot(a.x - b.x, a.y - b.y);
      if (d0 > 0) this.zoomAt((a.x + b.x) / 2, (a.y + b.y) / 2, d1 / d0); this.moved = true; return;
    }
    const dx = e.offsetX - p.x, dy = e.offsetY - p.y; p.x = e.offsetX; p.y = e.offsetY;
    if (Math.hypot(p.x - p.x0, p.y - p.y0) > 6) this.moved = true;
    if (this.moved) this.pan(dx, dy);
    else {
      const hit = this.hit(e.offsetX, e.offsetY);
      const id = hit?.a?.id || null;
      if (id !== this.hover) { this.hover = id; this.dirty = true; }
    }
  }
  up(e) {
    const p = this.pointers.get(e.pointerId); this.pointers.delete(e.pointerId);
    if (!p || this.moved) return;
    const hit = this.hit(e.offsetX, e.offsetY);
    if (hit?.cluster) { this.zoomAt(e.offsetX, e.offsetY, 2.6); return; }
    if (hit?.hq) { this.h.onHq?.(hit.hq); return; }
    if (hit?.garage) { this.h.onGarage?.(hit.garage); return; }
    if (hit?.tombola) { this.h.onTombola?.(hit.tombola); return; }
    if (hit?.seance) { this.h.onSeance?.(hit.seance); return; }
    if (hit?.zone) { this.h.onZone?.(hit.zone); return; }
    if (hit) this.h.onAnchor(hit.a); else this.h.onEmpty?.(this.toWorld(e.offsetX, e.offsetY));
  }
  hit(x, y) {
    let best = null, bd = 26;
    for (const m of this.markers) { const d = Math.hypot(m.x - x, m.y - y); if (d < bd) { bd = d; best = m; } }
    return best;
  }
  ring(rings, fill, stroke, dash) {
    const g = this.g; g.beginPath();
    for (const r of rings) r.forEach(([E, N], i) => { const [x, y] = this.toScreen(E, N); i ? g.lineTo(x, y) : g.moveTo(x, y); });
    if (fill) { g.fillStyle = fill; g.fill('evenodd'); }
    if (stroke) { g.setLineDash(dash || []); g.strokeStyle = stroke; g.stroke(); g.setLineDash([]); }
  }
  waterways() {
    return (this.geo.waterways && this.geo.waterways.length) ? this.geo.waterways : WATERWAYS;
  }
  ensureGeoIndex() {
    if (this._geoIndex) return this._geoIndex;
    const roads = (this.geo.roads || []).map(r => ({ ...r, box: r.pts?.length ? featureBox(r.pts) : null }));
    const waters = this.waterways().map(w => ({ ...w, box: w.pts?.length ? featureBox(w.pts) : null }));
    const rails = (this.geo.railways || []).map(r => ({ ...r, box: r.pts?.length ? featureBox(r.pts) : null }));
    const cell = 90;
    const waterCells = new Map();
    const key = (E, N) => Math.floor(E / cell) + ',' + Math.floor(N / cell);
    for (const w of waters) {
      if (!w.pts) continue;
      for (let i = 1; i < w.pts.length; i++) {
        const [e0, n0] = w.pts[i - 1], [e1, n1] = w.pts[i];
        const steps = Math.max(1, Math.ceil(Math.hypot(e1 - e0, n1 - n0) / 40));
        for (let s = 0; s <= steps; s++) {
          const t = s / steps, E = e0 + (e1 - e0) * t, N = n0 + (n1 - n0) * t;
          const k = key(E, N);
          const arr = waterCells.get(k) || [];
          arr.push([E, N]); waterCells.set(k, arr);
        }
      }
    }
    const bridges = [];
    const seen = [];
    for (const r of roads) {
      if (!r.pts || r.pts.length < 2) continue;
      if ((r.class || 'minor') !== 'main' && hashStr(r.name || '') % 3) continue;
      for (let i = 1; i < r.pts.length; i++) {
        const [e0, n0] = r.pts[i - 1], [e1, n1] = r.pts[i];
        const mx = (e0 + e1) / 2, my = (n0 + n1) / 2;
        const cx = Math.floor(mx / cell), cy = Math.floor(my / cell);
        let hit = false;
        for (let dx = -1; dx <= 1 && !hit; dx++) for (let dy = -1; dy <= 1 && !hit; dy++) {
          const pts = waterCells.get((cx + dx) + ',' + (cy + dy)) || [];
          for (const [E, N] of pts) if (Math.hypot(E - mx, N - my) < 38) { hit = true; break; }
        }
        if (!hit) continue;
        if (seen.some(p => Math.hypot(p[0] - mx, p[1] - my) < 70)) continue;
        seen.push([mx, my]);
        bridges.push({ E: mx, N: my, ang: Math.atan2(-(n1 - n0), e1 - e0) });
      }
    }
    const towns = (this.geo.settlements || []).map(t => {
      const seed = hashStr(t.id || t.name);
      const rnd = mulberry(seed);
      const n = t.streets > 400 ? 48 : t.streets > 120 ? 38 : t.streets > 40 ? 28 : t.streets > 12 ? 18 : 12;
      const reach = t.streets > 200 ? 460 : t.streets > 40 ? 300 : 180;
      const segs = [];
      for (const r of roads) {
        if (!r.pts || r.pts.length < 2 || !r.box) continue;
        if (t.E < r.box.minE - reach || t.E > r.box.maxE + reach || t.N < r.box.minN - reach || t.N > r.box.maxN + reach) continue;
        for (let i = 1; i < r.pts.length; i++) {
          const [e0, n0] = r.pts[i - 1], [e1, n1] = r.pts[i];
          if (Math.hypot((e0 + e1) / 2 - t.E, (n0 + n1) / 2 - t.N) <= reach) segs.push([e0, n0, e1, n1]);
        }
      }
      const houses = [];
      const core = Math.min(n, t.streets > 80 ? 16 : 10);
      for (let i = 0; i < core; i++) {
        const a = rnd() * Math.PI * 2;
        const d = 28 + rnd() * (t.streets > 80 ? 168 : 96);
        const E = t.E + Math.cos(a) * d, N = t.N + Math.sin(a) * d * 0.72;
        houses.push({
          E, N,
          dx: (E - t.E) * 0.22, dy: -(N - t.N) * 0.22,
          w: 11 + rnd() * 6, h: 12 + rnd() * 6,
          terrace: rnd() > 0.42 ? 2 + Math.floor(rnd() * 3) : 1,
          mill: t.streets > 80 && i === 0,
          seed: seed + i * 31,
        });
      }
      for (let i = core; i < n; i++) {
        let E = t.E, N = t.N;
        if (segs.length) {
          const seg = segs[Math.floor(rnd() * segs.length)];
          const u = 0.12 + rnd() * 0.76;
          const dx = seg[2] - seg[0], dy = seg[3] - seg[1], len = Math.hypot(dx, dy) || 1;
          const side = rnd() > 0.5 ? 1 : -1;
          const off = 14 + rnd() * 20;
          E = seg[0] + dx * u + (-dy / len) * off * side;
          N = seg[1] + dy * u + (dx / len) * off * side;
        } else {
          const a = rnd() * Math.PI * 2;
          const d = 18 + rnd() * (t.streets > 80 ? 90 : 55);
          E = t.E + Math.cos(a) * d;
          N = t.N + Math.sin(a) * d * 0.75;
        }
        houses.push({
          E, N,
          dx: (E - t.E) * 0.22, dy: -(N - t.N) * 0.22,
          w: 11 + rnd() * 6, h: 12 + rnd() * 6,
          terrace: rnd() > 0.48 ? 2 + Math.floor(rnd() * 3) : 1,
          mill: false,
          seed: seed + i * 31,
        });
      }
      const trees = [];
      for (let i = 0; i < 4 + (n >> 2); i++) {
        const a = rnd() * Math.PI * 2, d = 50 + rnd() * 110;
        const E = t.E + Math.cos(a) * d, N = t.N + Math.sin(a) * d * 0.75;
        trees.push({ E, N, dx: (E - t.E) * 0.16, dy: -(N - t.N) * 0.16, seed: seed + 90 + i });
      }
      return { ...t, seed, houses, trees };
    });
    const woods = LAND_WASHES.filter(w => w.kind === 'woods' || w.kind === 'moor').map((w, i) => {
      const rnd = mulberry(hashStr('wash-' + i + w.E));
      const trees = [];
      const n = w.kind === 'woods' ? 11 : 5;
      for (let k = 0; k < n; k++) {
        trees.push({
          E: w.E + (rnd() - 0.5) * w.r * 1.3,
          N: w.N + (rnd() - 0.5) * w.r * 1.1,
          seed: hashStr('t' + i + '-' + k),
        });
      }
      return { ...w, trees };
    });
    this._geoIndex = { roads, waters, rails, bridges, towns, woods };
    return this._geoIndex;
  }
  ensurePictorial() {
    const pal = pictorialPal();
    const bucket = zoomBucket(this.view.s);
    const key = (uvMap() ? 'uv' : 'day') + ':' + bucket;
    if (this._pict?.key === key) return this._pict;
    const kinds = ['church', 'masonic', 'graveyard', 'parish', 'town_hall', 'mill', 'canal', 'woods', 'castle', 'manor', 'stone'];
    const spotSize = bucket >= 3 ? 64 : bucket === 2 ? 52 : 40;
    const fadeSize = bucket >= 2 ? 24 : 18;
    const spots = {}, faded = {};
    for (const kind of kinds) {
      spots[kind] = makeStamp(kind, pal, true, spotSize);
      faded[kind] = makeStamp(kind, pal, false, fadeSize);
    }
    const townStamps = new Map();
    const sc = pictorialScale(this.view.s);
    this._pict = { key, pal, spots, faded, townStamps, spotSize, fadeSize, sc };
    return this._pict;
  }
  townStamp(t) {
    const pict = this.ensurePictorial();
    const id = t.id || t.name;
    const hit = pict.townStamps.get(id);
    if (hit) return hit;
    const pal = pict.pal, sc = pict.sc;
    const c = document.createElement('canvas');
    const dim = Math.round(360 * sc);
    c.width = dim; c.height = dim;
    const g = c.getContext('2d');
    g.translate(dim / 2, dim / 2);
    g.globalAlpha = 0.92;
    for (const h of t.houses) {
      const hx = h.dx * sc * 0.95, hy = h.dy * sc * 0.95;
      if (h.mill) {
        g.save(); g.translate(hx, hy); g.scale(sc * 0.72, sc * 0.72);
        drawLandmarkArt(g, 'mill', pal, false);
        g.restore();
      } else if (h.terrace > 1) drawTerraceRow(g, hx, hy, h.terrace, h.w * sc * 0.92, h.h * sc * 0.92, pal, h.seed, true);
      else drawPitchedHouse(g, hx, hy, h.w * sc, h.h * sc, pal, h.seed, true);
    }
    for (const tr of t.trees) drawTreeMark(g, tr.dx * sc * 0.7, tr.dy * sc * 0.7, 11 * sc, pal, tr.seed);
    pict.townStamps.set(id, c);
    return c;
  }
  drawWater() {
    const g = this.g, s = this.view.s, pal = pictorialPal();
    const idx = this.ensureGeoIndex();
    g.save(); g.lineJoin = 'round'; g.lineCap = 'round';
    for (const w of idx.waters) {
      if (!w.pts?.length || (w.box && !boxHitsView(w.box, this.view, this.w, this.h2, 40))) continue;
      const pts = traceScreen(this.view, this.w, this.h2, w.pts, Math.min(1.4, 0.4 + s * 4), hashStr(w.id || w.name));
      const width = Math.max(2.1, Math.min(w.kind === 'canal' ? 6.2 : 8.4, s * (w.kind === 'canal' ? 22 : 28)));
      g.globalCompositeOperation = uvMap() ? 'source-over' : 'multiply';
      g.globalAlpha = 0.55;
      g.strokeStyle = uvMap() ? pal.water : SLATE_RIVER; g.lineWidth = width; strokePoly(g, pts);
      g.strokeStyle = uvMap() ? pal.waterDeep : '#2c3a40'; g.lineWidth = Math.max(0.8, width * 0.4); g.globalAlpha = 0.42; strokePoly(g, pts);
      g.globalCompositeOperation = 'source-over';
      g.globalAlpha = 0.82; g.strokeStyle = pal.bank; g.lineWidth = Math.max(0.7, Math.min(1.45, s * 5.8));
      const left = [], right = [];
      for (let i = 0; i < pts.length; i++) {
        const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
        const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
        const ox = -dy / len * (width * 0.55), oy = dx / len * (width * 0.55);
        left.push([pts[i][0] + ox, pts[i][1] + oy]);
        right.push([pts[i][0] - ox, pts[i][1] - oy]);
      }
      strokePoly(g, left); strokePoly(g, right);
      if (s > 0.035) {
        g.globalAlpha = 0.38; g.strokeStyle = pal.bank; g.lineWidth = 0.6;
        for (let i = 1; i < pts.length; i++) {
          const [x0, y0] = pts[i - 1], [x1, y1] = pts[i];
          const dist = Math.hypot(x1 - x0, y1 - y0);
          const n = Math.min(5, Math.floor(dist / 14));
          for (let k = 1; k <= n; k++) {
            const t = k / (n + 1), x = x0 + (x1 - x0) * t, y = y0 + (y1 - y0) * t;
            g.beginPath(); g.moveTo(x - 2.2, y); g.quadraticCurveTo(x, y + 1.3, x + 2.2, y); g.stroke();
          }
        }
      }
    }
    g.restore();
  }
  drawRails() {
    const rails = this.ensureGeoIndex().rails; if (!rails?.length) return;
    const g = this.g, s = this.view.s;
    g.save(); g.lineJoin = 'round'; g.lineCap = 'round';
    g.strokeStyle = mapTone('#5a4634','#c9d4ee'); g.globalAlpha = s > 0.04 ? 0.28 : 0.16;
    g.lineWidth = Math.max(0.6, Math.min(1.3, s * 6));
    g.setLineDash(s > 0.05 ? [5, 3] : [3, 2]);
    for (const r of rails) {
      if (!r.pts?.length || (r.box && !boxHitsView(r.box, this.view, this.w, this.h2, 30))) continue;
      strokePoly(g, traceScreen(this.view, this.w, this.h2, r.pts, 0.4, 3));
    }
    g.setLineDash([]);
    g.restore();
  }
  drawRoads() {
    const idx = this.ensureGeoIndex(); if (!idx.roads?.length) return;
    const g = this.g, s = this.view.s, pal = pictorialPal();
    g.save(); g.lineJoin = 'round'; g.lineCap = 'round';
    for (const pass of ['minor', 'main']) {
      const main = pass === 'main';
      const fillW = main ? Math.max(2.1, Math.min(5.6, s * 20)) : Math.max(1.2, Math.min(3.2, s * 12));
      const inkW = main ? Math.max(0.85, Math.min(1.55, s * 5.5)) : Math.max(0.6, Math.min(1.15, s * 4));
      for (const r of idx.roads) {
        if ((r.class || 'minor') !== pass || !r.pts?.length) continue;
        if (r.box && !boxHitsView(r.box, this.view, this.w, this.h2, 24)) continue;
        if (!main && s < 0.012) continue;
        const pts = traceScreen(this.view, this.w, this.h2, r.pts, main ? 0.85 : 0.55, hashStr(r.name || pass));
        g.globalCompositeOperation = uvMap() ? 'source-over' : 'multiply';
        g.globalAlpha = main ? 0.38 : 0.24;
        g.strokeStyle = pal.roadFill; g.lineWidth = fillW; strokePoly(g, pts);
        g.globalCompositeOperation = 'source-over';
        g.globalAlpha = main ? 0.88 : 0.64;
        g.strokeStyle = pal.roadInk; g.lineWidth = inkW;
        const left = [], right = [];
        for (let i = 0; i < pts.length; i++) {
          const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
          const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
          const ox = -dy / len * (fillW * 0.48), oy = dx / len * (fillW * 0.48);
          left.push([pts[i][0] + ox, pts[i][1] + oy]);
          right.push([pts[i][0] - ox, pts[i][1] - oy]);
        }
        strokePoly(g, left); strokePoly(g, right);
      }
    }
    g.restore();
  }
  drawBridges() {
    const idx = this.ensureGeoIndex();
    const g = this.g, pal = pictorialPal(), sc = pictorialScale(this.view.s);
    if (this.view.s < 0.02) return;
    g.save(); g.globalAlpha = 0.62;
    for (const b of idx.bridges) {
      const [x, y] = this.toScreen(b.E, b.N);
      if (x < -16 || y < 40 || x > this.w + 16 || y > this.h2 - 30) continue;
      drawBridgeMark(g, x, y, b.ang, pal, sc);
    }
    g.restore();
  }
  drawTownClusters() {
    const pict = this.ensurePictorial();
    const idx = this.ensureGeoIndex();
    const g = this.g, s = this.view.s, pal = pict.pal;
    const townArt = relicImg('town');
    g.save();
    for (const t of idx.towns) {
      const minS = t.streets > 200 ? 0 : t.streets > 40 ? 0.01 : t.streets > 8 ? 0.022 : 0.045;
      if (s < minS) continue;
      const [x, y] = this.toScreen(t.E, t.N);
      if (townArt) {
        const size = t.streets > 200 ? Math.max(54, Math.min(118, 46 + s * 220))
          : t.streets > 40 ? Math.max(42, Math.min(92, 36 + s * 170))
          : Math.max(32, Math.min(70, 28 + s * 130));
        if (x < -size || y < -size || x > this.w + size || y > this.h2 + size) continue;
        g.save();
        if (uvMap()) {
          g.filter = 'invert(0.82) brightness(1.15)';
          g.globalCompositeOperation = 'screen';
          g.globalAlpha = t.streets > 80 ? 0.38 : 0.3;
        } else {
          g.globalCompositeOperation = 'multiply';
          g.globalAlpha = t.streets > 80 ? 0.44 : 0.36;
        }
        g.drawImage(townArt, x - size / 2, y - size * 0.62, size, size);
        g.filter = 'none';
        g.restore();
        continue;
      }
      if (s >= 0.045) {
        const px = Math.max(12, Math.min(26, 11 + s * 48));
        g.globalAlpha = t.streets > 80 ? 0.88 : 0.78;
        if (x < -340 || y < -140 || x > this.w + 340 || y > this.h2 + 140) continue;
        for (const h of t.houses) {
          const [hx, hy] = this.toScreen(h.E, h.N);
          if (hx < -24 || hy < 8 || hx > this.w + 24 || hy > this.h2 + 24) continue;
          if (h.mill) {
            g.save(); g.translate(hx, hy); g.scale(px / 16, px / 16);
            drawLandmarkArt(g, 'mill', pal, false);
            g.restore();
          } else if (h.terrace > 1) drawTerraceRow(g, hx, hy, h.terrace, px * 0.92, px * 1.02, pal, h.seed, true);
          else drawPitchedHouse(g, hx, hy, px, px * 1.08, pal, h.seed, true);
        }
        for (const tr of t.trees) {
          const [tx, ty] = this.toScreen(tr.E, tr.N);
          if (tx < 2 || ty < 20 || tx > this.w - 2 || ty > this.h2 - 16) continue;
          drawTreeMark(g, tx, ty, Math.max(8, px * 0.9), pal, tr.seed);
        }
        continue;
      }
      const stamp = this.townStamp(t);
      if (!stamp) continue;
      if (x < -stamp.width || y < 20 || x > this.w + stamp.width || y > this.h2 + stamp.height) continue;
      g.globalAlpha = t.streets > 80 ? 0.8 : 0.68;
      g.drawImage(stamp, x - stamp.width / 2, y - stamp.height / 2);
    }
    g.restore();
  }
  drawWashTrees() {
    const idx = this.ensureGeoIndex();
    const g = this.g, pal = pictorialPal(), s = this.view.s;
    if (s < 0.018) return;
    g.save(); g.globalAlpha = 0.45;
    for (const w of idx.woods) {
      for (const tr of w.trees) {
        const [x, y] = this.toScreen(tr.E, tr.N);
        if (x < 4 || y < 50 || x > this.w - 4 || y > this.h2 - 36) continue;
        drawTreeMark(g, x, y, Math.max(7, Math.min(13, 8 + s * 18)), pal, tr.seed);
      }
    }
    g.restore();
  }
  spreadMarks(marks, minD = 18) {
    const pts = marks.map(m => ({ ...m }));
    for (let k = 0; k < 5; k++) {
      for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) {
        const dx = pts[j].x - pts[i].x, dy = pts[j].y - pts[i].y;
        const d = Math.hypot(dx, dy) || 0.01;
        if (d >= minD) continue;
        const push = (minD - d) / 2, ux = dx / d, uy = dy / d;
        pts[i].x -= ux * push; pts[i].y -= uy * push;
        pts[j].x += ux * push; pts[j].y += uy * push;
      }
    }
    return pts;
  }
  drawWashes() {
    const g = this.g, s = this.view.s, pal = pictorialPal();
    const uv = uvMap();
    g.save();
    g.globalCompositeOperation = uv ? 'source-over' : 'multiply';
    for (const w of LAND_WASHES) {
      const [x, y] = this.toScreen(w.E, w.N); const r = Math.max(10, w.r * s);
      if (x < -r || y < -r || x > this.w + r || y > this.h2 + r) continue;
      g.beginPath(); g.ellipse(x, y, r, r * 0.72, 0.3, 0, 7);
      g.globalAlpha = w.kind === 'water' ? 0.34 : 0.4;
      g.fillStyle = w.kind === 'water' ? (uv ? pal.water : SLATE_RIVER)
        : w.kind === 'moor' ? (uv ? pal.moor : DEAD_MOSS)
        : (uv ? pal.woods : DEAD_MOSS);
      g.fill();
      if (w.kind !== 'water' && s > 0.02) {
        g.save();
        g.beginPath(); g.ellipse(x, y, r, r * 0.72, 0.3, 0, 7); g.clip();
        g.globalCompositeOperation = 'source-over';
        g.strokeStyle = uv ? pal.inkFaded : IRON_GALL; g.lineWidth = 0.65; g.globalAlpha = w.kind === 'moor' ? 0.28 : 0.18;
        const step = w.kind === 'moor' ? 5.4 : 7.2;
        for (let i = -r; i < r; i += step) {
          g.beginPath(); g.moveTo(x - r, y + i * 0.35); g.quadraticCurveTo(x, y + i * 0.35 - 4, x + r, y + i * 0.28); g.stroke();
        }
        if (w.kind === 'moor') {
          g.globalAlpha = 0.22;
          for (let i = -r; i < r; i += 6.2) {
            g.beginPath(); g.moveTo(x + i * 0.2, y - r); g.lineTo(x + i * 0.2 + r * 0.35, y + r); g.stroke();
          }
          g.fillStyle = IRON_GALL;
          const rnd = mulberry(hashXY(Math.round(w.E), Math.round(w.N)));
          const dots = Math.min(48, Math.round(r * 0.35));
          for (let i = 0; i < dots; i++) {
            const dx = (rnd() - 0.5) * r * 1.6, dy = (rnd() - 0.5) * r * 1.15;
            g.globalAlpha = 0.12 + rnd() * 0.16;
            g.fillRect(x + dx, y + dy, 0.8, 0.8);
          }
        }
        g.restore();
      }
    }
    g.globalCompositeOperation = uv ? 'source-over' : 'multiply';
    g.globalAlpha = 0.2;
    for (const t of this.geo.settlements || []) {
      if ((t.streets || 0) < 40) continue;
      const [x, y] = this.toScreen(t.E, t.N);
      const r = Math.max(16, (t.streets > 200 ? 520 : 280) * s);
      if (x < -r || y < -r || x > this.w + r || y > this.h2 + r) continue;
      g.beginPath(); g.ellipse(x, y, r, r * 0.7, 0.2, 0, 7);
      g.fillStyle = uv ? pal.valley : PEAT_UMBER; g.fill();
    }
    g.restore();
  }
  drawGrid() {
    // Pictorial sheets keep the paper clear of survey grid lines.
  }
  drawCreases() {
    const g = this.g;
    g.save();
    g.globalCompositeOperation = uvMap() ? 'source-over' : 'multiply';
    g.strokeStyle = mapTone('#5a463044','#8aa4d833'); g.lineWidth = 1.4;
    g.beginPath(); g.moveTo(this.w * 0.33, 0); g.quadraticCurveTo(this.w * 0.345, this.h2 * 0.5, this.w * 0.338, this.h2); g.stroke();
    g.beginPath(); g.moveTo(this.w * 0.67, 0); g.quadraticCurveTo(this.w * 0.655, this.h2 * 0.48, this.w * 0.662, this.h2); g.stroke();
    g.beginPath(); g.moveTo(0, this.h2 * 0.5); g.quadraticCurveTo(this.w * 0.5, this.h2 * 0.512, this.w, this.h2 * 0.498); g.stroke();
    g.restore();
  }
  drawVignette() {
    const g = this.g;
    const grd = g.createRadialGradient(this.w / 2, this.h2 / 2, Math.min(this.w, this.h2) * 0.28, this.w / 2, this.h2 / 2, Math.max(this.w, this.h2) * 0.76);
    grd.addColorStop(0, '#0000');
    grd.addColorStop(0.72, mapTone('#3a2a1818','#08061444'));
    grd.addColorStop(1, mapTone('#2a1c1088','#080614cc'));
    g.fillStyle = grd; g.fillRect(0, 0, this.w, this.h2);
    g.strokeStyle = mapTone('#2a1c14','#c9d4ee'); g.lineWidth = 8; g.strokeRect(4, 4, this.w - 8, this.h2 - 8);
    g.strokeStyle = mapTone('#5a4630','#8aa4d8'); g.lineWidth = 1.4; g.strokeRect(11, 11, this.w - 22, this.h2 - 22);
  }
  drawInkSpecks() {
    const g = this.g;
    g.save();
    g.globalCompositeOperation = uvMap() ? 'source-over' : 'multiply';
    for (let i = 0; i < 96; i++) {
      const n = hash32(i * 9973 + 13);
      const x = ((n >>> 8) % 1000) / 1000 * this.w;
      const y = ((n >>> 18) % 1000) / 1000 * this.h2;
      g.fillStyle = i % 5 ? 'rgba(34,26,18,.16)' : 'rgba(94,79,56,.2)';
      g.beginPath(); g.ellipse(x, y, 0.5 + (n % 7) * 0.16, 0.4 + (n % 5) * 0.12, (n % 9) * 0.3, 0, 7); g.fill();
    }
    g.restore();
  }
  drawCompassRose() {
    const img = relicImg('compass');
    const g = this.g;
    const size = Math.max(54, Math.min(82, Math.min(this.w, this.h2) * 0.13));
    const x = this.w - 18 - 42 - size;
    const y = this.h2 - 16 - size;
    g.save();
    if (img) {
      if (uvMap()) {
        g.filter = 'invert(1) brightness(1.35)';
        g.globalCompositeOperation = 'screen';
        g.globalAlpha = 0.72;
      } else {
        g.globalCompositeOperation = 'multiply';
        g.globalAlpha = 0.88;
      }
      g.drawImage(img, x, y, size, size);
      g.filter = 'none';
    } else {
      g.translate(x + size / 2, y + size / 2);
      g.strokeStyle = mapInk(); g.fillStyle = mapInk(); g.lineWidth = 1.2;
      g.beginPath(); g.moveTo(0, -size * 0.38); g.lineTo(size * 0.08, 0); g.lineTo(0, size * 0.38); g.lineTo(-size * 0.08, 0); g.closePath(); g.stroke();
    }
    g.restore();
  }
  paintParchmentHalo(x, y, r) {
    const g = this.g;
    const grd = g.createRadialGradient(x, y + r * 0.08, r * 0.12, x, y, r);
    if (uvMap()) {
      grd.addColorStop(0, 'rgba(232,228,246,.42)');
      grd.addColorStop(0.5, 'rgba(180,176,210,.18)');
      grd.addColorStop(1, 'rgba(16,14,24,0)');
    } else {
      grd.addColorStop(0, 'rgba(232,216,176,.78)');
      grd.addColorStop(0.42, 'rgba(206,186,142,.4)');
      grd.addColorStop(1, 'rgba(196,176,132,0)');
    }
    g.fillStyle = grd;
    g.beginPath();
    g.ellipse(x, y + 2, r, r * 0.84, 0.08, 0, 7);
    g.fill();
  }
  drawRelicIcon(place, x, y, size, alpha = 1) {
    const img = relicImg(relicIconKey(place));
    if (!img) return false;
    const g = this.g;
    g.save();
    g.globalAlpha = alpha;
    if (uvMap()) {
      g.filter = 'invert(0.82) brightness(1.2)';
      g.globalCompositeOperation = 'screen';
    } else {
      g.globalCompositeOperation = 'multiply';
    }
    g.drawImage(img, x - size / 2, y - size * 0.62, size, size);
    g.filter = 'none';
    g.restore();
    return true;
  }
  glyph(kind, x, y, size, ink = mapInk()) {
    const g = this.g; g.save(); g.translate(x, y); g.strokeStyle = ink; g.fillStyle = ink;
    g.lineWidth = Math.max(1.1, size * 0.09); g.lineJoin = 'round'; g.lineCap = 'round';
    const pal = pictorialPal();
    const stampKind = kind === 'parish' ? 'town_hall' : kind;
    if (kind === 'church' || kind === 'masonic' || kind === 'graveyard' || kind === 'parish' || kind === 'mill' || kind === 'town_hall' || kind === 'canal' || kind === 'woods' || kind === 'castle' || kind === 'manor' || kind === 'stone') {
      g.scale(size / 22, size / 22);
      drawLandmarkArt(g, stampKind, pal, true);
    } else {
      g.beginPath(); g.arc(0, 0, size * 0.22, 0, 7); g.stroke();
      g.beginPath(); g.moveTo(-size * 0.34, 0); g.lineTo(size * 0.34, 0); g.moveTo(0, -size * 0.34); g.lineTo(0, size * 0.34); g.stroke();
    }
    g.restore();
  }
  drawAmbient(alpha, occupied = []) {
    if (alpha <= 0.02) return;
    const g = this.g, s = this.view.s; const placed = occupied.slice();
    const pict = this.ensurePictorial();
    g.save(); g.globalAlpha = Math.min(0.42, alpha * 0.42);
    for (const lm of AMBIENT_LANDMARKS) {
      const [x, y] = this.toScreen(lm.E, lm.N);
      if (x < 10 || y < 64 || x > this.w - 10 || y > this.h2 - 48) continue;
      const relicSize = Math.max(22, Math.min(36, 18 + s * 70));
      if (!this.drawRelicIcon(lm, x, y, relicSize, Math.min(0.38, alpha * 0.38))) {
        const stamp = pict.faded[lm.kind] || pict.faded.church;
        g.drawImage(stamp, x - stamp.width / 2, y - stamp.height / 2);
      }
      const nearTown = occupied.some(b => x > b[0] - 18 && x < b[2] + 18 && y > b[1] - 18 && y < b[3] + 22);
      if (s > 0.13 && !nearTown) {
        g.globalAlpha = Math.min(0.5, alpha * 0.5);
        g.font = 'italic 11px "IM Fell English", Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'top';
        const label = lm.name; const wd = g.measureText(label).width;
        const hits = box => placed.some(b => !(box[2] < b[0] || box[0] > b[2] || box[3] < b[1] || box[1] > b[3]));
        const below = [x - wd / 2 - 4, y + 13, x + wd / 2 + 4, y + 29];
        const above = [x - wd / 2 - 4, y - 28, x + wd / 2 + 4, y - 12];
        const box = !hits(below) ? below : !hits(above) ? above : null;
        if (box) {
          placed.push(box); g.lineWidth = 3; g.strokeStyle = mapPaper();
          const ty = box === below ? y + 15 : y - 27;
          g.strokeText(label, x, ty); g.fillStyle = mapInkSoft(); g.fillText(label, x, ty);
        }
        g.globalAlpha = Math.min(0.42, alpha * 0.42);
      }
    }
    g.restore();
  }
  pictorialLayerKey() {
    const v = this.view;
    return [v.E.toFixed(2), v.N.toFixed(2), v.s.toFixed(5), this.w, this.h2, this.dpr || 1, uvMap() ? 1 : 0, relicEpoch].join('|');
  }
  buildPictorialLayer() {
    const dpr = this.dpr || 1;
    const c = document.createElement('canvas');
    c.width = Math.max(2, Math.round(this.w * dpr));
    c.height = Math.max(2, Math.round(this.h2 * dpr));
    const g = c.getContext('2d');
    const prev = this.g;
    this.g = g;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (this.paper) g.drawImage(this.paper, 0, 0, this.w, this.h2);
    else { g.fillStyle = mapVellum(); g.fillRect(0, 0, this.w, this.h2); }
    g.lineWidth = 1.2;
    this.ensureGeoIndex();
    this.ensurePictorial();
    this.ring(this.geo.regions.kirklees, mapTone('#5e4f3818','#2a283844'), mapTone('#221a1266','#9aadd4'), [3, 4]);
    this.ring(this.geo.regions.calderdale, mapTone('#4f574222','#2e2a3c55'), mapTone('#221a1288','#c9d4ee'));
    this.ring(this.geo.regions.hudFootprint, mapTone('#4a46401c','#2a283844'), mapTone('#221a1288','#c9d4ee'), [6, 3]);
    if (this.geo.regions.bradford) this.ring(this.geo.regions.bradford, mapTone('#5e4f381c','#2c283844'), mapTone('#221a1288','#c9d4ee'), [5, 3]);
    this.drawWashes();
    this.drawWashTrees();
    this.drawWater();
    this.drawRoads();
    this.drawRails();
    this.drawBridges();
    this.drawTownClusters();
    this.drawAmbient(Math.max(0.35, closeZoomAlpha(this.view.s)), []);
    this.drawInkSpecks();
    this.drawGrid();
    this.g = prev;
    return c;
  }
  draw() {
    if (!this.view || !this.w) return;
    if (!this.c.getClientRects().length) { this.dirty = true; return; }
    this.dirty = false; const g = this.g, st = this.h.state(), s = this.view.s;
    const closeA = closeZoomAlpha(s);
    const layerKey = this.pictorialLayerKey();
    if (this._layerKey !== layerKey || !this._layer) {
      this._layer = this.buildPictorialLayer();
      this._layerKey = layerKey;
    }
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.drawImage(this._layer, 0, 0, this.w, this.h2);
    g.lineWidth = 1.2;
    this.drawOpenZones(st.zones || []);
    this.drawBossTown(st.zones || []);
    g.textAlign = 'center'; g.textBaseline = 'middle'; const placed = [];
    this.markers = []; this.anim = !!st.travel;
    const fogOn = !!st.fogOn;
    const fog = st.fog || null;
    const seen = (E, N) => !fogOn || pointRevealed(fog, E, N, 30) || (st.pos && Math.hypot((st.pos.E || 0) - E, (st.pos.N || 0) - N) < 520);
    const list = (st.anchors || []).filter(a => seen(a.E, a.N)); const cell = 54;
    const labelled = [];
    if (s < 0.022) {
      const buckets = new Map();
      for (const a of list) {
        const [x, y] = this.toScreen(a.E, a.N); if (x < -20 || y < 56 || x > this.w + 20 || y > this.h2 - 48) continue;
        if (a.landmarkTier === 'seat') { this.marker(a, x, y, closeA); labelled.push({ a, x, y }); continue; }
        const k = Math.floor(x / cell) + ',' + Math.floor(y / cell); const b = buckets.get(k) || { n: 0, x: 0, y: 0, best: null, a, odd: false, hold: null }; b.n++; b.x += x; b.y += y; if (a.happening) b.odd = true; if (a.hold) b.hold = a.hold; if (a.st.ready && (!b.best || a.st.tierIndex > b.best.st.tierIndex)) b.best = a; buckets.set(k, b);
      }
      for (const b of buckets.values()) {
        const x = b.x / b.n, y = b.y / b.n; const t = b.best?.st.tier;
        if (b.n === 1) { this.marker(b.a, x, y, closeA); labelled.push({ a: b.a, x, y }); continue; }
        g.beginPath(); g.arc(x, y, 11 + Math.min(8, Math.sqrt(b.n) * 1.4), 0, 7);
        g.fillStyle = mapTone('#e8d7b0dd','#221f30dd'); g.fill(); g.lineWidth = b.hold ? 2.6 : 1.8;
        g.strokeStyle = b.hold ? b.hold.color : (b.odd ? '#8a2a22' : (t ? t.color : mapInk())); g.stroke();
        if (b.odd) { this.anim = true; g.fillStyle = '#8a2a22'; g.font = '700 10px "IM Fell English",serif'; g.fillText('!', x + 12, y + 12); }
        g.fillStyle = mapInk(); g.font = '600 12px "IM Fell English",serif'; g.fillText(String(b.n), x, y + 1);
        if (t) { g.fillStyle = t.color; g.fill(tierPath(t.shape, x + 12, y - 12, 5)); }
        this.markers.push({ x, y, cluster: true });
      }
    } else {
      const raw = [];
      for (const a of list) { const [x, y] = this.toScreen(a.E, a.N); if (x > -20 && y > 56 && x < this.w + 20 && y < this.h2 - 48) raw.push({ a, x, y }); }
      for (const m of this.spreadMarks(raw, s > 0.08 ? 42 : 32)) { this.marker(m.a, m.x, m.y, closeA); labelled.push(m); }
    }
    this.drawBuildingLabels(labelled, placed, st.focus);
    this.drawSettlementLabels(placed, fogOn ? fog : null, st.pos);
    for (const hq of st.hqs) {
      if (!seen(hq.E, hq.N) && !hq.mine) continue;
      const [x, y] = this.toScreen(hq.E, hq.N); if (y < 64 || y > this.h2 - 48) continue; g.save(); g.translate(x, y - 22);
      g.beginPath(); g.moveTo(0, 12); g.lineTo(-9, -2); g.lineTo(-9, -12); g.lineTo(9, -12); g.lineTo(9, -2); g.closePath();
      g.fillStyle = hq.mine ? '#c4963a' : (hq.color || '#7a3040'); g.fill(); g.strokeStyle = mapInk(); g.lineWidth = 1.5; g.stroke();
      g.fillStyle = mapTone('#f4ead2','#ddd8ee'); g.font = '600 11px "IM Fell English",serif'; g.fillText(String(hq.n), 0, -5); g.restore();
      this.markers.push({ x, y: y - 26, hq });
    }
    this.drawGarages(st, seen);
    this.drawTombola(st, seen);
    this.drawSeanceSites(st, seen);
    if (st.travel?.from && st.travel?.to) {
      const [x0, y0] = this.toScreen(st.pos?.E ?? st.travel.from.E, st.pos?.N ?? st.travel.from.N);
      const [x1, y1] = this.toScreen(st.travel.to.E, st.travel.to.N);
      g.save();
      g.setLineDash([7, 6]);
      g.strokeStyle = mapTone('#3a2a18','#c9d4ee');
      g.lineWidth = 2.2;
      g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
      g.setLineDash([]);
      g.restore();
      this.anim = true;
    }
    if (st.pos) {
      const [x, y] = this.toScreen(st.pos.E, st.pos.N);
      g.beginPath(); g.arc(x, y, 11, 0, 7); g.fillStyle = '#b8862e33'; g.fill();
      g.save(); g.translate(x, y);
      g.beginPath(); g.moveTo(0, -13); g.lineTo(3.6, -2.4); g.lineTo(12.5, 0); g.lineTo(3.6, 2.4); g.lineTo(0, 13); g.lineTo(-3.6, 2.4); g.lineTo(-12.5, 0); g.lineTo(-3.6, -2.4); g.closePath();
      g.fillStyle = '#c4963a'; g.fill(); g.lineWidth = 1.8; g.strokeStyle = mapInk(); g.stroke();
      g.beginPath(); g.arc(0, 0, 2.4, 0, 7); g.fillStyle = mapInk(); g.fill();
      g.restore();
      if (s > 0.05) { g.beginPath(); g.arc(x, y, 100 * s, 0, 7); g.setLineDash([4, 4]); g.strokeStyle = '#8a623088'; g.lineWidth = 1.2; g.stroke(); g.setLineDash([]); }
    }
    if (st.focus) { const [x, y] = this.toScreen(st.focus.E, st.focus.N); g.beginPath(); g.arc(x, y, 20, 0, 7); g.strokeStyle = OCHRE; g.lineWidth = 2; g.stroke(); }
    if (st.walkTarget && Number.isFinite(st.walkTarget.E) && Number.isFinite(st.walkTarget.N)) {
      const [x, y] = this.toScreen(st.walkTarget.E, st.walkTarget.N);
      g.save();
      g.beginPath(); g.arc(x, y, 16, 0, 7);
      g.setLineDash([5, 4]); g.strokeStyle = '#8a2a22'; g.lineWidth = 2.2; g.stroke(); g.setLineDash([]);
      g.beginPath(); g.moveTo(x, y - 11); g.lineTo(x + 4, y); g.lineTo(x, y + 11); g.lineTo(x - 4, y); g.closePath();
      g.fillStyle = '#b3231c'; g.fill(); g.strokeStyle = mapInk(); g.lineWidth = 1.2; g.stroke();
      g.restore();
    }
    this.drawSealedLabels(st.zones || [], fogOn ? fog : null);
    if (fogOn) this.drawWarFog(st);
    else this.drawSealedFog(st.zones || []);
    for (const z of st.zones || []) {
      if (!z.sealed || !z.bounds) continue;
      if (fogOn && !pointRevealed(fog, z.bounds.E, z.bounds.N, 0)) continue;
      const [x, y] = this.toScreen(z.bounds.E, z.bounds.N);
      this.markers.push({ x, y, zone: z });
    }
    this.drawCreases();
    this.drawVignette();
    this.drawCompassRose();
  }
  drawGarages(st, seen) {
    const g = this.g, s = this.view.s;
    for (const garage of st.garages || []) {
      if (!seen(garage.E, garage.N)) continue;
      const [x, y] = this.toScreen(garage.E, garage.N);
      if (x < -20 || y < 56 || x > this.w + 20 || y > this.h2 - 48) continue;
      g.save();
      g.translate(x, y);
      g.beginPath();
      g.moveTo(-11, 4); g.lineTo(-11, -5); g.lineTo(0, -12); g.lineTo(11, -5); g.lineTo(11, 4); g.closePath();
      g.fillStyle = garage.found ? mapTone('#c4a46a','#8aa4d8') : mapTone('#d8c49a','#6d7aa0');
      g.fill();
      g.lineWidth = 1.6;
      g.strokeStyle = mapInk();
      g.stroke();
      g.fillStyle = mapInk();
      g.fillRect(-4.5, -1, 9, 6);
      g.fillStyle = mapTone('#f4ead2','#ddd8ee');
      g.fillRect(-2.2, 1.2, 4.4, 3.6);
      g.restore();
      if (s > 0.045) {
        g.save();
        g.font = '600 11px "IM Fell English",serif';
        g.textAlign = 'center';
        g.lineWidth = 3;
        g.strokeStyle = mapPaper();
        g.strokeText(garage.name, x, y + 18);
        g.fillStyle = mapInk();
        g.fillText(garage.name, x, y + 18);
        g.restore();
      }
      this.markers.push({ x, y, garage });
    }
  }
  drawTombola(st, seen) {
    const g = this.g, s = this.view.s;
    for (const ev of st.tombola || []) {
      if (!seen(ev.E, ev.N)) continue;
      const [x, y] = this.toScreen(ev.E, ev.N);
      if (x < -20 || y < 56 || x > this.w + 20 || y > this.h2 - 48) continue;
      g.save();
      g.translate(x, y);
      g.rotate(-0.18);
      g.fillStyle = mapTone('#f3e2a8', '#d8c48a');
      g.strokeStyle = mapInk();
      g.lineWidth = 1.5;
      g.beginPath();
      g.moveTo(-9, -7); g.lineTo(8, -8); g.lineTo(10, 7); g.lineTo(-8, 8); g.closePath();
      g.fill(); g.stroke();
      g.setLineDash([2, 2]);
      g.beginPath(); g.moveTo(-6, 0); g.lineTo(6, -0.4); g.stroke();
      g.setLineDash([]);
      g.fillStyle = '#8a2a22';
      g.font = '700 8px "Special Elite", monospace';
      g.textAlign = 'center';
      g.fillText('TICKET', 0, 2);
      g.restore();
      if (s > 0.045) {
        g.save();
        g.font = '600 11px "IM Fell English",serif';
        g.textAlign = 'center';
        g.lineWidth = 3;
        g.strokeStyle = mapPaper();
        g.strokeText('Tombola', x, y + 18);
        g.fillStyle = mapInk();
        g.fillText('Tombola', x, y + 18);
        g.restore();
      }
      this.markers.push({ x, y, tombola: ev });
    }
  }
  drawSeanceSites(st, seen) {
    const g = this.g;
    for (const site of st.seanceSites || []) {
      if (!seen(site.E, site.N)) continue;
      const [x, y] = this.toScreen(site.E, site.N);
      if (x < -20 || y < 56 || x > this.w + 20 || y > this.h2 - 48) continue;
      g.save();
      g.beginPath(); g.arc(x, y, 13, 0, 7);
      g.strokeStyle = site.unlocked ? '#6a3a78' : mapTone('#6a5438', '#9aadd4');
      g.lineWidth = site.unlocked ? 2.2 : 1.3;
      g.setLineDash(site.unlocked ? [] : [3, 3]);
      g.stroke();
      g.setLineDash([]);
      g.restore();
      this.markers.push({ x, y, seance: site });
    }
  }
  shortBuildingName(a) {
    return String(a.name || '').replace(/,.*$/, '').replace(/\s+\(.*\)$/, '');
  }
  drawSettlementLabels(placed, fog = null, pos = null) {
    const g = this.g, s = this.view.s;
    g.save(); g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const t of this.geo.settlements) {
      const minS = t.streets > 200 ? 0 : t.streets > 40 ? 0.012 : t.streets > 8 ? 0.03 : 0.07; if (s < minS) continue;
      if (fog && !pointRevealed(fog, t.E, t.N, 0) && !(pos && Math.hypot(pos.E - t.E, pos.N - t.N) < 520)) continue;
      const [x, y] = this.toScreen(t.E, t.N); if (x < 8 || y < 56 || x > this.w - 8 || y > this.h2 - 48) continue;
      const fs = t.streets > 200 ? 17 : t.streets > 40 ? 14 : 12;
      g.font = `italic ${fs}px "IM Fell English", Georgia, serif`;
      const wd = g.measureText(t.name).width; const box = [x - wd / 2 - 4, y - fs, x + wd / 2 + 4, y + fs];
      if (placed.some(b => !(box[2] < b[0] || box[0] > b[2] || box[3] < b[1] || box[1] > b[3]))) continue;
      placed.push([box[0] - 8, box[1] - 8, box[2] + 8, box[3] + 10]); g.lineWidth = 3; g.strokeStyle = mapPaper(); g.strokeText(t.name, x, y);
      g.fillStyle = t.confidence === 'low' ? mapTone('#3a2c1e88','#c4bfd699') : mapTone('#2a2018a8','#d5d0e6b8'); g.fillText(t.name, x, y);
    }
    g.restore();
  }
  drawBuildingLabels(marks, placed, focus) {
    const g = this.g, s = this.view.s;
    const showAll = s >= 0.055;
    g.save(); g.font = 'italic 11px "IM Fell English", Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'top';
    const hits = box => placed.some(b => !(box[2] < b[0] || box[0] > b[2] || box[3] < b[1] || box[1] > b[3]));
    const ordered = marks.slice().sort((a, b) => {
      const as = (focus && a.a.id === focus.id) || a.a.id === this.hover ? 1 : 0;
      const bs = (focus && b.a.id === focus.id) || b.a.id === this.hover ? 1 : 0;
      return bs - as;
    });
    for (const m of ordered) {
      placed.push([m.x - 16, m.y - 16, m.x + 16, m.y + 16]);
      const selected = (focus && m.a.id === focus.id) || m.a.id === this.hover;
      if (!showAll && !selected) continue;
      const label = this.shortBuildingName(m.a); if (!label) continue;
      const wd = g.measureText(label).width;
      const candidates = [
        [m.x - wd / 2 - 4, m.y + 16, m.x + wd / 2 + 4, m.y + 32, m.x, m.y + 17],
        [m.x - wd / 2 - 4, m.y - 32, m.x + wd / 2 + 4, m.y - 16, m.x, m.y - 30],
        [m.x + 18, m.y - 8, m.x + 22 + wd, m.y + 8, m.x + 20 + wd / 2, m.y - 6],
        [m.x - 22 - wd, m.y - 8, m.x - 18, m.y + 8, m.x - 20 - wd / 2, m.y - 6],
      ];
      const pick = candidates.find(c => !hits(c.slice(0, 4))) || (selected ? candidates[0] : null);
      if (!pick) continue;
      placed.push(pick.slice(0, 4)); g.lineWidth = 3; g.strokeStyle = mapPaper();
      g.strokeText(label, pick[4], pick[5]); g.fillStyle = selected ? mapInk() : mapInkSoft(); g.fillText(label, pick[4], pick[5]);
    }
    g.restore();
  }
  fogHash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  fogRand(seed) {
    let a = seed >>> 0;
    return () => {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  traceOrganicBlob(g, cx, cy, rx, ry, seed, lobes = 18) {
    const rnd = this.fogRand(seed);
    const pts = [];
    const rot = rnd() * Math.PI * 2;
    for (let i = 0; i < lobes; i++) {
      const a = rot + (i / lobes) * Math.PI * 2;
      const wobble = 0.70 + rnd() * 0.48;
      pts.push([cx + Math.cos(a) * rx * wobble, cy + Math.sin(a) * ry * wobble * (0.90 + rnd() * 0.18)]);
    }
    const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    g.beginPath();
    let [mx, my] = mid(pts[pts.length - 1], pts[0]);
    g.moveTo(mx, my);
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], q = pts[(i + 1) % pts.length];
      const n = mid(p, q);
      g.quadraticCurveTo(p[0], p[1], n[0], n[1]);
    }
    g.closePath();
  }
  paintFogMass(g, z, scale = 1) {
    const [cx, cy] = this.toScreen(z.bounds.E, z.bounds.N);
    const [x0, y0] = this.toScreen(z.bounds.minE, z.bounds.maxN);
    const [x1, y1] = this.toScreen(z.bounds.maxE, z.bounds.minN);
    const rx = Math.max(18, Math.abs(x1 - x0) * 0.54 * scale);
    const ry = Math.max(16, Math.abs(y1 - y0) * 0.54 * scale);
    const seed = this.fogHash(z.id + ':fog');
    this.traceOrganicBlob(g, cx, cy, rx, ry, seed, 20);
    g.fill();
    const rnd = this.fogRand(seed ^ 0x9e3779b9);
    const lobes = 6 + Math.floor(rnd() * 3);
    for (let i = 0; i < lobes; i++) {
      const a = rnd() * Math.PI * 2;
      const d = 0.28 + rnd() * 0.52;
      const sx = rx * (0.26 + rnd() * 0.28);
      const sy = ry * (0.26 + rnd() * 0.28);
      this.traceOrganicBlob(g, cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d, sx, sy, seed + 41 * (i + 1), 14);
      g.fill();
    }
    for (let i = 0; i < 4; i++) {
      const a = rnd() * Math.PI * 2;
      const d = 0.62 + rnd() * 0.28;
      this.traceOrganicBlob(
        g,
        cx + Math.cos(a) * rx * d,
        cy + Math.sin(a) * ry * d,
        rx * (0.16 + rnd() * 0.14),
        ry * (0.16 + rnd() * 0.14),
        seed + 97 * (i + 3),
        12,
      );
      g.fill();
    }
  }
  blurCanvas(src, radius) {
    const out = document.createElement('canvas');
    out.width = src.width; out.height = src.height;
    const g = out.getContext('2d');
    g.filter = `blur(${radius}px)`;
    g.drawImage(src, 0, 0);
    g.filter = 'none';
    return out;
  }
  fogPad() { return 108; }
  beginPad(pad) {
    this._savedW = this.w; this._savedH = this.h2;
    this.w = this._savedW + pad * 2;
    this.h2 = this._savedH + pad * 2;
  }
  endPad() {
    this.w = this._savedW; this.h2 = this._savedH;
  }
  fogPadHit(key) {
    if (!this.fogLayer || this._fogKey !== key || !this._fogView) return false;
    const pad = this._fogPad || 0;
    const dx = Math.abs((this._fogView.E - this.view.E) * this.view.s);
    const dy = Math.abs((this._fogView.N - this.view.N) * this.view.s);
    return dx <= pad - 6 && dy <= pad - 6;
  }
  blitFogLayer() {
    const g = this.g;
    const pad = this._fogPad || 0;
    const dx = this._fogView ? (this._fogView.E - this.view.E) * this.view.s : 0;
    const dy = this._fogView ? -(this._fogView.N - this.view.N) * this.view.s : 0;
    g.drawImage(this.fogLayer, -pad + dx, -pad + dy, this.w + pad * 2, this.h2 + pad * 2);
  }
  fogCacheKey(zones) {
    const v = this.view;
    const ids = zones.filter(z => z.bounds).map(z => `${z.id}:${z.sealed ? 1 : 0}`).join(',');
    return [v.s.toFixed(5), this.w, this.h2, this.dpr, ids].join('|');
  }
  warFogKey(st) {
    const v = this.view;
    const patches = (st.fog?.fogPatches || []).map(p => `${Math.round(p.E)},${Math.round(p.N)},${Math.round(p.r)}`).join(';');
    const pos = st.pos ? `${Math.round(st.pos.E)},${Math.round(st.pos.N)}` : '';
    return [v.s.toFixed(5), this.w, this.h2, this.dpr, uvMap() ? 1 : 0, patches, pos].join('|');
  }
  buildFogLayer(zones) {
    const dpr = Math.max(0.5, (this.dpr || 1) * 0.5);
    const w = Math.max(2, Math.round(this.w * dpr));
    const h = Math.max(2, Math.round(this.h2 * dpr));
    const sealed = zones.filter(z => z.sealed && z.bounds);
    const open = zones.filter(z => !z.sealed && z.bounds);
    const mask = document.createElement('canvas');
    mask.width = w; mask.height = h;
    const m = mask.getContext('2d');
    m.setTransform(dpr, 0, 0, dpr, 0, 0);
    m.fillStyle = '#fff';
    for (const z of sealed) this.paintFogMass(m, z, 1.06);
    const soft = this.blurCanvas(mask, Math.max(10, 16 * dpr));
    if (open.length) {
      const holes = document.createElement('canvas');
      holes.width = w; holes.height = h;
      const hg = holes.getContext('2d');
      hg.setTransform(dpr, 0, 0, dpr, 0, 0);
      hg.fillStyle = '#fff';
      this.paintOpenClearing(hg, open);
      const softHoles = this.blurCanvas(holes, Math.max(14, 20 * dpr));
      const sg = soft.getContext('2d');
      sg.globalCompositeOperation = 'destination-out';
      sg.drawImage(softHoles, 0, 0);
      sg.globalCompositeOperation = 'source-over';
    }
    const fog = document.createElement('canvas');
    fog.width = w; fog.height = h;
    const f = fog.getContext('2d');
    f.fillStyle = mapTone('#efe7d5','#1c1a28');
    f.fillRect(0, 0, w, h);
    f.fillStyle = mapTone('#e8dec9','#221f2e');
    f.globalAlpha = 0.42;
    f.fillRect(0, 0, w, h);
    f.globalAlpha = 1;
    f.setTransform(dpr, 0, 0, dpr, 0, 0);
    for (const z of sealed) {
      const [cx, cy] = this.toScreen(z.bounds.E, z.bounds.N);
      const [x0, y0] = this.toScreen(z.bounds.minE, z.bounds.maxN);
      const [x1, y1] = this.toScreen(z.bounds.maxE, z.bounds.minN);
      const rad = Math.max(28, Math.hypot(x1 - x0, y1 - y0) * 0.42);
      const grd = f.createRadialGradient(cx, cy, rad * 0.12, cx, cy, rad);
      grd.addColorStop(0, mapTone('#e8dec9cc','#221f2ecc'));
      grd.addColorStop(0.55, mapTone('#efe7d566','#1c1a2866'));
      grd.addColorStop(1, mapTone('#efe7d500','#1c1a2800'));
      f.fillStyle = grd;
      f.beginPath(); f.arc(cx, cy, rad, 0, 7); f.fill();
    }
    f.setTransform(1, 0, 0, 1, 0, 0);
    const img = f.getImageData(0, 0, w, h); const d = img.data;
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
      const n = Math.imul(x + 31, 374761393) ^ Math.imul(y + 17, 668265263);
      const grain = ((n >>> 16) & 255) - 128;
      d[i] = Math.max(0, Math.min(255, d[i] + grain * 0.045));
      d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + grain * 0.038));
      d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + grain * 0.03));
    }
    f.putImageData(img, 0, 0);
    f.globalCompositeOperation = 'destination-in';
    f.drawImage(soft, 0, 0);
    f.globalCompositeOperation = 'source-atop';
    f.setTransform(dpr, 0, 0, dpr, 0, 0);
    for (const z of sealed) {
      const rnd = this.fogRand(this.fogHash(z.id + ':mist'));
      const [cx, cy] = this.toScreen(z.bounds.E, z.bounds.N);
      const [x0, y0] = this.toScreen(z.bounds.minE, z.bounds.maxN);
      const [x1, y1] = this.toScreen(z.bounds.maxE, z.bounds.minN);
      const rx = Math.max(24, Math.abs(x1 - x0) * 0.48);
      const ry = Math.max(20, Math.abs(y1 - y0) * 0.48);
      for (let i = 0; i < 7; i++) {
        const x = cx + (rnd() - 0.5) * rx * 1.3;
        const y = cy + (rnd() - 0.5) * ry * 1.3;
        const rad = Math.max(16, (0.22 + rnd() * 0.28) * Math.max(rx, ry));
        const grd = f.createRadialGradient(x, y, rad * 0.1, x, y, rad);
        grd.addColorStop(0, i % 2 ? mapTone('#efe7d5aa','#1c1a28aa') : mapTone('#e8dec9aa','#221f2eaa'));
        grd.addColorStop(1, mapTone('#efe7d500','#1c1a2800'));
        f.fillStyle = grd;
        f.beginPath(); f.arc(x, y, rad, 0, 7); f.fill();
      }
    }
    f.setTransform(1, 0, 0, 1, 0, 0);
    f.globalCompositeOperation = 'source-over';
    return fog;
  }
  paintOpenClearing(g, open) {
    const openIds = new Set(open.map(z => z.id));
    const extra = this.h.state()?.hiddenAnchors || [];
    const spots = [...(this.geo.anchors || []), ...extra].filter(a => openIds.has(zoneIdForAnchor(a)));
    const r = Math.max(20, 820 * this.view.s);
    for (const a of spots) {
      const [x, y] = this.toScreen(a.E, a.N);
      this.traceOrganicBlob(g, x, y, r, r * 0.92, this.fogHash(a.id + ':clear'), 14);
      g.fill();
    }
    if (spots.length) {
      const E = spots.reduce((s, a) => s + a.E, 0) / spots.length;
      const N = spots.reduce((s, a) => s + a.N, 0) / spots.length;
      const [cx, cy] = this.toScreen(E, N);
      const dists = spots.map(a => Math.hypot(a.E - E, a.N - N)).sort((a, b) => a - b);
      const core = dists[Math.floor(dists.length * 0.62)] || 1400;
      const spread = Math.max(r * 1.45, Math.min(core * this.view.s * 0.92, 1900 * this.view.s));
      this.traceOrganicBlob(g, cx, cy, spread, spread * 0.88, this.fogHash((open[0]?.id || 'open') + ':heart'), 18);
      g.fill();
    } else {
      for (const z of open) this.paintFogMass(g, z, 0.48);
    }
  }
  drawBossTown(zones) {
    const listed = (zones || []).find(z => z.boss && z.bounds);
    const fallback = campaignBossZone();
    const target = listed || ((zones || []).find(z => z.id === fallback?.id && z.bounds) || null);
    if (!target?.bounds) return;
    const g = this.g, s = this.view.s;
    const [cx, cy] = this.toScreen(target.bounds.E, target.bounds.N);
    const [x0, y0] = this.toScreen(target.bounds.minE, target.bounds.maxN);
    const [x1, y1] = this.toScreen(target.bounds.maxE, target.bounds.minN);
    const rx = Math.max(22, Math.abs(x1 - x0) * 0.52);
    const ry = Math.max(18, Math.abs(y1 - y0) * 0.50);
    if (cx < -rx || cy < -ry || cx > this.w + rx || cy > this.h2 + ry) return;
    g.save();
    g.translate(cx, cy);
    g.rotate(-0.08);
    g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, 7);
    g.strokeStyle = mapTone('#6a2a22', '#c9a0a8'); g.lineWidth = s > 0.04 ? 2.8 : 2.1; g.stroke();
    g.beginPath(); g.ellipse(0, 0, rx + 5, ry + 4, 0, 0, 7);
    g.strokeStyle = mapTone('#8a6230', '#d8c48a'); g.lineWidth = 1.3; g.setLineDash([5, 3]); g.stroke(); g.setLineDash([]);
    const stampW = Math.max(46, 58 * Math.min(1.2, Math.max(0.7, s * 8)));
    const stampH = 16;
    const stampY = ry - 14;
    g.fillStyle = mapTone('#8a2a22', '#7a3040');
    g.fillRect(-stampW / 2, stampY - stampH / 2, stampW, stampH);
    g.strokeStyle = mapTone('#3a2a18', '#c9d4ee'); g.lineWidth = 1.1;
    g.strokeRect(-stampW / 2, stampY - stampH / 2, stampW, stampH);
    g.fillStyle = mapTone('#f4ead2', '#f0ecfa');
    g.font = '700 11px "IM Fell English", Georgia, serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('BOSS', 0, stampY);
    g.restore();
  }
  drawOpenZones(zones) {
    const g = this.g;
    for (const z of zones) {
      if (!z.bounds || z.sealed) continue;
      const [x0, y0] = this.toScreen(z.bounds.minE, z.bounds.maxN);
      const [x1, y1] = this.toScreen(z.bounds.maxE, z.bounds.minN);
      g.save();
      g.strokeStyle = mapTone('#6a543855','#8aa4d855'); g.lineWidth = 1; g.setLineDash([3, 5]); g.strokeRect(x0, y0, x1 - x0, y1 - y0); g.setLineDash([]);
      g.restore();
    }
  }
  drawSealedFog(zones) {
    if (!zones.some(z => z.sealed && z.bounds)) return;
    const key = this.fogCacheKey(zones);
    if (!this.fogPadHit(key)) {
      const pad = this.fogPad();
      this.beginPad(pad);
      this.fogLayer = this.buildFogLayer(zones);
      this.endPad();
      this._fogKey = key;
      this._fogPad = pad;
      this._fogView = { E: this.view.E, N: this.view.N };
    }
    const g = this.g;
    g.save();
    g.globalAlpha = 0.60;
    this.blitFogLayer();
    g.restore();
  }
  buildWarFogLayer(st) {
    const dpr = Math.max(0.5, (this.dpr || 1) * 0.5);
    const w = Math.max(2, Math.round(this.w * dpr));
    const h = Math.max(2, Math.round(this.h2 * dpr));
    const uv = uvMap();
    const mask = document.createElement('canvas');
    mask.width = w; mask.height = h;
    const m = mask.getContext('2d');
    m.setTransform(dpr, 0, 0, dpr, 0, 0);
    m.fillStyle = '#fff';
    m.fillRect(0, 0, this.w, this.h2);
    const holes = document.createElement('canvas');
    holes.width = w; holes.height = h;
    const hg = holes.getContext('2d');
    hg.setTransform(dpr, 0, 0, dpr, 0, 0);
    hg.fillStyle = '#fff';
    const patches = [...(st.fog?.fogPatches || [])];
    if (st.pos && Number.isFinite(st.pos.E)) patches.push({ E: st.pos.E, N: st.pos.N, r: 540 });
    for (const p of patches) {
      const [x, y] = this.toScreen(p.E, p.N);
      const r = Math.max(16, p.r * this.view.s);
      this.traceOrganicBlob(hg, x, y, r, r * 0.92, this.fogHash(`${Math.round(p.E)}:${Math.round(p.N)}:clear`), 16);
      hg.fill();
    }
    const softHoles = this.blurCanvas(holes, Math.max(12, 18 * dpr));
    m.setTransform(1, 0, 0, 1, 0, 0);
    m.globalCompositeOperation = 'destination-out';
    m.drawImage(softHoles, 0, 0);
    m.globalCompositeOperation = 'source-over';
    const soft = this.blurCanvas(mask, Math.max(8, 12 * dpr));
    const fog = document.createElement('canvas');
    fog.width = w; fog.height = h;
    const f = fog.getContext('2d');
    if (uv) {
      f.fillStyle = '#07060e';
      f.fillRect(0, 0, w, h);
      f.fillStyle = '#12101c';
      f.fillRect(0, 0, w, h);
    } else {
      f.fillStyle = '#d8ccb0';
      f.fillRect(0, 0, w, h);
      f.fillStyle = '#cfc3a6';
      f.fillRect(0, 0, w, h);
    }
    const img = f.getImageData(0, 0, w, h); const d = img.data;
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
      const n = Math.imul(x + 31, 374761393) ^ Math.imul(y + 17, 668265263);
      const grain = ((n >>> 16) & 255) - 128;
      d[i] = Math.max(0, Math.min(255, d[i] + grain * (uv ? 0.05 : 0.045)));
      d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + grain * (uv ? 0.04 : 0.038)));
      d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + grain * (uv ? 0.07 : 0.03) + (uv ? 6 : 0)));
    }
    f.putImageData(img, 0, 0);
    f.globalCompositeOperation = 'destination-in';
    f.drawImage(soft, 0, 0);
    f.globalCompositeOperation = 'source-atop';
    f.setTransform(dpr, 0, 0, dpr, 0, 0);
    const rnd = this.fogRand(this.fogHash('war-mist'));
    for (let i = 0; i < 18; i++) {
      const x = rnd() * this.w, y = rnd() * this.h2;
      const rad = 40 + rnd() * 90;
      const grd = f.createRadialGradient(x, y, rad * 0.12, x, y, rad);
      grd.addColorStop(0, uv ? 'rgba(72,64,140,.38)' : 'rgba(214,204,180,.55)');
      grd.addColorStop(1, uv ? 'rgba(7,6,14,0)' : 'rgba(207,195,166,0)');
      f.fillStyle = grd;
      f.beginPath(); f.arc(x, y, rad, 0, 7); f.fill();
    }
    f.setTransform(1, 0, 0, 1, 0, 0);
    f.globalCompositeOperation = 'source-over';
    return fog;
  }
  drawWarFog(st) {
    const key = this.warFogKey(st);
    if (!this.fogPadHit(key)) {
      const pad = this.fogPad();
      this.beginPad(pad);
      this.fogLayer = this.buildWarFogLayer(st);
      this.endPad();
      this._fogKey = key;
      this._fogPad = pad;
      this._fogView = { E: this.view.E, N: this.view.N };
    }
    const g = this.g;
    g.save();
    g.globalAlpha = 1;
    this.blitFogLayer();
    this.blitFogLayer();
    g.restore();
  }
  drawSealedLabels(zones, fog = null) {
    const g = this.g;
    g.save();
    g.font = 'italic 13px "IM Fell English", Georgia, serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const z of zones) {
      if (!z.sealed || !z.bounds) continue;
      if (fog && !pointRevealed(fog, z.bounds.E, z.bounds.N, 0)) continue;
      const [x, y] = this.toScreen(z.bounds.E, z.bounds.N);
      if (x < 12 || y < 48 || x > this.w - 12 || y > this.h2 - 36) continue;
      const label = z.name + ' · sealed';
      g.lineWidth = 3.2; g.strokeStyle = mapTone('#efe7d5cc','#1c1a28cc');
      g.strokeText(label, x, y);
      g.fillStyle = mapTone('#4a3b2ab8','#c4bfd6b8');
      g.fillText(label, x, y);
    }
    g.restore();
  }
  drawVehicleLock(x, y) {
    const g = this.g;
    g.save();
    g.translate(x, y);
    g.beginPath(); g.arc(0, 0, 6.2, 0, 7);
    g.fillStyle = mapTone('#efe8d6','#1a1826'); g.fill();
    g.lineWidth = 1.2; g.strokeStyle = mapTone('#17140f','#ddd8ee'); g.stroke();
    g.beginPath(); g.arc(0, 0.4, 2.5, 0, 7); g.stroke();
    g.beginPath();
    g.moveTo(0, 0.4); g.lineTo(0, -1.6);
    g.moveTo(-2.2, 0.4); g.lineTo(2.2, 0.4);
    g.moveTo(-1.5, 2.2); g.lineTo(1.5, -1.4);
    g.stroke();
    g.restore();
  }
  marker(a, x, y, closeA = 0) {
    const g = this.g; const t = a.st.tier;
    const kind = classifySurveySymbol(a) || 'church';
    const pict = this.ensurePictorial();
    const pal = pict.pal;
    if (a.sealed) g.globalAlpha = 0.38;
    const size = a.st.ready ? 28 + a.st.tierIndex * 2.2 : 26;
    this.paintParchmentHalo(x, y, size + 18);
    g.beginPath(); g.ellipse(x + 1, y + 13, size + 8, 4.2, 0, 0, 7);
    g.fillStyle = pal.shadow; g.fill();
    if (a.hold) {
      const wash = a.hold.mine ? TEAL_WASH : (a.hold.color || '#7a3040');
      g.beginPath(); g.ellipse(x, y + 8, size + 10, size * 0.38, 0, 0, 7);
      g.fillStyle = wash + '33'; g.fill();
      g.beginPath(); g.ellipse(x, y + 8, size + 8, size * 0.32, 0, 0, 7);
      g.setLineDash([4, 3]); g.strokeStyle = wash; g.lineWidth = a.hold.mine ? 2.6 : 2.1; g.stroke(); g.setLineDash([]);
      g.fillStyle = wash; g.fillRect(x + 12, y - 24, 2, 12); g.fillRect(x + 13, y - 24, 8, 5);
    }
    if (a.st.ready) {
      const pulse = a.st.tierIndex >= 4 && !this.reduced ? (Math.sin((this.t || 0) / 400) + 1) / 2 : 0; if (a.st.tierIndex >= 4) this.anim = true;
      g.beginPath(); g.ellipse(x, y + 10, size + 11 + pulse * 2, 5.4 + pulse, 0, 0, 7);
      g.strokeStyle = OCHRE; g.globalAlpha = 0.55 + pulse * 0.3; g.lineWidth = 1.5; g.stroke(); g.globalAlpha = 1;
    }
    const stamp = pict.spots[kind] || pict.spots.church;
    const iconSize = Math.max(42, size * 1.85);
    g.save(); g.globalAlpha = a.sealed ? 0.38 : (a.st.ready ? 1 : 0.94);
    if (!this.drawRelicIcon(a, x, y, iconSize, a.sealed ? 0.42 : (a.st.ready ? 0.96 : 0.9))) {
      g.drawImage(stamp, x - stamp.width / 2, y - stamp.height / 2 - 2);
    }
    g.restore();
    if (a.st.ready) {
      g.fillStyle = t.color; g.beginPath(); g.arc(x + size + 8, y - size - 8, 3.2, 0, 7); g.fill();
    }
    if (a.happening) {
      this.anim = true;
      const pulse = this.reduced ? 0.4 : (Math.sin((this.t || 0) / 420) + 1) / 2;
      g.beginPath(); g.arc(x, y, 20 + pulse * 6, 0, 7);
      g.strokeStyle = pulse > 0.5 ? '#8a2a22' : '#b86a22'; g.lineWidth = 2; g.setLineDash([3, 3]); g.stroke(); g.setLineDash([]);
      g.save(); g.translate(x, y - (a.st.ready ? 24 : 20));
      g.beginPath(); g.moveTo(0, -5); g.lineTo(1.6, -1.4); g.lineTo(5.2, -1.4); g.lineTo(2.3, 0.8); g.lineTo(3.4, 4.6); g.lineTo(0, 2.2); g.lineTo(-3.4, 4.6); g.lineTo(-2.3, 0.8); g.lineTo(-5.2, -1.4); g.lineTo(-1.6, -1.4); g.closePath();
      g.fillStyle = '#8a2a22'; g.fill(); g.restore();
    }
    if (a.landmarkTier === 'seat') {
      g.beginPath(); g.moveTo(x, y - size - 24); g.lineTo(x - 6, y - size - 16); g.lineTo(x + 6, y - size - 16); g.closePath();
      g.fillStyle = '#c4963a'; g.fill(); g.strokeStyle = mapInk(); g.lineWidth = 1.1; g.stroke();
      g.beginPath(); g.moveTo(x - 7, y - size - 16); g.lineTo(x + 7, y - size - 16); g.strokeStyle = '#8a6230'; g.lineWidth = 1.4; g.stroke();
    } else if (a.landmarkTier === 'stronghold') {
      g.beginPath(); g.ellipse(x, y + 10, size + 10, 5, 0, 0, 7); g.strokeStyle = mapTone('#6a5438','#9aadd4'); g.lineWidth = 1.5; g.stroke();
    }
    if (a.unreviewed) { g.beginPath(); g.arc(x + 12, y - 12, 3, 0, 7); g.fillStyle = '#a34a28'; g.fill(); }
    g.globalAlpha = 1;
    if (a.vehicleLocked) this.drawVehicleLock(x + size + 8, y + size);
    this.markers.push({ x, y, a });
  }
}
