// Shared-clock pacing. Solo and any later multiplayer read the same world day
// (YYYY-MM-DD key plus the integer day counter). The solo dev clock only moves `now`,
// so these rules follow it without a second calendar.
import { CONFIG } from './config.js';
import { applyHappeningRarity, rarityIndex, rankOf, rng, worldDay, DAY } from './engine.js';
import { isLiving, isAwayOnJob } from './halls.js';
import { activeProperty, ownedPropertyIds } from './properties.js';
import { ownedVehicleIds, vehicleById, formatCash } from './vehicles.js';
import { effectiveLeaderStats, heaviestWeapon, ownedWeaponIds, shownNotoriety, weaponBonuses } from './weapons.js';
import { spiritBonuses } from './spirits.js';
import { leaderPlay } from './leaders.js';
import { approachBonus } from './boons.js';
import { resolveGetaway } from './crew.js';
import { watchRaidDrop } from './output.js';
import { townKind } from './turf.js';

export const MYTHIC_BASES = ['methodist-chapel', 'pennine-farmhouse', 'west-riding-manor'];
export const MYTHIC_HINT = 'Something stranger lingers here — too odd for a young cult yet. Reach Rank 3, a chapel base, or Occult 10.';
export const APPROACHES_BASE = 4;
export const APPROACHES_EMPTY = "You've bent enough ears for one day — back out tomorrow, or staff Outreach for more.";
export const UPKEEP_SHORT_LINE = 'No tea, no paraffin, and the bailiff left a card. Allegiance slipped across the hall.';
export const ROOF_COST = 60;
export const ROOF_DROP = 15;
export const LAY_LOW_DROP = 12;
export const LAY_LOW_APPROACHES = 2;
export const UPKEEP_EVERY = 7;
export const FOLLOWER_KEEP = 4;

export function dayKeyFromDay(day) {
  const d = new Date(CONFIG.worldEpoch + day * DAY);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${dd}`;
}

export function sharedCalendar(now) {
  const day = worldDay(now);
  return { day, key: dayKeyFromDay(day) };
}

export function paceDefaults(day) {
  return {
    approachesDay: day,
    approachesSpent: 0,
    lastUpkeepDay: day,
    layLowDay: null,
    travelHoursDay: day,
    travelHoursUsed: 0,
    deptOutputDay: null,
    faithActionDay: null,
    parishHints: [],
  };
}

export function effectiveOccult(cult, members = null) {
  const base = effectiveLeaderStats(cult || {}, members).occult || 0;
  const moor = (cult?.heldTowns || []).filter(id => townKind(id) === 'moor').length;
  return base + moor;
}

// Mythics are earned. Rank 3, a chapel-or-larger base, or Occult 10 (leader + base + gear).
// Moorland occultists reach Rank 2 sooner, never on founding day.
export function mythicRankNeed(cult) {
  return leaderPlay(cult).mythicRank || 3;
}

export function canEncounterMythic(cult, members) {
  void members;
  if (!cult) return false;
  if (rankOf(cult.xp || 0) >= mythicRankNeed(cult)) return true;
  if (ownedPropertyIds(cult).some(id => MYTHIC_BASES.includes(id))) return true;
  if (effectiveOccult(cult, members) >= 10) return true;
  return false;
}

export function gatedRarity(baseTier, hap, cult, members) {
  const uncapped = applyHappeningRarity(baseTier || 'common', hap);
  const earned = canEncounterMythic(cult, members);
  const wouldMythic = uncapped === 'mythic';
  if (earned) return { rarity: uncapped, uncapped, mythicLocked: false, hint: '' };
  const rarity = rarityIndex(uncapped) > rarityIndex('epic') ? 'epic' : uncapped;
  return { rarity, uncapped, mythicLocked: wouldMythic, hint: wouldMythic ? MYTHIC_HINT : '' };
}

export function outreachLiving(members) {
  return (members || []).filter(m => isLiving(m) && !isAwayOnJob(m) && m.departmentId === 'outreach').length;
}

export function outreachApproachBonus(members) {
  const n = outreachLiving(members);
  if (n >= 3) return 2;
  if (n >= 1) return 1;
  return 0;
}

export function approachesBudget(cult, members) {
  return APPROACHES_BASE + outreachApproachBonus(members) + approachBonus(cult);
}

export function approachesState(cult, members, day) {
  const budget = approachesBudget(cult, members);
  const spent = cult?.approachesDay === day ? Math.max(0, cult.approachesSpent || 0) : 0;
  return {
    budget,
    spent,
    left: Math.max(0, budget - spent),
    day,
    key: dayKeyFromDay(day),
  };
}

export function spendApproaches(cult, members, day, n = 1) {
  const st = approachesState(cult, members, day);
  const cost = Math.max(1, n | 0);
  if (st.left < cost) return { ok: false, ...st, msg: APPROACHES_EMPTY };
  return {
    ok: true,
    approachesDay: day,
    approachesSpent: st.spent + cost,
    left: st.left - cost,
    budget: st.budget,
    day,
    key: st.key,
  };
}

export function weeklyUpkeepBreakdown(cult, members) {
  const hq = activeProperty(cult);
  const baseRates = hq?.price ? Math.round(hq.price * 0.06) : 0;
  const followers = (members || []).filter(isLiving).length;
  const tea = followers * FOLLOWER_KEEP;
  const ease = leaderPlay(cult).upkeepEase || 0;
  const motorTotal = ownedVehicleIds(cult).reduce((sum, id) => sum + (vehicleById(id)?.price || 0), 0);
  const fuel = Math.round(motorTotal * 0.03);
  return {
    baseRates,
    tea,
    fuel,
    total: Math.max(0, baseRates + tea + fuel - ease),
    followers,
    baseName: hq?.name || 'the pavement',
    motorTotal,
  };
}

export function advanceUpkeepDay(last, day) {
  if (!Number.isFinite(last)) return { lastUpkeepDay: day, weeks: 0 };
  if (day <= last) return { lastUpkeepDay: last, weeks: 0 };
  const weeks = Math.floor((day - last) / UPKEEP_EVERY);
  return { lastUpkeepDay: last + weeks * UPKEEP_EVERY, weeks };
}

export function upkeepSchedule(cult, day) {
  const last = Number.isFinite(cult?.lastUpkeepDay) ? cult.lastUpkeepDay : null;
  if (last == null) return { initialized: false, dueWeeks: 0, daysUntil: UPKEEP_EVERY, last: null };
  const elapsed = Math.max(0, day - last);
  const dueWeeks = Math.floor(elapsed / UPKEEP_EVERY);
  const daysUntil = dueWeeks > 0 ? 0 : UPKEEP_EVERY - (elapsed % UPKEEP_EVERY);
  return { initialized: true, dueWeeks, daysUntil, last, elapsed };
}

export function applyUpkeepWeeks(cult, members, weeks) {
  const bill = weeklyUpkeepBreakdown(cult, members);
  let cash = Math.max(0, Math.round(cult?.attrs?.resources || 0));
  let paid = 0;
  let slip = 0;
  let shortWeeks = 0;
  const count = Math.max(0, weeks | 0);
  for (let i = 0; i < count; i++) {
    if (bill.total <= 0) break;
    if (cash >= bill.total) {
      cash -= bill.total;
      paid += bill.total;
      continue;
    }
    const shortfall = bill.total - cash;
    paid += cash;
    cash = 0;
    slip += shortfall > bill.total / 2 ? 2 : 1;
    shortWeeks++;
  }
  const eased = Math.max(0, slip - (weaponBonuses(cult).careSlipEase || 0));
  const nextMembers = (members || []).map(m => {
    if (!eased || !isLiving(m)) return m;
    const allegiance = Math.max(1, (m.allegiance ?? 7) - eased);
    return allegiance === m.allegiance ? m : { ...m, allegiance };
  });
  return { bill, cash, paid, slip: eased, shortWeeks, weeks: count, members: nextMembers, short: shortWeeks > 0 };
}

export function notorietyBand(notoriety) {
  const n = Math.max(0, Math.min(100, Math.round(Number(notoriety) || 0)));
  if (n >= 85) return { id: 'raid', name: 'Raid Risk', min: 85, pitch: -2, bribeSurcharge: 0.5, menaceHeat: 1, raid: true };
  if (n >= 65) return { id: 'investigated', name: 'Investigated', min: 65, pitch: -2, bribeSurcharge: 0.5, menaceHeat: 1, raid: false };
  if (n >= 40) return { id: 'watched', name: 'Watched', min: 40, pitch: -1, bribeSurcharge: 0.5, menaceHeat: 0, raid: false };
  return { id: 'quiet', name: 'Quiet', min: 0, pitch: 0, bribeSurcharge: 0, menaceHeat: 0, raid: false };
}

export function bribeMultiplier(notoriety) {
  return 1 + (notorietyBand(notoriety).bribeSurcharge || 0);
}

export function raidChanceFor(notoriety, members = null) {
  const n = Math.max(0, Math.min(100, Math.round(Number(notoriety) || 0)));
  if (n < 85) return 0;
  const base = n >= 95 ? 0.55 : 0.35;
  const drop = (members ? watchRaidDrop(members) : 0) + (members ? spiritBonuses(members).watchDrop : 0);
  return Math.max(0.08, Math.round((base - drop) * 100) / 100);
}

export function releaseRecovering(members, day) {
  return (members || []).map(m => {
    if (m.status !== 'recovering') return m;
    if (m.recoverUntilDay != null && day < m.recoverUntilDay) return m;
    return { ...m, status: 'active', recoverUntilDay: null };
  });
}

export function resolveRaidDay(cult, members, day) {
  const notoriety = shownNotoriety(cult);
  const chance = raidChanceFor(notoriety, members);
  const r = rng(`raid:${cult?.uid || 'cult'}:${day}`);
  const roll = r();
  if (!chance || roll >= chance) return { hit: false, chance, roll, cult, members };
  const away = resolveGetaway(cult, `getaway:${cult?.uid || 'cult'}:${day}`);
  if (away.slipped) {
    const dropped = Math.max(0, notoriety - 8);
    const note = `West Yorkshire Constabulary came to the hall. The motor was already turning out of the ginnel. Notoriety fell to ${dropped}.`;
    return { hit: true, kind: 'getaway', chance, roll, getaway: away, cult: { ...cult, notoriety: dropped }, members, note };
  }
  const dropped = Math.max(0, notoriety - 20);
  if (spiritBonuses(members).raidHold) {
    const note = `West Yorkshire Constabulary raided the hall. They took no weapon and held nobody. Notoriety fell to ${dropped}.`;
    return { hit: true, kind: 'vestry-shut', chance, roll, cult: { ...cult, notoriety: dropped }, members, note };
  }
  const weapon = heaviestWeapon(cult);
  if (weapon) {
    const weapons = ownedWeaponIds(cult).filter(id => id !== weapon.id);
    const next = { ...cult, notoriety: dropped, weapons };
    const note = `West Yorkshire Constabulary raided the hall. They took the ${weapon.name}. Notoriety fell to ${dropped}.`;
    return { hit: true, kind: 'weapon', weapon, chance, roll, cult: next, members, note };
  }
  const pool = (members || []).filter(m => isLiving(m) && m.status !== 'recovering' && !isAwayOnJob(m));
  if (pool.length) {
    const pick = pool[Math.floor(r() * pool.length)];
    const nextMembers = members.map(m => m.id === pick.id ? { ...m, status: 'recovering', recoverUntilDay: day + 1 } : m);
    const note = `West Yorkshire Constabulary raided the hall. ${pick.name} was held overnight. Notoriety fell to ${dropped}.`;
    return { hit: true, kind: 'follower', member: pick, chance, roll, cult: { ...cult, notoriety: dropped }, members: nextMembers, note };
  }
  const note = `West Yorkshire Constabulary raided an empty hall. Notoriety fell to ${dropped}.`;
  return { hit: true, kind: 'empty', chance, roll, cult: { ...cult, notoriety: dropped }, members, note };
}

export function layLowPlan(cult, members, day, how) {
  const noto = cult?.notoriety || 0;
  if (noto <= 0) return { ok: false, code: 'quiet', msg: 'The nick are not looking. No need to lie low.' };
  if (cult?.layLowDay === day) return { ok: false, code: 'used', msg: "You've already kept your heads down today." };
  const next = Math.max(0, noto - LAY_LOW_DROP);
  if (how === 'errand') {
    if (cult?.lastActionDay === day) return { ok: false, code: 'used', msg: "Today's errand is already spent. Lay low wants that, or two approaches." };
    return {
      ok: true,
      patch: { notoriety: next, lastActionDay: day, layLowDay: day },
      msg: 'Heads down. The hall stayed in, and Notoriety eased.',
    };
  }
  const spend = spendApproaches(cult, members, day, LAY_LOW_APPROACHES);
  if (!spend.ok) return { ok: false, code: 'approaches', msg: 'Lay low wants two approaches, or today\'s hall errand.' };
  return {
    ok: true,
    patch: {
      notoriety: next,
      approachesDay: spend.approachesDay,
      approachesSpent: spend.approachesSpent,
      layLowDay: day,
    },
    msg: 'Heads down. Two fewer words on the street, and Notoriety eased.',
  };
}

export function roofFundPlan(cult) {
  const noto = cult?.notoriety || 0;
  if (noto <= 0) return { ok: false, code: 'quiet', msg: 'The nick are not looking. Save the cheque.' };
  const cash = cult?.attrs?.resources || 0;
  if (cash < ROOF_COST) return { ok: false, code: 'tin', msg: `The vicar's roof appeal wants ${formatCash(ROOF_COST)}. The tin is short.` };
  return {
    ok: true,
    patch: {
      notoriety: Math.max(0, noto - ROOF_DROP),
      attrs: { ...cult.attrs, resources: cash - ROOF_COST },
    },
    msg: 'Quiet cheque to the vicar\'s roof appeal. Notoriety slipped back a little.',
  };
}
