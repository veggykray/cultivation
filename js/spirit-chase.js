// Spirit Chase rules. First-person mill-passage hunt after a held Ouija sitting.
// Pure helpers so Node tests can check difficulty, quarry, and catch settlement
// without a canvas.

import { CHASE_MAZES } from './spirit-chase-mazes.js';
import { ouijaNameOf, spiritById, spiritByOuijaName } from './spirits.js';

export const CHASE_FLEE_SFX = 'assets/audio/spirit-flee.mp3';
export const CHASE_MUSIC_TRACK = 'assets/audio/spirit-chase.mp3';

export const CHASE_LEVELS = Object.freeze([
  { id: 0, name: 'Square', maze: 0, tint: 'sodium' },
  { id: 1, name: 'Cross', maze: 1, tint: 'mill' },
  { id: 2, name: 'Ring', maze: 2, tint: 'chapel' },
  { id: 3, name: 'Round', maze: 3, tint: 'night' },
]);

export function chaseDifficulty(rarity) {
  const tier = String(rarity || 'epic');
  if (tier === 'mythic') {
    return { rarity: 'mythic', maze: 3, limit: 46, herSpeed: 11.1, runs: 5, linger: 3.1, walk: 3.55, label: 'Mythic' };
  }
  if (tier === 'legendary') {
    return { rarity: 'legendary', maze: 2, limit: 54, herSpeed: 10.0, runs: 5, linger: 3.6, walk: 3.7, label: 'Legendary' };
  }
  if (tier === 'rare') {
    return { rarity: 'rare', maze: 0, limit: 64, herSpeed: 8.0, runs: 4, linger: 4.6, walk: 3.85, label: 'Rare' };
  }
  return { rarity: 'epic', maze: 0, limit: 62, herSpeed: 8.6, runs: 4, linger: 4.4, walk: 3.8, label: 'Epic' };
}

export function chaseMaze(index) {
  const maze = CHASE_MAZES[Math.max(0, Math.min(CHASE_MAZES.length - 1, Number(index) || 0))];
  return maze;
}

export function chaseQuarryFromWord(word, spirit) {
  if (spirit?.id) return spiritById(spirit.id) || spirit;
  return spiritByOuijaName(word);
}

export function chaseObjective(spirit) {
  const name = spirit?.name || 'the spirit';
  const plate = ouijaNameOf(spirit) || name;
  return `Catch ${name} before the lamp dies. The glass spelled ${plate}. Follow the smoke trail.`;
}

export function chaseCaughtCopy(spirit) {
  const name = spirit?.name || 'The spirit';
  return `${name} is cornered. The Polaroid takes. They have a place in the hall.`;
}

export function chaseEscapedCopy(spirit) {
  const name = spirit?.name || 'The spirit';
  return `${name} slipped the mill passages. The sitting still leaves a consolation on the papers.`;
}

export function settleChaseCatch({ spirit, caught, hallFull = false, alreadyOwned = false } = {}) {
  if (!spirit) return { ok: false, caught: false, grant: false, msg: 'No quarry was named.' };
  if (!caught) {
    return { ok: true, caught: false, grant: false, consolation: true, spirit, msg: chaseEscapedCopy(spirit) };
  }
  if (alreadyOwned) {
    return { ok: true, caught: true, grant: false, spirit, msg: `${spirit.name} is already in the hall. The plate is kept.` };
  }
  if (hallFull) {
    return { ok: true, caught: true, grant: false, full: true, spirit, msg: `The hall is full. ${spirit.name} will not take a place tonight.` };
  }
  return { ok: true, caught: true, grant: true, spirit, msg: chaseCaughtCopy(spirit) };
}
