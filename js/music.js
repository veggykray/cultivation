// Background wireless for the hall and the Parish Board.
// Tracks stay off the service-worker install cache so the first load stays light.

export const MUSIC_MUTE_KEY = 'cv:musicMuted';
export const MUSIC_VOLUME = 0.4;
export const MUSIC_CROSSFADE_MS = 500;
export const MUSIC_TRACKS = {
  main: 'assets/audio/main-theme.mp3',
  parish: 'assets/audio/parish-minigame.mp3',
};

export function trackIdForScene(scene) {
  return scene === 'parish' ? 'parish' : 'main';
}

// Setup and the coin toss stay on the hall theme. Only the 3×3 board uses the mini-game loop.
export function sceneForParishPhase(phase) {
  return phase === 'play' || phase === 'done' ? 'parish' : 'main';
}

export function trackSrcForScene(scene) {
  return MUSIC_TRACKS[trackIdForScene(scene)];
}

export function readMuted(storage = globalThis.localStorage) {
  try {
    const raw = storage?.getItem?.(MUSIC_MUTE_KEY);
    if (raw == null) return false;
    if (raw === '1' || raw === 'true') return true;
    if (raw === '0' || raw === 'false') return false;
    return JSON.parse(raw) === true;
  } catch {
    return false;
  }
}

export function writeMuted(muted, storage = globalThis.localStorage) {
  try { storage?.setItem?.(MUSIC_MUTE_KEY, JSON.stringify(!!muted)); } catch {}
  return !!muted;
}

export function musicToggleLabel(muted) {
  return muted ? 'Music off' : 'Music on';
}

export function musicToggleHTML() {
  const muted = player ? player.muted : readMuted();
  const label = musicToggleLabel(muted);
  return `<button type="button" class="music-btn${muted ? ' off' : ''}" data-music-toggle="1" aria-pressed="${muted ? 'false' : 'true'}" aria-label="${label}">${muted ? 'Muted' : 'Music'}</button>`;
}

function clamp01(n) {
  return Math.max(0, Math.min(1, n));
}

function safePlay(audio) {
  if (!audio || typeof audio.play !== 'function') return Promise.resolve(false);
  try {
    const result = audio.play();
    if (result && typeof result.then === 'function') {
      return result.then(() => true).catch(() => false);
    }
    return Promise.resolve(true);
  } catch {
    return Promise.resolve(false);
  }
}

function makeAudio(AudioCtor, src) {
  const audio = new AudioCtor(src);
  audio.loop = true;
  audio.preload = 'auto';
  audio.volume = 0;
  try { audio.setAttribute?.('playsinline', ''); } catch {}
  return audio;
}

export function createMusicPlayer(options = {}) {
  const AudioCtor = options.Audio || globalThis.Audio;
  const storage = options.storage || globalThis.localStorage;
  const doc = options.document || globalThis.document;
  const win = options.window || globalThis.window || globalThis;
  const volume = options.volume ?? MUSIC_VOLUME;
  const fadeMs = options.fadeMs ?? MUSIC_CROSSFADE_MS;
  const now = options.now || (() => (typeof performance !== 'undefined' ? performance.now() : Date.now()));
  const raf = options.raf || (fn => (typeof requestAnimationFrame === 'function' ? requestAnimationFrame(fn) : setTimeout(() => fn(now()), 16)));
  const caf = options.caf || (id => (typeof cancelAnimationFrame === 'function' ? cancelAnimationFrame(id) : clearTimeout(id)));

  const tracks = {};
  let scene = 'main';
  let muted = readMuted(storage);
  let unlocked = false;
  let hiddenPaused = false;
  let fadeToken = 0;
  let fadeHandle = 0;
  let bound = false;

  function ensure(id) {
    if (!tracks[id] && AudioCtor) tracks[id] = makeAudio(AudioCtor, MUSIC_TRACKS[id]);
    return tracks[id];
  }

  function currentId() {
    return trackIdForScene(scene);
  }

  function pauseAll() {
    for (const audio of Object.values(tracks)) {
      try { audio.pause(); } catch {}
    }
  }

  function stopFade() {
    fadeToken += 1;
    if (fadeHandle) {
      try { caf(fadeHandle); } catch {}
      fadeHandle = 0;
    }
  }

  function fadePair(outgoing, incoming, done) {
    stopFade();
    const token = fadeToken;
    if (!fadeMs || fadeMs <= 0) {
      if (outgoing) outgoing.volume = 0;
      if (incoming) incoming.volume = muted ? 0 : volume;
      done?.();
      return;
    }
    const start = now();
    const outFrom = outgoing ? outgoing.volume : 0;
    const inFrom = incoming ? incoming.volume : 0;
    const inTo = muted ? 0 : volume;
    const step = tNow => {
      if (token !== fadeToken) return;
      const t = clamp01((tNow - start) / fadeMs);
      if (outgoing) outgoing.volume = outFrom * (1 - t);
      if (incoming) incoming.volume = inFrom + (inTo - inFrom) * t;
      if (t < 1) fadeHandle = raf(step);
      else {
        fadeHandle = 0;
        done?.();
      }
    };
    fadeHandle = raf(step);
  }

  async function playCurrent({ fadeFrom = null } = {}) {
    if (!unlocked || muted || hiddenPaused || doc?.hidden) return false;
    const incoming = ensure(currentId());
    if (!incoming) return false;
    incoming.loop = true;
    const outgoing = fadeFrom && fadeFrom !== incoming ? fadeFrom : null;
    if (!outgoing) incoming.volume = volume;
    else incoming.volume = 0;
    const ok = await safePlay(incoming);
    if (!ok) return false;
    if (!unlocked || muted || hiddenPaused || doc?.hidden) {
      try { incoming.pause(); } catch {}
      incoming.volume = 0;
      return false;
    }
    if (outgoing && !outgoing.paused) {
      fadePair(outgoing, incoming, () => {
        try { outgoing.pause(); } catch {}
        outgoing.volume = 0;
      });
    } else {
      incoming.volume = volume;
    }
    return true;
  }

  function syncButtons(root = doc) {
    if (!root?.querySelectorAll) return;
    const label = musicToggleLabel(muted);
    for (const btn of root.querySelectorAll('[data-music-toggle]')) {
      btn.setAttribute('aria-pressed', muted ? 'false' : 'true');
      btn.setAttribute('aria-label', label);
      btn.classList.toggle('off', muted);
      btn.textContent = muted ? 'Muted' : 'Music';
    }
  }

  async function unlock() {
    unlocked = true;
    hiddenPaused = !!doc?.hidden;
    if (!muted && !hiddenPaused) await playCurrent();
    syncButtons();
    return unlocked;
  }

  function setScene(next) {
    const prevId = currentId();
    scene = next === 'parish' ? 'parish' : 'main';
    const nextId = currentId();
    if (prevId === nextId) {
      syncButtons();
      return nextId;
    }
    const outgoing = tracks[prevId] || null;
    if (unlocked && !muted && !hiddenPaused && !doc?.hidden) {
      playCurrent({ fadeFrom: outgoing });
    } else if (outgoing) {
      try { outgoing.pause(); } catch {}
      outgoing.volume = 0;
    }
    syncButtons();
    return nextId;
  }

  function setMuted(next) {
    muted = writeMuted(!!next, storage);
    if (muted) {
      stopFade();
      pauseAll();
      for (const audio of Object.values(tracks)) audio.volume = 0;
    } else if (unlocked && !hiddenPaused && !doc?.hidden) {
      playCurrent();
    }
    syncButtons();
    return muted;
  }

  function toggleMute() {
    return setMuted(!muted);
  }

  function onVisibility() {
    if (doc?.hidden) {
      hiddenPaused = true;
      stopFade();
      pauseAll();
    } else {
      hiddenPaused = false;
      if (unlocked && !muted) playCurrent();
    }
  }

  function onGesture(event) {
    if (event?.type === 'keydown' && (event.metaKey || event.ctrlKey || event.altKey)) return;
    unlock();
  }

  function onToggleClick(event) {
    const btn = event.target?.closest?.('[data-music-toggle]');
    if (!btn) return;
    unlock();
    toggleMute();
  }

  function bind() {
    if (bound || !doc?.addEventListener) return;
    bound = true;
    const gestureTarget = win?.addEventListener ? win : doc;
    gestureTarget.addEventListener('pointerdown', onGesture, { passive: true });
    gestureTarget.addEventListener('keydown', onGesture);
    gestureTarget.addEventListener('touchstart', onGesture, { passive: true });
    doc.addEventListener('click', onToggleClick);
    doc.addEventListener('visibilitychange', onVisibility);
    syncButtons();
  }

  function getState() {
    const id = currentId();
    const audio = tracks[id];
    return {
      scene,
      track: id,
      src: MUSIC_TRACKS[id],
      muted,
      unlocked,
      hiddenPaused,
      volume,
      playing: !!(audio && !audio.paused),
      loop: audio ? !!audio.loop : true,
    };
  }

  return {
    bind,
    unlock,
    setScene,
    setMuted,
    toggleMute,
    syncButtons,
    getState,
    get muted() { return muted; },
    get scene() { return scene; },
    get unlocked() { return unlocked; },
  };
}

let player = null;

export function initMusic(options) {
  if (!player) player = createMusicPlayer(options);
  player.bind();
  player.syncButtons();
  if (typeof window !== 'undefined') window.__cultivationMusic = () => player.getState();
  return player;
}

export function setMusicScene(scene) {
  return (player || initMusic()).setScene(scene);
}

export function toggleMusic() {
  return (player || initMusic()).toggleMute();
}

export function isMusicMuted() {
  return player ? player.muted : readMuted();
}

export function syncMusicToggles(root) {
  (player || initMusic()).syncButtons(root);
}

export function getMusicState() {
  return player ? player.getState() : {
    scene: 'main',
    track: 'main',
    src: MUSIC_TRACKS.main,
    muted: readMuted(),
    unlocked: false,
    hiddenPaused: false,
    volume: MUSIC_VOLUME,
    playing: false,
    loop: true,
  };
}
