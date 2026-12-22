// Spirits found with the Ouija board. Very special cult members: rare, named,
// and useful. They take a hall place like any living follower.
import { rng } from './engine.js';
import { ownsWeapon } from './weapons.js';
import { isLiving } from './halls.js';

export const SPIRIT_CAP_NOTE = 'A spirit counts as a living follower and takes a hall place. The board will not bring another in if the hall is full.';
export const OUIJA_USED = 'The board has already been sat today. Come back tomorrow.';
export const OUIJA_NEED = 'The Ouija board is not in the boot.';
export const OUIJA_EMPTY = 'Every spirit the board knows has already been found.';

export const SPIRITS = [
  {
    id: 'mally-dunne',
    name: 'Mally Dunne',
    role: 'Spirit',
    gender: 'f',
    photo: 'assets/spirits/mally-dunne.jpg',
    quote: 'I never clocked off. The hall still wants a word.',
    backstory: 'A night presence in a brown overall, stood too still under the gallery. Folk in the hall say she keeps the last shift. That is a story, not a parish record.',
    perk: { name: 'Last shift', text: 'Recruiting pitches +1 while she is in the hall.' },
    pitch: 1,
    stats: { devotion: 8, charm: 11, menace: 4, occult: 9 },
  },
  {
    id: 'calder-watcher',
    name: 'The Calder Watcher',
    role: 'Spirit',
    gender: 'm',
    photo: 'assets/spirits/calder-watcher.jpg',
    quote: 'Keep to the towpath. I already heard the motor.',
    backstory: 'A wet coat on the Calder towpath after dusk. Nobody in the hall agrees on the face. The watch still feels a second pair of eyes.',
    perk: { name: 'Towpath watch', text: 'Raid chance is a little lower while he is in the hall.' },
    watchDrop: 0.08,
    stats: { devotion: 7, charm: 5, menace: 10, occult: 8 },
  },
  {
    id: 'surveyor-hirst',
    name: 'Surveyor Hirst',
    role: 'Spirit',
    gender: 'm',
    photo: 'assets/spirits/surveyor-hirst.jpg',
    quote: 'The sheet is wrong at that corner. I marked it in pencil.',
    backstory: 'An old surveyor on a misty packhorse track, still reading a folded map. The hall treats him as a working rumour, not a named grave.',
    perk: { name: 'Pencil on the sheet', text: 'Parish Survey staff gain +3 career XP each day while he is in the hall. Hidden spots still need a Master of the Map.' },
    surveyXp: 3,
    stats: { devotion: 6, charm: 7, menace: 3, occult: 10 },
  },
  {
    id: 'mrs-kettle',
    name: 'Mrs Kettle',
    role: 'Spirit',
    gender: 'f',
    photo: 'assets/spirits/mrs-kettle.jpg',
    quote: 'Sit down. The tea is still hot, love.',
    backstory: 'An elderly woman in a floral housecoat, pouring tea in the back room. New faces settle when a mug is put in their hands.',
    perk: { name: 'The back-room pot', text: 'Each day, the most wavering follower gains 1 allegiance while she is in the hall.' },
    careDaily: 1,
    stats: { devotion: 12, charm: 9, menace: 2, occult: 7 },
  },
  {
    id: 'saddleworth-bound',
    name: 'The Bound of Saddleworth',
    role: 'Spirit',
    gender: 'm',
    photo: 'assets/spirits/saddleworth-bound.jpg',
    quote: 'You asked. I came as far as the door.',
    backstory: 'A thin man in a Sunday suit at a moorland farm door. The hall does not claim a historical haunting. The board brought him, and the Occult in the room rose.',
    perk: { name: 'Door on the tops', text: 'Occult +2 while he is in the hall. Helps the hall reach the stranger Mythics.' },
    occult: 2,
    stats: { devotion: 6, charm: 4, menace: 8, occult: 13 },
  },
];

export const spiritById = id => SPIRITS.find(s => s.id === id) || null;

export function livingSpirits(members) {
  return (members || []).filter(m => isLiving(m) && m.spirit);
}

export function foundSpiritIds(cult, members = []) {
  const fromCult = Array.isArray(cult?.foundSpirits) ? cult.foundSpirits.filter(id => spiritById(id)) : [];
  const fromMembers = (members || []).filter(m => m?.spiritId && spiritById(m.spiritId)).map(m => m.spiritId);
  return [...new Set([...fromCult, ...fromMembers])];
}

export function remainingSpirits(cult, members = []) {
  const found = new Set(foundSpiritIds(cult, members));
  return SPIRITS.filter(s => !found.has(s.id));
}

export function spiritBonuses(members) {
  const out = { pitch: 0, watchDrop: 0, surveyXp: 0, careDaily: 0, occult: 0 };
  for (const m of livingSpirits(members)) {
    const s = spiritById(m.spiritId) || SPIRITS.find(x => x.name === m.name);
    if (!s) continue;
    out.pitch += s.pitch || 0;
    out.watchDrop += s.watchDrop || 0;
    out.surveyXp += s.surveyXp || 0;
    out.careDaily += s.careDaily || 0;
    out.occult += s.occult || 0;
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

export function makeSpiritMember(spirit, { uid, hallId, day, now, slot, allegiance }) {
  const id = `spirit-${spirit.id}-${uid}`;
  return {
    id,
    seed: id,
    name: spirit.name,
    role: spirit.role,
    rarity: 'mythic',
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
    loreSource: 'ouija',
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
    origin: { kind: 'Ouija board', at: now },
  };
}

export function sitOuijaPlan(cult, members, day, { occult = 0, hallFull = false } = {}) {
  if (!cult) return { ok: false, code: 'no_cult', msg: 'Create your cult first.' };
  if (!ownsWeapon(cult, 'ouija-board')) return { ok: false, code: 'board', msg: OUIJA_NEED };
  if (cult.ouijaDay === day) return { ok: false, code: 'used', msg: OUIJA_USED };
  const left = remainingSpirits(cult, members);
  if (!left.length) return { ok: false, code: 'empty', msg: OUIJA_EMPTY };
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
