// The hunt: maze logic, her behaviour, controls and screens.
(() => {
  const $ = id => document.getElementById(id);
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const LIMIT = 60, WALK = 3.7, HER_SPEED = 9.5, R = .22;
  // name, tint of the smoke, line colour, how many times she runs, seconds her trail lingers
  const LEVELS = [
    { name: 'Square', tint: [.60, .72, .72], line: '#6cc8f5', runs: 4, linger: 4.5 },
    { name: 'Cross', tint: [.76, .69, .58], line: '#f5a84a', runs: 4, linger: 4 },
    { name: 'Ring', tint: [.58, .74, .66], line: '#8fe0ae', runs: 5, linger: 3.5 },
    { name: 'Round', tint: [.70, .62, .78], line: '#b77cf0', runs: 5, linger: 3 }];
  let best = {}; try { best = JSON.parse(localStorage.lastFare || '{}'); } catch { }
  // Cultivation passes the seance spirit. Standalone Lost Contact is unchanged.
  const Q = new URLSearchParams(location.search);
  const SPIRIT = Q.get('id') ? { id: Q.get('id'), name: Q.get('name') || 'the spirit', tier: Q.get('tier') || 'epic' } : null;
  const EMBED = Q.get('from') === 'cultivation' || !!SPIRIT;
  const quarry = SPIRIT ? SPIRIT.name : 'her';
  const quarryShe = SPIRIT ? SPIRIT.name : 'She';
  let reported = false;
  function report(outcome) {
    if (!EMBED || reported) return; reported = true;
    try { Sound.hushTrack(); } catch { }
    const payload = { type: 'lost-contact-result', outcome, took: G.took || 0, left: G.left || 0, spiritId: SPIRIT?.id || '' };
    try { parent.postMessage(payload, '*'); } catch { }
  }
  addEventListener('message', e => {
    if (e.data?.type !== 'lost-contact-debug') return;
    if (e.data.action === 'catch' && G.mode === 'play') win();
    if (e.data.action === 'escape' && G.mode === 'play') lose();
  });

  // ---------- maze ----------
  let W, H, walls, open, deg, lvl = 0;
  const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  const id = (x, y) => Math.floor(y) * W + Math.floor(x);
  const cx = i => i % W + .5, cy = i => Math.floor(i / W) + .5;
  const nb = i => DIRS.map(([a, b]) => i + a + b * W).filter(j => !walls[j]);
  function loadMaze(n) {
    lvl = n; const m = MAZES[n]; H = m.length; W = m[0].length;
    walls = m.flatMap(r => [...r].map(c => c === '#'));
    open = walls.map((w, i) => i).filter(i => !walls[i]);
    deg = walls.map((w, i) => w ? 0 : nb(i).length);
    G.trail = new Float32Array(W * H); Render && Render.setMap(W, H, walls);
  }
  function flood(src, ok = () => true) {
    const d = new Int16Array(W * H).fill(-1), prev = new Int32Array(W * H).fill(-1), q = [src]; d[src] = 0;
    for (let k = 0; k < q.length; k++) for (const j of nb(q[k])) if (d[j] < 0 && ok(j, d[q[k]] + 1)) { d[j] = d[q[k]] + 1; prev[j] = q[k]; q.push(j); }
    return { d, prev, q };
  }
  const pathTo = (f, i) => { const p = []; while (i >= 0) { p.unshift(i); i = f.prev[i]; } return p; };
  function sees(x, y, a, b) {
    const n = Math.ceil(Math.hypot(a - x, b - y) * 12); for (let k = 1; k < n; k++) if (walls[id(x + (a - x) * k / n, y + (b - y) * k / n)]) return false; return true;
  }
  const pick = a => a[Math.random() * a.length | 0];

  // ---------- state ----------
  const G = window.LastFare = { mode: 'title', t: 0, trail: [] };
  function place() {
    // a junction with her standing down one of its straight tunnels, and plenty of maze behind her
    const spots = [];
    for (const i of open) if (deg[i] >= 3) DIRS.forEach(([a, b], k) => {
      let j = i, n = 0; while (!walls[j + a + b * W] && n < 5) { j += a + b * W; n++; if (n >= 4 && deg[j] > 1) spots.push([i, k, j, n]); }
    });
    const ranked = spots.map(s => { const back = s[2] - DIRS[s[1]][0] - DIRS[s[1]][1] * W; const f = flood(s[2], j => j !== back); return [s, Math.max(...f.d)]; }).sort((a, b) => b[1] - a[1]);
    // rehearse the whole chase from a few openings and keep the longest, so she never starts trapped
    let s = ranked[0][0], far = -1;
    for (let k = 0; k < 14; k++) {
      const o = pick(ranked)[0]; let me = o[0], at = o[2], n = LEVELS[lvl].runs, len = 0;
      while (n > 0) { const e = escape(at, me, n); if (!e) break; n = e.runs; len += e.path.length; at = e.path[e.path.length - 1]; me = e.path[Math.max(0, e.path.length - 4)]; }
      if (!n && len > far) { far = len; s = o; }
    }
    const others = DIRS.map((d, k) => k).filter(k => k !== s[1] && !walls[s[0] + DIRS[k][0] + DIRS[k][1] * W]);
    Object.assign(G, {
      x: cx(s[0]), y: cy(s[0]), yaw: pick(others) * Math.PI / 2, pitch: 0, vx: 0, vy: 0, turn: 0, bob: 0, walked: 0,
      her: { x: cx(s[2]), y: cy(s[2]), state: 'wait', runs: LEVELS[lvl].runs, path: [], k: 0, notice: 0, dash: 0, on: 1 },
      left: LIMIT, running: false, wait: 0, scare: 0, zoom: 1, jaw: 0, shake: 0, dark: 1, fade: 0, rise: 0, gone: 0,
      crumbs: [], herCrumbs: [s[2]], mode: 'play', t0: 0, dead: -1, lastTick: 99, seen: false
    });
    G.trail.fill(0);
  }

  // ---------- her ----------
  // where to bolt to: only places she can reach before you could cut her off
  function escape(at, me, runs) {
    const mine = flood(me).d; runs--;
    // she is much faster than you, so with runs left she may even dart past into a side tunnel
    const f = flood(at, (j, d) => d < mine[j] * (runs > 0 ? 1.8 : 1) && mine[j] > (runs > 0 ? 1 : 0));
    const forks = i => pathTo(f, i).slice(1, -1).filter(j => deg[j] >= 3).length;
    let c = [];
    if (runs > 0) for (const [lo, hi, deep, open] of [[13, 24, 16], [9, 26, 9], [6, 30, 5], [5, 40, 12, 1], [4, 40, 5, 1]]) {
      c = f.q.filter(i => f.d[i] >= lo && f.d[i] <= hi && (open || forks(i) >= 1 && !sees(cx(me), cy(me), cx(i), cy(i))) && Math.max(...flood(i, j => j !== f.prev[i]).d) >= deep);
      if (c.length) { const room = i => Math.max(...flood(i, j => j !== f.prev[i]).d); if (runs > 1) c = c.map(i => [i, room(i)]).sort((a, b) => b[1] - a[1]).slice(0, Math.ceil(c.length / 2)).map(a => a[0]); break; }
    }
    if (!c.length) { // last run: straight into a dead end
      runs = 0; const ends = f.q.filter(i => i !== at && deg[i] === 1);
      c = ends.filter(i => f.d[i] >= 9 && f.d[i] <= 26 && forks(i) >= 1); if (!c.length) c = ends;
    }
    return c.length ? { runs, path: pathTo(f, pick(c)) } : null;
  }
  function flee() {
    const h = G.her, e = escape(id(h.x, h.y), id(G.x, G.y), h.runs); if (!e) return corner();
    h.runs = e.runs; h.path = e.path; h.k = 0; h.state = 'run'; h.gone = 0;
    // Flee sting: Cultivation's spirit-flee clip replaces the shriek when a spirit is named.
    if (SPIRIT) Sound.flee(); else Sound.shriek();
  }
  function corner() { G.her.state = 'cornered'; Sound.shriek(); say('It has nowhere left to run.', 3); }
  function updateHer(dt) {
    const h = G.her, dx = h.x - G.x, dy = h.y - G.y, d = Math.hypot(dx, dy);
    const ang = Math.abs(Math.atan2(Math.sin(Math.atan2(dy, dx) - G.yaw), Math.cos(Math.atan2(dy, dx) - G.yaw)));
    const vis = d < 9 && ang < .62 && sees(G.x, G.y, h.x, h.y); G.vis = vis;
    if (h.state === 'wait') {
      if (vis || (d < 1.5 && sees(G.x, G.y, h.x, h.y))) { if (!h.notice) Sound.gasp(); h.notice += dt; } else h.notice = Math.max(0, h.notice - dt * .5);
      if (h.notice > (G.seen ? .28 : .95)) {
        h.notice = 0;
        if (!G.seen) { G.seen = true; G.running = true; say('It’s seen you. Follow the amber trail before it fades.', 4); }
        h.runs > 0 ? flee() : corner();
      }
    } else if (h.state === 'run') {
      h.dash = Math.min(1, h.dash + dt * 5); let go = HER_SPEED * dt * Math.min(1, .12 + h.gone * 1.7); h.gone += dt;
      while (go > 0 && h.k < h.path.length) {
        const i = h.path[h.k], ex = cx(i) - h.x, ey = cy(i) - h.y, l = Math.hypot(ex, ey);
        if (l <= go) { h.x = cx(i); h.y = cy(i); go -= l; h.k++; G.trail[i] = 1; G.herCrumbs.push(i); } else { h.x += ex / l * go; h.y += ey / l * go; go = 0; }
      }
      if (h.k >= h.path.length) h.state = 'wait';
    } else if (h.state === 'cornered' && d < 1.05) return win();
    if (h.state !== 'run') h.dash = Math.max(0, h.dash - dt * 4);
    const k = dt / LEVELS[lvl].linger; for (let i = 0; i < G.trail.length; i++) if (G.trail[i]) G.trail[i] = Math.max(0, G.trail[i] - k);
  }

  // ---------- you ----------
  const keys = {}, stick = { x: 0, y: 0 };
  const hitsWall = (x, y) => walls[id(x - R, y - R)] || walls[id(x + R, y - R)] || walls[id(x - R, y + R)] || walls[id(x + R, y + R)];
  function updateMe(dt) {
    const K = (...a) => a.some(k => keys[k]) ? 1 : 0;
    G.yaw += (K('ArrowRight', 'KeyE') - K('ArrowLeft', 'KeyQ')) * 2.7 * dt;
    if (G.turn) { const s = Math.sign(G.turn) * Math.min(Math.abs(G.turn), dt * 9.5); G.yaw += s; G.turn -= s; }
    let f = K('KeyW', 'ArrowUp') - K('KeyS', 'ArrowDown') - stick.y, r = K('KeyD') - K('KeyA') + stick.x;
    const l = Math.hypot(f, r); if (l > 1) { f /= l; r /= l; }
    const c = Math.cos(G.yaw), s = Math.sin(G.yaw), e = 1 - Math.exp(-dt * 11);
    G.vx += ((c * f - s * r) * WALK - G.vx) * e; G.vy += ((s * f + c * r) * WALK - G.vy) * e;
    const ox = G.x, oy = G.y;
    if (!hitsWall(G.x + G.vx * dt, G.y)) G.x += G.vx * dt; else G.vx = 0;
    if (!hitsWall(G.x, G.y + G.vy * dt)) G.y += G.vy * dt; else G.vy = 0;
    // ease back to the middle of the tunnel so corners don't snag
    const i = id(G.x, G.y), sp = Math.hypot(G.x - ox, G.y - oy), pull = Math.min(1, sp * 1.1);
    if (walls[i - 1] && walls[i + 1]) G.x += (cx(i) - G.x) * pull; if (walls[i - W] && walls[i + W]) G.y += (cy(i) - G.y) * pull;
    G.walked += sp; G.bob += sp; if (G.bob > 1.05) { G.bob -= 1.05; Sound.step(); }
    const last = G.crumbs[G.crumbs.length - 1]; if (!last || Math.hypot(last[0] - G.x, last[1] - G.y) > .2) G.crumbs.push([G.x, G.y]);
    // reached the end of a wrong tunnel
    if (G.seen && deg[i] === 1 && G.dead !== i && G.her.state !== 'cornered' && Math.hypot(G.her.x - G.x, G.her.y - G.y) > 2.5) { G.dead = i; Sound.empty(); say('Nothing here. Turn back.', 2.2); }
    if (deg[i] >= 3) G.dead = -1;
  }
  const turnBack = () => { if (G.mode === 'play') G.turn += (G.turn < 0 ? -1 : 1) * Math.PI; };

  // ---------- the connection ----------
  function updateLink(dt) {
    if (G.running) G.left = Math.max(0, G.left - dt);
    const f = Math.max(0, 1 - G.left / 15); G.fade = .92 * Math.pow(f, 1.1);
    const s = Math.ceil(G.left); if (s !== G.lastTick) { G.lastTick = s; if (s === 15) { say('The connection is slipping.', 3); Sound.bowl(.2); } if (s === 6) { say('You’re losing it.', 3); Sound.bowl(.13); } }
    if (G.left <= 0) lose();
  }

  // ---------- endings ----------
  // Catch: the smoke goes out, silence, then the face you never saw. Lose: smoke-out, then the end.
  function win() { G.mode = 'won'; G.t0 = 0; G.slam = SPIRIT ? 0 : 1.0 + Math.random() * .8; G.scare = 0; G.spiritScare = 0; Sound.hush(); Sound.dead(); G.took = LIMIT - G.left; }
  function lose() { G.mode = 'lost'; G.t0 = 0; G.slam = 2.9 + Math.random() * .7; Sound.hush(); Sound.lost(); }
  function ending(dt) {
    const t0 = G.t0, t = G.t0 += dt, lost = G.mode === 'lost', crossed = x => t0 < x && t >= x;
    // Lose: keep the smoke-out, then end. The face scare only happens on a catch.
    if (lost) {
      if (t < G.slam) {
        G.fade = Math.min(1.35, G.fade + dt * .4); const o = Math.max(0, Math.min(1, (t - 1.0) / 1.3)); G.gone = o * o * (3 - 2 * o);
        if (crossed(1)) $('hud').hidden = true;
        return;
      }
      $('hud').hidden = true;
      G.gone = 1;
      if (crossed(G.slam)) {
        if (EMBED) report('lost');
        else showEnd(true);
      }
      return;
    }
    const catchScare = !!SPIRIT;
    // Catch: sudden full-face slam.
    if (!catchScare && t < G.slam) {
      G.her.on = Math.max(0, 1 - t * 4); G.dark = Math.min(1, t * 1.9); if (t > .6) G.gone = 1;
      if (crossed(.3)) $('hud').hidden = true;
      return;
    }
    if (G.scare < 1) {
      $('hud').hidden = true;
      if (catchScare) Sound.jolt(); else Sound.scare();
      G.fade = 0; G.dark = 1; G.scare = 1; G.spiritScare = catchScare ? 1 : 0;
    }
    const u = t - G.slam, held = 1.25;
    if (catchScare) {
      G.flash = u < .08 ? 1.15 : Math.max(0, 1.15 - (u - .08) * 8);
      G.shake = calm ? 0 : .09 * Math.exp(-u * 1.4) + (u < .35 ? .04 : 0);
      G.zoom = 1.08; G.jaw = 0; G.gone = u < held ? 0 : 1;
    } else {
      G.jaw = calm ? .6 : Math.min(1, u / .16); G.gone = u < held ? 0 : 1;
      G.zoom = calm ? 1.1 : 1 + (innerWidth > innerHeight ? .7 : .12) * (1 - Math.pow(1 - Math.min(1, u / .22), 3)) + u * .16;
      G.shake = calm ? 0 : .055 * Math.exp(-u * .9);
    }
    if (crossed(G.slam + held)) Sound.cut();
    if (crossed(G.slam + held + (catchScare ? .28 : .9))) {
      if (EMBED) { G.gone = 1; G.scare = 0; report('won'); }
      else showEnd(false);
    }
  }
  function showEnd(lost) {
    unlock(); const L = LEVELS[lvl], el = $('end'); el.className = 'screen' + (lost ? ' lost' : ''); el.hidden = false;
    $('eh').textContent = lost ? 'Contact lost' : 'Cornered';
    if (lost) { const d = flood(id(G.x, G.y)).d[id(G.her.x, G.her.y)]; $('ep').textContent = G.her.state === 'cornered' ? `You had ${quarry} trapped. The connection went a few steps too soon.` : d < 12 ? `${quarryShe} was just around the corner when the connection broke.` : `${quarryShe} was still deep in the tunnels when the connection broke.`; }
    else $('ep').textContent = `You caught ${quarry} in ${G.took.toFixed(1)} seconds, with ${G.left.toFixed(1)} left on the clock.`;
    if (!lost && !(best[lvl] <= G.took)) { best[lvl] = +G.took.toFixed(1); try { localStorage.lastFare = JSON.stringify(best); } catch { } }
    $('eb').textContent = best[lvl] ? `Your best in the ${L.name.toLowerCase()} maze: ${best[lvl].toFixed(1)} seconds.` : `Listen for ${SPIRIT ? quarry + "'s" : 'her'} humming: it comes from where ${SPIRIT ? quarry : 'she'} is hiding.`;
    drawPlan($('plan'), lvl, true);
  }

  // glowing plan of a maze, with both routes at the end of a hunt
  function drawPlan(cv, n, routes) {
    const m = MAZES[n], w = m[0].length, h = m.length, S = routes ? 900 : 220; cv.width = cv.height = S;
    const g = cv.getContext('2d'), k = S * .94 / Math.max(w - 1, h - 1), X = x => S / 2 + (x - (w - 1) / 2) * k, Y = y => S / 2 + (y - (h - 1) / 2) * k;
    const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && m[y][x] === '#';
    const near = (x, y) => { for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if (x + a >= 0 && y + b >= 0 && x + a < w && y + b < h && m[y + b][x + a] === '.') return true; return false; };
    g.lineCap = 'round'; g.strokeStyle = LEVELS[n].line; g.lineWidth = k * .42; g.shadowColor = LEVELS[n].line; g.shadowBlur = k * (routes ? .9 : .5);
    g.beginPath();
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (solid(x, y) && near(x, y)) { if (solid(x + 1, y) && near(x + 1, y) && !(x % 2 && y % 2) && y % 2 === 0) { g.moveTo(X(x), Y(y)); g.lineTo(X(x + 1), Y(y)); } if (solid(x, y + 1) && near(x, y + 1) && x % 2 === 0) { g.moveTo(X(x), Y(y)); g.lineTo(X(x), Y(y + 1)); } }
    g.stroke(); if (!routes) return;
    const line = (pts, c, lw, dash) => { if (!pts.length) return; g.beginPath(); pts.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](X(x - .5), Y(y - .5))); g.strokeStyle = c; g.lineWidth = lw; g.shadowColor = c; g.shadowBlur = 10; g.lineJoin = 'round'; g.setLineDash(dash); g.stroke(); g.setLineDash([]); };
    line(G.crumbs, '#d2ac3c', k * .30, []);
    line(G.herCrumbs.map(i => [cx(i), cy(i)]), '#ffffff', k * .22, [k * .05, k * .8]);
    for (const [x, y, c] of [[G.her.x, G.her.y, '#fff'], [G.x, G.y, '#d2ac3c']]) { g.fillStyle = c; g.shadowColor = c; g.shadowBlur = 22; g.beginPath(); g.arc(X(x - .5), Y(y - .5), k * .42, 0, 7); g.fill(); }
  }

  // ---------- screens ----------
  let sayT = 0;
  function say(s, d) { $('say').textContent = s; $('say').classList.add('on'); sayT = d; }
  function setClock() { const s = String(Math.ceil(G.left)).padStart(2, '0'), b = $('clock').children; if (b[0].textContent + b[1].textContent !== s) { b[0].textContent = s[0]; b[1].textContent = s[1]; } $('clock').style.opacity = 1 - G.fade * .55; $('clock').style.filter = G.fade > .05 ? `blur(${(G.fade * (1.3 + .7 * Math.sin(G.t * 1.9))).toFixed(1)}px)` : ''; }
  const touch = matchMedia('(pointer:coarse)').matches;
  $('how').textContent = touch ? 'Left thumb to move, right thumb to look, or tap Turn back to spin round. Best with headphones: you can hear where it is.'
    : 'W A S D to move, mouse to look, Space to turn back. Arrow keys work on their own too. Best with headphones: you can hear where it is.';
  if (!touch) $('back').textContent = 'Turn back (Space)';
  LEVELS.forEach((L, n) => {
    const b = document.createElement('button'); b.setAttribute('role', 'radio'); b.setAttribute('aria-label', L.name + ' maze');
    const c = document.createElement('canvas'), s = document.createElement('span'); b.append(c, s); b.onclick = () => choose(n); $('picks').append(b); drawPlan(c, n);
  });
  function choose(n) { loadMaze(n); [...$('picks').children].forEach((b, i) => { b.setAttribute('aria-checked', i === n); b.lastChild.textContent = best[i] ? best[i].toFixed(1) + ' s' : LEVELS[i].name; }); pose(); }
  // title picture: she waits at the end of a tunnel
  function pose() {
    place(); let b = null;
    for (const i of open) for (const [a, d] of DIRS) { let j = i, n = 0; while (!walls[j + a + d * W]) { j += a + d * W; n++; } if (deg[i] >= 2 && (!b || n > b[1])) b = [i, n, a, d]; }
    G.mode = 'title'; G.x = cx(b[0]) + .2 * b[2]; G.y = cy(b[0]) + .2 * b[3]; G.yaw = Math.atan2(b[3], b[2]); G.her.x = G.x + b[2] * 1.45; G.her.y = G.y + b[3] * 1.45; G.dark = 0;
  }
  function begin() {
    Sound.start(); $('title').hidden = $('end').hidden = $('pause').hidden = true; $('hud').hidden = false;
    loadMaze(lvl); place(); setClock(); lock(); document.activeElement && document.activeElement.blur();
    say('Something is humming.', 3);
  }
  function pause() { if (G.mode !== 'play' || G.paused) return; G.paused = true; for (const k in keys) keys[k] = 0; stick.x = stick.y = 0; $('pause').hidden = false; Sound.suspend(); unlock(); }
  function resume() { G.paused = false; $('pause').hidden = true; Sound.resume(); lock(); }
  $('start').onclick = begin; $('again').onclick = begin;
  $('next').onclick = () => { choose((lvl + 1) % 4); begin(); };
  $('resume').onclick = resume;
  $('quit').onclick = () => { G.paused = false; $('pause').hidden = $('hud').hidden = true; $('title').hidden = false; choose(lvl); if (EMBED) report('quit'); };
  $('mute').onclick = e => { e.currentTarget.textContent = Sound.toggle() ? 'Sound on' : 'Sound off'; e.currentTarget.blur(); };
  $('back').onclick = e => { turnBack(); e.currentTarget.blur(); };

  // ---------- controls ----------
  const cv = $('view'); let locked = false;
  function lock() { if (touch || !cv.requestPointerLock) return; try { const p = cv.requestPointerLock(); p && p.catch && p.catch(() => { }); } catch { } }
  function unlock() { if (document.pointerLockElement) document.exitPointerLock(); }
  document.addEventListener('pointerlockchange', () => { const now = document.pointerLockElement === cv; if (locked && !now) pause(); locked = now; });
  addEventListener('blur', pause); document.addEventListener('visibilitychange', () => document.hidden && pause());
  addEventListener('keydown', e => {
    if (G.mode !== 'play' || G.paused) return;
    if (e.code === 'Escape' || e.code === 'KeyP') return pause();
    if (e.code === 'KeyM' && !e.repeat) $('mute').click();
    if (e.code === 'Space' && !e.repeat) turnBack();
    if (/^(Arrow|Key[WASDQE]|Space)/.test(e.code)) { e.preventDefault(); keys[e.code] = 1; }
  });
  addEventListener('keyup', e => { keys[e.code] = 0; });
  const look = (dx, dy, k) => { if (G.mode !== 'play' || G.paused) return; G.yaw += dx * k; G.pitch = Math.max(-.45, Math.min(.45, G.pitch - dy * k * .8)); };
  addEventListener('mousemove', e => { if (locked) look(Math.max(-150, Math.min(150, e.movementX)), Math.max(-150, Math.min(150, e.movementY)), .0024); });
  const ptr = {};
  cv.addEventListener('pointerdown', e => {
    if (G.mode !== 'play' || G.paused) return;
    if (e.pointerType === 'mouse' && !locked) lock();
    const move = e.pointerType !== 'mouse' && e.clientX < innerWidth * .45 && !Object.values(ptr).some(p => p.move);
    ptr[e.pointerId] = { x: e.clientX, y: e.clientY, ox: e.clientX, oy: e.clientY, move }; try { cv.setPointerCapture(e.pointerId); } catch { }
    if (move) { const s = $('stick').style; s.display = 'block'; s.left = e.clientX + 'px'; s.top = e.clientY + 'px'; $('stick').firstChild.style.transform = ''; }
  });
  cv.addEventListener('pointermove', e => {
    const p = ptr[e.pointerId]; if (!p || locked) return;
    if (p.move) { let x = (e.clientX - p.ox) / 48, y = (e.clientY - p.oy) / 48; const l = Math.max(1, Math.hypot(x, y)); stick.x = x / l; stick.y = y / l; $('stick').firstChild.style.transform = `translate(${stick.x * 40}px,${stick.y * 40}px)`; }
    else look(e.clientX - p.x, e.clientY - p.y, e.pointerType === 'mouse' ? .005 : .0085);
    p.x = e.clientX; p.y = e.clientY;
  });
  const up = e => { const p = ptr[e.pointerId]; if (p && p.move) { stick.x = stick.y = 0; $('stick').style.display = 'none'; } delete ptr[e.pointerId]; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);

  // ---------- loop ----------
  function update(dt) {
    G.t += dt; G.rise = (G.rise || 0) + dt * (G.fade || 0) * (calm ? .3 : 1);
    if (G.mode === 'play') {
      G.dark = Math.max(0, G.dark - dt * .8); G.wait += dt; if (G.wait > 9) G.running = true;
      updateMe(dt); updateHer(dt); if (G.mode === 'play') updateLink(dt);
      if (sayT > 0 && (sayT -= dt) <= 0) $('say').classList.remove('on');
      G.pathLen = flood(id(G.x, G.y)).d[id(G.her.x, G.her.y)];
      Sound.update({ x: G.x, y: G.y, yaw: G.yaw, hx: G.her.x, hy: G.her.y, path: G.pathLen, voice: G.her.state === 'run' ? .1 : G.her.state === 'cornered' ? 0 : .75, fade: G.fade, left: G.left });
      setClock();
    } else if (G.mode === 'won' || G.mode === 'lost') { sayT = 0; $('say').classList.remove('on'); ending(dt); }
  }
  function draw() {
    const h = G.her, title = G.mode === 'title', wide = innerWidth > innerHeight && innerWidth > 700, afraid = h.state === 'cornered';
    const jerk = Math.pow(Math.max(0, Math.sin(G.t * 2.1) * Math.sin(G.t * 3.7)), 6) * .5;
    Render.draw({
      x: G.x, y: G.y, yaw: G.yaw, pitch: G.pitch, eye: .55 + (calm ? 0 : Math.sin(G.bob / 1.05 * Math.PI * 2) * .014), t: G.t, tint: LEVELS[lvl].tint,
      hx: h.x, hy: h.y, herOn: h.on, dash: h.dash, twitch: calm ? 0 : afraid ? Math.sin(G.t * 31) * .06 + jerk * .5 : h.notice ? -.32 * Math.min(1, h.notice * 6) : jerk,
      trail: G.trail, fade: G.fade, jit: calm ? 0 : 1, rise: G.rise || 0, gone: G.gone, scare: G.scare, zoom: G.zoom, jaw: G.jaw, shake: G.shake, dark: G.dark,
      spiritScare: G.spiritScare || 0, flash: G.flash || 0,
      shiftX: title && wide ? -.55 : 0, shiftY: title ? wide ? .12 : -.3 : 0
    });
  }
  let prev = 0;
  function frame(now) { requestAnimationFrame(frame); if (G.stop) return; const real = (now - prev) / 1000; prev = now; if (real < .25) Render.pace(real); if (!G.paused) update(Math.min(real, .05)); draw(); }
  Object.assign(G, { update, draw, begin, choose, flood, id, cx, cy, pathTo, keys, turnBack });
  if (!Render) { $('start').textContent = 'This browser can’t draw the tunnels (WebGL 2 is off)'; return; }
  choose(0);
  if (SPIRIT && $('herKey')) $('herKey').textContent = SPIRIT.name;
  if (Q.get('mute') === '1') Sound.setMuted(true);
  Render.ready.then(() => {
    $('start').disabled = false; $('start').textContent = 'Enter the tunnels'; requestAnimationFrame(frame);
    // Cultivation drops straight into the mapped maze. Higher tier uses his harder existing level.
    if (EMBED) {
      const tier = SPIRIT?.tier || 'epic';
      choose(tier === 'mythic' ? 3 : tier === 'legendary' ? 2 : 0);
      begin();
    }
  }).catch(() => { $('start').textContent = 'The pictures didn’t load. Reload the page.'; });
})();
