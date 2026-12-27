// AI rival halls. Pure and deterministic: the same clock and the same book
// produce the same pavements, on a phone that has been in a pocket for hours.
// Offline time is capped. A rival may take one pavement and talk one waverer
// off the followers. They do not get to empty the hall.
import { CONFIG, STAT_KEYS } from './config.js';
import { RIVAL_CULTS, SIGNATURES, genderOfName } from './flavour.js';
import * as E from './engine.js';
import { collectUsedPortraitIds } from './portraits.js';
import { CASH_SCHEMA, addCash, formatCash, vehicleBonuses } from './vehicles.js';
import { gearContestBonus, gearDefenceBonus, heatChronicle, weaponHeat } from './weapons.js';
import { cooledHeat, propertyHeatResist } from './properties.js';
import { contestPartyCap, partyFits, resolveGetaway } from './crew.js';
import { rivalPressure, townControl, TOWN_SEATS } from './turf.js';
import { livingCap } from './halls.js';

export { RIVAL_CULTS };

export const TURF_INTENTS = {
  flip: {
    id: 'flip',
    label: 'Take this spot',
    hint: 'Uses Menace and Devotion. Win to take this spot from the rival cult.',
    rules: 'Mostly Menace (50%) & Devotion (25%) vs their defenders\' home-turf edge. Win to flip the spot (decisive win also nicks up to £50). Winning adds Heat; losing to an aggressive rival risks £25 if you don\'t slip away. Followers change cults only after a staked Siege the Altar.',
    weights: { devotion: 0.25, charm: 0.1, menace: 0.5, occult: 0.15 },
  },
  nick: {
    id: 'nick',
    label: 'Nick cash',
    hint: 'Uses Charm, with some Menace. The rival keeps the spot, but you take Cash.',
    rules: 'Mostly Charm (45%) & Menace (25%). They keep the spot; win to take £50 (narrow), £75 (solid), or £100 (decisive). Same Heat/getaway rules.',
    weights: { devotion: 0.15, charm: 0.45, menace: 0.25, occult: 0.15 },
  },
  hex: {
    id: 'hex',
    label: 'Hex the spot',
    hint: 'Uses Occult and Devotion. Win to hex this spot, weaken their defence, and take Mystery and XP.',
    rules: 'Mostly Occult (50%), Devotion (25%), Charm (15%) & Menace (10%). Win to hex this spot for the next 2 rival turns (3 hours): their defence here drops by about 20% and any fortification is stripped. You also take Mystery (+2 to +4) and XP (+10 to +15) by how wide the win is.',
    weights: { devotion: 0.25, charm: 0.15, menace: 0.1, occult: 0.5 },
  },
};

export const FORTIFY_RULES = 'Costs £25 Cash. Raises defenders\' home-turf multiplier from 1.12× to 1.28× for 90 minutes. One spot at a time. Rivals don\'t know it\'s fortified — they always raid your closest border spot.';

export function tickIndex(now) { return Math.floor(now / CONFIG.rivals.tickMs); }

export function hostilityLabel(n) {
  const v = n || 0;
  if (v < 26) return 'cordial, for them';
  if (v < 46) return 'wary';
  if (v < 66) return 'sour';
  return 'nasty';
}

function clone(w) {
  return {
    cults: structuredClone(w?.cults || {}),
    members: structuredClone(w?.members || []),
    turf: structuredClone(w?.turf || []),
    anomalies: structuredClone(w?.anomalies || {}),
    lastTick: w?.lastTick ?? null,
    notices: structuredClone(w?.notices || []),
    digest: structuredClone(w?.digest || []),
    digestTick: w?.digestTick || 0,
    truncated: !!w?.truncated,
  };
}

function heldSet(turf) { return new Set((turf || []).map(t => t.anchorId)); }

// Early on, a rival may sit only a little ahead of the player's own spots.
// Once the player has a handful of visits or holds, the ordinary holdCap applies.
export function rivalHoldCeiling(world, playerUid) {
  const cap = CONFIG.rivals.holdCap;
  const player = playerUid && world?.cults?.[playerUid];
  if (!player || player.ai) return cap;
  const held = (world.turf || []).filter(t => t.holder === playerUid).length;
  const visits = player.discoveries || 0;
  const progress = Math.max(held, visits);
  if (progress >= (CONFIG.rivals.earlyUntil || 6)) return cap;
  const lead = CONFIG.rivals.earlyLead ?? 1;
  return Math.min(cap, Math.max(CONFIG.rivals.startHolds, progress + lead));
}

function expandReady(world, cult, ctx) {
  if (!cult) return false;
  const ceiling = Math.min(CONFIG.rivals.holdCap, rivalHoldCeiling(world, ctx.playerUid));
  if ((cult.anchorsHeld || 0) >= ceiling) return false;
  const every = CONFIG.rivals.expandEveryTicks || 1;
  if (Number.isFinite(cult.lastExpandTick) && ctx.step - cult.lastExpandTick < every) return false;
  return true;
}

function holderOf(turf, anchorId) {
  return turf.find(t => t.anchorId === anchorId)?.holder || null;
}

function livingOf(members, uid) {
  return members.filter(m => m.owner === uid && m.status !== 'deceased');
}

export function rosterPower(members) {
  return (members || []).reduce((n, m) => n + (E.power(m) || 0), 0);
}

function refreshCounts(world) {
  for (const c of Object.values(world.cults)) {
    const living = livingOf(world.members, c.uid);
    c.roll = living.length;
    c.anchorsHeld = world.turf.filter(t => t.holder === c.uid).length;
    c.power = rosterPower(living);
  }
}

function dressRivalCopy(world) {
  for (const def of RIVAL_CULTS) {
    const cult = world.cults[def.id];
    if (!cult) continue;
    if (def.motto) cult.motto = def.motto;
    if (def.bio && !cult.bio) cult.bio = def.bio;
  }
}

function pickAnchors(settlement, anchors, taken, n, salt) {
  const pool = anchors.filter(a => a.settlement === settlement && !taken.has(a.id));
  pool.sort((a, b) => (E.hash(salt + ':' + a.id) - E.hash(salt + ':' + b.id)) || (a.id < b.id ? -1 : 1));
  if (pool.length >= n) return pool.slice(0, n);
  const origin = pool[0] || anchors.find(a => a.settlement === settlement) || null;
  const rest = anchors.filter(a => !taken.has(a.id) && !pool.some(p => p.id === a.id));
  rest.sort((a, b) => {
    if (origin) return E.dist(origin, a) - E.dist(origin, b);
    return (E.hash(salt + ':' + a.id) - E.hash(salt + ':' + b.id)) || (a.id < b.id ? -1 : 1);
  });
  return pool.concat(rest).slice(0, n);
}

function decorateMember(m, uid, now, how) {
  return {
    ...m,
    owner: uid,
    originalOwner: uid,
    acquiredAt: now,
    status: 'active',
    slot: 'active',
    protected: !!m.protected,
    allegiance: m.allegiance ?? 7,
    xp: m.xp || 0,
    rank: m.rank || 0,
    lock: null,
    history: m.history || [{ owner: uid, at: now, how }],
  };
}

function applySignature(m, name) {
  const sig = SIGNATURES[name];
  m.name = name;
  m.gender = genderOfName(name);
  if (!sig) return m;
  m.quirk = sig.quirk;
  m.quote = sig.quote;
  if (sig.past) m.backstory = sig.past.replaceAll('{name}', name);
  return m;
}

function worldPortraitIds(world, extra = []) {
  return collectUsedPortraitIds({
    members: world?.members || [],
    cults: world?.cults || {},
    anomalies: world?.anomalies || {},
    extra,
  });
}

function makeRivalCult(def, now, used = []) {
  const day = E.worldDay(now);
  const plate = E.portraitForSeed('rival-leader:' + def.id, def.leaderTier, used, genderOfName(def.leaderName));
  return {
    cult: {
      uid: def.id, ai: true, npc: false,
      rivalId: def.id, personality: def.personality,
      name: def.name,
      leader: {
        name: def.leaderName, archetype: def.personality, rarity: def.leaderTier, role: def.leaderRole,
        gender: plate.gender || genderOfName(def.leaderName),
        portrait: plate.id, portraitPath: plate.path, portraitProvider: plate.provider,
      },
      sigil: def.sigil, color: def.color, sigilBg: def.color,
      bio: def.bio, motto: def.motto || '', lore: '',
      hq: def.hq, doctrines: [def.doctrine],
      attrs: {
        faith: def.faith, resources: def.resources, mystery: def.mystery,
        recruitment: def.recruitment, chaos: def.chaos, doubt: 1,
      },
      xp: 80, reputation: def.notoriety, rating: 1000,
      wins: 0, losses: 0, draws: 0, discoveries: def.startHolds || 0,
      rooms: {}, foundedAt: now, foundedDay: day, lastActionDay: day, lastSeenDay: day,
      challengesOff: false, blocked: [], presets: {},
      world: 'yorkshire-1970s', rulesVersion: CONFIG.rulesVersion,
      vehicles: [], weapons: [], cashSchema: CASH_SCHEMA,
      hostility: def.hostility, notoriety: def.notoriety,
      recent: [{ t: now, text: `${def.leaderName} founded ${def.name} at ${def.town}.` }],
      weights: def.weights,
      roll: 0, anchorsHeld: 0,
    },
    plate,
    day,
  };
}

const RARITY_RING = ['common', 'common', 'common', 'uncommon', 'uncommon', 'rare', 'common', 'uncommon', 'rare', 'epic'];

function dropUnknownTurf(world, anchors) {
  const ids = new Set((anchors || []).map(a => a.id));
  world.turf = (world.turf || []).filter(t => ids.has(t.anchorId));
}

function reseedEmptyTurf(world, anchors, now) {
  const taken = heldSet(world.turf);
  for (const def of RIVAL_CULTS) {
    const cult = world.cults[def.id];
    if (!cult) continue;
    if (world.turf.some(t => t.holder === def.id)) continue;
    const members = livingOf(world.members, def.id);
    const spots = pickAnchors(def.hq, anchors, taken, CONFIG.rivals.startHolds, def.id + ':reseed');
    for (const a of spots) {
      taken.add(a.id);
      const stand = members.filter(m => !m.protected).slice(0, 2).map(m => m.id);
      world.turf.push({ anchorId: a.id, holder: def.id, since: now, defenderIds: stand.length ? stand : (members[0] ? [members[0].id] : []), name: a.name, near: a.near });
    }
  }
}

function seedMissing(world, anchors, now) {
  const taken = heldSet(world.turf);
  const made = [];
  for (const def of RIVAL_CULTS) {
    if (world.cults[def.id]) {
      if (def.motto) world.cults[def.id].motto = def.motto;
      for (const t of world.turf) if (t.holder === def.id) taken.add(t.anchorId);
      continue;
    }
    const used = worldPortraitIds(world);
    const built = makeRivalCult(def, now, used);
    const { cult, plate, day } = built;
    if (plate.id && !used.includes(plate.id)) used.push(plate.id);
    const members = [];
    for (let i = 0; i < CONFIG.rivals.starterRoll; i++) {
      const rarity = i === 0 ? def.leaderTier : RARITY_RING[i % RARITY_RING.length];
      let m = E.genMember(`rival:${def.id}:${i}`, {
        id: `${def.id}-m${i}`,
        rarity, role: i === 0 ? def.leaderRole : undefined,
        day, usedPortraits: used,
        origin: { kind: 'rival-founding', at: now, cult: def.id },
      });
      if (m.portrait) used.push(m.portrait);
      if (i === 0) {
        applySignature(m, def.leaderName);
        m.portrait = plate.id;
        m.portraitPath = plate.path;
        m.portraitProvider = plate.provider;
        m.gender = plate.gender || genderOfName(def.leaderName);
        m.protected = true;
        m.rarity = def.leaderTier;
        m.role = def.leaderRole;
      }
      members.push(decorateMember(m, def.id, now, 'rival founding'));
    }
    const spots = pickAnchors(def.hq, anchors, taken, CONFIG.rivals.startHolds, def.id);
    for (const a of spots) {
      taken.add(a.id);
      const stand = members.filter(m => !m.protected).slice(0, 2).map(m => m.id);
      world.turf.push({ anchorId: a.id, holder: def.id, since: now, defenderIds: stand.length ? stand : [members[0].id], name: a.name, near: a.near });
    }
    cult.discoveries = spots.length;
    world.cults[def.id] = cult;
    world.members.push(...members);
    made.push(def.id);
  }
  return made;
}

function giftHome(world, anchors, playerUid, now) {
  const player = playerUid && world.cults[playerUid];
  if (!player || player.ai) return false;
  if (player.homeTurfGifted) return false;
  const taken = heldSet(world.turf);
  const mine = world.turf.filter(t => t.holder === playerUid);
  if (!mine.length && player.hq) {
    const spots = pickAnchors(player.hq, anchors, taken, CONFIG.rivals.homeGift, 'home:' + playerUid);
    const mineMembers = livingOf(world.members, playerUid).slice(0, 2).map(m => m.id);
    for (const a of spots) {
      world.turf.push({ anchorId: a.id, holder: playerUid, since: now, defenderIds: mineMembers, name: a.name, near: a.near });
    }
  }
  player.homeTurfGifted = true;
  return true;
}

export function groupScore(members, weights, seed) {
  const r = E.rng('turf-score:' + seed);
  const list = members || [];
  if (!list.length) return { total: 6, rows: [{ id: 'empty', name: 'An empty defence', base: 6, wobble: 0, total: 6 }] };
  let total = 0;
  const rows = [];
  for (const m of list) {
    const s = E.memberStats(m);
    let base = 0;
    for (const k of STAT_KEYS) {
      const w = weights?.[k] ?? 0;
      base += (Number(s[k]) || 0) * w * 10;
      for (const p of m.perks || []) {
        const fx = p.fx || {};
        if (typeof fx[k] === 'number') base += fx[k] * w * 10;
      }
    }
    for (const p of m.perks || []) {
      const fx = p.fx || {};
      if (typeof fx.power === 'number') base += fx.power * 0.35;
      if (p.kind === 'liability') base -= 3;
    }
    const wobble = r.int(-2, 2);
    const v = Math.max(1, Math.round(base + wobble));
    total += v;
    rows.push({ id: m.id, name: m.name, base: Math.round(base), wobble, total: v });
  }
  return { total, rows };
}

function topMembers(members, weights, n, seed) {
  const scored = (members || []).map(m => ({ m, s: groupScore([m], weights, seed + ':' + m.id).total }));
  scored.sort((a, b) => b.s - a.s || (a.m.id < b.m.id ? -1 : 1));
  return scored.slice(0, n).map(x => x.m);
}

function defOf(id) { return RIVAL_CULTS.find(d => d.id === id); }

function pushRecent(cult, now, text) {
  const prev = cult.recent || [];
  if (prev[0]?.text === text) {
    cult.recent = [{ t: now, text }, ...prev.slice(1)].slice(0, 6);
    return;
  }
  cult.recent = [{ t: now, text }, ...prev].slice(0, 6);
}

function pushNotice(world, now, text, by) {
  world.notices = [{ t: now, text, by }, ...(world.notices || [])].slice(0, 8);
}

function centroid(rivalId, world, anchors) {
  const ids = new Set(world.turf.filter(t => t.holder === rivalId).map(t => t.anchorId));
  const pts = anchors.filter(a => ids.has(a.id));
  if (!pts.length) {
    const def = defOf(rivalId);
    const home = anchors.find(a => a.settlement === def?.hq);
    return home ? { E: home.E, N: home.N } : { E: 0, N: 0 };
  }
  return {
    E: pts.reduce((s, a) => s + a.E, 0) / pts.length,
    N: pts.reduce((s, a) => s + a.N, 0) / pts.length,
  };
}

function nearestNeutral(world, anchors, from) {
  let best = null, bd = Infinity;
  const taken = heldSet(world.turf);
  for (const a of anchors) {
    if (taken.has(a.id)) continue;
    const d = E.dist(from, a);
    if (d < bd) { bd = d; best = a; }
  }
  return best;
}

function nearestPlayerAnchor(world, anchors, playerUid, from) {
  let best = null, bd = Infinity;
  const byId = new Map(anchors.map(a => [a.id, a]));
  for (const t of world.turf) {
    if (t.holder !== playerUid) continue;
    const a = byId.get(t.anchorId);
    if (!a) continue;
    const d = E.dist(from, a);
    if (d < bd) { bd = d; best = { turf: t, anchor: a, d }; }
  }
  return best;
}

function wavering(members, uid) {
  return livingOf(members, uid).filter(m => {
    if (m.protected || m.lock) return false;
    const s = E.memberStats(m);
    return s.devotion <= 4 || (m.allegiance ?? 7) <= 4;
  });
}

function transferMember(world, member, toUid, now, how) {
  const m = world.members.find(x => x.id === member.id);
  if (!m) return null;
  const from = m.owner;
  const living = livingOf(world.members, toUid).filter(x => x.slot !== 'pending');
  const cap = Math.min(CONFIG.population?.absoluteCap || 50, CONFIG.rivals.rollCap || 16);
  if (living.length >= cap) return null;
  m.owner = toUid;
  m.allegiance = 4;
  m.lock = null;
  m.slot = living.length < CONFIG.rosterBase ? 'reserve' : 'reserve';
  m.acquiredAt = now;
  m.history = [...(m.history || []), { owner: toUid, from, at: now, how }];
  return m;
}

function plantTurf(world, anchor, uid, defenderIds, now) {
  const cur = world.turf.find(t => t.anchorId === anchor.id);
  const doc = {
    anchorId: anchor.id, holder: uid, since: now,
    defenderIds: defenderIds.filter(Boolean).slice(0, 2),
    name: anchor.name, near: anchor.near,
  };
  if (cur) {
    Object.assign(cur, doc);
    delete cur.hexUntil;
    delete cur.hexed;
    delete cur.fortified;
    delete cur.fortifyUntil;
  } else world.turf.push(doc);
  return doc;
}

export function turfIsHexed(turf, now) {
  return !!(turf && (turf.hexUntil || 0) > now);
}

function hexReward(tier) {
  if (tier === 'decisive') return { mystery: 4, xp: 15 };
  if (tier === 'solid') return { mystery: 3, xp: 12 };
  return { mystery: 2, xp: 10 };
}

export const IDLE_DIGEST_LINES = [
  'nailed a notice up and went home for their tea',
  'left a wet glove on the step and said nowt',
  'counted the milk bottles and went in out of the rain',
  'chalked a hymn number on the coal-house and walked off',
  'stood at the bus stop until the bus had gone',
  'wiped their feet, then wiped a name off the book',
  'left a pie with the wrong bite taken out of it',
  'moved a chair to face the stairs and called it a meeting',
  'pinned a receipt to the gate and would not say for what',
  'watched the mill chimney until the light went',
  'put a clean hook on the wall and left it there',
  'turned every hymn board to the same number',
  'left sweets in the passage, minus two, and a coat',
  'measured the ginnel with a length of wet string',
  'sat in the snug and wrote nothing down',
  'knocked once, waited, and knocked the same knock again',
  'took the long way round the churchyard for no stated reason',
  'left a tin on the wall with the lid on tight',
  'asked after the kettle and did not stay for it',
  'drew a line on the towpath and dared the water to cross it',
  'folded a notice into a paper boat and left it in the drain',
  'stood under the lamp until the lamp thought better of it',
  'borrowed a pencil, returned it shorter, and called that a full day',
  'went home for their tea, having first made sure you knew they had been',
];

function idleRecentLine(fragment) {
  const text = String(fragment || '');
  return text.charAt(0).toUpperCase() + text.slice(1) + (text.endsWith('.') ? '' : '.');
}

function pickIdleDigestLine(rivalId, step, usedIdle) {
  const start = E.hash(`idle:${rivalId}:${step}`) % IDLE_DIGEST_LINES.length;
  for (let i = 0; i < IDLE_DIGEST_LINES.length; i++) {
    const line = IDLE_DIGEST_LINES[(start + i) % IDLE_DIGEST_LINES.length];
    if (!usedIdle || !usedIdle.has(line)) {
      if (usedIdle) usedIdle.add(line);
      return line;
    }
  }
  return IDLE_DIGEST_LINES[start];
}

function pickIdleRecentLine(cult, rivalId, step) {
  const start = E.hash(`idle-recent:${rivalId}:${step}`) % IDLE_DIGEST_LINES.length;
  const prev = (cult.recent || [])[0]?.text;
  for (let i = 0; i < IDLE_DIGEST_LINES.length; i++) {
    const line = idleRecentLine(IDLE_DIGEST_LINES[(start + i) % IDLE_DIGEST_LINES.length]);
    if (line !== prev) return line;
  }
  return idleRecentLine(IDLE_DIGEST_LINES[start]);
}

function emptyRivalBag() {
  return {
    expanded: 0, happenings: 0, recruited: 0, attacks: 0, attacksWon: 0, poaches: 0, notices: 0,
    hostilityDelta: 0, notorietyDelta: 0, resourcesDelta: 0,
    membersGained: 0, spotsGained: 0, playerSpotsLost: 0, playerFollowersLost: 0,
    hostilityClamped: false, notorietyClamped: false, resourcesClamped: false,
  };
}

function snapshotRival(world, uid, playerUid) {
  const cult = world.cults[uid] || {};
  return {
    hostility: cult.hostility || 0,
    notoriety: cult.notoriety || 0,
    resources: cult.attrs?.resources || 0,
    members: livingOf(world.members, uid).length,
    spots: (world.turf || []).filter(t => t.holder === uid).length,
    playerSpots: playerUid ? (world.turf || []).filter(t => t.holder === playerUid).length : 0,
    playerMembers: playerUid ? livingOf(world.members, playerUid).length : 0,
  };
}

function recordRivalDeltas(bag, before, after) {
  bag.hostilityDelta += after.hostility - before.hostility;
  bag.notorietyDelta += after.notoriety - before.notoriety;
  bag.resourcesDelta += after.resources - before.resources;
  bag.membersGained += after.members - before.members;
  bag.spotsGained += after.spots - before.spots;
  bag.playerSpotsLost += before.playerSpots - after.playerSpots;
  bag.playerFollowersLost += before.playerMembers - after.playerMembers;
  if (after.hostility === before.hostility && after.hostility >= 100) bag.hostilityClamped = true;
  if (after.notoriety === before.notoriety && after.notoriety >= 100) bag.notorietyClamped = true;
  if (after.resources === before.resources && after.resources >= (CONFIG.cash?.cap || 999999)) bag.resourcesClamped = true;
}

function signedDelta(n) {
  return (n > 0 ? '+' : '') + n;
}

function formatDigestEffects(bag) {
  const bits = [];
  const claimed = Math.max(0, (bag.spotsGained || 0) - (bag.playerSpotsLost || 0));
  const street = Math.max(0, (bag.membersGained || 0) - (bag.playerFollowersLost || 0));
  if (claimed === 1) bits.push('+1 spot');
  else if (claimed > 1) bits.push(`+${claimed} spots`);
  if (street === 1) bits.push('+1 member');
  else if (street > 1) bits.push(`+${street} members`);
  if (bag.playerSpotsLost === 1) bits.push('-1 of your spots');
  else if (bag.playerSpotsLost > 1) bits.push(`-${bag.playerSpotsLost} of your spots`);
  const held = Math.max(0, (bag.attacks || 0) - (bag.attacksWon || 0));
  if (held === 1) bits.push('your spot held');
  else if (held > 1) bits.push(`your spots held (${held})`);
  if (bag.playerFollowersLost === 1) bits.push('-1 of your followers');
  else if (bag.playerFollowersLost > 1) bits.push(`-${bag.playerFollowersLost} of your followers`);
  if (bag.resourcesDelta) bits.push(`Cash ${bag.resourcesDelta > 0 ? '+' : '-'}${formatCash(Math.abs(bag.resourcesDelta))}`);
  else if (bag.happenings && bag.resourcesClamped) bits.push('Cash at the ceiling');
  if (bag.notorietyDelta) bits.push(`Notoriety ${signedDelta(bag.notorietyDelta)}`);
  else if ((bag.expanded || bag.happenings || bag.recruited || bag.attacksWon || bag.poaches) && bag.notorietyClamped && !bag.notorietyDelta) bits.push('Notoriety at 100');
  if (bag.hostilityDelta) bits.push(`Hostility ${signedDelta(bag.hostilityDelta)}`);
  else if ((bag.notices || bag.attacks || bag.poaches) && bag.hostilityClamped && !bag.hostilityDelta) bits.push('Hostility at 100');
  return bits;
}

function claimHappening(world, rival, anchor, hap, now, used) {
  const st = E.anomalyState(anchor.id, world.anomalies[anchor.id], now);
  if (!st.ready) return null;
  const rarity = E.applyHappeningRarity('uncommon', hap);
  const m = E.genMember(`rival-hap:${rival.uid}:${anchor.id}:${st.cycle}`, {
    id: `${rival.uid}-hap-${anchor.id}-${st.cycle}`,
    rarity, day: E.worldDay(now), usedPortraits: used,
    origin: { kind: 'rival-happening', at: now, anchor: anchor.id, cult: rival.uid },
  });
  world.members.push(decorateMember(m, rival.uid, now, 'stood in the odd street'));
  world.anomalies[anchor.id] = {
    cycle: st.cycle + 1,
    readySince: now + CONFIG.cooldownDays * E.DAY,
    lastClaimBy: rival.uid, lastClaimAt: now, lastMember: m.id, lastTier: m.rarity,
  };
  const fx = hap?.effect || {};
  if (fx.resources) rival.attrs.resources = addCash(rival.attrs.resources, fx.resources);
  else rival.attrs.resources = addCash(rival.attrs.resources, 50);
  return m;
}

function summarise(def, bag, opts = {}) {
  const bits = [];
  if (bag.happenings) bits.push(bag.resourcesDelta ? 'reached an odd landmark first and gained Cash' : 'reached an odd landmark first');
  if (bag.expanded) bits.push(bag.expanded === 1 ? 'took an unclaimed spot' : `took ${bag.expanded} unclaimed spots`);
  if (bag.recruited) bits.push('came back with someone who had not planned to join anything');
  if (bag.attacksWon) bits.push('took one of your spots while you were away');
  else if (bag.attacks) bits.push('challenged one of your spots, and it held');
  if (bag.poaches) bits.push('recruited one of your wavering followers');
  if (!bits.length && bag.notices) bits.push(pickIdleDigestLine(def.id, opts.step, opts.usedIdle));
  if (!bits.length) return null;
  const fx = formatDigestEffects(bag);
  const tail = fx.length ? ` (${fx.join(', ')})` : '';
  return `${def.leaderName} (${def.name}) ${bits.join(', and ')}${tail}.`;
}

function rivalAct(world, def, ctx) {
  const cult = world.cults[def.id];
  if (!cult) return;
  const before = snapshotRival(world, def.id, ctx.playerUid);
  rivalTurn(world, def, ctx);
  recordRivalDeltas(ctx.bags[def.id], before, snapshotRival(world, def.id, ctx.playerUid));
}

function rivalTurn(world, def, ctx) {
  const cult = world.cults[def.id];
  if (!cult) return;
  const bag = ctx.bags[def.id];
  const r = E.rng(`ai:${def.id}:${ctx.step}`);
  const from = centroid(def.id, world, ctx.anchors);
  const hap = ctx.happenings.map(h => {
    const a = ctx.byId.get(h.anchorId);
    if (!a) return null;
    const holder = holderOf(world.turf, a.id);
    if (holder && holder !== ctx.playerUid) return null;
    return { h, a, player: holder === ctx.playerUid };
  }).find(Boolean);
  const canExpand = bag.expanded + bag.happenings < CONFIG.rivals.maxExpand && expandReady(world, cult, ctx);
    const canRecruit = bag.recruited < CONFIG.rivals.maxRecruit && livingOf(world.members, def.id).length < Math.min(CONFIG.rivals.rollCap, CONFIG.population?.absoluteCap || 50);
  const border = ctx.playerUid ? nearestPlayerAnchor(world, ctx.anchors, ctx.playerUid, from) : null;
  const inReach = border && border.d <= CONFIG.rivals.reachM;
  const wantHap = def.personality === 'scavenge' || r() < 0.35;

  const expandOnto = anchor => {
    const stand = topMembers(livingOf(world.members, def.id), def.weights, 2, def.id + ':stand').map(m => m.id);
    plantTurf(world, anchor, def.id, stand, ctx.now);
    cult.anchorsHeld = (cult.anchorsHeld || 0) + 1;
    cult.notoriety = Math.min(100, (cult.notoriety || 0) + 1);
    cult.lastExpandTick = ctx.step;
    bag.expanded++;
    pushRecent(cult, ctx.now, `Took the unclaimed spot at ${anchor.near || anchor.name}.`);
  };

  if (hap && wantHap && !hap.player && canExpand) {
    expandOnto(hap.a);
    bag.happenings++;
    bag.expanded--; // happening is the interesting take; still spends an expand slot via happenings
    const used = worldPortraitIds(world);
    const got = canRecruit ? claimHappening(world, cult, hap.a, hap.h, ctx.now, used) : null;
    if (got) bag.recruited++;
    pushRecent(cult, ctx.now, `Got to ${hap.a.near || hap.a.name} while it was still odd.${got ? ' ' + got.name + ' came back in the sack.' : ''}`);
    pushNotice(world, ctx.now, `${def.name} were first to ${hap.a.near || hap.a.name}. The interesting half is no longer there.`, def.name);
    return;
  }

  if (hap && hap.player && wantHap && ctx.budget.anchor > 0 && inReach && border?.anchor?.id === hap.a.id) {
    attackPlayer(world, def, cult, bag, ctx, border.anchor);
    return;
  }

  const heldTowns = ctx.playerUid ? Object.keys(TOWN_SEATS).filter(z => townControl(z, { anchors: ctx.anchors, turf: world.turf, uid: ctx.playerUid }).heldTown).length : 0;
  const pressure = rivalPressure((world.turf || []).filter(t => t.holder === ctx.playerUid).length, heldTowns);
  if (def.personality === 'menace' && ctx.budget.anchor > 0 && inReach) {
    attackPlayer(world, def, cult, bag, ctx, border.anchor);
    return;
  }
  if (pressure.harder && ctx.budget.anchor > 0 && inReach && r() < 0.45) {
    attackPlayer(world, def, cult, bag, ctx, border.anchor);
    return;
  }

  if ((def.personality === 'charm' || def.personality === 'occult') && ctx.budget.poach > 0 && ctx.playerUid) {
    const pool = wavering(world.members, ctx.playerUid);
    if (pool.length && tryPoach(world, def, cult, bag, ctx, pool, r)) return;
  }

  if (canExpand && r() < (CONFIG.rivals.expandChance ?? 1)) {
    const spot = nearestNeutral(world, ctx.anchors, from);
    if (spot) { expandOnto(spot); return; }
  }

  if (canRecruit) {
    const used = worldPortraitIds(world);
    const rarity = E.rollRarityForRecruit(r, 0);
    const m = E.genMember(`rival-rec:${def.id}:${ctx.step}`, {
      rarity, day: E.worldDay(ctx.now), usedPortraits: used,
      origin: { kind: 'rival-recruit', at: ctx.now, cult: def.id },
    });
    world.members.push(decorateMember(m, def.id, ctx.now, 'talked in off the street'));
    bag.recruited++;
    cult.notoriety = Math.min(100, (cult.notoriety || 0) + 1);
    pushRecent(cult, ctx.now, `${m.name} joined ${def.name}. They say it was the biscuits. It was not only the biscuits.`);
    return;
  }

  if (ctx.budget.anchor > 0 && inReach) {
    attackPlayer(world, def, cult, bag, ctx, border.anchor);
    return;
  }

  const line = def.notices[E.hash(`note:${def.id}:${ctx.step}`) % def.notices.length];
  bag.notices++;
  pushNotice(world, ctx.now, line, def.name);
  pushRecent(cult, ctx.now, pickIdleRecentLine(cult, def.id, ctx.step));
  cult.hostility = E.clamp((cult.hostility || 0) + 1, 0, 100);
}

function attackPlayer(world, def, cult, bag, ctx, anchor) {
  ctx.budget.anchor--;
  const attackers = topMembers(livingOf(world.members, def.id), def.weights, 2, `atk:${def.id}:${ctx.step}`);
  const playerMembers = livingOf(world.members, ctx.playerUid);
  const defenders = topMembers(playerMembers, def.weights, 2, `def:${ctx.playerUid}:${ctx.step}`);
  const player = world.cults[ctx.playerUid];
  const fortified = player && player.fortifiedAnchor === anchor.id && (player.fortifyUntil || 0) > ctx.now;
  const mul = fortified ? CONFIG.rivals.fortifyDefence : CONFIG.rivals.homeDefence;
  const atk = groupScore(attackers, def.weights, `raid:${def.id}:${anchor.id}:${ctx.step}`);
  const block = groupScore(defenders, def.weights, `hold:${anchor.id}:${ctx.step}`);
  const defTotal = Math.round(block.total * mul) + (vehicleBonuses(player).defence || 0) + gearDefenceBonus(player);
  bag.attacks++;
  const heat = weaponHeat(player);
  if (player && heat) {
    player.notoriety = Math.min(100, (player.notoriety || 0) + heat);
    const note = heatChronicle(player);
    if (note) pushRecent(player, ctx.now, note);
  }
  const slip = resolveGetaway(player, `raid-away:${ctx.playerUid}:${anchor.id}:${ctx.step}`);
  if (atk.total > defTotal && slip.slipped) {
    cult.hostility = E.clamp((cult.hostility || 0) + 2, 0, 100);
    pushRecent(cult, ctx.now, `Came for ${anchor.near || anchor.name}. Your motor was already turning out of the ginnel.`);
    pushNotice(world, ctx.now, `${def.name} found ${anchor.near || anchor.name} empty of your lot. The yard had been quicker.`, def.name);
    return;
  }
  if (atk.total > defTotal) {
    const stand = attackers.slice(0, 2).map(m => m.id);
    plantTurf(world, anchor, def.id, stand, ctx.now);
    if (player?.fortifiedAnchor === anchor.id) { player.fortifiedAnchor = null; player.fortifyUntil = 0; }
    bag.attacksWon++;
    ctx.budget.anchorLoss = Math.max(0, (ctx.budget.anchorLoss ?? 1) - 1);
    cult.hostility = E.clamp((cult.hostility || 0) + 6, 0, 100);
    cult.notoriety = Math.min(100, (cult.notoriety || 0) + 2);
    const place = anchor.near || anchor.name;
    pushRecent(cult, ctx.now, `Took your spot at ${place}.`);
    pushNotice(world, ctx.now, `${def.name} now hold ${place}.`, def.name);
    if (player && (player.attrs?.resources || 0) > 0) {
      const nick = Math.min(25, player.attrs.resources || 0);
      player.attrs = { ...player.attrs, resources: addCash(player.attrs.resources, -nick) };
      cult.attrs = { ...cult.attrs, resources: addCash(cult.attrs.resources, nick) };
    }
  } else {
    cult.hostility = E.clamp((cult.hostility || 0) + 2, 0, 100);
    pushRecent(cult, ctx.now, `Challenged ${anchor.near || anchor.name}. Your followers held the spot.`);
    pushNotice(world, ctx.now, `${def.name} tried ${anchor.near || anchor.name} and went home with nothing but opinions.`, def.name);
  }
}

function tryPoach(world, def, cult, bag, ctx, pool, r) {
  ctx.budget.poach--;
  const target = pool.slice().sort((a, b) => (E.memberStats(a).devotion - E.memberStats(b).devotion) || (a.id < b.id ? -1 : 1))[0];
  const playerLiving = livingOf(world.members, ctx.playerUid);
  if (playerLiving.length - 1 < CONFIG.rosterFloor) {
    pushRecent(cult, ctx.now, `Looked at your wavering followers and left them. Your cult is already small.`);
    return true;
  }
  const talkers = topMembers(livingOf(world.members, def.id), { devotion: 0.1, charm: 0.6, menace: 0.1, occult: 0.2 }, 2, `poach:${def.id}:${ctx.step}`);
  const charm = groupScore(talkers, { devotion: 0.1, charm: 0.6, menace: 0.1, occult: 0.2 }, `poach-score:${def.id}:${target.id}:${ctx.step}`);
  const resist = E.memberStats(target).devotion * 6 + (target.allegiance ?? 7) * 2 + (vehicleBonuses(world.cults[ctx.playerUid]).poachResist || 0);
  if (charm.total > resist) {
    if (!transferMember(world, target, def.id, ctx.now, 'talked off the followers')) {
      pushRecent(cult, ctx.now, `Tried to talk ${target.name} over. Their hall is already full.`);
      return true;
    }
    bag.poaches++;
    cult.hostility = E.clamp((cult.hostility || 0) + 4, 0, 100);
    cult.notoriety = Math.min(100, (cult.notoriety || 0) + 1);
    pushRecent(cult, ctx.now, `${target.name} came over. They said the biscuits were warmer.`);
    pushNotice(world, ctx.now, `${target.name} has been seen with ${def.name}. They did not take their mug.`, def.name);
  } else {
    pushRecent(cult, ctx.now, `Tried to talk ${target.name} over. ${target.name} stayed, and looked embarrassed about it.`);
    r();
  }
  return true;
}

/**
 * Seed missing rival halls, gift a home pavement once, then catch the clock up.
 * `lastTick` null + an existing player means "this save is from before the rivals".
 * A brand-new valley (no player yet) plants the halls and waits for the next tick.
 */
export function planRivalSync(world, opts) {
  const next = clone(world);
  const anchors = opts.anchors || [];
  const now = opts.now;
  const playerUid = opts.playerUid || null;
  dropUnknownTurf(next, anchors);
  const seeded = seedMissing(next, anchors, now);
  dressRivalCopy(next);
  reseedEmptyTurf(next, anchors, now);
  const gifted = giftHome(next, anchors, playerUid, now);
  refreshCounts(next);
  const tickNow = tickIndex(now);
  let last = Number.isFinite(next.lastTick) ? next.lastTick : null;
  const fresh = last == null;
  if (fresh) last = playerUid && next.cults[playerUid] ? tickNow - CONFIG.rivals.maxCatchup : tickNow;
  if (tickNow < last) {
    next.lastTick = tickNow;
    refreshCounts(next);
    return { world: next, seeded, gifted, ticksRun: 0, truncated: false, digest: next.digest || [] };
  }
  const gap = tickNow - last;
  const steps = Math.min(CONFIG.rivals.maxCatchup, gap);
  const truncated = gap > steps;
  const bags = Object.fromEntries(RIVAL_CULTS.map(d => [d.id, emptyRivalBag()]));
  const ctx = {
    anchors, byId: new Map(anchors.map(a => [a.id, a])),
    happenings: opts.happenings || [],
    playerUid, now, bags,
    budget: {
      anchor: CONFIG.rivals.maxAnchorLoss + (playerUid && rivalPressure(
        (next.turf || []).filter(t => t.holder === playerUid).length,
        Object.keys(TOWN_SEATS).filter(z => townControl(z, { anchors, turf: next.turf, uid: playerUid }).heldTown).length,
      ).extraLoss),
      poach: CONFIG.rivals.maxPoach,
    },
    step: last,
  };
  const order = RIVAL_CULTS.map(d => d.id).sort();
  for (let s = 0; s < steps; s++) {
    ctx.step = last + s + 1;
    for (const id of order) {
      const def = defOf(id);
      if (next.cults[id]) rivalAct(next, def, ctx);
    }
  }
  next.lastTick = tickNow;
  const lines = [];
  if (truncated && steps) lines.push({ kind: 'preface', text: 'You were away longer than the chronicle can list in full. This is the part that still matters.' });
  const usedIdle = new Set();
  for (const id of order) {
    const text = summarise(defOf(id), bags[id], { usedIdle, step: tickNow });
    if (text) lines.push({ kind: 'rival', rivalId: id, text });
  }
  if (lines.length) {
    next.digest = lines;
    next.digestTick = tickNow;
    next.truncated = truncated;
  }
  refreshCounts(next);
  return { world: next, seeded, gifted, ticksRun: steps, truncated: truncated && steps > 0, digest: lines.length ? lines : [] };
}

function eligibleAttacker(m, uid, day) {
  return m.owner === uid && m.status !== 'deceased' && m.status !== 'retired' && !E.lifeState(m, day).dead && !m.lock && m.slot !== 'pending';
}

export function applyContest(world, opts) {
  const next = clone(world);
  const intent = TURF_INTENTS[opts.intent];
  if (!intent) return { ok: false, code: 'intent', msg: 'Choose what you want: the spot, their Cash, or a hex on the spot.', world: next };
  const anchor = opts.anchor;
  if (!anchor?.id) return { ok: false, code: 'anchor', msg: 'That spot is not on the map.', world: next };
  const turf = next.turf.find(t => t.anchorId === anchor.id);
  if (!turf?.holder) return { ok: false, code: 'neutral', msg: 'Nobody holds this spot. Visit it if it is ready.', world: next };
  if (turf.holder === opts.playerUid) return { ok: false, code: 'yours', msg: 'This spot is already yours. You can fortify it.', world: next };
  const rival = next.cults[turf.holder];
  if (!rival?.ai) return { ok: false, code: 'not_ai', msg: 'That cult is run by another player. Challenge them from the Challenges tab.', world: next };
  const day = E.worldDay(opts.now);
  const ids = [...new Set(opts.handIds || [])];
  const contestCap = contestPartyCap(next.cults[opts.playerUid]);
  if (ids.length < 1 || ids.length > contestCap) return { ok: false, code: ids.length > contestCap ? 'seats' : 'hand', msg: `Send between 1 and ${contestCap}. The motor's seats and a contest cap of 6 both apply.`, world: next };
  const rideFit = partyFits(next.cults[opts.playerUid], ids.length, contestCap);
  if (!rideFit.ok) return { ok: false, code: rideFit.code, msg: rideFit.msg, world: next };
  const attackers = ids.map(id => next.members.find(m => m.id === id));
  if (attackers.some(m => !m || !eligibleAttacker(m, opts.playerUid, day))) return { ok: false, code: 'hand', msg: 'One of those followers cannot go: deceased, already locked for a contest, or still in overflow.', world: next };
  const def = defOf(rival.uid) || { weights: rival.weights, notices: [], leaderName: rival.leader?.name, name: rival.name };
  const weights = def.weights || rival.weights;
  let defenders = (turf.defenderIds || []).map(id => next.members.find(m => m.id === id && m.owner === rival.uid && m.status !== 'deceased')).filter(Boolean);
  if (!defenders.length) defenders = topMembers(livingOf(next.members, rival.uid).filter(m => !m.protected), weights, 2, 'def:' + anchor.id);
  const atk = groupScore(attackers, intent.weights, `contest:${opts.playerUid}:${anchor.id}:${opts.intent}:${ids.join(',')}`);
  atk.total += vehicleBonuses(next.cults[opts.playerUid]).attack || 0;
  atk.total += gearContestBonus(next.cults[opts.playerUid], intent.weights);
  const block = groupScore(defenders, weights, `contest-def:${rival.uid}:${anchor.id}:${opts.intent}`);
  const hexed = turfIsHexed(turf, opts.now);
  let defMul = CONFIG.rivals.rivalHome;
  if (hexed) defMul *= (CONFIG.rivals.hexDefence || 0.8);
  const defTotal = Math.round(block.total * defMul);
  const win = atk.total > defTotal;
  const margin = Math.abs(atk.total - defTotal) / Math.max(atk.total, defTotal, 1);
  const tier = E.marginTier(win ? margin : 0, !win);
  const player = next.cults[opts.playerUid];
  const place = anchor.near || anchor.name || 'that spot';
  let flipped = false, nicked = 0, hexedNow = false, mysteryGain = 0, xpGain = 0;
  if (win && opts.intent === 'flip') {
    plantTurf(next, anchor, opts.playerUid, ids.slice(0, 2), opts.now);
    flipped = true;
    if (tier === 'decisive') nicked = Math.min(50, rival.attrs?.resources || 0);
  } else if (win && opts.intent === 'nick') {
    nicked = Math.min(tier === 'decisive' ? 100 : tier === 'solid' ? 75 : 50, rival.attrs?.resources || 0);
  } else if (win && opts.intent === 'hex') {
    turf.hexUntil = opts.now + (CONFIG.rivals.hexMs || 3 * 60 * 60 * 1000);
    turf.hexed = true;
    delete turf.fortified;
    delete turf.fortifyUntil;
    hexedNow = true;
    const reward = hexReward(tier);
    mysteryGain = reward.mystery;
    xpGain = reward.xp;
    if (player) {
      player.attrs = { ...player.attrs, mystery: Math.min(100, (player.attrs?.mystery || 0) + mysteryGain) };
      player.xp = (player.xp || 0) + xpGain;
    }
  }
  if (nicked && rival.attrs) {
    rival.attrs = { ...rival.attrs, resources: Math.max(0, (rival.attrs.resources || 0) - nicked) };
    if (player?.attrs) player.attrs = { ...player.attrs, resources: addCash(player.attrs.resources, nicked) };
  }
  if (!win && player?.attrs && (player.attrs.resources || 0) > 0 && (def.personality === 'menace' || def.personality === 'scavenge')) {
    const slip = resolveGetaway(player, `contest-away:${opts.playerUid}:${anchor.id}:${opts.now}`);
    if (!slip.slipped) {
      const lost = Math.min(25, player.attrs.resources || 0);
      player.attrs = { ...player.attrs, resources: addCash(player.attrs.resources, -lost) };
      if (rival.attrs) rival.attrs = { ...rival.attrs, resources: addCash(rival.attrs.resources, lost) };
    }
  }
  rival.hostility = E.clamp((rival.hostility || 0) + (win ? 3 : 8), 0, 100);
  rival.notoriety = Math.min(100, (rival.notoriety || 0) + (win ? 0 : 1));
  if (player) player.notoriety = Math.min(100, (player.notoriety || 0) + (win ? Math.max(0, 2 - (vehicleBonuses(player).notorietyResist || 0) - propertyHeatResist(player)) : 0));
  const heat = cooledHeat(player, weaponHeat(player));
  if (player && heat) player.notoriety = Math.min(100, (player.notoriety || 0) + heat);
  const heatNote = heat ? heatChronicle(player) : '';
  const text = contestText({ win, intent: opts.intent, tier, place, rival, nicked, flipped, hexed: hexedNow, mysteryGain, xpGain, lostTin: !win && player?.attrs }) + (heatNote ? ` ${heatNote}` : '');
  pushRecent(rival, opts.now, text);
  refreshCounts(next);
  return {
    ok: true, world: next, win, intent: opts.intent, tier, margin: Math.round(margin * 1000) / 1000,
    flipped, nicked, hexed: hexedNow, mysteryGain, xpGain,
    atk: { total: atk.total, rows: atk.rows }, def: { total: defTotal, rows: block.rows, name: rival.name },
    text,
  };
}

function contestText({ win, intent, tier, place, rival, nicked, flipped, hexed, mysteryGain, xpGain }) {
  const who = rival.leader?.name || rival.name;
  if (!win) {
    return `${who} kept ${place}. ${tier === 'draw' ? 'Nobody would budge, which they will call a win.' : 'Your lot came back lighter, and shorter of small talk.'}`;
  }
  if (intent === 'flip' && flipped) {
    return `${place} is yours. ${who} has gone to be furious somewhere with a kettle.${nicked ? ` You also took ${formatCash(nicked)} from them.` : ''}`;
  }
  if (intent === 'nick') {
    return nicked ? `${who} still holds ${place}. You took ${formatCash(nicked)}.` : `${who} still holds ${place}, and they had no Cash left to take.`;
  }
  if (intent === 'hex' && hexed) {
    return `You chalked a hex on ${place}. ${who} still holds the flags, but the defence there has gone slack for two turns, and whatever they had piled up is gone. Mystery +${mysteryGain}. XP +${xpGain}.`;
  }
  return `${who} would not let anyone leave ${place}.${nicked ? ` You took ${formatCash(nicked)}.` : ' You have their attention, which is not a comfort.'}`;
}

function siegeLiving(world, uid) {
  return livingOf(world.members, uid).filter(m => m.status !== 'retired');
}

export function siegeCashDiff(score) {
  return Math.abs((score?.total?.player || 0) - (score?.total?.rival || 0));
}

export function siegeStealWanted(score, winner) {
  if (winner !== 'player') return 0;
  if ((score?.control?.player || 0) === 4 && (score?.control?.rival || 0) === 0) return 2;
  return 1;
}

export function applySiegeCash(world, opts) {
  const next = clone(world);
  const player = next.cults[opts.playerUid];
  const rival = next.cults[opts.rivalUid];
  if (!player || !rival) return { ok: false, code: 'cult', msg: 'That hall is not in the book.', world: next, cash: 0 };
  const winner = opts.winner;
  const diff = siegeCashDiff(opts.score);
  let cash = 0;
  if (winner === 'player' && diff > 0) {
    cash = Math.min(diff, rival.attrs?.resources || 0);
    if (cash) {
      rival.attrs = { ...rival.attrs, resources: Math.max(0, (rival.attrs.resources || 0) - cash) };
      player.attrs = { ...player.attrs, resources: addCash(player.attrs?.resources || 0, cash) };
    }
  } else if (winner === 'rival' && diff > 0) {
    cash = Math.min(diff, player.attrs?.resources || 0);
    if (cash) {
      player.attrs = { ...player.attrs, resources: addCash(player.attrs?.resources || 0, -cash) };
      rival.attrs = { ...rival.attrs, resources: addCash(rival.attrs?.resources || 0, cash) };
    }
  }
  refreshCounts(next);
  return { ok: true, world: next, cash, diff, winner };
}

function stealIntoHall(world, member, toUid, now, how) {
  const m = world.members.find(x => x.id === member.id);
  if (!m) return null;
  const from = m.owner;
  const cult = world.cults[toUid];
  const living = siegeLiving(world, toUid);
  const seated = living.filter(x => x.slot !== 'pending');
  const cap = livingCap(cult || {});
  m.owner = toUid;
  m.allegiance = 4;
  m.lock = null;
  m.slot = seated.length < cap ? (seated.length < CONFIG.rosterBase ? 'active' : 'reserve') : 'pending';
  m.acquiredAt = now;
  m.history = [...(m.history || []), { owner: toUid, from, at: now, how }];
  return m;
}

export function applySiegeSteal(world, opts) {
  const next = clone(world);
  const ids = [...new Set(opts.memberIds || [])];
  const stolen = [];
  for (const id of ids) {
    const m = next.members.find(x => x.id === id && x.owner === opts.rivalUid && x.status !== 'deceased' && x.status !== 'retired' && !x.protected);
    if (!m) continue;
    const taken = stealIntoHall(next, m, opts.playerUid, opts.now, 'taken after Siege the Altar');
    if (taken) stolen.push({ id: taken.id, name: taken.name, slot: taken.slot });
  }
  refreshCounts(next);
  return { ok: true, world: next, stolen };
}

export function applyFortify(world, opts) {
  const next = clone(world);
  const player = next.cults[opts.playerUid];
  if (!player) return { ok: false, code: 'no_cult', msg: 'Create your cult first.', world: next };
  const turf = next.turf.find(t => t.anchorId === opts.anchor?.id);
  if (!turf || turf.holder !== opts.playerUid) return { ok: false, code: 'not_yours', msg: 'You do not hold that spot.', world: next };
  const fortifyCost = CONFIG.cash?.fortify || 25;
  if ((player.attrs?.resources || 0) < fortifyCost) return { ok: false, code: 'tin', msg: `You need ${formatCash(fortifyCost)} to fortify a spot.`, world: next };
  player.attrs = { ...player.attrs, resources: addCash(player.attrs.resources, -fortifyCost) };
  player.fortifiedAnchor = turf.anchorId;
  player.fortifyUntil = opts.now + CONFIG.rivals.tickMs;
  const place = opts.anchor.near || opts.anchor.name || 'the spot';
  return { ok: true, world: next, text: `Two of your followers are fortifying ${place}. It will be harder to take until the next rival turn.` };
}

export function leanStat(members) {
  const totals = { devotion: 0, charm: 0, menace: 0, occult: 0 };
  for (const m of members || []) {
    const s = E.memberStats(m);
    for (const k of STAT_KEYS) totals[k] += s[k] || 0;
  }
  let best = 'menace';
  for (const k of STAT_KEYS) if (totals[k] > totals[best]) best = k;
  return { totals, best };
}
