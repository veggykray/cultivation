// Opening scene for a new campaign. Six taped Polaroids, typed captions,
// and the hall theme. Existing saves never see it unless they ask.
import { LISTER_MILL_DIRECTORATE } from './campaign.js';
import { STARTER_SPIRIT } from './spirits.js';

export const OPENING_SEEN_KEY = 'cv:openingSeen';
export const OPENING_TYPE_MS = 22;
export const OPENING_FLASH_MS = 140;

export const OPENING_PANELS = [
  {
    id: 'mill',
    photo: 'assets/scenes/mill-cellar.jpg',
    clip: 'assets/scenes/mill-cellar.mp4',
    stillClip: 'assets/animated/epic-027.mp4',
    caption: 'Beneath Lister\'s Mill, midnight',
    text: `Bradford, about 1974. You kept a place in ${LISTER_MILL_DIRECTORATE}, a big established cult with a long register and a damp cellar.`,
  },
  {
    id: 'struck',
    photo: 'assets/campaign-expulsion-cellar.jpg',
    clip: 'assets/scenes/expulsion-cellar.mp4',
    caption: 'The register, struck off',
    text: 'At midnight the thing in the dark spoke to you, not the Grand Warden. They struck your name off in red ink and put you west of Halifax.',
  },
  {
    id: 'walked',
    photo: STARTER_SPIRIT.photo,
    clip: 'assets/animated/epic-027.mp4',
    caption: STARTER_SPIRIT.name,
    text: `You left with almost nothing. ${STARTER_SPIRIT.name} walked out of the mill with you, and one loyal follower who would not stay behind.`,
  },
  {
    id: 'valley',
    photo: 'assets/turf/stoodley-pike.jpg',
    clip: 'assets/scenes/boundary-stones.mp4',
    caption: 'Stoodley Pike, Todmorden',
    text: 'The Calder Valley towns lie ahead. Todmorden is first, then the rest of the valley, each one a place to win over.',
  },
  {
    id: 'bradford',
    photo: 'assets/turf/listers-mill-manningham.jpg',
    clip: 'assets/scenes/mill-cellar.mp4',
    caption: 'Lister\'s Mill, Manningham',
    text: `${LISTER_MILL_DIRECTORATE} is still in Bradford. They will be the last thing you face.`,
  },
  {
    id: 'start',
    photo: 'assets/portraits/uncommon/uncommon-001.webp',
    clip: 'assets/animated/uncommon-001.mp4',
    caption: 'West of Halifax, still damp',
    text: 'Start small. Recruit followers, claim turf, and grow the hall.',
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
