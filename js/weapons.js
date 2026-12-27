// Hard Cash gear from the back of The Yard: 1970s West Yorkshire weapons and kit,
// bought with pounds and sold on at 60%.
import { clampCash, formatCash, resaleValue, ownedVehicleIds } from './vehicles.js';
import { propertyBonuses } from './properties.js';

export const GEAR_KINDS = [
  { id: 'weapon', name: 'Weapons' },
  { id: 'preach', name: 'Preaching kit' },
  { id: 'occult', name: 'Occult kit' },
  { id: 'survey', name: 'Survey kit' },
  { id: 'disguise', name: 'Disguises' },
  { id: 'carry', name: 'Carrying kit' },
  { id: 'walk', name: 'Walking kit' },
  { id: 'care', name: 'Care kit' },
  { id: 'ouija', name: 'The board' },
];

// Swap these two strings if the altar burn gear needs a new flavour name.
export const ALTAR_BURN_GEAR_ID = 'last-lucifer-match';
export const ALTAR_BURN_GEAR_NAME = 'Last Lucifer Match';

export const WEAPONS = [
  {
    id: 'snooker-cue',
    name: 'Weighted Ash Snooker Cue',
    price: 6,
    photo: 'assets/weapons/snooker-cue.jpg',
    blurb: 'Loaded with lead shot from the Hebden Bridge Working Men\'s Club. The ferrule is gone, and the butt still remembers a Saturday lock-in.',
    effect: 'Menace +1',
    kind: 'weapon',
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
    kind: 'weapon',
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
    kind: 'weapon',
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
    kind: 'weapon',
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
    kind: 'weapon',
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
    kind: 'weapon',
    menace: 5,
    occult: 0,
    heat: 4,
    heatLine: 'The side-by-side came out of the hessian. Saddleworth talked, and the police opened a file before tea.',
  },
  {
    id: 'hymn-books',
    name: 'Stack of Hymn Books',
    price: 7,
    photo: 'assets/weapons/hymn-books.jpg',
    blurb: 'Cloth-bound Methodist hymnals with the corners gone. Somebody has pencilled a different last verse in the back.',
    effect: 'Devotion +1. Devotion pitches land more often.',
    kind: 'preach',
    devotion: 1,
  },
  {
    id: 'loudhailer',
    name: 'Portable Loudhailer',
    price: 16,
    photo: 'assets/weapons/loudhailer.jpg',
    blurb: 'A cream horn from a mill fire drill. The battery door is taped, and the trigger still clicks.',
    effect: 'Charm +1, and recruiting pitches +1.',
    kind: 'preach',
    charm: 1,
    pitch: 1,
  },
  {
    id: 'collection-plate',
    name: 'Brass Collection Plate',
    price: 22,
    photo: 'assets/weapons/collection-plate.jpg',
    blurb: 'A dented brass plate from a closed chapel vestry. The felt is gone. People still reach for a coin when it comes round.',
    effect: 'Recruiting pitches +1.',
    kind: 'preach',
    pitch: 1,
  },
  {
    id: 'gestetner',
    name: 'Gestetner Duplicator',
    price: 38,
    photo: 'assets/weapons/gestetner.jpg',
    blurb: 'A drum duplicator from a parish office, still smelling of stencil ink. The leaflets come off a bit wet, and people take them.',
    effect: 'Charm +1, and recruiting pitches +2.',
    kind: 'preach',
    charm: 1,
    pitch: 2,
  },
  {
    id: 'dowsing-rods',
    name: 'Hazel Dowsing Rods',
    price: 14,
    photo: 'assets/weapons/dowsing-rods.jpg',
    blurb: 'Two forked hazel wands bound with red thread. They twitch over drains, and over other things the sheet does not print.',
    effect: 'Occult +1. Helps the hall reach the stranger Mythics.',
    kind: 'occult',
    occult: 1,
  },
  {
    id: 'pendulum-candles',
    name: 'Pendulum and Black Candles',
    price: 24,
    photo: 'assets/weapons/pendulum-candles.jpg',
    blurb: 'A brass pendulum on a chain, and three black candles that have already been lit once. The wax remembers the last question.',
    effect: 'Occult +1. Helps the hall reach the stranger Mythics.',
    kind: 'occult',
    occult: 1,
  },
  {
    id: 'grimoire',
    name: 'Handwritten Grimoire',
    price: 36,
    photo: 'assets/weapons/grimoire.jpg',
    blurb: 'A cloth ledger filled in three hands. Half the recipes are for dye. The other half are not.',
    effect: 'Occult +2. Helps the hall reach the stranger Mythics.',
    kind: 'occult',
    occult: 2,
  },
  {
    id: 'os-sheets',
    name: 'Old Ordnance Survey Sheets',
    price: 11,
    photo: 'assets/weapons/os-sheets.jpg',
    blurb: 'Folded Pennine sheets with tea rings and a pencil route. The paper still knows the old packhorse lines.',
    effect: 'Parish Survey staff gain +2 career XP each day. Hidden spots still need a Master of the Map.',
    kind: 'survey',
    surveyXp: 2,
  },
  {
    id: 'brass-compass',
    name: 'Brass Compass',
    price: 15,
    photo: 'assets/weapons/brass-compass.jpg',
    blurb: 'A pocket compass with a cracked glass. North is honest enough, once the mill chimneys are behind you.',
    effect: 'Parish Survey staff gain +2 career XP each day. Hidden spots still need a Master of the Map.',
    kind: 'survey',
    surveyXp: 2,
  },
  {
    id: 'binoculars',
    name: 'Field Binoculars',
    price: 28,
    photo: 'assets/weapons/binoculars.jpg',
    blurb: 'Scuffed 8x30s from a jumble sale. They pick out a wall that the printed sheet has left as a blank.',
    effect: 'Parish Survey staff gain +3 career XP each day, and the hall hears a rumour of one hidden spot. The spots themselves still need a Master of the Map.',
    kind: 'survey',
    surveyXp: 3,
    surveyRumour: true,
  },
  {
    id: 'theodolite',
    name: 'Surveyor\'s Theodolite',
    price: 55,
    photo: 'assets/weapons/theodolite.jpg',
    blurb: 'A brass theodolite on a scarred wooden tripod. It takes a reading the old maps forgot to write down.',
    effect: 'Parish Survey staff gain +4 career XP each day, and the hall hears a rumour of one hidden spot. The spots themselves still need a Master of the Map.',
    kind: 'survey',
    surveyXp: 4,
    surveyRumour: true,
  },
  {
    id: 'donkey-jacket',
    name: 'Donkey Jacket',
    price: 8,
    photo: 'assets/weapons/donkey-jacket.jpg',
    blurb: 'A navy donkey jacket with a cord collar. On a mill street it is just another back going home.',
    effect: 'Notoriety counts as 4 lower while this is in the boot.',
    kind: 'disguise',
    notorietyCool: 4,
  },
  {
    id: 'dog-collar',
    name: 'Vicar\'s Dog Collar',
    price: 19,
    photo: 'assets/weapons/dog-collar.jpg',
    blurb: 'A spare clerical collar from a jumble box. Worn with a dark coat, it makes the nick look twice and then look away.',
    effect: 'Notoriety counts as 6 lower while this is in the boot.',
    kind: 'disguise',
    notorietyCool: 6,
  },
  {
    id: 'sunday-overcoat',
    name: 'Respectable Sunday Overcoat',
    price: 32,
    photo: 'assets/weapons/sunday-overcoat.jpg',
    blurb: 'A charcoal overcoat brushed for chapel. It does not hide the work. It hides the notice.',
    effect: 'Notoriety counts as 8 lower while this is in the boot.',
    kind: 'disguise',
    notorietyCool: 8,
  },
  {
    id: 'hessian-sack',
    name: 'Hessian Sack',
    price: 9,
    photo: 'assets/weapons/hessian-sack.jpg',
    blurb: 'A feed sack from a hill farm, still smelling of cake. It takes what the pockets will not.',
    effect: 'Boot space +2, so gathering trips bring home more Cash and gear.',
    kind: 'carry',
    bootAdd: 2,
  },
  {
    id: 'canvas-holdall',
    name: 'Canvas Holdall',
    price: 18,
    photo: 'assets/weapons/canvas-holdall.jpg',
    blurb: 'A scuffed canvas bag with leather handles. It rides in the boot, or on a shoulder if there is no boot.',
    effect: 'Boot space +3, so gathering trips bring home more Cash and gear.',
    kind: 'carry',
    bootAdd: 3,
  },
  {
    id: 'roof-rack',
    name: 'Roof Rack for the Motor',
    price: 34,
    photo: 'assets/weapons/roof-rack.jpg',
    blurb: 'A rusted roof rack with frayed straps. It wants a motor under it. On foot it is only iron.',
    effect: 'Boot space +4 while a motor is in the yard, so gathering trips bring home more Cash and gear.',
    kind: 'carry',
    bootAdd: 4,
    needsMotor: true,
  },
  {
    id: 'hobnail-boots',
    name: 'Hobnail Boots',
    price: 10,
    photo: 'assets/weapons/hobnail-boots.jpg',
    blurb: 'Heavy boots with the studs still proud. They bite grit, and they save a little daylight on the tops.',
    effect: 'On foot, journeys use 12% fewer travel hours.',
    kind: 'walk',
    footHoursCut: 0.12,
  },
  {
    id: 'flask-thermos',
    name: 'Flask and Thermos',
    price: 13,
    photo: 'assets/weapons/flask-thermos.jpg',
    blurb: 'A tartan Thermos and a dented tea flask. A hot drink on a wall is worth a mile.',
    effect: 'On foot, journeys use 8% fewer travel hours.',
    kind: 'walk',
    footHoursCut: 0.08,
  },
  {
    id: 'waxed-jacket',
    name: 'Waxed Jacket',
    price: 21,
    photo: 'assets/weapons/waxed-jacket.jpg',
    blurb: 'A green waxed jacket that has seen every shower between Hebden and the tops. The rain stays outside.',
    effect: 'On foot, journeys use 12% fewer travel hours.',
    kind: 'walk',
    footHoursCut: 0.12,
  },
  {
    id: 'first-aid-tin',
    name: 'First-Aid Tin',
    price: 12,
    photo: 'assets/weapons/first-aid-tin.jpg',
    blurb: 'A white tin with a red cross, lint, and a bottle of iodine. Somebody always needs the lint.',
    effect: 'Each day, the most wavering follower gains 1 allegiance.',
    kind: 'care',
    careDaily: 1,
  },
  {
    id: 'tea-urn',
    name: 'Tea Urn',
    price: 20,
    photo: 'assets/weapons/tea-urn.jpg',
    blurb: 'A hall urn with a brass tap. When the tin is short, a mug still keeps people in the room.',
    effect: 'If weekly upkeep is short, allegiance slips 1 less.',
    kind: 'care',
    careSlipEase: 1,
  },
  {
    id: 'blankets',
    name: 'Blankets for the Back Room',
    price: 27,
    photo: 'assets/weapons/blankets.jpg',
    blurb: 'A stack of grey blankets that have already kept one winter out. New faces notice a warm chair.',
    effect: 'New followers start with +1 allegiance, and a short upkeep week slips allegiance 1 less.',
    kind: 'care',
    careSlipEase: 1,
    recruitAllegiance: 1,
  },
  {
    id: 'ouija-board',
    name: 'Ouija Board',
    price: 52,
    photo: 'assets/weapons/ouija-board.jpg',
    blurb: 'A wooden board with YES, NO, and a planchette that has been handled too often. It is for finding spirits, not for a party trick.',
    effect: 'Once a day, sit the board. A spirit may join as a very special cult member. A spirit takes a place in the hall.',
    kind: 'ouija',
    occult: 1,
    ouija: true,
  },
  {
    id: ALTAR_BURN_GEAR_ID,
    name: ALTAR_BURN_GEAR_NAME,
    price: 128,
    photo: 'assets/weapons/last-lucifer-match.jpg',
    blurb: 'A tattered 1970s hotel matchbook with one Lucifer match left. The cover is tea-stained, the striker is thin, and the last head still smells of sulphur.',
    effect: 'Single use. In Siege the Altar, strike it on the reveal screen to burn a rival special move to ash. The card lands on base stats only, and the match is spent.',
    kind: 'occult',
    occult: 0,
    altarBurn: true,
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

const EMPTY_GEAR = {
  menace: 0, occult: 0, heat: 0, charm: 0, devotion: 0, pitch: 0,
  notorietyCool: 0, bootAdd: 0, footHoursCut: 0, surveyXp: 0, surveyRumour: false,
  careDaily: 0, careSlipEase: 0, recruitAllegiance: 0, ouija: false,
};

function n(w, key) {
  return Number(w?.[key]) || 0;
}

export function weaponBonuses(cult) {
  const out = { ...EMPTY_GEAR };
  const motors = ownedVehicleIds(cult).length > 0;
  for (const id of ownedWeaponIds(cult)) {
    const w = weaponById(id);
    out.menace += n(w, 'menace');
    out.occult += n(w, 'occult');
    out.charm += n(w, 'charm');
    out.devotion += n(w, 'devotion');
    out.pitch += n(w, 'pitch');
    out.notorietyCool += n(w, 'notorietyCool');
    if (n(w, 'bootAdd') && (!w.needsMotor || motors)) out.bootAdd += n(w, 'bootAdd');
    out.footHoursCut += n(w, 'footHoursCut');
    out.surveyXp += n(w, 'surveyXp');
    if (w.surveyRumour) out.surveyRumour = true;
    out.careDaily += n(w, 'careDaily');
    out.careSlipEase += n(w, 'careSlipEase');
    out.recruitAllegiance += n(w, 'recruitAllegiance');
    if (w.ouija) out.ouija = true;
    if (n(w, 'heat') > out.heat) out.heat = n(w, 'heat');
  }
  out.footHoursCut = Math.min(0.35, out.footHoursCut);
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

export function gearPitchBonus(cult) {
  return weaponBonuses(cult).pitch || 0;
}

export function gearBootBonus(cult) {
  return weaponBonuses(cult).bootAdd || 0;
}

export function footHoursFactor(cult) {
  return Math.max(0.65, 1 - (weaponBonuses(cult).footHoursCut || 0));
}

export function shownNotoriety(cult) {
  const raw = Math.max(0, Math.round(Number(cult?.notoriety) || 0));
  return Math.max(0, raw - (weaponBonuses(cult).notorietyCool || 0));
}

export function gearContestBonus(cult, weights = {}) {
  const gear = weaponBonuses(cult);
  const hq = propertyBonuses(cult);
  return Math.round((
    gear.menace * (weights.menace || 0)
    + (gear.occult + hq.occult) * (weights.occult || 0)
    + (gear.devotion + hq.devotion) * (weights.devotion || 0)
    + gear.charm * (weights.charm || 0)
  ) * 10);
}

export function gearDefenceBonus(cult) {
  return gearContestBonus(cult, { menace: 0.5, occult: 0.15, devotion: 0.2, charm: 0.1 });
}

export function gearHallTag(w) {
  if (!w) return '';
  const bits = [];
  if (w.menace) bits.push(`+${w.menace} Menace`);
  if (w.occult) bits.push(`+${w.occult} Occult`);
  if (w.charm) bits.push(`+${w.charm} Charm`);
  if (w.devotion) bits.push(`+${w.devotion} Devotion`);
  if (w.pitch) bits.push(`pitch +${w.pitch}`);
  if (w.heat) bits.push(`heat ${w.heat}`);
  if (w.surveyXp) bits.push(`Survey XP +${w.surveyXp}/day`);
  if (w.surveyRumour) bits.push('hidden rumour');
  if (w.notorietyCool) bits.push(`Notoriety −${w.notorietyCool}`);
  if (w.bootAdd) bits.push(w.needsMotor ? `boot +${w.bootAdd} with a motor` : `boot +${w.bootAdd}`);
  if (w.footHoursCut) bits.push(`foot −${Math.round(w.footHoursCut * 100)}%`);
  if (w.careDaily) bits.push('daily allegiance');
  if (w.careSlipEase) bits.push('short week ease');
  if (w.recruitAllegiance) bits.push('+1 new allegiance');
  if (w.ouija) bits.push('sit the board');
  if (w.altarBurn) bits.push('burn a rival move');
  return bits.join(' · ') || 'In the boot';
}

export function gearSummary(cult) {
  const owned = ownedWeaponIds(cult);
  const bonuses = weaponBonuses(cult);
  const bits = [];
  if (bonuses.menace) bits.push(`Menace +${bonuses.menace}`);
  if (bonuses.occult) bits.push(`Occult +${bonuses.occult}`);
  if (bonuses.charm) bits.push(`Charm +${bonuses.charm}`);
  if (bonuses.devotion) bits.push(`Devotion +${bonuses.devotion}`);
  if (bonuses.pitch) bits.push(`pitch +${bonuses.pitch}`);
  if (bonuses.notorietyCool) bits.push(`Notoriety −${bonuses.notorietyCool}`);
  if (bonuses.bootAdd) bits.push(`boot +${bonuses.bootAdd}`);
  if (bonuses.footHoursCut) bits.push(`foot hours −${Math.round(bonuses.footHoursCut * 100)}%`);
  if (bonuses.surveyXp) bits.push(`Survey XP +${bonuses.surveyXp}/day`);
  if (bonuses.careDaily) bits.push('daily allegiance');
  if (bonuses.heat) bits.push(`police heat ${bonuses.heat}`);
  if (bonuses.ouija) bits.push('Ouija board');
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

export function effectiveLeaderStats(cult, members = null) {
  const s = cult?.leader?.stats || {};
  const gear = weaponBonuses(cult);
  const hq = propertyBonuses(cult);
  const spiritOccult = Array.isArray(members)
    ? members.filter(m => m?.spirit && m.status !== 'deceased' && m.status !== 'retired' && m.spiritId === 'saddleworth-bound').length * 4
    : 0;
  return {
    devotion: (Number(s.devotion) || 0) + hq.devotion + gear.devotion,
    charm: (Number(s.charm) || 0) + gear.charm,
    menace: (Number(s.menace) || 0) + gear.menace,
    occult: (Number(s.occult) || 0) + gear.occult + hq.occult + spiritOccult,
    gearMenace: gear.menace,
    gearOccult: gear.occult,
    gearCharm: gear.charm,
    gearDevotion: gear.devotion,
    spiritOccult,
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
      devotion: (Number(stats.devotion) || 0) + hq.devotion + gear.devotion,
      charm: (Number(stats.charm) || 0) + gear.charm,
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

export function consumeWeapon(cult, weaponId) {
  const weapon = weaponById(weaponId);
  if (!cult) return { ok: false, code: 'no_cult', msg: 'Create your cult first.' };
  if (!weapon) return { ok: false, code: 'unknown', msg: 'That piece is not in the boot book.' };
  if (!ownsWeapon(cult, weapon.id)) return { ok: false, code: 'missing', msg: `${weapon.name} is not in the boot.` };
  const next = {
    ...cult,
    weapons: ownedWeaponIds(cult).filter(id => id !== weapon.id),
  };
  return { ok: true, cult: next, weapon };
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
