// Game services: every rule that touches shared state goes through here.
// Works with the platform db or the in-memory stand-in (same surface).
import { CONFIG, ARCHETYPES } from './config.js';
import * as E from './engine.js';
import { assignPortraitAsync } from './portraits.js';
import { planRivalSync, applyContest, applyFortify } from './rivals.js';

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
    return err('busy', 'Another hall has a hand on this. Give it a moment.');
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
export async function membersOf(db, uid) { const q = await db.collection('members').where('owner', '==', uid).get(); return q.docs.map(d => d.data()); }

export function usedPortraitIds(members) {
  const ids = [];
  for (const m of members || []) {
    const id = typeof m?.portrait === 'string' ? m.portrait : m?.portrait?.id;
    if (id) ids.push(id);
  }
  return ids;
}
async function maybeRemotePortrait(m, used) {
  if (CONFIG.portraitProvider?.id !== 'remote') return m;
  try {
    const alt = await assignPortraitAsync({ tier: m.rarity, seed: m.seed, usedIds: used, config: CONFIG.portraitProvider, gender: m.gender });
    if (alt?.path && (alt.gender === 'm' || alt.gender === 'f' || alt.gender === 'any')) {
      return E.rematchMemberName({ ...m, portrait: alt.id, portraitPath: alt.path, portraitProvider: alt.provider, gender: alt.gender }, alt.gender);
    }
    // A remote plate with no gender tag keeps the local gendered face, so the name still fits.
  } catch { /* keep the local plate */ }
  return m;
}

// ---------- onboarding ----------
export async function createCult(db, uid, draft, now) {
  if (await getCult(db, uid)) return err('exists', 'You already keep a hall.');
  const name = String(draft.name || '').trim().slice(0, 40), leaderName = String(draft.leaderName || '').trim().slice(0, 40);
  if (name.length < 3 || leaderName.length < 2) return err('invalid', 'The hall and the person keeping it both need a name.');
  const attempt = Math.min(Math.max(0, draft.attempt | 0), CONFIG.starterRerolls);
  const arch = ARCHETYPES.find(a => a.id === draft.archetype) || ARCHETYPES[0];
  const rolls = E.rollLeader(uid, attempt, arch); // server-style recompute: client-sent numbers are ignored
  const day = E.worldDay(now);
  const leaderTier = E.leaderTierFor(arch.id);
  const leaderGender = E.genderOfName(leaderName);
  const leaderPlate = E.portraitForSeed('leader:' + uid, leaderTier, [], leaderGender);
  const cult = {
    uid, name, leader: { name: leaderName, archetype: arch.id, rarity: leaderTier, gender: leaderPlate.gender || leaderGender, portrait: leaderPlate.id, portraitPath: leaderPlate.path, portraitProvider: leaderPlate.provider },
    sigil: (draft.sigil | 0) % 8, color: /^#[0-9a-f]{6}$/i.test(draft.color) ? draft.color : '#d8b46a',
    bio: String(draft.bio || '').slice(0, 200), lore: String(draft.lore || '').slice(0, 200),
    hq: String(draft.hq || ''), doctrines: [draft.doctrine || 'knowledge'],
    attrs: { faith: rolls.faith.total, resources: rolls.resources.total, mystery: rolls.mystery.total, recruitment: rolls.recruitment.total, chaos: 0, doubt: 0 },
    rolls: Object.fromEntries(Object.entries(rolls).map(([k, v]) => [k, { dice: v.dice, total: v.total, expr: v.expr }])), rollAttempt: attempt,
    xp: 0, reputation: 0, rating: 1000, wins: 0, losses: 0, draws: 0, discoveries: 0,
    rooms: {}, foundedAt: now, foundedDay: day, lastActionDay: null, lastSeenDay: day,
    challengesOff: false, blocked: [], presets: {}, world: 'yorkshire-1970s', rulesVersion: CONFIG.rulesVersion,
  };
  await db.doc(`cults/${uid}`).set(cult);
  const n = rolls.followers.total;
  const used = leaderPlate.id ? [leaderPlate.id] : [];
  for (let i = 0; i < n; i++) {
    let m = E.genMember(`starter:${uid}:${i}`, { rarity: i === 0 ? 'uncommon' : 'common', day, usedPortraits: used, origin: { kind: 'founding', at: now } });
    m = await maybeRemotePortrait(m, used);
    if (m.portrait) used.push(m.portrait);
    await db.doc(`members/${m.id}`).set({ ...m, owner: uid, originalOwner: uid, acquiredAt: now, status: 'active', slot: i < CONFIG.rosterBase ? 'active' : 'reserve', protected: i < CONFIG.protectedStarters, allegiance: 7, xp: 0, rank: 0, lock: null, history: [{ owner: uid, at: now, how: 'founding' }] });
  }
  await chronicle(db, uid, now, `${leaderName} put ${name} on the books with ${n} souls who had nowhere better to be.`, 'founding');
  return { ok: true, cult, followers: n };
}

// ---------- capacity ----------
export function slotFor(cult, living) {
  const cap = E.capacity(cult);
  const active = living.filter(m => m.slot === 'active').length, reserve = living.filter(m => m.slot === 'reserve').length;
  return active < cap.active ? 'active' : reserve < cap.reserve ? 'reserve' : 'pending';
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
    if (holder?.ai) return err('held', `${holder.name} has a coat on this pavement. Contest it, or nick the tin off them.`);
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
  const living = (await membersOf(db, uid)).filter(m => m.status !== 'deceased');
  const mid = stranger.id;
  const ex = await db.doc(`members/${mid}`).get();
  if (ex.exists) return ex.data().owner === uid ? { ok: true, repeat: true, member: ex.data() } : err('taken', 'Another hall got there first.');
  const allegiance = 6 + (extra.crit ? CONFIG.encounter.critAllegianceBonus : 0);
  const member = { ...stranger, owner: uid, originalOwner: uid, acquiredAt: now, status: 'active', slot: slotFor(cult, living), protected: false, allegiance, xp: extra.crit ? 4 : 0, rank: 0, lock: null, history: [{ owner: uid, at: now, how: extra.crit ? 'talked in on a double-six' : 'discovered' }] };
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
  for (const k of ['resources', 'mystery', 'faith']) if (fx[k]) attrs[k] = E.clamp((attrs[k] || 0) + fx[k], 0, 100);
  const xp = 6 + (cult.doctrines.includes('veil') ? 5 : 0) + E.rarityIndex(stranger.rarity) * 2 + (fx.xp || 0) + (extra.crit ? CONFIG.encounter.critXp : 0);
  const patch = { discoveries: (cult.discoveries || 0) + 1, xp: (cult.xp || 0) + xp };
  if (fx.resources || fx.mystery || fx.faith) patch.attrs = attrs;
  await db.doc(`cults/${uid}`).update(patch);
  await tref.set({
    anchorId: anchor.id, holder: uid,
    since: prevTurf?.holder === uid ? prevTurf.since : now,
    defenderIds: prevTurf?.holder === uid && prevTurf.defenderIds?.length ? prevTurf.defenderIds : [],
    name: anchor.name, near: anchor.near,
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
  const cult = await getCult(db, uid); if (!cult) return err('no_cult', 'Put a hall on the books first.');
  const held = await rivalHoldError(db, uid, anchor.id); if (held) return held;
  const aref = db.doc(`anomalies/${anchor.id}`);
  return withLease(aref, uid, async () => {
    const s = await aref.get();
    const prev = s.exists ? s.data() : null;
    const st = E.anomalyState(anchor.id, prev, now);
    if (!st.ready) {
      if (prev?.lastClaimBy === uid && prev.lastMember) { const m = await db.doc(`members/${prev.lastMember}`).get(); if (m.exists && m.data().owner === uid) return { ok: true, repeat: true, member: m.data() }; }
      if (prev?.encounter?.uid === uid && prev.encounter.status === 'lost') return err('cooldown', `They have gone. The pavement will not put another soul out for ${CONFIG.encounter.failCooldownHours} hours.`, { readyAt: st.readySince });
      return err('cooldown', prev?.lastClaimBy && prev.lastClaimBy !== uid ? 'Another hall got there first. It will go quiet, then it will not.' : 'This spot is quiet. It will stir again.', { readyAt: st.readySince });
    }
    const mid = E.encounterMemberId(anchor.id, st.cycle);
    const ex = await db.doc(`members/${mid}`).get();
    if (ex.exists) return ex.data().owner === uid ? { ok: true, repeat: true, member: ex.data() } : err('taken', 'Another hall got there first.');
    const rivalPitch = Object.values(prev?.pitches || {}).find(p => p.uid !== uid && p.cycle === st.cycle && p.status === 'near');
    if (rivalPitch || (prev?.encounter && prev.encounter.cycle === st.cycle && prev.encounter.uid !== uid && prev.encounter.status === 'near')) {
      return err('busy', 'Someone else already has them in conversation. Give the pavement a minute.');
    }
    if (encounterOpenFor(prev, uid, st.cycle)) {
      const enc = pitchOf(prev, uid);
      return { ok: true, encounter: enc, stranger: enc.stranger, cult, resumed: true };
    }
    const day = E.worldDay(now);
    const living = (await membersOf(db, uid)).filter(m => m.status !== 'deceased');
    const used = usedPortraitIds(living);
    let hap = null;
    if (Array.isArray(anchorIds) && anchorIds.length) hap = E.activeHappenings(anchorIds, now).find(h => h.anchorId === anchor.id) || null;
    const rarity = E.applyHappeningRarity(st.tier.id, hap);
    let stranger = E.genMember(E.encounterSeed(anchor.id, st.cycle), {
      id: mid, rarity, day, usedPortraits: used,
      origin: { kind: 'anomaly', anchor: anchor.id, portal: anchor.name, settlement: anchor.settlement, cycle: st.cycle, at: now, happening: happeningSnap(hap) },
    });
    stranger = await maybeRemotePortrait(stranger, used);
    const encounter = {
      uid, cycle: st.cycle, status: 'open', openedAt: now, stranger, hap: happeningSnap(hap),
      attempts: [], sweetenerSpent: false, rerollUsed: false,
    };
    await aref.set({ ...withPitch(prev, uid, encounter), cycle: st.cycle, readySince: prev?.readySince ?? st.readySince });
    return { ok: true, encounter, stranger, cult, happening: hap, clue: E.temperamentClue(stranger) };
  });
}

async function loadPitch(db, uid, anchor, now) {
  const cult = await getCult(db, uid); if (!cult) return err('no_cult', 'Put a hall on the books first.');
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
    return err('cooldown', 'This spot is quiet. It will stir again.', { readyAt: st.readySince, encounter: enc });
  }
  return { ok: true, cult, prev, st, encounter: enc };
}

async function applyPitchRoll(db, uid, anchor, cult, prev, enc, { approach, recruiterId, sweetener, reroll }, now) {
  const day = E.worldDay(now);
  const living = (await membersOf(db, uid)).filter(m => m.status !== 'deceased');
  const pool = E.eligibleRecruiters(living, day);
  const recruiter = pool.find(m => m.id === recruiterId) || E.bestRecruiter(living, approach, day);
  if (!recruiter) return err('nobody', 'Nobody among the followers can make the pitch. Fetch someone out of the passage first.');
  if (!E.APPROACHES.some(a => a.id === approach)) return err('invalid', 'Pick a way of asking.');
  const wantSweet = !!sweetener && !reroll;
  if (wantSweet && (cult.attrs.resources || 0) < CONFIG.encounter.sweetenerCost) return err('tin', 'The tin is too light to sweeten it.');
  if (reroll && (cult.attrs.resources || 0) < CONFIG.encounter.rerollCost) return err('tin', 'The tin is too light to push your luck.');
  const attempt = (enc.attempts || []).length;
  const diceRoll = E.rollEncounterDice(E.encounterRollSeed(anchor.id, enc.cycle, uid, attempt));
  const odds = E.encounterOdds({ recruiter, cult, stranger: enc.stranger, approach, sweetener: wantSweet || (reroll && enc.sweetenerSpent) });
  const resolved = E.resolveEncounterRoll({ dice: diceRoll.dice, mods: odds.mods, dc: odds.dc });
  const spend = (wantSweet ? CONFIG.encounter.sweetenerCost : 0) + (reroll ? CONFIG.encounter.rerollCost : 0);
  if (spend) {
    cult = { ...cult, attrs: { ...cult.attrs, resources: (cult.attrs.resources || 0) - spend } };
    await db.doc(`cults/${uid}`).update({ attrs: cult.attrs });
  }
  const attemptRow = { at: now, approach, recruiterId: recruiter.id, recruiterName: recruiter.name, sweetener: wantSweet, reroll: !!reroll, dice: resolved.dice, sum: resolved.sum, mods: odds.mods, dc: odds.dc, total: resolved.total, outcome: resolved.outcome, missBy: resolved.missBy };
  const next = {
    ...enc, approach, recruiterId: recruiter.id, sweetenerSpent: enc.sweetenerSpent || wantSweet,
    rerollUsed: enc.rerollUsed || !!reroll, attempts: [...(enc.attempts || []), attemptRow], last: attemptRow,
  };
  const hap = hapFromSnap(enc.hap);
  const place = anchor.name || anchor.near;
  const tier = E.tierById(enc.stranger.rarity);
  if (resolved.success) {
    next.status = 'won';
    await db.doc(`anomalies/${anchor.id}`).set(withPitch(prev, uid, next));
    const admitted = await admitAnomalyMember(db, uid, cult, anchor, enc.stranger, hap, now, { crit: resolved.outcome === 'crit', encounter: next });
    if (!admitted.ok) return admitted;
    const odd = hap ? ` ${E.happeningText(hap, place)} ${admitted.member.name} was stood in the middle of it.` : '';
    const crit = resolved.outcome === 'crit' ? ' The bones came up a pair of sixes. Even the drizzle looked impressed.' : '';
    await chronicle(db, uid, now, `At ${anchor.name}${anchor.town ? ', ' + anchor.town : ''}, ${recruiter.name} ${approachByVerb(approach)} ${enc.stranger.name}. ${tier.name} ${enc.stranger.role}, they came and stood with us.${crit}${odd}${admitted.member.slot === 'pending' ? ' The spare beds are full, so they wait in the passage. Nobody is turned away.' : ''}`, resolved.outcome === 'crit' ? 'crit' : 'discovery');
    return { ok: true, success: true, outcome: resolved.outcome, roll: resolved, odds, recruiter, encounter: next, member: admitted.member, tier, happening: hap, spent: spend };
  }
  if (resolved.nearMiss && !next.rerollUsed) {
    next.status = 'near';
    await db.doc(`anomalies/${anchor.id}`).set({ ...withPitch(prev, uid, next), cycle: enc.cycle, readySince: prev?.readySince });
    return { ok: true, success: false, nearMiss: true, outcome: 'near', roll: resolved, odds, recruiter, encounter: next, spent: spend, canReroll: (cult.attrs.resources || 0) >= CONFIG.encounter.rerollCost };
  }
  next.status = 'lost';
  const flop = resolved.outcome === 'flop';
  const line = flop
    ? `At ${anchor.name}, the bones showed two ones. ${enc.stranger.name} was already halfway to the next lamp. ${recruiter.name} was left holding the weather. Chaos in the hall, and a story nobody asked for.`
    : `At ${anchor.name}, ${enc.stranger.name} heard ${recruiter.name} out and then remembered an appointment with the rain. The step will sulk for ${CONFIG.encounter.failCooldownHours} hours.`;
  const settled = await settleFailedPitch(db, uid, cult, anchor, withPitch(prev, uid, next), enc.cycle, now, line, { flop, last: attemptRow, status: 'lost' });
  return { ok: true, success: false, nearMiss: false, outcome: resolved.outcome, roll: resolved, odds, recruiter, encounter: next, spent: spend, cooldown: settled };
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
    if (enc.status !== 'open') return err('spent', 'That conversation is already in the book. You do not get the bones twice.');
    if ((enc.attempts || []).length) return err('spent', 'The bones have already spoken. Closing the door does not unsay it.');
    return applyPitchRoll(db, uid, anchor, loaded.cult, loaded.prev, enc, { approach: opts.approach, recruiterId: opts.recruiterId, sweetener: opts.sweetener, reroll: false }, now);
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
    return applyPitchRoll(db, uid, anchor, loaded.cult, loaded.prev, enc, { approach: opts.approach || enc.approach, recruiterId: opts.recruiterId || enc.recruiterId, sweetener: false, reroll: true }, now);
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
      ? `At ${anchor.name}, you let ${enc.stranger.name} keep their evening. They slipped off into the drizzle. The step will sulk for ${CONFIG.encounter.failCooldownHours} hours.`
      : `At ${anchor.name}, you left ${enc.stranger.name} to the weather. Some conversations are better not started. The step will sulk for ${CONFIG.encounter.failCooldownHours} hours.`;
    const next = { ...enc, status: 'lost' };
    const settled = await settleFailedPitch(db, uid, loaded.cult, anchor, withPitch(loaded.prev, uid, next), enc.cycle, now, line, { last: enc.last || null, status: 'lost' });
    return { ok: true, walked: true, stranger: enc.stranger, cooldown: settled };
  });
}

// Kept so older callers fail loudly rather than auto-recruiting.
export async function claimAnomaly(db, uid, anchor, pos, now, anchorIds = null) {
  const opened = await openEncounter(db, uid, anchor, pos, now, anchorIds);
  if (!opened.ok || opened.repeat) return opened;
  return err('encounter', 'They are waiting on the pavement. Hear them out before anyone joins the followers.', { encounter: opened.encounter, stranger: opened.stranger });
}

// ---------- daily simulation ----------
export async function dailyAction(db, uid, kind, opts, now) {
  const cref = db.doc(`cults/${uid}`);
  return withLease(cref, uid, async () => {
    const cult = await getCult(db, uid);
    const day = E.worldDay(now);
    if (!cult) return err('no_cult', 'No hall on the books.');
    if (cult.lastActionDay === day) return err('used', 'The day\'s one real errand is spent. Another comes at midnight.');
    let member = null;
    const livingNow = (await membersOf(db, uid)).filter(m => m.status !== 'deceased');
    if (opts?.memberId) { member = livingNow.find(m => m.id === opts.memberId) || null; if (!member) { const s = await db.doc(`members/${opts.memberId}`).get(); member = s.exists ? s.data() : null; } if (!member || member.owner !== uid) return err('invalid', 'They are not among your followers.'); }
    const res = E.dailyAction(kind, cult, day, { ...opts, member, members: livingNow });
    if (res.error) return err('invalid', res.error);
    const patch = { attrs: res.attrs, xp: (cult.xp || 0) + res.xp, lastActionDay: day };
    if (res.upgrade) patch.rooms = { ...(cult.rooms || {}), [res.upgrade]: ((cult.rooms || {})[res.upgrade] || 0) + 1 };
    let recruited = null;
    if (res.recruit) {
      const living = livingNow;
      const used = usedPortraitIds(living);
      let m = E.genMember(res.recruit.seed, { rarity: res.recruit.rarity, day, usedPortraits: used, origin: { kind: kind === 'event' ? 'event' : 'notice in the window', at: now } });
      m = await maybeRemotePortrait(m, used);
      recruited = { ...m, owner: uid, originalOwner: uid, acquiredAt: now, status: 'active', slot: slotFor(cult, living), protected: false, allegiance: 6, xp: 0, rank: 0, lock: null, history: [{ owner: uid, at: now, how: 'recruited' }] };
      const ex = await db.doc(`members/${m.id}`).get();
      if (!ex.exists) await db.doc(`members/${m.id}`).set(recruited);
    }
    if (res.train) {
      const st = E.memberStats(member);
      st[res.train.stat] = Math.min(E.statCapFor(member.rarity), (st[res.train.stat] || 0) + 1);
      await db.doc(`members/${member.id}`).update({ stats: st, xp: (member.xp || 0) + res.train.xpGain, rank: Math.floor(((member.xp || 0) + res.train.xpGain) / 30) });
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

// ---------- ageing, deaths, welcome-back (idempotent) ----------
export async function lifeTick(db, uid, now) {
  const cult = await getCult(db, uid); if (!cult) return null;
  const day = E.worldDay(now); const out = { died: [], away: 0 };
  for (const m of await membersOf(db, uid)) {
    if (m.status === 'deceased') continue;
    if (E.lifeState(m, day).dead && !m.lock) {
      await db.doc(`members/${m.id}`).update({ status: 'deceased', diedDay: m.bornDay + m.lifespan });
      out.died.push(m); await chronicle(db, uid, now, `${m.name} has been struck from the followers after ${m.lifespan} days. The coat peg stays up for a week.`, 'death');
    }
  }
  if (cult.lastSeenDay != null && cult.lastSeenDay < day) {
    out.away = day - cult.lastSeenDay;
    const patch = { lastSeenDay: day };
    if (out.away > CONFIG.graceDaysWelcomeBack) patch.attrs = { ...cult.attrs, doubt: Math.min(100, (cult.attrs.doubt || 0) + 2) };
    await db.doc(`cults/${uid}`).update(patch);
  }
  return out;
}

// ---------- multiplayer ----------
export const eligibleForHand = (m, uid, day) => m.owner === uid && m.status !== 'deceased' && !E.lifeState(m, day).dead && !m.lock && m.slot !== 'pending';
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
  if (uid === toUid) return err('invalid', 'You cannot call on your own hall.');
  const me = await getCult(db, uid), them = await getCult(db, toUid);
  if (!me || !them) return err('invalid', 'That hall is not on the books.');
  if (them.challengesOff) return err('off', `${them.name} is not taking callers.`);
  if ((me.blocked || []).includes(toUid) || (them.blocked || []).includes(uid)) return err('blocked', 'These two halls have nothing to do with each other.');
  const day = E.worldDay(now);
  if (ranked) {
    if (!them.npc && now - them.foundedAt < 2 * E.DAY) return err('grace', `${them.name} has only just put the kettle on. Ranked stakes wait 48 hours.`);
    const mine = (await db.collection('challenges').where('from', '==', uid).get()).docs.map(d => d.data());
    if (mine.filter(c => c.ranked && E.worldDay(c.createdAt) === day && !['declined', 'cancelled'].includes(c.status)).length >= CONFIG.rankedPerDay) return err('limit', `Only ${CONFIG.rankedPerDay} ranked contest a day, for now.`);
    const pair = [...mine, ...(await db.collection('challenges').where('from', '==', toUid).get()).docs.map(d => d.data())].filter(c => c.ranked && [c.from, c.to].includes(toUid) && [c.from, c.to].includes(uid) && c.status === 'resolved' && now - c.resolvedAt < CONFIG.pairCooldownHours * 3600e3);
    if (pair.length) return err('cooldown', 'You contested this hall less than a day ago.');
  }
  stake = ranked ? Math.max(1, Math.min(CONFIG.maxStake, stake | 0)) : 0;
  const cid = 'c' + now.toString(36) + E.hash(uid + toUid + now + Math.random()).toString(36).slice(0, 6);
  const lk = await lockHand(db, hand, uid, cid, day); if (!lk.ok) return lk;
  await db.doc(`challenges/${cid}`).set({ id: cid, from: uid, to: toUid, ranked, stake, status: 'pending', createdAt: now, expiresAt: now + CONFIG.challengeExpiryHours * 3600e3, handFrom: hand, snapFrom: lk.cards.map(snapCard), handTo: [], snapTo: [], rules: CONFIG.rulesVersion, resolver: E.DemoResolver.id, seen: { [uid]: true } });
  await chronicle(db, uid, now, `${me.name} called on ${them.name}${ranked ? ` (ranked, up to ${stake} souls who might change halls)` : ' (practice, nothing taken)'}.`, 'challenge');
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
        const wl = (await membersOf(db, winner)).filter(m => m.status !== 'deceased');
        const cap = E.capacity(wc); const free = Math.max(0, cap.active + cap.reserve - wl.filter(m => m.slot !== 'pending').length);
        tr = E.chooseTransfers({ tier: out.tier, stake: c.stake, loserMembers: await membersOf(db, loser), loserId: loser, winnerFree: free, day, seed: cid });
      }
      await ref.update({ status: 'resolving', result: { ...out, winner, loser, transfers: tr.picked, pending: tr.pending, transferWanted: tr.want, limits: tr.reasons, at: now } });
      c = (await ref.get()).data();
    }
    const R = c.result;
    for (const id of R.transfers) {
      const s = await db.doc(`members/${id}`).get(); if (!s.exists) continue; const m = s.data();
      if (m.owner === R.loser && m.status !== 'deceased') {
        await db.doc(`members/${id}`).update({ owner: R.winner, lock: null, allegiance: CONFIG.transferLoyalty, slot: R.pending.includes(id) ? 'pending' : 'reserve', acquiredAt: now, history: [...(m.history || []), { owner: R.winner, from: R.loser, at: now, how: 'changed allegiance', match: cid }] });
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
    const line = `${A.name} ${R.A.total} – ${R.B.total} ${B.name}: ${wn ? `${wn} had it (${R.tier}, margin ${Math.round(R.margin * 100)}%)` : 'neither hall would budge'}.${R.transfers.length ? ` ${R.transfers.length} ${R.transfers.length > 1 ? 'souls' : 'soul'} changed halls.` : ''}`;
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
  const plate = E.portraitForSeed('npc-leader:' + uid, 'rare', [], E.genderOfName(leaders[n % 4]));
  await db.doc(`cults/${uid}`).set({ uid, npc: true, name: names[n % 4] + ' (test rival)', leader: { name: leaders[n % 4], archetype: 'mystic', rarity: 'rare', gender: plate.gender || E.genderOfName(leaders[n % 4]), portrait: plate.id, portraitPath: plate.path, portraitProvider: plate.provider }, sigil: (n + 3) % 8, color: ['#8fb0a0', '#c96b5a', '#b3a2d8', '#d6c27a'][n % 4], bio: 'A hall that answers its own door. It accepts a contest without being asked twice. Marked (test rival) so nobody confuses it for a neighbour.', hq: hqs[n % 4], doctrines: ['unity'], attrs: { faith: 10, resources: 8, mystery: 10, recruitment: 7, chaos: 0, doubt: 0 }, xp: 40, reputation: 0, rating: 1000, wins: 0, losses: 0, draws: 0, discoveries: 0, rooms: {}, foundedAt: now, foundedDay: day, lastActionDay: day, lastSeenDay: day, challengesOff: false, blocked: [], presets: {} });
  const used = [];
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
      if ((cult.attrs?.resources ?? null) !== (prev.attrs?.resources ?? null)) patch.attrs = { resources: cult.attrs?.resources ?? 0 };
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
    const happenings = E.activeHappenings((anchors || []).map(a => a.id), now);
    const plan = planRivalSync(before, { anchors: anchors || [], happenings, now, playerUid });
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
    const before = await loadRivalWorld(db);
    const res = applyContest(before, { playerUid, anchor, intent, handIds, now });
    if (!res.ok) return res;
    await persistRivalWorld(db, before, res.world, now, playerUid);
    await chronicle(db, playerUid, now, res.text, 'contest');
    const { world, ...out } = res;
    return out;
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
