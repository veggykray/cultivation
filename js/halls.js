// Hall identity, living-follower count, and capacity from the owned base.
// New cults start on the pavement at 6. The best owned property sets the ceiling.
// The back room and Reserve quarters still add living beds. Old saves keep a legacy floor.
import { CONFIG } from './config.js';
import { BASE_FOLLOWER_CAP, PROPERTY_ABSOLUTE_CAP, propertyLivingCap, usesPropertyLadder } from './properties.js';

export const SCHEMA_VERSION = CONFIG.population?.schemaVersion || 2;

export function hallIdOf(cult, uid) {
  return cult?.hallId || cult?.uid || uid || null;
}

export function isLiving(m) {
  return !!m && m.status !== 'deceased' && m.status !== 'retired';
}

export function isAwayOnJob(m) {
  return !!m && !!m.jobId;
}

export function livingMembers(members) {
  return (members || []).filter(isLiving);
}

export function livingCount(members) {
  return livingMembers(members).length;
}

export function hallTierOf(cult) {
  const t = cult?.hallTier;
  if (Number.isFinite(t)) return Math.max(0, Math.min(3, t | 0));
  return 0;
}

export function roomLivingBonus(cult) {
  const rooms = cult?.rooms || {};
  return 2 * (rooms.meeting || 0) + 2 * (rooms.quarters || 0);
}

export function oldHallLivingCap(cult) {
  const tiers = CONFIG.population?.tiers || [12, 20, 35, 50];
  const abs = 50;
  const cap = tiers[hallTierOf(cult)] ?? tiers[0];
  return Math.min(abs, cap + roomLivingBonus(cult));
}

export function livingCap(cult) {
  const rooms = roomLivingBonus(cult);
  if (usesPropertyLadder(cult)) {
    const abs = CONFIG.population?.absoluteCap || PROPERTY_ABSOLUTE_CAP;
    const prop = propertyLivingCap(cult);
    const legacy = Number.isFinite(cult?.legacyLivingCap) ? cult.legacyLivingCap : 0;
    return Math.min(abs, Math.max(prop + rooms, legacy, BASE_FOLLOWER_CAP));
  }
  return oldHallLivingCap(cult);
}

export function nextHallTier(cult) {
  if (usesPropertyLadder(cult)) return null;
  const tier = hallTierOf(cult);
  if (tier >= 3) return null;
  const costs = CONFIG.population?.expandCost || [8, 14, 22];
  const tiers = CONFIG.population?.tiers || [12, 20, 35, 50];
  const names = CONFIG.population?.tierNames || ['Back Room', 'Side Rooms', 'The Long Hall', 'Fifty Souls'];
  return { from: tiers[tier], to: tiers[tier + 1], cost: costs[tier], name: names[tier + 1], tier: tier + 1 };
}

export function bedsFor(cult) {
  const living = livingCap(cult);
  const rooms = cult?.rooms || {};
  const extraReserve = 2 * (rooms.quarters || 0);
  let activeWant = (CONFIG.rosterBase || 12) + 2 * (rooms.meeting || 0);
  if (extraReserve) activeWant = Math.min(activeWant, Math.max(0, living - extraReserve));
  const reserveWant = (CONFIG.reserveBase || 6) + extraReserve;
  let active = Math.min(living, activeWant);
  let reserve = Math.min(Math.max(0, living - active), reserveWant);
  if (active + reserve < living) {
    const spare = living - active - reserve;
    reserve += spare;
  }
  const abs = usesPropertyLadder(cult)
    ? (CONFIG.population?.absoluteCap || PROPERTY_ABSOLUTE_CAP)
    : 50;
  return {
    living,
    active,
    reserve,
    protectedSlots: (CONFIG.protectedStarters || 3) + (rooms.reliquary || 0),
    doctrineSlots: null,
    hallTier: hallTierOf(cult),
    absoluteCap: abs,
    overCap: false,
  };
}

export function occupancy(cult, members) {
  const living = livingMembers(members);
  const cap = bedsFor(cult);
  const count = living.length;
  const grandfathered = !!(cult?.overCapGrandfathered || count > cap.living);
  return {
    ...cap,
    count,
    free: Math.max(0, cap.living - count),
    full: count >= cap.living,
    overCap: count > cap.living,
    grandfathered,
    label: `${count} / ${cap.living}`,
    warn: count >= (CONFIG.population?.warnAt || 78) || count >= cap.living,
  };
}

export function canAdmit(cult, members, n = 1) {
  const occ = occupancy(cult, members);
  const abs = occ.absoluteCap;
  if (occ.grandfathered && occ.overCap) return { ok: false, code: 'over_cap', msg: `This hall is over its living cap (${occ.label}). Retire someone, buy a bigger base, or build The back room or Reserve quarters, before taking anyone else in.`, occ };
  if (occ.count + n > occ.living) return { ok: false, code: 'full', msg: `The hall is full (${occ.label}). Retire a follower, buy a bigger base, or build The back room or Reserve quarters, before taking anyone else in.`, occ };
  if (occ.count + n > abs) return { ok: false, code: 'ceiling', msg: `This hall cannot take another living follower past ${abs}.`, occ };
  return { ok: true, occ };
}

export function slotForLiving(cult, living) {
  const cap = bedsFor(cult);
  const active = living.filter(m => m.slot === 'active').length;
  const reserve = living.filter(m => m.slot === 'reserve').length;
  if (active < cap.active) return 'active';
  if (reserve < cap.reserve) return 'reserve';
  if (living.length < cap.living) return 'reserve';
  return null;
}

export function defaultHallFields(uid, extra = {}) {
  return {
    hallId: uid,
    controllerAccountId: uid,
    parentHallId: null,
    hallTier: 0,
    faithId: null,
    faithState: 'unaligned',
    faithHistory: [],
    ordinationState: 'none',
    firstPriestId: null,
    convocationPending: false,
    startingZone: extra.startingZone || 'halifax',
    unlockedZones: extra.unlockedZones || [extra.startingZone || 'halifax'],
    schemaVersion: SCHEMA_VERSION,
    overCapGrandfathered: false,
    departments: {},
    ...extra,
  };
}

export function accountDoc(uid, hallId = uid) {
  return {
    accountId: uid,
    rootHallId: hallId,
    ownedHallIds: [hallId],
    activeHallPreference: hallId,
    slotUnlocks: 1,
    schemaVersion: SCHEMA_VERSION,
  };
}
