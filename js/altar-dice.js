// Siege the Altar — 3D weathered pub dice on the green baize.
// Solid opaque cubes: front faces only, recessed pips, felt shadows.

const FACE_NORMALS = {
  1: [0, 1, 0],
  6: [0, -1, 0],
  2: [0, 0, 1],
  5: [0, 0, -1],
  3: [1, 0, 0],
  4: [-1, 0, 0],
};

const FACE_AXES = {
  1: { u: [1, 0, 0], v: [0, 0, -1] },
  6: { u: [1, 0, 0], v: [0, 0, 1] },
  2: { u: [1, 0, 0], v: [0, 1, 0] },
  5: { u: [-1, 0, 0], v: [0, 1, 0] },
  3: { u: [0, 0, -1], v: [0, 1, 0] },
  4: { u: [0, 0, 1], v: [0, 1, 0] },
};

const PIPS = {
  1: [[0, 0]],
  2: [[-0.42, -0.42], [0.42, 0.42]],
  3: [[-0.42, -0.42], [0, 0], [0.42, 0.42]],
  4: [[-0.42, -0.42], [0.42, -0.42], [-0.42, 0.42], [0.42, 0.42]],
  5: [[-0.42, -0.42], [0.42, -0.42], [0, 0], [-0.42, 0.42], [0.42, 0.42]],
  6: [[-0.42, -0.46], [0.42, -0.46], [-0.42, 0], [0.42, 0], [-0.42, 0.46], [0.42, 0.46]],
};

const EDGES = [
  { a: [-1, 1, -1], b: [1, 1, -1], faces: [1, 5] },
  { a: [1, 1, -1], b: [1, 1, 1], faces: [1, 3] },
  { a: [1, 1, 1], b: [-1, 1, 1], faces: [1, 2] },
  { a: [-1, 1, 1], b: [-1, 1, -1], faces: [1, 4] },
  { a: [-1, -1, -1], b: [1, -1, -1], faces: [6, 5] },
  { a: [1, -1, -1], b: [1, -1, 1], faces: [6, 3] },
  { a: [1, -1, 1], b: [-1, -1, 1], faces: [6, 2] },
  { a: [-1, -1, 1], b: [-1, -1, -1], faces: [6, 4] },
  { a: [-1, -1, 1], b: [-1, 1, 1], faces: [2, 4] },
  { a: [1, -1, 1], b: [1, 1, 1], faces: [2, 3] },
  { a: [1, -1, -1], b: [1, 1, -1], faces: [5, 3] },
  { a: [-1, -1, -1], b: [-1, 1, -1], faces: [5, 4] },
];

const LIGHT = normalize([-0.38, 0.88, 0.3]);
const VIEW = normalize([0.16, 0.72, 0.9]);

function normalize(v) {
  const n = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / n, v[1] / n, v[2] / n];
}

function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }

function rotX(p, a) {
  const c = Math.cos(a), s = Math.sin(a);
  return [p[0], p[1] * c - p[2] * s, p[1] * s + p[2] * c];
}
function rotY(p, a) {
  const c = Math.cos(a), s = Math.sin(a);
  return [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c];
}
function rotZ(p, a) {
  const c = Math.cos(a), s = Math.sin(a);
  return [p[0] * c - p[1] * s, p[0] * s + p[1] * c, p[2]];
}
function rotate(p, rx, ry, rz) {
  return rotZ(rotY(rotX(p, rx), ry), rz);
}

function mix(a, b, t) {
  return a + (b - a) * t;
}

function wrapAngle(a) {
  const tau = Math.PI * 2;
  let n = a % tau;
  if (n > Math.PI) n -= tau;
  if (n < -Math.PI) n += tau;
  return n;
}

function mixAngle(a, b, t) {
  return a + wrapAngle(b - a) * t;
}

function settledRotation(face, yaw) {
  const y = yaw || 0;
  if (face === 1) return { rx: 0, ry: y, rz: 0 };
  if (face === 6) return { rx: Math.PI, ry: y, rz: 0 };
  if (face === 2) return { rx: -Math.PI / 2, ry: y, rz: 0 };
  if (face === 5) return { rx: Math.PI / 2, ry: y, rz: 0 };
  if (face === 3) return { rx: 0, ry: y, rz: Math.PI / 2 };
  return { rx: 0, ry: y, rz: -Math.PI / 2 };
}

function makeDie(kind, face) {
  const ivory = kind === 'player';
  return {
    kind,
    face: face || 1,
    x: 0,
    y: 0,
    z: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    rx: 0.18,
    ry: ivory ? -0.35 : 0.42,
    rz: ivory ? 0.12 : -0.16,
    wx: 0,
    wy: 0,
    wz: 0,
    size: 74,
    bounces: 0,
    settled: true,
    yaw: ivory ? -0.28 : 0.34,
  };
}

function project(p, die, view) {
  const world = rotate(p, die.rx, die.ry, die.rz);
  const lift = die.z * 0.92;
  const sx = view.cx + die.x + (world[0] + world[2] * 0.16) * die.size * 0.5;
  const sy = view.cy + die.y - lift - (world[1] * 0.34 - world[2] * 0.58) * die.size * 0.5;
  return { x: sx, y: sy, z: world[1] * 0.62 + world[2] * 0.48, w: world };
}

function faceCorners(face) {
  const n = FACE_NORMALS[face];
  const { u, v } = FACE_AXES[face];
  return [
    [n[0] - u[0] - v[0], n[1] - u[1] - v[1], n[2] - u[2] - v[2]],
    [n[0] + u[0] - v[0], n[1] + u[1] - v[1], n[2] + u[2] - v[2]],
    [n[0] + u[0] + v[0], n[1] + u[1] + v[1], n[2] + u[2] + v[2]],
    [n[0] - u[0] + v[0], n[1] - u[1] + v[1], n[2] - u[2] + v[2]],
  ];
}

function signedArea(pts) {
  let area = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    const q = pts[(i + 1) % pts.length];
    area += p.x * q.y - q.x * p.y;
  }
  return area / 2;
}

function faceTone(die, normal) {
  const lit = Math.max(0, dot(normal, LIGHT));
  if (die.kind === 'player') {
    if (lit > 0.7) return '#f3ead3';
    if (lit > 0.36) return '#dfd1b0';
    return '#bfb08e';
  }
  if (lit > 0.7) return '#3c546b';
  if (lit > 0.36) return '#2a3d50';
  return '#1b2937';
}

function roundedPoly(ctx, pts, radius) {
  const n = pts.length;
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const prev = pts[(i + n - 1) % n];
    const curr = pts[i];
    const next = pts[(i + 1) % n];
    const d1 = Math.hypot(curr.x - prev.x, curr.y - prev.y) || 1;
    const d2 = Math.hypot(next.x - curr.x, next.y - curr.y) || 1;
    const r = Math.min(radius, d1 * 0.28, d2 * 0.28);
    const p1 = { x: curr.x + (prev.x - curr.x) / d1 * r, y: curr.y + (prev.y - curr.y) / d1 * r };
    const p2 = { x: curr.x + (next.x - curr.x) / d2 * r, y: curr.y + (next.y - curr.y) / d2 * r };
    if (i === 0) ctx.moveTo(p1.x, p1.y);
    else ctx.lineTo(p1.x, p1.y);
    ctx.quadraticCurveTo(curr.x, curr.y, p2.x, p2.y);
  }
  ctx.closePath();
}

function drawShadow(ctx, die, view) {
  const height = Math.max(0, die.z);
  const spread = 1 + height * 0.055;
  const alpha = Math.max(0.16, 0.58 - height * 0.014);
  const blur = 10 + height * 0.7;
  ctx.save();
  ctx.translate(view.cx + die.x + 4 + height * 0.06, view.cy + die.y + 18);
  ctx.scale(spread, 0.34 * spread);
  const g = ctx.createRadialGradient(0, 0, 2, 0, 0, die.size * 0.7);
  g.addColorStop(0, `rgba(6,14,9,${alpha})`);
  g.addColorStop(0.45, `rgba(6,14,9,${alpha * 0.55})`);
  g.addColorStop(1, 'rgba(6,14,9,0)');
  ctx.fillStyle = g;
  ctx.shadowColor = `rgba(4,10,6,${Math.min(0.7, alpha + 0.08)})`;
  ctx.shadowBlur = blur;
  ctx.beginPath();
  ctx.ellipse(0, 0, die.size * 0.62, die.size * 0.62, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPip(ctx, die, face, uv, view) {
  const n = FACE_NORMALS[face];
  const { u, v } = FACE_AXES[face];
  const p = [
    n[0] + u[0] * uv[0] * 0.7 + v[0] * uv[1] * 0.7,
    n[1] + u[1] * uv[0] * 0.7 + v[1] * uv[1] * 0.7,
    n[2] + u[2] * uv[0] * 0.7 + v[2] * uv[1] * 0.7,
  ];
  const c = project(p, die, view);
  const nx = rotate(n, die.rx, die.ry, die.rz);
  const r = die.size * 0.058 * (0.78 + Math.max(0, nx[1]) * 0.28);
  const ivory = die.kind === 'player';
  ctx.beginPath();
  ctx.ellipse(c.x, c.y + r * 0.08, r * 1.08, r * 0.92, 0, 0, Math.PI * 2);
  ctx.fillStyle = ivory ? '#1a140f' : '#1a242c';
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(c.x, c.y, r, r * 0.86, 0, 0, Math.PI * 2);
  ctx.fillStyle = ivory ? '#221b14' : '#ebe1c6';
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(c.x - r * 0.22, c.y - r * 0.24, r * 0.28, r * 0.18, 0, 0, Math.PI * 2);
  ctx.fillStyle = ivory ? 'rgba(255,236,200,.22)' : 'rgba(255,250,236,.38)';
  ctx.fill();
}

function collectFrontFaces(die, view) {
  const faces = [];
  for (let face = 1; face <= 6; face++) {
    const normal = rotate(FACE_NORMALS[face], die.rx, die.ry, die.rz);
    if (dot(normal, VIEW) <= 0.04) continue;
    const corners = faceCorners(face).map(p => project(p, die, view));
    if (Math.abs(signedArea(corners)) < 8) continue;
    faces.push({
      face,
      normal,
      corners,
      depth: corners.reduce((sum, p) => sum + p.z, 0) / corners.length,
    });
  }
  faces.sort((a, b) => b.depth - a.depth);
  return faces.slice(0, 3).sort((a, b) => a.depth - b.depth);
}

function drawVisibleBevels(ctx, die, view, visible) {
  const shown = new Set(visible.map(item => item.face));
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const edge of EDGES) {
    if (!edge.faces.some(face => shown.has(face))) continue;
    const pa = project(edge.a, die, view);
    const pb = project(edge.b, die, view);
    ctx.beginPath();
    ctx.moveTo(pa.x, pa.y);
    ctx.lineTo(pb.x, pb.y);
    ctx.strokeStyle = die.kind === 'player' ? 'rgba(255,246,220,.55)' : 'rgba(186,210,224,.38)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(pa.x, pa.y + 0.6);
    ctx.lineTo(pb.x, pb.y + 0.6);
    ctx.strokeStyle = die.kind === 'player' ? 'rgba(120,98,62,.28)' : 'rgba(8,14,20,.35)';
    ctx.lineWidth = 1.1;
    ctx.stroke();
  }
}

function drawDie(ctx, die, view) {
  drawShadow(ctx, die, view);
  const faces = collectFrontFaces(die, view);
  const radius = die.size * 0.07;
  for (const item of faces) {
    roundedPoly(ctx, item.corners, radius);
    ctx.fillStyle = faceTone(die, item.normal);
    ctx.fill();
    ctx.save();
    roundedPoly(ctx, item.corners, radius);
    ctx.clip();
    ctx.globalAlpha = 1;
    for (const uv of PIPS[item.face]) drawPip(ctx, die, item.face, uv, view);
    ctx.restore();
  }
  drawVisibleBevels(ctx, die, view, faces);
}

function resizeCanvas(canvas) {
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(2.5, window.devicePixelRatio || 1);
  const w = Math.max(1, Math.round(rect.width));
  const h = Math.max(1, Math.round(rect.height));
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
  }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w, h, cx: w * 0.5, cy: h * 0.46 };
}

function restPositions(view) {
  return {
    player: { x: -view.w * 0.12, y: view.h * 0.02 },
    ai: { x: view.w * 0.12, y: view.h * 0.04 },
  };
}

export function createDiceStage(canvas) {
  const stage = {
    canvas,
    player: makeDie('player', 1),
    ai: makeDie('ai', 2),
    running: false,
    raf: 0,
    onBounce: null,
    onSettled: null,
  };
  showReady(stage);
  return stage;
}

export function showReady(stage, faces = { player: 1, ai: 2 }) {
  if (!stage) return;
  stopLoop(stage);
  const view = resizeCanvas(stage.canvas);
  const rest = restPositions(view);
  for (const key of ['player', 'ai']) {
    const die = stage[key];
    const pose = settledRotation(faces[key] || die.face, die.yaw);
    die.face = faces[key] || die.face;
    die.x = rest[key].x;
    die.y = rest[key].y;
    die.z = 0;
    die.vx = die.vy = die.vz = 0;
    die.wx = die.wy = die.wz = 0;
    die.rx = pose.rx;
    die.ry = pose.ry;
    die.rz = pose.rz;
    die.settled = true;
    die.bounces = 0;
  }
  paint(stage);
}

function paint(stage) {
  if (!stage?.canvas) return;
  const view = resizeCanvas(stage.canvas);
  view.ctx.clearRect(0, 0, view.w, view.h);
  const order = [stage.player, stage.ai].sort((a, b) => (a.y + a.z) - (b.y + b.z));
  for (const die of order) drawDie(view.ctx, die, view);
}

function stopLoop(stage) {
  stage.running = false;
  if (stage.raf) cancelAnimationFrame(stage.raf);
  stage.raf = 0;
}

function launch(die, view, fromLeft) {
  const rest = restPositions(view)[die.kind];
  die.x = fromLeft ? -view.w * 0.46 : view.w * 0.46;
  die.y = rest.y + (fromLeft ? 18 : -12);
  die.z = 78;
  die.vx = fromLeft ? 210 + Math.random() * 30 : -(210 + Math.random() * 30);
  die.vy = fromLeft ? -18 : 16;
  die.vz = 168 + Math.random() * 24;
  die.wx = (fromLeft ? 1 : -1) * (9 + Math.random() * 4);
  die.wy = (fromLeft ? -1 : 1) * (7 + Math.random() * 3);
  die.wz = (fromLeft ? 1 : -1) * (8 + Math.random() * 3);
  die.bounces = 0;
  die.settled = false;
}

function stepDie(die, dt, view) {
  if (die.settled) return false;
  die.vz -= 620 * dt;
  die.x += die.vx * dt;
  die.y += die.vy * dt;
  die.z += die.vz * dt;
  die.rx += die.wx * dt;
  die.ry += die.wy * dt;
  die.rz += die.wz * dt;
  die.vx *= Math.pow(0.42, dt);
  die.vy *= Math.pow(0.42, dt);
  let bounced = false;
  if (die.z <= 0) {
    die.z = 0;
    if (die.vz < -28 && die.bounces < 4) {
      const decay = [0.58, 0.46, 0.34, 0.22][die.bounces] || 0.18;
      die.vz = -die.vz * decay;
      die.vx *= 0.72;
      die.vy *= 0.72;
      die.wx *= 0.62;
      die.wy *= 0.62;
      die.wz *= 0.62;
      die.bounces += 1;
      bounced = true;
    } else {
      die.vz = 0;
      die.vx *= 0.4;
      die.vy *= 0.4;
      die.wx *= 0.35;
      die.wy *= 0.35;
      die.wz *= 0.35;
    }
  }
  const rest = restPositions(view)[die.kind];
  if (die.bounces >= 3 || (die.z === 0 && Math.hypot(die.vx, die.vy) < 28 && Math.abs(die.vz) < 18)) {
    const pose = settledRotation(die.face, die.yaw);
    die.x = mix(die.x, rest.x, 1 - Math.pow(0.04, dt));
    die.y = mix(die.y, rest.y, 1 - Math.pow(0.04, dt));
    die.rx = mixAngle(die.rx, pose.rx, 1 - Math.pow(0.02, dt));
    die.ry = mixAngle(die.ry, pose.ry, 1 - Math.pow(0.02, dt));
    die.rz = mixAngle(die.rz, pose.rz, 1 - Math.pow(0.02, dt));
    die.z = mix(die.z, 0, 1 - Math.pow(0.01, dt));
    const close = Math.hypot(die.x - rest.x, die.y - rest.y) < 1.4
      && Math.abs(wrapAngle(die.rx - pose.rx)) < 0.04
      && Math.abs(wrapAngle(die.ry - pose.ry)) < 0.04
      && Math.abs(wrapAngle(die.rz - pose.rz)) < 0.04
      && die.z < 0.6;
    if (close) {
      die.x = rest.x;
      die.y = rest.y;
      die.z = 0;
      die.rx = pose.rx;
      die.ry = pose.ry;
      die.rz = pose.rz;
      die.vx = die.vy = die.vz = 0;
      die.wx = die.wy = die.wz = 0;
      die.settled = true;
    }
  }
  return bounced;
}

export function rollStage(stage, faces, options = {}) {
  if (!stage) return Promise.resolve(false);
  stopLoop(stage);
  const view = resizeCanvas(stage.canvas);
  stage.player.face = faces.player;
  stage.ai.face = faces.ai;
  stage.onBounce = options.onBounce || null;
  if (options.reduced) {
    showReady(stage, faces);
    options.onSettled?.(faces);
    return Promise.resolve(true);
  }
  launch(stage.player, view, true);
  launch(stage.ai, view, false);
  stage.running = true;
  let last = performance.now();
  return new Promise(resolve => {
    const tick = now => {
      if (!stage.running) {
        resolve(false);
        return;
      }
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      const live = resizeCanvas(stage.canvas);
      const b1 = stepDie(stage.player, dt, live);
      const b2 = stepDie(stage.ai, dt, live);
      if (b1) stage.onBounce?.({ kind: 'player', intensity: 1 - stage.player.bounces * 0.16, felt: true });
      if (b2) stage.onBounce?.({ kind: 'ai', intensity: 1 - stage.ai.bounces * 0.16, felt: true });
      paint(stage);
      if (stage.player.settled && stage.ai.settled) {
        stage.running = false;
        options.onSettled?.(faces);
        resolve(true);
        return;
      }
      stage.raf = requestAnimationFrame(tick);
    };
    stage.raf = requestAnimationFrame(tick);
  });
}

export function settleStage(stage, faces) {
  showReady(stage, faces);
}

export function destroyDiceStage(stage) {
  if (!stage) return;
  stopLoop(stage);
}
