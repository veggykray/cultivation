// Towns as turf. Unlocking stays on the old milestones. Holding a town is a
// separate claim: most of its spots, and its Seat of Power.
import { TOWN_ZONES, zoneIdForAnchor } from './towns.js';
import { landmarkTier } from './landmarks.js';

export const TOWN_SEATS = {
  halifax: 'b-halifax-minster',
  huddersfield: 'b-huddersfield-town-hall',
  hebden: 'p-hardcastle-crags',
  todmorden: 'p-stoodley-pike-monument',
  brighouse: 'b-brighouse-town-hall',
  sowerby: 'b-sowerby-bridge-old-town-hall',
  holmfirth: 'b-holmfirth-civic-hall',
  kirkburton: 'p-emley-moor-transmitting-station',
  dewsbury: 'b-dewsbury-minster',
  bradford: 'b-bradford-cathedral',
};

export const TOWN_KIND = {
  halifax: 'mill',
  huddersfield: 'mill',
  hebden: 'moor',
  todmorden: 'moor',
  brighouse: 'mill',
  sowerby: 'mill',
  holmfirth: 'moor',
  kirkburton: 'moor',
  dewsbury: 'mill',
  bradford: 'mill',
};

export const TOWN_PERK = {
  mill: { id: 'mill', name: 'Mill town', text: 'A held mill town brings £20 Cash each day.', cash: 20, occult: 0 },
  moor: { id: 'moor', name: 'Moorland village', text: 'A held moorland town adds +1 Occult while you keep it.', cash: 0, occult: 1 },
};

export function townSeatId(zoneId) {
  return TOWN_SEATS[zoneId] || null;
}

export function townKind(zoneId) {
  return TOWN_KIND[zoneId] || 'mill';
}

export function townPerk(zoneId) {
  return TOWN_PERK[townKind(zoneId)] || TOWN_PERK.mill;
}

export function spotsInZone(anchors, zoneId) {
  return (anchors || []).filter(a => zoneIdForAnchor(a) === zoneId);
}

export function townControl(zoneId, { anchors = [], turf = [], uid } = {}) {
  const zone = TOWN_ZONES.find(z => z.id === zoneId) || TOWN_ZONES[0];
  const spots = spotsInZone(anchors, zone.id);
  const holdOf = id => {
    if (Array.isArray(turf)) return turf.find(t => t.anchorId === id)?.holder || null;
    return turf?.[id]?.holder || turf?.[id]?.uid || null;
  };
  const mine = spots.filter(a => holdOf(a.id) === uid);
  const seatId = townSeatId(zone.id);
  const seatHeld = !!(seatId && holdOf(seatId) === uid);
  const need = Math.max(1, Math.ceil(spots.length / 2));
  const held = mine.length >= need && seatHeld;
  const rivalHolds = {};
  for (const a of spots) {
    const h = holdOf(a.id);
    if (h && h !== uid) rivalHolds[h] = (rivalHolds[h] || 0) + 1;
  }
  return {
    id: zone.id,
    name: zone.name,
    spots: spots.length,
    held: mine.length,
    need,
    seatId,
    seatHeld,
    heldTown: held,
    kind: townKind(zone.id),
    perk: townPerk(zone.id),
    rivalHolds,
    status: held ? 'held' : mine.length ? 'contested' : 'open',
  };
}

export function heldTownsOf(uid, { anchors = [], turf = [] } = {}) {
  return TOWN_ZONES.map(z => townControl(z.id, { anchors, turf, uid })).filter(t => t.heldTown);
}

export function townDailyCash(uid, ctx) {
  return heldTownsOf(uid, ctx).reduce((sum, t) => sum + (t.perk.cash || 0), 0);
}

export function townOccultBonus(uid, ctx) {
  return heldTownsOf(uid, ctx).reduce((sum, t) => sum + (t.perk.occult || 0), 0);
}

export function townStatusLine(ctrl) {
  if (!ctrl) return '';
  if (ctrl.heldTown) return `Held · ${ctrl.held}/${ctrl.spots} spots · Seat kept · ${ctrl.perk.name}`;
  if (ctrl.held) return `${ctrl.held}/${ctrl.spots} spots · need ${ctrl.need} and the Seat of Power`;
  return `Unheld · ${ctrl.spots} spots · Seat of Power still open`;
}

export function rivalPressure(playerHeld, heldTownCount) {
  const spots = Math.max(0, playerHeld | 0);
  const towns = Math.max(0, heldTownCount | 0);
  return {
    harder: spots >= 4 || towns >= 1,
    extraLoss: towns >= 1 ? 1 : 0,
    preferHeldTown: towns >= 1 || spots >= 3,
  };
}

export function seatAnchor(anchors, zoneId) {
  const id = townSeatId(zoneId);
  return (anchors || []).find(a => a.id === id) || null;
}

export function isTownSeat(anchor) {
  if (!anchor) return false;
  return Object.values(TOWN_SEATS).includes(anchor.id) || landmarkTier(anchor) === 'seat';
}
