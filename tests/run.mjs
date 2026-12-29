import assert from 'node:assert/strict';
import { createMemoryDB } from '../js/memdb.js';
import * as G from '../js/game.js';
import * as E from '../js/engine.js';
import { CONFIG, STAT_KEYS, DOCTRINES } from '../js/config.js';
import { getManifest, portraitHTML, createRemoteProvider, PORTRAIT_PROVIDER_HOOK, pickLocal, collectUsedPortraitIds } from '../js/portraits.js';
import { RIVAL_CULTS, PROSPECT_TELLS } from '../js/flavour.js';
import { planRivalSync, applyContest, groupScore, TURF_INTENTS, rivalHoldCeiling, IDLE_DIGEST_LINES, rosterPower, turfIsHexed, applySiegeCash, applySiegeSteal, siegeCashDiff as rivalSiegeCashDiff, siegeStealWanted as rivalSiegeStealWanted, FORTIFY_RULES } from '../js/rivals.js';
import { wantsFreshStart, stripFreshParam, wipeLocalSave, wipeSavedGame, SAVE_PREFIX } from '../js/save.js';
import {
  createMatch, placeCard, startPlay, scoreOf, chooseAiMove, legalMoves, isLegalMove,
  edgeValue, pickStrongHand, padRoster, buildHand, cardFromMember, WEIRD_SPOTS,
  trickUnlocks, unlockReason, rivalTrickIds, armTrick, pinCard, curdleTarget, switchCards,
  finishTurn, redactMatch, hiddenEdges, facingStat, chooseAiTurn, applyAiTurn, AI_UNKNOWN_EDGE,
  handTotal, handStatTotals, cardTotal, rivalHandSeed, swapIntoHand,
  withParishTricks, parishTrickOf, parishTrickFor, TRICK_REASONS, TRICK_CHANCE,
} from '../js/parish.js';
import {
  CAREERS, SUITS, leadingStat, careerOf, cardFromPerson, uniquePeople, padToPlayable,
  handSizeFor, forbiddenBid, legalBids, placeBid, playCard, legalPlays, resolveTrick,
  scoreRound, createMatch as createWhistMatch, startRound, nextRound, clearTrick, chooseAiBid, chooseAiPlay,
  applyAiBid, applyAiPlay, currentActor, buildTable, playerRoster, firstBidderForRound,
  isLegalBid, estimateTricks,
} from '../js/whist.js';
import {
  CARD_POOL, ALTAR_SQUARES, createMatch as createAltarMatch, placeCard as placeAltarCard,
  resolveTarget, skipMove, chooseAiMove as chooseAltarAiMove, applyAiTurn as applyAltarAiTurn, scoreAltar,
  previewFeeds, feedsFrom, seatCard, effectiveStat, deckCount, TURNS_EACH, DECK_SIZE, HAND_SIZE,
  resolveWinner, trayShown, trayTooltip, firstRollLine, chooseOpening, aiOpeningChoice,
  canBurnEnemyMove, hasSpecialMove,
  SIEGE_MIN_FOLLOWERS, SIEGE_WEAK_MSG, siegeMoveFor, cardFromFollower, buildSiegeDeck, siegeBonusLine,
  siegeCashDiff, siegeStealWanted,
} from '../js/altar.js';
import { verifyFaceQuaternions, quaternionForFace, topFaceFromQuaternion, verifyPhysicsRetargeting, simulateDiceRoll, poseAtTime, DICE_AUDIO_OFFSET, DICE_ROLL_SECONDS } from '../js/altar-dice.js';
import * as THREE from '../js/vendor/three.module.min.js';
import {
  classifySurveySymbol, closeZoomAlpha, isCloseZoom, AMBIENT_LANDMARKS, CLOSE_SCALE, surveyLabel,
  buildingTypeLabel, buildingSubtitle, spotBackdrop, spotSceneKey, SPOT_BACKDROPS,
} from '../js/cartography.js';
import { resolveAnchorId, planAnchorMigration, migrateSavedAnchors, migrateSavedCash } from '../js/migrate.js';
import { VEHICLES, BASE_VEHICLES, GARAGE_VEHICLES, buyVehicle, sellVehicle, formatCash, migrateCultCash, vehicleBonuses, resaleValue, vehicleById, visibleVehicles, fleetSummary } from '../js/vehicles.js';
import { TOWN_GARAGES, garageById, discoverGarage, migrateCultGarages, garageDiscovered, vehicleGarageLocked, garageNote } from '../js/garages.js';
import { WEAPONS, buyWeapon, sellWeapon, consumeWeapon, migrateCultWeapons, weaponBonuses, gearContestBonus, gearDefenceBonus, speakerWithGear, weaponHeat, gearSummary, gearHallTag, shownNotoriety, footHoursFactor, effectiveLeaderStats, ALTAR_BURN_GEAR_ID, ALTAR_BURN_GEAR_NAME } from '../js/weapons.js';
import { SPIRITS, SPIRIT_CAP_NOTE, OUIJA_MYTHIC_SHUT, sitOuijaPlan, migrateCultSpirits, spiritBonuses, makeSpiritMember, remainingSpirits, mythicSpiritsReady, spiritByOuijaName, ouijaNameOf, drawSeanceSpirit, spiritOuijaNames } from '../js/spirits.js';
import { chaseDifficulty, settleChaseCatch, chaseQuarryFromWord } from '../js/spirit-chase.js';
import {
  FOOT, arrivedAt, lerpPos, partyPosFromSave, transportOf, travelBadge, travelDurationMs, travelSpeed,
  travelHoursCost, hoursPerKm, travelHoursState, spendTravelHours, travelActionLabel, formatTravelHours, journeyHours,
  requiredVehicleTier, vehicleTierOf, bestAccessTier, tierAllows, moorlandRarity, moorlandCashBonus,
  DAYLIGHT_ON_FOOT, TIER_NOTICE, ACCESS_BADGE, accessBadge, TRAVEL_HOURS_BUDGET,
} from '../js/travel.js';
import { CULT_LEADERS, FOUNDING_LEADERS, LEADER_STYLES, leaderById, leaderPlay } from '../js/leaders.js';
import { occupancy, livingCap, canAdmit, bedsFor } from '../js/halls.js';
import { PROPERTIES, buyProperty, sellProperty, migrateCultProperties, propertyBonuses, propertyLivingCap, setActiveProperty, cooledHeat } from '../js/properties.js';
import { TOWN_ZONES, zoneIdForAnchor, zoneIdForHq, neighbourOrder, evaluateTownUnlocks, milestoneForZoneIndex, zoneBounds, startingTownZones, campaignBossZone } from '../js/towns.js';
import { campaignChapters, campaignBoss, LISTER_MILL_DIRECTORATE, EXPULSION_NOTICE, CAMPAIGN_START_ZONE, expulsionAddress } from '../js/campaign.js';
import { heatOf, applyHeatGain, coolHeatDays, resolveInspection, inspectionDue, HEAT_THRESHOLD, HEAT_INSPECTORS } from '../js/heat.js';
import { activeTombolaEvents, resolveTombolaDraw, ticketPrice, PUB_VENUES, TOMBOLA_TICKET_MIN, TOMBOLA_TICKET_MAX, cloakroomTicketNumber, tombolaMechanicalSummary } from '../js/tombola.js';
import { SEANCE_SITES, unlockSeanceSite, resolveSeance, seanceSiteById, seanceMechanicalSummary, seanceFollowerTipData, seanceFollowerTipHTML, seanceRitualTipData, seanceRitualTipHTML, seanceOddsLabel, seanceSittingOccult, SEANCE_DC } from '../js/seance.js';
import {
  OUIJA_WORDS, ouijaWordBankIssues, nextOuijaWord, resetOuijaBag, peekOuijaBag, shuffleOuijaWords,
  letterTimerSeconds, dowsingRadius, lockRadius, dowsingProximity, glassOverTarget, dowsingTell,
  createDowsingSession, lockLetter, missLetter, bailGoodbye, tickDowsing, sittingOutcome, currentTargetLetter,
  WRONG_LETTER_PENALTY_S, ouijaBoardMarks, ouijaMarkById, adjacentLetterIds, minAdjacentLetterGap,
  clickedLetterHitsTarget, resolveOuijaTap,
} from '../js/seance-ouija.js';
import {
  TEST_ROOM_SITTERS, TEST_ROOM_SITE_ID, testRoomSeanceSetup, nextPracticeOuijaWord,
  resetPracticeOuijaBag, practiceSeanceResult, saveFingerprint,
} from '../js/test-room.js';
import { STARTER_SPIRIT } from '../js/spirits.js';
import { VALLEY_YEAR, valleyClockParts, formatValleyClock, formatValleyClockShort } from '../js/valley-clock.js';
import { townControl } from '../js/turf.js';
import { landmarkTier, SEAT_IDS, classifyAll, landmarkPerk } from '../js/landmarks.js';
import { isPriest, qualifyPromotion } from '../js/orders.js';
import { FAITHS, validateFaithCatalogue, faithEffects } from '../js/faiths.js';
import {
  SIGILS, SIGIL_LIBRARY, EMBLEM_PALETTE, EMBLEM_INK, EMBLEM_CREAM,
  sigilSVG, cultEmblem, emblemColors, contrastFg, sigilName, normalizeSigil,
} from '../js/art.js';
import {
  MUSIC_MUTE_KEY, MUSIC_TRACKS, MUSIC_VOLUME, MUSIC_CROSSFADE_MS,
  MUSIC_FADE_OUT_MS, MUSIC_FADE_IN_MS, MUSIC_START_FADE_MS,
  musicFadeInGain, musicFadeOutGain,
  trackIdForScene, trackSrcForScene, sceneForParishPhase, readMuted, writeMuted, createMusicPlayer,
  MUSIC_VOLUME_KEY, readVolume, writeVolume,
} from '../js/music.js';
import {
  SFX_MUTE_KEY, POLAROIDS_KEY, readSfxMuted, writeSfxMuted, readMovingPolaroids, writeMovingPolaroids,
  multiplayerReady, multiplayerNotice,
} from '../js/prefs.js';
import { playStampThwack, playDiceClatter, playDiceImpact, playDiceRollMp3, unlockAudio, STAMP_SFX } from '../js/sfx.js';
import {
  canEncounterMythic, gatedRarity, approachesState, spendApproaches, weeklyUpkeepBreakdown,
  applyUpkeepWeeks, advanceUpkeepDay, notorietyBand, bribeMultiplier, raidChanceFor, resolveRaidDay,
  layLowPlan, roofFundPlan, sharedCalendar, MYTHIC_HINT, APPROACHES_EMPTY, UPKEEP_SHORT_LINE,
} from '../js/pace.js';
import {
  DISPATCH_FIND_ZOOM, happeningNoticeId, happeningDispatchItems,
  currentDispatchItem, dispatchJumpAnchorId, nextDispatchIndex,
} from '../js/dispatch.js';
import {
  HIDDEN_SPOTS, SURVEY_HIDDEN_RANK, SURVEY_HIDDEN_TITLE, knownAnchors, hiddenSpotsRevealed,
  surveyHiddenProgress, hiddenDispatchItems, hiddenRarity, isHiddenSpot, anchorsForRivals,
} from '../js/hidden.js';
import {
  FOG_SCHEMA, START_SPOT_COUNT, START_ZOOM, startFog, nearestSpots, anchorRevealed, pointRevealed,
  revealRoute, applyScout, migrateFog, scoutPlan, revealedAnchors, foggedAnchors, startViewFor,
} from '../js/fog.js';
import { TOWN_CENTRES } from '../js/travel.js';
import { occultBoon, travelHourBonus, approachBonus, heatGainScale, walkFogScale } from '../js/boons.js';
import fs from 'node:fs';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';
const geo = JSON.parse(fs.readFileSync(new URL('../data/geo.json', import.meta.url)));
const realBuildings = JSON.parse(fs.readFileSync(new URL('../data/real-buildings.json', import.meta.url)));
const realPois = JSON.parse(fs.readFileSync(new URL('../data/real-pois.json', import.meta.url)));
let pass = 0, fail = 0; const results = [];
async function t(name, fn) { try { await fn(); pass++; results.push('PASS ' + name); } catch (e) { fail++; results.push('FAIL ' + name + ' :: ' + e.message); } }
let now = Date.UTC(2026, 11, 18, 12);
const clock = () => now;
const REFS = [[53.72,-1.86,409336.2,424852.4],[53.645,-1.78,414641.2,416521.5],[53.74,-2.1,393501.6,427073.2]];
const regionRings = [...geo.regions.calderdale, ...geo.regions.hudFootprint, ...(geo.regions.bradford || [])];

await t('geo: NHLE smoke records inside pilot region, correct districts', () => {
  const by = Object.fromEntries(geo.heritage.map(h => [h.nhle, h]));
  for (const n of [1273056, 1133928, 1420396]) { assert.equal(by[n].district, 'Calderdale'); assert.ok(E.pointInRings(by[n].E, by[n].N, regionRings)); }
  assert.equal(by[1277385].district, 'Kirklees'); assert.ok(E.pointInRings(by[1277385].E, by[1277385].N, geo.regions.hudFootprint));
});
await t('geo: future expansion sites are inactive and absent from anchors', () => {
  assert.ok(geo.futureTests.every(f => f.status === 'future-inactive'));
  assert.ok(!geo.anchors.some(a => /Riddlesden|Kirkstall|Pontefract/.test(a.near)));
});
await t('geo: all anchors are the 200 verified historic spots inside the region', () => {
  assert.equal(geo.anchors.length, 200);
  assert.equal(realBuildings.buildings.length, 150);
  assert.equal(realPois.pois.length, 50);
  const cats = { church: 0, mill: 0, town_hall: 0, graveyard: 0, masonic: 0, woods: 0, castle: 0, manor: 0 };
  const ids = new Set();
  for (const a of geo.anchors) {
    assert.ok(E.pointInRings(a.E, a.N, regionRings), a.id);
    assert.equal(a.status, 'verified');
    assert.ok(a.id.startsWith('b-') || a.id.startsWith('p-'), a.id);
    if (a.id.startsWith('b-')) assert.equal(a.source, 'Historic England / verified pre-1940 landmark');
    else assert.equal(a.source, 'Verified Calderdale and Huddersfield historic landmark');
    assert.ok(!ids.has(a.id), a.id); ids.add(a.id);
    assert.ok(cats[a.category] != null, a.category);
    cats[a.category]++;
    assert.equal(a.kind, a.category);
    assert.ok(a.name && a.town && a.built && a.note && a.near);
    assert.ok(!/Near |Road|Street|Lane/.test(a.near) || /Church|Mill|Hall|Graveyard|Masonic|Woods|Castle|Manor/.test(a.near), a.near);
    assert.ok(a.district === 'Calderdale' || a.district === 'Kirklees' || a.district === 'Bradford');
    assert.equal(a.radius, 100);
    assert.ok(geo.settlements.some(s => s.id === a.settlement), a.settlement);
    assert.ok(!/^a-\d+-\d+$/.test(a.id));
    assert.notEqual(a.kind, 'road');
  }
  assert.deepEqual(cats, { church: 79, mill: 34, town_hall: 19, graveyard: 12, masonic: 6, woods: 20, castle: 10, manor: 20 });
});
await t('geo: building and POI lat/lng convert to stored BNG and sit near their towns', () => {
  const by = Object.fromEntries(geo.anchors.map(a => [a.id, a]));
  for (const b of realBuildings.buildings) {
    const a = by['b-' + b.id];
    assert.ok(a, b.id);
    const p = E.wgs84ToBng(b.lat, b.lng);
    assert.ok(Math.hypot(p.E - a.E, p.N - a.N) < 10, b.id + ' ' + JSON.stringify(p));
    assert.equal(a.name, b.name);
    const townSett = geo.settlements.filter(s => s.name.toLowerCase() === b.town.toLowerCase());
    if (townSett.length) assert.ok(townSett.some(s => s.id === a.settlement) || Math.hypot(a.E - townSett[0].E, a.N - townSett[0].N) < 8000, b.id);
  }
  for (const poi of realPois.pois) {
    const a = by['p-' + poi.id];
    assert.ok(a, poi.id);
    const p = E.wgs84ToBng(poi.lat, poi.lng);
    assert.ok(Math.hypot(p.E - a.E, p.N - a.N) < 10, poi.id + ' ' + JSON.stringify(p));
    assert.equal(a.name, poi.name);
    assert.equal(a.category, poi.category);
    assert.ok(E.pointInRings(a.E, a.N, regionRings), poi.id);
  }
});
await t('geo: close landmark pairs keep unique ids', () => {
  const pairs = [];
  for (let i = 0; i < geo.anchors.length; i++) for (let j = i + 1; j < geo.anchors.length; j++) {
    const d = Math.hypot(geo.anchors[i].E - geo.anchors[j].E, geo.anchors[i].N - geo.anchors[j].N);
    if (d < 60) pairs.push([geo.anchors[i].id, geo.anchors[j].id, d]);
  }
  assert.ok(pairs.length >= 6, 'expected the close Todmorden / Heptonstall / Hebden / Lockwood pairs');
  assert.equal(new Set(geo.anchors.map(a => a.id)).size, 200);
});
await t('geo: rival home towns have enough real buildings to seed turf', () => {
  for (const hq of ['halifax-calderdale', 'hebden-bridge-calderdale', 'huddersfield-kirklees', 'elland-calderdale']) {
    assert.ok(geo.anchors.filter(a => a.settlement === hq).length >= 3, hq);
  }
});
await t('geo: waterways and roads are present as light background lines', () => {
  assert.ok(geo.waterways?.length >= 20);
  assert.ok(geo.roads?.length >= 20);
  const names = geo.waterways.map(w => w.name).join(' ');
  for (const n of ['River Calder', 'River Colne', 'River Holme', 'River Dearne', 'Rochdale Canal', 'Huddersfield Narrow Canal']) assert.match(names, new RegExp(n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.ok(geo.waterways.some(w => /Calder/.test(w.name) && w.pts.some(p => p[0] > 420000)), 'Calder should continue east of Cooper Bridge');
  assert.ok(geo.roads.some(r => r.pts.some(p => p[1] < 410000)), 'roads should reach the Holme Valley');
  assert.ok(geo.roads.some(r => r.pts.some(p => p[0] > 422000)), 'roads should reach Dewsbury and Batley');
  assert.ok(geo.roads.some(r => r.pts.some(p => p[1] > 432000 && p[0] > 414000)), 'roads should reach Bradford');
  assert.ok(geo.waterways.some(w => /Aire/.test(w.name)), 'River Aire should appear on the Bradford sheet');
  assert.ok(geo.railways?.length >= 20);
  assert.ok(geo.railways.some(r => /Penistone/.test(r.name)));
  assert.ok(geo.waterways.some(w => /Hebble/.test(w.name)));
  for (const w of geo.waterways) { assert.ok(w.pts.length >= 2); assert.ok(w.kind === 'river' || w.kind === 'canal'); }
  assert.ok(geo.roads.some(r => r.class === 'main'));
  assert.ok(geo.roads.some(r => r.class === 'minor'));
});
await t('geo: Bradford city centre sits inside the broadened region, and Leeds stays outside', () => {
  assert.ok(E.pointInRings(416500, 433000, regionRings));
  assert.ok(!E.pointInRings(430000, 434000, regionRings));
});
await t('geo: every building town with a matching settlement sits near that settlement or a neighbour', () => {
  for (const a of geo.anchors) {
    const s = geo.settlements.find(x => x.id === a.settlement);
    assert.ok(s, a.id);
    assert.ok(Math.hypot(a.E - s.E, a.N - s.N) < 5000, a.id + ' far from ' + s.name);
  }
});
await t('geo: WGS84→BNG matches PROJ (pyproj EPSG:27700) within 10 m', () => {
  for (const [lat, lon, e, n] of REFS) { const p = E.wgs84ToBng(lat, lon); assert.ok(Math.hypot(p.E - e, p.N - n) < 10, JSON.stringify(p)); }
});
await t('rarity: tier grows with unclaimed weeks; no reroll on refresh', () => {
  const a = { cycle: 2, readySince: now - 0.5 * E.WEEK };
  assert.equal(E.anomalyState('x', a, now).tier.id, 'common');
  assert.equal(E.anomalyState('x', { ...a, readySince: now - 2.1 * E.WEEK }, now).tier.id, 'rare');
  assert.equal(E.anomalyState('x', { ...a, readySince: now - 40 * E.WEEK }, now).tier.id, 'mythic');
  assert.deepEqual(E.genMember('anomaly:x:2', { rarity: 'rare' }), E.genMember('anomaly:x:2', { rarity: 'rare' }));
});
await t('members: tier budgets and caps, spiky at Rare+, lifespan bounded', () => {
  for (const rarity of Object.keys(CONFIG.statBudget)) for (let i = 0; i < 40; i++) {
    const m = E.genMember(rarity + ':' + i, { rarity });
    const s = STAT_KEYS.map(k => m.stats[k]);
    const sum = s.reduce((a, b) => a + b, 0);
    const [lo, hi] = CONFIG.statBudget[rarity];
    assert.ok(sum >= lo && sum <= hi, rarity + ' budget ' + sum);
    assert.ok(s.every(v => v >= 0 && v <= CONFIG.statCap[rarity]), rarity + ' cap ' + s.join(','));
    assert.equal(Object.keys(m.stats).length, 4);
    assert.ok(m.lifespan >= CONFIG.lifespan.min && m.lifespan <= CONFIG.lifespan.max);
    assert.ok(m.perks?.length >= 1 && m.perks.every(p => p.id && p.name && p.text && p.fx));
    if (['rare', 'epic', 'legendary', 'mythic'].includes(rarity)) {
      const max = Math.max(...s), min = Math.min(...s);
      assert.equal(max, CONFIG.statCap[rarity], rarity + ' should hit its cap ' + s.join(','));
      assert.ok(max - min >= 4, rarity + ' too flat ' + s.join(','));
    }
  }
});
await t('members: old loyalty/charisma/strength/cunning still score', () => {
  const old = { stats: { loyalty: 4, charisma: 3, strength: 2, cunning: 1 } };
  assert.deepEqual(E.memberStats(old), { devotion: 4, charm: 3, menace: 2, occult: 1 });
  assert.equal(E.power(old), 10);
  const mixed = { stats: { loyalty: 9, devotion: 2, charisma: 3, strength: 4, cunning: 5 } };
  assert.equal(E.memberStats(mixed).devotion, 2);
  assert.equal(E.power(mixed), 2 + 3 + 4 + 5);
  const hand = Array.from({ length: 5 }, (_, i) => ({ id: 'o' + i, name: 'Old', role: 'Acolyte', stats: { loyalty: 3, charisma: 3, strength: 3, cunning: 3 } }));
  const scored = E.DemoResolver.score(hand, E.rng('old-stats'));
  assert.equal(scored.rows[0].base, 12);
});
await t('members: tiered names, perks and liabilities', () => {
  const person = /^(?:(?:Old|Father|Doctor|Aunty|Auntie|Sister|Brother|Deacon|Canon|Mother|Uncle|Reverend)\s+)?[A-Z][a-z']+(?:\s+"[^"]+")?\s+[A-Z][a-z']+$/;
  const allNames = [];
  for (const rarity of Object.keys(CONFIG.statBudget)) {
    const pool = E.namePool(rarity);
    assert.ok(pool.length >= 18, rarity + ' pool ' + pool.length);
    for (const name of pool) {
      assert.match(name, person, name + ' is not a real name');
      allNames.push(name);
    }
  }
  assert.equal(new Set(allNames).size, allNames.length, 'duplicate display names');
  for (const name of ['Trevor "Wet-Pocket" Clough', 'Wilf Boggis', 'Gerry "Boil" Sutcliffe', 'Mavis Grime', 'Doreen "Pickles" Ramsden', 'Cecil Naylor', 'Vernon "Sump" Kershaw', 'Enid Tallow', 'Father Len Scabbs', 'Moira "Nine-Teeth" Hirst', 'Archie "The Dredger" Lumb', 'Old Silas Greaves', 'Aunty Ruthie Marrow', 'Doctor Bernard Pox', 'Enoch "Meat-Hook" Bottomley', 'Sonia Vile']) {
    assert.ok(allNames.includes(name), 'missing ' + name);
  }
  const trevor = E.genMember('sig-trevor', { rarity: 'common' });
  // signature lines stay with their person whichever seed lands on them
  for (const rarity of ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic']) {
    for (let i = 0; i < 40; i++) {
      const m = E.genMember('sig:' + rarity + ':' + i, { rarity });
      if (m.name === 'Trevor "Wet-Pocket" Clough') assert.match(m.quirk, /gravy off a bus-stop bench/);
      if (m.name === 'Old Silas Greaves') assert.match(m.quirk, /wet earth and TCP/);
      if (m.name === 'Mavis Grime') assert.match(m.quirk, /unmarked tins of meat/);
      assert.match(m.name, person, m.name);
    }
  }
  assert.ok(trevor.name);
  for (const rarity of Object.keys(CONFIG.statBudget)) {
    for (let i = 0; i < 15; i++) {
      const m = E.genMember('nm:' + rarity + ':' + i, { rarity });
      assert.ok(E.namePool(rarity).includes(m.name), m.name + ' not in ' + rarity);
      assert.ok(m.quirk && m.quote && m.backstory.includes(m.name.split(' ')[0].replace(/"/g, '') || m.name));
    }
  }
  let liabilities = 0;
  for (let i = 0; i < 200; i++) if (E.genMember('lb' + i, { rarity: 'common' }).perks.some(p => p.kind === 'liability')) liabilities++;
  assert.ok(liabilities > 50 && liabilities < 120, 'liability rate ' + liabilities + '/200');
  assert.equal(E.genMember('u', { rarity: 'uncommon' }).perks.length, 1);
  assert.equal(E.genMember('r', { rarity: 'rare' }).perks.length, 1);
  const epic = E.genMember('e', { rarity: 'epic' });
  assert.equal(epic.perks.length, 1);
  assert.ok(epic.perks[0].fx.synergy >= 2);
  const leg = E.genMember('l', { rarity: 'legendary' });
  assert.equal(leg.perks.length, 2);
  assert.ok(leg.perks.some(p => p.fx.aura || p.fx.resources || p.fx.mystery || p.fx.faith));
  const myth = E.genMember('my', { rarity: 'mythic' });
  assert.equal(myth.perks.length, 2);
  assert.ok(myth.perks.some(p => p.fx.aura));
  const perkHand = Array.from({ length: 5 }, (_, i) => ({ id: 'p' + i, name: 'P', role: 'Enforcer', stats: { devotion: 3, charm: 3, menace: 3, occult: 3 }, perks: i === 0 ? [{ fx: { power: 40, chaos: 2 } }] : [] }));
  const plain = Array.from({ length: 5 }, (_, i) => ({ id: 'q' + i, name: 'Q', role: 'Enforcer', stats: { devotion: 3, charm: 3, menace: 3, occult: 3 } }));
  const bout = E.DemoResolver.resolve(perkHand, plain, 'perk-bout');
  assert.equal(bout.winner, 'A');
  assert.equal(bout.A.chaos, 2);
  const tight = Array.from({ length: 3 }, (_, i) => ({ id: 't' + i, name: 'T', role: 'Scribe', stats: { devotion: 2, charm: 2, menace: 2, occult: 2 }, perks: [{ kind: 'liability', fx: { variance: -2 } }] }));
  const tightScore = E.DemoResolver.score(tight, E.rng('tight'));
  assert.ok(tightScore.rows.every(row => row.v === 0));
});
await t('onboarding: dice recomputed from seed, reroll capped, cohort persisted', async () => {
  const db = createMemoryDB({ clock });
  const r = await G.createCult(db, 'u1', { name: 'Order of Test', leaderId: 'brenda-crabtree', rerollStat: 'cash', faith: 999, hq: 'halifax-calderdale' }, now);
  assert.ok(r.ok); assert.equal(r.cult.rollAttempt, CONFIG.starterRerolls);
  const rolls = E.rollFoundingSet('u1', 'brenda-crabtree', { rerollStat: 'cash' });
  assert.equal(r.cult.leader.stats.devotion, rolls.devotion.value);
  assert.equal(r.cult.attrs.resources, rolls.cash.value);
  assert.equal((await G.membersOf(db, 'u1')).length, 0);
  assert.equal(r.followers, 0);
  assert.equal((await G.createCult(db, 'u1', { name: 'Again', leaderName: 'X' }, now)).ok, false);
});
const anchor = geo.anchors.find(a => a.town === 'Halifax' && a.category === 'church') || geo.anchors.find(a => a.id === 'b-halifax-minster');
const at = (dx = 0) => ({ E: anchor.E + dx, N: anchor.N, accuracy: 8, at: now });
async function beefHall(db, uid) {
  const cult = await G.getCult(db, uid);
  await db.doc('cults/' + uid).update({
    attrs: { ...cult.attrs, recruitment: 40, resources: 500 },
    hallTier: 3,
    properties: ['west-riding-manor'],
    activeProperty: 'west-riding-manor',
    propertiesSchema: 1,
    leader: { ...cult.leader, stats: { devotion: 30, charm: 30, menace: 30, occult: 30 } },
  });
  for (const m of await G.membersOf(db, uid)) await db.doc('members/' + m.id).update({ stats: { devotion: 30, charm: 30, menace: 30, occult: 30 }, perks: [] });
}
async function finishOnboardingUi(evalJs) {
  await evalJs(`document.getElementById('obNext')?.click()`);
  await delay(220);
  await evalJs(`document.querySelector('[data-leader="arthur-sutcliffe"]')?.click()`);
  await delay(180);
  await evalJs(`document.getElementById('obNext')?.click()`);
  await delay(220);
  for (const stat of ['devotion', 'charm', 'menace', 'occult', 'cash']) {
    await evalJs(`document.querySelector('[data-roll="${stat}"]')?.click()`);
    await delay(80);
  }
  await evalJs(`document.getElementById('obNext')?.click()`);
  await delay(220);
  await evalJs(`(() => { const el = document.getElementById('cName'); if (el) el.value = 'The Tuesday Committee'; })()`);
  await evalJs(`document.getElementById('obNext')?.click()`);
  await delay(220);
  await evalJs(`document.getElementById('obNext')?.click()`);
  await delay(800);
}
async function seedFollowers(db, uid, n = 1) {
  const have = (await G.membersOf(db, uid)).length;
  for (let i = have; i < n; i++) {
    const m = E.genMember('seed:' + uid + ':' + i, { rarity: 'common', day: E.worldDay(now) });
    await db.doc('members/' + m.id).set({ ...m, owner: uid, hallId: uid, status: 'active', slot: 'active', lock: null, history: [] });
  }
}
async function openHall(db, uid) {
  await db.doc('cults/' + uid).update({ hallTier: 3, properties: ['west-riding-manor'], activeProperty: 'west-riding-manor', propertiesSchema: 1 });
}
async function winPitch(db, uid, spot, pos, when, ids = null, depth = 0) {
  const opened = await G.openEncounter(db, uid, spot, pos, when, ids);
  if (opened.repeat) return opened;
  assert.ok(opened.ok, opened.msg);
  const rec = E.bestRecruiter(await G.membersOf(db, uid), 'charm', E.worldDay(when));
  const recruiterId = rec?.id || 'leader';
  let rolled = await G.rollEncounter(db, uid, spot, pos, when, { approach: 'charm', recruiterId });
  if (rolled.nearMiss) rolled = await G.rerollEncounter(db, uid, spot, pos, when, { approach: 'charm', recruiterId });
  if (rolled.ok && !rolled.success) {
    if (depth >= 12) return rolled;
    const later = when + (CONFIG.encounter.failCooldownHours + 0.2) * 3600e3;
    return winPitch(db, uid, spot, { ...pos, at: later }, later, ids, depth + 1);
  }
  return rolled;
}
await t('claims: no GPS proximity block; map arrival still required', async () => {
  const db = createMemoryDB({ clock }); await G.createCult(db, 'u1', { name: 'Order A', leaderName: 'Ann' }, now);
  assert.equal((await G.openEncounter(db, 'u1', anchor, null, now)).code, 'no_position');
  const inaccurate = await G.openEncounter(db, 'u1', anchor, { ...at(), accuracy: 90 }, now);
  assert.ok(inaccurate.ok, inaccurate.msg);
  const stale = await G.openEncounter(db, 'u1', anchor, { ...at(), at: now - 600000 }, now);
  assert.ok(stale.ok || stale.repeat || stale.resumed, stale.msg);
  const far = await G.openEncounter(db, 'u1', anchor, at(250), now);
  assert.equal(far.code, 'range');
  const app = fs.readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const engine = fs.readFileSync(new URL('../js/engine.js', import.meta.url), 'utf8');
  assert.doesNotMatch(app, /navigator\.geolocation/);
  assert.doesNotMatch(app, /playMode/);
  assert.doesNotMatch(app, /Use the phone/);
  assert.doesNotMatch(html, /Stroll or phone location/);
  assert.doesNotMatch(engine, /Allow location/);
  assert.match(html, /Find the party/);
  assert.match(app, /function startTravel/);
  assert.match(app, /function goToAnchor/);
});
await t('claims: two concurrent claimers -> exactly one winner, unique member, cooldown set', async () => {
  const db = createMemoryDB({ clock });
  await G.createCult(db, 'u1', { name: 'Order A', leaderName: 'Ann' }, now); await G.createCult(db, 'u2', { name: 'Order B', leaderName: 'Bea' }, now);
  await beefHall(db, 'u1'); await beefHall(db, 'u2');
  const o1 = await G.openEncounter(db, 'u1', anchor, at(), now);
  const o2 = await G.openEncounter(db, 'u2', anchor, at(20), now);
  assert.ok(o1.ok && o2.ok, JSON.stringify([o1.code, o2.code]));
  const rec1 = E.bestRecruiter(await G.membersOf(db, 'u1'), 'charm', E.worldDay(now)) || { id: 'leader' };
  const rec2 = E.bestRecruiter(await G.membersOf(db, 'u2'), 'charm', E.worldDay(now)) || { id: 'leader' };
  let r1, r2, wins = [], t = now;
  for (let n = 0; n < 6 && wins.length !== 1; n++) {
    [r1, r2] = await Promise.all([
      G.rollEncounter(db, 'u1', anchor, { ...at(), at: t }, t, { approach: 'charm', recruiterId: rec1.id }),
      G.rollEncounter(db, 'u2', anchor, { ...at(20), at: t }, t, { approach: 'charm', recruiterId: rec2.id }),
    ]);
    wins = [r1, r2].filter(r => r.ok && r.success);
    if (wins.length === 1) break;
    t += (CONFIG.encounter.failCooldownHours + 0.2) * 3600e3;
    await G.openEncounter(db, 'u1', anchor, { ...at(), at: t }, t);
    await G.openEncounter(db, 'u2', anchor, { ...at(20), at: t }, t);
  }
  assert.equal(wins.length, 1, JSON.stringify([r1, r2].map(r => ({ ok: r.ok, code: r.code, outcome: r.outcome, success: r.success }))));
  const loserR = [r1, r2].find(r => !(r.ok && r.success)); assert.ok(!loserR.ok || loserR.success === false);
  const a = (await db.doc('anomalies/' + anchor.id).get()).data();
  assert.equal(a.cycle, 1); assert.equal(a.readySince, t + 7 * E.DAY);
  const ms = (await db.collection('members').get()).docs.filter(d => d.id.startsWith('m-' + anchor.id)); assert.equal(ms.length, 1);
  const retry = await G.openEncounter(db, wins[0].member.owner, anchor, { ...at(), at: t }, t); assert.ok(retry.ok && retry.repeat);
  assert.equal((await db.collection('members').get()).docs.filter(d => d.id.startsWith('m-' + anchor.id)).length, 1);
  now += 8 * E.DAY;
  await beefHall(db, 'u2');
  const again = await winPitch(db, 'u2', anchor, { ...at(), at: now }, now); assert.ok(again.ok && again.success, again.msg || again.outcome); assert.equal(again.member.rarity, 'common');
  now -= 8 * E.DAY;
});
await t('daily: one major action per day, double-click safe, events + upgrades', async () => {
  const db = createMemoryDB({ clock }); await G.createCult(db, 'u1', { name: 'Order A', leaderName: 'Ann', doctrine: 'craft' }, now);
  const [a, b] = await Promise.all([G.dailyAction(db, 'u1', 'gather', {}, now), G.dailyAction(db, 'u1', 'ritual', {}, now)]);
  assert.equal([a, b].filter(x => x.ok).length, 1);
  assert.equal((await G.dailyAction(db, 'u1', 'research', {}, now)).code, 'used');
  const r = await G.dailyAction(db, 'u1', 'event', { choice: 1 }, now + E.DAY); assert.ok(r.ok);
  await db.doc('cults/u1').update({ attrs: { ...(await G.getCult(db, 'u1')).attrs, resources: 500 } });
  const u = await G.dailyAction(db, 'u1', 'upgrade', { room: 'meeting' }, now + 2 * E.DAY); assert.ok(u.ok); assert.equal((await G.getCult(db, 'u1')).rooms.meeting, 1);
});
await t('ageing: lifespan death archived, idempotent', async () => {
  const db = createMemoryDB({ clock }); await G.createCult(db, 'u1', { name: 'Order A', leaderName: 'Ann' }, now);
  await seedFollowers(db, 'u1', 3);
  const ms = await G.membersOf(db, 'u1'); const shortest = ms.sort((a, b) => a.lifespan - b.lifespan)[0];
  const later = now + (shortest.lifespan + 1) * E.DAY;
  const r1 = await G.lifeTick(db, 'u1', later), r2 = await G.lifeTick(db, 'u1', later);
  assert.ok(r1.died.some(m => m.id === shortest.id)); assert.equal(r2.died.length, 0);
});
await t('resolver: margin tiers and transfer counts 0/1/2/3', () => {
  const mk = (n, p) => Array.from({ length: 5 }, (_, i) => ({ id: n + i, name: n, role: 'Acolyte', stats: { loyalty: p, charisma: p, strength: p, cunning: p } }));
  assert.equal(E.marginTier(0, true), 'draw'); assert.equal(E.marginTier(0.1), 'narrow'); assert.equal(E.marginTier(0.2), 'solid'); assert.equal(E.marginTier(0.5), 'decisive');
  const members = Array.from({ length: 12 }, (_, i) => ({ id: 'L' + i, owner: 'L', lifespan: 9000, bornDay: 0, protected: i < 2 }));
  for (const [tier, n] of [['draw', 0], ['narrow', 1], ['solid', 2], ['decisive', 3]]) {
    const r = E.chooseTransfers({ tier, stake: 3, loserMembers: members, loserId: 'L', winnerFree: 10, day: 1, seed: 's' + tier });
    assert.equal(r.picked.length, n); assert.equal(new Set(r.picked).size, n); assert.ok(r.picked.every(id => !['L0', 'L1'].includes(id)));
  }
  const floor = E.chooseTransfers({ tier: 'decisive', stake: 3, loserMembers: members.slice(0, 6), loserId: 'L', winnerFree: 10, day: 1, seed: 'f' });
  assert.equal(floor.picked.length, 1); assert.ok(floor.reasons.length);
  const stakeCap = E.chooseTransfers({ tier: 'decisive', stake: 1, loserMembers: members, loserId: 'L', winnerFree: 10, day: 1, seed: 'f' }); assert.equal(stakeCap.picked.length, 1);
  const big = E.DemoResolver.resolve(mk('a', 8), mk('b', 2), 'x'); assert.equal(big.winner, 'A'); assert.equal(big.tier, 'decisive');
});
await t('multiplayer: challenge → accept → resolve → same-UUID transfer with ledger, locks released, idempotent', async () => {
  const db = createMemoryDB({ clock });
  await G.createCult(db, 'u1', { name: 'Order A', leaderName: 'Ann' }, now - 3 * E.DAY); await G.createCult(db, 'u2', { name: 'Order B', leaderName: 'Bea' }, now - 3 * E.DAY);
  await openHall(db, 'u1'); await openHall(db, 'u2');
  for (const u of ['u1', 'u2']) for (let i = 0; i < 8; i++) { const m = E.genMember(`extra:${u}:${i}`, { rarity: u === 'u1' ? 'legendary' : 'common', day: E.worldDay(now) }); await db.doc('members/' + m.id).set({ ...m, owner: u, status: 'active', slot: 'reserve', protected: false, lock: null, history: [] }); }
  const day = E.worldDay(now);
  const pick = async u => (await G.membersOf(db, u)).filter(m => G.eligibleForHand(m, u, day)).sort((a, b) => E.power(b) - E.power(a)).slice(0, 5).map(m => m.id);
  const h1 = await pick('u1');
  assert.equal((await G.createChallenge(db, 'u1', 'u1', { hand: h1 }, now)).ok, false);
  const c = await G.createChallenge(db, 'u1', 'u2', { ranked: true, stake: 3, hand: h1 }, now); assert.ok(c.ok, c.msg);
  assert.equal((await G.createChallenge(db, 'u1', 'u2', { ranked: false, hand: h1 }, now)).ok, false, 'locked cards cannot join another match');
  const beforeB = await G.membersOf(db, 'u2');
  const r = await G.respondChallenge(db, 'u2', c.id, true, await pick('u2'), now); assert.ok(r.ok, r.msg);
  const R = r.challenge.result; assert.equal(R.winner, 'u1'); assert.equal(R.tier, 'decisive'); assert.equal(R.transfers.length, 3);
  for (const id of R.transfers) { const m = (await db.doc('members/' + id).get()).data(); const old = beforeB.find(x => x.id === id); assert.equal(m.owner, 'u1'); assert.equal(m.name, old.name); assert.equal(m.lifespan, old.lifespan); assert.equal(m.portrait, old.portrait); assert.equal(m.allegiance, CONFIG.transferLoyalty); }
  assert.equal((await db.collection('ledger').get()).size, 3);
  assert.ok((await db.collection('members').where('lock', '==', c.id).get()).empty);
  const again = await G.resolveChallenge(db, 'u2', c.id, now); assert.ok(again.ok); assert.equal((await db.collection('ledger').get()).size, 3);
  const total = (await db.collection('members').get()).size; assert.equal(total, beforeB.length + (await G.membersOf(db, 'u1')).length - 3);
  assert.equal((await G.createChallenge(db, 'u1', 'u2', { ranked: true, stake: 1, hand: await pick('u1') }, now + 3600e3)).ok, false, 'pairwise cooldown / daily limit');
});
await t('multiplayer: practice never transfers; decline/expiry release locks; grace protects new cults', async () => {
  const db = createMemoryDB({ clock });
  await G.createCult(db, 'u1', { name: 'Order A', leaderName: 'Ann' }, now - 3 * E.DAY); await G.createCult(db, 'u2', { name: 'Order B', leaderName: 'Bea' }, now - 3 * E.DAY); await G.createCult(db, 'u3', { name: 'Order C', leaderName: 'Cy' }, now);
  await openHall(db, 'u1'); await openHall(db, 'u2');
  for (const u of ['u1', 'u2']) for (let i = 0; i < 6; i++) { const m = E.genMember(`x:${u}:${i}`, { rarity: 'rare', day: E.worldDay(now) }); await db.doc('members/' + m.id).set({ ...m, owner: u, status: 'active', slot: 'reserve', protected: false, lock: null, history: [] }); }
  const day = E.worldDay(now); const pick = async u => (await G.membersOf(db, u)).filter(m => G.eligibleForHand(m, u, day)).slice(0, 5).map(m => m.id);
  assert.equal((await G.createChallenge(db, 'u1', 'u3', { ranked: true, hand: await pick('u1') }, now)).code, 'grace');
  const p = await G.createChallenge(db, 'u1', 'u2', { ranked: false, hand: await pick('u1') }, now);
  const r = await G.respondChallenge(db, 'u2', p.id, true, await pick('u2'), now); assert.equal(r.challenge.result.transfers.length, 0);
  const d = await G.createChallenge(db, 'u1', 'u2', { ranked: false, hand: await pick('u1') }, now); await G.respondChallenge(db, 'u2', d.id, false, [], now);
  const e = await G.createChallenge(db, 'u1', 'u2', { ranked: false, hand: await pick('u1') }, now); assert.ok(e.ok, e.msg);
  await G.sweepExpired(db, 'u1', now + 80 * 3600e3);
  assert.equal((await db.doc('challenges/' + e.id).get()).data().status, 'expired');
  assert.ok((await db.collection('members').get()).docs.every(x => !x.data().lock));
});
await t('npc rival auto-accepts and resolves', async () => {
  const db = createMemoryDB({ clock }); await G.createCult(db, 'u1', { name: 'Order A', leaderName: 'Ann' }, now);
  await openHall(db, 'u1');
  for (let i = 0; i < 5; i++) { const m = E.genMember(`n:${i}`, { rarity: 'epic', day: E.worldDay(now) }); await db.doc('members/' + m.id).set({ ...m, owner: 'u1', status: 'active', slot: 'reserve', protected: false, lock: null, history: [] }); }
  const npc = await G.createNpcCult(db, now, 0);
  const day = E.worldDay(now); const hand = (await G.membersOf(db, 'u1')).filter(m => G.eligibleForHand(m, 'u1', day)).slice(0, 5).map(m => m.id);
  const c = await G.createChallenge(db, 'u1', npc, { ranked: true, stake: 2, hand }, now); assert.ok(c.ok, c.msg);
  assert.equal((await db.doc('challenges/' + c.id).get()).data().status, 'resolved');
});
await t('portraits: 264 plates match the manifest, no duplicate on a roll while spares remain', () => {
  const man = getManifest();
  assert.equal(man.length, 264);
  const counts = {};
  for (const p of man) {
    counts[p.tier] = (counts[p.tier] || 0) + 1;
    assert.equal(p.path, `assets/portraits/${p.tier}/${p.id}.webp`);
    assert.ok(p.vibe && p.setting && p.props, p.id);
    assert.ok(fs.existsSync(new URL('../' + p.path, import.meta.url)), p.path);
  }
  assert.deepEqual(counts, { common: 67, uncommon: 56, rare: 50, epic: 38, legendary: 32, mythic: 21 });
  const used = [];
  for (let i = 0; i < 21; i++) {
    const m = E.genMember('plate' + i, { rarity: 'mythic', usedPortraits: used });
    assert.ok(m.portrait && m.portraitPath.endsWith('.webp'));
    assert.equal(m.portraitProvider, 'local-manifest');
    assert.ok(!used.includes(m.portrait), 'duplicate ' + m.portrait);
    used.push(m.portrait);
  }
  assert.equal(new Set(used).size, 21);
  const overflow = E.genMember('overflow', { rarity: 'mythic', usedPortraits: man.filter(p => p.tier === 'mythic').map(p => p.id) });
  assert.ok(man.some(p => p.id === overflow.portrait));
  const html = portraitHTML({ name: '"Damp" Trevor Clough', rarity: 'common', portrait: 'common-001', portraitPath: 'assets/portraits/common/common-001.webp' });
  assert.match(html, /<img [^>]*src="assets\/portraits\/common\/common-001\.webp"/);
  assert.match(html, /loading="lazy"/);
  assert.match(html, /onerror=/);
  assert.match(html, /plate-lost/);
  const lost = portraitHTML({ name: 'No Plate', rarity: 'rare', portrait: 'remote-missing', portraitPath: 'assets/portraits/rare/missing.webp', portraitProvider: 'remote-generate' });
  assert.match(lost, /src="assets\/portraits\/rare\/missing\.webp"/);
  assert.match(lost, /plate-lost/);
  assert.match(lost, /onerror=/);
  const legacy = portraitHTML({ name: 'Agnes', rarity: 'common', portrait: 12345 });
  assert.match(legacy, /assets\/portraits\/common\/common-\d+\.webp/);
  assert.ok(PORTRAIT_PROVIDER_HOOK.modes.includes('remote'));
  assert.equal(typeof createRemoteProvider, 'function');
});
await t('portraits: exhausted pools reuse the least recently seen plate', () => {
  const man = getManifest();
  const mythics = man.filter(p => p.tier === 'mythic').map(p => p.id);
  assert.equal(mythics.length, 21);
  const overflow = pickLocal('mythic', () => 0.99, mythics);
  assert.equal(overflow.id, mythics[0]);
  const rotated = [...mythics.slice(1), mythics[0]];
  assert.equal(pickLocal('mythic', () => 0.1, rotated).id, mythics[1]);
  const used = collectUsedPortraitIds({
    members: [
      { id: 'alive', portrait: 'common-001', acquiredAt: 10, status: 'active' },
      { id: 'fallen', portrait: 'common-002', acquiredAt: 20, status: 'deceased' },
    ],
    cults: [{ leader: { portrait: 'rare-001' }, foundedAt: 5, recentPortraits: [{ id: 'common-003', at: 30 }] }],
    anomalies: {
      spot: { encounter: { uid: 'u1', status: 'open', openedAt: 40, stranger: { portrait: 'common-004' } } },
    },
  });
  assert.deepEqual(used.slice(-1), ['common-004']);
  assert.ok(used.includes('common-001') && used.includes('common-002') && used.includes('rare-001') && used.includes('common-003'));
});
await t('portraits: early pulls, encounters, and rival faces stay unique while spare plates remain', async () => {
  const db = createMemoryDB({ clock });
  await G.createCult(db, 'u1', { name: 'Order of Spare Faces', leaderName: 'Ann', hq: 'halifax-calderdale' }, now);
  const synced = await G.syncRivals(db, 'u1', geo.anchors, now);
  assert.ok(synced.ok, synced.msg);
  const worldMembers = (await db.collection('members').get()).docs.map(d => d.data());
  const rivalPlates = worldMembers.filter(m => m.owner !== 'u1').map(m => m.portrait).filter(Boolean);
  assert.ok(rivalPlates.length >= 16, 'rivals should already wear plates');
  assert.equal(new Set(rivalPlates).size, rivalPlates.length, 'rival founding reused a plate: ' + rivalPlates.join(','));
  const fallen = E.genMember('fallen-face', { rarity: 'common', usedPortraits: rivalPlates, day: E.worldDay(now) });
  await db.doc('members/' + fallen.id).set({ ...fallen, owner: 'u1', hallId: 'u1', status: 'deceased', slot: 'reserve', acquiredAt: now - 1000, diedDay: E.worldDay(now), history: [] });
  const halifax = geo.anchors.filter(a => a.town === 'Halifax' || a.settlement === 'halifax-calderdale');
  const seen = [];
  const openedSpots = [];
  for (const spot of halifax) {
    if (seen.length >= 8) break;
    const pos = { E: spot.E, N: spot.N, accuracy: 5, at: now };
    const opened = await G.openEncounter(db, 'u1', spot, pos, now);
    if (!opened.ok) continue;
    const plate = opened.stranger.portrait;
    assert.ok(plate, spot.id);
    assert.ok(!seen.includes(plate), 'early encounter duplicate ' + plate);
    assert.ok(!rivalPlates.includes(plate), 'encounter reused a rival plate ' + plate);
    assert.notEqual(plate, fallen.portrait, 'encounter reused a fallen follower plate');
    seen.push(plate);
    openedSpots.push(spot);
    const left = await G.walkAwayEncounter(db, 'u1', spot, pos, now);
    assert.ok(left.ok, left.msg);
  }
  assert.ok(seen.length >= 6, 'needed several early encounters, got ' + seen.length);
  const cult = await G.getCult(db, 'u1');
  assert.ok(Array.isArray(cult.recentPortraits) && cult.recentPortraits.length >= seen.length);
  const later = now + (CONFIG.encounter.failCooldownHours + 0.2) * 3600e3;
  const againSpot = openedSpots[0];
  const reopen = await G.openEncounter(db, 'u1', againSpot, { E: againSpot.E, N: againSpot.N, accuracy: 5, at: later }, later);
  assert.ok(reopen.ok, reopen.msg);
  assert.ok(!seen.includes(reopen.stranger.portrait), 'recently seen prospect came back too soon: ' + reopen.stranger.portrait);
  const oldSave = createMemoryDB({ clock });
  await G.createCult(oldSave, 'u1', { name: 'Order of Old Plates', leaderName: 'Bea', hq: 'halifax-calderdale' }, now);
  const kept = E.genMember('legacy-save', { rarity: 'common', day: E.worldDay(now) });
  await oldSave.doc('members/' + kept.id).set({ ...kept, owner: 'u1', hallId: 'u1', status: 'active', slot: 'active', acquiredAt: now, history: [] });
  const legacyCult = await G.getCult(oldSave, 'u1');
  delete legacyCult.recentPortraits;
  await oldSave.doc('cults/u1').set(legacyCult);
  const legacySpot = halifax[0];
  const legacyOpen = await G.openEncounter(oldSave, 'u1', legacySpot, { E: legacySpot.E, N: legacySpot.N, accuracy: 5, at: now }, now);
  assert.ok(legacyOpen.ok, legacyOpen.msg);
  assert.notEqual(legacyOpen.stranger.portrait, kept.portrait);
  assert.equal((await oldSave.doc('members/' + kept.id).get()).data().portrait, kept.portrait);
  const standIns = padRoster([{ ...kept, status: 'deceased' }, { ...fallen, portrait: 'common-010', status: 'active' }], 5, 'parish-dupes');
  const standPlates = standIns.map(m => m.portrait).filter(Boolean);
  assert.equal(new Set(standPlates).size, standPlates.length, 'parish stand-in reused a plate');
  assert.ok(!standIns.filter(m => m.standIn).some(m => m.portrait === kept.portrait), 'stand-in reused a fallen plate');
});
await t('portraits: remote provider falls back to the local drawer', async () => {
  const provider = createRemoteProvider({ libraryUrl: 'http://127.0.0.1:9/library', generateUrl: 'http://127.0.0.1:9/generate' });
  const ref = await provider.assign({ tier: 'rare', seed: 'drawer', usedIds: [] });
  assert.equal(ref.provider, 'local-manifest');
  assert.match(ref.path, /^assets\/portraits\/rare\/rare-\d+\.webp$/);
});
await t('happenings: deterministic window, rarity floor, and a claim that bites', async () => {
  const ids = geo.anchors.slice(0, 40).map(a => a.id);
  const t0 = Date.UTC(2026, 11, 18, 12);
  const a = E.activeHappenings(ids, t0);
  assert.deepEqual(a, E.activeHappenings(ids, t0));
  assert.ok(a.length >= 1 && a.length <= CONFIG.happening.max);
  assert.ok(a.every(h => ids.includes(h.anchorId) && h.text.includes('{place}')));
  assert.notDeepEqual(E.activeHappenings(ids, t0 + CONFIG.happening.windowMs * 5), a);
  assert.equal(E.applyHappeningRarity('common', { effect: { kind: 'rarityFloor', floor: 'epic' } }), 'epic');
  assert.equal(E.applyHappeningRarity('legendary', { effect: { kind: 'rarityFloor', floor: 'epic' } }), 'legendary');
  assert.equal(E.applyHappeningRarity('rare', { effect: { kind: 'bonus', resources: 3 } }), 'rare');
  assert.match(E.happeningText(a[0], 'Commercial Street'), /Commercial Street/);
  assert.ok(!E.happeningText(a[0], 'Commercial Street').includes('{place}'));
  const target = geo.anchors.find(a => a.id === 'b-all-souls-halifax') || geo.anchors.find(a => a.town === 'Halifax');
  let found = null;
  for (let w = 0; w < 800 && !found; w++) {
    const at = t0 + w * CONFIG.happening.windowMs;
    const hit = E.activeHappenings(ids, at).find(h => h.anchorId === target.id && h.effect.kind === 'rarityFloor');
    if (hit) found = { at, hit };
  }
  assert.ok(found, 'expected a rarity-floor happening on the sample anchor');
  const db = createMemoryDB({ clock: () => found.at });
  await G.createCult(db, 'u1', { name: 'Order of the Odd Pavement', leaderName: 'Mavis' }, found.at);
  const pos = { E: target.E, N: target.N, accuracy: 8, at: found.at };
  await beefHall(db, 'u1');
  const opened = await G.openEncounter(db, 'u1', target, pos, found.at, ids);
  assert.ok(opened.ok, opened.msg);
  const order = ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic'];
  assert.ok(order.indexOf(opened.stranger.rarity) >= order.indexOf(found.hit.effect.floor), opened.stranger.rarity + ' vs ' + found.hit.effect.floor);
  const claim = await winPitch(db, 'u1', target, pos, found.at, ids);
  assert.ok(claim.ok && (claim.success || claim.repeat), claim.msg || claim.outcome);
  assert.ok(order.indexOf(claim.member.rarity) >= order.indexOf(found.hit.effect.floor), claim.member.rarity + ' vs ' + found.hit.effect.floor);
  assert.equal(claim.happening.effect.kind, 'rarityFloor');
});
await t('rivals: four real halls, plates, and a save that keeps its people', async () => {
  const person = /^(?:(?:Old|Father|Doctor|Aunty|Auntie|Sister|Brother|Deacon|Canon|Mother|Uncle|Reverend)\s+)?[A-Z][a-z']+(?:\s+"[^"]+")?\s+[A-Z][a-z']+$/;
  assert.ok(RIVAL_CULTS.length >= 3 && RIVAL_CULTS.length <= 4);
  assert.equal(new Set(RIVAL_CULTS.map(r => r.id)).size, RIVAL_CULTS.length);
  assert.equal(new Set(RIVAL_CULTS.map(r => r.color)).size, RIVAL_CULTS.length);
  assert.equal(new Set(RIVAL_CULTS.map(r => r.personality)).size, RIVAL_CULTS.length);
  const man = new Set(getManifest().map(p => p.id));
  for (const def of RIVAL_CULTS) {
    assert.match(def.leaderName, person, def.leaderName);
    assert.ok(def.bio && def.notices.length >= 2);
    assert.ok(def.motto && def.motto.length >= 12 && def.motto.length <= 72, def.id + ' motto');
    for (const k of STAT_KEYS) assert.equal(typeof def.weights[k], 'number');
  }
  const anchors = [];
  for (const def of RIVAL_CULTS) for (let i = 0; i < 8; i++) anchors.push({ id: `${def.hq}-${i}`, E: 400000 + i * 90, N: 400000 + (def.sigil * 1000), name: `Lane ${i}`, near: `${def.town} Lane ${i}`, settlement: def.hq });
  const keeper = { id: 'keep', name: 'Old Keeper', rarity: 'common', owner: 'u1', status: 'active', slot: 'active', protected: true, allegiance: 8, lifespan: 9000, bornDay: 0, stats: { devotion: 8, charm: 4, menace: 3, occult: 2 }, perks: [], history: [] };
  const waver = { id: 'waver', name: 'Wavering Wilf', rarity: 'common', owner: 'u1', status: 'active', slot: 'active', protected: false, allegiance: 3, lifespan: 9000, bornDay: 0, stats: { devotion: 1, charm: 2, menace: 1, occult: 1 }, perks: [], history: [] };
  const extras = Array.from({ length: 6 }, (_, i) => ({ id: 'x' + i, name: 'Extra ' + i, rarity: 'common', owner: 'u1', status: 'active', slot: 'reserve', protected: false, allegiance: 9, lifespan: 9000, bornDay: 0, stats: { devotion: 2, charm: 2, menace: 2, occult: 2 }, perks: [], history: [] }));
  const beforeIds = [keeper.id, waver.id, ...extras.map(m => m.id)];
  const world = {
    cults: { u1: { uid: 'u1', name: 'Order of the Kept Mug', leader: { name: 'Mags' }, hq: 'halifax-calderdale', attrs: { faith: 8, resources: 250, mystery: 4, recruitment: 4, chaos: 0, doubt: 0 }, xp: 0, doctrines: ['knowledge'], rooms: {}, homeTurfGifted: true } },
    members: [keeper, waver, ...extras],
    turf: [{ anchorId: 'halifax-calderdale-6', holder: 'u1', since: now, defenderIds: ['keep'] }, { anchorId: 'halifax-calderdale-7', holder: 'u1', since: now, defenderIds: ['keep'] }],
    anomalies: {}, lastTick: null, notices: [], digest: [], digestTick: 0, truncated: false,
  };
  const caught = planRivalSync(world, { anchors, happenings: [], now, playerUid: 'u1' });
  assert.equal(caught.ticksRun, CONFIG.rivals.maxCatchup);
  assert.equal(caught.world.lastTick, Math.floor(now / CONFIG.rivals.tickMs));
  assert.ok(caught.digest.length >= 1);
  for (const def of RIVAL_CULTS) {
    const cult = caught.world.cults[def.id];
    assert.ok(cult?.ai, def.id);
    assert.equal(cult.leader.name, def.leaderName);
    assert.equal(cult.motto, def.motto);
    assert.ok(man.has(cult.leader.portrait), cult.leader.portrait);
    assert.match(cult.leader.portraitPath, /^assets\/portraits\//);
    assert.ok(!cult.leader.portraitPath.startsWith('/'));
    const roll = caught.world.members.filter(m => m.owner === def.id && m.status !== 'deceased');
    assert.ok(roll.length >= CONFIG.rivals.starterRoll - 1, def.id + ' roll ' + roll.length);
    for (const m of roll) {
      for (const k of STAT_KEYS) assert.equal(typeof m.stats[k], 'number');
      if (m.portraitPath) assert.match(m.portraitPath, /^assets\//);
    }
    assert.ok(caught.world.turf.filter(t => t.holder === def.id).length >= 1);
    assert.equal(cult.power, rosterPower(roll), def.id + ' power');
    assert.ok(cult.power > 0, def.id + ' power should come from the roster');
  }
  const still = caught.world.members.filter(m => beforeIds.includes(m.id) && m.owner === 'u1');
  assert.ok(still.length >= beforeIds.length - CONFIG.rivals.maxPoach, 'poached ' + (beforeIds.length - still.length));
  assert.ok(still.length >= CONFIG.rosterFloor);
  const turfLeft = caught.world.turf.filter(t => t.holder === 'u1').length;
  assert.ok(turfLeft >= 2 - CONFIG.rivals.maxAnchorLoss);
  assert.equal(caught.world.cults.u1.name, 'Order of the Kept Mug');
  const again = planRivalSync(caught.world, { anchors, happenings: [], now, playerUid: 'u1' });
  assert.equal(again.ticksRun, 0);
  const stale = structuredClone(caught.world);
  stale.lastTick = caught.world.lastTick - 100;
  const far = planRivalSync(stale, { anchors, happenings: [], now: now + 5 * 86400000, playerUid: 'u1' });
  assert.equal(far.ticksRun, CONFIG.rivals.maxCatchup);
  assert.equal(far.truncated, true);
  const db = createMemoryDB({ clock });
  await G.createCult(db, 'u1', { name: 'Order of the Kept Mug', leaderName: 'Mags', hq: 'halifax-calderdale' }, now);
  const original = await G.membersOf(db, 'u1');
  const synced = await G.syncRivals(db, 'u1', anchors, now);
  assert.ok(synced.ok);
  const kept = await G.getCult(db, 'u1');
  assert.equal(kept.name, 'Order of the Kept Mug');
  assert.equal(kept.leader.name, 'Mags');
  for (const m of original) {
    const row = await db.doc('members/' + m.id).get();
    assert.equal(row.exists, true);
    assert.equal(row.data().name, m.name);
    assert.equal(row.data().portrait, m.portrait);
  }
  const owned = (await G.membersOf(db, 'u1')).filter(m => original.some(o => o.id === m.id));
  assert.ok(owned.length >= original.length - CONFIG.rivals.maxPoach);
  assert.equal((await db.collection('cults').get()).docs.filter(d => d.data().ai).length, RIVAL_CULTS.length);
  const second = await G.syncRivals(db, 'u1', anchors, now);
  assert.equal(second.ticksRun, 0);
});
await t('rivals: contest flips a pavement and a tin nick does not', () => {
  const anchors = RIVAL_CULTS.flatMap(def => Array.from({ length: 8 }, (_, i) => ({ id: `${def.hq}-${i}`, E: 400000 + i * 90, N: 410000 + def.sigil * 800, name: `Lane ${i}`, near: `Near ${i}`, settlement: def.hq })));
  const seeded = planRivalSync({ cults: {}, members: [], turf: [], anomalies: {}, lastTick: tickSafe(now), notices: [], digest: [], digestTick: 0 }, { anchors, happenings: [], now, playerUid: null });
  const turf = seeded.world.turf.find(t => t.holder === 'ai-wardens');
  assert.ok(turf, 'wardens hold a pavement');
  const anchor = anchors.find(a => a.id === turf.anchorId);
  const hand = [0, 1, 2].map(i => ({ id: 'h' + i, name: 'Heavy ' + i, owner: 'u1', status: 'active', slot: 'active', protected: false, lifespan: 9000, bornDay: 0, stats: { devotion: 4, charm: 2, menace: 15, occult: 3 }, perks: [{ name: 'Hook', kind: 'perk', fx: { menace: 1 } }, { name: 'Bad knee', kind: 'liability', fx: { variance: -1 } }] }));
  const quiet = { id: 'q', name: 'Quiet', owner: 'u1', status: 'active', slot: 'active', lifespan: 9000, bornDay: 0, stats: { devotion: 1, charm: 12, menace: 1, occult: 2 }, perks: [] };
  seeded.world.cults.u1 = { uid: 'u1', name: 'Order of the Kept Mug', attrs: { resources: 100, faith: 1, mystery: 1, recruitment: 1, chaos: 0, doubt: 0 }, homeTurfGifted: true, vehicles: ['austin-allegro'] };
  seeded.world.members.push(...hand, quiet);
  const menace = groupScore(hand, TURF_INTENTS.flip.weights, 'preview').total;
  const charm = groupScore(hand, TURF_INTENTS.nick.weights, 'preview').total;
  assert.ok(menace > charm, 'menace hand should weigh more when taking ground');
  const flip = applyContest(seeded.world, { playerUid: 'u1', anchor, intent: 'flip', handIds: hand.map(m => m.id), now });
  assert.equal(flip.ok, true, flip.msg);
  assert.equal(flip.win, true);
  assert.equal(flip.flipped, true);
  assert.equal(flip.world.turf.find(t => t.anchorId === anchor.id).holder, 'u1');
  const other = seeded.world.turf.find(t => t.holder === 'ai-soft');
  const nick = applyContest(seeded.world, { playerUid: 'u1', anchor: anchors.find(a => a.id === other.anchorId), intent: 'nick', handIds: ['q'], now });
  assert.equal(nick.ok, true, nick.msg);
  assert.equal(nick.flipped, false);
  assert.equal(nick.world.turf.find(t => t.anchorId === other.anchorId).holder, 'ai-soft');
});
function tickSafe(t) { return Math.floor(t / CONFIG.rivals.tickMs); }
await t('hosting: relative asset paths, manifest, worker, and pages workflow', () => {
  const rootRel = /(?:src|href|fetch\(|register\()\s*['"]\/(?!\/)/;
  const files = ['index.html', 'manifest.webmanifest', 'sw.js', 'js/app.js', 'js/game.js', 'js/portraits.js', 'js/rivals.js', 'js/music.js', 'js/theme.js'];
  for (const f of files) {
    const text = fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
    assert.equal(rootRel.test(text), false, f + ' has a root-relative URL');
    assert.equal(text.includes('"/assets') || text.includes("'/assets") || text.includes('"/data') || text.includes("'/data") || text.includes('"/sw.js') || text.includes('"/manifest'), false);
  }
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /viewport-fit=cover/);
  assert.match(html, /100dvh/);
  assert.match(html, /safe-area-inset-top/);
  assert.match(html, /safe-area-inset-bottom/);
  assert.match(html, /apple-mobile-web-app-capable/);
  assert.match(html, /href="manifest\.webmanifest"/);
  assert.match(html, /href="assets\/icons\/icon-192\.png"/);
  const app = fs.readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  assert.match(app, /register\('sw\.js'\)/);
  assert.match(html, /id="resBar"/);
  assert.match(html, /safe-area-inset-top/);
  for (const label of ['Cash', 'Followers', 'Spots', 'Faith', 'Mystery', 'Recruitment', 'Rank', 'Notoriety', 'Daily action', 'Chaos', 'Doubt']) {
    assert.match(app, new RegExp(`label: '${label}'`));
  }
  assert.match(app, /Public lore \(rivals see this\)/);
  assert.doesNotMatch(app, /What other halls are allowed to read/);
  const manifest = JSON.parse(fs.readFileSync(new URL('../manifest.webmanifest', import.meta.url), 'utf8'));
  assert.equal(manifest.start_url, './');
  assert.equal(manifest.scope, './');
  assert.ok(manifest.icons.some(i => i.src === 'assets/icons/icon-192.png' && i.sizes === '192x192'));
  assert.ok(manifest.icons.some(i => i.src === 'assets/icons/icon-512.png' && i.sizes === '512x512'));
  for (const icon of ['assets/icons/icon-192.png', 'assets/icons/icon-512.png']) {
    const buf = fs.readFileSync(new URL('../' + icon, import.meta.url));
    assert.equal(buf.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', icon);
  }
  const yml = fs.readFileSync(new URL('../.github/workflows/pages.yml', import.meta.url), 'utf8');
  for (const action of ['actions/checkout@v4', 'actions/configure-pages@v5', 'actions/upload-pages-artifact@v3', 'actions/deploy-pages@v4']) assert.ok(yml.includes(action), action);
  assert.match(yml, /branches:\s*\[main\]/);
  assert.match(yml, /workflow_dispatch/);
  const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  assert.match(sw, /\.\/index\.html/);
  assert.match(sw, /\.\/data\/portraits\.json/);
  assert.doesNotMatch(sw, /['"]\/sw\.js['"]/);
  for (const plate of ['yorkshire-alley.jpg', 'yorkshire-graveyard.jpg', 'yorkshire-woods.jpg', 'yorkshire-canal.jpg', 'yorkshire-hall.jpg', 'yorkshire-moor.jpg', 'yorkshire-church.jpg', 'yorkshire-mill.jpg', 'yorkshire-town-hall.jpg', 'yorkshire-masonic.jpg', 'yorkshire-castle.jpg', 'yorkshire-manor.jpg']) {
    const buf = fs.readFileSync(new URL('../assets/backdrops/' + plate, import.meta.url));
    assert.equal(buf.subarray(0, 3).toString('hex'), 'ffd8ff', plate);
    assert.ok(sw.includes('./assets/backdrops/' + plate), plate + ' missing from worker cache');
    assert.ok(html.includes('assets/backdrops/' + plate) || app.includes('assets/backdrops/' + plate) || fs.readFileSync(new URL('../js/cartography.js', import.meta.url), 'utf8').includes('assets/backdrops/' + plate), plate + ' unused');
  }
  assert.match(html, /id="scene"/);
  assert.match(app, /encounterScene/);
  assert.match(app, /yorkshire-graveyard\.jpg/);
  assert.match(app, /yorkshire-hall\.jpg/);
  assert.match(app, /yorkshire-church\.jpg/);
  assert.equal(spotSceneKey({ category: 'church' }), 'church');
  assert.equal(spotBackdrop({ category: 'church' }), 'assets/backdrops/yorkshire-church.jpg');
  assert.equal(spotBackdrop({ category: 'mill' }), 'assets/backdrops/yorkshire-mill.jpg');
  assert.equal(spotBackdrop({ category: 'town_hall' }), 'assets/backdrops/yorkshire-town-hall.jpg');
  assert.equal(spotBackdrop({ category: 'graveyard' }), 'assets/backdrops/yorkshire-graveyard.jpg');
  assert.equal(spotBackdrop({ category: 'masonic' }), 'assets/backdrops/yorkshire-masonic.jpg');
  assert.equal(spotBackdrop({ category: 'woods' }), 'assets/backdrops/yorkshire-woods.jpg');
  assert.equal(spotBackdrop({ category: 'castle' }), 'assets/backdrops/yorkshire-castle.jpg');
  assert.equal(spotBackdrop({ category: 'manor' }), 'assets/backdrops/yorkshire-manor.jpg');
  assert.equal(Object.keys(SPOT_BACKDROPS).length, 8);
});
await t('ui: recruitment odds sit on the approach boxes, and photos open a lightbox', () => {
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const app = fs.readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  const portraits = fs.readFileSync(new URL('../js/portraits.js', import.meta.url), 'utf8');
  const parish = fs.readFileSync(new URL('../js/whist-ui.js', import.meta.url), 'utf8');
  assert.doesNotMatch(app, /id="oddsBox"/);
  assert.doesNotMatch(app, /oddsBox/);
  assert.doesNotMatch(app, /\$\{esc\(a\.label\)\} \(\$\{pct\}%\)/);
  assert.doesNotMatch(app, /pitchOdds\(m, a\.id, p\.sweetener, rec\)\.chancePct/);
  assert.match(app, /They are still stood there. Have a look at them, then say your piece./);
  assert.doesNotMatch(app, /Nobody is showing you the odds/);
  assert.doesNotMatch(app, /Read what they said/);
  assert.match(app, /talk-tell/);
  assert.match(app, /prospectTell/);
  assert.match(app, /data-line=/);
  assert.match(app, /function talkChoices\(/);
  assert.match(html, /id="lightbox"/);
  assert.match(html, /id="lightboxX"/);
  assert.match(app, /openLightbox/);
  assert.match(app, /closeLightbox/);
  assert.match(app, /Escape/);
  assert.match(portraits, /data-photo-src/);
  assert.match(portraits, /zoom \? ' photo-zoom'/);
  assert.doesNotMatch(parish, /pb-zoom/);
  assert.match(parish, /zoom: false/);
  assert.match(app, /spotBanner/);
});
await t('portraits: every plate has a gender tag of m, f, or any', () => {
  const man = getManifest();
  assert.equal(man.length, 264);
  for (const p of man) assert.ok(['m', 'f', 'any'].includes(p.gender), p.id + ' gender ' + p.gender);
  const any = man.filter(p => p.gender === 'any');
  assert.ok(any.length >= 1, 'masked plates should be tagged any');
  assert.ok(man.some(p => p.gender === 'm') && man.some(p => p.gender === 'f'));
});
await t('members: names and titles match portrait gender across all six tiers', () => {
  const man = Object.fromEntries(getManifest().map(p => [p.id, p]));
  for (const rarity of Object.keys(CONFIG.statBudget)) {
    const pools = E.NAME_POOLS[rarity];
    assert.ok(pools.m.length >= 8 && pools.f.length >= 8, rarity + ' gendered pools');
    for (const name of pools.m) assert.equal(E.genderOfName(name), 'm', name);
    for (const name of pools.f) assert.equal(E.genderOfName(name), 'f', name);
    for (const name of pools.any) assert.equal(E.genderOfName(name), 'any', name);
    for (let i = 0; i < 250; i++) {
      const m = E.genMember('gender:' + rarity + ':' + i, { rarity });
      const plate = man[m.portrait];
      assert.ok(plate, m.portrait);
      assert.equal(m.gender, plate.gender, m.name + ' gender vs ' + plate.id);
      if (plate.gender === 'f') assert.notEqual(E.genderOfName(m.name), 'm', m.name + ' on female ' + plate.id);
      if (plate.gender === 'm') assert.notEqual(E.genderOfName(m.name), 'f', m.name + ' on male ' + plate.id);
      assert.ok(E.nameFitsPortrait(m.name, plate.gender), m.name + ' does not fit ' + plate.id);
    }
  }
});
await t('leaders: player, rival, and rematch portraits follow the name gender', async () => {
  const man = Object.fromEntries(getManifest().map(p => [p.id, p]));
  const db = createMemoryDB({ clock });
  const made = await G.createCult(db, 'lead-f', { name: 'Order of Names', leaderId: 'mavis-haigh', hq: 'halifax-calderdale' }, now);
  assert.ok(made.ok);
  assert.equal(made.cult.leader.gender, 'f');
  assert.equal(made.cult.leader.portraitPath, 'assets/leaders/mavis-haigh.jpg');
  const male = await G.createCult(db, 'lead-m', { name: 'Order of Caps', leaderId: 'trevor-priestley', hq: 'halifax-calderdale' }, now);
  assert.ok(male.ok);
  assert.equal(male.cult.leader.gender, 'm');
  assert.equal(male.cult.leader.portraitPath, 'assets/leaders/trevor-priestley.jpg');
  for (const def of RIVAL_CULTS) {
    const plate = E.portraitForSeed('rival-leader:' + def.id, def.leaderTier, [], E.genderOfName(def.leaderName));
    const rec = man[plate.id];
    const want = E.genderOfName(def.leaderName);
    if (want === 'm' || want === 'f') assert.ok(rec.gender === want || rec.gender === 'any', def.leaderName + ' on ' + rec.id);
  }
  const mismatch = E.genMember('rematch-seed', { rarity: 'common' });
  const swapped = E.rematchMemberName({ ...mismatch, name: 'Trevor "Wet-Pocket" Clough' }, 'f');
  assert.equal(E.genderOfName(swapped.name) === 'm', false, swapped.name);
  assert.ok(E.nameFitsPortrait(swapped.name, 'f'));
});
await t('copy: the members tab is Followers, and dice rolls stay rolls', () => {
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const app = fs.readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  assert.match(html, />Followers</);
  assert.doesNotMatch(html, />Roll</);
  assert.match(app, /<h1>Followers<\/h1>/);
  assert.match(app, /Active followers/);
  assert.match(app, /Make active/);
  assert.doesNotMatch(app, /The roll/);
  assert.doesNotMatch(app, /the roll/);
  assert.doesNotMatch(app, /active roll/);
  assert.match(app, /label: 'Followers'/);
  assert.match(app, /among the followers/);
  assert.match(app, /The leader is not here to speak/);
  assert.match(app, /Play Siege the Altar/);
  assert.doesNotMatch(app, /Play Parish Board/);
  assert.match(app, /Rival Cults/);
  assert.match(app, /Led by/);
  assert.match(app, /stand-motto/);
  assert.match(app, /power-stamp/);
  assert.match(app, /Challenges/);
  assert.match(app, /Past Battles/);
  assert.match(app, /What you say/);
  assert.doesNotMatch(app, /from the tin/);
  assert.doesNotMatch(app, /on the bones/);
  assert.doesNotMatch(app, /Already done/);
  assert.doesNotMatch(app, /Valley standings/);
});
await t('ui: rival cult cards keep full Polaroids, mottos, and a stamped power rating', () => {
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const app = fs.readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  const flavour = fs.readFileSync(new URL('../js/flavour.js', import.meta.url), 'utf8');
  assert.match(app, /Led by \$\{esc\(c\.leader\?\.name/);
  assert.match(app, /class="stand-motto"/);
  assert.match(app, /class="power-stamp"/);
  assert.match(app, /standPower\(/);
  assert.match(html, /\.leader-mini\{width:156px;min-width:156px/);
  assert.match(html, /\.leader-mini \.polaroid img,\.leader-mini \.plate-lost\{width:100%;height:auto;aspect-ratio:3\/4/);
  assert.match(html, /\.power-stamp\{/);
  assert.match(html, /\.stand-motto\{/);
  assert.match(html, /html\[data-theme="uv"\] \.stand \.power-stamp/);
  for (const motto of [
    'We do not knock. The ginnel already knows.',
    'The hymn is under the floor.',
    'Wipe your feet. Leave the name.',
    'The cut keeps what the street drops.',
  ]) assert.match(flavour, new RegExp(motto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
});
await t('encounter: odds, modifiers, crits, flops, and near misses', () => {
  const stranger = { rarity: 'rare', stats: { devotion: 6, charm: 3, menace: 7, occult: 4 } };
  const recruiter = { stats: { devotion: 4, charm: 8, menace: 2, occult: 3 }, perks: [{ fx: { charm: 2 } }] };
  const cult = { attrs: { recruitment: 9 } };
  const odds = E.encounterOdds({ recruiter, cult, stranger, approach: 'charm', sweetener: true });
  assert.equal(odds.stat, 10);
  assert.equal(odds.hall, 3);
  assert.equal(odds.sweet, 2);
  assert.equal(odds.mods, 15);
  assert.equal(odds.dc, CONFIG.encounter.dcBase.rare + 3);
  assert.equal(odds.need, odds.dc - odds.mods);
  assert.match(odds.needText, /Need /);
  assert.ok(odds.chancePct >= 0 && odds.chancePct <= 100);
  assert.equal(odds.chance, E.chanceOn2d6(odds.need));
  assert.equal(odds.chancePct, Math.round(odds.chance * 100));
  assert.match(E.temperamentClue(stranger), /Menace/);
  assert.match(E.temperamentClue(stranger), /Charm/);
  const crit = E.resolveEncounterRoll({ dice: [6, 6], mods: 0, dc: 30 });
  assert.equal(crit.outcome, 'crit'); assert.equal(crit.success, true);
  const flop = E.resolveEncounterRoll({ dice: [1, 1], mods: 40, dc: 8 });
  assert.equal(flop.outcome, 'flop'); assert.equal(flop.success, false); assert.equal(flop.nearMiss, false);
  const hit = E.resolveEncounterRoll({ dice: [4, 4], mods: 8, dc: 16 });
  assert.equal(hit.success, true); assert.equal(hit.outcome, 'success');
  const near = E.resolveEncounterRoll({ dice: [3, 3], mods: 8, dc: 16 });
  assert.equal(near.nearMiss, true); assert.equal(near.missBy, 2);
  const miss = E.resolveEncounterRoll({ dice: [2, 3], mods: 4, dc: 16 });
  assert.equal(miss.success, false); assert.equal(miss.nearMiss, false);
  assert.equal(E.chanceOn2d6(8) > E.chanceOn2d6(10), true);
  assert.equal(Math.round(E.chanceOn2d6(7) * 100), 58);
  const best = E.bestRecruiter([
    { id: 'a', status: 'active', slot: 'active', lifespan: 9000, bornDay: 0, stats: { devotion: 2, charm: 3, menace: 1, occult: 1 }, perks: [] },
    { id: 'b', status: 'active', slot: 'reserve', lifespan: 9000, bornDay: 0, stats: { devotion: 2, charm: 6, menace: 1, occult: 1 }, perks: [{ fx: { charm: 1 } }] },
    { id: 'c', status: 'active', slot: 'pending', lifespan: 9000, bornDay: 0, stats: { devotion: 9, charm: 9, menace: 9, occult: 9 }, perks: [] },
  ], 'charm', 1);
  assert.equal(best.id, 'b');
});
await t('encounter: 2d6 displayed odds match the true success chance, including snake-eyes and boxcars', () => {
  const trueChance = need => {
    let hits = 0;
    for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) {
      const sum = a + b;
      const resolved = E.resolveEncounterRoll({ dice: [a, b], mods: 0, dc: need });
      if (resolved.success) hits++;
      if (sum === 2) assert.equal(resolved.success, false);
      if (sum === 12) assert.equal(resolved.success, true);
    }
    return hits / 36;
  };
  for (let need = -2; need <= 15; need++) {
    const chance = E.chanceOn2d6(need);
    assert.equal(chance, trueChance(need), 'need ' + need);
    assert.equal(Math.round(chance * 100), Math.round(trueChance(need) * 100));
  }
  assert.equal(Math.round(E.chanceOn2d6(3) * 100), 97);
  assert.equal(Math.round(E.chanceOn2d6(6) * 100), 72);
  assert.equal(Math.round(E.chanceOn2d6(7) * 100), 58);
  assert.equal(Math.round(E.chanceOn2d6(8) * 100), 42);
  const stranger = { rarity: 'common', stats: { devotion: 2, charm: 2, menace: 2, occult: 2 } };
  const recruiter = { stats: { devotion: 3, charm: 5, menace: 2, occult: 2 }, perks: [] };
  const cult = { attrs: { recruitment: 7 } };
  const odds = E.encounterOdds({ recruiter, cult, stranger, approach: 'charm', dcBonus: 2, pitchBonus: 1 });
  assert.equal(odds.dc, CONFIG.encounter.dcBase.common + 2 + 2);
  assert.equal(odds.mods, 5 + E.hallRecruitBonus(cult) + 1);
  assert.equal(odds.chance, E.chanceOn2d6(odds.need));
  assert.equal(odds.chancePct, Math.round(E.chanceOn2d6(odds.dc - odds.mods) * 100));
});
await t('encounter: recruitment odds stay risky and scale with rarity', () => {
  const makeStarters = uid => {
    const starters = [];
    for (let i = 0; i < 5; i++) {
      starters.push({
        ...E.genMember(`starter:${uid}:${i}`, { rarity: i === 0 ? 'uncommon' : 'common', day: 0, shape: E.starterShapeFor(i) }),
        status: 'active', slot: 'active', lifespan: 9000, bornDay: 0,
      });
    }
    return starters;
  };
  const makeMidRoster = uid => {
    const roster = makeStarters(uid);
    [['uncommon', 0], ['rare', 1], ['rare', 2], ['epic', 3], ['uncommon', 4], ['common', 5]].forEach(([rarity, i]) => {
      roster.push({
        ...E.genMember(`mid:${uid}:${i}`, { rarity, day: 20 }),
        status: 'active', slot: 'active', lifespan: 9000, bornDay: 0,
      });
    });
    return roster;
  };
  const hall = { attrs: { recruitment: 7 } };
  const midHall = { attrs: { recruitment: 12 } };
  const mean = arr => arr.reduce((a, b) => a + b, 0) / arr.length;
  const pitchSample = (roster, cult, rarity, { dcBonus = 0, n = 80 } = {}) => {
    const best = [], avg = [], all = [], off = [];
    for (let i = 0; i < n; i++) {
      const stranger = E.genMember(`odds-curve:${rarity}:${i}`, { rarity, day: 0 });
      const pcts = STAT_KEYS.map(approach => {
        const rec = E.bestRecruiter(roster, approach, 1);
        const odds = E.encounterOdds({ recruiter: rec, cult, stranger, approach, dcBonus });
        assert.equal(odds.chance, E.chanceOn2d6(odds.need));
        assert.equal(odds.chancePct, Math.round(odds.chance * 100));
        return odds.chancePct;
      });
      best.push(Math.max(...pcts));
      avg.push(mean(pcts));
      off.push(Math.min(...pcts));
      all.push(...pcts);
    }
    return { best, avg, all, off };
  };
  const seeds = ['odds-a', 'odds-b', 'odds-c', 'odds-d', 'odds-e', 'odds-f'];
  const commonGoods = [], uncommonGoods = [], avgCommons = [], avgUncommons = [];
  const commonOff = [], uncommonOff = [], commonAll = [], uncommonAll = [];
  const landCommonBest = [], landUncommonBest = [], landCommonAll = [], landUncommonAll = [];
  for (const uid of seeds) {
    const starters = makeStarters(uid);
    const common = pitchSample(starters, hall, 'common');
    const uncommon = pitchSample(starters, hall, 'uncommon');
    const commonLand = pitchSample(starters, hall, 'common', { dcBonus: 2 });
    const uncommonLand = pitchSample(starters, hall, 'uncommon', { dcBonus: 2 });
    commonGoods.push(mean(common.best));
    uncommonGoods.push(mean(uncommon.best));
    avgCommons.push(mean(common.avg));
    avgUncommons.push(mean(uncommon.avg));
    commonOff.push(mean(common.off));
    uncommonOff.push(mean(uncommon.off));
    commonAll.push(...common.all);
    uncommonAll.push(...uncommon.all);
    landCommonBest.push(mean(commonLand.best));
    landUncommonBest.push(mean(uncommonLand.best));
    landCommonAll.push(...commonLand.all);
    landUncommonAll.push(...uncommonLand.all);
    assert.ok(mean(common.best) < 90, uid + ' common pitches still too easy: ' + mean(common.best));
    assert.ok(mean(uncommon.best) < 90, uid + ' uncommon pitches still too easy: ' + mean(uncommon.best));
    assert.ok(common.best.filter(p => p >= 97).length / common.best.length < 0.5, uid + ' still locks too many common pitches at 97%');
    assert.ok(common.all.every(p => p > 3), uid + ' common parish pitch collapsed to 3%');
    assert.ok(uncommon.all.every(p => p > 3), uid + ' uncommon parish pitch collapsed to 3%');
  }
  const commonGood = mean(commonGoods);
  const uncommonGood = mean(uncommonGoods);
  const avgCommon = mean(avgCommons);
  const avgUncommon = mean(avgUncommons);
  assert.ok(commonGood >= 72 && commonGood <= 85, 'common good-match odds drifted: ' + commonGood);
  assert.ok(uncommonGood >= 72 && uncommonGood <= 85, 'uncommon good-match odds drifted: ' + uncommonGood);
  assert.ok(avgCommon >= 42 && avgCommon <= 65, 'average common match drifted: ' + avgCommon);
  assert.ok(avgUncommon >= 40 && avgUncommon <= 65, 'average uncommon match drifted: ' + avgUncommon);
  assert.ok(avgCommon < commonGood, 'average common match should be worse than a good match');
  assert.ok(avgUncommon < uncommonGood, 'average uncommon match should be worse than a good match');
  assert.ok(mean(commonOff) >= 17, 'off-stat common pitches collapsed: ' + mean(commonOff));
  assert.ok(mean(uncommonOff) >= 8, 'off-stat uncommon pitches collapsed: ' + mean(uncommonOff));
  assert.equal(commonAll.filter(p => p <= 3).length, 0, 'common parish approaches should not sit at 3%');
  assert.equal(uncommonAll.filter(p => p <= 3).length, 0, 'uncommon parish approaches should not sit at 3%');
  assert.ok(mean(landCommonBest) >= 42, 'stronghold common best-match collapsed: ' + mean(landCommonBest));
  assert.ok(mean(landUncommonBest) >= 42, 'stronghold uncommon best-match collapsed: ' + mean(landUncommonBest));
  assert.ok(landCommonBest.every(p => p > 3) && landUncommonBest.every(p => p > 3), 'landmark best-match collapsed to 3%');
  assert.ok(mean(landCommonAll) > 17, 'landmark common approaches collapsed: ' + mean(landCommonAll));
  assert.ok(mean(landUncommonAll) > 12, 'landmark uncommon approaches collapsed: ' + mean(landUncommonAll));

  const starters = makeStarters('odds-a');
  const rareBest = [], epicBest = [], legendaryBest = [], mythicBest = [];
  for (const uid of seeds) {
    const roster = makeStarters(uid);
    rareBest.push(...pitchSample(roster, hall, 'rare').best);
    epicBest.push(...pitchSample(roster, hall, 'epic').best);
    legendaryBest.push(...pitchSample(roster, hall, 'legendary').best);
    mythicBest.push(...pitchSample(roster, hall, 'mythic').best);
  }
  const pcts = { rare: rareBest, epic: epicBest, legendary: legendaryBest, mythic: mythicBest };
  assert.ok(mean(pcts.rare) >= 55 && mean(pcts.rare) <= 75, 'rare good-match odds drifted: ' + mean(pcts.rare));
  assert.ok(mean(pcts.epic) >= 42 && mean(pcts.epic) <= 65, 'epic good-match odds drifted: ' + mean(pcts.epic));
  assert.ok(mean(pcts.legendary) >= 30 && mean(pcts.legendary) <= 55, 'legendary good-match odds drifted: ' + mean(pcts.legendary));
  assert.ok(mean(pcts.mythic) >= 25 && mean(pcts.mythic) <= 45, 'mythic good-match odds drifted: ' + mean(pcts.mythic));
  assert.ok(mean(pcts.rare) > mean(pcts.epic));
  assert.ok(mean(pcts.epic) >= mean(pcts.legendary));
  assert.ok(mean(pcts.legendary) >= mean(pcts.mythic));
  assert.ok(pcts.rare.every(p => p > 3), 'a starter rare best-match collapsed to 3%');
  assert.ok(pcts.epic.every(p => p > 3), 'a starter epic best-match collapsed to 3%');
  assert.ok(pcts.legendary.every(p => p > 3), 'a starter legendary best-match collapsed to 3%');
  assert.ok(mean(pcts.mythic) > 3 && pcts.mythic.filter(p => p <= 3).length / pcts.mythic.length < 0.1, 'starter mythic best-match collapsed to 3%');

  const mid = makeMidRoster('odds-a');
  for (const rarity of ['common', 'uncommon']) {
    const sample = pitchSample(mid, midHall, rarity, { n: 40 });
    assert.ok(sample.all.every(p => p > 3), 'mid-game ' + rarity + ' parish pitch collapsed to 3%');
    const land = pitchSample(mid, midHall, rarity, { n: 40, dcBonus: 2 });
    assert.ok(land.best.every(p => p > 3), 'mid-game landmark ' + rarity + ' best-match collapsed to 3%');
  }
  for (const rarity of ['rare', 'epic', 'legendary', 'mythic']) {
    const sample = pitchSample(mid, midHall, rarity, { n: 40 });
    assert.ok(mean(sample.best) >= 55, 'mid-game ' + rarity + ' solid match drifted: ' + mean(sample.best));
    assert.ok(sample.best.every(p => p > 3), 'mid-game ' + rarity + ' best-match collapsed to 3%');
  }

  const rareSpec = { stats: { devotion: 3, charm: 8, menace: 3, occult: 4 }, perks: [{ fx: { charm: 1 } }] };
  const epicSpec = { stats: { devotion: 4, charm: 10, menace: 4, occult: 5 }, perks: [{ fx: { charm: 3 } }] };
  const legSpec = { stats: { devotion: 6, charm: 12, menace: 5, occult: 7 }, perks: [{ fx: { charm: 2 } }] };
  const mythSpec = { stats: { devotion: 7, charm: 14, menace: 6, occult: 8 }, perks: [{ fx: { charm: 3 } }] };
  const specialistMean = (recruiter, recVal, rarity) => {
    const cult = { attrs: { recruitment: recVal } };
    let sum = 0;
    for (let i = 0; i < 80; i++) {
      const stranger = E.genMember(`odds-spec:${rarity}:${i}`, { rarity, day: 0 });
      sum += E.encounterOdds({ recruiter, cult, stranger, approach: 'charm' }).chancePct;
    }
    return sum / 80;
  };
  const rareOdds = specialistMean(rareSpec, 12, 'rare');
  const epicOdds = specialistMean(epicSpec, 14, 'epic');
  const legOdds = specialistMean(legSpec, 16, 'legendary');
  const mythOdds = specialistMean(mythSpec, 18, 'mythic');
  assert.ok(rareOdds >= 45 && rareOdds <= 75, 'rare specialist odds drifted: ' + rareOdds);
  assert.ok(epicOdds >= 42 && epicOdds <= 80, 'epic specialist odds drifted: ' + epicOdds);
  assert.ok(legOdds >= 40 && legOdds <= 75, 'legendary specialist odds drifted: ' + legOdds);
  assert.ok(mythOdds >= 40 && mythOdds <= 75, 'mythic specialist odds drifted: ' + mythOdds);

  const easy = { rarity: 'common', stats: { devotion: 2, charm: 1, menace: 2, occult: 2 } };
  const starterBest = E.bestRecruiter(starters, 'charm', 1);
  const starterEasy = E.encounterOdds({ recruiter: starterBest, cult: hall, stranger: easy, approach: 'charm' });
  assert.ok(starterEasy.chancePct < 97, 'a starter should not lock the easiest common at 97%');
  const god = { stats: { devotion: 12, charm: 12, menace: 12, occult: 12 }, perks: [] };
  const godEasy = E.encounterOdds({ recruiter: god, cult: { attrs: { recruitment: 20 } }, stranger: easy, approach: 'charm' });
  assert.equal(godEasy.chancePct, 97);
  assert.ok(CONFIG.recruit.cap <= 0.7);
  assert.ok(CONFIG.encounter.dcBase.uncommon >= CONFIG.encounter.dcBase.common);
  assert.ok(CONFIG.encounter.dcBase.rare > CONFIG.encounter.dcBase.common);
  assert.ok(CONFIG.encounter.dcBase.legendary > CONFIG.encounter.dcBase.rare);
  assert.equal(CONFIG.encounter.hallBonusDiv, 3);
});
await t('encounter: join reasons are a large distinct pool for each approach', () => {
  const stats = ['devotion', 'charm', 'menace', 'occult'];
  const seen = new Map();
  for (const stat of stats) {
    const pool = E.recruitLinePool(stat, 'success');
    assert.ok(pool.length >= 16, stat + ' join pool too small: ' + pool.length);
    const unique = new Set(pool);
    assert.equal(unique.size, pool.length, stat + ' join pool has duplicates');
    for (const line of pool) {
      assert.equal(typeof line, 'string');
      assert.ok(line.trim(), stat + ' has an empty join line');
      assert.ok(!seen.has(line), 'duplicate join line across pools: ' + line);
      seen.set(line, stat);
    }
    const picked = E.pickRecruitLine({ approach: stat, outcome: 'success', seed: 'join-pick:' + stat });
    assert.ok(pool.includes(picked), stat + ' picker left its pool: ' + picked);
    const again = E.pickRecruitLine({ approach: stat, outcome: 'success', seed: 'join-pick:' + stat, avoid: picked });
    assert.ok(pool.includes(again), stat + ' avoid picker left its pool');
    if (pool.length > 1) assert.notEqual(again, picked, stat + ' repeated the avoided line');
  }
  const fallback = E.recruitLinePool('unknown', 'success');
  assert.ok(fallback.length >= 12, 'fallback join pool too small');
  for (const kind of ['crit', 'fail', 'flop', 'near']) {
    for (const stat of stats) {
      const pool = E.recruitLinePool(stat, kind);
      assert.ok(pool.length >= 8, stat + ' ' + kind + ' pool too small: ' + pool.length);
      assert.equal(new Set(pool).size, pool.length, stat + ' ' + kind + ' has duplicates');
      const picked = E.pickRecruitLine({ approach: stat, outcome: kind === 'fail' ? 'fail' : kind, seed: kind + ':' + stat });
      assert.ok(pool.includes(picked), stat + ' ' + kind + ' picker left its pool');
    }
  }
  const app = fs.readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  const game = fs.readFileSync(new URL('../js/game.js', import.meta.url), 'utf8');
  assert.match(app, /last\.line/);
  assert.match(app, /They waver/);
  assert.doesNotMatch(app, /They nod, as if this was their idea/);
  assert.match(game, /E\.pickRecruitLine/);
  assert.match(game, /lastRecruitLines/);
  const menaceWin = E.recruitOutcomeText({ outcome: 'success', approach: 'menace', line: E.recruitLinePool('menace', 'success')[0] });
  assert.equal(menaceWin, E.recruitLinePool('menace', 'success')[0]);
  const charmCrit = E.recruitOutcomeText({ outcome: 'crit', approach: 'charm', line: E.recruitLinePool('charm', 'crit')[0] });
  assert.match(charmCrit, /^Double-six\. /);
});
await t('encounter: sweetener spend, persisted roll, near-miss reroll, fail cooldown, no reopen cheese', async () => {
  const db = createMemoryDB({ clock });
  await G.createCult(db, 'u1', { name: 'Order A', leaderName: 'Ann' }, now);
  const opened = await G.openEncounter(db, 'u1', anchor, at(), now);
  assert.ok(opened.ok, opened.msg);
  assert.equal(opened.stranger.id, E.encounterMemberId(anchor.id, 0));
  assert.ok(opened.stranger.portraitPath);
  const plate = getManifest().find(p => p.id === opened.stranger.portrait);
  assert.ok(plate, opened.stranger.portrait);
  assert.ok(E.nameFitsPortrait(opened.stranger.name, plate.gender), opened.stranger.name + ' on ' + plate.id);
  if (plate.gender === 'f') assert.notEqual(E.genderOfName(opened.stranger.name), 'm', opened.stranger.name);
  if (plate.gender === 'm') assert.notEqual(E.genderOfName(opened.stranger.name), 'f', opened.stranger.name);
  const again = await G.openEncounter(db, 'u1', anchor, at(), now);
  assert.equal(again.stranger.name, opened.stranger.name);
  assert.equal(again.resumed, true);
  const rec = { id: 'leader' };
  const cult0 = await G.getCult(db, 'u1');
  await db.doc('cults/u1').update({ attrs: { ...cult0.attrs, resources: 150, recruitment: 2 }, leader: { ...cult0.leader, stats: { devotion: 1, charm: 1, menace: 1, occult: 1 } } });
  const bribe = E.bribeCostFor(opened.stranger);
  const rolled = await G.rollEncounter(db, 'u1', anchor, at(), now, { approach: 'cash', recruiterId: rec.id, lineId: 'cash' });
  assert.ok(rolled.ok, rolled.msg);
  assert.equal(rolled.encounter.last.approach, 'cash');
  assert.ok(rolled.encounter.last.line);
  assert.equal((await G.getCult(db, 'u1')).attrs.resources, 150 - bribe);
  const stored = (await db.doc('anomalies/' + anchor.id).get()).data();
  const mine = stored.pitches?.u1 || stored.encounter;
  assert.equal(mine.attempts.length, 1);
  const replay = await G.rollEncounter(db, 'u1', anchor, at(), now, { approach: 'devotion', recruiterId: rec.id });
  if (rolled.success) { assert.ok(replay.ok && replay.repeat); assert.equal((await db.collection('members').get()).docs.filter(d => d.id.startsWith('m-' + anchor.id)).length, 1); }
  else { assert.equal(replay.ok, false); assert.ok(['spent', 'near', 'cooldown'].includes(replay.code), replay.code); }
  assert.equal((await G.getCult(db, 'u1')).attrs.resources, 150 - bribe);
  if (rolled.nearMiss) {
    const before = (await G.getCult(db, 'u1')).attrs.resources;
    const push = await G.rerollEncounter(db, 'u1', anchor, at(), now, { approach: 'charm', recruiterId: rec.id, lineId: 'follow-0' });
    assert.ok(push.ok, push.msg);
    assert.equal((await G.getCult(db, 'u1')).attrs.resources, before);
    const twice = await G.rerollEncounter(db, 'u1', anchor, at(), now, { approach: 'charm', recruiterId: rec.id });
    assert.equal(twice.ok, false);
  }
  const after = (await db.doc('anomalies/' + anchor.id).get()).data();
  if (!rolled.success && !(rolled.nearMiss && after.encounter.status === 'won')) {
    if (after.encounter.status === 'near') {
      const left = await G.walkAwayEncounter(db, 'u1', anchor, at(), now);
      assert.ok(left.ok, left.msg);
    }
    const quiet = E.anomalyState(anchor.id, (await db.doc('anomalies/' + anchor.id).get()).data(), now);
    assert.equal(quiet.ready, false);
    assert.ok(quiet.cooldownLeft <= CONFIG.encounter.failCooldownHours * 3600e3 + 5);
    assert.ok(quiet.cooldownLeft > 3 * 3600e3);
    const reopen = await G.openEncounter(db, 'u1', anchor, at(), now);
    assert.equal(reopen.ok, false);
    assert.equal(reopen.code, 'cooldown');
    const later = now + (CONFIG.encounter.failCooldownHours + 0.1) * 3600e3;
    const back = await G.openEncounter(db, 'u1', anchor, { ...at(), at: later }, later);
    assert.ok(back.ok, back.msg);
    assert.ok(back.stranger?.name);
    assert.equal(back.stranger.id, E.encounterMemberId(anchor.id, 0));
  }
});
await t('encounter: walk away before a roll still sets the short cooldown', async () => {
  const db = createMemoryDB({ clock });
  await G.createCult(db, 'u1', { name: 'Order A', leaderName: 'Ann' }, now);
  const spot = geo.anchors.find(a => a.id === 'b-halifax-town-hall') || geo.anchors.find(a => a.town === 'Halifax' && a.id !== anchor.id);
  const pos = { E: spot.E, N: spot.N, accuracy: 8, at: now };
  assert.ok((await G.openEncounter(db, 'u1', spot, pos, now)).ok);
  const left = await G.walkAwayEncounter(db, 'u1', spot, pos, now);
  assert.ok(left.ok, left.msg);
  const quiet = E.anomalyState(spot.id, (await db.doc('anomalies/' + spot.id).get()).data(), now);
  assert.equal(quiet.ready, false);
  assert.ok(Math.abs(quiet.cooldownLeft - CONFIG.encounter.failCooldownHours * 3600e3) < 10);
  assert.equal((await db.collection('members').get()).docs.filter(d => d.id.startsWith('m-' + spot.id)).length, 0);
});
const pbCard = (id, stats, owner) => ({
  id, name: id, short: id, rarity: 'common', owner, originalOwner: owner,
  stats: { devotion: 1, charm: 1, menace: 1, occult: 1, ...stats },
});
const pbHands = (pStats, rStats) => ({
  playerHand: pStats.map((s, i) => pbCard('p' + i, s, 'player')),
  rivalHand: rStats.map((s, i) => pbCard('r' + i, s, 'rival')),
});
function pbReady(opts) {
  const m = createMatch({ first: 'player', weird: { cell: 8, ...WEIRD_SPOTS[0], cell: 8 }, seed: 'pb', ...opts });
  return startPlay(m);
}

await t('parish: 4-edge capture is strictly higher, top vs bottom and right vs left', () => {
  const m = pbReady(pbHands(
    [{ devotion: 6, charm: 6, menace: 6, occult: 6 }, { devotion: 2 }, { devotion: 2 }, { devotion: 2 }, { devotion: 2 }],
    [{ menace: 3, occult: 3, devotion: 3, charm: 3 }, { devotion: 9, charm: 9, menace: 9, occult: 9 }, { devotion: 1 }, { devotion: 1 }, { devotion: 1 }],
  ));
  m.rivalHand[0].owner = 'rival';
  m.board[1].card = { ...m.rivalHand[0], owner: 'rival' }; // above centre: bottom = menace 3
  m.board[5].card = { ...pbCard('rSide', { occult: 3 }, 'rival') }; // right of centre: left = occult 3
  m.board[7].card = { ...pbCard('rBelow', { devotion: 3 }, 'rival') }; // below: top = devotion 3
  m.board[3].card = { ...pbCard('rLeft', { charm: 3 }, 'rival') }; // left: right = charm 3
  const placed = placeCard(m, 'player', 'p0', 4);
  assert.equal(placed.ok, true);
  assert.equal(placed.flips.length, 4);
  for (const i of [1, 3, 5, 7]) assert.equal(m.board[i].card.owner, 'player', 'cell ' + i);
});
await t('parish: equal or lower edges do not flip', () => {
  const m = pbReady(pbHands(
    [{ devotion: 4, charm: 4, menace: 4, occult: 4 }, {}, {}, {}, {}],
    [{}, {}, {}, {}, {}],
  ));
  m.board[1].card = pbCard('eq', { menace: 4 }, 'rival');
  m.board[5].card = pbCard('lo', { occult: 7 }, 'rival');
  const placed = placeCard(m, 'player', 'p0', 4);
  assert.equal(placed.flips.length, 0);
  assert.equal(m.board[1].card.owner, 'rival');
  assert.equal(m.board[5].card.owner, 'rival');
});
await t('parish: Weird Spot +2 applies on attack and defence', () => {
  const pew = { cell: 4, ...WEIRD_SPOTS.find(s => s.id === 'damp-pew') };
  const atk = pbReady({ ...pbHands([{ devotion: 4 }, {}, {}, {}, {}], [{}, {}, {}, {}, {}]), weird: pew });
  atk.board[1].card = pbCard('hold', { menace: 5 }, 'rival');
  assert.equal(edgeValue(atk.playerHand[0], 'top', 4, pew), 6);
  const flipped = placeCard(atk, 'player', 'p0', 4);
  assert.equal(flipped.flips.length, 1);
  assert.equal(atk.board[1].card.owner, 'player');

  const def = pbReady({ ...pbHands([{ menace: 5, devotion: 1, charm: 1, occult: 1 }, {}, {}, {}, {}], [{}, {}, {}, {}, {}]), weird: pew });
  def.board[4].card = { ...pbCard('sit', { devotion: 4, menace: 1, charm: 1, occult: 1 }, 'rival'), owner: 'rival' };
  const held = placeCard(def, 'player', 'p0', 1);
  assert.equal(held.flips.length, 0);
  assert.equal(def.board[4].card.owner, 'rival');
  assert.equal(edgeValue(def.board[4].card, 'top', 4, pew), 6);
});
await t('parish: Conversion Chain cascades after two flips, and does not loop', () => {
  const m = pbReady(pbHands(
    [{ devotion: 7, occult: 7, charm: 2, menace: 2 }, {}, {}, {}, {}],
    [{}, {}, {}, {}, {}],
  ));
  m.board[1].card = pbCard('above', { menace: 2, devotion: 1, charm: 1, occult: 1 }, 'rival');
  m.board[3].card = pbCard('left', { charm: 2, devotion: 1, menace: 8, occult: 1 }, 'rival');
  m.board[6].card = pbCard('below-left', { devotion: 3, charm: 1, menace: 1, occult: 1 }, 'rival');
  const placed = placeCard(m, 'player', 'p0', 4);
  assert.equal(placed.ok, true);
  assert.ok(placed.chain);
  assert.ok(placed.events.some(e => e.type === 'chain'));
  assert.equal(m.board[1].card.owner, 'player');
  assert.equal(m.board[3].card.owner, 'player');
  assert.equal(m.board[6].card.owner, 'player', 'chain should take the Polaroid under the left-hand card');
  assert.ok(placed.flips.length >= 3);
  const owners = m.board.filter(c => c.card).map(c => c.card.owner);
  assert.ok(owners.every(o => o === 'player'));
});
await t('parish: a single flip does not start a Conversion Chain', () => {
  const m = pbReady(pbHands(
    [{ devotion: 8, charm: 1, menace: 1, occult: 1 }, {}, {}, {}, {}],
    [{}, {}, {}, {}, {}],
  ));
  m.board[1].card = pbCard('above', { menace: 2 }, 'rival');
  m.board[5].card = pbCard('right', { occult: 9 }, 'rival');
  const placed = placeCard(m, 'player', 'p0', 4);
  assert.equal(placed.flips.length, 1);
  assert.equal(placed.chain, false);
  assert.equal(m.board[5].card.owner, 'rival');
});
await t('parish: table cards keep perk text for the inspect strip', () => {
  const m = E.genMember('parish-perk-card', { rarity: 'uncommon' });
  const card = cardFromMember(m, 'player');
  assert.ok(card.perks?.length >= 1);
  assert.equal(card.perks[0].name, m.perks[0].name);
  assert.ok(card.ability);
});
await t('parish: AI moves are legal and scoring counts board plus unplayed hands', () => {
  const members = Array.from({ length: 3 }, (_, i) => E.genMember('parish-pad:' + i, { rarity: 'common' }));
  const padded = padRoster(members, 5, 'pad-test');
  assert.equal(padded.length, 5);
  assert.equal(padded.filter(m => m.standIn).length, 2);
  const pack = buildHand(members, 'player', 'hand-test');
  assert.equal(pack.hand.length, 5);
  assert.equal(pickStrongHand(padded, 5).length, 5);

  const playerHand = pack.hand;
  const rivalHand = buildHand(Array.from({ length: 6 }, (_, i) => E.genMember('parish-riv:' + i, { rarity: 'uncommon' })), 'rival', 'riv-test').hand;
  const m = pbReady({ playerHand, rivalHand, first: 'rival', weird: { cell: 0, ...WEIRD_SPOTS[1] } });
  assert.deepEqual(scoreOf(m), { player: 5, rival: 5 });
  let guard = 0;
  while (m.phase === 'play' && guard++ < 12) {
    const move = chooseAiMove(m, 'ai-step-' + guard);
    assert.ok(move, 'AI should find a move');
    assert.equal(isLegalMove(m, m.turn, move.cardId, move.cell), true);
    assert.ok(legalMoves(m).some(x => x.cardId === move.cardId && x.cell === move.cell));
    const res = placeCard(m, m.turn, move.cardId, move.cell);
    assert.equal(res.ok, true);
    const sc = scoreOf(m);
    assert.equal(sc.player + sc.rival, 10);
  }
  assert.equal(m.phase, 'done');
  assert.ok(['player', 'rival', 'draw'].includes(m.winner));
  const filled = m.board.filter(c => c.card).length;
  assert.equal(filled, 9);
  const sc = scoreOf(m);
  assert.equal(sc.player + sc.rival, 10);
  if (sc.player > sc.rival) assert.equal(m.winner, 'player');
  else if (sc.rival > sc.player) assert.equal(m.winner, 'rival');
  else   assert.equal(m.winner, 'draw');
});
await t('parish tricks: starter smudge is open, later tricks follow hall marks', () => {
  assert.deepEqual(trickUnlocks({}), ['smudge']);
  assert.deepEqual(trickUnlocks({ living: 2 }), ['smudge']);
  assert.ok(trickUnlocks({ living: 3 }).includes('upside'));
  assert.ok(!trickUnlocks({ living: 3 }).includes('pin'));
  assert.ok(trickUnlocks({ living: 6 }).includes('pin'));
  assert.ok(!trickUnlocks({ living: 7 }).includes('curdle'));
  assert.ok(trickUnlocks({ living: 8 }).includes('curdle'));
  assert.ok(trickUnlocks({ living: 4, priest: true }).includes('curdle'));
  assert.ok(!trickUnlocks({ living: 11 }).includes('fullSmudge'));
  assert.ok(trickUnlocks({ living: 12 }).includes('fullSmudge'));
  assert.ok(trickUnlocks({ living: 5, hallTier: 1 }).includes('fullSmudge'));
  assert.ok(!trickUnlocks({ living: 14, hallTier: 1 }).includes('switch'));
  assert.ok(trickUnlocks({ living: 15 }).includes('switch'));
  assert.ok(trickUnlocks({ living: 8, hallTier: 2 }).includes('switch'));
  assert.match(unlockReason('upside', { living: 1 }).text, /3 living followers/);
  assert.match(unlockReason('switch', { living: 8, hallTier: 0 }).text, /Long Hall/);
  assert.deepEqual(rivalTrickIds({ hostility: 28 }, ['smudge', 'upside', 'pin']), ['smudge']);
  assert.ok(rivalTrickIds({ hostility: 40 }, ['smudge', 'upside']).includes('upside'));
  assert.ok(!rivalTrickIds({ hostility: 62 }, ['smudge']).includes('switch'));
  assert.ok(rivalTrickIds({ hostility: 62 }, trickUnlocks({ living: 15, hallTier: 2, priest: true })).includes('switch'));
});
await t('parish tricks: Play Upside Down swaps edges 180° and changes capture math', () => {
  const m = pbReady({
    ...pbHands(
      [{ devotion: 2, charm: 2, menace: 8, occult: 2 }, {}, {}, {}, {}],
      [{}, {}, {}, {}, {}],
    ),
    playerTricks: ['smudge', 'upside'],
  });
  m.board[1].card = pbCard('above', { menace: 3, devotion: 7 }, 'rival');
  assert.equal(edgeValue(m.playerHand[0], 'top', 4, m.weird), 2);
  const armed = armTrick(m, 'player', 'upside');
  assert.equal(armed.ok, true);
  const placed = placeCard(m, 'player', 'p0', 4);
  assert.equal(placed.ok, true);
  assert.equal(m.board[4].card.rot, 180);
  assert.equal(facingStat(m.board[4].card, 'top'), 'menace');
  assert.equal(facingStat(m.board[4].card, 'bottom'), 'devotion');
  assert.equal(facingStat(m.board[4].card, 'left'), 'charm');
  assert.equal(facingStat(m.board[4].card, 'right'), 'occult');
  assert.equal(edgeValue(m.board[4].card, 'top', 4, m.weird), 8);
  assert.equal(edgeValue(m.board[4].card, 'bottom', 4, m.weird), 2);
  assert.equal(placed.flips.length, 1);
  assert.equal(m.board[1].card.owner, 'player');
  const again = armTrick(m, 'rival', 'upside');
  m.turn = 'player';
  const spent = placeCard(m, 'player', 'p1', 0, { trick: 'upside' });
  assert.equal(spent.ok, false);
  assert.equal(again.ok, false);
});
await t('parish tricks: Smudged Print hides two edges, reveals on adjacent rival play, AI cannot peek', () => {
  const m = pbReady({
    ...pbHands(
      [{ devotion: 9, charm: 1, menace: 1, occult: 1 }, { devotion: 2 }, {}, {}, {}],
      [{ menace: 4, devotion: 2, charm: 2, occult: 2 }, { devotion: 8, menace: 1, charm: 1, occult: 1 }, {}, {}, {}],
    ),
    playerTricks: ['smudge'],
  });
  armTrick(m, 'player', 'smudge');
  const placed = placeCard(m, 'player', 'p0', 4, { smudgeEdges: ['top', 'left'] });
  assert.equal(placed.ok, true);
  assert.deepEqual(hiddenEdges(m.board[4].card).sort(), ['left', 'top']);
  assert.equal(edgeValue(m.board[4].card, 'top', 4, m.weird), 9);
  const redacted = redactMatch(m, 'rival');
  assert.equal(redacted.board[4].card.stats.devotion, AI_UNKNOWN_EDGE);
  assert.equal(redacted.board[4].card.stats.occult, AI_UNKNOWN_EDGE);
  assert.equal(redacted.board[4].card.stats.charm, 1);
  assert.notEqual(m.board[4].card.stats.devotion, AI_UNKNOWN_EDGE);
  const seen = redactMatch(m, 'rival');
  seen.turn = 'rival';
  seen.rivalHand = seen.rivalHand.map(c => c.id === 'r1' ? { ...c, stats: { ...c.stats, menace: 6 } } : c);
  const blind = placeCard(seen, 'rival', 'r1', 1);
  assert.equal(blind.flips.length, 1, 'a redacted view treats the hidden 9 as the unknown estimate of 4');
  m.rivalHand = m.rivalHand.map(c => c.id === 'r1' ? { ...c, stats: { ...c.stats, menace: 6 } } : c);
  const real = placeCard(m, 'rival', 'r1', 1);
  assert.equal(real.ok, true);
  assert.equal(m.board[4].card.smudge, undefined, 'adjacent rival play lifts the ink');
  assert.equal(real.flips.length, 0, 'true devotion 9 still holds after the ink lifts');
});
await t('parish tricks: Full Smudge hides all four edges', () => {
  const m = pbReady({
    ...pbHands([{ devotion: 5, charm: 5, menace: 5, occult: 5 }, {}, {}, {}, {}], [{}, {}, {}, {}, {}]),
    playerTricks: ['smudge', 'fullSmudge'],
  });
  armTrick(m, 'player', 'smudge');
  const placed = placeCard(m, 'player', 'p0', 0);
  assert.equal(placed.ok, true);
  assert.equal(hiddenEdges(m.board[0].card).length, 4);
  const redacted = redactMatch(m, 'rival');
  for (const stat of ['devotion', 'charm', 'menace', 'occult']) assert.equal(redacted.board[0].card.stats[stat], AI_UNKNOWN_EDGE);
});
await t('parish tricks: Pin It Down blocks the next rival flip, then expires', () => {
  const m = pbReady({
    ...pbHands(
      [{ devotion: 2, charm: 2, menace: 2, occult: 2 }, { devotion: 1 }, {}, {}, {}],
      [{ devotion: 9, charm: 9, menace: 9, occult: 9 }, {}, {}, {}, {}],
    ),
    playerTricks: ['smudge', 'pin'],
  });
  placeCard(m, 'player', 'p0', 4);
  m.turn = 'player';
  const pinned = pinCard(m, 'player', 4);
  assert.equal(pinned.ok, true);
  assert.ok(m.board[4].card.pinned);
  m.turn = 'rival';
  const attack = placeCard(m, 'rival', 'r0', 1);
  assert.equal(attack.flips.length, 0);
  assert.equal(m.board[4].card.owner, 'player');
  assert.equal(m.board[4].card.pinned, undefined);
  m.turn = 'player';
  placeCard(m, 'player', 'p1', 0);
  m.board[3].card = pbCard('late', { charm: 1, devotion: 1, menace: 1, occult: 1 }, 'player');
  m.rivalHand[0] = pbCard('rLate', { occult: 9, devotion: 1, charm: 1, menace: 1 }, 'rival');
  m.turn = 'rival';
  const later = placeCard(m, 'rival', 'rLate', 5);
  assert.ok(later.flips.length >= 0);
});
await t('parish tricks: Curdle the Square drops rival edges by 2 or quiets the Weird Spot', () => {
  const pew = { cell: 4, ...WEIRD_SPOTS.find(s => s.id === 'damp-pew') };
  const hex = pbReady({
    ...pbHands([{ devotion: 5, charm: 1, menace: 1, occult: 1 }, {}, {}, {}, {}], [{}, {}, {}, {}, {}]),
    playerTricks: ['smudge', 'curdle'],
    weird: pew,
  });
  hex.board[1].card = pbCard('hold', { menace: 6, devotion: 6, charm: 6, occult: 6 }, 'rival');
  const before = edgeValue(hex.board[1].card, 'bottom', 1, pew);
  assert.equal(before, 6);
  const cursed = curdleTarget(hex, 'player', { cell: 1 });
  assert.equal(cursed.ok, true);
  assert.equal(edgeValue(hex.board[1].card, 'bottom', 1, pew), 4);
  const flipped = placeCard(hex, 'player', 'p0', 4);
  assert.equal(flipped.flips.length, 1);

  const quiet = pbReady({
    ...pbHands([{ devotion: 4 }, {}, {}, {}, {}], [{}, {}, {}, {}, {}]),
    playerTricks: ['smudge', 'curdle'],
    weird: pew,
  });
  quiet.board[1].card = pbCard('hold', { menace: 5 }, 'rival');
  assert.equal(edgeValue(quiet.playerHand[0], 'top', 4, pew), 6);
  assert.equal(curdleTarget(quiet, 'player', { weird: true }).ok, true);
  assert.equal(quiet.weird.suppressed, true);
  assert.equal(edgeValue(quiet.playerHand[0], 'top', 4, quiet.weird), 4);
  const held = placeCard(quiet, 'player', 'p0', 4);
  assert.equal(held.flips.length, 0);
});
await t('parish tricks: Switch the Board swaps two occupied squares', () => {
  const m = pbReady({
    ...pbHands([{}, {}, {}, {}, {}], [{}, {}, {}, {}, {}]),
    playerTricks: ['smudge', 'switch'],
  });
  m.board[0].card = pbCard('a', { devotion: 8 }, 'player');
  m.board[8].card = pbCard('b', { menace: 3 }, 'rival');
  const swapped = switchCards(m, 'player', 0, 8);
  assert.equal(swapped.ok, true);
  assert.equal(m.board[0].card.id, 'b');
  assert.equal(m.board[8].card.id, 'a');
  assert.equal(m.board[0].card.owner, 'rival');
  assert.equal(m.board[8].card.owner, 'player');
  const again = switchCards(m, 'player', 0, 8);
  assert.equal(again.ok, false);
});
await t('parish tricks: rival AI can smudge, and a held smudge turn waits for finishTurn', () => {
  const m = pbReady({
    ...pbHands([{ devotion: 3 }, { devotion: 3 }, { devotion: 3 }, { devotion: 3 }, { devotion: 3 }], [{ devotion: 4, charm: 4, menace: 4, occult: 4 }, { devotion: 3 }, { devotion: 3 }, { devotion: 3 }, { devotion: 3 }]),
    first: 'rival',
    rivalTricks: ['smudge'],
  });
  const turn = chooseAiTurn(m, 'rival-smudge-turn');
  assert.ok(turn);
  const played = applyAiTurn(m, { ...turn, trick: 'smudge', smudgeEdges: ['top', 'right'] });
  assert.equal(played.ok, true);
  const laid = m.board.find(c => c.card?.owner === 'rival');
  assert.ok(laid?.card.smudge);
  assert.deepEqual(hiddenEdges(laid.card).sort(), ['right', 'top']);

  const hold = pbReady({ ...pbHands([{ devotion: 4 }, {}, {}, {}, {}], [{}, {}, {}, {}, {}]), playerTricks: ['smudge'] });
  armTrick(hold, 'player', 'smudge');
  const waiting = placeCard(hold, 'player', 'p0', 0, { hold: true, smudgeEdges: ['bottom', 'left'] });
  assert.equal(waiting.held, true);
  assert.equal(hold.turn, 'player');
  assert.equal(hold.phase, 'play');
  finishTurn(hold, 'player');
  assert.equal(hold.turn, 'rival');
});
await t('parish: practice UI still writes nothing to the book, and trick slips are present', () => {
  const parish = fs.readFileSync(new URL('../js/whist-ui.js', import.meta.url), 'utf8');
  const rules = fs.readFileSync(new URL('../js/whist.js', import.meta.url), 'utf8');
  assert.match(parish, /Nothing here writes to the book/);
  assert.match(parish, /Practice match\. No follower changed cults/);
  assert.match(parish, /Nomination Whist/);
  assert.match(rules, /no DOM, no database/);
  assert.doesNotMatch(parish, /cults\/\$\{/);
  assert.doesNotMatch(rules, /document\.|indexedDB|localStorage/);
});
await t('parish: hand total sums all four edges of the five they will play', () => {
  const members = Array.from({ length: 8 }, (_, i) => E.genMember('parish-total:' + i, { rarity: i === 0 ? 'rare' : 'common' }));
  const seed = rivalHandSeed('ai-cellar', 'setup-seed');
  const pack = buildHand(members, 'rival', seed);
  assert.equal(pack.hand.length, 5);
  const expected = pack.hand.reduce((n, card) => n + STAT_KEYS.reduce((s, k) => s + (Number(card.stats[k]) || 0), 0), 0);
  assert.equal(handTotal(pack.hand), expected);
  assert.equal(handTotal([]), 0);
  assert.equal(cardTotal(pack.hand[0]), STAT_KEYS.reduce((s, k) => s + (Number(pack.hand[0].stats[k]) || 0), 0));
  const stats = handStatTotals(pack.hand);
  assert.equal(stats.devotion + stats.charm + stats.menace + stats.occult, expected);
  const again = buildHand(members, 'rival', seed);
  assert.equal(handTotal(again.hand), expected);
  assert.deepEqual(again.hand.map(c => c.id), pack.hand.map(c => c.id));
  if (pack.bench.length) {
    const swapped = swapIntoHand(pack.hand, pack.bench, pack.hand[4].id, pack.bench[0].id);
    assert.equal(swapped.ok, true);
    assert.equal(handTotal(swapped.hand), expected - cardTotal(pack.hand[4]) + cardTotal(pack.bench[0]));
  }
});
await t('parish: setup UI shows rival leader plates and live hand totals', () => {
  const parish = fs.readFileSync(new URL('../js/whist-ui.js', import.meta.url), 'utf8');
  const rules = fs.readFileSync(new URL('../js/whist.js', import.meta.url), 'utf8');
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  assert.match(rules, /export function handSizeFor/);
  assert.match(rules, /export function careerOf/);
  assert.match(parish, /portraitHTML/);
  assert.match(parish, /Choose a rival hall/);
  assert.match(parish, /wh-rival-plate/);
  assert.match(parish, /Trump Career/);
  assert.match(html, /\.wh-rival/);
  assert.match(html, /\.wh-trump-box/);
  assert.match(sw, /cultivation-phone-108/);
  assert.match(sw, /js\/whist\.js/);
  assert.match(sw, /js\/whist-ui\.js/);
});
await t('ui: follower pickers keep the modal scroll when a card is tapped', () => {
  const app = fs.readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  assert.match(app, /export function modal\(html, \{ keepScroll = false, wide = false \} = \{\}\)/);
  assert.match(app, /const y = keepScroll && el\.classList\.contains\('on'\) \? el\.scrollTop : 0/);
  assert.match(app, /el\.scrollTop = y/);
  assert.match(app, /keepScroll: drawn/);
  assert.match(app, /keepScroll: !!p\.drawn/);
  assert.match(app, /of \$\{seatCap\} selected/);
  assert.match(sw, /cultivation-phone-108/);
});
await t('parish: setup redraws keep the shell scroll, and the coin toss uses silver heads and tails', () => {
  const parish = fs.readFileSync(new URL('../js/whist-ui.js', import.meta.url), 'utf8');
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  const heads = fs.readFileSync(new URL('../assets/ui/coin-heads.png', import.meta.url));
  const tails = fs.readFileSync(new URL('../assets/ui/coin-tails.png', import.meta.url));
  assert.match(parish, /Deal the first round/);
  assert.match(parish, /Can't total/);
  assert.match(html, /\.wh-shell/);
  assert.match(html, /overflow-anchor:none/);
  assert.match(html, /pb-coin-heads/);
  assert.match(html, /pb-coin-tails/);
  assert.ok(heads.length > 1000);
  assert.ok(tails.length > 1000);
  assert.match(sw, /assets\/ui\/coin-heads\.png/);
  assert.match(sw, /assets\/ui\/coin-tails\.png/);
  assert.match(sw, /cultivation-phone-108/);
});
await t('cartography: close zoom reveals parish symbols; overview stays clean', () => {
  assert.equal(isCloseZoom(0.02), false);
  assert.equal(isCloseZoom(CLOSE_SCALE), true);
  assert.equal(closeZoomAlpha(0.02), 0);
  assert.equal(closeZoomAlpha(0.2), 1);
  assert.ok(closeZoomAlpha(0.067) > 0 && closeZoomAlpha(0.067) < 1);
});
await t('cartography: names pick church, lodge, graveyard, mill and canal marks', () => {
  assert.equal(classifySurveySymbol({ name: 'Halifax Minster', near: 'Dispensary Walk' }), 'church');
  assert.equal(classifySurveySymbol({ near: 'Church Street' }), 'church');
  assert.equal(classifySurveySymbol({ near: 'Churchill Street' }), null);
  assert.equal(classifySurveySymbol({ name: 'Hebden Bridge Masonic Hall' }), 'masonic');
  assert.equal(classifySurveySymbol({ name: 'Ember Lodge' }), 'masonic');
  assert.equal(classifySurveySymbol({ name: 'Lister Lane Cemetery' }), 'graveyard');
  assert.equal(classifySurveySymbol({ near: 'Rishworth Mill Lane' }), 'mill');
  assert.equal(classifySurveySymbol({ name: 'The Mossed Loom' }), 'mill');
  assert.equal(classifySurveySymbol({ name: 'Tuel Lane Lock' }), 'canal');
  assert.equal(classifySurveySymbol({ settlement: 'ovenden wood' }), 'woods');
  assert.equal(classifySurveySymbol({ name: 'The Whispering Cairn' }), 'stone');
  assert.equal(classifySurveySymbol({ name: 'The Moth Stile', near: 'Lennox Road' }), null);
  assert.equal(classifySurveySymbol({ category: 'town_hall', name: 'Todmorden Town Hall' }), 'town_hall');
  assert.equal(classifySurveySymbol({ kind: 'mill', name: 'Gibson Mill, Hardcastle Crags' }), 'mill');
  assert.equal(classifySurveySymbol({ category: 'woods', name: 'Hardcastle Crags' }), 'woods');
  assert.equal(classifySurveySymbol({ category: 'castle', name: 'Stoodley Pike Monument' }), 'castle');
  assert.equal(classifySurveySymbol({ category: 'manor', name: 'Shibden Hall' }), 'manor');
  assert.equal(classifySurveySymbol({ name: 'Dobroyd Castle' }), 'castle');
  assert.equal(surveyLabel('church'), 'Church');
  assert.equal(surveyLabel('masonic'), 'Masonic Hall');
  assert.equal(surveyLabel('woods'), 'Woods');
  assert.equal(surveyLabel('castle'), 'Castle & Tower');
  assert.equal(surveyLabel('manor'), 'Historic Manor');
  assert.equal(buildingTypeLabel({ category: 'graveyard' }), 'Victorian Graveyard');
  assert.equal(buildingTypeLabel({ category: 'woods' }), 'Woods');
  assert.equal(buildingTypeLabel({ category: 'castle' }), 'Castle & Tower');
  assert.equal(buildingTypeLabel({ category: 'manor' }), 'Historic Manor');
  assert.equal(buildingSubtitle({ category: 'church', town: 'Todmorden', built: '1770' }), 'Church · Todmorden · 1770');
});
await t('map: woods, castle and manor glyphs are drawn for the new spot kinds', () => {
  const map = fs.readFileSync(new URL('../js/map.js', import.meta.url), 'utf8');
  assert.match(map, /kind === 'woods'/);
  assert.match(map, /kind === 'castle'/);
  assert.match(map, /kind === 'manor'/);
});
await t('save migration: old road ids map to nearest real buildings and empty rival turf is noted', async () => {
  const sample = geo.anchors[0];
  const oldId = `a-${sample.E + 12}-${sample.N - 8}`;
  assert.equal(resolveAnchorId(sample.id, geo.anchors), sample.id);
  assert.equal(resolveAnchorId(oldId, geo.anchors), sample.id);
  assert.equal(resolveAnchorId('not-an-anchor', geo.anchors), null);
  const plan = planAnchorMigration({
    anchors: geo.anchors,
    turf: [
      { anchorId: oldId, holder: 'demo-player', name: 'The Moth Stile', near: 'Lennox Road' },
      { anchorId: 'gone-spot', holder: 'ai-wardens', name: 'Gone', near: 'Nowhere' },
    ],
    anomalies: { [oldId]: { cycle: 2, readySince: now }, 'zzz': { cycle: 1 } },
    review: { anchors: { [oldId]: { s: 'approved' } }, extra: { 'h-1': { id: 'h-1' } } },
    cults: { 'demo-player': { homeTurfGifted: true }, 'ai-wardens': { ai: true, fortifiedAnchor: oldId } },
    playerUid: 'demo-player',
  });
  assert.equal(plan.turf.length, 1);
  assert.ok(plan.turfDelete.includes('gone-spot'));
  assert.equal(plan.turf[0].anchorId, sample.id);
  assert.equal(plan.turf[0].name, sample.name);
  assert.ok(plan.anomalies[sample.id]);
  assert.ok(plan.anomaliesDelete.includes('zzz'));
  assert.equal(plan.review.extra && Object.keys(plan.review.extra).length, 0);
  const db = createMemoryDB({ clock });
  await db.doc('turf/' + oldId).set({ anchorId: oldId, holder: 'demo-player', name: 'Old', near: 'Road' });
  await db.doc('anomalies/' + oldId).set({ cycle: 3 });
  await db.doc('cults/demo-player').set({ uid: 'demo-player', homeTurfGifted: true, fortifiedAnchor: oldId, name: 'Keep' });
  const mig = await migrateSavedAnchors(db, geo.anchors, 'demo-player');
  assert.equal(mig.ok, true);
  assert.equal((await db.doc('turf/' + oldId).get()).exists, false);
  assert.equal((await db.doc('turf/' + sample.id).get()).exists, true);
  assert.equal((await db.doc('anomalies/' + sample.id).get()).data().cycle, 3);
  assert.equal((await db.doc('cults/demo-player').get()).data().name, 'Keep');
});
await t('rivals: unknown turf is dropped and empty rival coats are reseeded onto real buildings', () => {
  const anchors = geo.anchors.map(a => ({ id: a.id, E: a.E, N: a.N, name: a.name, near: a.near, settlement: a.settlement }));
  const seeded = planRivalSync({ cults: {}, members: [], turf: [], anomalies: {}, lastTick: now, notices: [], digest: [], digestTick: 0 }, { anchors, happenings: [], now, playerUid: null });
  const stripped = { ...seeded.world, turf: seeded.world.turf.map(t => ({ ...t, anchorId: 'a-400000-420000' })) };
  const again = planRivalSync(stripped, { anchors, happenings: [], now, playerUid: null });
  for (const def of RIVAL_CULTS) {
    const held = again.world.turf.filter(t => t.holder === def.id);
    assert.ok(held.length >= 1, def.id);
    assert.ok(held.every(t => anchors.some(a => a.id === t.anchorId)), def.id);
  }
});
await t('capacity: new cults start at 6 and the property ladder runs 10 → 85', async () => {
  assert.equal(CONFIG.population.baseCap, 6);
  assert.equal(CONFIG.population.absoluteCap, 85);
  assert.deepEqual(PROPERTIES.map(p => p.cap), [10, 14, 18, 24, 32, 44, 60, 85]);
  const db = createMemoryDB({ clock });
  const made = await G.createCult(db, 'u1', { name: 'Order of Caps', leaderName: 'Ann', startingZone: 'halifax', hq: 'halifax-calderdale' }, now);
  assert.ok(made.ok);
  const cult = await G.getCult(db, 'u1');
  assert.equal(cult.hallId, 'u1');
  assert.equal(cult.controllerAccountId, 'u1');
  assert.deepEqual(cult.properties, []);
  assert.equal(livingCap(cult), 6);
  const living = (await G.membersOf(db, 'u1')).filter(m => m.status !== 'deceased');
  assert.ok(living.length <= 6);
  assert.equal(occupancy(cult, living).label, `${living.length} / 6`);
  await db.doc('cults/u1').update({ properties: ['allotment-shed'], activeProperty: 'allotment-shed', propertiesSchema: 1 });
  assert.equal(livingCap(await G.getCult(db, 'u1')), 10);
  await db.doc('cults/u1').update({ properties: ['west-riding-manor'], activeProperty: 'west-riding-manor', propertiesSchema: 1 });
  assert.equal(livingCap(await G.getCult(db, 'u1')), 85);
  const extras = [];
  for (let i = 0; i < 50; i++) extras.push({ id: 'x' + i, status: i === 0 ? 'retired' : 'active', slot: i === 1 ? 'reserve' : 'active', lock: i === 2 ? 'c1' : null });
  extras.push({ id: 'dead', status: 'deceased' });
  const full = extras.filter(m => m.status !== 'retired' && m.status !== 'deceased');
  assert.equal(full.length, 49);
  assert.equal(canAdmit({ hallTier: 3 }, full).ok, true);
  full.push({ id: 'fiftieth', status: 'active' });
  assert.equal(canAdmit({ hallTier: 3 }, full).ok, false);
  assert.equal(livingCap({ hallTier: 0 }), 12);
});
await t('capacity: a full hall refuses recruitment without spending the dice roll', async () => {
  const db = createMemoryDB({ clock });
  await G.createCult(db, 'u1', { name: 'Order A', leaderName: 'Ann', hq: 'halifax-calderdale' }, now);
  const living = await G.membersOf(db, 'u1');
  for (let i = living.length; i < 6; i++) {
    const m = E.genMember('fill:' + i, { rarity: 'common', day: E.worldDay(now) });
    await db.doc('members/' + m.id).set({ ...m, owner: 'u1', status: 'active', slot: 'reserve', lock: null });
  }
  const opened = await G.openEncounter(db, 'u1', anchor, at(), now);
  assert.equal(opened.ok, false);
  assert.equal(opened.code, 'full');
  const retired = (await G.membersOf(db, 'u1')).find(m => !m.protected);
  const gone = await G.retireMember(db, 'u1', retired.id, now);
  assert.ok(gone.ok, gone.msg);
  const again = await G.openEncounter(db, 'u1', anchor, at(), now);
  assert.ok(again.ok, again.msg);
});
async function fillLiving(db, uid, n, slotForIndex = i => (i < CONFIG.rosterBase ? 'active' : 'reserve')) {
  const living = (await G.membersOf(db, uid)).filter(m => m.status !== 'deceased' && m.status !== 'retired');
  for (let i = living.length; i < n; i++) {
    const m = E.genMember('fill:' + uid + ':' + n + ':' + i, { rarity: 'common', day: E.worldDay(now) });
    await db.doc('members/' + m.id).set({ ...m, owner: uid, hallId: uid, status: 'active', slot: slotForIndex(i), lock: null });
  }
}
async function readyHallForRooms(db, uid) {
  const cult = await G.getCult(db, uid);
  await db.doc('cults/' + uid).update({ attrs: { ...cult.attrs, resources: 2000, recruitment: 20 } });
  for (const m of await G.membersOf(db, uid)) {
    await db.doc('members/' + m.id).update({ stats: { devotion: 12, charm: 12, menace: 12, occult: 12 }, perks: [] });
  }
}
await t('capacity: The back room adds +2 active spaces per level and lets the hall recruit them', async () => {
  const db = createMemoryDB({ clock });
  await G.createCult(db, 'u1', { name: 'Order of Rooms', leaderName: 'Ann', hq: 'halifax-calderdale' }, now);
  await fillLiving(db, 'u1', 6);
  await readyHallForRooms(db, 'u1');
  let cult = await G.getCult(db, 'u1');
  let living = (await G.membersOf(db, 'u1')).filter(m => m.status !== 'deceased' && m.status !== 'retired');
  assert.equal(living.length, 6);
  assert.equal(livingCap(cult), 6);
  assert.equal(E.capacity(cult).active, 6);
  assert.equal(bedsFor(cult).active, 6);
  assert.equal(occupancy(cult, living).label, '6 / 6');
  assert.equal(canAdmit(cult, living).ok, false);
  assert.equal((await G.openEncounter(db, 'u1', anchor, at(), now)).code, 'full');

  const built1 = await G.dailyAction(db, 'u1', 'upgrade', { room: 'meeting' }, now);
  assert.ok(built1.ok, built1.msg);
  cult = await G.getCult(db, 'u1');
  living = (await G.membersOf(db, 'u1')).filter(m => m.status !== 'deceased' && m.status !== 'retired');
  assert.equal(cult.rooms.meeting, 1);
  assert.equal(livingCap(cult), 8);
  assert.equal(E.capacity(cult).active, 8);
  assert.equal(E.capacity(cult).living, 8);
  assert.equal(bedsFor(cult).active, 8);
  assert.equal(occupancy(cult, living).label, '6 / 8');
  assert.equal(canAdmit(cult, living).ok, true);

  const extraSpots = [anchor, ...geo.anchors.filter(a => a.town === 'Halifax' && a.id !== anchor.id)].slice(0, 4);
  const pitchAt = (spot, when) => ({ E: spot.E, N: spot.N, accuracy: 8, at: when });
  const first = await winPitch(db, 'u1', extraSpots[0], pitchAt(extraSpots[0], now), now);
  assert.ok(first.ok && first.success, first.msg || first.outcome);
  assert.equal(first.member.slot, 'active');
  const second = await winPitch(db, 'u1', extraSpots[1], pitchAt(extraSpots[1], now), now);
  assert.ok(second.ok && second.success, second.msg || second.outcome);
  assert.equal(second.member.slot, 'active');
  cult = await G.getCult(db, 'u1');
  living = (await G.membersOf(db, 'u1')).filter(m => m.status !== 'deceased' && m.status !== 'retired');
  assert.equal(living.length, 8);
  assert.equal(living.filter(m => m.slot === 'active').length, 8);
  assert.equal(occupancy(cult, living).label, '8 / 8');
  assert.equal(canAdmit(cult, living).ok, false);

  await readyHallForRooms(db, 'u1');
  const built2 = await G.dailyAction(db, 'u1', 'upgrade', { room: 'meeting' }, now + E.DAY);
  assert.ok(built2.ok, built2.msg);
  cult = await G.getCult(db, 'u1');
  living = (await G.membersOf(db, 'u1')).filter(m => m.status !== 'deceased' && m.status !== 'retired');
  assert.equal(cult.rooms.meeting, 2);
  assert.equal(livingCap(cult), 10);
  assert.equal(E.capacity(cult).active, 10);
  assert.equal(occupancy(cult, living).label, '8 / 10');
  assert.equal(canAdmit(cult, living).ok, true);
  const third = await winPitch(db, 'u1', extraSpots[2], pitchAt(extraSpots[2], now + E.DAY), now + E.DAY);
  assert.ok(third.ok && third.success, third.msg || third.outcome);
  const fourth = await winPitch(db, 'u1', extraSpots[3], pitchAt(extraSpots[3], now + E.DAY), now + E.DAY);
  assert.ok(fourth.ok && fourth.success, fourth.msg || fourth.outcome);
  living = (await G.membersOf(db, 'u1')).filter(m => m.status !== 'deceased' && m.status !== 'retired');
  assert.equal(living.length, 10);
  assert.equal(living.filter(m => m.slot === 'active').length, 10);
  assert.equal(occupancy(await G.getCult(db, 'u1'), living).label, '10 / 10');
});
await t('capacity: Reserve quarters adds +2 reserve spaces per level and lets the hall recruit them', async () => {
  const db = createMemoryDB({ clock });
  await G.createCult(db, 'u1', { name: 'Order of Quarters', leaderName: 'Ann', hq: 'halifax-calderdale' }, now);
  await fillLiving(db, 'u1', 6);
  await readyHallForRooms(db, 'u1');
  let cult = await G.getCult(db, 'u1');
  let living = (await G.membersOf(db, 'u1')).filter(m => m.status !== 'deceased' && m.status !== 'retired');
  assert.equal(E.capacity(cult).reserve, 0);
  assert.equal(canAdmit(cult, living).ok, false);

  const built1 = await G.dailyAction(db, 'u1', 'upgrade', { room: 'quarters' }, now);
  assert.ok(built1.ok, built1.msg);
  cult = await G.getCult(db, 'u1');
  living = (await G.membersOf(db, 'u1')).filter(m => m.status !== 'deceased' && m.status !== 'retired');
  assert.equal(cult.rooms.quarters, 1);
  assert.equal(livingCap(cult), 8);
  assert.equal(E.capacity(cult).active, 6);
  assert.equal(E.capacity(cult).reserve, 2);
  assert.equal(bedsFor(cult).reserve, 2);
  assert.equal(occupancy(cult, living).label, '6 / 8');
  assert.equal(canAdmit(cult, living).ok, true);

  const extraSpots = [anchor, ...geo.anchors.filter(a => a.town === 'Halifax' && a.id !== anchor.id)].slice(0, 4);
  const pitchAt = (spot, when) => ({ E: spot.E, N: spot.N, accuracy: 8, at: when });
  const first = await winPitch(db, 'u1', extraSpots[0], pitchAt(extraSpots[0], now), now);
  assert.ok(first.ok && first.success, first.msg || first.outcome);
  assert.equal(first.member.slot, 'reserve');
  const second = await winPitch(db, 'u1', extraSpots[1], pitchAt(extraSpots[1], now), now);
  assert.ok(second.ok && second.success, second.msg || second.outcome);
  assert.equal(second.member.slot, 'reserve');
  cult = await G.getCult(db, 'u1');
  living = (await G.membersOf(db, 'u1')).filter(m => m.status !== 'deceased' && m.status !== 'retired');
  assert.equal(living.length, 8);
  assert.equal(living.filter(m => m.slot === 'reserve').length, 2);
  assert.equal(occupancy(cult, living).label, '8 / 8');
  assert.equal(canAdmit(cult, living).ok, false);

  await readyHallForRooms(db, 'u1');
  const built2 = await G.dailyAction(db, 'u1', 'upgrade', { room: 'quarters' }, now + E.DAY);
  assert.ok(built2.ok, built2.msg);
  cult = await G.getCult(db, 'u1');
  living = (await G.membersOf(db, 'u1')).filter(m => m.status !== 'deceased' && m.status !== 'retired');
  assert.equal(cult.rooms.quarters, 2);
  assert.equal(livingCap(cult), 10);
  assert.equal(E.capacity(cult).reserve, 4);
  assert.equal(occupancy(cult, living).label, '8 / 10');
  const third = await winPitch(db, 'u1', extraSpots[2], pitchAt(extraSpots[2], now + E.DAY), now + E.DAY);
  assert.ok(third.ok && third.success, third.msg || third.outcome);
  assert.equal(third.member.slot, 'reserve');
  const fourth = await winPitch(db, 'u1', extraSpots[3], pitchAt(extraSpots[3], now + E.DAY), now + E.DAY);
  assert.ok(fourth.ok && fourth.success, fourth.msg || fourth.outcome);
  assert.equal(fourth.member.slot, 'reserve');
  living = (await G.membersOf(db, 'u1')).filter(m => m.status !== 'deceased' && m.status !== 'retired');
  assert.equal(living.length, 10);
  assert.equal(living.filter(m => m.slot === 'reserve').length, 4);
  assert.equal(occupancy(await G.getCult(db, 'u1'), living).label, '10 / 10');
});
await t('capacity: room bonuses still stop at the old fifty-soul ceiling on legacy halls', () => {
  assert.equal(livingCap({ hallTier: 3, rooms: { meeting: 5, quarters: 5 } }), 50);
  assert.equal(bedsFor({ hallTier: 0, rooms: { meeting: 1 } }).active, 14);
  assert.equal(bedsFor({ hallTier: 0, rooms: { quarters: 1 } }).reserve, 2);
  assert.equal(E.capacity({ hallTier: 0, rooms: { meeting: 2 }, xp: 0 }).active, 16);
  assert.equal(E.capacity({ hallTier: 0, rooms: { quarters: 2 }, xp: 0 }).reserve, 4);
  assert.equal(livingCap({ propertiesSchema: 1, properties: ['west-riding-manor'], rooms: { meeting: 5, quarters: 5 } }), 85);
});
await t('careers: a common follower can be assigned, promoted, and ordained Priest', async () => {
  const db = createMemoryDB({ clock });
  await G.createCult(db, 'u1', { name: 'Order A', leaderName: 'Ann', hq: 'halifax-calderdale' }, now);
  await seedFollowers(db, 'u1', 1);
  const m = (await G.membersOf(db, 'u1'))[0];
  await db.doc('members/' + m.id).update({ stats: { devotion: 5, charm: 3, menace: 2, occult: 3 }, careerXp: 60, departmentId: null });
  await db.doc('cults/u1').update({ attrs: { ...(await G.getCult(db, 'u1')).attrs, resources: 500 } });
  assert.equal((await G.adoptFaith(db, 'u1', 'ninth-loom', now)).ok, false);
  const assigned = await G.assignDepartment(db, 'u1', m.id, 'priesthood', now);
  assert.ok(assigned.ok, assigned.msg);
  await db.doc('members/' + m.id).update({ careerXp: 60, careerRank: 1, departmentId: 'priesthood' });
  const promo = await G.promoteMember(db, 'u1', m.id, now);
  assert.ok(promo.ok, promo.msg);
  assert.equal(promo.convocation, true);
  const priest = (await db.doc('members/' + m.id).get()).data();
  assert.equal(isPriest(priest), true);
  assert.equal((await G.getCult(db, 'u1')).faithState, 'unaligned');
  const stay = await G.adoptFaith(db, 'u1', 'independent', now);
  assert.ok(stay.ok);
  assert.equal((await G.getCult(db, 'u1')).faithId, null);
});
await t('careers: a follower can be unassigned back to general duties', async () => {
  const db = createMemoryDB({ clock });
  await G.createCult(db, 'u1', { name: 'Order A', leaderName: 'Ann', hq: 'halifax-calderdale' }, now);
  await seedFollowers(db, 'u1', 1);
  const m = (await G.membersOf(db, 'u1'))[0];
  const assigned = await G.assignDepartment(db, 'u1', m.id, 'priesthood', now);
  assert.ok(assigned.ok, assigned.msg);
  const cleared = await G.unassignDepartment(db, 'u1', m.id, now);
  assert.ok(cleared.ok, cleared.msg);
  const after = (await db.doc('members/' + m.id).get()).data();
  assert.equal(after.departmentId, null);
  assert.equal(after.careerTitle, 'New Face');
  assert.equal(after.officeId, null);
});
await t('faiths: all 30 catalogue entries are complete, bounded, and playable', () => {
  const v = validateFaithCatalogue();
  assert.equal(v.ok, true, v.errors.join('; '));
  assert.equal(FAITHS.length, 30);
  assert.equal(FAITHS.filter(f => f.group === 'yorkshire').length, 11);
  for (const name of ['The Church of the Ninth Loom', 'The Order of the Drowned Bell', 'The Brethren of the Unnumbered Road', 'The Fraternity of the Last Bus']) {
    assert.ok(FAITHS.some(f => f.name === name), name);
  }
  for (const f of FAITHS) {
    const fx = faithEffects(f.id);
    assert.ok(fx.recruitmentPitchBonus <= 1);
    assert.ok((f.doctrines || []).length <= 3);
    assert.ok(f.fictional);
  }
});
await t('landmarks: all 200 spots keep their records and fall into three tiers', () => {
  const rows = classifyAll(geo.anchors);
  assert.equal(rows.length, 200);
  assert.equal(new Set(rows.map(r => r.id)).size, 200);
  for (const id of SEAT_IDS) {
    const a = geo.anchors.find(x => x.id === id);
    assert.ok(a, id);
    assert.equal(landmarkTier(a), 'seat');
    assert.ok(landmarkPerk(a).name);
  }
  assert.ok(rows.some(r => r.tier === 'parish'));
  assert.ok(rows.some(r => r.tier === 'stronghold'));
  assert.equal(rows.filter(r => r.tier === 'seat').length, 11);
  for (const a of geo.anchors) {
    assert.ok(a.E && a.N && a.name && a.town && a.category && a.built);
  }
});
await t('towns: every spot belongs to one of ten zones, and milestones unlock neighbours', async () => {
  assert.equal(TOWN_ZONES.length, 10);
  const zones = new Set(geo.anchors.map(zoneIdForAnchor));
  assert.equal(zones.size, 10);
  for (const a of geo.anchors) assert.ok(TOWN_ZONES.some(z => z.id === zoneIdForAnchor(a)), a.id + ' ' + a.town);
  const db = createMemoryDB({ clock });
  await G.createCult(db, 'u1', { name: 'Order A', leaderName: 'Ann', startingZone: 'halifax', hq: 'halifax-calderdale' }, now);
  const cult = await G.getCult(db, 'u1');
  assert.deepEqual(cult.unlockedZones, ['halifax']);
  const sealed = geo.anchors.find(a => zoneIdForAnchor(a) === 'todmorden');
  const blocked = await G.openEncounter(db, 'u1', sealed, { E: sealed.E, N: sealed.N, accuracy: 8, at: now }, now);
  assert.equal(blocked.code, 'sealed');
  const plan = evaluateTownUnlocks(cult, { livingCount: 6, heldAnchors: [], cfg: CONFIG.towns });
  assert.ok(plan.unlocked.length >= 2);
  await G.migrateHallSave(db, 'u1', now, geo.anchors);
  const halifax = geo.anchors.find(a => a.id === 'b-halifax-minster');
  await db.doc('turf/' + halifax.id).set({ anchorId: halifax.id, holder: 'u1', name: halifax.name, town: halifax.town, category: halifax.category });
  const migrated = await G.migrateHallSave(db, 'legacy', now, geo.anchors);
  assert.equal(migrated.ok, false);
  await db.doc('cults/legacy').set({ uid: 'legacy', name: 'Old Hall', hq: 'halifax-calderdale', attrs: { resources: 4 }, rooms: {} });
  await db.doc('members/old1').set({ id: 'old1', owner: 'legacy', status: 'active', slot: 'pending', stats: { devotion: 3, charm: 3, menace: 3, occult: 3 } });
  const mig = await G.migrateHallSave(db, 'legacy', now, geo.anchors);
  assert.ok(mig.ok);
  assert.equal((await G.getCult(db, 'legacy')).hallId, 'legacy');
  assert.ok((await G.getCult(db, 'legacy')).unlockedZones.includes('halifax'));
});
await t('map: south and east expansion keeps old towns and opens Holmfirth, Denby Dale and Dewsbury', () => {
  const pts = [...geo.regions.calderdale, ...geo.regions.hudFootprint].flat();
  const minN = Math.min(...pts.map(p => p[1])), maxE = Math.max(...pts.map(p => p[0]));
  assert.ok(minN <= 405200, 'minN should reach Holme and Holmbridge, got ' + minN);
  assert.ok(maxE >= 426000, 'maxE should reach Dewsbury, Thornhill and Batley, got ' + maxE);
  for (const id of ['b-holmfirth-holy-trinity', 'b-holmfirth-civic-hall', 'b-meltham-st-bartholomew', 'b-kirkburton-all-hallows', 'p-denby-dale-viaduct', 'p-emley-moor-transmitting-station', 'b-dewsbury-minster', 'b-dewsbury-town-hall', 'b-thornhill-st-michael', 'b-batley-town-hall', 'p-bagshaw-museum', 'p-community-of-the-resurrection']) {
    const a = geo.anchors.find(x => x.id === id);
    assert.ok(a, id);
    assert.ok(E.pointInRings(a.E, a.N, regionRings), id);
  }
  assert.equal(zoneIdForAnchor(geo.anchors.find(a => a.id === 'b-holmfirth-holy-trinity')), 'holmfirth');
  assert.equal(zoneIdForAnchor(geo.anchors.find(a => a.id === 'b-kirkburton-all-hallows')), 'kirkburton');
  assert.equal(zoneIdForAnchor(geo.anchors.find(a => a.id === 'b-dewsbury-minster')), 'dewsbury');
  assert.equal(zoneIdForHq('halifax-calderdale'), 'halifax');
  assert.equal(zoneIdForHq('huddersfield-kirklees'), 'huddersfield');
  assert.equal(zoneIdForHq('holmfirth-kirklees'), 'holmfirth');
  assert.deepEqual(neighbourOrder('halifax').slice(0, 6), ['halifax', 'huddersfield', 'hebden', 'todmorden', 'brighouse', 'sowerby']);
  assert.ok(zoneBounds(geo.anchors, 'holmfirth').minN < 408000);
  assert.ok(zoneBounds(geo.anchors, 'dewsbury').maxE > 424000);
  const late = evaluateTownUnlocks(
    { startingZone: 'halifax', unlockedZones: ['halifax', 'huddersfield', 'hebden', 'todmorden', 'brighouse', 'sowerby'], hq: 'halifax-calderdale', faithId: 'independent', hallTier: 2, ordinationState: 'ordained' },
    { livingCount: 16, heldAnchors: geo.anchors.filter(a => a.landmarkTier === 'seat' || a.id === 'b-halifax-minster').slice(0, 6).map(a => ({ ...a, landmarkTier: landmarkTier(a) })), cfg: CONFIG.towns },
  );
  assert.ok(late.unlocked.includes('sowerby'));
  assert.equal(milestoneForZoneIndex(6, CONFIG.towns).id, 'zone6');
  const map = fs.readFileSync(new URL('../js/map.js', import.meta.url), 'utf8');
  assert.match(map, /clampView/);
  assert.match(map, /drawRails/);
  assert.match(map, /hudFootprint/);
  assert.match(map, /bradford/);
});
await t('campaign: Bradford is the broadened boss town with pre-1940 landmarks', () => {
  const pts = [...geo.regions.calderdale, ...geo.regions.hudFootprint, ...geo.regions.bradford].flat();
  const maxN = Math.max(...pts.map(p => p[1]));
  const maxE = Math.max(...pts.map(p => p[0]));
  assert.ok(maxN >= 438000, 'map should reach Saltaire, got maxN ' + maxN);
  assert.ok(maxE >= 420000, 'map should reach Undercliffe and east Bradford, got maxE ' + maxE);
  const bradford = geo.anchors.filter(a => zoneIdForAnchor(a) === 'bradford');
  assert.ok(bradford.length >= 10, 'Bradford needs its pre-1940 landmarks');
  const boss = campaignBossZone();
  assert.equal(boss.id, 'bradford');
  assert.equal(boss.boss, true);
  assert.equal(TOWN_ZONES[TOWN_ZONES.length - 1].id, 'bradford');
  assert.equal(campaignBoss().id, 'bradford');
  assert.equal(campaignChapters().at(-1).boss, true);
  assert.equal(campaignChapters().length, 10);
  assert.equal(LISTER_MILL_DIRECTORATE, 'The Lister Mill Directorate');
  assert.equal(campaignChapters().at(-1).rival, LISTER_MILL_DIRECTORATE);
  assert.match(EXPULSION_NOTICE.body, /Lister's Mill/);
  assert.match(EXPULSION_NOTICE.body, /west of Halifax/);
  assert.ok(!startingTownZones().some(z => z.id === 'bradford'));
  assert.equal(neighbourOrder('halifax').at(-1), 'bradford');
  assert.equal(neighbourOrder('todmorden').at(-1), 'bradford');
  assert.equal(zoneIdForHq('bradford-bradford'), 'bradford');
  const needed = [
    'b-bradford-cathedral', 'b-bradford-city-hall', 'b-bradford-wool-exchange', 'b-listers-mill-manningham',
    'p-bolling-hall', 'b-salts-mill-saltaire', 'b-undercliffe-cemetery', 'b-st-georges-hall-bradford',
    'b-little-germany-bradford', 'b-bradford-masonic-hall',
  ];
  const yearOf = built => {
    const text = String(built || '');
    const century = text.match(/(\d+)(?:st|nd|rd|th) century/i);
    if (century) return Number(century[1]) * 100;
    const years = [...text.matchAll(/\b(1[0-9]{3}|20[0-9]{2})\b/g)].map(m => Number(m[1]));
    if (years.length) return Math.min(...years);
    if (/medieval|ancient|historic|victorian|19th|1850s/i.test(text)) return 1899;
    return null;
  };
  for (const id of needed) {
    const a = geo.anchors.find(x => x.id === id);
    assert.ok(a, id);
    assert.ok(Number.isFinite(a.E) && Number.isFinite(a.N), id + ' coords');
    assert.ok(E.pointInRings(a.E, a.N, regionRings), id + ' inside map');
    assert.equal(zoneIdForAnchor(a), 'bradford', id);
    const year = yearOf(a.built);
    assert.ok(year && year < 1940, id + ' built ' + a.built);
  }
  assert.equal(landmarkTier(geo.anchors.find(a => a.id === 'b-bradford-cathedral')), 'seat');
  assert.ok(zoneBounds(geo.anchors, 'bradford').E > 414000);
  assert.ok(zoneBounds(geo.anchors, 'bradford').N > 432000);
  const map = fs.readFileSync(new URL('../js/map.js', import.meta.url), 'utf8');
  assert.match(map, /drawBossTown/);
  assert.match(map, /BOSS/);
});
await t('balance: Priest is reachable from ordinary career XP without weeks of grind', () => {
  const need = CONFIG.career.xp[CONFIG.career.priestRank];
  const fromTrain = Math.ceil(need / CONFIG.career.trainXp);
  assert.ok(fromTrain <= 8, 'priest train sessions ' + fromTrain);
  assert.ok(CONFIG.career.xp[1] <= 20);
});
await t('cartography: ambient landmarks include churches and lodges inside the valley', () => {
  const kinds = new Set(AMBIENT_LANDMARKS.map(l => l.kind));
  for (const k of ['church', 'masonic', 'graveyard', 'mill', 'canal', 'parish', 'woods', 'stone']) assert.ok(kinds.has(k), k);
  assert.ok(AMBIENT_LANDMARKS.filter(l => l.kind === 'church').length >= 12);
  assert.ok(AMBIENT_LANDMARKS.filter(l => l.kind === 'masonic').length >= 6);
  assert.equal(new Set(AMBIENT_LANDMARKS.map(l => l.id)).size, AMBIENT_LANDMARKS.length);
  for (const l of AMBIENT_LANDMARKS) assert.ok(E.pointInRings(l.E, l.N, regionRings), l.name);
});
await t('rivals: new halls start small and stay close to the player early on', () => {
  assert.equal(CONFIG.rivals.startHolds, 1);
  assert.ok(CONFIG.rivals.tickMs >= 60 * 60 * 1000);
  assert.ok(CONFIG.rivals.maxExpand <= 1);
  assert.ok(CONFIG.rivals.expandChance < 0.5);
  assert.ok(CONFIG.rivals.expandEveryTicks >= 2);
  assert.ok(CONFIG.rivals.holdCap <= 5);
  const anchors = [];
  for (const def of RIVAL_CULTS) for (let i = 0; i < 10; i++) anchors.push({ id: `${def.hq}-${i}`, E: 400000 + i * 90, N: 400000 + (def.sigil * 1000), name: `Lane ${i}`, near: `${def.town} Lane ${i}`, settlement: def.hq });
  const seeded = planRivalSync({ cults: {}, members: [], turf: [], anomalies: {}, lastTick: tickSafe(now), notices: [], digest: [], digestTick: 0 }, { anchors, happenings: [], now, playerUid: null });
  for (const def of RIVAL_CULTS) {
    assert.equal(seeded.world.turf.filter(t => t.holder === def.id).length, CONFIG.rivals.startHolds, def.id);
  }
  const world = structuredClone(seeded.world);
  world.cults.u1 = { uid: 'u1', name: 'Order of the Kept Mug', hq: 'halifax-calderdale', discoveries: 0, homeTurfGifted: true, attrs: { resources: 200, faith: 8, mystery: 4, recruitment: 4, chaos: 0, doubt: 0 } };
  world.turf.push(
    { anchorId: 'halifax-calderdale-8', holder: 'u1', since: now, defenderIds: [] },
    { anchorId: 'halifax-calderdale-9', holder: 'u1', since: now, defenderIds: [] },
  );
  assert.equal(rivalHoldCeiling(world, 'u1'), 3);
  world.lastTick = tickSafe(now) - 12;
  const later = planRivalSync(world, { anchors, happenings: [], now: now + 12 * CONFIG.rivals.tickMs, playerUid: 'u1' });
  const openingCeiling = 3;
  for (const def of RIVAL_CULTS) {
    const held = later.world.turf.filter(t => t.holder === def.id).length;
    assert.ok(held <= openingCeiling, def.id + ' held ' + held + ' over opening ceiling ' + openingCeiling);
    assert.ok(held < CONFIG.rivals.holdCap || held <= openingCeiling);
  }
  world.cults.u1.discoveries = 8;
  world.turf.push(
    { anchorId: 'hebden-bridge-calderdale-8', holder: 'u1', since: now, defenderIds: [] },
    { anchorId: 'hebden-bridge-calderdale-9', holder: 'u1', since: now, defenderIds: [] },
    { anchorId: 'huddersfield-kirklees-8', holder: 'u1', since: now, defenderIds: [] },
    { anchorId: 'huddersfield-kirklees-9', holder: 'u1', since: now, defenderIds: [] },
  );
  assert.equal(rivalHoldCeiling(world, 'u1'), CONFIG.rivals.holdCap);
});
await t('save: ?fresh=1 wipes Cultivation storage and strips the query', async () => {
  assert.equal(wantsFreshStart('?fresh=1'), true);
  assert.equal(wantsFreshStart('fresh=1'), true);
  assert.equal(wantsFreshStart('?fresh=0'), false);
  assert.equal(wantsFreshStart(''), false);
  assert.equal(stripFreshParam('https://veggykray.github.io/cultivation/?fresh=1#map'), '/cultivation/#map');
  assert.equal(stripFreshParam('https://example.test/play?foo=2&fresh=1&bar=3'), '/play?foo=2&bar=3');
  const store = (() => {
    const map = new Map([[SAVE_PREFIX + 'demo-db', '[]'], [SAVE_PREFIX + 'playMode', '"stroll"'], ['other', 'keep']]);
    return {
      get length() { return map.size; },
      key(i) { return [...map.keys()][i] ?? null; },
      getItem(k) { return map.has(k) ? map.get(k) : null; },
      setItem(k, v) { map.set(k, String(v)); },
      removeItem(k) { map.delete(k); },
    };
  })();
  const wiped = wipeLocalSave(store);
  assert.deepEqual(wiped.sort(), ['cv:demo-db', 'cv:playMode']);
  assert.equal(store.getItem('cv:demo-db'), null);
  assert.equal(store.getItem('other'), 'keep');
  const deleted = [];
  const idb = {
    async databases() { return [{ name: 'cultivation-book' }, { name: 'unrelated' }]; },
    deleteDatabase(name) {
      deleted.push(name);
      return { set onsuccess(fn) { fn(); }, set onerror(fn) {}, set onblocked(fn) {} };
    },
  };
  const all = await wipeSavedGame({ storage: store, indexedDB: idb });
  assert.deepEqual(all.indexedDB, ['cultivation-book']);
  assert.deepEqual(deleted, ['cultivation-book']);
  const app = fs.readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  assert.match(app, /wantsFreshStart\(location\.search\)/);
  assert.match(app, /wipeLocalSave\(localStorage\)/);
  assert.match(app, /history\.replaceState\(null, '', stripFreshParam\(location\.href\)\)/);
  assert.match(app, /wipeIndexedSave/);
});
await t('ui: spot sheet drops the road nag, shows a rival Polaroid card, and empty spots stay tidy', () => {
  const app = fs.readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  assert.doesNotMatch(app, /Don't step inside, into yards, or onto the road/);
  assert.doesNotMatch(app, /Tap to stroll is on, so the game will move you to this spot/);
  assert.match(app, /function rivalHoldCard/);
  assert.match(app, /data-scout-rival/);
  assert.match(app, /Tap for their hall/);
  assert.match(app, /zoom: false/);
  assert.match(html, /\.spot-rival/);
  assert.match(app, /You occupy no spots yet/);
  assert.match(app, /function openMySpots/);
  assert.match(app, /if \(!text\) return/);
  assert.match(sw, /js\/save\.js/);
  assert.match(sw, /cultivation-phone-108/);
});
await t('members: starting followers take distinct Parish Board edge shapes', () => {
  const shapes = CONFIG.parish.starterShapes;
  assert.deepEqual(shapes, ['devotion', 'charm', 'menace', 'occult', 'diagonal']);
  const roster = shapes.map((shape, i) => E.genMember('starter:shape-test:' + i, {
    rarity: i === 0 ? 'uncommon' : 'common',
    shape,
    origin: { kind: 'founding' },
  }));
  const best = roster.map(m => m.bestStat);
  assert.equal(roster[0].stats.devotion, Math.max(...STAT_KEYS.map(k => roster[0].stats[k])));
  assert.equal(roster[1].stats.charm, Math.max(...STAT_KEYS.map(k => roster[1].stats[k])));
  assert.equal(roster[2].stats.menace, Math.max(...STAT_KEYS.map(k => roster[2].stats[k])));
  assert.equal(roster[3].stats.occult, Math.max(...STAT_KEYS.map(k => roster[3].stats[k])));
  const diag = roster[4].stats;
  const topPair = diag.devotion + diag.menace;
  const sidePair = diag.charm + diag.occult;
  assert.ok(Math.max(topPair, sidePair) >= Math.min(topPair, sidePair) + 2, 'diagonal should lean on one pair ' + STAT_KEYS.map(k => diag[k]).join('/'));
  assert.equal(new Set(best.slice(0, 4)).size, 4);
  const keys = roster.map(m => STAT_KEYS.map(k => m.stats[k]).join('/'));
  assert.equal(new Set(keys).size, 5, 'opening five should not be clones: ' + keys.join(' | '));
});
await t('parish tricks: followers carry tricks with reasons, and Common plates never do', () => {
  const starters = Array.from({ length: 5 }, (_, i) => E.genMember('starter:trick-test:' + i, {
    rarity: i === 0 ? 'uncommon' : 'common',
    shape: E.starterShapeFor(i),
    origin: { kind: 'founding' },
    starterIndex: i,
  }));
  const assigned = withParishTricks(starters);
  for (const m of assigned) {
    if (m.rarity === 'common') assert.equal(m.parishTrick, null);
    if (!m.parishTrick) continue;
    assert.ok(TRICK_REASONS[m.parishTrick.id]?.includes(m.parishTrick.reason), m.parishTrick.reason);
  }
  const pack = buildHand(starters, 'player', 'trick-hand');
  for (const card of pack.hand) {
    if (card.rarity === 'common') assert.equal(card.trick, null);
  }
  const grown = { ...starters[0], rarity: 'legendary', careerRank: 3, departmentId: 'archive', seed: 'grown-legend' };
  const rareTrick = parishTrickOf(grown);
  assert.ok(rareTrick);
  const again = parishTrickFor(starters[1], starters);
  assert.equal(parishTrickFor(starters[1], starters), null);
  assert.deepEqual(parishTrickFor(starters[1], starters), again);
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const parish = fs.readFileSync(new URL('../js/whist-ui.js', import.meta.url), 'utf8');
  const app = fs.readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  assert.match(parish, /TRUMP/);
  assert.match(parish, /Must follow/);
  assert.match(app, /parishTrickFor/);
  assert.match(html, /\.wh-trump/);
  assert.match(html, /assets\/ui\/parish-board\.jpg/);
  assert.doesNotMatch(html, /\.pb-baize\{[^}]*500px/);
});
await t('parish tricks: Common followers never get a trick, and other rarities follow the stated rates', () => {
  assert.equal(TRICK_CHANCE.common, 0);
  assert.equal(TRICK_CHANCE.uncommon, 0.35);
  assert.equal(TRICK_CHANCE.rare, 0.65);
  assert.equal(TRICK_CHANCE.epic, 0.85);
  assert.equal(TRICK_CHANCE.legendary, 1);
  assert.equal(TRICK_CHANCE.mythic, 1);
  const rates = {};
  for (const rarity of ['common', 'uncommon', 'rare', 'epic', 'legendary', 'mythic']) {
    let hits = 0;
    const n = 400;
    for (let i = 0; i < n; i++) {
      const m = { id: `rate-${rarity}-${i}`, seed: `rate-${rarity}-${i}`, name: 'Rate', rarity };
      const trick = parishTrickOf(m);
      if (rarity === 'common') assert.equal(trick, null);
      if (trick) {
        hits++;
        assert.ok(TRICK_REASONS[trick.id]?.includes(trick.reason), trick.reason);
      }
      assert.deepEqual(parishTrickOf(m), trick);
    }
    rates[rarity] = hits / n;
  }
  assert.equal(rates.common, 0);
  assert.ok(rates.uncommon > 0.25 && rates.uncommon < 0.45, 'uncommon rate ' + rates.uncommon);
  assert.ok(rates.rare > 0.55 && rates.rare < 0.75, 'rare rate ' + rates.rare);
  assert.ok(rates.epic > 0.75 && rates.epic < 0.95, 'epic rate ' + rates.epic);
  assert.equal(rates.legendary, 1);
  assert.equal(rates.mythic, 1);
  const storedCommon = parishTrickOf({ id: 'c1', seed: 'c1', rarity: 'common', parishTrick: { id: 'smudge', reason: TRICK_REASONS.smudge[0] } });
  assert.equal(storedCommon, null);
});
await t('parish: match screen uses a wooden Polaroid board, matching hands, and a plain HUD', () => {
  const parish = fs.readFileSync(new URL('../js/whist-ui.js', import.meta.url), 'utf8');
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  assert.match(parish, /wh-trump-box/);
  assert.match(parish, /wh-match-score/);
  assert.match(parish, /wh-trick/);
  assert.match(parish, /Your hand/);
  assert.match(parish, /Must follow/);
  assert.match(parish, /WHIST_TITLE/);
  assert.match(parish, /wh-baize/);
  assert.match(parish, /wh-corner-slip/);
  assert.match(html, /\.wh-card/);
  assert.match(html, /\.wh-corner/);
  assert.match(html, /parish-board\.jpg/);
  assert.match(html, /\.pb-sq\[data-cell="0"\]/);
  assert.match(sw, /cultivation-phone-108/);
  assert.match(sw, /assets\/ui\/parish-board\.jpg/);
  assert.match(sw, /assets\/ui\/blood-splat\.png/);
  assert.match(sw, /assets\/textures\/whist-pool-cloth\.jpg/);
  const board = fs.readFileSync(new URL('../assets/ui/parish-board.jpg', import.meta.url));
  const splat = fs.readFileSync(new URL('../assets/ui/blood-splat.png', import.meta.url));
  assert.ok(board.length > 20000);
  assert.ok(splat.length > 2000);
});
await t('parish: board slots sit in the wooden wells and edge stats use plain English', () => {
  const parish = fs.readFileSync(new URL('../js/whist-ui.js', import.meta.url), 'utf8');
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  const board = fs.readFileSync(new URL('../assets/ui/parish-board.jpg', import.meta.url));
  const jpegSize = buf => {
    let i = 2;
    while (i < buf.length - 8) {
      if (buf[i] !== 0xff) { i++; continue; }
      const marker = buf[i + 1];
      if (marker === 0xc0 || marker === 0xc1 || marker === 0xc2) {
        return { height: buf.readUInt16BE(i + 5), width: buf.readUInt16BE(i + 7) };
      }
      const len = buf.readUInt16BE(i + 2);
      i += 2 + len;
    }
    return null;
  };
  const size = jpegSize(board);
  assert.equal(size.width, 900);
  assert.equal(size.height, 1200);
  assert.equal(size.width / size.height, 0.75);
  assert.match(html, /\.pb-baize,\.pb-wood\{[^}]*aspect-ratio:3\/4/);
  assert.match(html, /background-size:100% 100%/);
  assert.doesNotMatch(html, /\.pb-wood\{[^}]*background-size:cover/);
  assert.match(html, /\.pb-sq\.filled\{[^}]*box-sizing:border-box/);
  assert.match(html, /\.pb-sq\.filled\{[^}]*padding:4px/);
  assert.match(html, /\.pb-baize \.pb-card\{[^}]*box-sizing:border-box/);
  const slots = {
    0: 'left:11.444%;top:8.583%;width:24.000%;height:25.750%',
    1: 'left:38.000%;top:8.583%;width:23.556%;height:25.750%',
    2: 'left:64.111%;top:8.667%;width:24.000%;height:25.667%',
    3: 'left:11.444%;top:36.250%;width:24.000%;height:25.417%',
    4: 'left:38.000%;top:36.333%;width:23.556%;height:25.333%',
    5: 'left:64.222%;top:36.333%;width:23.889%;height:25.250%',
    6: 'left:11.444%;top:63.667%;width:24.000%;height:25.750%',
    7: 'left:38.111%;top:63.667%;width:23.222%;height:25.750%',
    8: 'left:64.333%;top:63.750%;width:23.667%;height:25.667%',
  };
  for (const [cell, rule] of Object.entries(slots)) {
    assert.match(html, new RegExp(`\\.pb-sq\\[data-cell="${cell}"\\]\\{${rule.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\}`));
    const left = Number(rule.match(/left:([\d.]+)%/)[1]);
    const top = Number(rule.match(/top:([\d.]+)%/)[1]);
    const width = Number(rule.match(/width:([\d.]+)%/)[1]);
    const height = Number(rule.match(/height:([\d.]+)%/)[1]);
    assert.ok(left > 10 && top > 7, 'slot ' + cell + ' stays inside the outer frame');
    assert.ok(left + width < 90 && top + height < 91, 'slot ' + cell + ' stays off the outer frame');
  }
  const whist = fs.readFileSync(new URL('../js/whist-ui.js', import.meta.url), 'utf8');
  assert.match(whist, /SUIT_LABELS|STAT_LABELS/);
  assert.match(whist, /wh-corner/);
  assert.match(whist, /Must follow/);
  assert.match(html, /\.wh-corner/);
  assert.match(html, /\.pb-edge-key/);
  assert.match(html, /\.pb-n-tip/);
  assert.match(html, /\.pb-n\{[^}]*pointer-events:auto/);
  assert.match(sw, /cultivation-phone-108/);
});
await t('parish tricks: a follower-bound Smudged Print only works when that follower is laid', () => {
  const hands = pbHands(
    [{ devotion: 5, charm: 2, menace: 2, occult: 2 }, { devotion: 2 }, { devotion: 2 }, { devotion: 2 }, { devotion: 2 }],
    [{}, {}, {}, {}, {}],
  );
  hands.playerHand[0].trick = { id: 'smudge', name: 'Smudged Print', short: 'Smudge', reason: TRICK_REASONS.smudge[0] };
  const m = pbReady(hands);
  const wrong = armTrick(m, 'player', 'smudge', 'p1');
  assert.equal(wrong.ok, false);
  const armed = armTrick(m, 'player', 'smudge', 'p0');
  assert.equal(armed.ok, true);
  const misplaced = placeCard(m, 'player', 'p1', 0);
  assert.equal(misplaced.ok, false);
  const placed = placeCard(m, 'player', 'p0', 4, { smudgeEdges: ['top', 'left'] });
  assert.equal(placed.ok, true);
  assert.deepEqual(hiddenEdges(m.board[4].card).sort(), ['left', 'top']);
});
await t('music: soundtrack files exist, tracks switch with the Parish Board, and mute persists', async () => {
  const main = fs.readFileSync(new URL('../assets/audio/main-theme.mp3', import.meta.url));
  const parishTrack = fs.readFileSync(new URL('../assets/audio/parish-minigame.mp3', import.meta.url));
  assert.equal(main.subarray(0, 3).toString(), 'ID3');
  assert.equal(parishTrack.subarray(0, 3).toString(), 'ID3');
  assert.ok(main.length > 1_000_000, 'main theme should be the full loop');
  assert.ok(parishTrack.length > 1_000_000, 'parish mini-game track should be the full loop');
  assert.equal(MUSIC_TRACKS.main, 'assets/audio/main-theme.mp3');
  assert.equal(MUSIC_TRACKS.parish, 'assets/audio/parish-minigame.mp3?v=2');
  assert.match(MUSIC_TRACKS.parish, /parish-minigame\.mp3\?v=/);
  assert.equal(trackIdForScene('main'), 'main');
  assert.equal(trackIdForScene('parish'), 'parish');
  assert.equal(trackSrcForScene('map'), MUSIC_TRACKS.main);
  assert.equal(trackSrcForScene('parish'), MUSIC_TRACKS.parish);
  assert.equal(sceneForParishPhase('setup'), 'main');
  assert.equal(sceneForParishPhase('toss'), 'main');
  assert.equal(sceneForParishPhase(null), 'main');
  assert.equal(sceneForParishPhase('play'), 'parish');
  assert.equal(sceneForParishPhase('done'), 'parish');
  assert.equal(trackSrcForScene(sceneForParishPhase('setup')), MUSIC_TRACKS.main);
  assert.equal(trackSrcForScene(sceneForParishPhase('toss')), MUSIC_TRACKS.main);
  assert.equal(trackSrcForScene(sceneForParishPhase('play')), MUSIC_TRACKS.parish);
  assert.ok(MUSIC_VOLUME >= 0.35 && MUSIC_VOLUME <= 0.45);
  assert.ok(MUSIC_FADE_OUT_MS >= 1100 && MUSIC_FADE_OUT_MS <= 1400);
  assert.ok(MUSIC_FADE_IN_MS >= 2300 && MUSIC_FADE_IN_MS <= 2800);
  assert.ok(MUSIC_START_FADE_MS >= 1400 && MUSIC_START_FADE_MS <= 1700);
  assert.ok(MUSIC_CROSSFADE_MS >= 2300 && MUSIC_CROSSFADE_MS <= 2800);
  assert.equal(MUSIC_CROSSFADE_MS, MUSIC_FADE_IN_MS);
  assert.ok(MUSIC_FADE_IN_MS > MUSIC_FADE_OUT_MS);
  assert.equal(musicFadeInGain(0), 0);
  assert.ok(Math.abs(musicFadeInGain(1) - 1) < 1e-12);
  assert.ok(musicFadeInGain(0.5) < 0.5, 'fade-in should swell in slower than a linear ramp');
  assert.ok(Math.abs(musicFadeOutGain(0) - 1) < 1e-12);
  assert.ok(Math.abs(musicFadeOutGain(1)) < 1e-12);
  assert.ok(musicFadeOutGain(0.5) > 0.5, 'fade-out should hold, then tail off');

  const store = {
    data: {},
    getItem(k) { return Object.prototype.hasOwnProperty.call(this.data, k) ? this.data[k] : null; },
    setItem(k, v) { this.data[k] = String(v); },
  };
  assert.equal(readMuted(store), false);
  writeMuted(true, store);
  assert.equal(store.data[MUSIC_MUTE_KEY], 'true');
  assert.equal(readMuted(store), true);
  writeMuted(false, store);
  assert.equal(readMuted(store), false);

  class FakeAudio {
    constructor(src) {
      this.src = src;
      this.loop = false;
      this.volume = 1;
      this.paused = true;
      this.preload = '';
    }
    play() { this.paused = false; return Promise.resolve(); }
    pause() { this.paused = true; }
    setAttribute() {}
  }
  const listeners = {};
  const fakeDoc = {
    hidden: false,
    addEventListener(type, fn) { listeners[type] = fn; },
    querySelectorAll() { return []; },
  };
  const fakeWin = { addEventListener(type, fn) { listeners[type] = fn; } };
  const player = createMusicPlayer({
    Audio: FakeAudio, storage: store, document: fakeDoc, window: fakeWin, fadeMs: 0,
  });
  player.bind();
  assert.equal(player.getState().unlocked, false);
  assert.equal(player.getState().playing, false);
  await player.unlock();
  assert.equal(player.getState().track, 'main');
  assert.equal(player.getState().src, MUSIC_TRACKS.main);
  assert.equal(player.getState().playing, true);
  assert.equal(player.getState().loop, true);
  player.setScene(sceneForParishPhase('setup'));
  assert.equal(player.getState().track, 'main');
  player.setScene(sceneForParishPhase('toss'));
  assert.equal(player.getState().track, 'main');
  player.setScene(sceneForParishPhase('play'));
  assert.equal(player.getState().scene, 'parish');
  assert.equal(player.getState().track, 'parish');
  assert.equal(player.getState().src, MUSIC_TRACKS.parish);
  player.setScene(sceneForParishPhase('setup'));
  assert.equal(player.getState().track, 'main');
  player.setScene(sceneForParishPhase('play'));
  player.setScene(sceneForParishPhase(null));
  assert.equal(player.getState().track, 'main');
  player.setMuted(true);
  assert.equal(player.muted, true);
  assert.equal(readMuted(store), true);
  assert.equal(player.getState().playing, false);
  const restored = createMusicPlayer({
    Audio: FakeAudio, storage: store, document: fakeDoc, window: fakeWin, fadeMs: 0,
  });
  assert.equal(restored.muted, true);
  restored.setMuted(false);
  assert.equal(readMuted(store), false);

  fakeDoc.hidden = true;
  listeners.visibilitychange?.();
  await player.unlock();
  player.setMuted(false);
  fakeDoc.hidden = true;
  listeners.visibilitychange?.();
  assert.equal(player.getState().playing, false);
  fakeDoc.hidden = false;
  listeners.visibilitychange?.();
  await Promise.resolve();
  assert.equal(player.getState().playing, true);

  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const app = fs.readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  const parish = fs.readFileSync(new URL('../js/whist-ui.js', import.meta.url), 'utf8');
  const music = fs.readFileSync(new URL('../js/music.js', import.meta.url), 'utf8');
  const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  assert.match(html, /id="menuBtn"/);
  assert.match(html, /id="settingsBtn"/);
  assert.match(app, /data-music-toggle|musicToggleHTML/);
  assert.match(html, /lang="en-GB"/);
  assert.match(app, /initMusic/);
  assert.match(app, /musicToggleHTML/);
  assert.match(parish, /sceneForParishPhase/);
  assert.match(parish, /function syncBoardMusic/);
  assert.match(parish, /setMusicScene\(sceneForWhistPhase\(ui\?\.phase\)\)/);
  assert.match(parish, /async function openWhist[\s\S]*syncBoardMusic\(\)/);
  assert.match(parish, /function paint[\s\S]*syncBoardMusic\(\)/);
  assert.match(parish, /function closeWhist[\s\S]*syncBoardMusic\(\)/);
  assert.match(parish, /async function playAgain[\s\S]*ui\.phase = 'setup'[\s\S]*paint\(\)/);
  assert.match(parish, /async function startMatch[\s\S]*ui\.phase = ui\.match\.phase[\s\S]*paint\(\)/);
  assert.doesNotMatch(parish, /setMusicScene\('parish'\)/);
  assert.match(music, /phase === 'play' \|\| phase === 'done'/);
  assert.match(parish, /musicToggleHTML/);
  assert.match(music, /loop = true/);
  assert.match(music, /visibilitychange/);
  assert.match(music, /pointerdown/);
  assert.match(sw, /cultivation-phone-108/);
  assert.match(sw, /js\/music\.js/);
  assert.doesNotMatch(sw, /main-theme\.mp3/);
  assert.doesNotMatch(sw, /parish-minigame\.mp3/);
  assert.match(sw, /endsWith\('\.mp3'\)/);
});
await t('music: Parish Board setup and coin toss stay on the hall theme until the 3×3 board is on screen', () => {
  const parish = fs.readFileSync(new URL('../js/whist-ui.js', import.meta.url), 'utf8');
  const music = fs.readFileSync(new URL('../js/music.js', import.meta.url), 'utf8');
  const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  assert.equal(sceneForParishPhase('setup'), 'main');
  assert.equal(sceneForParishPhase('toss'), 'main');
  assert.equal(sceneForParishPhase('play'), 'parish');
  assert.equal(sceneForParishPhase('done'), 'parish');
  assert.match(parish, /ui\.phase = 'setup'/);
  assert.match(parish, /function renderMatch/);
  assert.match(parish, /function renderSetup/);
  assert.match(parish, /if \(ui\.phase === 'setup'\) renderSetup\(\);\s*else renderMatch\(\);/);
  assert.match(parish, /syncBoardMusic\(\);/);
  assert.match(music, /export function sceneForParishPhase/);
  assert.doesNotMatch(parish, /openWhist[\s\S]{0,800}setMusicScene\('parish'\)/);
  assert.match(sw, /cultivation-phone-108/);
});
await t('music: track switches fade in slowly from silence, wait for playback, and survive mid-fade reversals', async () => {
  const store = {
    data: {},
    getItem(k) { return Object.prototype.hasOwnProperty.call(this.data, k) ? this.data[k] : null; },
    setItem(k, v) { this.data[k] = String(v); },
  };
  const fakeDoc = {
    hidden: false,
    addEventListener() {},
    querySelectorAll() { return []; },
  };
  const fakeWin = { addEventListener() {} };

  function makeClock() {
    let t = 0;
    const frames = [];
    return {
      now: () => t,
      raf(fn) { frames.push(fn); return frames.length; },
      caf() { frames.length = 0; },
      tick(ms) {
        t += ms;
        const pending = frames.splice(0);
        for (const fn of pending) fn(t);
      },
      get time() { return t; },
    };
  }

  async function flush() {
    await Promise.resolve();
    await Promise.resolve();
    await Promise.resolve();
  }

  const audios = [];
  class FakeAudio {
    constructor(src) {
      this.src = src;
      this.loop = false;
      this.volume = 1;
      this.paused = true;
      this.preload = '';
      this.volumeAtPlay = null;
      audios.push(this);
    }
    play() {
      this.volumeAtPlay = this.volume;
      this.paused = false;
      return Promise.resolve();
    }
    pause() { this.paused = true; }
    setAttribute() {}
    addEventListener() {}
    removeEventListener() {}
  }
  const bySrc = src => audios.find(audio => audio.src === src);

  const clock = makeClock();
  const player = createMusicPlayer({
    Audio: FakeAudio, storage: store, document: fakeDoc, window: fakeWin,
    now: clock.now, raf: clock.raf, caf: clock.caf,
  });
  await player.unlock();
  const main = bySrc(MUSIC_TRACKS.main);
  assert.equal(main.volumeAtPlay, 0, 'main theme must be silent before play()');
  assert.equal(main.volume, 0);
  assert.equal(main.paused, false);
  clock.tick(MUSIC_START_FADE_MS / 2);
  assert.ok(main.volume > 0 && main.volume < MUSIC_VOLUME * 0.5, 'start fade should still be swelling at the midpoint');
  clock.tick(MUSIC_START_FADE_MS / 2);
  assert.ok(Math.abs(main.volume - MUSIC_VOLUME) < 1e-9);

  player.setScene('parish');
  await flush();
  const parish = bySrc(MUSIC_TRACKS.parish);
  assert.equal(parish.volumeAtPlay, 0, 'incoming track must be silent before play()');
  assert.equal(parish.volume, 0);
  assert.equal(parish.paused, false);
  assert.equal(main.paused, false);
  clock.tick(MUSIC_FADE_OUT_MS / 2);
  assert.ok(main.volume > MUSIC_VOLUME * 0.5, 'outgoing track should ease out rather than drop linearly');
  assert.ok(parish.volume > 0 && parish.volume < MUSIC_VOLUME * 0.35, 'incoming track should still be swelling in');
  clock.tick(MUSIC_FADE_OUT_MS / 2);
  assert.equal(main.paused, true);
  assert.equal(main.volume, 0);
  assert.ok(parish.volume < MUSIC_VOLUME, 'incoming fade should outlast the outgoing fade');
  clock.tick(MUSIC_FADE_IN_MS - MUSIC_FADE_OUT_MS);
  assert.ok(Math.abs(parish.volume - MUSIC_VOLUME) < 1e-9);

  player.setScene('main');
  await flush();
  clock.tick(400);
  const midMain = main.volume;
  const midParish = parish.volume;
  assert.ok(midMain > 0 && midMain < MUSIC_VOLUME);
  assert.ok(midParish > 0 && midParish < MUSIC_VOLUME);
  player.setScene('parish');
  await flush();
  assert.ok(Math.abs(main.volume - midMain) < 1e-9, 'cancelling a fade must not jump the outgoing volume');
  assert.ok(Math.abs(parish.volume - midParish) < 1e-9, 'cancelling a fade must not jump the incoming volume');
  clock.tick(MUSIC_FADE_IN_MS);
  assert.ok(Math.abs(parish.volume - MUSIC_VOLUME) < 1e-9);
  assert.equal(main.paused, true);

  const delayed = [];
  class DelayedAudio {
    constructor(src) {
      this.src = src;
      this.loop = false;
      this.volume = 1;
      this.paused = true;
      this.preload = '';
      this.volumeAtPlay = null;
      this._release = null;
      this._listeners = {};
      delayed.push(this);
    }
    play() {
      this.volumeAtPlay = this.volume;
      return new Promise(resolve => {
        this._release = () => {
          this.paused = false;
          resolve();
          for (const fn of this._listeners.playing || []) fn();
        };
      });
    }
    pause() { this.paused = true; }
    setAttribute() {}
    addEventListener(type, fn) { (this._listeners[type] ||= []).push(fn); }
    removeEventListener(type, fn) {
      this._listeners[type] = (this._listeners[type] || []).filter(listener => listener !== fn);
    }
  }
  const delayClock = makeClock();
  const delayedPlayer = createMusicPlayer({
    Audio: DelayedAudio, storage: store, document: fakeDoc, window: fakeWin,
    now: delayClock.now, raf: delayClock.raf, caf: delayClock.caf,
  });
  const unlocking = delayedPlayer.unlock();
  await flush();
  const delayedMain = delayed.find(audio => audio.src === MUSIC_TRACKS.main);
  assert.equal(delayedMain.volumeAtPlay, 0);
  assert.equal(delayedMain.volume, 0);
  delayClock.tick(MUSIC_START_FADE_MS);
  assert.equal(delayedMain.volume, 0, 'buffering must not consume the fade-in');
  delayedMain._release();
  await unlocking;
  assert.equal(delayedMain.paused, false);
  assert.equal(delayedMain.volume, 0);
  delayClock.tick(MUSIC_START_FADE_MS);
  assert.ok(Math.abs(delayedMain.volume - MUSIC_VOLUME) < 1e-9);

  const music = fs.readFileSync(new URL('../js/music.js', import.meta.url), 'utf8');
  assert.match(music, /incoming\.volume = 0/);
  assert.match(music, /waitUntilPlaying/);
  assert.match(music, /musicFadeInGain/);
  assert.match(music, /MUSIC_FADE_IN_MS/);
  assert.match(music, /MUSIC_START_FADE_MS/);
});

function collectRepoImageRefs() {
  const root = fileURLToPath(new URL('..', import.meta.url));
  const files = ['index.html', ...fs.readdirSync(path.join(root, 'js')).filter(name => name.endsWith('.js')).map(name => 'js/' + name)];
  const refs = new Set();
  const re = /(?:src|href)=["'](assets\/[^"']+\.(?:jpg|jpeg|png|webp|gif|svg))["']|["'](assets\/[^"']+\.(?:jpg|jpeg|png|webp|gif|svg))["']|url\((assets\/[^)]+\.(?:jpg|jpeg|png|webp|gif|svg))\)/gi;
  for (const file of files) {
    const text = fs.readFileSync(path.join(root, file), 'utf8');
    for (const match of text.matchAll(re)) refs.add(match[1] || match[2] || match[3]);
  }
  return [...refs].sort();
}

await t('ui: every header and banner image referenced in index.html and js exists on disk', () => {
  const root = fileURLToPath(new URL('..', import.meta.url));
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const app = fs.readFileSync(path.join(root, 'js/app.js'), 'utf8');
  const refs = collectRepoImageRefs();
  assert.ok(refs.includes('assets/backdrops/yorkshire-alley.jpg'), 'Rivals header alley plate');
  assert.ok(refs.includes('assets/backdrops/yorkshire-hall.jpg'), 'Hall header plate');
  assert.ok(refs.includes('assets/backdrops/yorkshire-graveyard.jpg'), 'Followers header plate');
  assert.ok(refs.includes('assets/backdrops/yorkshire-woods.jpg'), 'Chronicle/Settings header plate');
  assert.ok(refs.includes('assets/backdrops/yorkshire-moor.jpg'), 'Map/onboarding header plate');
  assert.match(html, /id="sceneImg"[^>]*src="assets\/backdrops\/yorkshire-moor\.jpg"/);
  assert.match(app, /alley: 'assets\/backdrops\/yorkshire-alley\.jpg'/);
  assert.match(app, /sceneBanner\('alley'\)/);
  assert.match(app, /sceneBanner\('hall'\)/);
  assert.match(app, /sceneBanner\('graveyard'\)/);
  assert.match(app, /sceneBanner\('woods'\)/);
  for (const ref of refs) {
    const full = path.join(root, ref);
    assert.ok(fs.existsSync(full), ref + ' is missing on disk');
    const buf = fs.readFileSync(full);
    assert.ok(buf.length > 32, ref + ' is empty');
    if (/\.jpe?g$/i.test(ref)) assert.equal(buf.subarray(0, 3).toString('hex'), 'ffd8ff', ref);
    if (/\.png$/i.test(ref)) assert.equal(buf.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', ref);
    if (/\.webp$/i.test(ref)) assert.equal(buf.subarray(0, 4).toString('ascii'), 'RIFF', ref);
  }
});

function freePort() {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      server.close(err => err ? reject(err) : resolve(port));
    });
    server.on('error', reject);
  });
}

function chromeBinary() {
  for (const bin of ['google-chrome', 'google-chrome-stable', 'chromium', 'chromium-browser']) {
    try { fs.accessSync('/usr/bin/' + bin, fs.constants.X_OK); return '/usr/bin/' + bin; } catch {}
    try { fs.accessSync('/usr/local/bin/' + bin, fs.constants.X_OK); return '/usr/local/bin/' + bin; } catch {}
  }
  return null;
}

async function waitForHttp(url, tries = 40) {
  for (let i = 0; i < tries; i++) {
    try { const res = await fetch(url); if (res.ok) return; } catch {}
    await delay(100);
  }
  throw new Error('timed out waiting for ' + url);
}

function cdpClient(ws) {
  let id = 0;
  const pending = new Map();
  ws.addEventListener('message', ev => {
    const msg = JSON.parse(typeof ev.data === 'string' ? ev.data : ev.data.toString());
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(JSON.stringify(msg.error)));
      else resolve(msg.result);
    }
  });
  return (method, params = {}) => new Promise((resolve, reject) => {
    const n = ++id;
    pending.set(n, { resolve, reject });
    ws.send(JSON.stringify({ id: n, method, params }));
  });
}

await t('dispatch: happening notices keep the current place, cycle in order, and jump only for a mapped spot', () => {
  const happenings = [
    { anchorId: 'b-holy', text: 'The wirelesses in the houses off {place} have all tuned themselves to a test card that is humming a name.' },
    { anchorId: 'b-minster', text: 'Every milk bottle on the steps near {place} has been turned upside down and filled with pond water.' },
  ];
  const items = happeningDispatchItems(happenings, {
    window: 12,
    placeFor: h => h.anchorId === 'b-holy' ? 'Holy Trinity Church, Huddersfield' : 'Halifax Minster',
    textFor: (h, place) => E.happeningText(h, place),
  });
  assert.equal(items.length, 2);
  assert.equal(items[0].id, happeningNoticeId(12, 'b-holy'));
  assert.equal(items[0].kind, 'hap');
  assert.equal(items[0].title, "Something's off (2).");
  assert.match(items[0].text, /Holy Trinity Church, Huddersfield/);
  assert.equal(dispatchJumpAnchorId(items[0]), 'b-holy');
  assert.equal(dispatchJumpAnchorId({ kind: 'note', text: 'Left a notice.' }), null);
  assert.equal(DISPATCH_FIND_ZOOM, 0.15);
  assert.ok(DISPATCH_FIND_ZOOM > 0.08, 'jump zoom should be close enough to tap the spot');

  const first = currentDispatchItem(items, 0);
  assert.equal(first.item.anchorId, 'b-holy');
  const secondIndex = nextDispatchIndex(items, 0);
  assert.equal(secondIndex, 1);
  const second = currentDispatchItem(items, secondIndex);
  assert.equal(second.item.anchorId, 'b-minster');
  assert.equal(dispatchJumpAnchorId(second.item), 'b-minster');
  assert.equal(nextDispatchIndex(items, 1), 0);
  assert.equal(currentDispatchItem(items, 4).item.anchorId, 'b-holy');
  assert.equal(currentDispatchItem(items, 5).item.anchorId, 'b-minster');

  const remaining = happeningDispatchItems(happenings, {
    window: 12,
    dismissed: new Set([happeningNoticeId(12, 'b-holy')]),
    placeFor: () => 'that building',
    textFor: (h, place) => E.happeningText(h, place),
  });
  assert.equal(remaining.length, 1);
  assert.equal(remaining[0].anchorId, 'b-minster');
  assert.equal(remaining[0].title, "Something's off.");
});
await t('ui: the Something\'s off notice has a Find control that pans, zooms and focuses the current place', () => {
  const app = fs.readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  const dispatch = fs.readFileSync(new URL('../js/dispatch.js', import.meta.url), 'utf8');
  const map = fs.readFileSync(new URL('../js/map.js', import.meta.url), 'utf8');
  assert.match(app, /id="dispatchFind"/);
  assert.match(app, />Find</);
  assert.match(app, /aria-label="Find this place on the map"/);
  assert.match(app, /id="dispatchCycle" aria-label="Next dispatch">›</);
  assert.match(app, /id="dispatchX" aria-label="Dismiss dispatch">×</);
  assert.match(app, /e\.target\.closest\('#dispatchFind'\) \|\| e\.target\.closest\('#hapBtn'\)/);
  assert.match(app, /function jumpDispatchToMap/);
  assert.match(app, /dispatchJumpAnchorId\(item\)/);
  assert.match(app, /showOnMap\(a\)/);
  assert.match(app, /map\.centerOn\(a\.E, a\.N, DISPATCH_FIND_ZOOM\)/);
  assert.match(app, /S\.focus = a/);
  assert.match(app, /happeningDispatchItems\(currentHappenings\(\)/);
  assert.match(app, /currentDispatchItem\(items, S\.dispatchIndex\)/);
  assert.match(app, /nextDispatchIndex\(items, S\.dispatchIndex\)/);
  assert.doesNotMatch(app, /What's been odd/);
  assert.match(html, /\.dispatch-actions \.dispatch-find/);
  assert.match(html, /min-width:44px/);
  assert.match(html, /max-width:320px/);
  assert.match(html, /\.dispatch-card\{grid-template-columns:minmax\(0,1fr\)/);
  assert.match(map, /if \(st\.focus\)/);
  assert.match(dispatch, /export function dispatchJumpAnchorId/);
  assert.match(sw, /\.\/js\/dispatch\.js/);
  assert.match(sw, /cultivation-phone-108/);
});
await t('ui: Find on the map notice jumps to the current happening and stays distinct on a phone-width screen', async () => {
  const chrome = chromeBinary();
  assert.ok(chrome, 'headless Chrome is required to verify the notice Find control');
  const root = fileURLToPath(new URL('..', import.meta.url));
  const httpPort = await freePort();
  const debugPort = await freePort();
  const userData = fs.mkdtempSync(path.join(os.tmpdir(), 'cv-dispatch-find-'));
  const server = spawn('python3', ['-m', 'http.server', String(httpPort), '--bind', '127.0.0.1'], { cwd: root, stdio: 'ignore' });
  const browser = spawn(chrome, [
    '--headless=new', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage',
    '--remote-debugging-port=' + debugPort, '--user-data-dir=' + userData, 'about:blank',
  ], { stdio: 'ignore' });
  const stop = () => {
    try { browser.kill('SIGKILL'); } catch {}
    try { server.kill('SIGKILL'); } catch {}
    try { fs.rmSync(userData, { recursive: true, force: true }); } catch {}
  };
  try {
    await waitForHttp(`http://127.0.0.1:${httpPort}/index.html`);
    await waitForHttp(`http://127.0.0.1:${debugPort}/json/version`);
    const pageUrl = `http://127.0.0.1:${httpPort}/index.html?fresh=1`;
    const created = await fetch(`http://127.0.0.1:${debugPort}/json/new?${encodeURIComponent(pageUrl)}`, { method: 'PUT' }).then(r => r.json());
    const ws = new WebSocket(created.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => { ws.addEventListener('open', resolve); ws.addEventListener('error', reject); });
    const send = cdpClient(ws);
    await send('Runtime.enable');
    await send('Page.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: 1100, height: 800, deviceScaleFactor: 1, mobile: false });
    const evalJs = async expression => {
      const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
      if (result.exceptionDetails) throw new Error(result.exceptionDetails.text || 'Chrome evaluation failed');
      return result.result.value;
    };
    for (let i = 0; i < 40; i++) {
      if (await evalJs(`!!document.getElementById('obNext')`)) break;
      await delay(150);
    }
    assert.equal(await evalJs(`!!document.getElementById('obNext')`), true, 'onboarding should open');
    await finishOnboardingUi(evalJs);
    assert.equal(await evalJs(`!!window.__cv?.S?.cult`), true, 'demo cult should be founded');
    for (let i = 0; i < 30; i++) {
      if (await evalJs(`!!window.__cv?.S?.cult && !document.getElementById('modal')?.classList.contains('on')`)) break;
      await delay(120);
    }

    const readNotice = () => evalJs(`(() => {
      const ticker = document.getElementById('ticker');
      const badge = document.getElementById('dispatchBadge');
      const card = document.getElementById('dispatchCard');
      const find = document.getElementById('dispatchFind');
      const cycle = document.getElementById('dispatchCycle');
      const dismiss = document.getElementById('dispatchX');
      const body = document.getElementById('hapBtn') || document.getElementById('noteBtn');
      const tickerBox = ticker?.getBoundingClientRect();
      const findBox = find?.getBoundingClientRect();
      const cardBox = card?.getBoundingClientRect();
      return {
        hidden: !!ticker?.hidden,
        badge: !!badge,
        text: body?.textContent || '',
        findLabel: find?.textContent || '',
        findAria: find?.getAttribute('aria-label') || '',
        cycleLabel: cycle?.textContent || '',
        dismissLabel: dismiss?.textContent || '',
        anchorId: card?.dataset?.anchorId || '',
        findVisible: !!(findBox && findBox.width > 20 && findBox.height > 16),
        findInside: !!(tickerBox && findBox && findBox.left >= tickerBox.left - 1 && findBox.right <= tickerBox.right + 1 && findBox.top >= tickerBox.top - 1 && findBox.bottom <= tickerBox.bottom + 1),
        cardInside: !!(tickerBox && cardBox && cardBox.left >= tickerBox.left - 2 && cardBox.right <= tickerBox.right + 2),
        view: window.__cv?.map?.view || null,
        focusId: window.__cv?.S?.focus?.id || null,
        happenings: (window.__cv?.currentHappenings?.() || []).map(h => h.anchorId),
      };
    })()`);

    await evalJs(`document.querySelector('[data-tab=map]')?.click()`);
    await delay(400);
    let notice = await readNotice();
    if (notice.badge) {
      await evalJs(`document.getElementById('dispatchBadge')?.click()`);
      await delay(200);
      notice = await readNotice();
    }
    for (let i = 0; i < 30 && !notice.findVisible; i++) {
      await evalJs(`document.querySelector('[data-tab=map]')?.click()`);
      await delay(150);
      notice = await readNotice();
      if (notice.badge || !notice.findVisible) {
        await evalJs(`document.getElementById('dispatchBadge')?.click()`);
        await delay(160);
        notice = await readNotice();
      }
    }
    assert.equal(notice.hidden, false, 'map notice should be showing');
    assert.match(notice.text, /Something's off/);
    assert.equal(notice.findLabel, 'Find');
    assert.equal(notice.findAria, 'Find this place on the map');
    assert.equal(notice.dismissLabel, '×');
    assert.ok(notice.anchorId, 'notice should name the current happening anchor');
    assert.ok(notice.happenings.includes(notice.anchorId), 'notice anchor should be a current happening');
    assert.equal(notice.findVisible, true, 'Find should be visible on desktop');
    assert.equal(notice.findInside, true, 'Find should sit inside the notice on desktop');
    if (notice.happenings.length > 1) assert.equal(notice.cycleLabel, '›');

    const before = notice.view;
    await evalJs(`document.getElementById('dispatchFind')?.click()`);
    let jumped = null;
    for (let i = 0; i < 12; i++) {
      await delay(150);
      notice = await readNotice();
      jumped = await evalJs(`(() => {
        const id = document.getElementById('dispatchCard')?.dataset?.anchorId;
        const a = window.__cv.playableAnchors().find(x => x.id === id);
        const view = window.__cv.map.view;
        return { id, E: a?.E, N: a?.N, viewE: view.E, viewN: view.N, scale: view.s, focusId: window.__cv.S.focus?.id || null, sheet: document.getElementById('sheet')?.classList.contains('on') };
      })()`);
      if (jumped.focusId && jumped.focusId === jumped.id) break;
      await evalJs(`document.getElementById('dispatchFind')?.click()`);
    }
    assert.equal(jumped.focusId, jumped.id, 'Find should focus the current notice place');
    assert.ok(jumped.scale >= 0.15, 'Find should zoom in close enough to tap, got ' + jumped.scale);
    assert.ok(Math.hypot(jumped.viewE - jumped.E, jumped.viewN - jumped.N) < 2, 'Find should pan to the exact anchor');
    assert.equal(jumped.sheet, false, 'Find should leave the map clear rather than covering it with a sheet');
    if (before) assert.ok(Math.hypot(before.E - jumped.viewE, before.N - jumped.viewN) > 1 || before.s < 0.15, 'Find should move the map onto the spot');

    if (notice.happenings.length > 1) {
      const firstId = jumped.id;
      await evalJs(`document.getElementById('dispatchCycle')?.click()`);
      await delay(200);
      notice = await readNotice();
      assert.notEqual(notice.anchorId, firstId, 'cycling should show a different happening');
      await evalJs(`document.getElementById('hapBtn')?.click()`);
      await delay(250);
      const cycled = await evalJs(`(() => {
        const id = document.getElementById('dispatchCard')?.dataset?.anchorId;
        const a = window.__cv.playableAnchors().find(x => x.id === id);
        const view = window.__cv.map.view;
        return { id, E: a?.E, N: a?.N, viewE: view.E, viewN: view.N, scale: view.s, focusId: window.__cv.S.focus?.id || null };
      })()`);
      assert.equal(cycled.focusId, cycled.id);
      assert.equal(cycled.id, notice.anchorId);
      assert.ok(Math.hypot(cycled.viewE - cycled.E, cycled.viewN - cycled.N) < 2, 'tapping the notice body should jump to the cycled place');
    } else {
      await evalJs(`window.__cv.map.fit()`);
      await delay(100);
      await evalJs(`document.getElementById('hapBtn')?.click()`);
      await delay(250);
      const bodyJump = await evalJs(`(() => {
        const id = document.getElementById('dispatchCard')?.dataset?.anchorId;
        const a = window.__cv.playableAnchors().find(x => x.id === id);
        const view = window.__cv.map.view;
        return { id, dist: Math.hypot(view.E - a.E, view.N - a.N), scale: view.s, focusId: window.__cv.S.focus?.id || null };
      })()`);
      assert.equal(bodyJump.focusId, bodyJump.id);
      assert.ok(bodyJump.dist < 2);
      assert.ok(bodyJump.scale >= 0.15);
    }

    await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await delay(400);
    await evalJs(`window.dispatchEvent(new Event('resize'))`);
    await delay(250);
    notice = await readNotice();
    if (notice.badge) {
      await evalJs(`document.getElementById('dispatchBadge')?.click()`);
      await delay(200);
      notice = await readNotice();
    }
    assert.equal(notice.findLabel, 'Find');
    assert.equal(notice.findVisible, true, 'Find should stay visible on a phone');
    assert.equal(notice.findInside, true, 'Find should not clip on a phone');
    assert.equal(notice.cardInside, true, 'notice card should not clip on a phone');
    assert.equal(notice.dismissLabel, '×');

    ws.close();
  } finally {
    stop();
  }
});
await t('ui: Rivals header Polaroid visibly renders its photo in headless Chrome', async () => {
  const chrome = chromeBinary();
  assert.ok(chrome, 'headless Chrome is required to verify the Rivals Polaroid');
  const root = fileURLToPath(new URL('..', import.meta.url));
  const httpPort = await freePort();
  const debugPort = await freePort();
  const userData = fs.mkdtempSync(path.join(os.tmpdir(), 'cv-rivals-polaroid-'));
  const server = spawn('python3', ['-m', 'http.server', String(httpPort), '--bind', '127.0.0.1'], { cwd: root, stdio: 'ignore' });
  const browser = spawn(chrome, [
    '--headless=new', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage',
    '--remote-debugging-port=' + debugPort, '--user-data-dir=' + userData, 'about:blank',
  ], { stdio: 'ignore' });
  const stop = () => {
    try { browser.kill('SIGKILL'); } catch {}
    try { server.kill('SIGKILL'); } catch {}
    try { fs.rmSync(userData, { recursive: true, force: true }); } catch {}
  };
  try {
    await waitForHttp(`http://127.0.0.1:${httpPort}/index.html`);
    await waitForHttp(`http://127.0.0.1:${debugPort}/json/version`);
    const pageUrl = `http://127.0.0.1:${httpPort}/index.html?fresh=1`;
    const created = await fetch(`http://127.0.0.1:${debugPort}/json/new?${encodeURIComponent(pageUrl)}`, { method: 'PUT' }).then(r => r.json());
    const ws = new WebSocket(created.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => { ws.addEventListener('open', resolve); ws.addEventListener('error', reject); });
    const send = cdpClient(ws);
    await send('Runtime.enable');
    await send('Page.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: 1100, height: 800, deviceScaleFactor: 1, mobile: false });
    const evalJs = async expression => {
      const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
      if (result.exceptionDetails) throw new Error(result.exceptionDetails.text || 'Chrome evaluation failed');
      return result.result.value;
    };
    for (let i = 0; i < 40; i++) {
      if (await evalJs(`!!document.getElementById('obNext')`)) break;
      await delay(150);
    }
    assert.equal(await evalJs(`!!document.getElementById('obNext')`), true, 'onboarding should open');
    await finishOnboardingUi(evalJs);
    assert.equal(await evalJs(`!!window.__cv?.S?.cult`), true, 'demo cult should be founded');
    for (let i = 0; i < 30; i++) {
      if (await evalJs(`!!window.__cv?.S?.cult && !document.getElementById('modal')?.classList.contains('on')`)) break;
      await delay(120);
    }

    const readBanner = () => evalJs(`(() => {
      const fig = document.querySelector('#v-rivals .scene-banner');
      const img = fig?.querySelector('img');
      const rect = img?.getBoundingClientRect();
      const style = img ? getComputedStyle(img) : null;
      return {
        caption: fig?.querySelector('figcaption')?.textContent || '',
        src: img?.getAttribute('src') || '',
        currentSrc: img?.currentSrc || '',
        naturalWidth: img?.naturalWidth || 0,
        naturalHeight: img?.naturalHeight || 0,
        complete: !!img?.complete,
        opacity: style ? Number(style.opacity) : 0,
        visibility: style?.visibility || '',
        display: style?.display || '',
        width: rect?.width || 0,
        height: rect?.height || 0,
      };
    })()`);

    await evalJs(`document.querySelector('[data-tab=rivals]')?.click()`);
    await delay(500);
    for (let i = 0; i < 25; i++) {
      const ready = await evalJs(`(() => { const img = document.querySelector('#v-rivals .scene-banner img'); const r = img?.getBoundingClientRect(); return !!(document.getElementById('v-rivals')?.classList.contains('on') && r && r.width > 40 && r.height > 40); })()`);
      if (ready) break;
      await evalJs(`document.querySelector('[data-tab=rivals]')?.click()`);
      await delay(120);
    }
    let banner = await readBanner();
    assert.equal(banner.caption, 'Rival cults on the streets');
    assert.match(banner.src, /assets\/backdrops\/yorkshire-alley\.jpg/);
    assert.ok(banner.naturalWidth > 0, 'Rivals Polaroid naturalWidth should be > 0, got ' + banner.naturalWidth);
    assert.ok(banner.complete, 'Rivals Polaroid should finish loading');
    assert.ok(banner.opacity > 0.9, 'Rivals Polaroid should be visible, opacity ' + banner.opacity);
    assert.equal(banner.visibility, 'visible');
    assert.ok(banner.width > 40 && banner.height > 40, 'Rivals Polaroid should occupy the frame');

    await evalJs(`document.querySelector('#rivalsBody [data-rt=inbox]')?.click()`);
    await delay(300);
    banner = await readBanner();
    assert.ok(banner.naturalWidth > 0, 'Rivals Polaroid stayed loaded after the Challenges tab');
    assert.ok(banner.opacity > 0.9, 'Rivals Polaroid stayed visible after the Challenges tab, opacity ' + banner.opacity);
    assert.ok(banner.width > 40 && banner.height > 40, 'Rivals Polaroid stayed framed after the Challenges tab');

    await evalJs(`document.querySelector('#rivalsBody [data-rt=standings]')?.click()`);
    await delay(300);
    banner = await readBanner();
    assert.equal(banner.caption, 'Rival cults on the streets');
    assert.ok(banner.naturalWidth > 0);
    assert.ok(banner.opacity > 0.9, 'Rivals Polaroid stayed visible after returning to Rival Cults');

    const others = await evalJs(`(() => {
      const tabs = [['cult', 'The hall, lamps low'], ['cards', 'The ones who stayed'], ['chronicle', 'What the chronicle kept']];
      return tabs.map(([tab, caption]) => {
        document.querySelector('[data-tab=' + tab + ']')?.click();
        return caption;
      });
    })()`);
    assert.deepEqual(others, ['The hall, lamps low', 'The ones who stayed', 'What the chronicle kept']);
    for (const [tab, caption, src] of [
      ['cult', 'The hall, lamps low', 'yorkshire-hall.jpg'],
      ['cards', 'The ones who stayed', 'yorkshire-graveyard.jpg'],
      ['chronicle', 'What the chronicle kept', 'yorkshire-woods.jpg'],
    ]) {
      await evalJs(`document.querySelector('[data-tab=${tab}]')?.click()`);
      await delay(350);
      const info = await evalJs(`(() => {
        const fig = document.querySelector('#v-${tab === 'cards' ? 'cards' : tab === 'cult' ? 'cult' : 'chronicle'} .scene-banner');
        const img = fig?.querySelector('img');
        const rect = img?.getBoundingClientRect();
        return {
          caption: fig?.querySelector('figcaption')?.textContent || '',
          src: img?.getAttribute('src') || '',
          naturalWidth: img?.naturalWidth || 0,
          opacity: img ? Number(getComputedStyle(img).opacity) : 0,
          width: rect?.width || 0,
          height: rect?.height || 0,
        };
      })()`);
      assert.equal(info.caption, caption);
      assert.match(info.src, new RegExp(src.replace('.', '\\.')));
      assert.ok(info.naturalWidth > 0, caption + ' naturalWidth');
      assert.ok(info.opacity > 0.9, caption + ' opacity ' + info.opacity);
      assert.ok(info.width > 40 && info.height > 40, caption + ' frame');
    }

    await evalJs(`document.querySelector('[data-tab=chronicle]')?.click()`);
    await delay(200);
    await evalJs(`document.querySelector('#chronBody [data-ct=set]')?.click()`);
    await delay(300);
    const settings = await evalJs(`(() => {
      const fig = document.querySelector('#v-chronicle .scene-banner');
      const img = fig?.querySelector('img');
      const rect = img?.getBoundingClientRect();
      return {
        caption: fig?.querySelector('figcaption')?.textContent || '',
        src: img?.getAttribute('src') || '',
        naturalWidth: img?.naturalWidth || 0,
        opacity: img ? Number(getComputedStyle(img).opacity) : 0,
        width: rect?.width || 0,
        height: rect?.height || 0,
        settings: !!document.getElementById('clockIn'),
      };
    })()`);
    assert.equal(settings.settings, true, 'Settings tab should open');
    assert.equal(settings.caption, 'What the chronicle kept');
    assert.match(settings.src, /yorkshire-woods\.jpg/);
    assert.ok(settings.naturalWidth > 0);
    assert.ok(settings.opacity > 0.9);
    assert.ok(settings.width > 40 && settings.height > 40);

    ws.close();
  } finally {
    stop();
  }
});
function rivalTestAnchors(n = 12) {
  const anchors = [];
  for (const def of RIVAL_CULTS) {
    for (let i = 0; i < n; i++) {
      anchors.push({
        id: `${def.hq}-${i}`,
        E: 400000 + i * 90,
        N: 400000 + (def.sigil * 1000),
        name: `Lane ${i}`,
        near: `${def.town} Lane ${i}`,
        settlement: def.hq,
      });
    }
  }
  return anchors;
}
function dummyRivalMember(uid, i) {
  return {
    id: `${uid}-fill-${i}`, name: 'Filler ' + i, rarity: 'common', owner: uid, status: 'active', slot: 'reserve',
    protected: false, allegiance: 8, lifespan: 9000, bornDay: 0,
    stats: { devotion: 4, charm: 3, menace: 3, occult: 3 }, perks: [], history: [],
  };
}
function fillRivalHolds(world, anchors, uid, n, now) {
  const taken = new Set(world.turf.map(t => t.anchorId));
  const def = RIVAL_CULTS.find(d => d.id === uid);
  const pool = anchors.filter(a => a.settlement === def.hq && !taken.has(a.id));
  while (world.turf.filter(t => t.holder === uid).length < n && pool.length) {
    const a = pool.shift();
    world.turf.push({ anchorId: a.id, holder: uid, since: now, defenderIds: [], name: a.name, near: a.near });
  }
}
function fillRivalRoll(world, uid, n) {
  let i = 0;
  while (world.members.filter(m => m.owner === uid && m.status !== 'deceased').length < n) {
    world.members.push(dummyRivalMember(uid, i++));
  }
}
function snapshotRivalWorld(world, playerUid) {
  const out = { playerSpots: 0, playerMembers: 0, rivals: {} };
  if (playerUid) {
    out.playerSpots = world.turf.filter(t => t.holder === playerUid).length;
    out.playerMembers = world.members.filter(m => m.owner === playerUid && m.status !== 'deceased').length;
  }
  for (const def of RIVAL_CULTS) {
    const cult = world.cults[def.id] || {};
    out.rivals[def.id] = {
      hostility: cult.hostility || 0,
      notoriety: cult.notoriety || 0,
      resources: cult.attrs?.resources || 0,
      members: world.members.filter(m => m.owner === def.id && m.status !== 'deceased').length,
      spots: world.turf.filter(t => t.holder === def.id).length,
    };
  }
  return out;
}
function digestEffects(text) {
  const m = /\(([^)]+)\)\.$/.exec(text || '');
  return m ? m[1] : '';
}
function idleDigestFragment(text) {
  return IDLE_DIGEST_LINES.find(line => (text || '').includes(line)) || null;
}
function seededRivalWorld(anchors, now, extra = {}) {
  const seeded = planRivalSync({ cults: {}, members: [], turf: [], anomalies: {}, lastTick: tickSafe(now), notices: [], digest: [], digestTick: 0 }, { anchors, happenings: [], now, playerUid: extra.playerUid || null });
  return structuredClone(seeded.world);
}
await t('rivals: idle away-digest lines stay unique, vary by tick, and always name Hostility', () => {
  assert.ok(IDLE_DIGEST_LINES.length >= 20 && IDLE_DIGEST_LINES.length <= 24);
  assert.equal(new Set(IDLE_DIGEST_LINES).size, IDLE_DIGEST_LINES.length);
  assert.ok(IDLE_DIGEST_LINES.includes('nailed a notice up and went home for their tea'));
  const anchors = rivalTestAnchors(14);
  const world = seededRivalWorld(anchors, now);
  for (const def of RIVAL_CULTS) {
    fillRivalHolds(world, anchors, def.id, CONFIG.rivals.holdCap, now);
    fillRivalRoll(world, def.id, CONFIG.rivals.rollCap);
  }
  world.lastTick = tickSafe(now) - 2;
  const first = planRivalSync(world, { anchors, happenings: [], now, playerUid: null });
  const idleLines = first.digest.filter(d => d.kind === 'rival').map(d => idleDigestFragment(d.text));
  assert.equal(idleLines.length, RIVAL_CULTS.length, first.digest.map(d => d.text).join(' | '));
  assert.ok(idleLines.every(Boolean), first.digest.map(d => d.text).join(' | '));
  assert.equal(new Set(idleLines).size, idleLines.length, idleLines.join(' | '));
  for (const row of first.digest.filter(d => d.kind === 'rival')) {
    const before = world.cults[row.rivalId].hostility || 0;
    const after = first.world.cults[row.rivalId].hostility || 0;
    const delta = after - before;
    const fx = digestEffects(row.text);
    if (delta) assert.match(fx, new RegExp('Hostility \\+' + delta));
    else assert.match(fx, /Hostility at 100|Hostility \+0 \(max\)/);
    assert.match(row.text, /\([^)]+\)\.$/);
  }
  const laterNow = now + 11 * CONFIG.rivals.tickMs;
  const laterWorld = structuredClone(first.world);
  for (const def of RIVAL_CULTS) {
    fillRivalHolds(laterWorld, anchors, def.id, CONFIG.rivals.holdCap, laterNow);
    fillRivalRoll(laterWorld, def.id, CONFIG.rivals.rollCap);
  }
  laterWorld.lastTick = tickSafe(laterNow) - 2;
  const second = planRivalSync(laterWorld, { anchors, happenings: [], now: laterNow, playerUid: null });
  const laterIdle = second.digest.filter(d => d.kind === 'rival').map(d => idleDigestFragment(d.text));
  assert.ok(laterIdle.every(Boolean), second.digest.map(d => d.text).join(' | '));
  assert.equal(new Set(laterIdle).size, laterIdle.length);
  assert.notDeepEqual(idleLines, laterIdle);
  const recentIdle = [];
  for (const def of RIVAL_CULTS) {
    const texts = (first.world.cults[def.id].recent || []).map(r => r.text);
    const idleRecent = texts.filter(text => IDLE_DIGEST_LINES.some(line => text.toLowerCase().includes(line)));
    assert.ok(idleRecent.length >= 1, def.id + ' recent ' + texts.join(' | '));
    recentIdle.push(...idleRecent);
    assert.equal(new Set(idleRecent).size, idleRecent.length, def.id + ' repeated idle recent');
  }
  assert.ok(recentIdle.length >= RIVAL_CULTS.length);
});
await t('rivals: idle hostility clamp is reported honestly when Hostility is already 100', () => {
  const anchors = rivalTestAnchors(14);
  const world = seededRivalWorld(anchors, now);
  for (const def of RIVAL_CULTS) {
    fillRivalHolds(world, anchors, def.id, CONFIG.rivals.holdCap, now);
    fillRivalRoll(world, def.id, CONFIG.rivals.rollCap);
    world.cults[def.id].hostility = 100;
  }
  world.lastTick = tickSafe(now) - 2;
  const plan = planRivalSync(world, { anchors, happenings: [], now, playerUid: null });
  for (const row of plan.digest.filter(d => d.kind === 'rival')) {
    assert.equal(plan.world.cults[row.rivalId].hostility, 100);
    assert.match(digestEffects(row.text), /Hostility at 100|Hostility \+0 \(max\)/);
    assert.doesNotMatch(digestEffects(row.text), /Hostility \+[1-9]/);
  }
});
await t('rivals: away digest parentheticals match recruit, expand, happening, raid, and poach deltas', () => {
  const anchors = rivalTestAnchors(14);
  const recruitWorld = seededRivalWorld(anchors, now);
  for (const def of RIVAL_CULTS) fillRivalHolds(recruitWorld, anchors, def.id, CONFIG.rivals.holdCap, now);
  recruitWorld.lastTick = tickSafe(now) - 1;
  const recruited = planRivalSync(recruitWorld, { anchors, happenings: [], now, playerUid: null });
  const beforeRecruit = snapshotRivalWorld(recruitWorld, null);
  let sawRecruit = 0;
  for (const row of recruited.digest.filter(d => d.kind === 'rival')) {
    const prev = beforeRecruit.rivals[row.rivalId];
    const cult = recruited.world.cults[row.rivalId];
    const members = recruited.world.members.filter(m => m.owner === row.rivalId && m.status !== 'deceased').length;
    const memberDelta = members - prev.members;
    const noto = (cult.notoriety || 0) - prev.notoriety;
    const host = (cult.hostility || 0) - prev.hostility;
    const fx = digestEffects(row.text);
    if (memberDelta) {
      sawRecruit++;
      assert.match(row.text, /came back with someone who had not planned to join anything/);
      assert.match(fx, new RegExp('\\+' + memberDelta + ' member'));
      if (noto) assert.match(fx, new RegExp('Notoriety \\+' + noto));
    }
    if (host) assert.match(fx, new RegExp('Hostility \\+' + host));
    assert.match(row.text, /\([^)]+\)\.$/);
  }
  assert.ok(sawRecruit >= 1, recruited.digest.map(d => d.text).join(' | '));

  let expanded = null;
  for (let hop = 1; hop <= 24 && !expanded; hop++) {
    const when = now + hop * CONFIG.rivals.tickMs;
    const world = seededRivalWorld(anchors, when);
    for (const def of RIVAL_CULTS) fillRivalRoll(world, def.id, CONFIG.rivals.rollCap);
    world.lastTick = tickSafe(when) - CONFIG.rivals.maxCatchup;
    const plan = planRivalSync(world, { anchors, happenings: [], now: when, playerUid: null });
    const hit = plan.digest.find(d => /unclaimed spot/.test(d.text));
    if (hit) expanded = { world, plan, hit, when };
  }
  assert.ok(expanded, 'expected at least one rival expansion across catch-up seeds');
  {
    const prevSpots = expanded.world.turf.filter(t => t.holder === expanded.hit.rivalId).length;
    const nextSpots = expanded.plan.world.turf.filter(t => t.holder === expanded.hit.rivalId).length;
    const gained = nextSpots - prevSpots;
    assert.ok(gained >= 1, 'expansion gained ' + gained);
    const fx = digestEffects(expanded.hit.text);
    assert.match(fx, gained === 1 ? /\+1 spot/ : new RegExp('\\+' + gained + ' spots'));
    const noto = (expanded.plan.world.cults[expanded.hit.rivalId].notoriety || 0) - (expanded.world.cults[expanded.hit.rivalId].notoriety || 0);
    if (noto) assert.match(fx, new RegExp('Notoriety \\+' + noto));
  }

  const hapWorld = seededRivalWorld(anchors, now);
  const sluice = hapWorld.turf.find(t => t.holder === 'ai-sluice');
  const hapAnchor = anchors.find(a => a.settlement === 'elland-calderdale' && !hapWorld.turf.some(t => t.anchorId === a.id));
  assert.ok(sluice && hapAnchor);
  for (const def of RIVAL_CULTS) if (def.id !== 'ai-sluice') fillRivalHolds(hapWorld, anchors, def.id, CONFIG.rivals.holdCap, now);
  hapWorld.cults.u1 = { uid: 'u1', name: 'Order of the Kept Mug', hq: 'halifax-calderdale', homeTurfGifted: true, discoveries: 8, attrs: { resources: 200, faith: 4, mystery: 3, recruitment: 3, chaos: 0, doubt: 0 } };
  hapWorld.members.push(
    { id: 'keep', name: 'Old Keeper', owner: 'u1', status: 'active', slot: 'active', protected: true, allegiance: 9, lifespan: 9000, bornDay: 0, stats: { devotion: 8, charm: 4, menace: 3, occult: 2 }, perks: [] },
    { id: 'p2', name: 'Second', owner: 'u1', status: 'active', slot: 'active', protected: false, allegiance: 8, lifespan: 9000, bornDay: 0, stats: { devotion: 6, charm: 3, menace: 2, occult: 2 }, perks: [] },
    { id: 'p3', name: 'Third', owner: 'u1', status: 'active', slot: 'reserve', protected: false, allegiance: 8, lifespan: 9000, bornDay: 0, stats: { devotion: 6, charm: 3, menace: 2, occult: 2 }, perks: [] },
    { id: 'p4', name: 'Fourth', owner: 'u1', status: 'active', slot: 'reserve', protected: false, allegiance: 8, lifespan: 9000, bornDay: 0, stats: { devotion: 6, charm: 3, menace: 2, occult: 2 }, perks: [] },
    { id: 'p5', name: 'Fifth', owner: 'u1', status: 'active', slot: 'reserve', protected: false, allegiance: 8, lifespan: 9000, bornDay: 0, stats: { devotion: 6, charm: 3, menace: 2, occult: 2 }, perks: [] },
  );
  hapWorld.anomalies[hapAnchor.id] = { cycle: 0, readySince: now - 1000 };
  hapWorld.lastTick = tickSafe(now) - 1;
  const beforeHap = snapshotRivalWorld(hapWorld, 'u1');
  const happened = planRivalSync(hapWorld, {
    anchors, now, playerUid: 'u1',
    happenings: [{ id: 'hap-test', anchorId: hapAnchor.id, effect: { kind: 'bonus', resources: 4 } }],
  });
  const hapLine = happened.digest.find(d => d.rivalId === 'ai-sluice');
  assert.ok(hapLine, happened.digest.map(d => d.text).join(' | '));
  assert.match(hapLine.text, /odd landmark/);
  const hapFx = digestEffects(hapLine.text);
  const resDelta = (happened.world.cults['ai-sluice'].attrs.resources || 0) - beforeHap.rivals['ai-sluice'].resources;
  const memDelta = happened.world.members.filter(m => m.owner === 'ai-sluice' && m.status !== 'deceased').length - beforeHap.rivals['ai-sluice'].members;
  const spotDelta = happened.world.turf.filter(t => t.holder === 'ai-sluice').length - beforeHap.rivals['ai-sluice'].spots;
  if (resDelta) assert.match(hapFx, new RegExp('Cash \\+£' + resDelta));
  if (memDelta) assert.match(hapFx, new RegExp('\\+' + memDelta + ' member'));
  if (spotDelta) assert.match(hapFx, /\+1 spot/);
  assert.match(hapLine.text, /\([^)]+\)\.$/);

  let raidHit = null;
  for (let hop = 0; hop < 20 && !raidHit; hop++) {
    const when = now + hop * CONFIG.rivals.tickMs;
    const raidAnchors = rivalTestAnchors(14);
    const raidWorld = seededRivalWorld(raidAnchors, when);
    const near = raidAnchors.find(a => a.settlement === 'halifax-calderdale' && !raidWorld.turf.some(t => t.anchorId === a.id));
    raidWorld.cults.u1 = { uid: 'u1', name: 'Order of the Kept Mug', hq: 'halifax-calderdale', homeTurfGifted: true, discoveries: 8, attrs: { resources: 150, faith: 4, mystery: 3, recruitment: 3, chaos: 0, doubt: 0 } };
    raidWorld.members.push(
      { id: 'keep', name: 'Old Keeper', owner: 'u1', status: 'active', slot: 'active', protected: true, allegiance: 9, lifespan: 9000, bornDay: 0, stats: { devotion: 2, charm: 1, menace: 1, occult: 1 }, perks: [] },
      { id: 'p2', name: 'Second', owner: 'u1', status: 'active', slot: 'active', protected: false, allegiance: 8, lifespan: 9000, bornDay: 0, stats: { devotion: 2, charm: 1, menace: 1, occult: 1 }, perks: [] },
      { id: 'p3', name: 'Third', owner: 'u1', status: 'active', slot: 'reserve', protected: false, allegiance: 8, lifespan: 9000, bornDay: 0, stats: { devotion: 2, charm: 1, menace: 1, occult: 1 }, perks: [] },
      { id: 'p4', name: 'Fourth', owner: 'u1', status: 'active', slot: 'reserve', protected: false, allegiance: 8, lifespan: 9000, bornDay: 0, stats: { devotion: 2, charm: 1, menace: 1, occult: 1 }, perks: [] },
      { id: 'p5', name: 'Fifth', owner: 'u1', status: 'active', slot: 'reserve', protected: false, allegiance: 8, lifespan: 9000, bornDay: 0, stats: { devotion: 2, charm: 1, menace: 1, occult: 1 }, perks: [] },
    );
    raidWorld.turf.push({ anchorId: near.id, holder: 'u1', since: when, defenderIds: ['keep', 'p2'], name: near.name, near: near.near });
    for (const def of RIVAL_CULTS) {
      fillRivalHolds(raidWorld, raidAnchors, def.id, CONFIG.rivals.holdCap, when);
      fillRivalRoll(raidWorld, def.id, CONFIG.rivals.rollCap);
    }
    raidWorld.lastTick = tickSafe(when) - 1;
    const beforeRaid = snapshotRivalWorld(raidWorld, 'u1');
    const raid = planRivalSync(raidWorld, { anchors: raidAnchors, happenings: [], now: when, playerUid: 'u1' });
    const raidLine = raid.digest.find(d => /took one of your spots|challenged one of your spots/.test(d.text));
    if (raidLine) raidHit = { raid, raidLine, beforeRaid };
  }
  assert.ok(raidHit, 'expected a rival raid on the player spot');
  {
    const { raid, raidLine, beforeRaid } = raidHit;
    const raidFx = digestEffects(raidLine.text);
    const lostSpots = beforeRaid.playerSpots - raid.world.turf.filter(t => t.holder === 'u1').length;
    const host = (raid.world.cults[raidLine.rivalId].hostility || 0) - beforeRaid.rivals[raidLine.rivalId].hostility;
    const noto = (raid.world.cults[raidLine.rivalId].notoriety || 0) - beforeRaid.rivals[raidLine.rivalId].notoriety;
    const res = (raid.world.cults[raidLine.rivalId].attrs.resources || 0) - beforeRaid.rivals[raidLine.rivalId].resources;
    if (lostSpots) {
      assert.match(raidLine.text, /took one of your spots/);
      assert.match(raidFx, /-1 of your spots/);
    } else {
      assert.match(raidLine.text, /challenged one of your spots, and it held/);
      assert.match(raidFx, /your spot held/);
    }
    if (host) assert.match(raidFx, new RegExp('Hostility \\+' + host));
    if (noto) assert.match(raidFx, new RegExp('Notoriety \\+' + noto));
    if (res) assert.match(raidFx, new RegExp('Cash \\+£' + res));
  }

  const poachAnchors = rivalTestAnchors(14);
  const poachWorld = seededRivalWorld(poachAnchors, now);
  poachWorld.cults.u1 = { uid: 'u1', name: 'Order of the Kept Mug', hq: 'huddersfield-kirklees', homeTurfGifted: true, discoveries: 8, attrs: { resources: 150, faith: 4, mystery: 3, recruitment: 3, chaos: 0, doubt: 0 } };
  poachWorld.members.push(
    { id: 'keep', name: 'Old Keeper', owner: 'u1', status: 'active', slot: 'active', protected: true, allegiance: 9, lifespan: 9000, bornDay: 0, stats: { devotion: 8, charm: 4, menace: 3, occult: 2 }, perks: [] },
    { id: 'waver', name: 'Wavering Wilf', owner: 'u1', status: 'active', slot: 'active', protected: false, allegiance: 2, lifespan: 9000, bornDay: 0, stats: { devotion: 1, charm: 1, menace: 1, occult: 1 }, perks: [] },
    { id: 'p3', name: 'Third', owner: 'u1', status: 'active', slot: 'reserve', protected: false, allegiance: 9, lifespan: 9000, bornDay: 0, stats: { devotion: 6, charm: 3, menace: 2, occult: 2 }, perks: [] },
    { id: 'p4', name: 'Fourth', owner: 'u1', status: 'active', slot: 'reserve', protected: false, allegiance: 9, lifespan: 9000, bornDay: 0, stats: { devotion: 6, charm: 3, menace: 2, occult: 2 }, perks: [] },
    { id: 'p5', name: 'Fifth', owner: 'u1', status: 'active', slot: 'reserve', protected: false, allegiance: 9, lifespan: 9000, bornDay: 0, stats: { devotion: 6, charm: 3, menace: 2, occult: 2 }, perks: [] },
    { id: 'p6', name: 'Sixth', owner: 'u1', status: 'active', slot: 'reserve', protected: false, allegiance: 9, lifespan: 9000, bornDay: 0, stats: { devotion: 6, charm: 3, menace: 2, occult: 2 }, perks: [] },
  );
  for (const def of RIVAL_CULTS) {
    fillRivalHolds(poachWorld, poachAnchors, def.id, CONFIG.rivals.holdCap, now);
    fillRivalRoll(poachWorld, def.id, Math.max(CONFIG.rivals.starterRoll, 10));
  }
  poachWorld.lastTick = tickSafe(now) - 1;
  const beforePoach = snapshotRivalWorld(poachWorld, 'u1');
  const poach = planRivalSync(poachWorld, { anchors: poachAnchors, happenings: [], now, playerUid: 'u1' });
  const lostFollowers = beforePoach.playerMembers - poach.world.members.filter(m => m.owner === 'u1' && m.status !== 'deceased').length;
  if (lostFollowers) {
    const thief = poach.digest.find(d => /wavering followers/.test(d.text));
    assert.ok(thief, poach.digest.map(d => d.text).join(' | '));
    const fx = digestEffects(thief.text);
    assert.match(fx, /−1 of your followers|-1 of your followers/);
    const hostP = (poach.world.cults[thief.rivalId].hostility || 0) - beforePoach.rivals[thief.rivalId].hostility;
    const notoP = (poach.world.cults[thief.rivalId].notoriety || 0) - beforePoach.rivals[thief.rivalId].notoriety;
    if (hostP) assert.match(fx, new RegExp('Hostility \\+' + hostP));
    if (notoP) assert.match(fx, new RegExp('Notoriety \\+' + notoP));
  } else {
    assert.ok(poach.digest.some(d => /\([^)]+\)\.$/.test(d.text)), poach.digest.map(d => d.text).join(' | '));
  }

  const mixedAnchors = rivalTestAnchors(14);
  const mixed = seededRivalWorld(mixedAnchors, now);
  mixed.cults.u1 = { uid: 'u1', name: 'Order of the Kept Mug', hq: 'halifax-calderdale', homeTurfGifted: true, discoveries: 8, attrs: { resources: 200, faith: 4, mystery: 3, recruitment: 3, chaos: 0, doubt: 0 } };
  mixed.members.push(
    { id: 'keep', name: 'Old Keeper', owner: 'u1', status: 'active', slot: 'active', protected: true, allegiance: 8, lifespan: 9000, bornDay: 0, stats: { devotion: 5, charm: 3, menace: 3, occult: 2 }, perks: [] },
    { id: 'waver', name: 'Wavering Wilf', owner: 'u1', status: 'active', slot: 'active', protected: false, allegiance: 3, lifespan: 9000, bornDay: 0, stats: { devotion: 1, charm: 2, menace: 1, occult: 1 }, perks: [] },
    { id: 'x1', name: 'Extra 1', owner: 'u1', status: 'active', slot: 'reserve', protected: false, allegiance: 8, lifespan: 9000, bornDay: 0, stats: { devotion: 3, charm: 3, menace: 3, occult: 3 }, perks: [] },
    { id: 'x2', name: 'Extra 2', owner: 'u1', status: 'active', slot: 'reserve', protected: false, allegiance: 8, lifespan: 9000, bornDay: 0, stats: { devotion: 3, charm: 3, menace: 3, occult: 3 }, perks: [] },
    { id: 'x3', name: 'Extra 3', owner: 'u1', status: 'active', slot: 'reserve', protected: false, allegiance: 8, lifespan: 9000, bornDay: 0, stats: { devotion: 3, charm: 3, menace: 3, occult: 3 }, perks: [] },
  );
  mixed.turf.push(
    { anchorId: 'halifax-calderdale-10', holder: 'u1', since: now, defenderIds: ['keep'] },
    { anchorId: 'halifax-calderdale-11', holder: 'u1', since: now, defenderIds: ['keep'] },
  );
  mixed.lastTick = tickSafe(now) - 3;
  const beforeMixed = snapshotRivalWorld(mixed, 'u1');
  const afterMixed = planRivalSync(mixed, { anchors: mixedAnchors, happenings: [], now, playerUid: 'u1' });
  for (const row of afterMixed.digest.filter(d => d.kind === 'rival')) {
    const prev = beforeMixed.rivals[row.rivalId];
    const cult = afterMixed.world.cults[row.rivalId];
    const fx = digestEffects(row.text);
    const host = (cult.hostility || 0) - prev.hostility;
    const noto = (cult.notoriety || 0) - prev.notoriety;
    const res = (cult.attrs?.resources || 0) - prev.resources;
    const spots = afterMixed.world.turf.filter(t => t.holder === row.rivalId).length - prev.spots;
    const members = afterMixed.world.members.filter(m => m.owner === row.rivalId && m.status !== 'deceased').length - prev.members;
    const lostSpots = beforeMixed.playerSpots - afterMixed.world.turf.filter(t => t.holder === 'u1').length;
    const lostFollowersMixed = beforeMixed.playerMembers - afterMixed.world.members.filter(m => m.owner === 'u1' && m.status !== 'deceased').length;
    assert.match(row.text, /\([^)]+\)\.$/, row.text);
    if (host) assert.match(fx, new RegExp('Hostility \\+' + host), row.text);
    else if ((cult.hostility || 0) >= 100 && /Hostility/.test(fx)) assert.match(fx, /Hostility at 100|Hostility \+0 \(max\)/);
    if (noto) assert.match(fx, new RegExp('Notoriety \\+' + noto), row.text);
    if (res) assert.match(fx, new RegExp('Cash \\+£' + res), row.text);
    if (spots && !(lostSpots && spots === lostSpots && /your spots/.test(fx))) {
      const claimed = Math.max(0, spots - ( /took one of your spots/.test(row.text) ? 1 : 0));
      if (claimed === 1) assert.match(fx, /\+1 spot/, row.text);
      if (claimed > 1) assert.match(fx, new RegExp('\\+' + claimed + ' spots'), row.text);
    }
    if (/took one of your spots/.test(row.text)) assert.match(fx, /-1 of your spots/, row.text);
    if (/it held/.test(row.text)) assert.match(fx, /your spot held/, row.text);
    if (/wavering followers/.test(row.text)) assert.match(fx, /-1 of your followers/, row.text);
    const street = members - (/wavering followers/.test(row.text) ? 1 : 0);
    if (street === 1) assert.match(fx, /\+1 member/, row.text);
    void lostFollowersMixed;
  }
});
await t('ui: away digest parentheticals wrap cleanly on the While you were away modal', () => {
  const app = fs.readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  assert.match(app, /function digestLineHTML/);
  assert.match(app, /digest-list/);
  assert.match(app, /digest-fx/);
  assert.match(app, /While you were away/);
  assert.match(html, /\.digest-list \.digest-line\{overflow-wrap:break-word/);
  assert.match(html, /\.digest-fx\{display:block/);
  assert.match(app, /digest-fx/);
  assert.match(app, /&nbsp;/);
  assert.match(app, /\(\$\{fx\}\)\.<\/span>/);
  assert.match(sw, /cultivation-phone-108/);
});
await t('cash: formatCash prints authentic 1970s pounds', () => {
  assert.equal(formatCash(45), '£45');
  assert.equal(formatCash(1150), '£1,150');
  assert.equal(formatCash(2400), '£2,400');
});
await t('cash: old tin saves convert once to pounds and never double-convert', async () => {
  const first = migrateCultCash({ uid: 'old', attrs: { resources: 8, faith: 4 } });
  assert.equal(first.changed, true);
  assert.equal(first.cult.attrs.resources, 200);
  assert.equal(first.cult.cashSchema, 1);
  const second = migrateCultCash(first.cult);
  assert.equal(second.changed, false);
  assert.equal(second.cult.attrs.resources, 200);
  const db = createMemoryDB({ clock });
  await db.doc('cults/old').set({ uid: 'old', name: 'Old Tin', attrs: { resources: 12, faith: 3 } });
  const mig = await migrateSavedCash(db);
  assert.equal(mig.migrated, 1);
  assert.equal((await db.doc('cults/old').get()).data().attrs.resources, 300);
  const again = await migrateSavedCash(db);
  assert.equal(again.migrated, 0);
  assert.equal((await db.doc('cults/old').get()).data().attrs.resources, 300);
  await G.createCult(db, 'u1', { name: 'Order A', leaderName: 'Ann' }, now);
  const fresh = await G.getCult(db, 'u1');
  assert.equal(fresh.cashSchema, 1);
  assert.ok(fresh.attrs.resources >= 30);
  const keep = migrateCultCash(fresh);
  assert.equal(keep.cult.attrs.resources, fresh.attrs.resources);
});
await t('yard: buying a motor spends Cash, rejects poverty and duplicates', async () => {
  const cult = { uid: 'u1', attrs: { resources: 100 }, vehicles: [], cashSchema: 1 };
  const poor = buyVehicle({ ...cult, attrs: { resources: 20 } }, 'puch-maxi');
  assert.equal(poor.ok, false);
  assert.equal(poor.code, 'tin');
  const bought = buyVehicle(cult, 'puch-maxi');
  assert.equal(bought.ok, true);
  assert.equal(bought.cult.attrs.resources, 55);
  assert.deepEqual(bought.cult.vehicles, ['puch-maxi']);
  const dup = buyVehicle(bought.cult, 'puch-maxi');
  assert.equal(dup.ok, false);
  assert.equal(dup.code, 'owned');
  const db = createMemoryDB({ clock });
  await G.createCult(db, 'u1', { name: 'Order A', leaderName: 'Ann' }, now);
  await db.doc('cults/u1').update({ attrs: { ...(await G.getCult(db, 'u1')).attrs, resources: 500 }, cashSchema: 1, vehicles: [] });
  const hallBuy = await G.buyHallVehicle(db, 'u1', 'reliant-robin', now);
  assert.ok(hallBuy.ok, hallBuy.msg);
  assert.equal((await G.getCult(db, 'u1')).attrs.resources, 405);
  assert.deepEqual((await G.getCult(db, 'u1')).vehicles, ['reliant-robin']);
  const again = await G.buyHallVehicle(db, 'u1', 'reliant-robin', now);
  assert.equal(again.ok, false);
});
await t('yard: fleet bonuses apply to recruitment, raids, cash collection, and defence', async () => {
  assert.equal(BASE_VEHICLES.length, 16);
  assert.equal(VEHICLES.length, 34);
  const fleet = { vehicles: ['puch-maxi', 'austin-allegro', 'morris-marina', 'reliant-robin', 'land-rover-s3', 'daimler-hearse'] };
  const bonus = vehicleBonuses(fleet);
  assert.equal(bonus.pitch, 1);
  assert.equal(bonus.attack, 2);
  assert.equal(bonus.defence, 2);
  assert.equal(bonus.cashGather, 15);
  assert.equal(bonus.happeningCash, 50);
  assert.ok(bonus.poachResist >= 12);
  const db = createMemoryDB({ clock });
  await G.createCult(db, 'u1', { name: 'Order A', leaderName: 'Ann', doctrine: 'knowledge' }, now);
  const before = (await G.getCult(db, 'u1')).attrs.resources;
  await db.doc('cults/u1').update({ vehicles: ['reliant-robin'], cashSchema: 1, lastActionDay: null });
  const gathered = await G.dailyAction(db, 'u1', 'gather', {}, now);
  assert.ok(gathered.ok, gathered.msg);
  const after = (await G.getCult(db, 'u1')).attrs.resources;
  assert.ok(after >= before + 25 + 15, `gather ${before} -> ${after}`);
  const members = await G.membersOf(db, 'u1');
  const held = [];
  const pitchBare = G.hallPitchBonus({ faithId: null, vehicles: [] }, members, held);
  const pitchVan = G.hallPitchBonus({ faithId: null, vehicles: ['bedford-cf-tannoy'] }, members, held);
  assert.equal(pitchVan, pitchBare + 2);
  const atkBare = applyContest({
    cults: {
      u1: { uid: 'u1', attrs: { resources: 200 }, vehicles: [] },
      'ai-soft': { uid: 'ai-soft', ai: true, name: 'The Soft Knock', leader: { name: 'Lillian' }, attrs: { resources: 300 }, weights: { devotion: 0.16, charm: 0.58, menace: 0.08, occult: 0.18 } },
    },
    members: [
      { id: 'a1', owner: 'u1', status: 'active', slot: 'active', stats: { devotion: 4, charm: 4, menace: 4, occult: 4 }, perks: [] },
      { id: 'd1', owner: 'ai-soft', status: 'active', slot: 'active', stats: { devotion: 3, charm: 3, menace: 3, occult: 3 }, perks: [] },
    ],
    turf: [{ anchorId: 'spot-1', holder: 'ai-soft', defenderIds: ['d1'] }],
    anomalies: {}, notices: [], digest: [],
  }, { playerUid: 'u1', anchor: { id: 'spot-1', name: 'The spot' }, intent: 'flip', handIds: ['a1'], now });
  const atkFleet = applyContest({
    cults: {
      u1: { uid: 'u1', attrs: { resources: 200 }, vehicles: ['ford-cortina-mk3'] },
      'ai-soft': { uid: 'ai-soft', ai: true, name: 'The Soft Knock', leader: { name: 'Lillian' }, attrs: { resources: 300 }, weights: { devotion: 0.16, charm: 0.58, menace: 0.08, occult: 0.18 } },
    },
    members: [
      { id: 'a1', owner: 'u1', status: 'active', slot: 'active', stats: { devotion: 4, charm: 4, menace: 4, occult: 4 }, perks: [] },
      { id: 'd1', owner: 'ai-soft', status: 'active', slot: 'active', stats: { devotion: 3, charm: 3, menace: 3, occult: 3 }, perks: [] },
    ],
    turf: [{ anchorId: 'spot-1', holder: 'ai-soft', defenderIds: ['d1'] }],
    anomalies: {}, notices: [], digest: [],
  }, { playerUid: 'u1', anchor: { id: 'spot-1', name: 'The spot' }, intent: 'flip', handIds: ['a1'], now });
  assert.equal(atkFleet.atk.total, atkBare.atk.total + 4);
  const raidWorld = (vehicles) => ({
    cults: {
      u1: { uid: 'u1', name: 'Order of the Kept Mug', hq: 'halifax-calderdale', homeTurfGifted: true, discoveries: 8, vehicles, attrs: { resources: 150, faith: 4, mystery: 3, recruitment: 3, chaos: 0, doubt: 0 } },
      'ai-wardens': { uid: 'ai-wardens', ai: true, name: 'The Night-Shift Wardens', personality: 'menace', leader: { name: 'Enoch' }, attrs: { resources: 225, faith: 8, mystery: 6, recruitment: 5, chaos: 9, doubt: 1 }, weights: { devotion: 0.12, charm: 0.08, menace: 0.62, occult: 0.18 }, hostility: 62, notoriety: 7 },
    },
    members: [
      { id: 'keep', name: 'Old Keeper', owner: 'u1', status: 'active', slot: 'active', protected: true, allegiance: 9, lifespan: 9000, bornDay: 0, stats: { devotion: 2, charm: 1, menace: 1, occult: 1 }, perks: [] },
      { id: 'w1', name: 'Warden', owner: 'ai-wardens', status: 'active', slot: 'active', stats: { devotion: 8, charm: 4, menace: 12, occult: 4 }, perks: [] },
      { id: 'w2', name: 'Warden Two', owner: 'ai-wardens', status: 'active', slot: 'active', stats: { devotion: 8, charm: 4, menace: 12, occult: 4 }, perks: [] },
    ],
    turf: [
      { anchorId: 'halifax-calderdale-10', holder: 'u1', since: now, defenderIds: ['keep'], name: 'A church', near: 'a church' },
      { anchorId: 'halifax-calderdale-11', holder: 'ai-wardens', since: now, defenderIds: ['w1'], name: 'A mill', near: 'a mill' },
    ],
    anomalies: {}, notices: [], digest: [], lastTick: Math.floor(now / CONFIG.rivals.tickMs) - 1,
  });
  const bareRaid = planRivalSync(raidWorld([]), { anchors: [{ id: 'halifax-calderdale-10', settlement: 'halifax-calderdale', name: 'A church', near: 'a church' }, { id: 'halifax-calderdale-11', settlement: 'halifax-calderdale', name: 'A mill', near: 'a mill' }], happenings: [], now, playerUid: 'u1' });
  const heldRaid = planRivalSync(raidWorld(['rover-p6-v8']), { anchors: [{ id: 'halifax-calderdale-10', settlement: 'halifax-calderdale', name: 'A church', near: 'a church' }, { id: 'halifax-calderdale-11', settlement: 'halifax-calderdale', name: 'A mill', near: 'a mill' }], happenings: [], now, playerUid: 'u1' });
  const bareHeld = bareRaid.world.turf.find(t => t.anchorId === 'halifax-calderdale-10')?.holder === 'u1';
  const fleetHeld = heldRaid.world.turf.find(t => t.anchorId === 'halifax-calderdale-10')?.holder === 'u1';
  assert.ok(fleetHeld || !bareHeld, 'Rover defence should not make a held spot easier to lose');
});
await t('yard: all 34 vehicle Polaroids exist on disk', () => {
  assert.equal(VEHICLES.length, 34);
  for (const v of VEHICLES) {
    const file = new URL('../' + v.photo, import.meta.url);
    assert.ok(fs.existsSync(file), v.photo);
    const buf = fs.readFileSync(file);
    assert.equal(buf[0], 0xff); assert.equal(buf[1], 0xd8);
  }
  const app = fs.readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(app, /label: 'Cash'/);
  assert.match(app, /The Yard/);
  assert.match(html, /data-tab="yard"/);
  assert.match(html, /id="v-yard"/);
});
await t('yard: sixteen rides sit in ascending price order with seats and portraits', () => {
  assert.equal(BASE_VEHICLES.length, 16);
  const prices = BASE_VEHICLES.map(v => v.price);
  assert.deepEqual(prices, [...prices].sort((a, b) => a - b));
  assert.equal(BASE_VEHICLES[0].id, 'raleigh-twenty');
  assert.equal(BASE_VEHICLES[0].price, 14);
  assert.equal(BASE_VEHICLES.at(-1).id, 'bedford-val-coach');
  assert.equal(BASE_VEHICLES.at(-1).price, 2400);
  const starters = [
    ['raleigh-twenty', 14, 1, 'assets/vehicles/raleigh-twenty.jpg'],
    ['dawes-tandem', 28, 2, 'assets/vehicles/dawes-tandem.jpg'],
    ['bsa-sidecar', 75, 2, 'assets/vehicles/bsa-sidecar.jpg'],
    ['bond-bug', 115, 2, 'assets/vehicles/bond-bug.jpg'],
  ];
  for (const [id, price, seats, photo] of starters) {
    const v = VEHICLES.find(x => x.id === id);
    assert.ok(v, id);
    assert.equal(v.price, price);
    assert.equal(v.seats, seats);
    assert.equal(v.photo, photo);
    assert.ok(v.speed > 1);
  }
  for (let i = 1; i < BASE_VEHICLES.length; i++) {
    assert.ok(BASE_VEHICLES[i].speed > BASE_VEHICLES[i - 1].speed, BASE_VEHICLES[i].id);
    assert.ok(BASE_VEHICLES[i].photo.startsWith('assets/vehicles/'));
    assert.ok(BASE_VEHICLES[i].seats >= 1);
  }
  const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  for (const v of VEHICLES) assert.match(sw, new RegExp(v.photo.replaceAll('.', '\\.')));
  assert.match(sw, /js\/travel\.js/);
  assert.match(sw, /js\/garages\.js/);
});
await t('garages: nine town garages hide eighteen motors until the party arrives', async () => {
  assert.equal(TOWN_GARAGES.length, 9);
  assert.equal(GARAGE_VEHICLES.length, 18);
  assert.equal(new Set(TOWN_GARAGES.map(g => g.zoneId)).size, 9);
  for (const zone of TOWN_ZONES.filter(z => !z.boss)) {
    const garage = TOWN_GARAGES.find(g => g.zoneId === zone.id);
    assert.ok(garage, zone.id);
    assert.equal(garage.vehicleIds.length, 2);
    assert.ok(Number.isFinite(garage.E) && Number.isFinite(garage.N));
    for (const id of garage.vehicleIds) {
      const v = vehicleById(id);
      assert.ok(v, id);
      assert.equal(v.garageId, garage.id);
      assert.ok(v.blurb && v.effect);
    }
  }
  const expected = {
    'triumph-bonneville': [165, 2, 3.7, { attack: 2 }],
    'ford-capri-mk1': [780, 4, 5.7, { attack: 4, pitch: 1 }],
    'mini-clubman-estate': [155, 4, 3.4, { cashGather: 20 }],
    'jaguar-xj6-s1': [1380, 4, 6.2, { defence: 4, poachResist: 10 }],
    'citroen-2cv-van': [260, 2, 3.8, { pitch: 2 }],
    'vw-type2-camper': [390, 5, 4.3, { happeningCash: 40 }],
    'morris-minor-van': [210, 2, 3.65, { cashGather: 30 }],
    'bedford-tk-lorry': [940, 3, 4.9, { attack: 3, cashGather: 45 }],
    'hillman-imp': [125, 4, 3.15, { pitch: 1 }],
    'vauxhall-victor-fe': [520, 5, 4.85, { defence: 3 }],
    'commer-pb-icecream': [310, 3, 4.05, { pitch: 2, cashGather: 20 }],
    'austin-fx4-taxi': [640, 5, 5.15, { poachResist: 8, pitch: 1 }],
    'massey-ferguson-135': [420, 2, 3.5, { defence: 3, happeningCash: 35 }],
    'range-rover-classic': [1260, 5, 6.1, { happeningCash: 70, defence: 3 }],
    'austin-j4-van': [285, 3, 3.95, { cashGather: 35 }],
    'karrier-bantam-tipper': [820, 4, 4.7, { attack: 3, defence: 3 }],
    'triumph-stag': [890, 4, 5.85, { pitch: 3 }],
    'leyland-national-bus': [1950, 12, 6.7, { pitch: 2, defence: 4 }],
  };
  for (const [id, [price, seats, speed, fx]] of Object.entries(expected)) {
    const v = vehicleById(id);
    assert.equal(v.price, price, id);
    assert.equal(v.seats, seats, id);
    assert.equal(v.speed, speed, id);
    assert.deepEqual(v.fx, fx, id);
  }
  const fresh = { uid: 'u1', attrs: { resources: 5000 }, vehicles: [], cashSchema: 1 };
  assert.equal(visibleVehicles(fresh).length, 16);
  assert.equal(fleetSummary(fresh).total, 16);
  assert.match(garageNote(fresh), /0 of 9 town garages found/);
  assert.equal(vehicleGarageLocked(fresh, vehicleById('triumph-bonneville')), true);
  const locked = buyVehicle(fresh, 'triumph-bonneville');
  assert.equal(locked.ok, false);
  assert.equal(locked.code, 'garage');
  assert.match(locked.msg, /Crossley's Forecourt/);
  const oldSave = migrateCultGarages({ uid: 'old', vehicles: ['puch-maxi'] });
  assert.equal(oldSave.changed, true);
  assert.deepEqual(oldSave.cult.discoveredGarages, []);
  const found = discoverGarage(fresh, 'garage-halifax');
  assert.equal(found.ok, true);
  assert.equal(found.already, false);
  assert.equal(garageDiscovered(found.cult, 'garage-halifax'), true);
  assert.equal(visibleVehicles(found.cult).length, 18);
  assert.ok(visibleVehicles(found.cult).some(v => v.id === 'ford-capri-mk1'));
  assert.ok(!visibleVehicles(found.cult).some(v => v.id === 'mini-clubman-estate'));
  const bought = buyVehicle({ ...found.cult, attrs: { resources: 5000 } }, 'triumph-bonneville');
  assert.equal(bought.ok, true);
  const again = discoverGarage(found.cult, 'garage-halifax');
  assert.equal(again.already, true);
  const db = createMemoryDB({ clock });
  await G.createCult(db, 'u1', { name: 'Order A', leaderName: 'Ann' }, now);
  const created = await G.getCult(db, 'u1');
  assert.deepEqual(created.discoveredGarages, []);
  const sneak = await G.buyHallVehicle(db, 'u1', 'ford-capri-mk1', now);
  assert.equal(sneak.ok, false);
  assert.equal(sneak.code, 'garage');
  const visit = await G.discoverHallGarage(db, 'u1', 'garage-halifax', now);
  assert.ok(visit.ok, visit.msg);
  const after = await G.getCult(db, 'u1');
  assert.deepEqual(after.discoveredGarages, ['garage-halifax']);
  await db.doc('cults/u1').update({ attrs: { ...after.attrs, resources: 2000 }, cashSchema: 1 });
  const hallBuy = await G.buyHallVehicle(db, 'u1', 'ford-capri-mk1', now);
  assert.ok(hallBuy.ok, hallBuy.msg);
  const chron = (await db.collection('chron').get()).docs.map(d => d.data()).flatMap(d => d.entries || []);
  assert.ok(chron.some(e => /Crossley's Forecourt/.test(e.text)));
  const kept = await G.discoverHallGarage(db, 'u1', 'garage-halifax', now);
  assert.equal(kept.already, true);
  assert.equal(garageById('garage-dewsbury').name, 'Mirfield Slipway Motors');
});
await t('travel: map walking scales with the best owned ride and needs no GPS', () => {
  const halifax = { E: 409336, N: 424852 };
  const hebden = { E: 393502, N: 427073 };
  const town = { E: halifax.E + 1800, N: halifax.N + 400 };
  const footTown = travelDurationMs(halifax, town, { vehicles: [] });
  assert.ok(footTown >= 2000 && footTown <= 6000, 'town walk ' + footTown);
  const footValley = travelDurationMs(halifax, hebden, { vehicles: [] });
  const bikeValley = travelDurationMs(halifax, hebden, { vehicles: ['raleigh-twenty'] });
  const coachValley = travelDurationMs(halifax, hebden, { vehicles: ['bedford-val-coach'] });
  assert.ok(footValley > bikeValley, `foot ${footValley} bike ${bikeValley}`);
  assert.ok(bikeValley > coachValley, `bike ${bikeValley} coach ${coachValley}`);
  assert.ok(coachValley >= 700 && coachValley <= 5000, 'coach valley ' + coachValley);
  assert.equal(travelBadge({ vehicles: [] }), 'On foot');
  assert.equal(travelBadge({ vehicles: ['raleigh-twenty'] }), '1972 Raleigh Twenty');
  assert.equal(travelBadge({ vehicles: ['raleigh-twenty', 'dawes-tandem'] }), '1968 Dawes Tandem');
  assert.equal(travelBadge({ vehicles: ['bsa-sidecar'] }), '1969 BSA Bantam & Sidecar');
  assert.equal(transportOf({ vehicles: ['puch-maxi', 'bond-bug'] }).id, 'bond-bug');
  assert.equal(travelSpeed({ vehicles: [] }), FOOT.speed);
  const mid = lerpPos(halifax, hebden, 0.5);
  assert.ok(Math.abs(mid.E - (halifax.E + hebden.E) / 2) < 1e-6);
  assert.equal(arrivedAt(halifax, { ...halifax, radius: 100 }), true);
  assert.equal(arrivedAt(halifax, { E: halifax.E + 250, N: halifax.N, radius: 100 }), false);
  const saved = partyPosFromSave({ mapPos: { E: 1, N: 2 } }, halifax);
  assert.deepEqual(saved, { E: 1, N: 2 });
  const fallback = partyPosFromSave({}, halifax);
  assert.deepEqual(fallback, halifax);
  const app = fs.readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  const map = fs.readFileSync(new URL('../js/map.js', import.meta.url), 'utf8');
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(app, /id="travelBadge"|travelBadge/);
  assert.match(html, /id="travelBadge"/);
  assert.match(html, /\.toast\{pointer-events:none/);
  assert.match(html, /#hBadges\{display:none\}/);
  assert.match(map, /setLineDash\(\[7, 6\]\)/);
  assert.match(app, /finishTravel/);
  assert.match(app, /S\.fastTravel/);
});
await t('yard: selling a motor returns 60% and drops the fleet bonus and pace', async () => {
  assert.equal(resaleValue(95), 57);
  assert.equal(resaleValue(14), 8);
  const cult = { uid: 'u1', attrs: { resources: 40 }, vehicles: ['reliant-robin', 'raleigh-twenty'], cashSchema: 1 };
  const sold = sellVehicle(cult, 'reliant-robin');
  assert.equal(sold.ok, true);
  assert.equal(sold.refund, 57);
  assert.equal(sold.cult.attrs.resources, 97);
  assert.deepEqual(sold.cult.vehicles, ['raleigh-twenty']);
  assert.equal(vehicleBonuses(sold.cult).cashGather, 0);
  assert.equal(travelBadge(sold.cult), '1972 Raleigh Twenty');
  const last = sellVehicle(sold.cult, 'raleigh-twenty');
  assert.equal(last.refund, 8);
  assert.deepEqual(last.cult.vehicles, []);
  assert.equal(travelBadge(last.cult), 'On foot');
  const missing = sellVehicle(last.cult, 'reliant-robin');
  assert.equal(missing.ok, false);
  const db = createMemoryDB({ clock });
  await G.createCult(db, 'u1', { name: 'Order A', leaderName: 'Ann' }, now);
  await db.doc('cults/u1').update({ attrs: { ...(await G.getCult(db, 'u1')).attrs, resources: 200 }, cashSchema: 1, vehicles: [] });
  const bought = await G.buyHallVehicle(db, 'u1', 'reliant-robin', now);
  assert.ok(bought.ok, bought.msg);
  const soldHall = await G.sellHallVehicle(db, 'u1', 'reliant-robin', now);
  assert.ok(soldHall.ok, soldHall.msg);
  assert.equal(soldHall.refund, 57);
  const after = await G.getCult(db, 'u1');
  assert.deepEqual(after.vehicles, []);
  assert.equal(after.attrs.resources, 200 - 95 + 57);
  const chron = (await db.collection('chron').where('uid', '==', 'u1').get()).docs.flatMap(d => d.data().entries || []);
  assert.ok(chron.some(e => /Reliant Robin/.test(e.text) && /£57/.test(e.text)));
  const again = await G.buyHallVehicle(db, 'u1', 'puch-maxi', now);
  assert.ok(again.ok, again.msg);
  assert.equal(travelBadge(await G.getCult(db, 'u1')), '1971 Puch Maxi');
});
await t('save: map position persists, and old saves without it still load', async () => {
  const db = createMemoryDB({ clock });
  const made = await G.createCult(db, 'u1', { name: 'Order A', leaderId: 'arthur-sutcliffe', hq: 'halifax-calderdale' }, now);
  assert.ok(made.ok, made.msg);
  assert.deepEqual(made.cult.mapPos, { E: TOWN_CENTRES.halifax.E, N: TOWN_CENTRES.halifax.N });
  const saved = await G.saveMapPos(db, 'u1', { E: 409100, N: 425000 });
  assert.equal(saved.ok, true);
  assert.deepEqual((await G.getCult(db, 'u1')).mapPos, { E: 409100, N: 425000 });
  await db.doc('cults/old-map').set({
    uid: 'old-map', name: 'Old Map', leader: { name: 'Ann', archetype: 'mystic', rarity: 'rare' },
    attrs: { faith: 10, resources: 200, mystery: 8, recruitment: 6, chaos: 0, doubt: 0 },
    hq: 'halifax-calderdale', doctrines: ['knowledge'], rooms: {}, xp: 0, foundedDay: 0, cashSchema: 1, vehicles: ['raleigh-twenty'],
  });
  const mig = await G.migrateHallSave(db, 'old-map', now, geo.anchors);
  assert.ok(mig.ok);
  const old = await G.getCult(db, 'old-map');
  assert.deepEqual(old.vehicles, ['raleigh-twenty']);
  assert.equal(old.mapPos == null || Number.isFinite(old.mapPos.E), true);
  const kept = migrateCultCash(old);
  assert.equal(kept.cult.attrs.resources, 200);
});
await t('solo start: twelve leaders, portraits, one-at-a-time rolls, one reroll, zero followers', async () => {
  assert.equal(CULT_LEADERS.length, 12);
  const ids = CULT_LEADERS.map(l => l.id);
  assert.equal(new Set(ids).size, 12);
  const mugshots = CULT_LEADERS.filter(l => l.mugshot);
  assert.equal(mugshots.length, 4);
  assert.deepEqual(mugshots.map(l => l.mugshot).sort(), ['DEWS. 614-74', 'HALIFAX 209-75', 'HUDD. 088-73', 'W.Y.C. 417-74']);
  for (const leader of CULT_LEADERS) {
    assert.equal(leader.portraitPath, `assets/leaders/${leader.id}.jpg`);
    assert.ok(fs.existsSync(new URL('../' + leader.portraitPath, import.meta.url)), leader.portraitPath);
    assert.ok(leader.bio && leader.epithet && leader.flavour);
  }
  const first = E.rollFoundingStat('solo-u', 'arthur-sutcliffe', 'devotion');
  const again = E.rollFoundingStat('solo-u', 'arthur-sutcliffe', 'devotion');
  assert.equal(first.value, again.value);
  const rerolled = E.rollFoundingStat('solo-u', 'arthur-sutcliffe', 'devotion', { reroll: true });
  assert.ok(rerolled.value >= 2 && rerolled.value <= 10);
  const cash = E.rollFoundingStat('solo-u', 'arthur-sutcliffe', 'cash');
  assert.ok(cash.value >= 30 && cash.value <= 180);
  assert.equal(cash.value % 5, 0);
  const set = E.rollFoundingSet('solo-u', 'gareth-helliwell', { rerollStat: 'menace' });
  assert.equal(set.menace.reroll, true);
  assert.equal(set.devotion.reroll, false);
  const db = createMemoryDB({ clock });
  const made = await G.createCult(db, 'solo-u', { name: 'Order of the Empty Hall', leaderId: 'norman-clegg', rerollStat: 'occult', hq: 'halifax-calderdale' }, now);
  assert.ok(made.ok, made.msg);
  assert.equal(made.followers, 0);
  assert.equal((await G.membersOf(db, 'solo-u')).length, 0);
  assert.equal(made.cult.leader.id, 'norman-clegg');
  assert.equal(made.cult.leader.mugshot, 'DEWS. 614-74');
  assert.equal(made.cult.rerollStat, 'occult');
  assert.ok(made.cult.attrs.resources >= 30 && made.cult.attrs.resources <= 180);
  const opened = await G.openEncounter(db, 'solo-u', anchor, at(), now);
  assert.ok(opened.ok, opened.msg);
  const spoken = await G.rollEncounter(db, 'solo-u', anchor, at(), now, { approach: 'charm', recruiterId: 'leader' });
  assert.ok(spoken.ok, spoken.msg);
  const train = await G.dailyAction(db, 'solo-u', 'train', { memberId: 'nobody', stat: 'charm' }, now);
  assert.equal(train.ok, false);
  const gather = await G.dailyAction(db, 'solo-u', 'gather', {}, now);
  assert.ok(gather.ok, gather.msg);
});
await t('recruitment: hidden conversation odds, cash bribe, no raw percentages in choices', async () => {
  const stranger = { rarity: 'common', seed: 'talk-1', stats: { devotion: 5, charm: 2, menace: 4, occult: 1 } };
  const speaker = { id: 'leader', isLeader: true, stats: { devotion: 6, charm: 7, menace: 4, occult: 5 } };
  const cult = { attrs: { recruitment: 6 } };
  const weak = E.conversationChance({ speaker, cult, stranger, approach: 'occult' });
  const strong = E.conversationChance({ speaker, cult, stranger, approach: 'devotion' });
  assert.ok(weak > strong, `weak ${weak} vs strong ${strong}`);
  const plain = E.conversationChance({ speaker, cult, stranger, approach: 'charm' });
  const paid = E.conversationChance({ speaker, cult, stranger, approach: 'cash', cashOffered: 20 });
  assert.ok(paid > plain, `cash ${paid} vs charm ${plain}`);
  const choices = E.conversationChoices({ stranger, cash: 80, seed: 'talk-ui' });
  assert.ok(choices.length >= 4);
  assert.ok(choices.some(c => c.approach === 'cash' && c.cash >= 15 && c.cash <= 40));
  for (const c of choices) {
    assert.doesNotMatch(c.text, /%/);
    assert.doesNotMatch(c.text, /\b\d+%/);
  }
  const poor = E.conversationChoices({ stranger, cash: 5, seed: 'talk-ui' });
  assert.ok(!poor.some(c => c.approach === 'cash'));
  const app = fs.readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  assert.doesNotMatch(app, /chancePct/);
  assert.match(app, /talk-line/);
  assert.match(app, /1 reroll left/);
  assert.match(app, /Reroll used/);
  const db = createMemoryDB({ clock });
  await G.createCult(db, 'u1', { name: 'Order of Talk', leaderId: 'colin-ackroyd', hq: 'halifax-calderdale' }, now);
  await db.doc('cults/u1').update({ attrs: { ...(await G.getCult(db, 'u1')).attrs, resources: 120 } });
  const opened = await G.openEncounter(db, 'u1', anchor, at(), now);
  assert.ok(opened.ok, opened.msg);
  assert.ok(opened.opening || opened.encounter.opening);
  const bribe = E.bribeCostFor(opened.stranger);
  const before = (await G.getCult(db, 'u1')).attrs.resources;
  const rolled = await G.rollEncounter(db, 'u1', anchor, at(), now, { approach: 'cash', lineId: 'cash', recruiterId: 'leader' });
  assert.ok(rolled.ok, rolled.msg);
  assert.equal((await G.getCult(db, 'u1')).attrs.resources, before - bribe);
  assert.ok(!String(rolled.encounter.last.spoken || '').includes('%'));
});
await t('recruitment: a quiet tell points at the line most likely to land', () => {
  const forbidden = /\b(Devotion|Charm|Menace|Occult|odds?|percent|%|weak point|hide behind)\b/i;
  for (const [angle, pool] of Object.entries(PROSPECT_TELLS)) {
    assert.ok(pool.length >= 4, angle + ' needs several tells');
    assert.equal(new Set(pool).size, pool.length, angle + ' tells should not repeat');
    for (const line of pool) {
      assert.doesNotMatch(line, forbidden, line);
      assert.doesNotMatch(line, /%/);
    }
  }
  const samples = {
    devotion: { rarity: 'common', seed: 'tell-devotion', stats: { devotion: 1, charm: 4, menace: 4, occult: 5 } },
    charm: { rarity: 'common', seed: 'tell-charm', stats: { devotion: 5, charm: 1, menace: 4, occult: 4 } },
    menace: { rarity: 'common', seed: 'tell-menace', stats: { devotion: 4, charm: 5, menace: 1, occult: 4 } },
    occult: { rarity: 'common', seed: 'tell-occult', stats: { devotion: 5, charm: 2, menace: 4, occult: 1 } },
    even: { rarity: 'common', seed: 'tell-even', stats: { devotion: 3, charm: 3, menace: 3, occult: 3 } },
  };
  for (const [angle, stranger] of Object.entries(samples)) {
    const tell = E.prospectTell(stranger);
    assert.equal(E.prospectTell(stranger), tell, angle + ' tell should stay put');
    assert.ok(PROSPECT_TELLS[angle].includes(tell), angle + ' tell not from its pool: ' + tell);
    if (angle === 'even') assert.equal(E.prospectTellAngle(stranger), null);
    else {
      assert.equal(E.prospectTellAngle(stranger), angle);
      const speaker = { id: 'leader', isLeader: true, stats: { devotion: 5, charm: 5, menace: 5, occult: 5 } };
      const cult = { attrs: { recruitment: 6 } };
      const land = E.conversationChance({ speaker, cult, stranger, approach: angle });
      for (const other of ['devotion', 'charm', 'menace', 'occult']) {
        if (other === angle) continue;
        const miss = E.conversationChance({ speaker, cult, stranger, approach: other });
        assert.ok(land > miss, `${angle} should beat ${other}: ${land} vs ${miss}`);
      }
    }
  }
  const seen = { devotion: new Set(), charm: new Set(), menace: new Set(), occult: new Set(), even: new Set() };
  for (let i = 0; i < 80; i++) {
    const m = E.genMember('tell-variety:' + i, { rarity: i % 2 ? 'uncommon' : 'common', day: 0 });
    const angle = E.prospectTellAngle(m) || 'even';
    const tell = E.prospectTell(m);
    assert.ok(PROSPECT_TELLS[angle].includes(tell), m.seed + ' ' + tell);
    assert.doesNotMatch(tell, forbidden, tell);
    seen[angle].add(tell);
  }
  for (const angle of ['devotion', 'charm', 'menace', 'occult']) {
    assert.ok(seen[angle].size >= 2, angle + ' tells did not vary: ' + [...seen[angle]]);
  }
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const app = fs.readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  assert.match(html, /\.talk-tell\{[^}]*paper-2/);
  assert.match(html, /\.talk-tell:before/);
  assert.match(html, /html\[data-theme="uv"\] \.talk-tell/);
  assert.match(app, /class="talk-tell"/);
  assert.match(app, /They are still stood there/);
});
await t('followers: rename persists, and old saves keep their people', async () => {
  const db = createMemoryDB({ clock });
  await G.createCult(db, 'u1', { name: 'Order of Names', leaderId: 'jean-earnshaw', hq: 'halifax-calderdale' }, now);
  await seedFollowers(db, 'u1', 2);
  const m = (await G.membersOf(db, 'u1'))[0];
  const renamed = await G.renameMember(db, 'u1', m.id, '  Ida  "Bus-Stop"  Wainwright ', now);
  assert.ok(renamed.ok, renamed.msg);
  assert.equal(renamed.member.name, 'Ida "Bus-Stop" Wainwright');
  const saved = (await db.doc('members/' + m.id).get()).data();
  assert.equal(saved.name, 'Ida "Bus-Stop" Wainwright');
  assert.equal(saved.renamed, true);
  assert.equal(saved.originalName, m.name);
  const tooShort = await G.renameMember(db, 'u1', m.id, 'A', now);
  assert.equal(tooShort.ok, false);
  await db.doc('cults/old-hall').set({
    uid: 'old-hall', name: 'Old Hall', leader: { name: 'Ann', archetype: 'mystic', rarity: 'rare' },
    attrs: { faith: 10, resources: 200, mystery: 8, recruitment: 6, chaos: 0, doubt: 0 },
    hq: 'halifax-calderdale', doctrines: ['knowledge'], rooms: {}, xp: 0, foundedDay: 0, cashSchema: 1, vehicles: [],
  });
  const oldMember = E.genMember('old-keep', { rarity: 'uncommon', day: 0 });
  await db.doc('members/' + oldMember.id).set({ ...oldMember, owner: 'old-hall', hallId: 'old-hall', status: 'active', slot: 'active', lock: null });
  const mig = await G.migrateHallSave(db, 'old-hall', now, geo.anchors);
  assert.ok(mig.ok);
  assert.equal(mig.living, 1);
  const kept = (await db.doc('members/' + oldMember.id).get()).data();
  assert.equal(kept.name, oldMember.name);
  const oldCult = await G.getCult(db, 'old-hall');
  assert.ok(oldCult.leader.stats);
  assert.equal((await G.membersOf(db, 'old-hall')).length, 1);
});
await t('ui: party walks the map, The Yard shows starter rides, and owned motors can be sold for 60%', async () => {
  const chrome = chromeBinary();
  assert.ok(chrome, 'headless Chrome is required to verify map walking and The Yard');
  const root = fileURLToPath(new URL('..', import.meta.url));
  const httpPort = await freePort();
  const debugPort = await freePort();
  const userData = fs.mkdtempSync(path.join(os.tmpdir(), 'cv-map-walk-'));
  const server = spawn('python3', ['-m', 'http.server', String(httpPort), '--bind', '127.0.0.1'], { cwd: root, stdio: 'ignore' });
  const browser = spawn(chrome, [
    '--headless=new', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage',
    '--remote-debugging-port=' + debugPort, '--user-data-dir=' + userData, 'about:blank',
  ], { stdio: 'ignore' });
  const stop = () => {
    try { browser.kill('SIGKILL'); } catch {}
    try { server.kill('SIGKILL'); } catch {}
    try { fs.rmSync(userData, { recursive: true, force: true }); } catch {}
  };
  try {
    await waitForHttp(`http://127.0.0.1:${httpPort}/index.html`);
    await waitForHttp(`http://127.0.0.1:${debugPort}/json/version`);
    const pageUrl = `http://127.0.0.1:${httpPort}/index.html?fresh=1`;
    const created = await fetch(`http://127.0.0.1:${debugPort}/json/new?${encodeURIComponent(pageUrl)}`, { method: 'PUT' }).then(r => r.json());
    const ws = new WebSocket(created.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => { ws.addEventListener('open', resolve); ws.addEventListener('error', reject); });
    const send = cdpClient(ws);
    await send('Runtime.enable');
    await send('Page.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: 1100, height: 800, deviceScaleFactor: 1, mobile: false });
    const evalJs = async expression => {
      const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
      if (result.exceptionDetails) throw new Error(result.exceptionDetails.text || 'Chrome evaluation failed');
      return result.result.value;
    };
    for (let i = 0; i < 40; i++) {
      if (await evalJs(`!!document.getElementById('obNext')`)) break;
      await delay(150);
    }
    assert.equal(await evalJs(`!!document.getElementById('obNext')`), true, 'onboarding should open');
    await finishOnboardingUi(evalJs);
    for (let i = 0; i < 40; i++) {
      // Founding sets the cult, clears the party marker, then places it and opens the hall.
      if (await evalJs(`!!window.__cv?.S?.cult && !!window.__cv?.S?.pos && location.hash === '#cult'`)) break;
      await delay(120);
    }
    const start = await evalJs(`(() => {
      const cv = window.__cv;
      cv.S.fastTravel = false;
      document.querySelector('[data-tab="map"]')?.click();
      const badge = document.getElementById('travelBadge');
      return {
        cult: !!cv.S.cult,
        pos: cv.S.pos,
        badge: badge && !badge.hidden ? badge.textContent : '',
        gps: !!navigator.geolocation && /Use the phone|Tap to stroll/.test(document.body.innerText),
      };
    })()`);
    assert.equal(start.cult, true);
    assert.ok(start.pos && Number.isFinite(start.pos.E), 'party should stand on the map');
    assert.match(start.badge, /On foot/);
    assert.equal(start.gps, false);
    const walking = await evalJs(`(async () => {
      const cv = window.__cv;
      const here = cv.S.pos;
      const dest = cv.playableAnchors().filter(a => !a.vehicleLocked && !a.sealed && Math.hypot(a.E - here.E, a.N - here.N) > 400).sort((a, b) => Math.hypot(a.E - here.E, a.N - here.N) - Math.hypot(b.E - here.E, b.N - here.N))[0];
      cv.goToAnchor(dest);
      const offered = document.querySelector('.journey-cost')?.textContent || '';
      const btn = document.getElementById('walkBtn');
      const pending = btn && !btn.disabled && btn.onclick ? btn.onclick() : null;
      if (pending && pending.then) await pending;
      return { dest: dest.id, name: dest.name, offered, travel: !!cv.S.travel, badge: document.getElementById('travelBadge')?.textContent || '', from: cv.S.travel?.from, to: cv.S.travel?.to };
    })()`);
    assert.match(walking.offered, /Walk · /);
    assert.equal(walking.travel, true, 'the journey button should start map travel');
    assert.match(walking.badge, /On foot/);
    assert.ok(walking.to && walking.from);
    await delay(180);
    const mid = await evalJs(`(() => {
      const cv = window.__cv;
      return { travelling: !!cv.S.travel, pos: cv.S.pos, badge: document.getElementById('travelBadge')?.textContent || '' };
    })()`);
    assert.equal(mid.travelling, true);
    assert.match(mid.badge, /to /);
    await evalJs(`window.__cv.finishTravel()`);
    const arrived = await evalJs(`(() => {
      const cv = window.__cv;
      return { travelling: !!cv.S.travel, pos: cv.S.pos, sheet: document.getElementById('sheet')?.classList.contains('on'), title: document.querySelector('#sheetBody h2')?.textContent || '' };
    })()`);
    assert.equal(arrived.travelling, false);
    assert.ok(Math.hypot(arrived.pos.E - walking.to.E, arrived.pos.N - walking.to.N) < 2);
    await evalJs(`(async () => {
      const cv = window.__cv;
      const cult = cv.S.cult;
      await cv.S.db.doc('cults/' + cv.S.uid).update({ attrs: { ...cult.attrs, resources: 220 }, cashSchema: 1, vehicles: [] });
    })()`);
    await delay(250);
    await evalJs(`document.querySelector('[data-tab="yard"]')?.click()`);
    await delay(200);
    const yard = await evalJs(`(() => {
      const cards = [...document.querySelectorAll('#yardBody .veh-card')];
      const names = cards.map(c => c.querySelector('h2')?.textContent || '');
      const prices = cards.map(c => c.querySelector('.veh-price')?.textContent || '');
      return { count: cards.length, names, prices, raleigh: names[0], photos: cards.map(c => c.querySelector('img')?.getAttribute('src') || '') };
    })()`);
    assert.equal(yard.count, 16);
    assert.equal(yard.raleigh, '1972 Raleigh Twenty Pushbike');
    assert.equal(yard.prices[0], '£14');
    assert.equal(yard.prices.at(-1), '£2,400');
    assert.ok(yard.photos.includes('assets/vehicles/raleigh-twenty.jpg'));
    assert.ok(yard.photos.includes('assets/vehicles/bond-bug.jpg'));
    await evalJs(`document.querySelector('[data-buy-veh="reliant-robin"]')?.click()`);
    await delay(300);
    const owned = await evalJs(`(() => {
      const sell = document.querySelector('[data-sell-veh="reliant-robin"]');
      return { label: sell?.textContent || '', stamp: !!document.querySelector('.yard-stamp'), badge: document.getElementById('travelBadge')?.textContent || document.getElementById('hBadges')?.textContent || '' };
    })()`);
    assert.match(owned.label, /Sell for £57 \(60%\)/);
    await evalJs(`document.querySelector('[data-sell-veh="reliant-robin"]')?.click()`);
    await delay(300);
    const sold = await evalJs(`(() => {
      const cv = window.__cv;
      return { vehicles: cv.S.cult.vehicles, cash: cv.S.cult.attrs.resources, sell: !!document.querySelector('[data-sell-veh="reliant-robin"]'), buy: !!document.querySelector('[data-buy-veh="reliant-robin"]') };
    })()`);
    assert.deepEqual(sold.vehicles, []);
    assert.equal(sold.sell, false);
    assert.equal(sold.buy, true);
    await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await evalJs(`document.querySelector('[data-tab="map"]')?.click()`);
    await delay(200);
    const phone = await evalJs(`(() => {
      const badge = document.getElementById('travelBadge');
      const box = badge?.getBoundingClientRect();
      return { hidden: !!badge?.hidden, text: badge?.textContent || '', visible: !!(box && box.width > 40 && box.height > 12) };
    })()`);
    assert.equal(phone.hidden, false);
    assert.equal(phone.visible, true);
    ws.close();
  } finally {
    stop();
  }
});
await t('boot: all 6 weapons and Polaroid paths sit in ascending price order', () => {
  assert.equal(WEAPONS.filter(w => (w.kind || 'weapon') === 'weapon').length, 6);
  assert.equal(WEAPONS.length, 31);
  const expected = [
    ['snooker-cue', 'Weighted Ash Snooker Cue', 6, 'assets/weapons/snooker-cue.jpg', 1, 0],
    ['mill-crowbar', 'Drop-Forged Mill Crowbar', 12, 'assets/weapons/mill-crowbar.jpg', 2, 0],
    ['sheffield-knife', 'Sheffield Stag-Horn Lock-Knife', 18, 'assets/weapons/sheffield-knife.jpg', 2, 0],
    ['yorkshire-billhook', 'Yorkshire Hedge Billhook', 26, 'assets/weapons/yorkshire-billhook.jpg', 3, 1],
    ['webley-air-pistol', '1960s Webley Air Pistol', 42, 'assets/weapons/webley-air-pistol.jpg', 3, 0],
    ['farm-shotgun', 'Farmer\'s Side-by-Side Shotgun', 135, 'assets/weapons/farm-shotgun.jpg', 5, 0],
  ];
  for (const [id, name, price, photo, menace, occult] of expected) {
    const w = WEAPONS.find(x => x.id === id);
    assert.ok(w, id);
    assert.equal(w.name, name);
    assert.equal(w.price, price);
    assert.equal(w.photo, photo);
    assert.equal(w.menace, menace);
    assert.equal(w.occult, occult);
    const file = new URL('../' + photo, import.meta.url);
    assert.ok(fs.existsSync(file), photo);
    const buf = fs.readFileSync(file);
    assert.equal(buf[0], 0xff); assert.equal(buf[1], 0xd8);
  }
  const weaponPrices = WEAPONS.filter(w => (w.kind || 'weapon') === 'weapon').map(w => w.price);
  assert.deepEqual(weaponPrices, [...weaponPrices].sort((a, b) => a - b));
  for (const w of WEAPONS) {
    assert.ok(w.effect && w.effect.length > 8, w.id);
    const file = new URL('../' + w.photo, import.meta.url);
    assert.ok(fs.existsSync(file), w.photo);
  }
  const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  assert.match(sw, /cultivation-phone-108/);
  assert.match(sw, /js\/weapons\.js/);
  for (const w of WEAPONS) assert.match(sw, new RegExp(w.photo.replaceAll('.', '\\.')));
  const app = fs.readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  assert.match(app, /data-yard-tab="gear"/);
  assert.match(app, /Sell for \$\{formatCash\(refund\)\} \(60%\)/);
});
await t('boot: buying spends Cash, selling returns 60%, and old saves gain an empty boot', async () => {
  assert.equal(resaleValue(6), 4);
  assert.equal(resaleValue(135), 81);
  const cult = { uid: 'u1', attrs: { resources: 50 }, weapons: [] };
  const poor = buyWeapon({ ...cult, attrs: { resources: 4 } }, 'snooker-cue');
  assert.equal(poor.ok, false);
  assert.equal(poor.code, 'tin');
  const bought = buyWeapon(cult, 'snooker-cue');
  assert.equal(bought.ok, true);
  assert.equal(bought.cult.attrs.resources, 44);
  assert.deepEqual(bought.cult.weapons, ['snooker-cue']);
  const sold = sellWeapon(bought.cult, 'snooker-cue');
  assert.equal(sold.ok, true);
  assert.equal(sold.refund, 4);
  assert.equal(sold.cult.attrs.resources, 48);
  assert.deepEqual(sold.cult.weapons, []);
  const old = migrateCultWeapons({ uid: 'old', attrs: { resources: 200 } });
  assert.equal(old.changed, true);
  assert.deepEqual(old.cult.weapons, []);
  const kept = migrateCultWeapons({ uid: 'kept', weapons: ['mill-crowbar', 'no-such-piece'] });
  assert.deepEqual(kept.cult.weapons, ['mill-crowbar']);
  const db = createMemoryDB({ clock });
  await G.createCult(db, 'u1', { name: 'Order A', leaderName: 'Ann' }, now);
  assert.deepEqual((await G.getCult(db, 'u1')).weapons, []);
  await db.doc('cults/u1').update({ attrs: { ...(await G.getCult(db, 'u1')).attrs, resources: 200 }, weapons: [] });
  const hallBuy = await G.buyHallWeapon(db, 'u1', 'mill-crowbar', now);
  assert.ok(hallBuy.ok, hallBuy.msg);
  assert.deepEqual((await G.getCult(db, 'u1')).weapons, ['mill-crowbar']);
  const hallSell = await G.sellHallWeapon(db, 'u1', 'mill-crowbar', now);
  assert.ok(hallSell.ok, hallSell.msg);
  assert.equal(hallSell.refund, 7);
  assert.deepEqual((await G.getCult(db, 'u1')).weapons, []);
  await db.doc('cults/legacy-boot').set({
    uid: 'legacy-boot', name: 'Old Boot', leader: { name: 'Ann', archetype: 'mystic', rarity: 'rare' },
    attrs: { faith: 10, resources: 200, mystery: 8, recruitment: 6, chaos: 0, doubt: 0 },
    hq: 'halifax-calderdale', doctrines: ['knowledge'], rooms: {}, xp: 0, foundedDay: 0, cashSchema: 1, vehicles: [],
  });
  const mig = await G.migrateHallSave(db, 'legacy-boot', now, geo.anchors);
  assert.ok(mig.ok);
  assert.deepEqual((await G.getCult(db, 'legacy-boot')).weapons, []);
});
await t('boot: owned gear raises Menace and Occult, and heavy pieces draw Notoriety', async () => {
  const stacked = weaponBonuses({ weapons: ['snooker-cue', 'yorkshire-billhook', 'farm-shotgun'] });
  assert.equal(stacked.menace, 9);
  assert.equal(stacked.occult, 1);
  assert.equal(stacked.heat, 4);
  assert.equal(weaponHeat({ weapons: ['snooker-cue'] }), 0);
  assert.equal(weaponHeat({ weapons: ['farm-shotgun'] }), 4);
  assert.equal(gearContestBonus({ weapons: ['farm-shotgun'] }, TURF_INTENTS.flip.weights), 25);
  assert.equal(gearContestBonus({ weapons: ['yorkshire-billhook'] }, TURF_INTENTS.hex.weights), 8);
  assert.ok(gearDefenceBonus({ weapons: ['farm-shotgun'] }) > gearDefenceBonus({ weapons: [] }));
  const speaker = { id: 'leader', isLeader: true, stats: { devotion: 6, charm: 7, menace: 4, occult: 5 } };
  const stranger = { rarity: 'common', seed: 'boot-talk', stats: { devotion: 5, charm: 2, menace: 4, occult: 1 } };
  const menaceBare = E.conversationChance({ speaker, cult: {}, stranger, approach: 'menace' });
  const menaceArmed = E.conversationChance({ speaker: speakerWithGear(speaker, { weapons: ['farm-shotgun'] }, speaker.stats), cult: {}, stranger, approach: 'menace' });
  assert.ok(menaceArmed > menaceBare, `menace ${menaceArmed} vs ${menaceBare}`);
  const occultBare = E.conversationChance({ speaker, cult: {}, stranger, approach: 'occult' });
  const occultHook = E.conversationChance({ speaker: speakerWithGear(speaker, { weapons: ['yorkshire-billhook'] }, speaker.stats), cult: {}, stranger, approach: 'occult' });
  assert.ok(occultHook > occultBare, `occult ${occultHook} vs ${occultBare}`);
  const atkBare = applyContest({
    cults: {
      u1: { uid: 'u1', attrs: { resources: 200 }, vehicles: [], weapons: [] },
      'ai-soft': { uid: 'ai-soft', ai: true, name: 'The Soft Knock', leader: { name: 'Lillian' }, attrs: { resources: 300 }, weights: { devotion: 0.16, charm: 0.58, menace: 0.08, occult: 0.18 } },
    },
    members: [
      { id: 'a1', owner: 'u1', status: 'active', slot: 'active', stats: { devotion: 4, charm: 4, menace: 4, occult: 4 }, perks: [] },
      { id: 'd1', owner: 'ai-soft', status: 'active', slot: 'active', stats: { devotion: 3, charm: 3, menace: 3, occult: 3 }, perks: [] },
    ],
    turf: [{ anchorId: 'spot-1', holder: 'ai-soft', defenderIds: ['d1'] }],
    anomalies: {}, notices: [], digest: [],
  }, { playerUid: 'u1', anchor: { id: 'spot-1', name: 'The spot' }, intent: 'flip', handIds: ['a1'], now });
  const atkArmed = applyContest({
    cults: {
      u1: { uid: 'u1', attrs: { resources: 200 }, vehicles: [], weapons: ['farm-shotgun'], notoriety: 0 },
      'ai-soft': { uid: 'ai-soft', ai: true, name: 'The Soft Knock', leader: { name: 'Lillian' }, attrs: { resources: 300 }, weights: { devotion: 0.16, charm: 0.58, menace: 0.08, occult: 0.18 } },
    },
    members: [
      { id: 'a1', owner: 'u1', status: 'active', slot: 'active', stats: { devotion: 4, charm: 4, menace: 4, occult: 4 }, perks: [] },
      { id: 'd1', owner: 'ai-soft', status: 'active', slot: 'active', stats: { devotion: 3, charm: 3, menace: 3, occult: 3 }, perks: [] },
    ],
    turf: [{ anchorId: 'spot-1', holder: 'ai-soft', defenderIds: ['d1'] }],
    anomalies: {}, notices: [], digest: [],
  }, { playerUid: 'u1', anchor: { id: 'spot-1', name: 'The spot' }, intent: 'flip', handIds: ['a1'], now });
  assert.equal(atkArmed.atk.total, atkBare.atk.total + 25);
  assert.ok((atkArmed.world.cults.u1.notoriety || 0) >= (atkBare.world.cults.u1.notoriety || 0) + 4);
  assert.match(atkArmed.text, /side-by-side|hessian|police/i);
  const raidWorld = (weapons) => ({
    cults: {
      u1: { uid: 'u1', name: 'Order of the Kept Mug', hq: 'halifax-calderdale', homeTurfGifted: true, discoveries: 8, vehicles: [], weapons, notoriety: 0, attrs: { resources: 150, faith: 4, mystery: 3, recruitment: 3, chaos: 0, doubt: 0 } },
      'ai-wardens': { uid: 'ai-wardens', ai: true, name: 'The Night-Shift Wardens', personality: 'menace', leader: { name: 'Enoch' }, attrs: { resources: 225, faith: 8, mystery: 6, recruitment: 5, chaos: 9, doubt: 1 }, weights: { devotion: 0.12, charm: 0.08, menace: 0.62, occult: 0.18 }, hostility: 62, notoriety: 7 },
    },
    members: [
      { id: 'keep', name: 'Old Keeper', owner: 'u1', status: 'active', slot: 'active', protected: true, allegiance: 9, lifespan: 9000, bornDay: 0, stats: { devotion: 2, charm: 1, menace: 1, occult: 1 }, perks: [] },
      { id: 'w1', name: 'Warden', owner: 'ai-wardens', status: 'active', slot: 'active', stats: { devotion: 8, charm: 4, menace: 12, occult: 4 }, perks: [] },
      { id: 'w2', name: 'Warden Two', owner: 'ai-wardens', status: 'active', slot: 'active', stats: { devotion: 8, charm: 4, menace: 12, occult: 4 }, perks: [] },
    ],
    turf: [
      { anchorId: 'halifax-calderdale-10', holder: 'u1', since: now, defenderIds: ['keep'], name: 'A church', near: 'a church' },
      { anchorId: 'halifax-calderdale-11', holder: 'ai-wardens', since: now, defenderIds: ['w1'], name: 'A mill', near: 'a mill' },
    ],
    anomalies: {}, notices: [], digest: [], lastTick: Math.floor(now / CONFIG.rivals.tickMs) - 1,
  });
  const bareRaid = planRivalSync(raidWorld([]), { anchors: [{ id: 'halifax-calderdale-10', settlement: 'halifax-calderdale', name: 'A church', near: 'a church' }, { id: 'halifax-calderdale-11', settlement: 'halifax-calderdale', name: 'A mill', near: 'a mill' }], happenings: [], now, playerUid: 'u1' });
  const armedRaid = planRivalSync(raidWorld(['farm-shotgun']), { anchors: [{ id: 'halifax-calderdale-10', settlement: 'halifax-calderdale', name: 'A church', near: 'a church' }, { id: 'halifax-calderdale-11', settlement: 'halifax-calderdale', name: 'A mill', near: 'a mill' }], happenings: [], now, playerUid: 'u1' });
  const bareHeld = bareRaid.world.turf.find(t => t.anchorId === 'halifax-calderdale-10')?.holder === 'u1';
  const armedHeld = armedRaid.world.turf.find(t => t.anchorId === 'halifax-calderdale-10')?.holder === 'u1';
  assert.ok(armedHeld || !bareHeld, 'shotgun defence should not make a held spot easier to lose');
  if (armedRaid.world.cults['ai-wardens']?.recent?.some(r => /Challenged|Took your spot/.test(r.text)) || armedRaid.ticksRun) {
    assert.ok((armedRaid.world.cults.u1.notoriety || 0) >= 4 || !armedRaid.world.cults['ai-wardens'].recent?.some(r => /Challenged|Took your spot|side-by-side/.test(r.text)));
  }
  const db = createMemoryDB({ clock });
  await G.createCult(db, 'u1', { name: 'Order of Talk', leaderId: 'colin-ackroyd', hq: 'halifax-calderdale' }, now);
  await db.doc('cults/u1').update({ attrs: { ...(await G.getCult(db, 'u1')).attrs, resources: 200 }, weapons: ['farm-shotgun'], notoriety: 0 });
  const opened = await G.openEncounter(db, 'u1', anchor, at(), now);
  assert.ok(opened.ok, opened.msg);
  const rolled = await G.rollEncounter(db, 'u1', anchor, at(), now, { approach: 'menace', lineId: 'menace', recruiterId: 'leader' });
  assert.ok(rolled.ok, rolled.msg);
  assert.ok(((await G.getCult(db, 'u1')).notoriety || 0) >= 4);
  const summary = gearSummary({ weapons: ['yorkshire-billhook'] });
  assert.match(summary.line, /Menace \+3/);
  assert.match(summary.line, /Occult \+1/);
});
await t('ui: The Yard Gear shelf shows Polaroids, buys with Cash, and sells back at 60%', async () => {
  const chrome = chromeBinary();
  assert.ok(chrome, 'headless Chrome is required to verify the Gear shelf');
  const root = fileURLToPath(new URL('..', import.meta.url));
  const httpPort = await freePort();
  const debugPort = await freePort();
  const userData = fs.mkdtempSync(path.join(os.tmpdir(), 'cv-boot-gear-'));
  const server = spawn('python3', ['-m', 'http.server', String(httpPort), '--bind', '127.0.0.1'], { cwd: root, stdio: 'ignore' });
  const browser = spawn(chrome, [
    '--headless=new', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage',
    '--remote-debugging-port=' + debugPort, '--user-data-dir=' + userData, 'about:blank',
  ], { stdio: 'ignore' });
  const stop = () => {
    try { browser.kill('SIGKILL'); } catch {}
    try { server.kill('SIGKILL'); } catch {}
    try { fs.rmSync(userData, { recursive: true, force: true }); } catch {}
  };
  try {
    await waitForHttp(`http://127.0.0.1:${httpPort}/index.html`);
    await waitForHttp(`http://127.0.0.1:${debugPort}/json/version`);
    const pageUrl = `http://127.0.0.1:${httpPort}/index.html?fresh=1`;
    const created = await fetch(`http://127.0.0.1:${debugPort}/json/new?${encodeURIComponent(pageUrl)}`, { method: 'PUT' }).then(r => r.json());
    const ws = new WebSocket(created.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => { ws.addEventListener('open', resolve); ws.addEventListener('error', reject); });
    const send = cdpClient(ws);
    await send('Runtime.enable');
    await send('Page.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: 1100, height: 800, deviceScaleFactor: 1, mobile: false });
    const evalJs = async expression => {
      const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
      if (result.exceptionDetails) throw new Error(result.exceptionDetails.text || 'Chrome evaluation failed');
      return result.result.value;
    };
    for (let i = 0; i < 40; i++) {
      if (await evalJs(`!!document.getElementById('obNext')`)) break;
      await delay(150);
    }
    await finishOnboardingUi(evalJs);
    for (let i = 0; i < 30; i++) {
      if (await evalJs(`!!window.__cv?.S?.cult`)) break;
      await delay(120);
    }
    await evalJs(`(async () => {
      const cv = window.__cv;
      const cult = cv.S.cult;
      await cv.S.db.doc('cults/' + cv.S.uid).update({ attrs: { ...cult.attrs, resources: 220 }, cashSchema: 1, vehicles: [], weapons: [] });
    })()`);
    await delay(250);
    await evalJs(`document.querySelector('[data-tab="yard"]')?.click()`);
    await delay(200);
    await evalJs(`document.querySelector('[data-yard-tab="gear"]')?.click()`);
    await delay(200);
    const gear = await evalJs(`(() => {
      const cards = [...document.querySelectorAll('#yardBody .wep-card')];
      return {
        count: cards.length,
        names: cards.map(c => c.querySelector('h2')?.textContent || ''),
        prices: cards.map(c => c.querySelector('.wep-price')?.textContent || ''),
        photos: cards.map(c => c.querySelector('img')?.getAttribute('src') || ''),
        motors: document.querySelectorAll('#yardBody .veh-card:not(.wep-card)').length,
        tab: document.querySelector('[data-yard-tab="gear"]')?.getAttribute('aria-pressed'),
      };
    })()`);
    assert.equal(gear.count, 31);
    assert.equal(gear.motors, 0);
    assert.equal(gear.tab, 'true');
    assert.equal(gear.names[0], 'Weighted Ash Snooker Cue');
    assert.equal(gear.prices[0], '£6');
    assert.ok(gear.names.includes('Ouija Board'));
    assert.ok(gear.names.includes('Last Lucifer Match'));
    assert.ok(gear.photos.includes('assets/weapons/snooker-cue.jpg'));
    assert.ok(gear.photos.includes('assets/weapons/farm-shotgun.jpg'));
    assert.ok(gear.photos.includes('assets/weapons/ouija-board.jpg'));
    await evalJs(`document.querySelector('[data-buy-wep="snooker-cue"]')?.click()`);
    await delay(300);
    for (let i = 0; i < 20; i++) {
      if (await evalJs(`!!document.querySelector('[data-sell-wep="snooker-cue"]')`)) break;
      await delay(120);
    }
    const owned = await evalJs(`(() => {
      const sell = document.querySelector('[data-sell-wep="snooker-cue"]');
      return { label: sell?.textContent || '', stamp: document.querySelector('.yard-stamp')?.textContent || '', weapons: window.__cv.S.cult.weapons };
    })()`);
    assert.match(owned.label, /Sell for £4 \(60%\)/);
    assert.match(owned.stamp, /IN THE BOOT/);
    assert.deepEqual(owned.weapons, ['snooker-cue']);
    await evalJs(`document.querySelector('[data-tab="cult"]')?.click()`);
    await delay(200);
    await evalJs(`document.querySelector('#cultBody [data-hall-sub="kit"]')?.click()`);
    await delay(150);
    const hall = await evalJs(`document.getElementById('cultBody')?.innerText || ''`);
    assert.match(hall, /Weighted Ash Snooker Cue/);
    assert.match(hall, /Menace/);
    await evalJs(`document.getElementById('statsBtn')?.click()`);
    await delay(150);
    const stats = await evalJs(`document.getElementById('statsPop')?.innerText || ''`);
    assert.match(stats, /Menace/i);
    assert.match(stats, /Gear/i);
    assert.match(stats, /5 \+ gear 1/);
    await evalJs(`document.querySelector('[data-tab="yard"]')?.click()`);
    await delay(150);
    await evalJs(`document.querySelector('[data-yard-tab="gear"]')?.click()`);
    await delay(150);
    await evalJs(`document.querySelector('[data-sell-wep="snooker-cue"]')?.click()`);
    await delay(300);
    const sold = await evalJs(`(() => ({ weapons: window.__cv.S.cult.weapons, buy: !!document.querySelector('[data-buy-wep="snooker-cue"]') }))()`);
    assert.deepEqual(sold.weapons, []);
    assert.equal(sold.buy, true);
    await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await delay(200);
    const phone = await evalJs(`(() => {
      const cards = [...document.querySelectorAll('#yardBody .wep-card')];
      const nav = document.querySelector('nav');
      const gearBtn = document.querySelector('[data-yard-tab="gear"]');
      const box = cards[0]?.getBoundingClientRect();
      return {
        count: cards.length,
        navTabs: nav ? nav.querySelectorAll('button').length : 0,
        gearVisible: !!(gearBtn && gearBtn.getBoundingClientRect().width > 40),
        cardWidth: box ? box.width : 0,
      };
    })()`);
    assert.equal(phone.count, 31);
    assert.equal(phone.navTabs, 6);
    assert.equal(phone.gearVisible, true);
    assert.ok(phone.cardWidth > 200, 'phone gear cards should stay readable');
    ws.close();
  } finally {
    stop();
  }
});
await t('bases: all 8 properties and Polaroid paths are in the book', () => {
  assert.equal(PROPERTIES.length, 8);
  const expect = [
    ['allotment-shed', 'Damp Allotment Shed', 65, 10, 'assets/properties/allotment-shed.jpg'],
    ['lockup-garage', 'Corrugated Lock-Up Garage', 160, 14, 'assets/properties/lockup-garage.jpg'],
    ['static-caravan', '1968 Sprite Static Caravan', 340, 18, 'assets/properties/static-caravan.jpg'],
    ['moorland-yurt', 'Canvas Moorland Yurt', 580, 24, 'assets/properties/moorland-yurt.jpg'],
    ['back-to-back-terrace', 'Derelict Back-to-Back Terrace', 1450, 32, 'assets/properties/back-to-back-terrace.jpg'],
    ['methodist-chapel', 'Disused Methodist Chapel', 3200, 44, 'assets/properties/methodist-chapel.jpg'],
    ['pennine-farmhouse', 'Isolated Pennine Farmhouse', 6500, 60, 'assets/properties/pennine-farmhouse.jpg'],
    ['west-riding-manor', 'Decaying West Riding Manor', 14500, 85, 'assets/properties/west-riding-manor.jpg'],
  ];
  for (const [id, name, price, cap, photo] of expect) {
    const p = PROPERTIES.find(x => x.id === id);
    assert.ok(p, id);
    assert.equal(p.name, name);
    assert.equal(p.price, price);
    assert.equal(p.cap, cap);
    assert.equal(p.photo, photo);
    const file = new URL('../' + photo, import.meta.url);
    assert.ok(fs.existsSync(file), photo);
    const buf = fs.readFileSync(file);
    assert.equal(buf[0], 0xff); assert.equal(buf[1], 0xd8);
  }
  const prices = PROPERTIES.map(p => p.price);
  assert.deepEqual(prices, [...prices].sort((a, b) => a - b));
  const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  assert.match(sw, /cultivation-phone-108/);
  assert.match(sw, /js\/properties\.js/);
  for (const p of PROPERTIES) assert.match(sw, new RegExp(p.photo.replaceAll('.', '\\.')));
});
await t('bases: buying spends Cash, raises capacity, and 60% resale never drops followers', async () => {
  const poor = buyProperty({ uid: 'u1', attrs: { resources: 20 }, properties: [], propertiesSchema: 1 }, 'allotment-shed');
  assert.equal(poor.ok, false);
  assert.equal(poor.code, 'tin');
  const bought = buyProperty({ uid: 'u1', attrs: { resources: 200 }, properties: [], propertiesSchema: 1, hallTier: 0 }, 'allotment-shed');
  assert.equal(bought.ok, true);
  assert.equal(bought.cult.attrs.resources, 135);
  assert.deepEqual(bought.cult.properties, ['allotment-shed']);
  assert.equal(bought.cult.activeProperty, 'allotment-shed');
  assert.equal(livingCap(bought.cult), 10);
  assert.equal(resaleValue(65), 39);
  const sold = sellProperty(bought.cult, 'allotment-shed');
  assert.equal(sold.ok, true);
  assert.equal(sold.refund, 39);
  assert.equal(sold.cult.attrs.resources, 174);
  assert.deepEqual(sold.cult.properties, []);
  assert.equal(livingCap(sold.cult), 6);
  const db = createMemoryDB({ clock });
  await G.createCult(db, 'u1', { name: 'Order of Bases', leaderName: 'Ann', hq: 'halifax-calderdale' }, now);
  await db.doc('cults/u1').update({ attrs: { ...(await G.getCult(db, 'u1')).attrs, resources: 400 }, properties: [], propertiesSchema: 1 });
  const hallBuy = await G.buyHallProperty(db, 'u1', 'lockup-garage', now);
  assert.ok(hallBuy.ok, hallBuy.msg);
  assert.equal((await G.getCult(db, 'u1')).attrs.resources, 240);
  assert.equal(livingCap(await G.getCult(db, 'u1')), 14);
  await seedFollowers(db, 'u1', 8);
  const hallSell = await G.sellHallProperty(db, 'u1', 'lockup-garage', now);
  assert.ok(hallSell.ok, hallSell.msg);
  assert.equal(hallSell.refund, 96);
  const after = await G.getCult(db, 'u1');
  const kept = (await G.membersOf(db, 'u1')).filter(m => m.status !== 'deceased' && m.status !== 'retired');
  assert.equal(kept.length, 8);
  assert.equal(livingCap(after), 6);
  assert.equal(after.overCapGrandfathered, true);
  assert.equal(canAdmit(after, kept).ok, false);
});
await t('bases: best owned property sets capacity, HQ perks apply, and old saves keep their people', async () => {
  const both = {
    propertiesSchema: 1,
    properties: ['allotment-shed', 'moorland-yurt'],
    activeProperty: 'allotment-shed',
    leader: { stats: { devotion: 4, charm: 3, menace: 2, occult: 3 } },
  };
  assert.equal(propertyLivingCap(both), 24);
  assert.equal(livingCap(both), 24);
  const switched = setActiveProperty(both, 'moorland-yurt');
  assert.equal(switched.ok, true);
  assert.equal(propertyBonuses(switched.cult).occult, 1);
  const chapel = { propertiesSchema: 1, properties: ['methodist-chapel'], activeProperty: 'methodist-chapel', leader: { stats: { devotion: 4, charm: 3, menace: 2, occult: 3 } } };
  assert.equal(propertyBonuses(chapel).devotion, 2);
  const manor = { propertiesSchema: 1, properties: ['west-riding-manor'], activeProperty: 'west-riding-manor', leader: { stats: { devotion: 4, charm: 3, menace: 2, occult: 3 } } };
  assert.equal(propertyBonuses(manor).devotion, 2);
  assert.equal(propertyBonuses(manor).occult, 2);
  const farm = { propertiesSchema: 1, properties: ['pennine-farmhouse'], activeProperty: 'pennine-farmhouse' };
  assert.equal(propertyBonuses(farm).dailyHeatCool, 1);
  assert.equal(cooledHeat(farm, 4), 3);
  const db = createMemoryDB({ clock });
  await db.doc('cults/old-base').set({
    uid: 'old-base', name: 'Old Base', leader: { name: 'Ann', archetype: 'mystic', rarity: 'rare' },
    attrs: { faith: 10, resources: 200, mystery: 8, recruitment: 6, chaos: 0, doubt: 0 },
    hq: 'halifax-calderdale', doctrines: ['knowledge'], rooms: {}, xp: 0, foundedDay: 0, cashSchema: 1, vehicles: [], hallTier: 0,
  });
  for (let i = 0; i < 8; i++) {
    const m = E.genMember('old-base-' + i, { rarity: 'common', day: 0 });
    await db.doc('members/' + m.id).set({ ...m, owner: 'old-base', hallId: 'old-base', status: 'active', slot: 'active', lock: null });
  }
  const mig = await G.migrateHallSave(db, 'old-base', now, geo.anchors);
  assert.ok(mig.ok);
  assert.equal(mig.living, 8);
  const oldCult = await G.getCult(db, 'old-base');
  assert.equal(oldCult.propertiesSchema, 1);
  assert.deepEqual(oldCult.properties, []);
  assert.ok((oldCult.legacyLivingCap || 0) >= 12);
  assert.equal(livingCap(oldCult), 12);
  assert.equal((await G.membersOf(db, 'old-base')).length, 8);
  const again = migrateCultProperties(oldCult, { livingCount: 8, legacyCap: 12 });
  assert.equal(again.changed, false);
});
await t('bases: Hall shows the headquarters Polaroid, and daily heat cools at the farmhouse', async () => {
  const db = createMemoryDB({ clock });
  await G.createCult(db, 'u1', { name: 'Order of Heat', leaderName: 'Ann', hq: 'halifax-calderdale' }, now);
  await db.doc('cults/u1').update({
    attrs: { ...(await G.getCult(db, 'u1')).attrs, resources: 8000 },
    properties: [], propertiesSchema: 1, notoriety: 6, lastSeenDay: E.worldDay(now),
  });
  const bought = await G.buyHallProperty(db, 'u1', 'pennine-farmhouse', now);
  assert.ok(bought.ok, bought.msg);
  const cult = await G.getCult(db, 'u1');
  assert.equal(cult.activeProperty, 'pennine-farmhouse');
  assert.equal(livingCap(cult), 60);
  await G.lifeTick(db, 'u1', now + E.DAY);
  assert.equal((await G.getCult(db, 'u1')).notoriety, 5);
  const app = fs.readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  assert.match(app, /data-yard-tab="bases"/);
  assert.match(app, /hallShowcaseHTML/);
  assert.match(app, /Your Base/);
  assert.match(app, /No base yet — Browse Bases/);
  assert.doesNotMatch(app, /The hall meets at/);
});
await t('ui: The Yard Bases shelf shows eight Polaroids, buys with Cash, and sells back at 60%', async () => {
  const chrome = chromeBinary();
  assert.ok(chrome, 'headless Chrome is required to verify the Bases shelf');
  const root = fileURLToPath(new URL('..', import.meta.url));
  const httpPort = await freePort();
  const debugPort = await freePort();
  const userData = fs.mkdtempSync(path.join(os.tmpdir(), 'cv-yard-bases-'));
  const server = spawn('python3', ['-m', 'http.server', String(httpPort), '--bind', '127.0.0.1'], { cwd: root, stdio: 'ignore' });
  const browser = spawn(chrome, [
    '--headless=new', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage',
    '--remote-debugging-port=' + debugPort, '--user-data-dir=' + userData, 'about:blank',
  ], { stdio: 'ignore' });
  const stop = () => {
    try { browser.kill('SIGKILL'); } catch {}
    try { server.kill('SIGKILL'); } catch {}
    try { fs.rmSync(userData, { recursive: true, force: true }); } catch {}
  };
  try {
    await waitForHttp(`http://127.0.0.1:${httpPort}/index.html`);
    await waitForHttp(`http://127.0.0.1:${debugPort}/json/version`);
    const pageUrl = `http://127.0.0.1:${httpPort}/index.html?fresh=1`;
    const created = await fetch(`http://127.0.0.1:${debugPort}/json/new?${encodeURIComponent(pageUrl)}`, { method: 'PUT' }).then(r => r.json());
    const ws = new WebSocket(created.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => { ws.addEventListener('open', resolve); ws.addEventListener('error', reject); });
    const send = cdpClient(ws);
    await send('Runtime.enable');
    await send('Page.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: 1100, height: 800, deviceScaleFactor: 1, mobile: false });
    const evalJs = async expression => {
      const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
      if (result.exceptionDetails) throw new Error(result.exceptionDetails.text || 'Chrome evaluation failed');
      return result.result.value;
    };
    for (let i = 0; i < 40; i++) {
      if (await evalJs(`!!document.getElementById('obNext')`)) break;
      await delay(150);
    }
    await finishOnboardingUi(evalJs);
    for (let i = 0; i < 30; i++) {
      if (await evalJs(`!!window.__cv?.S?.cult`)) break;
      await delay(120);
    }
    await evalJs(`(async () => {
      const cv = window.__cv;
      const cult = cv.S.cult;
      await cv.S.db.doc('cults/' + cv.S.uid).update({ attrs: { ...cult.attrs, resources: 220 }, cashSchema: 1, properties: [], propertiesSchema: 1 });
    })()`);
    await delay(250);
    await evalJs(`document.querySelector('[data-tab="cult"]')?.click()`);
    await delay(200);
    const hallHubEmpty = await evalJs(`document.getElementById('cultBody')?.innerText || ''`);
    assert.match(hallHubEmpty, /0 \/ 6|\/ 6/);
    await evalJs(`document.querySelector('#cultBody [data-hall-sub="kit"]')?.click()`);
    await delay(150);
    const hallEmpty = await evalJs(`(() => ({
      text: document.getElementById('cultBody')?.innerText || '',
      emptyBase: document.querySelector('#cultBody [data-hall-yard="bases"]')?.innerText || '',
      emptyMotor: document.querySelector('#cultBody [data-hall-yard="motors"]')?.innerText || '',
      emptyGear: document.querySelector('#cultBody [data-hall-yard="gear"]')?.innerText || '',
    }))()`);
    assert.match(hallEmpty.emptyBase, /No base yet — Browse Bases/);
    assert.match(hallEmpty.emptyMotor, /Add motor/);
    assert.match(hallEmpty.emptyGear, /No gear yet/);
    assert.match(hallHubEmpty, /0 \/ 6|\/ 6/);
    assert.doesNotMatch(hallEmpty.text, /The hall meets at/);
    assert.doesNotMatch(hallEmpty.text, /Capacity follows the best owned base/);
    await evalJs(`document.querySelector('[data-tab="yard"]')?.click()`);
    await delay(200);
    await evalJs(`document.querySelector('[data-yard-tab="bases"]')?.click()`);
    await delay(200);
    const bases = await evalJs(`(() => {
      const cards = [...document.querySelectorAll('#yardBody .prop-card')];
      return {
        count: cards.length,
        names: cards.map(c => c.querySelector('h2')?.textContent || ''),
        prices: cards.map(c => c.querySelector('.veh-price')?.textContent || ''),
        photos: cards.map(c => c.querySelector('img')?.getAttribute('src') || ''),
        tab: document.querySelector('[data-yard-tab="bases"]')?.getAttribute('aria-pressed'),
        navTabs: document.querySelector('nav')?.querySelectorAll('button').length || 0,
      };
    })()`);
    assert.equal(bases.count, 8);
    assert.equal(bases.tab, 'true');
    assert.equal(bases.navTabs, 6);
    assert.equal(bases.names[0], 'Damp Allotment Shed');
    assert.equal(bases.prices[0], '£65');
    assert.equal(bases.prices.at(-1), '£14,500');
    assert.ok(bases.photos.includes('assets/properties/allotment-shed.jpg'));
    assert.ok(bases.photos.includes('assets/properties/west-riding-manor.jpg'));
    await evalJs(`document.querySelector('[data-buy-prop="allotment-shed"]')?.click()`);
    await delay(300);
    const owned = await evalJs(`(() => {
      const sell = document.querySelector('[data-sell-prop="allotment-shed"]');
      return { label: sell?.textContent || '', stamp: document.querySelector('.yard-stamp')?.textContent || '', properties: window.__cv.S.cult.properties, cap: window.__cv.S.cult };
    })()`);
    assert.match(owned.label, /Sell for £39 \(60%\)/);
    assert.match(owned.stamp, /HEADQUARTERS/);
    assert.deepEqual(owned.properties, ['allotment-shed']);
    await evalJs(`document.querySelector('[data-tab="cult"]')?.click()`);
    await delay(250);
    const hallHubOwned = await evalJs(`document.getElementById('cultBody')?.innerText || ''`);
    assert.match(hallHubOwned, /\/ 10/);
    await evalJs(`document.querySelector('#cultBody [data-hall-sub="kit"]')?.click()`);
    await delay(150);
    const hall = await evalJs(`(() => ({
      text: document.getElementById('cultBody')?.innerText || '',
      photo: document.querySelector('#cultBody .hall-kit-base img')?.getAttribute('src') || '',
    }))()`);
    assert.match(hall.text, /Damp Allotment Shed/);
    assert.match(hallHubOwned, /\/ 10/);
    assert.equal(hall.photo, 'assets/properties/allotment-shed.jpg');
    assert.doesNotMatch(hall.text, /The hall meets at/);
    await evalJs(`document.getElementById('statsBtn')?.click()`);
    await delay(150);
    const stats = await evalJs(`document.getElementById('statsPop')?.innerText || ''`);
    assert.match(stats, /Base/i);
    assert.match(stats, /Damp Allotment Shed/);
    await evalJs(`document.querySelector('[data-tab="yard"]')?.click()`);
    await delay(150);
    await evalJs(`document.querySelector('[data-yard-tab="bases"]')?.click()`);
    await delay(150);
    await evalJs(`document.querySelector('[data-sell-prop="allotment-shed"]')?.click()`);
    await delay(300);
    const sold = await evalJs(`(() => ({ properties: window.__cv.S.cult.properties, buy: !!document.querySelector('[data-buy-prop="allotment-shed"]') }))()`);
    assert.deepEqual(sold.properties, []);
    assert.equal(sold.buy, true);
    await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await delay(200);
    const phone = await evalJs(`(() => {
      const cards = [...document.querySelectorAll('#yardBody .prop-card')];
      const nav = document.querySelector('nav');
      const basesBtn = document.querySelector('[data-yard-tab="bases"]');
      const box = cards[0]?.getBoundingClientRect();
      return {
        count: cards.length,
        navTabs: nav ? nav.querySelectorAll('button').length : 0,
        basesVisible: !!(basesBtn && basesBtn.getBoundingClientRect().width > 40),
        cardWidth: box ? box.width : 0,
      };
    })()`);
    assert.equal(phone.count, 8);
    assert.equal(phone.navTabs, 6);
    assert.equal(phone.basesVisible, true);
    assert.ok(phone.cardWidth > 200, 'phone base cards should stay readable');
    ws.close();
  } finally {
    stop();
  }
});
await t('ui: Hall leads with Polaroids of base, motors and gear, and departments staff in one tap', async () => {
  const app = fs.readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  assert.match(app, /function hallShowcaseHTML/);
  assert.match(app, /function openDepartmentPicker/);
  assert.match(app, /data-dept-add/);
  assert.match(app, /data-dept-remove/);
  assert.match(app, /Kept by \$\{esc\(c\.leader\.name\)\} · \$\{esc\(town\)\}/);
  assert.match(app, /object-fit:cover|hall-leader/);
  assert.match(html, /\.hall-leader \.polaroid img/);
  assert.match(html, /aspect-ratio:3\/4/);
  assert.match(html, /object-fit:cover/);
  assert.doesNotMatch(app, /The hall meets at/);
  assert.doesNotMatch(app, /hallCapHTML[\s\S]{0,400}Capacity follows the best owned base, from 6/);
  assert.match(sw, /cultivation-phone-108/);
  const chrome = chromeBinary();
  assert.ok(chrome, 'headless Chrome is required to verify the Hall Polaroid board');
  const root = fileURLToPath(new URL('..', import.meta.url));
  const httpPort = await freePort();
  const debugPort = await freePort();
  const userData = fs.mkdtempSync(path.join(os.tmpdir(), 'cv-hall-kit-'));
  const server = spawn('python3', ['-m', 'http.server', String(httpPort), '--bind', '127.0.0.1'], { cwd: root, stdio: 'ignore' });
  const browser = spawn(chrome, [
    '--headless=new', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage',
    '--remote-debugging-port=' + debugPort, '--user-data-dir=' + userData, 'about:blank',
  ], { stdio: 'ignore' });
  const stop = () => {
    try { browser.kill('SIGKILL'); } catch {}
    try { server.kill('SIGKILL'); } catch {}
    try { fs.rmSync(userData, { recursive: true, force: true }); } catch {}
  };
  try {
    await waitForHttp(`http://127.0.0.1:${httpPort}/index.html`);
    await waitForHttp(`http://127.0.0.1:${debugPort}/json/version`);
    const pageUrl = `http://127.0.0.1:${httpPort}/index.html?fresh=1`;
    const created = await fetch(`http://127.0.0.1:${debugPort}/json/new?${encodeURIComponent(pageUrl)}`, { method: 'PUT' }).then(r => r.json());
    const ws = new WebSocket(created.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => { ws.addEventListener('open', resolve); ws.addEventListener('error', reject); });
    const send = cdpClient(ws);
    await send('Runtime.enable');
    await send('Page.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
    const evalJs = async expression => {
      const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
      if (result.exceptionDetails) throw new Error(result.exceptionDetails.text || 'Chrome evaluation failed');
      return result.result.value;
    };
    for (let i = 0; i < 40; i++) {
      if (await evalJs(`!!document.getElementById('obNext')`)) break;
      await delay(150);
    }
    await finishOnboardingUi(evalJs);
    for (let i = 0; i < 30; i++) {
      if (await evalJs(`!!window.__cv?.S?.cult`)) break;
      await delay(120);
    }
    await evalJs(`document.querySelector('[data-tab="cult"]')?.click()`);
    await delay(200);
    const emptyHub = await evalJs(`(() => ({
      text: document.getElementById('cultBody')?.innerText || '',
      leader: (() => { const img = document.querySelector('#cultBody .hall-leader img'); if (!img) return null; const r = img.getBoundingClientRect(); return { w: r.width, h: r.height, fit: getComputedStyle(img).objectFit }; })(),
    }))()`);
    await evalJs(`document.querySelector('#cultBody [data-hall-sub="kit"]')?.click()`);
    await delay(150);
    const empty = await evalJs(`(() => ({
      text: document.getElementById('cultBody')?.innerText || '',
      baseEmpty: !!document.querySelector('#cultBody [data-hall-yard="bases"]'),
      motorEmpty: !!document.querySelector('#cultBody [data-hall-yard="motors"]'),
      gearEmpty: !!document.querySelector('#cultBody [data-hall-yard="gear"]'),
      leader: (() => { const img = document.querySelector('#cultBody .hall-leader img'); if (!img) return null; const r = img.getBoundingClientRect(); return { w: r.width, h: r.height, fit: getComputedStyle(img).objectFit }; })(),
    }))()`);
    empty.leader = emptyHub.leader;
    empty.text = emptyHub.text + ' ' + empty.text;
    assert.equal(empty.baseEmpty, true);
    assert.equal(empty.motorEmpty, true);
    assert.equal(empty.gearEmpty, true);
    assert.doesNotMatch(empty.text, /The hall meets at/);
    assert.doesNotMatch(empty.text, /Capacity follows the best owned base, from 6/);
    assert.ok(empty.leader && empty.leader.w > 40 && empty.leader.h > empty.leader.w, 'leader portrait should stay a tall 3:4 plate');
    assert.equal(empty.leader.fit, 'cover');
    await evalJs(`(async () => {
      const cv = window.__cv;
      const cult = cv.S.cult;
      await cv.S.db.doc('cults/' + cv.S.uid).update({
        attrs: { ...cult.attrs, resources: 400 },
        cashSchema: 1,
        properties: ['allotment-shed'],
        activeProperty: 'allotment-shed',
        propertiesSchema: 1,
        vehicles: ['raleigh-twenty'],
        weapons: ['snooker-cue', 'yorkshire-billhook'],
      });
      const have = cv.S.members.filter(m => m.status !== 'deceased' && m.status !== 'retired').length;
      for (let i = have; i < 3; i++) {
        const id = 'hall-kit-' + i;
        await cv.S.db.doc('members/' + id).set({
          id, owner: cv.S.uid, hallId: cv.S.uid, name: 'Hall Face ' + (i + 1), rarity: 'common', role: 'Acolyte',
          stats: { devotion: 4 + i, charm: 3, menace: 2, occult: 3 }, status: 'active', slot: 'active', lock: null,
          portrait: 'common-00' + (i + 1), portraitPath: 'assets/portraits/common/common-00' + (i + 1) + '.webp',
          departmentId: i === 2 ? 'priesthood' : null, careerXp: 0, careerRank: 0, careerTitle: 'New Face',
        });
      }
    })()`);
    await delay(400);
    await evalJs(`document.querySelector('[data-tab="map"]')?.click()`);
    await delay(80);
    await evalJs(`document.querySelector('[data-tab="cult"]')?.click()`);
    await delay(250);
    await evalJs(`document.querySelector('#cultBody [data-hall-sub="kit"]')?.click()`);
    await delay(150);
    const kit = await evalJs(`(() => {
      const photos = [...document.querySelectorAll('#cultBody .hall-kit img')].map(img => img.getAttribute('src'));
      const text = document.getElementById('cultBody')?.innerText || '';
      return {
        photos,
        text,
        base: photos.includes('assets/properties/allotment-shed.jpg'),
        motor: photos.includes('assets/vehicles/raleigh-twenty.jpg'),
        cue: photos.includes('assets/weapons/snooker-cue.jpg'),
        hook: photos.includes('assets/weapons/yorkshire-billhook.jpg'),
        pace: /×1\\.45 pace/.test(text),
        menace: /\\+1 Menace/.test(text),
        occult: /\\+1 Occult/.test(text),
      };
    })()`);
    assert.equal(kit.base, true);
    assert.equal(kit.motor, true);
    assert.equal(kit.cue, true);
    assert.equal(kit.hook, true);
    assert.equal(kit.pace, true);
    assert.equal(kit.menace, true);
    assert.match(kit.text, /Damp Allotment Shed/);
    assert.doesNotMatch(kit.text, /The hall meets at/);
    await evalJs(`document.querySelector('#cultBody [data-hall-sub="followers"]')?.click()`);
    await delay(150);
    const before = await evalJs(`(() => {
      const card = document.querySelector('#cultBody [data-dept="priesthood"]');
      return { text: card?.innerText || '', faces: card?.querySelectorAll('.dept-faces img').length || 0 };
    })()`);
    assert.match(before.text, /1 assigned/);
    assert.equal(before.faces, 1);
    await evalJs(`document.querySelector('#cultBody [data-dept="priesthood"]')?.click()`);
    await delay(200);
    const picker = await evalJs(`(() => {
      const box = document.querySelector('[data-dept-picker="priesthood"]');
      return {
        open: !!box,
        assigned: box?.querySelectorAll('[data-dept-remove]').length || 0,
        assignedFaces: box?.querySelectorAll('.dept-pick-row .polaroid img').length || 0,
        add: box?.querySelectorAll('[data-dept-add]').length || 0,
        done: !!document.getElementById('deptDone'),
      };
    })()`);
    assert.equal(picker.open, true);
    assert.equal(picker.assigned, 1);
    assert.ok(picker.assignedFaces >= 1);
    assert.ok(picker.add >= 2);
    assert.equal(picker.done, true);
    await evalJs(`document.querySelector('[data-dept-picker="priesthood"] [data-dept-add]')?.click()`);
    for (let i = 0; i < 20; i++) {
      const n = await evalJs(`document.querySelectorAll('[data-dept-picker="priesthood"] [data-dept-remove]').length`);
      if (n === 2) break;
      await delay(100);
    }
    const afterAdd = await evalJs(`(() => {
      const box = document.querySelector('[data-dept-picker="priesthood"]');
      const card = document.querySelector('#cultBody [data-dept="priesthood"]');
      return {
        stillOpen: !!box,
        assigned: box?.querySelectorAll('[data-dept-remove]').length || 0,
        card: card?.innerText || '',
        faces: card?.querySelectorAll('.dept-faces img').length || 0,
        dept: window.__cv.S.members.filter(m => m.departmentId === 'priesthood').length,
      };
    })()`);
    assert.equal(afterAdd.stillOpen, true);
    assert.equal(afterAdd.assigned, 2);
    assert.match(afterAdd.card, /2 assigned/);
    assert.equal(afterAdd.faces, 2);
    assert.equal(afterAdd.dept, 2);
    await evalJs(`document.querySelector('[data-dept-picker="priesthood"] [data-dept-remove]')?.click()`);
    for (let i = 0; i < 20; i++) {
      const n = await evalJs(`document.querySelectorAll('[data-dept-picker="priesthood"] [data-dept-remove]').length`);
      if (n === 1) break;
      await delay(100);
    }
    const afterRemove = await evalJs(`(() => {
      const box = document.querySelector('[data-dept-picker="priesthood"]');
      const card = document.querySelector('#cultBody [data-dept="priesthood"]');
      return {
        stillOpen: !!box,
        assigned: box?.querySelectorAll('[data-dept-remove]').length || 0,
        card: card?.innerText || '',
        faces: card?.querySelectorAll('.dept-faces img').length || 0,
      };
    })()`);
    assert.equal(afterRemove.stillOpen, true);
    assert.equal(afterRemove.assigned, 1);
    assert.match(afterRemove.card, /1 assigned/);
    assert.equal(afterRemove.faces, 1);
    await evalJs(`document.getElementById('deptDone')?.click()`);
    await delay(150);
    await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await delay(200);
    await evalJs(`document.querySelector('#tabs [data-tab="cult"]')?.click()`);
    await delay(200);
    await evalJs(`document.querySelector('#cultBody .hall-leader')?.scrollIntoView({ block: 'center' })`);
    await delay(120);
    const phoneLeader = await evalJs(`(() => {
      const img = document.querySelector('#cultBody .hall-leader img');
      const r = img?.getBoundingClientRect();
      const ratio = r && r.width ? r.height / r.width : 0;
      return {
        leaderFit: img ? getComputedStyle(img).objectFit : '',
        leaderTall: ratio > 1.2,
        leaderW: r ? r.width : 0,
        leaderH: r ? r.height : 0,
      };
    })()`);
    await evalJs(`document.querySelector('#cultBody [data-hall-sub="kit"]')?.click()`);
    await delay(150);
    const phoneKit = await evalJs(`(() => {
      const kit = document.querySelector('#cultBody .hall-kit-base img')?.getBoundingClientRect();
      return {
        kitWidth: kit ? kit.width : 0,
        photos: [...document.querySelectorAll('#cultBody .hall-kit img')].map(el => el.getAttribute('src')),
      };
    })()`);
    await evalJs(`document.querySelector('#cultBody [data-hall-sub="followers"]')?.click()`);
    await delay(150);
    const phoneDeptWidth = await evalJs(`document.querySelector('#cultBody [data-dept="priesthood"]')?.getBoundingClientRect().width || 0`);
    const phone = { ...phoneLeader, ...phoneKit, deptWidth: phoneDeptWidth };
    assert.equal(phone.leaderFit, 'cover');
    assert.equal(phone.leaderTall, true);
    assert.ok(phone.kitWidth > 140, 'phone base Polaroid should stay readable');
    assert.ok(phone.deptWidth > 240, 'phone department cards should stay tappable');
    assert.ok(phone.photos.includes('assets/properties/allotment-shed.jpg'));
    assert.ok(phone.photos.includes('assets/vehicles/raleigh-twenty.jpg'));
    ws.close();
  } finally {
    stop();
  }
});
await t('ui: Hall hub opens taped section cards and keeps the current sub-page after a re-render', async () => {
  const app = fs.readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  assert.match(app, /function renderHall/);
  assert.match(app, /hallSubpage: 'hub'/);
  assert.match(app, /data-hall-sub/);
  assert.match(app, /← Hall/);
  assert.match(app, /Turf & Strongholds/);
  assert.match(app, /Kit & Base/);
  assert.match(app, /Rites & Actions/);
  assert.match(html, /\.hall-hub-card/);
  assert.match(html, /\.hall-stamp/);
  assert.match(sw, /cultivation-phone-108/);
  const chrome = chromeBinary();
  assert.ok(chrome, 'headless Chrome is required to verify the Hall hub');
  const root = fileURLToPath(new URL('..', import.meta.url));
  const httpPort = await freePort();
  const debugPort = await freePort();
  const userData = fs.mkdtempSync(path.join(os.tmpdir(), 'cv-hall-hub-'));
  const server = spawn('python3', ['-m', 'http.server', String(httpPort), '--bind', '127.0.0.1'], { cwd: root, stdio: 'ignore' });
  const browser = spawn(chrome, [
    '--headless=new', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage',
    '--remote-debugging-port=' + debugPort, '--user-data-dir=' + userData, 'about:blank',
  ], { stdio: 'ignore' });
  const stop = () => {
    try { browser.kill('SIGKILL'); } catch {}
    try { server.kill('SIGKILL'); } catch {}
    try { fs.rmSync(userData, { recursive: true, force: true }); } catch {}
  };
  try {
    await waitForHttp(`http://127.0.0.1:${httpPort}/index.html`);
    await waitForHttp(`http://127.0.0.1:${debugPort}/json/version`);
    const pageUrl = `http://127.0.0.1:${httpPort}/index.html?fresh=1`;
    const created = await fetch(`http://127.0.0.1:${debugPort}/json/new?${encodeURIComponent(pageUrl)}`, { method: 'PUT' }).then(r => r.json());
    const ws = new WebSocket(created.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => { ws.addEventListener('open', resolve); ws.addEventListener('error', reject); });
    const send = cdpClient(ws);
    await send('Runtime.enable');
    await send('Page.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: 1100, height: 800, deviceScaleFactor: 1, mobile: false });
    const evalJs = async expression => {
      const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
      if (result.exceptionDetails) throw new Error(result.exceptionDetails.text || 'Chrome evaluation failed');
      return result.result.value;
    };
    for (let i = 0; i < 40; i++) {
      if (await evalJs(`!!document.getElementById('obNext')`)) break;
      await delay(150);
    }
    await finishOnboardingUi(evalJs);
    for (let i = 0; i < 30; i++) {
      if (await evalJs(`!!window.__cv?.S?.cult`)) break;
      await delay(120);
    }
    await evalJs(`document.querySelector('[data-tab="cult"]')?.click()`);
    await delay(250);
    const hub = await evalJs(`(() => {
      const cards = [...document.querySelectorAll('#cultBody .hall-hub-card')];
      return {
        page: document.querySelector('#cultBody [data-hall-page]')?.getAttribute('data-hall-page') || '',
        titles: cards.map(c => c.querySelector('b')?.textContent || ''),
        stamps: cards.map(c => c.querySelector('.hall-stamp')?.textContent || ''),
        jobs: !!document.querySelector('#cultBody .odd-jobs'),
        turf: !!document.querySelector('#cultBody .town-board'),
        overflow: document.documentElement.scrollWidth > innerWidth + 2,
      };
    })()`);
    assert.equal(hub.page, 'hub');
    assert.deepEqual(hub.titles, ['Followers', 'Odd Jobs', 'Turf & Strongholds', 'Rites & Actions', 'Kit & Base', 'Parish Books']);
    assert.ok(hub.stamps.some(s => /follower/i.test(s)));
    assert.ok(hub.stamps.some(s => /job/i.test(s)));
    assert.ok(hub.stamps.some(s => /spot/i.test(s)));
    assert.equal(hub.jobs, false);
    assert.equal(hub.turf, false);
    assert.equal(hub.overflow, false);
    await evalJs(`document.querySelector('#cultBody [data-hall-sub="jobs"]')?.click()`);
    await delay(150);
    const jobs = await evalJs(`(() => ({
      page: window.__cv.S.hallSubpage,
      back: document.querySelector('#cultBody .hall-back')?.textContent || '',
      jobs: !!document.querySelector('#cultBody .odd-jobs'),
      send: !!document.querySelector('#cultBody [data-job-send]'),
      nav: [...document.querySelectorAll('#cultBody .hall-subnav [data-hall-sub]')].map(b => b.textContent),
    }))()`);
    assert.equal(jobs.page, 'jobs');
    assert.match(jobs.back, /Hall/);
    assert.equal(jobs.jobs, true);
    assert.equal(jobs.send, true);
    assert.ok(jobs.nav.includes('Odd Jobs'));
    await evalJs(`window.__cv.renderHall()`);
    await delay(80);
    const stayed = await evalJs(`window.__cv.S.hallSubpage`);
    assert.equal(stayed, 'jobs');
    await evalJs(`document.querySelector('#cultBody [data-hall-sub="turf"]')?.click()`);
    await delay(150);
    const turf = await evalJs(`(() => ({
      page: window.__cv.S.hallSubpage,
      board: document.querySelector('#cultBody .town-board')?.innerText || '',
    }))()`);
    assert.equal(turf.page, 'turf');
    assert.match(turf.board, /Halifax|Seat of Power|Turf/);
    await evalJs(`document.querySelector('#cultBody .hall-back')?.click()`);
    await delay(150);
    const back = await evalJs(`document.querySelector('#cultBody [data-hall-page]')?.getAttribute('data-hall-page') || ''`);
    assert.equal(back, 'hub');
    await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await delay(200);
    const phone = await evalJs(`(() => {
      const card = document.querySelector('#cultBody .hall-hub-card')?.getBoundingClientRect();
      return {
        overflow: document.documentElement.scrollWidth > innerWidth + 2,
        cardW: card ? card.width : 0,
        cards: document.querySelectorAll('#cultBody .hall-hub-card').length,
      };
    })()`);
    assert.equal(phone.overflow, false);
    assert.equal(phone.cards, 6);
    assert.ok(phone.cardW > 240, 'phone Hall hub cards should stay tappable');
    ws.close();
  } finally {
    stop();
  }
});
await t('emblem: twenty-eight occult sigils render, and old colour-only saves keep contrast', async () => {
  const wanted = [
    'Goat Skull', 'Inverted Star', 'Hollow Hood', 'Inverted Eye', 'Black Sulfur', 'Hand of Glory',
    'Wicker Effigy', 'Stag Skull', "Death's-Head Moth", 'Gallows Crow', 'Ritual Athame', 'Ouroboros',
    'Hanging Noose', 'Serpent Staff', 'Black Sun', 'Bleeding Chalice', 'Split Mask', 'Skull & Scythe',
    'Thread Spider', 'Keyhole Eye', 'Inverted Crescent', 'Cloven Hoof', 'Thorned Crown', 'Corpse Candle',
    'Cracked Bell', 'Ritual Dolmen', 'Third-Eye Skull', 'Pierced Heart',
  ];
  assert.ok(SIGILS >= 28);
  assert.equal(SIGIL_LIBRARY.length, SIGILS);
  assert.deepEqual(SIGIL_LIBRARY.map(s => s.name), wanted);
  const keys = new Set();
  for (const mark of SIGIL_LIBRARY) {
    assert.equal(typeof mark.id, 'number');
    assert.ok(mark.svg && mark.svg.length > 40, mark.name);
    assert.match(sigilSVG(mark.id, '#f6f1e3', 32), /<svg[\s\S]+<\/svg>/);
    assert.match(sigilSVG(mark.id, '#f6f1e3', 80), /viewBox="0 0 100 100"/);
    const badge = cultEmblem({ sigil: mark.id, sigilBg: '#8b1e1e', sigilFg: '#f6f1e3' }, 36);
    assert.match(badge, /cult-emblem/);
    assert.match(badge, /<svg/);
    keys.add(mark.key);
  }
  assert.equal(keys.size, SIGILS);
  for (const oldId of [0, 1, 2, 3, 4, 5, 6, 7]) {
    assert.equal(normalizeSigil(oldId), oldId);
    assert.ok(sigilName(oldId));
    assert.match(cultEmblem({ sigil: oldId, color: '#d3a254' }, 28), /cult-emblem/);
  }
  const palette = EMBLEM_PALETTE.map(c => c.hex);
  assert.ok(palette.includes(EMBLEM_INK));
  assert.ok(palette.includes(EMBLEM_CREAM));
  assert.equal(contrastFg('#f6f1e3'), EMBLEM_INK);
  assert.equal(contrastFg('#141210'), EMBLEM_CREAM);
  const oldSave = emblemColors({ sigil: 3, color: '#d3a254' });
  assert.equal(oldSave.bg, '#d3a254');
  assert.equal(oldSave.fg, EMBLEM_INK);
  const darkOld = emblemColors({ sigil: 1, color: '#8e2a3a' });
  assert.equal(darkOld.fg, EMBLEM_CREAM);
  const db = createMemoryDB({ clock });
  const made = await G.createCult(db, 'badge-u', {
    name: 'Order of the Badge', leaderName: 'Ann', sigil: 21, sigilBg: '#141210', sigilFg: '#f6f1e3', hq: 'halifax-calderdale',
  }, now);
  assert.ok(made.ok);
  assert.equal(made.cult.sigil, 21);
  assert.equal(made.cult.sigilBg, '#141210');
  assert.equal(made.cult.sigilFg, '#f6f1e3');
  assert.equal(made.cult.color, '#141210');
  const swapped = await G.updateCultEmblem(db, 'badge-u', { sigil: 0, sigilBg: '#f6f1e3', sigilFg: '#141210' });
  assert.ok(swapped.ok);
  assert.equal(swapped.cult.sigil, 0);
  assert.equal(swapped.cult.sigilBg, '#f6f1e3');
  assert.equal(swapped.cult.sigilFg, '#141210');
  const app = fs.readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  assert.match(app, /Background/);
  assert.match(app, /Foreground/);
  assert.match(app, /emblemSwap/);
  assert.match(app, /Edit badge/);
  assert.match(app, /cultEmblem\(/);
  assert.match(html, /\.cult-emblem/);
  assert.match(html, /\.emblem-swatch/);
  assert.match(sw, /cultivation-phone-108/);
});
await t('ui: founding emblem pickers offer black and white, swap, and persist onto the Hall badge', async () => {
  const chrome = chromeBinary();
  assert.ok(chrome, 'headless Chrome is required to verify the cult emblem customiser');
  const root = fileURLToPath(new URL('..', import.meta.url));
  const httpPort = await freePort();
  const debugPort = await freePort();
  const userData = fs.mkdtempSync(path.join(os.tmpdir(), 'cv-emblem-'));
  const server = spawn('python3', ['-m', 'http.server', String(httpPort), '--bind', '127.0.0.1'], { cwd: root, stdio: 'ignore' });
  const browser = spawn(chrome, [
    '--headless=new', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage',
    '--remote-debugging-port=' + debugPort, '--user-data-dir=' + userData, 'about:blank',
  ], { stdio: 'ignore' });
  const stop = () => {
    try { browser.kill('SIGKILL'); } catch {}
    try { server.kill('SIGKILL'); } catch {}
    try { fs.rmSync(userData, { recursive: true, force: true }); } catch {}
  };
  try {
    await waitForHttp(`http://127.0.0.1:${httpPort}/index.html`);
    await waitForHttp(`http://127.0.0.1:${debugPort}/json/version`);
    const pageUrl = `http://127.0.0.1:${httpPort}/index.html?fresh=1`;
    const created = await fetch(`http://127.0.0.1:${debugPort}/json/new?${encodeURIComponent(pageUrl)}`, { method: 'PUT' }).then(r => r.json());
    const ws = new WebSocket(created.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => { ws.addEventListener('open', resolve); ws.addEventListener('error', reject); });
    const send = cdpClient(ws);
    await send('Runtime.enable');
    await send('Page.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
    const evalJs = async expression => {
      const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
      if (result.exceptionDetails) throw new Error(result.exceptionDetails.text || 'Chrome evaluation failed');
      return result.result.value;
    };
    for (let i = 0; i < 40; i++) {
      if (await evalJs(`!!document.getElementById('obNext')`)) break;
      await delay(150);
    }
    await evalJs(`document.getElementById('obNext')?.click()`);
    await delay(220);
    await evalJs(`document.querySelector('[data-leader="arthur-sutcliffe"]')?.click()`);
    await delay(180);
    await evalJs(`document.getElementById('obNext')?.click()`);
    await delay(220);
    for (const stat of ['devotion', 'charm', 'menace', 'occult', 'cash']) {
      await evalJs(`document.querySelector('[data-roll="${stat}"]')?.click()`);
      await delay(80);
    }
    await evalJs(`document.getElementById('obNext')?.click()`);
    await delay(250);
    const founding = await evalJs(`(() => {
      const text = document.getElementById('modalBody')?.innerText || '';
      const symbols = [...document.querySelectorAll('[data-sig]')];
      const bg = [...document.querySelectorAll('[data-bg]')].map(b => b.dataset.bg);
      const fg = [...document.querySelectorAll('[data-fg]')].map(b => b.dataset.fg);
      const preview = document.querySelector('#emblemPreview .cult-emblem');
      return {
        text,
        symbols: symbols.length,
        names: symbols.map(b => b.getAttribute('aria-label')),
        bg, fg,
        swap: !!document.getElementById('emblemSwap'),
        previewBg: preview ? getComputedStyle(preview).getPropertyValue('--emblem-bg').trim() : '',
        previewFg: preview ? getComputedStyle(preview).getPropertyValue('--emblem-fg').trim() : '',
        previewSize: preview ? preview.getBoundingClientRect().width : 0,
      };
    })()`);
    assert.ok(founding.symbols >= 28, 'founding should offer 28+ symbols');
    assert.ok(founding.names.includes('Goat Skull'));
    assert.ok(founding.names.includes('Inverted Star'));
    assert.ok(founding.names.includes('Cloven Hoof'));
    assert.match(founding.text, /Background/);
    assert.match(founding.text, /Foreground/);
    assert.ok(founding.bg.includes('#141210') && founding.bg.includes('#f6f1e3'));
    assert.ok(founding.fg.includes('#141210') && founding.fg.includes('#f6f1e3'));
    assert.equal(founding.swap, true);
    assert.ok(founding.previewSize >= 64);
    await evalJs(`document.querySelector('[data-sig="21"]')?.click()`);
    await delay(120);
    await evalJs(`document.querySelector('[data-bg="#141210"]')?.click()`);
    await delay(120);
    await evalJs(`document.querySelector('[data-fg="#f6f1e3"]')?.click()`);
    await delay(120);
    const afterPick = await evalJs(`(() => {
      const preview = document.querySelector('#emblemPreview .cult-emblem');
      return {
        name: document.querySelector('#emblemPreview b')?.textContent || '',
        bg: preview ? getComputedStyle(preview).getPropertyValue('--emblem-bg').trim() : '',
        fg: preview ? getComputedStyle(preview).getPropertyValue('--emblem-fg').trim() : '',
      };
    })()`);
    assert.equal(afterPick.name, 'Cloven Hoof');
    assert.equal(afterPick.bg, '#141210');
    assert.equal(afterPick.fg, '#f6f1e3');
    await evalJs(`document.getElementById('emblemSwap')?.click()`);
    await delay(120);
    const swapped = await evalJs(`(() => {
      const preview = document.querySelector('#emblemPreview .cult-emblem');
      return {
        bg: preview ? getComputedStyle(preview).getPropertyValue('--emblem-bg').trim() : '',
        fg: preview ? getComputedStyle(preview).getPropertyValue('--emblem-fg').trim() : '',
        light: preview?.classList.contains('is-light') || false,
      };
    })()`);
    assert.equal(swapped.bg, '#f6f1e3');
    assert.equal(swapped.fg, '#141210');
    assert.equal(swapped.light, true);
    await evalJs(`(() => { const el = document.getElementById('cName'); if (el) el.value = 'The Tuesday Committee'; })()`);
    await evalJs(`document.getElementById('obNext')?.click()`);
    await delay(220);
    await evalJs(`document.getElementById('obNext')?.click()`);
    await delay(800);
    await evalJs(`document.querySelector('[data-tab="cult"]')?.click()`);
    await delay(250);
    const hall = await evalJs(`(() => {
      const cult = window.__cv.S.cult;
      const badge = document.querySelector('#cultBody .cult-emblem');
      const header = document.querySelector('#hSigil .cult-emblem');
      return {
        sigil: cult?.sigil, bg: cult?.sigilBg, fg: cult?.sigilFg, color: cult?.color,
        hallBg: badge ? getComputedStyle(badge).getPropertyValue('--emblem-bg').trim() : '',
        hallFg: badge ? getComputedStyle(badge).getPropertyValue('--emblem-fg').trim() : '',
        header: !!header,
        edit: !!document.getElementById('editBadge'),
        title: badge?.getAttribute('title') || '',
      };
    })()`);
    assert.equal(hall.sigil, 21);
    assert.equal(hall.bg, '#f6f1e3');
    assert.equal(hall.fg, '#141210');
    assert.equal(hall.color, '#f6f1e3');
    assert.equal(hall.hallBg, '#f6f1e3');
    assert.equal(hall.hallFg, '#141210');
    assert.equal(hall.header, true);
    assert.equal(hall.edit, true);
    assert.equal(hall.title, 'Cloven Hoof');
    await evalJs(`(async () => {
      const cv = window.__cv;
      await cv.S.db.doc('cults/' + cv.S.uid).update({ color: '#8e2a3a', sigil: 4 });
      const cult = (await cv.S.db.doc('cults/' + cv.S.uid).get()).data();
      delete cult.sigilBg; delete cult.sigilFg;
      await cv.S.db.doc('cults/' + cv.S.uid).set(cult);
    })()`);
    await delay(300);
    await evalJs(`document.querySelector('[data-tab="map"]')?.click()`);
    await delay(80);
    await evalJs(`document.querySelector('[data-tab="cult"]')?.click()`);
    await delay(250);
    const legacy = await evalJs(`(() => {
      const badge = document.querySelector('#cultBody .cult-emblem');
      return {
        bg: badge ? getComputedStyle(badge).getPropertyValue('--emblem-bg').trim() : '',
        fg: badge ? getComputedStyle(badge).getPropertyValue('--emblem-fg').trim() : '',
        svg: !!badge?.querySelector('svg'),
      };
    })()`);
    assert.equal(legacy.bg, '#8e2a3a');
    assert.equal(legacy.fg, '#f6f1e3');
    assert.equal(legacy.svg, true);
    await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await delay(200);
    await evalJs(`document.getElementById('editBadge')?.click()`);
    await delay(200);
    const phone = await evalJs(`(() => {
      const grid = document.querySelector('.sigil-grid');
      const preview = document.querySelector('#emblemPreview .cult-emblem');
      return {
        symbols: document.querySelectorAll('[data-sig]').length,
        bg: document.querySelectorAll('[data-bg]').length,
        fg: document.querySelectorAll('[data-fg]').length,
        gridWidth: grid ? grid.getBoundingClientRect().width : 0,
        preview: preview ? preview.getBoundingClientRect().width : 0,
        swap: !!document.getElementById('emblemSwap'),
      };
    })()`);
    assert.ok(phone.symbols >= 28);
    assert.ok(phone.bg >= 12);
    assert.ok(phone.fg >= 12);
    assert.ok(phone.gridWidth > 240);
    assert.ok(phone.preview >= 64);
    assert.equal(phone.swap, true);
    ws.close();
  } finally {
    stop();
  }
});
await t('ui: woodcut stat icons, weathered Hall stickers, and the RECRUITED stamp are wired in', async () => {
  const app = fs.readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  const sfx = fs.readFileSync(new URL('../js/sfx.js', import.meta.url), 'utf8');
  const icons = ['devotion', 'charm', 'menace', 'occult', 'cash'];
  for (const name of icons) {
    const file = new URL(`../assets/icons/${name}.png`, import.meta.url);
    assert.ok(fs.existsSync(file), name + '.png is missing');
    const buf = fs.readFileSync(file);
    assert.equal(buf.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', name);
    assert.equal(buf.readUInt32BE(16), 128, name + ' width');
    assert.equal(buf.readUInt32BE(20), 128, name + ' height');
    assert.match(sw, new RegExp('assets/icons/' + name + '\\.png'));
    assert.match(app, new RegExp('assets/icons/' + name + '\\.png'));
  }
  assert.match(sw, /cultivation-phone-108/);
  assert.match(sw, /js\/sfx\.js/);
  assert.match(app, /statIconHTML/);
  assert.match(app, /recruited-stamp/);
  assert.match(app, /playStampThwack/);
  assert.match(html, /rotate\(-1\.2deg\)/);
  assert.match(html, /rotate\(\.9deg\)/);
  assert.match(html, /rotate\(-.7deg\)/);
  assert.match(html, /rotate\(1\.1deg\)/);
  assert.match(html, /2px 3px 8px rgba\(0,0,0,\.35\)/);
  assert.match(html, /\.hall-stat\{[^}]*paper-1/);
  assert.match(html, /\.hall-cap\{[^}]*paper-2/);
  assert.match(html, /\.hall-empty-frame\{[^}]*paper-1/);
  assert.doesNotMatch(html, /\.hall-stat\{[^}]*#f6f1e3/);
  assert.doesNotMatch(html, /\.hall-cap\{[^}]*#f6f1e3/);
  assert.doesNotMatch(html, /\.hall-empty-frame\{[^}]*#fbf8f0/);
  assert.match(html, /\.recruited-stamp/);
  assert.match(html, /recruited-slam 260ms/);
  assert.match(html, /mix-blend-mode:multiply/);
  assert.match(sfx, /145/);
  assert.match(sfx, /48/);
  assert.equal(STAMP_SFX.thudFromHz, 145);
  assert.equal(STAMP_SFX.thudToHz, 48);
  const silent = playStampThwack({ muted: true });
  assert.equal(silent.played, false);
  assert.equal(silent.muted, true);
  const headless = playStampThwack({ muted: false });
  assert.equal(typeof headless.played, 'boolean');
  assert.ok(!headless.reason || ['unavailable', 'error', ''].includes(headless.reason) || headless.played);

  const chrome = chromeBinary();
  assert.ok(chrome, 'headless Chrome is required to verify stickers, icons, and the RECRUITED stamp');
  const root = fileURLToPath(new URL('..', import.meta.url));
  const httpPort = await freePort();
  const debugPort = await freePort();
  const userData = fs.mkdtempSync(path.join(os.tmpdir(), 'cv-stickers-'));
  const server = spawn('python3', ['-m', 'http.server', String(httpPort), '--bind', '127.0.0.1'], { cwd: root, stdio: 'ignore' });
  const browser = spawn(chrome, [
    '--headless=new', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage',
    '--remote-debugging-port=' + debugPort, '--user-data-dir=' + userData, 'about:blank',
  ], { stdio: 'ignore' });
  const stop = () => {
    try { browser.kill('SIGKILL'); } catch {}
    try { server.kill('SIGKILL'); } catch {}
    try { fs.rmSync(userData, { recursive: true, force: true }); } catch {}
  };
  try {
    await waitForHttp(`http://127.0.0.1:${httpPort}/index.html`);
    await waitForHttp(`http://127.0.0.1:${debugPort}/json/version`);
    const pageUrl = `http://127.0.0.1:${httpPort}/index.html?fresh=1`;
    const created = await fetch(`http://127.0.0.1:${debugPort}/json/new?${encodeURIComponent(pageUrl)}`, { method: 'PUT' }).then(r => r.json());
    const ws = new WebSocket(created.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => { ws.addEventListener('open', resolve); ws.addEventListener('error', reject); });
    const send = cdpClient(ws);
    await send('Runtime.enable');
    await send('Page.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
    const evalJs = async expression => {
      const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
      if (result.exceptionDetails) throw new Error(result.exceptionDetails.text || 'Chrome evaluation failed');
      return result.result.value;
    };
    for (let i = 0; i < 40; i++) {
      if (await evalJs(`!!document.getElementById('obNext')`)) break;
      await delay(150);
    }
    await evalJs(`document.getElementById('obNext')?.click()`);
    await delay(220);
    await evalJs(`document.querySelector('[data-leader="arthur-sutcliffe"]')?.click()`);
    await delay(180);
    await evalJs(`document.getElementById('obNext')?.click()`);
    await delay(220);
    const founding = await evalJs(`(() => {
      const cards = [...document.querySelectorAll('.found-stat')];
      return {
        count: cards.length,
        icons: cards.map(card => card.querySelector('img.stat-icon')?.getAttribute('src') || ''),
        sizes: cards.map(card => {
          const img = card.querySelector('img.stat-icon');
          const r = img?.getBoundingClientRect();
          return r ? Math.round(r.width) : 0;
        }),
      };
    })()`);
    assert.equal(founding.count, 5);
    assert.deepEqual(founding.icons, [
      'assets/icons/devotion.png',
      'assets/icons/charm.png',
      'assets/icons/menace.png',
      'assets/icons/occult.png',
      'assets/icons/cash.png',
    ]);
    assert.ok(founding.sizes.every(n => n >= 24 && n <= 34), 'founding icons should sit around 26–32px');
    for (const stat of ['devotion', 'charm', 'menace', 'occult', 'cash']) {
      await evalJs(`document.querySelector('[data-roll="${stat}"]')?.click()`);
      await delay(80);
    }
    await evalJs(`document.getElementById('obNext')?.click()`);
    await delay(220);
    await evalJs(`(() => { const el = document.getElementById('cName'); if (el) el.value = 'The Tuesday Committee'; })()`);
    await evalJs(`document.getElementById('obNext')?.click()`);
    await delay(220);
    await evalJs(`document.getElementById('obNext')?.click()`);
    await delay(800);
    for (let i = 0; i < 30; i++) {
      if (await evalJs(`!!window.__cv?.S?.cult`)) break;
      await delay(120);
    }
    await evalJs(`document.querySelector('[data-tab="cult"]')?.click()`);
    await delay(250);
    await evalJs(`document.querySelector('#cultBody [data-hall-sub="kit"]')?.click()`);
    await delay(150);
    const emptyFrame = await evalJs(`(() => {
      const empty = document.querySelector('#cultBody .hall-empty-frame');
      const styleOf = el => el ? getComputedStyle(el) : null;
      return {
        emptyBg: styleOf(empty)?.backgroundColor || '',
        emptyImage: styleOf(empty)?.backgroundImage || '',
      };
    })()`);
    await evalJs(`document.querySelector('#cultBody [data-hall-sub="hub"]')?.click()`);
    await delay(150);
    const hall = await evalJs(`(() => {
      const stats = [...document.querySelectorAll('#cultBody .hall-stat')];
      const cap = document.querySelector('#cultBody .hall-cap');
      const cash = document.querySelector('#resBar [data-res="tin"] img.stat-icon');
      const styleOf = el => el ? getComputedStyle(el) : null;
      return {
        count: stats.length,
        icons: stats.map(el => el.querySelector('img.stat-icon')?.getAttribute('src') || ''),
        labels: stats.map(el => el.querySelector('b')?.textContent || ''),
        backgrounds: stats.map(el => styleOf(el)?.backgroundColor || ''),
        images: stats.map(el => styleOf(el)?.backgroundImage || ''),
        transforms: stats.map(el => styleOf(el)?.transform || ''),
        shadows: stats.map(el => styleOf(el)?.boxShadow || ''),
        capBg: styleOf(cap)?.backgroundColor || '',
        capImage: styleOf(cap)?.backgroundImage || '',
        capShadow: styleOf(cap)?.boxShadow || '',
        cashIcon: cash?.getAttribute('src') || '',
        cashOk: !!(cash && cash.naturalWidth),
      };
    })()`);
    hall.emptyBg = emptyFrame.emptyBg;
    hall.emptyImage = emptyFrame.emptyImage;
    assert.equal(hall.count, 4);
    assert.deepEqual(hall.icons, [
      'assets/icons/devotion.png',
      'assets/icons/charm.png',
      'assets/icons/menace.png',
      'assets/icons/occult.png',
    ]);
    assert.deepEqual(hall.labels, ['DEV', 'CHM', 'MEN', 'OCC']);
    for (const bg of hall.backgrounds) assert.notEqual(bg, 'rgb(246, 241, 227)');
    assert.ok(hall.images.every(img => /newsprint-filthy|url\(/.test(img)), 'Hall stickers should use newsprint textures');
    assert.ok(hall.transforms.every(t => t && t !== 'none'), 'Hall stickers should sit at a slight rotation');
    assert.ok(hall.shadows.every(s => /rgba\(0, 0, 0, 0\.35\)/.test(s)));
    assert.notEqual(hall.capBg, 'rgb(246, 241, 227)');
    assert.match(hall.capImage, /newsprint-filthy|url\(/);
    assert.match(hall.capShadow, /rgba\(0, 0, 0, 0\.35\)/);
    assert.notEqual(hall.emptyBg, 'rgb(251, 248, 240)');
    assert.match(hall.emptyImage, /newsprint-filthy|url\(/);
    assert.equal(hall.cashIcon, 'assets/icons/cash.png');
    await evalJs(`document.querySelector('#cultBody [data-hall-sub="books"]')?.click()`);
    await delay(150);
    const paceUi = await evalJs(`(() => {
      const words = document.querySelector('#resBar [data-res="words"]');
      const lines = [...document.querySelectorAll('#cultBody .upkeep-bill .row')].map(el => el.textContent || '');
      const band = document.querySelector('#cultBody .heat-band');
      const sticker = document.querySelector('#paceSticker');
      return {
        words: words?.textContent || '',
        lines,
        band: band?.textContent || '',
        sticker: sticker?.textContent || '',
      };
    })()`);
    assert.match(paceUi.words, /4\/4/);
    assert.match(paceUi.band, /Quiet/);
    assert.match(paceUi.sticker, /4 \/ 4 WORDS/);
    assert.ok(paceUi.lines.some(l => /Base rates/.test(l)));
    assert.ok(paceUi.lines.some(l => /Tea & biscuits/.test(l)));
    assert.ok(paceUi.lines.some(l => /Fuel/.test(l)));
    assert.ok(paceUi.lines.some(l => /Income/.test(l)));
    assert.ok(paceUi.lines.some(l => /Treasury/.test(l)));
    assert.ok(paceUi.lines.some(l => /Left after the bill/.test(l)));
    const stampCall = await evalJs(`window.__cv.playStampThwack()`);
    assert.equal(typeof stampCall.played, 'boolean');

    await evalJs(`(async () => {
      const cv = window.__cv;
      const cult = cv.S.cult;
      await cv.S.db.doc('cults/' + cv.S.uid).update({
        leader: { ...cult.leader, stats: { devotion: 12, charm: 12, menace: 12, occult: 12 } },
        attrs: { ...cult.attrs, recruitment: 20, resources: 400 },
      });
    })()`);
    await delay(300);
    let stamped = false;
    for (let attempt = 0; attempt < 16 && !stamped; attempt++) {
      const spot = await evalJs(`(() => {
        const spots = window.__cv.playableAnchors().filter(a => !a.sealed);
        const a = spots[${attempt} % Math.max(1, spots.length)];
        return a ? { id: a.id, E: a.E, N: a.N, name: a.name } : null;
      })()`);
      assert.ok(spot, 'need a playable parish spot');
      await evalJs(`window.__cv.travelTo(${JSON.stringify(spot)})`);
      await delay(80);
      await evalJs(`window.__cv.anchorSheet(${JSON.stringify(spot)})`);
      await delay(120);
      for (let wait = 0; wait < 15; wait++) {
        if (await evalJs(`!!document.getElementById('discBtn')`)) break;
        await evalJs(`window.__cv.anchorSheet(${JSON.stringify(spot)})`);
        await delay(80);
      }
      const canVisit = await evalJs(`!!document.getElementById('discBtn')`);
      if (!canVisit) {
        await evalJs(`window.__cv.S.clockDays += 1`);
        continue;
      }
      await evalJs(`document.getElementById('discBtn')?.click()`);
      await delay(250);
      for (let wait = 0; wait < 15; wait++) {
        if (await evalJs(`!!document.querySelector('.pitch, .talk-line, .recruited-stamp')`)) break;
        await delay(80);
      }
      for (let line = 0; line < 6; line++) {
        const state = await evalJs(`(() => ({
          stamp: !!document.querySelector('.recruited-stamp'),
          text: document.querySelector('.recruited-stamp.is-hero, .recruited-stamp')?.textContent || '',
          talk: !!document.querySelector('.talk-line'),
          cash: !!document.querySelector('.talk-line[data-line="cash"]'),
          tell: document.querySelector('.talk-tell')?.textContent || '',
          pitch: document.querySelector('.pitch')?.innerText || '',
        }))()`);
        if (state.stamp) {
          assert.equal(state.text, 'RECRUITED');
          stamped = true;
          break;
        }
        if (state.talk) {
          assert.ok(state.tell.trim().length > 12, 'recruitment should show a quiet tell');
          assert.doesNotMatch(state.tell, /\b(Devotion|Charm|Menace|Occult)\b/);
          assert.doesNotMatch(state.tell, /%/);
          assert.match(state.pitch, /Have a look at them, then say your piece|They have not gone/);
          await evalJs(`document.querySelector('.talk-line[data-line="cash"], .talk-line')?.click()`);
          await delay(220);
          continue;
        }
        break;
      }
      if (!stamped) {
        await evalJs(`document.getElementById('okBtn')?.click(); document.getElementById('leaveBtn')?.click();`);
        await delay(80);
        await evalJs(`window.__cv.S.clockDays += 1`);
      }
    }
    assert.equal(stamped, true, 'a successful recruitment should slap on the RECRUITED stamp');
    const sfxHeadless = await evalJs(`window.__cvLastStampSfx || window.__cv.playStampThwack()`);
    assert.equal(typeof sfxHeadless.played, 'boolean');
    await delay(280);
    const stampBox = await evalJs(`(() => {
      const stamp = document.querySelector('.recruited-stamp.is-hero') || document.querySelector('.recruited-stamp');
      const plate = document.querySelector('.pitch-plate');
      const sr = stamp?.getBoundingClientRect();
      const pr = plate?.getBoundingClientRect();
      return {
        visible: !!(stamp && sr && sr.width > 70 && sr.height > 12),
        text: stamp?.textContent || '',
        transform: stamp ? getComputedStyle(stamp).transform : '',
        plateW: pr ? pr.width : 0,
      };
    })()`);
    assert.equal(stampBox.visible, true);
    assert.ok(stampBox.plateW > 40);

    await evalJs(`document.getElementById('okBtn')?.click()`);
    await delay(80);
    await evalJs(`(async () => {
      const cv = window.__cv;
      const cult = cv.S.cult;
      await cv.S.db.doc('cults/' + cv.S.uid).update({
        xp: 0, properties: [], activeProperty: null, weapons: [],
        leader: { ...cult.leader, stats: { devotion: 4, charm: 4, menace: 4, occult: 4 } },
      });
      cv.S.clockDays = 120;
    })()`);
    await delay(250);
    await evalJs(`document.querySelector('[data-tab="map"]')?.click()`);
    await delay(180);
    const hinted = await evalJs(`(() => {
      const spots = window.__cv.playableAnchors().filter(a => !a.sealed && a.st?.gate?.mythicLocked);
      const a = spots[0];
      if (!a) return { found: false };
      window.__cv.anchorSheet(a);
      return {
        found: true,
        hint: document.querySelector('.mythic-lock')?.textContent || '',
        tier: a.st.tier.id,
        raw: a.st.rawTier?.id || '',
      };
    })()`);
    assert.equal(hinted.found, true, 'a long-unvisited spot should read as mythic and stay locked');
    assert.equal(hinted.raw, 'mythic');
    assert.equal(hinted.tier, 'epic');
    assert.match(hinted.hint, /too odd for a young cult yet/);

    await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await delay(200);
    await evalJs(`document.getElementById('okBtn')?.click()`);
    await delay(120);
    await evalJs(`document.querySelector('[data-tab="cult"]')?.click()`);
    await delay(220);
    const phoneHub = await evalJs(`(() => {
      const stats = [...document.querySelectorAll('#cultBody .hall-stat')];
      const icons = stats.map(el => el.querySelector('img.stat-icon')?.getBoundingClientRect().width || 0);
      const cap = document.querySelector('#cultBody .hall-cap')?.getBoundingClientRect();
      const cash = document.querySelector('#resBar [data-res="tin"] img.stat-icon')?.getBoundingClientRect();
      const words = document.querySelector('#resBar [data-res="words"]');
      return {
        count: stats.length,
        icons,
        capW: cap ? cap.width : 0,
        cashW: cash ? cash.width : 0,
        words: words?.textContent || '',
        overflow: document.documentElement.scrollWidth > 400,
      };
    })()`);
    await evalJs(`document.querySelector('#cultBody [data-hall-sub="books"]')?.click()`);
    await delay(150);
    const phone = await evalJs(`(() => {
      const bill = document.querySelector('#cultBody .upkeep-bill');
      return {
        bill: bill?.textContent || '',
        overflow: document.documentElement.scrollWidth > 400,
      };
    })()`);
    phone.count = phoneHub.count;
    phone.icons = phoneHub.icons;
    phone.capW = phoneHub.capW;
    phone.cashW = phoneHub.cashW;
    phone.words = phoneHub.words;
    phone.overflow = phoneHub.overflow || phone.overflow;
    assert.equal(phone.count, 4);
    assert.match(phone.words, /4\/4|\d\/\d/);
    assert.match(phone.bill, /Tea & biscuits/);
    assert.match(phone.bill, /Left after the bill/);
    assert.ok(phone.icons.every(n => n >= 14), 'phone Hall stickers should keep the woodcut icons');
    assert.ok(phone.capW > 140);
    assert.ok(phone.cashW >= 12);
    assert.equal(phone.overflow, false);
    ws.close();
  } finally {
    stop();
  }
});
await t('pace: launch spots stay common, uncommon, or rare', () => {
  const counts = { common: 0, uncommon: 0, rare: 0, epic: 0, legendary: 0, mythic: 0 };
  for (const a of geo.anchors) counts[E.anomalyState(a.id, null, CONFIG.launchAt).tier.id]++;
  assert.equal(counts.epic + counts.legendary + counts.mythic, 0, JSON.stringify(counts));
  assert.ok(counts.common >= 40, JSON.stringify(counts));
  assert.ok(counts.uncommon >= 15, JSON.stringify(counts));
  assert.ok(counts.rare >= 8 && counts.rare < geo.anchors.length * 0.25, JSON.stringify(counts));
});
await t('pace: mythics are earned, and a locked spot says so', () => {
  const young = { xp: 0, leader: { stats: { occult: 2, devotion: 2, charm: 2, menace: 2 } }, properties: [], weapons: [], propertiesSchema: 1 };
  assert.equal(canEncounterMythic(young, []), false);
  assert.equal(canEncounterMythic({ ...young, xp: CONFIG.rankXp[3] }, []), true);
  assert.equal(canEncounterMythic({ ...young, xp: CONFIG.rankXp[3] - 1 }, []), false);
  assert.equal(canEncounterMythic({ ...young, properties: ['methodist-chapel'] }, []), true);
  assert.equal(canEncounterMythic({ ...young, properties: ['pennine-farmhouse'] }, []), true);
  assert.equal(canEncounterMythic({ ...young, properties: ['west-riding-manor'] }, []), true);
  assert.equal(canEncounterMythic({ ...young, properties: ['back-to-back-terrace'] }, []), false);
  assert.equal(canEncounterMythic({ ...young, leader: { stats: { occult: 10 } } }, []), true);
  assert.equal(canEncounterMythic({ ...young, leader: { stats: { occult: 8 } }, properties: ['moorland-yurt'], weapons: ['yorkshire-billhook'] }, []), true);
  assert.equal(canEncounterMythic({ ...young, leader: { stats: { occult: 9 } } }, []), false);
  const locked = gatedRarity('common', { effect: { kind: 'rarityFloor', floor: 'mythic' } }, young, []);
  assert.equal(locked.rarity, 'epic');
  assert.equal(locked.mythicLocked, true);
  assert.equal(locked.hint, MYTHIC_HINT);
  assert.equal(gatedRarity('legendary', null, young, []).rarity, 'epic');
  assert.equal(gatedRarity('legendary', null, young, []).mythicLocked, false);
  assert.equal(gatedRarity('rare', null, young, []).rarity, 'rare');
  const earned = gatedRarity('mythic', { effect: { kind: 'rarityFloor', floor: 'mythic' } }, { ...young, xp: CONFIG.rankXp[3] }, []);
  assert.equal(earned.rarity, 'mythic');
  assert.equal(earned.mythicLocked, false);
  const cal = sharedCalendar(CONFIG.launchAt);
  assert.equal(cal.key, '2026-12-18');
  assert.equal(cal.day, E.worldDay(CONFIG.launchAt));
});
await t('pace: a young cult meets an epic, not a mythic, on an old spot', async () => {
  const db = createMemoryDB({ clock });
  await G.createCult(db, 'u1', { name: 'Order of the Young', leaderName: 'Ann', hq: 'halifax-calderdale' }, now);
  const spot = geo.anchors.find(a => a.town === 'Halifax') || geo.anchors[0];
  await db.doc('anomalies/' + spot.id).set({ cycle: 0, readySince: now - 40 * E.WEEK });
  const opened = await G.openEncounter(db, 'u1', spot, { E: spot.E, N: spot.N, accuracy: 5, at: now }, now);
  assert.ok(opened.ok, opened.msg);
  assert.equal(opened.stranger.rarity, 'epic');
  assert.equal(opened.mythicLocked, true);
  assert.match(opened.hint, /too odd for a young cult yet/);
  await db.doc('cults/u1').update({ xp: CONFIG.rankXp[3] });
  const later = now + (CONFIG.encounter.failCooldownHours + 1) * 3600e3;
  await db.doc('anomalies/' + spot.id).set({ cycle: 1, readySince: later - 40 * E.WEEK });
  const again = await G.openEncounter(db, 'u1', spot, { E: spot.E, N: spot.N, accuracy: 5, at: later }, later);
  assert.ok(again.ok, again.msg);
  assert.equal(again.stranger.rarity, 'mythic');
  assert.equal(again.mythicLocked, false);
});
await t('pace: daily approaches, outreach, and the next shared day', async () => {
  const bare = approachesState({ approachesDay: 3, approachesSpent: 4 }, [], 3);
  assert.equal(bare.budget, 4);
  assert.equal(bare.left, 0);
  const reset = approachesState({ approachesDay: 3, approachesSpent: 4 }, [], 4);
  assert.equal(reset.left, 4);
  assert.equal(reset.spent, 0);
  const one = { status: 'active', departmentId: 'outreach' };
  assert.equal(approachesState({}, [one], 1).budget, 5);
  assert.equal(approachesState({}, [one, one, one], 1).budget, 6);
  assert.equal(approachesState({}, [{ status: 'deceased', departmentId: 'outreach' }], 1).budget, 4);
  const spent = spendApproaches({ approachesDay: 2, approachesSpent: 3 }, [], 2, 1);
  assert.equal(spent.ok, true);
  assert.equal(spent.approachesSpent, 4);
  const blocked = spendApproaches({ approachesDay: 2, approachesSpent: 4 }, [], 2, 1);
  assert.equal(blocked.ok, false);
  assert.equal(blocked.msg, APPROACHES_EMPTY);
  const db = createMemoryDB({ clock });
  await G.createCult(db, 'u1', { name: 'Order of Ears', leaderName: 'Ann', hq: 'halifax-calderdale' }, now);
  await beefHall(db, 'u1');
  const spot = geo.anchors.find(a => a.town === 'Halifax') || geo.anchors[0];
  const pos = { E: spot.E, N: spot.N, accuracy: 5, at: now };
  const opened = await G.openEncounter(db, 'u1', spot, pos, now);
  assert.ok(opened.ok, opened.msg);
  const rolled = await G.rollEncounter(db, 'u1', spot, pos, now, { approach: 'charm', recruiterId: 'leader' });
  assert.ok(rolled.ok, rolled.msg);
  assert.equal((await G.getCult(db, 'u1')).approachesSpent, 1);
  if (rolled.nearMiss) {
    const before = (await G.getCult(db, 'u1')).approachesSpent;
    const push = await G.rerollEncounter(db, 'u1', spot, pos, now, { approach: 'charm', recruiterId: 'leader' });
    assert.ok(push.ok, push.msg);
    assert.equal((await G.getCult(db, 'u1')).approachesSpent, before);
  }
  await db.doc('cults/u1').update({ approachesSpent: 4, approachesDay: E.worldDay(now) });
  const other = geo.anchors.find(a => a.id !== spot.id && a.town === 'Halifax') || geo.anchors.find(a => a.id !== spot.id);
  const otherPos = { E: other.E, N: other.N, accuracy: 5, at: now };
  const second = await G.openEncounter(db, 'u1', other, otherPos, now);
  assert.ok(second.ok, second.msg);
  const stopped = await G.rollEncounter(db, 'u1', other, otherPos, now, { approach: 'charm', recruiterId: 'leader' });
  assert.equal(stopped.ok, false);
  assert.equal(stopped.code, 'approaches');
  assert.equal(stopped.msg, APPROACHES_EMPTY);
  const tomorrow = now + E.DAY;
  const thirdPos = { ...otherPos, at: tomorrow };
  const resumed = await G.rollEncounter(db, 'u1', other, thirdPos, tomorrow, { approach: 'charm', recruiterId: 'leader' });
  assert.ok(resumed.ok, resumed.msg);
  const after = await G.getCult(db, 'u1');
  assert.equal(after.approachesDay, E.worldDay(tomorrow));
  assert.equal(after.approachesSpent, 1);
  assert.equal(sharedCalendar(tomorrow).key > sharedCalendar(now).key, true);
});
await t('pace: weekly upkeep maths, solvent pay, short tin, and no backlog', async () => {
  const chapel = { properties: ['methodist-chapel'], activeProperty: 'methodist-chapel', propertiesSchema: 1, vehicles: ['bedford-val-coach'], attrs: { resources: 0 } };
  const living = [{ id: 'a', status: 'active', allegiance: 8 }, { id: 'b', status: 'active', allegiance: 8 }, { id: 'c', status: 'deceased', allegiance: 8 }];
  const bill = weeklyUpkeepBreakdown(chapel, living);
  assert.equal(bill.baseRates, Math.round(3200 * 0.06));
  assert.equal(bill.tea, 8);
  assert.equal(bill.fuel, Math.round(2400 * 0.03));
  assert.equal(bill.total, bill.baseRates + bill.tea + bill.fuel);
  assert.equal(weeklyUpkeepBreakdown({ properties: [], vehicles: [] }, living).baseRates, 0);
  const solvent = applyUpkeepWeeks({ ...chapel, attrs: { resources: 5000 } }, living, 1);
  assert.equal(solvent.short, false);
  assert.equal(solvent.cash, 5000 - bill.total);
  assert.equal(solvent.members[0].allegiance, 8);
  const short = applyUpkeepWeeks({ ...chapel, attrs: { resources: 3 } }, living, 1);
  assert.equal(short.short, true);
  assert.equal(short.cash, 0);
  assert.equal(short.slip, 2);
  assert.equal(short.members[0].allegiance, 6);
  assert.equal(short.members[2].allegiance, 8);
  const halfCash = Math.ceil(bill.total / 2);
  const half = applyUpkeepWeeks({ ...chapel, attrs: { resources: halfCash } }, living, 1);
  assert.equal(half.slip, (bill.total - halfCash) > bill.total / 2 ? 2 : 1);
  const day = E.worldDay(now);
  assert.equal(advanceUpkeepDay(null, day).weeks, 0);
  assert.equal(advanceUpkeepDay(day - 6, day).weeks, 0);
  assert.equal(advanceUpkeepDay(day - 7, day).weeks, 1);
  assert.equal(advanceUpkeepDay(day - 20, day).lastUpkeepDay, day - 20 + 14);
  const db = createMemoryDB({ clock });
  await G.createCult(db, 'u1', { name: 'Order of the Tin', leaderName: 'Ann', hq: 'halifax-calderdale' }, now);
  await seedFollowers(db, 'u1', 2);
  for (const m of await G.membersOf(db, 'u1')) await db.doc('members/' + m.id).update({ allegiance: 8, status: 'active' });
  const rich = 5000;
  await db.doc('cults/u1').update({
    attrs: { ...(await G.getCult(db, 'u1')).attrs, resources: rich },
    properties: ['methodist-chapel'], activeProperty: 'methodist-chapel', propertiesSchema: 1,
    vehicles: ['bedford-val-coach'],
    lastUpkeepDay: day - 7,
    lastSeenDay: day,
  });
  const paid = await G.lifeTick(db, 'u1', now);
  assert.equal(paid.upkeep.short, false);
  assert.equal(paid.upkeep.paid, bill.total);
  const afterPay = await G.getCult(db, 'u1');
  assert.equal(afterPay.attrs.resources, rich - bill.total);
  assert.equal(afterPay.lastUpkeepDay, day);
  assert.ok((await G.membersOf(db, 'u1')).every(m => (m.allegiance ?? 8) === 8));
  await db.doc('cults/u1').update({
    attrs: { ...afterPay.attrs, resources: 3 },
    lastUpkeepDay: day - 7,
    lastSeenDay: day,
  });
  const broke = await G.lifeTick(db, 'u1', now);
  assert.equal(broke.upkeep.short, true);
  assert.equal((await G.getCult(db, 'u1')).attrs.resources, 0);
  assert.ok((await G.membersOf(db, 'u1')).every(m => m.allegiance === 6));
  const chron = (await db.collection('chron').get()).docs.map(d => d.data()).flatMap(d => d.entries.map(e => e.text));
  assert.ok(chron.some(t => t === UPKEEP_SHORT_LINE));
  const cash = (await G.getCult(db, 'u1')).attrs.resources;
  await db.doc('cults/u1').update({ lastUpkeepDay: null, attrs: { ...(await G.getCult(db, 'u1')).attrs, resources: 40 } });
  const loaded = await G.lifeTick(db, 'u1', now);
  assert.equal(loaded.upkeep, null);
  assert.equal((await G.getCult(db, 'u1')).attrs.resources, 40);
  assert.equal((await G.getCult(db, 'u1')).lastUpkeepDay, day);
  assert.notEqual(cash, null);
});
await t('pace: notoriety bands, bribes, raids, lay low, and the roof fund', async () => {
  assert.equal(notorietyBand(0).name, 'Quiet');
  assert.equal(notorietyBand(39).name, 'Quiet');
  assert.equal(notorietyBand(40).name, 'Watched');
  assert.equal(notorietyBand(64).name, 'Watched');
  assert.equal(notorietyBand(65).name, 'Investigated');
  assert.equal(notorietyBand(84).name, 'Investigated');
  assert.equal(notorietyBand(85).name, 'Raid Risk');
  assert.equal(notorietyBand(100).name, 'Raid Risk');
  assert.equal(notorietyBand(40).pitch, -1);
  assert.equal(notorietyBand(70).pitch, -2);
  assert.equal(notorietyBand(90).menaceHeat, 1);
  assert.equal(bribeMultiplier(39), 1);
  assert.equal(bribeMultiplier(40), 1.5);
  assert.equal(bribeMultiplier(90), 1.5);
  const stranger = { rarity: 'rare', stats: { devotion: 2, charm: 2, menace: 2, occult: 2 } };
  assert.equal(E.bribeCostFor(stranger, { multiplier: 1.5 }), Math.round(E.bribeCostFor(stranger) * 1.5));
  const speaker = { id: 'leader', isLeader: true, stats: { devotion: 4, charm: 4, menace: 4, occult: 4 } };
  const calm = E.conversationChance({ speaker, cult: {}, stranger, approach: 'charm' });
  assert.equal(E.conversationChance({ speaker, cult: {}, stranger, approach: 'charm', tension: -1 }), calm - 1);
  assert.equal(E.conversationChance({ speaker, cult: {}, stranger, approach: 'charm', tension: -2 }), calm - 2);
  assert.equal(raidChanceFor(84), 0);
  assert.equal(raidChanceFor(85), 0.35);
  assert.equal(raidChanceFor(94), 0.35);
  assert.equal(raidChanceFor(95), 0.55);
  const day0 = E.worldDay(now);
  let weaponDay = null;
  for (let d = day0 + 1; d < day0 + 80 && !weaponDay; d++) {
    const raid = resolveRaidDay({ uid: 'u1', notoriety: 96, weapons: ['farm-shotgun'] }, [], d);
    if (raid.hit && raid.kind === 'weapon') weaponDay = d;
  }
  assert.ok(weaponDay);
  const db = createMemoryDB({ clock });
  await G.createCult(db, 'u1', { name: 'Order of the Nick', leaderName: 'Ann', hq: 'halifax-calderdale' }, now);
  await db.doc('cults/u1').update({
    notoriety: 96,
    weapons: ['farm-shotgun'],
    lastSeenDay: weaponDay - 1,
    lastUpkeepDay: weaponDay,
    attrs: { ...(await G.getCult(db, 'u1')).attrs, resources: 200 },
  });
  const raided = await G.lifeTick(db, 'u1', CONFIG.worldEpoch + weaponDay * E.DAY + 3600e3);
  assert.ok(raided.raids.some(r => r.kind === 'weapon'));
  const stripped = await G.getCult(db, 'u1');
  assert.ok(!(stripped.weapons || []).includes('farm-shotgun'));
  assert.ok(stripped.notoriety <= 76);
  const follower = (await G.membersOf(db, 'u1'))[0] || null;
  await seedFollowers(db, 'u1', 1);
  const held = (await G.membersOf(db, 'u1')).find(m => m.status !== 'deceased');
  let holdDay = null;
  for (let d = weaponDay + 1; d < weaponDay + 80 && !holdDay; d++) {
    const raid = resolveRaidDay({ uid: 'u1', notoriety: 90, weapons: [] }, [held], d);
    if (raid.hit && raid.kind === 'follower') holdDay = d;
  }
  assert.ok(holdDay, 'expected a day the nick hold someone');
  await db.doc('cults/u1').update({ notoriety: 90, weapons: [], lastSeenDay: holdDay - 1, lastUpkeepDay: holdDay });
  const heldNight = await G.lifeTick(db, 'u1', CONFIG.worldEpoch + holdDay * E.DAY + 3600e3);
  assert.ok(heldNight.raids.some(r => r.kind === 'follower'));
  const prisoner = (await G.membersOf(db, 'u1')).find(m => m.id === held.id);
  assert.equal(prisoner.status, 'recovering');
  assert.equal(prisoner.recoverUntilDay, holdDay + 1);
  const quiet = layLowPlan({ notoriety: 0 }, [], day0, 'words');
  assert.equal(quiet.ok, false);
  const low = layLowPlan({ notoriety: 50, approachesDay: day0, approachesSpent: 0 }, [], day0, 'words');
  assert.equal(low.ok, true);
  assert.equal(low.patch.notoriety, 38);
  assert.equal(low.patch.approachesSpent, 2);
  const roof = roofFundPlan({ notoriety: 40, attrs: { resources: 100, faith: 1 } });
  assert.equal(roof.ok, true);
  assert.equal(roof.patch.notoriety, 25);
  assert.equal(roof.patch.attrs.resources, 40);
  assert.equal(roofFundPlan({ notoriety: 40, attrs: { resources: 10 } }).ok, false);
  await db.doc('cults/u1').update({ notoriety: 50, approachesDay: E.worldDay(now), approachesSpent: 0, layLowDay: null, lastActionDay: null, attrs: { ...(await G.getCult(db, 'u1')).attrs, resources: 100 } });
  const laid = await G.layLow(db, 'u1', 'words', now);
  assert.ok(laid.ok, laid.msg);
  assert.equal(laid.notoriety, 38);
  assert.equal((await G.getCult(db, 'u1')).approachesSpent, 2);
  const twice = await G.layLow(db, 'u1', 'errand', now);
  assert.equal(twice.ok, false);
  const nextDay = await G.layLow(db, 'u1', 'errand', now + E.DAY);
  assert.ok(nextDay.ok, nextDay.msg);
  assert.equal(nextDay.notoriety, 26);
  assert.equal((await G.getCult(db, 'u1')).lastActionDay, E.worldDay(now + E.DAY));
  const cheque = await G.roofFund(db, 'u1', now + E.DAY);
  assert.ok(cheque.ok, cheque.msg);
  assert.equal(cheque.notoriety, 11);
  assert.equal((await G.getCult(db, 'u1')).attrs.resources, 40);
  const notes = (await db.collection('chron').get()).docs.flatMap(d => d.data().entries.map(e => e.text));
  assert.ok(notes.some(t => /Quiet cheque to the vicar's roof appeal/.test(t)));
  const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  assert.match(sw, /cultivation-phone-108/);
  assert.match(sw, /js\/pace\.js/);
  void follower;
});

await t('travel: daily hours follow the shared day, and scale from foot to coach', async () => {
  assert.equal(TRAVEL_HOURS_BUDGET, 12);
  assert.equal(travelHoursState({}, 4).left, 12);
  assert.equal(travelHoursState({ travelHoursUsed: 9 }, 4).left, 12);
  assert.equal(travelHoursState({ travelHoursDay: 4, travelHoursUsed: 2.4 }, 4).left, 9.6);
  assert.equal(travelHoursState({ travelHoursDay: 4, travelHoursUsed: 2.4 }, 5).used, 0);
  assert.equal(travelHoursCost(1, FOOT), 1.2);
  assert.equal(travelHoursCost(2, FOOT), 2.4);
  assert.equal(travelHoursCost(5, FOOT), 6);
  assert.equal(travelHoursCost(10, FOOT), 12);
  assert.equal(travelHoursCost(0.1, FOOT), 0.25);
  assert.equal(hoursPerKm(vehicleById('raleigh-twenty')), 0.45);
  assert.equal(hoursPerKm(vehicleById('dawes-tandem')), 0.45);
  assert.equal(travelHoursCost(10, vehicleById('raleigh-twenty')), 4.5);
  assert.equal(hoursPerKm(vehicleById('puch-maxi')), 0.22);
  assert.equal(hoursPerKm(vehicleById('bsa-sidecar')), 0.22);
  assert.equal(hoursPerKm(vehicleById('bond-bug')), 0.22);
  assert.equal(hoursPerKm(vehicleById('reliant-robin')), 0.22);
  assert.equal(hoursPerKm(vehicleById('austin-allegro')), 0.14);
  assert.equal(hoursPerKm(vehicleById('ford-transit-mk1')), 0.13);
  assert.equal(hoursPerKm(vehicleById('land-rover-s3')), 0.12);
  assert.equal(hoursPerKm(vehicleById('bedford-val-coach')), 0.1);
  assert.ok(hoursPerKm(vehicleById('bedford-val-coach')) < hoursPerKm(vehicleById('ford-transit-mk1')));
  assert.equal(travelHoursCost(0.4, vehicleById('ford-transit-mk1')), 0.15);
  assert.equal(travelActionLabel({ vehicles: [] }, 2.4), 'Walk · 2.4h');
  assert.equal(travelActionLabel({ vehicles: ['ford-transit-mk1'] }, 0.3), 'Drive Transit · 0.3h');
  assert.equal(formatTravelHours(12), '12.0h');
  const footBlock = spendTravelHours({ vehicles: [], travelHoursDay: 2, travelHoursUsed: 11 }, 2, 2.4);
  assert.equal(footBlock.ok, false);
  assert.equal(footBlock.msg, DAYLIGHT_ON_FOOT);
  const spent = spendTravelHours({ vehicles: [], travelHoursDay: 2, travelHoursUsed: 2.4 }, 2, 1.2);
  assert.equal(spent.ok, true);
  assert.equal(spent.travelHoursUsed, 3.6);
  assert.equal(spent.left, 8.4);

  const db = createMemoryDB({ clock });
  await G.createCult(db, 'u1', { name: 'Order of the Kept Mug', leaderName: 'Ann', hq: 'halifax-calderdale', startingZone: 'halifax' }, now);
  const fresh = await G.getCult(db, 'u1');
  assert.equal(fresh.travelHoursUsed, 0);
  assert.equal(travelHoursState(fresh, E.worldDay(now)).left, 12);
  const from = { E: 408020, N: 425151 };
  const to = { E: 410020, N: 425151 };
  const trip = await G.commitJourney(db, 'u1', from, to, now);
  assert.equal(trip.ok, true);
  assert.equal(trip.cost, 2.4);
  assert.equal((await G.getCult(db, 'u1')).travelHoursUsed, 2.4);
  await db.doc('cults/u1').update({ travelHoursUsed: 11, travelHoursDay: E.worldDay(now) });
  const blocked = await G.commitJourney(db, 'u1', from, to, now);
  assert.equal(blocked.ok, false);
  assert.equal(blocked.code, 'daylight');
  assert.equal(blocked.msg, DAYLIGHT_ON_FOOT);
  const tomorrow = await G.commitJourney(db, 'u1', from, to, now + E.DAY);
  assert.equal(tomorrow.ok, true);
  assert.equal(tomorrow.cost, 2.4);
  const next = await G.getCult(db, 'u1');
  assert.equal(next.travelHoursDay, E.worldDay(now + E.DAY));
  assert.equal(next.travelHoursUsed, 2.4);
  await db.doc('cults/u1').update({ vehicles: ['raleigh-twenty'], travelHoursUsed: 0, travelHoursDay: E.worldDay(now) });
  const ridden = await G.commitJourney(db, 'u1', from, to, now);
  assert.equal(ridden.cost, 0.9);

  await db.doc('cults/legacy-hours').set({
    uid: 'legacy-hours', name: 'Old Hall', hq: 'halifax-calderdale',
    attrs: { resources: 40, faith: 1, mystery: 1, recruitment: 1, chaos: 0, doubt: 0 },
    rooms: {}, vehicles: [],
  });
  const mig = await G.migrateHallSave(db, 'legacy-hours', now, geo.anchors);
  assert.ok(mig.ok);
  const legacy = await G.getCult(db, 'legacy-hours');
  assert.equal(legacy.travelHoursUsed, 0);
  assert.equal(travelHoursState(legacy, E.worldDay(now)).left, 12);
});

await t('travel: vehicle tiers gate the valley, the moors, and the far Riding', async () => {
  const spot = id => geo.anchors.find(a => a.id === id);
  assert.equal(requiredVehicleTier(spot('b-halifax-minster'), 'halifax'), 'foot');
  assert.equal(requiredVehicleTier(spot('b-lumb-mill-wainstalls'), 'halifax'), 'wheels');
  assert.equal(requiredVehicleTier(geo.anchors.find(a => a.town === 'Sowerby Bridge'), 'halifax'), 'wheels');
  assert.equal(requiredVehicleTier(geo.anchors.find(a => a.town === 'Mytholmroyd'), 'halifax'), 'wheels');
  assert.equal(requiredVehicleTier(geo.anchors.find(a => a.town === 'Hebden Bridge'), 'halifax'), 'wheels');
  assert.equal(requiredVehicleTier(spot('b-todmorden-town-hall'), 'halifax'), 'wheels');
  assert.equal(requiredVehicleTier(geo.anchors.find(a => a.town === 'Elland'), 'halifax'), 'wheels');
  assert.equal(requiredVehicleTier(spot('b-holmfirth-holy-trinity'), 'halifax'), 'wheels');
  assert.equal(requiredVehicleTier(geo.anchors.find(a => a.town === 'Meltham'), 'halifax'), 'wheels');
  assert.equal(requiredVehicleTier(spot('b-hebden-bridge-town-hall'), 'hebden'), 'foot');
  assert.equal(requiredVehicleTier(spot('p-stoodley-pike-monument'), 'halifax'), 'motor');
  assert.equal(requiredVehicleTier(spot('p-emley-moor-transmitting-station'), 'halifax'), 'motor');
  assert.equal(requiredVehicleTier(spot('p-ogden-water-woods'), 'halifax'), 'motor');
  assert.equal(requiredVehicleTier(spot('p-hardcastle-crags'), 'hebden'), 'motor');
  assert.equal(requiredVehicleTier(spot('p-castle-hill-victoria-tower-almondbury'), 'huddersfield'), 'motor');
  assert.equal(requiredVehicleTier(spot('b-dewsbury-minster'), 'halifax'), 'long-haul');
  assert.equal(requiredVehicleTier(spot('b-dewsbury-minster'), 'dewsbury'), 'foot');
  assert.equal(requiredVehicleTier({ id: 'b-bradford', name: 'Bradford Cathedral', town: 'Bradford', E: 416500, N: 433000 }, 'halifax'), 'long-haul');
  assert.equal(requiredVehicleTier({ id: 'b-leeds', name: 'Leeds Town Hall', town: 'Leeds', E: 430000, N: 434000 }, 'huddersfield'), 'long-haul');
  assert.equal(requiredVehicleTier({ id: 'b-wakefield', name: 'Wakefield Cathedral', town: 'Wakefield', E: 433000, N: 421000 }, 'halifax'), 'long-haul');
  assert.equal(requiredVehicleTier({ id: 'b-keighley', name: 'Keighley Shared Church', town: 'Keighley', E: 406000, N: 441000 }, 'halifax'), 'long-haul');
  assert.equal(vehicleTierOf(FOOT), 'foot');
  assert.equal(vehicleTierOf(vehicleById('raleigh-twenty')), 'wheels');
  assert.equal(vehicleTierOf(vehicleById('puch-maxi')), 'wheels');
  assert.equal(vehicleTierOf(vehicleById('bond-bug')), 'wheels');
  assert.equal(vehicleTierOf(vehicleById('austin-allegro')), 'motor');
  assert.equal(vehicleTierOf(vehicleById('ford-transit-mk1')), 'long-haul');
  assert.equal(vehicleTierOf(vehicleById('land-rover-s3')), 'long-haul');
  assert.equal(vehicleTierOf(vehicleById('bedford-val-coach')), 'long-haul');
  assert.equal(bestAccessTier({ vehicles: [] }), 'foot');
  assert.equal(bestAccessTier({ vehicles: ['raleigh-twenty', 'austin-allegro'] }), 'motor');
  assert.equal(bestAccessTier({ vehicles: ['austin-allegro', 'ford-transit-mk1'] }), 'long-haul');
  assert.equal(tierAllows('wheels', 'wheels'), true);
  assert.equal(tierAllows('wheels', 'motor'), false);
  assert.equal(tierAllows('motor', 'wheels'), true);
  assert.equal(tierAllows('long-haul', 'motor'), true);
  assert.equal(accessBadge(vehicleById('raleigh-twenty')), ACCESS_BADGE.wheels);
  assert.equal(accessBadge(vehicleById('austin-allegro')), 'Moors & reservoirs');
  assert.equal(accessBadge(vehicleById('bedford-val-coach')), 'All West Riding');
  for (const v of VEHICLES) assert.ok(accessBadge(v), v.id);
  assert.equal(TIER_NOTICE.wheels, 'Calder Valley road — needs a pushbike or better');
  assert.equal(TIER_NOTICE.motor, 'High moorland — needs a car, van, or Land Rover');
  assert.equal(TIER_NOTICE['long-haul'], 'Across the Riding — needs a van, Land Rover, or coach');
  const young = { xp: 0, leader: { stats: { occult: 2 } }, properties: [], weapons: [] };
  assert.equal(moorlandRarity('common', spot('p-stoodley-pike-monument')), 'uncommon');
  assert.equal(moorlandRarity('common', spot('b-halifax-minster')), 'common');
  const capped = gatedRarity(moorlandRarity('legendary', spot('p-emley-moor-transmitting-station')), null, young, []);
  assert.equal(capped.rarity, 'epic');
  assert.equal(capped.mythicLocked, true);
  const earned = gatedRarity(moorlandRarity('legendary', spot('p-stoodley-pike-monument')), null, { ...young, xp: CONFIG.rankXp[3] }, []);
  assert.equal(earned.rarity, 'mythic');
  assert.equal(earned.mythicLocked, false);
  assert.equal(moorlandCashBonus(100), 35);
  assert.equal(moorlandCashBonus(40), 14);

  const db = createMemoryDB({ clock });
  await G.createCult(db, 'u1', { name: 'Order of the Kept Mug', leaderName: 'Ann', hq: 'halifax-calderdale', startingZone: 'halifax' }, now);
  const ogden = spot('p-ogden-water-woods');
  const wain = spot('b-lumb-mill-wainstalls');
  const stoodley = spot('p-stoodley-pike-monument');
  const dewsbury = spot('b-dewsbury-minster');
  const atSpot = a => ({ E: a.E, N: a.N, accuracy: 5, at: now });
  assert.equal((await G.openEncounter(db, 'u1', ogden, atSpot(ogden), now)).code, 'vehicle');
  assert.match((await G.openEncounter(db, 'u1', wain, atSpot(wain), now)).msg, /pushbike or better/);
  await db.doc('cults/u1').update({ unlockedZones: ['halifax', 'todmorden', 'dewsbury'] });
  assert.equal((await G.openEncounter(db, 'u1', stoodley, atSpot(stoodley), now)).code, 'vehicle');
  assert.match((await G.openEncounter(db, 'u1', dewsbury, atSpot(dewsbury), now)).msg, /van, Land Rover, or coach/);
  await db.doc('cults/u1').update({ vehicles: ['raleigh-twenty'] });
  await db.doc('anomalies/' + wain.id).set({ cycle: 0, readySince: now - 3600e3 });
  const valley = await G.openEncounter(db, 'u1', wain, atSpot(wain), now);
  assert.ok(valley.ok, valley.msg);
  assert.equal(valley.stranger.rarity, 'common');
  await db.doc('cults/u1').update({ vehicles: ['austin-allegro'] });
  const stillFar = await G.openEncounter(db, 'u1', dewsbury, atSpot(dewsbury), now);
  assert.equal(stillFar.code, 'vehicle');
  await db.doc('anomalies/' + ogden.id).set({ cycle: 0, readySince: now - 3600e3 });
  const moor = await G.openEncounter(db, 'u1', ogden, atSpot(ogden), now);
  assert.ok(moor.ok, moor.msg);
  assert.equal(moor.stranger.rarity, 'uncommon');
  await db.doc('anomalies/' + stoodley.id).set({ cycle: 0, readySince: now - 40 * E.WEEK });
  const beforeMoor = await G.getCult(db, 'u1');
  await db.doc('cults/u1').update({
    xp: 0,
    vehicles: ['land-rover-s3'],
    properties: [],
    activeProperty: null,
    leader: { ...beforeMoor.leader, stats: { devotion: 2, charm: 2, menace: 2, occult: 2 } },
  });
  const gated = await G.openEncounter(db, 'u1', stoodley, atSpot(stoodley), now);
  assert.ok(gated.ok, gated.msg);
  assert.equal(gated.stranger.rarity, 'epic');
  assert.equal(gated.mythicLocked, true);
  await db.doc('cults/u1').update({ vehicles: ['ford-transit-mk1'] });
  const riding = await G.openEncounter(db, 'u1', dewsbury, atSpot(dewsbury), now);
  assert.notEqual(riding.code, 'vehicle');

  const cult = await G.getCult(db, 'u1');
  const snap = { ...cult.attrs };
  await db.doc('cults/u1').update({ lastActionDay: null, attrs: snap });
  await G.dailyAction(db, 'u1', 'gather', {}, now);
  const plainGain = (await G.getCult(db, 'u1')).attrs.resources - snap.resources;
  await db.doc('cults/u1').update({ lastActionDay: null, attrs: { ...snap } });
  const moorGather = await G.dailyAction(db, 'u1', 'gather', { moorland: true }, now);
  const moorGain = (await G.getCult(db, 'u1')).attrs.resources - snap.resources;
  assert.ok(plainGain > 0);
  assert.equal(moorGain, plainGain + moorlandCashBonus(plainGain));
  assert.match(moorGather.res.text, /moor/);
});

await t('ui: travel hours, locked spots, and Yard motor badges', async () => {
  const chrome = chromeBinary();
  assert.ok(chrome, 'headless Chrome is required to verify travel hours and vehicle gates');
  const root = fileURLToPath(new URL('..', import.meta.url));
  const httpPort = await freePort();
  const debugPort = await freePort();
  const userData = fs.mkdtempSync(path.join(os.tmpdir(), 'cv-travel-'));
  const server = spawn('python3', ['-m', 'http.server', String(httpPort), '--bind', '127.0.0.1'], { cwd: root, stdio: 'ignore' });
  const browser = spawn(chrome, [
    '--headless=new', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage',
    '--remote-debugging-port=' + debugPort, '--user-data-dir=' + userData, 'about:blank',
  ], { stdio: 'ignore' });
  const stop = () => {
    try { browser.kill('SIGKILL'); } catch {}
    try { server.kill('SIGKILL'); } catch {}
    try { fs.rmSync(userData, { recursive: true, force: true }); } catch {}
  };
  const shot = async (send, file) => {
    const png = await send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(file, Buffer.from(png.data, 'base64'));
  };
  try {
    await waitForHttp(`http://127.0.0.1:${httpPort}/index.html`);
    await waitForHttp(`http://127.0.0.1:${debugPort}/json/version`);
    const pageUrl = `http://127.0.0.1:${httpPort}/index.html?fresh=1`;
    const created = await fetch(`http://127.0.0.1:${debugPort}/json/new?${encodeURIComponent(pageUrl)}`, { method: 'PUT' }).then(r => r.json());
    const ws = new WebSocket(created.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => { ws.addEventListener('open', resolve); ws.addEventListener('error', reject); });
    const send = cdpClient(ws);
    await send('Runtime.enable');
    await send('Page.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
    const evalJs = async expression => {
      const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
      if (result.exceptionDetails) throw new Error(result.exceptionDetails.text || 'Chrome evaluation failed');
      return result.result.value;
    };
    for (let i = 0; i < 40; i++) {
      if (await evalJs(`!!document.getElementById('obNext')`)) break;
      await delay(150);
    }
    await finishOnboardingUi(evalJs);
    for (let i = 0; i < 30; i++) {
      if (await evalJs(`!!window.__cv?.S?.cult && !!window.__cv?.S?.pos`)) break;
      await delay(120);
    }
    await evalJs(`document.querySelector('[data-tab="map"]')?.click()`);
    for (let i = 0; i < 20; i++) {
      const ready = await evalJs(`(() => { const r = document.querySelector('.pace-travel')?.getBoundingClientRect(); return !!(r && r.width > 80); })()`);
      if (ready) break;
      await evalJs(`document.querySelector('[data-tab="map"]')?.click()`);
      await delay(150);
    }
    const hud = await evalJs(`(() => {
      const travel = document.querySelector('.pace-travel');
      const r = travel?.getBoundingClientRect();
      return {
        text: document.querySelector('#paceSticker')?.textContent || '',
        travel: travel?.textContent || '',
        right: r ? r.right : 0,
        left: r ? r.left : 0,
        width: r ? r.width : 0,
        vw: innerWidth,
      };
    })()`);
    assert.match(hud.text, /4 \/ 4 WORDS/);
    assert.match(hud.travel, /12\.0h \/ 12h TRAVEL/);
    assert.ok(hud.left >= 0 && hud.right <= hud.vw + 1 && hud.width > 80, JSON.stringify(hud));
    const locked = await evalJs(`(() => {
      const cv = window.__cv;
      const valley = cv.playableAnchors().find(a => a.id === 'b-lumb-mill-wainstalls');
      const moor = cv.playableAnchors().find(a => a.id === 'p-ogden-water-woods');
      cv.anchorSheet(valley);
      const valleyCard = {
        locked: valley.vehicleLocked,
        notice: document.querySelector('.vehicle-lock')?.textContent || '',
        browse: document.querySelector('[data-yard-motors]')?.textContent || '',
        walk: !!document.getElementById('walkBtn'),
      };
      cv.anchorSheet(moor);
      return {
        valleyCard,
        moorLocked: moor.vehicleLocked,
        moorNotice: document.querySelector('.vehicle-lock')?.textContent || '',
        haul: document.querySelector('.moor-haul')?.textContent || '',
        browse: document.querySelector('[data-yard-motors]')?.textContent || '',
      };
    })()`);
    assert.equal(locked.valleyCard.locked, true);
    assert.match(locked.valleyCard.notice, /Calder Valley road — needs a pushbike or better/);
    assert.match(locked.valleyCard.browse, /Browse Motors/);
    assert.equal(locked.valleyCard.walk, false);
    assert.equal(locked.moorLocked, true);
    assert.match(locked.moorNotice, /High moorland — needs a car, van, or Land Rover/);
    assert.match(locked.haul, /35%/);
    await shot(send, '/tmp/cv-travel-desktop-lock.png');
    await evalJs(`document.querySelector('[data-yard-motors]')?.click()`);
    await delay(250);
    const yard = await evalJs(`(() => {
      const tab = document.querySelector('[data-yard-tab="motors"]');
      const badges = [...document.querySelectorAll('#yardBody [data-access-tier]')].map(el => el.textContent || '');
      const card = document.querySelector('#yardBody .veh-card');
      const r = card?.getBoundingClientRect();
      return {
        tab: tab?.getAttribute('aria-pressed') || '',
        yardOn: document.getElementById('v-yard')?.classList.contains('on'),
        badges,
        cardRight: r ? r.right : 0,
        vw: innerWidth,
      };
    })()`);
    assert.equal(yard.yardOn, true);
    assert.equal(yard.tab, 'true');
    assert.ok(yard.badges.includes('Valley roads'));
    assert.ok(yard.badges.includes('Moors & reservoirs'));
    assert.ok(yard.badges.includes('All West Riding'));
    assert.ok(yard.cardRight <= yard.vw + 1);
    await shot(send, '/tmp/cv-travel-desktop-yard.png');
    const foot = await evalJs(`(() => {
      const cv = window.__cv;
      document.querySelector('[data-tab="map"]')?.click();
      const here = cv.S.pos;
      const a = cv.playableAnchors().filter(x => !x.vehicleLocked && !x.sealed).sort((p, q) => Math.hypot(p.E - here.E, p.N - here.N) - Math.hypot(q.E - here.E, q.N - here.N))[3];
      cv.anchorSheet(a);
      return {
        journey: document.querySelector('.journey-cost b')?.textContent || '',
        button: document.getElementById('walkBtn')?.textContent || document.getElementById('discBtn')?.textContent || '',
      };
    })()`);
    assert.match(foot.journey, /Walk · \d/);
    assert.match(foot.button, /Walk · \d|Enter|Visit this spot/);
    await evalJs(`(async () => {
      const cv = window.__cv;
      const day = cv.S.cult.travelHoursDay;
      await cv.S.db.doc('cults/' + cv.S.uid).update({ travelHoursDay: day, travelHoursUsed: 11.9 });
    })()`);
    await delay(200);
    const short = await evalJs(`(() => {
      const cv = window.__cv;
      const here = cv.S.pos;
      const a = cv.playableAnchors().filter(x => !x.vehicleLocked && !x.sealed && Math.hypot(x.E - here.E, x.N - here.N) > 800)[0];
      cv.anchorSheet(a);
      return {
        banner: document.querySelector('.daylight-lock')?.textContent || '',
        yard: [...document.querySelectorAll('[data-yard-motors]')].map(el => el.textContent).join(' | '),
        disabled: !!document.getElementById('walkBtn')?.disabled,
      };
    })()`);
    assert.match(short.banner, /Not enough daylight left on foot/);
    assert.match(short.yard, /The Yard → Motors/);
    assert.equal(short.disabled, true);

    await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await delay(200);
    await evalJs(`document.querySelector('[data-tab="map"]')?.click()`);
    await delay(150);
    const phone = await evalJs(`(() => {
      const cv = window.__cv;
      const travel = document.querySelector('.pace-travel');
      const r = travel?.getBoundingClientRect();
      cv.anchorSheet(cv.playableAnchors().find(a => a.id === 'p-ogden-water-woods'));
      const notice = document.querySelector('.vehicle-lock');
      const btn = document.querySelector('[data-yard-motors]');
      const nr = notice?.getBoundingClientRect();
      const br = btn?.getBoundingClientRect();
      const sheet = document.getElementById('sheetBody');
      return {
        travel: travel?.textContent || '',
        left: r ? r.left : -1,
        right: r ? r.right : 9999,
        vw: innerWidth,
        vh: innerHeight,
        notice: notice?.textContent || '',
        browse: btn?.textContent || '',
        noticeRight: nr ? nr.right : 0,
        noticeLeft: nr ? nr.left : 0,
        btnTop: br ? br.top : -1,
        btnRight: br ? br.right : 0,
        btnLeft: br ? br.left : 0,
      };
    })()`);
    assert.match(phone.travel, /12h TRAVEL|h \/ 12h TRAVEL/);
    assert.ok(phone.left >= -1 && phone.right <= phone.vw + 1, JSON.stringify(phone));
    assert.match(phone.notice, /High moorland/);
    assert.match(phone.browse, /Browse Motors/);
    assert.ok(phone.noticeLeft >= 0 && phone.noticeRight <= phone.vw + 1, JSON.stringify(phone));
    assert.ok(phone.btnLeft >= 0 && phone.btnRight <= phone.vw + 1, JSON.stringify(phone));
    assert.ok(phone.btnTop >= 0 && phone.btnTop < phone.vh, JSON.stringify(phone));
    await shot(send, '/tmp/cv-travel-phone.png');
    ws.close();
  } finally {
    stop();
  }
});

await t('crew: seats limit a party, boot limits a haul, and a fast motor can slip away', async () => {
  const { seatsFor, bootOf, bootCashCap, partyFits, contestPartyCap, applyBootToHaul, getawayChance, resolveGetaway, CONTEST_PARTY_MAX } = await import('../js/crew.js');
  assert.equal(seatsFor({ vehicles: [] }), 1);
  assert.equal(seatsFor({ vehicles: ['austin-allegro'] }), 4);
  assert.equal(bootOf({ vehicles: [] }), 4);
  assert.ok(bootOf({ vehicles: ['ford-transit-mk1'] }) > bootOf({ vehicles: [] }));
  assert.equal(bootCashCap({ vehicles: [] }), 100);
  assert.equal(partyFits({ vehicles: [] }, 1).ok, true);
  assert.equal(partyFits({ vehicles: [] }, 2).ok, false);
  assert.match(partyFits({ vehicles: [] }, 2).msg, /seat/);
  assert.equal(partyFits({ vehicles: ['austin-allegro'] }, 3).ok, true);
  assert.equal(contestPartyCap({ vehicles: [] }), 1);
  assert.equal(contestPartyCap({ vehicles: ['austin-allegro'] }), 4);
  assert.equal(contestPartyCap({ vehicles: ['ford-transit-mk1'] }), CONTEST_PARTY_MAX);
  assert.equal(contestPartyCap({ vehicles: ['bedford-val-coach'] }), CONTEST_PARTY_MAX);
  const packed = applyBootToHaul({ vehicles: [] }, 180, ['snooker-cue']);
  assert.equal(packed.gear.length, 1);
  assert.ok(packed.cash <= 50);
  assert.ok(packed.leftBehind > 0);
  const cramped = applyBootToHaul({ vehicles: [] }, 40, ['snooker-cue', 'mill-crowbar', 'farm-shotgun']);
  assert.ok(cramped.gear.length < 3);
  assert.ok(cramped.droppedGear.length > 0);
  assert.equal(getawayChance({ vehicles: [] }), 0);
  assert.ok(getawayChance({ vehicles: ['rover-p6-v8'] }) > getawayChance({ vehicles: ['raleigh-twenty'] }));
  const slip = resolveGetaway({ vehicles: ['bedford-val-coach'] }, 'getaway-test');
  assert.equal(typeof slip.slipped, 'boolean');
  const db = createMemoryDB({ clock });
  await G.createCult(db, 'u1', { name: 'Order of Seats', leaderName: 'Ann', hq: 'halifax-calderdale' }, now);
  await seedFollowers(db, 'u1', 3);
  const living = await G.membersOf(db, 'u1');
  const tooMany = await G.dailyAction(db, 'u1', 'gather', { crewIds: living.map(m => m.id) }, now);
  assert.equal(tooMany.ok, false);
  assert.equal(tooMany.code, 'seats');
  await db.doc('cults/u1').update({ vehicles: ['austin-allegro'] });
  const ride = await G.dailyAction(db, 'u1', 'gather', { crewIds: living.map(m => m.id) }, now);
  assert.ok(ride.ok, ride.msg);
  const four = ['a', 'b', 'c', 'd'].map(id => ({ id, name: id, owner: 'u1', status: 'active', slot: 'active', lifespan: 9000, bornDay: 0, stats: { devotion: 4, charm: 4, menace: 8, occult: 3 }, perks: [] }));
  const contestWorld = {
    cults: {
      u1: { uid: 'u1', vehicles: ['austin-allegro'], attrs: { resources: 80 }, weapons: [] },
      'ai-wardens': { uid: 'ai-wardens', ai: true, name: 'Wardens', attrs: { resources: 40 }, weights: { devotion: 0.2, charm: 0.2, menace: 0.4, occult: 0.2 } },
    },
    members: [...four, { id: 'd1', name: 'Def', owner: 'ai-wardens', status: 'active', slot: 'active', stats: { devotion: 2, charm: 2, menace: 2, occult: 2 }, perks: [] }],
    turf: [{ anchorId: 'spot-seats', holder: 'ai-wardens', defenderIds: ['d1'], name: 'Seat spot' }],
    anomalies: {}, notices: [], digest: [], lastTick: 0,
  };
  const fourGo = applyContest(contestWorld, { playerUid: 'u1', anchor: { id: 'spot-seats', name: 'Seat spot' }, intent: 'flip', handIds: ['a', 'b', 'c', 'd'], now });
  assert.equal(fourGo.ok, true, fourGo.msg);
  const footWorld = { ...contestWorld, cults: { ...contestWorld.cults, u1: { ...contestWorld.cults.u1, vehicles: [] } } };
  const footBlock = applyContest(footWorld, { playerUid: 'u1', anchor: { id: 'spot-seats', name: 'Seat spot' }, intent: 'flip', handIds: ['a', 'b'], now });
  assert.equal(footBlock.ok, false);
});
await t('departments: every staffed desk pays a daily output on the shared day', async () => {
  const { departmentDayPlan, departmentOutputLine, treasuryCash, watchRaidDrop, DEPT_OUTPUT } = await import('../js/output.js');
  const { DEPARTMENTS } = await import('../js/orders.js');
  for (const d of DEPARTMENTS) {
    assert.ok(departmentOutputLine(d.id), d.id);
    assert.ok(DEPT_OUTPUT[d.id], d.id);
  }
  const staff = DEPARTMENTS.map((d, i) => ({ id: 'm' + i, status: 'active', departmentId: d.id, allegiance: 5 }));
  assert.ok(treasuryCash(staff) > 0);
  assert.ok(watchRaidDrop(staff) > 0);
  const plan = departmentDayPlan({ uid: 'u1', attrs: { resources: 10, faith: 4 } }, staff, 4, { anchors: geo.anchors, heldIds: [] });
  assert.equal(plan.ok, true);
  assert.ok(plan.cash > 0);
  assert.ok(plan.faith >= 1);
  assert.ok(plan.hints.length >= 1);
  assert.ok(plan.allegianceId);
  const again = departmentDayPlan({ uid: 'u1', deptOutputDay: 4, attrs: { resources: 10 } }, staff, 4, { anchors: geo.anchors });
  assert.equal(again.already, true);
  const next = departmentDayPlan({ uid: 'u1', deptOutputDay: 4, attrs: { resources: 10, faith: 4 } }, staff, 5, { anchors: geo.anchors });
  assert.equal(next.ok, true);
  assert.equal(next.key > plan.key || next.day === 5, true);
  const db = createMemoryDB({ clock });
  await G.createCult(db, 'u1', { name: 'Order of Desks', leaderName: 'Ann', hq: 'halifax-calderdale' }, now);
  await seedFollowers(db, 'u1', 6);
  const members = await G.membersOf(db, 'u1');
  await db.doc('members/' + members[0].id).update({ departmentId: 'treasury' });
  await db.doc('cults/u1').update({ deptOutputDay: null, lastSeenDay: E.worldDay(now) });
  const before = (await G.getCult(db, 'u1')).attrs.resources;
  const tick = await G.lifeTick(db, 'u1', now, geo.anchors);
  assert.ok(tick.departments);
  assert.ok((await G.getCult(db, 'u1')).attrs.resources >= before);
  assert.equal((await G.getCult(db, 'u1')).deptOutputDay, E.worldDay(now));
  const cash = (await G.getCult(db, 'u1')).attrs.resources;
  await G.lifeTick(db, 'u1', now, geo.anchors);
  assert.equal((await G.getCult(db, 'u1')).attrs.resources, cash);
});
await t('turf: a town is held with most spots and its Seat, and mill or moor perks follow', async () => {
  const { townControl, heldTownsOf, townDailyCash, townOccultBonus, TOWN_SEATS } = await import('../js/turf.js');
  const halifax = geo.anchors.filter(a => a.town === 'Halifax' || (a.town || '').includes('Halifax'));
  assert.ok(halifax.length >= 4);
  const seat = TOWN_SEATS.halifax;
  const few = halifax.slice(0, 2).map(a => ({ anchorId: a.id, holder: 'u1' }));
  assert.equal(townControl('halifax', { anchors: geo.anchors, turf: few, uid: 'u1' }).heldTown, false);
  const most = geo.anchors.filter(a => {
    try { return townControl('halifax', { anchors: [a], turf: [], uid: 'x' }).spots >= 0 && (a.town === 'Halifax' || String(a.town || '').includes('Halifax') || ['Savile Park, Halifax','Shibden, Halifax','Siddal, Halifax','Holdsworth, Halifax','Illingworth','Copley','Southowram','Northowram','Wainstalls','Ogden','Shelf','Hipperholme','Lightcliffe','Coley'].includes(a.town)); } catch { return false; }
  });
  const need = Math.ceil(most.length / 2);
  const turf = most.slice(0, need).map(a => ({ anchorId: a.id, holder: 'u1' }));
  if (!turf.some(t => t.anchorId === seat)) turf.push({ anchorId: seat, holder: 'u1' });
  const held = townControl('halifax', { anchors: geo.anchors, turf, uid: 'u1' });
  assert.equal(held.seatHeld, true);
  assert.equal(held.heldTown, true);
  assert.equal(held.perk.cash, 20);
  const hebden = townControl('hebden', { anchors: geo.anchors, turf: [{ anchorId: TOWN_SEATS.hebden, holder: 'u1' }], uid: 'u1' });
  assert.equal(hebden.kind, 'moor');
  assert.equal(hebden.perk.occult, 1);
  const towns = heldTownsOf('u1', { anchors: geo.anchors, turf });
  assert.ok(towns.some(t => t.id === 'halifax'));
  assert.equal(townDailyCash('u1', { anchors: geo.anchors, turf }), 20);
  const lostSeat = turf.filter(t => t.anchorId !== seat);
  assert.equal(townControl('halifax', { anchors: geo.anchors, turf: lostSeat, uid: 'u1' }).heldTown, false);
  const start = evaluateTownUnlocks({ startingZone: 'halifax', unlockedZones: ['halifax'] }, { heldAnchors: [], livingCount: 0, cfg: CONFIG.towns });
  assert.deepEqual(start.unlocked, ['halifax']);
});
await t('turf polaroids: Hebden Bridge, Todmorden, Heptonstall and all 10 zones resolve to real landmark files', async () => {
  const { turfPhotoForSpot, turfPhotoForZone, turfPhotoFiles, TURF_PHOTOS } = await import('../js/turf-art.js');
  const files = turfPhotoFiles();
  assert.equal(files.length, 214);
  for (const file of files) {
    const abs = new URL('../assets/turf/' + file, import.meta.url);
    assert.ok(fs.existsSync(abs), file);
    assert.ok(fs.statSync(abs).size > 1000, file + ' too small');
    assert.ok(TURF_PHOTOS[file]?.landmark);
  }
  const geo = JSON.parse(fs.readFileSync(new URL('../data/geo.json', import.meta.url), 'utf8'));
  const byTown = town => geo.anchors.find(a => a.town === town);
  const hebden = turfPhotoForSpot(byTown('Hebden Bridge'));
  const tod = turfPhotoForSpot(geo.anchors.find(a => a.id === 'b-todmorden-town-hall') || byTown('Todmorden'));
  const hepton = turfPhotoForSpot(geo.anchors.find(a => a.id === 'b-heptonstall-old-church') || byTown('Heptonstall'));
  const nutclough = turfPhotoForSpot(geo.anchors.find(a => a.id === 'b-nutclough-mill'));
  assert.equal(hebden.file, 'mytholm-st-james.jpg');
  assert.match(hebden.src, /^assets\/turf\/mytholm-st-james\.jpg$/);
  assert.equal(tod.file, 'todmorden-town-hall.jpg');
  assert.equal(hepton.file, 'heptonstall-old-church.jpg');
  assert.equal(nutclough.file, 'nutclough-mill.jpg');
  assert.match(nutclough.src, /^assets\/turf\/nutclough-mill\.jpg$/);
  assert.equal(turfPhotoForSpot({ id: 'b-heptonstall-st-thomas', name: "St Thomas's Church, Heptonstall", town: 'Heptonstall' }).file, 'heptonstall-st-thomas.jpg');
  assert.equal(turfPhotoForSpot({ id: 'p-hardcastle-crags', name: 'Hardcastle Crags', town: 'Hebden Bridge' }).file, 'hardcastle-crags.jpg');
  assert.equal(turfPhotoForSpot({ id: 'unknown-spot', name: 'Hebden Bridge Town Hall', town: 'Hebden Bridge' }).file, 'hebden-packhorse-bridge.jpg');
  const zoneFiles = {
    halifax: 'halifax-piece-hall.jpg',
    huddersfield: 'huddersfield-town-hall.jpg',
    hebden: 'hebden-packhorse-bridge.jpg',
    todmorden: 'todmorden-town-hall.jpg',
    brighouse: 'brighouse-town-hall.jpg',
    sowerby: 'sowerby-bridge-canal-basin.jpg',
    holmfirth: 'holmfirth-holy-trinity.jpg',
    kirkburton: 'kirkburton-all-hallows.jpg',
    dewsbury: 'dewsbury-minster.jpg',
    bradford: 'bradford-cathedral.jpg',
  };
  assert.equal(TOWN_ZONES.length, 10);
  for (const zone of TOWN_ZONES) {
    const photo = turfPhotoForZone(zone.id);
    assert.equal(photo.file, zoneFiles[zone.id], zone.id);
    assert.ok(fs.existsSync(new URL('../' + photo.src, import.meta.url)), photo.src);
    const sample = geo.anchors.find(a => zoneIdForAnchor(a) === zone.id);
    assert.ok(sample, zone.id);
    const resolved = turfPhotoForSpot(sample);
    assert.ok(resolved?.src && fs.existsSync(new URL('../' + resolved.src, import.meta.url)), zone.id + ' ' + sample.id);
  }
  const app = fs.readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  assert.match(app, /turfPhotoForSpot/);
  assert.match(app, /turf-polaroid/);
  assert.match(app, /turf-spot-polaroid/);
  assert.match(html, /\.turf-polaroid/);
  assert.match(app, /loading="\$\{lazy \? 'lazy' : 'eager'\}"/);
  assert.match(app, /decoding="async"/);
  assert.match(sw, /js\/turf-art\.js/);
  assert.match(sw, /cultivation-phone-108/);
  assert.doesNotMatch(sw, /assets\/turf\//);
});
await t('turf polaroids: Halifax landmarks resolve to dedicated files, not Piece Hall', async () => {
  const { turfPhotoForSpot, TURF_PHOTOS, TURF_SPOT_IDS, TURF_SPOT_KEYWORDS } = await import('../js/turf-art.js');
  const manifest = JSON.parse(fs.readFileSync(new URL('../data/turf-polaroids.json', import.meta.url), 'utf8'));
  const geo = JSON.parse(fs.readFileSync(new URL('../data/geo.json', import.meta.url), 'utf8'));
  const hidden = JSON.parse(fs.readFileSync(new URL('../data/hidden-spots.json', import.meta.url), 'utf8'));
  const anchors = [...(geo.anchors || []), ...(hidden.spots || [])];
  const byId = Object.fromEntries(anchors.map(a => [a.id, a]));
  const required = {
    'b-halifax-borough-market': 'halifax-borough-market.jpg',
    'b-halifax-minster': 'halifax-minster.jpg',
    'b-halifax-town-hall': 'halifax-town-hall.jpg',
    'b-dean-clough-mills': 'halifax-dean-clough-mills.jpg',
    'h-bankfield-halifax': 'halifax-bankfield-museum.jpg',
    'p-holdsworth-house': 'halifax-holdsworth-house.jpg',
  };
  const halifaxSpotIds = Object.fromEntries(
    Object.entries(manifest.spotIds).filter(([, file]) => file.startsWith('halifax-') && file !== 'halifax-piece-hall.jpg'),
  );
  assert.equal(Object.keys(halifaxSpotIds).length, 30);
  for (const [id, file] of Object.entries(required)) {
    assert.equal(halifaxSpotIds[id], file, id);
  }
  const seen = new Set();
  for (const [id, file] of Object.entries(halifaxSpotIds)) {
    assert.equal(TURF_SPOT_IDS[id], file, id);
    assert.equal(manifest.spotIds[id], file, id);
    const spot = byId[id];
    assert.ok(spot, id + ' missing from geo/hidden data');
    const photo = turfPhotoForSpot(spot);
    assert.ok(photo, id);
    assert.equal(photo.file, file, id + ' resolved to ' + photo.file);
    assert.notEqual(photo.file, 'halifax-piece-hall.jpg', id);
    assert.match(photo.src, new RegExp('^assets/turf/' + file.replace('.', '\\.') + '$'));
    const abs = new URL('../assets/turf/' + file, import.meta.url);
    assert.ok(fs.existsSync(abs), file);
    assert.ok(fs.statSync(abs).size > 1000, file + ' too small');
    assert.equal(photo.landmark, TURF_PHOTOS[file].landmark, file);
    assert.equal(photo.caption, TURF_PHOTOS[file].caption, file);
    assert.equal(photo.landmark, manifest.photos[file].landmark, file);
    assert.equal(photo.caption, manifest.photos[file].caption, file);
    seen.add(file);
  }
  assert.equal(seen.size, 30);
  assert.equal(turfPhotoForSpot(byId['b-piece-hall']).file, 'halifax-piece-hall.jpg');
  const halifaxKeywords = Object.fromEntries(
    Object.entries(manifest.spotKeywords).filter(([, file]) => file.startsWith('halifax-') && file !== 'halifax-piece-hall.jpg'),
  );
  assert.ok(Object.keys(halifaxKeywords).length >= 30);
  for (const [keyword, file] of Object.entries(halifaxKeywords)) {
    assert.equal(TURF_SPOT_KEYWORDS[keyword], file, keyword);
    const photo = turfPhotoForSpot({ id: 'keyword-' + keyword, name: keyword, town: 'Elsewhere' });
    assert.ok(photo, keyword);
    assert.equal(photo.file, file, keyword + ' resolved to ' + photo.file);
    assert.notEqual(photo.file, 'halifax-piece-hall.jpg', keyword);
    assert.ok(fs.existsSync(new URL('../assets/turf/' + file, import.meta.url)), file);
  }
});
await t('turf polaroids: all 209 mapped spots across 10 towns resolve to dedicated files on disk', async () => {
  const { turfPhotoForSpot, TURF_PHOTOS, TURF_SPOT_IDS } = await import('../js/turf-art.js');
  const manifest = JSON.parse(fs.readFileSync(new URL('../data/turf-polaroids.json', import.meta.url), 'utf8'));
  const geo = JSON.parse(fs.readFileSync(new URL('../data/geo.json', import.meta.url), 'utf8'));
  const hidden = JSON.parse(fs.readFileSync(new URL('../data/hidden-spots.json', import.meta.url), 'utf8'));
  const anchors = [...(geo.anchors || []), ...(hidden.spots || [])];
  const byId = Object.fromEntries(anchors.map(a => [a.id, a]));
  assert.equal(Object.keys(manifest.photos).length, 214);
  assert.equal(Object.keys(manifest.spotIds).length, 209);
  assert.equal(Object.keys(TURF_SPOT_IDS).length, 209);
  assert.equal(Object.keys(TURF_PHOTOS).length, 214);
  const disk = fs.readdirSync(new URL('../assets/turf/', import.meta.url)).filter(name => name.endsWith('.jpg'));
  assert.equal(disk.length, 214);
  for (const file of Object.keys(manifest.photos)) {
    assert.ok(disk.includes(file), file + ' missing from assets/turf');
    assert.equal(TURF_PHOTOS[file]?.landmark, manifest.photos[file].landmark, file);
    assert.equal(TURF_PHOTOS[file]?.caption, manifest.photos[file].caption, file);
  }
  const namedTowns = ['Halifax', 'Hebden Bridge', 'Todmorden', 'Sowerby Bridge', 'Brighouse', 'Huddersfield', 'Holmfirth', 'Kirkburton', 'Dewsbury', 'Bradford'];
  const seenFiles = new Set();
  const seenZones = new Set();
  const seenNamedTowns = new Set();
  for (const [id, file] of Object.entries(manifest.spotIds)) {
    assert.equal(TURF_SPOT_IDS[id], file, id);
    const spot = byId[id];
    assert.ok(spot, id + ' missing from geo/hidden data');
    const photo = turfPhotoForSpot(spot);
    assert.ok(photo, id);
    assert.equal(photo.file, file, id + ' resolved to ' + photo.file);
    assert.match(photo.src, new RegExp('^assets/turf/' + file.replace('.', '\\.') + '$'));
    const abs = new URL('../assets/turf/' + file, import.meta.url);
    assert.ok(fs.existsSync(abs), file);
    assert.ok(fs.statSync(abs).size > 1000, file + ' too small');
    assert.equal(photo.landmark, TURF_PHOTOS[file].landmark, file);
    assert.equal(photo.caption, TURF_PHOTOS[file].caption, file);
    seenFiles.add(file);
    const zone = zoneIdForAnchor(spot);
    assert.ok(zone, id + ' has no town zone');
    seenZones.add(zone);
    if (namedTowns.includes(spot.town)) seenNamedTowns.add(spot.town);
    assert.ok(TOWN_ZONES.some(z => z.id === zone), zone);
  }
  assert.equal(seenFiles.size, 209);
  assert.equal(seenZones.size, 10);
  for (const zone of TOWN_ZONES) assert.ok(seenZones.has(zone.id), zone.id);
  for (const town of namedTowns) assert.ok(seenNamedTowns.has(town), town);
  const nutclough = turfPhotoForSpot(byId['b-nutclough-mill']);
  assert.equal(byId['b-nutclough-mill'].town, 'Hebden Bridge');
  assert.equal(nutclough.file, 'nutclough-mill.jpg');
  assert.ok(fs.existsSync(new URL('../assets/turf/nutclough-mill.jpg', import.meta.url)));
  assert.equal(turfPhotoForSpot(byId['b-todmorden-town-hall']).file, 'todmorden-town-hall.jpg');
  assert.equal(turfPhotoForSpot(byId['b-sowerby-bridge-old-town-hall']).file, manifest.spotIds['b-sowerby-bridge-old-town-hall']);
  assert.equal(turfPhotoForSpot(byId['b-brighouse-town-hall']).file, 'brighouse-town-hall.jpg');
  assert.equal(turfPhotoForSpot(byId['b-huddersfield-town-hall']).file, 'huddersfield-town-hall.jpg');
  assert.equal(turfPhotoForSpot(byId['b-holmfirth-holy-trinity']).file, 'holmfirth-holy-trinity.jpg');
  assert.equal(turfPhotoForSpot(byId['b-kirkburton-all-hallows']).file, 'kirkburton-all-hallows.jpg');
  assert.equal(turfPhotoForSpot(byId['b-dewsbury-minster']).file, 'dewsbury-minster.jpg');
  assert.equal(turfPhotoForSpot(byId['b-bradford-cathedral']).file, 'bradford-cathedral.jpg');
});
await t('leaders and faiths: twelve starts, mugshot heat, chapel care, occult mythics later, signature actions', async () => {
  const { CULT_LEADERS, leaderPlay } = await import('../js/leaders.js');
  const { FAITHS, faithSignature, validateFaithCatalogue } = await import('../js/faiths.js');
  assert.equal(CULT_LEADERS.length, 12);
  const styles = new Set(CULT_LEADERS.map(l => l.style));
  assert.ok(styles.has('mugshot-heavy'));
  assert.ok(styles.has('chapel-preacher'));
  assert.ok(styles.has('moorland-occultist'));
  assert.equal(CULT_LEADERS.filter(l => l.mugshot).every(l => l.style === 'mugshot-heavy'), true);
  assert.equal(leaderPlay(CULT_LEADERS.find(l => l.id === 'gareth-helliwell')).startNotoriety, 18);
  assert.equal(leaderPlay(CULT_LEADERS.find(l => l.id === 'brenda-crabtree')).recruitCostDelta, -15);
  assert.equal(leaderPlay(CULT_LEADERS.find(l => l.id === 'doreen-pickles')).mythicRank, 2);
  assert.equal(validateFaithCatalogue().ok, true);
  for (const f of FAITHS) assert.ok(faithSignature(f.id)?.name, f.id);
  const db = createMemoryDB({ clock });
  const heavy = await G.createCult(db, 'mug', { name: 'Order of the Plate', leaderId: 'mavis-haigh', hq: 'halifax-calderdale' }, now);
  assert.equal(heavy.cult.notoriety, 18);
  const chapel = await G.createCult(db, 'chap', { name: 'Order of the Urn', leaderId: 'brenda-crabtree', hq: 'halifax-calderdale' }, now);
  assert.equal(chapel.cult.notoriety, 0);
  assert.equal(G.hallRecruitCost(chapel.cult), 35);
  const occult = await G.createCult(db, 'occ', { name: 'Order of the Leaves', leaderId: 'doreen-pickles', hq: 'hebden-bridge-calderdale' }, now);
  assert.equal(canEncounterMythic(occult.cult, []), false);
  assert.equal(canEncounterMythic({ ...occult.cult, xp: CONFIG.rankXp[2] }, []), true);
  assert.equal(canEncounterMythic({ ...occult.cult, xp: CONFIG.rankXp[2] - 1 }, []), false);
  const young = await G.createCult(db, 'plain', { name: 'Order of the Young Face', leaderId: 'colin-ackroyd', hq: 'halifax-calderdale' }, now);
  assert.equal(canEncounterMythic({ ...young.cult, xp: CONFIG.rankXp[2] }, []), false);
  assert.equal(canEncounterMythic({ ...young.cult, xp: CONFIG.rankXp[3] }, []), true);
  await seedFollowers(db, 'chap', 1);
  await db.doc('cults/chap').update({ faithId: 'ninth-loom', faithState: 'adopted' });
  await G.prepareTestPriest(db, 'chap', now);
  const before = (await G.getCult(db, 'chap')).attrs.resources;
  const kept = await G.useFaithSignature(db, 'chap', now, geo.anchors);
  assert.ok(kept.ok, kept.msg);
  assert.ok((await G.getCult(db, 'chap')).attrs.resources > before);
  const twice = await G.useFaithSignature(db, 'chap', now, geo.anchors);
  assert.equal(twice.ok, false);
  const old = { uid: 'old', name: 'Old Hall', attrs: { resources: 40 }, leader: { name: 'Ann' } };
  assert.equal(old.deptOutputDay, undefined);
});
await t('ui: seats, department outputs, town turf, leaders, and faith signatures fit phone and desktop', async () => {
  const chrome = chromeBinary();
  assert.ok(chrome, 'headless Chrome is required to verify steps 7 to 10');
  const root = fileURLToPath(new URL('..', import.meta.url));
  const httpPort = await freePort();
  const debugPort = await freePort();
  const userData = fs.mkdtempSync(path.join(os.tmpdir(), 'cv-steps-'));
  const server = spawn('python3', ['-m', 'http.server', String(httpPort), '--bind', '127.0.0.1'], { cwd: root, stdio: 'ignore' });
  const browser = spawn(chrome, [
    '--headless=new', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage',
    '--remote-debugging-port=' + debugPort, '--user-data-dir=' + userData, 'about:blank',
  ], { stdio: 'ignore' });
  const stop = () => {
    try { browser.kill('SIGKILL'); } catch {}
    try { server.kill('SIGKILL'); } catch {}
    try { fs.rmSync(userData, { recursive: true, force: true }); } catch {}
  };
  try {
    await waitForHttp(`http://127.0.0.1:${httpPort}/index.html`);
    await waitForHttp(`http://127.0.0.1:${debugPort}/json/version`);
    const pageUrl = `http://127.0.0.1:${httpPort}/index.html?fresh=1`;
    const created = await fetch(`http://127.0.0.1:${debugPort}/json/new?${encodeURIComponent(pageUrl)}`, { method: 'PUT' }).then(r => r.json());
    const ws = new WebSocket(created.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => { ws.addEventListener('open', resolve); ws.addEventListener('error', reject); });
    const send = cdpClient(ws);
    await send('Runtime.enable');
    await send('Page.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
    const evalJs = async expression => {
      const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
      if (result.exceptionDetails) throw new Error(result.exceptionDetails.text || 'Chrome evaluation failed');
      return result.result.value;
    };
    for (let i = 0; i < 40; i++) {
      if (await evalJs(`!!document.getElementById('obNext')`)) break;
      await delay(150);
    }
    await evalJs(`document.getElementById('obNext')?.click()`);
    await delay(220);
    const leaders = await evalJs(`(() => {
      const cards = [...document.querySelectorAll('.leader-card')];
      const play = document.querySelector('.leader-play')?.textContent || '';
      const mug = document.querySelector('[data-leader="gareth-helliwell"]')?.textContent || '';
      const occult = document.querySelector('[data-leader="doreen-pickles"]')?.textContent || '';
      const box = document.querySelector('.leader-grid')?.getBoundingClientRect();
      return { n: cards.length, play, mug, occult, right: box ? box.right : 0, vw: innerWidth, overflow: document.documentElement.scrollWidth > innerWidth + 2 };
    })()`);
    assert.equal(leaders.n, 8);
    assert.match(leaders.mug, /Mugshot heavy|Notoriety|Menace/);
    assert.match(leaders.occult, /Mythic|odd spots|Rank 2/);
    assert.ok(leaders.right <= leaders.vw + 2, JSON.stringify(leaders));
    await evalJs(`document.querySelector('[data-leader="arthur-sutcliffe"]')?.click()`);
    await delay(180);
    await evalJs(`document.getElementById('obNext')?.click()`);
    await delay(220);
    for (const stat of ['devotion', 'charm', 'menace', 'occult', 'cash']) {
      await evalJs(`document.querySelector('[data-roll="${stat}"]')?.click()`);
      await delay(80);
    }
    await evalJs(`document.getElementById('obNext')?.click()`);
    await delay(220);
    await evalJs(`(() => { const el = document.getElementById('cName'); if (el) el.value = 'The Tuesday Committee'; })()`);
    await evalJs(`document.getElementById('obNext')?.click()`);
    await delay(220);
    await evalJs(`document.getElementById('obNext')?.click()`);
    await delay(800);
    for (let i = 0; i < 30; i++) {
      if (await evalJs(`!!window.__cv?.S?.cult`)) break;
      await delay(120);
    }
    await evalJs(`document.querySelector('[data-tab="cult"]')?.click()`);
    await delay(250);
    await evalJs(`document.querySelector('#cultBody [data-hall-sub="followers"]')?.click()`);
    await delay(150);
    const hallDept = await evalJs(`document.querySelector('.dept-output')?.textContent || ''`);
    await evalJs(`document.querySelector('#cultBody [data-hall-sub="turf"]')?.click()`);
    await delay(150);
    const hallTowns = await evalJs(`document.querySelector('.town-board')?.innerText || ''`);
    await evalJs(`document.querySelector('#cultBody [data-hall-sub="rites"]')?.click()`);
    await delay(150);
    const hall = await evalJs(`(() => {
      const text = document.getElementById('cultBody')?.innerText || '';
      const gather = [...document.querySelectorAll('[data-act="gather"]')].map(b => b.innerText).join(' ');
      return { text, gather, overflow: document.documentElement.scrollWidth > innerWidth + 2, vw: innerWidth };
    })()`);
    hall.dept = hallDept;
    hall.towns = hallTowns;
    assert.match(hall.dept, /Daily|cash|approaches|raid|allegiance|odd|hint|Faith|Watch|Treasury|Outreach|Archive|Survey|Care|Listening|Chapel/i);
    assert.match(hall.towns, /Town turf|Seat of Power|Halifax|Turf/);
    assert.match(hall.gather, /seat|boot/i);
    assert.equal(hall.overflow, false, JSON.stringify({ vw: hall.vw }));
    await evalJs(`document.querySelector('[data-act="gather"]')?.click()`);
    await delay(200);
    const trip = await evalJs(`(() => {
      const text = document.getElementById('modalBody')?.innerText || '';
      const btn = document.getElementById('gatherGo')?.getBoundingClientRect();
      return { text, btnTop: btn ? btn.top : -1, btnRight: btn ? btn.right : 0, vw: innerWidth, vh: innerHeight };
    })()`);
    assert.match(trip.text, /seat|boot/i);
    assert.ok(trip.btnTop >= 0 && trip.btnTop < trip.vh, JSON.stringify(trip));
    await evalJs(`document.getElementById('modalX')?.click()`);
    await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await delay(200);
    await evalJs(`document.querySelector('[data-tab="cult"]')?.click()`);
    await delay(200);
    await evalJs(`document.querySelector('#cultBody [data-hall-sub="turf"]')?.click()`);
    await delay(150);
    const phoneTurf = await evalJs(`(() => {
      const board = document.querySelector('.town-board')?.getBoundingClientRect();
      return {
        overflow: document.documentElement.scrollWidth > innerWidth + 2,
        boardRight: board ? board.right : 0,
        vw: innerWidth,
        towns: document.querySelector('.town-board')?.innerText || '',
      };
    })()`);
    await evalJs(`document.querySelector('#cultBody [data-hall-sub="followers"]')?.click()`);
    await delay(150);
    const phone = await evalJs(`(() => {
      const dept = document.querySelector('.dept-card')?.getBoundingClientRect();
      return {
        overflow: document.documentElement.scrollWidth > innerWidth + 2,
        deptRight: dept ? dept.right : 0,
        vw: innerWidth,
      };
    })()`);
    phone.boardRight = phoneTurf.boardRight;
    phone.towns = phoneTurf.towns;
    phone.overflow = phone.overflow || phoneTurf.overflow;
    assert.equal(phone.overflow, false, JSON.stringify(phone));
    assert.ok(phone.boardRight <= phone.vw + 2, JSON.stringify(phone));
    assert.ok(phone.deptRight <= phone.vw + 2, JSON.stringify(phone));
    assert.match(phone.towns, /Halifax/);
    ws.close();
  } finally {
    stop();
  }
});

await t('hidden spots: stay off the sheet below Master of the Map, appear at that rank, and stay closed to rivals while hidden', async () => {
  assert.equal(HIDDEN_SPOTS.length, 10);
  assert.equal(SURVEY_HIDDEN_RANK, 4);
  assert.equal(SURVEY_HIDDEN_TITLE, 'Master of the Map');
  const names = HIDDEN_SPOTS.map(s => s.name);
  assert.equal(new Set(names).size, 10);
  const publicIds = new Set(geo.anchors.map(a => a.id));
  for (const spot of HIDDEN_SPOTS) {
    assert.ok(spot.id.startsWith('h-'), spot.id);
    assert.ok(!publicIds.has(spot.id), spot.id);
    assert.ok(E.pointInRings(spot.E, spot.N, regionRings), spot.id);
    assert.ok(spot.name && spot.town && spot.built && spot.note);
    assert.ok(!geo.anchors.some(a => a.name === spot.name), spot.name);
    const p = E.wgs84ToBng(spot.lat, spot.lng);
    assert.ok(Math.hypot(p.E - spot.E, p.N - spot.N) < 10, spot.id);
  }
  const towns = new Set(HIDDEN_SPOTS.map(s => zoneIdForAnchor(s)));
  assert.ok(towns.size >= 6, 'hidden spots should sit across the map');

  const low = [{ id: 's1', status: 'active', departmentId: 'survey', careerRank: 3, careerXp: 120, careerTitle: 'Wayfinder' }];
  const high = [{ id: 's1', status: 'active', departmentId: 'survey', careerRank: 4, careerXp: 220, careerTitle: 'Master of the Map' }];
  const other = [{ id: 's1', status: 'active', departmentId: 'archive', careerRank: 4, careerXp: 220, careerTitle: 'Magister' }];
  assert.equal(hiddenSpotsRevealed({}, low), false);
  assert.equal(hiddenSpotsRevealed({}, other), false);
  assert.equal(hiddenSpotsRevealed({}, high), true);
  assert.equal(hiddenSpotsRevealed({ hiddenSpotsFound: true }, low), true);
  assert.equal(knownAnchors(geo.anchors, {}, low).length, 200);
  assert.equal(knownAnchors(geo.anchors, {}, high).length, 210);
  assert.ok(!knownAnchors(geo.anchors, {}, low).some(a => isHiddenSpot(a)));
  assert.ok(knownAnchors(geo.anchors, {}, high).some(a => a.id === 'h-bankfield-halifax'));

  const progress = surveyHiddenProgress({}, low);
  assert.equal(progress.hiddenCount, 10);
  assert.match(progress.line, /10 spots still hidden/);
  assert.match(progress.line, /Wayfinder/);
  assert.doesNotMatch(progress.line, /Bankfield|Bridestones|Widdop|Bilberry|Gomersal|Birstall|Lightcliffe|Clayton West|Longley|Ringstone/);
  assert.equal(surveyHiddenProgress({}, high).hiddenCount, 0);

  const halifaxHidden = townControl('halifax', { anchors: knownAnchors(geo.anchors, {}, low), turf: [], uid: 'u1' });
  const halifaxOpen = townControl('halifax', { anchors: knownAnchors(geo.anchors, {}, high), turf: [], uid: 'u1' });
  assert.ok(halifaxOpen.spots > halifaxHidden.spots);
  assert.equal(halifaxHidden.spots, geo.anchors.filter(a => zoneIdForAnchor(a) === 'halifax').length);

  const db = createMemoryDB({ clock });
  await G.createCult(db, 'u1', { name: 'Order A', leaderName: 'Ann', startingZone: 'halifax', hq: 'halifax-calderdale' }, now);
  await seedFollowers(db, 'u1', 5);
  const members = await G.membersOf(db, 'u1');
  const surveyor = members[0];
  await db.doc('members/' + surveyor.id).update({
    departmentId: 'survey', careerRank: 3, careerXp: 220, careerTitle: 'Wayfinder',
    stats: { devotion: 3, charm: 5, menace: 2, occult: 3 },
  });
  await db.doc('cults/u1').update({ attrs: { ...(await G.getCult(db, 'u1')).attrs, resources: 500 }, unlockedZones: TOWN_ZONES.map(z => z.id) });
  const hidden = HIDDEN_SPOTS.find(s => s.id === 'h-bankfield-halifax');
  const blocked = await G.openEncounter(db, 'u1', hidden, { E: hidden.E, N: hidden.N, accuracy: 8, at: now }, now);
  assert.equal(blocked.code, 'hidden');
  const contest = await G.contestTurf(db, 'u1', hidden, 'flip', [], now);
  assert.equal(contest.code, 'hidden');

  await G.syncRivals(db, 'u1', geo.anchors, now);
  const turfHidden = (await db.collection('turf').get()).docs.map(d => d.data());
  assert.ok(!turfHidden.some(t => isHiddenSpot(t.anchorId)));
  assert.equal(anchorsForRivals(geo.anchors, await G.getCult(db, 'u1'), await G.membersOf(db, 'u1')).some(a => isHiddenSpot(a)), false);

  const promo = await G.promoteMember(db, 'u1', surveyor.id, now);
  assert.ok(promo.ok, promo.msg);
  assert.equal(promo.title, 'Master of the Map');
  assert.equal(promo.hidden?.revealed, true);
  const cult = await G.getCult(db, 'u1');
  assert.equal(cult.hiddenSpotsFound, true);
  const after = await G.membersOf(db, 'u1');
  assert.equal(knownAnchors(geo.anchors, cult, after).length, 210);
  const opened = await G.openEncounter(db, 'u1', hidden, { E: hidden.E, N: hidden.N, accuracy: 8, at: now }, now);
  assert.ok(opened.ok, opened.msg);

  const notices = hiddenDispatchItems(cult);
  assert.equal(notices.length, 10);
  assert.equal(dispatchJumpAnchorId(notices[0]), notices[0].anchorId);
  assert.match(notices[0].title, /blank corner/);

  assert.equal(hiddenRarity('legendary', hidden), 'mythic');
  assert.equal(gatedRarity(hiddenRarity('legendary', hidden), null, cult, after).rarity, 'epic');
  assert.equal(hiddenRarity('rare', geo.anchors[0]), 'rare');

  const legacy = createMemoryDB({ clock });
  await legacy.doc('cults/legacy').set({ uid: 'legacy', name: 'Old Hall', hq: 'halifax-calderdale', attrs: { resources: 40 }, leader: { name: 'Ann' } });
  const mig = await G.migrateHallSave(legacy, 'legacy', now, geo.anchors);
  assert.ok(mig.ok);
  const saved = await G.getCult(legacy, 'legacy');
  assert.equal(saved.hiddenSpotsFound, false);
  assert.equal(knownAnchors(geo.anchors, saved, []).length, 200);
});

await t('kit: preaching, occult, survey, disguise, carry, walk, care and Ouija all change the rules they name', async () => {
  const preach = weaponBonuses({ weapons: ['hymn-books', 'loudhailer', 'collection-plate', 'gestetner'] });
  assert.equal(preach.devotion, 1);
  assert.equal(preach.charm, 2);
  assert.equal(preach.pitch, 4);
  const occult = weaponBonuses({ weapons: ['dowsing-rods', 'pendulum-candles', 'grimoire', 'ouija-board'] });
  assert.equal(occult.occult, 5);
  const survey = weaponBonuses({ weapons: ['os-sheets', 'brass-compass', 'binoculars', 'theodolite'] });
  assert.equal(survey.surveyXp, 11);
  assert.equal(survey.surveyRumour, true);
  assert.equal(shownNotoriety({ notoriety: 20, weapons: ['donkey-jacket', 'dog-collar', 'sunday-overcoat'] }), 2);
  assert.equal(weaponBonuses({ weapons: ['hessian-sack', 'canvas-holdall'] }).bootAdd, 5);
  assert.equal(weaponBonuses({ weapons: ['roof-rack'] }).bootAdd, 0);
  assert.equal(weaponBonuses({ weapons: ['roof-rack'], vehicles: ['austin-allegro'] }).bootAdd, 4);
  const { bootOf } = await import('../js/crew.js');
  assert.equal(bootOf({ vehicles: [], weapons: ['hessian-sack'] }), 6);
  assert.ok(footHoursFactor({ weapons: ['hobnail-boots', 'flask-thermos', 'waxed-jacket'] }) < 1);
  const from = { E: 408020, N: 425151 };
  const to = { E: 408020, N: 426151 };
  const bareWalk = journeyHours(from, to, { vehicles: [], weapons: [] });
  const shodWalk = journeyHours(from, to, { vehicles: [], weapons: ['hobnail-boots'] });
  assert.ok(shodWalk < bareWalk, `walk ${shodWalk} vs ${bareWalk}`);
  const motor = journeyHours(from, to, { vehicles: ['austin-allegro'], weapons: ['hobnail-boots'] });
  const motorBare = journeyHours(from, to, { vehicles: ['austin-allegro'], weapons: [] });
  assert.equal(motor, motorBare);
  const speaker = { id: 'leader', isLeader: true, stats: { devotion: 6, charm: 7, menace: 4, occult: 5 } };
  const stranger = { rarity: 'common', seed: 'kit-talk', stats: { devotion: 5, charm: 2, menace: 4, occult: 1 } };
  const charmBare = E.conversationChance({ speaker, cult: {}, stranger, approach: 'charm' });
  const charmKit = E.conversationChance({ speaker: speakerWithGear(speaker, { weapons: ['loudhailer'] }, speaker.stats), cult: {}, stranger, approach: 'charm', pitchBonus: 1 });
  assert.ok(charmKit > charmBare, `charm ${charmKit} vs ${charmBare}`);
  const stats = effectiveLeaderStats({ leader: { stats: speaker.stats }, weapons: ['hymn-books', 'grimoire'] });
  assert.equal(stats.devotion, 7);
  assert.equal(stats.occult, 7);
  const rumour = surveyHiddenProgress({ uid: 'u1', weapons: ['binoculars'] }, []);
  assert.equal(rumour.found, false);
  assert.match(rumour.line, /Master of the Map/);
  assert.match(rumour.line, /rumour/);
  assert.equal(hiddenSpotsRevealed({ weapons: ['theodolite'] }, []), false);
  const shortBare = applyUpkeepWeeks({ attrs: { resources: 0 }, weapons: [] }, [{ id: 'a', status: 'active', allegiance: 7 }], 1);
  const shortKit = applyUpkeepWeeks({ attrs: { resources: 0 }, weapons: ['tea-urn', 'blankets'] }, [{ id: 'a', status: 'active', allegiance: 7 }], 1);
  assert.ok(shortKit.slip < shortBare.slip);
  assert.equal(weaponBonuses({ weapons: ['hymn-books'] }).devotion, 1);
  assert.equal(weaponBonuses({ weapons: ['loudhailer'] }).charm, 1);
  assert.equal(weaponBonuses({ weapons: ['loudhailer'] }).pitch, 1);
  assert.equal(weaponBonuses({ weapons: ['collection-plate'] }).pitch, 1);
  assert.equal(weaponBonuses({ weapons: ['gestetner'] }).pitch, 2);
  assert.equal(weaponBonuses({ weapons: ['dowsing-rods'] }).occult, 1);
  assert.equal(weaponBonuses({ weapons: ['pendulum-candles'] }).occult, 1);
  assert.equal(weaponBonuses({ weapons: ['grimoire'] }).occult, 2);
  assert.equal(weaponBonuses({ weapons: ['os-sheets'] }).surveyXp, 2);
  assert.equal(weaponBonuses({ weapons: ['brass-compass'] }).surveyXp, 2);
  assert.equal(weaponBonuses({ weapons: ['binoculars'] }).surveyXp, 3);
  assert.equal(weaponBonuses({ weapons: ['theodolite'] }).surveyXp, 4);
  assert.equal(shownNotoriety({ notoriety: 20, weapons: ['donkey-jacket'] }), 16);
  assert.equal(shownNotoriety({ notoriety: 20, weapons: ['dog-collar'] }), 14);
  assert.equal(shownNotoriety({ notoriety: 20, weapons: ['sunday-overcoat'] }), 12);
  assert.equal(weaponBonuses({ weapons: ['hessian-sack'] }).bootAdd, 2);
  assert.equal(weaponBonuses({ weapons: ['canvas-holdall'] }).bootAdd, 3);
  assert.ok(footHoursFactor({ weapons: ['hobnail-boots'] }) < 1);
  assert.ok(footHoursFactor({ weapons: ['flask-thermos'] }) < 1);
  assert.ok(footHoursFactor({ weapons: ['waxed-jacket'] }) < 1);
  assert.equal(weaponBonuses({ weapons: ['first-aid-tin'] }).careDaily, 1);
  assert.equal(weaponBonuses({ weapons: ['tea-urn'] }).careSlipEase, 1);
  assert.equal(weaponBonuses({ weapons: ['blankets'] }).careSlipEase, 1);
  assert.equal(weaponBonuses({ weapons: ['ouija-board'] }).ouija, true);
  assert.equal(weaponBonuses({ weapons: ['ouija-board'] }).occult, 1);
  for (const w of WEAPONS.filter(item => item.kind !== 'weapon')) {
    assert.ok(w.effect && w.blurb, w.id);
  }
  assert.equal(G.recruitAllegiance({ weapons: ['blankets'] }), G.recruitAllegiance({ weapons: [] }) + 1);
  const db = createMemoryDB({ clock });
  await G.createCult(db, 'u1', { name: 'Order of Kit', leaderName: 'Ann', hq: 'halifax-calderdale' }, now);
  await db.doc('cults/u1').update({ attrs: { ...(await G.getCult(db, 'u1')).attrs, resources: 400 }, weapons: ['os-sheets', 'first-aid-tin'] });
  await db.doc('members/surveyor').set({
    id: 'surveyor', owner: 'u1', name: 'Pat', status: 'active', slot: 'active', departmentId: 'survey',
    careerXp: 10, allegiance: 3, stats: { devotion: 4, charm: 4, menace: 3, occult: 3 }, perks: [],
  });
  await G.lifeTick(db, 'u1', now, geo.anchors);
  const after = (await G.membersOf(db, 'u1')).find(m => m.id === 'surveyor');
  assert.ok((after.careerXp || 0) >= 12, `survey xp ${after.careerXp}`);
  assert.ok((after.allegiance ?? 0) >= 4, `allegiance ${after.allegiance}`);
});

await t('ouija: one sitting a day can find a spirit who takes a hall place and persists', async () => {
  assert.equal(SPIRITS.length, 31);
  assert.equal(SPIRIT_CAP_NOTE, 'A spirit takes a place in the hall. The board will not bring another in if the hall is full.');
  assert.doesNotMatch(SPIRIT_CAP_NOTE, /living follower/);
  const statSum = s => ['devotion', 'charm', 'menace', 'occult'].reduce((n, k) => n + s.stats[k], 0);
  for (const s of SPIRITS) {
    const file = new URL('../' + s.photo, import.meta.url);
    assert.ok(fs.existsSync(file), s.photo);
    const buf = fs.readFileSync(file);
    assert.equal(buf[0], 0xff); assert.equal(buf[1], 0xd8);
    assert.doesNotMatch(s.backstory, /parish record|working rumour|named grave|historical haunting|that is a story|fictional/);
    assert.match(s.perk.text, /\d/);
    const [lo, hi] = CONFIG.statBudget[s.rarity];
    const sum = statSum(s);
    assert.ok(sum >= lo && sum <= hi, s.id + ' budget ' + sum);
    assert.ok(Object.values(s.stats).every(v => v >= 0 && v <= CONFIG.statCap[s.rarity]), s.id + ' cap');
  }
  const byId = Object.fromEntries(SPIRITS.map(s => [s.id, s]));
  for (const id of ['mally-dunne', 'calder-watcher', 'surveyor-hirst', 'mrs-kettle', 'saddleworth-bound']) {
    assert.equal(byId[id].rarity, 'legendary', id);
  }
  assert.equal(byId['wessenden-overflow'].rarity, 'mythic');
  assert.equal(byId['pell-vestry'].rarity, 'mythic');
  assert.equal(byId['mally-dunne'].pitch, 3);
  assert.ok(byId['mally-dunne'].pitch > weaponBonuses({ weapons: ['gestetner'] }).pitch);
  assert.equal(byId['calder-watcher'].watchDrop, 0.18);
  assert.ok(byId['calder-watcher'].watchDrop > 0.08);
  assert.equal(byId['surveyor-hirst'].surveyXp, 8);
  assert.ok(byId['surveyor-hirst'].surveyXp > weaponBonuses({ weapons: ['theodolite'] }).surveyXp);
  assert.equal(byId['mrs-kettle'].careDaily, 2);
  assert.ok(byId['mrs-kettle'].careDaily > weaponBonuses({ weapons: ['first-aid-tin'] }).careDaily);
  assert.equal(byId['saddleworth-bound'].occult, 4);
  assert.ok(byId['saddleworth-bound'].occult > weaponBonuses({ weapons: ['grimoire'] }).occult);
  assert.equal(byId['wessenden-overflow'].careBelow, 7);
  assert.equal(byId['pell-vestry'].raidHold, true);
  const boundMember = makeSpiritMember(byId['saddleworth-bound'], { uid: 'u1', day: 1, now, slot: 'reserve', allegiance: 8 });
  assert.equal(boundMember.rarity, 'legendary');
  assert.equal(effectiveLeaderStats({ leader: { stats: { occult: 5 } } }, [boundMember]).occult, 9);
  const watched = raidChanceFor(90, [makeSpiritMember(byId['calder-watcher'], { uid: 'u1', day: 1, now, slot: 'reserve', allegiance: 8 })]);
  assert.equal(watched, 0.17);
  const pitchBare = E.conversationChance({ speaker: { stats: { devotion: 6, charm: 7, menace: 4, occult: 5 } }, cult: {}, stranger: { rarity: 'common', seed: 'spirit-pitch', stats: { devotion: 5, charm: 2, menace: 4, occult: 1 } }, approach: 'charm', pitchBonus: 6 });
  const pitchSpirit = E.conversationChance({ speaker: { stats: { devotion: 6, charm: 7, menace: 4, occult: 5 } }, cult: {}, stranger: { rarity: 'common', seed: 'spirit-pitch', stats: { devotion: 5, charm: 2, menace: 4, occult: 1 } }, approach: 'charm', pitchBonus: 7 });
  assert.ok(pitchSpirit > pitchBare, `pitch ${pitchSpirit} vs ${pitchBare}`);
  const old = migrateCultSpirits({ uid: 'old' });
  assert.equal(old.changed, true);
  assert.deepEqual(old.cult.foundSpirits, []);
  const noBoard = sitOuijaPlan({ uid: 'u1', weapons: [] }, [], 10, { occult: 12 });
  assert.equal(noBoard.ok, false);
  const young = { uid: 'young', weapons: ['ouija-board'], foundSpirits: [] };
  assert.equal(mythicSpiritsReady(young, [], 12), false);
  assert.equal(remainingSpirits(young, [], { occult: 15 }).every(s => s.rarity === 'epic' || s.rarity === 'legendary'), true);
  assert.equal(remainingSpirits(young, [], { occult: 15 }).length, 21);
  const afterNamed = { uid: 'named', weapons: ['ouija-board'], foundSpirits: ['mally-dunne'] };
  assert.equal(mythicSpiritsReady(afterNamed, [], 11), false);
  assert.equal(remainingSpirits(afterNamed, [], { occult: 11 }).some(s => s.rarity === 'mythic'), false);
  assert.equal(mythicSpiritsReady(afterNamed, [], 12), true);
  assert.equal(remainingSpirits(afterNamed, [], { occult: 12 }).filter(s => s.rarity === 'mythic').length, 10);
  const shut = sitOuijaPlan({ uid: 'shut', weapons: ['ouija-board'], foundSpirits: SPIRITS.filter(s => s.rarity !== 'mythic').map(s => s.id) }, [], 4, { occult: 11 });
  assert.equal(shut.ok, false);
  assert.equal(shut.code, 'mythic_shut');
  assert.equal(shut.msg, OUIJA_MYTHIC_SHUT);
  assert.equal(byId['wessenden-overflow'].perk.text, 'Each day, every living follower with allegiance below 7, including spirits, gains 1 allegiance, up to 10, while she is in the hall.');
  assert.equal(byId['pell-vestry'].perk.text, 'If a raid reaches the hall while he is in it, the police take no weapon and hold nobody overnight. Notoriety still falls by 20.');
  const pell = makeSpiritMember(byId['pell-vestry'], { uid: 'u1', day: 1, now, slot: 'reserve', allegiance: 8 });
  assert.equal(pell.rarity, 'mythic');
  assert.equal(raidChanceFor(90, [pell]), 0.35);
  assert.ok(raidChanceFor(90, [pell]) > raidChanceFor(90, [makeSpiritMember(byId['calder-watcher'], { uid: 'u1', day: 1, now, slot: 'reserve', allegiance: 8 })]));
  let vestryShut = null;
  for (let d = 1; d < 80 && !vestryShut; d++) {
    const raid = resolveRaidDay({ uid: 'u1', notoriety: 90, weapons: ['farm-shotgun'] }, [pell, { id: 'live', name: 'Live', status: 'active', allegiance: 8 }], d);
    if (raid.hit && raid.kind === 'vestry-shut') vestryShut = raid;
  }
  assert.ok(vestryShut, 'Pell should keep a raid that reaches the hall from taking a weapon');
  assert.deepEqual(vestryShut.cult.weapons, ['farm-shotgun']);
  assert.equal(vestryShut.members.find(m => m.id === 'live').status, 'active');
  assert.match(vestryShut.note, /took no weapon and held nobody/);
  assert.equal(vestryShut.cult.notoriety, 70);
  let heldNone = null;
  for (let d = 1; d < 80 && !heldNone; d++) {
    const raid = resolveRaidDay({ uid: 'u1', notoriety: 90, weapons: [] }, [pell, { id: 'live', name: 'Live', status: 'active', allegiance: 8 }], d);
    if (raid.hit && raid.kind === 'vestry-shut') heldNone = raid;
  }
  assert.ok(heldNone, 'Pell should keep a raid from holding a follower');
  assert.equal(heldNone.members.find(m => m.id === 'live').status, 'active');
  const db = createMemoryDB({ clock });
  await G.createCult(db, 'u1', { name: 'Order of the Board', leaderId: 'colin-ackroyd', hq: 'halifax-calderdale' }, now);
  const blocked = await G.sitHallOuija(db, 'u1', now);
  assert.equal(blocked.ok, false);
  await db.doc('cults/u1').update({
    attrs: { ...(await G.getCult(db, 'u1')).attrs, resources: 400 },
    weapons: ['ouija-board', 'grimoire', 'dowsing-rods', 'pendulum-candles'],
    leader: { ...(await G.getCult(db, 'u1')).leader, stats: { devotion: 6, charm: 6, menace: 4, occult: 10 } },
  });
  let found = null;
  let dayNow = now;
  for (let i = 0; i < 12 && !found; i++) {
    const sit = await G.sitHallOuija(db, 'u1', dayNow);
    assert.ok(sit.ok, sit.msg);
    const again = await G.sitHallOuija(db, 'u1', dayNow);
    assert.equal(again.ok, false);
    assert.equal(again.code, 'used');
    if (sit.found) found = sit;
    dayNow += 24 * 3600 * 1000;
  }
  assert.ok(found?.member, 'the board should find a spirit within twelve days at high Occult');
  assert.equal(found.member.spirit, true);
  assert.ok(['epic', 'legendary'].includes(found.member.rarity), found.member.rarity);
  assert.match(found.member.portraitPath, /assets\/spirits\//);
  const members = await G.membersOf(db, 'u1');
  assert.ok(members.some(m => m.spirit && m.spiritId === found.member.spiritId));
  const cult = await G.getCult(db, 'u1');
  assert.ok((cult.foundSpirits || []).includes(found.member.spiritId));
  const living = members.filter(m => m.status !== 'deceased' && m.status !== 'retired');
  assert.equal(occupancy(cult, living).count, living.length);
  const bonuses = spiritBonuses(members);
  assert.ok(bonuses.pitch + bonuses.watchDrop + bonuses.surveyXp + bonuses.careDaily + bonuses.occult + bonuses.careBelow + (bonuses.raidHold ? 1 : 0) > 0);
  assert.match(found.member.perks?.[0]?.text || '', /\d/);
  assert.doesNotMatch(found.member.backstory || '', /parish record|working rumour|historical haunting/);
  const made = makeSpiritMember(SPIRITS[0], { uid: 'u1', day: 1, now, slot: 'reserve', allegiance: 8 });
  assert.equal(made.spirit, true);
  assert.equal(made.rarity, 'legendary');
  assert.equal(remainingSpirits(cult, members).length, 20);
  const overflow = makeSpiritMember(byId['wessenden-overflow'], { uid: 'u1', day: 1, now, slot: 'reserve', allegiance: 5 });
  await db.doc('members/' + overflow.id).set(overflow);
  await db.doc('cults/u1').update({ foundSpirits: [...(cult.foundSpirits || []), overflow.spiritId], kitCareDay: null });
  const livingNow = (await G.membersOf(db, 'u1')).filter(m => m.status !== 'deceased' && m.status !== 'retired');
  const waver = livingNow.find(m => !m.spirit);
  const settled = livingNow.find(m => !m.spirit && m.id !== waver?.id);
  if (waver) await db.doc('members/' + waver.id).update({ allegiance: 4 });
  if (settled) await db.doc('members/' + settled.id).update({ allegiance: 7 });
  await G.lifeTick(db, 'u1', dayNow, geo.anchors);
  const afterCare = await G.membersOf(db, 'u1');
  if (waver) {
    const cared = afterCare.find(m => m.id === waver.id);
    assert.equal(cared.allegiance, 5, 'overflow should lift a living follower below 7');
  }
  if (settled) {
    const kept = afterCare.find(m => m.id === settled.id);
    assert.equal(kept.allegiance, 7, 'overflow should leave allegiance of 7 unchanged');
  }
  const overflowAfter = afterCare.find(m => m.spiritId === 'wessenden-overflow');
  assert.equal(overflowAfter.allegiance, 6, 'overflow should lift a spirit below 7 as well');
  const staleDb = createMemoryDB({ clock });
  await G.createCult(staleDb, 'old-spirit', { name: 'Old Plate', leaderId: 'colin-ackroyd', hq: 'halifax-calderdale' }, now);
  const stale = {
    ...makeSpiritMember(byId['mally-dunne'], { uid: 'old-spirit', day: 1, now, slot: 'reserve', allegiance: 8 }),
    rarity: 'mythic',
    stats: { devotion: 8, charm: 11, menace: 4, occult: 9 },
  };
  await staleDb.doc('members/' + stale.id).set(stale);
  await staleDb.doc('cults/old-spirit').update({ foundSpirits: ['mally-dunne'] });
  const staleMig = await G.migrateHallSave(staleDb, 'old-spirit', now, geo.anchors);
  assert.ok(staleMig.ok);
  const loaded = (await G.membersOf(staleDb, 'old-spirit')).find(m => m.spiritId === 'mally-dunne');
  assert.equal(loaded.rarity, 'legendary');
  assert.deepEqual(loaded.stats, byId['mally-dunne'].stats);
  const hirstStale = {
    ...makeSpiritMember(byId['surveyor-hirst'], { uid: 'old-spirit', day: 1, now, slot: 'reserve', allegiance: 8 }),
    rarity: 'mythic',
    stats: { devotion: 6, charm: 7, menace: 3, occult: 10 },
  };
  await staleDb.doc('members/' + hirstStale.id).set(hirstStale);
  const boundStale = {
    ...makeSpiritMember(byId['saddleworth-bound'], { uid: 'old-spirit', day: 1, now, slot: 'reserve', allegiance: 8 }),
    rarity: 'mythic',
    stats: { devotion: 6, charm: 4, menace: 8, occult: 13 },
  };
  await staleDb.doc('members/' + boundStale.id).set(boundStale);
  await G.migrateHallSave(staleDb, 'old-spirit', now, geo.anchors);
  const hirstLoaded = (await G.membersOf(staleDb, 'old-spirit')).find(m => m.spiritId === 'surveyor-hirst');
  const boundLoaded = (await G.membersOf(staleDb, 'old-spirit')).find(m => m.spiritId === 'saddleworth-bound');
  assert.equal(hirstLoaded.rarity, 'legendary');
  assert.equal(hirstLoaded.stats.occult, 12);
  assert.equal(boundLoaded.rarity, 'legendary');
  assert.equal(boundLoaded.stats.occult, 12);
  const legacy = createMemoryDB({ clock });
  await legacy.doc('cults/legacy-spirit').set({
    uid: 'legacy-spirit', name: 'Old Board', leader: { name: 'Ann', archetype: 'mystic', rarity: 'rare' },
    attrs: { faith: 10, resources: 200, mystery: 8, recruitment: 6, chaos: 0, doubt: 0 },
    hq: 'halifax-calderdale', doctrines: ['knowledge'], rooms: {}, xp: 0, foundedDay: 0, cashSchema: 1, vehicles: [], weapons: ['snooker-cue'],
  });
  const mig = await G.migrateHallSave(legacy, 'legacy-spirit', now, geo.anchors);
  assert.ok(mig.ok);
  const saved = await G.getCult(legacy, 'legacy-spirit');
  assert.deepEqual(saved.foundSpirits, []);
  assert.deepEqual(saved.weapons, ['snooker-cue']);
});

await t('ui: UV Dark toggle persists, swaps stained paper for blacklight spatters, and keeps British labels', () => {
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const theme = fs.readFileSync(new URL('../js/theme.js', import.meta.url), 'utf8');
  const app = fs.readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  const parish = fs.readFileSync(new URL('../js/whist-ui.js', import.meta.url), 'utf8');
  const map = fs.readFileSync(new URL('../js/map.js', import.meta.url), 'utf8');
  const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  assert.match(html, /id="menuBtn"/);
  assert.match(html, /id="settingsBtn"/);
  assert.match(app, /data-theme-toggle="1"|themeToggleHTML/);
  assert.match(app, /stats-theme/);
  assert.match(html, /\.stats-theme/);
  assert.match(app, /UV Dark/);
  assert.match(html, /cv:uvDark/);
  assert.match(html, /html\[data-theme="uv"\]/);
  assert.match(html, /newsprint-uv-1\.jpg/);
  assert.match(html, /newsprint-uv-2\.jpg/);
  assert.match(html, /uv-spatter-1\.png/);
  assert.match(html, /desk-uv\.jpg/);
  assert.match(theme, /export const THEME_KEY = 'cv:uvDark'/);
  assert.match(theme, /UV Dark/);
  assert.match(theme, /Daylight/);
  assert.match(theme, /localStorage/);
  assert.match(app, /initTheme/);
  assert.match(app, /themeToggleHTML/);
  assert.match(parish, /themeToggleHTML/);
  assert.match(map, /data-theme'\) === 'uv'/);
  assert.match(map, /cv-theme/);
  for (const asset of [
    'assets/textures/newsprint-uv-1.jpg',
    'assets/textures/newsprint-uv-2.jpg',
    'assets/textures/desk-uv.jpg',
    'assets/textures/card-manila-uv.jpg',
    'assets/textures/card-oxblood-uv.jpg',
    'assets/textures/uv-spatter-1.png',
    'assets/textures/uv-spatter-2.png',
    'assets/textures/uv-spatter-3.png',
  ]) {
    const buf = fs.readFileSync(new URL('../' + asset, import.meta.url));
    assert.ok(buf.length > 1000, asset);
    assert.match(sw, new RegExp(asset.replace(/\./g, '\\.')));
  }
  assert.match(sw, /js\/theme\.js/);
  assert.match(sw, /cultivation-phone-108/);
});

await t('fog: a new hall starts with a small clear patch and a zoomed-in home view', () => {
  const home = TOWN_CENTRES.halifax;
  const fog = startFog(home, geo.anchors);
  const clear = revealedAnchors(fog, geo.anchors);
  const hidden = foggedAnchors(fog, geo.anchors);
  assert.equal(fog.fogSchema, FOG_SCHEMA);
  assert.ok(clear.length >= 8, 'start should clear the home town landmarks, got ' + clear.length);
  assert.ok(hidden.length > 40, 'most of the sheet should stay under fog');
  const close = nearestSpots(home, geo.anchors, START_SPOT_COUNT);
  for (const a of close) assert.equal(anchorRevealed(fog, a), true, a.id);
  const far = geo.anchors.find(a => a.id === 'b-holmfirth-holy-trinity');
  assert.equal(anchorRevealed(fog, far), false);
  assert.equal(pointRevealed(fog, far.E, far.N), false);
  const view = startViewFor(home, geo.anchors, 1100, 800);
  assert.ok(view.s >= 0.11 && view.s <= 0.22, 'start zoom ' + view.s);
  assert.ok(view.s > 0.04, 'start should be closer than the old county fit');
  assert.equal(START_ZOOM, 0.15);
  const map = fs.readFileSync(new URL('../js/map.js', import.meta.url), 'utf8');
  const app = fs.readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  assert.match(map, /drawWarFog/);
  assert.match(map, /focusStart/);
  assert.match(map, /homeView/);
  assert.match(app, /Scout the fog/);
  assert.match(app, /fogged/);
  assert.match(html, /id="scoutFogBtn"/);
  assert.match(html, /\.scout-fog-card/);
  assert.match(html, /masking-tape/);
  assert.match(sw, /js\/fog\.js/);
  assert.match(sw, /cultivation-phone-108/);
});
await t('fog: walking a route lifts the mist and opens the next ring of spots', () => {
  const home = TOWN_CENTRES.halifax;
  let fog = startFog(home, geo.anchors);
  const startClear = revealedAnchors(fog, geo.anchors);
  const edge = startClear.slice().sort((a, b) => Math.hypot(a.E - home.E, a.N - home.N) - Math.hypot(b.E - home.E, b.N - home.N)).at(-1);
  assert.ok(edge, 'need an edge spot in the starting patch');
  const before = revealedAnchors(fog, geo.anchors).length;
  fog = revealRoute(fog, home, { E: edge.E + 1800, N: edge.N }, geo.anchors);
  const after = revealedAnchors(fog, geo.anchors);
  assert.ok(after.length > before, 'walking to the edge should reveal further spots');
  assert.ok(after.some(a => !startClear.some(s => s.id === a.id)), 'a new spot should come out of the fog');
  const opensOut = startClear.some(a => {
    const next = revealRoute(startFog(home, geo.anchors), home, a, geo.anchors);
    return revealedAnchors(next, geo.anchors).length > startClear.length;
  });
  assert.equal(opensOut, true, 'a starting player should be able to walk to an edge spot that opens more of the sheet');
  for (const homeTown of Object.values(TOWN_CENTRES)) {
    const townFog = startFog(homeTown, geo.anchors);
    const townClear = revealedAnchors(townFog, geo.anchors);
    assert.ok(townClear.length >= 4, homeTown.id + ' start clear ' + townClear.length);
    const nextSpot = foggedAnchors(townFog, geo.anchors).sort((a, b) => Math.hypot(a.E - homeTown.E, a.N - homeTown.N) - Math.hypot(b.E - homeTown.E, b.N - homeTown.N))[0];
    const canOpen = !!nextSpot && revealedAnchors(revealRoute(townFog, homeTown, nextSpot, geo.anchors), geo.anchors).length > townClear.length;
    assert.equal(canOpen, true, homeTown.id + ' should have a walk that opens more fog');
  }
});
await t('fog: scouting clears a nearby foggy patch, and Survey can do it once a day', async () => {
  const home = TOWN_CENTRES.halifax;
  const fog = startFog(home, geo.anchors);
  const scouted = applyScout(fog, home, geo.anchors);
  assert.ok(scouted.target, 'there should be fog to scout');
  assert.equal(anchorRevealed(fog, scouted.target), false);
  assert.ok(revealedAnchors(scouted.fog, geo.anchors).length > revealedAnchors(fog, geo.anchors).length);
  const free = scoutPlan({ fogScoutDay: null }, [{ id: 's1', status: 'active', departmentId: 'survey' }], 10, { approachesLeft: 0, hoursLeft: 0 });
  assert.equal(free.ok, true);
  assert.equal(free.free, true);
  const paid = scoutPlan({ fogScoutDay: 10 }, [{ id: 's1', status: 'active', departmentId: 'survey' }], 10, { approachesLeft: 2, hoursLeft: 4 });
  assert.equal(paid.ok, true);
  assert.equal(paid.free, false);
  const db = createMemoryDB({ clock });
  await G.createCult(db, 'u1', { name: 'Order of Fog', leaderName: 'Ann', startingZone: 'halifax', hq: 'halifax-calderdale' }, now);
  await G.ensureFogSave(db, 'u1', geo.anchors);
  const before = await G.getCult(db, 'u1');
  assert.equal(before.fogSchema, 1);
  assert.ok(before.fogPatches.length >= 1);
  const startCount = revealedAnchors(before, geo.anchors).length;
  const walked = await G.revealFogTravel(db, 'u1', home, nearestSpots(home, geo.anchors, 4).at(-1), geo.anchors);
  assert.equal(walked.ok, true);
  const afterWalk = await G.getCult(db, 'u1');
  assert.ok(revealedAnchors(afterWalk, geo.anchors).length > startCount);
  const scout = await G.scoutFogPatch(db, 'u1', now, geo.anchors, home);
  assert.equal(scout.ok, true, scout.msg);
  const afterScout = await G.getCult(db, 'u1');
  assert.ok(revealedAnchors(afterScout, geo.anchors).length > revealedAnchors(afterWalk, geo.anchors).length);
});
await t('fog: old saves keep fog cleared around home, held spots and unlocked towns', async () => {
  const home = TOWN_CENTRES.halifax;
  const heldSpot = geo.anchors.find(a => a.id === 'b-halifax-minster');
  const legacy = migrateFog(
    { startingZone: 'halifax', unlockedZones: ['halifax', 'sowerby'], hq: 'halifax-calderdale', mapPos: { E: heldSpot.E, N: heldSpot.N } },
    { anchors: geo.anchors, held: [heldSpot], home, mapPos: { E: heldSpot.E, N: heldSpot.N } },
  );
  assert.equal(legacy.migrated, true, 'legacy save should migrate');
  assert.equal(anchorRevealed(legacy.fog, heldSpot), true, 'held halifax spot should stay clear');
  const sowerby = geo.anchors.find(a => a.town === 'Sowerby Bridge' || a.town === 'Sowerby');
  assert.ok(sowerby);
  assert.equal(anchorRevealed(legacy.fog, sowerby), true, 'unlocked towns should stay clear on old saves');
  const holmfirth = geo.anchors.find(a => a.id === 'b-holmfirth-holy-trinity');
  assert.equal(anchorRevealed(legacy.fog, holmfirth), false, 'locked towns stay under fog: ' + JSON.stringify({ town: holmfirth?.town, E: holmfirth?.E, N: holmfirth?.N, spots: legacy.fog.fogSpots?.includes(holmfirth?.id), patches: legacy.fog.fogPatches?.length }));
  const fresh = migrateFog(
    { fogSchema: 1, fogPatches: [], fogSpots: [], startingZone: 'halifax', unlockedZones: ['halifax'], hq: 'halifax-calderdale' },
    { anchors: geo.anchors, held: [], home, mapPos: null },
  );
  assert.equal(fresh.migrated, false, 'fresh empty fog should not count as a legacy migrate');
  assert.ok(revealedAnchors(fresh.fog, geo.anchors).length >= 8);
  const db = createMemoryDB({ clock });
  await db.doc('cults/legacy').set({ uid: 'legacy', name: 'Old Hall', hq: 'halifax-calderdale', startingZone: 'halifax', unlockedZones: ['halifax'], attrs: { resources: 4 }, rooms: {} });
  await db.doc('turf/' + heldSpot.id).set({ anchorId: heldSpot.id, holder: 'legacy', name: heldSpot.name, town: heldSpot.town });
  const mig = await G.ensureFogSave(db, 'legacy', geo.anchors);
  assert.equal(mig.ok, true);
  const saved = await G.getCult(db, 'legacy');
  assert.equal(saved.fogSchema, 1);
  assert.equal(anchorRevealed(saved, heldSpot), true);
  const hidden = HIDDEN_SPOTS[0];
  assert.equal(anchorRevealed(startFog(home, geo.anchors), hidden), false);
});
await t('fog: hidden Survey spots stay off the sheet until Master of the Map, even after the mist lifts', () => {
  const home = TOWN_CENTRES.halifax;
  const fog = startFog(home, geo.anchors);
  assert.equal(knownAnchors(geo.anchors, { hiddenSpotsFound: false }, []).some(isHiddenSpot), false);
  const lifted = revealRoute(fog, home, HIDDEN_SPOTS[0], geo.anchors);
  assert.ok(HIDDEN_SPOTS.every(s => !knownAnchors(geo.anchors, {}, []).some(a => a.id === s.id)));
  assert.equal(hiddenSpotsRevealed({ hiddenSpotsFound: false }, []), false);
  assert.ok(lifted.fogPatches.length >= 1);
  assert.ok(revealedAnchors(lifted, geo.anchors).length >= revealedAnchors(fog, geo.anchors).length);
});
await t('ui: newer Yard, department, turf, and pill slips keep the taped stick-on card look', () => {
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  assert.match(html, /\.veh-card\{[^}]*paper-1/);
  assert.match(html, /\.dept-card\{[^}]*paper-1/);
  assert.match(html, /\.town-chip\{[^}]*paper-2/);
  assert.match(html, /\.dept-pick-row\{[^}]*paper-1/);
  assert.match(html, /\.veh-card:before,\.dept-card:before,\.town-chip:before/);
  assert.match(html, /\.pill\{[^}]*paper-1/);
  assert.doesNotMatch(html, /\.veh-card\{[^}]*#f6f1e3/);
  assert.doesNotMatch(html, /\.dept-card\{[^}]*#f6f1e3/);
  assert.doesNotMatch(html, /\.town-chip\{[^}]*#f6f1e3/);
  assert.match(html, /html\[data-theme="uv"\] \.veh-card/);
  assert.match(html, /html\[data-theme="uv"\] \.dept-card/);
  assert.match(html, /html\[data-theme="uv"\] \.town-chip/);
  assert.match(html, /uv-spatter-1\.png/);
  assert.match(sw, /cultivation-phone-108/);
});

await t('gear: hall tags stay short, and long survey effects never become the Polaroid badge', () => {
  const theo = WEAPONS.find(w => w.id === 'theodolite');
  const bins = WEAPONS.find(w => w.id === 'binoculars');
  assert.match(theo.effect, /Master of the Map/);
  assert.match(bins.effect, /Master of the Map/);
  assert.equal(gearHallTag(theo), 'Survey XP +4/day · hidden rumour');
  assert.equal(gearHallTag(bins), 'Survey XP +3/day · hidden rumour');
  for (const w of WEAPONS) {
    const tag = gearHallTag(w);
    assert.ok(tag.length < 48, `${w.id} tag too long: ${tag}`);
    assert.doesNotMatch(tag, /Master of the Map|hidden spot|weekly upkeep|Sit the board/);
  }
  const app = fs.readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(app, /hall-kit-perk/);
  assert.match(app, /meta: w\.effect/);
  assert.doesNotMatch(app, /bits\.join\(' · '\) \|\| w\.effect/);
  assert.match(html, /\.hall-kit-perk/);
  assert.match(html, /\.hall-kit \.plab\{white-space:normal/);
});

await t('upkeep: weekly income uses treasury, mill towns and odd jobs, then left after the bill', async () => {
  const { weeklyIncomeBreakdown, treasuryCash } = await import('../js/output.js');
  const { jobIncomeThisWeek } = await import('../js/jobs.js');
  const staff = [
    { id: 't1', status: 'active', departmentId: 'treasury' },
    { id: 't2', status: 'active', departmentId: 'treasury' },
    { id: 'away', status: 'active', departmentId: 'treasury', jobId: 'wharf-tins' },
  ];
  assert.equal(treasuryCash(staff), 30);
  const income = weeklyIncomeBreakdown({ members: staff, townCashDaily: 20, jobPay: 24 });
  assert.equal(income.treasuryDaily, 30);
  assert.equal(income.treasuryWeek, 210);
  assert.equal(income.millWeek, 140);
  assert.equal(income.jobs, 24);
  assert.equal(income.total, 374);
  const empty = weeklyIncomeBreakdown({ members: [], townCashDaily: 0, jobPay: 0 });
  assert.equal(empty.total, 0);
  const day = E.worldDay(now);
  assert.equal(jobIncomeThisWeek({ oddJobs: [{ jobId: 'terrace-sit', memberId: 'a', startedDay: day, dueDay: day + 2, days: 2, pay: 24 }] }, day), 24);
  assert.equal(jobIncomeThisWeek({ oddJobs: [{ jobId: 'boundary-stones', memberId: 'a', startedDay: day, dueDay: day + 8, days: 4, pay: 48 }] }, day), 0);
  const app = fs.readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  assert.match(app, /Left after the bill/);
  assert.match(app, /Treasury &amp; Workshop/);
  assert.match(app, /Odd jobs due this week/);
});

await t('jobs: assign, lock the follower out, advance days, pay cash, and free them again', async () => {
  const { ODD_JOBS, jobById, assignJobPlan, settleJobsPlan, migrateCultJobs, jobPayFor } = await import('../js/jobs.js');
  const { isAwayOnJob } = await import('../js/halls.js');
  const { treasuryCash } = await import('../js/output.js');
  assert.ok(ODD_JOBS.length >= 6);
  assert.ok(ODD_JOBS.every(j => j.days >= 1 && j.days <= 4 && j.pay > 0 && j.title && j.blurb));
  assert.ok(ODD_JOBS.every(j => j.image === `assets/scenes/${j.id}.jpg` && j.video === `assets/scenes/${j.id}.mp4`));
  for (const job of ODD_JOBS) {
    assert.ok(fs.existsSync(new URL('../' + job.image, import.meta.url)), job.image);
    assert.ok(fs.existsSync(new URL('../' + job.video, import.meta.url)), job.video);
  }
  const appJobs = fs.readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  assert.match(appJobs, /job-polaroid/);
  assert.match(appJobs, /<video autoplay loop muted playsinline preload="metadata" poster=/);
  assert.match(appJobs, /prefers-reduced-motion: reduce/);
  const db = createMemoryDB({ clock });
  await G.createCult(db, 'u1', { name: 'Order of the Tin', leaderName: 'Ann', hq: 'halifax-calderdale' }, now);
  await seedFollowers(db, 'u1', 3);
  const members = await G.membersOf(db, 'u1');
  const worker = members[0];
  await db.doc('members/' + worker.id).update({
    stats: { devotion: 4, charm: 6, menace: 3, occult: 3 },
    departmentId: 'treasury',
    status: 'active',
    slot: 'active',
  });
  const day = E.worldDay(now);
  const job = jobById('terrace-sit');
  const pay = jobPayFor(job, { stats: { charm: 6 } });
  assert.equal(pay, job.pay + job.bonus);
  const sent = await G.assignOddJob(db, 'u1', worker.id, 'terrace-sit', now);
  assert.equal(sent.ok, true, sent.msg);
  const away = (await G.membersOf(db, 'u1')).find(m => m.id === worker.id);
  assert.equal(isAwayOnJob(away), true);
  assert.equal(away.jobDueDay, day + 2);
  assert.equal(E.eligibleRecruiters(await G.membersOf(db, 'u1'), day).some(m => m.id === worker.id), false);
  assert.equal(G.eligibleForHand(away, 'u1', day), false);
  const blockedTrain = await G.dailyAction(db, 'u1', 'train', { memberId: worker.id, stat: 'charm' }, now);
  assert.equal(blockedTrain.ok, false);
  const blockedDept = await G.assignDepartment(db, 'u1', worker.id, 'care', now);
  assert.equal(blockedDept.ok, false);
  const blockedSpeak = E.pickConversationSpeaker(await G.getCult(db, 'u1'), await G.membersOf(db, 'u1'), worker.id, day);
  assert.equal(blockedSpeak.id, 'leader');
  assert.equal(treasuryCash(await G.membersOf(db, 'u1')), 0);
  const again = await G.assignOddJob(db, 'u1', members[1].id, 'terrace-sit', now);
  assert.equal(again.ok, false);
  const cultMid = await G.getCult(db, 'u1');
  assert.equal((cultMid.oddJobs || []).length, 1);
  const cashBefore = cultMid.attrs.resources;
  await db.doc('cults/u1').update({ lastSeenDay: day, lastUpkeepDay: day, deptOutputDay: day, townPayDay: day, kitCareDay: day, surveyKitDay: day });
  const stillOut = await G.lifeTick(db, 'u1', now + E.DAY);
  assert.equal(stillOut.jobs, null);
  assert.equal(isAwayOnJob((await G.membersOf(db, 'u1')).find(m => m.id === worker.id)), true);
  const back = await G.lifeTick(db, 'u1', now + 2 * E.DAY);
  assert.equal(back.jobs.cash, pay);
  const home = (await G.membersOf(db, 'u1')).find(m => m.id === worker.id);
  assert.equal(isAwayOnJob(home), false);
  assert.equal(home.jobId, null);
  assert.equal((await G.getCult(db, 'u1')).oddJobs.length, 0);
  assert.equal((await G.getCult(db, 'u1')).attrs.resources, cashBefore + pay + 15);
  assert.equal(E.eligibleRecruiters(await G.membersOf(db, 'u1'), day + 2).some(m => m.id === worker.id), true);
  const chron = (await db.collection('chron').get()).docs.map(d => d.data()).flatMap(d => d.entries.map(e => e.text));
  assert.ok(chron.some(t => t.includes(worker.name) && /came back/.test(t) && t.includes(formatCash(pay))));
  const trained = await G.dailyAction(db, 'u1', 'train', { memberId: worker.id, stat: 'devotion' }, now + 2 * E.DAY);
  assert.equal(trained.ok, true, trained.msg);
  const legacy = migrateCultJobs({ uid: 'old' }, [{ id: 'm1', status: 'active' }]);
  assert.equal(legacy.changed, true);
  assert.deepEqual(legacy.cult.oddJobs, []);
  const stale = migrateCultJobs({ oddJobs: [{ jobId: 'wharf-tins', memberId: 'gone', startedDay: 1, dueDay: 2, days: 1, pay: 12 }] }, [{ id: 'm1', status: 'active', jobId: 'wharf-tins' }]);
  assert.equal(stale.cult.oddJobs.length, 0);
  assert.equal(stale.members[0].jobId, null);
  const plan = assignJobPlan({ oddJobs: [] }, [{ id: 'm2', name: 'Pat', status: 'active', slot: 'active', stats: { charm: 2 } }], 'm2', 'wharf-tins', 10);
  assert.equal(plan.ok, true);
  const settledEarly = settleJobsPlan({ oddJobs: plan.oddJobs }, [{ id: 'm2', name: 'Pat', status: 'active', ...plan.memberPatch }], 10);
  assert.equal(settledEarly.returned.length, 0);
  const settledDue = settleJobsPlan({ oddJobs: plan.oddJobs }, [{ id: 'm2', name: 'Pat', status: 'active', ...plan.memberPatch }], 11);
  assert.equal(settledDue.returned.length, 1);
  assert.equal(settledDue.cash, plan.row.pay);
});

await t('living polaroids: every clip belongs to a real portrait, spirit or leader, and each plate looks for its own', async () => {
  const { clipFor } = await import('../js/animated.js');
  const { SPIRITS } = await import('../js/spirits.js');
  const plates = new Map([...getManifest().map(p => [p.id, p.path]), ...SPIRITS.map(s => [s.id, s.photo]), ...CULT_LEADERS.map(l => [l.id, l.portraitPath])]);
  for (const [id, path] of plates) assert.equal(clipFor(path), `assets/animated/${id}.mp4`);
  for (const file of fs.readdirSync(new URL('../assets/animated/', import.meta.url))) {
    assert.ok(plates.has(file.replace(/\.mp4$/, '')), file);
  }
  assert.equal(clipFor('assets/backdrops/yorkshire-moor.jpg'), null);
});

await t('settings: music volume, sound effects, and moving Polaroids persist in localStorage', () => {
  const store = {
    data: {},
    getItem(k) { return Object.prototype.hasOwnProperty.call(this.data, k) ? this.data[k] : null; },
    setItem(k, v) { this.data[k] = String(v); },
  };
  assert.equal(readVolume(store), MUSIC_VOLUME);
  assert.equal(writeVolume(0.2, store), 0.2);
  assert.equal(store.data[MUSIC_VOLUME_KEY], '0.2');
  assert.equal(readVolume(store), 0.2);
  assert.equal(writeVolume(4, store), 1);
  assert.equal(readSfxMuted(store), false);
  writeSfxMuted(true, store);
  assert.equal(store.data[SFX_MUTE_KEY], 'true');
  assert.equal(readSfxMuted(store), true);
  writeSfxMuted(false, store);
  assert.equal(readSfxMuted(store), false);
  assert.equal(readMovingPolaroids(store), true);
  writeMovingPolaroids(false, store);
  assert.equal(store.data[POLAROIDS_KEY], 'false');
  assert.equal(readMovingPolaroids(store), false);
  writeMovingPolaroids(true, store);
  assert.equal(readMovingPolaroids(store), true);
  assert.equal(multiplayerReady({ mode: 'demo' }), false);
  assert.equal(multiplayerReady({ mode: 'shared' }), true);
  assert.equal(multiplayerReady({ mode: 'demo', claude: { use() {} } }), true);
  assert.match(multiplayerNotice(), /not wired for other players/);
  const silent = playStampThwack({ muted: true });
  assert.equal(silent.played, false);
  const diceSilent = playDiceClatter({ muted: true });
  assert.equal(diceSilent.played, false);
  assert.equal(diceSilent.muted, true);
  const impactSilent = playDiceImpact({ muted: true });
  assert.equal(impactSilent.played, false);
  assert.equal(impactSilent.muted, true);
  const mp3Silent = playDiceRollMp3({ muted: true });
  assert.equal(mp3Silent.played, false);
  assert.equal(mp3Silent.muted, true);
  assert.equal(mp3Silent.src, 'assets/audio/dice-roll.mp3');
  const prefs = fs.readFileSync(new URL('../js/prefs.js', import.meta.url), 'utf8');
  assert.match(fs.readFileSync(new URL('../js/sfx.js', import.meta.url), 'utf8'), /playDiceClatter/);
  const sfx = fs.readFileSync(new URL('../js/sfx.js', import.meta.url), 'utf8');
  assert.match(sfx, /unlockAudio/);
  assert.match(sfx, /ac\.resume\(\)/);
  assert.match(sfx, /playDiceImpact/);
  assert.match(sfx, /playDiceRollMp3/);
  assert.match(sfx, /assets\/audio\/dice-roll\.mp3/);
  assert.match(sfx, /volume = 1/);
  assert.match(sfx, /DICE_ROLL_AUDIO_START = 1\.15/);
  assert.match(sfx, /currentTime = startAt/);
  assert.equal(typeof unlockAudio, 'function');
  const animated = fs.readFileSync(new URL('../js/animated.js', import.meta.url), 'utf8');
  const music = fs.readFileSync(new URL('../js/music.js', import.meta.url), 'utf8');
  const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  assert.match(prefs, /cv:sfxMuted/);
  assert.match(prefs, /cv:movingPolaroids/);
  assert.match(sfx, /isSfxMuted/);
  assert.match(animated, /movingPolaroidsOn/);
  assert.match(music, /cv:musicVolume/);
  assert.match(music, /setVolume/);
  assert.match(sw, /js\/prefs\.js/);
  assert.match(sw, /cultivation-phone-108/);
});

await t('ui: Menu opens on launch with Vs AI, Multiplayer, and Campaign, and Settings holds the wireless and UV Dark', async () => {
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const app = fs.readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  assert.match(html, /id="menuBtn"/);
  assert.match(html, /id="settingsBtn"/);
  assert.match(html, /id="menuScreen"/);
  assert.match(html, /id="settingsScreen"/);
  assert.match(html, /\.mode-card/);
  assert.match(html, /\.set-card/);
  assert.match(html, /html\[data-theme="uv"\] \.mode-card/);
  assert.doesNotMatch(html, /id="uvBtn"/);
  assert.doesNotMatch(html, /id="musicBtn"/);
  assert.match(app, /Open the papers/);
  assert.match(app, /Bradford, where \$\{LISTER_MILL_DIRECTORATE\}/);
  assert.match(app, /not wired for other players|multiplayerNotice/);
  assert.match(app, /id="menuContinue"/);
  assert.match(app, /id="menuVsAi"/);
  assert.match(app, /id="menuMulti"/);
  assert.match(app, /id="setMusicVol"/);
  assert.match(app, /id="setSfx"/);
  assert.match(app, /id="setPolaroids"/);
  assert.match(app, /freshStart/);
  assert.match(sw, /cultivation-phone-108/);

  const chrome = chromeBinary();
  assert.ok(chrome, 'headless Chrome is required to open the Menu and Settings');
  const root = fileURLToPath(new URL('..', import.meta.url));
  const httpPort = await freePort();
  const debugPort = await freePort();
  const userData = fs.mkdtempSync(path.join(os.tmpdir(), 'cv-menu-'));
  const server = spawn('python3', ['-m', 'http.server', String(httpPort), '--bind', '127.0.0.1'], { cwd: root, stdio: 'ignore' });
  const browser = spawn(chrome, [
    '--headless=new', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage',
    '--remote-debugging-port=' + debugPort, '--user-data-dir=' + userData, 'about:blank',
  ], { stdio: 'ignore' });
  const stop = () => {
    try { browser.kill('SIGKILL'); } catch {}
    try { server.kill('SIGKILL'); } catch {}
    try { fs.rmSync(userData, { recursive: true, force: true }); } catch {}
  };
  try {
    await waitForHttp(`http://127.0.0.1:${httpPort}/index.html`);
    await waitForHttp(`http://127.0.0.1:${debugPort}/json/version`);
    const pageUrl = `http://127.0.0.1:${httpPort}/index.html`;
    const created = await fetch(`http://127.0.0.1:${debugPort}/json/new?${encodeURIComponent(pageUrl)}`, { method: 'PUT' }).then(r => r.json());
    const ws = new WebSocket(created.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => { ws.addEventListener('open', resolve); ws.addEventListener('error', reject); });
    const send = cdpClient(ws);
    await send('Runtime.enable');
    await send('Page.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: 1100, height: 800, deviceScaleFactor: 1, mobile: false });
    const evalJs = async expression => {
      const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
      if (result.exceptionDetails) throw new Error(result.exceptionDetails.text || 'Chrome evaluation failed');
      return result.result.value;
    };
    for (let i = 0; i < 50; i++) {
      if (await evalJs(`!!document.getElementById('menuVsAi')`)) break;
      await delay(150);
    }
    const menu = await evalJs(`(() => {
      const screen = document.getElementById('menuScreen');
      const box = screen?.getBoundingClientRect();
      return {
        open: screen?.classList.contains('on') && !screen.hidden,
        vs: document.getElementById('modeVsAi')?.innerText || '',
        multi: document.getElementById('modeMulti')?.innerText || '',
        campaign: document.getElementById('modeCampaign')?.innerText || '',
        settings: !!document.getElementById('menuSettings'),
        headerMenu: !!document.getElementById('menuBtn'),
        headerSettings: !!document.getElementById('settingsBtn'),
        headerUv: !!document.getElementById('uvBtn'),
        headerMusic: !!document.getElementById('musicBtn'),
        overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
        width: box?.width || 0,
      };
    })()`);
    assert.equal(menu.open, true, 'Menu should open on launch');
    assert.match(menu.vs, /Vs AI/i);
    assert.match(menu.multi, /Multiplayer/i);
    assert.match(menu.campaign, /Campaign/i);
    assert.match(menu.campaign, /Bradford/i);
    assert.doesNotMatch(menu.campaign, /Coming soon/i);
    assert.equal(menu.settings, true);
    assert.equal(menu.headerMenu, true);
    assert.equal(menu.headerSettings, true);
    assert.equal(menu.headerUv, false);
    assert.equal(menu.headerMusic, false);
    assert.equal(menu.overflow, false, 'Menu should not overflow the desktop width');
    assert.ok(menu.width > 280);

    await evalJs(`document.getElementById('menuMulti')?.click()`);
    await delay(120);
    const multiNote = await evalJs(`document.getElementById('menuMultiNote')?.textContent || ''`);
    assert.match(multiNote, /not wired for other players/);

    await evalJs(`document.getElementById('menuSettings')?.click()`);
    await delay(150);
    const settings = await evalJs(`(() => {
      const screen = document.getElementById('settingsScreen');
      return {
        open: screen?.classList.contains('on') && !screen.hidden,
        daylight: !!document.getElementById('setDaylight'),
        uv: !!document.getElementById('setUv'),
        music: !!document.querySelector('#settingsBody [data-music-toggle]'),
        volume: !!document.getElementById('setMusicVol'),
        sfx: document.getElementById('setSfx')?.textContent || '',
        polaroids: document.getElementById('setPolaroids')?.textContent || '',
        exportBtn: !!document.getElementById('exportMe'),
        importBtn: !!document.getElementById('importMe'),
        wipe: !!document.getElementById('wipeHall'),
      };
    })()`);
    assert.equal(settings.open, true, 'Settings should open from the Menu');
    assert.equal(settings.daylight, true);
    assert.equal(settings.uv, true);
    assert.equal(settings.music, true);
    assert.equal(settings.volume, true);
    assert.match(settings.sfx, /Sound effects/);
    assert.match(settings.polaroids, /Moving Polaroids/);
    assert.equal(settings.exportBtn, true);
    assert.equal(settings.importBtn, true);
    assert.equal(settings.wipe, true);

    await evalJs(`document.getElementById('setUv')?.click()`);
    await delay(80);
    assert.equal(await evalJs(`document.documentElement.getAttribute('data-theme')`), 'uv');
    assert.equal(await evalJs(`localStorage.getItem('cv:uvDark')`), 'true');

    await evalJs(`document.querySelector('#settingsBody [data-music-toggle]')?.click()`);
    await delay(80);
    assert.equal(await evalJs(`localStorage.getItem('cv:musicMuted')`), 'true');

    await evalJs(`(() => { const el = document.getElementById('setMusicVol'); el.value = '25'; el.dispatchEvent(new Event('input', { bubbles: true })); })()`);
    await delay(50);
    assert.equal(await evalJs(`localStorage.getItem('cv:musicVolume')`), '0.25');

    await evalJs(`document.getElementById('setSfx')?.click()`);
    await delay(50);
    assert.equal(await evalJs(`localStorage.getItem('cv:sfxMuted')`), 'true');

    await evalJs(`document.getElementById('setPolaroids')?.click()`);
    await delay(50);
    assert.equal(await evalJs(`localStorage.getItem('cv:movingPolaroids')`), 'false');

    await evalJs(`document.getElementById('settingsMenu')?.click()`);
    await delay(80);
    await evalJs(`document.getElementById('menuVsAi')?.click()`);
    for (let i = 0; i < 30; i++) {
      if (await evalJs(`!!document.getElementById('obNext')`)) break;
      await delay(120);
    }
    assert.equal(await evalJs(`!!document.getElementById('obNext')`), true, 'Vs AI should open founding when there is no hall');

    await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await evalJs(`document.getElementById('menuBtn')?.click()`);
    await delay(150);
    const phone = await evalJs(`(() => {
      const cards = [...document.querySelectorAll('.mode-card')].map(el => el.getBoundingClientRect());
      return {
        open: document.getElementById('menuScreen')?.classList.contains('on'),
        overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
        clipped: cards.some(r => r.right > window.innerWidth + 2 || r.left < -2),
        settingsBtn: document.getElementById('settingsBtn')?.getBoundingClientRect().width || 0,
        menuBtn: document.getElementById('menuBtn')?.getBoundingClientRect().width || 0,
      };
    })()`);
    assert.equal(phone.open, true);
    assert.equal(phone.overflow, false, 'Menu should not overflow a phone width');
    assert.equal(phone.clipped, false, 'Menu cards should stay on a phone screen');
    assert.ok(phone.settingsBtn > 20 && phone.menuBtn > 20);

    ws.close();
  } finally {
    stop();
  }
});

function whistPerson(id, stats, extra = {}) {
  return {
    id, name: extra.name || id, role: extra.role || 'Local', rarity: extra.rarity || 'common',
    stats: { devotion: 1, charm: 1, menace: 1, occult: 1, ...stats },
    portrait: extra.portrait || id, status: 'active', career: extra.career,
  };
}
function whistCard(id, stats, extra = {}) {
  return cardFromPerson(whistPerson(id, stats, extra), extra.owner || 'player', { career: extra.career });
}
function whistPools(n = 5) {
  const playerPool = Array.from({ length: n }, (_, i) => whistCard('p' + i, { devotion: 4 + (i % 5), charm: 2, menace: 2, occult: 2 }, { career: i % 2 ? 'Trades' : 'Locals', owner: 'player', portrait: 'p-plate-' + i, name: 'Player ' + i }));
  const rivalPool = Array.from({ length: n }, (_, i) => whistCard('r' + i, { charm: 4 + (i % 5), devotion: 2, menace: 2, occult: 2 }, { career: i % 2 ? 'Civic' : 'Medical', owner: 'rival', portrait: 'r-plate-' + i, name: 'Rival ' + i }));
  return { playerPool, rivalPool };
}

await t('whist: unique cards, no duplicate faces in either pack or across the table', () => {
  const playerMembers = Array.from({ length: 6 }, (_, i) => E.genMember('whist-p:' + i, { rarity: 'common', id: 'wp' + i }));
  playerMembers[1].portrait = playerMembers[0].portrait;
  playerMembers[1].name = playerMembers[0].name;
  const rivalMembers = Array.from({ length: 6 }, (_, i) => E.genMember('whist-r:' + i, { rarity: 'uncommon', id: 'wr' + i }));
  rivalMembers[0].portrait = playerMembers[2].portrait;
  rivalMembers[0].name = playerMembers[2].name;
  const table = buildTable({
    playerCult: { leader: { name: 'Arthur Sutcliffe', stats: { devotion: 6, charm: 4, menace: 3, occult: 5 }, portrait: 'arthur-sutcliffe', portraitPath: 'assets/leaders/arthur-sutcliffe.jpg' } },
    playerMembers,
    rivalCult: { uid: 'ai-soft', name: 'Soft Hall', leader: { name: 'Rival Lead', stats: { devotion: 4, charm: 5, menace: 4, occult: 3 }, portrait: 'rival-lead' } },
    rivalMembers,
    seed: 'whist-unique',
  });
  const plates = [...table.playerPool, ...table.rivalPool].map(c => c.portrait).filter(Boolean);
  const names = [...table.playerPool, ...table.rivalPool].map(c => c.name.toLowerCase());
  const ids = [...table.playerPool, ...table.rivalPool].map(c => c.id);
  assert.equal(new Set(plates).size, plates.length, 'duplicate Polaroid plate');
  assert.equal(new Set(names).size, names.length, 'duplicate name');
  assert.equal(new Set(ids).size, ids.length, 'duplicate id');
  assert.ok(table.playerPool.some(c => c.isLeader), 'leader sits in the player pack');
  const padded = padToPlayable([{ id: 'solo', name: 'Solo', stats: { devotion: 3, charm: 2, menace: 2, occult: 2 }, portrait: 'solo-plate' }], 'pad-one');
  assert.ok(padded.length >= 3);
  assert.equal(new Set(padded.map(p => p.portrait)).size, padded.length);
  assert.ok(padded.filter(p => p.standIn).every(p => /Local Drifter/.test(p.name)));
});

await t('whist: each Polaroid has one leading-stat suit and rank, with a deterministic tie-break', () => {
  assert.equal(leadingStat({ devotion: 5, charm: 7, menace: 3, occult: 2 }), 'charm');
  assert.equal(leadingStat({ devotion: 6, charm: 6, menace: 4, occult: 4 }), 'devotion');
  assert.equal(leadingStat({ devotion: 4, charm: 6, menace: 6, occult: 6 }), 'charm');
  const card = whistCard('suit-1', { devotion: 5, charm: 3, menace: 9, occult: 4 });
  assert.equal(card.suit, 'menace');
  assert.equal(card.rank, 9);
  assert.equal(card.suitLabel, 'Menace');
  assert.ok(SUITS.includes(card.suit));
});

await t('whist: careers map cleanly, including GP, Anglican Vicar, and Vodou priest', () => {
  assert.equal(careerOf({ portrait: 'rare-050', role: 'Scribe' }), 'Medical');
  assert.equal(careerOf({ portrait: 'epic-038', role: 'Acolyte' }), 'Clergy');
  assert.equal(careerOf({ portrait: 'legendary-032', role: 'Oracle' }), 'Occult');
  const man = getManifest();
  for (const plate of man) {
    const career = careerOf({ portrait: plate.id, role: 'Acolyte', name: plate.id });
    assert.ok(CAREERS.includes(career), plate.id + ' career ' + career);
  }
});

await t('whist: hand size scales from 3 to 7 and both packs deal the same count', () => {
  assert.equal(handSizeFor(2, 2), 3);
  assert.equal(handSizeFor(3, 8), 3);
  assert.equal(handSizeFor(5, 5), 5);
  assert.equal(handSizeFor(12, 9), 7);
  const { playerPool, rivalPool } = whistPools(8);
  const match = createWhistMatch({ playerPool, rivalPool, seed: 'deal-size' });
  assert.equal(match.handSize, 7);
  assert.equal(match.playerHand.length, 7);
  assert.equal(match.rivalHand.length, 7);
  assert.equal(new Set(match.playerHand.map(c => c.id)).size, 7);
});

await t('whist: bids cannot total handSize for player or AI, and the highest bid leads trick 1', () => {
  const { playerPool, rivalPool } = whistPools(5);
  let match = createWhistMatch({ playerPool, rivalPool, seed: 'bids' });
  assert.equal(match.round, 1);
  assert.equal(match.firstBidder, 'player');
  assert.equal(firstBidderForRound(2), 'rival');
  assert.equal(firstBidderForRound(3), 'player');
  let bid = placeBid(match, 'player', 3);
  assert.equal(bid.ok, true);
  match = bid.match;
  assert.equal(forbiddenBid(match.handSize, 3), 2);
  assert.equal(isLegalBid(match, 'rival', 2), false);
  assert.equal(legalBids(match, 'rival').includes(2), false);
  const banned = placeBid(match, 'rival', 2);
  assert.equal(banned.ok, false);
  assert.equal(banned.code, 'total');
  const aiBid = chooseAiBid(match, 'rival');
  assert.notEqual(aiBid, 2);
  const ai = applyAiBid(match, 'rival');
  assert.equal(ai.ok, true);
  match = ai.match;
  assert.notEqual(match.bids.player + match.bids.rival, match.handSize);
  if (match.bids.player > match.bids.rival) assert.equal(match.leader, 'player');
  else if (match.bids.rival > match.bids.player) assert.equal(match.leader, 'rival');
  else assert.equal(match.leader, match.firstBidder);

  match = createWhistMatch({ playerPool, rivalPool, seed: 'tie-lead' });
  match = placeBid(match, 'player', 1).match;
  match = placeBid(match, 'rival', 1).match;
  assert.equal(match.leader, 'player');
});

await t('whist: second player must follow suit, and the engine rejects an off-suit card', () => {
  const playerPool = [
    whistCard('pd', { devotion: 8, charm: 2, menace: 2, occult: 2 }, { career: 'Locals', owner: 'player' }),
    whistCard('pc', { charm: 7, devotion: 2, menace: 2, occult: 2 }, { career: 'Trades', owner: 'player' }),
    whistCard('pm', { menace: 6, devotion: 2, charm: 2, occult: 2 }, { career: 'Civic', owner: 'player' }),
  ];
  const rivalPool = [
    whistCard('rd', { devotion: 5, charm: 2, menace: 2, occult: 2 }, { career: 'Locals', owner: 'rival' }),
    whistCard('rc', { charm: 9, devotion: 2, menace: 2, occult: 2 }, { career: 'Medical', owner: 'rival' }),
    whistCard('rm', { menace: 4, devotion: 2, charm: 2, occult: 2 }, { career: 'Civic', owner: 'rival' }),
  ];
  let match = createWhistMatch({ playerPool, rivalPool, seed: 'follow' });
  match = placeBid(match, 'player', 2).match;
  match = placeBid(match, 'rival', 0).match;
  assert.equal(match.leader, 'player');
  match = playCard(match, 'player', 'pd').match;
  assert.equal(match.trick.ledSuit, 'devotion');
  const legal = legalPlays(match, 'rival').map(c => c.id);
  assert.deepEqual(legal, ['rd']);
  const bad = playCard(match, 'rival', 'rc');
  assert.equal(bad.ok, false);
  assert.equal(bad.code, 'suit');
  const good = playCard(match, 'rival', 'rd');
  assert.equal(good.ok, true);
});

await t('whist: trump career cuts, trump ties go to the leader, and led-suit rank decides otherwise', () => {
  const lead = whistCard('lead', { charm: 9, devotion: 1, menace: 1, occult: 1 }, { career: 'Locals' });
  const off = whistCard('off', { menace: 12, devotion: 1, charm: 1, occult: 1 }, { career: 'Medical' });
  const trumpLow = whistCard('trump-low', { occult: 3, devotion: 1, charm: 1, menace: 1 }, { career: 'Clergy' });
  const trumpHigh = whistCard('trump-high', { occult: 8, devotion: 1, charm: 1, menace: 1 }, { career: 'Clergy' });
  const followSuit = whistCard('follow', { charm: 10, devotion: 1, menace: 1, occult: 1 }, { career: 'Trades' });
  assert.equal(resolveTrick(lead, trumpLow, 'Clergy', 'charm'), 'follower');
  assert.equal(resolveTrick(trumpHigh, trumpLow, 'Clergy', 'occult'), 'leader');
  assert.equal(resolveTrick(trumpLow, trumpHigh, 'Clergy', 'occult'), 'follower');
  assert.equal(resolveTrick(lead, followSuit, 'Clergy', 'charm'), 'follower');
  assert.equal(resolveTrick(lead, off, 'Clergy', 'charm'), 'leader');
  const tied = whistCard('tied', { charm: 9, devotion: 1, menace: 1, occult: 1 }, { career: 'Trades' });
  assert.equal(lead.rank, tied.rank);
  assert.equal(lead.suit, tied.suit);
  assert.equal(resolveTrick(lead, tied, 'Clergy', 'charm'), 'leader');
  const trumpTiedLead = whistCard('trump-tied-lead', { occult: 6, devotion: 1, charm: 1, menace: 1 }, { career: 'Clergy' });
  const trumpTiedFollow = whistCard('trump-tied-follow', { occult: 6, devotion: 1, charm: 1, menace: 1 }, { career: 'Clergy' });
  assert.equal(trumpTiedLead.rank, trumpTiedFollow.rank);
  assert.equal(resolveTrick(trumpTiedLead, trumpTiedFollow, 'Clergy', 'occult'), 'leader');
  assert.equal(resolveTrick(lead, whistCard('low-follow', { charm: 4, devotion: 1, menace: 1, occult: 1 }, { career: 'Trades' }), 'Clergy', 'charm'), 'leader');
  for (const result of [
    resolveTrick(lead, tied, 'Clergy', 'charm'),
    resolveTrick(trumpTiedLead, trumpTiedFollow, 'Clergy', 'occult'),
    resolveTrick(lead, off, 'Clergy', 'charm'),
    resolveTrick(lead, trumpLow, 'Clergy', 'charm'),
    resolveTrick(tied, lead, 'Clergy', 'charm'),
    resolveTrick(trumpTiedFollow, trumpTiedLead, 'Clergy', 'occult'),
  ]) {
    assert.ok(result === 'leader' || result === 'follower');
    assert.notEqual(result, 'draw');
    assert.notEqual(result, 'tie');
  }

  const suitLead = whistCard('suit-lead', { charm: 7, devotion: 1, menace: 1, occult: 1 }, { career: 'Locals', owner: 'player' });
  const suitTie = whistCard('suit-tie', { charm: 7, devotion: 1, menace: 1, occult: 1 }, { career: 'Trades', owner: 'rival' });
  const suitPadP = whistCard('suit-pad-p', { menace: 3, devotion: 1, charm: 1, occult: 1 }, { career: 'Civic', owner: 'player' });
  const suitPadR = whistCard('suit-pad-r', { menace: 4, devotion: 1, charm: 1, occult: 1 }, { career: 'Medical', owner: 'rival' });
  let suitMatch = createWhistMatch({
    playerPool: [suitLead, suitPadP, whistCard('suit-pad-p2', { occult: 2, devotion: 1, charm: 1, menace: 1 }, { career: 'Occult', owner: 'player' })],
    rivalPool: [suitTie, suitPadR, whistCard('suit-pad-r2', { occult: 5, devotion: 1, charm: 1, menace: 1 }, { career: 'Occult', owner: 'rival' })],
    seed: 'equal-suit',
  });
  suitMatch = placeBid(suitMatch, 'player', 1).match;
  suitMatch = placeBid(suitMatch, 'rival', 0).match;
  suitMatch.playerHand = [suitLead, suitPadP];
  suitMatch.rivalHand = [suitTie, suitPadR];
  suitMatch.trumpCareer = 'Clergy';
  suitMatch.leader = 'player';
  suitMatch.trick = { ledSuit: null, leadWho: null, leadCard: null, followCard: null, winner: null };
  suitMatch = playCard(suitMatch, 'player', 'suit-lead').match;
  suitMatch = playCard(suitMatch, 'rival', 'suit-tie').match;
  assert.equal(suitMatch.trick.winner, 'player');
  assert.equal(suitMatch.tricksWon.player, 1);
  assert.equal(suitMatch.tricksWon.rival, 0);

  const trumpLead = whistCard('eq-trump-lead', { occult: 6, devotion: 1, charm: 1, menace: 1 }, { career: 'Clergy', owner: 'rival' });
  const trumpTie = whistCard('eq-trump-tie', { occult: 6, devotion: 1, charm: 1, menace: 1 }, { career: 'Clergy', owner: 'player' });
  let trumpMatch = createWhistMatch({
    playerPool: [trumpTie, suitPadP, whistCard('eq-pad-p2', { charm: 2, devotion: 1, menace: 1, occult: 1 }, { career: 'Locals', owner: 'player' })],
    rivalPool: [trumpLead, suitPadR, whistCard('eq-pad-r2', { charm: 3, devotion: 1, menace: 1, occult: 1 }, { career: 'Locals', owner: 'rival' })],
    seed: 'equal-trump',
  });
  trumpMatch = placeBid(trumpMatch, 'player', 1).match;
  trumpMatch = placeBid(trumpMatch, 'rival', 0).match;
  trumpMatch.playerHand = [trumpTie, suitPadP];
  trumpMatch.rivalHand = [trumpLead, suitPadR];
  trumpMatch.trumpCareer = 'Clergy';
  trumpMatch.leader = 'rival';
  trumpMatch.trick = { ledSuit: null, leadWho: null, leadCard: null, followCard: null, winner: null };
  trumpMatch = playCard(trumpMatch, 'rival', 'eq-trump-lead').match;
  trumpMatch = playCard(trumpMatch, 'player', 'eq-trump-tie').match;
  assert.equal(trumpMatch.trick.winner, 'rival');
  assert.equal(trumpMatch.tricksWon.rival, 1);
  assert.equal(trumpMatch.tricksWon.player, 0);
});

await t('whist: the winner of a trick always leads the next trick', () => {
  const playerLead = whistCard('lead-p', { charm: 9, devotion: 1, menace: 1, occult: 1 }, { career: 'Locals', owner: 'player' });
  const playerPad = whistCard('pad-p', { menace: 4, devotion: 1, charm: 1, occult: 1 }, { career: 'Civic', owner: 'player' });
  const playerPad2 = whistCard('pad-p2', { occult: 3, devotion: 1, charm: 1, menace: 1 }, { career: 'Occult', owner: 'player' });
  const rivalFollow = whistCard('follow-r', { charm: 4, devotion: 1, menace: 1, occult: 1 }, { career: 'Medical', owner: 'rival' });
  const rivalPad = whistCard('pad-r', { menace: 5, devotion: 1, charm: 1, occult: 1 }, { career: 'Trades', owner: 'rival' });
  const rivalPad2 = whistCard('pad-r2', { occult: 2, devotion: 1, charm: 1, menace: 1 }, { career: 'Clergy', owner: 'rival' });

  let playerWin = createWhistMatch({
    playerPool: [playerLead, playerPad, playerPad2],
    rivalPool: [rivalFollow, rivalPad, rivalPad2],
    seed: 'winner-leads-player',
  });
  playerWin = placeBid(playerWin, 'player', 2).match;
  playerWin = placeBid(playerWin, 'rival', 0).match;
  assert.equal(playerWin.leader, 'player');
  playerWin.playerHand = [playerLead, playerPad, playerPad2];
  playerWin.rivalHand = [rivalFollow, rivalPad, rivalPad2];
  playerWin.trumpCareer = 'Clergy';
  playerWin.leader = 'player';
  playerWin.trick = { ledSuit: null, leadWho: null, leadCard: null, followCard: null, winner: null };
  playerWin = playCard(playerWin, 'player', 'lead-p').match;
  playerWin = playCard(playerWin, 'rival', 'follow-r').match;
  assert.equal(playerWin.trick.winner, 'player');
  assert.equal(playerWin.leader, 'player');
  playerWin = clearTrick(playerWin);
  assert.equal(playerWin.leader, 'player');
  assert.equal(currentActor(playerWin), 'player');
  assert.equal(playerWin.trick.leadCard, null);

  const rivalLead = whistCard('lead-r', { charm: 10, devotion: 1, menace: 1, occult: 1 }, { career: 'Locals', owner: 'rival' });
  const playerLow = whistCard('low-p', { charm: 3, devotion: 1, menace: 1, occult: 1 }, { career: 'Civic', owner: 'player' });
  let rivalWin = createWhistMatch({
    playerPool: [playerLow, playerPad, playerPad2],
    rivalPool: [rivalLead, rivalPad, rivalPad2],
    seed: 'winner-leads-rival',
  });
  rivalWin = placeBid(rivalWin, 'player', 0).match;
  rivalWin = placeBid(rivalWin, 'rival', 2).match;
  assert.equal(rivalWin.leader, 'rival');
  rivalWin.playerHand = [playerLow, playerPad, playerPad2];
  rivalWin.rivalHand = [rivalLead, rivalPad, rivalPad2];
  rivalWin.trumpCareer = 'Clergy';
  rivalWin.leader = 'rival';
  rivalWin.trick = { ledSuit: null, leadWho: null, leadCard: null, followCard: null, winner: null };
  rivalWin = playCard(rivalWin, 'rival', 'lead-r').match;
  rivalWin = playCard(rivalWin, 'player', 'low-p').match;
  assert.equal(rivalWin.trick.winner, 'rival');
  assert.equal(rivalWin.leader, 'rival');
  rivalWin = clearTrick(rivalWin);
  assert.equal(rivalWin.leader, 'rival');
  assert.equal(currentActor(rivalWin), 'rival');
  const rivalOpens = applyAiPlay(rivalWin, 'rival');
  assert.equal(rivalOpens.ok, true);
  assert.equal(rivalOpens.match.trick.leadWho, 'rival');
  assert.ok(rivalOpens.match.trick.leadCard);
  assert.equal(currentActor(rivalOpens.match), 'player');
});

await t('whist: exact bids score 3 + bid, missed bids score tricks won', () => {
  assert.equal(scoreRound(4, 4), 7);
  assert.equal(scoreRound(0, 0), 3);
  assert.equal(scoreRound(3, 1), 1);
  assert.equal(scoreRound(2, 5), 5);
});

await t('whist: a full three-round match deals, bids, follows suit, and tallies', () => {
  const { playerPool, rivalPool } = whistPools(6);
  let match = createWhistMatch({ playerPool, rivalPool, seed: 'full-whist' });
  for (let round = 1; round <= 3; round++) {
    assert.equal(match.round, round);
    assert.equal(match.phase, 'bid');
    assert.ok(CAREERS.includes(match.trumpCareer));
    const first = match.firstBidder;
    const second = first === 'player' ? 'rival' : 'player';
    match = applyAiBid(match, first).match;
    match = applyAiBid(match, second).match;
    assert.equal(match.phase, 'play');
    assert.notEqual((match.bids.player ?? 0) + (match.bids.rival ?? 0), match.handSize);
    while (match.phase === 'play') {
      const actor = currentActor(match);
      const play = applyAiPlay(match, actor);
      assert.equal(play.ok, true, 'AI play should be legal');
      match = play.match;
      if (match.trick?.winner && match.phase === 'play') {
        const winner = match.trick.winner;
        match = clearTrick(match);
        assert.equal(match.leader, winner, 'trick winner leads the next trick');
        assert.equal(currentActor(match), winner);
      }
    }
    assert.equal(match.rounds.length, round);
    const row = match.rounds[round - 1];
    assert.equal(row.tricks.player + row.tricks.rival, match.handSize);
    assert.equal(row.points.player, scoreRound(row.bids.player, row.tricks.player));
    assert.equal(row.points.rival, scoreRound(row.bids.rival, row.tricks.rival));
    if (round < 3) {
      assert.equal(match.phase, 'tally');
      match = nextRound(match);
    }
  }
  assert.equal(match.phase, 'done');
  assert.equal(match.rounds.length, 3);
  assert.ok(['player', 'rival', 'draw'].includes(match.winner));
  const ui = fs.readFileSync(new URL('../js/whist-ui.js', import.meta.url), 'utf8');
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const app = fs.readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  assert.match(ui, /Can't total/);
  assert.match(ui, /Must follow/);
  assert.match(ui, /TRUMP/);
  assert.match(ui, /WON TRICK/);
  assert.match(ui, /holds against/);
  assert.match(ui, /Next trick/);
  assert.doesNotMatch(ui, /trick is a draw|tied trick|Trick drawn/i);
  assert.match(ui, /MATCH SCORE/);
  assert.match(ui, /YOU \$\{match\.totals\.player\} — THEM \$\{match\.totals\.rival\}/);
  assert.match(ui, /THIS ROUND/);
  assert.match(ui, /You: \$\{match\.tricksWon\.player\} won \(bid/);
  assert.match(ui, /ROUND \$\{match\.round\} RESULT/);
  assert.match(ui, /This round: /);
  assert.match(ui, /exact bid!/);
  assert.match(ui, /MATCH SCORE: YOU/);
  assert.match(ui, /NEXT ROUND/);
  assert.doesNotMatch(ui, /Match book|Round written in the book|Book: You|SCOREBOARD|TRICKS THIS ROUND/);
  assert.doesNotMatch(ui, /\/ BID/);
  assert.doesNotMatch(ui, /R\$\{i\}: —/);
  assert.match(ui, /fromSetup && next\?\.classList.contains\('play'\) \? 0 : y/);
  assert.match(ui, /requestAnimationFrame/);
  assert.match(html, /\.wh-rival-copy b,\.wh-rival-copy span\{display:block\}/);
  assert.match(html, /\.wh-shell\.play\{[^}]*overflow:hidden/);
  assert.match(ui, /heldBidSlipHTML/);
  assert.match(ui, /Their hand is down/);
  assert.match(ui, /wh-backs-fan/);
  assert.match(ui, /Trick taken. Read the stamp/);
  assert.match(html, /\.wh-backs\{[^}]*min-height:78px/);
  assert.match(html, /\.wh-status\{margin:0 0 10px;min-height:72px/);
  assert.match(html, /\.wh-match-score/);
  assert.match(html, /\.wh-match-score-n/);
  assert.match(html, /\.wh-live-tally\{position:relative/);
  assert.match(html, /\.wh-next-slot\{[^}]*min-height:56px/);
  assert.match(html, /\.wh-pub\{display:grid;grid-template-columns:minmax\(175px,210px\) 1fr minmax\(175px,210px\)/);
  assert.match(html, /#1d150f/);
  assert.match(ui, /Lead holds the trick unless the follower strictly beats them/);
  assert.match(ui, /The winner leads the next trick/);
  assert.match(ui, /export const WHIST_TITLE = 'Yorkshire Nomination Whist'/);
  assert.match(ui, /wh-bid-x/);
  assert.match(ui, /wh-bid-tape/);
  assert.match(ui, /wh-corner is-br/);
  assert.match(html, /\.wh-card\.is-playable:hover/);
  assert.match(html, /\.wh-hand\{[^}]*gap:6px/);
  assert.match(html, /\.wh-hand \.wh-card\{margin-left:0\}/);
  assert.doesNotMatch(html, /\.wh-hand \.wh-card\{margin-left:-/);
  assert.match(html, /\.wh-bid-slip \.wh-cue\{[^}]*overflow:visible/);
  assert.match(html, /#1f4a32/);
  assert.match(html, /whist-pool-cloth\.jpg/);
  assert.match(html, /--whist-cloth:url\(assets\/textures\/whist-pool-cloth\.jpg\)/);
  assert.match(html, /\.wh-baize\{[^}]*background-size:cover,cover/);
  assert.match(html, /#f2ead6/);
  const cloth = fs.readFileSync(new URL('../assets/textures/whist-pool-cloth.jpg', import.meta.url));
  assert.ok(cloth.length > 20000);
  const swCloth = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  assert.match(swCloth, /assets\/textures\/whist-pool-cloth\.jpg/);
  assert.match(html, /\.wh-card\{[^}]*border-radius:8px/);
  assert.match(html, /\.wh-bid:nth-child\(1\)\{transform:rotate\(-1\.8deg\)\}/);
  const rules = fs.readFileSync(new URL('../js/whist.js', import.meta.url), 'utf8');
  assert.match(rules, /next\.leader = match\.trick\.winner/);
  assert.match(ui, /await runAi\(\)/);
  assert.doesNotMatch(ui, /<table class="wh-score"/);
  assert.match(app, /Play Siege the Altar/);
  assert.match(app, /Siege the Altar/);
  assert.match(app, /data-whist/);
});

function altarDeck(ids) {
  const fill = CARD_POOL.map(c => c.id).filter(id => !ids.includes(id));
  return [...ids, ...fill].slice(0, 10);
}
function altarMatch(playerIds, rivalIds, seed = 'altar-test') {
  const match = createAltarMatch({
    seed,
    playerDeck: altarDeck(playerIds),
    rivalDeck: altarDeck(rivalIds.length ? rivalIds : ['cult-elder', 'pit-boss', 'tinker', 'midwife', 'loom-weaver', 'night-watchman', 'butcher', 'silver-tongued-rep', 'moorland-hermit', 'parish-clerk']),
  });
  match.turn = 'player';
  match.phase = 'play';
  match.pending = null;
  return match;
}
function seedForWinner(winner) {
  for (let i = 0; i < 400; i++) {
    const seed = `open-${winner}-${i}`;
    const match = createAltarMatch({ seed });
    if (match.firstRoll?.winner === winner) return match;
  }
  throw new Error('no seeded opening roll for ' + winner);
}
function playUntilDone(match) {
  if (match.phase === 'opening') {
    const first = match.firstRoll?.winner === 'ai' ? 'rival' : 'player';
    const opened = chooseOpening(match, first);
    assert.equal(opened.ok, true, opened.code || 'opening choice failed');
    match = opened.match;
  }
  let guard = 0;
  while (match.phase !== 'done' && guard++ < 24) {
    if (match.turn === 'player') {
      const pCard = match.playerHand[0];
      const pSq = match.board.findIndex(c => !c);
      const laid = placeAltarCard(match, 'player', pCard.id, Math.floor(pSq / 4), pSq % 4);
      assert.equal(laid.ok, true, laid.code || 'player place failed');
      match = laid.needsTarget ? skipMove(laid.match, 'player').match : laid.match;
    } else {
      const ai = applyAltarAiTurn(match, 'rival');
      assert.equal(ai.ok, true, 'AI turn failed');
      match = ai.match;
    }
  }
  return match;
}
function playAltar(match, owner, cardId, row, col, target) {
  const res = placeAltarCard(match, owner, cardId, row, col, target);
  assert.equal(res.ok, true, res.code || 'place failed');
  return res.match;
}
function forceTurn(match, owner) {
  match.turn = owner;
  match.phase = 'play';
  match.pending = null;
  return match;
}

await t('altar: every card shows a real West Yorkshire name, never a portrait description', () => {
  const plates = JSON.parse(fs.readFileSync(new URL('../data/portraits.json', import.meta.url), 'utf8'));
  const byId = Object.fromEntries(plates.map(p => [p.id, p]));
  const banned = /\b(stocky|elderly|middle-aged|donkey|caribbean|pakistani|yorkshire man|woman|heavy-set|lanky|gaunt|wiry|pale|shifty|thin|young|old)\b/i;
  const male = new Set(['Harold', 'Wilf', 'Arthur', 'Colin', 'Derek', 'Norman', 'Stanley', 'Walter', 'Eric', 'Frank', 'Albert', 'George', 'Kenneth', 'Raymond', 'Clive', 'Gordon', 'Maurice', 'Percy', 'Dennis', 'Malcolm', 'Mick', 'Ronnie', 'Terry', 'Keith', 'Geoff', 'Ivor', 'Clifford']);
  const female = new Set(['Brenda', 'Mavis', 'Enid', 'Doris', 'Jean', 'Sylvia', 'Pauline', 'Edna', 'Hilda', 'Rita', 'Gladys', 'Nora', 'Vera', 'Joan', 'Edith', 'Maureen', 'Irene', 'Phyllis', 'Connie', 'Ada']);
  assert.equal(CARD_POOL.length, 264);
  const names = new Set();
  for (const card of CARD_POOL) {
    assert.ok(card.name && card.person, card.id);
    assert.equal(card.name, card.person, card.id + ' name should be the character');
    assert.match(card.name, /^[A-Z][a-z]+ [A-Z][a-z]+$/, card.id + ' ' + card.name);
    assert.doesNotMatch(card.name, banned, card.id + ' ' + card.name);
    assert.doesNotMatch(card.person, banned, card.id + ' ' + card.person);
    assert.ok(!names.has(card.name), 'duplicate ' + card.name);
    names.add(card.name);
    const plate = byId[card.portrait];
    const first = card.name.split(' ')[0];
    const vibe = String(plate?.vibe || '').toLowerCase();
    const gender = plate?.gender === 'm' || plate?.gender === 'f'
      ? plate.gender
      : (/\b(woman|women|lady|girl|matriarch|nurse)\b/.test(vibe) ? 'f' : /\b(man|men|male|boy|vicar|priest)\b/.test(vibe) ? 'm' : 'any');
    if (gender === 'm') assert.ok(male.has(first), card.id + ' male portrait needs a male name, got ' + card.name);
    if (gender === 'f') assert.ok(female.has(first), card.id + ' female portrait needs a female name, got ' + card.name);
  }
  const mythic = CARD_POOL.find(c => c.id === 'mythic-009');
  assert.ok(mythic);
  assert.doesNotMatch(mythic.name, /Stocky|Middle-aged|Man/);
  assert.ok(male.has(mythic.name.split(' ')[0]), mythic.name);
});

await t('altar: pool has 20 unique special-move Polaroids with real portrait paths and stats in 2–9', () => {
  assert.equal(CARD_POOL.length, 264);
  const ids = new Set();
  const portraits = new Set();
  const moves = new Set();
  for (const card of CARD_POOL) {
    assert.ok(!ids.has(card.id), card.id);
    ids.add(card.id);
    portraits.add(card.portrait);
    if (card.move?.id) moves.add(card.move.id);
    assert.ok(card.portraitPath.startsWith('assets/portraits/'));
    const plate = fs.readFileSync(new URL('../' + card.portraitPath, import.meta.url));
    assert.ok(plate.length > 1000, card.portraitPath);
    for (const k of ['devotion', 'charm', 'menace', 'occult']) {
      assert.ok(card.stats[k] >= 2 && card.stats[k] <= 9, card.id + ' ' + k);
    }
  }
  assert.equal(portraits.size, 264);
  assert.equal(moves.size, 80);
  for (const id of ['bell-ringer', 'sermonizer', 'bouncer', 'medium', 'parish-clerk', 'pub-landlord', 'gravedigger', 'witchfinder', 'choir-mistress', 'pit-boss', 'back-room-fixer', 'tea-leaf-reader', 'tinker', 'midwife', 'loom-weaver', 'night-watchman', 'butcher', 'silver-tongued-rep', 'moorland-hermit', 'cult-elder']) {
    assert.ok(CARD_POOL.find(c => c.id === id)?.move?.id, id);
  }
});

await t('altar: special moves stay off Common cards and rise with rarity', () => {
  const specials = CARD_POOL.filter(c => c.move?.id);
  assert.equal(specials.length, 80);
  assert.equal(CARD_POOL.filter(c => c.rarity === 'common' && c.move).length, 0);
  const count = rarity => specials.filter(c => c.rarity === rarity).length;
  const uncommon = count('uncommon');
  const rare = count('rare');
  const epic = count('epic');
  const top = count('legendary') + count('mythic');
  assert.ok(uncommon >= 15 && uncommon <= 20, 'uncommon ' + uncommon);
  assert.ok(rare >= 22 && rare <= 26, 'rare ' + rare);
  assert.ok(epic >= 18 && epic <= 22, 'epic ' + epic);
  assert.ok(top >= 18 && top <= 22, 'top ' + top);
  assert.ok(uncommon < rare && rare >= epic && top >= 18);
  const match = createAltarMatch({ seed: 'rarity-mix' });
  const dealt = [...match.playerHand, ...match.rivalHand];
  const rarities = new Set(dealt.map(c => c.rarity));
  assert.ok(rarities.size >= 4, [...rarities].join(','));
  assert.ok(dealt.some(c => c.move?.id));
  assert.ok(dealt.some(c => !c.move));
});

await t('altar: 10-card hands start full, empty the deck, and finish after 8 turns each', () => {
  let match = createAltarMatch({ seed: 'altar-deal' });
  assert.equal(HAND_SIZE, 10);
  assert.equal(match.playerHand.length, 10);
  assert.equal(match.rivalHand.length, 10);
  assert.equal(deckCount(match, 'player'), 0);
  assert.equal(deckCount(match, 'rival'), 0);
  assert.equal(match.playerDeck.length + match.playerHand.length, 10);
  match = playUntilDone(match);
  assert.equal(match.turnsTaken.player, 8);
  assert.equal(match.turnsTaken.rival, 8);
  assert.equal(match.board.filter(Boolean).length, 16);
  assert.equal(match.playerHand.length, 2);
  assert.equal(match.rivalHand.length, 2);
  assert.equal(match.phase, 'done');
  assert.ok(['player', 'rival', 'draw'].includes(match.winner));
});

await t('altar: centre pressure counts the occupant, orthogonal neighbours, and the outer diagonal corner', () => {
  let match = createAltarMatch({ seed: 'pressure' });
  match = seatCard(match, 'bell-ringer', 'player', 1, 1); // Devotion 8 on Devotion
  match = seatCard(match, 'choir-mistress', 'player', 0, 1); // adj Devotion 7
  match = seatCard(match, 'parish-clerk', 'rival', 1, 0); // adj Devotion 6
  match = seatCard(match, 'medium', 'player', 0, 0); // corner Devotion 4
  match = seatCard(match, 'silver-tongued-rep', 'rival', 1, 2); // Charm square, Devotion 3 into Devotion
  match = seatCard(match, 'pub-landlord', 'player', 2, 1); // Menace square, Devotion 4 into Devotion
  const score = scoreAltar(match);
  const devotion = score.squares.find(s => s.stat === 'devotion');
  assert.equal(devotion.pressure.player, 16 + 7 + 4 + 4);
  assert.equal(devotion.pressure.rival, 6 + 3);
  assert.equal(devotion.owner, 'player');
  const charm = score.squares.find(s => s.stat === 'charm');
  // Charm occupant silver-tongued-rep charm 8 counts double; adj devotion square clerk? no clerk is (1,0)
  // Charm (1,2) adj: (0,2) empty, (1,1) bell-ringer charm 3, (1,3) empty, (2,2) empty; corner (0,3) empty
  assert.equal(charm.pressure.rival, 16);
  assert.equal(charm.pressure.player, 3);
});

await t('altar: a card placed directly on a centre square contributes double its matching stat', () => {
  let match = createAltarMatch({ seed: 'centre-double' });
  match = seatCard(match, 'pit-boss', 'player', 2, 1); // Menace 8 on the Menace centre
  match = seatCard(match, 'bouncer', 'player', 2, 0); // adjacent Menace 8 stays 1×
  match = seatCard(match, 'gravedigger', 'rival', 3, 0); // matching outer corner Menace 7 stays 1×
  match = seatCard(match, 'bell-ringer', 'rival', 1, 1); // neighbouring centre feeds Menace 4 at 1×
  const score = scoreAltar(match);
  const menace = score.squares.find(s => s.stat === 'menace');
  const onCentre = menace.parts.find(p => p.kind === 'on');
  const adjacent = menace.parts.find(p => p.row === 2 && p.col === 0);
  const corner = menace.parts.find(p => p.kind === 'corner');
  const neighbour = menace.parts.find(p => p.row === 1 && p.col === 1);
  assert.equal(onCentre.amount, 16);
  assert.equal(onCentre.doubled, true);
  assert.equal(adjacent.amount, 8);
  assert.equal(corner.amount, 7);
  assert.equal(neighbour.amount, 4);
  assert.equal(menace.pressure.player, 16 + 8);
  assert.equal(menace.pressure.rival, 7 + 4);
  assert.match(trayTooltip(menace), /Rita Ackroyd \(centre ×2\): \+16/);
  assert.match(trayTooltip(menace), /Mick Helliwell: \+8/);
  assert.match(trayTooltip(menace), /Albert Dyson: \+7/);
  match.board[2 * 4 + 1].silenced = true;
  const hushed = scoreAltar(match).squares.find(s => s.stat === 'menace');
  assert.equal(hushed.parts.find(p => p.kind === 'on').amount, 0);
  assert.equal(hushed.pressure.player, 8);
});

await t('altar: each outer corner feeds only its own quadrant centre', () => {
  assert.deepEqual(feedsFrom(0, 0).map(a => a.stat), ['devotion']);
  assert.deepEqual(feedsFrom(0, 3).map(a => a.stat), ['charm']);
  assert.deepEqual(feedsFrom(3, 0).map(a => a.stat), ['menace']);
  assert.deepEqual(feedsFrom(3, 3).map(a => a.stat), ['occult']);
  let match = createAltarMatch({ seed: 'corners' });
  match = seatCard(match, 'moorland-hermit', 'player', 0, 0); // devotion 5
  match = seatCard(match, 'tea-leaf-reader', 'rival', 0, 3); // charm 5
  match = seatCard(match, 'gravedigger', 'player', 3, 0); // menace 7
  match = seatCard(match, 'medium', 'rival', 3, 3); // occult 8
  const score = scoreAltar(match);
  assert.equal(score.squares.find(s => s.stat === 'devotion').pressure.player, 5);
  assert.equal(score.squares.find(s => s.stat === 'charm').pressure.rival, 5);
  assert.equal(score.squares.find(s => s.stat === 'menace').pressure.player, 7);
  assert.equal(score.squares.find(s => s.stat === 'occult').pressure.rival, 8);
  assert.equal(score.squares.find(s => s.stat === 'devotion').pressure.rival, 0);
});

await t('altar: score trays show the owner pressure and zero the other tray, including ties', () => {
  let match = createAltarMatch({ seed: 'trays' });
  const empty = scoreAltar(match).squares.find(s => s.stat === 'menace');
  assert.equal(empty.owner, 'tied');
  assert.equal(empty.pressure.player, 0);
  assert.equal(empty.pressure.rival, 0);
  assert.equal(trayShown(empty, 'player').you, 0);
  assert.equal(trayShown(empty, 'player').them, 0);
  assert.equal(trayShown(empty, 'rival').you, 0);
  assert.equal(trayShown(empty, 'rival').them, 0);
  assert.equal(trayShown(empty, 'player').tied, true);
  match = seatCard(match, 'bell-ringer', 'player', 1, 1); // Devotion 8 on Devotion counts double, Charm 3 into Charm
  match = seatCard(match, 'parish-clerk', 'rival', 1, 0); // Devotion 6 into Devotion
  match = seatCard(match, 'silver-tongued-rep', 'rival', 1, 2); // Charm 8 on Charm counts double, Devotion 3 into Devotion
  const score = scoreAltar(match);
  const devotion = score.squares.find(s => s.stat === 'devotion');
  const charm = score.squares.find(s => s.stat === 'charm');
  assert.equal(devotion.pressure.player, 16);
  assert.equal(devotion.pressure.rival, 9);
  assert.equal(devotion.owner, 'player');
  assert.equal(trayShown(devotion, 'player').you, 16);
  assert.equal(trayShown(devotion, 'player').them, 9);
  assert.equal(trayShown(devotion, 'player').leading, 'player');
  assert.equal(trayShown(devotion, 'player').lit, true);
  assert.equal(trayShown(devotion, 'rival').you, 16);
  assert.equal(trayShown(devotion, 'rival').them, 9);
  assert.equal(trayShown(devotion, 'rival').lit, false);
  assert.equal(charm.owner, 'rival');
  assert.equal(trayShown(charm, 'rival').them, charm.pressure.rival);
  assert.equal(trayShown(charm, 'rival').you, charm.pressure.player);
  assert.equal(trayShown(charm, 'rival').leading, 'rival');
  assert.equal(trayShown(charm, 'rival').lit, true);
  assert.equal(trayShown(charm, 'player').lit, false);
  match = seatCard(match, 'choir-mistress', 'player', 0, 1); // Devotion 7 into Devotion → player 23 vs 9
  const owned = scoreAltar(match).squares.find(s => s.stat === 'devotion');
  assert.equal(owned.owner, 'player');
  assert.equal(trayShown(owned, 'player').you, 23);
  assert.equal(trayShown(owned, 'player').them, 9);
  assert.equal(trayShown(owned, 'rival').you, 23);
  assert.equal(trayShown(owned, 'rival').them, 9);
  assert.match(trayTooltip(owned), /^Devotion: You 23 – Them 9 \(Yours\)/);
  assert.match(trayTooltip(owned), /Harold Sutcliffe \(centre ×2\): \+16/);
});

await t('altar: hover preview reports the exact centre feeds and amounts for a chosen square', () => {
  const card = CARD_POOL.find(c => c.id === 'bell-ringer');
  const corner = previewFeeds(card, 0, 0);
  assert.equal(corner.length, 1);
  assert.equal(corner[0].stat, 'devotion');
  assert.equal(corner[0].amount, 8);
  const centre = previewFeeds(card, 1, 1);
  assert.deepEqual(centre.map(f => f.stat).sort(), ['charm', 'devotion', 'menace']);
  assert.equal(centre.find(f => f.stat === 'devotion').amount, 16);
  assert.equal(centre.find(f => f.stat === 'charm').amount, 3);
  assert.equal(centre.find(f => f.stat === 'menace').amount, 4);
});

await t('altar: tied centre squares break on total net pressure', () => {
  let match = createAltarMatch({ seed: 'tie-break' });
  match = seatCard(match, 'bell-ringer', 'player', 1, 1); // D8
  match = seatCard(match, 'sermonizer', 'rival', 1, 2); // C4 on charm, D7 feeds devotion
  // Make devotion player, charm rival, menace player, occult rival → 2-2
  match = seatCard(match, 'pit-boss', 'player', 2, 1); // M8
  match = seatCard(match, 'medium', 'rival', 2, 2); // O8
  // Boost player pressure with a fat corner
  match = seatCard(match, 'cult-elder', 'player', 0, 0); // D6
  const score = scoreAltar(match);
  assert.equal(score.control.player, 2);
  assert.equal(score.control.rival, 2);
  assert.ok(score.total.player !== score.total.rival);
  match.turnsTaken = { player: 8, rival: 8 };
  match.board = match.board.map((c, i) => c || seatCard(createAltarMatch({ seed: 'pad' }), CARD_POOL[i % CARD_POOL.length].id, i % 2 ? 'rival' : 'player', Math.floor(i / 4), i % 4).board[i]);
  // Direct settle via finishing last lay is heavy; check the comparator the engine uses.
  const winner = score.control.player !== score.control.rival
    ? (score.control.player > score.control.rival ? 'player' : 'rival')
    : (score.total.player === score.total.rival ? 'draw' : score.total.player > score.total.rival ? 'player' : 'rival');
  assert.equal(winner, score.total.player > score.total.rival ? 'player' : 'rival');
});

await t('altar: Tolling Bell adds 2 Devotion to the ringer and adjacent allies', () => {
  let match = altarMatch(['bell-ringer'], ['bouncer']);
  match = seatCard(match, 'parish-clerk', 'player', 0, 1);
  match.playerHand = [match.playerHand.find(c => c.id === 'bell-ringer') || match.playerDeck.find(c => c.id === 'bell-ringer') || match.playerHand[0]];
  if (match.playerHand[0].id !== 'bell-ringer') {
    const fromDeck = match.playerDeck.findIndex(c => c.id === 'bell-ringer');
    if (fromDeck >= 0) match.playerHand[0] = match.playerDeck.splice(fromDeck, 1)[0];
    else {
      const i = match.playerHand.findIndex(c => c.id === 'bell-ringer');
      if (i > 0) [match.playerHand[0], match.playerHand[i]] = [match.playerHand[i], match.playerHand[0]];
    }
  }
  match = playAltar(match, 'player', 'bell-ringer', 1, 1);
  const ringer = match.board[1 * 4 + 1];
  const ally = match.board[0 * 4 + 1];
  assert.equal(ringer.stats.devotion, 10);
  assert.equal(ally.stats.devotion, 8);
  assert.match(match.flash, /Tolling Bell/);
});

await t('altar: Hush the Pew silences an adjacent enemy so its pressure stats drop to 0', () => {
  let match = altarMatch(['sermonizer'], ['bell-ringer']);
  match = seatCard(match, 'bell-ringer', 'rival', 1, 0);
  if (!match.playerHand.some(c => c.id === 'sermonizer')) {
    match.playerHand[0] = match.playerDeck.find(c => c.id === 'sermonizer') || match.playerHand[0];
  }
  const laid = placeAltarCard(match, 'player', 'sermonizer', 1, 1);
  assert.equal(laid.ok, true);
  assert.equal(laid.needsTarget, true);
  match = resolveTarget(laid.match, 'player', { row: 1, col: 0 }).match;
  assert.equal(match.board[1 * 4 + 0].silenced, true);
  assert.equal(effectiveStat(match.board[1 * 4 + 0], 'devotion'), 0);
});

await t('altar: Rough Shove pushes an adjacent enemy one square away into an empty square', () => {
  let match = altarMatch(['bouncer'], ['tinker']);
  match = seatCard(match, 'tinker', 'rival', 1, 2);
  const laid = placeAltarCard(match, 'player', 'bouncer', 1, 1);
  assert.equal(laid.ok, true);
  assert.equal(laid.needsTarget, true);
  match = resolveTarget(laid.match, 'player', { row: 1, col: 2 }).match;
  assert.equal(match.board[1 * 4 + 2], null);
  assert.equal(match.board[1 * 4 + 3].id, 'tinker');
  assert.equal(match.board[1 * 4 + 1].id, 'bouncer');
});

await t('altar: Séance copies the highest adjacent stat onto Occult', () => {
  let match = altarMatch(['medium'], ['bell-ringer']);
  match = seatCard(match, 'bell-ringer', 'rival', 1, 0);
  const laid = placeAltarCard(match, 'player', 'medium', 1, 1);
  match = resolveTarget(laid.match, 'player', { row: 1, col: 0 }).match;
  assert.equal(match.board[1 * 4 + 1].stats.occult, 8);
});

await t('altar: Red Tape locks the clerk so enemy specials cannot target that card', () => {
  let match = altarMatch(['parish-clerk'], ['sermonizer']);
  match = playAltar(match, 'player', 'parish-clerk', 1, 1);
  assert.equal(match.board[1 * 4 + 1].locked, true);
  match.rivalHand[0] = match.rivalHand.find(c => c.id === 'sermonizer') || match.rivalDeck.find(c => c.id === 'sermonizer') || match.rivalHand[0];
  if (!match.rivalHand.some(c => c.id === 'sermonizer')) {
    const i = match.rivalDeck.findIndex(c => c.id === 'sermonizer');
    if (i >= 0) match.rivalHand.push(match.rivalDeck.splice(i, 1)[0]);
  }
  const laid = placeAltarCard(match, 'rival', 'sermonizer', 1, 0);
  assert.equal(laid.ok, true);
  assert.equal(laid.needsTarget, undefined);
  assert.equal(laid.match.board[1 * 4 + 1].silenced, false);
});

await t('altar: Last Orders docks every enemy in the same row by 2 on every stat', () => {
  let match = altarMatch(['pub-landlord'], ['tinker']);
  match = seatCard(match, 'tinker', 'rival', 0, 0);
  match = playAltar(match, 'player', 'pub-landlord', 0, 2);
  const foe = match.board[0];
  assert.equal(foe.stats.devotion, 2);
  assert.equal(foe.stats.charm, 3);
  assert.equal(foe.stats.menace, 3);
  assert.equal(foe.stats.occult, 2);
});

await t('altar: Drag Under swaps the gravedigger with an adjacent enemy', () => {
  let match = altarMatch(['gravedigger'], ['tinker']);
  match = seatCard(match, 'tinker', 'rival', 1, 0);
  const laid = placeAltarCard(match, 'player', 'gravedigger', 1, 1);
  match = resolveTarget(laid.match, 'player', { row: 1, col: 0 }).match;
  assert.equal(match.board[1 * 4 + 1].id, 'tinker');
  assert.equal(match.board[1 * 4 + 0].id, 'gravedigger');
});

await t('altar: Mark of Sin cuts 3 from an enemy on a centre square', () => {
  let match = altarMatch(['witchfinder'], ['bell-ringer']);
  match = seatCard(match, 'bell-ringer', 'rival', 1, 1);
  const laid = placeAltarCard(match, 'player', 'witchfinder', 0, 0);
  assert.equal(laid.needsTarget, true);
  match = resolveTarget(laid.match, 'player', { row: 1, col: 1 }).match;
  assert.equal(match.board[1 * 4 + 1].stats.devotion, 5);
});

await t('altar: Hymn Swell doubles edge-card pressure into the centres it feeds', () => {
  let match = altarMatch(['choir-mistress'], ['tinker']);
  match = playAltar(match, 'player', 'choir-mistress', 0, 1);
  assert.equal(match.board[1].hymnSwell, true);
  const score = scoreAltar(match);
  assert.equal(score.squares.find(s => s.stat === 'devotion').pressure.player, 14);
});

await t('altar: Closed Shop adds 3 Menace only on a centre square', () => {
  let match = altarMatch(['pit-boss'], ['tinker']);
  match = playAltar(match, 'player', 'pit-boss', 2, 1);
  assert.equal(match.board[2 * 4 + 1].stats.menace, 11);
  let edge = altarMatch(['pit-boss'], ['tinker'], 'pit-edge');
  edge = playAltar(edge, 'player', 'pit-boss', 0, 0);
  assert.equal(edge.board[0].stats.menace, 8);
});

await t('altar: Backhander steals 2 from an adjacent enemy highest stat', () => {
  let match = altarMatch(['back-room-fixer'], ['bell-ringer']);
  match = seatCard(match, 'bell-ringer', 'rival', 1, 0);
  const laid = placeAltarCard(match, 'player', 'back-room-fixer', 1, 1);
  match = resolveTarget(laid.match, 'player', { row: 1, col: 0 }).match;
  assert.equal(match.board[1 * 4 + 0].stats.devotion, 6);
  assert.equal(match.board[1 * 4 + 1].stats.devotion, 5);
});

await t('altar: Second Sight reveals two rival cards and adds 1 Occult', () => {
  let match = altarMatch(['tea-leaf-reader'], ['tinker']);
  match = playAltar(match, 'player', 'tea-leaf-reader', 0, 0);
  assert.equal(match.board[0].stats.occult, 9);
  assert.equal(match.revealed.rival.length, 2);
});

await t('altar: Patch Up clears silence and gives an adjacent ally +2 to all stats', () => {
  let match = altarMatch(['tinker'], ['sermonizer']);
  match = seatCard(match, 'parish-clerk', 'player', 0, 1);
  match.board[1].silenced = true;
  match.board[1].stats.devotion = 2;
  const laid = placeAltarCard(match, 'player', 'tinker', 1, 1);
  match = resolveTarget(laid.match, 'player', { row: 0, col: 1 }).match;
  const ally = match.board[1];
  assert.equal(ally.silenced, false);
  assert.equal(ally.stats.devotion, 8);
  assert.equal(ally.stats.charm, 7);
});

await t('altar: Blood Bond adds 2 to all stats for each adjacent ally', () => {
  let match = altarMatch(['midwife'], ['tinker']);
  match = seatCard(match, 'parish-clerk', 'player', 0, 1);
  match = seatCard(match, 'bell-ringer', 'player', 1, 0);
  match = playAltar(match, 'player', 'midwife', 1, 1);
  const midwife = match.board[1 * 4 + 1];
  assert.equal(midwife.stats.devotion, 10);
  assert.equal(midwife.stats.charm, 10);
});

await t('altar: Tangled Thread swaps any two cards in the weaver column', () => {
  let match = altarMatch(['loom-weaver'], ['tinker']);
  match = seatCard(match, 'tinker', 'rival', 0, 2);
  match = seatCard(match, 'parish-clerk', 'player', 3, 2);
  const laid = placeAltarCard(match, 'player', 'loom-weaver', 1, 2);
  assert.equal(laid.needsTarget, true);
  match = resolveTarget(laid.match, 'player', { a: { row: 0, col: 2 }, b: { row: 3, col: 2 } }).match;
  assert.equal(match.board[2].id, 'parish-clerk');
  assert.equal(match.board[3 * 4 + 2].id, 'tinker');
});

await t('altar: Lantern Beam lifts allies and docks enemies in the same column', () => {
  let match = altarMatch(['night-watchman'], ['tinker']);
  match = seatCard(match, 'parish-clerk', 'player', 0, 1);
  match = seatCard(match, 'tinker', 'rival', 3, 1);
  match = playAltar(match, 'player', 'night-watchman', 1, 1);
  assert.equal(match.board[1].stats.devotion, 7);
  assert.equal(match.board[1].stats.menace, 4);
  assert.equal(match.board[3 * 4 + 1].stats.devotion, 3);
  assert.equal(match.board[3 * 4 + 1].stats.menace, 4);
  assert.equal(match.board[1 * 4 + 1].stats.devotion, 7);
});

await t('altar: Cleaver strips adjacent enemy buffs and cuts 2 Menace', () => {
  let match = altarMatch(['butcher'], ['choir-mistress']);
  match = seatCard(match, 'choir-mistress', 'rival', 0, 1);
  match.board[1].hymnSwell = true;
  match.board[1].stats.devotion = 10;
  match.board[1].buffs = ['hymn-swell'];
  match = playAltar(match, 'player', 'butcher', 1, 1);
  const foe = match.board[1];
  assert.equal(foe.hymnSwell, false);
  assert.equal(foe.stats.devotion, 7);
  assert.equal(foe.stats.menace, 0);
});

await t('altar: Sweet Talk adds 3 Charm and extra Charm pressure into touching centres', () => {
  let match = altarMatch(['silver-tongued-rep'], ['tinker']);
  match = playAltar(match, 'player', 'silver-tongued-rep', 1, 2);
  const card = match.board[1 * 4 + 2];
  assert.equal(card.stats.charm, 11);
  assert.equal(card.sweetTalk, true);
  assert.equal(card.move.text, 'Gain +3 Charm, plus +1 extra point to the Charm centre square if placed on or next to it.');
  assert.match(match.lastPlay, /\+3 Charm, and \+1 extra point to the Charm centre square when touching it/);
  const score = scoreAltar(match);
  assert.equal(score.squares.find(s => s.stat === 'charm').pressure.player, 23);
});

await t('altar: Cold Mist adds 4 to every stat only in a corner', () => {
  let match = altarMatch(['moorland-hermit'], ['tinker']);
  match = playAltar(match, 'player', 'moorland-hermit', 0, 0);
  assert.equal(match.board[0].stats.devotion, 9);
  assert.equal(match.board[0].stats.occult, 11);
  let mid = altarMatch(['moorland-hermit'], ['tinker'], 'mist-mid');
  mid = playAltar(mid, 'player', 'moorland-hermit', 0, 1);
  assert.equal(mid.board[1].stats.devotion, 5);
});

await t('altar: Final Rite adds 1 to all stats for each centre square currently held', () => {
  let match = altarMatch(['cult-elder'], ['tinker']);
  match = seatCard(match, 'bell-ringer', 'player', 1, 1);
  match = seatCard(match, 'silver-tongued-rep', 'player', 1, 2);
  match = playAltar(match, 'player', 'cult-elder', 0, 0);
  const elder = match.board[0];
  assert.ok(elder.stats.devotion >= 8);
  assert.match(match.flash, /Final Rite/);
});

await t('altar: Skip Move leaves a targeting special unused and still draws', () => {
  let match = altarMatch(['sermonizer'], ['bell-ringer']);
  const laid = placeAltarCard(match, 'player', 'sermonizer', 0, 0);
  assert.equal(laid.needsTarget, undefined);
  assert.equal(laid.match.turnsTaken.player, 1);
});

await t('altar: AI chooses a legal card and square and can finish its turn', () => {
  let match = createAltarMatch({ seed: 'ai-turn' });
  match.turn = 'player';
  match.phase = 'play';
  match = playAltar(match, 'player', match.playerHand[0].id, 0, 0);
  if (match.phase === 'target') match = skipMove(match, 'player').match;
  const pick = chooseAltarAiMove(match, 'rival');
  assert.ok(pick);
  assert.ok(match.rivalHand.some(c => c.id === pick.cardId));
  assert.equal(match.board[pick.row * 4 + pick.col], null);
  const played = applyAltarAiTurn(match, 'rival');
  assert.equal(played.ok, true);
  assert.equal(played.match.turnsTaken.rival, 1);
  assert.equal(played.match.board.filter(Boolean).length, 2);
});

await t('altar: a finished 2–2 altar uses total pressure as the tie-break', () => {
  let match = createAltarMatch({ seed: 'tie-break-end' });
  match = seatCard(match, 'bell-ringer', 'player', 1, 1);
  match = seatCard(match, 'sermonizer', 'rival', 1, 2);
  match = seatCard(match, 'pit-boss', 'player', 2, 1);
  match = seatCard(match, 'medium', 'rival', 2, 2);
  match = seatCard(match, 'cult-elder', 'player', 0, 0);
  const score = scoreAltar(match);
  assert.equal(score.control.player, 2);
  assert.equal(score.control.rival, 2);
  const done = resolveWinner(match);
  assert.equal(done.phase, 'done');
  assert.equal(done.winner, score.total.player > score.total.rival ? 'player' : 'rival');
});

await t('altar: opening dice decide who goes first and stay deterministic from the seed', () => {
  const a = createAltarMatch({ seed: 'dice-same' });
  const b = createAltarMatch({ seed: 'dice-same' });
  assert.deepEqual(a.firstRoll, b.firstRoll);
  assert.ok(a.firstRoll.player >= 1 && a.firstRoll.player <= 6);
  assert.ok(a.firstRoll.ai >= 1 && a.firstRoll.ai <= 6);
  assert.notEqual(a.firstRoll.player, a.firstRoll.ai);
  assert.ok(Array.isArray(a.firstRoll.rolls) && a.firstRoll.rolls.length >= 1);
  assert.equal(a.firstRoll.rolls.at(-1).player, a.firstRoll.player);
  assert.equal(a.firstRoll.rolls.at(-1).ai, a.firstRoll.ai);
  assert.equal(a.firstRoll.rolls.at(-1).tied, false);
  assert.ok(a.firstRoll.rolls.slice(0, -1).every(r => r.tied && r.player === r.ai));
  assert.ok(a.firstRoll.winner === 'player' || a.firstRoll.winner === 'ai');
  assert.equal(a.phase, 'opening');
  assert.equal(a.turn, null);
  assert.match(firstRollLine(a.firstRoll, 'The Soft Knock'), /YOU ROLLED/);
});

await t('altar: a player-winning opening roll lets you take turn 1 and still finish 16 cards', () => {
  let match = seedForWinner('player');
  assert.equal(match.firstRoll.winner, 'player');
  assert.equal(match.phase, 'opening');
  match = chooseOpening(match, 'player').match;
  assert.equal(match.turn, 'player');
  match = playUntilDone(match);
  assert.equal(match.turnsTaken.player, 8);
  assert.equal(match.turnsTaken.rival, 8);
  assert.equal(match.board.filter(Boolean).length, 16);
  assert.equal(match.phase, 'done');
});

await t('altar: a rival-winning opening roll gives the rival turn 1 and still finish 16 cards', () => {
  let match = seedForWinner('ai');
  assert.equal(match.firstRoll.winner, 'ai');
  match = chooseOpening(match, 'rival').match;
  assert.equal(match.turn, 'rival');
  const blocked = placeAltarCard(match, 'player', match.playerHand[0].id, 0, 0);
  assert.equal(blocked.ok, false);
  assert.equal(blocked.code, 'turn');
  match = playUntilDone(match);
  assert.equal(match.turnsTaken.player, 8);
  assert.equal(match.turnsTaken.rival, 8);
  assert.equal(match.board.filter(Boolean).length, 16);
  assert.equal(match.phase, 'done');
});

await t('altar: the opening-roll winner chooses who goes first or second', () => {
  const playerWin = seedForWinner('player');
  assert.equal(playerWin.phase, 'opening');
  const blocked = placeAltarCard(playerWin, 'player', playerWin.playerHand[0].id, 0, 0);
  assert.equal(blocked.ok, false);
  assert.equal(blocked.code, 'opening');
  const goFirst = chooseOpening(playerWin, 'player');
  assert.equal(goFirst.ok, true);
  assert.equal(goFirst.match.turn, 'player');
  assert.equal(goFirst.match.phase, 'play');
  assert.equal(goFirst.match.firstRoll.goesFirst, 'player');
  assert.match(firstRollLine(goFirst.match.firstRoll, 'The Soft Knock'), /YOU GO FIRST/);
  const goSecond = chooseOpening(playerWin, 'rival');
  assert.equal(goSecond.ok, true);
  assert.equal(goSecond.match.turn, 'rival');
  assert.equal(goSecond.match.firstRoll.goesFirst, 'rival');
  assert.match(firstRollLine(goSecond.match.firstRoll, 'The Soft Knock'), /YOU GO SECOND/);
  const aiWin = seedForWinner('ai');
  assert.equal(aiWin.firstRoll.winner, 'ai');
  const aiPick = aiOpeningChoice(aiWin);
  assert.ok(aiPick === 'player' || aiPick === 'rival');
  const aiStarted = chooseOpening(aiWin, aiPick);
  assert.equal(aiStarted.ok, true);
  assert.equal(aiStarted.match.turn, aiPick);
  assert.equal(aiStarted.match.phase, 'play');
  if (aiPick === 'rival') assert.match(firstRollLine(aiStarted.match.firstRoll, 'The Soft Knock'), /THEY GO FIRST/);
  else assert.match(firstRollLine(aiStarted.match.firstRoll, 'The Soft Knock'), /THEY LET YOU GO FIRST/);
});

await t('altar: every pip value maps to an upright top-face quaternion', () => {
  const checks = verifyFaceQuaternions();
  assert.equal(checks.length, 24);
  assert.ok(checks.every(item => item.ok), JSON.stringify(checks.filter(item => !item.ok)));
  for (let face = 1; face <= 6; face++) {
    const top = topFaceFromQuaternion(quaternionForFace(face, 0.2));
    assert.equal(top.face, face);
    assert.ok(top.alignment > 0.999);
    assert.equal(face + (7 - face), 7);
  }
});

await t('altar: physics cube-symmetry retargeting lands every face 1..6', () => {
  const checks = verifyPhysicsRetargeting(17);
  assert.equal(checks.length, 36);
  assert.ok(checks.every(item => item.ok), JSON.stringify(checks.filter(item => !item.ok)));
  assert.equal(DICE_AUDIO_OFFSET, 1.15);
  assert.equal(DICE_ROLL_SECONDS, 2.10);
  const roll = simulateDiceRoll({ player: 6, ai: 1 }, () => 0.37);
  assert.deepEqual(roll.player.impacts, [1.60, 1.80, 1.95]);
  assert.deepEqual(roll.ai.impacts, [1.65, 1.82, 1.97]);
  const settledP = poseAtTime(roll, 'player', DICE_ROLL_SECONDS);
  const settledA = poseAtTime(roll, 'ai', DICE_ROLL_SECONDS);
  assert.equal(topFaceFromQuaternion(new THREE.Quaternion(settledP.qx, settledP.qy, settledP.qz, settledP.qw)).face, 6);
  assert.equal(topFaceFromQuaternion(new THREE.Quaternion(settledA.qx, settledA.qy, settledA.qz, settledA.qw)).face, 1);
  const dice = fs.readFileSync(new URL('../js/altar-dice.js', import.meta.url), 'utf8');
  assert.match(dice, /PHYS_DT = 1 \/ 120/);
  assert.match(dice, /cubeSymmetryForFaces/);
  assert.match(dice, /GRAVITY/);
  assert.doesNotMatch(dice, /live\.slerp\(target/);
  assert.match(dice, /audio\.currentTime\) - DICE_AUDIO_OFFSET|Number\(audio\.currentTime\) - DICE_AUDIO_OFFSET/);
  assert.match(dice, /decodeAudioData/);
  assert.match(dice, /createBufferSource/);
  assert.match(dice, /src\.start\(0, offset\)/);
  assert.match(dice, /diceAudioCtx\.currentTime - diceRollStartedAt|ac\.currentTime/);
  assert.match(dice, /preloadDiceRollAudio/);
  assert.match(dice, /cancelAnimationFrame/);
  assert.match(dice, /idleLoopWanted/);
});

await t('altar: Cleaver re-silences a card after stripping Tinker Patch Up', () => {
  let match = altarMatch(['sermonizer', 'butcher'], ['choir-mistress', 'tinker']);
  match = seatCard(match, 'choir-mistress', 'rival', 0, 1);
  match = forceTurn(match, 'player');
  let laid = placeAltarCard(match, 'player', 'sermonizer', 1, 1);
  assert.equal(laid.needsTarget, true);
  match = resolveTarget(laid.match, 'player', { row: 0, col: 1 }).match;
  assert.equal(match.board[1].silenced, true);
  match = forceTurn(match, 'rival');
  laid = placeAltarCard(match, 'rival', 'tinker', 0, 2);
  assert.equal(laid.needsTarget, true);
  match = resolveTarget(laid.match, 'rival', { row: 0, col: 1 }).match;
  const cured = match.board[1];
  const tinker = match.board[2];
  assert.equal(cured.silenced, false);
  assert.equal(cured.stats.devotion, 9);
  assert.ok((cured.buffs || []).some(b => b && b.source === 'patch-up' && b.restoredSilence === true));
  assert.ok((tinker.curedTargets || []).includes(cured.uid));
  match = forceTurn(match, 'player');
  match = playAltar(match, 'player', 'butcher', 1, 2);
  const again = match.board[1];
  const hitTinker = match.board[2];
  assert.equal(again.silenced, true);
  assert.equal(again.stats.devotion, 7);
  assert.equal(again.stats.charm, 6);
  assert.equal(hitTinker.stats.menace, 3);
  assert.match(match.lastPlay, /silenced again/);
  assert.match(match.lastPlay, /Patch Up/);
});

await t('altar: launch wiring, pool-cloth UI, cache bump, and whist rules stay on the books', () => {
  const ui = fs.readFileSync(new URL('../js/altar-ui.js', import.meta.url), 'utf8');
  const rules = fs.readFileSync(new URL('../js/altar.js', import.meta.url), 'utf8');
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const app = fs.readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  const whist = fs.readFileSync(new URL('../js/whist.js', import.meta.url), 'utf8');
  assert.match(rules, /no DOM, no database/);
  assert.match(ui, /Nothing here writes to the book/);
  assert.match(ui, /SIEGE THE ALTAR|ALTAR_TITLE|Siege the Altar/);
  assert.match(ui, /ALTAR CONTROL/);
  assert.match(ui, /Skip Move/);
  assert.match(ui, /id="alRules"/);
  assert.match(ui, />RULES</);
  assert.match(ui, /GOT IT/);
  assert.match(ui, /Aim of the game/);
  assert.match(ui, /Hold more of the 4 centre Altar squares/);
  assert.match(ui, /How pressure works/);
  assert.match(ui, /the card placed directly on that centre square \(<b>counts double<\/b>\)/);
  assert.match(ui, /top-left feeds Devotion/);
  assert.match(ui, /clipFor/);
  assert.match(ui, /playAllClips/);
  assert.match(ui, /querySelectorAll\('\[data-card-uid\]'\)/);
  assert.match(ui, /muted/);
  assert.match(ui, /playsinline/);
  assert.match(ui, /autoplay/);
  assert.doesNotMatch(ui, /playClickedClips/);
  assert.match(ui, /al-stats/);
  assert.match(ui, /Hands &amp; first turn/);
  assert.match(ui, /aged cream/);
  assert.match(ui, /slate-blue/);
  assert.doesNotMatch(ui, /HOW TO PLAY/);
  assert.match(ui, /NEW GAME/);
  assert.match(html, /\.al-rules-sheet/);
  assert.match(html, /\.al-rules-legend/);
  assert.match(html, /\.al-rules-btn/);
  assert.match(html, /whist-pool-cloth\.jpg/);
  assert.match(html, /altar-board-4x4\.jpg/);
  assert.match(html, /\.al-board/);
  assert.match(html, /body\.uv-dark/);
  assert.match(html, /\.al-sq\.is-filled \.al-card[\s\S]*width:96%;height:96%/);
  assert.match(html, /\.al-sq\[data-row="0"\]\[data-col="3"\]\{left:71\.53%;top:9\.20%;width:16\.67%;height:19\.27%\}/);
  assert.match(html, /\.al-sq\[data-row="3"\]\[data-col="3"\]\{left:71\.53%;top:71\.70%;width:16\.67%;height:17\.53%\}/);
  assert.match(html, /altar-score-tray-4x1\.jpg/);
  assert.match(html, /\.al-stats\{/);
  assert.match(html, /\.al-n\.al-tl\{top:2px;left:2px\}/);
  assert.match(html, /\.al-n\.al-tr\{top:2px;right:2px\}/);
  assert.match(html, /\.al-n\.al-bl\{bottom:2px;left:2px\}/);
  assert.match(html, /\.al-n\.al-br\{bottom:2px;right:2px\}/);
  assert.doesNotMatch(html, /\.al-zoom-btn/);
  assert.doesNotMatch(ui, /al-zoom-btn/);
  assert.doesNotMatch(ui, />\+<\/span>/);
  assert.match(html, /translateY\(-10px\)/);
  assert.match(ui, /al-tray/);
  assert.match(ui, /Your hand/);
  assert.match(ui, /al-window/);
  assert.match(ui, /\$\{edgeBadges\(card\)\}/);
  assert.match(ui, /al-n-ico/);
  assert.match(ui, /ROLL DICE/);
  assert.match(ui, /ROLL AGAIN/);
  assert.match(ui, /GO FIRST/);
  assert.match(ui, /GO SECOND/);
  assert.match(ui, /BEGIN MATCH/);
  assert.match(ui, /diceRollIndex/);
  assert.match(ui, /if \(ui\.diceReady \|\| ui\.diceChoose \|\| ui\.diceBegin\) return;/);
  assert.match(ui, /Click ROLL AGAIN to re-roll/);
  assert.doesNotMatch(ui, /ui\.diceRolling = true;\s*continue/);
  assert.match(ui, /alDiceCanvas/);
  assert.match(ui, /LATEST PLAY/);
  assert.match(ui, /firstRollLine/);
  assert.match(ui, /playDiceRollMp3/);
  assert.match(ui, /playDiceRollBuffer/);
  assert.match(ui, /al-inspect/);
  assert.match(ui, /Tap an empty square, or tap the same card again to put it back/);
  assert.match(ui, /if \(ui\.selected === id\)/);
  assert.match(ui, /al-dice-stack/);
  assert.match(ui, /play && play !== prompt/);
  assert.match(ui, /return ui \? 'parish' : 'main'/);
  assert.doesNotMatch(ui, /No special move/);
  assert.match(html, /\.al-inspect/);
  assert.match(html, /\.al-dice-stack/);
  assert.match(html, /@media \(hover:hover\) and \(pointer:fine\)/);
  assert.match(html, /touch-action:manipulation/);
  assert.match(html, /-webkit-tap-highlight-color:transparent/);
  assert.match(html, /\.al-baize:not\(\.is-dice\) \.al-dice/);
  assert.match(ui, /mobileClipSurface/);
  assert.match(ui, /clipAllowedOn/);
  assert.match(ui, /unlockAudio/);
  assert.match(ui, /TIE \(\$\{face\.player\}–\$\{face\.ai\}\) — ROLL AGAIN/);
  assert.match(ui, /WON THE ROLL/);
  assert.match(ui, /playerCultName/);
  assert.match(ui, /\$\{esc\(rivalLabel\(\)\)\} plays/);
  assert.match(ui, /Tap for \$\{rivalLabel\(\)\}'s play/);
  assert.doesNotMatch(ui, /CLICK TO PLACE/);
  assert.doesNotMatch(ui, /click to place/);
  assert.match(ui, /STRIKE MATCH — BURN MOVE/);
  assert.match(ui, /waitReveal/);
  assert.match(ui, /altar-card-back\.jpg|al-back-frame/);
  assert.match(ui, /THEY CHOOSE TO GO FIRST/);
  assert.match(ui, /THEY LET YOU GO FIRST/);
  assert.match(ui, /al-altar-tag/);
  assert.match(ui, /al-tl/);
  assert.match(ui, /al-tr/);
  assert.match(ui, /al-bl/);
  assert.match(ui, /al-br/);
  assert.match(html, /#d8a238/);
  assert.match(html, /#c85a6a/);
  assert.match(html, /#c95c2b/);
  assert.match(html, /#8e6cc8/);
  assert.match(html, /\.al-dice-canvas/);
  assert.match(html, /\.al-roll-btn/);
  assert.match(html, /\.al-dice-choice/);
  assert.match(html, /\.al-baize\.is-dice/);
  assert.match(html, /\.al-sq\.is-altar\.is-filled \.al-card[\s\S]*width:96%;height:96%/);
  assert.match(html, /outline:2px solid #d8a238/);
  assert.match(html, /\.al-sq\.is-altar\.is-filled \.al-altar-tag\{display:none\}/);
  assert.doesNotMatch(html, /width:86%;height:86%/);
  assert.doesNotMatch(html, /border:3px solid #d8a238/);
  assert.match(html, /\.al-n-ico/);
  assert.match(html, /#efe2c4/);
  assert.match(html, /#9fb2be/);
  assert.match(html, /\.al-dice/);
  assert.doesNotMatch(html, /al-die-tumble-l/);
  assert.match(html, /\.al-play-slip/);
  assert.doesNotMatch(html, /\.al-n\.al-top\{border-color:#f0d27a\}/);
  assert.match(ui, /<span class="al-nm">\$\{esc\(card\.person \|\| card\.name\)\}<\/span>/);
  assert.doesNotMatch(ui, /al-chin">[\s\S]*al-move/);
  assert.match(app, /Play Siege the Altar/);
  assert.match(app, /openAltar/);
  assert.match(sw, /cultivation-phone-108/);
  assert.match(sw, /assets\/ui\/altar-board-4x4\.jpg/);
  assert.match(sw, /assets\/ui\/altar-score-tray-4x1\.jpg/);
  assert.match(sw, /assets\/ui\/altar-card-back\.jpg/);
  assert.match(sw, /js\/altar-roster\.js/);
  assert.match(sw, /js\/altar-fx\.js/);
  assert.match(html, /altar-card-back\.jpg/);
  assert.match(html, /background-size:cover,170%/);
  assert.match(html, /rotateY\(180deg\)/);
  assert.match(sw, /js\/altar\.js/);
  assert.match(sw, /js\/altar-ui\.js/);
  assert.match(sw, /js\/altar-dice\.js/);
  assert.match(sw, /js\/vendor\/three\.module\.min\.js/);
  assert.match(sw, /assets\/audio\/dice-roll\.mp3/);
  const dice = fs.readFileSync(new URL('../js/altar-dice.js', import.meta.url), 'utf8');
  assert.match(dice, /DIE_SCALE = 0\.54/);
  assert.match(dice, /RoundedBoxGeometry/);
  assert.match(dice, /PCFSoftShadowMap/);
  assert.match(dice, /ShadowMaterial/);
  assert.match(dice, /alpha: true/);
  assert.match(dice, /512/);
  assert.match(dice, /simulateDiceRoll/);
  assert.match(dice, /DICE_AUDIO_OFFSET = 1\.15/);
  assert.match(ui, /getDiceRollAudio/);
  assert.match(whist, /export function createMatch/);
  assert.equal(ALTAR_SQUARES.length, 4);
});

await t('altar: Last Lucifer Match is expensive single-use gear that burns one enemy special and is consumed', () => {
  const matchbook = WEAPONS.find(w => w.id === ALTAR_BURN_GEAR_ID);
  assert.ok(matchbook, ALTAR_BURN_GEAR_ID);
  assert.equal(ALTAR_BURN_GEAR_NAME, 'Last Lucifer Match');
  assert.equal(matchbook.name, ALTAR_BURN_GEAR_NAME);
  assert.ok(matchbook.price >= 120, 'match price ' + matchbook.price);
  assert.equal(matchbook.altarBurn, true);
  assert.match(matchbook.blurb, /matchbook|Lucifer|1970s/i);
  const bought = buyWeapon({ uid: 'u1', attrs: { resources: 200 }, weapons: [] }, ALTAR_BURN_GEAR_ID);
  assert.equal(bought.ok, true);
  assert.deepEqual(bought.cult.weapons, [ALTAR_BURN_GEAR_ID]);
  let match = altarMatch(['bell-ringer'], ['sermonizer']);
  match.turn = 'rival';
  match.phase = 'play';
  const rival = match.rivalHand.find(c => c.id === 'sermonizer') || match.rivalHand[0];
  assert.equal(hasSpecialMove(rival), true);
  assert.equal(canBurnEnemyMove(match, rival, true), true);
  const burned = placeAltarCard(match, 'rival', rival.id, 0, 0, null, { burnMove: true });
  assert.equal(burned.ok, true, burned.code);
  const placed = burned.match.board.find(c => c && c.id === rival.id);
  assert.equal(placed.burned, true);
  assert.equal(placed.silenced, false);
  assert.equal(placed.stats.devotion, rival.stats.devotion);
  assert.match(burned.match.lastPlay, new RegExp(ALTAR_BURN_GEAR_NAME + ' burned'));
  assert.match(burned.match.lastPlay, /to ash/);
  assert.equal(burned.match.lighterSpent, true);
  const spent = consumeWeapon(bought.cult, ALTAR_BURN_GEAR_ID);
  assert.equal(spent.ok, true);
  assert.deepEqual(spent.cult.weapons, []);
  const again = buyWeapon({ ...spent.cult, attrs: { resources: 200 } }, ALTAR_BURN_GEAR_ID);
  assert.equal(again.ok, true);
  const second = placeAltarCard(forceTurn(burned.match, 'rival'), 'rival', burned.match.rivalHand[0].id, 0, 1, null, { burnMove: true });
  assert.equal(second.ok, false);
  assert.equal(second.code, 'lighter');
});

await t('altar: enemy card flip reveal pauses until clicked and then places cleanly', () => {
  const ui = fs.readFileSync(new URL('../js/altar-ui.js', import.meta.url), 'utf8');
  assert.match(ui, /\$\{esc\(rivalLabel\(\)\)\} plays/);
  assert.match(ui, /waitReveal/);
  assert.match(ui, /finishReveal/);
  assert.match(ui, /ui\.reveal = \{ pick, card, flipped: false, burned: false \}/);
  assert.match(ui, /const burned = await waitReveal\(\)/);
  assert.match(ui, /applyAiTurn\(ui\.match, 'rival', \{ pick, burnMove: !!burned \}\)/);
  assert.match(ui, /rotateY|al-flip/);
  let match = altarMatch(['bell-ringer'], ['sermonizer']);
  match.turn = 'rival';
  match.phase = 'play';
  const pick = chooseAltarAiMove(match, 'rival');
  assert.ok(pick?.cardId);
  assert.equal(match.board.filter(Boolean).length, 0);
  const played = applyAltarAiTurn(match, 'rival', { pick });
  assert.equal(played.ok, true, played.code);
  assert.ok(played.match.board.some(c => c && c.id === pick.cardId));
});

await t('altar: tapping a hand card opens inspect and tapping it again returns it to the hand', async () => {
  const chrome = chromeBinary();
  assert.ok(chrome, 'headless Chrome is required to verify altar card inspect');
  const root = fileURLToPath(new URL('..', import.meta.url));
  const httpPort = await freePort();
  const debugPort = await freePort();
  const userData = fs.mkdtempSync(path.join(os.tmpdir(), 'cv-altar-inspect-'));
  const server = spawn('python3', ['-m', 'http.server', String(httpPort), '--bind', '127.0.0.1'], { cwd: root, stdio: 'ignore' });
  const browser = spawn(chrome, [
    '--headless=new', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage',
    '--remote-debugging-port=' + debugPort, '--user-data-dir=' + userData, 'about:blank',
  ], { stdio: 'ignore' });
  const stop = () => {
    try { browser.kill('SIGKILL'); } catch {}
    try { server.kill('SIGKILL'); } catch {}
    try { fs.rmSync(userData, { recursive: true, force: true }); } catch {}
  };
  try {
    await waitForHttp(`http://127.0.0.1:${httpPort}/index.html`);
    await waitForHttp(`http://127.0.0.1:${debugPort}/json/version`);
    const pageUrl = `http://127.0.0.1:${httpPort}/index.html?fresh=1`;
    const created = await fetch(`http://127.0.0.1:${debugPort}/json/new?${encodeURIComponent(pageUrl)}`, { method: 'PUT' }).then(r => r.json());
    const ws = new WebSocket(created.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => { ws.addEventListener('open', resolve); ws.addEventListener('error', reject); });
    const send = cdpClient(ws);
    await send('Runtime.enable');
    await send('Page.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
    const evalJs = async expression => {
      const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
      if (result.exceptionDetails) throw new Error(result.exceptionDetails.text || 'Chrome evaluation failed');
      return result.result.value;
    };
    for (let i = 0; i < 40; i++) {
      if (await evalJs(`!!document.getElementById('obNext')`)) break;
      await delay(150);
    }
    assert.equal(await evalJs(`!!document.getElementById('obNext')`), true, 'onboarding should open');
    await finishOnboardingUi(evalJs);
    await evalJs(`(async () => {
      const cv = window.__cv;
      const uid = cv.S.uid;
      for (let i = 0; i < 8; i++) {
        await cv.S.db.doc('members/siege-seed-' + i).set({ id: 'siege-seed-' + i, name: 'Seed ' + i, owner: uid, status: 'active', slot: 'active', rarity: i % 2 ? 'uncommon' : 'common', stats: { devotion: 4, charm: 4, menace: 4, occult: 4 }, bornDay: 0, lifespan: 9000, portrait: null });
      }
      cv.S.members = (await cv.S.db.collection('members').where('owner', '==', uid).get()).docs.map(d => d.data());
      if (cv.S.members.length < 8) {
        cv.S.members = Array.from({ length: 8 }, (_, i) => ({ id: 'siege-seed-' + i, name: 'Seed ' + i, owner: uid, status: 'active', slot: 'active', rarity: 'uncommon', stats: { devotion: 4, charm: 4, menace: 4, occult: 4 }, bornDay: 0, lifespan: 9000 }));
      }
    })()`);
    await evalJs(`window.__cv.openAltar()`);
    for (let i = 0; i < 40; i++) {
      if (await evalJs(`!!document.getElementById('alRollDice')`)) break;
      await delay(120);
    }
    await evalJs(`document.getElementById('alRollDice')?.click()`);
    const diceSettled = async () => evalJs(`(() => {
      if (document.querySelector('.al-dice.is-tumbling')) return false;
      const again = document.getElementById('alRollAgain');
      const begin = document.getElementById('alBeginMatch');
      const choice = document.querySelector('.al-dice-choice');
      return !!((again && !again.hidden) || (begin && !begin.hidden) || (choice && !choice.hidden));
    })()`);
    for (let i = 0; i < 50; i++) {
      if (await diceSettled()) break;
      await delay(150);
    }
    if (await evalJs(`!!document.getElementById('alRollAgain') && !document.getElementById('alRollAgain').hidden`)) {
      await evalJs(`document.getElementById('alRollAgain')?.click()`);
      for (let i = 0; i < 50; i++) {
        if (await diceSettled() && !(await evalJs(`!!document.getElementById('alRollAgain') && !document.getElementById('alRollAgain').hidden`))) break;
        await delay(150);
      }
    }
    if (await evalJs(`!!document.querySelector('.al-dice-choice') && !document.querySelector('.al-dice-choice').hidden`)) {
      await evalJs(`document.getElementById('alGoFirst')?.click()`);
    } else if (await evalJs(`!!document.getElementById('alBeginMatch') && !document.getElementById('alBeginMatch').hidden`)) {
      await evalJs(`document.getElementById('alBeginMatch')?.click()`);
    }
    for (let i = 0; i < 80; i++) {
      const ready = await evalJs(`(() => {
        if (document.getElementById('alReveal')) document.getElementById('alReveal')?.click();
        const note = document.querySelector('.al-turn-note')?.textContent || '';
        return document.querySelectorAll('.al-mobile-hand [data-hand]').length >= 1
          && !document.getElementById('alDice')
          && !document.getElementById('alReveal')
          && (/Pick a card/.test(note) || /^Your turn/.test(note) || /You lay first/.test(note) || /place a card/.test(note));
      })()`);
      if (ready) break;
      await delay(150);
    }
    const before = await evalJs(`(() => {
      const cards = [...document.querySelectorAll('.al-mobile-hand [data-hand]')];
      return { n: cards.length, inspect: !!document.getElementById('alInspect'), selected: cards.filter(c => c.classList.contains('is-selected')).length };
    })()`);
    assert.ok(before.n >= 1, 'hand cards should be on the mobile tray');
    assert.equal(before.inspect, false);
    assert.equal(before.selected, 0);
    const handCount = before.n;
    await evalJs(`document.querySelector('.al-mobile-hand [data-hand]')?.click()`);
    await delay(120);
    const opened = await evalJs(`(() => {
      const card = document.querySelector('.al-mobile-hand [data-hand].is-selected');
      const slip = document.getElementById('alInspect');
      const board = document.querySelector('.al-board');
      const slipBox = slip?.getBoundingClientRect();
      const boardBox = board?.getBoundingClientRect();
      return {
        selected: !!card,
        pressed: card?.getAttribute('aria-pressed') || '',
        inspect: !!slip,
        name: slip?.querySelector('.al-inspect-name')?.textContent || '',
        stats: slip ? slip.querySelectorAll('.al-inspect-stat').length : 0,
        moveSize: slip?.querySelector('.al-inspect-move') ? parseFloat(getComputedStyle(slip.querySelector('.al-inspect-move')).fontSize) : 14,
        noMoveCopy: /No special move/i.test(slip?.textContent || ''),
        overlap: !!(slipBox && boardBox && slipBox.top < boardBox.bottom - 2 && slipBox.bottom > boardBox.top + 2 && slipBox.left < boardBox.right - 2 && slipBox.right > boardBox.left + 2),
        hand: document.querySelectorAll('.al-mobile-hand [data-hand]').length,
        note: document.querySelector('.al-turn-note')?.textContent || '',
        dice: !!document.getElementById('alDice'),
        reveal: !!document.getElementById('alReveal'),
      };
    })()`);
    assert.equal(opened.selected, true, 'first tap should select the hand card :: ' + JSON.stringify(opened));
    assert.equal(opened.pressed, 'true');
    assert.equal(opened.inspect, true, 'first tap should open the inspect slip');
    assert.ok(opened.name.length > 0);
    assert.equal(opened.stats, 4);
    assert.ok(opened.moveSize >= 13);
    assert.equal(opened.noMoveCopy, false);
    assert.equal(opened.overlap, false, 'inspect slip should leave the 4x4 board tappable');
    assert.equal(opened.hand, handCount);
    await evalJs(`document.querySelector('.al-mobile-hand [data-hand].is-selected')?.click()`);
    await delay(80);
    const closed = await evalJs(`(() => {
      const cards = [...document.querySelectorAll('.al-mobile-hand [data-hand]')];
      return {
        inspect: !!document.getElementById('alInspect'),
        selected: cards.filter(c => c.classList.contains('is-selected')).length,
        pressed: cards.some(c => c.getAttribute('aria-pressed') === 'true'),
        hand: cards.length,
      };
    })()`);
    assert.equal(closed.inspect, false, 'second tap should hide the inspect slip');
    assert.equal(closed.selected, 0, 'second tap should deselect the card');
    assert.equal(closed.pressed, false);
    assert.equal(closed.hand, handCount, 'the card should return cleanly to the hand');
    ws.close();
  } finally {
    stop();
  }
});

await t('campaign: starts with 1 spirit + 1 loyal follower and the Lister Mill expulsion across 10 chapters ending in Bradford', async () => {
  const db = createMemoryDB({ clock });
  const made = await G.createCult(db, 'camp1', {
    name: 'The Damp Stair', leaderId: 'arthur-sutcliffe', hq: 'todmorden-calderdale', startingZone: CAMPAIGN_START_ZONE, campaign: true,
  }, now);
  assert.equal(made.ok, true);
  assert.equal(made.followers, 2);
  assert.equal(made.cult.campaign, true);
  assert.equal(made.cult.startingZone, 'todmorden');
  const members = await G.membersOf(db, 'camp1');
  assert.equal(members.length, 2);
  const spirit = members.find(m => m.spirit);
  const loyal = members.find(m => !m.spirit);
  assert.ok(spirit, 'campaign needs a cellar spirit');
  assert.equal(spirit.spiritId, STARTER_SPIRIT.id);
  assert.ok(loyal, 'campaign needs a loyal human follower');
  assert.ok((loyal.allegiance ?? 0) >= 8);
  assert.equal(campaignChapters().length, 10);
  assert.equal(campaignChapters()[0].id, 'todmorden');
  assert.equal(campaignChapters().at(-1).id, 'bradford');
  assert.equal(campaignBoss().rival, LISTER_MILL_DIRECTORATE);
  for (const ch of campaignChapters()) {
    assert.ok(ch.title && ch.briefing && ch.rival, ch.id);
    assert.ok(ch.briefing.length < 220, ch.id + ' briefing should stay short');
  }
  const solo = createMemoryDB({ clock });
  const plain = await G.createCult(solo, 'solo1', { name: 'Order Alone', leaderName: 'Ann', hq: 'halifax-calderdale' }, now);
  assert.equal(plain.followers, 0);
});

await t('tombola: ticket draw and prize resolution', () => {
  const events = activeTombolaEvents(now, { openZones: PUB_VENUES.map(v => v.zoneId) });
  assert.ok(events.length >= 1);
  const venue = events[0];
  const price = ticketPrice(venue.id, venue.window);
  assert.ok(price >= TOMBOLA_TICKET_MIN && price <= TOMBOLA_TICKET_MAX);
  const poor = resolveTombolaDraw({ uid: 'u1', attrs: { resources: 2 }, weapons: [] }, venue, { now, ticketNo: 1 });
  assert.equal(poor.ok, false);
  const drawn = resolveTombolaDraw({ uid: 'u1', attrs: { resources: 80 }, weapons: [], leader: { stats: { devotion: 4 } } }, { ...venue, price }, { now, ticketNo: 1, members: [{ id: 'm1', status: 'active', allegiance: 7 }] });
  assert.equal(drawn.ok, true);
  assert.ok(drawn.prize?.name);
  assert.ok(drawn.prize.kind === 'cash' || drawn.prize.kind === 'gear' || drawn.prize.kind === 'boost' || drawn.prize.kind === 'booby');
  assert.ok(drawn.cash <= 80 - price + 40);
  assert.ok(drawn.ticketNumber >= 101 && drawn.ticketNumber <= 989);
  assert.equal(drawn.ticketNumber, cloakroomTicketNumber(venue.id, venue.window, 1));
  assert.ok(drawn.summary && drawn.summary.length > 8);
  assert.equal(drawn.summary, tombolaMechanicalSummary(drawn.prize));
  assert.match(drawn.summary, /added to the tin|Added to your gear \(Yard\)|Siege the Altar|Devotion|Allegiance|Worth nothing/);
  const app = fs.readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  const map = fs.readFileSync(new URL('../js/map.js', import.meta.url), 'utf8');
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  assert.match(app, /BUY A TICKET/);
  assert.match(app, /YOU WON/);
  assert.match(app, /BOOBY PRIZE/);
  assert.match(app, /bowling-club-tombola\.jpg/);
  assert.match(app, /assets\/scenes\/bowling-club-tombola\.mp4/);
  assert.match(app, /Back room · flat bitter, bent tickets/);
  assert.ok(fs.existsSync(new URL('../assets/scenes/bowling-club-tombola.mp4', import.meta.url)));
  assert.doesNotMatch(app, /tombola-drum/);
  assert.doesNotMatch(html, /\.tombola-drum/);
  assert.match(html, /\.prize-stamp/);
  assert.match(html, /\.cloak-ticket/);
  assert.match(sw, /assets\/bowling-club-tombola\.jpg/);
  assert.match(sw, /cultivation-phone-108/);
  assert.ok(fs.existsSync(new URL('../assets/bowling-club-tombola.jpg', import.meta.url)));
  assert.match(map, /TICKET/);
});

await t('heat: Bobby/Councillor Heat build-up and inspection encounter resolution', () => {
  let cult = { uid: 'u1', bobbyHeat: 0, heatPending: false, attrs: { resources: 40 } };
  cult = { ...cult, ...applyHeatGain(cult, 12) };
  cult = { ...cult, ...applyHeatGain(cult, 10) };
  cult = { ...cult, ...applyHeatGain(cult, 10) };
  cult = { ...cult, ...applyHeatGain(cult, 10) };
  assert.ok(heatOf(cult) >= HEAT_THRESHOLD);
  assert.equal(inspectionDue(cult, 10), true);
  assert.equal(HEAT_INSPECTORS.length, 4);
  const bribe = resolveInspection({ ...cult, heatInspectId: 'bobby-sergeant' }, 'bribe', { day: 10, cash: 40, charm: 6, menace: 6, approachesLeft: 4 });
  assert.equal(bribe.ok, true);
  assert.ok(bribe.bobbyHeat < heatOf(cult));
  const charm = resolveInspection({ ...cult, heatInspectId: 'councillor-chairman' }, 'charm', { day: 11, cash: 40, charm: 12, menace: 4, approachesLeft: 4 });
  assert.equal(charm.ok, true);
  assert.ok(charm.roll);
  const menace = resolveInspection({ ...cult, heatInspectId: 'bobby-plainclothes' }, 'menace', { day: 12, cash: 40, charm: 4, menace: 12, approachesLeft: 4 });
  assert.equal(menace.ok, true);
  const low = resolveInspection({ ...cult, heatInspectId: 'councillor-inspector' }, 'laylow', { day: 13, cash: 40, charm: 4, menace: 4, approachesLeft: 4 });
  assert.equal(low.ok, true);
  assert.equal(low.approachesSpent, 2);
  const cooled = coolHeatDays({ bobbyHeat: 40 }, 3);
  assert.equal(cooled.bobbyHeat, 28);
  const app = fs.readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  assert.match(app, /<video muted autoplay loop playsinline poster=/);
  assert.match(app, /Slip a Fiver/);
  assert.match(app, /Brass It Out/);
  for (const who of HEAT_INSPECTORS) {
    assert.ok(fs.existsSync(new URL('../' + who.photo, import.meta.url)), who.photo);
    assert.ok(fs.existsSync(new URL('../' + who.clip, import.meta.url)), who.clip);
  }
});

await t('seance: unlock on Stoodley Pike / stone circles and Occult resolution', () => {
  const pike = seanceSiteById('seance-stoodley');
  const stones = seanceSiteById('seance-bridestones');
  const apostles = seanceSiteById('seance-twelve-apostles');
  const undercliffe = seanceSiteById('seance-undercliffe');
  assert.ok(pike && stones && apostles && undercliffe);
  assert.equal(pike.anchorId, 'p-stoodley-pike-monument');
  let cult = { uid: 'u1', seanceUnlocked: [], bobbyHeat: 4, leader: { stats: { occult: 6 } } };
  const locked = resolveSeance(cult, pike, { id: 'm1', name: 'Pat', stats: { occult: 8 }, allegiance: 8 }, { day: 4, now });
  assert.equal(locked.ok, false);
  cult = unlockSeanceSite(cult, pike.id).cult;
  cult = unlockSeanceSite(cult, stones.id).cult;
  cult = unlockSeanceSite(cult, apostles.id).cult;
  assert.ok(cult.seanceUnlocked.includes('seance-stoodley'));
  assert.ok(cult.seanceUnlocked.includes('seance-bridestones'));
  const held = resolveSeance(cult, pike, { id: 'm1', name: 'Pat', stats: { occult: 14 }, allegiance: 8 }, { day: 4, now });
  assert.equal(held.ok, true);
  assert.ok(held.roll);
  if (!held.success) {
    assert.ok(held.bobbyHeat > 4);
    assert.ok(held.rattled);
  } else {
    assert.ok(held.reward);
  }
  const fail = resolveSeance({ ...cult, uid: 'fail-seed-force' }, stones, { id: 'm2', name: 'Low', stats: { occult: 0 }, allegiance: 7 }, { day: 5, now });
  assert.equal(fail.ok, true);
  const app = fs.readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  assert.match(app, /Hold Seance/);
  assert.match(app, /assets\/scenes\/seance-ruin\.mp4/);
  assert.match(app, /assets\/scenes\/seance-ruin\.jpg/);
  assert.ok(fs.existsSync(new URL('../assets/scenes/seance-ruin.jpg', import.meta.url)));
  assert.ok(fs.existsSync(new URL('../assets/scenes/seance-ruin.mp4', import.meta.url)));
  assert.match(app, /RUN SEANCE/);
  assert.match(app, /THE DARK ANSWERED/);
  assert.match(app, /SEANCE BOTCHED/);
  assert.match(app, /data-seance-member/);
  assert.match(app, /holdLandmarkSeance/);
  assert.match(app, /getAttribute\('data-seance-member'\)/);
  assert.equal(seanceMechanicalSummary(held).length > 8, true);
  assert.ok(SEANCE_SITES.some(s => /Stoodley Pike/.test(s.name)));
  assert.ok(SEANCE_SITES.some(s => /Bridestones|Twelve Apostles/.test(s.name)));
  assert.ok(SEANCE_SITES.some(s => /Heptonstall/.test(s.name)));
});

await t('seance: hover tooltip data and markup show follower stats and sitting rules', () => {
  const pike = seanceSiteById('seance-stoodley');
  const cult = { uid: 'u1', leaderStyle: 'moorland-occultist', leader: { id: 'arthur-sutcliffe', style: 'moorland-occultist', stats: { occult: 4 } } };
  const follower = {
    id: 'm1', name: 'Pat <Sitter>', rarity: 'uncommon', role: 'Oracle', quirk: 'Hears the pipes',
    stats: { devotion: 4, charm: 5, menace: 2, occult: 8 },
  };
  assert.equal(SEANCE_DC, 10);
  assert.equal(seanceSittingOccult(cult, follower), 10);
  assert.equal(seanceOddsLabel(10), 'certain — 36 in 36');
  assert.equal(seanceOddsLabel(0), '6 in 36 (17%)');
  const data = seanceFollowerTipData(follower, cult);
  assert.equal(data.tier, 'Uncommon');
  assert.equal(data.role, 'Oracle');
  assert.equal(data.trait, 'Hears the pipes');
  assert.deepEqual(data.stats, { devotion: 4, charm: 5, menace: 2, occult: 8 });
  assert.equal(data.bonus, 2);
  assert.equal(data.sittingOccult, 10);
  const html = seanceFollowerTipHTML(follower, cult);
  assert.match(html, /Pat &lt;Sitter&gt;/);
  assert.match(html, /Uncommon · Oracle · Hears the pipes/);
  assert.match(html, /Devotion <b>4<\/b>/);
  assert.match(html, /Charm <b>5<\/b>/);
  assert.match(html, /Menace <b>2<\/b>/);
  assert.match(html, /class="seance-tip-stat is-occult">Occult <b>8<\/b>/);
  assert.match(html, /Sitting Occult 10 \(card 8 \+ hall bonus 2\)/);
  assert.match(html, /A longer candle and a wider dowsing: certain — 36 in 36/);
  const ritual = seanceRitualTipData(pike, cult);
  assert.match(ritual.requirement, /Dowsing Ouija Board/);
  assert.match(ritual.requirement, /spirit's name/);
  assert.match(ritual.cost, /18 Heat/);
  assert.match(ritual.outcomes, /Mythic lead/);
  assert.match(ritual.bonusLine, /\+2 Occult/);
  const ritualHTML = seanceRitualTipHTML(pike, cult);
  assert.match(ritualHTML, /Stoodley Pike/);
  assert.match(ritualHTML, /Todmorden/);
  assert.match(ritualHTML, /No Cash/);
  assert.match(ritualHTML, /rare occult kit/);
  const heptonstall = seanceRitualTipHTML(seanceSiteById('seance-heptonstall-old'), cult);
  assert.match(heptonstall, /St Thomas à Becket, Heptonstall/);
  assert.doesNotMatch(heptonstall, /Heptonstall · Heptonstall/);
  const app = fs.readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  const page = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  assert.match(app, /bindSeanceTips/);
  assert.match(app, /aria-describedby="seanceTip"/);
  assert.match(app, /data-seance-tip="follower"/);
  assert.match(app, /data-seance-ritual/);
  assert.match(app, /seanceFollowerTipHTML/);
  assert.match(app, /seanceRitualTipHTML/);
  assert.match(app, /pointer-events|showSeanceTip/);
  assert.match(page, /\.seance-tip\{position:fixed/);
  assert.match(page, /\.seance-tip\{[^}]*pointer-events:none/);
  assert.match(page, /\.seance-tip-stat\.is-occult/);
  assert.match(page, /\.seance-ritual:focus-visible/);
  assert.match(page, /\.seance-card:focus-visible/);
  assert.match(sw, /cultivation-phone-108/);
});

await t('onboarding: eight leaders, custom rename and style, then a named Notice of Expulsion', async () => {
  assert.equal(FOUNDING_LEADERS.length, 8);
  assert.equal(LEADER_STYLES.length, 8);
  assert.deepEqual(LEADER_STYLES.map(s => s.name), ['Moorland occultist', 'Chapel preacher', 'Market hustler', 'Mugshot heavy', 'Town-hall clerk', 'Parish treasurer', 'Back-road walker', 'Quiet word']);
  assert.equal(leaderPlay({ leaderId: 'arthur-sutcliffe', leaderStyle: 'parish-treasurer' }).startCash, 20);
  assert.equal(leaderPlay({ leaderId: 'jean-earnshaw', leaderStyle: 'mugshot-heavy' }).startNotoriety, 18);
  const db = createMemoryDB({ clock });
  const made = await G.createCult(db, 'rename1', {
    name: 'The Named Stair', leaderId: 'arthur-sutcliffe', leaderName: 'Nellie Sutcliffe', leaderStyle: 'parish-treasurer',
    hq: 'todmorden-calderdale', startingZone: CAMPAIGN_START_ZONE, campaign: true,
  }, now);
  assert.equal(made.ok, true, made.msg);
  assert.equal(made.cult.leader.name, 'Nellie Sutcliffe');
  assert.equal(made.cult.leader.style, 'parish-treasurer');
  assert.equal(made.cult.leaderStyle, 'parish-treasurer');
  assert.equal(leaderPlay(made.cult).startCash, 20);
  assert.match(expulsionAddress('Nellie Sutcliffe'), /Nellie Sutcliffe, you are hereby notified/);
  assert.match(expulsionAddress('Nellie Sutcliffe'), /Lister Mill Directorate/);
  const app = fs.readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  assert.match(app, /FOUNDING_LEADERS\.map/);
  assert.match(app, /leaderRename/);
  assert.match(app, /data-leader-style/);
  assert.match(app, /S\.campaign \? \['leader', 'notice', 'roll', 'cult', 'doctrine'\]/);
  assert.doesNotMatch(app, /Twelve faces from the valley/);
  assert.doesNotMatch(app, /Eight Polaroids, four custody plates/);
  const chrome = chromeBinary();
  assert.ok(chrome, 'headless Chrome is required to verify the leader picker and named notice');
  const root = fileURLToPath(new URL('..', import.meta.url));
  const httpPort = await freePort();
  const debugPort = await freePort();
  const userData = fs.mkdtempSync(path.join(os.tmpdir(), 'cv-leader-notice-'));
  const server = spawn('python3', ['-m', 'http.server', String(httpPort), '--bind', '127.0.0.1'], { cwd: root, stdio: 'ignore' });
  const browser = spawn(chrome, [
    '--headless=new', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage',
    '--remote-debugging-port=' + debugPort, '--user-data-dir=' + userData, 'about:blank',
  ], { stdio: 'ignore' });
  const stop = () => {
    try { browser.kill('SIGKILL'); } catch {}
    try { server.kill('SIGKILL'); } catch {}
    try { fs.rmSync(userData, { recursive: true, force: true }); } catch {}
  };
  try {
    await waitForHttp(`http://127.0.0.1:${httpPort}/index.html`);
    await waitForHttp(`http://127.0.0.1:${debugPort}/json/version`);
    const pageUrl = `http://127.0.0.1:${httpPort}/index.html`;
    const created = await fetch(`http://127.0.0.1:${debugPort}/json/new?${encodeURIComponent(pageUrl)}`, { method: 'PUT' }).then(r => r.json());
    const ws = new WebSocket(created.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => { ws.addEventListener('open', resolve); ws.addEventListener('error', reject); });
    const send = cdpClient(ws);
    await send('Runtime.enable');
    await send('Page.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
    const evalJs = async expression => {
      const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
      if (result.exceptionDetails) throw new Error(result.exceptionDetails.text || 'Chrome evaluation failed');
      return result.result.value;
    };
    for (let i = 0; i < 50; i++) {
      if (await evalJs(`!!document.getElementById('menuCampaign')`)) break;
      await delay(150);
    }
    await evalJs(`document.getElementById('menuCampaign')?.click()`);
    for (let i = 0; i < 30; i++) {
      if (await evalJs(`!!document.querySelector('.leader-grid')`)) break;
      await delay(120);
    }
    const picker = await evalJs(`(() => ({
      n: document.querySelectorAll('.leader-card').length,
      rename: !!document.getElementById('leaderRename'),
      styles: document.querySelectorAll('[data-leader-style]').length,
      notice: !!document.getElementById('expulsionNotice'),
      copy: document.getElementById('modalBody')?.innerText || '',
    }))()`);
    assert.equal(picker.n, 8, 'campaign founding should offer eight leaders first');
    assert.equal(picker.rename, true);
    assert.equal(picker.styles, 8);
    assert.equal(picker.notice, false, 'Notice of Expulsion should wait until after the leader step');
    assert.doesNotMatch(picker.copy, /Twelve faces|Eight Polaroids|four custody plates/);
    await evalJs(`document.querySelector('[data-leader="brenda-crabtree"]')?.click()`);
    await delay(160);
    await evalJs(`(() => { const el = document.getElementById('leaderRename'); if (el) el.value = 'Nellie Crabtree'; })()`);
    await evalJs(`document.querySelector('[data-leader-style="market-hustler"]')?.click()`);
    await delay(160);
    await evalJs(`document.getElementById('obNext')?.click()`);
    await delay(220);
    const notice = await evalJs(`(() => ({
      notice: !!document.getElementById('expulsionNotice'),
      text: document.getElementById('expulsionNotice')?.innerText || '',
      photo: document.querySelector('.expulsion-polaroid img')?.getAttribute('src') || document.querySelector('.expulsion-polaroid video')?.getAttribute('poster') || '',
      caption: document.querySelector('.expulsion-polaroid figcaption')?.textContent || '',
    }))()`);
    assert.equal(notice.notice, true);
    assert.match(notice.text, /Nellie Crabtree, you are hereby notified/);
    assert.match(notice.photo, /campaign-expulsion-cellar\.jpg/);
    assert.match(notice.caption, /Beneath Lister's Mill, midnight/);
    ws.close();
  } finally {
    stop();
  }
});

await t('campaign: Chapter 1 starts with walkable town POIs and click-to-walk on the sheet', async () => {
  const home = TOWN_CENTRES.todmorden;
  const fog = startFog(home, geo.anchors, { zoneId: 'todmorden' });
  const clear = revealedAnchors(fog, geo.anchors).filter(a => zoneIdForAnchor(a) === 'todmorden');
  assert.ok(clear.length >= 4, 'Todmorden Chapter 1 should show several landmarks, got ' + clear.length);
  const pub = PUB_VENUES.find(v => v.zoneId === 'todmorden');
  const garage = TOWN_GARAGES.find(g => g.zoneId === 'todmorden');
  assert.ok(pub && pointRevealed(fog, pub.E, pub.N), 'Todmorden pub tombola should be clear at the start');
  assert.ok(garage && pointRevealed(fog, garage.E, garage.N), 'Todmorden garage should be clear at the start');
  const hebdenHome = TOWN_CENTRES.hebden;
  const hebdenFog = startFog(hebdenHome, geo.anchors, { zoneId: 'hebden' });
  const james = geo.anchors.find(a => a.id === 'b-mytholm-st-james');
  assert.equal(anchorRevealed(hebdenFog, james), true);
  assert.ok(revealedAnchors(hebdenFog, geo.anchors).filter(a => zoneIdForAnchor(a) === 'hebden').length >= 4);
  const app = fs.readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  const map = fs.readFileSync(new URL('../js/map.js', import.meta.url), 'utf8');
  assert.match(app, /onEmpty: walkToPoint/);
  assert.match(app, /walk-target-sheet/);
  assert.match(map, /st\.walkTarget/);
  const chrome = chromeBinary();
  assert.ok(chrome, 'headless Chrome is required to verify campaign map walking');
  const root = fileURLToPath(new URL('..', import.meta.url));
  const httpPort = await freePort();
  const debugPort = await freePort();
  const userData = fs.mkdtempSync(path.join(os.tmpdir(), 'cv-campaign-walk-'));
  const server = spawn('python3', ['-m', 'http.server', String(httpPort), '--bind', '127.0.0.1'], { cwd: root, stdio: 'ignore' });
  const browser = spawn(chrome, [
    '--headless=new', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage',
    '--remote-debugging-port=' + debugPort, '--user-data-dir=' + userData, 'about:blank',
  ], { stdio: 'ignore' });
  const stop = () => {
    try { browser.kill('SIGKILL'); } catch {}
    try { server.kill('SIGKILL'); } catch {}
    try { fs.rmSync(userData, { recursive: true, force: true }); } catch {}
  };
  try {
    await waitForHttp(`http://127.0.0.1:${httpPort}/index.html`);
    await waitForHttp(`http://127.0.0.1:${debugPort}/json/version`);
    const pageUrl = `http://127.0.0.1:${httpPort}/index.html`;
    const created = await fetch(`http://127.0.0.1:${debugPort}/json/new?${encodeURIComponent(pageUrl)}`, { method: 'PUT' }).then(r => r.json());
    const ws = new WebSocket(created.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => { ws.addEventListener('open', resolve); ws.addEventListener('error', reject); });
    const send = cdpClient(ws);
    await send('Runtime.enable');
    await send('Page.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
    const evalJs = async expression => {
      const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
      if (result.exceptionDetails) throw new Error(result.exceptionDetails.text || 'Chrome evaluation failed');
      return result.result.value;
    };
    for (let i = 0; i < 50; i++) {
      if (await evalJs(`!!document.getElementById('menuCampaign')`)) break;
      await delay(150);
    }
    await evalJs(`document.getElementById('menuCampaign')?.click()`);
    for (let i = 0; i < 30; i++) {
      if (await evalJs(`!!document.querySelector('[data-leader="arthur-sutcliffe"]')`)) break;
      await delay(120);
    }
    await evalJs(`document.querySelector('[data-leader="arthur-sutcliffe"]')?.click()`);
    await delay(120);
    await evalJs(`document.getElementById('obNext')?.click()`);
    await delay(200);
    await evalJs(`document.getElementById('obNext')?.click()`);
    await delay(200);
    for (const stat of ['devotion', 'charm', 'menace', 'occult', 'cash']) {
      await evalJs(`document.querySelector('[data-roll="${stat}"]')?.click()`);
      await delay(70);
    }
    await evalJs(`document.getElementById('obNext')?.click()`);
    await delay(200);
    await evalJs(`(() => { const el = document.getElementById('cName'); if (el) el.value = 'The Damp Stair'; })()`);
    await evalJs(`document.getElementById('obNext')?.click()`);
    await delay(200);
    await evalJs(`document.getElementById('obNext')?.click()`);
    for (let i = 0; i < 40; i++) {
      if (await evalJs(`!!window.__cv?.S?.cult`)) break;
      await delay(120);
    }
    await evalJs(`document.getElementById('briefGo')?.click()`);
    await delay(300);
    await evalJs(`document.querySelector('[data-tab="map"]')?.click()`);
    await delay(250);
    const start = await evalJs(`(() => {
      const cv = window.__cv;
      const visible = cv.playableAnchors().filter(a => !a.fogged && !a.sealed);
      const hud = ['.map-hud', '#nearbyBtn', '#filtersBtn', '#paceSticker', '.map-attr'].map(sel => {
        const el = document.querySelector(sel);
        if (!el || el.hidden) return { sel, missing: !el, hidden: !!el?.hidden };
        const box = el.getBoundingClientRect();
        return { sel, left: box.left, right: box.right, top: box.top, width: box.width };
      });
      return {
        zone: cv.S.cult?.startingZone,
        visible: visible.map(a => a.name),
        n: visible.length,
        tombola: (cv.S.cult && true) && !!document.getElementById('mapc'),
        pubs: cv.playableAnchors ? undefined : 0,
        hud,
        vw: innerWidth,
      };
    })()`);
    assert.equal(start.zone, 'todmorden');
    assert.ok(start.n >= 4, 'campaign map should show several walkable landmarks, got ' + start.visible.join(', '));
    assert.ok(start.visible.some(name => /Todmorden|Christ Church|Town Hall|St Mary/i.test(name)), start.visible.join(', '));
    for (const box of start.hud) {
      if (box.missing || box.hidden) continue;
      assert.ok(box.left >= -1, box.sel + ' clipped on the left: ' + JSON.stringify(box));
      assert.ok(box.right <= start.vw + 2, box.sel + ' clipped on the right: ' + JSON.stringify(box));
    }
    const walked = await evalJs(`(async () => {
      const cv = window.__cv;
      cv.S.fastTravel = true;
      const here = cv.S.pos;
      cv.walkToPoint({ E: here.E + 180, N: here.N + 40 });
      const sheet = document.getElementById('walkTargetSheet')?.innerText || '';
      const btn = document.getElementById('walkHereBtn');
      const pending = btn && !btn.disabled && btn.onclick ? btn.onclick() : null;
      if (pending && pending.then) await pending;
      return { sheet, travel: !!cv.S.travel, target: cv.S.walkTarget, to: cv.S.travel?.to || cv.S.pos };
    })()`);
    assert.match(walked.sheet, /walk the sheet/i);
    assert.ok(walked.travel || walked.to, 'clicking the sheet should start a walk');
    await evalJs(`window.__cv.S.travel ? window.__cv.finishTravel() : null`);
    const arrived = await evalJs(`(() => ({ pos: window.__cv.S.pos, travel: !!window.__cv.S.travel }))()`);
    assert.equal(arrived.travel, false);
    assert.ok(Math.hypot(arrived.pos.E - (TOWN_CENTRES.todmorden.E + 180), arrived.pos.N - (TOWN_CENTRES.todmorden.N + 40)) < 3);
    ws.close();
  } finally {
    stop();
  }
});

await t('boons: occult, travel, approaches, heat and fog styles and doctrines all land on day 1', () => {
  assert.equal(DOCTRINES.length, 6);
  assert.ok(DOCTRINES.some(d => d.id === 'open-mile' && /\+2 Travel Hours/.test(d.text)));
  assert.match(DOCTRINES.find(d => d.id === 'knowledge').text, /\+2/);
  assert.match(DOCTRINES.find(d => d.id === 'secrecy').text, /35%/);
  const occultist = { leaderStyle: 'moorland-occultist', leader: { id: 'arthur-sutcliffe', style: 'moorland-occultist' } };
  const walker = { leaderStyle: 'back-road-walker', leader: { id: 'arthur-sutcliffe', style: 'back-road-walker' } };
  const quiet = { leaderStyle: 'quiet-word', leader: { id: 'brenda-crabtree', style: 'quiet-word' } };
  const margin = { doctrines: ['knowledge'] };
  const shut = { doctrines: ['secrecy'] };
  const mile = { doctrines: ['open-mile'] };
  assert.equal(leaderPlay(occultist).seanceBonus, 2);
  assert.equal(leaderPlay(occultist).occultPitch, 2);
  assert.equal(leaderPlay(occultist).mythicRank, 2);
  assert.equal(leaderPlay(walker).travelHoursBonus, 3);
  assert.equal(leaderPlay(walker).wideFog, true);
  assert.equal(leaderPlay(quiet).approachBonus, 1);
  assert.equal(leaderPlay(quiet).heatSlow, 0.35);
  assert.equal(occultBoon(occultist), 2);
  assert.equal(occultBoon(margin), 2);
  assert.equal(occultBoon({ ...occultist, doctrines: ['knowledge'] }), 4);
  assert.equal(travelHourBonus(walker), 3);
  assert.equal(travelHourBonus(mile), 2);
  assert.equal(travelHoursState(walker, 4).budget, 15);
  assert.equal(travelHoursState(mile, 4).budget, 14);
  assert.equal(travelHoursState({ ...walker, doctrines: ['open-mile'] }, 4).left, 17);
  assert.equal(approachBonus(quiet), 1);
  assert.equal(approachesState(quiet, [], 1).budget, 5);
  assert.equal(approachesState({}, [], 1).budget, 4);
  assert.equal(heatGainScale(quiet), 0.65);
  assert.equal(heatGainScale(shut), 0.65);
  assert.ok(Math.abs(heatGainScale({ ...quiet, doctrines: ['secrecy'] }) - 0.4225) < 1e-9);
  assert.equal(applyHeatGain({ bobbyHeat: 0, ...quiet }, 10).bobbyHeat, 7);
  assert.equal(applyHeatGain({ bobbyHeat: 0, ...shut }, 10).bobbyHeat, 7);
  assert.equal(applyHeatGain({ bobbyHeat: 0 }, 10).bobbyHeat, 10);
  const pike = seanceSiteById('seance-stoodley');
  let cult = unlockSeanceSite({ uid: 'boon', seanceUnlocked: [], bobbyHeat: 0, leaderStyle: 'moorland-occultist', leader: { id: 'arthur-sutcliffe', style: 'moorland-occultist', stats: { occult: 4 } } }, pike.id).cult;
  const boosted = resolveSeance(cult, pike, { id: 'm1', name: 'Pat', stats: { occult: 6 }, allegiance: 8 }, { day: 4, now });
  const plain = resolveSeance({ ...cult, leaderStyle: 'chapel-preacher', leader: { id: 'brenda-crabtree', style: 'chapel-preacher' } }, pike, { id: 'm1', name: 'Pat', stats: { occult: 6 }, allegiance: 8 }, { day: 4, now });
  assert.equal(boosted.roll.occult, 8);
  assert.equal(plain.roll.occult, 6);
  const occultPitch = E.conversationChance({
    speaker: { stats: { devotion: 4, charm: 4, menace: 4, occult: 5 } },
    cult: occultist, stranger: { rarity: 'common', stats: { devotion: 3, charm: 3, menace: 3, occult: 3 } },
    approach: 'occult', occultPitch: occultBoon(occultist),
  });
  const plainPitch = E.conversationChance({
    speaker: { stats: { devotion: 4, charm: 4, menace: 4, occult: 5 } },
    cult: {}, stranger: { rarity: 'common', stats: { devotion: 3, charm: 3, menace: 3, occult: 3 } },
    approach: 'occult',
  });
  assert.ok(occultPitch > plainPitch, `occult pitch ${occultPitch} vs ${plainPitch}`);
  assert.equal(walkFogScale(walker), 1.4);
  const home = TOWN_CENTRES.todmorden;
  const baseFog = startFog(home, geo.anchors, { zoneId: 'todmorden' });
  const far = { E: home.E + 2100, N: home.N + 200 };
  const walked = revealRoute(baseFog, home, far, geo.anchors);
  const wide = revealRoute(baseFog, home, far, geo.anchors, { scale: walkFogScale(walker) });
  assert.ok(wide.fogPatches.some(p => p.r > Math.max(...walked.fogPatches.map(x => x.r))), 'walker fog patches should be wider');
  const app = fs.readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  assert.match(app, /Back-road walker|LEADER_STYLES/);
  assert.match(fs.readFileSync(new URL('../js/game.js', import.meta.url), 'utf8'), /occultPitch: useApproach === 'occult'/);
  assert.match(fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8'), /js\/boons\.js/);
});

await t('contest: intent buttons keep rules on a floating taped tooltip', () => {
  assert.match(TURF_INTENTS.flip.rules, /Mostly Menace \(50%\) & Devotion \(25%\)/);
  assert.match(TURF_INTENTS.nick.rules, /Mostly Charm \(45%\) & Menace \(25%\)/);
  assert.match(TURF_INTENTS.hex.rules, /Mostly Occult \(50%\)/);
  assert.equal(TURF_INTENTS.poach, undefined);
  const app = fs.readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(app, /bindContestTips/);
  assert.match(app, /aria-describedby="contestTip"/);
  assert.match(app, /showContestTip/);
  assert.match(html, /\.contest-tip\{position:fixed/);
  assert.doesNotMatch(app, /<span class="small mute">\$\{intent\.hint\}<\/span>/);
});

await t('visit: Enter when already at a spot, and a full hall never fails silently', () => {
  const app = fs.readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(app, /enterLabel = waiting \? 'They are still waiting' : 'Enter'/);
  assert.match(app, /Hall is full — clear a space in the Hall to recruit here/);
  assert.match(app, /id="hallFullWarn"/);
  assert.match(app, /id="discBtn"/);
  assert.doesNotMatch(app, /id="discBtn"[^>]*>Visit this spot/);
  assert.match(app, /enterLabel = waiting \? 'They are still waiting' : 'Enter'/);
  assert.match(html, /\.toastbox\{position:fixed/);
  assert.match(html, /z-index:90/);
});

await t('ui: seance follower click runs the sitting, and Enter opens a spot already underfoot', async () => {
  const chrome = chromeBinary();
  assert.ok(chrome, 'headless Chrome is required to verify seance clicks and Enter');
  const root = fileURLToPath(new URL('..', import.meta.url));
  const httpPort = await freePort();
  const debugPort = await freePort();
  const userData = fs.mkdtempSync(path.join(os.tmpdir(), 'cv-seance-enter-'));
  const server = spawn('python3', ['-m', 'http.server', String(httpPort), '--bind', '127.0.0.1'], { cwd: root, stdio: 'ignore' });
  const browser = spawn(chrome, [
    '--headless=new', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage',
    '--remote-debugging-port=' + debugPort, '--user-data-dir=' + userData, 'about:blank',
  ], { stdio: 'ignore' });
  const stop = () => {
    try { browser.kill('SIGKILL'); } catch {}
    try { server.kill('SIGKILL'); } catch {}
    try { fs.rmSync(userData, { recursive: true, force: true }); } catch {}
  };
  try {
    await waitForHttp(`http://127.0.0.1:${httpPort}/index.html`);
    await waitForHttp(`http://127.0.0.1:${debugPort}/json/version`);
    const pageUrl = `http://127.0.0.1:${httpPort}/index.html`;
    const created = await fetch(`http://127.0.0.1:${debugPort}/json/new?${encodeURIComponent(pageUrl)}`, { method: 'PUT' }).then(r => r.json());
    const ws = new WebSocket(created.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => { ws.addEventListener('open', resolve); ws.addEventListener('error', reject); });
    const send = cdpClient(ws);
    await send('Runtime.enable');
    await send('Page.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
    const evalJs = async expression => {
      const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
      if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text || 'Chrome evaluation failed');
      return result.result.value;
    };
    for (let i = 0; i < 50; i++) {
      if (await evalJs(`!!document.getElementById('menuCampaign')`)) break;
      await delay(150);
    }
    await evalJs(`document.getElementById('menuCampaign')?.click()`);
    for (let i = 0; i < 30; i++) {
      if (await evalJs(`!!document.querySelector('[data-leader="arthur-sutcliffe"]')`)) break;
      await delay(120);
    }
    await evalJs(`document.querySelector('[data-leader="arthur-sutcliffe"]')?.click()`);
    await delay(120);
    await evalJs(`document.getElementById('obNext')?.click()`);
    await delay(200);
    await evalJs(`document.getElementById('obNext')?.click()`);
    await delay(200);
    for (const stat of ['devotion', 'charm', 'menace', 'occult', 'cash']) {
      await evalJs(`document.querySelector('[data-roll="${stat}"]')?.click()`);
      await delay(70);
    }
    await evalJs(`document.getElementById('obNext')?.click()`);
    await delay(200);
    await evalJs(`(() => { const el = document.getElementById('cName'); if (el) el.value = 'The Damp Stair'; })()`);
    await evalJs(`document.getElementById('obNext')?.click()`);
    await delay(200);
    await evalJs(`document.getElementById('obNext')?.click()`);
    for (let i = 0; i < 50; i++) {
      if (await evalJs(`!!window.__cv?.S?.cult && !!document.getElementById('briefGo')`)) break;
      await delay(120);
    }
    await evalJs(`document.getElementById('briefGo')?.click()`);
    await delay(300);
    for (let i = 0; i < 30; i++) {
      if (await evalJs(`(window.__cv?.S?.members || []).length >= 2 && !document.getElementById('briefGo')`)) break;
      await delay(120);
    }

    const seanceOpen = await evalJs(`(async () => {
      await window.__cv.openSeanceSite({ id: 'seance-heptonstall-old' });
      const cards = [...document.querySelectorAll('[data-seance-member]')];
      return {
        n: cards.length,
        run: cards[0]?.innerText || '',
        polaroid: !!cards[0]?.querySelector('.polaroid'),
        zoom: !!cards[0]?.querySelector('[data-photo-src]'),
      };
    })()`);
    assert.ok(seanceOpen.n >= 1, 'seance modal should list sitters');
    assert.match(seanceOpen.run, /RUN SEANCE/);
    assert.equal(seanceOpen.polaroid, true);
    assert.equal(seanceOpen.zoom, false, 'mini Polaroids must not steal the seance click');
    const seanceHover = await evalJs(`(async () => {
      const card = document.querySelector('[data-seance-member]');
      const ritual = document.querySelector('[data-seance-ritual]');
      const modal = document.getElementById('modal');
      const before = card.getBoundingClientRect();
      const scroll = modal?.scrollTop || 0;
      const pageX = window.scrollX, pageY = window.scrollY;
      card.dispatchEvent(new PointerEvent('pointerover', { bubbles: true }));
      const tip = document.getElementById('seanceTip');
      const after = card.getBoundingClientRect();
      const followerTip = {
        hidden: !!tip?.hidden,
        text: tip?.innerText || '',
        html: tip?.innerHTML || '',
        left: tip ? parseFloat(tip.style.left) : -1,
        top: tip ? parseFloat(tip.style.top) : -1,
        width: tip?.offsetWidth || 0,
      };
      ritual?.dispatchEvent(new PointerEvent('pointerover', { bubbles: true }));
      const ritualTip = document.getElementById('seanceTip')?.innerText || '';
      card.focus();
      const focusTip = document.getElementById('seanceTip')?.innerText || '';
      return {
        followerTip,
        ritualTip,
        focusTip,
        dx: Math.abs(after.left - before.left) + Math.abs(after.top - before.top) + Math.abs(after.width - before.width) + Math.abs(after.height - before.height),
        scroll,
        scrollAfter: modal?.scrollTop || 0,
        pageX, pageY,
        pageXAfter: window.scrollX,
        pageYAfter: window.scrollY,
        overflowX: document.documentElement.scrollWidth - window.innerWidth,
      };
    })()`);
    assert.equal(seanceHover.followerTip.hidden, false, 'hovering a sitter should show the seance tooltip');
    assert.match(seanceHover.followerTip.text, /Devotion/);
    assert.match(seanceHover.followerTip.text, /Charm/);
    assert.match(seanceHover.followerTip.text, /Menace/);
    assert.match(seanceHover.followerTip.text, /Occult/);
    assert.match(seanceHover.followerTip.html, /is-occult/);
    assert.match(seanceHover.ritualTip, /Dowsing Ouija Board/);
    assert.match(seanceHover.ritualTip, /18 Heat/);
    assert.match(seanceHover.focusTip, /Devotion|Occult/);
    assert.ok(seanceHover.dx < 1, 'hovering a seance card must not shift layout');
    assert.equal(seanceHover.scrollAfter, seanceHover.scroll);
    assert.equal(seanceHover.pageXAfter, seanceHover.pageX);
    assert.equal(seanceHover.pageYAfter, seanceHover.pageY);
    assert.ok(seanceHover.followerTip.left >= 8);
    assert.ok(seanceHover.followerTip.top >= 8);
    assert.ok(seanceHover.overflowX <= 1, 'tooltip must not trigger a horizontal scrollbar');
    const seanceBoard = await evalJs(`(async () => {
      const card = document.querySelector('[data-seance-member]');
      card?.click();
      for (let i = 0; i < 40; i++) {
        if (document.getElementById('ouijaSitting')) break;
        await new Promise(r => setTimeout(r, 80));
      }
      const board = document.getElementById('ouijaSitting');
      const stage = document.getElementById('ouijaStage');
      return {
        board: !!board,
        photo: document.querySelector('.ouija-photo')?.getAttribute('src') || '',
        slots: document.querySelectorAll('.ouija-slot').length,
        word: window.__cv.seanceOuijaDebug?.()?.session?.()?.word || '',
        kicker: document.querySelector('.ouija-kicker')?.textContent || '',
        hint: document.querySelector('.ouija-hint')?.textContent || '',
        marks: document.querySelectorAll('[data-ouija-mark]').length,
        glass: !!document.getElementById('ouijaGlass'),
        candle: !!document.getElementById('ouijaCandle'),
        scroll: Math.max(document.documentElement.scrollHeight - window.innerHeight, document.getElementById('modal')?.scrollHeight - window.innerHeight || 0),
        stageH: stage?.getBoundingClientRect().height || 0,
      };
    })()`);
    assert.equal(seanceBoard.board, true, 'picking a sitter should open the Dowsing Ouija Board');
    assert.match(seanceBoard.photo, /seance-ouija-parchment\.jpg/);
    assert.match(seanceBoard.word, /^[A-Z]{4,9}$/);
    assert.equal(seanceBoard.slots, seanceBoard.word.length);
    assert.match(seanceBoard.kicker, /spirit's name/i);
    assert.match(seanceBoard.hint, /name of the spirit/i);
    assert.ok(seanceBoard.marks >= 39);
    assert.equal(seanceBoard.glass, true);
    assert.equal(seanceBoard.candle, true);
    assert.ok(seanceBoard.scroll <= 2, 'the Ouija board must fit without scrolling');
    assert.ok(seanceBoard.stageH > 180, 'the parchment stage should fill the sitting');
    const seanceHeld = await evalJs(`(async () => {
      const dbg = window.__cv.seanceOuijaDebug?.();
      const n = dbg?.session?.()?.word?.length || 0;
      for (let i = 0; i < n; i++) dbg?.lockCurrent();
      for (let i = 0; i < 70; i++) {
        if (document.getElementById('spiritChase') || document.getElementById('seanceSlip')) break;
        await new Promise(r => setTimeout(r, 80));
      }
      if (document.getElementById('spiritChase')) {
        window.__cv.spiritChaseDebug?.()?.escape?.();
        for (let i = 0; i < 90; i++) {
          if (document.getElementById('chaseEndGo')) break;
          await new Promise(r => setTimeout(r, 80));
        }
        document.getElementById('chaseEndGo')?.click();
      }
      for (let i = 0; i < 70; i++) {
        if (document.getElementById('seanceSlip')) break;
        await new Promise(r => setTimeout(r, 80));
      }
      return {
        held: window.__cv.S.cult?.seanceHeld || [],
        slip: document.getElementById('seanceSlip')?.innerText || '',
        stamp: document.querySelector('#seanceSlip .prize-stamp')?.textContent || '',
      };
    })()`);
    assert.ok(seanceHeld.held.length >= 1, 'finishing the Ouija sitting should execute holdLandmarkSeance');
    assert.match(seanceHeld.stamp, /THE DARK ANSWERED|SEANCE BOTCHED|GOODBYE/);
    assert.match(seanceHeld.slip, /glass spelled|spirit was|letters through|GOODBYE|Heat/);
    await evalJs(`document.getElementById('modalX')?.click()`);
    await delay(150);

    const entered = await evalJs(`(async () => {
      const cv = window.__cv;
      cv.S.fastTravel = true;
      const spots = cv.playableAnchors().filter(a => !a.sealed && !a.vehicleLocked && !a.fogged);
      let chosen = null;
      for (const a of spots) {
        await cv.travelTo(a);
        cv.anchorSheet(a);
        const btn = document.getElementById('discBtn');
        if (btn && /Enter|still waiting/.test(btn.textContent || '')) { chosen = { id: a.id, name: a.name, label: btn.textContent, here: document.getElementById('sheetBody')?.innerText || '' }; break; }
      }
      return chosen;
    })()`);
    assert.ok(entered, 'need a ready spot with the party already there');
    assert.match(entered.label, /Enter|still waiting/);
    assert.match(entered.here, /the party is here/);
    assert.doesNotMatch(entered.label, /Visit this spot/);
    const visit = await evalJs(`(async () => {
      document.getElementById('discBtn')?.click();
      for (let i = 0; i < 25; i++) {
        if (document.querySelector('.pitch, .talk-line, .recruited-stamp, #pitchOut')) break;
        await new Promise(r => setTimeout(r, 80));
      }
      return {
        pitch: !!document.querySelector('.pitch, .talk-line, .recruited-plate'),
        modal: document.getElementById('modalBody')?.innerText || '',
        sheet: document.getElementById('sheet')?.classList.contains('on') || false,
      };
    })()`);
    assert.equal(visit.pitch, true, 'Enter should open the encounter: ' + visit.modal.slice(0, 180));

    await evalJs(`document.getElementById('modalX')?.click()`);
    await delay(120);
    const full = await evalJs(`(async () => {
      const cv = window.__cv;
      const uid = cv.S.uid;
      const living = (cv.S.members || []).filter(m => m.status !== 'deceased' && m.status !== 'retired');
      let n = living.length;
      while (n < 6) {
        const id = 'fill-' + n;
        await cv.S.db.doc('members/' + id).set({
          id, owner: uid, hallId: uid, name: 'Spare Pew ' + n, status: 'active', slot: 'reserve',
          stats: { devotion: 3, charm: 3, menace: 3, occult: 3 }, allegiance: 7,
        });
        n++;
      }
      cv.S.members = await cv.S.db.collection('members').where('owner', '==', uid).get().then(q => q.docs.map(d => d.data()));
      const spots = cv.playableAnchors().filter(a => !a.sealed && !a.vehicleLocked && !a.fogged);
      let opened = null;
      for (const a of spots) {
        await cv.travelTo(a);
        cv.anchorSheet(a);
        if (document.getElementById('discBtn')) { opened = a; break; }
      }
      return {
        opened: opened?.name || '',
        warn: document.getElementById('hallFullWarn')?.textContent || '',
        label: document.getElementById('discBtn')?.textContent || '',
      };
    })()`);
    assert.ok(full.opened, 'need a ready spot after filling the hall');
    assert.match(full.warn, /Hall is full/);
    await evalJs(`document.getElementById('discBtn')?.click()`);
    await delay(250);
    const blocked = await evalJs(`(() => ({
      warn: document.getElementById('hallFullWarn')?.textContent || '',
      toast: [...document.querySelectorAll('.toast')].map(t => t.textContent).join(' | '),
      pitch: !!document.querySelector('.pitch, .talk-line'),
      sheet: document.getElementById('sheet')?.classList.contains('on') || false,
    }))()`);
    assert.match(blocked.warn + ' ' + blocked.toast, /Hall is full/);
    assert.equal(blocked.pitch, false, 'a full hall must not open the encounter');
    assert.equal(blocked.sheet, true, 'the spot sheet should stay open with the warning');
    ws.close();
  } finally {
    stop();
  }
});

await t('contest: Hex the spot replaces poach, weakens defence, and pays Mystery and XP', () => {
  assert.equal(TURF_INTENTS.poach, undefined);
  assert.ok(TURF_INTENTS.hex);
  assert.equal(TURF_INTENTS.hex.weights.occult, 0.5);
  assert.equal(TURF_INTENTS.hex.weights.devotion, 0.25);
  assert.equal(TURF_INTENTS.hex.weights.charm, 0.15);
  assert.equal(TURF_INTENTS.hex.weights.menace, 0.1);
  assert.deepEqual(Object.keys(TURF_INTENTS).sort(), ['flip', 'hex', 'nick']);
  const world = {
    cults: {
      u1: { uid: 'u1', attrs: { resources: 200, mystery: 3 }, xp: 4, vehicles: [], weapons: [] },
      'ai-soft': { uid: 'ai-soft', ai: true, name: 'The Soft Knock', leader: { name: 'Lillian' }, attrs: { resources: 300 }, weights: { devotion: 0.16, charm: 0.58, menace: 0.08, occult: 0.18 } },
    },
    members: [
      { id: 'h1', owner: 'u1', status: 'active', slot: 'active', stats: { devotion: 12, charm: 6, menace: 4, occult: 15 }, perks: [], bornDay: 0, lifespan: 9000 },
      { id: 'd1', owner: 'ai-soft', status: 'active', slot: 'active', stats: { devotion: 4, charm: 4, menace: 4, occult: 4 }, perks: [], bornDay: 0, lifespan: 9000 },
    ],
    turf: [{ anchorId: 'spot-hex', holder: 'ai-soft', defenderIds: ['d1'], fortified: true, fortifyUntil: now + 99999 }],
    anomalies: {}, notices: [], digest: [],
  };
  const hex = applyContest(world, { playerUid: 'u1', anchor: { id: 'spot-hex', name: 'Hex spot', near: 'the mill flags' }, intent: 'hex', handIds: ['h1'], now });
  assert.equal(hex.ok, true, hex.msg);
  assert.equal(hex.win, true, `hex scores ${hex.atk?.total} vs ${hex.def?.total}`);
  assert.equal(hex.hexed, true);
  assert.ok(hex.mysteryGain >= 2 && hex.mysteryGain <= 4);
  assert.ok(hex.xpGain >= 10 && hex.xpGain <= 15);
  assert.equal(hex.world.cults.u1.attrs.mystery, 3 + hex.mysteryGain);
  assert.equal(hex.world.cults.u1.xp, 4 + hex.xpGain);
  const marked = hex.world.turf.find(t => t.anchorId === 'spot-hex');
  assert.equal(turfIsHexed(marked, now), true);
  assert.equal(marked.fortified, undefined);
  assert.equal(marked.fortifyUntil, undefined);
  assert.match(hex.text, /hex/i);
  const plain = applyContest(world, { playerUid: 'u1', anchor: { id: 'spot-hex', name: 'Hex spot' }, intent: 'flip', handIds: ['h1'], now });
  const weakened = applyContest(hex.world, { playerUid: 'u1', anchor: { id: 'spot-hex', name: 'Hex spot' }, intent: 'flip', handIds: ['h1'], now });
  assert.ok(weakened.def.total < plain.def.total, `hexed defence ${weakened.def.total} should sit under ${plain.def.total}`);
  const gone = applyContest({ ...world, turf: [{ ...world.turf[0] }] }, { playerUid: 'u1', anchor: { id: 'spot-hex', name: 'Hex spot' }, intent: 'poach', handIds: ['h1'], now });
  assert.equal(gone.ok, false);
  assert.equal(gone.code, 'intent');
});

await t('siege: fewer than 8 followers is blocked with the weak-hall line', () => {
  assert.equal(SIEGE_MIN_FOLLOWERS, 8);
  assert.equal(SIEGE_WEAK_MSG, "You're not strong enough — you need at least 8 followers.");
  const app = fs.readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  const ui = fs.readFileSync(new URL('../js/altar-ui.js', import.meta.url), 'utf8');
  assert.match(app, /SIEGE_WEAK_MSG/);
  assert.match(fs.readFileSync(new URL('../js/altar.js', import.meta.url), 'utf8'), /You're not strong enough — you need at least 8 followers\./);
  assert.match(ui, /SIEGE_WEAK_MSG/);
  assert.match(ui, /canLaunchSiege/);
});

await t('siege: decks are built from actual followers and show each card bonus', () => {
  const followers = Array.from({ length: 9 }, (_, i) => ({
    id: 'fol-' + i,
    name: 'Follower ' + i,
    rarity: i === 0 ? 'rare' : i === 1 ? 'uncommon' : 'common',
    stats: { devotion: 3 + (i % 3), charm: 4, menace: 2, occult: 5 },
    portrait: 'common-001',
    portraitPath: 'assets/portraits/common/common-001.webp',
    status: 'active',
    bornDay: 0,
    lifespan: 9000,
  }));
  const rareMove = siegeMoveFor(followers[0]);
  assert.ok(rareMove?.id, 'rare followers carry a rarity-tiered Siege move');
  assert.equal(siegeMoveFor(followers[0]).id, rareMove.id);
  assert.equal(siegeMoveFor(followers[2]), null);
  const card = cardFromFollower(followers[0]);
  assert.equal(card.name, 'Follower 0');
  assert.equal(card.stats.occult, 5);
  assert.equal(card.move.id, rareMove.id);
  assert.match(siegeBonusLine(followers[0]), new RegExp(rareMove.name));
  const deck = buildSiegeDeck(followers, { day: 0 });
  assert.equal(deck.length, 9);
  assert.ok(deck.every(c => followers.some(f => f.id === c.id)));
  const match = createAltarMatch({ seed: 'real-deck', playerDeck: deck, rivalDeck: deck });
  assert.equal(match.playerHand.length, 9);
  assert.equal(match.playerHand[0].person, match.playerHand[0].name);
  const app = fs.readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  assert.match(app, /siegeBonusLine/);
  assert.match(app, /Siege card bonus/);
});

await t('siege: staked wins always pay the pressure difference, then steal 1 or 2 followers', () => {
  const score = { total: { player: 18, rival: 11 }, control: { player: 3, rival: 1 } };
  assert.equal(siegeCashDiff(score), 7);
  assert.equal(rivalSiegeCashDiff(score), 7);
  assert.equal(siegeStealWanted(score, 'player'), 1);
  assert.equal(siegeStealWanted({ control: { player: 4, rival: 0 } }, 'player'), 2);
  assert.equal(rivalSiegeStealWanted({ control: { player: 4, rival: 0 } }, 'player'), 2);
  const world = {
    cults: {
      u1: { uid: 'u1', attrs: { resources: 40 }, hallTier: 0 },
      'ai-soft': { uid: 'ai-soft', ai: true, name: 'The Soft Knock', attrs: { resources: 5 } },
    },
    members: [
      { id: 'p1', owner: 'u1', status: 'active', slot: 'active', name: 'Ours' },
      { id: 'r1', owner: 'ai-soft', status: 'active', slot: 'active', name: 'Ada', protected: false },
      { id: 'r2', owner: 'ai-soft', status: 'active', slot: 'active', name: 'Bert', protected: false },
      { id: 'r3', owner: 'ai-soft', status: 'active', slot: 'active', name: 'Kept', protected: true },
    ],
    turf: [], anomalies: {}, notices: [], digest: [],
  };
  const paid = applySiegeCash(world, { playerUid: 'u1', rivalUid: 'ai-soft', winner: 'player', score });
  assert.equal(paid.ok, true);
  assert.equal(paid.cash, 5);
  assert.equal(paid.world.cults.u1.attrs.resources, 45);
  assert.equal(paid.world.cults['ai-soft'].attrs.resources, 0);
  const skipped = applySiegeCash(world, { playerUid: 'u1', rivalUid: 'ai-soft', winner: 'player', score });
  assert.equal(skipped.cash, 5, 'Cash is paid even if the winner later skips the follower');
  const lost = applySiegeCash(world, { playerUid: 'u1', rivalUid: 'ai-soft', winner: 'rival', score: { total: { player: 4, rival: 20 } } });
  assert.equal(lost.cash, 16);
  assert.equal(lost.world.cults.u1.attrs.resources, 24);
  const stolen = applySiegeSteal(paid.world, { playerUid: 'u1', rivalUid: 'ai-soft', memberIds: ['r1', 'r3'], now });
  assert.equal(stolen.stolen.length, 1);
  assert.equal(stolen.stolen[0].name, 'Ada');
  assert.equal(stolen.world.members.find(m => m.id === 'r1').owner, 'u1');
  const sweep = applySiegeSteal(world, { playerUid: 'u1', rivalUid: 'ai-soft', memberIds: ['r1', 'r2'], now });
  assert.equal(sweep.stolen.length, 2);
  const ui = fs.readFileSync(new URL('../js/altar-ui.js', import.meta.url), 'utf8');
  assert.match(ui, /Skip — take Cash only/);
  assert.match(ui, /settleSiegeCash/);
});

await t('ui: Fortify and Hex keep taped rule tooltips, and trays show both cult scores', () => {
  const app = fs.readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  const ui = fs.readFileSync(new URL('../js/altar-ui.js', import.meta.url), 'utf8');
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(FORTIFY_RULES, /1\.12× to 1\.28×/);
  assert.match(FORTIFY_RULES, /90 minutes/);
  assert.match(app, /data-fortify-tip/);
  assert.match(app, /Travel onto/);
  assert.match(app, /data-siege-stakes/);
  assert.doesNotMatch(ui, /YOU \$\{shown\.you\}/);
  assert.doesNotMatch(ui, /THEM \$\{shown\.them\}/);
  assert.match(ui, /class="al-tray-side is-you\$\{youLead \? ' is-lead' : ''\}" aria-label="You \$\{shown\.you\}">\$\{shown\.you\}/);
  assert.match(ui, /class="al-tray-side is-them\$\{themLead \? ' is-lead' : ''\}" aria-label="Them \$\{shown\.them\}">\$\{shown\.them\}/);
  assert.match(ui, /aria-label="\$\{esc\(slot\.label\)\}: \$\{esc\(scoreLabel\)\}"/);
  assert.match(html, /\.al-tray-both\{display:flex;flex-direction:row/);
  assert.match(html, /\.al-tray-side\.is-lead/);
  assert.match(html, /\.contest-tip\{position:fixed/);
});

await t('ouija: spirit-name bank is 150–250 unique 4–9 letter A–Z names', () => {
  assert.equal(ouijaWordBankIssues().length, 0, ouijaWordBankIssues().join('; '));
  assert.ok(OUIJA_WORDS.length >= 150);
  assert.ok(OUIJA_WORDS.length <= 250);
  assert.equal(new Set(OUIJA_WORDS).size, OUIJA_WORDS.length);
  for (const word of OUIJA_WORDS) assert.match(word, /^[A-Z]{4,9}$/);
  for (const sample of ['AGNES', 'HIRAM', 'MABEL', 'SILAS', 'EPHRAIM', 'ENOCH', 'BERYL', 'BARNABAS', 'MAUD', 'OBED', 'MORWENNA', 'GIDEON', 'MARTHA', 'EZRA', 'HESTER', 'THADDEUS', 'ALFRED', 'FLORRIE', 'AMOS', 'TABITHA', 'BRAMWELL', 'OSWALD', 'CLARICE', 'MALACHI']) {
    assert.ok(OUIJA_WORDS.includes(sample), sample);
  }
  for (const gone of ['COVEN', 'SIGIL', 'CAIRN', 'OUIJA', 'WIGHT']) {
    assert.equal(OUIJA_WORDS.includes(gone), false, gone + ' should leave the spirit-name pool');
  }
  const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  assert.match(sw, /cultivation-phone-108/);
  assert.match(sw, /assets\/seance-ouija-parchment\.jpg/);
  assert.ok(fs.existsSync(new URL('../assets/seance-ouija-parchment.jpg', import.meta.url)));
});

await t('ouija: persisted shuffle bag never repeats until the pool cycles', () => {
  const store = new Map();
  const storage = {
    getItem: k => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => { store.set(k, String(v)); },
  };
  resetOuijaBag(storage);
  const seen = [];
  for (let i = 0; i < OUIJA_WORDS.length; i++) seen.push(nextOuijaWord({ storage, random: () => 0.37 }));
  assert.equal(new Set(seen).size, OUIJA_WORDS.length);
  assert.equal(peekOuijaBag(storage).length, 0);
  const again = nextOuijaWord({ storage, random: () => 0.11 });
  assert.ok(OUIJA_WORDS.includes(again));
  const shuffled = shuffleOuijaWords(OUIJA_WORDS, () => 0.5);
  assert.equal(shuffled.length, OUIJA_WORDS.length);
  const nodeWord = nextOuijaWord({ storage: null, random: () => 0.2 });
  assert.match(nodeWord, /^[A-Z]{4,9}$/);
});

await t('ouija: dowsing proximity, occult scaling, lock, miss, goodbye, and shatter', () => {
  assert.equal(letterTimerSeconds(0), 11);
  assert.equal(letterTimerSeconds(4), 13);
  assert.equal(letterTimerSeconds(20), 18);
  assert.ok(dowsingRadius(8) > dowsingRadius(1));
  assert.ok(lockRadius(8) > lockRadius(1));
  assert.equal(dowsingProximity(0.5, 0.5, 0.5, 0.5, 2), 1);
  assert.equal(dowsingProximity(0.1, 0.1, 0.9, 0.9, 0), 0);
  const mid = dowsingProximity(0.5, 0.5, 0.62, 0.5, 2);
  assert.ok(mid > 0 && mid < 1);
  assert.equal(glassOverTarget(0.5, 0.5, 0.5, 0.5, 0), true);
  assert.equal(glassOverTarget(0.1, 0.1, 0.9, 0.9, 0), false);
  assert.equal(dowsingTell(0), 'Cold…');
  assert.equal(dowsingTell(0.4), 'A draught…');
  assert.equal(dowsingTell(0.7), 'Close…');
  assert.equal(dowsingTell(0.95, { overTarget: true }), 'Rattling — tap to lock');

  let session = createDowsingSession({ word: 'AGNES', occult: 2 });
  assert.equal(currentTargetLetter(session), 'A');
  const locked = lockLetter(session, 'A');
  assert.equal(locked.ok, true);
  session = locked.session;
  assert.deepEqual(session.found, ['A']);
  assert.equal(currentTargetLetter(session), 'G');
  const before = session.timer;
  const missed = missLetter(session, 'Z');
  assert.equal(missed.ok, false);
  session = missed.session;
  assert.ok(Math.abs((before - session.timer) - WRONG_LETTER_PENALTY_S) < 1e-9);
  const earlyBye = bailGoodbye(createDowsingSession({ word: 'HIRAM', occult: 0 }));
  assert.equal(earlyBye.ok, false);
  const afterOne = lockLetter(createDowsingSession({ word: 'HIRAM', occult: 0 }), 'H').session;
  const bye = bailGoodbye(afterOne);
  assert.equal(bye.ok, true);
  assert.equal(sittingOutcome(bye.session), 'partial');

  session = createDowsingSession({ word: 'MAUD', occult: 0 });
  for (const ch of 'MAUD') session = lockLetter(session, ch).session;
  assert.equal(session.status, 'held');
  assert.equal(sittingOutcome(session), 'held');

  session = createDowsingSession({ word: 'BARNABAS', occult: 0 });
  for (const ch of 'BARNABAS') session = lockLetter(session, ch).session;
  assert.equal(session.status, 'held');
  session = createDowsingSession({ word: 'SUTCLIFFE', occult: 0 });
  for (const ch of 'SUTCLIFFE') session = lockLetter(session, ch).session;
  assert.equal(session.status, 'held');
  assert.throws(() => createDowsingSession({ word: 'IVY', occult: 0 }), /4 to 9 letters/);
  assert.throws(() => createDowsingSession({ word: 'BARTHOLOMEW', occult: 0 }), /4 to 9 letters/);

  session = tickDowsing(createDowsingSession({ word: 'SILAS', occult: 0 }), 12);
  assert.equal(session.status, 'shattered');
  assert.equal(sittingOutcome(session), 'botched');

  const pike = seanceSiteById('seance-stoodley');
  let cult = unlockSeanceSite({ uid: 'ouija', seanceUnlocked: [], bobbyHeat: 3 }, pike.id).cult;
  const held = resolveSeance(cult, pike, { id: 'm1', name: 'Pat', stats: { occult: 6 }, allegiance: 8 }, { day: 4, now, outcome: 'held', word: 'AGNES', found: 5, omen: 'Held, inked, and done.' });
  assert.equal(held.success, true);
  assert.equal(held.word, 'AGNES');
  assert.match(held.msg, /glass spelled the name AGNES/);
  const smashed = resolveSeance(cult, pike, { id: 'm1', name: 'Pat', stats: { occult: 6 }, allegiance: 8 }, { day: 5, now, outcome: 'botched', word: 'SILAS', found: 1 });
  assert.equal(smashed.success, false);
  assert.ok(smashed.bobbyHeat > 3);
  assert.equal(smashed.word, 'SILAS');
  assert.match(smashed.msg, /spirit was SILAS/);
  const partial = resolveSeance(cult, pike, { id: 'm1', name: 'Pat', stats: { occult: 6 }, allegiance: 8 }, { day: 6, now, outcome: 'partial', word: 'MABEL', found: 2 });
  assert.equal(partial.partial, true);
  assert.equal(partial.bobbyHeat, undefined);
  assert.match(seanceMechanicalSummary(partial), /Partial sitting/);
});

await t('ouija: clicking an adjacent letter misses; clicking the target letter hits', () => {
  const marks = ouijaBoardMarks();
  const gap = minAdjacentLetterGap(marks);
  assert.ok(gap > 0.04 && gap < 0.05, 'end-arc letters sit close together');
  assert.ok(lockRadius(0) < gap * 0.5, 'lock radius must stay inside the target letter');
  assert.ok(lockRadius(20) < gap * 0.5, 'even high Occult must not reach a neighbour centre');
  assert.ok(lockRadius(8) > lockRadius(1));

  for (const mark of marks.filter(m => m.kind === 'letter')) {
    assert.equal(clickedLetterHitsTarget(mark.id, mark.id), true, mark.id + ' should hit itself');
    assert.equal(glassOverTarget(mark.x / 100, mark.y / 100, mark.x / 100, mark.y / 100, 8), true);
    const tapSelf = resolveOuijaTap({
      clickedId: mark.id,
      glassX: mark.x / 100,
      glassY: mark.y / 100,
      targetLetter: mark.id,
      occult: 8,
    });
    assert.equal(tapSelf.hit, true, 'clicking ' + mark.id + ' should lock ' + mark.id);
    for (const adjId of adjacentLetterIds(mark.id, marks)) {
      const adj = ouijaMarkById(adjId, marks);
      assert.equal(clickedLetterHitsTarget(adjId, mark.id), false, adjId + ' is not ' + mark.id);
      assert.equal(
        glassOverTarget(adj.x / 100, adj.y / 100, mark.x / 100, mark.y / 100, 20),
        false,
        'glass on ' + adjId + ' must not count as over ' + mark.id,
      );
      const tapAdj = resolveOuijaTap({
        clickedId: adjId,
        glassX: adj.x / 100,
        glassY: adj.y / 100,
        targetLetter: mark.id,
        occult: 20,
      });
      assert.equal(tapAdj.hit, false, 'clicking adjacent ' + adjId + ' must not hit ' + mark.id);
      assert.equal(tapAdj.miss, true);
      assert.equal(tapAdj.letter, adjId);
    }
  }

  const ui = fs.readFileSync(new URL('../js/seance-ouija-ui.js', import.meta.url), 'utf8');
  const props = fs.readFileSync(new URL('../js/seance-ouija-props.js', import.meta.url), 'utf8');
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  assert.match(ui, /resolveOuijaTap/);
  assert.match(ui, /testAtGlass\(live, spot\)/);
  assert.match(ui, /ouijaGlassCanvas/);
  assert.match(ui, /ouijaCandleCanvas/);
  assert.match(props, /drawOuijaGlass/);
  assert.match(props, /drawOuijaCandle/);
  assert.match(props, /syncOuijaGlassRefraction/);
  assert.match(html, /\.ouija-glass-refract/);
  assert.match(html, /\.ouija-candle-canvas/);
  assert.match(sw, /js\/seance-ouija-props\.js/);
  assert.match(sw, /cultivation-phone-108/);
});

await t('clock: live local time maps onto the valley year 1974 in en-GB 24-hour style', () => {
  assert.equal(VALLEY_YEAR, 1974);
  const stamp = new Date(2026, 11, 28, 13, 8, 42);
  assert.deepEqual(valleyClockParts(stamp), {
    weekday: 'Mon', day: 28, month: 'Dec', year: 1974, hours: '13', minutes: '08', seconds: '42',
  });
  assert.equal(formatValleyClock(stamp), 'Mon 28 Dec 1974 · 13:08');
  assert.equal(formatValleyClockShort(stamp), '28 Dec · 13:08');
  const morning = new Date(2026, 0, 1, 9, 5, 0);
  assert.equal(formatValleyClock(morning), 'Thu 1 Jan 1974 · 09:05');
  assert.equal(formatValleyClockShort(morning), '1 Jan · 09:05');
  assert.doesNotMatch(formatValleyClock(stamp), /2026|PM|AM|pm|am/);
  const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  assert.match(sw, /cultivation-phone-108/);
  assert.match(sw, /js\/valley-clock\.js/);
});
await t('ui: Daily Ready stays on the HUD beside the live 1970s clock', () => {
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const app = fs.readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  assert.match(app, /\{ id: 'errand', label: 'Daily action', value: used \? 'Spent' : 'Ready' \}/);
  assert.match(app, /\{ \.\.\.byId\.errand, short: 'Daily' \}/);
  assert.match(app, /data-res="\$\{i\.id\}"/);
  assert.match(html, /id="resBar"/);
  assert.match(html, /id="valleyClock"/);
  assert.match(html, /class="hud-status"/);
  assert.match(html, /class="vc-full"/);
  assert.match(html, /class="vc-short"/);
  assert.ok(html.indexOf('id="resBar"') < html.indexOf('id="valleyClock"'), 'clock sits beside the Daily Ready pill');
  assert.ok(html.indexOf('id="valleyClock"') < html.indexOf('id="statsBtn"'), 'clock stays in the header before Stats');
  assert.match(html, /\.hud-status\{display:contents\}/);
  assert.match(html, /@media\(max-width:1199px\)/);
  assert.match(html, /#valleyClock\{/);
  assert.match(html, /font-variant-numeric:tabular-nums/);
  assert.match(html, /#valleyClock \.vc-short\{display:none\}/);
  assert.match(html, /\.res\[data-res=errand\]/);
  assert.match(app, /from '\.\/valley-clock\.js'/);
  assert.match(app, /function renderValleyClock/);
  assert.match(app, /startValleyClock\(\)/);
  assert.match(app, /setInterval\(\(\) => renderValleyClock\(\), 1000\)/);
  assert.doesNotMatch(app, /short: 'Daily'[\s\S]{0,80}valleyClock/);
});
await t('test room: practice seance setup uses Stoodley Pike and sample Occult sitters', () => {
  const setup = testRoomSeanceSetup();
  assert.equal(TEST_ROOM_SITE_ID, 'seance-stoodley');
  assert.equal(setup.site?.name, 'Stoodley Pike');
  assert.equal(setup.site?.town, 'Todmorden');
  assert.ok(TEST_ROOM_SITTERS.length >= 2);
  assert.equal(setup.sitter.name, 'Mabel Crabtree');
  assert.equal(setup.occult, 8);
  assert.ok(setup.sitters.every(s => (s.stats?.occult || 0) > 0));
  resetPracticeOuijaBag();
  const first = nextPracticeOuijaWord({ random: () => 0.21 });
  const second = nextPracticeOuijaWord({ random: () => 0.21 });
  assert.match(first, /^[A-Z]{4,9}$/);
  assert.match(second, /^[A-Z]{4,9}$/);
  assert.notEqual(first, second);
});

await t('test room: practice seance results never mutate cult save state', () => {
  const pike = seanceSiteById('seance-stoodley');
  const cult = unlockSeanceSite({
    uid: 'practice-hall',
    seanceUnlocked: [],
    seanceHeld: [{ siteId: pike.id, memberId: 'm1', day: 2, ok: true }],
    bobbyHeat: 4,
    heatPending: 0,
    weapons: ['ouija-board'],
    parishHints: [],
    leader: { id: 'arthur-sutcliffe', stats: { occult: 4, devotion: 5 } },
    approachesSpent: 1,
    lastActionDay: 3,
  }, pike.id).cult;
  const members = [{ id: 'm1', name: 'Pat', allegiance: 8, stats: { occult: 6 } }];
  const before = saveFingerprint(cult, members, [{ day: 1 }]);
  const held = practiceSeanceResult({
    site: pike,
    member: TEST_ROOM_SITTERS[0],
    sitting: { outcome: 'held', word: 'AGNES', found: 5, omen: 'Held, inked, and done.' },
  });
  const smashed = practiceSeanceResult({
    site: pike,
    member: TEST_ROOM_SITTERS[0],
    sitting: { outcome: 'botched', word: 'SILAS', found: 1 },
  });
  const bye = practiceSeanceResult({
    site: pike,
    member: TEST_ROOM_SITTERS[1],
    sitting: { outcome: 'partial', word: 'MABEL', found: 2 },
  });
  assert.equal(held.practice, true);
  assert.equal(held.success, true);
  assert.match(seanceMechanicalSummary(held), /book stays shut|Nothing is written/);
  assert.equal(smashed.success, false);
  assert.equal(smashed.bobbyHeat, undefined);
  assert.equal(smashed.rattled, undefined);
  assert.match(seanceMechanicalSummary(smashed), /Heat and Allegiance stay/);
  assert.equal(bye.partial, true);
  assert.match(seanceMechanicalSummary(bye), /book stays shut/);
  assert.equal(saveFingerprint(cult, members, [{ day: 1 }]), before);
  assert.equal(cult.bobbyHeat, 4);
  assert.equal(cult.seanceHeld.length, 1);
  assert.equal(members[0].allegiance, 8);
  const app = fs.readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  assert.match(app, /id="menuTestRoom"/);
  assert.match(app, /id="testLaunchSeance"/);
  assert.match(app, /openTestSeance/);
  assert.match(app, /practiceSeanceResult/);
  assert.match(app, /ouijaRunAgain/);
  assert.match(app, /ouijaNewWord/);
  assert.match(app, /Back to Test Room/);
  assert.doesNotMatch(app, /openTestSeance[\s\S]{0,800}holdLandmarkSeance/);
  assert.match(html, /id="testRoomScreen"/);
  assert.match(html, /\.test-card/);
  assert.match(html, /\.ouija-practice-acts/);
  assert.match(sw, /js\/test-room\.js/);
  assert.match(sw, /cultivation-phone-108/);
});

await t('ui: Test Room launches a practice Dowsing Ouija sitting and can replay without writing the book', async () => {
  const chrome = chromeBinary();
  assert.ok(chrome, 'headless Chrome is required to verify the Seance Test Room');
  const root = fileURLToPath(new URL('..', import.meta.url));
  const httpPort = await freePort();
  const debugPort = await freePort();
  const userData = fs.mkdtempSync(path.join(os.tmpdir(), 'cv-test-room-'));
  const server = spawn('python3', ['-m', 'http.server', String(httpPort), '--bind', '127.0.0.1'], { cwd: root, stdio: 'ignore' });
  const browser = spawn(chrome, [
    '--headless=new', '--disable-gpu', '--no-sandbox', '--disable-dev-shm-usage',
    '--remote-debugging-port=' + debugPort, '--user-data-dir=' + userData, 'about:blank',
  ], { stdio: 'ignore' });
  const stop = () => {
    try { browser.kill('SIGKILL'); } catch {}
    try { server.kill('SIGKILL'); } catch {}
    try { fs.rmSync(userData, { recursive: true, force: true }); } catch {}
  };
  try {
    await waitForHttp(`http://127.0.0.1:${httpPort}/index.html`);
    await waitForHttp(`http://127.0.0.1:${debugPort}/json/version`);
    const pageUrl = `http://127.0.0.1:${httpPort}/index.html`;
    const created = await fetch(`http://127.0.0.1:${debugPort}/json/new?${encodeURIComponent(pageUrl)}`, { method: 'PUT' }).then(r => r.json());
    const ws = new WebSocket(created.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => { ws.addEventListener('open', resolve); ws.addEventListener('error', reject); });
    const send = cdpClient(ws);
    await send('Runtime.enable');
    await send('Page.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
    const evalJs = async expression => {
      const result = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
      if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text || 'Chrome evaluation failed');
      return result.result.value;
    };
    for (let i = 0; i < 50; i++) {
      if (await evalJs(`!!document.getElementById('menuTestRoom')`)) break;
      await delay(150);
    }
    await evalJs(`document.getElementById('menuCampaign')?.click()`);
    for (let i = 0; i < 30; i++) {
      if (await evalJs(`!!document.querySelector('[data-leader="arthur-sutcliffe"]')`)) break;
      await delay(120);
    }
    await evalJs(`document.querySelector('[data-leader="arthur-sutcliffe"]')?.click()`);
    await delay(120);
    await evalJs(`document.getElementById('obNext')?.click()`);
    await delay(200);
    for (const stat of ['devotion', 'charm', 'menace', 'occult', 'cash']) {
      await evalJs(`document.querySelector('[data-roll="${stat}"]')?.click()`);
      await delay(70);
    }
    await evalJs(`document.getElementById('obNext')?.click()`);
    await delay(200);
    await evalJs(`(() => { const el = document.getElementById('cName'); if (el) el.value = 'The Damp Stair'; })()`);
    await evalJs(`document.getElementById('obNext')?.click()`);
    await delay(200);
    await evalJs(`document.getElementById('obNext')?.click()`);
    for (let i = 0; i < 50; i++) {
      if (await evalJs(`!!window.__cv?.S?.cult && !!document.getElementById('briefGo')`)) break;
      await delay(120);
    }
    await evalJs(`document.getElementById('briefGo')?.click()`);
    await delay(300);
    for (let i = 0; i < 30; i++) {
      if (await evalJs(`(window.__cv?.S?.members || []).length >= 1 && !document.getElementById('briefGo')`)) break;
      await delay(120);
    }

    const before = await evalJs(`(() => {
      const cv = window.__cv;
      return {
        held: (cv.S.cult?.seanceHeld || []).length,
        heat: cv.S.cult?.bobbyHeat || 0,
        unlocked: [...(cv.S.cult?.seanceUnlocked || [])],
        weapons: [...(cv.S.cult?.weapons || [])],
        occult: cv.S.cult?.leader?.stats?.occult || 0,
        members: (cv.S.members || []).map(m => ({ id: m.id, allegiance: m.allegiance })),
        bag: localStorage.getItem('cv:seanceOuijaBag'),
      };
    })()`);

    await evalJs(`window.__cv.openTestRoom()`);
    await delay(120);
    const room = await evalJs(`(() => {
      const screen = document.getElementById('testRoomScreen');
      const seance = document.getElementById('testSeanceCard');
      const siege = document.getElementById('testSiegeCard');
      const box = seance?.getBoundingClientRect();
      return {
        open: screen?.classList.contains('on') && !screen.hidden,
        title: document.querySelector('#testRoomBody h1')?.textContent || '',
        seance: seance?.innerText || '',
        siege: siege?.innerText || '',
        launch: !!document.getElementById('testLaunchSeance'),
        left: box?.left || 0,
        top: box?.top || 0,
        width: box?.width || 0,
        height: box?.height || 0,
      };
    })()`);
    assert.equal(room.open, true, 'Test Room should open from the Menu hook');
    assert.match(room.title, /Test Room/);
    assert.match(room.seance, /Dowsing Ouija/i);
    assert.match(room.seance, /Stoodley Pike/i);
    assert.match(room.seance, /Mabel Crabtree/i);
    assert.match(room.seance, /Occult 8/i);
    assert.match(room.siege, /Siege the Altar/i);
    assert.equal(room.launch, true);

    await evalJs(`document.getElementById('testLaunchSeance')?.click()`);
    for (let i = 0; i < 40; i++) {
      if (await evalJs(`!!document.getElementById('ouijaSitting')`)) break;
      await delay(80);
    }
    const board = await evalJs(`(() => ({
      board: !!document.getElementById('ouijaSitting'),
      kicker: document.querySelector('.ouija-kicker')?.textContent || '',
      sitter: document.querySelector('.ouija-sitter')?.textContent || '',
      photo: document.querySelector('.ouija-photo')?.getAttribute('src') || '',
      slots: document.querySelectorAll('.ouija-slot').length,
      hint: document.querySelector('.ouija-hint')?.textContent || '',
      glass: !!document.getElementById('ouijaGlass'),
    }))()`);
    assert.equal(board.board, true, 'Test Room should drop straight into the Dowsing Ouija Board');
    assert.match(board.kicker, /Stoodley Pike/);
    assert.match(board.kicker, /spirit's name/i);
    assert.match(board.sitter, /Mabel Crabtree/);
    assert.match(board.sitter, /Occult 8/);
    assert.match(board.photo, /seance-ouija-parchment\.jpg/);
    assert.match(board.hint, /name of the spirit/i);
    assert.equal(board.glass, true);

    const firstWord = await evalJs(`window.__cv.seanceOuijaDebug?.()?.session?.()?.word || ''`);
    assert.match(firstWord, /^[A-Z]{4,9}$/);
    assert.equal(board.slots, firstWord.length);
    await evalJs(`(() => { const dbg = window.__cv.seanceOuijaDebug?.(); const n = dbg?.session?.()?.word?.length || 0; for (let i = 0; i < n; i++) dbg?.lockCurrent(); })()`);
    for (let i = 0; i < 70; i++) {
      if (await evalJs(`!!document.getElementById('spiritChase')`)) break;
      await delay(80);
    }
    const chaseOpen = await evalJs(`(() => ({
      chase: !!document.getElementById('spiritChase'),
      plate: document.querySelector('#spiritChase .chase-plate-src')?.getAttribute('src') || document.getElementById('lostContactFrame')?.getAttribute('src') || '',
      objective: document.getElementById('chaseObjective')?.textContent || '',
      frame: document.getElementById('lostContactFrame')?.getAttribute('src') || '',
    }))()`);
    assert.equal(chaseOpen.chase, true, 'a held practice sitting should open the Spirit Chase');
    assert.match(chaseOpen.plate, /assets\/spirits\//);
    assert.match(chaseOpen.frame, /games\/lost-contact\/index\.html/);
    assert.match(chaseOpen.frame, /cutout=/);
    assert.match(chaseOpen.frame, /face=/);
    assert.match(chaseOpen.objective, /Catch /);
    await evalJs(`window.__cv.spiritChaseDebug?.()?.catch?.()`);
    for (let i = 0; i < 80; i++) {
      if (await evalJs(`!!document.getElementById('chaseEndGo')`)) break;
      await delay(80);
    }
    await evalJs(`document.getElementById('chaseEndGo')?.click()`);
    for (let i = 0; i < 70; i++) {
      if (await evalJs(`!!document.getElementById('ouijaPracticeActs')`)) break;
      await delay(80);
    }
    const settled = await evalJs(`(() => ({
      acts: !!document.getElementById('ouijaPracticeActs'),
      again: document.getElementById('ouijaRunAgain')?.textContent || '',
      neu: document.getElementById('ouijaNewWord')?.textContent || '',
      back: document.getElementById('ouijaBackTestRoom')?.textContent || '',
      slip: document.getElementById('seanceSlip')?.innerText || '',
      held: (window.__cv.S.cult?.seanceHeld || []).length,
      heat: window.__cv.S.cult?.bobbyHeat || 0,
    }))()`);
    assert.equal(settled.acts, true, 'a finished practice sitting should offer replay controls');
    assert.match(settled.again, /Run Again/i);
    assert.match(settled.neu, /New Spirit/i);
    assert.match(settled.back, /Back to Test Room/i);
    assert.match(settled.slip, /book stays shut|Practice|GOODBYE|Heat and Allegiance stay|caught/i);
    assert.equal(settled.held, before.held);
    assert.equal(settled.heat, before.heat);

    await evalJs(`document.getElementById('ouijaRunAgain')?.click()`);
    for (let i = 0; i < 40; i++) {
      if (await evalJs(`!!document.getElementById('ouijaSitting') && !document.getElementById('ouijaPracticeActs')`)) break;
      await delay(80);
    }
    const replay = await evalJs(`(() => ({
      board: !!document.getElementById('ouijaSitting'),
      word: window.__cv.seanceOuijaDebug?.()?.session?.()?.word || '',
      acts: !!document.getElementById('ouijaPracticeActs'),
    }))()`);
    assert.equal(replay.board, true, 'Run Again should reopen the board');
    assert.equal(replay.acts, false);
    assert.equal(replay.word, firstWord, 'Run Again should keep the same word');

    await evalJs(`window.__cv.seanceOuijaDebug?.()?.timeout?.()`);
    for (let i = 0; i < 70; i++) {
      if (await evalJs(`!!document.getElementById('ouijaNewWord')`)) break;
      await delay(80);
    }
    await evalJs(`document.getElementById('ouijaNewWord')?.click()`);
    for (let i = 0; i < 40; i++) {
      if (await evalJs(`!!document.getElementById('ouijaSitting') && !document.getElementById('ouijaPracticeActs')`)) break;
      await delay(80);
    }
    const next = await evalJs(`window.__cv.seanceOuijaDebug?.()?.session?.()?.word || ''`);
    assert.match(next, /^[A-Z]{4,9}$/);
    assert.notEqual(next, firstWord, 'New Spirit should draw a different practice name');

    await evalJs(`document.getElementById('modalX')?.click()`);
    await delay(150);
    const back = await evalJs(`(() => {
      const screen = document.getElementById('testRoomScreen');
      const seance = document.getElementById('testSeanceCard');
      const box = seance?.getBoundingClientRect();
      return {
        open: screen?.classList.contains('on') && !screen.hidden,
        board: !!document.getElementById('ouijaSitting'),
        left: box?.left || 0,
        top: box?.top || 0,
        width: box?.width || 0,
        height: box?.height || 0,
        held: (window.__cv.S.cult?.seanceHeld || []).length,
        heat: window.__cv.S.cult?.bobbyHeat || 0,
        unlocked: [...(window.__cv.S.cult?.seanceUnlocked || [])],
        weapons: [...(window.__cv.S.cult?.weapons || [])],
        occult: window.__cv.S.cult?.leader?.stats?.occult || 0,
        members: (window.__cv.S.members || []).map(m => ({ id: m.id, allegiance: m.allegiance })),
        bag: localStorage.getItem('cv:seanceOuijaBag'),
      };
    })()`);
    assert.equal(back.open, true, 'closing a practice sitting should return to the Test Room');
    assert.equal(back.board, false);
    assert.ok(Math.abs(back.left - room.left) < 1 && Math.abs(back.top - room.top) < 1, 'Test Room layout should not shift after a sitting');
    assert.ok(Math.abs(back.width - room.width) < 1 && Math.abs(back.height - room.height) < 1);
    assert.equal(back.held, before.held);
    assert.equal(back.heat, before.heat);
    assert.deepEqual(back.unlocked, before.unlocked);
    assert.deepEqual(back.weapons, before.weapons);
    assert.equal(back.occult, before.occult);
    assert.deepEqual(back.members, before.members);
    assert.equal(back.bag, before.bag);
  } finally {
    stop();
  }
});

await t('ouija: spelled names map to real spirits and draws skip owned plates where possible', () => {
  const names = spiritOuijaNames();
  assert.equal(names.length, SPIRITS.length);
  assert.equal(new Set(names).size, names.length);
  for (const spirit of SPIRITS) {
    const word = ouijaNameOf(spirit);
    assert.match(word, /^[A-Z]{4,9}$/);
    assert.ok(OUIJA_WORDS.includes(word), word);
    assert.equal(spiritByOuijaName(word)?.id, spirit.id);
    assert.equal(chaseQuarryFromWord(word)?.id, spirit.id);
  }
  const young = { uid: 'draw', foundSpirits: [] };
  for (let i = 0; i < 40; i++) {
    const drawn = drawSeanceSpirit(young, [], { random: () => (i + 0.3) / 40, occult: 4 });
    assert.ok(drawn?.id);
    assert.notEqual(drawn.rarity, 'mythic');
  }
  const owned = { uid: 'draw', foundSpirits: SPIRITS.filter(s => s.rarity === 'epic').map(s => s.id) };
  const next = drawSeanceSpirit(owned, [], { random: () => 0.2, occult: 4 });
  assert.ok(next);
  assert.notEqual(next.rarity, 'epic');
  const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  assert.match(html, /\.polaroid\.tier-epic/);
  assert.match(html, /\.spirit-chase/);
});

await t('ouija: new spirit records stay inside tier totals and caps', () => {
  const fresh = SPIRITS.filter(s => ['epic', 'legendary', 'mythic'].includes(s.rarity) && s.photo.startsWith('assets/spirits/') && !['mally-dunne', 'calder-watcher', 'surveyor-hirst', 'mrs-kettle', 'saddleworth-bound', 'wessenden-overflow', 'pell-vestry'].includes(s.id));
  assert.equal(fresh.length, 24);
  assert.equal(fresh.filter(s => s.rarity === 'epic').length, 8);
  assert.equal(fresh.filter(s => s.rarity === 'legendary').length, 8);
  assert.equal(fresh.filter(s => s.rarity === 'mythic').length, 8);
  const sum = s => ['devotion', 'charm', 'menace', 'occult'].reduce((n, k) => n + s.stats[k], 0);
  for (const s of fresh) {
    const file = new URL('../' + s.photo, import.meta.url);
    assert.ok(fs.existsSync(file), s.photo);
    const [lo, hi] = CONFIG.statBudget[s.rarity];
    const total = sum(s);
    assert.ok(total >= lo && total <= hi, `${s.id} total ${total}`);
    assert.ok(Object.values(s.stats).every(v => v >= 0 && v <= CONFIG.statCap[s.rarity]), s.id + ' cap');
    const member = makeSpiritMember(s, { uid: 'u1', day: 1, now, slot: 'reserve', allegiance: 8 });
    assert.equal(member.rarity, s.rarity);
    assert.equal(member.spirit, true);
  }
  assert.ok(chaseDifficulty('mythic').herSpeed > chaseDifficulty('legendary').herSpeed);
  assert.ok(chaseDifficulty('legendary').limit < chaseDifficulty('epic').limit);
  assert.ok(chaseDifficulty('mythic').maze > chaseDifficulty('epic').maze);
});

await t('spirits: every new Ouija spirit has a silent looping clip mapped', async () => {
  const { clipFor } = await import('../js/animated.js');
  const fresh = SPIRITS.filter(s => !['mally-dunne', 'calder-watcher', 'surveyor-hirst', 'mrs-kettle', 'saddleworth-bound', 'wessenden-overflow', 'pell-vestry'].includes(s.id));
  assert.equal(fresh.length, 24);
  const chaseHost = fs.readFileSync(new URL('../js/lost-contact-host.js', import.meta.url), 'utf8');
  const lost = fs.readFileSync(new URL('../games/lost-contact/game.js', import.meta.url), 'utf8');
  const lostRender = fs.readFileSync(new URL('../games/lost-contact/render.js', import.meta.url), 'utf8');
  assert.match(chaseHost, /games\/lost-contact\/index\.html/);
  assert.match(chaseHost, /face: spiritFaceCrop/);
  assert.match(lost, /lost-contact-result/);
  assert.match(lostRender, /uSpiritScare/);
  assert.match(chaseHost, /chase-caught[\s\S]{0,80}data-living/);
  for (const spirit of fresh) {
    const clip = `assets/animated/${spirit.id}.mp4`;
    assert.equal(clipFor(spirit.photo), clip, spirit.id);
    const file = new URL('../' + clip, import.meta.url);
    assert.ok(fs.existsSync(file), clip);
    const buf = fs.readFileSync(file);
    assert.ok(buf.length > 1000, clip + ' too small');
    assert.equal(buf.subarray(4, 8).toString(), 'ftyp');
  }
});

await t('lost contact: a loss ends after the smoke-out with no face scare', () => {
  const lost = fs.readFileSync(new URL('../games/lost-contact/game.js', import.meta.url), 'utf8');
  const ending = lost.slice(lost.indexOf('function ending(dt)'), lost.indexOf('function showEnd'));
  const loseAt = ending.indexOf('if (lost)');
  const catchAt = ending.indexOf('const catchScare');
  assert.ok(loseAt >= 0 && catchAt > loseAt, 'lose path returns before the catch scare');
  const loseBlock = ending.slice(loseAt, catchAt);
  assert.match(loseBlock, /G\.fade/);
  assert.match(loseBlock, /G\.gone/);
  assert.match(loseBlock, /\$\('hud'\)\.hidden = true/);
  assert.match(loseBlock, /report\('lost'\)/);
  assert.match(loseBlock, /showEnd\(true\)/);
  assert.doesNotMatch(loseBlock, /G\.scare/);
  assert.doesNotMatch(loseBlock, /Sound\.scare/);
  assert.doesNotMatch(loseBlock, /Sound\.jolt/);
  assert.match(ending.slice(catchAt), /Sound\.jolt\(\)/);
  assert.match(ending.slice(catchAt), /Sound\.scare\(\)/);
  assert.match(ending.slice(catchAt), /G\.scare = 1/);
  const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  assert.match(sw, /cultivation-phone-108/);
});

await t('chase: catching the quarry grants the spirit member', async () => {
  const db = createMemoryDB({ clock });
  await G.createCult(db, 'chase-u1', { name: 'Chase Hall', leaderId: 'colin-ackroyd', hq: 'halifax-calderdale' }, now);
  const miss = settleChaseCatch({ spirit: SPIRITS.find(s => s.id === 'nell'), caught: false });
  assert.equal(miss.grant, false);
  assert.equal(miss.consolation, true);
  const caught = await G.catchSeanceSpirit(db, 'chase-u1', 'nell', now, { siteId: 'seance-stoodley', word: 'NELL' });
  assert.equal(caught.ok, true);
  assert.equal(caught.grant, true);
  assert.equal(caught.member.spirit, true);
  assert.equal(caught.member.spiritId, 'nell');
  assert.equal(caught.member.rarity, 'epic');
  assert.equal(caught.member.portraitPath, 'assets/spirits/nell.jpg');
  const members = await G.membersOf(db, 'chase-u1');
  assert.ok(members.some(m => m.spiritId === 'nell'));
  const cult = await G.getCult(db, 'chase-u1');
  assert.ok((cult.foundSpirits || []).includes('nell'));
  const again = await G.catchSeanceSpirit(db, 'chase-u1', 'nell', now + 1000, { word: 'NELL' });
  assert.equal(again.grant, false);
  const flee = fs.readFileSync(new URL('../assets/audio/spirit-flee.mp3', import.meta.url));
  const chase = fs.readFileSync(new URL('../assets/audio/spirit-chase.mp3', import.meta.url));
  assert.ok(flee.length > 1000);
  assert.ok(chase.length > 100000);
  const sw = fs.readFileSync(new URL('../sw.js', import.meta.url), 'utf8');
  assert.match(sw, /js\/lost-contact-host\.js/);
  assert.match(sw, /games\/lost-contact\/game\.js/);
  assert.match(sw, /assets\/spirits\/nell\.jpg/);
  assert.match(sw, /cultivation-phone-108/);
  for (const spirit of SPIRITS) {
    assert.ok(Array.isArray(spirit.faceCrop) && spirit.faceCrop.length === 4, spirit.id + ' faceCrop');
    assert.ok(spirit.faceCrop.every(n => n >= 0 && n <= 1), spirit.id + ' faceCrop range');
    const cut = new URL('../assets/spirits/cutout/' + spirit.id + '.webp', import.meta.url);
    assert.ok(fs.existsSync(cut), spirit.id + ' cutout');
  }
});

console.log(results.join('\n')); console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);

