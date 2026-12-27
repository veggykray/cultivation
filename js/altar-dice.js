// Siege the Altar — Three.js bevelled pub dice on the green baize.
// Solid rounded cubes, PBR face maps, felt shadows, guaranteed top-face results.
// Roll timing is locked to Steve's dice-roll.mp3 from 1.15s, with rigid-body
// bounce physics and cube-symmetry retargeting so the settled pips stay exact.

import * as THREE from './vendor/three.module.min.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';

export const FACE_NORMALS = {
  1: [0, 1, 0],
  6: [0, -1, 0],
  2: [0, 0, 1],
  5: [0, 0, -1],
  3: [1, 0, 0],
  4: [-1, 0, 0],
};

// BoxGeometry / RoundedBoxGeometry material groups: +X, -X, +Y, -Y, +Z, -Z
export const MATERIAL_FACE = [3, 4, 1, 6, 2, 5];

const PIPS = {
  1: [[0, 0]],
  2: [[-0.46, -0.46], [0.46, 0.46]],
  3: [[-0.46, -0.46], [0, 0], [0.46, 0.46]],
  4: [[-0.46, -0.46], [0.46, -0.46], [-0.46, 0.46], [0.46, 0.46]],
  5: [[-0.46, -0.46], [0.46, -0.46], [0, 0], [-0.46, 0.46], [0.46, 0.46]],
  6: [[-0.46, -0.52], [0.46, -0.52], [-0.46, 0], [0.46, 0], [-0.46, 0.52], [0.46, 0.52]],
};

const DIE_SCALE = 0.54;
const DIE_SIZE = 0.78 * DIE_SCALE;
const HALF = DIE_SIZE * 0.5;
const REST_Y = HALF;
const ROLL_MS = 2100;
export const DICE_AUDIO_OFFSET = 1.15;
export const DICE_ROLL_SECONDS = 2.10;
export const PHYS_DT = 1 / 120;
const GRAVITY = 22;
const SHAKE_END = 1.25;
const SHAKE_PEAKS = [0.03, 0.25, 0.78, 0.88];
const IMPACTS = {
  player: [1.60, 1.80, 1.95],
  ai: [1.65, 1.82, 1.97],
};
const LANE = {
  player: { minX: -1.38, maxX: -0.30, minZ: -0.58, maxZ: 0.58 },
  ai: { minX: 0.30, maxX: 1.38, minZ: -0.58, maxZ: 0.58 },
};

const _up = new THREE.Vector3(0, 1, 0);
const _n = new THREE.Vector3();
const _qTilt = new THREE.Quaternion();
const _qYaw = new THREE.Quaternion();
const _axisX = new THREE.Vector3(1, 0, 0);
const _axisY = new THREE.Vector3(0, 1, 0);
const _axisZ = new THREE.Vector3(0, 0, 1);
const _rotMat = new THREE.Matrix4();
const _basis = new THREE.Matrix4();
const _displayQ = new THREE.Quaternion();
const _physQ = new THREE.Quaternion();
const _settleQ = new THREE.Quaternion();
const _sampleA = new THREE.Quaternion();
const _sampleB = new THREE.Quaternion();
const _contact = new THREE.Vector3();
const _vRel = new THREE.Vector3();
const _rCross = new THREE.Vector3();
const _tangent = new THREE.Vector3();

export function quaternionForFace(face, yaw = 0) {
  const q = new THREE.Quaternion();
  if (face === 1) _qTilt.identity();
  else if (face === 6) _qTilt.setFromAxisAngle(_axisX, Math.PI);
  else if (face === 2) _qTilt.setFromAxisAngle(_axisX, -Math.PI / 2);
  else if (face === 5) _qTilt.setFromAxisAngle(_axisX, Math.PI / 2);
  else if (face === 3) _qTilt.setFromAxisAngle(_axisZ, Math.PI / 2);
  else _qTilt.setFromAxisAngle(_axisZ, -Math.PI / 2);
  _qYaw.setFromAxisAngle(_axisY, yaw);
  q.copy(_qYaw).multiply(_qTilt);
  return q;
}

export function topFaceFromQuaternion(quaternion) {
  let best = 1;
  let bestDot = -Infinity;
  for (let face = 1; face <= 6; face++) {
    const n = FACE_NORMALS[face];
    _n.set(n[0], n[1], n[2]).applyQuaternion(quaternion);
    const d = _n.dot(_up);
    if (d > bestDot) {
      bestDot = d;
      best = face;
    }
  }
  return { face: best, alignment: bestDot };
}

export function verifyFaceQuaternions() {
  const results = [];
  for (let face = 1; face <= 6; face++) {
    for (const yaw of [0, -0.28, 0.34, 0.9]) {
      const q = quaternionForFace(face, yaw);
      const top = topFaceFromQuaternion(q);
      results.push({
        face,
        yaw,
        top: top.face,
        alignment: top.alignment,
        ok: top.face === face && top.alignment > 0.999,
      });
    }
  }
  return results;
}

function hexRgb(hex) {
  const n = hex.replace('#', '');
  return [parseInt(n.slice(0, 2), 16), parseInt(n.slice(2, 4), 16), parseInt(n.slice(4, 6), 16)];
}

function makeCanvas(size) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  return canvas;
}

function paintWear(ctx, size, base, speck, ivory) {
  const [br, bg, bb] = hexRgb(base);
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, size, size);
  const img = ctx.getImageData(0, 0, size, size);
  const data = img.data;
  for (let i = 0; i < data.length; i += 4) {
    const n = (Math.sin(i * 0.017) * 43758.5453) % 1;
    const m = (Math.sin(i * 0.041 + 2.2) * 23421.631) % 1;
    const wear = (n * 0.55 + m * 0.45);
    const lift = ivory ? (wear - 0.5) * 22 : (wear - 0.5) * 16;
    const grime = ivory ? 10 : 8;
    data[i] = Math.max(0, Math.min(255, br + lift - grime * (0.35 + wear * 0.4)));
    data[i + 1] = Math.max(0, Math.min(255, bg + lift * 0.86 - grime * 0.28));
    data[i + 2] = Math.max(0, Math.min(255, bb + lift * 0.7 - grime * 0.18));
  }
  ctx.putImageData(img, 0, 0);
  ctx.fillStyle = speck;
  for (let i = 0; i < 140; i++) {
    const x = ((i * 97) % size);
    const y = ((i * 53) % size);
    ctx.globalAlpha = 0.08 + (i % 5) * 0.02;
    ctx.beginPath();
    ctx.arc(x, y, 1.2 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = ivory ? 'rgba(92,68,36,0.28)' : 'rgba(210,220,228,0.18)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 28; i++) {
    const x = (i * 73) % size;
    const y = (i * 41 + 19) % size;
    ctx.globalAlpha = 0.18 + (i % 4) * 0.05;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 18 + (i % 11), y + ((i % 5) - 2) * 3);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = ivory ? 'rgba(70,48,24,0.22)' : 'rgba(8,10,14,0.28)';
  for (let i = 0; i < 10; i++) {
    const x = i % 2 === 0 ? 6 + (i * 17) % 28 : size - 10 - (i * 13) % 26;
    const y = 8 + (i * 47) % (size - 16);
    ctx.beginPath();
    ctx.ellipse(x, y, 5 + (i % 3), 2.4, i * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  const edge = ctx.createRadialGradient(size * 0.5, size * 0.42, size * 0.18, size * 0.5, size * 0.5, size * 0.72);
  edge.addColorStop(0, 'rgba(255,255,255,0)');
  edge.addColorStop(1, ivory ? 'rgba(92,68,36,0.32)' : 'rgba(8,12,18,0.36)');
  ctx.fillStyle = edge;
  ctx.fillRect(0, 0, size, size);
}

function drawPip(ctx, x, y, r, pip, ivory) {
  const well = ctx.createRadialGradient(x - r * 0.18, y - r * 0.22, r * 0.08, x, y, r);
  well.addColorStop(0, ivory ? '#3a3028' : '#fff6de');
  well.addColorStop(0.38, pip);
  well.addColorStop(0.82, pip);
  well.addColorStop(1, ivory ? '#0c0907' : '#cbb892');
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = well;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y + r * 0.08, r * 0.92, 0, Math.PI * 2);
  ctx.strokeStyle = ivory ? 'rgba(0,0,0,0.45)' : 'rgba(40,28,12,0.28)';
  ctx.lineWidth = Math.max(1.5, r * 0.12);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(x - r * 0.22, y - r * 0.28, r * 0.28, r * 0.16, -0.4, 0, Math.PI * 2);
  ctx.fillStyle = ivory ? 'rgba(255,236,200,0.16)' : 'rgba(255,252,240,0.42)';
  ctx.fill();
}

function makeFaceMaps(kind, face) {
  const size = 512;
  const ivory = kind === 'player';
  const base = ivory ? '#efe5cc' : '#2b4054';
  const pip = ivory ? '#1d1712' : '#f0e6cc';
  const speck = ivory ? '#c4b089' : '#8aa0b0';
  const diffuse = makeCanvas(size);
  const bump = makeCanvas(size);
  const rough = makeCanvas(size);
  const dctx = diffuse.getContext('2d');
  const bctx = bump.getContext('2d');
  const rctx = rough.getContext('2d');
  paintWear(dctx, size, base, speck, ivory);
  bctx.fillStyle = '#d8d8d8';
  bctx.fillRect(0, 0, size, size);
  rctx.fillStyle = ivory ? '#6a6a6a' : '#545454';
  rctx.fillRect(0, 0, size, size);
  bctx.strokeStyle = '#9a9a9a';
  bctx.lineWidth = 1.2;
  rctx.strokeStyle = ivory ? '#9a9a9a' : '#7a7a7a';
  rctx.lineWidth = 1.4;
  for (let i = 0; i < 22; i++) {
    const x = (i * 67) % size;
    const y = (i * 39 + 11) % size;
    bctx.beginPath();
    bctx.moveTo(x, y);
    bctx.lineTo(x + 16, y + ((i % 3) - 1) * 4);
    bctx.stroke();
    rctx.beginPath();
    rctx.moveTo(x, y);
    rctx.lineTo(x + 16, y + ((i % 3) - 1) * 4);
    rctx.stroke();
  }
  const pipR = size * 0.078;
  for (const [u, v] of PIPS[face]) {
    const x = size * 0.5 + u * size * 0.34;
    const y = size * 0.5 + v * size * 0.34;
    drawPip(dctx, x, y, pipR, pip, ivory);
    const hole = bctx.createRadialGradient(x, y, pipR * 0.12, x, y, pipR);
    hole.addColorStop(0, '#2a2a2a');
    hole.addColorStop(0.7, '#4a4a4a');
    hole.addColorStop(1, '#d8d8d8');
    bctx.beginPath();
    bctx.arc(x, y, pipR, 0, Math.PI * 2);
    bctx.fillStyle = hole;
    bctx.fill();
    rctx.beginPath();
    rctx.arc(x, y, pipR, 0, Math.PI * 2);
    rctx.fillStyle = ivory ? '#8a8a8a' : '#6e6e6e';
    rctx.fill();
  }
  const map = new THREE.CanvasTexture(diffuse);
  const bumpMap = new THREE.CanvasTexture(bump);
  const roughnessMap = new THREE.CanvasTexture(rough);
  for (const tex of [map, bumpMap, roughnessMap]) {
    tex.colorSpace = tex === map ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.anisotropy = 8;
    tex.needsUpdate = true;
  }
  return { map, bumpMap, roughnessMap };
}

function makeDieMaterials(kind) {
  const ivory = kind === 'player';
  return MATERIAL_FACE.map(face => {
    const maps = makeFaceMaps(kind, face);
    return new THREE.MeshStandardMaterial({
      map: maps.map,
      bumpMap: maps.bumpMap,
      bumpScale: 0.085,
      roughnessMap: maps.roughnessMap,
      roughness: ivory ? 0.34 : 0.26,
      metalness: ivory ? 0.04 : 0.08,
      envMapIntensity: 0.35,
    });
  });
}

function restPose(kind) {
  return {
    x: kind === 'player' ? -0.72 : 0.74,
    y: REST_Y,
    z: kind === 'player' ? 0.08 : -0.06,
    yaw: kind === 'player' ? -0.28 : 0.34,
  };
}

function makeDieMesh(kind, geometry) {
  const mesh = new THREE.Mesh(geometry, makeDieMaterials(kind));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.scale.setScalar(DIE_SIZE);
  const pose = restPose(kind);
  mesh.position.set(pose.x, pose.y, pose.z);
  mesh.quaternion.copy(quaternionForFace(kind === 'player' ? 1 : 2, pose.yaw));
  mesh.userData.kind = kind;
  mesh.userData.face = kind === 'player' ? 1 : 2;
  mesh.userData.yaw = pose.yaw;
  return mesh;
}

function resizeRenderer(stage) {
  const canvas = stage.canvas;
  const rect = canvas.getBoundingClientRect();
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = Math.max(1, Math.round(rect.width));
  const h = Math.max(1, Math.round(rect.height));
  stage.renderer.setPixelRatio(dpr);
  stage.renderer.setSize(w, h, false);
  stage.camera.aspect = w / h;
  stage.camera.updateProjectionMatrix();
}

function renderStage(stage) {
  if (!stage?.renderer) return;
  resizeRenderer(stage);
  stage.renderer.render(stage.scene, stage.camera);
}

function stopLoop(stage) {
  if (!stage) return;
  stage.running = false;
  stage.loopId = (stage.loopId || 0) + 1;
  if (stage.raf) cancelAnimationFrame(stage.raf);
  stage.raf = 0;
  if (stage.rollTimer) clearTimeout(stage.rollTimer);
  stage.rollTimer = 0;
}

function scheduleTick(stage, tick) {
  const loopId = stage.loopId;
  let queued = true;
  const run = () => {
    if (!queued || stage.loopId !== loopId) return;
    queued = false;
    if (stage.raf) cancelAnimationFrame(stage.raf);
    stage.raf = 0;
    if (stage.rollTimer) clearTimeout(stage.rollTimer);
    stage.rollTimer = 0;
    tick();
  };
  stage.raf = requestAnimationFrame(run);
  stage.rollTimer = setTimeout(run, 32);
}

function idleLoopWanted() {
  if (typeof matchMedia !== 'function') return true;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
  if (matchMedia('(pointer: coarse)').matches) return false;
  return true;
}

function startIdle(stage) {
  stopLoop(stage);
  renderStage(stage);
  if (!idleLoopWanted()) return;
  stage.running = true;
  const loopId = stage.loopId;
  const tick = () => {
    if (!stage.running || stage.loopId !== loopId) return;
    renderStage(stage);
    if (!stage.running || stage.loopId !== loopId) return;
    scheduleTick(stage, tick);
  };
  scheduleTick(stage, tick);
}

function disposeMaterial(mat) {
  if (!mat) return;
  for (const key of ['map', 'bumpMap', 'roughnessMap', 'normalMap']) {
    if (mat[key]) mat[key].dispose();
  }
  mat.dispose();
}

export function createDiceStage(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 40);
  camera.position.set(0.15, 3.55, 4.35);
  camera.lookAt(0, 0.12, 0);

  const hemi = new THREE.HemisphereLight(0xffe6c4, 0x1a3324, 0.72);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xffe2b0, 1.55);
  key.position.set(-2.4, 5.2, 2.6);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 16;
  key.shadow.camera.left = -4;
  key.shadow.camera.right = 4;
  key.shadow.camera.top = 4;
  key.shadow.camera.bottom = -4;
  key.shadow.bias = -0.0008;
  key.shadow.radius = 3.2;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xc9d8ff, 0.38);
  rim.position.set(2.8, 2.2, -2.4);
  scene.add(rim);
  const fill = new THREE.DirectionalLight(0xfff1d6, 0.28);
  fill.position.set(1.4, 1.6, 3.2);
  scene.add(fill);

  const felt = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 14),
    new THREE.ShadowMaterial({ opacity: 0.45 }),
  );
  felt.rotation.x = -Math.PI / 2;
  felt.position.y = 0;
  felt.receiveShadow = true;
  scene.add(felt);

  const geometry = new RoundedBoxGeometry(1, 1, 1, 5, 0.13);
  const player = makeDieMesh('player', geometry);
  const ai = makeDieMesh('ai', geometry);
  scene.add(player);
  scene.add(ai);

  const stage = {
    canvas,
    renderer,
    scene,
    camera,
    geometry,
    player,
    ai,
    felt,
    running: false,
    raf: 0,
    loopId: 0,
    onBounce: null,
    onSettled: null,
    webgl: true,
  };
  showReady(stage);
  try {
    if (typeof window !== 'undefined') window.__cvDiceStage = stage;
  } catch {}
  return stage;
}

function applyReady(mesh, face) {
  const pose = restPose(mesh.userData.kind);
  mesh.userData.face = face;
  mesh.position.set(pose.x, pose.y, pose.z);
  mesh.quaternion.copy(quaternionForFace(face, pose.yaw));
}

export function showReady(stage, faces = { player: 1, ai: 2 }) {
  if (!stage) return;
  applyReady(stage.player, faces.player || stage.player.userData.face || 1);
  applyReady(stage.ai, faces.ai || stage.ai.userData.face || 2);
  startIdle(stage);
}

export function makeDiceRng(seed = 1) {
  let s = (Number(seed) >>> 0) || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function randRange(rng, a, b) {
  return a + (b - a) * rng();
}

function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}

function halfExtentY(quat) {
  const e = _rotMat.makeRotationFromQuaternion(quat).elements;
  return HALF * (Math.abs(e[1]) + Math.abs(e[5]) + Math.abs(e[9]));
}

function integrateQuat(quat, omega, dt) {
  const wx = omega.x;
  const wy = omega.y;
  const wz = omega.z;
  const qx = quat.x;
  const qy = quat.y;
  const qz = quat.z;
  const qw = quat.w;
  quat.x += 0.5 * dt * (wx * qw + wy * qz - wz * qy);
  quat.y += 0.5 * dt * (wy * qw + wz * qx - wx * qz);
  quat.z += 0.5 * dt * (wz * qw + wx * qy - wy * qx);
  quat.w += 0.5 * dt * (-wx * qx - wy * qy - wz * qz);
  quat.normalize();
}

function yawFromQuaternion(quat, face) {
  const tilt = quaternionForFace(face, 0);
  _qYaw.copy(quat).multiply(tilt.invert());
  return 2 * Math.atan2(_qYaw.y, _qYaw.w);
}

function cubeSymmetries() {
  if (cubeSymmetries.cache) return cubeSymmetries.cache;
  const dirs = [
    [1, 0, 0], [-1, 0, 0],
    [0, 1, 0], [0, -1, 0],
    [0, 0, 1], [0, 0, -1],
  ];
  const out = [];
  for (const x of dirs) {
    for (const y of dirs) {
      if (x[0] * y[0] + x[1] * y[1] + x[2] * y[2] !== 0) continue;
      const z = [
        x[1] * y[2] - x[2] * y[1],
        x[2] * y[0] - x[0] * y[2],
        x[0] * y[1] - x[1] * y[0],
      ];
      _basis.makeBasis(
        _axisX.set(x[0], x[1], x[2]),
        _axisY.set(y[0], y[1], y[2]),
        _axisZ.set(z[0], z[1], z[2]),
      );
      out.push(new THREE.Quaternion().setFromRotationMatrix(_basis));
    }
  }
  cubeSymmetries.cache = out;
  return out;
}

export function cubeSymmetryForFaces(settledQuat, targetFace) {
  const want = Number(targetFace) || 1;
  let best = new THREE.Quaternion();
  let bestAlign = -Infinity;
  for (const qSym of cubeSymmetries()) {
    _displayQ.copy(settledQuat).multiply(qSym);
    const top = topFaceFromQuaternion(_displayQ);
    if (top.face === want && top.alignment > bestAlign) {
      bestAlign = top.alignment;
      best = qSym.clone();
      if (top.alignment > 0.999) return best;
    }
  }
  return best;
}

function cloneBody(body) {
  return {
    kind: body.kind,
    pos: body.pos.clone(),
    vel: body.vel.clone(),
    quat: body.quat.clone(),
    omega: body.omega.clone(),
  };
}

function keepInLane(body) {
  const lane = LANE[body.kind];
  if (body.pos.x < lane.minX) {
    body.pos.x = lane.minX;
    body.vel.x = Math.abs(body.vel.x) * 0.28;
  } else if (body.pos.x > lane.maxX) {
    body.pos.x = lane.maxX;
    body.vel.x = -Math.abs(body.vel.x) * 0.28;
  }
  if (body.pos.z < lane.minZ) {
    body.pos.z = lane.minZ;
    body.vel.z = Math.abs(body.vel.z) * 0.28;
  } else if (body.pos.z > lane.maxZ) {
    body.pos.z = lane.maxZ;
    body.vel.z = -Math.abs(body.vel.z) * 0.28;
  }
}

function stepAir(body, dt) {
  body.vel.y -= GRAVITY * dt;
  body.pos.addScaledVector(body.vel, dt);
  integrateQuat(body.quat, body.omega, dt);
  body.omega.multiplyScalar(Math.pow(0.997, dt / PHYS_DT));
  keepInLane(body);
}

function touchingTable(body) {
  return body.pos.y - halfExtentY(body.quat) <= 0.0012;
}

function resolveTableContact(body, restitution, mu) {
  const extent = halfExtentY(body.quat);
  const minY = body.pos.y - extent;
  if (minY > 0.0012) return false;
  body.pos.y += -minY + 0.0004;
  _n.set(0, 1, 0);
  _contact.set(body.vel.x, 0, body.vel.z);
  if (_contact.lengthSq() < 1e-8) _contact.set(body.kind === 'player' ? 0.04 : -0.04, 0, 0.02);
  _contact.normalize().multiplyScalar(HALF * 0.62);
  _contact.y = -extent;
  const invI = 6 / (DIE_SIZE * DIE_SIZE);
  _vRel.copy(body.omega).cross(_contact).add(body.vel);
  const vn = _vRel.dot(_n);
  if (vn < 0) {
    _rCross.copy(_contact).cross(_n);
    const denom = 1 + _rCross.lengthSq() * invI;
    const jn = -(1 + restitution) * vn / denom;
    body.vel.addScaledVector(_n, jn);
    body.omega.addScaledVector(_rCross, jn * invI);
    _vRel.copy(body.omega).cross(_contact).add(body.vel);
    _tangent.copy(_vRel).addScaledVector(_n, -_vRel.dot(_n));
    const vtLen = _tangent.length();
    if (vtLen > 1e-5) {
      _tangent.multiplyScalar(-1 / vtLen);
      _rCross.copy(_contact).cross(_tangent);
      const denomT = 1 + _rCross.lengthSq() * invI;
      let jt = vtLen / denomT;
      const maxF = mu * Math.abs(jn);
      if (jt > maxF) jt = maxF;
      body.vel.addScaledVector(_tangent, jt);
      body.omega.addScaledVector(_rCross, jt * invI);
    }
  }
  return true;
}

function advanceAir(body, dt) {
  if (dt <= 1e-6) return { hit: false, dt: 0 };
  const before = cloneBody(body);
  stepAir(body, dt);
  if (!(touchingTable(body) && body.vel.y <= 0.05)) return { hit: false, dt };
  let lo = 0;
  let hi = dt;
  for (let i = 0; i < 14; i++) {
    const mid = (lo + hi) * 0.5;
    const probe = cloneBody(before);
    stepAir(probe, mid);
    if (touchingTable(probe) && probe.vel.y <= 0.05) hi = mid;
    else lo = mid;
  }
  body.pos.copy(before.pos);
  body.vel.copy(before.vel);
  body.quat.copy(before.quat);
  body.omega.copy(before.omega);
  stepAir(body, hi);
  return { hit: true, dt: hi };
}

function timeToContact(body, maxT) {
  const probe = cloneBody(body);
  let elapsed = 0;
  let guard = 0;
  while (elapsed < maxT + PHYS_DT && guard < 400) {
    guard += 1;
    const step = Math.min(PHYS_DT, maxT + PHYS_DT - elapsed);
    const moved = advanceAir(probe, step);
    elapsed += Math.max(moved.dt, 1e-4);
    if (moved.hit) return elapsed;
  }
  return maxT + PHYS_DT;
}

function tuneVerticalSpeed(body, flight) {
  body.pos.y = halfExtentY(body.quat) + 0.002;
  let bestVy = Math.max(0.35, 0.5 * GRAVITY * flight);
  let bestErr = Infinity;
  for (let vy = 0.12; vy <= 8.4; vy += 0.06) {
    body.vel.y = vy;
    const tHit = timeToContact(body, flight + 0.32);
    const err = Math.abs(tHit - flight);
    if (err < bestErr) {
      bestErr = err;
      bestVy = vy;
    }
    if (err <= 0.0015) break;
  }
  let lo = Math.max(0.08, bestVy - 0.08);
  let hi = bestVy + 0.08;
  for (let i = 0; i < 16; i++) {
    const mid = (lo + hi) * 0.5;
    body.vel.y = mid;
    const tHit = timeToContact(body, flight + 0.32);
    const err = Math.abs(tHit - flight);
    if (err < bestErr) {
      bestErr = err;
      bestVy = mid;
    }
    if (tHit > flight) hi = mid;
    else lo = mid;
  }
  body.vel.y = bestVy;
}

function throwStart(kind, rng) {
  return {
    x: kind === 'player' ? randRange(rng, -1.34, -1.20) : randRange(rng, 1.20, 1.34),
    y: randRange(rng, 0.92, 1.08),
    z: kind === 'player' ? randRange(rng, 0.26, 0.44) : randRange(rng, -0.44, -0.26),
  };
}

function makeThrowBody(kind, rng, start) {
  const spin = randRange(rng, 13.5, 18.5);
  return {
    kind,
    pos: new THREE.Vector3(start.x, start.y, start.z),
    vel: new THREE.Vector3(
      kind === 'player' ? randRange(rng, 1.35, 1.72) : randRange(rng, -1.72, -1.35),
      2.2,
      kind === 'player' ? randRange(rng, -0.55, -0.22) : randRange(rng, 0.22, 0.55),
    ),
    quat: new THREE.Quaternion().setFromEuler(new THREE.Euler(
      randRange(rng, 0.35, 1.15),
      randRange(rng, -0.8, 0.8),
      randRange(rng, -0.7, 0.7),
    )),
    omega: new THREE.Vector3(
      (kind === 'player' ? 1 : -1) * spin,
      randRange(rng, -11, 11),
      (kind === 'player' ? 1 : -1) * randRange(rng, 9, 15),
    ),
  };
}

function firstContactTime(body, vy0) {
  const probe = cloneBody(body);
  probe.vel.y = vy0;
  const flight = timeToContact(probe, 0.7);
  return SHAKE_END + flight;
}

function tuneThrowVy(body, targetT) {
  let bestVy = 2.2;
  let bestErr = Infinity;
  let lo = -1.5;
  let hi = 7.5;
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) * 0.5;
    const tHit = firstContactTime(body, mid);
    const err = Math.abs(tHit - targetT);
    if (err < bestErr) {
      bestErr = err;
      bestVy = mid;
    }
    if (tHit > targetT) hi = mid;
    else lo = mid;
  }
  return bestVy;
}

function pushFrame(frames, t, body) {
  frames.push({
    t,
    x: body.pos.x,
    y: body.pos.y,
    z: body.pos.z,
    qx: body.quat.x,
    qy: body.quat.y,
    qz: body.quat.z,
    qw: body.quat.w,
  });
}

function shakeJolt(t) {
  let extra = 0;
  for (const peak of SHAKE_PEAKS) {
    const d = t - peak;
    if (d >= 0 && d < 0.055) extra += 0.055 * Math.sin((d / 0.055) * Math.PI);
  }
  return extra;
}

function buildShakeFrames(kind, rng, start, startQuat, startOmega) {
  const rest = restPose(kind);
  const frames = [];
  const body = {
    kind,
    pos: new THREE.Vector3(rest.x, REST_Y, rest.z),
    vel: new THREE.Vector3(),
    quat: quaternionForFace(kind === 'player' ? 1 : 2, rest.yaw),
    omega: new THREE.Vector3(),
  };
  const liftEnd = {
    x: start.x,
    y: start.y,
    z: start.z,
  };
  for (let t = 0; t <= SHAKE_END + 1e-9; t += PHYS_DT) {
    const u = clamp(t / SHAKE_END, 0, 1);
    const ease = u * u * (3 - 2 * u);
    const rattle = Math.sin(t * 46) * 0.018 * (0.35 + u) + Math.sin(t * 73) * 0.01;
    body.pos.x = rest.x + (liftEnd.x - rest.x) * ease + Math.sin(t * 38) * 0.012;
    body.pos.z = rest.z + (liftEnd.z - rest.z) * ease + Math.cos(t * 41) * 0.01;
    body.pos.y = REST_Y + (liftEnd.y - REST_Y) * ease + 0.10 * Math.sin(u * Math.PI) + rattle + shakeJolt(t);
    body.omega.set(
      startOmega.x * (0.25 + 0.75 * ease) + Math.sin(t * 52) * 4.5,
      startOmega.y * (0.2 + 0.8 * ease) + Math.cos(t * 47) * 3.2,
      startOmega.z * (0.25 + 0.75 * ease) + Math.sin(t * 61) * 3.8,
    );
    for (const peak of SHAKE_PEAKS) {
      const d = t - peak;
      if (d >= 0 && d < 0.04) {
        body.omega.x += 18 * (1 - d / 0.04);
        body.omega.z -= 14 * (1 - d / 0.04);
      }
    }
    if (t > 0) integrateQuat(body.quat, body.omega, PHYS_DT);
    pushFrame(frames, Math.min(t, SHAKE_END), body);
  }
  startQuat.copy(body.quat);
  return frames;
}

function settleOntoFace(body, faceHint) {
  const top = topFaceFromQuaternion(body.quat);
  const face = faceHint || top.face;
  const yaw = yawFromQuaternion(body.quat, face);
  body.quat.copy(quaternionForFace(face, yaw));
  body.pos.y = REST_Y;
  body.vel.set(0, 0, 0);
  body.omega.set(0, 0, 0);
  return face;
}

function applySettleRock(body, t, settleStart) {
  const u = clamp((t - settleStart) / Math.max(0.001, DICE_ROLL_SECONDS - settleStart), 0, 1);
  const damp = Math.pow(1 - u, 1.35);
  const top = topFaceFromQuaternion(body.quat);
  const yaw = yawFromQuaternion(body.quat, top.face);
  _settleQ.copy(quaternionForFace(top.face, yaw));
  body.quat.rotateTowards(_settleQ, 0.085 * (0.35 + u));
  body.omega.multiplyScalar(0.82);
  body.vel.x *= 0.78;
  body.vel.z *= 0.78;
  body.vel.y = 0;
  const extent = halfExtentY(body.quat);
  body.pos.y = extent + 0.012 * damp * Math.abs(Math.sin((t - settleStart) * 38));
  keepInLane(body);
}

function simulateDie(kind, targetFace, rng) {
  const start = throwStart(kind, rng);
  const impactsWanted = IMPACTS[kind];
  const throwBody = makeThrowBody(kind, rng, start);
  const startQuat = throwBody.quat.clone();
  const startOmega = throwBody.omega.clone();
  const frames = buildShakeFrames(kind, rng, start, startQuat, startOmega);
  throwBody.quat.copy(startQuat);
  throwBody.omega.copy(startOmega);
  throwBody.vel.y = tuneThrowVy(throwBody, impactsWanted[0]);
  const body = throwBody;
  const impacts = [];
  let bounce = 0;
  let airborne = true;
  let t = SHAKE_END;
  const mus = [0.52, 0.60, 0.70, 0.84];
  pushFrame(frames, t, body);

  let guard = 0;
  while (t < DICE_ROLL_SECONDS - 1e-9 && guard < 2000) {
    guard += 1;
    const dt = Math.min(PHYS_DT, DICE_ROLL_SECONDS - t);
    const settling = bounce >= impactsWanted.length;
    if (!settling) {
      let moved = airborne ? advanceAir(body, dt) : (stepAir(body, dt), { hit: false, dt });
      if (moved.dt < 1e-5) {
        stepAir(body, dt);
        moved = { hit: touchingTable(body) && body.vel.y <= 0.05, dt };
      }
      t += moved.dt;
      if (!touchingTable(body)) airborne = true;
      if (moved.hit && airborne) {
        resolveTableContact(body, 0.18, mus[Math.min(bounce, mus.length - 1)]);
        impacts.push(t);
        bounce += 1;
        airborne = false;
        if (bounce < impactsWanted.length) {
          const flight = Math.max(0.05, impactsWanted[bounce] - t);
          tuneVerticalSpeed(body, flight);
        } else {
          body.vel.y = randRange(rng, 0.42, 0.58);
          body.vel.x *= 0.42;
          body.vel.z *= 0.42;
          body.omega.multiplyScalar(0.55);
        }
        airborne = true;
      }
    } else {
      stepAir(body, dt);
      t += dt;
      if (touchingTable(body) && body.vel.y <= 0.08) {
        resolveTableContact(body, 0.06, 0.88);
        if (impacts.length === impactsWanted.length) impacts.push(t);
        applySettleRock(body, t, impactsWanted[impactsWanted.length - 1]);
      } else if (t > impactsWanted[impactsWanted.length - 1] + 0.08) {
        applySettleRock(body, t, impactsWanted[impactsWanted.length - 1]);
      }
    }
    pushFrame(frames, t, body);
  }

  const simFace = settleOntoFace(body);
  const qSym = cubeSymmetryForFaces(body.quat, targetFace);
  for (const frame of frames) {
    _physQ.set(frame.qx, frame.qy, frame.qz, frame.qw).multiply(qSym);
    frame.qx = _physQ.x;
    frame.qy = _physQ.y;
    frame.qz = _physQ.z;
    frame.qw = _physQ.w;
  }
  const last = frames[frames.length - 1];
  last.x = body.pos.x;
  last.y = REST_Y;
  last.z = body.pos.z;
  _physQ.copy(body.quat).multiply(qSym);
  last.qx = _physQ.x;
  last.qy = _physQ.y;
  last.qz = _physQ.z;
  last.qw = _physQ.w;
  const rawImpacts = impacts.slice(0, 3);
  const audioMarks = [0, SHAKE_END, ...impactsWanted, DICE_ROLL_SECONDS];
  const simMarks = [0, SHAKE_END, rawImpacts[0] ?? impactsWanted[0], rawImpacts[1] ?? impactsWanted[1], rawImpacts[2] ?? impactsWanted[2], DICE_ROLL_SECONDS];
  return {
    kind,
    targetFace,
    simFace,
    qSym: [qSym.x, qSym.y, qSym.z, qSym.w],
    impacts: impactsWanted.slice(),
    rawImpacts,
    audioMarks,
    simMarks,
    frames,
    rest: { x: last.x, y: last.y, z: last.z, yaw: yawFromQuaternion(_physQ, targetFace) },
  };
}

function audioToSimTime(track, t) {
  const audio = track.audioMarks;
  const sim = track.simMarks;
  if (!audio || !sim) return t;
  if (t <= audio[0]) return sim[0];
  if (t >= audio[audio.length - 1]) return sim[sim.length - 1];
  for (let i = 1; i < audio.length; i++) {
    if (t <= audio[i]) {
      const span = Math.max(1e-6, audio[i] - audio[i - 1]);
      const u = (t - audio[i - 1]) / span;
      return sim[i - 1] + (sim[i] - sim[i - 1]) * u;
    }
  }
  return t;
}

export function simulateDiceRoll(faces, rng = Math.random) {
  const playerFace = clamp(Math.round(Number(faces?.player) || 1), 1, 6);
  const aiFace = clamp(Math.round(Number(faces?.ai) || 2), 1, 6);
  return {
    duration: DICE_ROLL_SECONDS,
    audioOffset: DICE_AUDIO_OFFSET,
    player: simulateDie('player', playerFace, rng),
    ai: simulateDie('ai', aiFace, rng),
  };
}

function sampleTrack(track, tAudio) {
  const t = audioToSimTime(track, tAudio);
  const frames = track.frames;
  if (t <= frames[0].t) return frames[0];
  if (t >= frames[frames.length - 1].t) return frames[frames.length - 1];
  let lo = 0;
  let hi = frames.length - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (frames[mid].t <= t) lo = mid;
    else hi = mid;
  }
  const a = frames[lo];
  const b = frames[hi];
  const u = (t - a.t) / Math.max(1e-6, b.t - a.t);
  _sampleA.set(a.qx, a.qy, a.qz, a.qw);
  _sampleB.set(b.qx, b.qy, b.qz, b.qw);
  _sampleA.slerp(_sampleB, u);
  return {
    x: a.x + (b.x - a.x) * u,
    y: a.y + (b.y - a.y) * u,
    z: a.z + (b.z - a.z) * u,
    qx: _sampleA.x,
    qy: _sampleA.y,
    qz: _sampleA.z,
    qw: _sampleA.w,
  };
}

export function poseAtTime(roll, kind, t) {
  return sampleTrack(kind === 'ai' ? roll.ai : roll.player, t);
}

export function verifyPhysicsRetargeting(seed = 17) {
  const results = [];
  for (let player = 1; player <= 6; player++) {
    for (let ai = 1; ai <= 6; ai++) {
      const rng = makeDiceRng(seed + player * 13 + ai * 29);
      const roll = simulateDiceRoll({ player, ai }, rng);
      const p = poseAtTime(roll, 'player', DICE_ROLL_SECONDS);
      const a = poseAtTime(roll, 'ai', DICE_ROLL_SECONDS);
      _physQ.set(p.qx, p.qy, p.qz, p.qw);
      _displayQ.set(a.qx, a.qy, a.qz, a.qw);
      const topP = topFaceFromQuaternion(_physQ);
      const topA = topFaceFromQuaternion(_displayQ);
      results.push({
        player,
        ai,
        topPlayer: topP.face,
        topAi: topA.face,
        alignPlayer: topP.alignment,
        alignAi: topA.alignment,
        impactsPlayer: roll.player.impacts.slice(0, 3),
        impactsAi: roll.ai.impacts.slice(0, 3),
        ok: topP.face === player && topA.face === ai && topP.alignment > 0.999 && topA.alignment > 0.999,
      });
    }
  }
  return results;
}

const DICE_ROLL_SRC = 'assets/audio/dice-roll.mp3';
let diceAudioCtx = null;
let diceRollBuffer = null;
let diceRollLoad = null;
let diceRollSource = null;
let diceRollStartedAt = 0;
let diceRollPlaying = false;

function diceAudioContext() {
  const Ctor = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (typeof Ctor !== 'function') return null;
  try {
    if (!diceAudioCtx || diceAudioCtx.state === 'closed') diceAudioCtx = new Ctor();
    return diceAudioCtx;
  } catch {
    return null;
  }
}

function decodeDiceBuffer(ac, raw) {
  return new Promise((resolve, reject) => {
    try {
      const copy = raw.slice(0);
      try {
        const ret = ac.decodeAudioData(copy);
        if (ret && typeof ret.then === 'function') {
          ret.then(resolve, reject);
          return;
        }
      } catch {}
      ac.decodeAudioData(copy, resolve, reject);
    } catch (err) {
      reject(err);
    }
  });
}

export function unlockDiceRollAudio() {
  const ac = diceAudioContext();
  if (!ac) return null;
  if (ac.state === 'suspended') {
    try { ac.resume(); } catch {}
  }
  try {
    const buf = ac.createBuffer(1, 1, ac.sampleRate || 22050);
    const src = ac.createBufferSource();
    src.buffer = buf;
    src.connect(ac.destination);
    src.start(0);
  } catch {}
  return ac;
}

export function preloadDiceRollAudio() {
  if (diceRollBuffer) return Promise.resolve(diceRollBuffer);
  if (diceRollLoad) return diceRollLoad;
  const ac = diceAudioContext();
  if (!ac || typeof fetch !== 'function') return Promise.resolve(null);
  diceRollLoad = fetch(DICE_ROLL_SRC)
    .then(res => {
      if (!res.ok) throw new Error('dice-roll fetch failed');
      return res.arrayBuffer();
    })
    .then(raw => decodeDiceBuffer(ac, raw))
    .then(decoded => {
      diceRollBuffer = decoded;
      return decoded;
    })
    .catch(() => {
      diceRollLoad = null;
      return null;
    });
  return diceRollLoad;
}

export function stopDiceRollAudio() {
  if (diceRollSource) {
    try { diceRollSource.stop(); } catch {}
    try { diceRollSource.disconnect(); } catch {}
    diceRollSource = null;
  }
  diceRollPlaying = false;
}

export function diceRollClockSeconds() {
  if (!diceRollPlaying || !diceAudioCtx) return null;
  const t = diceAudioCtx.currentTime - diceRollStartedAt;
  return Number.isFinite(t) ? Math.max(0, t) : null;
}

export function playDiceRollBuffer(options = {}) {
  const startAt = Number.isFinite(options.startAt) ? options.startAt : DICE_AUDIO_OFFSET;
  const result = {
    played: false,
    muted: false,
    engine: 'webaudio',
    src: DICE_ROLL_SRC,
    startAt,
    reason: '',
  };
  try {
    if (options.muted) {
      result.muted = true;
      result.reason = 'muted';
      return rememberDicePlay(result);
    }
    const ac = unlockDiceRollAudio();
    if (!ac) {
      result.reason = 'unavailable';
      return rememberDicePlay(result);
    }
    if (!diceRollBuffer) {
      preloadDiceRollAudio();
      result.reason = 'loading';
      return rememberDicePlay(result);
    }
    stopDiceRollAudio();
    const src = ac.createBufferSource();
    src.buffer = diceRollBuffer;
    src.connect(ac.destination);
    src.onended = () => {
      if (diceRollSource === src) {
        diceRollSource = null;
        diceRollPlaying = false;
      }
    };
    const offset = Math.max(0, Math.min(startAt, Math.max(0, diceRollBuffer.duration - 0.05)));
    src.start(0, offset);
    diceRollSource = src;
    diceRollStartedAt = ac.currentTime;
    diceRollPlaying = true;
    result.played = true;
    result.offset = offset;
    result.ctxTime = diceRollStartedAt;
    return rememberDicePlay(result);
  } catch {
    result.reason = 'error';
    return rememberDicePlay(result);
  }
}

function rememberDicePlay(result) {
  try {
    if (typeof window !== 'undefined') window.__cvDiceRollPlay = result;
  } catch {}
  return result;
}

function readRollClock(audio, started, clockFn) {
  if (typeof clockFn === 'function') {
    try {
      const webT = clockFn();
      if (Number.isFinite(webT)) return Math.max(0, webT);
    } catch {}
  }
  const wall = (performance.now() - started) / 1000;
  if (!audio) return wall;
  let audioT = NaN;
  try {
    audioT = Number(audio.currentTime) - DICE_AUDIO_OFFSET;
  } catch {
    return wall;
  }
  if (!Number.isFinite(audioT)) return wall;
  if (audio.paused && !audio.ended && wall > 0.08 && audioT < 0.04) return wall;
  if (audio.ended) return Math.min(DICE_ROLL_SECONDS, Math.max(audioT, wall));
  if (audioT < -0.02) return wall;
  return Math.max(0, audioT);
}

function applyPose(mesh, pose) {
  mesh.position.set(pose.x, pose.y, pose.z);
  mesh.quaternion.set(pose.qx, pose.qy, pose.qz, pose.qw);
}

export function rollStage(stage, faces, options = {}) {
  if (!stage) return Promise.resolve(false);
  stopLoop(stage);
  stage.player.userData.face = faces.player;
  stage.ai.userData.face = faces.ai;
  stage.onBounce = options.onBounce || null;
  if (options.reduced) {
    showReady(stage, faces);
    options.onSettled?.(faces);
    return Promise.resolve(true);
  }
  const rng = typeof options.rng === 'function' ? options.rng : Math.random;
  const roll = simulateDiceRoll(faces, rng);
  stage.roll = roll;
  const audio = options.audio || null;
  const clockFn = options.clock || diceRollClockSeconds;
  const started = performance.now();
  const hit = { player: 0, ai: 0 };
  stage.running = true;
  const loopId = stage.loopId;
  try {
    if (typeof window !== 'undefined') {
      window.__cvDiceRoll = roll;
      window.__cvDiceClock = 0;
    }
  } catch {}
  return new Promise(resolve => {
    const tick = () => {
      if (!stage.running || stage.loopId !== loopId) {
        resolve(false);
        return;
      }
      const t = Math.min(DICE_ROLL_SECONDS, readRollClock(audio, started, clockFn));
      stage.timeline = t;
      try {
        if (typeof window !== 'undefined') window.__cvDiceClock = t;
      } catch {}
      applyPose(stage.player, poseAtTime(roll, 'player', t));
      applyPose(stage.ai, poseAtTime(roll, 'ai', t));
      for (const kind of ['player', 'ai']) {
        const stamps = roll[kind].impacts;
        while (hit[kind] < stamps.length && t + 0.004 >= stamps[hit[kind]]) {
          stage.onBounce?.({ kind, intensity: hit[kind] === 0 ? 0.9 : 0.55, felt: true });
          hit[kind] += 1;
        }
      }
      renderStage(stage);
      if (t >= DICE_ROLL_SECONDS - 0.0005) {
        applyPose(stage.player, poseAtTime(roll, 'player', DICE_ROLL_SECONDS));
        applyPose(stage.ai, poseAtTime(roll, 'ai', DICE_ROLL_SECONDS));
        renderStage(stage);
        stage.running = false;
        options.onSettled?.(faces);
        startIdle(stage);
        resolve(true);
        return;
      }
      if (!stage.running || stage.loopId !== loopId) {
        resolve(false);
        return;
      }
      scheduleTick(stage, tick);
    };
    scheduleTick(stage, tick);
  });
}

export function settleStage(stage, faces) {
  showReady(stage, faces);
}

export function destroyDiceStage(stage) {
  if (!stage) return;
  stopLoop(stage);
  try {
    for (const mesh of [stage.player, stage.ai]) {
      const mats = Array.isArray(mesh?.material) ? mesh.material : [mesh?.material];
      mats.forEach(disposeMaterial);
    }
    stage.geometry?.dispose();
    stage.felt?.geometry?.dispose();
    stage.felt?.material?.dispose();
    stage.renderer?.dispose();
    stage.renderer?.forceContextLoss?.();
  } catch {}
  try {
    if (typeof window !== 'undefined' && window.__cvDiceStage === stage) window.__cvDiceStage = null;
  } catch {}
}

export function readTopFaces(stage) {
  if (!stage) return null;
  return {
    player: topFaceFromQuaternion(stage.player.quaternion).face,
    ai: topFaceFromQuaternion(stage.ai.quaternion).face,
  };
}
