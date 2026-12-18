// Central, versioned balance config. Every number the rules use lives here.
// Change a value, republish, and both client logic and the admin screen follow.
export const CONFIG = {
  rulesVersion: 'rules-0.1-PROVISIONAL',
  worldEpoch: Date.UTC(2026, 0, 1),          // world day 0 (UTC)
  launchAt: Date.UTC(2026, 11, 18),           // anomaly ready timestamp at launch
  // launch variety: [cumulative share, min weeks, max weeks] already unclaimed at launch
  launchStagger: [[0.55, 0, 0.9], [0.8, 1, 1.9], [0.92, 2, 3.9], [0.975, 4, 7.9], [0.995, 8, 11.9], [1, 12, 13]],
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
  statBudget: { common: 14, uncommon: 16, rare: 18, epic: 21, legendary: 24, mythic: 27 },
  statMax: 10,
  rolls: { faith: '3d6', resources: '2d6', mystery: '1d20', followers: '1d8', recruitment: '2d6' },
  yorkshireBonus: 1,
  starterRerolls: 1,
  protectedStarters: 3,
  handSize: 5,
  rosterBase: 12,
  reserveBase: 6,
  rosterFloor: 5,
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
  rankXp: [0, 30, 80, 160, 280, 450, 700, 1000, 1400, 1900],
  doctrineSlotsAtRank: [1, 1, 1, 2, 2, 2, 3, 3, 3, 4],
  roomMaxLevel: 5,
  roomCost: lvl => 4 + lvl * 4,
  recruit: { base: 0.25, perPoint: 0.03, cap: 0.7, cost: 2 },
  graceDaysWelcomeBack: 7,
};

export const ROLES = ['Acolyte', 'Scribe', 'Enforcer', 'Oracle', 'Archivist', 'Artisan', 'Warden', 'Seer', 'Envoy', 'Apothecary', 'Cartographer', 'Chronicler'];
// role stat leanings: [loyalty, charisma, strength, cunning]
export const ROLE_LEAN = {
  Acolyte: [3, 1, 1, 0], Scribe: [1, 0, 0, 3], Enforcer: [1, 0, 3, 1], Oracle: [0, 2, 0, 2],
  Archivist: [1, 0, 0, 3], Artisan: [1, 1, 2, 1], Warden: [2, 0, 2, 0], Seer: [0, 1, 0, 3],
  Envoy: [0, 3, 0, 1], Apothecary: [1, 1, 0, 2], Cartographer: [1, 0, 1, 2], Chronicler: [1, 2, 0, 1],
};
// role synergy: a hand holding both roles gets the bonus (provisional resolver only)
export const SYNERGIES = [
  { roles: ['Oracle', 'Seer'], bonus: 3, name: 'Twin sight' },
  { roles: ['Scribe', 'Archivist'], bonus: 3, name: 'Lost ledgers' },
  { roles: ['Enforcer', 'Warden'], bonus: 3, name: 'Iron gate' },
  { roles: ['Envoy', 'Chronicler'], bonus: 2, name: 'Silver tongue' },
  { roles: ['Artisan', 'Apothecary'], bonus: 2, name: 'Craft and cure' },
  { roles: ['Cartographer', 'Acolyte'], bonus: 2, name: 'Pilgrim road' },
];

export const DOCTRINES = [
  { id: 'knowledge', name: 'Doctrine of Knowledge', text: 'Research yields +1 Mystery.' },
  { id: 'unity', name: 'Doctrine of Unity', text: 'Rituals steady 1 extra Doubt and raise loyalty.' },
  { id: 'secrecy', name: 'Doctrine of Secrecy', text: 'Chaos rises 1 less from every action.' },
  { id: 'craft', name: 'Doctrine of Craft', text: 'Gathering yields +1 Resources.' },
  { id: 'veil', name: 'Protection of the Veil', text: 'Discoveries grant +5 extra cult XP.' },
];

export const ROOMS = [
  { id: 'meeting', name: 'Meeting room', text: '+2 active roster capacity per level' },
  { id: 'archive', name: 'Archive', text: '+1 Mystery from research per level' },
  { id: 'training', name: 'Training hall', text: '+1 XP when training per level' },
  { id: 'quarters', name: 'Quarters', text: '+2 reserve slots per level' },
  { id: 'reliquary', name: 'Reliquary', text: '+1 protected member per level' },
  { id: 'workshop', name: 'Workshop', text: '+1 Resources from gathering per level' },
];

export const ARCHETYPES = [
  { id: 'mystic', name: 'The Mill Mystic', text: 'Faith-led. Starts +2 Faith.', bonus: { faith: 2 } },
  { id: 'scholar', name: 'The Lapsed Scholar', text: 'Mystery-led. Starts +2 Mystery.', bonus: { mystery: 2 } },
  { id: 'merchant', name: 'The Wool Merchant', text: 'Resource-led. Starts +2 Resources.', bonus: { resources: 2 } },
  { id: 'preacher', name: 'The Moorland Voice', text: 'Recruitment-led. Starts +1 Recruitment.', bonus: { recruitment: 1 } },
];
