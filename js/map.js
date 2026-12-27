// Canvas parish survey drawn from bundled open data (BNG metres). No tile server needed.
import { tierPath } from './art.js';
import {
  WATERWAYS, LAND_WASHES, classifySurveySymbol, closeZoomAlpha,
} from './cartography.js';
import { zoneIdForAnchor, campaignBossZone } from './towns.js';
import { pointRevealed, START_ZOOM } from './fog.js';

const INK = '#2a2118';
const INK_SOFT = '#4a3b2a';
const VELLUM = '#f0e2bc';
const OCHRE = '#b8862e';
const TEAL_WASH = '#2a7a72';

function uvMap() {
  try { return document.documentElement.getAttribute('data-theme') === 'uv'; } catch { return false; }
}
function mapInk() { return uvMap() ? '#f0ecfa' : INK; }
function mapInkSoft() { return uvMap() ? '#d5d0e6' : INK_SOFT; }
function mapVellum() { return uvMap() ? '#15131d' : VELLUM; }
function mapPaper() { return uvMap() ? '#15131d' : '#f0e2bc'; }
function mapHalo() { return uvMap() ? '#100e18' : '#f0e2bc'; }
function mapTone(light, dark) { return uvMap() ? dark : light; }

export class MapView {
  constructor(canvas, geo, hooks) {
    this.c = canvas; this.g = canvas.getContext('2d'); this.geo = geo; this.h = hooks;
    this.view = null; this.dirty = true; this.pointers = new Map(); this.markers = [];
    this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.paper = null; this.userMoved = false; this._fitBox = null; this.hover = null;
    this.fogLayer = null; this._fogKey = null;
    const ro = new ResizeObserver(() => this.resize()); ro.observe(canvas);
    document.addEventListener('cv-theme', () => {
      this.paper = this.makePaper();
      this.fogLayer = null;
      this._fogKey = null;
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
    const loop = t => { this.t = t; if (this.dirty || (!this.reduced && this.anim)) this.draw(); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }
  resize() {
    const r = this.c.getBoundingClientRect(); if (!r.width) return;
    this.dpr = Math.min(2, devicePixelRatio || 1); this.w = r.width; this.h2 = r.height;
    this.c.width = r.width * this.dpr; this.c.height = r.height * this.dpr;
    this.paper = this.makePaper();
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
    const img = g.getImageData(0, 0, c.width, c.height); const d = img.data;
    for (let y = 0, i = 0; y < c.height; y++) for (let x = 0; x < c.width; x++, i += 4) {
      const n = Math.imul(x + 19, 374761393) ^ Math.imul(y + 7, 668265263);
      const grain = ((n >>> 16) & 255) - 128;
      d[i] = Math.max(0, Math.min(255, d[i] + grain * (uv ? 0.045 : 0.07)));
      d[i + 1] = Math.max(0, Math.min(255, d[i + 1] + grain * (uv ? 0.04 : 0.055) - (uv ? 1 : 2)));
      d[i + 2] = Math.max(0, Math.min(255, d[i + 2] + grain * (uv ? 0.06 : 0.04) + (uv ? 4 : -8)));
    }
    g.putImageData(img, 0, 0);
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
      g.globalAlpha = 0.07;
      for (let i = 0; i < 14; i++) {
        const x = ((i * 97) % 100) / 100 * c.width, y = ((i * 53) % 100) / 100 * c.height;
        const rad = (50 + (i * 17) % 110) * dpr;
        const grd = g.createRadialGradient(x, y, 4, x, y, rad);
        grd.addColorStop(0, i % 2 ? '#c4a46a33' : '#a7844a2e'); grd.addColorStop(1, '#0000');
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
    let best = null, bd = 22;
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
  drawWater() {
    const g = this.g, s = this.view.s;
    g.save(); g.lineJoin = 'round'; g.lineCap = 'round';
    for (const w of this.waterways()) {
      if (!w.pts?.length) continue;
      g.beginPath();
      w.pts.forEach(([E, N], i) => { const [x, y] = this.toScreen(E, N); i ? g.lineTo(x, y) : g.moveTo(x, y); });
      g.strokeStyle = w.kind === 'canal' ? '#5d7380' : '#4e6a78';
      g.lineWidth = Math.max(0.85, Math.min(2.1, s * (w.kind === 'canal' ? 10 : 13)));
      g.globalAlpha = w.kind === 'canal' ? 0.34 : 0.4;
      g.stroke();
    }
    g.restore();
  }
  drawRails() {
    const rails = this.geo.railways; if (!rails?.length) return;
    const g = this.g, s = this.view.s;
    g.save(); g.lineJoin = 'round'; g.lineCap = 'round';
    g.strokeStyle = mapTone('#3a2a18','#c9d4ee'); g.globalAlpha = s > 0.04 ? 0.38 : 0.22;
    g.lineWidth = Math.max(0.7, Math.min(1.5, s * 7));
    g.setLineDash(s > 0.05 ? [5, 3] : [3, 2]);
    for (const r of rails) {
      if (!r.pts?.length) continue;
      g.beginPath();
      r.pts.forEach(([E, N], i) => { const [x, y] = this.toScreen(E, N); i ? g.lineTo(x, y) : g.moveTo(x, y); });
      g.stroke();
    }
    g.setLineDash([]);
    g.restore();
  }
  drawRoads() {
    const roads = this.geo.roads; if (!roads?.length) return;
    const g = this.g, s = this.view.s;
    g.save(); g.lineJoin = 'round'; g.lineCap = 'round';
    for (const pass of ['minor', 'main']) {
      g.strokeStyle = pass === 'main' ? mapTone('#8a6840','#b7c4e0') : mapTone('#a08058','#8f9fbe');
      g.globalAlpha = pass === 'main' ? (s > 0.05 ? 0.34 : 0.24) : (s > 0.05 ? 0.2 : 0.13);
      g.lineWidth = pass === 'main' ? Math.max(0.8, Math.min(1.7, s * 8)) : Math.max(0.55, Math.min(1.15, s * 5.5));
      for (const r of roads) {
        if ((r.class || 'minor') !== pass || !r.pts?.length) continue;
        g.beginPath();
        r.pts.forEach(([E, N], i) => { const [x, y] = this.toScreen(E, N); i ? g.lineTo(x, y) : g.moveTo(x, y); });
        g.stroke();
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
    const g = this.g, s = this.view.s;
    for (const w of LAND_WASHES) {
      const [x, y] = this.toScreen(w.E, w.N); const r = Math.max(10, w.r * s);
      if (x < -r || y < -r || x > this.w + r || y > this.h2 + r) continue;
      g.beginPath(); g.ellipse(x, y, r, r * 0.72, 0.3, 0, 7);
      g.fillStyle = w.kind === 'water' ? '#6a8a8a55' : w.kind === 'moor' ? '#8a7a4a44' : '#5d6e3e55';
      g.fill();
      if (w.kind !== 'water' && s > 0.03) {
        g.strokeStyle = w.kind === 'moor' ? '#6a5a3288' : '#3f4e2a88'; g.lineWidth = 1; g.stroke();
      }
    }
  }
  drawGrid() {
    const s = this.view.s; if (s < 0.03) return;
    const g = this.g; const step = s > 0.12 ? 500 : 1000;
    const a = this.toWorld(0, 0), b = this.toWorld(this.w, this.h2);
    const e0 = Math.floor(Math.min(a.E, b.E) / step) * step, e1 = Math.ceil(Math.max(a.E, b.E) / step) * step;
    const n0 = Math.floor(Math.min(a.N, b.N) / step) * step, n1 = Math.ceil(Math.max(a.N, b.N) / step) * step;
    g.save(); g.strokeStyle = mapTone('#6a543844','#8aa4d844'); g.lineWidth = 0.8;
    for (let E = e0; E <= e1; E += step) { const [x] = this.toScreen(E, 0); g.beginPath(); g.moveTo(x, 0); g.lineTo(x, this.h2); g.stroke(); }
    for (let N = n0; N <= n1; N += step) { const [, y] = this.toScreen(0, N); g.beginPath(); g.moveTo(0, y); g.lineTo(this.w, y); g.stroke(); }
    g.restore();
  }
  drawCreases() {
    const g = this.g;
    g.save(); g.strokeStyle = mapTone('#6a4e2c33','#8aa4d833'); g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(this.w * 0.33, 0); g.lineTo(this.w * 0.34, this.h2); g.stroke();
    g.beginPath(); g.moveTo(this.w * 0.67, 0); g.lineTo(this.w * 0.66, this.h2); g.stroke();
    g.beginPath(); g.moveTo(0, this.h2 * 0.5); g.lineTo(this.w, this.h2 * 0.505); g.stroke();
    g.restore();
  }
  drawVignette() {
    const g = this.g;
    const grd = g.createRadialGradient(this.w / 2, this.h2 / 2, Math.min(this.w, this.h2) * 0.34, this.w / 2, this.h2 / 2, Math.max(this.w, this.h2) * 0.78);
    grd.addColorStop(0, '#0000'); grd.addColorStop(1, mapTone('#5a3a1c66','#080614aa'));
    g.fillStyle = grd; g.fillRect(0, 0, this.w, this.h2);
    g.strokeStyle = mapTone('#3a2a18','#c9d4ee'); g.lineWidth = 8; g.strokeRect(4, 4, this.w - 8, this.h2 - 8);
    g.strokeStyle = '#8a6a3a'; g.lineWidth = 1.4; g.strokeRect(11, 11, this.w - 22, this.h2 - 22);
  }
  glyph(kind, x, y, size, ink = mapInk()) {
    const g = this.g; g.save(); g.translate(x, y); g.strokeStyle = ink; g.fillStyle = ink;
    g.lineWidth = Math.max(1.1, size * 0.09); g.lineJoin = 'round'; g.lineCap = 'round';
    const s = size;
    if (kind === 'church') {
      g.fillStyle = mapPaper(); g.fillRect(-s * 0.4, -s * 0.02, s * 0.8, s * 0.52); g.strokeRect(-s * 0.4, -s * 0.02, s * 0.8, s * 0.52);
      g.fillRect(-s * 0.16, -s * 0.38, s * 0.32, s * 0.38); g.strokeRect(-s * 0.16, -s * 0.38, s * 0.32, s * 0.38);
      g.beginPath(); g.moveTo(0, -s * 0.78); g.lineTo(0, -s * 0.38); g.moveTo(-s * 0.18, -s * 0.6); g.lineTo(s * 0.18, -s * 0.6); g.stroke();
    } else if (kind === 'masonic') {
      g.strokeRect(-s * 0.34, -s * 0.02, s * 0.68, s * 0.46);
      g.beginPath(); g.moveTo(-s * 0.42, s * 0.4); g.lineTo(0, -s * 0.5); g.lineTo(s * 0.42, s * 0.4); g.stroke();
      g.beginPath(); g.arc(0, -s * 0.08, s * 0.28, 0.2, Math.PI - 0.2); g.stroke();
    } else if (kind === 'graveyard') {
      for (const [dx, dy, h] of [[-s * 0.28, s * 0.08, 0.72], [0, -s * 0.04, 0.9], [s * 0.3, s * 0.12, 0.64]]) {
        g.beginPath(); g.moveTo(dx, dy + s * 0.28); g.lineTo(dx, dy - s * h * 0.42); g.moveTo(dx - s * 0.12, dy - s * h * 0.22); g.lineTo(dx + s * 0.12, dy - s * h * 0.22); g.stroke();
      }
    } else if (kind === 'parish') {
      g.strokeRect(-s * 0.48, -s * 0.18, s * 0.96, s * 0.62);
      g.beginPath(); g.moveTo(-s * 0.48, -s * 0.18); g.lineTo(0, -s * 0.52); g.lineTo(s * 0.48, -s * 0.18); g.stroke();
      g.strokeRect(-s * 0.1, s * 0.08, s * 0.2, s * 0.36);
    } else if (kind === 'mill') {
      g.beginPath(); g.arc(0, 0, s * 0.16, 0, 7); g.stroke();
      for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; g.beginPath(); g.moveTo(Math.cos(a) * s * 0.16, Math.sin(a) * s * 0.16); g.lineTo(Math.cos(a) * s * 0.52, Math.sin(a) * s * 0.52); g.stroke(); }
      g.strokeRect(-s * 0.28, s * 0.18, s * 0.56, s * 0.34);
    } else if (kind === 'town_hall' || kind === 'parish') {
      g.fillStyle = mapPaper(); g.fillRect(-s * 0.42, -s * 0.08, s * 0.84, s * 0.5); g.strokeRect(-s * 0.42, -s * 0.08, s * 0.84, s * 0.5);
      g.beginPath(); g.moveTo(-s * 0.5, -s * 0.08); g.lineTo(0, -s * 0.48); g.lineTo(s * 0.5, -s * 0.08); g.closePath(); g.stroke();
      g.strokeRect(-s * 0.08, s * 0.12, s * 0.16, s * 0.3);
      g.beginPath(); g.moveTo(-s * 0.28, s * 0.08); g.lineTo(-s * 0.28, s * 0.42); g.moveTo(s * 0.28, s * 0.08); g.lineTo(s * 0.28, s * 0.42); g.stroke();
    } else if (kind === 'canal') {
      g.beginPath(); g.moveTo(-s * 0.5, -s * 0.18); g.lineTo(s * 0.5, -s * 0.18); g.moveTo(-s * 0.5, s * 0.22); g.lineTo(s * 0.5, s * 0.22); g.stroke();
      g.strokeRect(-s * 0.12, -s * 0.34, s * 0.24, s * 0.72);
    } else if (kind === 'woods') {
      g.beginPath(); g.moveTo(0, -s * 0.52); g.lineTo(s * 0.26, s * 0.02); g.lineTo(-s * 0.26, s * 0.02); g.closePath(); g.stroke();
      g.beginPath(); g.moveTo(0, s * 0.02); g.lineTo(0, s * 0.28); g.stroke();
      g.beginPath(); g.moveTo(-s * 0.28, -s * 0.22); g.lineTo(-s * 0.06, s * 0.16); g.lineTo(-s * 0.5, s * 0.16); g.closePath(); g.stroke();
      g.beginPath(); g.moveTo(-s * 0.28, s * 0.16); g.lineTo(-s * 0.28, s * 0.36); g.stroke();
      g.beginPath(); g.moveTo(s * 0.28, -s * 0.16); g.lineTo(s * 0.5, s * 0.2); g.lineTo(s * 0.06, s * 0.2); g.closePath(); g.stroke();
      g.beginPath(); g.moveTo(s * 0.28, s * 0.2); g.lineTo(s * 0.28, s * 0.38); g.stroke();
    } else if (kind === 'castle') {
      g.fillStyle = mapPaper();
      g.fillRect(-s * 0.3, -s * 0.18, s * 0.6, s * 0.58); g.strokeRect(-s * 0.3, -s * 0.18, s * 0.6, s * 0.58);
      for (const dx of [-s * 0.3, -s * 0.08, s * 0.14]) {
        g.fillRect(dx, -s * 0.4, s * 0.16, s * 0.24); g.strokeRect(dx, -s * 0.4, s * 0.16, s * 0.24);
      }
      g.strokeRect(-s * 0.08, s * 0.12, s * 0.16, s * 0.28);
      g.beginPath(); g.moveTo(-s * 0.18, s * 0.02); g.lineTo(-s * 0.18, s * 0.12); g.moveTo(s * 0.18, s * 0.02); g.lineTo(s * 0.18, s * 0.12); g.stroke();
    } else if (kind === 'manor') {
      g.fillStyle = mapPaper();
      g.fillRect(-s * 0.42, -s * 0.02, s * 0.84, s * 0.46); g.strokeRect(-s * 0.42, -s * 0.02, s * 0.84, s * 0.46);
      g.beginPath(); g.moveTo(-s * 0.48, -s * 0.02); g.lineTo(0, -s * 0.5); g.lineTo(s * 0.48, -s * 0.02); g.closePath(); g.stroke();
      g.strokeRect(s * 0.16, -s * 0.42, s * 0.1, s * 0.22);
      g.strokeRect(-s * 0.08, s * 0.16, s * 0.16, s * 0.28);
      g.strokeRect(-s * 0.32, s * 0.08, s * 0.14, s * 0.12);
      g.strokeRect(s * 0.18, s * 0.08, s * 0.14, s * 0.12);
    } else if (kind === 'stone') {
      g.beginPath(); g.moveTo(-s * 0.16, s * 0.4); g.lineTo(-s * 0.1, -s * 0.42); g.lineTo(s * 0.14, -s * 0.36); g.lineTo(s * 0.2, s * 0.4); g.closePath(); g.stroke();
    } else {
      g.beginPath(); g.arc(0, 0, s * 0.22, 0, 7); g.stroke();
      g.beginPath(); g.moveTo(-s * 0.34, 0); g.lineTo(s * 0.34, 0); g.moveTo(0, -s * 0.34); g.lineTo(0, s * 0.34); g.stroke();
    }
    g.restore();
  }
  drawAmbient(alpha, occupied = []) {
    if (alpha <= 0.02) return;
    const g = this.g, s = this.view.s; const placed = occupied.slice();
    g.save(); g.globalAlpha = alpha;
    for (const lm of AMBIENT_LANDMARKS) {
      const [x, y] = this.toScreen(lm.E, lm.N);
      if (x < 10 || y < 64 || x > this.w - 10 || y > this.h2 - 48) continue;
      g.beginPath(); g.arc(x, y, s > 0.16 ? 11 : 9, 0, 7); g.fillStyle = mapTone('#f0e2bcc8','#1a1826c8'); g.fill();
      this.glyph(lm.kind, x, y, s > 0.16 ? 16 : 13);
      const nearTown = occupied.some(b => x > b[0] - 18 && x < b[2] + 18 && y > b[1] - 18 && y < b[3] + 22);
      if (s > 0.13 && !nearTown) {
        g.font = 'italic 11px "IM Fell English", Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'top';
        const label = lm.name; const wd = g.measureText(label).width;
        const hits = box => placed.some(b => !(box[2] < b[0] || box[0] > b[2] || box[3] < b[1] || box[1] > b[3]));
        const below = [x - wd / 2 - 4, y + 13, x + wd / 2 + 4, y + 29];
        const above = [x - wd / 2 - 4, y - 28, x + wd / 2 + 4, y - 12];
        const box = !hits(below) ? below : !hits(above) ? above : null;
        if (box) {
          placed.push(box); g.lineWidth = 3; g.strokeStyle = mapPaper();
          const ty = box === below ? y + 15 : y - 27;
          g.strokeText(label, x, ty); g.fillStyle = mapInk(); g.fillText(label, x, ty);
        }
      }
    }
    g.restore();
  }
  draw() {
    if (!this.view || !this.w) return;
    this.dirty = false; const g = this.g, st = this.h.state(), s = this.view.s;
    const closeA = closeZoomAlpha(s);
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    if (this.paper) g.drawImage(this.paper, 0, 0, this.w, this.h2);
    else { g.fillStyle = mapVellum(); g.fillRect(0, 0, this.w, this.h2); }
    g.lineWidth = 1.2;
    this.ring(this.geo.regions.kirklees, mapTone('#cbb89233','#2a283844'), mapTone('#6a5438','#9aadd4'), [3, 4]);
    this.ring(this.geo.regions.calderdale, mapTone('#dcc89a55','#2e2a3c55'), mapTone('#3a2a18','#c9d4ee'));
    this.ring(this.geo.regions.hudFootprint, mapTone('#d4c09444','#2a283844'), mapTone('#3a2a18','#c9d4ee'), [6, 3]);
    if (this.geo.regions.bradford) this.ring(this.geo.regions.bradford, mapTone('#d8c49a44','#2c283844'), mapTone('#3a2a18','#c9d4ee'), [5, 3]);
    this.drawWashes();
    this.drawRoads();
    this.drawRails();
    this.drawWater();
    this.drawGrid();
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
      for (const m of this.spreadMarks(raw, s > 0.08 ? 24 : 18)) { this.marker(m.a, m.x, m.y, closeA); labelled.push(m); }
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
      g.font = `${t.streets > 200 ? '' : 'italic '}${fs}px "IM Fell English", Georgia, serif`;
      const wd = g.measureText(t.name).width; const box = [x - wd / 2 - 4, y - fs, x + wd / 2 + 4, y + fs];
      if (placed.some(b => !(box[2] < b[0] || box[0] > b[2] || box[3] < b[1] || box[1] > b[3]))) continue;
      placed.push([box[0] - 8, box[1] - 8, box[2] + 8, box[3] + 10]); g.lineWidth = 3; g.strokeStyle = mapPaper(); g.strokeText(t.name, x, y);
      g.fillStyle = t.confidence === 'low' ? mapTone('#4a3b2acc','#c4bfd6cc') : mapInk(); g.fillText(t.name, x, y);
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
  fogCacheKey(zones) {
    const v = this.view;
    const ids = zones.filter(z => z.bounds).map(z => `${z.id}:${z.sealed ? 1 : 0}`).join(',');
    return [v.E.toFixed(2), v.N.toFixed(2), v.s.toFixed(5), this.w, this.h2, this.dpr, ids].join('|');
  }
  warFogKey(st) {
    const v = this.view;
    const patches = (st.fog?.fogPatches || []).map(p => `${Math.round(p.E)},${Math.round(p.N)},${Math.round(p.r)}`).join(';');
    const pos = st.pos ? `${Math.round(st.pos.E)},${Math.round(st.pos.N)}` : '';
    return [v.E.toFixed(2), v.N.toFixed(2), v.s.toFixed(5), this.w, this.h2, this.dpr, uvMap() ? 1 : 0, patches, pos].join('|');
  }
  buildFogLayer(zones) {
    const dpr = this.dpr || 1;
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
    if (this._fogKey !== key || !this.fogLayer) {
      this.fogLayer = this.buildFogLayer(zones);
      this._fogKey = key;
    }
    const g = this.g;
    g.save();
    g.globalAlpha = 0.60;
    g.drawImage(this.fogLayer, 0, 0, this.w, this.h2);
    g.restore();
  }
  buildWarFogLayer(st) {
    const dpr = this.dpr || 1;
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
    if (this._fogKey !== key || !this.fogLayer) {
      this.fogLayer = this.buildWarFogLayer(st);
      this._fogKey = key;
    }
    const g = this.g;
    g.save();
    g.globalAlpha = 1;
    g.drawImage(this.fogLayer, 0, 0, this.w, this.h2);
    g.drawImage(this.fogLayer, 0, 0, this.w, this.h2);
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
    const kind = classifySurveySymbol(a);
    if (a.sealed) g.globalAlpha = 0.38;
    if (a.hold) {
      const wash = a.hold.mine ? TEAL_WASH : (a.hold.color || '#7a3040');
      g.beginPath(); g.arc(x, y, a.st.ready ? 22 : 18, 0, 7);
      g.fillStyle = wash + '33'; g.fill();
      g.beginPath(); g.arc(x, y, a.st.ready ? 18 : 14, 0, 7);
      g.setLineDash([4, 3]); g.strokeStyle = wash; g.lineWidth = a.hold.mine ? 2.8 : 2.2; g.stroke(); g.setLineDash([]);
      g.fillStyle = wash; g.fillRect(x + 8, y - 20, 2, 11); g.fillRect(x + 9, y - 20, 8, 5);
    }
    const size = a.st.ready ? 9 + a.st.tierIndex * 1.1 : 8;
    g.beginPath(); g.arc(x, y, size + 6, 0, 7);
    g.fillStyle = mapTone('#f0e2bcc8','#1a1826c8'); g.fill();
    if (a.st.ready) {
      const pulse = a.st.tierIndex >= 4 && !this.reduced ? (Math.sin((this.t || 0) / 400) + 1) / 2 : 0; if (a.st.tierIndex >= 4) this.anim = true;
      g.beginPath(); g.arc(x, y, size + 6 + pulse * 3, 0, 7);
      g.strokeStyle = mapInk(); g.lineWidth = 1.5; g.stroke();
      g.beginPath(); g.arc(x, y, size + 4, 0, 7);
      g.strokeStyle = OCHRE; g.globalAlpha = 0.4 + pulse * 0.35; g.lineWidth = 1.3; g.stroke(); g.globalAlpha = 1;
    } else {
      g.strokeStyle = mapInkSoft(); g.lineWidth = 1.2; g.stroke();
    }
    g.save(); g.globalAlpha = a.st.ready ? 1 : 0.72;
    this.glyph(kind || 'church', x, y, size + 5, mapInk());
    g.restore();
    if (a.st.ready) {
      g.fillStyle = t.color; g.beginPath(); g.arc(x + size + 6, y - size - 5, 2.7, 0, 7); g.fill();
    }
    if (a.happening) {
      this.anim = true;
      const pulse = this.reduced ? 0.4 : (Math.sin((this.t || 0) / 420) + 1) / 2;
      g.beginPath(); g.arc(x, y, 15 + pulse * 6, 0, 7);
      g.strokeStyle = pulse > 0.5 ? '#8a2a22' : '#b86a22'; g.lineWidth = 2; g.setLineDash([3, 3]); g.stroke(); g.setLineDash([]);
      g.save(); g.translate(x, y - (a.st.ready ? 18 : 15));
      g.beginPath(); g.moveTo(0, -5); g.lineTo(1.6, -1.4); g.lineTo(5.2, -1.4); g.lineTo(2.3, 0.8); g.lineTo(3.4, 4.6); g.lineTo(0, 2.2); g.lineTo(-3.4, 4.6); g.lineTo(-2.3, 0.8); g.lineTo(-5.2, -1.4); g.lineTo(-1.6, -1.4); g.closePath();
      g.fillStyle = '#8a2a22'; g.fill(); g.restore();
    }
    if (a.landmarkTier === 'seat') {
      g.beginPath(); g.arc(x, y, size + 11, 0, 7); g.strokeStyle = '#8a6230'; g.lineWidth = 2.2; g.stroke();
      g.beginPath(); g.arc(x, y, size + 15, 0, 7); g.strokeStyle = '#c4963a'; g.lineWidth = 1.4; g.stroke();
      g.beginPath(); g.moveTo(x, y - size - 20); g.lineTo(x - 5, y - size - 13); g.lineTo(x + 5, y - size - 13); g.closePath();
      g.fillStyle = '#c4963a'; g.fill(); g.strokeStyle = mapInk(); g.lineWidth = 1; g.stroke();
    } else if (a.landmarkTier === 'stronghold') {
      g.beginPath(); g.arc(x, y, size + 10, 0, 7); g.strokeStyle = mapTone('#6a5438','#9aadd4'); g.lineWidth = 1.6; g.stroke();
    }
    if (a.unreviewed) { g.beginPath(); g.arc(x + 8, y - 8, 3, 0, 7); g.fillStyle = '#a34a28'; g.fill(); }
    g.globalAlpha = 1;
    if (a.vehicleLocked) this.drawVehicleLock(x + size + 7, y + size - 1);
    this.markers.push({ x, y, a });
  }
}
