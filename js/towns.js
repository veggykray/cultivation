// Geographic town zones for Calderdale, Huddersfield and Bradford.
// Every verified spot belongs to exactly one zone. Starting halls open one zone;
// neighbouring zones unlock through progression milestones. Bradford is the last
// chapter and the campaign boss town.

export const TOWN_ZONES = [
  {
    id: 'halifax',
    name: 'Halifax',
    hq: 'halifax-calderdale',
    blurb: 'The parish church, the mill chimneys, and the lanes around the old town.',
    towns: ['Halifax', 'Savile Park, Halifax', 'Shibden, Halifax', 'Siddal, Halifax', 'Holdsworth, Halifax', 'Illingworth', 'Copley', 'Southowram', 'Northowram', 'Wainstalls', 'Ogden', 'Shelf', 'Hipperholme', 'Lightcliffe', 'Coley'],
  },
  {
    id: 'huddersfield',
    name: 'Huddersfield',
    hq: 'huddersfield-kirklees',
    blurb: 'The town hall, the parish church, and the valleys south of the Colne.',
    towns: ['Huddersfield', 'Lockwood', 'Almondbury', 'Farnley Tyas', 'Linthwaite', 'Newsome', 'Lindley', 'Longwood', 'Milnsbridge', 'Golcar', 'Honley', 'Kirkheaton', 'Bradley', 'Armitage Bridge', 'Hillhouse, Huddersfield', 'Fixby, Huddersfield', 'Moldgreen, Huddersfield'],
  },
  {
    id: 'hebden',
    name: 'Hebden Bridge & Heptonstall',
    hq: 'hebden-bridge-calderdale',
    blurb: 'The packhorse town, the hill church, and the woods above the valley.',
    towns: ['Hebden Bridge', 'Heptonstall', 'Pecket Well', 'Cragg Vale', 'Mytholmroyd'],
  },
  {
    id: 'todmorden',
    name: 'Todmorden',
    hq: 'todmorden-calderdale',
    blurb: 'The western town, the pike on the hill, and the mills along the Calder.',
    towns: ['Todmorden', 'Cornholme'],
  },
  {
    id: 'brighouse',
    name: 'Brighouse & Rastrick',
    hq: 'brighouse-calderdale',
    blurb: 'The market town, the old civic hall, and the river crossing.',
    towns: ['Brighouse', 'Rastrick', 'Clifton, Brighouse'],
  },
  {
    id: 'sowerby',
    name: 'Sowerby Bridge & Elland',
    hq: 'sowerby-bridge-calderdale',
    blurb: 'The canal town, Elland, and the hill villages between the two.',
    towns: ['Sowerby Bridge', 'Elland', 'Sowerby', 'Greetland', 'West Vale', 'Barkisland', 'Ripponden', 'Rishworth', 'Mill Bank', 'Stainland', 'Luddenden', 'Luddenden Dean', 'Midgley'],
  },
  {
    id: 'holmfirth',
    name: 'Holmfirth & the Holme Valley',
    hq: 'holmfirth-kirklees',
    blurb: 'The Holme, the mill bottoms, and the hill churches south of Honley.',
    towns: ['Holmfirth', 'Meltham', 'Holmbridge', 'Holme', 'New Mill', 'Brockholes', 'Thongsbridge', 'Netherthong', 'Upperthong', 'Hinchliffe Mill', 'Wooldale', 'Hepworth', 'Wilshaw', 'Hade Edge', 'Scholes, Holme Valley'],
  },
  {
    id: 'kirkburton',
    name: 'Kirkburton & Denby Dale',
    hq: 'kirkburton-kirklees',
    blurb: 'All Hallows, the Dearne villages, and the tower on Emley Moor.',
    towns: ['Kirkburton', 'Denby Dale', 'Shepley', 'Skelmanthorpe', 'Emley', 'Emley Moor', 'Shelley', 'Highburton', 'Clayton West', 'Scissett', 'Birds Edge', 'Flockton', 'Grange Moor', 'Upper Cumberworth', 'Lower Cumberworth', 'Thurstonland', 'Stocksmoor'],
  },
  {
    id: 'dewsbury',
    name: 'Mirfield & Dewsbury',
    hq: 'dewsbury-kirklees',
    blurb: 'The Calder east of Cooper Bridge, the minster, and the Heavy Woollen towns.',
    towns: ['Mirfield', 'Dewsbury', 'Thornhill', 'Thornhill Lees', 'Ravensthorpe', 'Batley', 'Heckmondwike', 'Birstall', 'Liversedge', 'Gomersal', 'Cleckheaton', 'Roberttown'],
  },
  {
    id: 'bradford',
    name: 'Bradford',
    hq: 'bradford-bradford',
    boss: true,
    chapter: 10,
    blurb: 'The last papers. The cathedral, the wool halls, and the mills east of the Calder.',
    towns: ['Bradford', 'Saltaire', 'Manningham', 'Shipley', 'Undercliffe', 'Bowling', 'West Bowling', 'Great Horton', 'Little Germany', 'Manningham Mills', 'Queensbury', 'Thornton', 'Clayton', 'Idle', 'Eccleshill', 'Wibsey', 'Allerton', 'Heaton', 'Girlington', 'Frizinghall', 'Laisterdyke', 'Barkerend', 'Bradford Moor', 'Lister Hills', 'Low Moor', 'Bierley', 'Buttershaw', 'Wrose', 'Windhill', 'Bingley'],
  },
];

const TOWN_TO_ZONE = new Map();
for (const z of TOWN_ZONES) for (const t of z.towns) TOWN_TO_ZONE.set(t, z.id);

export const zoneById = id => TOWN_ZONES.find(z => z.id === id) || TOWN_ZONES[0];

export function zoneIdForTown(town) {
  if (!town) return 'halifax';
  if (TOWN_TO_ZONE.has(town)) return TOWN_TO_ZONE.get(town);
  const hit = TOWN_ZONES.find(z => town.includes(z.name.split(' ')[0]) || z.towns.some(t => town.includes(t)));
  return hit?.id || 'halifax';
}

export function zoneIdForAnchor(anchor) {
  return zoneIdForTown(anchor?.town);
}

export function zoneIdForHq(hq) {
  const hit = TOWN_ZONES.find(z => z.hq === hq);
  if (hit) return hit.id;
  if (!hq) return 'halifax';
  if (/halifax/.test(hq)) return 'halifax';
  if (/holmfirth|holme-valley|meltham|holmbridge|new-mill/.test(hq)) return 'holmfirth';
  if (/kirkburton|denby|shepley|skelmanthorpe|emley/.test(hq)) return 'kirkburton';
  if (/dewsbury|mirfield|batley|heckmondwike|thornhill|ravensthorpe/.test(hq)) return 'dewsbury';
  if (/huddersfield|kirklees|honley|linthwaite|kirkheaton/.test(hq)) return 'huddersfield';
  if (/hebden|heptonstall|mytholm/.test(hq)) return 'hebden';
  if (/todmorden/.test(hq)) return 'todmorden';
  if (/brighouse/.test(hq)) return 'brighouse';
  if (/sowerby|elland|ripponden/.test(hq)) return 'sowerby';
  if (/bradford|saltaire|manningham|shipley/.test(hq)) return 'bradford';
  return 'halifax';
}

export function zoneBounds(anchors, zoneId) {
  const spots = (anchors || []).filter(a => zoneIdForAnchor(a) === zoneId);
  if (!spots.length) return null;
  const Es = spots.map(a => a.E), Ns = spots.map(a => a.N);
  const pad = 700;
  return {
    minE: Math.min(...Es) - pad, maxE: Math.max(...Es) + pad,
    minN: Math.min(...Ns) - pad, maxN: Math.max(...Ns) + pad,
    E: (Math.min(...Es) + Math.max(...Es)) / 2,
    N: (Math.min(...Ns) + Math.max(...Ns)) / 2,
    count: spots.length,
  };
}

export function startingZoneOf(cult) {
  return cult?.startingZone || zoneIdForHq(cult?.hq) || 'halifax';
}

export function unlockedZonesOf(cult, heldAnchors = []) {
  const start = startingZoneOf(cult);
  const set = new Set([start, ...(cult?.unlockedZones || [])]);
  for (const a of heldAnchors || []) set.add(zoneIdForAnchor(a));
  return [...set];
}

export function zoneOpen(cult, anchor, heldAnchors = []) {
  if (!cult || cult.ai || cult.npc) return true;
  return unlockedZonesOf(cult, heldAnchors).includes(zoneIdForAnchor(anchor));
}

export function milestoneForZoneIndex(index, cfg) {
  const t = cfg || {};
  if (index <= 0) return { id: 'start', text: 'This is your starting town.' };
  if (index === 1) return { id: 'zone2', text: `Claim ${t.zone2?.spots ?? 2} spots in your home town, or reach ${t.zone2?.followers ?? 6} followers.` };
  if (index === 2) return { id: 'zone3', text: 'Ordain your first Priest, or claim a Stronghold.' };
  if (index === 3) return { id: 'zone4', text: `Adopt a Faith, or hold ${t.zone4?.spots ?? 5} spots.` };
  if (index === 4 || index === 5) return { id: 'zone5', text: `Hold a Seat of Power, expand the hall to ${t.zone5?.hallTier === 2 ? 35 : 35} followers' rooms, or reach ${t.zone5?.followers ?? 15} followers.` };
  if (index === 6) return { id: 'zone6', text: `Hold ${t.zone6?.spots ?? 8} spots, or reach ${t.zone6?.followers ?? 18} followers.` };
  if (index === 7) return { id: 'zone7', text: `Hold two Seats of Power, or hold ${t.zone7?.spots ?? 10} spots.` };
  if (index === 8) return { id: 'zone8', text: `Hold two Seats of Power and ${t.zone8?.spots ?? 12} spots, or reach ${t.zone8?.followers ?? 22} followers.` };
  return { id: 'zone9', text: `Hold three Seats of Power and ${t.zone9?.spots ?? 14} spots, or reach ${t.zone9?.followers ?? 24} followers. Bradford is the last chapter.` };
}

export function startingTownZones() {
  return TOWN_ZONES.filter(z => !z.boss);
}

export function campaignBossZone() {
  return TOWN_ZONES.find(z => z.boss) || TOWN_ZONES[TOWN_ZONES.length - 1];
}

export function neighbourOrder(startId) {
  const boss = TOWN_ZONES.filter(z => z.boss).map(z => z.id);
  const rest = TOWN_ZONES.filter(z => !z.boss).map(z => z.id);
  if (boss.includes(startId)) return [...boss, ...rest];
  const i = Math.max(0, rest.indexOf(startId));
  return [...rest.slice(i), ...rest.slice(0, i), ...boss];
}

export function evaluateTownUnlocks(cult, ctx = {}) {
  const start = startingZoneOf(cult);
  const order = neighbourOrder(start);
  const held = ctx.heldAnchors || [];
  const living = ctx.livingCount ?? 0;
  const homeSpots = held.filter(a => zoneIdForAnchor(a) === start).length;
  const spots = held.length;
  const priest = !!(ctx.hasPriest || cult?.ordinationState === 'ordained' || cult?.firstPriestId);
  const stronghold = held.some(a => (a.landmarkTier || ctx.tierOf?.(a)) === 'stronghold' || ctx.tierOf?.(a) === 'seat');
  const faith = !!(cult?.faithId && cult.faithId !== 'independent');
  const seat = held.some(a => (a.landmarkTier || ctx.tierOf?.(a)) === 'seat');
  const hallTier = cult?.hallTier || 0;
  const already = new Set(unlockedZonesOf(cult, held));
  const newly = [];
  const open = [order[0]];
  const checks = [
    () => homeSpots >= (ctx.cfg?.zone2?.spots ?? 2) || living >= (ctx.cfg?.zone2?.followers ?? 6),
    () => priest || stronghold,
    () => faith || spots >= (ctx.cfg?.zone4?.spots ?? 5),
    () => seat || hallTier >= (ctx.cfg?.zone5?.hallTier ?? 2) || living >= (ctx.cfg?.zone5?.followers ?? 15),
    () => seat && (hallTier >= 2 || living >= 15),
    () => spots >= (ctx.cfg?.zone6?.spots ?? 8) || living >= (ctx.cfg?.zone6?.followers ?? 18),
    () => held.filter(a => (a.landmarkTier || ctx.tierOf?.(a)) === 'seat').length >= 2 || spots >= (ctx.cfg?.zone7?.spots ?? 10),
    () => (held.filter(a => (a.landmarkTier || ctx.tierOf?.(a)) === 'seat').length >= 2 && spots >= (ctx.cfg?.zone8?.spots ?? 12)) || living >= (ctx.cfg?.zone8?.followers ?? 22),
    () => (held.filter(a => (a.landmarkTier || ctx.tierOf?.(a)) === 'seat').length >= 3 && spots >= (ctx.cfg?.zone9?.spots ?? 14)) || living >= (ctx.cfg?.zone9?.followers ?? 24),
  ];
  for (let i = 1; i < order.length; i++) {
    const ok = checks[Math.min(i - 1, checks.length - 1)]();
    if (!ok) break;
    open.push(order[i]);
    if (!already.has(order[i])) newly.push(order[i]);
  }
  for (const z of already) if (!open.includes(z)) open.push(z);
  return { start, order, unlocked: open, newly, checks: {
    homeSpots, living, priest, stronghold, faith, spots, seat, hallTier,
  } };
}

export function lockReason(cult, zoneId, ctx = {}) {
  const start = startingZoneOf(cult);
  const order = neighbourOrder(start);
  const idx = order.indexOf(zoneId);
  if (idx <= 0) return 'This is your starting town.';
  const unlocked = unlockedZonesOf(cult, ctx.heldAnchors || []);
  if (unlocked.includes(zoneId)) return 'This town is open.';
  return milestoneForZoneIndex(idx, ctx.cfg).text;
}
