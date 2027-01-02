// Opening scene for a new campaign. Seven taped Polaroids, typed captions,
// and the hall theme. Existing saves never see it unless they ask.
import { BLACK_LOOM } from './campaign.js';

export const OPENING_SEEN_KEY = 'cv:openingSeen';
export const OPENING_TYPE_MS = 22;
export const OPENING_FLASH_MS = 140;

export const OPENING_PANELS = [
  {
    id: 'bradford',
    photo: 'assets/scenes/mill-cellar.jpg',
    clip: 'assets/scenes/mill-cellar.mp4',
    caption: 'Bradford, 1974',
    text: `Bradford, 1974. For eleven years you sat at the back of ${BLACK_LOOM}, pouring the tea and minding the candles.`,
  },
  {
    id: 'seance',
    photo: 'assets/campaign-expulsion-cellar.jpg',
    clip: 'assets/scenes/expulsion-cellar.mp4',
    caption: 'The mill cellar, one wet Thursday',
    text: 'One wet Thursday the Grand Warden held a seance in the mill cellar. The glass moved. It spelled out your name, not his.',
  },
  {
    id: 'struck',
    photo: 'assets/scenes/mill-cellar.jpg',
    clip: 'assets/scenes/mill-cellar.mp4',
    stillClip: 'assets/animated/epic-027.mp4',
    caption: 'The register, struck off',
    text: 'Whatever was down there had chosen you. The Loom didn\'t take it well, and by morning your name was struck off in red ink.',
  },
  {
    id: 'left',
    photo: 'assets/portraits/rare/rare-005.webp',
    clip: 'assets/animated/rare-005.mp4',
    caption: 'Up the cellar steps',
    text: 'You left with a carrier bag, one follower daft enough to come with you, and something cold that followed you up the cellar steps.',
  },
  {
    id: 'valley',
    photo: 'assets/turf/stoodley-pike.jpg',
    clip: 'assets/scenes/boundary-stones.mp4',
    caption: 'Stoodley Pike, Todmorden',
    text: 'West of Halifax lies the Calder Valley, with its mill towns, chapels and moor. Todmorden comes first.',
  },
  {
    id: 'candle',
    photo: 'assets/portraits/rare/rare-032.webp',
    clip: 'assets/animated/rare-032.mp4',
    objectPosition: '82% 46%',
    caption: 'A candle, still lit',
    text: 'Back in Bradford, someone is still lighting a candle with your name on it.',
  },
  {
    id: 'start',
    photo: 'assets/portraits/uncommon/uncommon-001.webp',
    clip: 'assets/animated/uncommon-001.mp4',
    caption: 'West of Halifax, still damp',
    text: 'Start small. Recruit followers, claim turf and grow the hall.',
  },
];

export function openingScriptText() {
  return OPENING_PANELS.map((panel, i) => `${i + 1}. ${panel.text}`).join('\n');
}

export function readOpeningSeen(storage = globalThis.localStorage) {
  try {
    const raw = storage?.getItem?.(OPENING_SEEN_KEY);
    if (raw == null) return false;
    if (raw === '1' || raw === 'true') return true;
    if (raw === '0' || raw === 'false') return false;
    return JSON.parse(raw) === true;
  } catch {
    return false;
  }
}

export function writeOpeningSeen(seen, storage = globalThis.localStorage) {
  try { storage?.setItem?.(OPENING_SEEN_KEY, JSON.stringify(!!seen)); } catch {}
  return !!seen;
}

// Auto-play only for a brand-new campaign with no hall on the table.
// A loaded save, a continue, or a hall already founded must stay untouched.
export function shouldAutoPlayOpening({ cult = null, campaign = false, replay = false, seen = false } = {}) {
  if (replay) return true;
  if (cult) return false;
  if (seen) return false;
  return !!campaign;
}

export function openingFitsBudget(panels = OPENING_PANELS) {
  const chars = panels.reduce((n, p) => n + String(p.text || '').length, 0);
  const typed = chars * OPENING_TYPE_MS;
  const read = panels.length * 4500;
  return typed + read <= 60000 && panels.length >= 5 && panels.length <= 7;
}
