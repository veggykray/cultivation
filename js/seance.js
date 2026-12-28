// Landmark seances. Special pre-1940 occult and moorland places unlock Hold
// Seance once the party has uncovered or visited them.
import { rng } from './engine.js';
import { applyHeatGain } from './heat.js';
import { occultBoon } from './boons.js';
import { ALTAR_BURN_GEAR_ID } from './weapons.js';
import { CONFIG, STAT_KEYS, STAT_LABELS } from './config.js';

export const SEANCE_DC = 10;

export const SEANCE_SITES = [
  {
    id: 'seance-stoodley',
    name: 'Stoodley Pike',
    anchorId: 'p-stoodley-pike-monument',
    town: 'Todmorden',
    zoneId: 'todmorden',
    kind: 'pike',
    E: 397306,
    N: 424208,
    note: 'The peace monument on the pike. After dark the hill keeps a second congregation.',
  },
  {
    id: 'seance-bridestones',
    name: 'The Bridestones',
    anchorId: 'h-bridestones-todmorden',
    town: 'Todmorden',
    zoneId: 'todmorden',
    kind: 'circle',
    E: 393237,
    N: 426729,
    note: 'Gritstone tors on Bridestones Moor. Locals still call the Bride Stone a circle when the mist is in.',
  },
  {
    id: 'seance-twelve-apostles',
    name: 'Twelve Apostles of the Moor',
    anchorId: null,
    town: 'Todmorden',
    zoneId: 'todmorden',
    kind: 'circle',
    E: 394934,
    N: 427939,
    note: 'A ring of weathered stones above the Calder, marked on old sheets as a sister circle to the Bridestones.',
  },
  {
    id: 'seance-undercliffe',
    name: 'Undercliffe Cemetery',
    anchorId: 'b-undercliffe-cemetery',
    town: 'Undercliffe',
    zoneId: 'bradford',
    kind: 'graveyard',
    E: 417373,
    N: 434245,
    note: 'Victorian terraces looking back over Bradford. The older plots still take a sitting.',
  },
  {
    id: 'seance-heptonstall-old',
    name: 'St Thomas à Becket, Heptonstall',
    anchorId: 'b-heptonstall-old-church',
    town: 'Heptonstall',
    zoneId: 'hebden',
    kind: 'chapel',
    E: 398662,
    N: 428060,
    note: 'The ruined old church on the hill. Roof gone, nave open, and a vestry that never quite emptied.',
  },
  {
    id: 'seance-hardcastle',
    name: 'Hardcastle Crags Chapel Ruin',
    anchorId: 'p-hardcastle-crags',
    town: 'Hebden Bridge',
    zoneId: 'hebden',
    kind: 'chapel',
    E: 397110,
    N: 430119,
    note: 'A moorland chapel stump above the crags. Pre-war walkers left pennies. Something else left the quiet.',
  },
];

export const seanceSiteById = id => SEANCE_SITES.find(s => s.id === id) || null;
export const seanceSiteForAnchor = anchorId => SEANCE_SITES.find(s => s.anchorId && s.anchorId === anchorId) || null;

export function seanceDefaults() {
  return { seanceUnlocked: [], seanceHeld: [], seanceSchema: 1 };
}

export function migrateCultSeance(cult) {
  if (!cult) return { cult, changed: false };
  const seanceUnlocked = Array.isArray(cult.seanceUnlocked) ? cult.seanceUnlocked.filter(id => seanceSiteById(id)) : [];
  const seanceHeld = Array.isArray(cult.seanceHeld) ? cult.seanceHeld : [];
  const changed = cult.seanceSchema !== 1 || !Array.isArray(cult.seanceUnlocked) || !Array.isArray(cult.seanceHeld);
  return { cult: { ...cult, seanceUnlocked, seanceHeld, seanceSchema: 1 }, changed };
}

export function siteUncovered(site, { fogClear = false, visited = false, hiddenRevealed = false } = {}) {
  if (!site) return false;
  if (site.anchorId && String(site.anchorId).startsWith('h-') && !hiddenRevealed && !visited) return false;
  return !!(fogClear || visited);
}

export function unlockSeanceSite(cult, siteId) {
  const site = seanceSiteById(siteId);
  if (!site) return { cult, changed: false };
  const have = new Set(cult?.seanceUnlocked || []);
  if (have.has(siteId)) return { cult, changed: false };
  have.add(siteId);
  return { cult: { ...cult, seanceUnlocked: [...have] }, changed: true };
}

export function seanceUnlocked(cult, siteId) {
  return (cult?.seanceUnlocked || []).includes(siteId);
}

export function seanceMechanicalSummary(plan) {
  if (!plan) return '';
  if (!plan.ok) return plan.msg || '';
  if (plan.practice) {
    if (plan.partial) {
      const n = plan.found || 0;
      return `Practice GOODBYE on ${n} letter${n === 1 ? '' : 's'}. The book stays shut.`;
    }
    if (!plan.success) return 'Practice glass shattered. Heat and Allegiance stay as they were.';
    if (plan.chaseCaught) return 'Practice chase caught the spirit. The book stays shut.';
    if (plan.chaseEscaped) return 'Practice chase let the spirit go. The book stays shut.';
    return 'Practice sitting held. Nothing is written to the book.';
  }
  if (plan.partial) {
    const n = plan.found || 0;
    return `Partial sitting closed on ${n} letter${n === 1 ? '' : 's'}. No Heat.`;
  }
  if (!plan.success) {
    const who = plan.member?.name || 'the follower';
    return `+18 Heat, and ${who} is rattled (−1 Allegiance)`;
  }
  const reward = plan.reward || {};
  if (reward.kind === 'lead') return 'Mythic lead revealed on the parish papers';
  if (reward.kind === 'blessing') return `+${reward.occult || 1} Occult and +${reward.devotion || 1} Devotion`;
  if (reward.kind === 'gear') {
    const name = reward.gearId === ALTAR_BURN_GEAR_ID ? 'Last Lucifer Match' : 'Pendulum and Black Candles';
    return `${name} added to your gear (Yard)`;
  }
  return plan.msg || '';
}

export function occultCheck(seed, occult, dc = SEANCE_DC) {
  const r = rng(seed);
  const a = r.int(1, 6);
  const b = r.int(1, 6);
  const total = a + b + Math.max(0, Number(occult) || 0);
  return { dice: [a, b], occult: Math.max(0, Number(occult) || 0), total, dc, ok: total >= dc };
}

function tipEsc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function seanceStatValue(member, key) {
  return Math.max(0, Number(member?.stats?.[key]) || 0);
}

export function seanceSittingOccult(cult, member) {
  return seanceStatValue(member, 'occult') + occultBoon(cult);
}

export function seanceSuccessWays(occult, dc = SEANCE_DC) {
  const need = dc - Math.max(0, Number(occult) || 0);
  let ways = 0;
  for (let a = 1; a <= 6; a++) {
    for (let b = 1; b <= 6; b++) {
      if (a + b >= need) ways += 1;
    }
  }
  return ways;
}

export function seanceOddsLabel(occult, dc = SEANCE_DC) {
  const ways = seanceSuccessWays(occult, dc);
  if (ways >= 36) return 'certain — 36 in 36';
  if (ways <= 0) return 'no chance — 0 in 36';
  return `${ways} in 36 (${Math.round((ways / 36) * 100)}%)`;
}

function seanceTierName(member) {
  const id = member?.rarity || (member?.id === 'leader' ? 'rare' : '');
  return CONFIG.tiers.find(t => t.id === id)?.name || (id ? String(id) : 'Unranked');
}

function seanceRoleLine(member) {
  if (!member) return 'Follower';
  if (member.id === 'leader') return member.role || 'Cult Leader';
  if (member.spirit) return member.role || 'Cellar spirit';
  return member.role || 'Follower';
}

function seanceTraitLine(member) {
  if (!member) return '';
  if (member.quirk) return String(member.quirk);
  const perk = (member.perks || []).find(p => p?.name);
  return perk?.name ? String(perk.name) : '';
}

export function seanceFollowerTipData(member, cult) {
  const stats = Object.fromEntries(STAT_KEYS.map(k => [k, seanceStatValue(member, k)]));
  const bonus = occultBoon(cult);
  const sittingOccult = seanceSittingOccult(cult, member);
  return {
    kind: 'follower',
    id: member?.id || '',
    name: member?.name || 'Follower',
    tier: seanceTierName(member),
    role: seanceRoleLine(member),
    trait: seanceTraitLine(member),
    stats,
    bonus,
    sittingOccult,
    odds: seanceOddsLabel(sittingOccult),
    ways: seanceSuccessWays(sittingOccult),
    dc: SEANCE_DC,
  };
}

export function seanceRitualTipData(site, cult) {
  const bonus = occultBoon(cult);
  return {
    kind: 'ritual',
    id: site?.id || '',
    name: site?.name || 'this landmark',
    town: site?.town || '',
    dc: SEANCE_DC,
    requirement: `Dowsing Ouija Board: spell the spirit's name before each letter's candle runs out. Occult lengthens the candle and widens the dowsing.`,
    cost: 'No Cash. A shattered glass adds 18 Heat and rattles the sitter (−1 Allegiance). GOODBYE after a letter ends the sitting cleanly.',
    outcomes: 'A held sitting opens the Spirit Chase. Catch the named spirit and they join the hall. If they bolt, a consolation prize may still come off the sitting: a Mythic lead, Occult and Devotion, or rare occult kit.',
    bonus,
    bonusLine: bonus ? `This hall adds +${bonus} Occult to every sitting.` : 'No hall bonus on this sitting.',
  };
}

export function seanceFollowerTipHTML(member, cult) {
  const tip = seanceFollowerTipData(member, cult);
  const stats = STAT_KEYS.map(k => {
    const occult = k === 'occult' ? ' is-occult' : '';
    return `<span class="seance-tip-stat${occult}">${tipEsc(STAT_LABELS[k])} <b>${tip.stats[k]}</b></span>`;
  }).join('');
  const trait = tip.trait ? ` · ${tipEsc(tip.trait)}` : '';
  const bonus = tip.bonus
    ? `Sitting Occult ${tip.sittingOccult} (card ${tip.stats.occult} + hall bonus ${tip.bonus}).`
    : `Sitting Occult ${tip.sittingOccult}.`;
  return `<div class="seance-tip-kicker">Sitter</div>
    <div class="seance-tip-name">${tipEsc(tip.name)}</div>
    <div class="seance-tip-meta">${tipEsc(tip.tier)} · ${tipEsc(tip.role)}${trait}</div>
    <div class="seance-tip-stats">${stats}</div>
    <p class="seance-tip-line">${tipEsc(bonus)}</p>
    <p class="seance-tip-line">Occult drives the sitting. A longer candle and a wider dowsing: ${tipEsc(tip.odds)} on the old dice, and more time on the board.</p>`;
}

export function seanceRitualTipHTML(site, cult) {
  const tip = seanceRitualTipData(site, cult);
  const townAlreadyNamed = tip.town && String(tip.name).toLowerCase().includes(String(tip.town).toLowerCase());
  const place = tip.town && !townAlreadyNamed ? `${tipEsc(tip.name)} · ${tipEsc(tip.town)}` : tipEsc(tip.name);
  return `<div class="seance-tip-kicker">The sitting</div>
    <div class="seance-tip-name">${place}</div>
    <p class="seance-tip-line">${tipEsc(tip.requirement)}</p>
    <p class="seance-tip-line">${tipEsc(tip.cost)}</p>
    <p class="seance-tip-line">${tipEsc(tip.outcomes)}</p>
    <p class="seance-tip-line">${tipEsc(tip.bonusLine)}</p>`;
}

export function resolveSeance(cult, site, member, { day, now, outcome, word, found, omen } = {}) {
  if (!cult) return { ok: false, code: 'no_cult', msg: 'Create your cult first.' };
  if (!site) return { ok: false, code: 'site', msg: 'That place is not a seance site.' };
  if (!seanceUnlocked(cult, site.id)) return { ok: false, code: 'locked', msg: 'Uncover the landmark before you hold a seance there.' };
  if (!member) return { ok: false, code: 'member', msg: 'Pick a follower to sit the seance.' };
  const occult = (member.stats?.occult || 0) + occultBoon(cult);
  const roll = occultCheck(`seance:${cult.uid || 'cult'}:${site.id}:${member.id}:${day}`, occult, SEANCE_DC);
  const played = outcome === 'held' || outcome === 'botched' || outcome === 'partial';
  const success = played ? outcome === 'held' : roll.ok;
  const partial = outcome === 'partial';
  const held = [...(cult.seanceHeld || []), { siteId: site.id, memberId: member.id, day, ok: success, partial, word: word || null, found: found || 0, at: now }];
  if (success) {
    const r = rng(`seance-prize:${cult.uid || 'cult'}:${site.id}:${day}`);
    const pick = r();
    let reward;
    if (pick < 0.34) reward = { kind: 'lead', line: 'The sitting named a hidden spawn. A Mythic lead is written on the parish papers.' };
    else if (pick < 0.67) reward = { kind: 'blessing', occult: 1, devotion: 1, line: 'The landmark answered. Occult and Devotion both lift.' };
    else reward = { kind: 'gear', gearId: r() > 0.5 ? ALTAR_BURN_GEAR_ID : 'pendulum-candles', line: 'Something rare came up with the sitting: occult kit for the boot.' };
    const spelled = word ? ` The glass spelled the name ${word}.` : '';
    const flavour = omen || reward.line;
    return {
      ok: true,
      success: true,
      partial: false,
      roll,
      site,
      member,
      reward,
      word: word || null,
      found: found || (word ? String(word).length : 0),
      omen: flavour,
      cult: { ...cult, seanceHeld: held },
      msg: `${member.name} held the seance at ${site.name}.${spelled} ${flavour}`,
    };
  }
  if (partial) {
    const n = Math.max(0, Number(found) || 0);
    return {
      ok: true,
      success: false,
      partial: true,
      roll,
      site,
      member,
      word: word || null,
      found: n,
      cult: { ...cult, seanceHeld: held },
      msg: `${member.name} said GOODBYE at ${site.name} with ${n} letter${n === 1 ? '' : 's'} through. The sitting closed clean.`,
    };
  }
  const heat = applyHeatGain(cult, 18);
  const rattled = { id: member.id, allegiance: Math.max(1, (member.allegiance ?? 7) - 1) };
  const spelled = word ? ` The spirit was ${word}.` : '';
  return {
    ok: true,
    success: false,
    partial: false,
    roll,
    site,
    member,
    rattled,
    word: word || null,
    found: found || 0,
    bobbyHeat: heat.bobbyHeat,
    heatPending: heat.heatPending,
    cult: { ...cult, seanceHeld: held, bobbyHeat: heat.bobbyHeat, heatPending: heat.heatPending },
    msg: `${member.name} lost the sitting at ${site.name}.${spelled} Heat jumped, and the follower is rattled.`,
  };
}
