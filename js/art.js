// Sigils and tier marks, plus a procedural plate used only when a Polaroid
// fails to load or a member has no photograph yet.
import { rng } from './engine.js';
import { CONFIG } from './config.js';

const SKIN = ['#f1d3b8', '#e6bc98', '#d4a07a', '#b77c55', '#8f5a3a', '#6b4029', '#4a2c1d', '#f4dccb', '#c58f69'];
const HAIR = ['#1c1410', '#3b2516', '#6a4428', '#a06a3a', '#c9a06a', '#8a8a86', '#d9d4cc', '#4a1f17', '#2a2a2a'];
const CLOTH = ['#5a2a2f', '#2f3b33', '#4c3b26', '#283447', '#5d4a2c', '#3b2a3f', '#6b5a3a', '#30302c'];
const BG = { common: ['#3a3630', '#5d5649'], uncommon: ['#26382a', '#516b4c'], rare: ['#1e2d40', '#46638a'], epic: ['#2c1e38', '#6a4a86'], legendary: ['#3d2a10', '#9a7130'], mythic: ['#3a1218', '#8d2f3a'] };

export function portraitSVG(seed, rarity = 'common', hood = false) {
  const r = rng('portrait:' + seed);
  const skin = r.pick(SKIN), hair = r.pick(HAIR), cloth = r.pick(CLOTH), cloth2 = r.pick(CLOTH);
  const [b1, b2] = BG[rarity] || BG.common;
  const id = 'p' + (seed >>> 0).toString(36) + r.int(0, 1e6);
  const faceW = 30 + r.int(0, 10), faceH = 40 + r.int(0, 8), jaw = r.int(0, 8);
  const cx = 60, cy = 62;
  const hairStyle = r.int(0, 6), collar = r.int(0, 3), glasses = r() < 0.3, beard = r() < 0.25, moustache = !beard && r() < 0.2;
  const eyeY = cy - 2, eyeDx = faceW * 0.38, brow = r.int(-2, 2);
  const face = `M${cx - faceW / 2} ${cy - faceH / 2 + 8} Q${cx - faceW / 2} ${cy - faceH / 2} ${cx} ${cy - faceH / 2} Q${cx + faceW / 2} ${cy - faceH / 2} ${cx + faceW / 2} ${cy - faceH / 2 + 8} L${cx + faceW / 2 - 1} ${cy + 8} Q${cx + faceW / 2 - jaw} ${cy + faceH / 2} ${cx} ${cy + faceH / 2 + 2} Q${cx - faceW / 2 + jaw} ${cy + faceH / 2} ${cx - faceW / 2 + 1} ${cy + 8} Z`;
  const top = cy - faceH / 2;
  const hairs = [
    `M${cx - faceW / 2 - 6} ${cy + 18} Q${cx - faceW / 2 - 10} ${top - 14} ${cx} ${top - 12} Q${cx + faceW / 2 + 10} ${top - 14} ${cx + faceW / 2 + 6} ${cy + 18} L${cx + faceW / 2} ${cy - 6} Q${cx} ${top + 4} ${cx - faceW / 2} ${cy - 6} Z`,
    `M${cx - faceW / 2 - 3} ${cy - 4} Q${cx - faceW / 2 - 4} ${top - 10} ${cx + 4} ${top - 8} Q${cx + faceW / 2 + 5} ${top - 6} ${cx + faceW / 2 + 2} ${cy - 6} Q${cx + 6} ${top + 2} ${cx - faceW / 2 - 3} ${cy - 4} Z`,
    `M${cx} ${top + 22} m-${faceW / 2 + 14} 0 a${faceW / 2 + 14} ${faceH / 2 + 4} 0 1 1 ${faceW + 28} 0 Q${cx} ${top - 2} ${cx - faceW / 2 - 14} ${top + 22} Z`,
    `M${cx - faceW / 2 - 1} ${cy - 8} Q${cx - 4} ${top - 6} ${cx + faceW / 2 + 1} ${cy - 8} Q${cx} ${top + 6} ${cx - faceW / 2 - 1} ${cy - 8} Z`,
    `M${cx - faceW / 2 - 8} ${cy + 34} Q${cx - faceW / 2 - 12} ${top - 12} ${cx} ${top - 10} Q${cx + faceW / 2 + 12} ${top - 12} ${cx + faceW / 2 + 8} ${cy + 34} L${cx + faceW / 2 - 1} ${cy - 2} Q${cx} ${top + 2} ${cx - faceW / 2 + 1} ${cy - 2} Z`,
    ``,
    `M${cx - faceW / 2 - 2} ${cy - 4} Q${cx - faceW / 2} ${top - 8} ${cx} ${top - 6} Q${cx + faceW / 2} ${top - 8} ${cx + faceW / 2 + 2} ${cy - 4} Q${cx} ${top - 1} ${cx - faceW / 2 - 2} ${cy - 4} Z`,
  ];
  const collars = [
    `<path d="M${cx - 12} 112 L${cx} 128 L${cx + 12} 112 Z" fill="${cloth2}"/>`,
    `<path d="M${cx - 16} 108 L${cx - 2} 132 L${cx - 22} 136 Z M${cx + 16} 108 L${cx + 2} 132 L${cx + 22} 136 Z" fill="${cloth2}"/><path d="M${cx - 6} 110 L${cx} 124 L${cx + 6} 110 Z" fill="#e8dcc4"/>`,
    `<rect x="${cx - 13}" y="102" width="26" height="12" rx="5" fill="${cloth}" stroke="#0004"/>`,
    `<path d="M${cx - 20} 108 Q${cx} 124 ${cx + 20} 108 L${cx + 16} 118 Q${cx} 132 ${cx - 16} 118 Z" fill="${cloth2}"/>`,
  ];
  const eye = x => `<ellipse cx="${x}" cy="${eyeY}" rx="3.2" ry="2.1" fill="#f4efe4"/><circle cx="${x}" cy="${eyeY}" r="1.6" fill="#1a1410"/>`;
  return `<svg viewBox="0 0 120 150" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Portrait">
<defs><radialGradient id="${id}g" cx="40%" cy="30%" r="80%"><stop offset="0" stop-color="${b2}"/><stop offset="1" stop-color="${b1}"/></radialGradient>
<filter id="${id}n"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="${r.int(1, 99)}"/><feColorMatrix values="0 0 0 0 .5 0 0 0 0 .42 0 0 0 0 .3 0 0 0 .38 0"/><feComposite in2="SourceGraphic" operator="in"/></filter>
<linearGradient id="${id}l" x1="0" x2="1"><stop offset="0" stop-color="#ffd58a" stop-opacity=".28"/><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></linearGradient></defs>
<rect width="120" height="150" fill="url(#${id}g)"/>
${hood ? `<path d="M${cx - 44} 150 Q${cx - 46} 40 ${cx} 22 Q${cx + 46} 40 ${cx + 44} 150 Z" fill="${cloth}"/>` : ''}
<path d="M${cx - 46} 150 Q${cx - 44} 112 ${cx} 106 Q${cx + 44} 112 ${cx + 46} 150 Z" fill="${cloth}"/>
${collars[collar]}
<rect x="${cx - 8}" y="${cy + faceH / 2 - 6}" width="16" height="${118 - cy - faceH / 2}" fill="${skin}"/><path d="M${cx - 8} ${cy + faceH / 2} h16 v6 q-8 4 -16 0z" fill="#0002"/>
<path d="${hairs[hairStyle] && hairStyle === 2 ? hairs[2] : ''}" fill="${hair}"/>
<path d="${face}" fill="${skin}"/>
<path d="${hairStyle !== 2 ? hairs[hairStyle] : ''}" fill="${hair}"/>
<path d="M${cx - eyeDx - 4} ${eyeY - 6 + brow} q4 -2 8 0 M${cx + eyeDx - 4} ${eyeY - 6 - brow} q4 -2 8 0" stroke="${hair}" stroke-width="1.8" fill="none" stroke-linecap="round"/>
${eye(cx - eyeDx)}${eye(cx + eyeDx)}
${glasses ? `<g fill="none" stroke="#2b2118" stroke-width="1.4"><rect x="${cx - eyeDx - 7}" y="${eyeY - 6}" width="13" height="11" rx="4"/><rect x="${cx + eyeDx - 6}" y="${eyeY - 6}" width="13" height="11" rx="4"/><path d="M${cx - eyeDx + 6} ${eyeY - 1} h${2 * eyeDx - 12}"/></g>` : ''}
<path d="M${cx} ${eyeY + 2} q-3 9 0 11" stroke="#0003" stroke-width="1.6" fill="none"/>
<path d="M${cx - 7} ${cy + faceH / 2 - 12} q7 ${r.int(1, 4)} 14 0" stroke="#5a2a22" stroke-width="1.8" fill="none" stroke-linecap="round"/>
${beard ? `<path d="M${cx - faceW / 2 + 2} ${cy + 6} Q${cx - faceW / 2 + 4} ${cy + faceH / 2 + 8} ${cx} ${cy + faceH / 2 + 10} Q${cx + faceW / 2 - 4} ${cy + faceH / 2 + 8} ${cx + faceW / 2 - 2} ${cy + 6} Q${cx} ${cy + faceH / 2 - 4} ${cx - faceW / 2 + 2} ${cy + 6} Z" fill="${hair}"/>` : ''}
${moustache ? `<path d="M${cx - 9} ${cy + faceH / 2 - 14} q9 -5 18 0 q-9 3 -18 0Z" fill="${hair}"/>` : ''}
<rect width="120" height="150" fill="url(#${id}l)"/>
<rect width="120" height="150" filter="url(#${id}n)"/>
</svg>`;
}

export const SIGILS = 8;
export function sigilSVG(n, color = '#d8b46a', size = 40) {
  const r = rng('sigil:' + n);
  const sides = [3, 4, 5, 6, 7, 8, 3, 5][n % 8];
  const pts = Array.from({ length: sides }, (_, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / sides; return [50 + 30 * Math.cos(a), 50 + 30 * Math.sin(a)]; });
  const star = sides >= 5 && n % 2 ? pts.map((_, i) => pts[(i * 2) % sides]) : pts;
  const lines = Array.from({ length: 3 }, () => { const a = r() * 6.28; return `M50 50 L${50 + 44 * Math.cos(a)} ${50 + 44 * Math.sin(a)}`; }).join(' ');
  return `<svg viewBox="0 0 100 100" width="${size}" height="${size}" aria-hidden="true"><g fill="none" stroke="${color}" stroke-width="4" stroke-linejoin="round"><circle cx="50" cy="50" r="44"/><path d="M${star.map(p => p.join(' ')).join(' L')} Z"/><path d="${lines}" stroke-width="2.5" opacity=".7"/><circle cx="50" cy="50" r="${6 + (n % 3) * 3}" fill="${color}" stroke="none"/></g></svg>`;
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
