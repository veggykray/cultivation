// Hidden parish spots. Real pre-1940 places that stay off the sheet until
// Parish Survey reaches Master of the Map.
import { CONFIG } from './config.js';
import { careerRankIndex, careerTitle, careerXpOf } from './orders.js';
import { isLiving, isAwayOnJob } from './halls.js';
import { rarityIndex } from './engine.js';
import { weaponBonuses } from './weapons.js';

export const SURVEY_HIDDEN_RANK = 4;
export const SURVEY_HIDDEN_TITLE = 'Master of the Map';
export const HIDDEN_RARITY_STEPS = 1;
export const HIDDEN_CASH_RATE = 0.25;
export const HIDDEN_HAUL_NOTE = 'A blank corner of the sheet. Stranger company, and a heavier haul. Mythics still have to be earned.';

export const HIDDEN_SPOTS = [
  {
    "id": "h-bankfield-halifax",
    "name": "Bankfield Museum, Halifax",
    "category": "manor",
    "kind": "manor",
    "town": "Halifax",
    "built": "1857–67",
    "note": "Grade II listed stone mansion on Boothtown Road, built for Colonel Edward Akroyd and opened as a museum in 1887.",
    "lat": 53.732511,
    "lng": -1.863357,
    "E": 409112,
    "N": 426244,
    "radius": 100,
    "settlement": "halifax-calderdale",
    "district": "Calderdale",
    "near": "Halifax · Historic Manor · 1857–67",
    "status": "verified",
    "source": "Verified pre-1940 Calderdale and Huddersfield hidden landmark",
    "hidden": true
  },
  {
    "id": "h-bridestones-todmorden",
    "name": "The Bridestones, Todmorden",
    "category": "woods",
    "kind": "woods",
    "town": "Todmorden",
    "built": "Ancient gritstone",
    "note": "Weathered Kinderscout Grit tors on Bridestones Moor above Todmorden, including the pedestal rock known as the Bride Stone.",
    "lat": 53.7369,
    "lng": -2.104,
    "E": 393237,
    "N": 426729,
    "radius": 100,
    "settlement": "todmorden-calderdale",
    "district": "Calderdale",
    "near": "Todmorden · Woods · Ancient gritstone",
    "status": "verified",
    "source": "Verified pre-1940 Calderdale and Huddersfield hidden landmark",
    "hidden": true
  },
  {
    "id": "h-widdop-reservoir",
    "name": "Widdop Reservoir",
    "category": "woods",
    "kind": "woods",
    "town": "Hebden Bridge",
    "built": "1871–78",
    "note": "Halifax Corporation reservoir in the Widdop valley, designed by J. F. Bateman and opened in 1878.",
    "lat": 53.7924,
    "lng": -2.105684,
    "E": 393135,
    "N": 432904,
    "radius": 100,
    "settlement": "hebden-bridge-calderdale",
    "district": "Calderdale",
    "near": "Hebden Bridge · Woods · 1871–78",
    "status": "verified",
    "source": "Verified pre-1940 Calderdale and Huddersfield hidden landmark",
    "hidden": true
  },
  {
    "id": "h-ringstone-edge-reservoir",
    "name": "Ringstone Edge Reservoir, Barkisland",
    "category": "woods",
    "kind": "woods",
    "town": "Barkisland",
    "built": "1881–86",
    "note": "Wakefield Corporation reservoir above Barkisland, with Grade II wheelhouses of 1886 by Thomas Hawksley.",
    "lat": 53.659637,
    "lng": -1.927056,
    "E": 404918,
    "N": 418130,
    "radius": 100,
    "settlement": "barkisland-calderdale",
    "district": "Calderdale",
    "near": "Barkisland · Woods · 1881–86",
    "status": "verified",
    "source": "Verified pre-1940 Calderdale and Huddersfield hidden landmark",
    "hidden": true
  },
  {
    "id": "h-smith-house-lightcliffe",
    "name": "Smith House, Lightcliffe",
    "category": "manor",
    "kind": "manor",
    "town": "Lightcliffe",
    "built": "1672",
    "note": "Grade II listed house on Smith House Lane, dated 1672, with remains of an early 16th-century timber-framed hall.",
    "lat": 53.71839,
    "lng": -1.78539,
    "E": 414260,
    "N": 424686,
    "radius": 100,
    "settlement": "thornhills-calderdale",
    "district": "Calderdale",
    "near": "Lightcliffe · Historic Manor · 1672",
    "status": "verified",
    "source": "Verified pre-1940 Calderdale and Huddersfield hidden landmark",
    "hidden": true
  },
  {
    "id": "h-longley-old-hall",
    "name": "Longley Old Hall, Newsome",
    "category": "manor",
    "kind": "manor",
    "town": "Newsome",
    "built": "C17",
    "note": "Grade II* hall at Longley, former home of the Ramsden family, shown on Senior's map of Almondbury parish in 1634.",
    "lat": 53.6314,
    "lng": -1.7682,
    "E": 415426,
    "N": 415011,
    "radius": 100,
    "settlement": "newsome-kirklees",
    "district": "Kirklees",
    "near": "Newsome · Historic Manor · C17",
    "status": "verified",
    "source": "Verified pre-1940 Calderdale and Huddersfield hidden landmark",
    "hidden": true
  },
  {
    "id": "h-bilberry-reservoir",
    "name": "Bilberry Reservoir, Holme",
    "category": "woods",
    "kind": "woods",
    "town": "Holme",
    "built": "1839–45",
    "note": "Holme valley reservoir whose embankment failed in February 1852, flooding Holmfirth. The dam was rebuilt in 1853.",
    "lat": 53.55944,
    "lng": -1.84556,
    "E": 410328,
    "N": 406991,
    "radius": 100,
    "settlement": "holme-kirklees",
    "district": "Kirklees",
    "near": "Holme · Woods · 1839–45",
    "status": "verified",
    "source": "Verified pre-1940 Calderdale and Huddersfield hidden landmark",
    "hidden": true
  },
  {
    "id": "h-clayton-west-all-saints",
    "name": "All Saints' Church, Clayton West",
    "category": "church",
    "kind": "church",
    "town": "Clayton West",
    "built": "1875",
    "note": "Grade II listed parish church on Church Lane, Clayton West, with a slender wooden bell-cote.",
    "lat": 53.5946,
    "lng": -1.6107,
    "E": 425864,
    "N": 410962,
    "radius": 100,
    "settlement": "clayton-west-kirklees",
    "district": "Kirklees",
    "near": "Clayton West · Church · 1875",
    "status": "verified",
    "source": "Verified pre-1940 Calderdale and Huddersfield hidden landmark",
    "hidden": true
  },
  {
    "id": "h-red-house-gomersal",
    "name": "Red House, Gomersal",
    "category": "manor",
    "kind": "manor",
    "town": "Gomersal",
    "built": "c. 1660",
    "note": "Grade II* red-brick house at 281 Oxford Road, built for the Taylor family and later associated with Charlotte Brontë.",
    "lat": 53.732314,
    "lng": -1.686417,
    "E": 420785,
    "N": 426259,
    "radius": 100,
    "settlement": "gomersal-kirklees",
    "district": "Kirklees",
    "near": "Gomersal · Historic Manor · c. 1660",
    "status": "verified",
    "source": "Verified pre-1940 Calderdale and Huddersfield hidden landmark",
    "hidden": true
  },
  {
    "id": "h-birstall-st-peter",
    "name": "St Peter's Church, Birstall",
    "category": "church",
    "kind": "church",
    "town": "Birstall",
    "built": "c. 1100, rebuilt 1863–70",
    "note": "Grade II* parish church on Kirkgate, with a low Norman tower and a 15th-century bell stage.",
    "lat": 53.731555,
    "lng": -1.670202,
    "E": 421855,
    "N": 426179,
    "radius": 100,
    "settlement": "birstall-kirklees",
    "district": "Kirklees",
    "near": "Birstall · Church · c. 1100, rebuilt 1863–70",
    "status": "verified",
    "source": "Verified pre-1940 Calderdale and Huddersfield hidden landmark",
    "hidden": true
  }
];

const HIDDEN_IDS = new Set(HIDDEN_SPOTS.map(s => s.id));

export function isHiddenSpot(anchor) {
  if (!anchor) return false;
  if (typeof anchor === 'string') return HIDDEN_IDS.has(anchor);
  return !!(anchor.hidden || HIDDEN_IDS.has(anchor.id));
}

export function hiddenSpotById(id) {
  return HIDDEN_SPOTS.find(s => s.id === id) || null;
}

export function surveyStaff(members) {
  return (members || []).filter(m => isLiving(m) && !isAwayOnJob(m) && m.departmentId === 'survey');
}

export function bestSurveyRank(members) {
  let best = -1;
  for (const m of surveyStaff(members)) best = Math.max(best, careerRankIndex(m));
  return best;
}

export function surveyCanRevealHidden(members) {
  return bestSurveyRank(members) >= SURVEY_HIDDEN_RANK;
}

export function hiddenSpotsRevealed(cult, members) {
  if (cult?.hiddenSpotsFound) return true;
  return surveyCanRevealHidden(members);
}

export function knownAnchors(publicAnchors, cult, members) {
  const base = (publicAnchors || []).filter(a => !isHiddenSpot(a));
  if (!hiddenSpotsRevealed(cult, members)) return base;
  return base.concat(HIDDEN_SPOTS);
}

export function anchorsForRivals(publicAnchors, cult, members) {
  return knownAnchors(publicAnchors, cult, members);
}

export function hiddenSpotAllowed(anchor, cult, members) {
  if (!isHiddenSpot(anchor)) return true;
  return hiddenSpotsRevealed(cult, members);
}

export function surveyHiddenProgress(cult, members) {
  const staff = surveyStaff(members);
  const found = hiddenSpotsRevealed(cult, members);
  const total = HIDDEN_SPOTS.length;
  const hiddenCount = found ? 0 : total;
  const best = staff.slice().sort((a, b) => careerRankIndex(b) - careerRankIndex(a) || careerXpOf(b) - careerXpOf(a))[0] || null;
  const bestRank = best ? careerRankIndex(best) : -1;
  const xpNeed = (CONFIG.career?.xp || [0, 20, 60, 120, 220])[SURVEY_HIDDEN_RANK];
  const bestXp = best ? careerXpOf(best) : 0;
  const bestTitle = best ? careerTitle(best) : '';
  let line;
  if (found) line = `The blank corners are marked. None still hidden.`;
  else if (!staff.length) line = `${total} spots still hidden. Nobody is walking the sheet. A Master of the Map finds the blank corners.`;
  else if (bestRank >= SURVEY_HIDDEN_RANK) line = `${total} spots still hidden. A Master of the Map is on the desk.`;
  else line = `${total} spots still hidden. Highest Survey rank: ${bestTitle}. Master of the Map finds them. ${bestXp} / ${xpNeed} career XP.`;
  const rumour = !found && weaponBonuses(cult).surveyRumour ? HIDDEN_SPOTS[Math.abs((cult?.uid || 'cult').length + total) % HIDDEN_SPOTS.length] : null;
  if (rumour) line = `${line} Survey kit names a rumour: ${rumour.name}. The corner stays off the sheet until Master of the Map.`;
  return {
    found,
    total,
    hiddenCount,
    staffed: staff.length,
    bestRank,
    bestTitle,
    bestXp,
    xpNeed,
    rankNeed: SURVEY_HIDDEN_RANK,
    titleNeed: SURVEY_HIDDEN_TITLE,
    line,
  };
}

export function hiddenDispatchItems(cult, { dismissed } = {}) {
  if (!cult?.hiddenSpotsFound || cult.hiddenNoticeAck) return [];
  return HIDDEN_SPOTS.filter(s => !dismissed?.has?.('hidden:' + s.id)).map(s => ({
    id: 'hidden:' + s.id,
    kind: 'hidden',
    title: 'The sheet had a blank corner.',
    text: `Parish Survey marked ${s.name}. The old map had left that corner off.`,
    anchorId: s.id,
    place: s.name,
  }));
}

export function hiddenRarity(tierId, anchor) {
  if (!isHiddenSpot(anchor)) return tierId || 'common';
  const i = rarityIndex(tierId || 'common');
  const next = Math.min(CONFIG.tiers.length - 1, Math.max(0, i) + HIDDEN_RARITY_STEPS);
  return CONFIG.tiers[next].id;
}

export function hiddenCashBonus(amount) {
  const n = Math.round(Number(amount) || 0);
  if (n <= 0) return 0;
  return Math.round(n * HIDDEN_CASH_RATE);
}

export function allKnownAnchorRecords(publicAnchors) {
  return [...(publicAnchors || []).filter(a => !isHiddenSpot(a)), ...HIDDEN_SPOTS];
}
