// Visual map walking, and the shared-clock daylight it spends.
// Travel time on the sheet is cosmetic. The hours budget is the same world day
// as approaches, so solo and any later multiplayer keep one set of rules.
import { CONFIG } from './config.js';
import { dist, rarityIndex } from './engine.js';
import { dayKeyFromDay } from './pace.js';
import { zoneIdForAnchor } from './towns.js';
import { ownedVehicleIds, vehicleById } from './vehicles.js';
import { footHoursFactor } from './weapons.js';
import { travelHourBonus } from './boons.js';

export const FOOT = {
  id: 'foot',
  name: 'On foot',
  badge: 'On foot',
  seats: 1,
  speed: 1,
};

export const ARRIVE_M = 100;

const RATES = CONFIG.travel || {};
export const TRAVEL_HOURS_BUDGET = RATES.hoursPerDay ?? 12;
export const FOOT_REACH_M = RATES.footReachM ?? 2500;
export const MOOR_CASH_RATE = RATES.moorCash ?? 0.35;
export const MOOR_RARITY_STEPS = RATES.moorRaritySteps ?? 1;

export const DAYLIGHT_ON_FOOT = 'Not enough daylight left on foot — come back tomorrow, or buy a motor in The Yard.';

export const TIER_NOTICE = {
  foot: '',
  wheels: 'Calder Valley road — needs a pushbike or better',
  motor: 'High moorland — needs a car, van, or Land Rover',
  'long-haul': 'Across the Riding — needs a van, Land Rover, or coach',
};

export const ACCESS_BADGE = {
  wheels: 'Valley roads',
  motor: 'Moors & reservoirs',
  'long-haul': 'All West Riding',
};

export const MOOR_HAUL_NOTE = 'Richer haul and rarer strangers wait up here. One step rarer, and 35% more Cash when you gather or investigate.';

export const ACCESS_ORDER = ['foot', 'wheels', 'motor', 'long-haul'];

// Pushbikes and anything on fewer than four wheels. They open the valley, not the moor.
const WHEELS_IDS = new Set([
  'raleigh-twenty', 'dawes-tandem', 'puch-maxi', 'bsa-sidecar', 'reliant-robin', 'bond-bug',
  'triumph-bonneville',
]);
const BIKE_IDS = new Set(['raleigh-twenty', 'dawes-tandem']);
const LIGHT_IDS = new Set(['puch-maxi', 'bsa-sidecar', 'reliant-robin', 'bond-bug', 'triumph-bonneville']);
// Bigger motors that will do the far Riding as well as the moor.
const LONG_HAUL_IDS = new Set([
  'ford-transit-mk1', 'land-rover-s3', 'bedford-val-coach', 'daimler-hearse',
  'vw-type2-camper', 'bedford-tk-lorry', 'range-rover-classic', 'leyland-national-bus',
]);

const TRAVEL_SHORT = {
  'raleigh-twenty': 'Raleigh',
  'dawes-tandem': 'Tandem',
  'puch-maxi': 'Moped',
  'bsa-sidecar': 'Sidecar',
  'reliant-robin': 'Robin',
  'bond-bug': 'Bug',
  'milk-float': 'Float',
  'austin-allegro': 'Allegro',
  'morris-marina': 'Marina',
  'bedford-cf-tannoy': 'Tannoy',
  'ford-transit-mk1': 'Transit',
  'land-rover-s3': 'Land Rover',
  'ford-cortina-mk3': 'Cortina',
  'rover-p6-v8': 'Rover',
  'daimler-hearse': 'Hearse',
  'bedford-val-coach': 'Coach',
  'triumph-bonneville': 'Bonneville',
  'ford-capri-mk1': 'Capri',
  'mini-clubman-estate': 'Clubman',
  'jaguar-xj6-s1': 'Jaguar',
  'citroen-2cv-van': '2CV',
  'vw-type2-camper': 'Camper',
  'morris-minor-van': 'Minor',
  'bedford-tk-lorry': 'TK',
  'hillman-imp': 'Imp',
  'vauxhall-victor-fe': 'Victor',
  'commer-pb-icecream': 'Ice Cream',
  'austin-fx4-taxi': 'Cab',
  'massey-ferguson-135': 'Tractor',
  'range-rover-classic': 'Range Rover',
  'austin-j4-van': 'J4',
  'karrier-bantam-tipper': 'Bantam',
  'triumph-stag': 'Stag',
  'leyland-national-bus': 'National',
};

// Parish centres, OSGB metres. The hq id matches the settlement the cult starts from.
export const TOWN_CENTRES = {
  halifax: { id: 'halifax', name: 'Halifax', hq: 'halifax-calderdale', E: 408020, N: 425151 },
  huddersfield: { id: 'huddersfield', name: 'Huddersfield', hq: 'huddersfield-kirklees', E: 413746, N: 416750 },
  hebden: { id: 'hebden', name: 'Hebden Bridge', hq: 'hebden-bridge-calderdale', E: 399254, N: 427354 },
  todmorden: { id: 'todmorden', name: 'Todmorden', hq: 'todmorden-calderdale', E: 393512, N: 424466 },
  brighouse: { id: 'brighouse', name: 'Brighouse', hq: 'brighouse-calderdale', E: 414147, N: 423206 },
  sowerby: { id: 'sowerby', name: 'Sowerby Bridge', hq: 'sowerby-bridge-calderdale', E: 405248, N: 423248 },
  holmfirth: { id: 'holmfirth', name: 'Holmfirth', hq: 'holmfirth-kirklees', E: 414201, N: 408215 },
  kirkburton: { id: 'kirkburton', name: 'Kirkburton', hq: 'kirkburton-kirklees', E: 419830, N: 412687 },
  dewsbury: { id: 'dewsbury', name: 'Dewsbury', hq: 'dewsbury-kirklees', E: 424517, N: 421670 },
  bradford: { id: 'bradford', name: 'Bradford', hq: 'bradford-bradford', E: 416440, N: 433152 },
};

// Named valley places. A building that clips the 2.5 km circle still wants wheels
// unless it is the cult's own starting town.
const VALLEY_VILLAGES = new Set([
  'wainstalls', 'sowerby bridge', 'mytholmroyd', 'todmorden', 'hebden bridge',
  'brighouse', 'elland', 'holmfirth', 'meltham',
]);

const MOORLAND_IDS = new Set([
  'p-stoodley-pike-monument',
  'p-emley-moor-transmitting-station',
  'p-ogden-water-woods',
  'p-hardcastle-crags',
  'p-castle-carr',
  'p-castle-hill-victoria-tower-almondbury',
  'p-holme-styes-wood',
]);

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

function asVehicle(vehicle) {
  if (!vehicle) return FOOT;
  if (typeof vehicle === 'string') {
    if (vehicle === 'foot') return FOOT;
    return vehicleById(vehicle) || FOOT;
  }
  if (vehicle.id === 'foot') return FOOT;
  return vehicle;
}

export function travelClassOf(vehicle) {
  const v = asVehicle(vehicle);
  if (!v || v.id === 'foot') return 'foot';
  if (BIKE_IDS.has(v.id)) return 'bike';
  if (LIGHT_IDS.has(v.id)) return 'light';
  return 'motor';
}

export function hoursPerKm(vehicle) {
  const v = asVehicle(vehicle);
  const cls = travelClassOf(v);
  if (cls === 'foot') return RATES.footPerKm ?? 1.2;
  if (cls === 'bike') return RATES.bikePerKm ?? 0.45;
  if (cls === 'light') return RATES.lightPerKm ?? 0.22;
  const slow = RATES.motorSlowSpeed ?? 3.25;
  const fast = RATES.motorFastSpeed ?? 7.2;
  const lo = RATES.motorSlow ?? 0.14;
  const hi = RATES.motorFast ?? 0.10;
  const speed = v.speed || slow;
  const t = Math.max(0, Math.min(1, (speed - slow) / (fast - slow)));
  return Math.round((lo - t * (lo - hi)) * 100) / 100;
}

export function minTravelHours(vehicle) {
  const cls = travelClassOf(asVehicle(vehicle));
  if (cls === 'foot') return RATES.footMin ?? 0.25;
  if (cls === 'bike') return RATES.bikeMin ?? 0.2;
  if (cls === 'light') return RATES.lightMin ?? 0.15;
  return RATES.motorMin ?? 0.15;
}

export function roundHours(n) {
  return Math.round((Number(n) || 0) * 100) / 100;
}

export function travelHoursCost(distanceKm, bestVehicle) {
  const km = Number(distanceKm);
  if (!Number.isFinite(km) || km <= 0.008) return 0;
  const vehicle = asVehicle(bestVehicle);
  const raw = Math.max(minTravelHours(vehicle), km * hoursPerKm(vehicle));
  return roundHours(raw);
}

export function journeyHours(from, to, cult) {
  if (!from || !to) return 0;
  const ride = transportOf(cult);
  const hours = travelHoursCost(dist(from, to) / 1000, ride);
  if (!ride || ride.id === 'foot') return roundHours(hours * footHoursFactor(cult));
  return hours;
}

export function formatTravelHours(h) {
  const n = roundHours(h);
  const hundredths = Math.round(n * 100);
  const text = hundredths % 10 === 0 ? n.toFixed(1) : n.toFixed(2);
  return `${text}h`;
}

function travelVerb(vehicle) {
  const cls = travelClassOf(vehicle);
  if (cls === 'foot') return 'Walk';
  if (cls === 'bike' || cls === 'light') return 'Ride';
  return 'Drive';
}

export function travelShortName(vehicle) {
  const v = asVehicle(vehicle);
  if (!v || v.id === 'foot') return '';
  return TRAVEL_SHORT[v.id] || v.badge || v.name || 'motor';
}

export function travelActionLabel(cult, hours) {
  const v = transportOf(cult);
  const verb = travelVerb(v);
  const name = travelShortName(v);
  const who = name ? `${verb} ${name}` : verb;
  return `${who} · ${formatTravelHours(hours)}`;
}

export function daylightMessage(cult) {
  const v = transportOf(cult);
  if (!v || v.id === 'foot') return DAYLIGHT_ON_FOOT;
  const name = travelShortName(v) || 'this motor';
  return `Not enough daylight left in the ${name} — come back tomorrow, or buy a faster motor in The Yard.`;
}

export function travelHoursState(cult, day) {
  const budget = TRAVEL_HOURS_BUDGET + travelHourBonus(cult);
  const same = cult?.travelHoursDay === day;
  const used = same ? roundHours(Math.max(0, cult.travelHoursUsed || 0)) : 0;
  return {
    budget,
    used,
    left: roundHours(Math.max(0, budget - used)),
    day,
    key: dayKeyFromDay(day),
  };
}

export function travelHoursAfford(cult, day, cost) {
  const need = roundHours(cost);
  if (need <= 0) return true;
  const st = travelHoursState(cult, day);
  return Math.round(st.left * 100) >= Math.round(need * 100);
}

export function spendTravelHours(cult, day, cost) {
  const st = travelHoursState(cult, day);
  const need = roundHours(cost);
  if (need <= 0) {
    return { ok: true, ...st, travelHoursDay: cult?.travelHoursDay ?? day, travelHoursUsed: st.used, cost: 0 };
  }
  if (!travelHoursAfford(cult, day, need)) {
    return { ok: false, ...st, cost: need, msg: daylightMessage(cult) };
  }
  const used = roundHours(st.used + need);
  return {
    ok: true,
    travelHoursDay: day,
    travelHoursUsed: used,
    left: roundHours(st.budget - used),
    budget: st.budget,
    day,
    key: st.key,
    cost: need,
  };
}

export function vehicleTierOf(vehicle) {
  const v = asVehicle(vehicle);
  if (!v || v.id === 'foot') return 'foot';
  if (WHEELS_IDS.has(v.id)) return 'wheels';
  if (LONG_HAUL_IDS.has(v.id)) return 'long-haul';
  return 'motor';
}

export function tierRank(tier) {
  const i = ACCESS_ORDER.indexOf(tier);
  return i < 0 ? 0 : i;
}

export function tierAllows(have, need) {
  return tierRank(have) >= tierRank(need);
}

export function bestAccessTier(cult) {
  let best = 'foot';
  for (const id of ownedVehicleIds(cult)) {
    const tier = vehicleTierOf(id);
    if (tierRank(tier) > tierRank(best)) best = tier;
  }
  return best;
}

export function accessBadge(vehicle) {
  return ACCESS_BADGE[vehicleTierOf(vehicle)] || '';
}

export function tierNotice(tier) {
  return TIER_NOTICE[tier] || TIER_NOTICE.wheels;
}

export function resolveStartingTown(startingTown) {
  if (startingTown && typeof startingTown === 'object') {
    const zone = startingTown.startingZone || startingTown.zone || null;
    if (zone && TOWN_CENTRES[zone]) return TOWN_CENTRES[zone];
    const hq = startingTown.hq || null;
    if (hq) {
      const byHq = Object.values(TOWN_CENTRES).find(c => c.hq === hq);
      if (byHq) return byHq;
    }
    return resolveStartingTown(zone || hq || 'halifax');
  }
  const raw = String(startingTown || 'halifax').trim().toLowerCase();
  if (TOWN_CENTRES[raw]) return TOWN_CENTRES[raw];
  const byHq = Object.values(TOWN_CENTRES).find(c => c.hq === raw);
  if (byHq) return byHq;
  const byName = Object.values(TOWN_CENTRES).find(c => c.name.toLowerCase() === raw);
  if (byName) return byName;
  const loose = Object.values(TOWN_CENTRES).find(c => raw.includes(c.name.toLowerCase()));
  return loose || TOWN_CENTRES.halifax;
}

export function isMoorlandAnchor(anchor) {
  if (!anchor) return false;
  if (MOORLAND_IDS.has(anchor.id)) return true;
  const blob = `${anchor.name || ''} ${anchor.town || ''} ${anchor.near || ''}`;
  return /\b(moor|pike|reservoir)\b/i.test(blob) || /ogden water|hardcastle crags|stoodley|emley moor/i.test(blob);
}

function townIsStart(town, start) {
  const t = String(town || '').trim().toLowerCase();
  const n = start.name.toLowerCase();
  if (!t || !n) return false;
  return t === n || t.endsWith(', ' + n);
}

function isDistantRiding(anchor, start) {
  const blob = `${anchor?.town || ''} ${anchor?.name || ''}`;
  if (/\b(bradford|leeds|wakefield|keighley)\b/i.test(blob)) return true;
  let zone = '';
  try { zone = zoneIdForAnchor(anchor); } catch { zone = ''; }
  return zone === 'dewsbury' && start.id !== 'dewsbury';
}

export function requiredVehicleTier(anchor, startingTown) {
  const start = resolveStartingTown(startingTown);
  if (!anchor) return 'foot';
  if (isDistantRiding(anchor, start)) return 'long-haul';
  if (isMoorlandAnchor(anchor)) return 'motor';
  if (townIsStart(anchor.town, start)) return 'foot';
  if (Number.isFinite(anchor.E) && Number.isFinite(anchor.N)) {
    const d = Math.hypot(anchor.E - start.E, anchor.N - start.N);
    const village = String(anchor.town || '').trim().toLowerCase();
    if (d <= FOOT_REACH_M && !VALLEY_VILLAGES.has(village)) return 'foot';
  }
  return 'wheels';
}

export function vehicleAllowsAnchor(cult, anchor) {
  if (!cult || cult.ai || cult.npc) return true;
  return tierAllows(bestAccessTier(cult), requiredVehicleTier(anchor, cult));
}

export function moorlandRarity(tierId, anchor) {
  if (!isMoorlandAnchor(anchor)) return tierId || 'common';
  const steps = MOOR_RARITY_STEPS;
  const i = rarityIndex(tierId || 'common');
  const next = Math.min(CONFIG.tiers.length - 1, Math.max(0, i) + steps);
  return CONFIG.tiers[next].id;
}

export function moorlandCashBonus(amount) {
  const n = Math.round(Number(amount) || 0);
  if (n <= 0) return 0;
  return Math.round(n * MOOR_CASH_RATE);
}
