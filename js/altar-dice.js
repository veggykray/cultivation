// Siege the Altar — 3D weathered pub dice on the green baize.
// Canvas software renderer: bevelled cubes, recessed pips, felt shadows.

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

const LIGHT = normalize([-0.42, 0.86, 0.28]);
const VIEW = normalize([0.18, 0.78, 0.92]);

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

function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, ((n >> 16) & 255) + amount));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amount));
  const b = Math.max(0, Math.min(255, (n & 255) + amount));
  return `rgb(${r | 0},${g | 0},${b | 0})`;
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
    body: ivory ? '#e8d7b0' : '#4d6472',
    edge: ivory ? '#c4ae84' : '#2c3d48',
    pip: ivory ? '#2a2118' : '#efe2c4',
    pipDeep: ivory ? '#120e0a' : '#d8c49a',
    yaw: ivory ? -0.28 : 0.34,
  };
}

function project(p, die, view) {
  const world = rotate(p, die.rx, die.ry, die.rz);
  const lift = die.z * 0.92;
  const sx = view.cx + die.x + (world[0] + world[2] * 0.16) * die.size * 0.5;
  const sy = view.cy + die.y - lift - (world[1] * 0.34 - world[2] * 0.58) * die.size * 0.5;
  return { x: sx, y: sy, z: world[1] * 0.7 + world[2] * 0.3, w: world };
}

function faceCorners(face, inset) {
  const n = FACE_NORMALS[face];
  const { u, v } = FACE_AXES[face];
  const h = 1 - inset;
  const o = [n[0] * h, n[1] * h, n[2] * h];
  const uu = [u[0] * h, u[1] * h, u[2] * h];
  const vv = [v[0] * h, v[1] * h, v[2] * h];
  return [
    [o[0] - uu[0] - vv[0], o[1] - uu[1] - vv[1], o[2] - uu[2] - vv[2]],
    [o[0] + uu[0] - vv[0], o[1] + uu[1] - vv[1], o[2] + uu[2] - vv[2]],
    [o[0] + uu[0] + vv[0], o[1] + uu[1] + vv[1], o[2] + uu[2] + vv[2]],
    [o[0] - uu[0] + vv[0], o[1] - uu[1] + vv[1], o[2] - uu[2] + vv[2]],
  ];
}

function drawShadow(ctx, die, view) {
  const height = Math.max(0, die.z);
  const spread = 1 + height * 0.045;
  const alpha = Math.max(0.12, 0.46 - height * 0.012);
  const blur = 8 + height * 0.55;
  ctx.save();
  ctx.translate(view.cx + die.x + 7 + height * 0.08, view.cy + die.y + 16);
  ctx.scale(spread, 0.38 * spread);
  const g = ctx.createRadialGradient(0, 0, 4, 0, 0, die.size * 0.62);
  g.addColorStop(0, `rgba(8,16,10,${alpha})`);
  g.addColorStop(0.55, `rgba(8,16,10,${alpha * 0.45})`);
  g.addColorStop(1, 'rgba(8,16,10,0)');
  ctx.fillStyle = g;
  ctx.shadowColor = `rgba(6,12,8,${alpha})`;
  ctx.shadowBlur = blur;
  ctx.beginPath();
  ctx.arc(0, 0, die.size * 0.58, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPip(ctx, die, face, uv, view) {
  const n = FACE_NORMALS[face];
  const { u, v } = FACE_AXES[face];
  const inset = 0.08;
  const h = 1 - inset;
  const p = [
    n[0] * h + u[0] * uv[0] * 0.72 + v[0] * uv[1] * 0.72,
    n[1] * h + u[1] * uv[0] * 0.72 + v[1] * uv[1] * 0.72,
    n[2] * h + u[2] * uv[0] * 0.72 + v[2] * uv[1] * 0.72,
  ];
  const c = project(p, die, view);
  const nx = rotate(n, die.rx, die.ry, die.rz);
  if (dot(nx, VIEW) < 0.08) return;
  const r = die.size * 0.055 * (0.72 + Math.max(0, nx[1]) * 0.35);
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(c.x, c.y, r, r * (0.62 + Math.abs(nx[1]) * 0.38), Math.atan2(nx[0], nx[2] + 0.001) * 0.15, 0, Math.PI * 2);
  ctx.fillStyle = die.pipDeep;
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(c.x + r * 0.12, c.y + r * 0.16, r * 0.72, r * 0.58, 0, 0, Math.PI * 2);
  ctx.fillStyle = die.pip;
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(c.x - r * 0.22, c.y - r * 0.24, r * 0.28, r * 0.2, 0, 0, Math.PI * 2);
  ctx.fillStyle = die.kind === 'player' ? 'rgba(255,244,214,.28)' : 'rgba(255,248,230,.22)';
  ctx.fill();
  ctx.restore();
}

function drawFace(ctx, die, face, view) {
  const n = rotate(FACE_NORMALS[face], die.rx, die.ry, die.rz);
  if (dot(n, VIEW) < 0.02) return null;
  const corners = faceCorners(face, 0.1).map(p => project(p, die, view));
  const light = 0.34 + Math.max(0, dot(n, LIGHT)) * 0.66;
  const spec = Math.pow(Math.max(0, dot(n, normalize([LIGHT[0], LIGHT[1], LIGHT[2] + 0.4]))), 10);
  ctx.beginPath();
  ctx.moveTo(corners[0].x, corners[0].y);
  for (let i = 1; i < corners.length; i++) ctx.lineTo(corners[i].x, corners[i].y);
  ctx.closePath();
  const fill = shade(die.body, Math.round((light - 0.55) * 70));
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.globalAlpha = 0.1;
  ctx.fillStyle = die.kind === 'player' ? '#6a5430' : '#1a2830';
  for (let i = 0; i < 18; i++) {
    const gx = corners[0].x + ((i * 37) % 90) / 90 * (corners[2].x - corners[0].x);
    const gy = corners[0].y + ((i * 53) % 80) / 80 * (corners[2].y - corners[0].y);
    ctx.fillRect(gx, gy, 1.2, 1.2);
  }
  ctx.restore();
  ctx.strokeStyle = shade(die.edge, Math.round((light - 0.5) * 40));
  ctx.lineWidth = 1.4;
  ctx.stroke();
  if (spec > 0.08) {
    ctx.save();
    ctx.globalAlpha = spec * 0.28;
    ctx.fillStyle = '#fff8e4';
    ctx.beginPath();
    ctx.ellipse(
      mix(corners[0].x, corners[2].x, 0.38),
      mix(corners[0].y, corners[2].y, 0.32),
      die.size * 0.16,
      die.size * 0.08,
      -0.5,
      0,
      Math.PI * 2,
    );
    ctx.fill();
    ctx.restore();
  }
  return { face, depth: corners.reduce((s, p) => s + p.z, 0) / 4, light };
}

function drawBevels(ctx, die, view) {
  const edges = [
    [[-1, -1, -1], [1, -1, -1]], [[-1, -1, 1], [1, -1, 1]],
    [[-1, 1, -1], [1, 1, -1]], [[-1, 1, 1], [1, 1, 1]],
    [[-1, -1, -1], [-1, 1, -1]], [[1, -1, -1], [1, 1, -1]],
    [[-1, -1, 1], [-1, 1, 1]], [[1, -1, 1], [1, 1, 1]],
    [[-1, -1, -1], [-1, -1, 1]], [[1, -1, -1], [1, -1, 1]],
    [[-1, 1, -1], [-1, 1, 1]], [[1, 1, -1], [1, 1, 1]],
  ];
  ctx.strokeStyle = shade(die.edge, -18);
  ctx.lineWidth = 2.1;
  ctx.lineJoin = 'round';
  for (const [a, b] of edges) {
    const pa = project(a, die, view);
    const pb = project(b, die, view);
    ctx.beginPath();
    ctx.moveTo(pa.x, pa.y);
    ctx.lineTo(pb.x, pb.y);
    ctx.stroke();
  }
}

function drawDie(ctx, die, view) {
  drawShadow(ctx, die, view);
  const faces = [];
  for (let face = 1; face <= 6; face++) {
    const drawn = drawFace(ctx, die, face, view);
    if (drawn) faces.push(drawn);
  }
  drawBevels(ctx, die, view);
  faces.sort((a, b) => a.depth - b.depth);
  for (const item of faces) {
    for (const uv of PIPS[item.face]) drawPip(ctx, die, item.face, uv, view);
  }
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
