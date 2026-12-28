// Procedural cellar props for the Dowsing Ouija sitting: upturned pint glass and tallow stub.

function hash(n) {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

function fitCanvas(canvas, cssW, cssH) {
  if (!canvas) return null;
  const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
  const w = Math.max(1, Math.round(cssW * dpr));
  const h = Math.max(1, Math.round(cssH * dpr));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w: cssW, h: cssH, dpr };
}

export function drawOuijaGlass(canvas, {
  hot = 0,
  rattleX = 0,
  rattleY = 0,
  time = 0,
} = {}) {
  if (!canvas) return;
  const cssW = canvas.clientWidth || 92;
  const cssH = canvas.clientHeight || 92;
  const fit = fitCanvas(canvas, cssW, cssH);
  if (!fit) return;
  const { ctx, w, h } = fit;
  ctx.clearRect(0, 0, w, h);
  const cx = w * 0.5;
  const cy = h * 0.48;
  const R = Math.min(w, h) * 0.455;
  const shadowX = 5 + rattleX * 10;
  const shadowY = 10 + rattleY * 8;

  ctx.save();
  ctx.translate(cx + shadowX, cy + shadowY);
  ctx.scale(1.05, 0.38);
  const shadow = ctx.createRadialGradient(0, 0, R * 0.15, 0, 0, R * 1.25);
  shadow.addColorStop(0, 'rgba(10,6,2,0.62)');
  shadow.addColorStop(0.55, 'rgba(18,10,4,0.28)');
  shadow.addColorStop(1, 'rgba(18,10,4,0)');
  ctx.fillStyle = shadow;
  ctx.beginPath();
  ctx.arc(0, 0, R * 1.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.clip();

  const body = ctx.createRadialGradient(cx - R * 0.28, cy - R * 0.32, R * 0.08, cx, cy, R);
  body.addColorStop(0, 'rgba(255,248,230,0.06)');
  body.addColorStop(0.42, 'rgba(150,168,160,0.12)');
  body.addColorStop(0.78, 'rgba(48,58,54,0.28)');
  body.addColorStop(1, 'rgba(18,22,20,0.46)');
  ctx.fillStyle = body;
  ctx.fillRect(cx - R, cy - R, R * 2, R * 2);

  const oil = ctx.createRadialGradient(cx, cy + R * 0.12, R * 0.1, cx, cy, R * 0.92);
  oil.addColorStop(0, `rgba(92,58,18,${0.14 + hot * 0.12})`);
  oil.addColorStop(1, 'rgba(36,22,10,0.24)');
  ctx.fillStyle = oil;
  ctx.fillRect(cx - R, cy - R, R * 2, R * 2);

  ctx.beginPath();
  ctx.arc(cx, cy, R * 0.70, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(226,236,230,0.42)';
  ctx.lineWidth = Math.max(3.4, R * 0.11);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, R * 0.70, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(28,34,32,0.45)';
  ctx.lineWidth = Math.max(1.2, R * 0.03);
  ctx.stroke();

  const wall = ctx.createRadialGradient(cx, cy, R * 0.58, cx, cy, R * 0.92);
  wall.addColorStop(0, 'rgba(255,255,255,0)');
  wall.addColorStop(0.72, 'rgba(90,110,104,0.10)');
  wall.addColorStop(1, 'rgba(20,26,24,0.28)');
  ctx.fillStyle = wall;
  ctx.beginPath();
  ctx.arc(cx, cy, R * 0.92, 0, Math.PI * 2);
  ctx.fill();

  const base = ctx.createRadialGradient(cx - R * 0.08, cy - R * 0.1, R * 0.04, cx, cy, R * 0.58);
  base.addColorStop(0, 'rgba(236,244,240,0.20)');
  base.addColorStop(0.7, 'rgba(120,138,132,0.12)');
  base.addColorStop(1, 'rgba(48,40,28,0.26)');
  ctx.fillStyle = base;
  ctx.beginPath();
  ctx.arc(cx, cy, R * 0.54, 0, Math.PI * 2);
  ctx.fill();

  for (let i = 0; i < 18; i++) {
    const a = hash(i + 3) * Math.PI * 2;
    const d = hash(i + 19) * R * 0.78;
    const px = cx + Math.cos(a) * d;
    const py = cy + Math.sin(a) * d;
    ctx.fillStyle = `rgba(48,32,16,${0.08 + hash(i + 7) * 0.16})`;
    ctx.beginPath();
    ctx.ellipse(px, py, 0.6 + hash(i) * 1.8, 0.4 + hash(i + 2) * 1.1, a, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();

  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(28,34,32,0.82)';
  ctx.lineWidth = Math.max(7.2, R * 0.20);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, R - Math.max(1.6, R * 0.04), 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(236,244,240,0.72)';
  ctx.lineWidth = Math.max(2.2, R * 0.06);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, R + Math.max(1.2, R * 0.03), 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(18,14,10,0.55)';
  ctx.lineWidth = Math.max(1.2, R * 0.03);
  ctx.stroke();

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, R * 0.98, 0, Math.PI * 2);
  ctx.clip();
  const spec = ctx.createLinearGradient(cx - R, cy - R, cx + R * 0.2, cy + R * 0.1);
  spec.addColorStop(0, 'rgba(255,255,255,0)');
  spec.addColorStop(0.35, 'rgba(255,255,255,0.0)');
  spec.addColorStop(0.5, 'rgba(255,252,240,0.55)');
  spec.addColorStop(0.62, 'rgba(255,255,255,0)');
  ctx.strokeStyle = spec;
  ctx.lineWidth = Math.max(3.2, R * 0.11);
  ctx.beginPath();
  ctx.arc(cx - R * 0.08, cy - R * 0.06, R * 0.78, Math.PI * 1.08, Math.PI * 1.52);
  ctx.stroke();

  ctx.fillStyle = 'rgba(255,255,255,0.62)';
  ctx.beginPath();
  ctx.ellipse(cx - R * 0.32, cy - R * 0.38, R * 0.16, R * 0.07, -0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,244,210,0.28)';
  ctx.beginPath();
  ctx.ellipse(cx + R * 0.28, cy + R * 0.22, R * 0.10, R * 0.045, 0.5, 0, Math.PI * 2);
  ctx.fill();

  const rimLight = 0.18 + Math.sin(time * 2.1) * 0.04;
  ctx.strokeStyle = `rgba(255,236,190,${rimLight})`;
  ctx.lineWidth = Math.max(1.4, R * 0.04);
  ctx.beginPath();
  ctx.arc(cx, cy, R * 0.90, Math.PI * 0.15, Math.PI * 0.72);
  ctx.stroke();
  ctx.restore();
}

export function drawOuijaCandle(canvas, {
  time = 0,
  flick = 1,
  shrink = 1,
  low = false,
  snuffed = false,
  dip = false,
} = {}) {
  if (!canvas) return;
  const cssW = canvas.clientWidth || 72;
  const cssH = canvas.clientHeight || 118;
  const fit = fitCanvas(canvas, cssW, cssH);
  if (!fit) return;
  const { ctx, w, h } = fit;
  ctx.clearRect(0, 0, w, h);

  const cx = w * 0.50;
  const saucerY = h * 0.88;
  const waxTop = h * (snuffed ? 0.52 : 0.48 + (1 - shrink) * 0.08);
  const waxH = saucerY - waxTop - h * 0.04;
  const waxW = w * 0.28;

  ctx.save();
  ctx.translate(cx, saucerY + h * 0.04);
  ctx.scale(1, 0.34);
  const pool = ctx.createRadialGradient(0, 0, w * 0.08, 0, 0, w * 0.46);
  pool.addColorStop(0, 'rgba(255,168,64,0.28)');
  pool.addColorStop(0.45, 'rgba(120,52,12,0.16)');
  pool.addColorStop(1, 'rgba(20,10,4,0)');
  ctx.fillStyle = pool;
  ctx.beginPath();
  ctx.arc(0, 0, w * 0.46, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(cx + w * 0.04, saucerY + h * 0.035);
  ctx.scale(1, 0.32);
  ctx.fillStyle = 'rgba(8,4,2,0.45)';
  ctx.beginPath();
  ctx.arc(0, 0, w * 0.40, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const tin = ctx.createRadialGradient(cx - w * 0.08, saucerY - h * 0.02, w * 0.04, cx, saucerY, w * 0.40);
  tin.addColorStop(0, '#8a8170');
  tin.addColorStop(0.35, '#5c5648');
  tin.addColorStop(0.7, '#3a342c');
  tin.addColorStop(1, '#221e18');
  ctx.fillStyle = tin;
  ctx.beginPath();
  ctx.ellipse(cx, saucerY, w * 0.40, h * 0.075, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(196,176,132,0.35)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(cx, saucerY - h * 0.012, w * 0.33, h * 0.052, 0, 0, Math.PI * 2);
  ctx.strokeStyle = 'rgba(28,22,16,0.55)';
  ctx.stroke();

  const puddle = ctx.createRadialGradient(cx - w * 0.04, saucerY - h * 0.03, w * 0.02, cx, saucerY - h * 0.01, w * 0.26);
  puddle.addColorStop(0, '#efe0b4');
  puddle.addColorStop(0.55, '#d2bc86');
  puddle.addColorStop(1, '#9a7c4a');
  ctx.fillStyle = puddle;
  ctx.beginPath();
  ctx.ellipse(cx, saucerY - h * 0.018, w * 0.27, h * 0.048, 0, 0, Math.PI * 2);
  ctx.fill();

  const wax = ctx.createLinearGradient(cx - waxW, waxTop, cx + waxW, saucerY);
  wax.addColorStop(0, '#cbb892');
  wax.addColorStop(0.28, '#f0e2bc');
  wax.addColorStop(0.62, '#e2cc96');
  wax.addColorStop(1, '#a88854');
  ctx.fillStyle = wax;
  ctx.beginPath();
  ctx.moveTo(cx - waxW * 0.92, saucerY - h * 0.03);
  ctx.bezierCurveTo(cx - waxW * 1.08, waxTop + waxH * 0.55, cx - waxW * 0.78, waxTop + h * 0.02, cx - waxW * 0.42, waxTop);
  ctx.quadraticCurveTo(cx, waxTop - h * 0.018, cx + waxW * 0.38, waxTop + h * 0.01);
  ctx.bezierCurveTo(cx + waxW * 0.92, waxTop + waxH * 0.18, cx + waxW * 1.12, waxTop + waxH * 0.62, cx + waxW * 0.88, saucerY - h * 0.03);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(255,244,210,0.28)';
  ctx.beginPath();
  ctx.ellipse(cx - waxW * 0.22, waxTop + waxH * 0.28, waxW * 0.16, waxH * 0.22, -0.2, 0, Math.PI * 2);
  ctx.fill();

  const drips = [
    { x: -0.78, y: 0.22, w: 0.16, h: 0.42 },
    { x: 0.70, y: 0.30, w: 0.14, h: 0.50 },
    { x: -0.18, y: 0.08, w: 0.12, h: 0.28 },
    { x: 0.28, y: 0.48, w: 0.11, h: 0.34 },
  ];
  for (const drip of drips) {
    const dx = cx + drip.x * waxW;
    const dy = waxTop + drip.y * waxH;
    ctx.fillStyle = '#e6d2a0';
    ctx.beginPath();
    ctx.moveTo(dx - drip.w * waxW, dy);
    ctx.quadraticCurveTo(dx, dy + drip.h * waxH, dx + drip.w * waxW * 0.7, dy + drip.h * waxH * 0.15);
    ctx.quadraticCurveTo(dx + drip.w * waxW * 0.2, dy - h * 0.01, dx - drip.w * waxW, dy);
    ctx.fill();
    ctx.fillStyle = 'rgba(120,86,40,0.28)';
    ctx.beginPath();
    ctx.ellipse(dx, dy + drip.h * waxH * 0.72, drip.w * waxW * 0.55, h * 0.012, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#d8c496';
  ctx.beginPath();
  ctx.ellipse(cx, waxTop + h * 0.006, waxW * 0.52, h * 0.028, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(90,58,22,0.35)';
  ctx.beginPath();
  ctx.ellipse(cx, waxTop + h * 0.01, waxW * 0.22, h * 0.014, 0, 0, Math.PI * 2);
  ctx.fill();

  const wickX = cx + Math.sin(time * 3.1) * 0.4;
  const wickTop = waxTop - h * 0.055;
  ctx.strokeStyle = '#1a120c';
  ctx.lineWidth = Math.max(1.4, w * 0.028);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, waxTop + h * 0.004);
  ctx.quadraticCurveTo(wickX + 1.2, waxTop - h * 0.02, wickX, wickTop);
  ctx.stroke();
  ctx.fillStyle = '#3a2414';
  ctx.beginPath();
  ctx.arc(wickX, wickTop, Math.max(1.1, w * 0.018), 0, Math.PI * 2);
  ctx.fill();

  if (!snuffed) {
    const sway = Math.sin(time * (low ? 11 : 6.4)) * (low ? 3.4 : 1.6) + Math.sin(time * 13.7) * 0.7;
    const flameH = h * (0.28 * shrink * (dip ? 0.48 : 1) * (0.88 + flick * 0.18));
    const flameW = w * (0.16 * (0.9 + flick * 0.12));
    const fx = wickX + sway;
    const fy = wickTop - flameH * 0.08;

    const glow = ctx.createRadialGradient(fx, fy - flameH * 0.35, flameW * 0.2, fx, fy - flameH * 0.2, flameH * 1.35);
    glow.addColorStop(0, `rgba(255,214,120,${0.42 * flick})`);
    glow.addColorStop(0.4, `rgba(255,140,40,${0.18 * flick})`);
    glow.addColorStop(1, 'rgba(255,120,20,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(fx, fy - flameH * 0.25, flameH * 1.35, 0, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(fx, fy);
    ctx.rotate(sway * 0.03);
    const outer = ctx.createRadialGradient(0, -flameH * 0.35, flameW * 0.1, 0, -flameH * 0.2, flameH);
    outer.addColorStop(0, 'rgba(255,248,220,0.95)');
    outer.addColorStop(0.28, 'rgba(255,196,72,0.92)');
    outer.addColorStop(0.62, 'rgba(232,96,18,0.78)');
    outer.addColorStop(1, 'rgba(120,28,6,0)');
    ctx.fillStyle = outer;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(flameW * 1.15, -flameH * 0.28, flameW * 0.72, -flameH * 0.78, 0, -flameH);
    ctx.bezierCurveTo(-flameW * 0.78, -flameH * 0.76, -flameW * 1.18, -flameH * 0.26, 0, 0);
    ctx.fill();

    const mid = ctx.createRadialGradient(0, -flameH * 0.28, 1, 0, -flameH * 0.22, flameH * 0.62);
    mid.addColorStop(0, 'rgba(255,252,230,0.95)');
    mid.addColorStop(0.45, 'rgba(255,186,64,0.85)');
    mid.addColorStop(1, 'rgba(255,120,24,0)');
    ctx.fillStyle = mid;
    ctx.beginPath();
    ctx.moveTo(0, -flameH * 0.04);
    ctx.bezierCurveTo(flameW * 0.62, -flameH * 0.28, flameW * 0.38, -flameH * 0.62, 0, -flameH * 0.78);
    ctx.bezierCurveTo(-flameW * 0.40, -flameH * 0.60, -flameW * 0.64, -flameH * 0.26, 0, -flameH * 0.04);
    ctx.fill();

    ctx.fillStyle = 'rgba(255,255,245,0.95)';
    ctx.beginPath();
    ctx.ellipse(0, -flameH * 0.28, flameW * 0.22, flameH * 0.20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(92,148,255,0.55)';
    ctx.beginPath();
    ctx.ellipse(0, -flameH * 0.08, flameW * 0.16, flameH * 0.10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  if (low || snuffed) {
    const smokeA = snuffed ? 0.55 : 0.22 + (1 - shrink) * 0.2;
    for (let i = 0; i < 4; i++) {
      const t = time * (0.7 + i * 0.13) + i;
      const sx = wickX + Math.sin(t * 1.7) * (4 + i * 2);
      const sy = wickTop - h * (0.08 + i * 0.07) - ((time * 18 + i * 11) % (h * 0.28));
      ctx.fillStyle = `rgba(168,164,156,${smokeA * (1 - i * 0.18)})`;
      ctx.beginPath();
      ctx.ellipse(sx, sy, 3.2 + i * 1.6, 6 + i * 2.4, Math.sin(t) * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

export function syncOuijaGlassRefraction(stage, glass, xPct, yPct) {
  if (!stage || !glass) return;
  const img = glass.querySelector('.ouija-glass-refract-img');
  const photo = stage.querySelector('.ouija-photo');
  if (!img || !photo) return;
  const box = stage.getBoundingClientRect();
  const mag = 1.42;
  const gw = glass.clientWidth || 108;
  const gh = glass.clientHeight || 108;
  const nw = photo.naturalWidth || box.width;
  const nh = photo.naturalHeight || box.height;
  const cover = Math.max(box.width / nw, box.height / nh);
  const drawW = nw * cover;
  const drawH = nh * cover;
  const ox = (box.width - drawW) / 2;
  const oy = (box.height - drawH) / 2;
  img.style.width = `${drawW * mag}px`;
  img.style.height = `${drawH * mag}px`;
  const gx = (Number(xPct) || 0) / 100 * box.width;
  const gy = (Number(yPct) || 0) / 100 * box.height;
  img.style.left = `${gw * 0.5 - (gx - ox) * mag}px`;
  img.style.top = `${gh * 0.48 - (gy - oy) * mag}px`;
}
