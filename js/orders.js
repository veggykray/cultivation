// Departments, career ranks, promotions and office appointments.
import { CONFIG, STAT_KEYS } from './config.js';
import { memberStats } from './engine.js';

export const DEPARTMENTS = [
  {
    id: 'priesthood',
    name: 'Ministry / Clergy',
    office: 'The Chapel',
    purpose: 'Rites, faith, cohesion, and the path to ordaining a Priest.',
    stats: ['devotion', 'occult'],
    ranks: ['Novice', 'Deacon', 'Priest', 'High Priest', 'Hierophant'],
    head: 'High Priest',
    specialisations: ['Ritualist', 'Oracle', 'Minister'],
    unlockFollowers: 0,
  },
  {
    id: 'watch',
    name: 'Watch & Defence',
    office: 'The Watch',
    purpose: 'Fictional turf defence, contest preparation, and keeping the hall ready.',
    stats: ['menace', 'devotion'],
    ranks: ['Lookout', 'Guard', 'Templar', 'Captain', 'Marshal'],
    head: 'Marshal',
    specialisations: ['Sentinel', 'Champion', 'Warden'],
    unlockFollowers: 4,
  },
  {
    id: 'outreach',
    name: 'Outreach & Care',
    office: 'The Street Office',
    purpose: 'Fictional stranger recruitment and the first word at the door.',
    stats: ['charm', 'devotion'],
    ranks: ['Listener', 'Envoy', 'Preacher', 'Missionary', 'Voice of the Hall'],
    head: 'Voice of the Hall',
    specialisations: ['Charmer', 'Witness'],
    unlockFollowers: 3,
  },
  {
    id: 'archive',
    name: 'Archive & Survey',
    office: 'The Archive',
    purpose: 'Research, doctrine notes, and reading the parish map.',
    stats: ['occult', 'devotion'],
    ranks: ['Copyist', 'Scribe', 'Scholar', 'Seer', 'Magister'],
    head: 'Magister',
    specialisations: ['Lorekeeper', 'Augur'],
    unlockFollowers: 3,
  },
  {
    id: 'treasury',
    name: 'Treasury & Workshop',
    office: 'The Workshop',
    purpose: 'Resources, room work, and purely game-world curios.',
    stats: ['charm', 'occult'],
    ranks: ['Assistant', 'Hand', 'Steward', 'Treasurer', 'Master of the Works'],
    head: 'Master of the Works',
    specialisations: ['Artisan', 'Steward'],
    unlockFollowers: 4,
  },
  {
    id: 'listening',
    name: 'The Listening Room',
    office: 'The Listening Room',
    purpose: 'Public standings, NPC rumours, and scouting rival turf. Never real people.',
    stats: ['charm', 'occult'],
    ranks: ['Runner', 'Observer', 'Whisperer', 'Spymaster', 'Keeper of Secrets'],
    head: 'Keeper of Secrets',
    specialisations: ['Scout', 'Rumour'],
    unlockFollowers: 6,
  },
  {
    id: 'care',
    name: 'Care & Welfare',
    office: 'The Infirmary',
    purpose: 'Fictional recovery, morale, and settling transferred followers.',
    stats: ['devotion', 'charm'],
    ranks: ['Helper', 'Attendant', 'Healer', 'Caretaker', 'Guardian of Souls'],
    head: 'Guardian of Souls',
    specialisations: ['Nurse', 'Host'],
    unlockFollowers: 5,
  },
  {
    id: 'survey',
    name: 'Parish Survey',
    office: 'The Parish Survey',
    purpose: 'Map notes, happening hints, and recovered lore. No real journeys required.',
    stats: ['charm', 'occult'],
    ranks: ['Apprentice', 'Rambler', 'Cartographer', 'Wayfinder', 'Master of the Map'],
    head: 'Master of the Map',
    specialisations: ['Walker', 'Reader'],
    unlockFollowers: 5,
  },
];

export const ROLE_DEPARTMENT = {
  Acolyte: 'priesthood', Oracle: 'priesthood', Seer: 'archive',
  Scribe: 'archive', Archivist: 'archive', Chronicler: 'archive',
  Enforcer: 'watch', Warden: 'watch',
  Envoy: 'outreach',
  Artisan: 'treasury', Apothecary: 'care',
  Cartographer: 'survey',
};

export const departmentById = id => DEPARTMENTS.find(d => d.id === id) || null;

export function careerXpOf(m) { return Math.max(0, m?.careerXp || 0); }

export function careerRankIndex(m) {
  if (Number.isFinite(m?.careerRank)) return Math.max(0, Math.min(4, m.careerRank | 0));
  return 0;
}

export function careerTitle(m) {
  const dept = departmentById(m?.departmentId);
  if (!dept) return m?.careerTitle || 'New Face';
  return dept.ranks[careerRankIndex(m)] || dept.ranks[0];
}

export function isPriest(m) {
  return m && m.status !== 'deceased' && m.status !== 'retired' && m.departmentId === 'priesthood' && careerRankIndex(m) >= (CONFIG.career?.priestRank ?? 2);
}

export function priestsOf(members) {
  return (members || []).filter(isPriest);
}

export function departmentUnlocked(dept, livingCount) {
  return (livingCount || 0) >= (dept.unlockFollowers || 0);
}

export function recommendDepartment(m) {
  return ROLE_DEPARTMENT[m?.role] || 'outreach';
}

export function qualifyPromotion(m, cult, members) {
  if (!m) return { ok: false, msg: 'No follower selected.' };
  if (m.status === 'deceased' || m.status === 'retired') return { ok: false, msg: 'They are no longer among the living followers.' };
  if (m.lock) return { ok: false, msg: 'They are locked for a contest.' };
  const dept = departmentById(m.departmentId);
  if (!dept) return { ok: false, msg: 'Assign them to a department first.' };
  const rank = careerRankIndex(m);
  if (rank >= 4) return { ok: false, msg: `${m.name} already holds the highest career rank.` };
  const needXp = (CONFIG.career?.xp || [0, 20, 60, 120, 220])[rank + 1];
  if (careerXpOf(m) < needXp) return { ok: false, msg: `${m.name} needs ${needXp} career XP for ${dept.ranks[rank + 1]}. They have ${careerXpOf(m)}.` };
  const stats = memberStats(m);
  const primary = dept.stats[0];
  const needStat = rank >= 1 ? 3 : 2;
  if ((stats[primary] || 0) < needStat) return { ok: false, msg: `${dept.ranks[rank + 1]} wants ${primary} ${needStat}. ${m.name} has ${stats[primary] || 0}.` };
  if (dept.id === 'priesthood' && rank + 1 === (CONFIG.career?.priestRank ?? 2)) {
    const ease = cult?.landmarkPriestEase;
    const devNeed = ease ? Math.max(2, (CONFIG.career?.priestDevotion || 3) - 1) : (CONFIG.career?.priestDevotion || 3);
    const occNeed = CONFIG.career?.priestOccult || 2;
    if ((stats.devotion || 0) < devNeed) return { ok: false, msg: `A Priest wants Devotion ${devNeed}. ${m.name} has ${stats.devotion || 0}.` };
    if ((stats.occult || 0) < occNeed) return { ok: false, msg: `A Priest wants Occult ${occNeed}. ${m.name} has ${stats.occult || 0}.` };
  }
  const cost = CONFIG.career?.promoteCost || 2;
  if ((cult?.attrs?.resources || 0) < cost) return { ok: false, msg: `Promotion wants ${cost} Resources.` };
  return { ok: true, nextRank: rank + 1, title: dept.ranks[rank + 1], cost, priest: dept.id === 'priesthood' && rank + 1 >= (CONFIG.career?.priestRank ?? 2) && rank < (CONFIG.career?.priestRank ?? 2) };
}

export function qualifyAppoint(m, officeId, cult, members) {
  const dept = departmentById(officeId);
  if (!dept) return { ok: false, msg: 'Unknown office.' };
  if (!m || m.departmentId !== officeId) return { ok: false, msg: 'They must already serve in that department.' };
  if (careerRankIndex(m) < 3) return { ok: false, msg: `${dept.head} wants a senior career rank.` };
  const taken = (members || []).find(x => x.officeId === officeId && x.id !== m.id && x.status !== 'deceased' && x.status !== 'retired');
  if (taken) return { ok: false, msg: `${taken.name} already holds ${dept.head}.` };
  return { ok: true, title: dept.head };
}

export function awardCareerXp(m, n) {
  const xp = careerXpOf(m) + Math.max(0, n | 0);
  return { ...m, careerXp: xp, careerTitle: careerTitle({ ...m, careerXp: xp }) };
}

export function defaultCareerFields(m) {
  return {
    departmentId: m.departmentId || null,
    careerXp: m.careerXp || 0,
    careerRank: m.careerRank || 0,
    careerTitle: m.careerTitle || 'New Face',
    officeId: m.officeId || null,
    specialisation: m.specialisation || null,
    hallId: m.hallId || m.owner || null,
  };
}

export function departmentCounts(members) {
  const counts = Object.fromEntries(DEPARTMENTS.map(d => [d.id, 0]));
  for (const m of members || []) {
    if (m.status === 'deceased' || m.status === 'retired') continue;
    if (m.departmentId && counts[m.departmentId] != null) counts[m.departmentId]++;
  }
  return counts;
}

export function statHint(m, dept) {
  const s = memberStats(m);
  return (dept?.stats || STAT_KEYS).map(k => `${k} ${s[k] || 0}`).join(' · ');
}
