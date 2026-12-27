// Parish fog of war. New halls see the home town patch; walking and scouting
// lift the mist. Existing saves keep fog cleared around places they already know.
import { dist } from './engine.js';
import { surveyStaff } from './hidden.js';
import { zoneIdForAnchor, unlockedZonesOf } from './towns.js';
import { TOWN_CENTRES } from './travel.js';
import { PUB_VENUES } from './tombola.js';
import { TOWN_GARAGES } from './garages.js';

export const FOG_SCHEMA = 1;
export const START_SPOT_COUNT = 4;
export const START_ZOOM = 0.15;
export const HOME_REVEAL_M = 980;
export const SPOT_REVEAL_M = 280;
export const WALK_REVEAL_M = 1680;
export const ROUTE_REVEAL_M = 740;
export const SCOUT_REVEAL_M = 1950;
export const SIGHT_REVEAL_M = 540;
export const TOWN_SIGHT_M = 2400;
export const TOWN_PATCH_M = 1680;
export const PATCH_CAP = 96;
export const SCOUT_HOURS = 1.4;
export const SCOUT_APPROACHES = 1;

export function emptyFog() {
  return { fogSchema: FOG_SCHEMA, fogPatches: [], fogSpots: [], fogScoutDay: null };
}

export function fogOf(cult) {
  return {
    fogSchema: cult?.fogSchema || 0,
    fogPatches: Array.isArray(cult?.fogPatches) ? cult.fogPatches : [],
    fogSpots: Array.isArray(cult?.fogSpots) ? cult.fogSpots : [],
    fogScoutDay: cult?.fogScoutDay ?? null,
  };
}

export function hasFogSave(cult) {
  return Number(cult?.fogSchema) === FOG_SCHEMA && Array.isArray(cult?.fogPatches);
}

function finitePoint(p) {
  return p && Number.isFinite(p.E) && Number.isFinite(p.N);
}

function cloneFog(fog) {
  const src = fogOf(fog);
  return {
    fogSchema: FOG_SCHEMA,
    fogPatches: src.fogPatches.map(p => ({ E: p.E, N: p.N, r: p.r })),
    fogSpots: [...src.fogSpots],
    fogScoutDay: src.fogScoutDay,
  };
}

function patchCovers(outer, inner) {
  return dist(outer, inner) + inner.r <= outer.r + 8;
}

export function mergeFogPatches(patches) {
  const list = (patches || []).filter(p => finitePoint(p) && Number.isFinite(p.r) && p.r > 40)
    .map(p => ({ E: p.E, N: p.N, r: p.r }));
  const kept = [];
  for (const p of list) {
    if (kept.some(k => patchCovers(k, p))) continue;
    for (let i = kept.length - 1; i >= 0; i--) {
      if (patchCovers(p, kept[i])) kept.splice(i, 1);
    }
    kept.push(p);
  }
  if (kept.length <= PATCH_CAP) return kept;
  kept.sort((a, b) => b.r - a.r);
  return kept.slice(0, PATCH_CAP);
}

export function addFogPatch(fog, E, N, r) {
  const next = cloneFog(fog);
  if (!Number.isFinite(E) || !Number.isFinite(N) || !Number.isFinite(r) || r <= 0) return next;
  next.fogPatches = mergeFogPatches([...next.fogPatches, { E, N, r }]);
  return next;
}

export function pointRevealed(fog, E, N, inset = 0) {
  if (!Number.isFinite(E) || !Number.isFinite(N)) return false;
  const patches = fogOf(fog).fogPatches;
  if (!patches.length) return false;
  return patches.some(p => dist(p, { E, N }) <= Math.max(40, p.r - inset));
}

export function anchorRevealed(fog, anchor) {
  if (!anchor) return false;
  if (anchor.hidden) return pointRevealed(fog, anchor.E, anchor.N, 40) && fogOf(fog).fogSpots.includes(anchor.id);
  if (fogOf(fog).fogSpots.includes(anchor.id)) return true;
  return pointRevealed(fog, anchor.E, anchor.N, 40);
}

export function rememberSpots(fog, anchors, extraIds = []) {
  const next = cloneFog(fog);
  const ids = new Set(next.fogSpots);
  for (const id of extraIds) if (id) ids.add(id);
  for (const a of anchors || []) {
    if (a?.hidden) continue;
    if (a?.id && pointRevealed(next, a.E, a.N, 20)) ids.add(a.id);
  }
  next.fogSpots = [...ids];
  return next;
}

export function nearestSpots(home, anchors, n = START_SPOT_COUNT) {
  if (!finitePoint(home)) return [];
  return (anchors || [])
    .filter(a => a && Number.isFinite(a.E) && Number.isFinite(a.N) && !a.hidden)
    .map(a => ({ a, d: dist(home, a) }))
    .sort((x, y) => x.d - y.d || String(x.a.id).localeCompare(String(y.a.id)))
    .slice(0, Math.max(1, n))
    .map(x => x.a);
}

export function nearestTownId(home) {
  if (!finitePoint(home)) return null;
  let best = null, bd = Infinity;
  for (const town of Object.values(TOWN_CENTRES)) {
    const d = dist(home, town);
    if (d < bd) { bd = d; best = town.id; }
  }
  return best;
}

export function townLandmarks(zoneId, anchors, home = null) {
  const centre = home && finitePoint(home) ? home : TOWN_CENTRES[zoneId];
  return (anchors || []).filter(a => {
    if (!a || a.hidden || !Number.isFinite(a.E) || !Number.isFinite(a.N)) return false;
    if (zoneId && zoneIdForAnchor(a) !== zoneId) return false;
    return !centre || dist(centre, a) <= TOWN_SIGHT_M;
  });
}

export function townExtras(zoneId) {
  const extras = [];
  const pub = PUB_VENUES.find(v => v.zoneId === zoneId);
  const garage = TOWN_GARAGES.find(g => g.zoneId === zoneId);
  if (pub) extras.push(pub);
  if (garage) extras.push(garage);
  return extras;
}

export function revealTownSites(fog, zoneId, anchors = []) {
  let next = cloneFog(fog);
  if (!zoneId) return next;
  const centre = TOWN_CENTRES[zoneId];
  if (centre) next = addFogPatch(next, centre.E, centre.N, TOWN_PATCH_M);
  for (const a of townLandmarks(zoneId, anchors, centre)) {
    next = addFogPatch(next, a.E, a.N, SPOT_REVEAL_M);
  }
  for (const extra of townExtras(zoneId)) {
    if (Number.isFinite(extra.E) && Number.isFinite(extra.N)) {
      next = addFogPatch(next, extra.E, extra.N, Math.max(SPOT_REVEAL_M, 420));
    }
  }
  return rememberSpots(next, anchors, townLandmarks(zoneId, anchors, centre).map(a => a.id));
}

export function revealUnlockedTowns(fog, cult, anchors = []) {
  let next = cloneFog(fog);
  const open = unlockedZonesOf(cult || {}, []);
  for (const zoneId of open) next = revealTownSites(next, zoneId, anchors);
  return next;
}

export function startFog(home, anchors, opts = {}) {
  let fog = emptyFog();
  if (!finitePoint(home)) return fog;
  const close = nearestSpots(home, anchors, START_SPOT_COUNT);
  fog = addFogPatch(fog, home.E, home.N, HOME_REVEAL_M);
  for (const a of close) fog = addFogPatch(fog, a.E, a.N, SPOT_REVEAL_M);
  const zoneId = opts.zoneId || nearestTownId(home);
  if (zoneId) fog = revealTownSites(fog, zoneId, anchors);
  fog = rememberSpots(fog, anchors, close.map(a => a.id));
  return fog;
}

export function revealAround(fog, E, N, r, anchors = []) {
  let next = addFogPatch(fog, E, N, r);
  next = rememberSpots(next, anchors);
  return next;
}

export function revealRoute(fog, from, to, anchors = [], opts = {}) {
  let next = cloneFog(fog);
  const scale = Number(opts.scale) > 0 ? Number(opts.scale) : 1;
  const sight = SIGHT_REVEAL_M * scale;
  const route = ROUTE_REVEAL_M * scale;
  const walk = WALK_REVEAL_M * scale;
  if (finitePoint(from)) next = revealAround(next, from.E, from.N, sight, anchors);
  if (!finitePoint(from) || !finitePoint(to)) {
    if (finitePoint(to)) next = revealAround(next, to.E, to.N, walk, anchors);
    return next;
  }
  const span = dist(from, to);
  const steps = Math.max(1, Math.ceil(span / 380));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    next = addFogPatch(next, from.E + (to.E - from.E) * t, from.N + (to.N - from.N) * t, route);
  }
  next = revealAround(next, to.E, to.N, walk, anchors);
  return next;
}

export function foggedAnchors(fog, anchors) {
  return (anchors || []).filter(a => !anchorRevealed(fog, a));
}

export function revealedAnchors(fog, anchors) {
  return (anchors || []).filter(a => anchorRevealed(fog, a));
}

export function nextScoutTarget(fog, pos, anchors) {
  if (!finitePoint(pos)) return null;
  const hidden = foggedAnchors(fog, anchors).filter(a => Number.isFinite(a.E) && Number.isFinite(a.N));
  hidden.sort((a, b) => dist(pos, a) - dist(pos, b) || String(a.id).localeCompare(String(b.id)));
  return hidden[0] || null;
}

export function scoutClearing(fog, pos, target) {
  if (!finitePoint(pos) || !target || !Number.isFinite(target.E) || !Number.isFinite(target.N)) return null;
  const d = dist(pos, target);
  if (d <= SCOUT_REVEAL_M) return { E: target.E, N: target.N, r: SCOUT_REVEAL_M, target };
  const t = SCOUT_REVEAL_M / Math.max(d, 1);
  return {
    E: pos.E + (target.E - pos.E) * t,
    N: pos.N + (target.N - pos.N) * t,
    r: SCOUT_REVEAL_M,
    target,
  };
}

export function applyScout(fog, pos, anchors) {
  const target = nextScoutTarget(fog, pos, anchors);
  if (!target) return { fog: cloneFog(fog), target: null, clearing: null };
  const clearing = scoutClearing(fog, pos, target);
  const next = revealAround(fog, clearing.E, clearing.N, clearing.r, anchors);
  return { fog: next, target, clearing };
}

export function surveyCanScoutFree(members, cult, day) {
  if (!surveyStaff(members).length) return false;
  return cult?.fogScoutDay !== day;
}

export function scoutPlan(cult, members, day, { approachesLeft = 0, hoursLeft = 0 } = {}) {
  const staffed = surveyStaff(members).length > 0;
  const free = surveyCanScoutFree(members, cult, day);
  if (free) {
    return {
      ok: true,
      free: true,
      staffed,
      approaches: 0,
      hours: 0,
      line: 'Parish Survey will walk the fog line and mark the next patch.',
    };
  }
  if (approachesLeft < SCOUT_APPROACHES) {
    return { ok: false, free: false, staffed, approaches: SCOUT_APPROACHES, hours: SCOUT_HOURS, msg: 'No Words left today to send anyone into the fog.' };
  }
  if (hoursLeft + 1e-6 < SCOUT_HOURS) {
    return { ok: false, free: false, staffed, approaches: SCOUT_APPROACHES, hours: SCOUT_HOURS, msg: 'Not enough daylight left to scout the fog.' };
  }
  return {
    ok: true,
    free: false,
    staffed,
    approaches: SCOUT_APPROACHES,
    hours: SCOUT_HOURS,
    line: staffed
      ? 'Survey already walked today. Spend a Word and some daylight to scout again.'
      : 'Spend a Word and some daylight to scout the fog.',
  };
}

export function migrateFog(cult, { anchors = [], held = [], home = null, mapPos = null } = {}) {
  if (cult?.ai || cult?.npc) return { fog: emptyFog(), changed: false, migrated: false };
  const startHome = finitePoint(home) ? home : (finitePoint(mapPos) ? mapPos : null);
  const zoneId = cult?.startingZone || nearestTownId(startHome);
  if (hasFogSave(cult) && (cult.fogPatches || []).length) {
    let fog = rememberSpots(fogOf(cult), anchors);
    fog = revealUnlockedTowns(fog, cult, anchors);
    const before = fogOf(cult);
    const nextFields = fogSaveFields(fog);
    const changed = JSON.stringify(nextFields.fogPatches) !== JSON.stringify(mergeFogPatches(before.fogPatches || []))
      || JSON.stringify(nextFields.fogSpots) !== JSON.stringify([...(before.fogSpots || [])]);
    return { fog, changed, migrated: false };
  }
  const legacy = !hasFogSave(cult);
  if (!legacy) {
    let fog = startFog(startHome, anchors, { zoneId });
    fog = revealUnlockedTowns(fog, cult, anchors);
    return { fog, changed: true, migrated: false };
  }
  let fog = startFog(startHome, anchors, { zoneId });
  if (finitePoint(startHome)) fog = revealAround(fog, startHome.E, startHome.N, WALK_REVEAL_M, anchors);
  if (finitePoint(mapPos)) fog = revealAround(fog, mapPos.E, mapPos.N, WALK_REVEAL_M, anchors);
  for (const a of held || []) {
    if (finitePoint(a)) fog = revealAround(fog, a.E, a.N, WALK_REVEAL_M, anchors);
  }
  const open = new Set(unlockedZonesOf(cult, held));
  for (const a of anchors || []) {
    if (open.has(zoneIdForAnchor(a)) && finitePoint(a)) {
      fog = revealAround(fog, a.E, a.N, SPOT_REVEAL_M + 260, anchors);
    }
  }
  fog = revealUnlockedTowns(fog, cult, anchors);
  fog = rememberSpots(fog, anchors, (held || []).map(a => a.id));
  return { fog, changed: true, migrated: true };
}

export function fogSaveFields(fog) {
  const src = fogOf(fog);
  return {
    fogSchema: FOG_SCHEMA,
    fogPatches: mergeFogPatches(src.fogPatches),
    fogSpots: [...new Set(src.fogSpots)],
    fogScoutDay: src.fogScoutDay ?? null,
  };
}

export function settlementRevealed(fog, settlement) {
  if (!settlement) return false;
  return pointRevealed(fog, settlement.E, settlement.N, 0);
}

export function startViewFor(home, anchors, canvasW = 800, canvasH = 600) {
  const close = nearestSpots(home, anchors, Math.max(START_SPOT_COUNT, 8));
  const reach = close.length ? Math.max(1400, dist(home, close[close.length - 1]) + 420) : 1400;
  const span = Math.max(canvasW, canvasH, 320);
  const s = Math.max(0.11, Math.min(0.22, (span * 0.46) / reach));
  return { E: home.E, N: home.N, s: Number.isFinite(s) ? s : START_ZOOM };
}
