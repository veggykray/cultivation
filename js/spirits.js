// Spirits found with the Ouija board. Very special cult members: rare, named,
// and useful. A spirit takes a place in the hall.
import { rng } from './engine.js';
import { ownsWeapon, effectiveLeaderStats } from './weapons.js';
import { isLiving } from './halls.js';

export const SPIRIT_CAP_NOTE = 'A spirit takes a place in the hall. The board will not bring another in if the hall is full.';
export const OUIJA_USED = 'The board has already been sat today. Come back tomorrow.';
export const OUIJA_NEED = 'The Ouija board is not in the boot.';
export const OUIJA_EMPTY = 'Every spirit the board knows has already been found.';
export const OUIJA_MYTHIC_SHUT = 'The planchette stops short of the worse names. The board wants a named spirit already in the hall, and Occult of 12, before it will go further.';
export const MYTHIC_SPIRIT_OCCULT = 12;

export const SPIRITS = [
  {
    id: 'mally-dunne',
    name: 'Mally Dunne',
    role: 'Spirit',
    rarity: 'legendary',
    gender: 'f',
    photo: 'assets/spirits/mally-dunne.jpg',
    quote: 'I never clocked off. The hall still wants a word.',
    backstory: 'A night presence in a brown overall, stood too still under the gallery. Folk in the hall say she keeps the last shift, and the new faces listen when she is in the room.',
    perk: { name: 'Last shift', text: 'Recruiting pitches +3 while she is in the hall.' },
    pitch: 3,
    stats: { devotion: 8, charm: 11, menace: 4, occult: 9 },
  },
  {
    id: 'calder-watcher',
    name: 'The Calder Watcher',
    role: 'Spirit',
    rarity: 'legendary',
    gender: 'm',
    photo: 'assets/spirits/calder-watcher.jpg',
    quote: 'Keep to the towpath. I already heard the motor.',
    backstory: 'A wet coat on the Calder towpath after dusk. Nobody in the hall agrees on the face. The watch still feels a second pair of eyes.',
    perk: { name: 'Towpath watch', text: 'Raid chance is 18% lower while he is in the hall.' },
    watchDrop: 0.18,
    stats: { devotion: 7, charm: 5, menace: 10, occult: 8 },
  },
  {
    id: 'surveyor-hirst',
    name: 'Surveyor Hirst',
    role: 'Spirit',
    rarity: 'legendary',
    gender: 'm',
    photo: 'assets/spirits/surveyor-hirst.jpg',
    quote: 'The sheet is wrong at that corner. I marked it in pencil.',
    backstory: 'An old surveyor on a misty packhorse track, still reading a folded map. The Survey desk finds his pencil marks in the margin, and the staff learn faster for it.',
    perk: { name: 'Pencil on the sheet', text: 'Parish Survey staff gain +8 career XP each day while he is in the hall. Hidden spots still need a Master of the Map.' },
    surveyXp: 8,
    stats: { devotion: 6, charm: 7, menace: 3, occult: 12 },
  },
  {
    id: 'mrs-kettle',
    name: 'Mrs Kettle',
    role: 'Spirit',
    rarity: 'legendary',
    gender: 'f',
    photo: 'assets/spirits/mrs-kettle.jpg',
    quote: 'Sit down. The tea is still hot, love.',
    backstory: 'An elderly woman in a floral housecoat, pouring tea in the back room. New faces settle when a mug is put in their hands.',
    perk: { name: 'The back-room pot', text: 'Each day, the most wavering follower gains 2 allegiance while she is in the hall.' },
    careDaily: 2,
    stats: { devotion: 12, charm: 9, menace: 2, occult: 7 },
  },
  {
    id: 'saddleworth-bound',
    name: 'The Bound of Saddleworth',
    role: 'Spirit',
    rarity: 'legendary',
    gender: 'm',
    photo: 'assets/spirits/saddleworth-bound.jpg',
    quote: 'You asked. I came as far as the door.',
    backstory: 'A thin man in a Sunday suit at a moorland farm door. The board brought him, and the Occult in the room rose.',
    perk: { name: 'Door on the tops', text: 'Occult +4 while he is in the hall. Helps the hall reach the stranger Mythics.' },
    occult: 4,
    stats: { devotion: 6, charm: 4, menace: 8, occult: 12 },
  },
  {
    id: 'wessenden-overflow',
    name: 'The Overflow at Wessenden',
    role: 'Spirit',
    rarity: 'mythic',
    gender: 'f',
    photo: 'assets/spirits/wessenden-overflow.jpg',
    quote: 'The water counted you. Keep still.',
    backstory: 'A drowned woman on the Wessenden overflow after dark, anorak still running, mouth open on black water. The flash took the eyes. She stands in the hall dripping, and nobody sits alone while she is in the room.',
    perk: { name: 'The water keeps the count', text: 'Each day, every living follower with allegiance below 7, including spirits, gains 1 allegiance, up to 10, while she is in the hall.' },
    careBelow: 7,
    stats: { devotion: 14, charm: 5, menace: 8, occult: 12 },
  },
  {
    id: 'pell-vestry',
    name: 'Mr Pell of the Dark Vestry',
    role: 'Spirit',
    rarity: 'mythic',
    gender: 'm',
    photo: 'assets/spirits/pell-vestry.jpg',
    quote: 'You used the flash. I kept the plate.',
    backstory: 'A vestry figure photographed too near, hymn books stacked behind him, one side of the face gone grey and the smile pulled too wide. The Constabulary have come to the hall and left without a name.',
    perk: { name: 'The vestry stays shut', text: 'If a raid reaches the hall while he is in it, the police take no weapon and hold nobody overnight. Notoriety still falls by 20.' },
    raidHold: true,
    stats: { devotion: 6, charm: 4, menace: 14, occult: 13 },
  },
];

export const STARTER_SPIRIT = {
  id: 'lister-cellar',
  name: 'The Cellar Damp',
  role: 'Spirit',
  rarity: 'rare',
  gender: 'any',
  photo: 'assets/portraits/epic/epic-027.webp',
  quote: 'The mill kept the dark. I kept the stair.',
  backstory: 'A cellar presence that walked out of Lister\'s Mill with you after the expulsion. Damp coat, sack-dark face, and a stair that still smells of wet stone. It takes a place in the hall, and it can sit a Siege the Altar hand.',
  perk: { name: 'Walked out with you', text: 'Occult +2 while it is in the hall. The cellar still answers.' },
  occult: 2,
  stats: { devotion: 5, charm: 3, menace: 6, occult: 8 },
};

export const spiritById = id => SPIRITS.find(s => s.id === id) || (id === STARTER_SPIRIT.id ? STARTER_SPIRIT : null);

export function livingSpirits(members) {
  return (members || []).filter(m => isLiving(m) && m.spirit);
}

export function foundSpiritIds(cult, members = []) {
  const fromCult = Array.isArray(cult?.foundSpirits) ? cult.foundSpirits.filter(id => spiritById(id)) : [];
  const fromMembers = (members || []).filter(m => m?.spiritId && spiritById(m.spiritId)).map(m => m.spiritId);
  return [...new Set([...fromCult, ...fromMembers])];
}

export function hallOccultForBoard(cult, members = [], occult) {
  if (Number.isFinite(occult)) return Number(occult);
  return effectiveLeaderStats(cult || {}, members).occult || 0;
}

// Mythic spirits stay off the board until a named Legendary spirit has already
// come through, and hall Occult is 12. Ordinary Mythics open at Occult 10, Rank 3,
// or a chapel base; the board asks for the quieter dead first, and a stranger Occult.
export function mythicSpiritsReady(cult, members = [], occult) {
  const found = foundSpiritIds(cult, members);
  const named = found.some(id => spiritById(id)?.rarity === 'legendary');
  return named && hallOccultForBoard(cult, members, occult) >= MYTHIC_SPIRIT_OCCULT;
}

export function unfoundSpirits(cult, members = []) {
  const found = new Set(foundSpiritIds(cult, members));
  return SPIRITS.filter(s => !found.has(s.id));
}

export function remainingSpirits(cult, members = [], opts = {}) {
  const ready = mythicSpiritsReady(cult, members, opts.occult);
  return unfoundSpirits(cult, members).filter(s => s.rarity !== 'mythic' || ready);
}

export function spiritBonuses(members) {
  const out = { pitch: 0, watchDrop: 0, surveyXp: 0, careDaily: 0, careBelow: 0, occult: 0, raidHold: false };
  for (const m of livingSpirits(members)) {
    const s = spiritById(m.spiritId) || SPIRITS.find(x => x.name === m.name);
    if (!s) continue;
    out.pitch += s.pitch || 0;
    out.watchDrop += s.watchDrop || 0;
    out.surveyXp += s.surveyXp || 0;
    out.careDaily += s.careDaily || 0;
    out.careBelow = Math.max(out.careBelow, s.careBelow || 0);
    out.occult += s.occult || 0;
    if (s.raidHold) out.raidHold = true;
  }
  return out;
}

export function ouijaChance(occult) {
  const n = Math.max(0, Number(occult) || 0);
  return Math.max(28, Math.min(72, 32 + Math.round(n * 3)));
}

export function migrateCultSpirits(cult) {
  if (!cult) return { cult, changed: false };
  const foundSpirits = Array.isArray(cult.foundSpirits) ? cult.foundSpirits.filter(id => spiritById(id)) : [];
  const ouijaDay = Number.isFinite(cult.ouijaDay) ? cult.ouijaDay : null;
  const sameFound = Array.isArray(cult.foundSpirits) && cult.foundSpirits.length === foundSpirits.length && cult.foundSpirits.every((id, i) => id === foundSpirits[i]);
  const sameDay = cult.ouijaDay === ouijaDay || (cult.ouijaDay == null && ouijaDay == null);
  if (sameFound && sameDay && Array.isArray(cult.foundSpirits) && 'ouijaDay' in cult) return { cult, changed: false };
  return { cult: { ...cult, foundSpirits, ouijaDay }, changed: true };
}

export function spiritNeedsRefresh(member, spirit) {
  if (!member || !spirit) return false;
  const stats = member.stats || {};
  const want = spirit.stats || {};
  const statsStale = ['devotion', 'charm', 'menace', 'occult'].some(k => Number(stats[k]) !== Number(want[k]));
  return member.rarity !== spirit.rarity
    || member.backstory !== spirit.backstory
    || member.ability !== spirit.perk.text
    || member.perks?.[0]?.text !== spirit.perk.text
    || member.quote !== spirit.quote
    || member.portraitPath !== spirit.photo
    || statsStale;
}

export function refreshedSpiritFields(spirit) {
  return {
    rarity: spirit.rarity,
    stats: { ...spirit.stats },
    backstory: spirit.backstory,
    ability: spirit.perk.text,
    perks: [{ kind: 'perk', ...spirit.perk }],
    quote: spirit.quote,
    portrait: spirit.id,
    portraitPath: spirit.photo,
    portraitProvider: 'custom',
    name: spirit.name,
    role: spirit.role,
  };
}

export function makeSpiritMember(spirit, { uid, hallId, day, now, slot, allegiance }) {
  const id = `spirit-${spirit.id}-${uid}`;
  return {
    id,
    seed: id,
    name: spirit.name,
    role: spirit.role,
    rarity: spirit.rarity || 'legendary',
    spirit: true,
    spiritId: spirit.id,
    gender: spirit.gender,
    portrait: spirit.id,
    portraitPath: spirit.photo,
    portraitProvider: 'custom',
    stats: { ...spirit.stats },
    perks: [{ kind: 'perk', ...spirit.perk }],
    ability: spirit.perk.text,
    personality: ['quiet', 'watchful'],
    quirk: 'Does not eat the biscuits, and still takes a chair.',
    quote: spirit.quote,
    backstory: spirit.backstory,
    loreSource: spirit.loreSource || 'ouija',
    ageYears: 0,
    bornDay: day,
    lifespan: 4000,
    owner: uid,
    hallId: hallId || uid,
    originalOwner: uid,
    acquiredAt: now,
    status: 'active',
    slot: slot || 'reserve',
    protected: false,
    allegiance: allegiance ?? 8,
    xp: 0,
    rank: 0,
    lock: null,
    departmentId: null,
    careerXp: 0,
    history: [{ owner: uid, at: now, how: 'found with the Ouija board' }],
    origin: { kind: spirit.loreSource === 'campaign' ? 'Lister Mill cellar' : 'Ouija board', at: now },
  };
}

export function sitOuijaPlan(cult, members, day, { occult = 0, hallFull = false } = {}) {
  if (!cult) return { ok: false, code: 'no_cult', msg: 'Create your cult first.' };
  if (!ownsWeapon(cult, 'ouija-board')) return { ok: false, code: 'board', msg: OUIJA_NEED };
  if (cult.ouijaDay === day) return { ok: false, code: 'used', msg: OUIJA_USED };
  const unfound = unfoundSpirits(cult, members);
  if (!unfound.length) return { ok: false, code: 'empty', msg: OUIJA_EMPTY };
  const left = remainingSpirits(cult, members, { occult });
  if (!left.length) return { ok: false, code: 'mythic_shut', msg: OUIJA_MYTHIC_SHUT };
  if (hallFull) return { ok: false, code: 'full', msg: `The hall is full. ${SPIRIT_CAP_NOTE}` };
  const chance = ouijaChance(occult);
  const roll = Math.floor(rng(`ouija:${cult.uid || 'cult'}:${day}`)() * 100) + 1;
  const found = roll <= chance;
  const spirit = found ? left[Math.floor(rng(`ouija-pick:${cult.uid || 'cult'}:${day}`)() * left.length) % left.length] : null;
  return {
    ok: true,
    found,
    chance,
    roll,
    spirit,
    ouijaDay: day,
    msg: found
      ? `${spirit.name} came through the board.`
      : 'The planchette sat still. The board is spent for today.',
  };
}
