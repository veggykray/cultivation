// Game services: every rule that touches shared state goes through here.
// Works with the platform db or the in-memory stand-in (same surface).
import { CONFIG, ARCHETYPES } from './config.js';
import { LEADER_PORTRAIT_PROVIDER, leaderById, leaderByName, defaultLeaderStats, resolveLeaderStyle, leaderStyleMeta } from './leaders.js';
import * as E from './engine.js';
import { assignPortraitAsync, collectUsedPortraitIds } from './portraits.js';
import { planRivalSync, applyContest, applyFortify, applySiegeCash, applySiegeSteal } from './rivals.js';
import { occupancy, canAdmit, slotForLiving, defaultHallFields, accountDoc, livingMembers, nextHallTier, hallIdOf, isLiving, isAwayOnJob, oldHallLivingCap } from './halls.js';
import { zoneIdForHq, zoneIdForAnchor, zoneOpen, evaluateTownUnlocks, zoneById } from './towns.js';
import { landmarkTier, claimDcBonus, heldLandmarkEffects } from './landmarks.js';
import { DEPARTMENTS, departmentById, defaultCareerFields, qualifyPromotion, qualifyAppoint, careerRankIndex, careerTitle, isPriest, priestsOf, awardCareerXp, departmentUnlocked } from './orders.js';
import { faithById, faithEffects, unalignedLabel } from './faiths.js';
import { CASH_SCHEMA, CASH_UNIT, addCash, buyVehicle as purchaseVehicle, sellVehicle as disposeVehicle, formatCash, migrateCultCash, vehicleBonuses } from './vehicles.js';
import { discoverGarage, migrateCultGarages } from './garages.js';
import { buyWeapon as purchaseWeapon, sellWeapon as disposeWeapon, consumeWeapon as spendWeapon, effectiveLeaderStats, gearPitchBonus, gearSummary, heatChronicle, migrateCultWeapons, ownedWeaponIds, speakerWithGear, weaponBonuses, weaponHeat, shownNotoriety } from './weapons.js';
import { foundSpiritIds, makeSpiritMember, migrateCultSpirits, refreshedSpiritFields, sitOuijaPlan, spiritBonuses, spiritById, spiritNeedsRefresh, STARTER_SPIRIT } from './spirits.js';
import { settleChaseCatch } from './spirit-chase.js';
import { heatDefaults, migrateCultHeat, applyHeatGain, coolHeatDays, heatGainFor, inspectionDue, pickInspector, resolveInspection, heatOf } from './heat.js';
import { resolveTombolaDraw, venueById, tombolaWindow, ticketPrice } from './tombola.js';
import { migrateCultSeance, seanceDefaults, seanceSiteById, unlockSeanceSite, resolveSeance, seanceUnlocked } from './seance.js';
import { CAMPAIGN_START_ZONE, isCampaignSave } from './campaign.js';
import { buyProperty as purchaseProperty, sellProperty as disposeProperty, setActiveProperty as chooseActiveProperty, cooledHeat, defaultPropertyFields, migrateCultProperties, propertySummary } from './properties.js';
import {
  gatedRarity, spendApproaches, approachesState, notorietyBand, bribeMultiplier, advanceUpkeepDay, applyUpkeepWeeks,
  resolveRaidDay, releaseRecovering, layLowPlan, roofFundPlan, paceDefaults, UPKEEP_SHORT_LINE, APPROACHES_EMPTY,
} from './pace.js';
import {
  travelBadge, spendTravelHours, journeyHours, requiredVehicleTier, tierNotice, vehicleAllowsAnchor,
  isMoorlandAnchor, moorlandRarity, moorlandCashBonus, TOWN_CENTRES, travelHoursState,
} from './travel.js';
import { SIGILS, emblemColors, normalizeSigil } from './art.js';
import { leaderPlay } from './leaders.js';
import { occultBoon, walkFogScale } from './boons.js';
import { applyBootToHaul, gatherGearFind, gearName, partyFits, seatsFor } from './crew.js';
import { departmentDayPlan } from './output.js';
import { assignJobPlan, settleJobsPlan, migrateCultJobs } from './jobs.js';
import { faithSignature } from './faiths.js';
import { heldTownsOf, townDailyCash, townOccultBonus } from './turf.js';
import {
  hiddenSpotAllowed, hiddenSpotsRevealed, hiddenRarity, hiddenCashBonus, isHiddenSpot,
  surveyCanRevealHidden, knownAnchors,
} from './hidden.js';
import {
  migrateFog, fogSaveFields, revealRoute, applyScout, scoutPlan, fogOf, startFog, revealUnlockedTowns,
} from './fog.js';

const sleep = ms => new Promise(r => setTimeout(r, ms));
const err = (code, msg, extra = {}) => ({ ok: false, code, msg, ...extra });

const PAGE = Math.random().toString(36).slice(2, 10);
const chains = new Map();
// Cross-device: a platform lease (set-if-not-busy) so two players never act on one document at once.
// Same device: a local queue, so a double-tap waits for the first tap instead of running twice.
export async function withLease(ref, who, fn, ttlMs = 10000) {
  const prev = chains.get(ref.path) || Promise.resolve();
  let done; const mine = new Promise(r => (done = r));
  const link = prev.then(() => mine); chains.set(ref.path, link);
  await prev;
  try {
    const holder = who + ':' + PAGE;
    for (let i = 0; i < 5; i++) {
      const l = await ref.acquire({ holder, ttlMs });
      if (l.acquired) return await fn();
      await sleep(500 + Math.random() * 700);
    }
    return err('busy', 'Another cult is acting on this. Give it a moment.');
  } finally {
    try { await ref.release?.({ holder: who + ':' + PAGE }); } catch { /* lease expires on its own */ }
    done(); if (chains.get(ref.path) === link) chains.delete(ref.path);
  }
}

// ---------- chronicle ----------
export async function chronicle(db, uid, now, text, kind = 'note') {
  const day = E.worldDay(now);
  const ref = db.doc(`chron/${uid}-${day}`);
  const s = await ref.get();
  const cur = s.exists ? s.data() : { uid, day, entries: [] };
  cur.entries = [...cur.entries, { t: now, text, kind }].slice(-150);
  await ref.set(cur);
}

// ---------- reads ----------
export async function getCult(db, uid) { const s = await db.doc(`cults/${uid}`).get(); return s.exists ? s.data() : null; }

export function emblemFields(draft = {}) {
  const colors = emblemColors(draft);
  return {
    sigil: normalizeSigil(draft.sigil),
    color: colors.bg,
    sigilBg: colors.bg,
    sigilFg: colors.fg,
  };
}

export async function updateCultEmblem(db, uid, draft) {
  const cult = await getCult(db, uid);
  if (!cult) return err('missing', 'No cult to mark.');
  const fields = emblemFields({ ...cult, ...draft });
  await db.doc(`cults/${uid}`).update(fields);
  return { ok: true, cult: { ...cult, ...fields } };
}
export async function membersOf(db, uid) { const q = await db.collection('members').where('owner', '==', uid).get(); return q.docs.map(d => d.data()); }
export async function livingOfHall(db, uid) { return livingMembers(await membersOf(db, uid)); }

async function heldAnchorsFor(db, uid, anchors = []) {
  const turf = (await db.collection('turf').get()).docs.map(d => d.data()).filter(t => t.holder === uid);
  const byId = new Map((anchors || []).map(a => [a.id, a]));
  return turf.map(t => byId.get(t.anchorId) || { id: t.anchorId, name: t.name, town: t.town, category: t.category }).filter(Boolean);
}

export function hallPitchBonus(cult, members, held) {
  const priest = priestsOf(members).length > 0;
  const faith = faithEffects(cult?.faithId, { priestPresent: priest });
  const land = heldLandmarkEffects(held);
  const base = Math.max(0, Math.min(3, (faith.recruitmentPitchBonus || 0) + (land.pitchBonus || 0) + (vehicleBonuses(cult).pitch || 0)));
  return base + gearPitchBonus(cult) + spiritBonuses(members).pitch;
}

export function hallRecruitCost(cult) {
  const base = CONFIG.recruit.cost || 50;
  return Math.max(20, base + (leaderPlay(cult).recruitCostDelta || 0));
}

export function recruitAllegiance(cult, extra = 0) {
  return Math.min(10, 6 + (leaderPlay(cult).allegianceBonus || 0) + (weaponBonuses(cult).recruitAllegiance || 0) + (extra || 0));
}

function applyHallBonuses(res, cult, members, held) {
  if (!res?.attrs) return;
  const priest = priestsOf(members).length > 0;
  const faith = faithEffects(cult?.faithId, { priestPresent: priest });
  const land = heldLandmarkEffects(held);
  const add = (k, v) => {
    if (!v) return;
    res.attrs[k] = k === 'resources' ? addCash(res.attrs[k], v) : E.clamp((res.attrs[k] || 0) + v, 0, 100);
    res.effects = [...(res.effects || []), [k, v]];
  };
  if (res.kind === 'ritual') add('faith', (faith.dailyFaithBonus || 0) + (land.dailyFaith || 0));
  if (res.kind === 'research') add('mystery', (faith.researchMysteryBonus || 0) + (land.researchMystery || 0));
  if (res.kind === 'gather') {
    const spots = Math.min(CONFIG.cash?.holdSpotCap || 5, (held || []).length);
    add('resources', ((faith.resourceGatherBonus || 0) + (land.gatherResources || 0)) * CASH_UNIT + spots * (CONFIG.cash?.holdSpot || 20));
  }
  if (faith.chaosDelta) add('chaos', faith.chaosDelta);
}

export function usedPortraitIds(members) {
  const ids = [];
  for (const m of members || []) {
    const id = typeof m?.portrait === 'string' ? m.portrait : m?.portrait?.id;
    if (id) ids.push(id);
  }
  return ids;
}
const RECENT_PORTRAIT_CAP = 48;
async function worldUsedPortraitIds(db, uid, extra = []) {
  const [members, anomalies, cults, cult] = await Promise.all([
    db.collection('members').get(),
    db.collection('anomalies').get(),
    db.collection('cults').get(),
    uid ? getCult(db, uid) : null,
  ]);
  return collectUsedPortraitIds({
    members: members.docs.map(d => d.data()),
    cults: cults.docs.map(d => d.data()),
    anomalies: Object.fromEntries(anomalies.docs.map(d => [d.id, d.data()])),
    recent: cult?.recentPortraits || [],
    extra,
  });
}
async function rememberRecentPortrait(db, uid, portraitId, now) {
  if (!uid || !portraitId) return;
  const cult = await getCult(db, uid);
  if (!cult) return;
  const prev = Array.isArray(cult.recentPortraits) ? cult.recentPortraits : [];
  const next = [...prev.filter(x => (typeof x === 'string' ? x : x?.id) !== portraitId), { id: portraitId, at: now }].slice(-RECENT_PORTRAIT_CAP);
  await db.doc(`cults/${uid}`).update({ recentPortraits: next });
}
async function maybeRemotePortrait(m, used) {
  if (CONFIG.portraitProvider?.id !== 'remote') return m;
  try {
    const alt = await assignPortraitAsync({ tier: m.rarity, seed: m.seed, usedIds: used, config: CONFIG.portraitProvider, gender: m.gender });
    if (alt?.path && (alt.gender === 'm' || alt.gender === 'f' || alt.gender === 'any')) {
      const next = { ...m, portrait: alt.id, portraitPath: alt.path, portraitProvider: alt.provider, gender: alt.gender };
      return m.renamed ? next : E.rematchMemberName(next, alt.gender);
    }
    // A remote plate with no gender tag keeps the local gendered face, so the name still fits.
  } catch { /* keep the local plate */ }
  return m;
}

// ---------- onboarding ----------
export async function createCult(db, uid, draft, now) {
  if (await getCult(db, uid)) return err('exists', 'You already lead a cult.');
  const name = String(draft.name || '').trim().slice(0, 40);
  const named = leaderById(draft.leaderId) || leaderByName(draft.leaderName) || null;
  const typedLeader = String(draft.leaderName || '').trim().slice(0, 40);
  const leaderName = typedLeader.length >= 2 ? typedLeader : (named ? named.name : '');
  if (name.length < 3 || leaderName.length < 2) return err('invalid', 'The cult and its leader both need a name.');
  const chosenStyle = resolveLeaderStyle({ leaderStyle: draft.leaderStyle, style: draft.leaderStyle, leaderId: named?.id }) || named?.style || null;
  const styleMeta = leaderStyleMeta(chosenStyle);
  const playSrc = { ...(named || {}), leaderId: named?.id, leaderStyle: chosenStyle, style: chosenStyle };
  const rerollStat = E.FOUNDING_STATS.includes(draft.rerollStat) ? draft.rerollStat : null;
  const leaderKey = named?.id || 'anon';
  const rolls = E.rollFoundingSet(uid, leaderKey, { rerollStat });
  const day = E.worldDay(now);
  const arch = ARCHETYPES.find(a => a.id === draft.archetype) || ARCHETYPES[0];
  const leaderTier = named?.rarity || E.leaderTierFor(arch.id);
  const leaderGender = named?.gender || E.genderOfName(leaderName);
  const usedLeader = named ? [] : await worldUsedPortraitIds(db, uid);
  const leaderPlate = named
    ? { id: named.id, path: named.portraitPath, provider: LEADER_PORTRAIT_PROVIDER, gender: named.gender }
    : E.portraitForSeed('leader:' + uid, leaderTier, usedLeader, leaderGender);
  const startingZone = draft.startingZone || zoneIdForHq(draft.hq) || (draft.campaign ? CAMPAIGN_START_ZONE : 'halifax');
  const zone = zoneById(startingZone);
  if (zone.boss) return { ok: false, msg: 'Bradford is the last chapter, not a starting town.' };
  const homeCentre = TOWN_CENTRES[startingZone] || TOWN_CENTRES.halifax;
  const openingFog = startFog(homeCentre, [], { zoneId: startingZone });
  const stats = {
    devotion: rolls.devotion.value,
    charm: rolls.charm.value,
    menace: rolls.menace.value,
    occult: rolls.occult.value,
  };
  const cult = {
    uid, name,
    leader: {
      id: named?.id || null,
      name: leaderName,
      epithet: named?.epithet || null,
      archetype: named?.lean || arch.id,
      rarity: leaderTier,
      gender: leaderPlate.gender || leaderGender,
      portrait: leaderPlate.id,
      portraitPath: leaderPlate.path,
      portraitProvider: leaderPlate.provider,
      mugshot: named?.mugshot || null,
      bio: named?.bio || '',
      style: chosenStyle,
      styleName: styleMeta?.name || named?.styleName || '',
      stats,
    },
    leaderStyle: chosenStyle,
    ...emblemFields(draft),
    bio: String(draft.bio || named?.bio || '').slice(0, 200), lore: String(draft.lore || '').slice(0, 200),
    hq: String(draft.hq || zone.hq), doctrines: [draft.doctrine || 'knowledge'],
    attrs: (() => {
      const attrs = E.foundingHallAttrs(rolls);
      const extra = leaderPlay(playSrc).startCash || 0;
      if (extra) attrs.resources = addCash(attrs.resources, extra);
      return attrs;
    })(),
    rolls: Object.fromEntries(Object.entries(rolls).map(([k, v]) => [k, { dice: v.dice, total: v.value, expr: v.expr, reroll: !!v.reroll }])),
    rollAttempt: rerollStat ? 1 : 0,
    rerollStat,
    xp: 0, reputation: 0, notoriety: leaderPlay(playSrc).startNotoriety || 0, rating: 1000, wins: 0, losses: 0, draws: 0, discoveries: 0,
    rooms: {}, foundedAt: now, foundedDay: day, lastActionDay: null, lastSeenDay: day,
    ...paceDefaults(day),
    challengesOff: false, blocked: [], presets: {}, world: 'yorkshire-1970s', rulesVersion: CONFIG.rulesVersion,
    vehicles: [], weapons: [], cashSchema: CASH_SCHEMA, discoveredGarages: [], garageSchema: 1, mapPos: { E: homeCentre.E, N: homeCentre.N }, foundSpirits: [], ouijaDay: null, oddJobs: [],
    fogSchema: 1, fogPatches: openingFog.fogPatches, fogSpots: openingFog.fogSpots, fogScoutDay: null,
    ...defaultPropertyFields(),
    ...defaultHallFields(uid, { startingZone, unlockedZones: [startingZone] }),
    ...heatDefaults(),
    ...seanceDefaults(),
    campaign: !!draft.campaign,
    expulsionAck: !!draft.campaign,
  };
  await db.doc(`cults/${uid}`).set(cult);
  await db.doc(`accounts/${uid}`).set(accountDoc(uid, uid));
  let followers = 0;
  const crew = [];
  if (draft.campaign) {
    const spirit = makeSpiritMember({ ...STARTER_SPIRIT, loreSource: 'campaign' }, {
      uid, hallId: hallIdOf(cult, uid), day, now, slot: 'active', allegiance: 9,
    });
    spirit.history = [{ owner: uid, at: now, how: 'walked out of the Lister Mill cellar' }];
    await db.doc(`members/${spirit.id}`).set(spirit);
    crew.push(spirit);
    let loyal = E.genMember(`campaign-loyal:${uid}`, {
      rarity: 'uncommon',
      usedPortraits: [cult.leader?.portrait].filter(Boolean),
      origin: { kind: 'walked out of Lister Mill', at: now },
    });
    loyal = await maybeRemotePortrait(loyal, [cult.leader?.portrait].filter(Boolean));
    loyal = {
      ...loyal,
      ...defaultCareerFields(loyal),
      owner: uid,
      hallId: hallIdOf(cult, uid),
      originalOwner: uid,
      acquiredAt: now,
      status: 'active',
      slot: 'active',
      protected: false,
      allegiance: 9,
      xp: 0,
      rank: 0,
      lock: null,
      history: [{ owner: uid, at: now, how: 'walked out with you after the expulsion' }],
    };
    await db.doc(`members/${loyal.id}`).set(loyal);
    crew.push(loyal);
    followers = 2;
    await db.doc(`cults/${uid}`).update({ foundSpirits: [STARTER_SPIRIT.id] });
    cult.foundSpirits = [STARTER_SPIRIT.id];
  }
  const foundingLine = draft.campaign
    ? `${leaderName} opened ${name} in ${zone.name} after the Lister Mill expulsion, with ${crew[0].name} and ${crew[1].name}, and ${formatCash(cult.attrs.resources)} in the tin. The hall is ${unalignedLabel()}.`
    : `${leaderName} founded ${name} in ${zone.name}, alone, with ${formatCash(cult.attrs.resources)} in the tin. The hall is ${unalignedLabel()}.`;
  await chronicle(db, uid, now, foundingLine, 'founding');
  return { ok: true, cult, followers, crew };
}

// ---------- capacity ----------
export function slotFor(cult, living) {
  return slotForLiving(cult, living) || 'reserve';
}

// ---------- exploration claims ----------
function happeningSnap(hap) {
  return hap ? { id: hap.id, templateId: hap.templateId, text: hap.text, effect: hap.effect.kind, floor: hap.effect.floor || null, resources: hap.effect.resources || 0, mystery: hap.effect.mystery || 0, faith: hap.effect.faith || 0, xp: hap.effect.xp || 0 } : null;
}
function hapFromSnap(snap) {
  if (!snap) return null;
  return { id: snap.id, templateId: snap.templateId, text: snap.text, effect: { kind: snap.effect, floor: snap.floor, resources: snap.resources, mystery: snap.mystery, faith: snap.faith, xp: snap.xp } };
}
async function rivalHoldError(db, uid, anchorId) {
  const ts = await db.doc(`turf/${anchorId}`).get();
  const prevTurf = ts.exists ? ts.data() : null;
  if (prevTurf?.holder && prevTurf.holder !== uid) {
    const holder = await getCult(db, prevTurf.holder);
    if (holder?.ai) return err('held', `${holder.name} holds this spot. Contest it, or nick Cash from them.`);
  }
  return null;
}
function pitchOf(prev, uid) {
  return prev?.pitches?.[uid] || (prev?.encounter?.uid === uid ? prev.encounter : null);
}
function encounterOpenFor(prev, uid, cycle) {
  const enc = pitchOf(prev, uid);
  return enc && enc.uid === uid && enc.cycle === cycle && ['open', 'near'].includes(enc.status);
}
function withPitch(prev, uid, encounter) {
  return { ...(prev || {}), pitches: { ...(prev?.pitches || {}), [uid]: encounter }, encounter };
}
async function admitAnomalyMember(db, uid, cult, anchor, stranger, hap, now, extra = {}) {
  const wonPitch = extra.encounter || { uid, cycle: stranger.origin?.cycle ?? 0, status: 'won', at: now, stranger };
  const living = await livingOfHall(db, uid);
  const admit = canAdmit(cult, living);
  if (!admit.ok) return err(admit.code, admit.msg);
  const mid = stranger.id;
  const ex = await db.doc(`members/${mid}`).get();
  if (ex.exists) return ex.data().owner === uid ? { ok: true, repeat: true, member: ex.data() } : err('taken', 'Another cult got there first.');
  const allegiance = recruitAllegiance(cult, extra.crit ? CONFIG.encounter.critAllegianceBonus : 0);
  const member = { ...stranger, ...defaultCareerFields(stranger), owner: uid, hallId: hallIdOf(cult, uid), originalOwner: uid, acquiredAt: now, status: 'active', slot: slotFor(cult, living), protected: false, allegiance, xp: extra.crit ? 4 : 0, rank: 0, lock: null, history: [{ owner: uid, at: now, how: extra.crit ? 'talked in on a double-six' : 'discovered' }] };
  await db.doc(`members/${mid}`).set(member);
  const tref = db.doc(`turf/${anchor.id}`);
  const ts = await tref.get();
  const prevTurf = ts.exists ? ts.data() : null;
  await db.doc(`anomalies/${anchor.id}`).set({
    cycle: (stranger.origin?.cycle ?? 0) + 1,
    readySince: now + CONFIG.cooldownDays * E.DAY,
    lastClaimBy: uid, lastClaimAt: now, lastMember: mid, lastTier: stranger.rarity,
    pitches: { [uid]: { ...wonPitch, status: 'won', at: now } },
    encounter: { ...wonPitch, status: 'won', at: now },
  });
  const attrs = { ...cult.attrs };
  const fx = hap?.effect || {};
  for (const k of ['mystery', 'faith']) if (fx[k]) attrs[k] = E.clamp((attrs[k] || 0) + fx[k], 0, 100);
  let moorBonus = 0;
  let hiddenBonus = 0;
  if (fx.resources || hap) {
    const extra = hap ? (vehicleBonuses(cult).happeningCash || 0) : 0;
    const base = (fx.resources || 0) + extra;
    moorBonus = isMoorlandAnchor(anchor) ? moorlandCashBonus(base) : 0;
    hiddenBonus = isHiddenSpot(anchor) ? hiddenCashBonus(base) : 0;
    if (base || moorBonus || hiddenBonus) attrs.resources = addCash(attrs.resources, base + moorBonus + hiddenBonus);
  }
  const xp = 6 + (cult.doctrines.includes('veil') ? 5 : 0) + E.rarityIndex(stranger.rarity) * 2 + (fx.xp || 0) + (extra.crit ? CONFIG.encounter.critXp : 0);
  const patch = { discoveries: (cult.discoveries || 0) + 1, xp: (cult.xp || 0) + xp };
  if (fx.resources || fx.mystery || fx.faith || moorBonus || hiddenBonus) patch.attrs = attrs;
  await db.doc(`cults/${uid}`).update(patch);
  await tref.set({
    anchorId: anchor.id, holder: uid,
    since: prevTurf?.holder === uid ? prevTurf.since : now,
    defenderIds: prevTurf?.holder === uid && prevTurf.defenderIds?.length ? prevTurf.defenderIds : [],
    name: anchor.name, near: anchor.near, town: anchor.town, category: anchor.category,
  });
  return { ok: true, member, xp, happening: hap };
}
async function settleFailedPitch(db, uid, cult, anchor, prev, cycle, now, line, extra = {}) {
  const hours = CONFIG.encounter.failCooldownHours;
  await db.doc(`anomalies/${anchor.id}`).set({
    ...(prev || {}),
    cycle,
    readySince: now + hours * 3600e3,
    lastClaimBy: uid, lastClaimAt: now, lastMember: prev?.lastMember || null, lastTier: prev?.lastTier || null,
    pitches: { ...(prev?.pitches || {}), [uid]: { ...(prev?.pitches?.[uid] || prev?.encounter || {}), uid, cycle, status: extra.status || 'lost', at: now, last: extra.last || null } },
    encounter: { uid, cycle, status: extra.status || 'lost', at: now, last: extra.last || null },
  });
  const chaosUp = n => Math.max(0, n - ((cult.doctrines || []).includes('secrecy') ? 1 : 0));
  const patch = { xp: (cult.xp || 0) + CONFIG.encounter.consolationXp };
  if (extra.flop) {
    const attrs = { ...cult.attrs, chaos: E.clamp((cult.attrs.chaos || 0) + chaosUp(CONFIG.encounter.flopChaos), 0, 100) };
    patch.attrs = attrs;
  }
  await db.doc(`cults/${uid}`).update(patch);
  await chronicle(db, uid, now, line, extra.flop ? 'flop' : 'pitch');
  return { readyAt: now + hours * 3600e3, hours };
}

export async function openEncounter(db, uid, anchor, pos, now, anchorIds = null) {
  const pc = E.checkClaimPosition(pos, anchor, now);
  if (!pc.ok) return err(pc.code, pc.msg);
  const cult = await getCult(db, uid); if (!cult) return err('no_cult', 'Create your cult first.');
  if (!zoneOpen(cult, anchor)) return err('sealed', `${anchor.town || 'That town'} is still sealed. Open the neighbouring town before visiting this spot.`);
  const hiddenMembers = await membersOf(db, uid);
  if (!hiddenSpotAllowed(anchor, cult, hiddenMembers)) return err('hidden', 'That corner of the sheet is still blank.');
  if (!vehicleAllowsAnchor(cult, anchor)) {
    const need = requiredVehicleTier(anchor, cult);
    return err('vehicle', tierNotice(need), { tier: need });
  }
  const livingCheck = await livingOfHall(db, uid);
  const room = canAdmit(cult, livingCheck);
  if (!room.ok) return err(room.code, room.msg);
  const held = await rivalHoldError(db, uid, anchor.id); if (held) return held;
  const aref = db.doc(`anomalies/${anchor.id}`);
  return withLease(aref, uid, async () => {
    const s = await aref.get();
    const prev = s.exists ? s.data() : null;
    const st = E.anomalyState(anchor.id, prev, now);
    if (!st.ready) {
      if (prev?.lastClaimBy === uid && prev.lastMember) { const m = await db.doc(`members/${prev.lastMember}`).get(); if (m.exists && m.data().owner === uid) return { ok: true, repeat: true, member: m.data() }; }
      if (prev?.encounter?.uid === uid && prev.encounter.status === 'lost') return err('cooldown', `They have gone. This spot will not offer another recruit for ${CONFIG.encounter.failCooldownHours} hours.`, { readyAt: st.readySince });
      return err('cooldown', prev?.lastClaimBy && prev.lastClaimBy !== uid ? 'Another cult got there first. The spot will go quiet, then become active again.' : 'This spot is quiet. It will become active again.', { readyAt: st.readySince });
    }
    const mid = E.encounterMemberId(anchor.id, st.cycle);
    const ex = await db.doc(`members/${mid}`).get();
    if (ex.exists) return ex.data().owner === uid ? { ok: true, repeat: true, member: ex.data() } : err('taken', 'Another cult got there first.');
    const rivalPitch = Object.values(prev?.pitches || {}).find(p => p.uid !== uid && p.cycle === st.cycle && p.status === 'near');
    if (rivalPitch || (prev?.encounter && prev.encounter.cycle === st.cycle && prev.encounter.uid !== uid && prev.encounter.status === 'near')) {
      return err('busy', 'Someone else already has them in conversation. Give the spot a minute.');
    }
    if (encounterOpenFor(prev, uid, st.cycle)) {
      const enc = pitchOf(prev, uid);
      return { ok: true, encounter: enc, stranger: enc.stranger, cult, resumed: true };
    }
    const day = E.worldDay(now);
    const living = await livingOfHall(db, uid);
    const used = await worldUsedPortraitIds(db, uid);
    let hap = null;
    if (Array.isArray(anchorIds) && anchorIds.length) hap = E.activeHappenings(anchorIds, now).find(h => h.anchorId === anchor.id) || null;
    const gate = gatedRarity(hiddenRarity(moorlandRarity(st.tier.id, anchor), anchor), hap, cult, livingCheck);
    const rarity = gate.rarity;
    let stranger = E.genMember(E.encounterSeed(anchor.id, st.cycle), {
      id: mid, rarity, day, usedPortraits: used,
      origin: { kind: 'anomaly', anchor: anchor.id, portal: anchor.name, settlement: anchor.settlement, cycle: st.cycle, at: now, happening: happeningSnap(hap) },
    });
    stranger = await maybeRemotePortrait(stranger, used);
    const encounter = {
      uid, cycle: st.cycle, status: 'open', openedAt: now, stranger, hap: happeningSnap(hap),
      attempts: [], sweetenerSpent: false, rerollUsed: false,
      opening: E.prospectOpening(stranger),
    };
    await aref.set({ ...withPitch(prev, uid, encounter), cycle: st.cycle, readySince: prev?.readySince ?? st.readySince });
    await rememberRecentPortrait(db, uid, stranger.portrait, now);
    return { ok: true, encounter, stranger, cult, happening: hap, clue: E.prospectOpening(stranger), opening: encounter.opening, mythicLocked: gate.mythicLocked, hint: gate.hint };
  });
}

async function loadPitch(db, uid, anchor, now) {
  const cult = await getCult(db, uid); if (!cult) return err('no_cult', 'Create your cult first.');
  const held = await rivalHoldError(db, uid, anchor.id); if (held) return held;
  const s = await db.doc(`anomalies/${anchor.id}`).get();
  const prev = s.exists ? s.data() : null;
  const st = E.anomalyState(anchor.id, prev, now);
  const enc = pitchOf(prev, uid);
  if (!enc || enc.uid !== uid) return err('none', 'Nobody is waiting for that conversation.');
  if (enc.status === 'won') {
    const m = prev.lastMember ? await db.doc(`members/${prev.lastMember}`).get() : { exists: false };
    if (m.exists) return { ok: true, repeat: true, member: m.data(), encounter: enc, cult, prev, st };
  }
  if (!st.ready && enc.status !== 'near') {
    return err('cooldown', 'This spot is quiet. It will become active again.', { readyAt: st.readySince, encounter: enc });
  }
  return { ok: true, cult, prev, st, encounter: enc };
}

async function applyPitchRoll(db, uid, anchor, cult, prev, enc, { approach, recruiterId, sweetener, reroll, lineId, cash }, now) {
  const day = E.worldDay(now);
  const living = await livingOfHall(db, uid);
  const room = canAdmit(cult, living);
  if (!room.ok) return err(room.code, room.msg);
  const speaker = E.pickConversationSpeaker(cult, living, recruiterId || 'leader', day);
  if (!speaker) return err('nobody', 'The leader is not here to speak.');
  const gearedSpeaker = speakerWithGear(speaker, cult, E.speakerStats(speaker));
  const cashNow = cult.attrs.resources || 0;
  const band = notorietyBand(shownNotoriety(cult));
  const choices = E.conversationChoices({
    stranger: enc.stranger,
    cash: cashNow,
    seed: `${anchor.id}:${enc.cycle}:${enc.openedAt || 0}`,
    followUp: !!reroll,
    bribeMultiplier: bribeMultiplier(shownNotoriety(cult)),
  });
  const picked = choices.find(c => c.id === lineId) || choices.find(c => c.approach === approach) || choices[0];
  if (!picked) return err('invalid', 'Pick a way of asking.');
  const useApproach = picked.approach;
  const bribe = picked.cash || (sweetener ? E.bribeCostFor(enc.stranger, { multiplier: bribeMultiplier(shownNotoriety(cult)) }) : 0) || (useApproach === 'cash' ? E.bribeCostFor(enc.stranger, { multiplier: bribeMultiplier(shownNotoriety(cult)) }) : 0);
  if (bribe && cashNow < bribe) return err('tin', `You do not have enough Cash to slip them ${formatCash(bribe)}.`);
  const firstPitch = !reroll && !(enc.attempts || []).length;
  if (firstPitch) {
    const spend = spendApproaches(cult, living, day, 1);
    if (!spend.ok) return err('approaches', spend.msg || APPROACHES_EMPTY);
    cult = { ...cult, approachesDay: spend.approachesDay, approachesSpent: spend.approachesSpent };
  }
  const attempt = (enc.attempts || []).length;
  const held = await heldAnchorsFor(db, uid, [anchor]);
  const chance = E.conversationChance({
    speaker: gearedSpeaker, cult, stranger: enc.stranger, approach: useApproach === 'cash' || bribe ? 'cash' : useApproach,
    cashOffered: bribe, pitchBonus: hallPitchBonus(cult, living, held), followUp: !!reroll, tension: band.pitch || 0,
    menacePitch: useApproach === 'menace' ? (leaderPlay(cult).menacePitch || 0) : 0,
    occultPitch: useApproach === 'occult' ? occultBoon(cult) : 0,
  });
  const resolved = E.resolveConversation({
    chance,
    seed: E.encounterRollSeed(anchor.id, enc.cycle, uid, attempt, enc.openedAt),
    followUp: !!reroll,
  });
  const talkApproach = useApproach === 'cash' ? 'charm' : useApproach;
  const avoidKey = `${resolved.outcome}:${talkApproach}`;
  const avoidLine = cult.lastRecruitLines?.[avoidKey]
    || (enc.last?.approach === talkApproach && enc.last?.outcome === resolved.outcome ? enc.last.line : null);
  const outcomeLine = E.pickRecruitLine({
    approach: talkApproach,
    outcome: resolved.outcome,
    seed: `${E.encounterRollSeed(anchor.id, enc.cycle, uid, attempt, enc.openedAt)}:line`,
    avoid: avoidLine,
  });
  const spend = bribe;
  const lastRecruitLines = { ...(cult.lastRecruitLines || {}), [avoidKey]: outcomeLine };
  const menaceExtra = useApproach === 'menace' ? (band.menaceHeat || 0) : 0;
  const heat = cooledHeat(cult, (useApproach === 'menace' ? weaponHeat(cult) : 0) + menaceExtra);
  const heatNote = heat ? (heatChronicle(cult) || 'The nick are watching. That lean did not go unnoticed.') : '';
  const nextNotoriety = heat ? Math.min(100, (cult.notoriety || 0) + heat) : (cult.notoriety || 0);
  const bobbyGain = heatGainFor('approach', { approach: useApproach });
  const bobby = bobbyGain ? applyHeatGain(cult, bobbyGain) : { bobbyHeat: heatOf(cult), heatPending: !!cult.heatPending };
  cult = {
    ...cult,
    lastRecruitLines,
    notoriety: nextNotoriety,
    bobbyHeat: bobby.bobbyHeat,
    heatPending: bobby.heatPending,
    attrs: spend ? { ...cult.attrs, resources: (cult.attrs.resources || 0) - spend } : cult.attrs,
  };
  const cultPatch = { lastRecruitLines };
  if (spend) cultPatch.attrs = cult.attrs;
  if (heat) cultPatch.notoriety = cult.notoriety;
  if (bobbyGain) {
    cultPatch.bobbyHeat = cult.bobbyHeat;
    cultPatch.heatPending = cult.heatPending;
  }
  if (firstPitch) {
    cultPatch.approachesDay = cult.approachesDay;
    cultPatch.approachesSpent = cult.approachesSpent;
  }
  await db.doc(`cults/${uid}`).update(cultPatch);
  const attemptRow = {
    at: now, approach: useApproach, lineId: picked.id, spoken: picked.text, recruiterId: speaker.id, recruiterName: speaker.name,
    sweetener: !!bribe, cash: bribe, reroll: !!reroll, chance, roll: resolved.roll, outcome: resolved.outcome, missBy: resolved.missBy, line: outcomeLine,
  };
  const next = {
    ...enc, approach: useApproach, recruiterId: speaker.id, sweetenerSpent: enc.sweetenerSpent || !!bribe,
    rerollUsed: enc.rerollUsed || !!reroll, attempts: [...(enc.attempts || []), attemptRow], last: attemptRow,
    opening: enc.opening || E.prospectOpening(enc.stranger),
  };
  const hap = hapFromSnap(enc.hap);
  const place = anchor.name || anchor.near;
  const tier = E.tierById(enc.stranger.rarity);
  if (resolved.success) {
    next.status = 'won';
    await db.doc(`anomalies/${anchor.id}`).set(withPitch(prev, uid, next));
    const admitted = await admitAnomalyMember(db, uid, cult, anchor, enc.stranger, hap, now, { crit: false, encounter: next });
    if (!admitted.ok) return admitted;
    const odd = hap ? ` ${E.happeningText(hap, place)} ${admitted.member.name} was stood in the middle of it.` : '';
    const paid = bribe ? ` ${formatCash(bribe)} changed hands.` : '';
    await chronicle(db, uid, now, `At ${anchor.name}${anchor.town ? ', ' + anchor.town : ''}, ${speaker.name} ${approachByVerb(talkApproach)} ${enc.stranger.name}. ${tier.name} ${enc.stranger.role}, they came and stood with us.${paid}${odd}${heatNote ? ' ' + heatNote : ''}`, 'discovery');
    if (speaker.id && speaker.id !== 'leader') await db.doc(`members/${speaker.id}`).update({ careerXp: (speaker.careerXp || 0) + (CONFIG.career?.recruitXp || 8) });
    return { ok: true, success: true, outcome: resolved.outcome, roll: resolved, recruiter: speaker, encounter: next, member: admitted.member, tier, happening: hap, spent: spend };
  }
  if (resolved.nearMiss && !next.rerollUsed) {
    next.status = 'near';
    await db.doc(`anomalies/${anchor.id}`).set({ ...withPitch(prev, uid, next), cycle: enc.cycle, readySince: prev?.readySince });
    if (heatNote) await chronicle(db, uid, now, heatNote, 'notoriety');
    return { ok: true, success: false, nearMiss: true, outcome: 'near', roll: resolved, recruiter: speaker, encounter: next, spent: spend, canReroll: true };
  }
  next.status = 'lost';
  const line = `At ${anchor.name}, ${enc.stranger.name} heard ${speaker.name} out and then remembered an appointment with the rain. This spot will stay quiet for ${CONFIG.encounter.failCooldownHours} hours.${heatNote ? ' ' + heatNote : ''}`;
  const settled = await settleFailedPitch(db, uid, cult, anchor, withPitch(prev, uid, next), enc.cycle, now, line, { flop: false, last: attemptRow, status: 'lost' });
  return { ok: true, success: false, nearMiss: false, outcome: resolved.outcome, roll: resolved, recruiter: speaker, encounter: next, spent: spend, cooldown: settled };
}

function approachByVerb(approach) {
  return { devotion: 'preached at', charm: 'sweet-talked', menace: 'leaned on', occult: 'showed something uncanny to' }[approach] || 'spoke to';
}

export async function rollEncounter(db, uid, anchor, pos, now, opts = {}) {
  const pc = E.checkClaimPosition(pos, anchor, now);
  if (!pc.ok) return err(pc.code, pc.msg);
  const aref = db.doc(`anomalies/${anchor.id}`);
  return withLease(aref, uid, async () => {
    const loaded = await loadPitch(db, uid, anchor, now);
    if (!loaded.ok) return loaded;
    if (loaded.repeat) return loaded;
    const enc = loaded.encounter;
    if (enc.status === 'near') return err('near', 'They nearly came. Push your luck, or let them go.');
    if (enc.status !== 'open') return err('spent', 'That conversation is already finished. You do not get a second dice roll.');
    if ((enc.attempts || []).length) return err('spent', 'The dice have already been rolled. Closing the screen does not undo the result.');
    return applyPitchRoll(db, uid, anchor, loaded.cult, loaded.prev, enc, { approach: opts.approach, recruiterId: opts.recruiterId, sweetener: opts.sweetener, lineId: opts.lineId, cash: opts.cash, reroll: false }, now);
  });
}

export async function rerollEncounter(db, uid, anchor, pos, now, opts = {}) {
  const pc = E.checkClaimPosition(pos, anchor, now);
  if (!pc.ok) return err(pc.code, pc.msg);
  const aref = db.doc(`anomalies/${anchor.id}`);
  return withLease(aref, uid, async () => {
    const loaded = await loadPitch(db, uid, anchor, now);
    if (!loaded.ok) return loaded;
    const enc = loaded.encounter;
    if (enc.status !== 'near' || enc.rerollUsed) return err('spent', 'That chance has gone. They will not hear it twice for free.');
    return applyPitchRoll(db, uid, anchor, loaded.cult, loaded.prev, enc, { approach: opts.approach || enc.approach, recruiterId: opts.recruiterId || enc.recruiterId, sweetener: false, lineId: opts.lineId, cash: opts.cash, reroll: true }, now);
  });
}

export async function walkAwayEncounter(db, uid, anchor, pos, now) {
  const pc = E.checkClaimPosition(pos, anchor, now);
  if (!pc.ok) return err(pc.code, pc.msg);
  const aref = db.doc(`anomalies/${anchor.id}`);
  return withLease(aref, uid, async () => {
    const loaded = await loadPitch(db, uid, anchor, now);
    if (!loaded.ok) return loaded;
    if (loaded.repeat) return loaded;
    const enc = loaded.encounter;
    if (!['open', 'near'].includes(enc.status)) return err('spent', 'They have already gone.');
    const place = anchor.name || anchor.near;
    const rolled = (enc.attempts || []).length > 0;
    const line = rolled
      ? `At ${anchor.name}, you let ${enc.stranger.name} keep their evening. They slipped off into the drizzle. This spot will stay quiet for ${CONFIG.encounter.failCooldownHours} hours.`
      : `At ${anchor.name}, you left ${enc.stranger.name} to the weather. Some conversations are better not started. This spot will stay quiet for ${CONFIG.encounter.failCooldownHours} hours.`;
    const next = { ...enc, status: 'lost' };
    const settled = await settleFailedPitch(db, uid, loaded.cult, anchor, withPitch(loaded.prev, uid, next), enc.cycle, now, line, { last: enc.last || null, status: 'lost' });
    return { ok: true, walked: true, stranger: enc.stranger, cooldown: settled };
  });
}

// Kept so older callers fail loudly rather than auto-recruiting.
export async function claimAnomaly(db, uid, anchor, pos, now, anchorIds = null) {
  const opened = await openEncounter(db, uid, anchor, pos, now, anchorIds);
  if (!opened.ok || opened.repeat) return opened;
  return err('encounter', 'They are waiting at this spot. Hear them out before anyone joins the followers.', { encounter: opened.encounter, stranger: opened.stranger });
}

// ---------- daily simulation ----------
export async function dailyAction(db, uid, kind, opts, now) {
  const cref = db.doc(`cults/${uid}`);
  return withLease(cref, uid, async () => {
    const cult = await getCult(db, uid);
    const day = E.worldDay(now);
    if (!cult) return err('no_cult', 'Create your cult first.');
    if (cult.lastActionDay === day) return err('used', 'Today\'s daily action is spent. Another is available at midnight.');
    let member = null;
    const livingNow = await livingOfHall(db, uid);
    if (kind === 'recruit' || kind === 'event') {
      const room = canAdmit(cult, livingNow);
      if (!room.ok && kind === 'recruit') return err(room.code, room.msg);
    }
    if (kind === 'recruit' && (cult.attrs?.resources || 0) < hallRecruitCost(cult)) {
      return err('tin', `Not enough Cash. Recruiting wants ${formatCash(hallRecruitCost(cult))}.`);
    }
    if (kind === 'gather' || kind === 'raid') {
      const crew = Array.isArray(opts?.crewIds) ? opts.crewIds : null;
      if (crew && crew.length) {
        const fit = partyFits(cult, crew.length, Math.max(3, seatsFor(cult)));
        if (!fit.ok) return err(fit.code, fit.msg);
        const away = crew.map(id => livingNow.find(m => m.id === id)).find(m => m && isAwayOnJob(m));
        if (away) return err('away', `${away.name} is out on odd work.`);
      }
    }
    if (opts?.memberId) { member = livingNow.find(m => m.id === opts.memberId) || null; if (!member) { const s = await db.doc(`members/${opts.memberId}`).get(); member = s.exists ? s.data() : null; } if (!member || member.owner !== uid) return err('invalid', 'They are not among your followers.'); if (isAwayOnJob(member)) return err('away', `${member.name} is out on odd work.`); }
    const actionCult = kind === 'recruit'
      ? { ...cult, recruitCost: hallRecruitCost(cult) }
      : cult;
    const res = E.dailyAction(kind, actionCult, day, { ...opts, member, members: livingNow });
    if (res.error) return err('invalid', res.error);
    const held = await heldAnchorsFor(db, uid);
    applyHallBonuses(res, cult, livingNow, held);
    if (kind === 'gather') {
      const hustle = leaderPlay(cult).gatherBonus || 0;
      if (hustle) {
        res.attrs.resources = addCash(res.attrs.resources, hustle);
        res.effects = [...(res.effects || []), ['resources', hustle]];
      }
    }
    if (kind === 'gather' && opts?.moorland) {
      const gained = (res.effects || []).filter(([k, v]) => k === 'resources' && v > 0).reduce((sum, [, v]) => sum + v, 0);
      const bonus = moorlandCashBonus(gained);
      if (bonus) {
        res.attrs.resources = addCash(res.attrs.resources, bonus);
        res.effects = [...(res.effects || []), ['resources', bonus]];
        res.text = `${res.text || ''} Up on the moor the haul was heavier than the valley allows.`.trim();
      }
    }
    if (kind === 'gather' && opts?.hidden) {
      const gained = (res.effects || []).filter(([k, v]) => k === 'resources' && v > 0).reduce((sum, [, v]) => sum + v, 0);
      const bonus = hiddenCashBonus(gained);
      if (bonus) {
        res.attrs.resources = addCash(res.attrs.resources, bonus);
        res.effects = [...(res.effects || []), ['resources', bonus]];
        res.text = `${res.text || ''} The blank corner paid better than the printed sheet.`.trim();
      }
    }
    let broughtGear = null;
    if (kind === 'gather') {
      const gained = (res.effects || []).filter(([k, v]) => k === 'resources' && v > 0).reduce((sum, [, v]) => sum + v, 0);
      const found = gatherGearFind(cult, day);
      const packed = applyBootToHaul(cult, gained, found ? [found] : []);
      if (packed.cash !== gained) {
        res.attrs.resources = addCash(res.attrs.resources, packed.cash - gained);
        res.effects = (res.effects || []).map(([k, v]) => k === 'resources' && v > 0 ? [k, packed.cash] : [k, v]);
        res.text = `${res.text || ''} The boot only took ${formatCash(packed.cash)}. The rest stayed on the stall.`.trim();
      }
      if (found && packed.gear.length) {
        broughtGear = found;
        res.text = `${res.text || ''} The boot also brought home ${gearName(found)}.`.trim();
      } else if (found && packed.droppedGear.length) {
        res.text = `${res.text || ''} ${gearName(found)} would not fit in the boot.`.trim();
      }
    }
    const patch = { attrs: res.attrs, xp: (cult.xp || 0) + res.xp, lastActionDay: day };
    if (kind === 'ritual') {
      const bobby = applyHeatGain(cult, heatGainFor('ritual'));
      patch.bobbyHeat = bobby.bobbyHeat;
      patch.heatPending = bobby.heatPending;
    }
    if (broughtGear) patch.weapons = [...ownedWeaponIds(cult), broughtGear.id];
    if (res.upgrade) patch.rooms = { ...(cult.rooms || {}), [res.upgrade]: ((cult.rooms || {})[res.upgrade] || 0) + 1 };
    let recruited = null;
    if (res.recruit) {
      const living = livingNow;
      const room = canAdmit(cult, living);
      if (room.ok) {
        const used = await worldUsedPortraitIds(db, uid);
        let m = E.genMember(res.recruit.seed, { rarity: res.recruit.rarity, day, usedPortraits: used, origin: { kind: kind === 'event' ? 'event' : 'notice in the window', at: now } });
        m = await maybeRemotePortrait(m, used);
        recruited = { ...m, ...defaultCareerFields(m), owner: uid, hallId: hallIdOf(cult, uid), originalOwner: uid, acquiredAt: now, status: 'active', slot: slotFor(cult, living), protected: false, allegiance: recruitAllegiance(cult), xp: 0, rank: 0, lock: null, history: [{ owner: uid, at: now, how: 'recruited' }] };
        await rememberRecentPortrait(db, uid, recruited.portrait, now);
        const ex = await db.doc(`members/${m.id}`).get();
        if (!ex.exists) await db.doc(`members/${m.id}`).set(recruited);
      } else {
        res.text += ' The hall is full, so they did not come in. Make room first.';
      }
    }
    if (res.train) {
      const st = E.memberStats(member);
      st[res.train.stat] = Math.min(E.statCapFor(member.rarity), (st[res.train.stat] || 0) + 1);
      const faith = faithEffects(cult.faithId, { priestPresent: priestsOf(livingNow).length > 0 });
      await db.doc(`members/${member.id}`).update({ stats: st, xp: (member.xp || 0) + res.train.xpGain, rank: Math.floor(((member.xp || 0) + res.train.xpGain) / 30), careerXp: (member.careerXp || 0) + (CONFIG.career?.trainXp || 10) + (faith.trainingCareerXpBonus || 0) });
    }
    if (kind === 'ritual') {
      for (const m of livingNow.filter(x => x.departmentId === 'priesthood')) {
        await db.doc(`members/${m.id}`).update({ careerXp: (m.careerXp || 0) + (CONFIG.career?.ritualXp || 4) });
      }
    }
    if (res.allegianceBoost || res.loyaltyBoost) {
      const mine = (await membersOf(db, uid)).filter(m => m.status !== 'deceased' && (m.allegiance ?? 7) < 10);
      for (const m of E.sampleWithoutReplacement(mine, 3, E.rng(`rit:${uid}:${day}`))) await db.doc(`members/${m.id}`).update({ allegiance: Math.min(10, (m.allegiance ?? 7) + 1) });
    }
    await cref.update(patch);
    await chronicle(db, uid, now, res.text + (recruited ? ` ${recruited.name} (${recruited.rarity} ${recruited.role}) joined.` : ''), kind);
    return { ok: true, res, recruited };
  });
}

// ---------- ageing, deaths, welcome-back, upkeep, raids (idempotent) ----------
export async function lifeTick(db, uid, now, anchors = []) {
  const cult0 = await getCult(db, uid); if (!cult0) return null;
  await revealHiddenSpotsIfReady(db, uid, now);
  const revealedCult = await getCult(db, uid);
  const revealedMembers = await membersOf(db, uid);
  anchors = knownAnchors((anchors || []).filter(a => !isHiddenSpot(a)), revealedCult, revealedMembers);
  const day = E.worldDay(now);
  const out = { died: [], away: 0, raids: [], upkeep: null, heatCooled: 0, departments: null, towns: null, jobs: null };
  for (const m of await membersOf(db, uid)) {
    if (m.status === 'deceased') continue;
    if (E.lifeState(m, day).dead && !m.lock) {
      await db.doc(`members/${m.id}`).update({ status: 'deceased', diedDay: m.bornDay + m.lifespan });
      out.died.push(m);
      await chronicle(db, uid, now, `${m.name} has been struck from the followers after ${m.lifespan} days. Their place in the cult stays empty for a week.`, 'death');
    }
  }
  let cult = cult0;
  const before = await membersOf(db, uid);
  const byId = new Map(before.map(m => [m.id, m]));
  let roster = before.map(m => ({ ...m }));
  let noto = cult.notoriety || 0;
  let weapons = Array.isArray(cult.weapons) ? cult.weapons.slice() : [];
  const patch = {};
  let attrs = { ...(cult.attrs || {}) };
  let attrsDirty = false;
  // A save with no upkeep stamp starts its week today. No surprise backlog.
  if (!Number.isFinite(cult.lastUpkeepDay)) {
    cult = { ...cult, lastUpkeepDay: day };
    patch.lastUpkeepDay = day;
  }
  if (cult.lastSeenDay == null) patch.lastSeenDay = day;
  else if (cult.lastSeenDay < day) {
    out.away = day - cult.lastSeenDay;
    const cool = propertySummary(cult).bonuses.dailyHeatCool || 0;
    const startNoto = noto;
    for (let d = cult.lastSeenDay + 1; d <= day; d++) {
      roster = releaseRecovering(roster, d);
      const raid = resolveRaidDay({ ...cult, notoriety: noto, weapons }, roster, d);
      roster = raid.members || roster;
      if (raid.hit) {
        noto = raid.cult.notoriety;
        weapons = raid.cult.weapons || weapons;
        out.raids.push({ kind: raid.kind, note: raid.note, weaponId: raid.weapon?.id || null, memberId: raid.member?.id || null, day: d });
        await chronicle(db, uid, now, raid.note, 'raid');
      }
      if (cool > 0 && noto > 0) noto = Math.max(0, noto - cool);
    }
    if (out.away > CONFIG.graceDaysWelcomeBack) {
      attrs = { ...attrs, doubt: Math.min(100, (attrs.doubt || 0) + 2) };
      attrsDirty = true;
    }
    patch.lastSeenDay = day;
    if (noto !== startNoto) patch.notoriety = noto;
    const cooledBobby = coolHeatDays(cult, out.away);
    patch.bobbyHeat = cooledBobby.bobbyHeat;
    patch.heatPending = cooledBobby.heatPending;
    out.bobbyHeatCooled = Math.max(0, heatOf(cult) - cooledBobby.bobbyHeat);
    const prevWeapons = Array.isArray(cult.weapons) ? cult.weapons : [];
    if (weapons.length !== prevWeapons.length || weapons.some((id, i) => id !== prevWeapons[i])) patch.weapons = weapons;
    out.heatCooled = Math.max(0, startNoto - noto);
  }
  const settled = settleJobsPlan({ ...cult, oddJobs: cult.oddJobs }, roster, day);
  if (settled.returned.length || (cult.oddJobs || []).length !== settled.oddJobs.length) {
    roster = settled.members;
    patch.oddJobs = settled.oddJobs;
    cult = { ...cult, oddJobs: settled.oddJobs };
    if (settled.cash) {
      attrs = { ...attrs, resources: addCash(attrs.resources, settled.cash) };
      attrsDirty = true;
    }
    out.jobs = { returned: settled.returned, cash: settled.cash };
    for (const row of settled.returned) await chronicle(db, uid, now, row.line, 'job');
  } else if (!Array.isArray(cult.oddJobs)) {
    patch.oddJobs = [];
    cult = { ...cult, oddJobs: [] };
  }
  const adv = advanceUpkeepDay(cult.lastUpkeepDay, day);
  if (adv.weeks > 0) {
    const applied = applyUpkeepWeeks({ ...cult, weapons, notoriety: noto, attrs }, roster, adv.weeks);
    roster = applied.members;
    attrs = { ...attrs, resources: applied.cash };
    attrsDirty = true;
    patch.lastUpkeepDay = adv.lastUpkeepDay;
    out.upkeep = { paid: applied.paid, short: applied.short, slip: applied.slip, weeks: applied.weeks, bill: applied.bill, cash: applied.cash };
    if (applied.short) await chronicle(db, uid, now, UPKEEP_SHORT_LINE, 'upkeep');
    else if (applied.paid > 0) await chronicle(db, uid, now, `Weekly upkeep: ${formatCash(applied.paid)} for rates, tea and biscuits, and fuel.`, 'upkeep');
  }
  const turfRows = (await db.collection('turf').get()).docs.map(d => d.data());
  const heldMine = turfRows.filter(t => t.holder === uid);
  const heldIds = heldMine.map(t => t.anchorId);
  const heldAnchors = heldIds.map(id => (anchors || []).find(a => a.id === id) || heldMine.find(t => t.anchorId === id)).filter(Boolean);
  const towns = heldTownsOf(uid, { anchors: anchors.length ? anchors : heldAnchors, turf: turfRows, uid });
  if (cult.deptOutputDay !== day) {
    const plan = departmentDayPlan({ ...cult, attrs, uid }, roster, day, { anchors, heldIds });
    if (plan.ok) {
      attrs = { ...attrs, ...plan.attrs };
      attrsDirty = true;
      patch.deptOutputDay = day;
      patch.parishHints = plan.hints;
      out.departments = { cash: plan.cash, faith: plan.faith, notes: plan.notes, hints: plan.hints, watchDrop: plan.watchDrop };
      if (plan.allegianceId) {
        roster = roster.map(m => m.id === plan.allegianceId ? { ...m, allegiance: Math.min(10, (m.allegiance ?? 7) + 1) } : m);
      }
      if (plan.notes.length) await chronicle(db, uid, now, plan.notes.join(' '), 'department');
    }
  }
  if (cult.kitCareDay !== day) {
    const spiritCare = spiritBonuses(roster);
    const careDaily = (weaponBonuses({ ...cult, weapons: weapons }).careDaily || 0) + (spiritCare.careDaily || 0);
    if (careDaily) {
    const pool = roster.filter(m => isLiving(m) && !isAwayOnJob(m) && (m.allegiance ?? 7) < 10)
      .sort((a, b) => (a.allegiance ?? 7) - (b.allegiance ?? 7) || (a.id < b.id ? -1 : 1));
      if (pool[0]) {
        roster = roster.map(m => m.id === pool[0].id ? { ...m, allegiance: Math.min(10, (m.allegiance ?? 7) + careDaily) } : m);
      }
    }
    if (spiritCare.careBelow) {
      roster = roster.map(m => isLiving(m) && (m.allegiance ?? 7) < spiritCare.careBelow
        ? { ...m, allegiance: Math.min(10, (m.allegiance ?? 7) + 1) }
        : m);
    }
    patch.kitCareDay = day;
  }
  if (cult.surveyKitDay !== day) {
    const surveyXp = (weaponBonuses({ ...cult, weapons: weapons }).surveyXp || 0) + (spiritBonuses(roster).surveyXp || 0);
    if (surveyXp) {
      roster = roster.map(m => m.departmentId === 'survey' && isLiving(m) && !isAwayOnJob(m) ? { ...m, careerXp: (m.careerXp || 0) + surveyXp } : m);
    }
    patch.surveyKitDay = day;
  }
  if (cult.townPayDay !== day && towns.length) {
    const pay = townDailyCash(uid, { anchors: anchors.length ? anchors : heldAnchors, turf: turfRows, uid });
    if (pay) {
      attrs = { ...attrs, resources: addCash(attrs.resources, pay) };
      attrsDirty = true;
      await chronicle(db, uid, now, `Held mill towns brought ${formatCash(pay)}.`, 'town');
    }
    patch.townPayDay = day;
    patch.heldTowns = towns.map(t => t.id);
    out.towns = { held: towns.map(t => t.id), cash: pay, occult: townOccultBonus(uid, { anchors: anchors.length ? anchors : heldAnchors, turf: turfRows, uid }) };
  } else if (cult.townPayDay !== day) {
    patch.townPayDay = day;
    patch.heldTowns = [];
  }
  if (attrsDirty) patch.attrs = attrs;
  if (Object.keys(patch).length) await db.doc(`cults/${uid}`).update(patch);
  for (const m of roster) {
    const prev = byId.get(m.id);
    if (!prev) continue;
    const mp = {};
    if (m.status !== prev.status) mp.status = m.status;
    if ((m.recoverUntilDay ?? null) !== (prev.recoverUntilDay ?? null)) mp.recoverUntilDay = m.recoverUntilDay ?? null;
    if (m.allegiance != null && m.allegiance !== prev.allegiance) mp.allegiance = m.allegiance;
    if ((m.careerXp || 0) !== (prev.careerXp || 0)) mp.careerXp = m.careerXp || 0;
    if ((m.jobId || null) !== (prev.jobId || null)) mp.jobId = m.jobId || null;
    if ((m.jobDueDay ?? null) !== (prev.jobDueDay ?? null)) mp.jobDueDay = m.jobDueDay ?? null;
    if ((m.jobPay ?? null) !== (prev.jobPay ?? null)) mp.jobPay = m.jobPay ?? null;
    if (Object.keys(mp).length) await db.doc(`members/${m.id}`).update(mp);
  }
  await refreshTownUnlocks(db, uid, now);
  return out;
}

export async function useFaithSignature(db, uid, now, anchors = []) {
  const cult = await getCult(db, uid);
  if (!cult) return err('no_cult', 'Create your cult first.');
  const day = E.worldDay(now);
  if (!cult.faithId) return err('faith', 'Adopt a faith before keeping its signature action.');
  if (cult.faithActionDay === day) return err('used', 'That signature action is already kept today.');
  const living = await livingOfHall(db, uid);
  if (!priestsOf(living).length) return err('priest', 'A Priest must be present for the signature action.');
  const sig = faithSignature(cult.faithId);
  if (!sig) return err('faith', 'This faith has no signature action.');
  const attrs = { ...(cult.attrs || {}) };
  const patch = { faithActionDay: day };
  let note = `${sig.name}. ${sig.text}`;
  if (sig.kind === 'cash' || sig.kind === 'cash-rich' || sig.kind === 'route') {
    const pay = sig.kind === 'cash-rich' ? 40 : sig.kind === 'route' ? 20 : 25;
    attrs.resources = addCash(attrs.resources, pay);
    note = `${sig.name}: ${formatCash(pay)} went in the tin.`;
  } else if (sig.kind === 'mystery') {
    attrs.mystery = Math.min(100, (attrs.mystery || 0) + 1);
  } else if (sig.kind === 'faith' || sig.kind === 'rite') {
    attrs.faith = Math.min(100, (attrs.faith || 0) + 1);
  } else if (sig.kind === 'cool' || sig.kind === 'care-cool') {
    patch.notoriety = Math.max(0, (cult.notoriety || 0) - (sig.kind === 'cool' ? 2 : 1));
  } else if (sig.kind === 'approach' || sig.kind === 'welcome') {
    const spent = cult.approachesDay === day ? Math.max(0, cult.approachesSpent || 0) : 0;
    patch.approachesDay = day;
    patch.approachesSpent = Math.max(0, spent - 1);
  }
  patch.attrs = attrs;
  await db.doc(`cults/${uid}`).update(patch);
  if (['care', 'rite', 'care-cool', 'welcome', 'route'].includes(sig.kind)) {
    const pool = living.filter(m => (m.allegiance ?? 7) < 10).sort((a, b) => (a.allegiance ?? 7) - (b.allegiance ?? 7));
    if (pool[0]) await db.doc(`members/${pool[0].id}`).update({ allegiance: Math.min(10, (pool[0].allegiance ?? 7) + 1) });
  }
  if (sig.kind === 'train') {
    const pick = living.find(m => !m.lock && !isAwayOnJob(m));
    if (pick) await db.doc(`members/${pick.id}`).update({ careerXp: (pick.careerXp || 0) + 2 });
  }
  if (sig.kind === 'hint' && anchors.length) {
    const spot = anchors[Math.abs(E.hash(`${cult.faithId}:${day}`)) % anchors.length];
    if (spot) {
      await db.doc(`cults/${uid}`).update({ parishHints: [{ kind: 'faith', anchorId: spot.id, name: spot.name, text: `${sig.name}: ${spot.name} is worth a look.` }] });
    }
  }
  await chronicle(db, uid, now, note, 'faith');
  return { ok: true, signature: sig, cult: { ...cult, ...patch }, msg: note };
}

export async function layLow(db, uid, how, now) {
  const cref = db.doc(`cults/${uid}`);
  return withLease(cref, uid, async () => {
    const cult = await getCult(db, uid);
    if (!cult) return err('no_cult', 'Create your cult first.');
    const day = E.worldDay(now);
    const living = await livingOfHall(db, uid);
    const plan = layLowPlan(cult, living, day, how === 'errand' ? 'errand' : 'words');
    if (!plan.ok) return err(plan.code || 'used', plan.msg);
    await cref.update(plan.patch);
    await chronicle(db, uid, now, plan.msg, 'notoriety');
    return { ok: true, notoriety: plan.patch.notoriety, cult: { ...cult, ...plan.patch }, msg: plan.msg };
  });
}

export async function roofFund(db, uid, now) {
  const cref = db.doc(`cults/${uid}`);
  return withLease(cref, uid, async () => {
    const cult = await getCult(db, uid);
    if (!cult) return err('no_cult', 'Create your cult first.');
    const plan = roofFundPlan(cult);
    if (!plan.ok) return err(plan.code || 'tin', plan.msg);
    await cref.update(plan.patch);
    await chronicle(db, uid, now, 'Quiet cheque to the vicar\'s roof appeal. Notoriety slipped back a little.', 'notoriety');
    return { ok: true, notoriety: plan.patch.notoriety, spent: 60, cult: { ...cult, ...plan.patch }, msg: plan.msg };
  });
}

// ---------- multiplayer ----------
export const eligibleForHand = (m, uid, day) => m.owner === uid && isLiving(m) && !E.lifeState(m, day).dead && !m.lock && m.slot !== 'pending' && !isAwayOnJob(m);
const snapCard = m => ({ id: m.id, name: m.name, role: m.role, rarity: m.rarity, stats: { ...m.stats }, owner: m.owner, portrait: m.portrait, ability: m.ability });

async function lockHand(db, ids, uid, cid, day) {
  const cards = [];
  for (const id of ids) { const s = await db.doc(`members/${id}`).get(); if (!s.exists) return err('invalid', 'A card no longer exists.'); cards.push(s.data()); }
  const bad = E.DemoResolver.validateHand(cards, uid, day); if (bad) return err('invalid', bad);
  for (const m of cards) await db.doc(`members/${m.id}`).update({ lock: cid });
  return { ok: true, cards };
}
async function unlock(db, ids, cid) {
  for (const id of ids || []) { const s = await db.doc(`members/${id}`).get(); if (s.exists && s.data().lock === cid) await db.doc(`members/${id}`).update({ lock: null }); }
}

export async function createChallenge(db, uid, toUid, { ranked = true, stake = 1, hand = [] }, now) {
  if (uid === toUid) return err('invalid', 'You cannot challenge your own cult.');
  const me = await getCult(db, uid), them = await getCult(db, toUid);
  if (!me || !them) return err('invalid', 'That cult does not exist.');
  if (them.challengesOff) return err('off', `${them.name} is not accepting challenges.`);
  if ((me.blocked || []).includes(toUid) || (them.blocked || []).includes(uid)) return err('blocked', 'These two cults have blocked each other.');
  const day = E.worldDay(now);
  if (ranked) {
    if (!them.npc && now - them.foundedAt < 2 * E.DAY) return err('grace', `${them.name} was only just founded. Ranked contests wait 48 hours.`);
    const mine = (await db.collection('challenges').where('from', '==', uid).get()).docs.map(d => d.data());
    if (mine.filter(c => c.ranked && E.worldDay(c.createdAt) === day && !['declined', 'cancelled'].includes(c.status)).length >= CONFIG.rankedPerDay) return err('limit', `Only ${CONFIG.rankedPerDay} ranked contest a day, for now.`);
    const pair = [...mine, ...(await db.collection('challenges').where('from', '==', toUid).get()).docs.map(d => d.data())].filter(c => c.ranked && [c.from, c.to].includes(toUid) && [c.from, c.to].includes(uid) && c.status === 'resolved' && now - c.resolvedAt < CONFIG.pairCooldownHours * 3600e3);
    if (pair.length) return err('cooldown', 'You challenged this cult less than a day ago.');
  }
  stake = ranked ? Math.max(1, Math.min(CONFIG.maxStake, stake | 0)) : 0;
  const cid = 'c' + now.toString(36) + E.hash(uid + toUid + now + Math.random()).toString(36).slice(0, 6);
  const lk = await lockHand(db, hand, uid, cid, day); if (!lk.ok) return lk;
  await db.doc(`challenges/${cid}`).set({ id: cid, from: uid, to: toUid, ranked, stake, status: 'pending', createdAt: now, expiresAt: now + CONFIG.challengeExpiryHours * 3600e3, handFrom: hand, snapFrom: lk.cards.map(snapCard), handTo: [], snapTo: [], rules: CONFIG.rulesVersion, resolver: E.DemoResolver.id, seen: { [uid]: true } });
  await chronicle(db, uid, now, `${me.name} challenged ${them.name}${ranked ? ` (ranked, up to ${stake} followers who might change cults)` : ' (practice, nothing taken)'}.`, 'challenge');
  if (them.npc || them.ai) await npcRespond(db, cid, now);
  return { ok: true, id: cid };
}

export async function npcRespond(db, cid, now) {
  const c = (await db.doc(`challenges/${cid}`).get()).data();
  const day = E.worldDay(now);
  const pool = (await membersOf(db, c.to)).filter(m => eligibleForHand(m, c.to, day)).sort((a, b) => E.power(b) - E.power(a) || (a.id < b.id ? -1 : 1));
  const r = E.rng('npc:' + cid);
  const top = pool.slice(0, CONFIG.handSize + 3);
  const hand = E.sampleWithoutReplacement(top, CONFIG.handSize, r).map(m => m.id);
  return respondChallenge(db, c.to, cid, hand.length === CONFIG.handSize, hand, now);
}

export async function respondChallenge(db, uid, cid, accept, hand, now) {
  const ref = db.doc(`challenges/${cid}`);
  const r = await withLease(ref, uid, async () => {
    const c = (await ref.get()).data();
    if (!c || c.to !== uid) return err('invalid', 'Not your challenge.');
    if (c.status !== 'pending') return err('stale', 'This challenge is no longer open.');
    if (now > c.expiresAt) { await expire(db, c); return err('expired', 'This challenge has expired.'); }
    if (!accept) { await unlock(db, c.handFrom, cid); await ref.update({ status: 'declined', closedAt: now }); return { ok: true, declined: true }; }
    const lk = await lockHand(db, hand, uid, cid, E.worldDay(now)); if (!lk.ok) return lk;
    await ref.update({ status: 'locked', handTo: hand, snapTo: lk.cards.map(snapCard), acceptedAt: now });
    return { ok: true };
  });
  if (r.ok && !r.declined) return resolveChallenge(db, uid, cid, now);
  return r;
}

export async function cancelChallenge(db, uid, cid, now) {
  const ref = db.doc(`challenges/${cid}`);
  return withLease(ref, uid, async () => {
    const c = (await ref.get()).data();
    if (!c || c.from !== uid || c.status !== 'pending') return err('stale', 'Cannot cancel.');
    await unlock(db, c.handFrom, cid); await ref.update({ status: 'cancelled', closedAt: now }); return { ok: true };
  });
}
async function expire(db, c) {
  await unlock(db, c.handFrom, c.id); await unlock(db, c.handTo, c.id);
  await db.doc(`challenges/${c.id}`).update({ status: 'expired', closedAt: c.expiresAt });
}
export async function sweepExpired(db, uid, now) {
  for (const f of ['from', 'to']) for (const d of (await db.collection('challenges').where(f, '==', uid).get()).docs) {
    const c = d.data(); if (['pending', 'locked'].includes(c.status) && now > c.expiresAt) await withLease(db.doc(`challenges/${c.id}`), uid, async () => { await expire(db, c); return { ok: true }; });
    else if (['locked', 'resolving'].includes(c.status)) await resolveChallenge(db, uid, c.id, now);
  }
}

const elo = (ra, rb, sa, k = 24) => Math.round(k * (sa - 1 / (1 + 10 ** ((rb - ra) / 400))));

// Idempotent: picks are persisted once ('resolving'), then applied; a retry finishes the same work.
export async function resolveChallenge(db, uid, cid, now) {
  const ref = db.doc(`challenges/${cid}`);
  return withLease(ref, uid, async () => {
    let c = (await ref.get()).data();
    if (c.status === 'resolved') return { ok: true, challenge: c };
    if (!['locked', 'resolving'].includes(c.status)) return err('stale', 'Not ready.');
    const day = E.worldDay(now);
    if (c.status === 'locked') {
      const out = E.DemoResolver.resolve(c.snapFrom, c.snapTo, cid);
      const bumpChaos = async (who, n) => {
        if (!n) return;
        const cult = await getCult(db, who); if (!cult?.attrs) return;
        await db.doc(`cults/${who}`).update({ attrs: { ...cult.attrs, chaos: E.clamp((cult.attrs.chaos || 0) + n, 0, 100) } });
      };
      await bumpChaos(c.from, out.A.chaos || 0);
      await bumpChaos(c.to, out.B.chaos || 0);
      const winner = out.winner === 'A' ? c.from : out.winner === 'B' ? c.to : null, loser = winner ? (winner === c.from ? c.to : c.from) : null;
      let tr = { want: 0, picked: [], pending: [], reasons: [] };
      if (c.ranked && winner) {
        const wc = await getCult(db, winner);
        const wl = await livingOfHall(db, winner);
        const occ = occupancy(wc, wl);
        const free = occ.grandfathered ? 0 : occ.free;
        tr = E.chooseTransfers({ tier: out.tier, stake: c.stake, loserMembers: await membersOf(db, loser), loserId: loser, winnerFree: free, day, seed: cid });
        tr.pending = [];
      }
      await ref.update({ status: 'resolving', result: { ...out, winner, loser, transfers: tr.picked, pending: tr.pending, transferWanted: tr.want, limits: tr.reasons, at: now } });
      c = (await ref.get()).data();
    }
    const R = c.result;
    for (const id of R.transfers) {
      const s = await db.doc(`members/${id}`).get(); if (!s.exists) continue; const m = s.data();
      if (m.owner === R.loser && m.status !== 'deceased') {
        await db.doc(`members/${id}`).update({ owner: R.winner, hallId: R.winner, lock: null, allegiance: CONFIG.transferLoyalty, slot: 'reserve', officeId: null, acquiredAt: now, history: [...(m.history || []), { owner: R.winner, from: R.loser, at: now, how: 'changed allegiance', match: cid }] });
        await db.doc(`ledger/${cid}-${id}`).set({ match: cid, member: id, name: m.name, from: R.loser, to: R.winner, at: now, tier: R.tier, margin: R.margin });
      }
    }
    await unlock(db, c.handFrom, cid); await unlock(db, c.handTo, cid);
    const A = await getCult(db, c.from), B = await getCult(db, c.to);
    if (c.ranked) {
      const sa = R.winner === c.from ? 1 : R.winner ? 0 : 0.5, d = elo(A.rating || 1000, B.rating || 1000, sa);
      const res = (x, w) => ({ wins: (x.wins || 0) + (w === 1 ? 1 : 0), losses: (x.losses || 0) + (w === 0 ? 1 : 0), draws: (x.draws || 0) + (w === 0.5 ? 1 : 0), reputation: (x.reputation || 0) + (w === 1 ? 10 : w === 0.5 ? 3 : 1), xp: (x.xp || 0) + 8 });
      await db.doc(`cults/${c.from}`).update({ ...res(A, sa), rating: (A.rating || 1000) + d });
      await db.doc(`cults/${c.to}`).update({ ...res(B, 1 - sa), rating: (B.rating || 1000) - d });
    }
    await ref.update({ status: 'resolved', resolvedAt: now });
    const wn = R.winner ? (R.winner === c.from ? A.name : B.name) : null;
    const line = `${A.name} ${R.A.total} – ${R.B.total} ${B.name}: ${wn ? `${wn} had it (${R.tier}, margin ${Math.round(R.margin * 100)}%)` : 'draw'}.${R.transfers.length ? ` ${R.transfers.length} ${R.transfers.length > 1 ? 'followers' : 'follower'} changed cults.` : ''}`;
    if (!A.npc && !A.ai) await chronicle(db, c.from, now, line, 'battle');
    if (!B.npc && !B.ai) await chronicle(db, c.to, now, line, 'battle');
    return { ok: true, challenge: (await ref.get()).data() };
  }, 20000);
}

// ---------- test rivals (owner tool) ----------
export async function createNpcCult(db, now, n = 0) {
  const names = ['The Lantern Wardens', 'Order of the Drowned Bell', 'The Sowerby Stilemen', 'Brethren of the Ninth Loom'];
  const leaders = ['Father Len Scabbs', 'Mavis Grime', 'Cecil Naylor', 'Aunty Ruthie Marrow'];
  const hqs = ['hebden-bridge-calderdale', 'todmorden-calderdale', 'elland-calderdale', 'huddersfield-kirklees'];
  const uid = 'npc-' + (n % 4) + '-' + now.toString(36);
  const day = E.worldDay(now);
  const used = await worldUsedPortraitIds(db, null);
  const plate = E.portraitForSeed('npc-leader:' + uid, 'rare', used, E.genderOfName(leaders[n % 4]));
  await db.doc(`cults/${uid}`).set({ uid, npc: true, name: names[n % 4] + ' (test rival)', leader: { name: leaders[n % 4], archetype: 'mystic', rarity: 'rare', gender: plate.gender || E.genderOfName(leaders[n % 4]), portrait: plate.id, portraitPath: plate.path, portraitProvider: plate.provider }, ...emblemFields({ sigil: (n + 3) % SIGILS, color: ['#8fb0a0', '#c96b5a', '#b3a2d8', '#d6c27a'][n % 4] }), bio: 'A cult run by the game for testing. It accepts a contest without being asked twice. Marked (test rival) so nobody confuses it for a neighbour.', hq: hqs[n % 4], doctrines: ['unity'], attrs: { faith: 10, resources: 200, mystery: 10, recruitment: 7, chaos: 0, doubt: 0 }, xp: 40, reputation: 0, rating: 1000, wins: 0, losses: 0, draws: 0, discoveries: 0, rooms: {}, foundedAt: now, foundedDay: day, lastActionDay: day, lastSeenDay: day, challengesOff: false, blocked: [], presets: {}, vehicles: [], weapons: [], cashSchema: CASH_SCHEMA });
  if (plate.id) used.push(plate.id);
  for (let i = 0; i < 10; i++) {
    const rar = ['common', 'common', 'common', 'uncommon', 'uncommon', 'rare', 'common', 'uncommon', 'common', 'rare'][i];
    const m = E.genMember(`npc:${uid}:${i}`, { rarity: rar, day, usedPortraits: used, origin: { kind: 'test rival', at: now } });
    if (m.portrait) used.push(m.portrait);
    await db.doc(`members/${m.id}`).set({ ...m, owner: uid, originalOwner: uid, acquiredAt: now, status: 'active', slot: 'active', protected: false, allegiance: 7, xp: 0, rank: 0, lock: null, history: [{ owner: uid, at: now, how: 'founding' }] });
  }
  return uid;
}

// ---------- AI rival cults ----------
const PLAYER_RIVAL_FIELDS = ['homeTurfGifted', 'fortifiedAnchor', 'fortifyUntil', 'roll', 'anchorsHeld', 'notoriety'];

async function loadRivalWorld(db) {
  const [cults, members, turf, anomalies, cfg] = await Promise.all([
    db.collection('cults').get(),
    db.collection('members').get(),
    db.collection('turf').get(),
    db.collection('anomalies').get(),
    db.doc('config/rivals').get(),
  ]);
  const c = cfg.exists ? cfg.data() : {};
  return {
    cults: Object.fromEntries(cults.docs.map(d => [d.id, d.data()])),
    members: members.docs.map(d => d.data()),
    turf: turf.docs.map(d => d.data()),
    anomalies: Object.fromEntries(anomalies.docs.map(d => [d.id, d.data()])),
    lastTick: Number.isFinite(c.lastTick) ? c.lastTick : null,
    notices: c.notices || [],
    digest: c.digest || [],
    digestTick: c.digestTick || 0,
    truncated: !!c.truncated,
  };
}

async function persistRivalWorld(db, before, after, now, playerUid) {
  const happened = new Set();
  for (const [id, doc] of Object.entries(after.anomalies || {})) {
    if (JSON.stringify(before.anomalies?.[id] || null) === JSON.stringify(doc)) continue;
    const live = await db.doc('anomalies/' + id).get();
    const st = E.anomalyState(id, live.exists ? live.data() : null, now);
    if (!st.ready) continue;
    const m = (after.members || []).find(x => x.id === doc.lastMember);
    if (m) {
      const ex = await db.doc('members/' + m.id).get();
      if (!ex.exists) await db.doc('members/' + m.id).set(m);
      happened.add(m.id);
    }
    await db.doc('anomalies/' + id).set(doc);
  }
  for (const [uid, cult] of Object.entries(after.cults)) {
    const prev = before.cults[uid];
    if (!prev) { await db.doc('cults/' + uid).set(cult); continue; }
    if (JSON.stringify(prev) === JSON.stringify(cult)) continue;
    if (uid === playerUid) {
      const patch = {};
      for (const k of PLAYER_RIVAL_FIELDS) if (cult[k] !== prev[k]) patch[k] = cult[k] ?? null;
      if ((cult.attrs?.resources ?? null) !== (prev.attrs?.resources ?? null) || (cult.attrs?.mystery ?? null) !== (prev.attrs?.mystery ?? null)) {
        patch.attrs = { resources: cult.attrs?.resources ?? 0, mystery: cult.attrs?.mystery ?? 0 };
      }
      if ((cult.xp ?? 0) !== (prev.xp ?? 0)) patch.xp = cult.xp ?? 0;
      if (Object.keys(patch).length) await db.doc('cults/' + uid).update(patch);
    } else if (cult.ai) await db.doc('cults/' + uid).set(cult);
  }
  const beforeM = new Map((before.members || []).map(m => [m.id, m]));
  for (const m of after.members || []) {
    if (m.origin?.kind === 'rival-happening' && !happened.has(m.id) && !beforeM.has(m.id)) continue;
    if (JSON.stringify(beforeM.get(m.id)) !== JSON.stringify(m)) await db.doc('members/' + m.id).set(m);
  }
  const beforeT = new Map((before.turf || []).map(t => [t.anchorId, t]));
  const afterIds = new Set((after.turf || []).map(t => t.anchorId));
  for (const id of beforeT.keys()) if (!afterIds.has(id)) await db.doc('turf/' + id).delete();
  for (const t of after.turf || []) {
    if (JSON.stringify(beforeT.get(t.anchorId)) !== JSON.stringify(t)) await db.doc('turf/' + t.anchorId).set({ ...t, anchorId: t.anchorId });
  }
  await db.doc('config/rivals').set({
    lastTick: after.lastTick,
    notices: after.notices || [],
    digest: after.digest || [],
    digestTick: after.digestTick || 0,
    truncated: !!after.truncated,
  });
}

export async function syncRivals(db, playerUid, anchors, now) {
  const body = async () => {
    const before = await loadRivalWorld(db);
    const cult = playerUid ? await getCult(db, playerUid) : null;
    const members = playerUid ? await membersOf(db, playerUid) : [];
    const openAnchors = knownAnchors((anchors || []).filter(a => !isHiddenSpot(a)), cult, members);
    const happenings = E.activeHappenings(openAnchors.map(a => a.id), now);
    const plan = planRivalSync(before, { anchors: openAnchors, happenings, now, playerUid });
    await persistRivalWorld(db, before, plan.world, now, playerUid);
    if (plan.ticksRun && plan.digest?.length && playerUid && before.cults[playerUid]) {
      await chronicle(db, playerUid, now, plan.digest.map(d => d.text).join(' '), 'rivals');
    }
    return { ok: true, digest: plan.digest || [], digestTick: plan.world.digestTick || 0, ticksRun: plan.ticksRun, truncated: !!plan.truncated, seeded: plan.seeded || [] };
  };
  const leased = () => withLease(db.doc('config/rivals'), playerUid || 'map', body);
  if (playerUid && await getCult(db, playerUid)) return withLease(db.doc('cults/' + playerUid), playerUid || 'map', leased);
  return leased();
}

export async function contestTurf(db, playerUid, anchor, intent, handIds, now) {
  return withLease(db.doc('config/rivals'), playerUid, () => withLease(db.doc('cults/' + playerUid), playerUid, async () => {
    const cult = await getCult(db, playerUid);
    const members = await membersOf(db, playerUid);
    if (!hiddenSpotAllowed(anchor, cult, members)) return err('hidden', 'That corner of the sheet is still blank.');
    const before = await loadRivalWorld(db);
    const res = applyContest(before, { playerUid, anchor, intent, handIds, now });
    if (!res.ok) return res;
    await persistRivalWorld(db, before, res.world, now, playerUid);
    await chronicle(db, playerUid, now, res.text, 'contest');
    const { world, ...out } = res;
    return out;
  }));
}

export async function settleSiegeCash(db, playerUid, rivalUid, winner, score, now) {
  return withLease(db.doc('config/rivals'), playerUid, () => withLease(db.doc('cults/' + playerUid), playerUid, async () => {
    const before = await loadRivalWorld(db);
    const res = applySiegeCash(before, { playerUid, rivalUid, winner, score });
    if (!res.ok) return res;
    await persistRivalWorld(db, before, res.world, now, playerUid);
    const cult = res.world.cults[playerUid];
    if (cult) {
      await db.doc('cults/' + playerUid).update({
        attrs: { ...(cult.attrs || {}), resources: cult.attrs?.resources ?? 0 },
      });
    }
    const rival = res.world.cults[rivalUid];
    const who = winner === 'player' ? 'You' : winner === 'rival' ? (rival?.name || 'They') : 'Nobody';
    const text = winner === 'draw'
      ? 'The altar stayed split. No Cash changed hands.'
      : `${who} took ${formatCash(res.cash)} after Siege the Altar, the pressure difference of ${res.diff}.`;
    await chronicle(db, playerUid, now, text, 'siege');
    return { ok: true, cash: res.cash, diff: res.diff, winner, text };
  }));
}

export async function stealSiegeFollowers(db, playerUid, rivalUid, memberIds, now) {
  return withLease(db.doc('config/rivals'), playerUid, () => withLease(db.doc('cults/' + playerUid), playerUid, async () => {
    const before = await loadRivalWorld(db);
    const res = applySiegeSteal(before, { playerUid, rivalUid, memberIds, now });
    if (!res.ok) return res;
    await persistRivalWorld(db, before, res.world, now, playerUid);
    const names = res.stolen.map(s => s.name).join(' and ');
    const overflow = res.stolen.filter(s => s.slot === 'pending');
    const text = res.stolen.length
      ? `${names} came over after Siege the Altar.${overflow.length ? ' The hall was full, so they wait as overflow.' : ''}`
      : 'Nobody changed cults.';
    if (res.stolen.length) await chronicle(db, playerUid, now, text, 'siege');
    return { ok: true, stolen: res.stolen, text };
  }));
}

export async function fortifyTurf(db, playerUid, anchor, now) {
  return withLease(db.doc('cults/' + playerUid), playerUid, async () => {
    const before = await loadRivalWorld(db);
    const res = applyFortify(before, { playerUid, anchor, now });
    if (!res.ok) return res;
    await persistRivalWorld(db, before, res.world, now, playerUid);
    await chronicle(db, playerUid, now, res.text, 'garrison');
    return { ok: true, text: res.text };
  });
}

// ---------- hall expansion, careers, faith, towns ----------
export async function expandHall(db, uid, now) {
  const cult = await getCult(db, uid); if (!cult) return err('no_cult', 'Create your cult first.');
  const next = nextHallTier(cult);
  if (!next) return err('max', 'The hall already holds fifty souls. That is the ceiling.');
  if ((cult.attrs?.resources || 0) < next.cost) return err('tin', `Expanding the hall wants ${formatCash(next.cost)}.`);
  await db.doc(`cults/${uid}`).update({
    hallTier: next.tier,
    attrs: { ...cult.attrs, resources: (cult.attrs.resources || 0) - next.cost },
  });
  await chronicle(db, uid, now, `The hall was expanded to ${next.name}: ${next.to} living followers may now stay.`, 'hall');
  await refreshTownUnlocks(db, uid, now);
  return { ok: true, next };
}

export async function renameMember(db, uid, memberId, name, now) {
  const cult = await getCult(db, uid); if (!cult) return err('no_cult', 'Create your cult first.');
  const clean = String(name || '').trim().replace(/\s+/g, ' ').slice(0, 40);
  if (clean.length < 2) return err('invalid', 'A follower needs a name of at least two letters.');
  const s = await db.doc(`members/${memberId}`).get();
  if (!s.exists) return err('invalid', 'They are not among your followers.');
  const m = s.data();
  if (m.owner !== uid) return err('invalid', 'They are not among your followers.');
  if (m.status === 'deceased') return err('invalid', 'The dead keep the name they died with.');
  if (m.name === clean) return { ok: true, member: m, unchanged: true };
  const originalName = m.originalName || m.name;
  await db.doc(`members/${memberId}`).update({ name: clean, renamed: true, originalName });
  await chronicle(db, uid, now, `${originalName} is now called ${clean} in the hall.`, 'rename');
  return { ok: true, member: { ...m, name: clean, renamed: true, originalName } };
}

export async function retireMember(db, uid, memberId, now) {
  const cult = await getCult(db, uid); if (!cult) return err('no_cult', 'Create your cult first.');
  const s = await db.doc(`members/${memberId}`).get();
  if (!s.exists) return err('invalid', 'No such follower.');
  const m = s.data();
  if (m.owner !== uid) return err('invalid', 'They are not among your followers.');
  if (!isLiving(m)) return err('invalid', 'They are already gone.');
  if (m.lock) return err('locked', 'They are locked for a contest.');
  if (isAwayOnJob(m)) return err('away', 'They are out on odd work.');
  await db.doc(`members/${memberId}`).update({ status: 'retired', retiredAt: now, officeId: null, slot: 'retired' });
  await chronicle(db, uid, now, `${m.name} was retired from the hall. Their card stays in the chronicle, and a place is free.`, 'retire');
  return { ok: true, member: { ...m, status: 'retired' } };
}

export async function assignDepartment(db, uid, memberId, departmentId, now) {
  const cult = await getCult(db, uid); if (!cult) return err('no_cult', 'Create your cult first.');
  const dept = departmentById(departmentId);
  if (!dept) return err('invalid', 'Unknown department.');
  const living = await livingOfHall(db, uid);
  if (!departmentUnlocked(dept, living.length)) return err('locked', `${dept.name} opens at ${dept.unlockFollowers} followers.`);
  const m = living.find(x => x.id === memberId);
  if (!m) return err('invalid', 'They are not among your followers.');
  if (m.lock) return err('locked', 'They are locked for a contest.');
  if (isAwayOnJob(m)) return err('away', 'They are out on odd work.');
  await db.doc(`members/${memberId}`).update({
    departmentId, officeId: m.departmentId === departmentId ? m.officeId : null,
    careerXp: (m.careerXp || 0) + (m.departmentId ? 0 : (CONFIG.career?.assignXp || 4)),
    careerTitle: careerTitle({ ...m, departmentId }),
  });
  await chronicle(db, uid, now, `${m.name} was assigned to ${dept.name}.`, 'career');
  const hidden = await revealHiddenSpotsIfReady(db, uid, now);
  return { ok: true, hidden };
}

export async function unassignDepartment(db, uid, memberId, now) {
  const cult = await getCult(db, uid); if (!cult) return err('no_cult', 'Create your cult first.');
  const living = await livingOfHall(db, uid);
  const m = living.find(x => x.id === memberId);
  if (!m) return err('invalid', 'They are not among your followers.');
  if (m.lock) return err('locked', 'They are locked for a contest.');
  if (isAwayOnJob(m)) return err('away', 'They are out on odd work.');
  if (!m.departmentId) return { ok: true, unchanged: true };
  const dept = departmentById(m.departmentId);
  await db.doc(`members/${memberId}`).update({
    departmentId: null,
    officeId: null,
    careerTitle: 'New Face',
  });
  await chronicle(db, uid, now, `${m.name} stepped back from ${dept?.name || 'their department'} to general duties.`, 'career');
  return { ok: true };
}

export async function assignOddJob(db, uid, memberId, jobId, now) {
  const cult = await getCult(db, uid); if (!cult) return err('no_cult', 'Create your cult first.');
  const living = await livingOfHall(db, uid);
  const day = E.worldDay(now);
  const plan = assignJobPlan(cult, living, memberId, jobId, day);
  if (!plan.ok) return err(plan.code || 'invalid', plan.msg);
  await db.doc(`members/${memberId}`).update(plan.memberPatch);
  await db.doc(`cults/${uid}`).update({ oddJobs: plan.oddJobs });
  await chronicle(db, uid, now, `${plan.member.name} went out on ${plan.job.title}.`, 'job');
  return { ok: true, job: plan.job, member: { ...plan.member, ...plan.memberPatch }, oddJobs: plan.oddJobs, pay: plan.row.pay, msg: plan.msg };
}

export async function revealHiddenSpotsIfReady(db, uid, now) {
  const cult = await getCult(db, uid);
  if (!cult) return { ok: false };
  if (cult.hiddenSpotsFound) return { ok: true, already: true, revealed: false };
  const members = await membersOf(db, uid);
  if (!surveyCanRevealHidden(members) && !hiddenSpotsRevealed(cult, members)) {
    return { ok: true, revealed: false };
  }
  await db.doc(`cults/${uid}`).update({ hiddenSpotsFound: true, hiddenSpotsFoundAt: now, hiddenNoticeAck: false });
  await chronicle(db, uid, now, 'Parish Survey marked the blank corners. The sheet now shows places the old map left off.', 'survey');
  return { ok: true, revealed: true };
}

export async function ackHiddenNotice(db, uid) {
  const cult = await getCult(db, uid);
  if (!cult) return { ok: false };
  if (cult.hiddenNoticeAck) return { ok: true, unchanged: true };
  await db.doc(`cults/${uid}`).update({ hiddenNoticeAck: true });
  return { ok: true };
}

export async function promoteMember(db, uid, memberId, now) {
  const cult = await getCult(db, uid); if (!cult) return err('no_cult', 'Create your cult first.');
  const living = await livingOfHall(db, uid);
  const held = await heldAnchorsFor(db, uid);
  const land = heldLandmarkEffects(held);
  const m = living.find(x => x.id === memberId);
  if (m && isAwayOnJob(m)) return err('away', 'They are out on odd work.');
  const q = qualifyPromotion(m, { ...cult, landmarkPriestEase: land.priestEase }, living);
  if (!q.ok) return err('invalid', q.msg);
  const next = { ...m, careerRank: q.nextRank, careerTitle: q.title, careerXp: m.careerXp || 0 };
  await db.doc(`members/${memberId}`).update({ careerRank: q.nextRank, careerTitle: q.title });
  await db.doc(`cults/${uid}`).update({ attrs: { ...cult.attrs, resources: (cult.attrs.resources || 0) - q.cost } });
  await chronicle(db, uid, now, `${m.name} was promoted to ${q.title}.`, 'promotion');
  let convocation = false;
  if (q.priest && !cult.firstPriestId) {
    await db.doc(`cults/${uid}`).update({ firstPriestId: memberId, ordinationState: 'ordained', convocationPending: true });
    await chronicle(db, uid, now, `${m.name} was ordained as the hall's first Priest. The First Convocation may now be held.`, 'ordination');
    convocation = true;
  }
  await refreshTownUnlocks(db, uid, now);
  const hidden = await revealHiddenSpotsIfReady(db, uid, now);
  return { ok: true, member: next, convocation, title: q.title, hidden };
}

export async function appointHead(db, uid, memberId, officeId, now) {
  const living = await livingOfHall(db, uid);
  const m = living.find(x => x.id === memberId);
  const q = qualifyAppoint(m, officeId, await getCult(db, uid), living);
  if (!q.ok) return err('invalid', q.msg);
  for (const x of living.filter(x => x.officeId === officeId)) await db.doc(`members/${x.id}`).update({ officeId: null });
  await db.doc(`members/${memberId}`).update({ officeId });
  await chronicle(db, uid, now, `${m.name} was appointed ${q.title}.`, 'office');
  return { ok: true };
}

export async function adoptFaith(db, uid, faithId, now) {
  const cult = await getCult(db, uid); if (!cult) return err('no_cult', 'Create your cult first.');
  const living = await livingOfHall(db, uid);
  if (!priestsOf(living).length) return err('priest', 'A faith can only be adopted after a Priest is ordained.');
  if (faithId && faithId !== 'independent' && !faithById(faithId)) return err('invalid', 'Unknown faith.');
  const nextId = !faithId || faithId === 'independent' ? null : faithId;
  const history = [...(cult.faithHistory || []), { faithId: nextId, at: now }];
  await db.doc(`cults/${uid}`).update({
    faithId: nextId,
    faithState: nextId ? 'adopted' : 'independent',
    faithHistory: history,
    convocationPending: false,
  });
  const label = nextId ? faithById(nextId).name : 'Independent';
  await chronicle(db, uid, now, nextId ? `The First Convocation adopted ${label}.` : 'The hall remained Independent.', 'faith');
  await refreshTownUnlocks(db, uid, now);
  return { ok: true, faithId: nextId };
}

export async function refreshTownUnlocks(db, uid, now, anchors = []) {
  const cult = await getCult(db, uid); if (!cult || cult.ai || cult.npc) return null;
  const living = await livingOfHall(db, uid);
  const held = anchors.length ? anchors.filter(a => true) : await heldAnchorsFor(db, uid);
  const heldMine = [];
  const turf = (await db.collection('turf').get()).docs.map(d => d.data()).filter(t => t.holder === uid);
  for (const t of turf) {
    const a = (anchors || []).find(x => x.id === t.anchorId) || t;
    heldMine.push({ ...a, landmarkTier: landmarkTier(a) });
  }
  const plan = evaluateTownUnlocks(cult, {
    heldAnchors: heldMine,
    livingCount: living.length,
    hasPriest: priestsOf(living).length > 0,
    tierOf: landmarkTier,
    cfg: CONFIG.towns,
  });
  if (plan.newly.length || JSON.stringify(plan.unlocked) !== JSON.stringify(cult.unlockedZones || [])) {
    await db.doc(`cults/${uid}`).update({ unlockedZones: plan.unlocked, startingZone: plan.start });
    for (const z of plan.newly) {
      await chronicle(db, uid, now, `${zoneById(z).name} is now open. The neighbouring town has come onto the map.`, 'town');
    }
  }
  return plan;
}

export async function migrateHallSave(db, uid, now, anchors = []) {
  const cult = await getCult(db, uid); if (!cult) return { ok: false };
  const members = await membersOf(db, uid);
  const living = livingMembers(members);
  const start = cult.startingZone || zoneIdForHq(cult.hq) || 'halifax';
  const held = [];
  const turf = (await db.collection('turf').get()).docs.map(d => d.data()).filter(t => t.holder === uid);
  for (const t of turf) held.push((anchors || []).find(a => a.id === t.anchorId) || t);
  const unlocked = new Set([start, ...(cult.unlockedZones || [])]);
  for (const a of held) if (a.town || a.id) unlocked.add(zoneIdForAnchor(a));
  const patch = {
    ...defaultHallFields(uid, { startingZone: start, unlockedZones: [...unlocked] }),
    hallId: cult.hallId || uid,
    controllerAccountId: cult.controllerAccountId || uid,
    hallTier: cult.hallTier ?? 0,
    faithId: cult.faithId ?? null,
    faithState: cult.faithState || (cult.faithId ? 'adopted' : 'unaligned'),
    schemaVersion: 2,
  };
  const cap = occupancy({ ...cult, ...patch }, living);
  if (cap.overCap) patch.overCapGrandfathered = true;
  const cashMig = migrateCultCash({ ...cult, ...patch });
  if (cashMig.changed) {
    patch.attrs = cashMig.cult.attrs;
    patch.vehicles = cashMig.cult.vehicles;
    patch.cashSchema = cashMig.cult.cashSchema;
    patch.discoveredGarages = cashMig.cult.discoveredGarages;
    patch.garageSchema = cashMig.cult.garageSchema;
  }
  const garageMig = migrateCultGarages({ ...cult, ...patch });
  if (garageMig.changed) {
    patch.discoveredGarages = garageMig.cult.discoveredGarages;
    patch.garageSchema = garageMig.cult.garageSchema;
  }
  const gearMig = migrateCultWeapons({ ...cult, ...patch });
  if (gearMig.changed) patch.weapons = gearMig.cult.weapons;
  const spiritMig = migrateCultSpirits({ ...cult, ...patch });
  if (spiritMig.changed) {
    patch.foundSpirits = spiritMig.cult.foundSpirits;
    patch.ouijaDay = spiritMig.cult.ouijaDay;
  }
  const propMig = migrateCultProperties({ ...cult, ...patch }, { livingCount: living.length, legacyCap: oldHallLivingCap(cult) });
  if (propMig.changed) {
    patch.properties = propMig.cult.properties;
    patch.activeProperty = propMig.cult.activeProperty;
    patch.propertiesSchema = propMig.cult.propertiesSchema;
    if (Number.isFinite(propMig.cult.legacyLivingCap)) patch.legacyLivingCap = propMig.cult.legacyLivingCap;
    if (propMig.cult.overCapGrandfathered) patch.overCapGrandfathered = true;
  }
  if (!cult.leader?.stats) {
    patch.leader = { ...(cult.leader || {}), stats: defaultLeaderStats(cult) };
  }
  const dayNow = E.worldDay(now);
  let paceMissing = false;
  if (!Number.isFinite(cult.lastUpkeepDay)) {
    patch.lastUpkeepDay = dayNow;
    paceMissing = true;
  }
  if (!Number.isFinite(cult.approachesDay)) {
    patch.approachesDay = dayNow;
    patch.approachesSpent = 0;
    paceMissing = true;
  }
  if (!Number.isFinite(cult.travelHoursUsed) || !Number.isFinite(cult.travelHoursDay)) {
    patch.travelHoursDay = dayNow;
    patch.travelHoursUsed = 0;
    paceMissing = true;
  }
  if (cult.deptOutputDay === undefined) { patch.deptOutputDay = null; paceMissing = true; }
  if (cult.faithActionDay === undefined) { patch.faithActionDay = null; paceMissing = true; }
  if (!Array.isArray(cult.parishHints)) { patch.parishHints = []; paceMissing = true; }
  if (!Array.isArray(cult.heldTowns)) { patch.heldTowns = []; paceMissing = true; }
  if (cult.townPayDay === undefined) { patch.townPayDay = null; paceMissing = true; }
  if (cult.hiddenSpotsFound === undefined) { patch.hiddenSpotsFound = false; paceMissing = true; }
  if (cult.hiddenNoticeAck === undefined) { patch.hiddenNoticeAck = false; paceMissing = true; }
  if (cult.kitCareDay === undefined) { patch.kitCareDay = null; paceMissing = true; }
  if (cult.surveyKitDay === undefined) { patch.surveyKitDay = null; paceMissing = true; }
  const heatMig = migrateCultHeat({ ...cult, ...patch });
  if (heatMig.changed) {
    patch.bobbyHeat = heatMig.cult.bobbyHeat;
    patch.heatSchema = 1;
    patch.heatPending = heatMig.cult.heatPending;
    patch.heatInspectDay = heatMig.cult.heatInspectDay ?? null;
    patch.heatInspectId = heatMig.cult.heatInspectId ?? null;
    paceMissing = true;
  }
  const seanceMig = migrateCultSeance({ ...cult, ...patch });
  if (seanceMig.changed) {
    patch.seanceUnlocked = seanceMig.cult.seanceUnlocked;
    patch.seanceHeld = seanceMig.cult.seanceHeld;
    patch.seanceSchema = 1;
    paceMissing = true;
  }
  const jobMig = migrateCultJobs({ ...cult, ...patch }, members);
  if (jobMig.changed) {
    patch.oddJobs = jobMig.cult.oddJobs;
    paceMissing = true;
    for (const m of jobMig.members) {
      const prev = members.find(x => x.id === m.id);
      if (!prev) continue;
      if ((prev.jobId || null) !== (m.jobId || null) || (prev.jobDueDay ?? null) !== (m.jobDueDay ?? null) || (prev.jobPay ?? null) !== (m.jobPay ?? null)) {
        await db.doc(`members/${m.id}`).update({ jobId: m.jobId || null, jobDueDay: m.jobDueDay ?? null, jobPay: m.jobPay ?? null });
      }
    }
  }
  if (cult.schemaVersion !== 2 || !cult.hallId || cashMig.changed || garageMig.changed || gearMig.changed || spiritMig.changed || propMig.changed || jobMig.changed || heatMig.changed || seanceMig.changed || !cult.leader?.stats || paceMissing) await db.doc(`cults/${uid}`).update(patch);
  await db.doc(`accounts/${uid}`).set(accountDoc(uid, uid));
  for (const m of members) {
    const next = { ...defaultCareerFields(m), hallId: m.hallId || uid };
    if (m.slot === 'pending' && living.length <= occupancy({ ...cult, ...patch }, living).living) next.slot = 'reserve';
    const spirit = m.spirit && m.spiritId ? spiritById(m.spiritId) : null;
    const staleSpirit = spirit && spiritNeedsRefresh(m, spirit);
    if (staleSpirit) Object.assign(next, refreshedSpiritFields(spirit));
    if (!m.hallId || m.departmentId === undefined || m.careerXp == null || staleSpirit) await db.doc(`members/${m.id}`).update(next);
  }
  await refreshTownUnlocks(db, uid, now, anchors);
  await revealHiddenSpotsIfReady(db, uid, now);
  await ensureFogSave(db, uid, anchors);
  return { ok: true, overCap: !!patch.overCapGrandfathered, living: living.length };
}

export async function prepareTestPriest(db, uid, now) {
  const living = await livingOfHall(db, uid);
  if (!living.length) return err('invalid', 'No followers to ordain.');
  let m = living.find(x => x.departmentId === 'priesthood') || living[0];
  await db.doc(`members/${m.id}`).update({
    departmentId: 'priesthood', careerXp: 60, careerRank: 2, careerTitle: 'Priest',
    stats: { ...m.stats, devotion: Math.max(m.stats?.devotion || 0, 4), occult: Math.max(m.stats?.occult || 0, 3) },
  });
  const cult = await getCult(db, uid);
  await db.doc(`cults/${uid}`).update({ firstPriestId: m.id, ordinationState: 'ordained', convocationPending: true, attrs: { ...cult.attrs, resources: Math.max(cult.attrs.resources || 0, 200) } });
  await chronicle(db, uid, now, `${m.name} was prepared as a test Priest so the First Convocation can be tried.`, 'dev');
  return { ok: true, memberId: m.id };
}

export async function buyHallVehicle(db, uid, vehicleId, now) {
  const cult = await getCult(db, uid); if (!cult) return err('no_cult', 'Create your cult first.');
  const bought = purchaseVehicle(cult, vehicleId);
  if (!bought.ok) return err(bought.code, bought.msg);
  await db.doc(`cults/${uid}`).update({ attrs: bought.cult.attrs, vehicles: bought.cult.vehicles, cashSchema: bought.cult.cashSchema });
  await chronicle(db, uid, now, `${bought.vehicle.name} was bought for the yard at ${formatCash(bought.spent)}. The party now travels as ${travelBadge(bought.cult)}.`, 'yard');
  return { ok: true, vehicle: bought.vehicle, cash: bought.cult.attrs.resources };
}

export async function discoverHallGarage(db, uid, garageId, now) {
  const cult = await getCult(db, uid); if (!cult) return err('no_cult', 'Create your cult first.');
  const found = discoverGarage(cult, garageId);
  if (!found.ok) return err(found.code, found.msg);
  if (found.already) return { ok: true, already: true, garage: found.garage, discoveredGarages: found.discoveredGarages };
  await db.doc(`cults/${uid}`).update({ discoveredGarages: found.discoveredGarages, garageSchema: found.cult.garageSchema });
  const motors = (found.garage.vehicleIds || []).map(id => id).length;
  await chronicle(db, uid, now, `The party found ${found.garage.name} in ${found.garage.town}. ${motors === 2 ? 'Two motors' : 'The motors'} on the forecourt can now come into the yard.`, 'garage');
  return { ok: true, already: false, garage: found.garage, discoveredGarages: found.discoveredGarages };
}

export async function sellHallVehicle(db, uid, vehicleId, now) {
  const cult = await getCult(db, uid); if (!cult) return err('no_cult', 'Create your cult first.');
  const sold = disposeVehicle(cult, vehicleId);
  if (!sold.ok) return err(sold.code, sold.msg);
  await db.doc(`cults/${uid}`).update({ attrs: sold.cult.attrs, vehicles: sold.cult.vehicles, cashSchema: sold.cult.cashSchema });
  await chronicle(db, uid, now, `${sold.vehicle.name} left the yard for ${formatCash(sold.refund)}. The party now travels as ${travelBadge(sold.cult)}.`, 'yard');
  return { ok: true, vehicle: sold.vehicle, refund: sold.refund, cash: sold.cult.attrs.resources };
}

export async function buyHallWeapon(db, uid, weaponId, now) {
  const cult = await getCult(db, uid); if (!cult) return err('no_cult', 'Create your cult first.');
  const bought = purchaseWeapon(cult, weaponId);
  if (!bought.ok) return err(bought.code, bought.msg);
  await db.doc(`cults/${uid}`).update({ attrs: bought.cult.attrs, weapons: bought.cult.weapons });
  const gear = gearSummary(bought.cult);
  await chronicle(db, uid, now, `${bought.weapon.name} was bought for the boot at ${formatCash(bought.spent)}. The hall now counts ${gear.line}.`, 'yard');
  return { ok: true, weapon: bought.weapon, cash: bought.cult.attrs.resources };
}

export async function sitHallOuija(db, uid, now) {
  const cult = await getCult(db, uid); if (!cult) return err('no_cult', 'Create your cult first.');
  const day = E.worldDay(now);
  const living = await livingOfHall(db, uid);
  const room = canAdmit(cult, living);
  const occult = effectiveLeaderStats(cult, living).occult || 0;
  const plan = sitOuijaPlan(cult, living, day, { occult, hallFull: !room.ok });
  if (!plan.ok) return err(plan.code, plan.msg);
  const patch = { ouijaDay: day, foundSpirits: foundSpiritIds(cult, living) };
  let member = null;
  if (plan.found && plan.spirit) {
    member = makeSpiritMember(plan.spirit, {
      uid,
      hallId: hallIdOf(cult, uid),
      day,
      now,
      slot: slotForLiving(cult, living) || 'reserve',
      allegiance: recruitAllegiance(cult),
    });
    const ex = await db.doc(`members/${member.id}`).get();
    if (!ex.exists) await db.doc(`members/${member.id}`).set(member);
    patch.foundSpirits = [...new Set([...patch.foundSpirits, plan.spirit.id])];
  }
  await db.doc(`cults/${uid}`).update(patch);
  await chronicle(db, uid, now, plan.found ? `${plan.spirit.name} came through the Ouija board and took a place in the hall.` : plan.msg, 'ouija');
  return { ok: true, found: plan.found, spirit: plan.spirit, member, chance: plan.chance, roll: plan.roll, msg: plan.msg };
}

export async function consumeHallWeapon(db, uid, weaponId, now) {
  const cult = await getCult(db, uid); if (!cult) return err('no_cult', 'Create your cult first.');
  const spent = spendWeapon(cult, weaponId);
  if (!spent.ok) return err(spent.code, spent.msg);
  await db.doc(`cults/${uid}`).update({ weapons: spent.cult.weapons });
  await chronicle(db, uid, now, `${spent.weapon.name} was spent at the altar table. Another can be bought for the boot.`, 'yard');
  return { ok: true, weapon: spent.weapon };
}

export async function sellHallWeapon(db, uid, weaponId, now) {
  const cult = await getCult(db, uid); if (!cult) return err('no_cult', 'Create your cult first.');
  const sold = disposeWeapon(cult, weaponId);
  if (!sold.ok) return err(sold.code, sold.msg);
  await db.doc(`cults/${uid}`).update({ attrs: sold.cult.attrs, weapons: sold.cult.weapons });
  const gear = gearSummary(sold.cult);
  await chronicle(db, uid, now, `${sold.weapon.name} went back over the counter for ${formatCash(sold.refund)}. The hall now counts ${gear.line}.`, 'yard');
  return { ok: true, weapon: sold.weapon, refund: sold.refund, cash: sold.cult.attrs.resources };
}

export async function buyHallProperty(db, uid, propertyId, now) {
  const cult = await getCult(db, uid); if (!cult) return err('no_cult', 'Create your cult first.');
  const bought = purchaseProperty(cult, propertyId);
  if (!bought.ok) return err(bought.code, bought.msg);
  await db.doc(`cults/${uid}`).update({
    attrs: bought.cult.attrs,
    properties: bought.cult.properties,
    activeProperty: bought.cult.activeProperty,
    propertiesSchema: bought.cult.propertiesSchema,
    hallTier: bought.cult.hallTier,
  });
  const living = await livingOfHall(db, uid);
  const cap = occupancy(bought.cult, living);
  if (!cap.overCap && bought.cult.overCapGrandfathered) await db.doc(`cults/${uid}`).update({ overCapGrandfathered: false });
  const hq = propertySummary(bought.cult);
  await chronicle(db, uid, now, `${bought.property.name} was bought for ${formatCash(bought.spent)}. The hall now meets there, and may hold ${cap.living}. ${hq.line}.`, 'hall');
  await refreshTownUnlocks(db, uid, now);
  return { ok: true, property: bought.property, cash: bought.cult.attrs.resources, cap: cap.living };
}

export async function sellHallProperty(db, uid, propertyId, now) {
  const cult = await getCult(db, uid); if (!cult) return err('no_cult', 'Create your cult first.');
  const sold = disposeProperty(cult, propertyId);
  if (!sold.ok) return err(sold.code, sold.msg);
  const living = await livingOfHall(db, uid);
  const cap = occupancy(sold.cult, living);
  const patch = {
    attrs: sold.cult.attrs,
    properties: sold.cult.properties,
    activeProperty: sold.cult.activeProperty,
    propertiesSchema: sold.cult.propertiesSchema,
    hallTier: sold.cult.hallTier,
  };
  if (cap.overCap) patch.overCapGrandfathered = true;
  await db.doc(`cults/${uid}`).update(patch);
  const hq = propertySummary({ ...sold.cult, ...patch });
  await chronicle(db, uid, now, `${sold.property.name} went for ${formatCash(sold.refund)}. ${hq.hq ? `The hall now meets at ${hq.name}.` : 'The hall is back on the pavement, and nobody already inside was turned out.'}`, 'hall');
  return { ok: true, property: sold.property, refund: sold.refund, cash: sold.cult.attrs.resources, overCap: cap.overCap };
}

export async function setHallProperty(db, uid, propertyId, now) {
  const cult = await getCult(db, uid); if (!cult) return err('no_cult', 'Create your cult first.');
  const chosen = chooseActiveProperty(cult, propertyId);
  if (!chosen.ok) return err(chosen.code, chosen.msg);
  if (chosen.unchanged) return { ok: true, property: chosen.property, unchanged: true };
  await db.doc(`cults/${uid}`).update({ activeProperty: chosen.cult.activeProperty, propertiesSchema: chosen.cult.propertiesSchema });
  const hq = propertySummary(chosen.cult);
  await chronicle(db, uid, now, `The hall now meets at ${chosen.property.name}. ${hq.line}.`, 'hall');
  return { ok: true, property: chosen.property };
}

export async function saveMapPos(db, uid, mapPos) {
  if (!db || !uid || !mapPos || !Number.isFinite(mapPos.E) || !Number.isFinite(mapPos.N)) return { ok: false };
  const cult = await getCult(db, uid); if (!cult) return err('no_cult', 'Create your cult first.');
  await db.doc(`cults/${uid}`).update({ mapPos: { E: mapPos.E, N: mapPos.N } });
  return { ok: true, mapPos: { E: mapPos.E, N: mapPos.N } };
}

function homeOfCult(cult, anchors = []) {
  if (cult?.mapPos && Number.isFinite(cult.mapPos.E) && Number.isFinite(cult.mapPos.N)) return cult.mapPos;
  const zone = cult?.startingZone || '';
  if (zone && TOWN_CENTRES[zone]) return TOWN_CENTRES[zone];
  const hq = cult?.hq;
  const byHq = Object.values(TOWN_CENTRES).find(c => c.hq === hq);
  if (byHq) return byHq;
  const local = (anchors || []).find(a => a.settlement === hq);
  return local ? { E: local.E, N: local.N } : TOWN_CENTRES.halifax;
}

export async function ensureFogSave(db, uid, anchors = []) {
  const cult = await getCult(db, uid);
  if (!cult || cult.ai) return { ok: false };
  const turf = (await db.collection('turf').get()).docs.map(d => d.data()).filter(t => t.holder === uid);
  const held = turf.map(t => (anchors || []).find(a => a.id === t.anchorId) || t).filter(a => Number.isFinite(a?.E));
  const home = homeOfCult({ ...cult, mapPos: null }, anchors);
  const plan = migrateFog(cult, { anchors, held, home, mapPos: cult.mapPos });
  if (!plan.changed && cult.fogSchema === 1) return { ok: true, skipped: true, fog: fogOf(cult) };
  const fields = fogSaveFields(plan.fog);
  await db.doc(`cults/${uid}`).update(fields);
  return { ok: true, migrated: !!plan.migrated, fog: fields };
}

export async function revealFogTravel(db, uid, from, to, anchors = []) {
  const cult = await getCult(db, uid);
  if (!cult) return err('no_cult', 'Create your cult first.');
  await ensureFogSave(db, uid, anchors);
  const fresh = await getCult(db, uid);
  const next = revealRoute(fogOf(fresh), from, to, anchors, { scale: walkFogScale(fresh) });
  const fields = fogSaveFields(next);
  await db.doc(`cults/${uid}`).update(fields);
  return { ok: true, fog: fields };
}

export async function scoutFogPatch(db, uid, now, anchors = [], pos = null) {
  const cult = await getCult(db, uid);
  if (!cult) return err('no_cult', 'Create your cult first.');
  await ensureFogSave(db, uid, anchors);
  const fresh = await getCult(db, uid);
  const members = await membersOf(db, uid);
  const day = E.worldDay(now);
  const words = approachesState(fresh, members, day);
  const hours = travelHoursState(fresh, day);
  const here = pos && Number.isFinite(pos.E) ? pos : homeOfCult(fresh, anchors);
  const plan = scoutPlan(fresh, members, day, { approachesLeft: words.left, hoursLeft: hours.left });
  if (!plan.ok) return err('scout', plan.msg, plan);
  const scouted = applyScout(fogOf(fresh), here, anchors);
  if (!scouted.target) return err('clear', 'The sheet is clear as far as you can see.');
  const update = { ...fogSaveFields(scouted.fog) };
  if (!plan.free) {
    const spent = spendApproaches(fresh, members, day, plan.approaches);
    if (!spent.ok) return err('words', spent.msg);
    const walked = spendTravelHours(fresh, day, plan.hours);
    if (!walked.ok) return err('daylight', walked.msg);
    update.approachesDay = spent.approachesDay;
    update.approachesSpent = spent.approachesSpent;
    update.travelHoursDay = walked.travelHoursDay;
    update.travelHoursUsed = walked.travelHoursUsed;
  } else {
    update.fogScoutDay = day;
  }
  await db.doc(`cults/${uid}`).update(update);
  await chronicle(db, uid, now, `The fog lifted around ${scouted.target.name || 'the next patch'}.`, 'survey');
  return {
    ok: true, ...plan, target: scouted.target,
    fog: fogSaveFields({ ...scouted.fog, fogScoutDay: update.fogScoutDay ?? scouted.fog.fogScoutDay }),
    approachesDay: update.approachesDay, approachesSpent: update.approachesSpent,
    travelHoursDay: update.travelHoursDay, travelHoursUsed: update.travelHoursUsed,
  };
}

export async function commitJourney(db, uid, from, to, now) {
  const cult = await getCult(db, uid);
  if (!cult) return err('no_cult', 'Create your cult first.');
  const day = E.worldDay(now);
  const cost = journeyHours(from, to, cult);
  const plan = spendTravelHours(cult, day, cost);
  if (!plan.ok) return err('daylight', plan.msg, { cost, left: plan.left, budget: plan.budget });
  if (cost > 0) {
    await db.doc(`cults/${uid}`).update({
      travelHoursDay: plan.travelHoursDay,
      travelHoursUsed: plan.travelHoursUsed,
    });
  }
  return { ok: true, ...plan };
}

export async function migrateSavedCash(db) {
  if (!db) return { ok: false };
  const cults = (await db.collection('cults').get()).docs.map(d => d.data());
  let n = 0;
  for (const cult of cults) {
    const mig = migrateCultCash(cult);
    if (!mig.changed) continue;
    await db.doc('cults/' + cult.uid).update({ attrs: mig.cult.attrs, vehicles: mig.cult.vehicles, cashSchema: mig.cult.cashSchema, discoveredGarages: mig.cult.discoveredGarages, garageSchema: mig.cult.garageSchema });
    n++;
  }
  return { ok: true, migrated: n };
}

export async function raiseBobbyHeat(db, uid, amount) {
  const cult = await getCult(db, uid); if (!cult) return err('no_cult', 'Create your cult first.');
  const next = applyHeatGain(cult, amount);
  await db.doc(`cults/${uid}`).update(next);
  return { ok: true, ...next };
}

export async function openHeatInspection(db, uid, now) {
  const cult = await getCult(db, uid); if (!cult) return err('no_cult', 'Create your cult first.');
  const day = E.worldDay(now);
  if (!inspectionDue(cult, day) && heatOf(cult) < 40) return err('quiet', 'The street is quiet. Nobody is at the door.');
  const inspector = pickInspector(cult, day);
  await db.doc(`cults/${uid}`).update({ heatInspectId: inspector.id, heatPending: true });
  return { ok: true, inspector, heat: heatOf(cult) };
}

export async function resolveHeatVisit(db, uid, choice, now) {
  const cult = await getCult(db, uid); if (!cult) return err('no_cult', 'Create your cult first.');
  const day = E.worldDay(now);
  const living = await livingOfHall(db, uid);
  const stats = effectiveLeaderStats(cult, living);
  const words = approachesState(cult, living, day);
  const plan = resolveInspection(cult, choice, {
    day,
    charm: stats.charm || 0,
    menace: stats.menace || 0,
    cash: cult.attrs?.resources || 0,
    approachesLeft: words.left,
  });
  if (!plan.ok) return err(plan.code, plan.msg);
  const patch = {
    bobbyHeat: plan.bobbyHeat,
    heatPending: plan.heatPending,
    heatInspectDay: day,
    heatInspectId: plan.inspector.id,
  };
  if (plan.cashSpent) patch.attrs = { ...cult.attrs, resources: addCash(cult.attrs.resources, -plan.cashSpent) };
  if (plan.approachesSpent) {
    const spent = spendApproaches(cult, living, day, plan.approachesSpent);
    if (!spent.ok) return err('words', spent.msg);
    patch.approachesDay = spent.approachesDay;
    patch.approachesSpent = spent.approachesSpent;
  }
  await db.doc(`cults/${uid}`).update(patch);
  await chronicle(db, uid, now, plan.msg, 'heat');
  return { ok: true, ...plan, cult: { ...cult, ...patch } };
}

export async function drawPubTombola(db, uid, venueId, now) {
  const cult = await getCult(db, uid); if (!cult) return err('no_cult', 'Create your cult first.');
  const venue = venueById(venueId);
  if (!venue) return err('venue', 'That club is not on the sheet.');
  const window = tombolaWindow(now);
  const members = await livingOfHall(db, uid);
  const result = resolveTombolaDraw(cult, { ...venue, window, price: ticketPrice(venue.id, window) }, {
    now,
    ticketNo: (cult.tombolaDraws || 0) + 1,
    members,
  });
  if (!result.ok) return err(result.code, result.msg);
  await db.doc(`cults/${uid}`).update({
    attrs: result.cult.attrs,
    weapons: result.cult.weapons,
    leader: result.cult.leader || cult.leader,
    tombolaDay: result.cult.tombolaDay,
    tombolaDraws: result.cult.tombolaDraws,
  });
  if (result.memberPatch) await db.doc(`members/${result.memberPatch.id}`).update({ allegiance: result.memberPatch.allegiance });
  await chronicle(db, uid, now, `Pub Tombola at ${venue.name}: ${result.msg}`, 'tombola');
  return result;
}

export async function uncoverSeanceSite(db, uid, siteId) {
  const cult = await getCult(db, uid); if (!cult) return err('no_cult', 'Create your cult first.');
  const next = unlockSeanceSite(cult, siteId);
  if (next.changed) await db.doc(`cults/${uid}`).update({ seanceUnlocked: next.cult.seanceUnlocked });
  return { ok: true, unlocked: next.cult.seanceUnlocked, changed: next.changed };
}

export async function catchSeanceSpirit(db, uid, spiritId, now, sitting = {}) {
  const cult = await getCult(db, uid); if (!cult) return err('no_cult', 'Create your cult first.');
  const spirit = spiritById(spiritId);
  if (!spirit) return err('spirit', 'That spirit is not on the board.');
  const living = await livingOfHall(db, uid);
  const alreadyOwned = foundSpiritIds(cult, living).includes(spirit.id);
  const room = canAdmit(cult, living);
  const plan = settleChaseCatch({ spirit, caught: true, hallFull: !room.ok, alreadyOwned });
  let member = null;
  const patch = { foundSpirits: foundSpiritIds(cult, living) };
  if (plan.grant) {
    member = makeSpiritMember(spirit, {
      uid,
      hallId: hallIdOf(cult, uid),
      day: E.worldDay(now),
      now,
      slot: slotForLiving(cult, living) || 'reserve',
      allegiance: recruitAllegiance(cult),
    });
    const ex = await db.doc(`members/${member.id}`).get();
    if (!ex.exists) await db.doc(`members/${member.id}`).set(member);
    patch.foundSpirits = [...new Set([...patch.foundSpirits, spirit.id])];
  }
  if (sitting?.siteId) {
    const held = [...(cult.seanceHeld || []), { siteId: sitting.siteId, memberId: sitting.memberId || null, day: E.worldDay(now), ok: true, chase: 'caught', word: sitting.word || spirit.ouijaName, at: now }];
    patch.seanceHeld = held;
  }
  await db.doc(`cults/${uid}`).update(patch);
  await chronicle(db, uid, now, plan.grant ? `${spirit.name} was caught in the mill passages and took a place in the hall.` : plan.msg, 'seance');
  return { ok: true, caught: true, grant: plan.grant, spirit, member, msg: plan.msg, cult: { ...cult, ...patch } };
}

export async function holdLandmarkSeance(db, uid, siteId, memberId, now, sitting = {}) {
  const cult = await getCult(db, uid); if (!cult) return err('no_cult', 'Create your cult first.');
  const site = seanceSiteById(siteId);
  const members = await livingOfHall(db, uid);
  const member = members.find(m => m.id === memberId) || (memberId === 'leader' ? { id: 'leader', name: cult.leader?.name || 'The leader', stats: effectiveLeaderStats(cult, members), allegiance: 10 } : null);
  const day = E.worldDay(now);
  const plan = resolveSeance(cult, site, member, { day, now, ...sitting });
  if (!plan.ok) return err(plan.code, plan.msg);
  const patch = { seanceHeld: plan.cult.seanceHeld };
  if (plan.partial) {
    // Safe GOODBYE: record the sitting, leave Heat and Allegiance alone.
  } else if (!plan.success) {
    patch.bobbyHeat = plan.bobbyHeat;
    patch.heatPending = plan.heatPending;
    if (plan.rattled?.id && plan.rattled.id !== 'leader') {
      await db.doc(`members/${plan.rattled.id}`).update({ allegiance: plan.rattled.allegiance });
    }
  } else if (plan.reward?.kind === 'blessing') {
    patch.leader = {
      ...cult.leader,
      stats: {
        ...(cult.leader?.stats || {}),
        occult: Math.min(40, (cult.leader?.stats?.occult || 0) + (plan.reward.occult || 0)),
        devotion: Math.min(40, (cult.leader?.stats?.devotion || 0) + (plan.reward.devotion || 0)),
      },
    };
  } else if (plan.reward?.kind === 'gear' && plan.reward.gearId) {
    const weapons = ownedWeaponIds(cult);
    if (!weapons.includes(plan.reward.gearId)) patch.weapons = [...weapons, plan.reward.gearId];
  } else if (plan.reward?.kind === 'lead') {
    patch.parishHints = [...(cult.parishHints || []), { text: `${site.name} named a hidden spawn. A Mythic lead sits on the papers.`, at: now }].slice(-8);
  }
  await db.doc(`cults/${uid}`).update(patch);
  await chronicle(db, uid, now, plan.msg, 'seance');
  return { ...plan, cult: { ...cult, ...patch } };
}

export { occupancy, canAdmit, DEPARTMENTS, faithById, isCampaignSave, seanceUnlocked };
