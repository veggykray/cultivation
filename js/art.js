// Sigils and tier marks. Portraits live in js/portraits.js (Polaroid plates, not drawn faces).
import { rng } from './engine.js';
import { CONFIG } from './config.js';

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
