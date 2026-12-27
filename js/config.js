// Central, versioned balance config. Every number the rules use lives here.
// Change a value, republish, and both client logic and the admin screen follow.
export const CONFIG = {
  rulesVersion: 'rules-0.7-solo-start',
  worldEpoch: Date.UTC(2026, 0, 1),          // world day 0 (UTC)
  launchAt: Date.UTC(2026, 11, 18),           // anomaly ready timestamp at launch
  // launch variety: [cumulative share, min weeks, max weeks] already unclaimed at launch.
  // Common, Uncommon, and an occasional Rare. Epic begins at 4 weeks, so day one stays under that.
  launchStagger: [[0.58, 0, 0.85], [0.88, 1, 1.85], [1, 2, 3.35]],
  cooldownDays: 7,
  claimRadiusM: 100,
  maxAccuracyM: 60,
  tiers: [
    { id: 'common',    name: 'Common',    weeks: 0,  color: '#b8ab92', shape: 'circle' },
    { id: 'uncommon',  name: 'Uncommon',  weeks: 1,  color: '#7fae6a', shape: 'diamond' },
    { id: 'rare',      name: 'Rare',      weeks: 2,  color: '#5b9bd5', shape: 'triangle' },
    { id: 'epic',      name: 'Epic',      weeks: 4,  color: '#b178d6', shape: 'square' },
    { id: 'legendary', name: 'Legendary', weeks: 8,  color: '#e2a93b', shape: 'star' },
    { id: 'mythic',    name: 'Mythic',    weeks: 12, color: '#e0475d', shape: 'eye' },
  ],
  // Rolled total, then a hard cap per stat. Rare and above are allowed past 10.
  statBudget: {
    common: [10, 14], uncommon: [14, 18], rare: [18, 22],
    epic: [23, 27], legendary: [28, 33], mythic: [34, 40],
  },
  statCap: { common: 5, uncommon: 6, rare: 8, epic: 10, legendary: 12, mythic: 15 },
  // Local plates by default. Set id to 'remote' and fill remote.{libraryUrl,generateUrl,headers}
  // to grow a cloud library. See PORTRAIT_PROVIDER_HOOK in js/portraits.js.
  portraitProvider: { id: 'local-manifest', remote: null },
  // Weird local happenings: a few anchors per six-hour window, chosen by hash.
  happening: { windowMs: 6 * 3600 * 1000, permille: 8, max: 4 },
  rolls: { faith: '3d6', resources: '2d6', mystery: '1d20', followers: '1d8', recruitment: '2d6' },
  yorkshireBonus: 1,
  starterRerolls: 1,
  founding: {
    stats: ['devotion', 'charm', 'menace', 'occult', 'cash'],
    cashMin: 30,
    cashMax: 180,
    cashStep: 5,
    statFloor: 2,
    statCap: 10,
  },
  protectedStarters: 3,
  handSize: 5,
  rosterBase: 12,
  reserveBase: 6,
  rosterFloor: 5,
  // New cults meet on the pavement (cap 6) and buy a base. Old hall tiers stay for legacy saves.
  population: {
    absoluteCap: 85,
    baseCap: 6,
    tiers: [12, 20, 35, 50],
    tierNames: ['Back Room', 'Side Rooms', 'The Long Hall', 'Fifty Souls'],
    expandCost: [200, 350, 550],
    warnAt: 78,
    schemaVersion: 2,
    propertiesSchema: 1,
  },
  career: {
    xp: [0, 20, 60, 120, 220],
    priestRank: 2,
    assignXp: 4,
    trainXp: 10,
    recruitXp: 8,
    ritualXp: 4,
    holdSpotXp: 2,
    promoteCost: 50,
    appointCost: 25,
    priestDevotion: 3,
    priestOccult: 2,
  },
  landmarks: {
    parishDc: 0,
    strongholdDc: 2,
    seatDc: 4,
  },
  towns: {
    zone2: { spots: 2, followers: 6 },
    zone3: { priest: true, stronghold: true },
    zone4: { faith: true, spots: 5 },
    zone5: { seat: true, hallTier: 2, followers: 15 },
    zone6: { spots: 8, followers: 18 },
    zone7: { seats: 2, spots: 10 },
    zone8: { seats: 2, spots: 12, followers: 22 },
    zone9: { seats: 3, spots: 14, followers: 24 },
  },
  margin: { narrow: 0.15, solid: 0.35 },
  transfersByTier: { draw: 0, narrow: 1, solid: 2, decisive: 3 },
  maxStake: 3,
  transferLoyalty: 4,
  demoVariance: 2,             // ± per card, seeded, provisional resolver only
  pairCooldownHours: 24,
  rankedPerDay: 1,
  challengeExpiryHours: 72,
  lifespan: { min: 60, max: 10000, median: 1400, spread: 0.85 },
  attrRange: [0, 100],
  cash: { unit: 25, cap: 999999, schema: 1, train: 25, fortify: 25, holdSpot: 20, holdSpotCap: 5 },
  rankXp: [0, 30, 80, 160, 280, 450, 700, 1000, 1400, 1900],
  doctrineSlotsAtRank: [1, 1, 1, 2, 2, 2, 3, 3, 3, 4],
  roomMaxLevel: 5,
  roomCost: lvl => 100 + lvl * 100,
  recruit: { base: 0.25, perPoint: 0.03, cap: 0.7, cost: 50 },
  // Pavement pitch: 2d6 + recruiter stat + hall bonus + sweetener, against DC.
  // DC = rarity base + the stranger's matching stat. Hall bonus stays Recruitment / 3.
  // Bases sit a notch above the old 8–18 curve so a good Common/Uncommon match is
  // no longer a 97% lock, without pushing ordinary approaches down to 3%.
  encounter: {
    failCooldownHours: 5,
    sweetenerCost: 50,
    sweetenerBonus: 2,
    rerollCost: 50,
    consolationXp: 2,
    critXp: 4,
    critAllegianceBonus: 2,
    flopChaos: 2,
    hallBonusDiv: 3,
    nearMissBy: 2,
    dcBase: { common: 12, uncommon: 12, rare: 14, epic: 15, legendary: 16, mythic: 17 },
    bribeMin: 15,
    bribeMax: 40,
    chanceFloor: 8,
    chanceCap: 86,
    nearBand: 12,
  },
  graceDaysWelcomeBack: 7,
  // AI rival halls. Caps are the whole point: a night in your pocket must not empty the followers.
  // Expansion is deliberately slow so a new hall is not buried under rival spots.
  rivals: {
    tickMs: 90 * 60 * 1000,
    maxCatchup: 4,
    startHolds: 1,
    homeGift: 2,
    holdCap: 5,
    rollCap: 16,
    starterRoll: 8,
    maxExpand: 1,
    expandChance: 0.38,
    expandEveryTicks: 2,
    earlyLead: 1,
    earlyUntil: 6,
    maxRecruit: 1,
    maxAnchorLoss: 1,
    maxPoach: 1,
    party: 3,
    homeDefence: 1.12,
    fortifyDefence: 1.28,
    rivalHome: 1.08,
    hexDefence: 0.8,
    hexMs: 3 * 60 * 60 * 1000,
    reachM: 25000,
  },
  // Shared-clock daylight. One budget for the cult, reset with the same world day as approaches.
  travel: {
    hoursPerDay: 12,
    footPerKm: 1.2,
    footMin: 0.25,
    bikePerKm: 0.45,
    bikeMin: 0.2,
    lightPerKm: 0.22,
    lightMin: 0.15,
    motorMin: 0.15,
    motorSlow: 0.14,
    motorFast: 0.10,
    motorSlowSpeed: 3.25,
    motorFastSpeed: 7.2,
    footReachM: 2500,
    moorCash: 0.35,
    moorRaritySteps: 1,
  },
  // Parish Board practice matches. Test play only: no transfers, no ranked lockouts.
  parish: {
    board: 3,
    handSize: 5,
    weirdBonus: 2,
    // Opening five lean on different edges so the first match is not five clones.
    starterShapes: ['devotion', 'charm', 'menace', 'occult', 'diagonal'],
    aiPauseMs: [500, 700],
    chainBeatMs: 280,
    tricks: {
      smudgeEdges: 2,
      fullSmudgeEdges: 4,
      curdlePenalty: 2,
      aiUnknownEdge: 4,
      upsideFollowers: 3,
      pinFollowers: 6,
      curdleFollowers: 8,
      fullSmudgeFollowers: 12,
      fullSmudgeHallTier: 1,
      switchFollowers: 15,
      switchHallTier: 2,
      rivalUpsideHostility: 40,
      rivalPinHostility: 44,
      rivalCurdleHostility: 50,
      rivalFullSmudgeHostility: 55,
      rivalSwitchHostility: 62,
    },
  },
};

export const ROLES = ['Acolyte', 'Scribe', 'Enforcer', 'Oracle', 'Archivist', 'Artisan', 'Warden', 'Seer', 'Envoy', 'Apothecary', 'Cartographer', 'Chronicler'];
// role stat leanings: [devotion, charm, menace, occult]
export const ROLE_LEAN = {
  Acolyte: [3, 1, 1, 0], Scribe: [1, 0, 0, 3], Enforcer: [1, 0, 3, 1], Oracle: [0, 2, 0, 2],
  Archivist: [1, 0, 0, 3], Artisan: [1, 1, 2, 1], Warden: [2, 0, 2, 0], Seer: [0, 1, 0, 3],
  Envoy: [0, 3, 0, 1], Apothecary: [1, 1, 0, 2], Cartographer: [1, 0, 1, 2], Chronicler: [1, 2, 0, 1],
};
// role synergy: a hand holding both roles gets the bonus (provisional resolver only)
export const SYNERGIES = [
  { roles: ['Oracle', 'Seer'], bonus: 3, name: 'Two candles, one wick' },
  { roles: ['Scribe', 'Archivist'], bonus: 3, name: 'The missing minute-book' },
  { roles: ['Enforcer', 'Warden'], bonus: 3, name: 'Bolt on the inside' },
  { roles: ['Envoy', 'Chronicler'], bonus: 2, name: 'Parish whisper' },
  { roles: ['Artisan', 'Apothecary'], bonus: 2, name: 'Salve and solder' },
  { roles: ['Cartographer', 'Acolyte'], bonus: 2, name: 'The long way by the reservoir' },
];

export const DOCTRINES = [
  { id: 'knowledge', name: 'Doctrine of the Margin Note', text: 'Research yields +1 Mystery. Landmark seances and Occult pitches gain +2.' },
  { id: 'unity', name: 'Doctrine of the Shared Cup', text: 'Rites steady 1 extra Doubt and settle one wavering soul.' },
  { id: 'secrecy', name: 'Doctrine of the Shut Gate', text: 'Chaos rises 1 less from every daily action. Bobby and Councillor Heat climbs 35% slower.' },
  { id: 'craft', name: 'Doctrine of the Good Shed', text: 'Gathering yields +£25 Cash.' },
  { id: 'veil', name: 'Doctrine of the Watched Road', text: 'Visiting a spot grants +5 extra cult XP.' },
  { id: 'open-mile', name: 'Doctrine of the Open Mile', text: '+2 Travel Hours every day.' },
];

export const ROOMS = [
  { id: 'meeting', name: 'The back room', text: '+2 active followers per level' },
  { id: 'archive', name: 'The damp archive', text: '+1 Mystery from research per level' },
  { id: 'training', name: 'Training cellar', text: '+1 XP when someone is trained per level' },
  { id: 'quarters', name: 'Reserve quarters', text: '+2 reserve followers per level' },
  { id: 'reliquary', name: 'The locked cupboard', text: '+1 follower who cannot be taken per level' },
  { id: 'workshop', name: 'The shed', text: '+£25 Cash from gathering per level' },
];

export const ARCHETYPES = [
  { id: 'mystic', name: 'The Night-Shift Mystic', text: 'Faith-led. Starts with +2 Faith and a lamp that has opinions.', bonus: { faith: 2 } },
  { id: 'scholar', name: 'The Librarian who Stayed Late', text: 'Mystery-led. Starts with +2 Mystery and ink on the cuff.', bonus: { mystery: 2 } },
  { id: 'merchant', name: 'The Man with the Van', text: 'Cash-led. Starts with +£50 and a story for the constable.', bonus: { resources: 2 } },
  { id: 'preacher', name: 'The Voice from the Back Room', text: 'Recruitment-led. Starts with +1 Recruitment and a carrying whisper.', bonus: { recruitment: 1 } },
];

export const APPROACHES = [
  { id: 'devotion', stat: 'devotion', label: 'Preach', hint: 'Preach the cult\'s beliefs and hope they listen.' },
  { id: 'charm', stat: 'charm', label: 'Sweet-talk', hint: 'Win them over with charm, a joke, or a harmless offer.' },
  { id: 'menace', stat: 'menace', label: 'Lean on them', hint: 'Intimidate them until joining feels easier than leaving.' },
  { id: 'occult', stat: 'occult', label: 'Show something uncanny', hint: 'Show them something occult and let them decide.' },
];
export const STAT_KEYS = ['devotion', 'charm', 'menace', 'occult'];
export const STAT_LABELS = { devotion: 'Devotion', charm: 'Charm', menace: 'Menace', occult: 'Occult' };
export const STAT_TIPS = {
  devotion: 'Devotion — how tightly they hold the rite when the biscuits run out',
  charm: 'Charm — how easily a door, a barman or a committee opens',
  menace: 'Menace — how little they need to raise their voice',
  occult: 'Occult — how much they already know that they should not',
};
export const LEADER_TIER = { mystic: 'rare', scholar: 'uncommon', merchant: 'common', preacher: 'epic' };
