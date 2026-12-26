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
    const ac = getAudioContext();
    if (!ac) {
      result.reason = 'unavailable';
      return rememberDice(result);
    }
    if (ac.state === 'suspended') {
      try { ac.resume(); } catch {}
    }
    if (ac.state === 'suspended') {
      result.reason = 'autoplay';
      return rememberDice(result);
    }
    const t0 = ac.currentTime || 0;
    const noise = ac.createBufferSource();
    noise.buffer = noiseBuffer(ac, 0.95);
    const filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1400, t0);
    filter.frequency.exponentialRampToValueAtTime(700, t0 + 0.9);
    filter.Q.value = 0.85;
    const noiseGain = ac.createGain();
    noiseGain.gain.setValueAtTime(0.0001, t0);
    noiseGain.gain.exponentialRampToValueAtTime(0.22, t0 + 0.03);
    noiseGain.gain.exponentialRampToValueAtTime(0.08, t0 + 0.55);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.92);
    noise.connect(filter).connect(noiseGain).connect(ac.destination);
    noise.start(t0);
    noise.stop(t0 + 0.95);

    const knocks = [0.04, 0.16, 0.29, 0.43, 0.58, 0.74, 0.9];
    knocks.forEach((at, i) => {
      woodenKnock(ac, t0 + at, 168 - i * 8, i === knocks.length - 1 ? 0.34 : 0.2, i === knocks.length - 1 ? 0.12 : 0.07);
    });

    result.played = true;
    return rememberDice(result);
  } catch {
    result.reason = 'error';
    return rememberDice(result);
  }
}
