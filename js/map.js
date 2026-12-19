// Canvas map drawn from bundled open data (BNG metres). No tile server needed.
import { tierPath } from './art.js';

export class MapView {
  constructor(canvas, geo, hooks) {
    this.c = canvas; this.g = canvas.getContext('2d'); this.geo = geo; this.h = hooks;
    this.view = null; this.dirty = true; this.pointers = new Map(); this.markers = [];
    this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const ro = new ResizeObserver(() => this.resize()); ro.observe(canvas);
    canvas.addEventListener('pointerdown', e => this.down(e));
    canvas.addEventListener('pointermove', e => this.move(e));
    canvas.addEventListener('pointerup', e => this.up(e));
    canvas.addEventListener('pointercancel', e => this.pointers.delete(e.pointerId));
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
    if (!this.view) this.fit(); this.dirty = true;
  }
  fit() {
    const pts = this.geo.regions.calderdale.flat().concat(this.geo.regions.hudFootprint.flat());
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const inset = Math.min(200, Math.max(120, this.h2 * 0.28));
    this.view = { E: (x0 + x1) / 2, N: (y0 + y1) / 2, s: Math.min((this.w - 24) / (x1 - x0), (this.h2 - inset) / (y1 - y0)) };
    this.dirty = true;
  }
  centerOn(E, N, s) { this.view.E = E; this.view.N = N; if (s) this.view.s = s; this.dirty = true; }
  toScreen(E, N) { const v = this.view; return [(E - v.E) * v.s + this.w / 2, -(N - v.N) * v.s + this.h2 / 2]; }
  toWorld(x, y) { const v = this.view; return { E: (x - this.w / 2) / v.s + v.E, N: -(y - this.h2 / 2) / v.s + v.N }; }
  pan(dx, dy) { this.view.E -= dx / this.view.s; this.view.N += dy / this.view.s; this.dirty = true; }
  zoomAt(x, y, f) { const before = this.toWorld(x, y); this.view.s = Math.max(0.004, Math.min(1.2, this.view.s * f)); const after = this.toWorld(x, y); this.view.E += before.E - after.E; this.view.N += before.N - after.N; this.dirty = true; }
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
  }
  up(e) {
    const p = this.pointers.get(e.pointerId); this.pointers.delete(e.pointerId);
    if (!p || this.moved) return;
    const hit = this.hit(e.offsetX, e.offsetY);
    if (hit?.cluster) { this.zoomAt(e.offsetX, e.offsetY, 2.6); return; }
    if (hit?.hq) { this.h.onHq?.(hit.hq); return; }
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
  draw() {
    if (!this.view || !this.w) return;
    this.dirty = false; const g = this.g, st = this.h.state(), s = this.view.s;
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    g.fillStyle = '#1a1612'; g.fillRect(0, 0, this.w, this.h2);
    g.lineWidth = 1.2;
    this.ring(this.geo.regions.kirklees, '#ffffff06', '#6b5f4b', [3, 4]);
    this.ring(this.geo.regions.calderdale, '#c9b48a14', '#b99a5f');
    this.ring(this.geo.regions.hudFootprint, '#c9b48a14', '#b99a5f', [6, 3]);
    // street points: real OS Open Names road features, drawn as an etched texture
    const S = this.geo.streets; const r = Math.max(1, Math.min(3.2, s * 28));
    g.fillStyle = s > 0.05 ? '#c9b48a8c' : s > 0.02 ? '#c9b48a66' : '#c9b48a40';
    for (let i = 0; i < S.length; i += 2) { const [x, y] = this.toScreen(S[i], S[i + 1]); if (x > -4 && y > -4 && x < this.w + 4 && y < this.h2 + 4) g.fillRect(x - r / 2, y - r / 2, r, r); }
    // settlement labels, bigger places first, skip overlaps
    g.textAlign = 'center'; g.textBaseline = 'middle'; const placed = [];
    for (const t of this.geo.settlements) {
      const minS = t.streets > 200 ? 0 : t.streets > 40 ? 0.012 : t.streets > 8 ? 0.03 : 0.07; if (s < minS) continue;
      const [x, y] = this.toScreen(t.E, t.N); if (x < 8 || y < 176 || x > this.w - 8 || y > this.h2 - 120) continue;
      const fs = t.streets > 200 ? 17 : t.streets > 40 ? 14 : 12;
      g.font = `${t.streets > 200 ? '' : 'italic '}${fs}px "IM Fell English", Georgia, serif`;
      const wd = g.measureText(t.name).width; const box = [x - wd / 2 - 4, y - fs, x + wd / 2 + 4, y + fs];
      if (placed.some(b => !(box[2] < b[0] || box[0] > b[2] || box[3] < b[1] || box[1] > b[3]))) continue;
      placed.push(box); g.lineWidth = 3; g.strokeStyle = '#1a1612'; g.strokeText(t.name, x, y); g.fillStyle = t.confidence === 'low' ? '#d9c9a6aa' : '#efe2c4'; g.fillText(t.name, x, y);
    }
    // anomalies with clustering at wide zoom
    this.markers = []; this.anim = false;
    const list = st.anchors; const cell = 62;
    if (s < 0.035) {
      const buckets = new Map();
      for (const a of list) { const [x, y] = this.toScreen(a.E, a.N); if (x < -20 || y < 160 || x > this.w + 20 || y > this.h2 - 100) continue; const k = Math.floor(x / cell) + ',' + Math.floor(y / cell); const b = buckets.get(k) || { n: 0, x: 0, y: 0, best: null, a, odd: false, hold: null }; b.n++; b.x += x; b.y += y; if (a.happening) b.odd = true; if (a.hold) b.hold = a.hold; if (a.st.ready && (!b.best || a.st.tierIndex > b.best.st.tierIndex)) b.best = a; buckets.set(k, b); }
      for (const b of buckets.values()) {
        const x = b.x / b.n, y = b.y / b.n; const t = b.best?.st.tier;
        if (b.n === 1) { this.marker(b.a, x, y); continue; }
        g.beginPath(); g.arc(x, y, 11 + Math.min(8, Math.sqrt(b.n) * 1.4), 0, 7); g.fillStyle = '#120f0cbb'; g.fill(); g.lineWidth = b.hold ? 3 : 2; g.strokeStyle = b.hold ? b.hold.color : (b.odd ? '#f2bb5c' : (t ? t.color : '#6b5f4b')); g.stroke();
        if (b.odd) { this.anim = true; g.fillStyle = '#f2bb5c'; g.font = '700 10px "Work Sans",sans-serif'; g.fillText('!', x + 12, y + 12); }
        g.fillStyle = '#efe6d4'; g.font = '600 12px "Work Sans",sans-serif'; g.fillText(String(b.n), x, y + 1); if (t) { g.fillStyle = t.color; g.fill(tierPath(t.shape, x + 12, y - 12, 5)); }
        this.markers.push({ x, y, cluster: true });
      }
    } else for (const a of list) { const [x, y] = this.toScreen(a.E, a.N); if (x > -20 && y > 170 && x < this.w + 20 && y < this.h2 - 110) this.marker(a, x, y); }
    // rival HQs: settlement level only, never a person's location
    for (const hq of st.hqs) {
      const [x, y] = this.toScreen(hq.E, hq.N); if (y < 190 || y > this.h2 - 100) continue; g.save(); g.translate(x, y - 22);
      g.beginPath(); g.moveTo(0, 12); g.lineTo(-9, -2); g.lineTo(-9, -12); g.lineTo(9, -12); g.lineTo(9, -2); g.closePath();
      g.fillStyle = hq.mine ? '#d3a254' : (hq.color || '#8e2a3a'); g.fill(); g.strokeStyle = '#120f0c'; g.lineWidth = 1.5; g.stroke();
      g.fillStyle = '#efe6d4'; g.font = '600 11px "Work Sans",sans-serif'; g.fillText(String(hq.n), 0, -5); g.restore();
      this.markers.push({ x, y: y - 26, hq });
    }
    // player position (dev or real), only ever drawn for this viewer
    if (st.pos) {
      const [x, y] = this.toScreen(st.pos.E, st.pos.N);
      g.beginPath(); g.arc(x, y, Math.max(6, st.pos.accuracy * s), 0, 7); g.fillStyle = '#f2bb5c22'; g.fill();
      g.beginPath(); g.arc(x, y, 7, 0, 7); g.fillStyle = st.pos.dev ? '#ff8a5c' : '#f2bb5c'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = '#120f0c'; g.stroke();
      if (s > 0.05) { g.beginPath(); g.arc(x, y, 100 * s, 0, 7); g.setLineDash([4, 4]); g.strokeStyle = '#f2bb5c88'; g.lineWidth = 1.2; g.stroke(); g.setLineDash([]); }
    }
    if (st.focus) { const [x, y] = this.toScreen(st.focus.E, st.focus.N); g.beginPath(); g.arc(x, y, 20, 0, 7); g.strokeStyle = '#f2bb5c'; g.lineWidth = 2; g.stroke(); }
  }
  marker(a, x, y) {
    const g = this.g; const t = a.st.tier;
    if (a.hold) {
      g.beginPath(); g.arc(x, y, a.st.ready ? 16 : 12, 0, 7);
      g.strokeStyle = a.hold.color || '#d3a254'; g.lineWidth = a.hold.mine ? 3.2 : 2.4; g.stroke();
      g.fillStyle = a.hold.color || '#d3a254';
      g.fillRect(x + 7, y - 18, 2, 11); g.fillRect(x + 8, y - 18, 8, 5);
    }
    if (!a.st.ready) {
      g.beginPath(); g.arc(x, y, 6, 0, 7); g.fillStyle = '#120f0c'; g.fill(); g.strokeStyle = '#6b5f4b'; g.lineWidth = 1.5; g.stroke();
      g.beginPath(); g.moveTo(x - 3, y - 3); g.lineTo(x + 3, y - 3); g.lineTo(x - 3, y + 3); g.lineTo(x + 3, y + 3); g.closePath(); g.strokeStyle = '#8f8068'; g.lineWidth = 1; g.stroke();
    } else {
      const size = 7 + a.st.tierIndex * 1.3;
      const pulse = a.st.tierIndex >= 4 && !this.reduced ? (Math.sin((this.t || 0) / 400) + 1) / 2 : 0; if (a.st.tierIndex >= 4) this.anim = true;
      g.save(); g.shadowColor = t.color; g.shadowBlur = 6 + a.st.tierIndex * 3 + pulse * 8;
      g.fillStyle = t.color; g.fill(tierPath(t.shape, x, y, size)); g.restore();
      g.lineWidth = 1.5; g.strokeStyle = '#120f0c'; g.stroke(tierPath(t.shape, x, y, size));
      if (t.shape === 'eye') { g.beginPath(); g.arc(x, y, 2.5, 0, 7); g.fillStyle = '#120f0c'; g.fill(); }
    }
    if (a.happening) {
      this.anim = true;
      const pulse = this.reduced ? 0.4 : (Math.sin((this.t || 0) / 420) + 1) / 2;
      g.beginPath(); g.arc(x, y, 14 + pulse * 7, 0, 7);
      g.strokeStyle = '#f2bb5c'; g.lineWidth = 2; g.setLineDash([3, 3]); g.stroke(); g.setLineDash([]);
      g.fillStyle = '#f2bb5c'; g.font = '700 11px "Work Sans",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('!', x, y - (a.st.ready ? 16 : 14));
    }
    if (a.unreviewed) { g.beginPath(); g.arc(x + 8, y - 8, 3, 0, 7); g.fillStyle = '#ff8a5c'; g.fill(); }
    this.markers.push({ x, y, a });
  }
}
