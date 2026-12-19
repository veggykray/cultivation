// Vintage parish-survey helpers: zoom thresholds, ink-symbol classification,
// and a deterministic set of Calderdale / Huddersfield landmarks.
// Pure data and string rules so tests can lock the close-zoom behaviour.

export const CLOSE_SCALE = 0.08;
export const CLOSE_FADE_FROM = 0.055;
export const SYMBOL_KINDS = ['church', 'masonic', 'graveyard', 'parish', 'town_hall', 'mill', 'canal', 'woods', 'stone', 'castle', 'manor'];
export const BUILDING_KINDS = ['church', 'mill', 'town_hall', 'graveyard', 'masonic', 'woods', 'castle', 'manor'];
export const BUILDING_TYPE_LABELS = {
  church: 'Church',
  mill: 'Historic Mill',
  town_hall: 'Town Hall',
  graveyard: 'Victorian Graveyard',
  masonic: 'Masonic Hall',
  woods: 'Woods',
  castle: 'Castle & Tower',
  manor: 'Historic Manor',
};
export const SPOT_BACKDROPS = {
  church: 'assets/backdrops/yorkshire-church.jpg',
  mill: 'assets/backdrops/yorkshire-mill.jpg',
  town_hall: 'assets/backdrops/yorkshire-town-hall.jpg',
  graveyard: 'assets/backdrops/yorkshire-graveyard.jpg',
  masonic: 'assets/backdrops/yorkshire-masonic.jpg',
  woods: 'assets/backdrops/yorkshire-woods.jpg',
  castle: 'assets/backdrops/yorkshire-castle.jpg',
  manor: 'assets/backdrops/yorkshire-manor.jpg',
};

export function closeZoomAlpha(s) {
  if (!(s > CLOSE_FADE_FROM)) return 0;
  if (s >= CLOSE_SCALE) return 1;
  return (s - CLOSE_FADE_FROM) / (CLOSE_SCALE - CLOSE_FADE_FROM);
}
export function isCloseZoom(s) { return s >= CLOSE_SCALE; }

const RULES = [
  ['masonic', /\b(masonic|freemason(?:s|ry)?|lodge)\b/i],
  ['graveyard', /\b(grave(?:yard)?s?|cemeter(?:y|ies)|kirkyard|burial(?:\s+ground)?|churchyard)\b/i],
  ['church', /\b(church|chapel|minster|vicarage|abbey|kirk|oratory)\b/i],
  ['parish', /\b(parish\s+hall|working\s+men'?s|town\s+hall|institute|piece\s+hall|mechanics)\b/i],
  ['mill', /\b(mill|loom|bobbin|spindle|weaving|dyehouse)\b/i],
  ['canal', /\b(canal|lock|sluice|towpath|navigation|wharf|cut)\b/i],
  ['woods', /\b(wood|woods|clough|moor|crag|scar|shaw|forest|glen)\b/i],
  ['castle', /\b(castle|motte|folly)\b/i],
  ['manor', /\b(manor)\b/i],
  ['stone', /\b(standing\s+stone|cairn|bridestone|pike|monolith)\b/i],
];

export function surveyBlob(place = {}) {
  return [place.name, place.near, place.settlement, place.kind, place.category, place.label, place.title]
    .filter(Boolean).join(' ').replace(/[-_]/g, ' ');
}

export function classifySurveySymbol(place) {
  const raw = place?.category || place?.kind;
  if (BUILDING_KINDS.includes(raw)) return raw;
  if (raw === 'parish') return 'town_hall';
  const blob = surveyBlob(place);
  if (!blob.trim()) return null;
  for (const [kind, re] of RULES) if (re.test(blob)) return kind === 'parish' ? 'town_hall' : kind;
  return null;
}

export function surveyLabel(kind) {
  return ({
    church: 'Church', masonic: 'Masonic Hall', graveyard: 'Victorian Graveyard', parish: 'Town Hall',
    town_hall: 'Town Hall', mill: 'Historic Mill', canal: 'Lock', woods: 'Woods', stone: 'Stone',
    castle: 'Castle & Tower', manor: 'Historic Manor',
  })[kind] || '';
}

export function spotBackdrop(place) {
  const kind = classifySurveySymbol(place);
  return SPOT_BACKDROPS[kind] || 'assets/backdrops/yorkshire-moor.jpg';
}

export function spotSceneKey(place) {
  const kind = classifySurveySymbol(place);
  return SPOT_BACKDROPS[kind] ? kind : 'moor';
}

export function buildingTypeLabel(place) {
  const kind = classifySurveySymbol(place);
  return BUILDING_TYPE_LABELS[kind] || surveyLabel(kind) || 'Old building';
}

export function buildingSubtitle(place = {}) {
  const bits = [buildingTypeLabel(place), place.town, place.built].filter(Boolean);
  return bits.join(' · ') || place.near || '';
}

export function spotPlace(place = {}) {
  return place.name || place.near || 'that building';
}

// Real Calder Valley / Huddersfield parish features, placed on BNG metres.
// Decorative only: they never become claimable pavements.
export const AMBIENT_LANDMARKS = [
  { id: 'lm-halifax-minster', name: 'Halifax Minster', kind: 'church', E: 409665, N: 425378 },
  { id: 'lm-holy-trinity', name: 'Holy Trinity', kind: 'church', E: 408841, N: 425007 },
  { id: 'lm-heptonstall', name: 'St Thomas, Heptonstall', kind: 'church', E: 398871, N: 428548 },
  { id: 'lm-hebden-james', name: 'St James, Hebden Bridge', kind: 'church', E: 399233, N: 427135 },
  { id: 'lm-tod-unitarian', name: 'Unitarian Church', kind: 'church', E: 393715, N: 424225 },
  { id: 'lm-cross-stone', name: 'Cross Stone', kind: 'church', E: 394509, N: 425748 },
  { id: 'lm-sowerby-christ', name: 'Christ Church', kind: 'church', E: 406078, N: 423545 },
  { id: 'lm-elland-mary', name: 'St Mary, Elland', kind: 'church', E: 410757, N: 420961 },
  { id: 'lm-brighouse-martin', name: 'St Martin, Brighouse', kind: 'church', E: 414311, N: 423040 },
  { id: 'lm-hudds-parish', name: 'Huddersfield Parish Church', kind: 'church', E: 414548, N: 416588 },
  { id: 'lm-almondbury', name: 'All Hallows, Almondbury', kind: 'church', E: 416741, N: 415349 },
  { id: 'lm-ripponden', name: 'St Bartholomew', kind: 'church', E: 403969, N: 419683 },
  { id: 'lm-luddenden', name: 'St Mary, Luddenden', kind: 'church', E: 404182, N: 425591 },
  { id: 'lm-mytholm', name: 'St Michael, Mytholmroyd', kind: 'church', E: 401305, N: 426023 },
  { id: 'lm-illingworth', name: 'St Mary, Illingworth', kind: 'church', E: 407460, N: 430167 },
  { id: 'lm-honley', name: 'St Mary, Honley', kind: 'church', E: 414674, N: 412383 },
  { id: 'lm-kirkheaton', name: 'St John, Kirkheaton', kind: 'church', E: 418581, N: 418393 },
  { id: 'lm-greetland', name: 'St Thomas, Greetland', kind: 'church', E: 408571, N: 421168 },
  { id: 'lm-northowram', name: 'St Matthew, Northowram', kind: 'church', E: 411638, N: 427951 },
  { id: 'lm-rastrick', name: 'St Matthew, Rastrick', kind: 'church', E: 414227, N: 422306 },
  { id: 'lm-stainland', name: 'St Andrew, Stainland', kind: 'church', E: 407497, N: 419509 },
  { id: 'lm-shelf', name: 'St Michael, Shelf', kind: 'church', E: 412823, N: 428977 },
  { id: 'lm-linthwaite', name: 'Christ Church, Linthwaite', kind: 'church', E: 410019, N: 414173 },
  { id: 'lm-pellon', name: 'Pellon Church', kind: 'church', E: 407486, N: 426184 },
  { id: 'lm-warley', name: 'Warley Church', kind: 'church', E: 406036, N: 425070 },
  { id: 'lm-midgley', name: 'Midgley Church', kind: 'church', E: 403528, N: 426736 },
  { id: 'lm-cragg-vale', name: 'Cragg Vale Church', kind: 'church', E: 400428, N: 423508 },
  { id: 'lm-mount-tabor', name: 'Mount Tabor Chapel', kind: 'church', E: 405506, N: 427405 },
  { id: 'lm-halifax-masonic', name: 'Halifax Masonic Hall', kind: 'masonic', E: 409223, N: 425342 },
  { id: 'lm-hudds-masonic', name: 'Huddersfield Masonic Hall', kind: 'masonic', E: 414330, N: 416676 },
  { id: 'lm-brighouse-masonic', name: 'Brighouse Lodge', kind: 'masonic', E: 414714, N: 422952 },
  { id: 'lm-hebden-masonic', name: 'Hebden Bridge Lodge', kind: 'masonic', E: 399346, N: 427035 },
  { id: 'lm-tod-masonic', name: 'Todmorden Lodge', kind: 'masonic', E: 393662, N: 424136 },
  { id: 'lm-elland-masonic', name: 'Elland Lodge', kind: 'masonic', E: 410612, N: 420894 },
  { id: 'lm-sowerby-masonic', name: 'Sowerby Bridge Lodge', kind: 'masonic', E: 406223, N: 423646 },
  { id: 'lm-mytholm-masonic', name: 'Mytholmroyd Lodge', kind: 'masonic', E: 401417, N: 425956 },
  { id: 'lm-honley-masonic', name: 'Honley Lodge', kind: 'masonic', E: 414561, N: 412471 },
  { id: 'lm-lister-lane', name: 'Lister Lane Cemetery', kind: 'graveyard', E: 408549, N: 425774 },
  { id: 'lm-heptonstall-yard', name: 'Heptonstall Churchyard', kind: 'graveyard', E: 398832, N: 428582 },
  { id: 'lm-edgerton', name: 'Edgerton Cemetery', kind: 'graveyard', E: 413646, N: 417631 },
  { id: 'lm-lockwood-yard', name: 'Lockwood Cemetery', kind: 'graveyard', E: 413470, N: 414660 },
  { id: 'lm-piece-hall', name: 'Piece Hall', kind: 'parish', E: 409481, N: 425164 },
  { id: 'lm-hudds-hall', name: 'Huddersfield Town Hall', kind: 'parish', E: 414515, N: 416643 },
  { id: 'lm-halifax-wmc', name: 'Halifax Working Men\'s Club', kind: 'parish', E: 409336, N: 425186 },
  { id: 'lm-heptonstall-wmc', name: 'Heptonstall Club', kind: 'parish', E: 398977, N: 428404 },
  { id: 'lm-elland-hall', name: 'Elland Town Hall', kind: 'parish', E: 410599, N: 420961 },
  { id: 'lm-brighouse-hall', name: 'Brighouse Town Hall', kind: 'parish', E: 414555, N: 423085 },
  { id: 'lm-dean-clough', name: 'Dean Clough', kind: 'mill', E: 408800, N: 425563 },
  { id: 'lm-gibson-mill', name: 'Gibson Mill', kind: 'mill', E: 399129, N: 430095 },
  { id: 'lm-nutclough', name: 'Nutclough Mill', kind: 'mill', E: 399016, N: 427414 },
  { id: 'lm-copley-mill', name: 'Copley Mill', kind: 'mill', E: 408163, N: 423927 },
  { id: 'lm-prospect-mill', name: 'Prospect Mill', kind: 'mill', E: 409864, N: 421353 },
  { id: 'lm-callis-mill', name: 'Callis Mill', kind: 'mill', E: 399570, N: 427291 },
  { id: 'lm-luddenden-mill', name: 'Luddenden Foot Mill', kind: 'mill', E: 404321, N: 424623 },
  { id: 'lm-west-vale', name: 'West Vale Mill', kind: 'mill', E: 409343, N: 421292 },
  { id: 'lm-bowers-mill', name: 'Bowers Mill', kind: 'mill', E: 405514, N: 419951 },
  { id: 'lm-tuel-lane', name: 'Tuel Lane Lock', kind: 'canal', E: 405820, N: 423612 },
  { id: 'lm-salterhebble', name: 'Salterhebble Locks', kind: 'canal', E: 409452, N: 423095 },
  { id: 'lm-cooper-bridge', name: 'Cooper Bridge', kind: 'canal', E: 417489, N: 420614 },
  { id: 'lm-tod-lock', name: 'Todmorden Lock', kind: 'canal', E: 394158, N: 424402 },
  { id: 'lm-stoodley', name: 'Stoodley Pike', kind: 'stone', E: 397603, N: 424688 },
  { id: 'lm-bridestones', name: 'The Bridestones', kind: 'stone', E: 394934, N: 427939 },
  { id: 'lm-ringstone', name: 'Ringstone Edge', kind: 'stone', E: 403527, N: 418792 },
  { id: 'lm-hardcastle', name: 'Hardcastle Crags', kind: 'woods', E: 399307, N: 429850 },
  { id: 'lm-ovenden-wood', name: 'Ovenden Wood', kind: 'woods', E: 406693, N: 427073 },
  { id: 'lm-colden', name: 'Colden Clough', kind: 'woods', E: 396471, N: 428850 },
  { id: 'lm-cragg-woods', name: 'Cragg Vale Woods', kind: 'woods', E: 400362, N: 423397 },
  { id: 'lm-booth-wood', name: 'Booth Wood Moor', kind: 'woods', E: 403138, N: 416834 },
  { id: 'lm-norland-moor', name: 'Norland Moor', kind: 'woods', E: 406700, N: 422623 },
];

export const WATERWAYS = [
  { id: 'calder', name: 'River Calder', kind: 'river', pts: [
    [393695, 424069], [396200, 425400], [399240, 427069], [401219, 425845],
    [404189, 424623], [406104, 423512], [408348, 423738], [410797, 420961],
    [414622, 422641], [417469, 420648],
  ]},
  { id: 'rochdale', name: 'Rochdale Canal', kind: 'canal', pts: [
    [393827, 423958], [396400, 425200], [399174, 426957], [401417, 425734],
    [404050, 424480], [405906, 423401], [408200, 423620],
  ]},
  { id: 'calder-hebble', name: 'Calder and Hebble', kind: 'canal', pts: [
    [408200, 423620], [409452, 423095], [410532, 421072], [414400, 422400], [417489, 420614],
  ]},
  { id: 'colne', name: 'River Colne', kind: 'river', pts: [
    [410151, 414173], [412400, 415200], [414311, 416520], [416200, 418200], [417469, 420648],
  ]},
  { id: 'broad', name: 'Huddersfield Broad Canal', kind: 'canal', pts: [
    [414971, 416856], [416200, 418400], [417489, 420614],
  ]},
];

export function fogHash(str) {
  let h = 2166136261;
  const s = String(str);
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

export function fogRand(seed, i) {
  let n = Math.imul((seed >>> 0) ^ Math.imul(i + 1, 0x9e3779b1), 0x85ebca6b);
  n ^= n >>> 13;
  return (n >>> 0) / 4294967296;
}

function hullCross(o, a, b) {
  return (a.E - o.E) * (b.N - o.N) - (a.N - o.N) * (b.E - o.E);
}

export function convexHull(points) {
  const pts = (points || []).slice().sort((a, b) => a.E - b.E || a.N - b.N);
  if (pts.length <= 2) return pts;
  const lower = [];
  for (const p of pts) {
    while (lower.length >= 2 && hullCross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop();
    lower.push(p);
  }
  const upper = [];
  for (let i = pts.length - 1; i >= 0; i--) {
    const p = pts[i];
    while (upper.length >= 2 && hullCross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop();
    upper.push(p);
  }
  lower.pop(); upper.pop();
  return lower.concat(upper);
}

export function organicFogHull(points, seedKey, padM = 980) {
  const spots = points || [];
  if (!spots.length) return [];
  const seed = fogHash(seedKey);
  const cx = spots.reduce((s, p) => s + p.E, 0) / spots.length;
  const cy = spots.reduce((s, p) => s + p.N, 0) / spots.length;
  let hull = convexHull(spots);
  if (hull.length < 3) {
    const reach = padM * 0.72;
    hull = Array.from({ length: 11 }, (_, i) => {
      const a = (i / 11) * Math.PI * 2;
      const wobble = 0.78 + fogRand(seed, i) * 0.4;
      return { E: cx + Math.cos(a) * reach * wobble, N: cy + Math.sin(a) * reach * wobble };
    });
  }
  const out = [];
  for (let i = 0; i < hull.length; i++) {
    const a = hull[i], b = hull[(i + 1) % hull.length];
    const steps = 4;
    for (let s = 0; s < steps; s++) {
      const t = s / steps;
      const E = a.E + (b.E - a.E) * t;
      const N = a.N + (b.N - a.N) * t;
      const dx = E - cx, dy = N - cy;
      const len = Math.hypot(dx, dy) || 1;
      const wobble = (fogRand(seed, i * 11 + s) - 0.38) * padM * 0.62;
      const expand = padM + wobble;
      out.push({ E: E + dx / len * expand, N: N + dy / len * expand });
    }
  }
  return out;
}

export const LAND_WASHES = [
  { kind: 'woods', E: 399307, N: 429850, r: 780 },
  { kind: 'woods', E: 406693, N: 427073, r: 620 },
  { kind: 'woods', E: 396471, N: 428850, r: 540 },
  { kind: 'woods', E: 400362, N: 423397, r: 700 },
  { kind: 'woods', E: 404325, N: 420789, r: 480 },
  { kind: 'moor', E: 403138, N: 416834, r: 900 },
  { kind: 'moor', E: 397453, N: 417056, r: 860 },
  { kind: 'moor', E: 406700, N: 422623, r: 640 },
  { kind: 'moor', E: 397603, N: 424688, r: 720 },
  { kind: 'moor', E: 403527, N: 418792, r: 580 },
  { kind: 'water', E: 405371, N: 430409, r: 280 },
];
