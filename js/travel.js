// Visual map walking: the party has a place on the parish sheet, and travel
// time follows the best ride in The Yard. No phone GPS is involved.
import { dist } from './engine.js';
import { ownedVehicleIds, vehicleById } from './vehicles.js';

export const FOOT = {
  id: 'foot',
  name: 'On foot',
  badge: 'On foot',
  seats: 1,
  speed: 1,
};

export const ARRIVE_M = 100;

export function transportOf(cult) {
  let best = FOOT;
  for (const id of ownedVehicleIds(cult)) {
    const vehicle = vehicleById(id);
    if (vehicle && (vehicle.speed || 0) > best.speed) best = vehicle;
  }
  return best;
}

export function travelBadge(cult) {
  return transportOf(cult).badge || transportOf(cult).name || FOOT.badge;
}

export function travelSeats(cult) {
  return transportOf(cult).seats || 1;
}

export function travelSpeed(cult) {
  return transportOf(cult).speed || 1;
}

export function travelDurationMs(from, to, cult, { reduced = false } = {}) {
  if (!from || !to) return 0;
  const d = dist(from, to);
  if (d < 8) return 0;
  if (reduced) return 0;
  const speed = Math.max(1, travelSpeed(cult));
  const metresPerSecond = 820 * speed;
  const raw = (d / metresPerSecond) * 1000;
  const minMs = Math.max(700, 2000 / speed);
  const maxMs = Math.max(2600, 12000 / Math.sqrt(speed));
  return Math.round(Math.max(minMs, Math.min(maxMs, raw)));
}

export function lerpPos(from, to, t) {
  const u = Math.max(0, Math.min(1, Number(t) || 0));
  return {
    E: from.E + (to.E - from.E) * u,
    N: from.N + (to.N - from.N) * u,
  };
}

export function arrivedAt(pos, dest, radius = ARRIVE_M) {
  if (!pos || !dest) return false;
  return dist(pos, dest) <= (dest.radius || radius);
}

export function partyPosFromSave(cult, fallback) {
  const saved = cult?.mapPos;
  if (saved && Number.isFinite(saved.E) && Number.isFinite(saved.N)) {
    return { E: saved.E, N: saved.N };
  }
  if (fallback && Number.isFinite(fallback.E) && Number.isFinite(fallback.N)) {
    return { E: fallback.E, N: fallback.N };
  }
  return null;
}
