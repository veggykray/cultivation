// Spirit Chase table: sodium mill passages, Polaroid quarry, phone stick, pause.
import { chaseDifficulty, chaseMaze, chaseObjective, chaseCaughtCopy, chaseEscapedCopy, CHASE_FLEE_SFX } from './spirit-chase.js';
import { setMusicScene } from './music.js';
import { isSfxMuted } from './prefs.js';

let live = null;

const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function mazeState(index) {
  const rows = chaseMaze(index);
  const H = rows.length;
  const W = rows[0].length;
  const walls = rows.flatMap(r => [...r].map(c => c === '#'));
  const open = walls.map((w, i) => i).filter(i => !walls[i]);
  const nb = i => DIRS.map(([a, b]) => i + a + b * W).filter(j => j >= 0 && j < walls.length && !walls[j]);
  const deg = walls.map((w, i) => w ? 0 : nb(i).length);
  return { W, H, walls, open, deg, rows };
}

function cellId(M, x, y) {
  return Math.floor(y) * M.W + Math.floor(x);
}
function cx(M, i) { return i % M.W + 0.5; }
function cy(M, i) { return Math.floor(i / M.W) + 0.5; }
function neighbours(M, i) {
  return DIRS.map(([a, b]) => i + a + b * M.W).filter(j => j >= 0 && j < M.walls.length && !M.walls[j]);
}

function flood(M, src, ok = () => true) {
  const d = new Int16Array(M.W * M.H).fill(-1);
  const prev = new Int32Array(M.W * M.H).fill(-1);
  const q = [src];
  d[src] = 0;
  for (let k = 0; k < q.length; k++) {
    for (const j of neighbours(M, q[k])) {
      if (d[j] < 0 && ok(j, d[q[k]] + 1)) {
        d[j] = d[q[k]] + 1;
        prev[j] = q[k];
        q.push(j);
      }
    }
  }
  return { d, prev, q };
}

function pathTo(f, i) {
  const p = [];
  while (i >= 0) { p.unshift(i); i = f.prev[i]; }
  return p;
}

function sees(M, x, y, a, b) {
  const n = Math.ceil(Math.hypot(a - x, b - y) * 12);
  for (let k = 1; k < n; k++) {
    if (M.walls[cellId(M, x + (a - x) * k / n, y + (b - y) * k / n)]) return false;
  }
  return true;
}

function pick(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function hitsWall(M, x, y, r = 0.22) {
  return M.walls[cellId(M, x - r, y - r)] || M.walls[cellId(M, x + r, y - r)]
    || M.walls[cellId(M, x - r, y + r)] || M.walls[cellId(M, x + r, y + r)];
}

function placeHunt(G) {
  const M = G.maze;
  const spots = [];
  for (const i of M.open) {
    if (M.deg[i] < 3) continue;
    DIRS.forEach(([a, b], k) => {
      let j = i, n = 0;
      while (!M.walls[j + a + b * M.W] && n < 5) {
        j += a + b * M.W;
        n++;
        if (n >= 4 && M.deg[j] > 1) spots.push([i, k, j, n]);
      }
    });
  }
  const ranked = spots.map(s => {
    const back = s[2] - DIRS[s[1]][0] - DIRS[s[1]][1] * M.W;
    const f = flood(M, s[2], j => j !== back);
    return [s, Math.max(...f.d)];
  }).sort((a, b) => b[1] - a[1]);
  const s = ranked[0]?.[0] || [M.open[0], 0, M.open[Math.min(4, M.open.length - 1)], 4];
  const others = DIRS.map((d, k) => k).filter(k => k !== s[1] && !M.walls[s[0] + DIRS[k][0] + DIRS[k][1] * M.W]);
  G.x = cx(M, s[0]);
  G.y = cy(M, s[0]);
  G.yaw = (others[0] ?? 0) * Math.PI / 2;
  G.pitch = 0;
  G.vx = 0;
  G.vy = 0;
  G.her = { x: cx(M, s[2]), y: cy(M, s[2]), state: 'wait', runs: G.diff.runs, path: [], k: 0, notice: 0, dash: 0 };
  G.left = G.diff.limit;
  G.running = false;
  G.wait = 0;
  G.seen = false;
  G.trail.fill(0);
}

function escapePath(G, at, me, runs) {
  const M = G.maze;
  const mine = flood(M, me).d;
  runs -= 1;
  const f = flood(M, at, (j, d) => d < mine[j] * (runs > 0 ? 1.8 : 1) && mine[j] > (runs > 0 ? 1 : 0));
  const forks = i => pathTo(f, i).slice(1, -1).filter(j => M.deg[j] >= 3).length;
  let c = [];
  if (runs > 0) {
    for (const [lo, hi, deep, open] of [[13, 24, 16], [9, 26, 9], [6, 30, 5], [5, 40, 12, 1], [4, 40, 5, 1]]) {
      c = f.q.filter(i => f.d[i] >= lo && f.d[i] <= hi && (open || (forks(i) >= 1 && !sees(M, cx(M, me), cy(M, me), cx(M, i), cy(M, i)))) && Math.max(...flood(M, i, j => j !== f.prev[i]).d) >= deep);
      if (c.length) break;
    }
  }
  if (!c.length) {
    runs = 0;
    const ends = f.q.filter(i => i !== at && M.deg[i] === 1);
    c = ends.filter(i => f.d[i] >= 9 && f.d[i] <= 26 && forks(i) >= 1);
    if (!c.length) c = ends;
  }
  return c.length ? { runs, path: pathTo(f, pick(c)) } : null;
}

function playFlee(G) {
  if (isSfxMuted()) return;
  try {
    if (!G.fleeAudio) {
      G.fleeAudio = new Audio(CHASE_FLEE_SFX);
      G.fleeAudio.preload = 'auto';
    }
    G.fleeAudio.currentTime = 0;
    const p = G.fleeAudio.play();
    p?.catch?.(() => {});
  } catch {}
}

function overlayHTML(spirit, diff) {
  const rarity = spirit?.rarity || 'epic';
  return `<div class="spirit-chase" id="spiritChase" role="dialog" aria-modal="true" aria-label="Spirit Chase">
    <canvas id="chaseView" aria-label="Sodium mill passages"></canvas>
    <div class="chase-grain" aria-hidden="true"></div>
    <div class="chase-vignette" aria-hidden="true"></div>
    <div class="chase-hud" id="chaseHud">
      <figure class="polaroid chase-plate tier-${esc(rarity)}" data-living>
        <img src="${esc(spirit?.photo || '')}" alt="${esc(spirit?.name || 'Spirit')}">
        <figcaption class="plab">${esc(spirit?.name || 'Spirit')}</figcaption>
      </figure>
      <div class="chase-meta">
        <p class="chase-kicker">Spirit Chase · ${esc(diff.label)}</p>
        <p class="chase-clock" id="chaseClock" role="timer">${diff.limit}</p>
      </div>
      <p class="chase-objective" id="chaseObjective">${esc(chaseObjective(spirit))}</p>
      <div class="chase-acts">
        <button type="button" id="chasePause">Pause</button>
        <button type="button" id="chaseTurn">Turn</button>
      </div>
    </div>
    <p class="chase-say" id="chaseSay" role="status"></p>
    <div class="chase-stick" id="chaseStick" hidden><i></i></div>
    <div class="chase-pause" id="chasePauseCard" hidden>
      <div class="chase-pause-slip">
        <h2>Paused</h2>
        <p>The lamp is still lit. The passages can wait.</p>
        <div class="chase-pause-acts">
          <button type="button" class="primary" id="chaseResume">Keep hunting</button>
          <button type="button" id="chaseQuit">Leave the passages</button>
        </div>
      </div>
    </div>
    <div class="chase-end" id="chaseEnd" hidden></div>
  </div>`;
}

function say(G, text, seconds = 2.6) {
  const el = document.getElementById('chaseSay');
  if (!el) return;
  el.textContent = text;
  el.classList.add('on');
  G.sayT = seconds;
}

function paintClock(G) {
  const el = document.getElementById('chaseClock');
  if (el) el.textContent = String(Math.ceil(G.left));
}

function drawChase(G) {
  const cv = G.canvas;
  const ctx = G.ctx;
  const w = cv.width;
  const h = cv.height;
  const M = G.maze;
  ctx.fillStyle = '#120c08';
  ctx.fillRect(0, 0, w, h);
  const fov = 0.72;
  const zbuf = G.zbuf;
  for (let col = 0; col < w; col++) {
    const cam = (col / w) * 2 - 1;
    const ray = G.yaw + cam * fov;
    const rdx = Math.cos(ray);
    const rdy = Math.sin(ray);
    let mapX = Math.floor(G.x);
    let mapY = Math.floor(G.y);
    const deltaX = Math.abs(1 / (rdx || 1e-6));
    const deltaY = Math.abs(1 / (rdy || 1e-6));
    let stepX, stepY, sideX, sideY;
    if (rdx < 0) { stepX = -1; sideX = (G.x - mapX) * deltaX; }
    else { stepX = 1; sideX = (mapX + 1 - G.x) * deltaX; }
    if (rdy < 0) { stepY = -1; sideY = (G.y - mapY) * deltaY; }
    else { stepY = 1; sideY = (mapY + 1 - G.y) * deltaY; }
    let hit = 0, side = 0, guard = 0;
    while (!hit && guard++ < 48) {
      if (sideX < sideY) { sideX += deltaX; mapX += stepX; side = 0; }
      else { sideY += deltaY; mapY += stepY; side = 1; }
      if (mapX < 0 || mapY < 0 || mapX >= M.W || mapY >= M.H || M.walls[mapY * M.W + mapX]) hit = 1;
    }
    const dist = Math.max(0.08, side === 0
      ? (mapX - G.x + (1 - stepX) / 2) / (rdx || 1e-6)
      : (mapY - G.y + (1 - stepY) / 2) / (rdy || 1e-6));
    zbuf[col] = dist;
    const wallH = Math.min(h * 1.8, h / dist);
    const top = (h - wallH) / 2 + G.pitch * h * 0.35;
    const shade = Math.max(0.22, 1 - dist / 13);
    const sodium = side ? 0.78 : 1;
    const brick = ((mapX + mapY + (side ? 1 : 0)) & 1) ? 18 : 0;
    const r = Math.round((148 + brick) * shade * sodium);
    const g = Math.round((92 + brick * 0.4) * shade * sodium);
    const b = Math.round((38) * shade);
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.fillRect(col, top, 1, wallH);
    const floorTop = top + wallH;
    for (let y = floorTop; y < h; y += 2) {
      const rowDist = (h * 0.5) / Math.max(1, y - h * 0.5);
      const fx = G.x + rdx * rowDist;
      const fy = G.y + rdy * rowDist;
      const id = cellId(M, fx, fy);
      const trail = (id >= 0 && id < G.trail.length) ? G.trail[id] : 0;
      const grit = ((Math.floor(fx * 3) + Math.floor(fy * 3)) & 1) ? 8 : 0;
      const fs = Math.max(0.08, 1 - rowDist / 10);
      ctx.fillStyle = trail > 0.04
        ? `rgba(${Math.round(210 * fs + 40)},${Math.round(140 * fs + 20)},${Math.round(40 * fs)},${0.35 + trail * 0.55})`
        : `rgb(${Math.round((48 + grit) * fs)},${Math.round((36 + grit) * fs)},${Math.round(22 * fs)})`;
      ctx.fillRect(col, y, 1, 2);
    }
    ctx.fillStyle = `rgb(${Math.round(28 * shade)},${Math.round(20 * shade)},${Math.round(14 * shade)})`;
    ctx.fillRect(col, 0, 1, Math.max(0, top));
  }

  // Polaroid billboard of the quarry
  const dx = G.her.x - G.x;
  const dy = G.her.y - G.y;
  const dist = Math.hypot(dx, dy);
  let rel = Math.atan2(dy, dx) - G.yaw;
  while (rel > Math.PI) rel -= Math.PI * 2;
  while (rel < -Math.PI) rel += Math.PI * 2;
  if (dist > 0.18 && Math.abs(rel) < 0.9 && sees(M, G.x, G.y, G.her.x, G.her.y)) {
    const screenX = (0.5 + rel / (fov * 2)) * w;
    const size = Math.min(h * 0.72, (h * 0.62) / dist);
    const col = Math.max(0, Math.min(w - 1, screenX | 0));
    if (dist < (zbuf[col] || 99) + 0.15) {
      const pw = size * 0.72;
      const ph = size;
      const x = screenX - pw / 2;
      const y = h * 0.52 - ph * 0.62 + G.pitch * h * 0.2;
      ctx.fillStyle = '#f3ead4';
      ctx.fillRect(x - 6, y - 6, pw + 12, ph + 22);
      ctx.fillStyle = '#c9b48a';
      ctx.fillRect(x + pw * 0.28, y - 14, pw * 0.44, 12);
      if (G.face && G.face.complete && G.face.naturalWidth) {
        ctx.drawImage(G.face, x, y, pw, ph * 0.86);
      } else {
        ctx.fillStyle = '#2a2118';
        ctx.fillRect(x, y, pw, ph * 0.86);
      }
      ctx.fillStyle = '#1f1b16';
      ctx.font = `${Math.max(10, pw * 0.12)}px Caveat, cursive`;
      ctx.textAlign = 'center';
      ctx.fillText(G.spirit?.name || 'Spirit', screenX, y + ph * 0.86 + 14);
    }
  }
}

function updateHer(G, dt) {
  const M = G.maze;
  const h = G.her;
  const dx = h.x - G.x;
  const dy = h.y - G.y;
  const d = Math.hypot(dx, dy);
  const ang = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - G.yaw), Math.cos(Math.atan2(dy, dx) - G.yaw)));
  const vis = d < 9 && ang < 0.62 && sees(M, G.x, G.y, h.x, h.y);
  if (h.state === 'wait') {
    if (vis || (d < 1.5 && sees(M, G.x, G.y, h.x, h.y))) h.notice += dt;
    else h.notice = Math.max(0, h.notice - dt * 0.5);
    if (h.notice > (G.seen ? 0.28 : 0.9)) {
      h.notice = 0;
      if (!G.seen) {
        G.seen = true;
        G.running = true;
        say(G, 'It has seen you. Follow the smoke before it fades.', 3.4);
      }
      if (h.runs > 0) {
        const e = escapePath(G, cellId(M, h.x, h.y), cellId(M, G.x, G.y), h.runs);
        if (!e) {
          h.state = 'cornered';
          playFlee(G);
          say(G, 'Nowhere left to run. Close in.', 2.6);
        } else {
          h.runs = e.runs;
          h.path = e.path;
          h.k = 0;
          h.state = 'run';
          playFlee(G);
        }
      } else {
        h.state = 'cornered';
        playFlee(G);
        say(G, 'Nowhere left to run. Close in.', 2.6);
      }
    }
  } else if (h.state === 'run') {
    let go = G.diff.herSpeed * dt;
    while (go > 0 && h.k < h.path.length) {
      const i = h.path[h.k];
      const ex = cx(M, i) - h.x;
      const ey = cy(M, i) - h.y;
      const l = Math.hypot(ex, ey);
      if (l <= go) {
        h.x = cx(M, i); h.y = cy(M, i); go -= l; h.k++;
        G.trail[i] = 1;
      } else {
        h.x += ex / l * go; h.y += ey / l * go; go = 0;
      }
    }
    if (h.k >= h.path.length) h.state = 'wait';
  } else if (h.state === 'cornered' && d < 1.08) {
    endChase(G, true);
    return;
  }
  const k = dt / G.diff.linger;
  for (let i = 0; i < G.trail.length; i++) if (G.trail[i]) G.trail[i] = Math.max(0, G.trail[i] - k);
}

function updateMe(G, dt) {
  const keys = G.keys;
  const K = (...codes) => codes.some(c => keys[c]) ? 1 : 0;
  G.yaw += (K('ArrowRight', 'KeyE') - K('ArrowLeft', 'KeyQ')) * 2.5 * dt;
  let f = K('KeyW', 'ArrowUp') - K('KeyS', 'ArrowDown') - G.stick.y;
  let r = K('KeyD') - K('KeyA') + G.stick.x;
  const l = Math.hypot(f, r);
  if (l > 1) { f /= l; r /= l; }
  const c = Math.cos(G.yaw), s = Math.sin(G.yaw);
  const e = 1 - Math.exp(-dt * 12);
  G.vx += ((c * f - s * r) * G.diff.walk - G.vx) * e;
  G.vy += ((s * f + c * r) * G.diff.walk - G.vy) * e;
  if (!hitsWall(G.maze, G.x + G.vx * dt, G.y)) G.x += G.vx * dt; else G.vx = 0;
  if (!hitsWall(G.maze, G.x, G.y + G.vy * dt)) G.y += G.vy * dt; else G.vy = 0;
}

function resize(G) {
  const cv = G.canvas;
  const w = Math.max(2, Math.floor(window.innerWidth * Math.min(window.devicePixelRatio || 1, 1.4)));
  const h = Math.max(2, Math.floor(window.innerHeight * Math.min(window.devicePixelRatio || 1, 1.4)));
  if (cv.width !== w || cv.height !== h) {
    cv.width = w;
    cv.height = h;
    G.zbuf = new Float32Array(w);
  }
}

function loop(ts) {
  const G = live;
  if (!G) return;
  const dt = G.last ? Math.min(0.05, (ts - G.last) / 1000) : 0.016;
  G.last = ts;
  resize(G);
  if (!G.paused && G.mode === 'play') {
    G.wait += dt;
    if (G.wait > 8) G.running = true;
    updateMe(G, dt);
    updateHer(G, dt);
    if (G.mode === 'play') {
      if (G.running) G.left = Math.max(0, G.left - dt);
      if (G.left <= 0) endChase(G, false);
      if (G.sayT > 0 && (G.sayT -= dt) <= 0) document.getElementById('chaseSay')?.classList.remove('on');
      paintClock(G);
    }
  }
  if (G.mode === 'play' || G.mode === 'paused') drawChase(G);
  G.raf = requestAnimationFrame(loop);
}

function showEnd(G, caught) {
  const box = document.getElementById('chaseEnd');
  if (!box) return;
  const spirit = G.spirit;
  const rarity = spirit?.rarity || 'epic';
  box.hidden = false;
  box.innerHTML = `<div class="chase-end-slip">
    <figure class="polaroid chase-caught tier-${esc(rarity)}" data-living>
      <img src="${esc(spirit?.photo || '')}" alt="${esc(spirit?.name || 'Spirit')}">
      <figcaption class="plab">${caught ? 'Caught' : 'Gone'} · ${esc(spirit?.name || 'Spirit')}</figcaption>
    </figure>
    <h2>${caught ? 'Caught on the plate' : 'The passages empty'}</h2>
    <p>${esc(caught ? chaseCaughtCopy(spirit) : chaseEscapedCopy(spirit))}</p>
    <p class="tiny">${esc((spirit?.rarity || '').toUpperCase())} · ${esc(spirit?.perk?.name || '')}</p>
    <button type="button" class="primary" id="chaseEndGo">${caught ? 'Take them in' : 'Back to the sitting'}</button>
  </div>`;
  document.getElementById('chaseEndGo')?.addEventListener('click', () => finishChase(G, caught));
}

function endChase(G, caught) {
  if (!live || G.mode === 'won' || G.mode === 'lost') return;
  G.mode = caught ? 'won' : 'lost';
  G.paused = true;
  document.getElementById('chaseHud')?.setAttribute('hidden', '');
  showEnd(G, caught);
}

async function finishChase(G, caught) {
  const done = G.onDone;
  stopSpiritChase({ restoreMusic: true });
  await done?.({ caught, spirit: G.spirit, left: G.left });
}

function bindControls(G) {
  const cv = G.canvas;
  const stickEl = document.getElementById('chaseStick');
  const coarse = matchMedia('(pointer:coarse)').matches;
  if (stickEl) stickEl.hidden = !coarse;

  const onKey = e => {
    if (!live) return;
    if (e.code === 'Escape' || e.code === 'KeyP') {
      e.preventDefault();
      if (G.paused && G.mode === 'play') resumeChase();
      else pauseChase();
      return;
    }
    if (/^(Arrow|Key[WASDQE]|Space)/.test(e.code)) {
      e.preventDefault();
      G.keys[e.code] = 1;
    }
  };
  const onUp = e => { G.keys[e.code] = 0; };
  window.addEventListener('keydown', onKey);
  window.addEventListener('keyup', onUp);

  const ptr = {};
  const down = e => {
    if (G.paused || G.mode !== 'play') return;
    const left = e.clientX < window.innerWidth * 0.46;
    ptr[e.pointerId] = { x: e.clientX, y: e.clientY, ox: e.clientX, oy: e.clientY, move: left };
    try { cv.setPointerCapture(e.pointerId); } catch {}
    if (left && stickEl) {
      stickEl.hidden = false;
      stickEl.style.left = `${e.clientX}px`;
      stickEl.style.top = `${e.clientY}px`;
    }
  };
  const move = e => {
    const p = ptr[e.pointerId];
    if (!p || G.paused) return;
    if (p.move) {
      let x = (e.clientX - p.ox) / 46;
      let y = (e.clientY - p.oy) / 46;
      const mag = Math.max(1, Math.hypot(x, y));
      G.stick.x = x / mag;
      G.stick.y = y / mag;
      if (stickEl?.firstChild) stickEl.firstChild.style.transform = `translate(${G.stick.x * 28}px,${G.stick.y * 28}px)`;
    } else {
      G.yaw += (e.clientX - p.x) * 0.0065;
      G.pitch = Math.max(-0.4, Math.min(0.4, G.pitch - (e.clientY - p.y) * 0.004));
    }
    p.x = e.clientX;
    p.y = e.clientY;
  };
  const up = e => {
    const p = ptr[e.pointerId];
    if (p?.move) {
      G.stick.x = 0; G.stick.y = 0;
      if (stickEl?.firstChild) stickEl.firstChild.style.transform = '';
    }
    delete ptr[e.pointerId];
  };
  cv.addEventListener('pointerdown', down);
  cv.addEventListener('pointermove', move);
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', up);

  document.getElementById('chasePause')?.addEventListener('click', pauseChase);
  document.getElementById('chaseResume')?.addEventListener('click', resumeChase);
  document.getElementById('chaseQuit')?.addEventListener('click', () => endChase(G, false));
  document.getElementById('chaseTurn')?.addEventListener('click', () => { G.yaw += Math.PI; });

  G.unbind = () => {
    window.removeEventListener('keydown', onKey);
    window.removeEventListener('keyup', onUp);
    cv.removeEventListener('pointerdown', down);
    cv.removeEventListener('pointermove', move);
    cv.removeEventListener('pointerup', up);
    cv.removeEventListener('pointercancel', up);
  };
}

export function pauseChase() {
  const G = live;
  if (!G || G.mode !== 'play') return;
  G.paused = true;
  G.mode = 'paused';
  G.stick.x = G.stick.y = 0;
  const card = document.getElementById('chasePauseCard');
  if (card) card.hidden = false;
}

export function resumeChase() {
  const G = live;
  if (!G) return;
  G.paused = false;
  G.mode = 'play';
  const card = document.getElementById('chasePauseCard');
  if (card) card.hidden = true;
}

export function stopSpiritChase({ restoreMusic = true } = {}) {
  const G = live;
  if (!G) {
    document.getElementById('spiritChase')?.remove();
    if (restoreMusic) setMusicScene('main');
    return;
  }
  if (G.raf) cancelAnimationFrame(G.raf);
  G.unbind?.();
  try { G.fleeAudio?.pause?.(); } catch {}
  document.getElementById('spiritChase')?.remove();
  live = null;
  if (restoreMusic) setMusicScene('main');
}

export function startSpiritChase({ spirit, onDone } = {}) {
  stopSpiritChase({ restoreMusic: false });
  const quarry = spirit || { id: 'nell', name: 'Nell', rarity: 'epic', photo: 'assets/spirits/nell.jpg', ouijaName: 'NELL' };
  const diff = chaseDifficulty(quarry.rarity);
  const maze = mazeState(diff.maze);
  const wrap = document.createElement('div');
  wrap.innerHTML = overlayHTML(quarry, diff);
  document.body.appendChild(wrap.firstElementChild);
  const canvas = document.getElementById('chaseView');
  const G = {
    spirit: quarry,
    diff,
    maze,
    canvas,
    ctx: canvas.getContext('2d'),
    trail: new Float32Array(maze.W * maze.H),
    keys: {},
    stick: { x: 0, y: 0 },
    zbuf: new Float32Array(2),
    paused: false,
    mode: 'play',
    last: 0,
    raf: 0,
    sayT: 0,
    onDone,
    face: new Image(),
  };
  G.face.src = quarry.photo;
  live = G;
  placeHunt(G);
  bindControls(G);
  setMusicScene('chase');
  say(G, 'The lamp is lit. Move when you are ready.', 3.2);
  paintClock(G);
  G.raf = requestAnimationFrame(loop);
  if (typeof window !== 'undefined') {
    window.__spiritChaseDebug = {
      catch: () => endChase(G, true),
      escape: () => endChase(G, false),
      pause: pauseChase,
      resume: resumeChase,
      state: () => ({ mode: G.mode, left: G.left, spirit: G.spirit?.id, rarity: G.spirit?.rarity, maze: G.diff.maze }),
    };
  }
  return G;
}

export function spiritChaseDebug() {
  return (typeof window !== 'undefined' && window.__spiritChaseDebug) || null;
}

export function spiritChaseLive() {
  return !!live;
}
