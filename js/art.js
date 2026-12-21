// Cult emblems, hall badges, and tier marks. Portraits live in js/portraits.js.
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
    id: 0, key: 'white-rose', name: 'White Rose',
    svg: `<g fill="currentColor">
      <ellipse cx="50" cy="28" rx="13" ry="18"/>
      <ellipse cx="50" cy="28" rx="13" ry="18" transform="rotate(72 50 50)"/>
      <ellipse cx="50" cy="28" rx="13" ry="18" transform="rotate(144 50 50)"/>
      <ellipse cx="50" cy="28" rx="13" ry="18" transform="rotate(216 50 50)"/>
      <ellipse cx="50" cy="28" rx="13" ry="18" transform="rotate(288 50 50)"/>
      <circle cx="50" cy="50" r="11"/>
      <path d="M42 78 L50 70 L58 78 L54 88 L46 88 Z"/>
    </g>`,
  },
  {
    id: 1, key: 'emley-mast', name: 'Emley Moor Mast',
    svg: `<g fill="currentColor">
      <path d="M46 92 L48.5 40 L51.5 40 L54 92 Z"/>
      <rect x="41" y="32" width="18" height="10"/>
      <rect x="44" y="24" width="12" height="9"/>
      <rect x="48.5" y="8" width="3" height="17"/>
      <rect x="36" y="18" width="10" height="3"/>
      <rect x="54" y="18" width="10" height="3"/>
      <path d="M30 26 Q40 16 48 26" fill="none" stroke="currentColor" stroke-width="2.6"/>
      <path d="M52 26 Q60 16 70 26" fill="none" stroke="currentColor" stroke-width="2.6"/>
      <rect x="38" y="90" width="24" height="5"/>
    </g>`,
  },
  {
    id: 2, key: 'stoodley-pike', name: 'Stoodley Pike',
    svg: `<g fill="currentColor">
      <path d="M14 88 L50 80 L86 88 L86 94 L14 94 Z"/>
      <rect x="40" y="24" width="20" height="58"/>
      <path d="M38 24 L50 10 L62 24 Z"/>
      <rect x="36" y="78" width="28" height="6"/>
    </g>`,
  },
  {
    id: 3, key: 'halifax-gibbet', name: 'Halifax Gibbet',
    svg: `<g fill="currentColor">
      <rect x="22" y="16" width="8" height="72"/>
      <rect x="70" y="16" width="8" height="72"/>
      <rect x="18" y="14" width="64" height="8"/>
      <rect x="18" y="84" width="64" height="8"/>
      <path d="M34 28 L66 28 L58 58 L42 58 Z"/>
      <rect x="47" y="22" width="6" height="10"/>
    </g>`,
  },
  {
    id: 4, key: 'mill-chimney', name: 'Mill Chimney',
    svg: `<g fill="currentColor">
      <path d="M38 90 L42 34 L58 34 L62 90 Z"/>
      <rect x="36" y="28" width="28" height="8"/>
      <path d="M46 26 Q42 16 50 12 Q58 8 54 2" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round"/>
      <path d="M56 24 Q64 16 60 8" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round"/>
      <rect x="32" y="88" width="36" height="6"/>
    </g>`,
  },
  {
    id: 5, key: 'winding-wheel', name: 'Pit Winding Wheel',
    svg: `<g fill="currentColor">
      <path fill-rule="evenodd" d="M50 10 A40 40 0 1 1 49.9 10 Z M50 24 A26 26 0 1 0 50.1 24 Z"/>
      <circle cx="50" cy="50" r="8"/>
      <rect x="47" y="18" width="6" height="64"/>
      <rect x="18" y="47" width="64" height="6"/>
      <rect x="47" y="18" width="6" height="64" transform="rotate(45 50 50)"/>
      <rect x="18" y="47" width="64" height="6" transform="rotate(45 50 50)"/>
    </g>`,
  },
  {
    id: 6, key: 'swaledale-ram', name: 'Swaledale Ram',
    svg: `<g fill="currentColor">
      <path d="M22 42 C10 28 18 12 34 16 C28 24 30 34 38 38"/>
      <path d="M78 42 C90 28 82 12 66 16 C72 24 70 34 62 38"/>
      <path d="M30 40 C28 34 36 30 50 30 C64 30 72 34 70 40 L74 52 C78 64 70 78 50 84 C30 78 22 64 26 52 Z"/>
      <path d="M34 78 L30 90 L40 84 Z"/>
      <path d="M66 78 L70 90 L60 84 Z"/>
      <circle cx="40" cy="52" r="3.2"/>
      <circle cx="60" cy="52" r="3.2"/>
      <path d="M46 64 H54 L50 70 Z"/>
    </g>`,
  },
  {
    id: 7, key: 'barghest', name: 'Barghest',
    svg: `<g fill="currentColor">
      <path d="M18 78 L22 62 L20 48 L34 52 L40 34 L50 48 L58 30 L64 48 L78 42 L86 54 L78 58 L84 70 L70 66 L66 82 L54 72 L42 84 L38 68 L24 74 Z"/>
      <path d="M36 40 L42 24 L48 42 Z"/>
      <path d="M54 38 L62 22 L64 42 Z"/>
      <circle cx="46" cy="52" r="3"/>
      <path d="M78 54 L94 50 L80 62 Z"/>
    </g>`,
  },
  {
    id: 8, key: 'stone-viaduct', name: 'Stone Viaduct',
    svg: `<g fill="currentColor">
      <path fill-rule="evenodd" d="M8 38 H92 V86 H8 Z M20 86 V62 A12 12 0 0 1 44 62 V86 Z M44 86 V62 A12 12 0 0 1 68 62 V86 Z M68 86 V62 A12 12 0 0 1 92 62 V86 Z"/>
      <rect x="8" y="30" width="84" height="10"/>
    </g>`,
  },
  {
    id: 9, key: 'chapel-bell', name: 'Chapel Bell',
    svg: `<g fill="currentColor">
      <rect x="46" y="10" width="8" height="10"/>
      <path d="M28 62 Q28 28 50 24 Q72 28 72 62 Z"/>
      <rect x="22" y="60" width="56" height="8"/>
      <circle cx="50" cy="76" r="6"/>
      <rect x="47" y="68" width="6" height="8"/>
    </g>`,
  },
  {
    id: 10, key: 'weavers-shuttle', name: "Weaver's Shuttle",
    svg: `<g fill="currentColor">
      <path d="M8 50 L28 32 H72 L92 50 L72 68 H28 Z"/>
      <path fill-rule="evenodd" d="M38 50 A8 8 0 1 1 37.9 50 Z M38 50 A3.4 3.4 0 1 0 38.1 50 Z"/>
      <rect x="50" y="47" width="28" height="6"/>
    </g>`,
  },
  {
    id: 11, key: 'flat-cap', name: 'Flat Cap',
    svg: `<g fill="currentColor">
      <path d="M18 58 Q22 28 52 26 Q78 28 82 50 Q70 46 58 50 L86 58 Q88 66 78 68 L22 68 Q12 66 18 58 Z"/>
      <ellipse cx="50" cy="50" rx="8" ry="4"/>
    </g>`,
  },
  {
    id: 12, key: 'standing-stone', name: 'Standing Stone',
    svg: `<g fill="currentColor">
      <path d="M34 90 L38 34 L46 18 L58 28 L64 90 Z"/>
      <path d="M68 18 A18 18 0 1 0 78 50 A13 13 0 1 1 68 18 Z"/>
      <rect x="22" y="88" width="56" height="6"/>
    </g>`,
  },
  {
    id: 13, key: 'all-seeing-rose', name: 'All-Seeing Rose',
    svg: `<g fill="currentColor">
      <path fill-rule="evenodd" d="M50 12 C58 12 64 20 62 28 C72 24 80 32 76 40 C86 42 88 54 80 60 C84 70 76 80 66 76 C64 86 52 90 46 82 C38 90 26 84 28 74 C16 74 12 62 20 54 C12 46 16 34 26 34 C24 24 34 16 42 20 C42 12 46 12 50 12 Z M34 50 Q50 36 66 50 Q50 64 34 50 Z"/>
      <circle cx="50" cy="50" r="5"/>
    </g>`,
  },
  {
    id: 14, key: 'chapel-lantern', name: 'Chapel Lantern',
    svg: `<g fill="currentColor">
      <path d="M38 8 H62 V14 H56 V20 H44 V14 H38 Z"/>
      <rect x="47" y="18" width="6" height="8"/>
      <path d="M30 28 H70 L66 78 H34 Z"/>
      <path fill-rule="evenodd" d="M38 34 H62 V70 H38 Z M43 39 H57 V65 H43 Z"/>
      <path d="M50 42 Q44 52 50 64 Q56 52 50 42 Z"/>
      <rect x="32" y="76" width="36" height="8"/>
    </g>`,
  },
  {
    id: 15, key: 'moorland-crow', name: 'Moorland Crow',
    svg: `<g fill="currentColor">
      <path d="M22 78 H78 V84 H22 Z"/>
      <path d="M28 70 Q24 52 40 46 Q38 34 50 30 Q64 32 66 44 Q80 46 78 60 L70 58 L74 72 L58 64 L52 78 L46 64 L30 72 Z"/>
      <path d="M64 40 L82 36 L68 48 Z"/>
      <circle cx="58" cy="40" r="2.8"/>
    </g>`,
  },
  {
    id: 16, key: 'canal-lock', name: 'Canal Lock',
    svg: `<g fill="currentColor">
      <rect x="10" y="16" width="8" height="48"/>
      <rect x="82" y="16" width="8" height="48"/>
      <path d="M18 20 L46 28 V68 H18 Z"/>
      <path d="M82 20 L54 28 V68 H82 Z"/>
      <rect x="18" y="20" width="28" height="6"/>
      <rect x="54" y="20" width="28" height="6"/>
      <path d="M14 68 H86 V76 H14 Z"/>
      <path d="M12 76 Q50 92 88 76 V90 H12 Z"/>
    </g>`,
  },
  {
    id: 17, key: 'tallow-candle', name: 'Tallow Candle',
    svg: `<g fill="currentColor">
      <path d="M50 8 Q42 20 50 30 Q58 20 50 8 Z"/>
      <rect x="48" y="28" width="4" height="8"/>
      <path d="M38 36 H62 V82 H38 Z"/>
      <path d="M38 48 Q32 54 38 58"/>
      <path d="M62 56 Q70 62 62 68"/>
      <rect x="34" y="82" width="32" height="8"/>
    </g>`,
  },
  {
    id: 18, key: 'moth', name: 'Moth',
    svg: `<g fill="currentColor">
      <path d="M48 50 C28 18 8 28 14 50 C8 72 30 78 48 58 Z"/>
      <path d="M52 50 C72 18 92 28 86 50 C92 72 70 78 52 58 Z"/>
      <ellipse cx="50" cy="54" rx="6" ry="24"/>
      <circle cx="50" cy="28" r="6"/>
      <path d="M46 22 L36 10 M54 22 L64 10" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>
      <path fill-rule="evenodd" d="M30 48 m-5 0 a5 5 0 1 0 10 0 a5 5 0 1 0 -10 0 M30 48 m-2.2 0 a2.2 2.2 0 1 0 4.4 0 a2.2 2.2 0 1 0 -4.4 0"/>
      <path fill-rule="evenodd" d="M70 48 m-5 0 a5 5 0 1 0 10 0 a5 5 0 1 0 -10 0 M70 48 m-2.2 0 a2.2 2.2 0 1 0 4.4 0 a2.2 2.2 0 1 0 -4.4 0"/>
    </g>`,
  },
  {
    id: 19, key: 'serpent', name: 'Serpent',
    svg: `<g fill="none" stroke="currentColor" stroke-width="8" stroke-linecap="round">
      <path d="M28 72 Q18 50 36 40 Q58 28 70 44 Q80 58 62 66 Q46 72 50 54 Q54 40 68 38"/>
    </g>
    <g fill="currentColor">
      <path d="M66 30 L86 22 L78 40 Z"/>
      <circle cx="76" cy="30" r="2.4"/>
    </g>`,
  },
  {
    id: 20, key: 'crescent-eye', name: 'Crescent & Eye',
    svg: `<g fill="currentColor">
      <path d="M58 12 A34 34 0 1 0 58 88 A18 18 0 1 1 58 12 Z"/>
      <path fill-rule="evenodd" d="M50 50 Q66 34 84 50 Q66 66 50 50 Z M67 50 m-5.5 0 a5.5 5.5 0 1 0 11 0 a5.5 5.5 0 1 0 -11 0"/>
    </g>`,
  },
  {
    id: 21, key: 'spiral-cairn', name: 'Spiral Cairn',
    svg: `<g fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round">
      <path d="M50 50 m0 -8 a8 8 0 1 1 -0.1 0"/>
      <path d="M50 50 m0 -18 a18 18 0 1 1 -0.1 0"/>
      <path d="M50 50 m0 -28 a28 28 0 1 1 -0.1 0"/>
      <path d="M50 50 m0 -38 a38 38 0 1 1 -0.1 0"/>
    </g>
    <circle cx="50" cy="50" r="5" fill="currentColor"/>`,
  },
  {
    id: 22, key: 'crossed-keys', name: 'Crossed Keys',
    svg: `<g fill="currentColor">
      <g transform="rotate(-38 50 50)">
        <circle cx="50" cy="24" r="12"/>
        <circle cx="50" cy="24" r="5"/>
        <rect x="46" y="34" width="8" height="50"/>
        <rect x="46" y="70" width="16" height="6"/>
        <rect x="46" y="80" width="12" height="6"/>
      </g>
      <g transform="rotate(38 50 50)">
        <circle cx="50" cy="24" r="12"/>
        <circle cx="50" cy="24" r="5"/>
        <rect x="46" y="34" width="8" height="50"/>
        <rect x="38" y="70" width="16" height="6"/>
        <rect x="42" y="80" width="12" height="6"/>
      </g>
    </g>`,
  },
  {
    id: 23, key: 'stag-antlers', name: 'Stag Antlers',
    svg: `<g fill="currentColor">
      <path d="M46 86 V58 L28 52 L18 28 L28 36 L22 14 L36 32 L32 10 L46 34 L50 20 L54 34 L68 10 L64 32 L78 14 L72 36 L82 28 L72 52 L54 58 V86 Z"/>
      <ellipse cx="50" cy="84" rx="12" ry="8"/>
    </g>`,
  },
  {
    id: 24, key: 'bracken-fern', name: 'Bracken Fern',
    svg: `<g fill="none" stroke="currentColor" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round">
      <path d="M46 90 Q42 62 50 40 Q62 22 54 12 Q44 8 42 20 Q42 30 52 28"/>
      <path d="M48 78 Q30 74 24 62"/>
      <path d="M48 66 Q28 64 20 52"/>
      <path d="M50 54 Q32 50 26 38"/>
      <path d="M50 78 Q68 76 76 64"/>
      <path d="M50 66 Q70 64 80 52"/>
      <path d="M52 54 Q70 50 76 38"/>
    </g>`
  },
  {
    id: 25, key: 'whippet', name: 'Whippet',
    svg: `<g fill="currentColor">
      <path d="M12 62 L28 58 L34 42 L48 38 L70 40 L86 34 L90 42 L78 46 L74 58 L80 78 L70 78 L66 62 L50 64 L42 80 L32 80 L36 62 L22 66 Z"/>
      <path d="M70 40 L78 28 L74 40"/>
      <circle cx="80" cy="40" r="2.2"/>
    </g>`,
  },
  {
    id: 26, key: 'chalice', name: 'Chalice',
    svg: `<g fill="currentColor">
      <path d="M50 8 Q44 18 50 26 Q56 18 50 8 Z"/>
      <path d="M28 32 H72 Q70 54 50 58 Q30 54 28 32 Z"/>
      <rect x="46" y="56" width="8" height="20"/>
      <path d="M32 76 H68 L64 86 H36 Z"/>
    </g>`,
  },
  {
    id: 27, key: 'sunburst-eclipse', name: 'Sunburst / Eclipse',
    svg: `<g fill="currentColor">
      <path d="M50 4 L55 24 H45 Z"/>
      <path d="M50 4 L55 24 H45 Z" transform="rotate(45 50 50)"/>
      <path d="M50 4 L55 24 H45 Z" transform="rotate(90 50 50)"/>
      <path d="M50 4 L55 24 H45 Z" transform="rotate(135 50 50)"/>
      <path d="M50 4 L55 24 H45 Z" transform="rotate(180 50 50)"/>
      <path d="M50 4 L55 24 H45 Z" transform="rotate(225 50 50)"/>
      <path d="M50 4 L55 24 H45 Z" transform="rotate(270 50 50)"/>
      <path d="M50 4 L55 24 H45 Z" transform="rotate(315 50 50)"/>
      <path fill-rule="evenodd" d="M50 50 m-18 0 a18 18 0 1 0 36 0 a18 18 0 1 0 -36 0 M60 46 m-15 0 a15 15 0 1 0 30 0 a15 15 0 1 0 -30 0"/>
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
