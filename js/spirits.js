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
    ouijaName: 'DUNNE',
    role: 'Spirit',
    rarity: 'legendary',
    gender: 'f',
    photo: 'assets/spirits/mally-dunne.jpg',
    cutout: 'assets/spirits/cutout/mally-dunne.webp',
    faceCrop: [0.4024, 0.2118, 0.0911, 0.0904],
    quote: 'I never clocked off. The hall still wants a word.',
    backstory: 'A night presence in a brown overall, stood too still under the gallery. Folk in the hall say she keeps the last shift, and the new faces listen when she is in the room.',
    perk: { name: 'Last shift', text: 'Recruiting pitches +3 while she is in the hall.' },
    pitch: 3,
    stats: { devotion: 8, charm: 11, menace: 4, occult: 9 },
  },
  {
    id: 'calder-watcher',
    name: 'The Calder Watcher',
    ouijaName: 'WATCHER',
    role: 'Spirit',
    rarity: 'legendary',
    gender: 'm',
    photo: 'assets/spirits/calder-watcher.jpg',
    cutout: 'assets/spirits/cutout/calder-watcher.webp',
    faceCrop: [0.3992, 0.2677, 0.1089, 0.1082],
    quote: 'Keep to the towpath. I already heard the motor.',
    backstory: 'A wet coat on the Calder towpath after dusk. Nobody in the hall agrees on the face. The watch still feels a second pair of eyes.',
    perk: { name: 'Towpath watch', text: 'Raid chance is 18% lower while he is in the hall.' },
    watchDrop: 0.18,
    stats: { devotion: 7, charm: 5, menace: 10, occult: 8 },
  },
  {
    id: 'surveyor-hirst',
    name: 'Surveyor Hirst',
    ouijaName: 'HIRST',
    role: 'Spirit',
    rarity: 'legendary',
    gender: 'm',
    photo: 'assets/spirits/surveyor-hirst.jpg',
    cutout: 'assets/spirits/cutout/surveyor-hirst.webp',
    faceCrop: [0.315, 0.1796, 0.0956, 0.1003],
    quote: 'The sheet is wrong at that corner. I marked it in pencil.',
    backstory: 'An old surveyor on a misty packhorse track, still reading a folded map. The Survey desk finds his pencil marks in the margin, and the staff learn faster for it.',
    perk: { name: 'Pencil on the sheet', text: 'Parish Survey staff gain +8 career XP each day while he is in the hall. Hidden spots still need a Master of the Map.' },
    surveyXp: 8,
    stats: { devotion: 6, charm: 7, menace: 3, occult: 12 },
  },
  {
    id: 'mrs-kettle',
    name: 'Mrs Kettle',
    ouijaName: 'KETTLE',
    role: 'Spirit',
    rarity: 'legendary',
    gender: 'f',
    photo: 'assets/spirits/mrs-kettle.jpg',
    cutout: 'assets/spirits/cutout/mrs-kettle.webp',
    faceCrop: [0.4688, 0.2718, 0.0919, 0.1078],
    quote: 'Sit down. The tea is still hot, love.',
    backstory: 'An elderly woman in a floral housecoat, pouring tea in the back room. New faces settle when a mug is put in their hands.',
    perk: { name: 'The back-room pot', text: 'Each day, the most wavering follower gains 2 allegiance while she is in the hall.' },
    careDaily: 2,
    stats: { devotion: 12, charm: 9, menace: 2, occult: 7 },
  },
  {
    id: 'saddleworth-bound',
    name: 'The Bound of Saddleworth',
    ouijaName: 'BOUND',
    role: 'Spirit',
    rarity: 'legendary',
    gender: 'm',
    photo: 'assets/spirits/saddleworth-bound.jpg',
    cutout: 'assets/spirits/cutout/saddleworth-bound.webp',
    faceCrop: [0.3824, 0.1492, 0.0987, 0.1038],
    quote: 'You asked. I came as far as the door.',
    backstory: 'A thin man in a Sunday suit at a moorland farm door. The board brought him, and the Occult in the room rose.',
    perk: { name: 'Door on the tops', text: 'Occult +4 while he is in the hall. Helps the hall reach the stranger Mythics.' },
    occult: 4,
    stats: { devotion: 6, charm: 4, menace: 8, occult: 12 },
  },
  {
    id: 'wessenden-overflow',
    name: 'The Overflow at Wessenden',
    ouijaName: 'WESSENDEN',
    role: 'Spirit',
    rarity: 'mythic',
    gender: 'f',
    photo: 'assets/spirits/wessenden-overflow.jpg',
    cutout: 'assets/spirits/cutout/wessenden-overflow.webp',
    faceCrop: [0.3477, 0.1814, 0.1595, 0.2023],
    quote: 'The water counted you. Keep still.',
    backstory: 'A drowned woman on the Wessenden overflow after dark, anorak still running, mouth open on black water. The flash took the eyes. She stands in the hall dripping, and nobody sits alone while she is in the room.',
    perk: { name: 'The water keeps the count', text: 'Each day, every living follower with allegiance below 7, including spirits, gains 1 allegiance, up to 10, while she is in the hall.' },
    careBelow: 7,
    stats: { devotion: 14, charm: 5, menace: 8, occult: 12 },
  },
  {
    id: 'pell-vestry',
    name: 'Mr Pell of the Dark Vestry',
    ouijaName: 'PELL',
    role: 'Spirit',
    rarity: 'mythic',
    gender: 'm',
    photo: 'assets/spirits/pell-vestry.jpg',
    cutout: 'assets/spirits/cutout/pell-vestry.webp',
    faceCrop: [0.2116, 0.0945, 0.3042, 0.3658],
    quote: 'You used the flash. I kept the plate.',
    backstory: 'A vestry figure photographed too near, hymn books stacked behind him, one side of the face gone grey and the smile pulled too wide. The Constabulary have come to the hall and left without a name.',
    perk: { name: 'The vestry stays shut', text: 'If a raid reaches the hall while he is in it, the police take no weapon and hold nobody overnight. Notoriety still falls by 20.' },
    raidHold: true,
    stats: { devotion: 6, charm: 4, menace: 14, occult: 13 },
  },
  {
    id: 'nell',
    name: 'Nell',
    ouijaName: 'NELL',
    role: 'Spirit',
    rarity: 'epic',
    gender: 'f',
    photo: 'assets/spirits/nell.jpg',
    cutout: 'assets/spirits/cutout/nell.webp',
    faceCrop: [0.517, 0.2488, 0.1135, 0.1342],
    quote: 'The wheel still turns. I never came up.',
    backstory: 'Drowned mill girl, 1891. Went in the goit after the late shift and has been stood by the wheel ever since.',
    perk: { name: 'Goit-side', text: 'Occult +1 while she is in the hall.' },
    occult: 1,
    stats: { devotion: 5, charm: 6, menace: 5, occult: 9 },
  },
  {
    id: 'ethel',
    name: 'Ethel',
    ouijaName: 'ETHEL',
    role: 'Spirit',
    rarity: 'epic',
    gender: 'f',
    photo: 'assets/spirits/ethel.jpg',
    cutout: 'assets/spirits/cutout/ethel.webp',
    faceCrop: [0.4571, 0.2734, 0.1151, 0.1193],
    quote: 'That seat is kept. Sit somewhere else.',
    backstory: 'Chapel pew-opener, 1923. Kept the keys to the pews. Still shows folk to seats nobody booked.',
    perk: { name: 'Kept seats', text: 'Each day, one wavering follower gains 1 allegiance while she is in the hall.' },
    careDaily: 1,
    stats: { devotion: 6, charm: 7, menace: 3, occult: 8 },
  },
  {
    id: 'wilf',
    name: 'Wilf',
    ouijaName: 'WILF',
    role: 'Spirit',
    rarity: 'epic',
    gender: 'm',
    photo: 'assets/spirits/wilf.jpg',
    cutout: 'assets/spirits/cutout/wilf.webp',
    faceCrop: [0.4535, 0.3059, 0.1486, 0.147],
    quote: 'The clock stopped. The rounds did not.',
    backstory: 'Night watchman, dye works, 1936. Clocked the rounds every hour. The clock stopped; the rounds did not.',
    perk: { name: 'Hourly rounds', text: 'Raid chance is 6% lower while he is in the hall.' },
    watchDrop: 0.06,
    stats: { devotion: 4, charm: 4, menace: 7, occult: 9 },
  },
  {
    id: 'bess',
    name: 'Bess',
    ouijaName: 'BESS',
    role: 'Spirit',
    rarity: 'epic',
    gender: 'f',
    photo: 'assets/spirits/bess.jpg',
    cutout: 'assets/spirits/cutout/bess.webp',
    faceCrop: [0.4803, 0.258, 0.1651, 0.1749],
    quote: 'The water is cold. The work is not finished.',
    backstory: 'Washerwoman of the beck, 1884. Bent over the dolly tub so long she forgot to straighten up.',
    perk: { name: 'Dolly tub', text: 'Care work settles 1 extra wavering follower while she is in the hall.' },
    careDaily: 1,
    stats: { devotion: 6, charm: 6, menace: 4, occult: 8 },
  },
  {
    id: 'cyril',
    name: 'Cyril',
    ouijaName: 'CYRIL',
    role: 'Spirit',
    rarity: 'epic',
    gender: 'm',
    photo: 'assets/spirits/cyril.jpg',
    cutout: 'assets/spirits/cutout/cyril.webp',
    faceCrop: [0.4542, 0.2172, 0.1274, 0.1507],
    quote: 'I found the key. I did not find the door.',
    backstory: 'Choirmaster, locked in the vestry, 1948. Found the vestry key. Lost the way out. Still keeps time.',
    perk: { name: 'Keeps time', text: 'Parish Survey staff gain +3 career XP each day while he is in the hall.' },
    surveyXp: 3,
    stats: { devotion: 5, charm: 5, menace: 5, occult: 10 },
  },
  {
    id: 'tilly',
    name: 'Tilly',
    ouijaName: 'TILLY',
    role: 'Spirit',
    rarity: 'epic',
    gender: 'f',
    photo: 'assets/spirits/tilly.jpg',
    cutout: 'assets/spirits/cutout/tilly.webp',
    faceCrop: [0.4637, 0.3165, 0.1182, 0.1299],
    quote: 'Mam said wait on the step.',
    backstory: 'Terrace child on the back step, 1952. Waited on the step for her mam. The step is still warm in one spot.',
    perk: { name: 'Back step', text: 'Recruiting pitches +1 while she is in the hall.' },
    pitch: 1,
    stats: { devotion: 5, charm: 7, menace: 3, occult: 8 },
  },
  {
    id: 'rhoda',
    name: 'Rhoda',
    ouijaName: 'RHODA',
    role: 'Spirit',
    rarity: 'epic',
    gender: 'f',
    photo: 'assets/spirits/rhoda.jpg',
    cutout: 'assets/spirits/cutout/rhoda.webp',
    faceCrop: [0.5284, 0.281, 0.0781, 0.0852],
    quote: 'Monday came. I was still weaving.',
    backstory: 'Weaver found at the loom, 1911. The overlooker locked up. Rhoda was still weaving on Monday.',
    perk: { name: 'Still weaving', text: 'Occult +1 while she is in the hall.' },
    occult: 1,
    stats: { devotion: 5, charm: 5, menace: 6, occult: 9 },
  },
  {
    id: 'jabez',
    name: 'Jabez',
    ouijaName: 'JABEZ',
    role: 'Spirit',
    rarity: 'epic',
    gender: 'm',
    photo: 'assets/spirits/jabez.jpg',
    cutout: 'assets/spirits/cutout/jabez.webp',
    faceCrop: [0.4945, 0.1851, 0.1641, 0.1739],
    quote: 'Every grave in the yard. One kept back.',
    backstory: 'Sexton of the hillside chapel, 1899. Dug every grave in the yard and kept one back.',
    perk: { name: 'One kept back', text: 'Menace of the hall rises; raid chance is 5% lower while he is in the hall.' },
    watchDrop: 0.05,
    stats: { devotion: 4, charm: 3, menace: 8, occult: 9 },
  },
  {
    id: 'kelpie',
    name: 'Kelpie',
    ouijaName: 'KELPIE',
    role: 'Spirit',
    rarity: 'legendary',
    gender: 'f',
    photo: 'assets/spirits/kelpie.jpg',
    cutout: 'assets/spirits/cutout/kelpie.webp',
    faceCrop: [0.4497, 0.2278, 0.0955, 0.1071],
    quote: 'Which way is the ford from here?',
    backstory: 'River woman of the Calder, 1870s. Came up out of the water with weeds in her hair and asked the way to the ford.',
    perk: { name: 'Ford crossing', text: 'Recruiting pitches +2 while she is in the hall.' },
    pitch: 2,
    stats: { devotion: 6, charm: 9, menace: 6, occult: 10 },
  },
  {
    id: 'nixie',
    name: 'Nixie',
    ouijaName: 'NIXIE',
    role: 'Spirit',
    rarity: 'legendary',
    gender: 'f',
    photo: 'assets/spirits/nixie.jpg',
    cutout: 'assets/spirits/cutout/nixie.webp',
    faceCrop: [0.5074, 0.3095, 0.0617, 0.0655],
    quote: 'The pond is lower when I am not sat here.',
    backstory: 'Mill-pond girl, 1866. Sits on the sluice gate. The pond is lower when she is not.',
    perk: { name: 'Sluice gate', text: 'Occult +2 while she is in the hall.' },
    occult: 2,
    stats: { devotion: 7, charm: 8, menace: 5, occult: 11 },
  },
  {
    id: 'padfoot',
    name: 'Padfoot',
    ouijaName: 'PADFOOT',
    role: 'Spirit',
    rarity: 'legendary',
    gender: 'm',
    photo: 'assets/spirits/padfoot.jpg',
    cutout: 'assets/spirits/cutout/padfoot.webp',
    faceCrop: [0.4348, 0.248, 0.093, 0.1007],
    quote: 'The dog is a pace ahead. It does not look back.',
    backstory: 'Lane-end man with the black dog. Walks the lane end after dark. The dog is always a pace ahead, and never looks back.',
    perk: { name: 'Lane end', text: 'Raid chance is 12% lower while he is in the hall.' },
    watchDrop: 0.12,
    stats: { devotion: 6, charm: 4, menace: 11, occult: 10 },
  },
  {
    id: 'boggart',
    name: 'Boggart',
    ouijaName: 'BOGGART',
    role: 'Spirit',
    rarity: 'legendary',
    gender: 'm',
    photo: 'assets/spirits/boggart.jpg',
    cutout: 'assets/spirits/cutout/boggart.webp',
    faceCrop: [0.4597, 0.3032, 0.1041, 0.1133],
    quote: 'Leave the cream on the stair.',
    backstory: 'Lodger in the farm loft. Took the loft in 1902. The rent is a bowl of cream, left on the stair.',
    perk: { name: 'Bowl on the stair', text: 'Each day, the most wavering follower gains 1 allegiance while he is in the hall.' },
    careDaily: 1,
    stats: { devotion: 7, charm: 5, menace: 9, occult: 10 },
  },
  {
    id: 'gytrash',
    name: 'Gytrash',
    ouijaName: 'GYTRASH',
    role: 'Spirit',
    rarity: 'legendary',
    gender: 'm',
    photo: 'assets/spirits/gytrash.jpg',
    cutout: 'assets/spirits/cutout/gytrash.webp',
    faceCrop: [0.4806, 0.3301, 0.0571, 0.0628],
    quote: 'What hour is it? Do not answer.',
    backstory: 'Night traveller on the packhorse road. Met on the old road between towns. Asks the hour, and does not wait for the answer.',
    perk: { name: 'Asks the hour', text: 'Parish Survey staff gain +6 career XP each day while he is in the hall.' },
    surveyXp: 6,
    stats: { devotion: 5, charm: 6, menace: 10, occult: 11 },
  },
  {
    id: 'hester',
    name: 'Hester',
    ouijaName: 'HESTER',
    role: 'Spirit',
    rarity: 'legendary',
    gender: 'f',
    photo: 'assets/spirits/hester.jpg',
    cutout: 'assets/spirits/cutout/hester.webp',
    faceCrop: [0.433, 0.3163, 0.0939, 0.1046],
    quote: 'The better cures stayed in my pocket.',
    backstory: 'Cunning woman of the clough, 1848. Sold cures in twists of paper. Kept the better ones for herself.',
    perk: { name: 'Twist of paper', text: 'Each day, every living follower with allegiance below 6 gains 1 allegiance while she is in the hall.' },
    careBelow: 6,
    stats: { devotion: 8, charm: 7, menace: 4, occult: 12 },
  },
  {
    id: 'malkin',
    name: 'Malkin',
    ouijaName: 'MALKIN',
    role: 'Spirit',
    rarity: 'legendary',
    gender: 'f',
    photo: 'assets/spirits/malkin.jpg',
    cutout: 'assets/spirits/cutout/malkin.webp',
    faceCrop: [0.5595, 0.2778, 0.1213, 0.142],
    quote: 'The fire is still in. The cat knows.',
    backstory: 'Hearth woman of the old farm, 1790s. Sat by the fire in a farm nobody farms. The cat sat with her.',
    perk: { name: 'By the fire', text: 'Occult +2 while she is in the hall.' },
    occult: 2,
    stats: { devotion: 7, charm: 6, menace: 7, occult: 11 },
  },
  {
    id: 'shipton',
    name: 'Shipton',
    ouijaName: 'SHIPTON',
    role: 'Spirit',
    rarity: 'legendary',
    gender: 'f',
    photo: 'assets/spirits/shipton.jpg',
    cutout: 'assets/spirits/cutout/shipton.webp',
    faceCrop: [0.4316, 0.2687, 0.1498, 0.1668],
    quote: 'I told the dale. The dale did not thank me.',
    backstory: 'Prophesying widow, 1880s. Told the dale what was coming. The dale did not thank her.',
    perk: { name: 'What was coming', text: 'Hidden-spot leads are a little easier; Survey staff gain +4 career XP each day while she is in the hall.' },
    surveyXp: 4,
    stats: { devotion: 6, charm: 8, menace: 5, occult: 12 },
  },
  {
    id: 'barghest',
    name: 'Barghest',
    ouijaName: 'BARGHEST',
    role: 'Spirit',
    rarity: 'mythic',
    gender: 'm',
    photo: 'assets/spirits/barghest.jpg',
    cutout: 'assets/spirits/cutout/barghest.webp',
    faceCrop: [0.4587, 0.2829, 0.1017, 0.109],
    quote: 'They buried me outside the wall.',
    backstory: 'Churchyard hound-man, older than the parish. Buried outside the wall. Came back in through the lychgate anyway.',
    perk: { name: 'Outside the wall', text: 'If a raid reaches the hall while he is in it, the police hold nobody overnight. Notoriety still falls by 20.' },
    raidHold: true,
    stats: { devotion: 7, charm: 4, menace: 14, occult: 13 },
  },
  {
    id: 'herne',
    name: 'Herne',
    ouijaName: 'HERNE',
    role: 'Spirit',
    rarity: 'mythic',
    gender: 'm',
    photo: 'assets/spirits/herne.jpg',
    cutout: 'assets/spirits/cutout/herne.webp',
    faceCrop: [0.4401, 0.2579, 0.1198, 0.1277],
    quote: 'You hear the hounds first. Then nowt.',
    backstory: 'Huntsman of the high clough. Heard on the tops in winter. The hounds are heard first, then not at all.',
    perk: { name: 'The hounds first', text: 'Raid chance is 20% lower while he is in the hall.' },
    watchDrop: 0.2,
    stats: { devotion: 6, charm: 5, menace: 13, occult: 14 },
  },
  {
    id: 'malachi',
    name: 'Malachi',
    ouijaName: 'MALACHI',
    role: 'Spirit',
    rarity: 'mythic',
    gender: 'm',
    photo: 'assets/spirits/malachi.jpg',
    cutout: 'assets/spirits/cutout/malachi.webp',
    faceCrop: [0.4364, 0.3211, 0.147, 0.1694],
    quote: 'I preached the funeral. I did not attend.',
    backstory: 'Lay preacher who would not be buried, 1862. Preached his own funeral and then declined to attend it.',
    perk: { name: 'Declined the funeral', text: 'Each day, every living follower with allegiance below 7 gains 1 allegiance while he is in the hall.' },
    careBelow: 7,
    stats: { devotion: 12, charm: 7, menace: 6, occult: 13 },
  },
  {
    id: 'morwenna',
    name: 'Morwenna',
    ouijaName: 'MORWENNA',
    role: 'Spirit',
    rarity: 'mythic',
    gender: 'f',
    photo: 'assets/spirits/morwenna.jpg',
    cutout: 'assets/spirits/cutout/morwenna.webp',
    faceCrop: [0.4636, 0.275, 0.0877, 0.0984],
    quote: 'The wedding was called off. I still wait.',
    backstory: 'Woman in the chapel porch, veil damp. Waits in the porch for a wedding that was called off in 1851.',
    perk: { name: 'Called off', text: 'Recruiting pitches +4 while she is in the hall.' },
    pitch: 4,
    stats: { devotion: 11, charm: 10, menace: 5, occult: 12 },
  },
  {
    id: 'zephaniah',
    name: 'Zephaniah',
    ouijaName: 'ZEPHANIAH',
    role: 'Spirit',
    rarity: 'mythic',
    gender: 'm',
    photo: 'assets/spirits/zephaniah.jpg',
    cutout: 'assets/spirits/cutout/zephaniah.webp',
    faceCrop: [0.4548, 0.2644, 0.1065, 0.1061],
    quote: 'I locked the house. The singing carried on.',
    backstory: 'Elder of the closed meeting house. Locked the meeting house in 1879. The singing carried on without him.',
    perk: { name: 'The singing carried on', text: 'Occult +4 while he is in the hall.' },
    occult: 4,
    stats: { devotion: 10, charm: 6, menace: 8, occult: 14 },
  },
  {
    id: 'lavinia',
    name: 'Lavinia',
    ouijaName: 'LAVINIA',
    role: 'Spirit',
    rarity: 'mythic',
    gender: 'f',
    photo: 'assets/spirits/lavinia.jpg',
    cutout: 'assets/spirits/cutout/lavinia.webp',
    faceCrop: [0.4599, 0.2997, 0.0923, 0.0992],
    quote: 'Leave the parlour as it was.',
    backstory: 'Widow in the mill owner\'s parlour, 1880. Kept the parlour exactly as it was. The dust does not settle on her.',
    perk: { name: 'Exactly as it was', text: 'Each day, the two most wavering followers gain 1 allegiance while she is in the hall.' },
    careDaily: 2,
    stats: { devotion: 9, charm: 12, menace: 6, occult: 12 },
  },
  {
    id: 'ezekiel',
    name: 'Ezekiel',
    ouijaName: 'EZEKIEL',
    role: 'Spirit',
    rarity: 'mythic',
    gender: 'm',
    photo: 'assets/spirits/ezekiel.jpg',
    cutout: 'assets/spirits/cutout/ezekiel.webp',
    faceCrop: [0.4932, 0.2445, 0.0874, 0.0921],
    quote: 'Nobody arranged this funeral.',
    backstory: 'Grave-side preacher on the moor. Preaches at funerals nobody arranged, to mourners nobody counted.',
    perk: { name: 'Mourners nobody counted', text: 'Menace in the hall; raid chance is 15% lower while he is in the hall.' },
    watchDrop: 0.15,
    stats: { devotion: 8, charm: 5, menace: 12, occult: 14 },
  },
  {
    id: 'phineas',
    name: 'Phineas',
    ouijaName: 'PHINEAS',
    role: 'Spirit',
    rarity: 'mythic',
    gender: 'm',
    photo: 'assets/spirits/phineas.jpg',
    cutout: 'assets/spirits/cutout/phineas.webp',
    faceCrop: [0.4148, 0.3006, 0.1731, 0.1922],
    quote: 'The rope is worn smooth. The pews are empty.',
    backstory: 'Bell-ringer of the chapel with no congregation. Rings for services that stopped in 1903. The rope is worn smooth.',
    perk: { name: 'Worn smooth', text: 'Occult +5 while he is in the hall. Helps the hall reach the stranger Mythics.' },
    occult: 5,
    stats: { devotion: 9, charm: 6, menace: 9, occult: 15 },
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


export const SPIRIT_DRAW_WEIGHT = Object.freeze({ rare: 8, epic: 10, legendary: 4, mythic: 1 });

export function ouijaNameOf(spirit) {
  return String(spirit?.ouijaName || '').toUpperCase();
}

export function spiritByOuijaName(word) {
  const want = String(word || '').toUpperCase();
  return SPIRITS.find(s => ouijaNameOf(s) === want) || null;
}

export function spiritOuijaNames() {
  return SPIRITS.map(ouijaNameOf).filter(Boolean);
}

function weightedPick(pool, random = Math.random) {
  if (!pool.length) return null;
  const weights = pool.map(s => SPIRIT_DRAW_WEIGHT[s.rarity] || 1);
  const total = weights.reduce((n, w) => n + w, 0);
  let roll = Math.max(0, Math.min(0.999999, Number(random()) || 0)) * total;
  for (let i = 0; i < pool.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return pool[i];
  }
  return pool[pool.length - 1];
}

export function chaseSpiritPool(cult, members = [], opts = {}) {
  const unfound = remainingSpirits(cult, members, opts);
  if (unfound.length) return unfound;
  const ready = mythicSpiritsReady(cult, members, opts.occult);
  return SPIRITS.filter(s => s.rarity !== 'mythic' || ready);
}

export function drawSeanceSpirit(cult, members = [], { random = Math.random, occult } = {}) {
  return weightedPick(chaseSpiritPool(cult, members, { occult }), random);
}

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
  const pickRng = rng(`ouija-pick:${cult.uid || 'cult'}:${day}`);
  const spirit = found ? weightedPick(left, pickRng) : null;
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

export function spiritCutoutPath(spirit) {
  if (spirit?.cutout) return spirit.cutout;
  return spirit?.id ? `assets/spirits/cutout/${spirit.id}.webp` : '';
}

export function spiritFaceCrop(spirit) {
  const crop = spirit?.faceCrop;
  if (Array.isArray(crop) && crop.length === 4) return crop.map(Number);
  return [0.35, 0.12, 0.30, 0.28];
}
