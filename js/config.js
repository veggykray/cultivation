// Central, versioned balance config. Every number the rules use lives here.
// Change a value, republish, and both client logic and the admin screen follow.
export const CONFIG = {
  rulesVersion: 'rules-0.2-PROVISIONAL',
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
  // [min, max] total of the four stats, rolled per member. Caps are per stat.
  // Legendary and mythic are allowed to break 10.
  statBudget: {
    common: [10, 14],
    uncommon: [14, 18],
    rare: [18, 22],
    epic: [23, 27],
    legendary: [28, 33],
    mythic: [34, 40],
  },
  statCap: { common: 5, uncommon: 6, rare: 8, epic: 10, legendary: 12, mythic: 15 },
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
  transferAllegiance: 4, // allegiance meter after a forced change of hall (not the Devotion stat)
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

export const ROLES = ['Pew-Opener', 'Minute-Taker', 'Door-Lad', 'Tea-Leaf', 'Tin-Keeper', 'Bench-Hand', 'Key-Holder', 'Wire-Listener', 'Pub-Runner', 'Night-Chemist', 'Map-Lad', 'Parish-Hack'];
// role stat leanings: [devotion, charm, menace, occult]
export const ROLE_LEAN = {
  'Pew-Opener': [3, 1, 1, 0], 'Minute-Taker': [1, 0, 0, 3], 'Door-Lad': [1, 0, 3, 1], 'Tea-Leaf': [0, 2, 0, 2],
  'Tin-Keeper': [1, 0, 0, 3], 'Bench-Hand': [1, 1, 2, 1], 'Key-Holder': [2, 0, 2, 0], 'Wire-Listener': [0, 1, 0, 3],
  'Pub-Runner': [0, 3, 0, 1], 'Night-Chemist': [1, 1, 0, 2], 'Map-Lad': [1, 0, 1, 2], 'Parish-Hack': [1, 2, 0, 1],
};
// role synergy: a hand holding both roles gets the bonus (provisional resolver only)
export const SYNERGIES = [
  { roles: ['Tea-Leaf', 'Wire-Listener'], bonus: 3, name: 'Two cups, one omen' },
  { roles: ['Minute-Taker', 'Tin-Keeper'], bonus: 3, name: 'The minutes that weren\'t' },
  { roles: ['Door-Lad', 'Key-Holder'], bonus: 3, name: 'The side door' },
  { roles: ['Pub-Runner', 'Parish-Hack'], bonus: 2, name: 'Word gets round' },
  { roles: ['Bench-Hand', 'Night-Chemist'], bonus: 2, name: 'Ointment and nails' },
  { roles: ['Map-Lad', 'Pew-Opener'], bonus: 2, name: 'The long way to chapel' },
];

export const DOCTRINES = [
  { id: 'knowledge', name: 'Doctrine of the Back Room', text: 'Research yields +1 Mystery. The good notes live behind the boiler.' },
  { id: 'unity', name: 'Doctrine of the Shared Kettle', text: 'Rituals steady 1 extra Doubt and settle allegiance. Nobody leaves before the tea.' },
  { id: 'secrecy', name: 'Doctrine of Saying Nowt', text: 'Chaos rises 1 less from every action. What happens in the hall stays in the hall, more or less.' },
  { id: 'craft', name: 'Doctrine of Odd Jobs', text: 'Gathering yields +1 Resources. Someone always knows a man.' },
  { id: 'veil', name: 'Doctrine of the Thin Places', text: 'Discoveries grant +5 extra cult XP. Some pavements remember you.' },
];

export const ROOMS = [
  { id: 'meeting', name: 'Back room', text: '+2 active roster capacity per level' },
  { id: 'archive', name: 'Biscuit-tin archive', text: '+1 Mystery from research per level' },
  { id: 'training', name: 'Drill cupboard', text: '+1 XP when training per level' },
  { id: 'quarters', name: 'Spare bedrooms', text: '+2 reserve slots per level' },
  { id: 'reliquary', name: 'Locked sideboard', text: '+1 protected member per level' },
  { id: 'workshop', name: 'Shed', text: '+1 Resources from gathering per level' },
];

export const ARCHETYPES = [
  { id: 'mystic', name: 'The Mill Mystic', text: 'Faith-led. Still hears the looms after closing. Starts +2 Faith.', bonus: { faith: 2 } },
  { id: 'scholar', name: 'The Lapsed Librarian', text: 'Mystery-led. Knows which cards were torn out. Starts +2 Mystery.', bonus: { mystery: 2 } },
  { id: 'merchant', name: 'The Wool-Sale Dodger', text: 'Resource-led. Can price a secret and a pie. Starts +2 Resources.', bonus: { resources: 2 } },
  { id: 'preacher', name: 'The Moorland Voice', text: 'Recruitment-led. Talks to people waiting for the bus. Starts +1 Recruitment.', bonus: { recruitment: 1 } },
];
