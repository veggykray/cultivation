// Buyable cult bases: eight West Yorkshire properties, Hard Cash prices, and 60% resale.
import { clampCash, formatCash, resaleValue } from './vehicles.js';

export const PROPERTIES_SCHEMA = 1;
export const BASE_FOLLOWER_CAP = 6;
export const PROPERTY_ABSOLUTE_CAP = 85;

export const PROPERTIES = [
  {
    id: 'allotment-shed',
    name: 'Damp Allotment Shed',
    price: 65,
    cap: 10,
    photo: 'assets/properties/allotment-shed.jpg',
    blurb: 'Creosoted timber behind the Calder canal allotments. It smells of paraffin, and the padlock is more of a suggestion.',
    effect: 'Starter shelter. Follower cap 10.',
    devotion: 0,
    occult: 0,
    dailyHeatCool: 0,
    heatResist: 0,
    hidesVehicles: false,
  },
  {
    id: 'lockup-garage',
    name: 'Corrugated Lock-Up Garage',
    price: 160,
    cap: 14,
    photo: 'assets/properties/lockup-garage.jpg',
    blurb: 'A padlocked concrete lock-up off a Halifax back lane. The roof ticks in the rain, and a motor can sit unseen.',
    effect: 'Hides vehicles. Follower cap 14.',
    devotion: 0,
    occult: 0,
    dailyHeatCool: 0,
    heatResist: 0,
    hidesVehicles: true,
  },
  {
    id: 'static-caravan',
    name: '1968 Sprite Static Caravan',
    price: 340,
    cap: 18,
    photo: 'assets/properties/static-caravan.jpg',
    blurb: 'A mildewed tourer on breeze-blocks above Todmorden. The curtains never quite close, but there is proper room for a small circle.',
    effect: 'Room for a small circle. Follower cap 18.',
    devotion: 0,
    occult: 0,
    dailyHeatCool: 0,
    heatResist: 0,
    hidesVehicles: false,
  },
  {
    id: 'moorland-yurt',
    name: 'Canvas Moorland Yurt',
    price: 580,
    cap: 24,
    photo: 'assets/properties/moorland-yurt.jpg',
    blurb: 'A smoky felt yurt pitched in a sheltered Pennine clough. The stove draws, the guy-ropes hold, and the old words carry further.',
    effect: 'Follower cap 24. Occult +1.',
    devotion: 0,
    occult: 1,
    dailyHeatCool: 0,
    heatResist: 0,
    hidesVehicles: false,
  },
  {
    id: 'back-to-back-terrace',
    name: 'Derelict Back-to-Back Terrace',
    price: 1450,
    cap: 32,
    photo: 'assets/properties/back-to-back-terrace.jpg',
    blurb: 'A boarded two-up two-down stone terrace in Huddersfield. The flags are cracked, the range is cold, and the street still minds its own business.',
    effect: 'Solid town base. Follower cap 32.',
    devotion: 0,
    occult: 0,
    dailyHeatCool: 0,
    heatResist: 0,
    hidesVehicles: false,
  },
  {
    id: 'methodist-chapel',
    name: 'Disused Methodist Chapel',
    price: 3200,
    cap: 44,
    photo: 'assets/properties/methodist-chapel.jpg',
    blurb: 'A soot-blackened 1880s Primitive Methodist chapel with a vestry and a cellar. The pews remember kneeling, and the hymn numbers are still on the board.',
    effect: 'Follower cap 44. Devotion +2.',
    devotion: 2,
    occult: 0,
    dailyHeatCool: 0,
    heatResist: 0,
    hidesVehicles: false,
  },
  {
    id: 'pennine-farmhouse',
    name: 'Isolated Pennine Farmhouse',
    price: 6500,
    cap: 60,
    photo: 'assets/properties/pennine-farmhouse.jpg',
    blurb: 'A wind-battered gritstone farmhouse and barn, miles from the nearest copper. The lane floods, which is a kind of privacy.',
    effect: 'Follower cap 60. Daily Notoriety and police heat cool faster.',
    devotion: 0,
    occult: 0,
    dailyHeatCool: 1,
    heatResist: 1,
    hidesVehicles: true,
  },
  {
    id: 'west-riding-manor',
    name: 'Decaying West Riding Manor',
    price: 14500,
    cap: 85,
    photo: 'assets/properties/west-riding-manor.jpg',
    blurb: 'A crumbling 18th-century stone manor with ivy chimneys and rusted wrought-iron gates. The drive is long enough for a rumour to lose its nerve.',
    effect: 'Follower cap 85. Devotion +2, Occult +2. Prestige, and heat shelter.',
    devotion: 2,
    occult: 2,
    dailyHeatCool: 2,
    heatResist: 2,
    hidesVehicles: true,
  },
];

export const propertyById = id => PROPERTIES.find(p => p.id === id) || null;

export function ownedPropertyIds(cult) {
  return Array.isArray(cult?.properties) ? cult.properties.filter(id => propertyById(id)) : [];
}

export function ownsProperty(cult, id) {
  return ownedPropertyIds(cult).includes(id);
}

export function usesPropertyLadder(cult) {
  return (cult?.propertiesSchema || 0) >= PROPERTIES_SCHEMA || Array.isArray(cult?.properties);
}

export function bestOwnedProperty(cult) {
  let best = null;
  for (const id of ownedPropertyIds(cult)) {
    const p = propertyById(id);
    if (!best || p.cap > best.cap) best = p;
  }
  return best;
}

export function activeProperty(cult) {
  const owned = ownedPropertyIds(cult);
  if (!owned.length) return null;
  if (cult?.activeProperty && owned.includes(cult.activeProperty)) return propertyById(cult.activeProperty);
  return bestOwnedProperty(cult);
}

export function propertyLivingCap(cult) {
  return bestOwnedProperty(cult)?.cap || BASE_FOLLOWER_CAP;
}

export function hallTierForCap(cap) {
  if (cap >= 50) return 3;
  if (cap >= 35) return 2;
  if (cap >= 20) return 1;
  return 0;
}

const EMPTY_BONUS = { devotion: 0, occult: 0, dailyHeatCool: 0, heatResist: 0, hidesVehicles: false, cap: BASE_FOLLOWER_CAP };

export function propertyBonuses(cult) {
  const hq = activeProperty(cult);
  const best = bestOwnedProperty(cult);
  if (!hq) return { ...EMPTY_BONUS };
  return {
    devotion: hq.devotion || 0,
    occult: hq.occult || 0,
    dailyHeatCool: hq.dailyHeatCool || 0,
    heatResist: hq.heatResist || 0,
    hidesVehicles: !!hq.hidesVehicles,
    cap: best?.cap || BASE_FOLLOWER_CAP,
    id: hq.id,
    name: hq.name,
  };
}

export function propertyHeatResist(cult) {
  return propertyBonuses(cult).heatResist || 0;
}

export function cooledHeat(cult, amount) {
  return Math.max(0, (Number(amount) || 0) - propertyHeatResist(cult));
}

export function propertyContestBonus(cult, weights = {}) {
  const hq = propertyBonuses(cult);
  return Math.round((hq.devotion * (weights.devotion || 0) + hq.occult * (weights.occult || 0)) * 10);
}

export function propertySummary(cult) {
  const owned = ownedPropertyIds(cult);
  const hq = activeProperty(cult);
  const bonuses = propertyBonuses(cult);
  const bits = [];
  bits.push(`cap ${propertyLivingCap(cult)}`);
  if (bonuses.devotion) bits.push(`Devotion +${bonuses.devotion}`);
  if (bonuses.occult) bits.push(`Occult +${bonuses.occult}`);
  if (bonuses.dailyHeatCool) bits.push(`daily Notoriety −${bonuses.dailyHeatCool}`);
  if (bonuses.heatResist) bits.push(`police heat −${bonuses.heatResist}`);
  if (bonuses.hidesVehicles) bits.push('motors kept off the lane');
  return {
    count: owned.length,
    total: PROPERTIES.length,
    hq,
    bonuses,
    line: hq ? bits.join(' · ') : 'Meeting on the pavement, or in a borrowed back room. Follower cap 6.',
    name: hq ? hq.name : 'No owned base',
    photo: hq ? hq.photo : null,
  };
}

export function defaultPropertyFields() {
  return {
    properties: [],
    activeProperty: null,
    propertiesSchema: PROPERTIES_SCHEMA,
  };
}

export function migrateCultProperties(cult, { livingCount = 0, legacyCap = null } = {}) {
  if (!cult) return { cult, changed: false };
  const properties = ownedPropertyIds(cult);
  const active = cult.activeProperty && properties.includes(cult.activeProperty)
    ? cult.activeProperty
    : (bestOwnedProperty({ properties })?.id || null);
  const already = (cult.propertiesSchema || 0) >= PROPERTIES_SCHEMA
    && Array.isArray(cult.properties)
    && cult.properties.length === properties.length
    && cult.properties.every((id, i) => id === properties[i])
    && (cult.activeProperty || null) === active;
  if (already) return { cult, changed: false };
  const next = {
    ...cult,
    properties,
    activeProperty: active,
    propertiesSchema: PROPERTIES_SCHEMA,
  };
  if (!((cult.propertiesSchema || 0) >= PROPERTIES_SCHEMA) && Number.isFinite(legacyCap)) {
    next.legacyLivingCap = Math.max(legacyCap, livingCount || 0);
  } else if (Number.isFinite(cult.legacyLivingCap)) {
    next.legacyLivingCap = Math.max(cult.legacyLivingCap, livingCount || 0);
  }
  if ((livingCount || 0) > (bestOwnedProperty(next)?.cap || BASE_FOLLOWER_CAP) && (livingCount || 0) > (next.legacyLivingCap || 0)) {
    next.overCapGrandfathered = true;
  }
  return { cult: next, changed: true };
}

export function buyProperty(cult, propertyId) {
  const property = propertyById(propertyId);
  if (!cult) return { ok: false, code: 'no_cult', msg: 'Create your cult first.' };
  if (!property) return { ok: false, code: 'unknown', msg: 'That deeds packet is not in the book.' };
  if (ownsProperty(cult, property.id)) return { ok: false, code: 'owned', msg: `${property.name} is already on the books.` };
  const cash = cult.attrs?.resources || 0;
  if (cash < property.price) return { ok: false, code: 'tin', msg: `${property.name} wants ${formatCash(property.price)}. You have ${formatCash(cash)}.` };
  const properties = [...ownedPropertyIds(cult), property.id];
  const next = {
    ...cult,
    properties,
    activeProperty: property.id,
    propertiesSchema: PROPERTIES_SCHEMA,
    hallTier: Math.max(cult.hallTier || 0, hallTierForCap(Math.max(property.cap, bestOwnedProperty({ properties })?.cap || 0))),
    attrs: { ...cult.attrs, resources: clampCash(cash - property.price) },
  };
  return { ok: true, cult: next, property, spent: property.price };
}

export function sellProperty(cult, propertyId) {
  const property = propertyById(propertyId);
  if (!cult) return { ok: false, code: 'no_cult', msg: 'Create your cult first.' };
  if (!property) return { ok: false, code: 'unknown', msg: 'That deeds packet is not in the book.' };
  if (!ownsProperty(cult, property.id)) return { ok: false, code: 'missing', msg: `${property.name} is not on the books.` };
  const refund = resaleValue(property.price);
  const cash = cult.attrs?.resources || 0;
  const properties = ownedPropertyIds(cult).filter(id => id !== property.id);
  const fallback = bestOwnedProperty({ properties });
  const nextActive = cult.activeProperty === property.id ? (fallback?.id || null) : (properties.includes(cult.activeProperty) ? cult.activeProperty : (fallback?.id || null));
  const nextCap = fallback?.cap || BASE_FOLLOWER_CAP;
  const next = {
    ...cult,
    properties,
    activeProperty: nextActive,
    propertiesSchema: PROPERTIES_SCHEMA,
    hallTier: hallTierForCap(Math.max(nextCap, cult.legacyLivingCap || 0)),
    attrs: { ...cult.attrs, resources: clampCash(cash + refund) },
  };
  return { ok: true, cult: next, property, refund, fallbackCap: nextCap };
}

export function setActiveProperty(cult, propertyId) {
  const property = propertyById(propertyId);
  if (!cult) return { ok: false, code: 'no_cult', msg: 'Create your cult first.' };
  if (!property) return { ok: false, code: 'unknown', msg: 'That deeds packet is not in the book.' };
  if (!ownsProperty(cult, property.id)) return { ok: false, code: 'missing', msg: `${property.name} is not on the books.` };
  if (cult.activeProperty === property.id) return { ok: true, cult, property, unchanged: true };
  return { ok: true, cult: { ...cult, activeProperty: property.id, propertiesSchema: PROPERTIES_SCHEMA }, property };
}
