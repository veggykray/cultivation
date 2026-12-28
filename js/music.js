// Background wireless for the hall and the Parish Board.
// Tracks stay off the service-worker install cache so the first load stays light.

export const MUSIC_MUTE_KEY = 'cv:musicMuted';
export const MUSIC_VOLUME_KEY = 'cv:musicVolume';
export const MUSIC_VOLUME = 0.4;
export const MUSIC_FADE_OUT_MS = 1200;
export const MUSIC_FADE_IN_MS = 2500;
export const MUSIC_START_FADE_MS = 1500;
export const MUSIC_CROSSFADE_MS = MUSIC_FADE_IN_MS;
export const MUSIC_TRACKS = {
  main: 'assets/audio/main-theme.mp3',
  // The Back-Game. Query string busts HTTP caches of the previous Parish Board MP3.
  parish: 'assets/audio/parish-minigame.mp3?v=2',
  chase: 'assets/audio/spirit-chase.mp3',
};

export function trackIdForScene(scene) {
  if (scene === 'parish') return 'parish';
  if (scene === 'chase') return 'chase';
  return 'main';
}

// Setup and the coin toss stay on the hall theme. Only the 3×3 board uses The Back-Game loop.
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

export function readVolume(storage = globalThis.localStorage) {
  try {
    const raw = storage?.getItem?.(MUSIC_VOLUME_KEY);
    if (raw == null) return MUSIC_VOLUME;
    const n = typeof raw === 'number' ? raw : Number(JSON.parse(raw));
    if (!Number.isFinite(n)) return MUSIC_VOLUME;
    return Math.max(0, Math.min(1, n));
  } catch {
    return MUSIC_VOLUME;
  }
}

export function writeVolume(level, storage = globalThis.localStorage) {
  const next = Math.max(0, Math.min(1, Number(level)));
  const value = Number.isFinite(next) ? next : MUSIC_VOLUME;
  try { storage?.setItem?.(MUSIC_VOLUME_KEY, JSON.stringify(value)); } catch {}
  return value;
}

export function musicToggleHTML() {
  const muted = player ? player.muted : readMuted();
  const label = musicToggleLabel(muted);
  return `<button type="button" class="music-btn${muted ? ' off' : ''}" data-music-toggle="1" aria-pressed="${muted ? 'false' : 'true'}" aria-label="${label}">${muted ? 'Muted' : 'Music'}</button>`;
}

function clamp01(n) {
  return Math.max(0, Math.min(1, n));
}

// Sine ease-in: the new song stays quiet at first, then swells in.
export function musicFadeInGain(t) {
  return 1 - Math.cos(clamp01(t) * Math.PI / 2);
}

// Equal-power / sine ease-out: the old song holds, then tails off.
export function musicFadeOutGain(t) {
  return Math.cos(clamp01(t) * Math.PI / 2);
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

function waitUntilPlaying(audio) {
  return safePlay(audio).then(ok => {
    if (!ok) return false;
    if (!audio.paused) return true;
    if (typeof audio.addEventListener !== 'function') return true;
    return new Promise(resolve => {
      let settled = false;
      const finish = playing => {
        if (settled) return;
        settled = true;
        try { audio.removeEventListener('playing', onPlaying); } catch {}
        resolve(playing);
      };
      const onPlaying = () => finish(true);
      audio.addEventListener('playing', onPlaying);
      if (!audio.paused) finish(true);
    });
  });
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
  let volume = options.volume ?? readVolume(storage);
  const fadeOverride = options.fadeMs;
  const fadeOutMs = options.fadeOutMs ?? (fadeOverride != null ? fadeOverride : MUSIC_FADE_OUT_MS);
  const fadeInMs = options.fadeInMs ?? (fadeOverride != null ? fadeOverride : MUSIC_FADE_IN_MS);
  const startFadeMs = options.startFadeMs ?? (fadeOverride != null ? fadeOverride : MUSIC_START_FADE_MS);
  const now = options.now || (() => (typeof performance !== 'undefined' ? performance.now() : Date.now()));
  const raf = options.raf || (fn => (typeof requestAnimationFrame === 'function' ? requestAnimationFrame(fn) : setTimeout(() => fn(now()), 16)));
  const caf = options.caf || (id => (typeof cancelAnimationFrame === 'function' ? cancelAnimationFrame(id) : clearTimeout(id)));

  const tracks = {};
  let scene = 'main';
  let muted = readMuted(storage);
  let unlocked = false;
  let hiddenPaused = false;
  let held = false;
  let fadeToken = 0;
  let fadeHandle = 0;
  let playToken = 0;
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

  function pauseTrack(audio) {
    if (!audio) return;
    try { audio.pause(); } catch {}
    audio.volume = 0;
  }

  function fadeTracks(outgoing, incoming, outMs, inMs, done) {
    stopFade();
    const token = fadeToken;
    const target = muted ? 0 : volume;
    const instant = (!outMs || outMs <= 0) && (!inMs || inMs <= 0);
    if (instant) {
      if (outgoing && outgoing !== incoming) pauseTrack(outgoing);
      if (incoming) incoming.volume = target;
      done?.();
      return;
    }
    const start = now();
    const outFrom = outgoing ? outgoing.volume : 0;
    const inFrom = incoming ? incoming.volume : 0;
    const step = tNow => {
      if (token !== fadeToken) return;
      const elapsed = Math.max(0, tNow - start);
      const outDone = !outgoing || outgoing === incoming || !outMs || outMs <= 0 || elapsed >= outMs;
      const inDone = !incoming || !inMs || inMs <= 0 || elapsed >= inMs;
      if (outgoing && outgoing !== incoming) {
        if (!outMs || outMs <= 0 || outDone) pauseTrack(outgoing);
        else outgoing.volume = outFrom * musicFadeOutGain(elapsed / outMs);
      }
      if (incoming) {
        if (!inMs || inMs <= 0 || inDone) incoming.volume = target;
        else incoming.volume = inFrom + (target - inFrom) * musicFadeInGain(elapsed / inMs);
      }
      if (!inDone) {
        fadeHandle = raf(step);
        return;
      }
      fadeHandle = 0;
      if (outgoing && outgoing !== incoming) pauseTrack(outgoing);
      if (incoming) incoming.volume = target;
      done?.();
    };
    step(start);
  }

  async function playCurrent({ fadeFrom = null } = {}) {
    if (!unlocked || muted || hiddenPaused || held || doc?.hidden) return false;
    const incoming = ensure(currentId());
    if (!incoming) return false;
    incoming.loop = true;
    const outgoing = fadeFrom && fadeFrom !== incoming ? fadeFrom : null;
    const target = muted ? 0 : volume;
    // Gesture handlers call unlock often. Leave a healthy in-flight fade alone.
    if (!outgoing && !incoming.paused) {
      if (fadeHandle) return true;
      if (incoming.volume >= target - 1e-6) return true;
    }
    const token = ++playToken;
    stopFade();
    const alreadyPlaying = !incoming.paused;
    if (!alreadyPlaying) incoming.volume = 0;
    const ok = await waitUntilPlaying(incoming);
    if (token !== playToken) {
      if (tracks[currentId()] !== incoming) pauseTrack(incoming);
      return false;
    }
    if (!ok) return false;
    if (!unlocked || muted || hiddenPaused || held || doc?.hidden) {
      pauseTrack(incoming);
      return false;
    }
    const liveOutgoing = outgoing && !outgoing.paused ? outgoing : null;
    for (const audio of Object.values(tracks)) {
      if (audio !== incoming && audio !== liveOutgoing && !audio.paused) pauseTrack(audio);
    }
    if (liveOutgoing) {
      fadeTracks(liveOutgoing, incoming, fadeOutMs, fadeInMs, () => pauseTrack(liveOutgoing));
    } else if (incoming.volume < target - 1e-6) {
      fadeTracks(null, incoming, 0, startFadeMs);
    } else {
      incoming.volume = target;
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
    scene = next === 'parish' || next === 'chase' ? next : 'main';
    const nextId = currentId();
    if (prevId === nextId) {
      syncButtons();
      return nextId;
    }
    const outgoing = tracks[prevId] || null;
    if (unlocked && !muted && !hiddenPaused && !doc?.hidden) {
      playCurrent({ fadeFrom: outgoing });
    } else if (outgoing) {
      stopFade();
      pauseTrack(outgoing);
    }
    syncButtons();
    return nextId;
  }

  function setVolume(next) {
    volume = writeVolume(next, storage);
    if (!muted) {
      const audio = tracks[currentId()];
      if (audio && !audio.paused && !fadeHandle) audio.volume = volume;
    }
    return volume;
  }

  function setMuted(next) {
    muted = writeMuted(!!next, storage);
    if (muted) {
      playToken += 1;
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
      playToken += 1;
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
      currentVolume: audio ? audio.volume : 0,
      playing: !!(audio && !audio.paused),
      loop: audio ? !!audio.loop : true,
    };
  }

  return {
    bind,
    unlock,
    setScene,
    hold() { held = true; pauseAll(); },
    release() { held = false; if (unlocked && !muted && !hiddenPaused && !doc?.hidden) playCurrent(); },
    setMuted,
    setVolume,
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

export function holdMusic() {
  return (player || initMusic()).hold();
}

export function releaseMusic() {
  return (player || initMusic()).release();
}

export function unlockMusic() {
  return (player || initMusic()).unlock();
}

export function toggleMusic() {
  return (player || initMusic()).toggleMute();
}

export function setMusicVolume(level) {
  return (player || initMusic()).setVolume(level);
}

export function getMusicVolume() {
  return player ? player.getState().volume : readVolume();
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
    currentVolume: 0,
    playing: false,
    loop: true,
  };
}
