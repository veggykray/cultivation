// Hard Cash gear from the back of The Yard: six 1970s West Yorkshire weapons,
// bought with pounds and sold on at 60%.
import { clampCash, formatCash, resaleValue } from './vehicles.js';
import { propertyBonuses } from './properties.js';

export const WEAPONS = [
  {
    id: 'snooker-cue',
    name: 'Weighted Ash Snooker Cue',
    price: 6,
    photo: 'assets/weapons/snooker-cue.jpg',
    blurb: 'Loaded with lead shot from the Hebden Bridge Working Men\'s Club. The ferrule is gone, and the butt still remembers a Saturday lock-in.',
    effect: 'Menace +1',
    menace: 1,
    occult: 0,
    heat: 0,
    heatLine: '',
  },
  {
    id: 'mill-crowbar',
    name: 'Drop-Forged Mill Crowbar',
    price: 12,
    photo: 'assets/weapons/mill-crowbar.jpg',
    blurb: 'A heavy hexagonal iron pry-bar from a closed Halifax woollen mill. The red paint has given up. The iron has not.',
    effect: 'Menace +2',
    menace: 2,
    occult: 0,
    heat: 0,
    heatLine: '',
  },
  {
    id: 'sheffield-knife',
    name: 'Sheffield Stag-Horn Lock-Knife',
    price: 18,
    photo: 'assets/weapons/sheffield-knife.jpg',
    blurb: 'A worn carbon blade bought off a bloke behind the bus station. The stag horn is honest, and the newspaper is last Thursday\'s.',
    effect: 'Menace +2',
    menace: 2,
    occult: 0,
    heat: 1,
    heatLine: 'Somebody mentioned the lock-knife at the bus station. The nick have written it down.',
  },
  {
    id: 'yorkshire-billhook',
    name: 'Yorkshire Hedge Billhook',
    price: 26,
    photo: 'assets/weapons/yorkshire-billhook.jpg',
    blurb: 'A curved steel brush-hook with a twine-wrapped ash grip. It clears brambles, and it discourages bailiffs. The old rites still know the shape.',
    effect: 'Menace +3, Occult +1',
    menace: 3,
    occult: 1,
    heat: 1,
    heatLine: 'A neighbour saw the billhook and rang the parish, then the station, in that order.',
  },
  {
    id: 'webley-air-pistol',
    name: '1960s Webley Air Pistol',
    price: 42,
    photo: 'assets/weapons/webley-air-pistol.jpg',
    blurb: 'A heavy .22 spring air pistol with a battered pellet tin. Loud enough to clear a ginnel, and loud enough for the terrace to notice.',
    effect: 'Menace +3',
    menace: 3,
    occult: 0,
    heat: 2,
    heatLine: 'The Webley cracked in the ginnel. Two streets heard it, and one of them rang Halifax nick.',
  },
  {
    id: 'farm-shotgun',
    name: 'Farmer\'s Side-by-Side Shotgun',
    price: 135,
    photo: 'assets/weapons/farm-shotgun.jpg',
    blurb: 'Wrapped in oily hessian sacking from an outbuilding above Saddleworth. Both barrels still smell of last winter. The police already have a word for this.',
    effect: 'Menace +5, and police heat if it is flashed',
    menace: 5,
    occult: 0,
    heat: 4,
    heatLine: 'The side-by-side came out of the hessian. Saddleworth talked, and the police opened a file before tea.',
  },
];

export const weaponById = id => WEAPONS.find(w => w.id === id) || null;

export function ownedWeaponIds(cult) {
  return Array.isArray(cult?.weapons) ? cult.weapons.filter(id => weaponById(id)) : [];
}

export function ownsWeapon(cult, id) {
  return ownedWeaponIds(cult).includes(id);
}

export function migrateCultWeapons(cult) {
  if (!cult) return { cult, changed: false };
  const weapons = ownedWeaponIds(cult);
  const same = Array.isArray(cult.weapons) && cult.weapons.length === weapons.length && cult.weapons.every((id, i) => id === weapons[i]);
  if (same) return { cult, changed: false };
  return { cult: { ...cult, weapons }, changed: true };
}

const EMPTY_GEAR = { menace: 0, occult: 0, heat: 0 };

export function weaponBonuses(cult) {
  const out = { ...EMPTY_GEAR };
  for (const id of ownedWeaponIds(cult)) {
    const w = weaponById(id);
    out.menace += w.menace || 0;
    out.occult += w.occult || 0;
    if ((w.heat || 0) > out.heat) out.heat = w.heat;
  }
  return out;
}

export function heaviestWeapon(cult) {
  let best = null;
  for (const id of ownedWeaponIds(cult)) {
    const w = weaponById(id);
    if (!best || (w.heat || 0) > (best.heat || 0) || ((w.heat || 0) === (best.heat || 0) && (w.menace || 0) > (best.menace || 0))) best = w;
  }
  return best;
}

export function weaponHeat(cult) {
  return weaponBonuses(cult).heat || 0;
}

export function heatChronicle(cult) {
  const heavy = heaviestWeapon(cult);
  if (!heavy?.heat) return '';
  return heavy.heatLine || `${heavy.name} was noticed. Notoriety rose.`;
}

export function gearContestBonus(cult, weights = {}) {
  const gear = weaponBonuses(cult);
  const hq = propertyBonuses(cult);
  return Math.round((gear.menace * (weights.menace || 0) + (gear.occult + hq.occult) * (weights.occult || 0) + hq.devotion * (weights.devotion || 0)) * 10);
}

export function gearDefenceBonus(cult) {
  return gearContestBonus(cult, { menace: 0.5, occult: 0.15, devotion: 0.2 });
}

export function gearSummary(cult) {
  const owned = ownedWeaponIds(cult);
  const bonuses = weaponBonuses(cult);
  const bits = [];
  if (bonuses.menace) bits.push(`Menace +${bonuses.menace}`);
  if (bonuses.occult) bits.push(`Occult +${bonuses.occult}`);
  if (bonuses.heat) bits.push(`police heat ${bonuses.heat}`);
  const names = owned.map(id => weaponById(id).name);
  return {
    count: owned.length,
    total: WEAPONS.length,
    bonuses,
    names,
    line: bits.length ? bits.join(' · ') : 'No gear bonuses yet.',
    list: names.length ? names.join(', ') : 'The boot is empty.',
  };
}

export function effectiveLeaderStats(cult) {
  const s = cult?.leader?.stats || {};
  const gear = weaponBonuses(cult);
  const hq = propertyBonuses(cult);
  return {
    devotion: (Number(s.devotion) || 0) + hq.devotion,
    charm: Number(s.charm) || 0,
    menace: (Number(s.menace) || 0) + gear.menace,
    occult: (Number(s.occult) || 0) + gear.occult + hq.occult,
    gearMenace: gear.menace,
    gearOccult: gear.occult,
    propertyDevotion: hq.devotion,
    propertyOccult: hq.occult,
  };
}

export function speakerWithGear(speaker, cult, baseStats = null) {
  if (!speaker) return speaker;
  const gear = weaponBonuses(cult);
  const hq = propertyBonuses(cult);
  const stats = baseStats || speaker.stats || {};
  return {
    ...speaker,
    isLeader: true,
    stats: {
      devotion: (Number(stats.devotion) || 0) + hq.devotion,
      charm: Number(stats.charm) || 0,
      menace: (Number(stats.menace) || 0) + gear.menace,
      occult: (Number(stats.occult) || 0) + gear.occult + hq.occult,
    },
  };
}

export function buyWeapon(cult, weaponId) {
  const weapon = weaponById(weaponId);
  if (!cult) return { ok: false, code: 'no_cult', msg: 'Create your cult first.' };
  if (!weapon) return { ok: false, code: 'unknown', msg: 'That piece is not in the boot book.' };
  if (ownsWeapon(cult, weapon.id)) return { ok: false, code: 'owned', msg: `${weapon.name} is already in the boot.` };
  const cash = cult.attrs?.resources || 0;
  if (cash < weapon.price) return { ok: false, code: 'tin', msg: `${weapon.name} wants ${formatCash(weapon.price)}. You have ${formatCash(cash)}.` };
  const next = {
    ...cult,
    weapons: [...ownedWeaponIds(cult), weapon.id],
    attrs: { ...cult.attrs, resources: clampCash(cash - weapon.price) },
  };
  return { ok: true, cult: next, weapon, spent: weapon.price };
}

export function sellWeapon(cult, weaponId) {
  const weapon = weaponById(weaponId);
  if (!cult) return { ok: false, code: 'no_cult', msg: 'Create your cult first.' };
  if (!weapon) return { ok: false, code: 'unknown', msg: 'That piece is not in the boot book.' };
  if (!ownsWeapon(cult, weapon.id)) return { ok: false, code: 'missing', msg: `${weapon.name} is not in the boot.` };
  const refund = resaleValue(weapon.price);
  const cash = cult.attrs?.resources || 0;
  const next = {
    ...cult,
    weapons: ownedWeaponIds(cult).filter(id => id !== weapon.id),
    attrs: { ...cult.attrs, resources: clampCash(cash + refund) },
  };
  return { ok: true, cult: next, weapon, refund };
}
