// Occult cult emblems, hall badges, and tier marks. Portraits live in js/portraits.js.
import { CONFIG } from './config.js';

export const EMBLEM_INK = '#141210';
export const EMBLEM_CREAM = '#f6f1e3';
export const EMBLEM_PALETTE = [
  { id: 'black', name: 'Black', hex: '#141210' },
  { id: 'white', name: 'White', hex: '#f6f1e3' },
  { id: 'oxblood', name: 'Oxblood', hex: '#8b1e1e' },
  { id: 'mustard', name: 'Mustard', hex: '#c6922c' },
  { id: 'moss', name: 'Moss', hex: '#355436' },
  { id: 'canal', name: 'Canal Teal', hex: '#225e66' },
  { id: 'rust', name: 'Rust', hex: '#a84a24' },
  { id: 'slate', name: 'Slate', hex: '#394f66' },
  { id: 'heather', name: 'Heather', hex: '#6b3f63' },
  { id: 'brass', name: 'Tarnished Brass', hex: '#9e7b2f' },
  { id: 'peat', name: 'Peat', hex: '#4a3728' },
  { id: 'ash', name: 'Ash', hex: '#7a746b' },
];

export function hexColor(value) {
  return /^#[0-9a-fA-F]{6}$/.test(String(value || '')) ? String(value).toLowerCase() : null;
}

function channel(n) {
  const s = n / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

function relativeLuminance(hex) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function contrastRatio(a, b) {
  const L1 = Math.max(relativeLuminance(a), relativeLuminance(b));
  const L2 = Math.min(relativeLuminance(a), relativeLuminance(b));
  return (L1 + 0.05) / (L2 + 0.05);
}

export function contrastFg(bg) {
  const hex = hexColor(bg) || '#d8b46a';
  return contrastRatio(hex, EMBLEM_INK) >= contrastRatio(hex, EMBLEM_CREAM) ? EMBLEM_INK : EMBLEM_CREAM;
}

export function isLightBg(bg) {
  return contrastFg(bg) === EMBLEM_INK;
}

export function emblemColors(cult = {}) {
  const bg = hexColor(cult.sigilBg) || hexColor(cult.color) || '#d8b46a';
  const fg = hexColor(cult.sigilFg) || contrastFg(bg);
  return { bg, fg };
}

const MARKS = [
  {
    id: 0, key: 'goat-skull', name: 'Goat Skull',
    svg: `<g fill="currentColor">
      <path d="M30 40 C8 34 6 12 24 10 C18 20 20 30 32 36 Z"/>
      <path d="M70 40 C92 34 94 12 76 10 C82 20 80 30 68 36 Z"/>
      <path fill-rule="evenodd" d="M34 38 C32 32 40 28 50 28 C60 28 68 32 66 38 L74 52 C78 66 68 82 50 88 C32 82 22 66 26 52 Z M38 50 A6.5 7.5 0 1 0 38.1 50 Z M62 50 A6.5 7.5 0 1 0 62.1 50 Z M46 66 L50 76 L54 66 Z"/>
      <path d="M36 80 L30 94 L42 86 Z"/>
      <path d="M64 80 L70 94 L58 86 Z"/>
      <path d="M44 84 H56 L54 92 H46 Z"/>
    </g>`,
  },
  {
    id: 1, key: 'inverted-star', name: 'Inverted Star',
    svg: `<g fill="currentColor">
      <path fill="none" stroke="currentColor" stroke-width="6.2" stroke-linejoin="miter" d="M26.5 18.5 L88 64.4 L12 64.4 L73.5 18.5 L50 92 Z"/>
      <path fill-rule="evenodd" d="M38 46 C36 42 42 38 50 38 C58 38 64 42 62 46 L66 54 C68 62 60 70 50 72 C40 70 32 62 34 54 Z M43 52 A3.4 4 0 1 0 43.1 52 Z M57 52 A3.4 4 0 1 0 57.1 52 Z M47 60 L50 66 L53 60 Z"/>
      <path d="M36 44 L28 34 L40 40 Z"/>
      <path d="M64 44 L72 34 L60 40 Z"/>
    </g>`,
  },
  {
    id: 2, key: 'hollow-hood', name: 'Hollow Hood',
    svg: `<g fill="currentColor">
      <path fill-rule="evenodd" d="M50 6 L70 26 L78 40 L90 92 H10 L22 40 L30 26 Z M36 42 L44 38 L46 50 L38 54 Z M64 42 L56 38 L54 50 L62 54 Z"/>
      <path d="M34 70 H66 L70 80 H30 Z"/>
    </g>`,
  },
  {
    id: 3, key: 'inverted-eye', name: 'Inverted Eye',
    svg: `<g fill="currentColor">
      <path d="M50 6 L56 20 H44 Z"/>
      <path d="M18 22 L24 34 L14 32 Z"/>
      <path d="M82 22 L76 34 L86 32 Z"/>
      <path d="M8 52 L22 50 L18 60 Z"/>
      <path d="M92 52 L78 50 L82 60 Z"/>
      <path fill-rule="evenodd" d="M12 22 H88 L50 92 Z M28 40 Q50 24 72 40 Q50 56 28 40 Z"/>
      <circle cx="50" cy="40" r="6"/>
    </g>`,
  },
  {
    id: 4, key: 'black-sulfur', name: 'Black Sulfur',
    svg: `<g fill="currentColor">
      <rect x="46" y="6" width="8" height="62"/>
      <rect x="28" y="18" width="44" height="8"/>
      <rect x="22" y="34" width="56" height="8"/>
      <path fill-rule="evenodd" d="M28 78 C28 66 40 62 50 70 C60 62 72 66 72 78 C72 90 60 94 50 86 C40 94 28 90 28 78 Z M38 78 A5 5 0 1 0 38.1 78 Z M62 78 A5 5 0 1 0 62.1 78 Z"/>
    </g>`,
  },
  {
    id: 5, key: 'hand-of-glory', name: 'Hand of Glory',
    svg: `<g fill="currentColor">
      <path d="M24 8 L30 22 L20 20 Z"/>
      <path d="M38 4 L44 20 L34 18 Z"/>
      <path d="M52 2 L58 18 L48 18 Z"/>
      <path d="M66 6 L72 22 L62 20 Z"/>
      <path d="M82 20 L86 32 L76 28 Z"/>
      <path d="M22 22 H32 V50 H22 Z"/>
      <path d="M36 20 H46 V50 H36 Z"/>
      <path d="M50 18 H60 V50 H50 Z"/>
      <path d="M64 22 H74 V52 H64 Z"/>
      <path d="M74 34 L88 40 L84 54 L72 50 Z"/>
      <path d="M20 48 H78 L74 80 H26 Z"/>
      <path d="M32 80 H70 L66 94 H36 Z"/>
      <path d="M34 84 H68 V88 H34 Z"/>
    </g>`,
  },
  {
    id: 6, key: 'wicker-effigy', name: 'Wicker Effigy',
    svg: `<g fill="currentColor">
      <path d="M50 6 L60 22 H40 Z"/>
      <path fill-rule="evenodd" d="M40 22 H60 V32 H40 Z M46 24 H54 V30 H46 Z"/>
      <path d="M26 32 H74 L66 64 H34 Z"/>
      <path d="M30 36 H70 V40 H30 Z"/>
      <path d="M32 46 H68 V50 H32 Z"/>
      <path d="M34 56 H66 V60 H34 Z"/>
      <path d="M26 34 L10 50 L18 56 L32 42 Z"/>
      <path d="M74 34 L90 50 L82 56 L68 42 Z"/>
      <path d="M36 64 L24 92 H36 L46 68 Z"/>
      <path d="M64 64 L76 92 H64 L54 68 Z"/>
      <path d="M18 90 H82 V96 H18 Z"/>
    </g>`,
  },
  {
    id: 7, key: 'stag-skull', name: 'Stag Skull',
    svg: `<g fill="currentColor">
      <path d="M46 52 L28 46 L16 22 L26 30 L18 8 L34 28 L30 6 L46 32 L50 16 L54 32 L70 6 L66 28 L82 8 L74 30 L84 22 L72 46 L54 52 Z"/>
      <path fill-rule="evenodd" d="M34 50 C32 46 40 42 50 42 C60 42 68 46 66 50 L72 62 C76 74 66 88 50 92 C34 88 24 74 28 62 Z M38 60 A5.5 6.5 0 1 0 38.1 60 Z M62 60 A5.5 6.5 0 1 0 62.1 60 Z M46 74 L50 82 L54 74 Z"/>
    </g>`,
  },
  {
    id: 8, key: 'deaths-head-moth', name: "Death's-Head Moth",
    svg: `<g fill="currentColor">
      <path d="M48 50 C22 16 6 30 14 52 C6 74 28 82 48 60 Z"/>
      <path d="M52 50 C78 16 94 30 86 52 C94 74 72 82 52 60 Z"/>
      <path d="M42 18 L34 8 L46 16 Z"/>
      <path d="M58 18 L66 8 L54 16 Z"/>
      <path fill-rule="evenodd" d="M50 18 C60 18 66 28 64 38 L68 58 C68 76 58 86 50 88 C42 86 32 76 32 58 L36 38 C34 28 40 18 50 18 Z M41 40 A5 6 0 1 0 41.1 40 Z M59 40 A5 6 0 1 0 59.1 40 Z M44 54 L50 64 L56 54 Z"/>
    </g>`,
  },
  {
    id: 9, key: 'gallows-crow', name: 'Gallows Crow',
    svg: `<g fill="currentColor">
      <rect x="12" y="8" width="8" height="84"/>
      <rect x="12" y="8" width="58" height="8"/>
      <rect x="62" y="16" width="5" height="14"/>
      <path fill-rule="evenodd" d="M64.5 30 A11 13 0 1 1 64.4 30 Z M64.5 36 A5.5 7 0 1 0 64.6 36 Z"/>
      <path d="M42 58 L58 50 L70 54 L78 48 L86 54 L74 58 L80 72 L64 64 L58 78 L50 64 L36 70 L40 58 Z"/>
      <path d="M78 50 L94 46 L82 58 Z"/>
      <path d="M48 56 L40 48 L52 54 Z"/>
    </g>`,
  },
  {
    id: 10, key: 'ritual-athame', name: 'Ritual Athame',
    svg: `<g fill="currentColor">
      <path d="M50 6 L62 48 L54 52 L50 92 L46 52 L38 48 Z"/>
      <path d="M28 50 H72 L68 58 H32 Z"/>
      <rect x="44" y="58" width="12" height="22"/>
      <path d="M40 80 H60 L56 92 H44 Z"/>
      <path d="M46 28 H54 V34 H46 Z"/>
    </g>`,
  },
  {
    id: 11, key: 'ouroboros', name: 'Ouroboros',
    svg: `<g fill="currentColor">
      <path fill-rule="evenodd" d="M50 14 A36 36 0 1 1 49.9 14 Z M50 28 A22 22 0 1 0 50.1 28 Z"/>
      <path d="M54 8 C70 4 88 10 90 22 C86 18 78 16 70 18 L78 28 L62 22 C58 16 54 12 54 8 Z"/>
      <path d="M84 12 L96 20 L84 24 Z"/>
      <circle cx="76" cy="14" r="3"/>
      <path d="M38 84 L50 74 L62 84 L50 94 Z"/>
    </g>`,
  },
  {
    id: 12, key: 'hanging-noose', name: 'Hanging Noose',
    svg: `<g fill="currentColor">
      <rect x="18" y="8" width="64" height="8"/>
      <rect x="46" y="16" width="8" height="18"/>
      <path fill-rule="evenodd" d="M50 32 A22 26 0 1 1 49.9 32 Z M50 42 A12 16 0 1 0 50.1 42 Z"/>
      <path d="M42 78 H58 L54 92 H46 Z"/>
    </g>`,
  },
  {
    id: 13, key: 'serpent-staff', name: 'Serpent Staff',
    svg: `<g fill="currentColor">
      <path d="M45 20 H55 V86 H45 Z"/>
      <path fill-rule="evenodd" d="M38 8 H62 L58 22 H42 Z M44 12 H56 V18 H44 Z"/>
      <path d="M34 86 H66 V94 H34 Z"/>
      <path d="M30 24 C16 34 18 46 32 50 C46 54 44 66 28 72 C18 76 20 86 32 88 L38 82 C30 80 30 74 38 70 C54 62 52 48 36 44 C26 42 26 34 36 30 Z"/>
      <path d="M70 24 C84 34 82 46 68 50 C54 54 56 66 72 72 C82 76 80 86 68 88 L62 82 C70 80 70 74 62 70 C46 62 48 48 64 44 C74 42 74 34 64 30 Z"/>
      <path d="M24 18 L36 12 L32 26 Z"/>
      <path d="M76 18 L64 12 L68 26 Z"/>
    </g>`,
  },
  {
    id: 14, key: 'black-sun', name: 'Black Sun',
    svg: `<g fill="currentColor">
      <path d="M50 2 L58 22 H42 Z"/>
      <path d="M50 2 L58 22 H42 Z" transform="rotate(30 50 50)"/>
      <path d="M50 2 L58 22 H42 Z" transform="rotate(60 50 50)"/>
      <path d="M50 2 L58 22 H42 Z" transform="rotate(90 50 50)"/>
      <path d="M50 2 L58 22 H42 Z" transform="rotate(120 50 50)"/>
      <path d="M50 2 L58 22 H42 Z" transform="rotate(150 50 50)"/>
      <path d="M50 2 L58 22 H42 Z" transform="rotate(180 50 50)"/>
      <path d="M50 2 L58 22 H42 Z" transform="rotate(210 50 50)"/>
      <path d="M50 2 L58 22 H42 Z" transform="rotate(240 50 50)"/>
      <path d="M50 2 L58 22 H42 Z" transform="rotate(270 50 50)"/>
      <path d="M50 2 L58 22 H42 Z" transform="rotate(300 50 50)"/>
      <path d="M50 2 L58 22 H42 Z" transform="rotate(330 50 50)"/>
      <circle cx="50" cy="50" r="20"/>
      <path fill-rule="evenodd" d="M62 42 A16 16 0 1 1 38 62 A12 12 0 1 0 62 42 Z"/>
    </g>`,
  },
  {
    id: 15, key: 'bleeding-chalice', name: 'Bleeding Chalice',
    svg: `<g fill="currentColor">
      <path d="M50 6 L56 18 H44 Z"/>
      <path d="M24 26 H76 Q74 52 50 58 Q26 52 24 26 Z"/>
      <rect x="46" y="56" width="8" height="20"/>
      <path d="M30 76 H70 L64 88 H36 Z"/>
      <path d="M30 38 Q22 54 32 64 Q26 52 36 42 Z"/>
      <path d="M68 40 Q80 56 70 70 Q76 56 64 44 Z"/>
      <path d="M46 58 Q42 74 50 84 Q58 74 54 58 Z"/>
    </g>`,
  },
  {
    id: 16, key: 'split-mask', name: 'Split Mask',
    svg: `<g fill="currentColor">
      <path fill-rule="evenodd" d="M8 34 Q24 16 40 34 L42 64 Q24 82 8 64 Z M16 42 A5 6 0 1 0 16.1 42 Z M32 42 A5 6 0 1 0 32.1 42 Z M16 58 Q24 66 32 58 Q24 62 16 58 Z"/>
      <path fill-rule="evenodd" d="M34 22 Q50 6 66 22 L68 58 Q50 80 32 58 Z M42 34 A5.5 6.5 0 1 0 42.1 34 Z M58 34 A5.5 6.5 0 1 0 58.1 34 Z M42 52 Q50 62 58 52 Q50 56 42 52 Z"/>
      <path fill-rule="evenodd" d="M60 34 Q76 16 92 34 L92 64 Q76 82 58 64 Z M68 42 A5 6 0 1 0 68.1 42 Z M84 42 A5 6 0 1 0 84.1 42 Z M68 58 Q76 66 84 58 Q76 62 68 58 Z"/>
    </g>`,
  },
  {
    id: 17, key: 'skull-scythe', name: 'Skull & Scythe',
    svg: `<g fill="currentColor">
      <path d="M14 22 C46 6 88 18 92 46 C68 32 40 30 18 44 Z"/>
      <path d="M70 28 L78 32 L42 92 L34 88 Z"/>
      <path fill-rule="evenodd" d="M22 50 C20 44 28 40 38 40 C48 40 54 44 52 50 L56 62 C58 74 48 86 36 88 C24 86 16 74 18 62 Z M28 58 A4.6 5.4 0 1 0 28.1 58 Z M44 58 A4.6 5.4 0 1 0 44.1 58 Z M32 70 L36 78 L40 70 Z"/>
    </g>`,
  },
  {
    id: 18, key: 'thread-spider', name: 'Thread Spider',
    svg: `<g fill="currentColor">
      <rect x="48" y="4" width="4" height="20"/>
      <path d="M42 36 L18 18 L22 14 L46 32 Z"/>
      <path d="M58 36 L82 18 L78 14 L54 32 Z"/>
      <path d="M40 44 L12 36 L14 30 L42 40 Z"/>
      <path d="M60 44 L88 36 L86 30 L58 40 Z"/>
      <path d="M40 52 L12 58 L14 64 L42 56 Z"/>
      <path d="M60 52 L88 58 L86 64 L58 56 Z"/>
      <path d="M42 60 L20 82 L26 86 L48 64 Z"/>
      <path d="M58 60 L80 82 L74 86 L52 64 Z"/>
      <ellipse cx="50" cy="54" rx="13" ry="16"/>
      <circle cx="50" cy="36" r="9"/>
      <path d="M44 30 L38 22 L47 28 Z"/>
      <path d="M56 30 L62 22 L53 28 Z"/>
    </g>`,
  },
  {
    id: 19, key: 'keyhole-eye', name: 'Keyhole Eye',
    svg: `<g fill="currentColor">
      <path fill-rule="evenodd" d="M50 8 A28 28 0 1 1 49.9 8 Z M50 18 A18 18 0 1 0 50.1 18 Z"/>
      <path d="M38 50 H62 L58 92 H42 Z"/>
      <path fill-rule="evenodd" d="M32 34 Q50 22 68 34 Q50 46 32 34 Z M50 34 m-5 0 a5 5 0 1 0 10 0 a5 5 0 1 0 -10 0"/>
    </g>`,
  },
  {
    id: 20, key: 'inverted-crescent', name: 'Inverted Crescent',
    svg: `<g fill="currentColor">
      <path d="M18 38 A34 34 0 1 0 82 38 A20 20 0 1 1 18 38 Z"/>
      <path d="M50 18 L58 48 H42 Z"/>
      <path d="M50 82 L42 52 H58 Z"/>
      <path d="M24 50 L46 42 V58 Z"/>
      <path d="M76 50 L54 58 V42 Z"/>
      <rect x="45" y="45" width="10" height="10"/>
    </g>`,
  },
  {
    id: 21, key: 'cloven-hoof', name: 'Cloven Hoof',
    svg: `<g fill="currentColor">
      <path d="M28 18 C18 34 20 62 34 82 C40 70 38 42 36 22 Z"/>
      <path d="M72 18 C82 34 80 62 66 82 C60 70 62 42 64 22 Z"/>
      <path d="M46 78 L50 92 L54 78 Z"/>
    </g>`,
  },
  {
    id: 22, key: 'thorned-crown', name: 'Thorned Crown',
    svg: `<g fill="currentColor">
      <path d="M14 70 L22 38 L34 58 L50 18 L66 58 L78 38 L86 70 Z"/>
      <path d="M18 70 H82 V82 H18 Z"/>
      <path d="M22 38 L16 28 L28 36 Z"/>
      <path d="M50 18 L50 6 L56 18 Z"/>
      <path d="M78 38 L84 28 L72 36 Z"/>
      <path d="M34 58 L28 48 L38 54 Z"/>
      <path d="M66 58 L72 48 L62 54 Z"/>
    </g>`,
  },
  {
    id: 23, key: 'corpse-candle', name: 'Corpse Candle',
    svg: `<g fill="currentColor">
      <path d="M34 6 H66 V13 H58 V20 H42 V13 H34 Z"/>
      <path fill-rule="evenodd" d="M24 24 H76 L72 84 H28 Z M34 32 H66 V76 H34 Z"/>
      <path fill-rule="evenodd" d="M50 36 C60 36 66 44 64 52 L66 64 C66 74 58 80 50 80 C42 80 34 74 34 64 L36 52 C34 44 40 36 50 36 Z M42 52 A4 5 0 1 0 42.1 52 Z M58 52 A4 5 0 1 0 58.1 52 Z M45 64 L50 72 L55 64 Z"/>
      <rect x="26" y="82" width="48" height="8"/>
    </g>`,
  },
  {
    id: 24, key: 'cracked-bell', name: 'Cracked Bell',
    svg: `<g fill="currentColor">
      <rect x="46" y="6" width="8" height="10"/>
      <path fill-rule="evenodd" d="M24 64 Q24 24 50 20 Q76 24 76 64 Z M48 26 L56 38 L46 48 L58 62 L52 64 L42 50 L52 40 L44 28 Z"/>
      <rect x="18" y="62" width="64" height="8"/>
      <path d="M46 70 H54 V76 H46 Z"/>
      <path d="M40 76 H60 L56 90 H50 L52 82 H44 Z"/>
    </g>`,
  },
  {
    id: 25, key: 'ritual-dolmen', name: 'Ritual Dolmen',
    svg: `<g fill="currentColor">
      <path d="M14 92 L18 42 H38 L34 92 Z"/>
      <path d="M86 92 L82 42 H62 L66 92 Z"/>
      <path d="M10 28 H90 L86 46 H14 Z"/>
      <path fill-rule="evenodd" d="M32 56 Q50 42 68 56 Q50 70 32 56 Z M50 56 m-6 0 a6 6 0 1 0 12 0 a6 6 0 1 0 -12 0"/>
      <rect x="10" y="90" width="80" height="6"/>
    </g>`,
  },
  {
    id: 26, key: 'third-eye-skull', name: 'Third-Eye Skull',
    svg: `<g fill="currentColor">
      <path fill-rule="evenodd" d="M50 10 C68 10 80 24 78 40 L84 58 C86 76 72 90 50 92 C28 90 14 76 16 58 L22 40 C20 24 32 10 50 10 Z M32 46 A8 9 0 1 0 32.1 46 Z M68 46 A8 9 0 1 0 68.1 46 Z M50 28 A5 6 0 1 0 50.1 28 Z M36 70 Q50 82 64 70 Q50 76 36 70 Z"/>
      <path d="M42 62 L46 70 L50 62 L54 70 L58 62"/>
    </g>`,
  },
  {
    id: 27, key: 'pierced-heart', name: 'Pierced Heart',
    svg: `<g fill="currentColor">
      <path fill-rule="evenodd" d="M50 82 C16 60 10 36 28 24 C38 16 48 22 50 32 C52 22 62 16 72 24 C90 36 84 60 50 82 Z M62 10 L72 20 L38 74 L28 64 Z"/>
      <path d="M68 4 L84 16 L74 26 L58 14 Z"/>
      <path d="M46 78 Q42 90 50 96 Q58 90 54 78 Z"/>
    </g>`,
  },
];

export const SIGIL_LIBRARY = MARKS;
export const SIGILS = MARKS.length;

export function normalizeSigil(n) {
  const i = Number.isFinite(+n) ? Math.trunc(+n) : 0;
  return ((i % SIGILS) + SIGILS) % SIGILS;
}

export function sigilName(n) {
  return MARKS[normalizeSigil(n)].name;
}

export function sigilInner(n) {
  return MARKS[normalizeSigil(n)].svg;
}

export function sigilSVG(n, color = '#d8b46a', size = 40) {
  const fg = hexColor(color) || '#d8b46a';
  return `<svg class="sigil-mark" viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true" style="color:${fg}">${sigilInner(n)}</svg>`;
}

export function cultEmblem(cult, size = 36) {
  const n = normalizeSigil(cult?.sigil);
  const { bg, fg } = emblemColors(cult || {});
  const light = isLightBg(bg) ? ' is-light' : '';
  const name = sigilName(n);
  return `<span class="cult-emblem${light}" style="--emblem-bg:${bg};--emblem-fg:${fg};width:${size}px;height:${size}px" title="${name}" aria-hidden="true"><svg class="sigil-mark" viewBox="0 0 100 100" width="${Math.round(size * 0.78)}" height="${Math.round(size * 0.78)}" aria-hidden="true">${sigilInner(n)}</svg></span>`;
}

// Tier marks: shape AND colour, so legends never rely on colour alone.
export function tierPath(shape, x, y, s) {
  const p = new Path2D();
  if (shape === 'circle') p.arc(x, y, s * 0.8, 0, Math.PI * 2);
  else if (shape === 'diamond') { p.moveTo(x, y - s); p.lineTo(x + s, y); p.lineTo(x, y + s); p.lineTo(x - s, y); p.closePath(); }
  else if (shape === 'triangle') { p.moveTo(x, y - s); p.lineTo(x + s, y + s * 0.8); p.lineTo(x - s, y + s * 0.8); p.closePath(); }
  else if (shape === 'square') p.rect(x - s * 0.75, y - s * 0.75, s * 1.5, s * 1.5);
  else if (shape === 'star') { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? s * 0.45 : s * 1.1; i ? p.lineTo(x + rr * Math.cos(a), y + rr * Math.sin(a)) : p.moveTo(x + rr * Math.cos(a), y + rr * Math.sin(a)); } p.closePath(); }
  else if (shape === 'eye') { p.moveTo(x - s * 1.2, y); p.quadraticCurveTo(x, y - s * 1.2, x + s * 1.2, y); p.quadraticCurveTo(x, y + s * 1.2, x - s * 1.2, y); p.closePath(); }
  return p;
}
export function tierIconSVG(tier, size = 18) {
  const s = 7, x = 10, y = 10;
  const d = { circle: `<circle cx="10" cy="10" r="6"/>`, diamond: `<path d="M10 3 L17 10 L10 17 L3 10Z"/>`, triangle: `<path d="M10 3 L17 16 L3 16Z"/>`, square: `<rect x="4.5" y="4.5" width="11" height="11"/>`, star: `<path d="M10 2 L12 8 L18 8 L13 12 L15 18 L10 14 L5 18 L7 12 L2 8 L8 8Z"/>`, eye: `<path d="M2 10 Q10 2 18 10 Q10 18 2 10Z"/><circle cx="10" cy="10" r="2.5" fill="#1a1512"/>` }[tier.shape];
  return `<svg viewBox="0 0 20 20" width="${size}" height="${size}" aria-hidden="true"><g fill="${tier.color}" stroke="#1a1512" stroke-width="1.2">${d}</g></svg>`;
}
export const tierColor = id => (CONFIG.tiers.find(t => t.id === id) || CONFIG.tiers[0]).color;
