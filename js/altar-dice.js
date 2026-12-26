// Siege the Altar — Three.js bevelled pub dice on the green baize.
// Solid rounded cubes, PBR face maps, felt shadows, guaranteed top-face results.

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

const DIE_SCALE = 0.625;
const DIE_SIZE = 0.78 * DIE_SCALE;
const REST_Y = DIE_SIZE * 0.5;
const ROLL_MS = 2100;

const _up = new THREE.Vector3(0, 1, 0);
const _n = new THREE.Vector3();
const _qTilt = new THREE.Quaternion();
const _qYaw = new THREE.Quaternion();
const _axisX = new THREE.Vector3(1, 0, 0);
const _axisY = new THREE.Vector3(0, 1, 0);
const _axisZ = new THREE.Vector3(0, 0, 1);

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
    const lift = ivory ? (wear - 0.5) * 18 : (wear - 0.5) * 14;
    data[i] = Math.max(0, Math.min(255, br + lift));
    data[i + 1] = Math.max(0, Math.min(255, bg + lift * 0.86));
    data[i + 2] = Math.max(0, Math.min(255, bb + lift * 0.7));
  }
  ctx.putImageData(img, 0, 0);
  ctx.fillStyle = speck;
  for (let i = 0; i < 90; i++) {
    const x = ((i * 97) % size);
    const y = ((i * 53) % size);
    ctx.globalAlpha = 0.08 + (i % 5) * 0.02;
    ctx.beginPath();
    ctx.arc(x, y, 1.2 + (i % 3), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  const edge = ctx.createRadialGradient(size * 0.5, size * 0.42, size * 0.18, size * 0.5, size * 0.5, size * 0.72);
  edge.addColorStop(0, 'rgba(255,255,255,0)');
  edge.addColorStop(1, ivory ? 'rgba(92,68,36,0.22)' : 'rgba(8,12,18,0.28)');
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
  rctx.fillStyle = ivory ? '#575757' : '#424242';
  rctx.fillRect(0, 0, size, size);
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
  if (stage.raf) cancelAnimationFrame(stage.raf);
  stage.raf = 0;
}

function startIdle(stage) {
  stopLoop(stage);
  stage.running = true;
  const tick = () => {
    if (!stage.running) return;
    renderStage(stage);
    stage.raf = requestAnimationFrame(tick);
  };
  stage.raf = requestAnimationFrame(tick);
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

function bounceHeight(t) {
  const peaks = [
    { at: 0.00, h: 0.00 },
    { at: 0.10, h: 1.18 * DIE_SCALE },
    { at: 0.24, h: 0.00 },
    { at: 0.34, h: 0.72 * DIE_SCALE },
    { at: 0.46, h: 0.00 },
    { at: 0.55, h: 0.40 * DIE_SCALE },
    { at: 0.64, h: 0.00 },
    { at: 0.72, h: 0.18 * DIE_SCALE },
    { at: 0.80, h: 0.00 },
    { at: 1.00, h: 0.00 },
  ];
  for (let i = 1; i < peaks.length; i++) {
    if (t <= peaks[i].at) {
      const a = peaks[i - 1];
      const b = peaks[i];
      const u = (t - a.at) / Math.max(0.0001, b.at - a.at);
      const ease = u * u * (3 - 2 * u);
      return a.h + (b.h - a.h) * ease;
    }
  }
  return 0;
}

function mixPath(kind, t) {
  const rest = restPose(kind);
  const fromX = kind === 'player' ? -2.35 : 2.35;
  const fromZ = kind === 'player' ? 0.55 : -0.48;
  const u = Math.min(1, t / 0.84);
  const slide = 1 - Math.pow(1 - u, 2.4);
  return {
    x: fromX + (rest.x - fromX) * slide,
    z: fromZ + (rest.z - fromZ) * slide,
    y: REST_Y + bounceHeight(t),
  };
}

function tumbleQuat(kind, t, target) {
  const spin = new THREE.Quaternion();
  const axis = new THREE.Vector3(
    kind === 'player' ? 0.72 : -0.64,
    kind === 'player' ? 0.38 : 0.51,
    kind === 'player' ? 0.58 : -0.47,
  ).normalize();
  const turns = (kind === 'player' ? 7.4 : 6.8) * (1 - Math.pow(t, 1.35));
  spin.setFromAxisAngle(axis, turns * Math.PI * 2 * t * 1.15);
  const start = quaternionForFace(kind === 'player' ? 1 : 2, restPose(kind).yaw);
  const live = start.clone().multiply(spin);
  const lock = Math.min(1, Math.max(0, (t - 0.62) / 0.38));
  const s = lock * lock * (3 - 2 * lock);
  live.slerp(target, s);
  if (t >= 0.999) live.copy(target);
  return live;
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
  const targetP = quaternionForFace(faces.player, restPose('player').yaw);
  const targetA = quaternionForFace(faces.ai, restPose('ai').yaw);
  const started = performance.now();
  let lastBounce = { player: 0, ai: 0 };
  stage.running = true;
  return new Promise(resolve => {
    const tick = now => {
      if (!stage.running) {
        resolve(false);
        return;
      }
      const t = Math.min(1, (now - started) / ROLL_MS);
      const p = mixPath('player', t);
      const a = mixPath('ai', t);
      stage.player.position.set(p.x, p.y, p.z);
      stage.ai.position.set(a.x, a.y, a.z);
      stage.player.quaternion.copy(tumbleQuat('player', t, targetP));
      stage.ai.quaternion.copy(tumbleQuat('ai', t, targetA));
      const groundedP = p.y <= REST_Y + 0.02;
      const groundedA = a.y <= REST_Y + 0.02;
      if (groundedP && now - lastBounce.player > 90 && t < 0.82) {
        lastBounce.player = now;
        stage.onBounce?.({ kind: 'player', intensity: 0.85, felt: true });
      }
      if (groundedA && now - lastBounce.ai > 90 && t < 0.82) {
        lastBounce.ai = now;
        stage.onBounce?.({ kind: 'ai', intensity: 0.8, felt: true });
      }
      renderStage(stage);
      if (t >= 1) {
        applyReady(stage.player, faces.player);
        applyReady(stage.ai, faces.ai);
        renderStage(stage);
        stage.running = false;
        options.onSettled?.(faces);
        startIdle(stage);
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
