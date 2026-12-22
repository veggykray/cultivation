// Seats, boot space, and a fast motor when the nick or a rival turn up.
// The party rides the best motor in the yard. Seats limit who can go.
import { formatCash } from './vehicles.js';
import { FOOT, transportOf, travelSeats, travelSpeed } from './travel.js';
import { rng } from './engine.js';

export const FOOT_BOOT = 4;
export const CASH_PER_BOOT = 25;
export const GEAR_BOOT = 2;

const BOOT_BY_ID = {
  foot: 4,
  'raleigh-twenty': 5,
  'dawes-tandem': 6,
  'puch-maxi': 5,
  'bsa-sidecar': 7,
  'reliant-robin': 7,
  'bond-bug': 6,
  'milk-float': 9,
  'austin-allegro': 10,
  'morris-marina': 9,
  'bedford-cf-tannoy': 12,
  'ford-transit-mk1': 16,
  'land-rover-s3': 14,
  'ford-cortina-mk3': 10,
  'rover-p6-v8': 11,
  'daimler-hearse': 12,
  'bedford-val-coach': 20,
};

export function bootOf(cult) {
  const ride = transportOf(cult);
  if (!ride || ride.id === 'foot') return FOOT_BOOT;
  return BOOT_BY_ID[ride.id] || Math.max(FOOT_BOOT, (ride.seats || 1) + 3);
}

export function bootCashCap(cult) {
  return bootOf(cult) * CASH_PER_BOOT;
}

export function seatsFor(cult) {
  return Math.max(1, travelSeats(cult) || 1);
}

export function partyCap(cult, hardMax = 3) {
  return Math.max(1, Math.min(hardMax, seatsFor(cult)));
}

export function partyFits(cult, count, hardMax = 3) {
  const n = Math.max(0, count | 0);
  const cap = partyCap(cult, hardMax);
  if (n < 1) return { ok: false, code: 'empty', cap, seats: seatsFor(cult), msg: 'Send at least one follower. The seats still have to be filled.' };
  if (n > seatsFor(cult)) {
    return {
      ok: false,
      code: 'seats',
      cap,
      seats: seatsFor(cult),
      msg: `The ${rideName(cult)} has ${seatsFor(cult)} seat${seatsFor(cult) === 1 ? '' : 's'}. ${n} cannot all go.`,
    };
  }
  if (n > hardMax) {
    return { ok: false, code: 'hand', cap, seats: seatsFor(cult), msg: `Send between 1 and ${hardMax}.` };
  }
  return { ok: true, cap, seats: seatsFor(cult) };
}

function rideName(cult) {
  const ride = transportOf(cult);
  if (!ride || ride.id === 'foot') return 'walk';
  return ride.badge || ride.name || 'motor';
}

export function crewLine(cult) {
  const seats = seatsFor(cult);
  const boot = bootOf(cult);
  const ride = transportOf(cult) || FOOT;
  return `${ride.badge || ride.name}: ${seats} seat${seats === 1 ? '' : 's'}, boot ${boot} (${formatCash(bootCashCap(cult))}).`;
}

export function applyBootToHaul(cult, cash, gear = []) {
  const boot = bootOf(cult);
  const pieces = Array.isArray(gear) ? gear.filter(Boolean) : [];
  const keptGear = [];
  let used = 0;
  for (const piece of pieces) {
    if (used + GEAR_BOOT > boot) break;
    keptGear.push(piece);
    used += GEAR_BOOT;
  }
  const cashRoom = Math.max(0, boot - used) * CASH_PER_BOOT;
  const brought = Math.max(0, Math.min(Math.round(Number(cash) || 0), cashRoom));
  const left = Math.max(0, Math.round(Number(cash) || 0) - brought);
  return {
    boot,
    cash: brought,
    leftBehind: left,
    gear: keptGear,
    droppedGear: pieces.slice(keptGear.length),
    cashRoom,
  };
}

export function getawayChance(cult) {
  const speed = travelSpeed(cult) || 1;
  if (speed <= 1.05) return 0;
  if (speed < 2) return 0.12;
  if (speed < 3.2) return 0.22;
  if (speed < 4.5) return 0.32;
  if (speed < 6) return 0.42;
  return 0.52;
}

export function resolveGetaway(cult, seed) {
  const chance = getawayChance(cult);
  if (!chance) return { slipped: false, chance, roll: 1 };
  const roll = rng(String(seed || 'getaway'))();
  return { slipped: roll < chance, chance, roll };
}

export function getawayLine(cult) {
  const chance = getawayChance(cult);
  if (!chance) return 'On foot there is no slipping away. A faster motor helps when the nick or a rival turn up.';
  const pct = Math.round(chance * 100);
  return `A fast motor helps you slip away: ${pct}% if the nick or a rival turn up.`;
}
