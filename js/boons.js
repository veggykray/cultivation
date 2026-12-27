// Day-1 boons from the chosen leader style and the doctrines the hall holds.
import { leaderPlay } from './leaders.js';

export function hasDoctrine(cult, id) {
  return (cult?.doctrines || []).includes(id);
}

export function occultBoon(cult) {
  let n = leaderPlay(cult).seanceBonus || 0;
  if (hasDoctrine(cult, 'knowledge')) n += 2;
  return n;
}

export function travelHourBonus(cult) {
  let n = leaderPlay(cult).travelHoursBonus || 0;
  if (hasDoctrine(cult, 'open-mile')) n += 2;
  return n;
}

export function approachBonus(cult) {
  return leaderPlay(cult).approachBonus || 0;
}

export function heatGainScale(cult) {
  let scale = 1;
  if (leaderPlay(cult).heatSlow) scale *= 0.65;
  if (hasDoctrine(cult, 'secrecy')) scale *= 0.65;
  return scale;
}

export function walkFogScale(cult) {
  return leaderPlay(cult).wideFog ? 1.4 : 1;
}
