// Non-destructive save migration when map spawn points change.
// Old procedural ids look like a-{E}-{N}. Those are mapped to the nearest
// verified building. Unknown ids that cannot be parsed are dropped.
import { RIVAL_CULTS } from './flavour.js';
import { migrateCultCash } from './vehicles.js';
import { migrateCultWeapons } from './weapons.js';
import { migrateCultProperties } from './properties.js';
import { oldHallLivingCap } from './halls.js';
import { migrateBradfordBossName } from './campaign.js';

// Landmark Seance and Lost Contact chase fields left on old books. Ignored on
// load so a hall with leftover sittings, unlocks, or chase state still opens.
export const RETIRED_SEANCE_FIELDS = Object.freeze([
  'seanceUnlocked', 'seanceHeld', 'seanceSchema',
  'seancePending', 'pendingSeance', 'seanceSitting', 'seanceDay', 'seanceCooldown',
  'pendingSitting', 'pendingSittings',
  'chasePending', 'pendingChase', 'spiritChase', 'lostContact',
  'chaseDay', 'chaseCooldown', 'chaseState',
]);

export function stripRetiredSeanceState(cult) {
  if (!cult || typeof cult !== 'object') return { cult, changed: false };
  const next = { ...cult };
  let changed = false;
  for (const key of RETIRED_SEANCE_FIELDS) {
    if (Object.prototype.hasOwnProperty.call(next, key)) {
      delete next[key];
      changed = true;
    }
  }
  return { cult: next, changed };
}

export function parseOldAnchorId(id) {
  const m = /^a-(-?\d+)-(-?\d+)$/.exec(String(id || ''));
  return m ? { E: +m[1], N: +m[2] } : null;
}

export function resolveAnchorId(id, anchors) {
  if (!id || !Array.isArray(anchors) || !anchors.length) return null;
  if (anchors.some(a => a.id === id)) return id;
  if (String(id).startsWith('h-')) return null;
  const old = parseOldAnchorId(id);
  if (!old) return null;
  let best = null, bd = Infinity;
  for (const a of anchors) {
    const d = Math.hypot(a.E - old.E, a.N - old.N);
    if (d < bd) { bd = d; best = a; }
  }
  return best ? best.id : null;
}

function turfRank(t, playerUid) {
  if (!t) return 0;
  if (t.holder === playerUid) return 3;
  if (t.holder) return 2;
  return 1;
}

export function planAnchorMigration({ anchors, turf = [], anomalies = {}, review = {}, cults = {}, playerUid = null }) {
  const valid = new Set((anchors || []).map(a => a.id));
  const byId = new Map((anchors || []).map(a => [a.id, a]));
  const turfOut = [];
  const turfTaken = new Map();
  const turfDelete = [];
  const idMap = {};

  const remember = id => {
    if (idMap[id] !== undefined) return idMap[id];
    const next = resolveAnchorId(id, anchors);
    idMap[id] = next;
    return next;
  };

  for (const t of turf) {
    const from = t.anchorId || t.id;
    const to = remember(from);
    if (!to) { turfDelete.push(from); continue; }
    const prev = turfTaken.get(to);
    if (!prev) {
      const anchor = byId.get(to);
      const row = { ...t, anchorId: to, name: anchor?.name || t.name, near: anchor?.near || t.near };
      turfTaken.set(to, row);
      turfOut.push(row);
      if (from !== to) turfDelete.push(from);
      continue;
    }
    if (turfRank(t, playerUid) > turfRank(prev, playerUid)) {
      const anchor = byId.get(to);
      const row = { ...t, anchorId: to, name: anchor?.name || t.name, near: anchor?.near || t.near };
      turfTaken.set(to, row);
      const i = turfOut.findIndex(x => x.anchorId === to);
      if (i >= 0) turfOut[i] = row;
    }
    if (from !== to || turfTaken.get(to) !== t) turfDelete.push(from);
  }

  const anomaliesOut = {};
  const anomaliesDelete = [];
  for (const [id, doc] of Object.entries(anomalies || {})) {
    const to = remember(id);
    if (!to) { anomaliesDelete.push(id); continue; }
    if (!anomaliesOut[to]) anomaliesOut[to] = doc;
    if (id !== to) anomaliesDelete.push(id);
  }

  const reviewAnchors = {};
  for (const [id, rv] of Object.entries(review.anchors || {})) {
    const to = remember(id);
    if (to && valid.has(to)) reviewAnchors[to] = rv;
  }

  const cultPatches = {};
  for (const [uid, cult] of Object.entries(cults || {})) {
    const patch = {};
    if (cult.fortifiedAnchor) {
      const to = remember(cult.fortifiedAnchor);
      if (to !== cult.fortifiedAnchor) patch.fortifiedAnchor = to;
    }
    const held = turfOut.filter(t => t.holder === uid);
    if (cult.ai && RIVAL_CULTS.some(d => d.id === uid) && !held.length) patch.reseed = true;
    if (!cult.ai && uid === playerUid && !held.length && cult.homeTurfGifted) patch.homeTurfGifted = false;
    if (Object.keys(patch).length) cultPatches[uid] = patch;
  }

  return {
    idMap,
    turf: turfOut,
    turfDelete: [...new Set(turfDelete.filter(id => !valid.has(id) || !turfOut.some(t => t.anchorId === id)))],
    anomalies: anomaliesOut,
    anomaliesDelete: [...new Set(anomaliesDelete)],
    review: { anchors: reviewAnchors, extra: {} },
    cultPatches,
  };
}

export async function migrateSavedAnchors(db, anchors, playerUid) {
  if (!db || !anchors?.length) return { ok: false };
  const [turfQ, anomQ, cultQ, reviewS] = await Promise.all([
    db.collection('turf').get(),
    db.collection('anomalies').get(),
    db.collection('cults').get(),
    db.doc('config/review').get(),
  ]);
  const turf = turfQ.docs.map(d => ({ ...d.data(), anchorId: d.data().anchorId || d.id }));
  const anomalies = Object.fromEntries(anomQ.docs.map(d => [d.id, d.data()]));
  const cults = Object.fromEntries(cultQ.docs.map(d => [d.id, d.data()]));
  const review = reviewS.exists ? reviewS.data() : { anchors: {}, extra: {} };
  const staleTurf = turf.some(t => !anchors.some(a => a.id === t.anchorId));
  const staleAnom = Object.keys(anomalies).some(id => !anchors.some(a => a.id === id));
  const staleReview = Object.keys(review.anchors || {}).some(id => !anchors.some(a => a.id === id)) || Object.keys(review.extra || {}).length > 0;
  const staleFort = Object.values(cults).some(c => c.fortifiedAnchor && !anchors.some(a => a.id === c.fortifiedAnchor));
  if (!staleTurf && !staleAnom && !staleReview && !staleFort) return { ok: true, skipped: true };

  const plan = planAnchorMigration({ anchors, turf, anomalies, review, cults, playerUid });
  for (const id of plan.turfDelete) await db.doc('turf/' + id).delete();
  for (const t of plan.turf) await db.doc('turf/' + t.anchorId).set(t);
  for (const id of plan.anomaliesDelete) await db.doc('anomalies/' + id).delete();
  for (const [id, doc] of Object.entries(plan.anomalies)) await db.doc('anomalies/' + id).set(doc);
  await db.doc('config/review').set({ ...(review || {}), anchors: plan.review.anchors, extra: {} });
  for (const [uid, patch] of Object.entries(plan.cultPatches)) {
    const { reseed, ...rest } = patch;
    if (Object.keys(rest).length) await db.doc('cults/' + uid).update(rest);
  }
  return { ok: true, plan };
}

export async function migrateSavedCash(db) {
  if (!db) return { ok: false };
  const cultQ = await db.collection('cults').get();
  let n = 0;
  for (const doc of cultQ.docs) {
    const cult = doc.data();
    const mig = migrateCultCash(cult);
    const gear = migrateCultWeapons(mig.cult);
    const prop = migrateCultProperties(gear.cult, { legacyCap: oldHallLivingCap(gear.cult) });
    if (!mig.changed && !gear.changed && !prop.changed) continue;
    await db.doc('cults/' + (cult.uid || doc.id)).update({
      attrs: mig.cult.attrs, vehicles: mig.cult.vehicles, weapons: gear.cult.weapons, cashSchema: mig.cult.cashSchema,
      discoveredGarages: mig.cult.discoveredGarages, garageSchema: mig.cult.garageSchema,
      properties: prop.cult.properties, activeProperty: prop.cult.activeProperty, propertiesSchema: prop.cult.propertiesSchema,
      ...(Number.isFinite(prop.cult.legacyLivingCap) ? { legacyLivingCap: prop.cult.legacyLivingCap } : {}),
      ...(prop.cult.overCapGrandfathered ? { overCapGrandfathered: true } : {}),
    });
    n++;
  }
  return { ok: true, migrated: n };
}

async function rewriteCollectionBossNames(db, name) {
  const q = await db.collection(name).get();
  let n = 0;
  for (const doc of q.docs) {
    const mig = migrateBradfordBossName(doc.data());
    if (!mig.changed) continue;
    await db.doc(name + '/' + doc.id).set(mig.value);
    n++;
  }
  return n;
}

// Old books may still name the Bradford boss cult. Rewrite that string on load
// so existing saves keep opening under The Black Loom.
export async function migrateSavedBossCultName(db) {
  if (!db) return { ok: false };
  const cults = await rewriteCollectionBossNames(db, 'cults');
  const members = await rewriteCollectionBossNames(db, 'members');
  const chron = await rewriteCollectionBossNames(db, 'chron');
  return { ok: true, migrated: cults + members + chron };
}
