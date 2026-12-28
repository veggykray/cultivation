// Every sound is synthesised here with Web Audio; there are no recordings.
// Cultivation replaces the synthesised hunt music with spirit-chase.mp3, and the flee/catch jolt with spirit-flee.mp3.
const Sound = (() => {
  let A, out, noise, choir, breath, rev0, world, scream, herIn, herPan, herLow, herGain, wind, nextNote = 0, noteI = 0, nextBeat = 0, on = true;
  let chaseTrack = null, fleeClip = null, musicOn = true;
  const Q = new URLSearchParams(location.search);
  const CULT = Q.get('from') === 'cultivation' || !!Q.get('id');
  const MUSIC_SRC = '../../assets/audio/spirit-chase.mp3';
  const FLEE_SRC = '../../assets/audio/spirit-flee.mp3';
  function musicMuted() {
    if (!on) return true;
    if (Q.get('mute') === '1') return true;
    try { if (CULT && JSON.parse(localStorage.getItem('cv:musicMuted') || 'false') === true) return true; } catch { }
    return false;
  }
  function sfxMuted() {
    if (!on) return true;
    if (Q.get('sfx') === '1') return true;
    try { if (CULT && JSON.parse(localStorage.getItem('cv:sfxMuted') || 'false') === true) return true; } catch { }
    return false;
  }
  function playClip(src, { loop = false, volume = 1, music = false } = {}) {
    if (music ? musicMuted() : sfxMuted()) return null;
    const a = new Audio(src);
    a.loop = loop; a.volume = Math.max(0, Math.min(1, volume));
    a.play().catch(() => { });
    return a;
  }
  const env = (g, t, a, peak, d) => { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); };
  const G = (v, to) => { const g = A.createGain(); g.gain.value = v; g.connect(to || out); return g; };
  const osc = (type, f, t, d, to) => { const o = A.createOscillator(); o.type = type; o.frequency.value = f; o.connect(to); o.start(t); o.stop(t + d); return o; };
  const hiss = (t, d, to, rate = 1) => { const s = A.createBufferSource(); s.buffer = noise; s.loop = true; s.playbackRate.value = rate; s.connect(to); s.start(t, Math.random() * 2); s.stop(t + d); return s; };
  const filt = (type, f, q, to) => { const b = A.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
  // a slow tune, hummed off-key: [semitones from A3, beats]
  const TUNE = [[0, 2], [3, 1], [7, 2], [8, 1], [7, 2], [3, 1], [2, 3], [0, 2], [2, 1], [3, 2], [-2, 1], [0, 3], [null, 3]];

  function start() {
    if (A) { A.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    A = new C();
    const comp = A.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 8; comp.connect(A.destination);
    out = A.createGain(); out.gain.value = on ? .8 : 0; out.connect(comp);
    // everything from the other side passes through this, and it closes as the connection fades
    world = filt('lowpass', 18000, .4, out);
    noise = A.createBuffer(1, A.sampleRate * 3, A.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // echo that stands in for the length of the tunnels
    const imp = A.createBuffer(2, A.sampleRate * 3.2, A.sampleRate);
    for (let c = 0; c < 2; c++) { const b = imp.getChannelData(c); let l = 0; for (let i = 0; i < b.length; i++) { l += (Math.random() * 2 - 1 - l) * .35; b[i] = l * Math.pow(1 - i / b.length, 2.6); } }
    const rev = rev0 = A.createConvolver(); rev.buffer = imp; const rg = A.createGain(); rg.gain.value = .55; rev.connect(rg); rg.connect(world);
    // drone and wind — Cultivation swaps the synthesised hunt music for Steve's chase track.
    const t = A.currentTime;
    if (!CULT) {
      const dg = G(.09, world), lp = filt('lowpass', 190, 1, dg);
      for (const f of [41.2, 41.7, 61.9, 82.9]) { const o = A.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.connect(lp); o.start(); }
    } else if (!chaseTrack) {
      chaseTrack = playClip(MUSIC_SRC, { loop: true, volume: 1, music: true });
    }
    wind = G(.05, world); const wb = filt('bandpass', 420, 2.2, wind); const ws = A.createBufferSource(); ws.buffer = noise; ws.loop = true; ws.connect(wb); ws.start();
    const lfo = A.createOscillator(), lg = A.createGain(); lfo.frequency.value = .07; lg.gain.value = 210; lfo.connect(lg); lg.connect(wb.frequency); lfo.start();
    // a far-off choir and breath that rise as the spirit world draws away
    choir = G(0); choir.connect(rev);
    for (const [q, g] of [[640, .55], [1080, .30], [2500, .08]]) {
      const b = filt('bandpass', q, 7, G(g, choir));
      for (const hz of [220, 261.6, 329.6, 440, 493.9]) for (const d of [-1, 1]) { const o = A.createOscillator(), v = A.createOscillator(), vg = A.createGain(); o.type = 'sawtooth'; o.frequency.value = hz * (1 + d * .004); v.frequency.value = 3.6 + Math.random() * 1.6; vg.gain.value = hz * .007; v.connect(vg); vg.connect(o.frequency); o.connect(b); o.start(); v.start(); }
    }
    breath = G(0); breath.connect(rev); const bb = filt('bandpass', 700, 1.1, breath), bs = A.createBufferSource(), bl = A.createOscillator(), blg = A.createGain(); bs.buffer = noise; bs.loop = true; bs.connect(bb); bs.start(); bl.frequency.value = .3; blg.gain.value = 380; bl.connect(blg); blg.connect(bb.frequency); bl.start();
    // her voice comes from where she is
    herPan = A.createPanner(); herPan.panningModel = 'HRTF'; herPan.distanceModel = 'linear'; herPan.rolloffFactor = 0; herPan.connect(world); herPan.connect(rev);
    herLow = filt('lowpass', 900, .5, herPan); herGain = A.createGain(); herGain.gain.value = 0; herGain.connect(herLow); herIn = herGain;
    nextNote = t + .5; Sound.rev = rev;
  }
  const S = {
    start,
    suspend() { A && A.suspend(); }, resume() { A && A.resume(); },
    toggle() {
      on = !on;
      if (A) out.gain.setTargetAtTime(on ? .8 : 0, A.currentTime, .05);
      if (chaseTrack) { chaseTrack.muted = !on; if (on && chaseTrack.paused) chaseTrack.play().catch(() => { }); }
      return on;
    },
    setMuted(muted) { on = !muted; if (A) out.gain.setTargetAtTime(on ? .8 : 0, A.currentTime, .05); if (chaseTrack) chaseTrack.muted = !on; return on; },
    // called every frame while hunting
    update(p) {
      if (!A) return; const t = A.currentTime;
      const dx = p.hx - p.x, dy = p.hy - p.y, l = Math.hypot(dx, dy) || 1, c = Math.cos(p.yaw), s = Math.sin(p.yaw);
      const f = (dx * c + dy * s) / l, r = (-dx * s + dy * c) / l;
      const set = (a, v) => a && a.setTargetAtTime(v, t, .04);
      if (herPan.positionX) { set(herPan.positionX, r * 2); set(herPan.positionZ, -f * 2); } else herPan.setPosition(r * 2, 0, -f * 2);
      herGain.gain.setTargetAtTime(p.voice * (1 - .65 * p.fade) / (1 + p.path * .10), t, .25);
      herLow.frequency.setTargetAtTime(420 + 3600 * Math.exp(-p.path * .16), t, .15);
      wind.gain.setTargetAtTime(.05, t, .3); S.fade(p.fade);
      if (!CULT && t > nextNote - .1) {
        const n = TUNE[noteI++ % TUNE.length], d = n[1] * .52, at = Math.max(t, nextNote);
        if (n[0] !== null) {
          const hz = 220 * Math.pow(2, (n[0] + (Math.random() - .5) * .35) / 12), g = A.createGain(); g.connect(herIn);
          g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(.5, at + .14); g.gain.setTargetAtTime(0, at + d * .8, .12);
          const v = A.createOscillator(), vg = A.createGain(); v.frequency.value = 5.2; vg.gain.value = hz * .017; v.connect(vg); v.start(at); v.stop(at + d + .7);
          for (const [k, a] of [[1, 1], [2, .28], [3, .10]]) { const og = G(a, g), o = osc('triangle', hz * k, at, d + .7, og); vg.connect(o.frequency); }
          hiss(at, d, filt('bandpass', hz * 5, 3, G(.10, g)));
        }
        nextNote = at + d;
      }
      const gap = p.left > 30 ? 1.05 : .38 + .67 * p.left / 30;
      if (p.left && t > nextBeat) { nextBeat = t + gap; for (const [o, v] of [[0, .55], [.17, .35]]) { const g = G(0); env(g, t + o, .012, v * (.35 + .65 * (1 - p.left / 60)), .16); const k = osc('sine', 62, t + o, .3, g); k.frequency.exponentialRampToValueAtTime(34, t + o + .18); } }
    },
    step() { if (!A) return; const t = A.currentTime, g = G(0); env(g, t, .006, .10, .10); hiss(t, .2, filt('lowpass', 340 + Math.random() * 160, 1, g)); },
    gasp() { if (!A) return; const t = A.currentTime, g = G(0, herPan); env(g, t, .3, .5, .08); const b = filt('bandpass', 900, 2, g); b.frequency.exponentialRampToValueAtTime(2300, t + .35); hiss(t, .5, b); },
    // Spirit bolts: Steve's flee sting, at full volume unless mute says otherwise.
    flee() {
      if (sfxMuted()) return;
      try { fleeClip && fleeClip.pause(); } catch { }
      fleeClip = playClip(FLEE_SRC, { volume: 1 });
    },
    shriek() {
      if (!A) return; const t = A.currentTime, g = G(0, herPan); env(g, t, .03, .75, 1.1);
      for (const [f, q] of [[1250, 5], [2700, 7]]) { const b = filt('bandpass', f, q, g); for (const m of [1, 1.012, 1.49]) { const o = osc('sawtooth', 640 * m, t, 1.3, b); o.frequency.exponentialRampToValueAtTime(1180 * m, t + .14); o.frequency.exponentialRampToValueAtTime(380 * m, t + 1.2); } hiss(t, 1.2, b); }
      const w = G(0, herPan); env(w, t + .15, .15, .5, .7); const wb = filt('bandpass', 300, 1.5, w); wb.frequency.exponentialRampToValueAtTime(1800, t + .5); wb.frequency.exponentialRampToValueAtTime(200, t + 1.1); hiss(t + .1, 1.2, wb);
    },
    empty() { if (!A) return; const t = A.currentTime, g = G(0); g.connect(Sound.rev); env(g, t, .7, .13, 1.4); hiss(t, 2.4, filt('bandpass', 520, 5, g)); },
    fade(f) {
      if (!A) return; const t = A.currentTime;
      world.frequency.setTargetAtTime(18000 * Math.pow(.022, f), t, .2);
      choir.gain.setTargetAtTime(.055 * f, t, .4);
      breath.gain.setTargetAtTime(f * (.05 + .045 * Math.sin(t * 1.9)), t, .15); // in time with the picture's slow breath
    },
    // a singing bowl, struck once
    bowl(v = .2) { if (!A) return; const t = A.currentTime; for (const [m, a, d] of [[1, 1, 5], [1.006, .8, 5], [2.71, .45, 3.2], [2.722, .3, 3.2], [5.15, .14, 1.6]]) { const g = G(0); g.connect(rev0); env(g, t, .02, v * a, d); osc('sine', 174.6 * m, t, d + .2, g); } },
    // the last of it lifts away on one long breath out
    lost() { if (!A) return; const t = A.currentTime; choir.gain.setTargetAtTime(.10, t, .25); choir.gain.setTargetAtTime(0, t + 1.1, .28); breath.gain.setTargetAtTime(.16, t, .3); breath.gain.setTargetAtTime(0, t + 1.2, .3); world.frequency.setTargetAtTime(90, t + .3, .5); },
    hush() { if (A) herGain.gain.setTargetAtTime(0, A.currentTime, .05); },
// everything drops away, so the scare lands in silence
    dead() { if (A) { world.frequency.setTargetAtTime(60, A.currentTime, .12); choir.gain.setTargetAtTime(0, A.currentTime, .06); breath.gain.setTargetAtTime(0, A.currentTime, .06); } },
    // Catch jump-scare jolt: the flee sting at full volume, never louder than mute allows.
    jolt() {
      if (sfxMuted()) return;
      try { fleeClip && fleeClip.pause(); } catch { }
      fleeClip = playClip(FLEE_SRC, { volume: 1 });
    },
    scare() {
      if (!A) return; const t = A.currentTime; scream = G(1);
      const g = G(0, scream); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1.3, t + .006); g.gain.setValueAtTime(1.3, t + 1.0); g.gain.linearRampToValueAtTime(.7, t + 2);
      const sh = A.createWaveShaper(), cu = new Float32Array(257); for (let i = 0; i < 257; i++) cu[i] = Math.tanh((i / 128 - 1) * 5); sh.curve = cu; sh.connect(g);
      // a torn human scream: rough voice through open-mouth resonances
      const v = G(.9, sh), forms = [[950, 5], [1500, 6], [3100, 8]].map(([f, q]) => { const b = filt('bandpass', f, q, v); b.frequency.linearRampToValueAtTime(f * 1.18, t + .25); return b; });
      for (const m of [1, 1.017, .5, 1.43]) { const o = A.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(520 * m, t); o.frequency.exponentialRampToValueAtTime(1050 * m, t + .13); o.frequency.linearRampToValueAtTime(900 * m, t + 1.4);
        const r = A.createOscillator(), rg = A.createGain(); r.type = 'square'; r.frequency.value = 37 + 9 * m; rg.gain.value = 95 * m; r.connect(rg); rg.connect(o.frequency); forms.forEach(b => o.connect(b)); o.start(t); r.start(t); o.stop(t + 2); r.stop(t + 2); }
      forms.forEach(b => hiss(t, 2, b));
      // string stab and a hit in the chest
      for (const f of [1244, 1318, 1397, 1480, 1865]) osc('sawtooth', f, t, 1.4, G(.05, sh));
      const b = G(0, scream); b.gain.setValueAtTime(1.2, t); b.gain.exponentialRampToValueAtTime(.001, t + 1.1); const o = osc('sine', 120, t, 1.2, b); o.frequency.exponentialRampToValueAtTime(30, t + .5);
      const c = G(0, scream); c.gain.setValueAtTime(1, t); c.gain.exponentialRampToValueAtTime(.001, t + .12); hiss(t, .15, c);
    },
    cut() { if (A && scream) scream.gain.setTargetAtTime(0, A.currentTime, .012); try { fleeClip && fleeClip.pause(); } catch { } },
    hushTrack() { try { chaseTrack && chaseTrack.pause(); } catch { } }
  };
  return S;
})();
