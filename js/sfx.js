// Rubber-stamp and paper-slap cues. Built with the Web Audio API so a missing
// file cannot stall the recruitment screen. Mute follows the Settings switch.
import { isSfxMuted } from './prefs.js';

export const STAMP_SFX = {
  thudFromHz: 145,
  thudToHz: 48,
  durationMs: 260,
};

let sharedCtx = null;

function getAudioContext() {
  const Ctor = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (typeof Ctor !== 'function') return null;
  try {
    if (!sharedCtx || sharedCtx.state === 'closed') sharedCtx = new Ctor();
    return sharedCtx;
  } catch {
    return null;
  }
}

function noiseBuffer(ac, seconds) {
  const length = Math.max(1, Math.floor((ac.sampleRate || 22050) * seconds));
  const buffer = ac.createBuffer(1, length, ac.sampleRate || 22050);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

function remember(result) {
  try {
    if (typeof window !== 'undefined') window.__cvLastStampSfx = result;
  } catch {}
  return result;
}

export function playStampThwack(options = {}) {
  const result = { played: false, muted: false, reason: '' };
  try {
    const muted = options.muted ?? isSfxMuted();
    if (muted) {
      result.muted = true;
      result.reason = 'muted';
      return remember(result);
    }
    const ac = getAudioContext();
    if (!ac) {
      result.reason = 'unavailable';
      return remember(result);
    }
    if (ac.state === 'suspended') {
      try { ac.resume(); } catch {}
    }
    const t0 = ac.currentTime || 0;

    const osc = ac.createOscillator();
    const thudGain = ac.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(STAMP_SFX.thudFromHz, t0);
    osc.frequency.exponentialRampToValueAtTime(STAMP_SFX.thudToHz, t0 + 0.12);
    thudGain.gain.setValueAtTime(0.0001, t0);
    thudGain.gain.exponentialRampToValueAtTime(0.55, t0 + 0.012);
    thudGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.18);
    osc.connect(thudGain).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + 0.2);

    const noise = ac.createBufferSource();
    noise.buffer = noiseBuffer(ac, 0.09);
    const filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1800;
    filter.Q.value = 0.7;
    const noiseGain = ac.createGain();
    noiseGain.gain.setValueAtTime(0.0001, t0);
    noiseGain.gain.exponentialRampToValueAtTime(0.38, t0 + 0.006);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.07);
    noise.connect(filter).connect(noiseGain).connect(ac.destination);
    noise.start(t0);
    noise.stop(t0 + 0.09);

    const tap = ac.createOscillator();
    const tapGain = ac.createGain();
    tap.type = 'triangle';
    tap.frequency.setValueAtTime(92, t0 + 0.045);
    tap.frequency.exponentialRampToValueAtTime(42, t0 + 0.11);
    tapGain.gain.setValueAtTime(0.0001, t0 + 0.045);
    tapGain.gain.exponentialRampToValueAtTime(0.18, t0 + 0.052);
    tapGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.13);
    tap.connect(tapGain).connect(ac.destination);
    tap.start(t0 + 0.045);
    tap.stop(t0 + 0.14);

    result.played = true;
    return remember(result);
  } catch {
    result.reason = 'error';
    return remember(result);
  }
}

function rememberDice(result) {
  try {
    if (typeof window !== 'undefined') window.__cvLastDiceSfx = result;
  } catch {}
  return result;
}

export function unlockAudio() {
  const ac = getAudioContext();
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
  try {
    if (typeof window !== 'undefined') window.__cvAudioUnlocked = ac.state;
  } catch {}
  return ac;
}

function boneClack(ac, t0, intensity) {
  const gainValue = 0.22 + intensity * 0.28;
  const click = ac.createOscillator();
  const clickGain = ac.createGain();
  click.type = 'square';
  click.frequency.setValueAtTime(1680 + intensity * 420, t0);
  click.frequency.exponentialRampToValueAtTime(740, t0 + 0.028);
  clickGain.gain.setValueAtTime(0.0001, t0);
  clickGain.gain.exponentialRampToValueAtTime(gainValue, t0 + 0.003);
  clickGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.045);
  const clickFilter = ac.createBiquadFilter();
  clickFilter.type = 'bandpass';
  clickFilter.frequency.value = 2100;
  clickFilter.Q.value = 1.4;
  click.connect(clickFilter).connect(clickGain).connect(ac.destination);
  click.start(t0);
  click.stop(t0 + 0.05);

  const knock = ac.createOscillator();
  const knockGain = ac.createGain();
  knock.type = 'triangle';
  knock.frequency.setValueAtTime(196 + intensity * 40, t0);
  knock.frequency.exponentialRampToValueAtTime(78, t0 + 0.07);
  knockGain.gain.setValueAtTime(0.0001, t0);
  knockGain.gain.exponentialRampToValueAtTime(0.2 + intensity * 0.16, t0 + 0.006);
  knockGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.09);
  knock.connect(knockGain).connect(ac.destination);
  knock.start(t0);
  knock.stop(t0 + 0.1);
}

function feltThud(ac, t0, intensity) {
  const noise = ac.createBufferSource();
  noise.buffer = noiseBuffer(ac, 0.08);
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420 + intensity * 180;
  const gain = ac.createGain();
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(0.28 + intensity * 0.22, t0 + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.09);
  noise.connect(filter).connect(gain).connect(ac.destination);
  noise.start(t0);
  noise.stop(t0 + 0.09);

  const body = ac.createOscillator();
  const bodyGain = ac.createGain();
  body.type = 'sine';
  body.frequency.setValueAtTime(92, t0);
  body.frequency.exponentialRampToValueAtTime(46, t0 + 0.08);
  bodyGain.gain.setValueAtTime(0.0001, t0);
  bodyGain.gain.exponentialRampToValueAtTime(0.2 + intensity * 0.12, t0 + 0.01);
  bodyGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.1);
  body.connect(bodyGain).connect(ac.destination);
  body.start(t0);
  body.stop(t0 + 0.11);
}

let diceRollAudio = null;

export const DICE_ROLL_AUDIO_START = 1.15;

export function getDiceRollAudio() {
  return diceRollAudio;
}

function seekDiceRollAudio(audio, startAt) {
  try {
    audio.currentTime = startAt;
  } catch {}
}

export function playDiceRollMp3(options = {}) {
  const startAt = Number.isFinite(options.startAt) ? options.startAt : DICE_ROLL_AUDIO_START;
  const result = {
    played: false,
    muted: false,
    reason: '',
    src: 'assets/audio/dice-roll.mp3',
    volume: 1,
    startAt,
  };
  try {
    const muted = options.muted ?? isSfxMuted();
    if (muted) {
      result.muted = true;
      result.reason = 'muted';
      return rememberDice(result);
    }
    const Ctor = globalThis.Audio;
    if (typeof Ctor !== 'function') {
      result.reason = 'unavailable';
      return rememberDice(result);
    }
    if (!diceRollAudio) diceRollAudio = new Ctor('assets/audio/dice-roll.mp3');
    diceRollAudio.volume = 1;
    try { diceRollAudio.pause(); } catch {}
    seekDiceRollAudio(diceRollAudio, startAt);
    const play = diceRollAudio.play();
    if (play && typeof play.then === 'function') {
      play.then(() => {
        if (diceRollAudio && diceRollAudio.currentTime < startAt - 0.04) seekDiceRollAudio(diceRollAudio, startAt);
      }).catch(() => {});
    } else if (play && typeof play.catch === 'function') {
      play.catch(() => {});
    }
    result.played = true;
    result.currentTime = diceRollAudio.currentTime;
    try {
      if (typeof window !== 'undefined') window.__cvDiceRollAudio = diceRollAudio;
    } catch {}
    return rememberDice(result);
  } catch {
    result.reason = 'error';
    return rememberDice(result);
  }
}

export function playDiceImpact(options = {}) {
  const result = { played: false, muted: false, reason: '' };
  try {
    const muted = options.muted ?? isSfxMuted();
    if (muted) {
      result.muted = true;
      result.reason = 'muted';
      return rememberDice(result);
    }
    const ac = unlockAudio();
    if (!ac) {
      result.reason = 'unavailable';
      return rememberDice(result);
    }
    const intensity = Math.max(0.25, Math.min(1, Number(options.intensity) || 0.7));
    const t0 = (ac.currentTime || 0) + (Number(options.delay) || 0);
    boneClack(ac, t0, intensity);
    feltThud(ac, t0 + 0.012, intensity);
    result.played = true;
    result.intensity = intensity;
    return rememberDice(result);
  } catch {
    result.reason = 'error';
    return rememberDice(result);
  }
}

function woodenKnock(ac, t0, freq, gainValue, dur) {
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(freq, t0);
  osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq * 0.45), t0 + dur);
  gain.gain.setValueAtTime(0.0001, t0);
  gain.gain.exponentialRampToValueAtTime(gainValue, t0 + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

export function playDiceClatter(options = {}) {
  const result = { played: false, muted: false, reason: '' };
  try {
    const muted = options.muted ?? isSfxMuted();
    if (muted) {
      result.muted = true;
      result.reason = 'muted';
      return rememberDice(result);
    }
    const ac = unlockAudio();
    if (!ac) {
      result.reason = 'unavailable';
      return rememberDice(result);
    }
    const t0 = ac.currentTime || 0;
    const impacts = options.impacts || [0.02, 0.11, 0.19, 0.28, 0.37, 0.48, 0.6, 0.74];
    impacts.forEach((at, i) => {
      const intensity = Math.max(0.32, 1 - i * 0.08);
      boneClack(ac, t0 + at, intensity);
      feltThud(ac, t0 + at + 0.012, intensity);
    });
    woodenKnock(ac, t0 + 0.04, 168, 0.16, 0.07);

    result.played = true;
    return rememberDice(result);
  } catch {
    result.reason = 'error';
    return rememberDice(result);
  }
}
