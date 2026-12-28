// Cultivation — app shell, views and wiring.
import { CONFIG, DOCTRINES, ROOMS, ARCHETYPES, ROLES, STAT_KEYS, STAT_LABELS, STAT_TIPS } from './config.js';
import { CULT_LEADERS, FOUNDING_LEADERS, LEADER_STYLES, leaderById, leaderPortraitMember, leaderCaption, leaderAsSpeaker, leaderPlay, foundingLeaderName, leaderStyleMeta } from './leaders.js';
import * as E from './engine.js';
import * as G from './game.js';
import { createMemoryDB } from './memdb.js';
import { MapView } from './map.js';
import { sigilSVG, tierIconSVG, SIGILS, SIGIL_LIBRARY, EMBLEM_PALETTE, cultEmblem, emblemColors, sigilName } from './art.js';
import { portraitHTML, loadManifest } from './portraits.js';
import { clipFor, watchLivingPlates, restLivingPlates } from './animated.js';
import { renderAdmin, adminClick, adminChange } from './admin.js';
import { TURF_INTENTS, RIVAL_CULTS, groupScore, hostilityLabel, leanStat, rosterPower, FORTIFY_RULES } from './rivals.js';
import { bindAltar, openAltar, openParishBoard } from './altar-ui.js';
import { siegeBonusLine, SIEGE_MIN_FOLLOWERS, SIEGE_WEAK_MSG, siegeEligible } from './altar.js';
import { parishTrickFor } from './parish.js';
import { buildingSubtitle, buildingTypeLabel, spotPlace, spotSceneKey } from './cartography.js';
import { migrateSavedAnchors, migrateSavedCash } from './migrate.js';
import { fleetSummary, formatCash, ownedVehicleIds, ownsVehicle, resaleValue, vehicleById, visibleVehicles } from './vehicles.js';
import { TOWN_GARAGES, garageById, garageDiscovered, garageForVehicle, garageNote, garageSummary } from './garages.js';
import { WEAPONS, GEAR_KINDS, effectiveLeaderStats, gearContestBonus, gearHallTag, gearSummary, heaviestWeapon, ownedWeaponIds, ownsWeapon, shownNotoriety, weaponById } from './weapons.js';
import { SPIRIT_CAP_NOTE, livingSpirits } from './spirits.js';
import {
  arrivedAt, lerpPos, partyPosFromSave, transportOf, travelBadge, travelDurationMs, travelSeats, travelSpeed,
  travelHoursState, travelActionLabel, journeyHours, travelHoursAfford, requiredVehicleTier, bestAccessTier,
  tierAllows, isMoorlandAnchor, moorlandRarity, tierNotice, accessBadge, vehicleTierOf, MOOR_HAUL_NOTE, formatTravelHours,
  daylightMessage, TOWN_CENTRES,
} from './travel.js';
import { occupancy, nextHallTier, isAwayOnJob, canAdmit } from './halls.js';
import { PROPERTIES, activeProperty, ownedPropertyIds, ownsProperty, propertyById, propertySummary } from './properties.js';
import * as P from './pace.js';
import { TOWN_ZONES, zoneById, zoneIdForAnchor, zoneBounds, unlockedZonesOf, lockReason, startingZoneOf, startingTownZones } from './towns.js';
import { campaignChapters, campaignBoss, isCampaignSave, EXPULSION_NOTICE, LISTER_MILL_DIRECTORATE, CAMPAIGN_START_ZONE, currentCampaignChapter, campaignPapersHTML, expulsionAddress } from './campaign.js';
import { heatOf, heatBand, heatMeterHTML, inspectionDue, inspectorById, HEAT_BRIBE_COST } from './heat.js';
import { activeTombolaEvents, venueById } from './tombola.js';
import { SEANCE_SITES, seanceSiteById, seanceSiteForAnchor, seanceUnlocked, seanceMechanicalSummary, seanceFollowerTipHTML, seanceRitualTipHTML, seanceSittingOccult } from './seance.js';
import { ouijaSittingHTML, startSeanceOuija, stopSeanceOuija, seanceOuijaDebug } from './seance-ouija-ui.js';
import { TEST_ROOM_SITTERS, testRoomSeanceSetup, nextPracticeOuijaWord, practiceSeanceResult, practiceSpiritForWord } from './test-room.js';
import { startSpiritChase, stopSpiritChase, spiritChaseDebug, spiritChaseLive } from './lost-contact-host.js';
import { spiritByOuijaName } from './spirits.js';
import { landmarkTier, landmarkLabel, landmarkPerk, heldLandmarkEffects, claimDcBonus } from './landmarks.js';
import { DEPARTMENTS, careerTitle, careerRankIndex, careerXpOf, qualifyPromotion, priestsOf, recommendDepartment, departmentUnlocked, departmentById } from './orders.js';
import { FAITHS, FAITH_GROUPS, faithById, faithEffects, faithSigilSVG, faithSignature, unalignedLabel } from './faiths.js';
import { seatsFor, bootOf, bootCashCap, partyCap, contestPartyCap, crewLine, getawayLine } from './crew.js';
import { departmentOutputLine, weeklyIncomeBreakdown } from './output.js';
import { townControl, townStatusLine, heldTownsOf, townDailyCash } from './turf.js';
import { turfPhotoForSpot, turfPhotoForZone } from './turf-art.js';
import { ODD_JOBS, jobById, jobsOf, jobDaysLeft, jobAwayLine, jobPayFor, jobIncomeThisWeek, canTakeJob } from './jobs.js';
import {
  HIDDEN_SPOTS, HIDDEN_HAUL_NOTE, knownAnchors, allKnownAnchorRecords, hiddenSpotsRevealed,
  hiddenRarity, isHiddenSpot, surveyHiddenProgress, hiddenDispatchItems,
} from './hidden.js';
import { wantsFreshStart, stripFreshParam, wipeLocalSave, wipeIndexedSave } from './save.js';
import { initMusic, musicToggleHTML, syncMusicToggles, setMusicVolume, getMusicVolume, isMusicMuted } from './music.js';
import { initTheme, themeToggleHTML, syncThemeToggles, uvDarkOn, setUvDark } from './theme.js';
import { playStampThwack } from './sfx.js';
import { isSfxMuted, setSfxMuted, movingPolaroidsOn, setMovingPolaroids, multiplayerReady, multiplayerNotice } from './prefs.js';
import {
  DISPATCH_FIND_ZOOM, happeningDispatchItems, currentDispatchItem,
  dispatchJumpAnchorId, nextDispatchIndex,
} from './dispatch.js';
import {
  fogOf, anchorRevealed, settlementRevealed, startViewFor, scoutPlan,
  START_ZOOM, TOWN_SIGHT_M, townExtras,
} from './fog.js';
import { formatValleyClock, formatValleyClockShort } from './valley-clock.js';

const $ = id => document.getElementById(id);
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const freshStart = typeof location !== 'undefined' && wantsFreshStart(location.search);
if (freshStart) {
  try { wipeLocalSave(localStorage); } catch {}
  try { history.replaceState(null, '', stripFreshParam(location.href)); } catch {}
}
const ls = { get(k, d) { try { const v = localStorage.getItem('cv:' + k); return v == null ? d : JSON.parse(v); } catch { return d; } }, set(k, v) { try { localStorage.setItem('cv:' + k, JSON.stringify(v)); } catch {} } };

export const S = {
  geo: null, db: null, uid: null, owner: false, mode: 'loading', cult: null, cultsLoaded: false,
  members: [], cults: {}, anomalies: {}, chFrom: [], chTo: [], chron: [], review: { anchors: {}, extra: {} }, heritage: [],
  pos: null, clockDays: ls.get('clockDays', 0), tiersOn: new Set(CONFIG.tiers.map(t => t.id)), readyOnly: false,
  showCandidates: false, tab: 'map', cardFilter: 'active', cardSort: 'power', rivalsTab: 'standings', chronTab: 'log', favs: new Set(ls.get('favs', [])),
  travel: null, travelRaf: 0, fastTravel: false, turf: {}, rivalMeta: null, mapHomeFocused: false, walkTarget: null,
  lastResult: null, adminState: { sett: '' }, deptPicker: null,
  filtersOpen: false, keyOpen: false, statsOpen: false, dispatchOpen: false, dispatchIndex: 0, dispatchDismissed: new Set(),
  seanceSitters: [], seanceSite: null,
  enteredHall: false, menuOpen: false, settingsOpen: false, menuNote: '', campaign: ls.get('campaign', false),
  hallSubpage: 'hub',
};
export const now = () => Date.now() + S.clockDays * E.DAY;
export const today = () => E.worldDay(now());
let map;

// ---------- small UI kit ----------
export function toast(msg, ms = 3800) { const text = String(msg ?? '').trim(); if (!text) return; const d = document.createElement('div'); d.className = 'toast'; d.textContent = text; $('toasts').append(d); setTimeout(() => d.remove(), ms); }
export function sheet(html, { keepScroll = false } = {}) {
  const el = $('sheet');
  const y = keepScroll && el.classList.contains('on') ? el.scrollTop : 0;
  $('sheetBody').innerHTML = html;
  bindSceneFades($('sheetBody'));
  el.classList.add('on');
  $('sheetBack').classList.add('on');
  el.scrollTop = y;
  if (keepScroll) requestAnimationFrame(() => { el.scrollTop = y; });
}
export function closeSheet() { $('sheet').classList.remove('on'); $('sheetBack').classList.remove('on'); S.focus = null; map && (map.dirty = true); if (!$('modal')?.classList.contains('on')) { document.body.dataset.sceneLock = ''; applyTabScene(); } }
export function modal(html, { keepScroll = false, wide = false } = {}) {
  const el = $('modal');
  const y = keepScroll && el.classList.contains('on') ? el.scrollTop : 0;
  el.querySelector('.inner')?.classList.toggle('wide', !!wide);
  $('modalBody').innerHTML = html;
  bindSceneFades($('modalBody'));
  el.classList.add('on');
  el.scrollTop = y;
  if (keepScroll) requestAnimationFrame(() => { el.scrollTop = y; });
}
export function closeModal() { S.deptPicker = null; S.testSeance = false; hideSeanceTip(); stopSeanceOuija(); stopSpiritChase(); $('modal').classList.remove('on', 'is-ouija'); $('modal').querySelector('.inner')?.classList.remove('wide'); $('modalBody').innerHTML = ''; if (!S.testRoomOpen && !S.menuOpen && !S.settingsOpen) { document.body.dataset.sceneLock = ''; applyTabScene(); } }
$('sheetBack').onclick = closeSheet; $('sheetX').onclick = closeSheet; $('modalX').onclick = () => {
  const fromTestSeance = !!S.testSeance;
  closeModal();
  if (fromTestSeance) { openTestRoom(); return; }
  if (!S.cult && S.cultsLoaded && S.mode !== 'loading') { if (freshStart || S.enteredHall) onboarding(); else openMenu(); }
};
addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    if ($('lightbox')?.classList.contains('on')) { closeLightbox(); return; }
    if (S.settingsOpen) { closeSettings(); return; }
    if (S.testRoomOpen) { closeTestRoom(); return; }
    if (S.menuOpen && (S.cult || S.enteredHall || freshStart)) { closeMenu(); return; }
    if (S.statsOpen) { S.statsOpen = false; renderResources(); return; }
    if ($('modal').classList.contains('on') && (S.cult || S.testSeance)) {
      const fromTestSeance = !!S.testSeance;
      closeModal();
      if (fromTestSeance) openTestRoom();
      return;
    }
    else closeSheet();
  }
});
export async function copyText(t) { try { await navigator.clipboard.writeText(t); toast('Copied.'); } catch { modal(`<h3>Copy this</h3><textarea rows="14" readonly>${esc(t)}</textarea>`); } }
const fmtDur = ms => { if (ms <= 0) return 'now'; const d = Math.floor(ms / E.DAY), h = Math.floor(ms % E.DAY / 3600e3), m = Math.floor(ms % 3600e3 / 60e3); return d ? `${d}d ${h}h` : h ? `${h}h ${m}m` : `${m}m`; };

// ---------- Yorkshire scene backdrops ----------
const BACKDROPS = {
  moor: 'assets/backdrops/yorkshire-moor.jpg',
  alley: 'assets/backdrops/yorkshire-alley.jpg',
  hall: 'assets/backdrops/yorkshire-hall.jpg',
  graveyard: 'assets/backdrops/yorkshire-graveyard.jpg',
  woods: 'assets/backdrops/yorkshire-woods.jpg',
  canal: 'assets/backdrops/yorkshire-canal.jpg',
  church: 'assets/backdrops/yorkshire-church.jpg',
  mill: 'assets/backdrops/yorkshire-mill.jpg',
  town_hall: 'assets/backdrops/yorkshire-town-hall.jpg',
  masonic: 'assets/backdrops/yorkshire-masonic.jpg',
  castle: 'assets/backdrops/yorkshire-castle.jpg',
  manor: 'assets/backdrops/yorkshire-manor.jpg',
};
const TAB_SCENE = { map: 'moor', cult: 'hall', yard: 'alley', cards: 'graveyard', rivals: 'alley', chronicle: 'woods', admin: 'woods' };
const SCENE_CAPTION = {
  moor: 'The valley, about 1974',
  alley: 'Rival cults on the streets',
  hall: 'The hall, lamps low',
  graveyard: 'The ones who stayed',
  woods: 'What the chronicle kept',
  canal: 'Fog on the cut',
  church: 'A church on the hill',
  mill: 'The mill, windows dark',
  town_hall: 'The town hall steps',
  masonic: 'The lodge, curtains drawn',
  castle: 'Stone on the skyline',
  manor: 'An old hall in the trees',
};
function encounterScene(anchor) { return spotSceneKey(anchor); }
function sceneSrc(key) { return BACKDROPS[key] || BACKDROPS.moor; }
function bindSceneFades(root = document) {
  root.querySelectorAll('.scene-banner img, #sceneImg').forEach(img => {
    const show = () => { if (img.naturalWidth) img.classList.add('in'); };
    if (img.complete && img.naturalWidth) { show(); return; }
    img.addEventListener('load', show, { once: true });
    if (img.complete && img.naturalWidth) show();
  });
}
function setScene(key, { lock = false } = {}) {
  const scene = BACKDROPS[key] ? key : 'moor';
  const img = $('sceneImg');
  document.body.dataset.scene = scene;
  document.body.dataset.sceneLock = lock ? '1' : '';
  if (!img) return;
  if (img.dataset.key === scene && img.getAttribute('src') === sceneSrc(scene)) { img.classList.add('in'); return; }
  img.classList.remove('in');
  img.dataset.key = scene;
  img.src = sceneSrc(scene);
  bindSceneFades(document);
}
function applyTabScene() {
  if (document.body.dataset.sceneLock === '1') return;
  setScene(TAB_SCENE[S.tab] || 'moor');
}
function sceneBanner(key, caption, meta = '') {
  const scene = BACKDROPS[key] ? key : 'moor';
  const cap = caption || SCENE_CAPTION[scene] || '';
  const src = sceneSrc(scene);
  return `<figure class="scene-banner photo-zoom" data-photo-src="${esc(src)}" data-photo-caption="${esc(cap)}" data-photo-meta="${esc(meta)}" role="button" tabindex="0" aria-label="Enlarge photograph: ${esc(cap)}"><img src="${src}" alt="${esc(cap)}" decoding="async" loading="eager" onload="this.classList.add('in')"><figcaption>${esc(cap)}</figcaption></figure>`;
}
function hallBanner(cult) {
  const hq = propertySummary(cult || {});
  if (!hq.photo) return sceneBanner('hall');
  return `<figure class="scene-banner photo-zoom" data-photo-src="${esc(hq.photo)}" data-photo-caption="${esc(hq.name)}" data-photo-meta="${esc(hq.line)}" role="button" tabindex="0" aria-label="Enlarge photograph: ${esc(hq.name)}"><img src="${esc(hq.photo)}" alt="${esc(hq.name)}" decoding="async" loading="eager" onload="this.classList.add('in')"><figcaption>${esc(hq.name)}</figcaption></figure>`;
}
function turfPolaroidHTML(photo, { lazy = true, caption } = {}) {
  if (!photo?.src) return '';
  const cap = caption || photo.landmark || '';
  return `<figure class="turf-polaroid">
    <img src="${esc(photo.src)}" alt="${esc(photo.landmark || cap)}" width="960" height="540" loading="${lazy ? 'lazy' : 'eager'}" decoding="async">
    <figcaption>${esc(cap)}</figcaption>
  </figure>`;
}
function spotBanner(anchor, caption) {
  const photo = turfPhotoForSpot(anchor);
  if (photo?.src) {
    const cap = photo.landmark || caption || anchor?.name || '';
    const meta = [photo.caption, buildingTypeLabel(anchor), anchor?.built ? 'built ' + anchor.built : ''].filter(Boolean).join(' · ');
    return `<figure class="scene-banner turf-spot-polaroid photo-zoom" data-photo-src="${esc(photo.src)}" data-photo-caption="${esc(cap)}" data-photo-meta="${esc(meta)}" role="button" tabindex="0" aria-label="Enlarge photograph: ${esc(cap)}"><img src="${esc(photo.src)}" alt="${esc(cap)}" width="960" height="540" decoding="async" loading="eager" onload="this.classList.add('in')"><figcaption>${esc(cap)}</figcaption></figure>`;
  }
  const key = encounterScene(anchor);
  const cap = caption || anchor?.name || SCENE_CAPTION[key] || '';
  const meta = [buildingTypeLabel(anchor), anchor?.built ? 'built ' + anchor.built : ''].filter(Boolean).join(' · ');
  return sceneBanner(key, cap, meta);
}
function photoTrigger(el) {
  return el?.closest?.('[data-photo-src]');
}
function openLightbox({ src, caption = '', meta = '', alt = '' } = {}) {
  const box = $('lightbox'); if (!box || !src) return;
  const img = $('lightboxImg');
  img.src = src;
  img.alt = alt || caption || 'Photograph';
  $('lightboxCaption').textContent = caption || '';
  $('lightboxMeta').textContent = meta || '';
  $('lightboxMeta').hidden = !meta;
  box.classList.add('on');
  box.hidden = false;
  $('lightboxX')?.focus();
  playClip(clipFor(src));
}
// The still stays up until the clip is really playing, so a missing file or a
// phone that refuses autoplay just leaves the photograph.
function stopClip() {
  const vid = $('lightboxVid'); if (!vid) return;
  vid.onplaying = null;
  vid.hidden = true;
  $('lightboxImg').hidden = false;
  if (vid.hasAttribute('src')) { vid.pause(); vid.removeAttribute('src'); vid.load(); }
}
function playClip(clip) {
  stopClip();
  const vid = $('lightboxVid');
  if (!vid || !clip || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!movingPolaroidsOn()) return;
  vid.onplaying = () => { vid.hidden = false; $('lightboxImg').hidden = true; };
  vid.muted = true;
  vid.src = clip;
  vid.play().catch(() => {});
}
function closeLightbox() {
  const box = $('lightbox'); if (!box) return;
  stopClip();
  box.classList.remove('on');
  box.hidden = true;
  const img = $('lightboxImg');
  if (img) { img.removeAttribute('src'); img.alt = ''; }
}
function openPhotoFrom(el) {
  const node = photoTrigger(el); if (!node) return false;
  openLightbox({
    src: node.dataset.photoSrc,
    caption: node.dataset.photoCaption || '',
    meta: node.dataset.photoMeta || '',
    alt: node.getAttribute('aria-label') || node.dataset.photoCaption || '',
  });
  return true;
}
function bindPhotoLightbox() {
  document.addEventListener('click', e => {
    if (e.target.closest('#lightboxX') || (e.target.id === 'lightbox' && $('lightbox')?.classList.contains('on'))) {
      closeLightbox(); e.preventDefault(); e.stopPropagation(); return;
    }
    if (e.target.closest('#lightboxImg, .lightbox-card')) return;
    if (!photoTrigger(e.target)) return;
    e.preventDefault();
    e.stopPropagation();
    openPhotoFrom(e.target);
  }, true);
  document.addEventListener('keydown', e => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const node = photoTrigger(e.target);
    if (!node || e.target.closest('input, textarea, select, button.act, .pitch-act')) return;
    if (e.target !== node && !node.contains(e.target)) return;
    e.preventDefault();
    openPhotoFrom(node);
  });
}
bindPhotoLightbox();
watchLivingPlates();
function preloadBackdrops() {
  for (const src of Object.values(BACKDROPS)) { const i = new Image(); i.decoding = 'async'; i.src = src; }
}
bindSceneFades(document);
const sett = id => S.geo.settlements.find(s => s.id === id);
const settName = id => sett(id)?.name || 'Unknown';
const cultName = uid => S.cults[uid]?.name || (uid === S.uid ? S.cult?.name : 'Another cult');
const tier = id => E.tierById(id);
const living = () => S.members.filter(m => m.status !== 'deceased' && m.status !== 'retired');
const STAT_SHORT = { devotion: 'Dev', charm: 'Cha', menace: 'Men', occult: 'Occ' };
const STAT_ICON_SRC = {
  devotion: 'assets/icons/devotion.png',
  charm: 'assets/icons/charm.png',
  menace: 'assets/icons/menace.png',
  occult: 'assets/icons/occult.png',
  cash: 'assets/icons/cash.png',
};
function statIconHTML(key, px = 28) {
  const src = STAT_ICON_SRC[key];
  if (!src) return '';
  return `<img class="stat-icon" src="${src}" alt="" width="${px}" height="${px}" decoding="async">`;
}
function recruitedStampHTML({ slam = false, hero = false } = {}) {
  return `<span class="recruited-stamp${slam ? ' is-slam' : ''}${hero ? ' is-hero' : ''}" aria-label="Recruited">RECRUITED</span>`;
}
function statClass(v) { return v > 12 ? 'stat-broken' : v > 10 ? 'stat-high' : ''; }
function statLine(m) {
  const s = E.memberStats(m);
  return STAT_KEYS.map(k => `<span class="${statClass(s[k])}" title="${esc(STAT_TIPS[k])}">${statIconHTML(k, 12)}${STAT_SHORT[k]} <b>${s[k]}</b></span>`).join('');
}
function statBars(m) {
  const s = E.memberStats(m);
  const cap = Math.max(E.statCapFor(m.rarity), 1);
  return STAT_KEYS.map(k => {
    const v = s[k];
    const cls = statClass(v);
    return `<div class="attr" title="${esc(STAT_TIPS[k])}"><span class="small ${cls}">${statIconHTML(k, 18)}${STAT_LABELS[k]}</span><span class="bar"><i class="${cls}" style="width:${Math.min(100, v / cap * 100)}%"></i></span><b class="${cls}">${v}</b></div>`;
  }).join('');
}
function perkLine(m) {
  return (m.perks || []).map(p => `<span class="${p.kind === 'liability' ? 'bad' : ''}">${esc(p.name)}</span>`).join(' · ');
}
function bestName(m) { return STAT_LABELS[m.bestStat] || STAT_LABELS[E.canonicalStat(typeof m.strength === 'string' ? m.strength : '')] || '—'; }
function worstName(m) { return STAT_LABELS[m.worstStat] || STAT_LABELS[E.canonicalStat(m.weakness)] || '—'; }
let hapSeen = null;
function happeningIds() { return playableAnchors().filter(a => !a.sealed && !a.fogged).map(a => a.id); }
function currentHappenings() {
  if (!S.geo) return [];
  return E.activeHappenings(happeningIds(), now());
}
function anchorById(id) { return allAnchors().find(a => a.id === id); }

// ---------- anchors (approved neutral outdoor positions) ----------
export function allAnchors() {
  const base = knownAnchors(S.geo.anchors, S.cult, S.members);
  return base.map(a => { const rv = S.review.anchors[a.id]; return rv?.dE || rv?.dN ? { ...a, E: a.E + (rv.dE || 0), N: a.N + (rv.dN || 0), review: rv } : { ...a, review: rv }; });
}
function knownAnchorRecords() {
  return allKnownAnchorRecords(S.geo?.anchors || []);
}
function spotLine(a) { return buildingSubtitle(a) || a?.near || ''; }
function heldMineAnchors() {
  return Object.entries(S.turf || {}).filter(([, t]) => t.holder === S.uid).map(([id]) => allAnchors().find(a => a.id === id)).filter(Boolean);
}
function openZoneIds() {
  if (!S.cult) return TOWN_ZONES.map(z => z.id);
  return unlockedZonesOf(S.cult, heldMineAnchors());
}
function spotState(a, t, hap) {
  const st = E.anomalyState(a.id, S.anomalies?.[a.id], t);
  const lifted = hiddenRarity(moorlandRarity(st.tier.id, a), a);
  const gate = P.gatedRarity(lifted, hap, S.cult, S.members);
  const tier = E.tierById(gate.rarity);
  let next = st.nextTier;
  if (next && isMoorlandAnchor(a)) next = E.tierById(moorlandRarity(next.id, a));
  if (next && isHiddenSpot(a)) next = E.tierById(hiddenRarity(next.id, a));
  const hideNext = next && !P.canEncounterMythic(S.cult, S.members) && E.rarityIndex(next.id) > E.rarityIndex('epic');
  if (hideNext || (next && next.id === tier.id)) next = null;
  return {
    ...st,
    rawTier: st.tier,
    rawTierIndex: st.tierIndex,
    tier,
    tierIndex: Math.max(0, E.rarityIndex(gate.rarity)),
    nextTier: next,
    nextIn: next ? st.nextIn : null,
    gate,
  };
}
function playableAnchors() {
  const t = now();
  const open = new Set(openZoneIds());
  const base = allAnchors().filter(a => a.review?.s !== 'disabled');
  const hapIds = base.filter(a => !S.cult || open.has(zoneIdForAnchor(a))).map(a => a.id);
  const hapBy = new Map(E.activeHappenings(hapIds, t).map(h => [h.anchorId, h]));
  const have = S.cult ? bestAccessTier(S.cult) : 'long-haul';
  return base.map(a => {
    const vehicleTier = S.cult ? requiredVehicleTier(a, S.cult) : 'foot';
    return {
      ...a,
      landmarkTier: landmarkTier(a),
      sealed: S.cult ? !open.has(zoneIdForAnchor(a)) : false,
      vehicleTier,
      vehicleLocked: S.cult ? !tierAllows(have, vehicleTier) : false,
      moorland: isMoorlandAnchor(a),
      hiddenSpot: isHiddenSpot(a),
      fogged: S.cult ? !spotClearOfFog(a) : false,
      unreviewed: !!(S.owner && S.showCandidates && a.review?.s !== 'approved'),
      st: spotState(a, t, hapBy.get(a.id) || null),
    };
  });
}
function cultFog() {
  return fogOf(S.cult);
}
function homePatch() {
  const zone = S.cult?.startingZone;
  if (zone && TOWN_CENTRES[zone]) return TOWN_CENTRES[zone];
  const hq = sett(S.cult?.hq);
  return hq ? { E: hq.E, N: hq.N } : (S.pos || null);
}
function spotClearOfFog(a) {
  if (!S.cult || !a) return true;
  if (anchorRevealed(cultFog(), a)) return true;
  if (S.pos && Math.hypot(S.pos.E - a.E, S.pos.N - a.N) < 520) return true;
  const zone = a.zoneId || zoneIdForAnchor(a);
  if (openZoneIds().includes(zone) && Number.isFinite(a.E) && Number.isFinite(a.N)) {
    const centre = TOWN_CENTRES[zone];
    if (centre && Math.hypot(centre.E - a.E, centre.N - a.N) <= TOWN_SIGHT_M) return true;
    if (townExtras(zone).some(extra => extra.id === a.id || (Math.hypot(extra.E - a.E, extra.N - a.N) < 8))) return true;
  }
  return false;
}
function garageClearOfFog(garage) {
  return spotClearOfFog(garage);
}
function playableGarages() {
  const open = new Set(openZoneIds());
  const have = S.cult ? bestAccessTier(S.cult) : 'long-haul';
  return TOWN_GARAGES.map(g => {
    const vehicleTier = S.cult ? requiredVehicleTier(g, S.cult) : 'foot';
    return {
      ...g,
      sealed: S.cult ? !open.has(g.zoneId) : false,
      vehicleTier,
      vehicleLocked: S.cult ? !tierAllows(have, vehicleTier) : false,
      fogged: S.cult ? !garageClearOfFog(g) : false,
      found: garageDiscovered(S.cult, g.id),
    };
  });
}
function fogReady() {
  return !!(S.cult && Array.isArray(S.cult.fogPatches) && S.cult.fogPatches.length);
}
function holdOf(id) {
  const t = S.turf?.[id];
  if (!t?.holder) return null;
  const c = S.cults[t.holder];
  return { uid: t.holder, color: c?.color || (t.holder === S.uid ? '#d3a254' : '#8e2a3a'), mine: t.holder === S.uid, name: c?.name || 'A cult', ai: !!c?.ai };
}
export function liveAnchorRecords() {
  return allAnchors().filter(a => a.review?.s !== 'disabled').map(a => ({ id: a.id, E: a.E, N: a.N, name: a.name, near: a.near, settlement: a.settlement }));
}
function visibleAnchors() {
  const odd = new Set(currentHappenings().map(h => h.anchorId));
  return playableAnchors().filter(a => !a.fogged && (odd.has(a.id) || holdOf(a.id) || (a.st.ready ? S.tiersOn.has(a.st.tier.id) : !S.readyOnly)));
}

// ---------- header ----------
const RES_ICON = {
  tin: '<svg viewBox="0 0 24 24" stroke-width="2"><rect x="4" y="8" width="16" height="11" rx="2"/><path d="M8 8V6a4 4 0 0 1 8 0v2"/></svg>',
  roll: '<svg viewBox="0 0 24 24" stroke-width="2"><circle cx="9" cy="8" r="3"/><path d="M3 19c0-3 2.5-5 6-5s6 2 6 5"/><circle cx="17" cy="9" r="2.4"/><path d="M16 19c.3-2.2 1.8-3.6 4-4"/></svg>',
  pavements: '<svg viewBox="0 0 24 24" stroke-width="2"><path d="M4 20 10 4h4l6 16"/><path d="M8 12h8"/></svg>',
  faith: '<svg viewBox="0 0 24 24" stroke-width="2"><path d="M12 3c2.5 3.2 4 5.2 4 8a4 4 0 0 1-8 0c0-2.8 1.5-4.8 4-8z"/><path d="M8 21h8"/></svg>',
  mystery: '<svg viewBox="0 0 24 24" stroke-width="2"><circle cx="11" cy="11" r="6"/><path d="m20 20-3.5-3.5"/></svg>',
  pull: '<svg viewBox="0 0 24 24" stroke-width="2"><rect x="5" y="4" width="14" height="16" rx="2"/><path d="M8 9h8M8 13h5"/></svg>',
  rank: '<svg viewBox="0 0 24 24" stroke-width="2"><path d="m12 3 2.4 5.4L20 9.2l-4 4.1.9 5.7L12 16.8 7.1 19l.9-5.7-4-4.1 5.6-.8z"/></svg>',
  name: '<svg viewBox="0 0 24 24" stroke-width="2"><path d="M4 12v7h16v-7"/><path d="M4 12 12 5l8 7"/></svg>',
  errand: '<svg viewBox="0 0 24 24" stroke-width="2"><circle cx="12" cy="12" r="8"/><path d="M12 8v5l3 2"/></svg>',
  chaos: '<svg viewBox="0 0 24 24" stroke-width="2"><path d="M4 16c3-8 5 4 8-4s5 6 8-2"/><path d="M4 20h16"/></svg>',
  doubt: '<svg viewBox="0 0 24 24" stroke-width="2"><circle cx="12" cy="12" r="8"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.4 2.3c-.8.4-1.4 1-1.4 2"/><path d="M12 17h.01"/></svg>',
  cap: '<svg viewBox="0 0 24 24" stroke-width="2"><rect x="4" y="5" width="16" height="14" rx="1"/><path d="M8 9h8M8 13h5"/></svg>',
};
const RES_HELP = {
  tin: 'Cash is hard money in 1970s pounds. Gather to fill the tin; recruiting, training, building, and the Yard spend it.',
  roll: 'Followers are the living people in your cult. Visiting a spot, and recruiting from a window notice, bring more.',
  pavements: 'Spots are the map locations your cult holds. Take them on the map, and fortify the ones worth keeping.',
  spots: 'Spots are the map locations your cult holds. Tap to see them, or jump to the hall if you hold none yet.',
  faith: 'Faith is how well the cult holds together. Hold a rite to raise it.',
  mystery: 'Mystery is how much occult knowledge the cult has gathered. Research raises it.',
  pull: 'Recruitment is how likely a window notice is to bring someone in. A higher number makes a reply more likely.',
  rank: 'Rank rises with cult XP from daily actions, visiting spots, and contests. Higher rank opens more doctrine slots.',
  name: 'Notoriety is how widely the cult is talked about. Quiet, Watched, Investigated, then Raid Risk. Lay low or pay the parish roof fund to cool it. The farmhouse and the manor also cool it each day.',
  words: 'Approaches are the words you can spend on the pavement today. Four, plus one if Outreach is staffed, and two if three or more are out there. They return at midnight.',
  upkeep: 'Weekly upkeep is base rates, tea and biscuits, and fuel. It leaves the tin every seven days. A short tin slips allegiance.',
  menace: 'Menace is how hard the hall can lean. Owned gear in the boot adds to the leader\'s Menace.',
  occult: 'Occult is how well the hall can show the uncanny. The Yorkshire Hedge Billhook adds +1. A moorland yurt adds +1, and the West Riding Manor adds +2.',
  gear: 'Gear is what sits in the boot: weapons, kits, and the Ouija board. Each piece states its own effect.',
  devotion: 'Devotion is how tightly the hall holds the rite. A disused Methodist chapel or the West Riding Manor adds +2.',
  base: 'The current headquarters. Buy a base in The Yard, under Bases. Capacity follows the best owned property.',
  errand: 'Daily action is the one proper job the cult can do today. Visiting a spot on the map does not spend it.',
  chaos: 'Chaos is how many outsiders have noticed the cult. Lower is safer; secrecy keeps it down.',
  doubt: 'Doubt is how many of your own followers are unconvinced. Lower is better; rites settle it.',
  cap: 'Hall capacity is how many living followers this hall can hold. A new cult starts at 6 on the pavement. Buy a base in The Yard to raise it, up to 85 at the West Riding Manor. The back room adds 2 active spaces per level, and Reserve quarters adds 2 reserve spaces per level.',
};
let lastRes = null;
function gearStatLabel(c, key) {
  const stats = effectiveLeaderStats(c, living());
  const base = Number(c?.leader?.stats?.[key]) || 0;
  const bits = [];
  if (key === 'menace' && stats.gearMenace) bits.push(`gear ${stats.gearMenace}`);
  if (key === 'occult' && stats.gearOccult) bits.push(`gear ${stats.gearOccult}`);
  if (key === 'occult' && stats.spiritOccult) bits.push(`spirit ${stats.spiritOccult}`);
  if (key === 'occult' && stats.propertyOccult) bits.push(`base ${stats.propertyOccult}`);
  if (key === 'devotion' && stats.gearDevotion) bits.push(`gear ${stats.gearDevotion}`);
  if (key === 'devotion' && stats.propertyDevotion) bits.push(`base ${stats.propertyDevotion}`);
  if (key === 'charm' && stats.gearCharm) bits.push(`gear ${stats.gearCharm}`);
  if (!bits.length) return String((key === 'devotion' || key === 'occult' || key === 'menace' ? stats[key] : stats[key]) || base);
  return `${stats[key]} (${base} + ${bits.join(' + ')})`;
}
function wordsNow() {
  return P.approachesState(S.cult, living(), today());
}
function travelNow() {
  return travelHoursState(S.cult, today());
}
function partyOnMoor() {
  if (!S.pos) return false;
  return playableAnchors().some(a => a.moorland && !a.sealed && arrivedAt(S.pos, a));
}
function partyOnHidden() {
  if (!S.pos) return false;
  return playableAnchors().some(a => a.hiddenSpot && !a.sealed && arrivedAt(S.pos, a));
}
function upkeepNow() {
  const bill = P.weeklyUpkeepBreakdown(S.cult, living());
  const sched = P.upkeepSchedule(S.cult, today());
  return { ...bill, ...sched };
}
function incomeNow() {
  const anchors = allAnchors();
  const turf = Object.entries(S.turf || {}).map(([anchorId, t]) => ({ anchorId, ...t }));
  const millDaily = townDailyCash(S.uid, { anchors, turf, uid: S.uid });
  const jobPay = jobIncomeThisWeek(S.cult, today());
  return weeklyIncomeBreakdown({ members: living(), townCashDaily: millDaily, jobPay });
}
function resourceItems() {
  const c = S.cult, a = c.attrs || {}, used = c.lastActionDay === today();
  const words = wordsNow();
  const bill = upkeepNow();
  const band = P.notorietyBand(shownNotoriety(c));
  const due = bill.daysUntil <= 0 ? 'due' : (bill.daysUntil === 1 ? '1d' : bill.daysUntil + 'd');
  return [
    { id: 'tin', label: 'Cash', value: formatCash(a.resources ?? 0), low: (a.resources ?? 0) < CONFIG.recruit.cost },
    { id: 'roll', label: 'Followers', value: living().length },
    { id: 'pavements', label: 'Spots', value: turfCount(S.uid) || c.anchorsHeld || 0 },
    { id: 'words', label: 'Approaches', short: 'Words', value: `${words.left}/${words.budget}`, low: words.left <= 0 },
    { id: 'faith', label: 'Faith', value: a.faith ?? 0 },
    { id: 'mystery', label: 'Mystery', value: a.mystery ?? 0 },
    { id: 'pull', label: 'Recruitment', value: a.recruitment ?? 0 },
    { id: 'rank', label: 'Rank', value: E.rankOf(c.xp) },
    { id: 'name', label: 'Notoriety', value: `${shownNotoriety(c)} · ${band.name}`, hot: band.id !== 'quiet' },
    { id: 'upkeep', label: 'Upkeep', value: `${formatCash(bill.total)} ${due}` },
    { id: 'devotion', label: 'Devotion', value: gearStatLabel(c, 'devotion') },
    { id: 'charm', label: 'Charm', value: gearStatLabel(c, 'charm') },
    { id: 'menace', label: 'Menace', value: gearStatLabel(c, 'menace') },
    { id: 'occult', label: 'Occult', value: gearStatLabel(c, 'occult') },
    { id: 'gear', label: 'Gear', value: gearSummary(c).count ? `${gearSummary(c).count} · ${gearSummary(c).line}` : 'None' },
    { id: 'base', label: 'Base', value: propertySummary(c).name },
    { id: 'errand', label: 'Daily action', value: used ? 'Spent' : 'Ready' },
    { id: 'chaos', label: 'Chaos', value: a.chaos ?? 0 },
    { id: 'doubt', label: 'Doubt', value: a.doubt ?? 0 },
    { id: 'cap', label: 'Capacity', value: occupancy(c, living()).label, low: occupancy(c, living()).full },
  ];
}
function resButton(i, changed) {
  const extra = i.id === 'errand' ? `<span class="dot" aria-hidden="true"></span>` : '';
  const iconKey = i.id === 'tin' ? 'cash' : STAT_ICON_SRC[i.id] ? i.id : '';
  const icon = iconKey ? statIconHTML(iconKey, 16) : '';
  return `<button type="button" class="res${changed.has(i.id) ? ' chg' : ''}${i.low ? ' low' : ''}${i.hot ? ' hot' : ''}${i.id === 'cap' ? ' cap' : ''}${i.id === 'errand' && i.value === 'Spent' ? ' spent' : ''}" data-res="${i.id}" data-help="${esc(RES_HELP[i.id] || '')}" aria-label="${esc(i.label)} ${esc(i.value)}. ${esc(RES_HELP[i.id] || '')}">${extra}${icon}<span class="rl">${esc(i.short || i.label)}</span><b>${esc(i.value)}</b></button>`;
}
function renderResources() {
  const bar = $('resBar'); if (!bar) return;
  const statsBtn = $('statsBtn');
  const pop = $('statsPop');
  if (!S.cult) {
    bar.hidden = true; bar.innerHTML = ''; lastRes = null;
    if (statsBtn) statsBtn.hidden = true;
    if (pop) { pop.hidden = true; pop.innerHTML = ''; }
    return;
  }
  const items = resourceItems();
  const snap = Object.fromEntries(items.map(i => [i.id, String(i.value)]));
  const changed = lastRes ? new Set(items.filter(i => lastRes[i.id] !== snap[i.id]).map(i => i.id)) : new Set();
  lastRes = snap;
  const byId = Object.fromEntries(items.map(i => [i.id, i]));
  const occ = occupancy(S.cult, living());
  const hud = [
    { ...byId.tin, short: 'Cash' },
    { id: 'roll', label: 'Followers', short: 'Fol', value: occ.label, low: occ.full },
    { ...byId.pavements, id: 'spots', short: 'Spots' },
    { ...byId.words, short: 'Words' },
    { ...byId.errand, short: 'Daily' },
  ];
  bar.hidden = false;
  bar.innerHTML = hud.map(i => resButton(i, changed)).join('');
  if (statsBtn) {
    statsBtn.hidden = false;
    statsBtn.setAttribute('aria-expanded', S.statsOpen ? 'true' : 'false');
  }
  if (pop) {
    pop.hidden = !S.statsOpen;
    pop.innerHTML = S.statsOpen ? items.map(i => resButton(i, changed)).join('') + `<div class="stats-theme"><button type="button" id="statsSettings">Settings</button></div>` : '';
  }
}
function renderScoutFogBtn() {
  const btn = $('scoutFogBtn'); if (!btn) return;
  btn.hidden = !S.cult;
}
function renderPaceSticker() {
  const el = $('paceSticker'); if (!el) return;
  if (!S.cult) { el.hidden = true; el.innerHTML = ''; return; }
  const words = wordsNow();
  const band = P.notorietyBand(shownNotoriety(S.cult));
  const hours = travelNow();
  el.hidden = false;
  el.innerHTML = `<span class="pace-words">${words.left} / ${words.budget} WORDS</span><span class="pace-travel">${formatTravelHours(hours.left)} / ${hours.budget}h TRAVEL</span><span class="heat-band${band.id === 'quiet' ? '' : ' hot'}">${esc(band.name)}</span>${heatMeterHTML(S.cult, esc)}`;
}
function renderHeader() {
  const c = S.cult; const b = [];
  if (S.mode === 'demo') b.push('<span class="pill dev" title="Single-device demo: not shared with other players">Demo</span>');
  if (S.clockDays) b.push(`<span class="pill dev" title="Development clock">+${S.clockDays}d</span>`);
  if (S.cult) b.push(`<span class="pill" title="How the party is travelling">${esc(travelBadge(S.cult))}</span>`);
  $('hBadges').innerHTML = b.join('');
  renderResources();
  renderPaceSticker();
  const sigilSlot = $('hSigil');
  if (!c) {
    $('hSub').hidden = false;
    if (sigilSlot) { sigilSlot.hidden = true; sigilSlot.innerHTML = ''; }
    renderValleyClock();
    return;
  }
  if (sigilSlot) { sigilSlot.hidden = false; sigilSlot.innerHTML = cultEmblem(c, 28); }
  $('hName').textContent = c.name;
  const used = c.lastActionDay === today();
  const midnight = (today() + 1) * E.DAY + CONFIG.worldEpoch;
  $('hSub').textContent = used ? 'Daily action spent, back in ' + fmtDur(midnight - now()) : 'Today\'s daily action is ready';
  $('hSub').hidden = true;
  renderValleyClock();
}
function renderValleyClock(stamp = new Date()) {
  const el = $('valleyClock'); if (!el) return;
  const full = formatValleyClock(stamp);
  const short = formatValleyClockShort(stamp);
  el.dateTime = stamp.toISOString();
  el.title = full;
  el.setAttribute('aria-label', full);
  const fullEl = el.querySelector('.vc-full');
  const shortEl = el.querySelector('.vc-short');
  if (fullEl) fullEl.textContent = full;
  if (shortEl) shortEl.textContent = short;
  if (!fullEl && !shortEl) el.textContent = full;
}
function startValleyClock() {
  renderValleyClock();
  setInterval(() => renderValleyClock(), 1000);
}
$('resBar')?.addEventListener('click', e => {
  const b = e.target.closest('[data-res]'); if (!b) return;
  if (b.dataset.res === 'spots' || b.dataset.res === 'pavements') { openMySpots(); return; }
  if (b.dataset.res === 'tin') { go('yard'); return; }
  if (b.dataset.help) toast(b.dataset.help);
});
$('statsPop')?.addEventListener('click', e => {
  const b = e.target.closest('[data-res]'); if (!b) return;
  if (b.dataset.res === 'spots' || b.dataset.res === 'pavements') { S.statsOpen = false; renderResources(); openMySpots(); return; }
  if (b.dataset.res === 'tin') { S.statsOpen = false; renderResources(); go('yard'); return; }
  if (b.dataset.help) toast(b.dataset.help);
});
$('statsBtn')?.addEventListener('click', e => {
  e.stopPropagation();
  S.statsOpen = !S.statsOpen;
  renderResources();
});
addEventListener('click', e => {
  if (!S.statsOpen) return;
  if (e.target.closest('#statsPop') || e.target.closest('#statsBtn')) return;
  S.statsOpen = false;
  renderResources();
});

// ---------- map ----------
function renderLegend() {
  const legend = $('legend'); if (!legend) return;
  legend.hidden = !S.keyOpen;
  legend.innerHTML = `<div class="row" style="gap:8px">${CONFIG.tiers.map(t => `<span class="row" style="gap:3px">${tierIconSVG(t, 14)}${t.name}</span>`).join('')}<span class="row" style="gap:3px"><svg width="14" height="14" viewBox="0 0 20 20"><circle cx="10" cy="10" r="6" fill="none" stroke="#2a7a72" stroke-width="3"/></svg>A cult's spot</span><span class="row" style="gap:3px"><svg width="12" height="14" viewBox="0 0 20 22"><path d="M10 20 1 8V1h18v7z" fill="#8e2a3a"/></svg>Cult HQ</span><span class="tiny">Churches, mills, town halls, graveyards, lodges, woods, castles and towers, and historic manors. Zoom or tap for the name.</span></div>`;
  const nA = playableAnchors().length;
  if (!nA) legend.innerHTML += `<div class="tiny" style="margin-top:4px;color:#b3231c">Every spot has been shut.${S.owner ? ' The admin screen can open them again.' : ''}</div>`;
  const keyBtn = $('keyBtn');
  if (keyBtn) keyBtn.setAttribute('aria-expanded', S.keyOpen ? 'true' : 'false');
}
function activeFilterCount() {
  return CONFIG.tiers.filter(t => !S.tiersOn.has(t.id)).length + (S.readyOnly ? 1 : 0);
}
function renderChips() {
  const chips = $('chips'); if (!chips) return;
  chips.innerHTML = CONFIG.tiers.map(t => `<button class="chip" data-tier="${t.id}" aria-pressed="${S.tiersOn.has(t.id)}">${tierIconSVG(t, 13)}${t.name}</button>`).join('') + `<button class="chip" data-ready="1" aria-pressed="${S.readyOnly}">Ready spots only</button>`;
  chips.hidden = !S.filtersOpen;
  chips.classList.toggle('on', S.filtersOpen);
  const btn = $('filtersBtn');
  if (btn) {
    const n = activeFilterCount();
    btn.textContent = n ? `Filters (${n})` : 'Filters';
    btn.setAttribute('aria-expanded', S.filtersOpen ? 'true' : 'false');
  }
}
$('chips').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.tier) { S.tiersOn.has(b.dataset.tier) ? S.tiersOn.delete(b.dataset.tier) : S.tiersOn.add(b.dataset.tier); } else S.readyOnly = !S.readyOnly; renderChips(); map.dirty = true; };
$('filtersBtn')?.addEventListener('click', () => { S.filtersOpen = !S.filtersOpen; renderChips(); });
$('keyBtn')?.addEventListener('click', () => { S.keyOpen = !S.keyOpen; renderLegend(); });
function playableTombola() {
  if (!S.cult) return [];
  const open = openZoneIds();
  return activeTombolaEvents(now(), { openZones: open }).filter(ev => spotClearOfFog(ev));
}
function playableSeanceSites() {
  const hidden = hiddenSpotsRevealed(S.cult, S.members);
  return SEANCE_SITES.filter(site => {
    if (site.anchorId && String(site.anchorId).startsWith('h-') && !hidden) return false;
    if (S.cult && !openZoneIds().includes(site.zoneId) && site.zoneId !== 'bradford') return openZoneIds().includes(site.zoneId);
    return !S.cult || spotClearOfFog(site);
  }).map(site => ({ ...site, unlocked: seanceUnlocked(S.cult, site.id) }));
}
function reducedMotion() {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}
function livingSceneMediaHTML(photo, video, alt) {
  if (!photo) return '';
  if (!video || reducedMotion()) {
    return `<img src="${esc(photo)}" alt="${esc(alt || '')}" width="960" height="540" decoding="async">`;
  }
  return `<video autoplay loop muted playsinline preload="metadata" poster="${esc(photo)}" aria-label="${esc(alt || '')}" width="960" height="540">
      <source src="${esc(video)}" type="video/mp4">
    </video>`;
}
function expulsionNoticeHTML(leaderName) {
  const n = EXPULSION_NOTICE;
  const who = String(leaderName || '').trim() || 'You';
  return `<article class="expulsion-notice" id="expulsionNotice">
    <figure class="expulsion-polaroid">
      ${livingSceneMediaHTML(n.photo, n.clip, n.caption)}
      <figcaption>${esc(n.caption)}</figcaption>
    </figure>
    <p class="expulsion-kicker">${esc(n.kicker)}</p>
    <h1>${esc(n.title)}</h1>
    <p class="expulsion-stamp">${esc(n.stamp)}</p>
    <p class="expulsion-address">${esc(expulsionAddress(who))}</p>
    <p class="expulsion-body">${esc(n.body)}</p>
    <p class="small">${esc(n.crew)}</p>
    <p class="tiny mute">Chapter 1 opens west of Halifax. The Bradford boss cult is ${esc(LISTER_MILL_DIRECTORATE)}.</p>
  </article>`;
}
function openChapterBriefing() {
  const ch = currentCampaignChapter(S.cult, S.cult?.unlockedZones);
  const crew = living();
  modal(`<div class="campaign-brief">
    <p class="tiny mute">Campaign papers · Chapter ${ch.chapter}</p>
    <h2>${esc(ch.title)}</h2>
    <p>${esc(ch.briefing)}</p>
    <p class="small">Rival: <b>${esc(ch.rival)}</b></p>
    <div class="campaign-crew">${crew.map(m => `<div class="box"><b>${esc(m.name)}</b><p class="tiny mute">${m.spirit ? 'Cellar spirit' : 'Loyal follower'} · allegiance ${m.allegiance ?? 7}</p></div>`).join('')}</div>
    <button type="button" class="primary" id="briefGo">Open the sheet</button>
  </div>`);
  $('briefGo')?.addEventListener('click', () => { closeModal(); go('map'); });
}
function heatPolaroidHTML(inspector) {
  const who = inspector || inspectorById('bobby-sergeant');
  return `<figure class="heat-polaroid">
    <video muted autoplay loop playsinline poster="${esc(who.photo)}" aria-label="${esc(who.name)}">
      <source src="${esc(who.clip)}" type="video/mp4">
    </video>
    <figcaption>${esc(who.role)} · ${esc(who.name)}</figcaption>
  </figure>`;
}
async function maybeShowHeatInspection() {
  if (!S.cult || !inspectionDue(S.cult, today())) return;
  await openHeatInspectionModal();
}
async function openHeatInspectionModal() {
  if (!S.cult) return;
  const opened = await G.openHeatInspection(S.db, S.uid, now());
  S.cult = await G.getCult(S.db, S.uid);
  const inspector = opened.inspector || inspectorById(S.cult.heatInspectId);
  const cash = S.cult.attrs?.resources || 0;
  const words = wordsNow();
  modal(`<div class="heat-inspect" id="heatInspectModal">
    <p class="tiny mute">Bobby &amp; Parish Councillor Heat · ${heatOf(S.cult)}</p>
    <h2>Inspection</h2>
    ${heatPolaroidHTML(inspector)}
    <div>
    <p>${esc(inspector.line)}</p>
    <div class="actions heat-choices">
      <button type="button" class="act" data-heat-choice="bribe" ${cash < HEAT_BRIBE_COST ? 'disabled' : ''}><b>Slip a Fiver</b><span class="small mute">Bribe · £5 · drops Heat</span></button>
      <button type="button" class="act" data-heat-choice="charm"><b>Charm Them</b><span class="small mute">Charm check</span></button>
      <button type="button" class="act" data-heat-choice="menace"><b>Brass It Out</b><span class="small mute">Menace check · risky</span></button>
      <button type="button" class="act" data-heat-choice="laylow" ${words.left < 2 ? 'disabled' : ''}><b>Lay Low</b><span class="small mute">Lose 2 approaches · cools Heat</span></button>
    </div>
    <p class="tiny mute" id="heatOutcome"></p>
    </div>
  </div>`, { wide: true });
  $('modalBody').onclick = async e => {
    const b = e.target.closest('[data-heat-choice]');
    if (!b || b.disabled) return;
    b.disabled = true;
    const r = await G.resolveHeatVisit(S.db, S.uid, b.dataset.heatChoice, now());
    const out = $('heatOutcome');
    if (out) out.textContent = r.ok ? r.msg : r.msg;
    toast(r.ok ? r.msg : r.msg);
    S.cult = await G.getCult(S.db, S.uid);
    await refreshHallMembers();
    renderHeader();
    if (r.ok) setTimeout(() => closeModal(), 700);
    else b.disabled = false;
  };
}
function tombolaPolaroidHTML() {
  return `<figure class="tombola-polaroid">
    ${livingSceneMediaHTML('assets/bowling-club-tombola.jpg', 'assets/scenes/bowling-club-tombola.mp4', 'Three flat-capped regulars in the bowling club back room, with dimpled mugs of bitter, a jar of pickled eggs, and the wire tombola drum')}
    <figcaption>Back room · flat bitter, bent tickets</figcaption>
  </figure>`;
}
function seancePolaroidHTML() {
  return `<figure class="seance-polaroid">
    ${livingSceneMediaHTML('assets/scenes/seance-ruin.jpg', 'assets/scenes/seance-ruin.mp4', 'A ruined landmark sitting, candles on wet stone')}
    <figcaption>The sitting · wet stone, no roof</figcaption>
  </figure>`;
}
function jobPolaroidHTML(job) {
  if (!job?.image) return '';
  return `<figure class="job-polaroid">
    ${livingSceneMediaHTML(job.image, job.video, job.title)}
  </figure>`;
}
function tombolaPrizeHTML(result) {
  const prize = result?.prize || {};
  const booby = prize.kind === 'booby' || result?.booby;
  const stamp = booby ? 'BOOBY PRIZE' : 'YOU WON';
  const ticket = result?.ticketNumber || result?.ticketNo || '—';
  return `<div class="prize-slip${booby ? ' is-booby' : ''}" id="tombolaPrizeSlip">
    <div class="prize-stamp">${stamp}</div>
    <div class="prize-stub">NO. ${esc(String(ticket))}</div>
    <h3 class="prize-name">${esc(String(prize.name || 'Unknown prize').toUpperCase())}</h3>
    <p class="prize-summary">${esc(result?.summary || '')}</p>
    <p class="prize-flavour">${esc(prize.line || result?.msg || '')}</p>
  </div>`;
}
function openTombolaEvent(ev) {
  const venue = venueById(ev?.id) || ev;
  if (!venue) return;
  if (S.cult && !spotClearOfFog(venue)) { toast('The fog still sits on that club. Walk or scout first.'); return; }
  const price = ev.price || 10;
  modal(`<div class="tombola-modal" id="tombolaModal">
    <p class="tiny mute">Bowling club tombola · ${esc(venue.town || 'the back room')}</p>
    <h2>${esc(venue.name)}</h2>
    ${tombolaPolaroidHTML()}
    <div class="tombola-draw" id="tombolaDraw">
      <div class="cloak-ticket" id="tombolaTicket" aria-live="polite">
        <span class="cloak-kicker">Cloakroom raffle</span>
        <b class="cloak-price">${esc(formatCash(price))}</b>
        <span class="cloak-no" id="tombolaTicketNo">FOLDED TICKET</span>
      </div>
      <p class="tiny tombola-note">On the trestle table: cash, rare gear, follower boosts, or a jar of pickled eggs.</p>
      <button type="button" class="primary tombola-buy" id="tombolaBuy">BUY A TICKET</button>
    </div>
    <div id="tombolaPrize" hidden></div>
    <p class="tiny mute" id="tombolaResult" hidden></p>
  </div>`, { wide: true });
  $('tombolaBuy')?.addEventListener('click', async () => {
    const btn = $('tombolaBuy');
    const ticket = $('tombolaTicket');
    const ticketNo = $('tombolaTicketNo');
    if (btn) { btn.disabled = true; btn.textContent = 'DRAWING…'; }
    ticket?.classList.add('is-rattling');
    const flash = [245, 618, 412, 173, 806];
    flash.forEach((n, i) => setTimeout(() => { if (ticketNo) ticketNo.textContent = `TICKET ${n}`; }, 70 * i));
    await new Promise(resolve => setTimeout(resolve, 520));
    const r = await G.drawPubTombola(S.db, S.uid, venue.id, now());
    ticket?.classList.remove('is-rattling');
    const out = $('tombolaResult');
    const prizeBox = $('tombolaPrize');
    if (!r.ok) {
      if (ticketNo) ticketNo.textContent = 'FOLDED TICKET';
      if (out) { out.hidden = false; out.textContent = r.msg; }
      toast(r.msg);
      if (btn) { btn.disabled = false; btn.textContent = 'BUY A TICKET'; }
      return;
    }
    if (ticketNo) ticketNo.textContent = `TICKET ${r.ticketNumber}`;
    if (prizeBox) { prizeBox.hidden = false; prizeBox.innerHTML = tombolaPrizeHTML(r); }
    if (out) { out.hidden = true; out.textContent = r.msg; }
    toast(`${r.prize?.kind === 'booby' ? 'BOOBY PRIZE' : 'YOU WON'}: ${r.prize?.name || ''} — ${r.summary || r.msg}`);
    playStampThwack();
    S.cult = await G.getCult(S.db, S.uid);
    await refreshHallMembers();
    renderHeader();
    if (btn) { btn.disabled = false; btn.textContent = 'BUY ANOTHER TICKET'; }
  });
}
function seanceSitterCard(m) {
  const plate = m.id === 'leader'
    ? portraitHTML(leaderPortraitMember(S.cult?.leader) || { name: m.name, rarity: S.cult?.leader?.rarity || 'rare' }, { zoom: false, eager: true, living: true })
    : portraitHTML(m, { zoom: false, eager: true, living: true });
  return `<button type="button" class="seance-card" data-seance-member="${esc(m.id)}" data-seance-tip="follower" aria-describedby="seanceTip">
    <span class="seance-card-plate">${plate}</span>
    <span class="seance-card-copy">
      <b>${esc(m.name)}</b>
      <span class="tiny">Occult ${m.stats?.occult || 0}</span>
      <span class="seance-run">RUN SEANCE</span>
    </span>
  </button>`;
}
function seanceResultHTML(result) {
  if (!result?.ok) {
    return `<div class="seance-slip is-botch" id="seanceSlip"><div class="prize-stamp">SEANCE STALLED</div><p class="prize-summary">${esc(result?.msg || 'The sitting did not start.')}</p></div>`;
  }
  const ok = !!result.success;
  const partial = !!result.partial;
  const summary = seanceMechanicalSummary(result);
  const stamp = ok ? 'THE DARK ANSWERED' : (partial ? 'GOODBYE' : 'SEANCE BOTCHED');
  const wordLine = result.word
    ? `<p class="seance-roll">The glass ${ok ? 'spelled the name' : 'was after'} ${esc(result.word)}${result.found != null ? ` · ${esc(String(result.found))} letters through` : ''}</p>`
    : '';
  return `<div class="seance-slip${ok ? '' : ' is-botch'}" id="seanceSlip">
    <div class="prize-stamp">${stamp}</div>
    ${wordLine}
    <h3 class="prize-name">${esc(result.member?.name || 'The sitting')}</h3>
    <p class="prize-summary">${esc(summary)}</p>
    <p class="prize-flavour">${esc(result.omen || result.reward?.line || result.msg || '')}</p>
  </div>`;
}
async function openSeanceSite(site) {
  const row = seanceSiteById(site?.id) || site;
  if (!row) return;
  if (S.cult) {
    await G.uncoverSeanceSite(S.db, S.uid, row.id);
    S.cult = await G.getCult(S.db, S.uid);
  }
  const unlocked = seanceUnlocked(S.cult, row.id);
  const pool = [{ id: 'leader', name: S.cult?.leader?.name || 'Leader', rarity: S.cult?.leader?.rarity || 'rare', role: 'Cult Leader', stats: effectiveLeaderStats(S.cult, living()) }, ...living()];
  S.seanceSitters = pool;
  S.seanceSite = row;
  modal(`<div class="seance-modal" id="seanceModal">
    ${seancePolaroidHTML()}
    <p class="tiny mute">Landmark seance · ${esc(row.town)}</p>
    <h2>${esc(row.name)}</h2>
    <p class="small">${esc(row.note)}</p>
    <div class="seance-ritual" tabindex="0" data-seance-ritual="${esc(row.id)}" data-seance-tip="ritual" aria-describedby="seanceTip">
      <b>The sitting</b>
      <span class="tiny">Dowsing Ouija · spell the spirit's name · Occult keeps the candle</span>
    </div>
    ${unlocked ? `<p>Hold Seance is open. Pick a follower to sit the Dowsing Ouija Board.</p>
      <div class="seance-sitters">${pool.map(seanceSitterCard).join('')}</div>`
      : '<p class="banner">Uncover this landmark on the sheet before a seance can be held.</p>'}
    <div id="seanceResult"></div>
  </div>`, { wide: true });
  const runSitting = async memberId => {
    const root = $('seanceModal');
    if (!root || root.dataset.busy === '1') return;
    if (!memberId) { toast('Pick a follower to sit the seance.'); return; }
    hideSeanceTip();
    const member = (S.seanceSitters || []).find(m => m.id === memberId);
    if (!member) { toast('Pick a follower to sit the seance.'); return; }
    root.dataset.busy = '1';
    const occult = seanceSittingOccult(S.cult, member);
    $('modal')?.classList.add('is-ouija');
    root.classList.add('is-ouija');
    root.innerHTML = ouijaSittingHTML({ siteName: row.name, sitterName: member.name, occult });
    const settle = sitting => G.holdLandmarkSeance(S.db, S.uid, row.id, memberId, now(), sitting);
    startSeanceOuija({
      occult,
      siteName: row.name,
      sitterName: member.name,
      cult: S.cult,
      members: living(),
      onSettle: settle,
      onChase: chase => beginSpiritChase({
        spirit: chase.spirit || spiritByOuijaName(chase.word),
        practice: false,
        onCaught: async spirit => {
          const caught = await G.catchSeanceSpirit(S.db, S.uid, spirit.id, now(), { siteId: row.id, memberId, word: chase.word });
          S.cult = await G.getCult(S.db, S.uid);
          await refreshHallMembers();
          renderHeader();
          toast(caught.ok ? `CAUGHT: ${caught.msg}` : caught.msg);
          if (caught.ok) playStampThwack();
        },
        onEscaped: async () => {
          const r = await settle({ outcome: 'held', word: chase.word, found: chase.found, omen: chase.omen, chaseEscaped: true });
          const out = document.createElement('div');
          out.id = 'seanceResult';
          out.innerHTML = seanceResultHTML(r);
          $('ouijaSitting')?.append(out);
          toast(r.ok ? `ESCAPED: ${seanceMechanicalSummary(r)}` : r.msg);
          if (r.ok) playStampThwack();
          S.cult = await G.getCult(S.db, S.uid);
          await refreshHallMembers();
          renderHeader();
        },
      }),
      onResult: async r => {
        await new Promise(resolve => setTimeout(resolve, r?.success || r?.partial ? 420 : 980));
        const out = document.createElement('div');
        out.id = 'seanceResult';
        out.innerHTML = seanceResultHTML(r);
        $('ouijaSitting')?.append(out);
        toast(r.ok ? `${r.success ? 'THE DARK ANSWERED' : (r.partial ? 'GOODBYE' : 'SEANCE BOTCHED')}: ${seanceMechanicalSummary(r)}` : r.msg);
        if (r.ok) playStampThwack();
        S.cult = await G.getCult(S.db, S.uid);
        await refreshHallMembers();
        renderHeader();
      },
    });
  };
  $('seanceModal')?.querySelectorAll('[data-seance-member]').forEach(btn => {
    btn.addEventListener('click', e => {
      e.preventDefault();
      runSitting(btn.getAttribute('data-seance-member'));
    });
  });
}
function mapState() {
  const hq = {};
  for (const c of Object.values(S.cults)) { const s = sett(c.hq); if (!s || (S.cult?.blocked || []).includes(c.uid)) continue; (hq[s.id] ||= { E: s.E, N: s.N, n: 0, ids: [], mine: false, color: c.color }); hq[s.id].n++; hq[s.id].ids.push(c.uid); if (c.uid === S.uid) { hq[s.id].mine = true; hq[s.id].color = c.color || '#d3a254'; } else if (!hq[s.id].mine && c.color) hq[s.id].color = c.color; }
  const odd = new Set(currentHappenings().map(h => h.anchorId));
  const open = new Set(openZoneIds());
  const zones = TOWN_ZONES.map(z => ({ ...z, sealed: S.cult ? !open.has(z.id) : false, bounds: zoneBounds(allAnchors(), z.id), lock: S.cult ? lockReason(S.cult, z.id, { heldAnchors: heldMineAnchors() }) : '' }));
  return { anchors: visibleAnchors().map(a => { const hold = holdOf(a.id); const row = odd.has(a.id) ? { ...a, happening: true } : { ...a }; if (hold) row.hold = hold; return row; }), hiddenAnchors: hiddenSpotsRevealed(S.cult, S.members) ? HIDDEN_SPOTS.filter(a => spotClearOfFog(a)) : [], garages: playableGarages().filter(g => !g.fogged), tombola: playableTombola(), seanceSites: playableSeanceSites(), hqs: Object.entries(hq).map(([id, h]) => ({ ...h, id })), pos: S.pos, travel: S.travel, focus: S.focus, walkTarget: S.walkTarget, zones, fog: cultFog(), fogOn: !!S.cult };
}
function hqFallback() {
  const hq = sett(S.cult?.hq);
  return hq ? { E: hq.E, N: hq.N } : null;
}
function setPartyPos(E, N) {
  S.pos = { E, N, accuracy: 5, at: now(), map: true };
  renderHeader();
  renderTravelBadge();
  map && (map.dirty = true);
}
function persistPartyPos() {
  if (!S.pos) return;
  const mapPos = { E: S.pos.E, N: S.pos.N };
  ls.set('mapPos', mapPos);
  if (S.db && S.uid && S.cult) G.saveMapPos(S.db, S.uid, mapPos).catch(() => {});
}
function ensurePartyPos() {
  if (S.pos && Number.isFinite(S.pos.E) && Number.isFinite(S.pos.N)) return S.pos;
  const saved = S.cult?.mapPos;
  const start = (saved && Number.isFinite(saved.E) && Number.isFinite(saved.N))
    ? saved
    : (homePatch() || hqFallback() || partyPosFromSave(S.cult, ls.get('mapPos', null)));
  if (!start) return null;
  setPartyPos(start.E, start.N);
  if (S.cult && !S.cult.mapPos) persistPartyPos();
  return S.pos;
}
function renderTravelBadge() {
  const el = $('travelBadge'); if (!el) return;
  if (!S.cult) { el.hidden = true; return; }
  el.hidden = false;
  const mode = travelBadge(S.cult);
  if (S.travel?.destName) el.textContent = `${mode} · to ${S.travel.destName}`;
  else el.textContent = mode;
}
function refreshTravelPace() {
  renderHeader();
  renderTravelBadge();
  if (!S.travel || !S.pos) return;
  S.travel.from = { E: S.pos.E, N: S.pos.N };
  S.travel.started = performance.now();
  S.travel.duration = travelDurationMs(S.pos, S.travel.to, S.cult, { reduced: reducedTravel() });
  if (S.travel.duration <= 0) finishTravel();
}
function reducedTravel() {
  return !!S.fastTravel || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion:reduce)').matches);
}
function stopTravelLoop() {
  if (S.travelRaf) cancelAnimationFrame(S.travelRaf);
  S.travelRaf = 0;
}
function finishTravel() {
  const trip = S.travel;
  stopTravelLoop();
  if (!trip) return;
  setPartyPos(trip.to.E, trip.to.N);
  S.travel = null;
  persistPartyPos();
  revealWalkedFog(trip.from, trip.to);
  renderTravelBadge();
  const done = trip.onArrive;
  if (typeof done === 'function') done();
  maybeDiscoverNearbyGarages();
}
async function maybeDiscoverNearbyGarages({ openCard = false } = {}) {
  if (!S.db || !S.uid || !S.cult || !S.pos) return null;
  let found = null;
  for (const garage of playableGarages()) {
    if (!arrivedAt(S.pos, garage)) continue;
    const r = await G.discoverHallGarage(S.db, S.uid, garage.id, now());
    if (!r.ok) continue;
    S.cult = await G.getCult(S.db, S.uid);
    if (!r.already) {
      toast(`${garage.name} is on the sheet. Two motors can now come into the yard.`);
      found = garageById(garage.id) || garage;
    } else if (!found) found = garageById(garage.id) || garage;
  }
  if (openCard && found) openGarageCard(found);
  map && (map.dirty = true);
  if (S.tab === 'yard') renderYard();
  return found;
}
async function revealWalkedFog(from, to) {
  if (!S.db || !S.uid || !S.cult) return;
  try {
    const r = await G.revealFogTravel(S.db, S.uid, from, to, allAnchors());
    if (r?.fog) S.cult = { ...S.cult, ...r.fog };
    refreshSettlementList();
    map && (map.dirty = true);
  } catch (e) { console.warn(e); }
}
async function ensureFogNow() {
  if (!S.db || !S.uid || !S.cult) return;
  if (fogReady() && S.cult.fogSchema === 1) return;
  try {
    const r = await G.ensureFogSave(S.db, S.uid, allAnchors());
    if (r?.fog) S.cult = { ...S.cult, ...r.fog };
    refreshSettlementList();
  } catch (e) { console.warn(e); }
}
function refreshSettlementList() {
  const list = $('settlementList'); if (!list || !S.geo) return;
  const fog = cultFog();
  const names = S.cult
    ? S.geo.settlements.filter(s => settlementRevealed(fog, s) || (S.pos && Math.hypot(S.pos.E - s.E, S.pos.N - s.N) < 700))
    : S.geo.settlements;
  list.innerHTML = names.map(s => `<option value="${esc(s.name)}">`).join('');
}
function mapStartView() {
  if (!S.cult) return null;
  const home = S.pos || homePatch();
  if (!home) return null;
  return startViewFor(home, allAnchors(), map?.w || 800, map?.h2 || 600);
}
function maybeFocusStart() {
  if (!map || !S.cult || S.mapHomeFocused) return;
  const start = mapStartView();
  if (!start) return;
  map.focusStart(start.E, start.N, start.s || START_ZOOM);
  S.mapHomeFocused = true;
}
function tickTravel(ts) {
  const trip = S.travel; if (!trip) return;
  const span = Math.max(1, trip.duration);
  const t = Math.min(1, (ts - trip.started) / span);
  const p = lerpPos(trip.from, trip.to, t);
  setPartyPos(p.E, p.N);
  if (map && S.pos) map.centerOn(S.pos.E, S.pos.N, Math.max(map.view?.s || 0.08, 0.08));
  if (t >= 1) { finishTravel(); return; }
  S.travelRaf = requestAnimationFrame(tickTravel);
}
function anchorIsVehicleLocked(dest) {
  if (!dest || !S.cult) return false;
  if (dest.vehicleLocked) return true;
  if (!dest.id) return false;
  const live = playableAnchors().find(x => x.id === dest.id);
  return !!live?.vehicleLocked;
}
function openYardMotors() {
  closeSheet();
  S.yardTab = 'motors';
  go('yard');
}
async function startTravel(dest, onArrive) {
  if (!dest || !Number.isFinite(dest.E) || !Number.isFinite(dest.N)) { onArrive?.(); return { ok: true }; }
  ensurePartyPos();
  if (!S.pos) { setPartyPos(dest.E, dest.N); persistPartyPos(); onArrive?.(); return { ok: true }; }
  if (arrivedAt(S.pos, dest)) { onArrive?.(); return { ok: true, already: true }; }
  if (anchorIsVehicleLocked(dest)) { onArrive?.(); return { ok: false, code: 'vehicle' }; }
  if (S.cult && S.db && S.uid) {
    const plan = await G.commitJourney(S.db, S.uid, S.pos, dest, now());
    if (!plan.ok) {
      toast(plan.msg);
      onArrive?.();
      return plan;
    }
    S.cult = {
      ...S.cult,
      travelHoursDay: plan.travelHoursDay ?? S.cult.travelHoursDay,
      travelHoursUsed: plan.travelHoursUsed ?? S.cult.travelHoursUsed,
    };
    renderPaceSticker();
  }
  closeSheet();
  S.walkTarget = null;
  const from = { E: S.pos.E, N: S.pos.N };
  const duration = travelDurationMs(from, dest, S.cult, { reduced: reducedTravel() });
  stopTravelLoop();
  S.travel = {
    from, to: { E: dest.E, N: dest.N }, dest,
    destName: dest.name || dest.town || 'the next spot',
    started: performance.now(), duration, onArrive,
  };
  renderTravelBadge();
  persistPartyPos();
  map && (map.dirty = true);
  if (duration <= 0) { finishTravel(); return { ok: true }; }
  S.travelRaf = requestAnimationFrame(tickTravel);
  return { ok: true };
}
function travelTo(dest) {
  return new Promise(resolve => { startTravel(dest, resolve); });
}
function walkTargetName(dest) {
  if (dest?.name) return dest.name;
  return 'that patch of the sheet';
}
function walkSheet(dest) {
  if (!dest || !Number.isFinite(dest.E) || !Number.isFinite(dest.N)) return;
  ensurePartyPos();
  S.walkTarget = { E: dest.E, N: dest.N, name: walkTargetName(dest) };
  map && (map.dirty = true);
  const d = S.pos ? Math.round(E.dist(S.pos, dest)) : null;
  const inRange = S.pos ? arrivedAt(S.pos, dest) : false;
  const cost = S.pos && S.cult && !inRange ? journeyHours(S.pos, dest, S.cult) : 0;
  const label = S.cult ? travelActionLabel(S.cult, cost) : 'Walk';
  const hours = S.cult ? travelNow() : null;
  const shortHours = !!(cost > 0 && hours && !travelHoursAfford(S.cult, today(), cost));
  const distLabel = d == null ? 'not on the map yet' : inRange ? 'the party is here' : (d < 1000 ? d + ' m' : (d / 1000).toFixed(1) + ' km') + ' off';
  sheet(`<div class="walk-target-sheet" id="walkTargetSheet">
    <h2>Walk the sheet</h2>
    <p>The party can walk to <b>${esc(walkTargetName(dest))}</b>.</p>
    <p class="small"><span class="pill">${esc(distLabel)}</span></p>
    ${hours && !inRange ? `<p class="small journey-cost">This journey: <b>${esc(label)}</b> · ${formatTravelHours(hours.left)} left today</p>` : ''}
    ${shortHours ? `<p class="banner daylight-lock">${esc(daylightMessage(S.cult))}</p>` : ''}
    <div class="row" style="margin-top:10px">
      ${inRange ? '' : `<button type="button" class="primary journey" id="walkHereBtn" ${shortHours ? 'disabled' : ''}>${esc(label)}</button>`}
      <button type="button" id="walkHereClose">Stay here</button>
    </div>
  </div>`);
  $('walkHereClose') && ($('walkHereClose').onclick = () => { S.walkTarget = null; closeSheet(); map && (map.dirty = true); });
  if ($('walkHereBtn')) $('walkHereBtn').onclick = () => ($('walkHereBtn').disabled ? null : startTravel(dest, () => { S.walkTarget = null; }));
}
function walkToPoint(world) {
  if (!S.cult) { toast('Create your cult first.'); return; }
  if (!world || !Number.isFinite(world.E) || !Number.isFinite(world.N)) return;
  walkSheet({ E: world.E, N: world.N, name: 'that patch of the sheet', radius: 80 });
}
function goToAnchor(a) {
  a = playableAnchors().find(x => x.id === a.id) || a;
  if (!a.st) a = { ...a, st: E.anomalyState(a.id, S.anomalies?.[a.id], now()), landmarkTier: landmarkTier(a) };
  if (a.fogged) { toast('The fog still sits on that place. Walk or scout first.'); return; }
  if (a.sealed) { zoneSheet(zoneIdForAnchor(a)); return; }
  anchorSheet(a);
}
function goToGarage(garage) {
  const g = playableGarages().find(x => x.id === garage.id) || garage;
  if (g.fogged) { toast('The fog still sits on that garage. Walk or scout first.'); return; }
  if (g.sealed) { zoneSheet(g.zoneId); return; }
  garageSheet(g);
}
function garageMotorCard(v, cash) {
  const owned = ownsVehicle(S.cult, v.id);
  const canBuy = !owned && cash >= v.price;
  const refund = resaleValue(v.price);
  return `<article class="veh-card garage-motor${owned ? ' owned' : ''}">
    <figure class="polaroid veh-polaroid photo-zoom" data-photo-src="${esc(v.photo)}" data-photo-caption="${esc(v.name)}" data-photo-meta="${esc(formatCash(v.price))}" role="button" tabindex="0" aria-label="Enlarge photograph: ${esc(v.name)}">
      <img src="${esc(v.photo)}" alt="${esc(v.name)}" decoding="async" loading="eager">
      <figcaption class="plab">${esc(v.name)}</figcaption>
    </figure>
    <div class="veh-meta">
      <h2>${esc(v.name)}</h2>
      <p class="veh-price">${formatCash(v.price)}</p>
      <p class="small">${esc(v.blurb)}</p>
      <p class="tiny mute">${v.seats} rider${v.seats === 1 ? '' : 's'} · travel ×${Number(v.speed).toFixed(2)}</p>
      <p><span class="pill">${esc(v.effect)}</span></p>
      ${owned ? `<p class="yard-stamp">IN THE YARD</p><button class="wine" data-sell-veh="${esc(v.id)}">Sell for ${formatCash(refund)} (60%)</button>` : `<button class="primary" data-buy-veh="${esc(v.id)}" ${canBuy ? '' : 'disabled'}>Buy (${formatCash(v.price)})</button>`}
    </div>
  </article>`;
}
function openGarageCard(garage) {
  const g = garageById(garage.id) || garage;
  const cash = S.cult?.attrs?.resources || 0;
  const motors = (g.vehicleIds || []).map(id => vehicleById(id)).filter(Boolean);
  modal(`<div class="garage-card">
    <p class="tiny mute">Town garage · ${esc(g.town)}</p>
    <h2>${esc(g.name)}</h2>
    <p>${esc(g.blurb)}</p>
    <p class="small">Two specialist motors. Buy one here, or later in The Yard. Cash in the tin: <b>${formatCash(cash)}</b>.</p>
    <div class="yard-grid garage-grid">${motors.map(v => garageMotorCard(v, cash)).join('')}</div>
    <p class="row" style="margin-top:12px"><button type="button" class="primary" id="garageYardBtn">The Yard → Motors</button><button type="button" id="garageCloseBtn">Leave the forecourt</button></p>
  </div>`, { wide: true });
  $('modalBody').onclick = async e => {
    if (e.target.closest('#garageCloseBtn')) { closeModal(); return; }
    if (e.target.closest('#garageYardBtn')) { closeModal(); openYardMotors(); return; }
    const buy = e.target.closest('[data-buy-veh]');
    if (buy && !buy.disabled) {
      buy.disabled = true;
      const r = await G.buyHallVehicle(S.db, S.uid, buy.dataset.buyVeh, now());
      toast(r.ok ? `${r.vehicle.name} is in the yard.` : r.msg);
      S.cult = await G.getCult(S.db, S.uid);
      openGarageCard(g);
      refreshTravelPace();
      return;
    }
    const sell = e.target.closest('[data-sell-veh]');
    if (!sell || sell.disabled) return;
    sell.disabled = true;
    const r = await G.sellHallVehicle(S.db, S.uid, sell.dataset.sellVeh, now());
    toast(r.ok ? `${r.vehicle.name} went for ${formatCash(r.refund)}.` : r.msg);
    S.cult = await G.getCult(S.db, S.uid);
    openGarageCard(g);
    refreshTravelPace();
  };
}
function garageSheet(garage) {
  const g = playableGarages().find(x => x.id === garage.id) || garage;
  S.focus = g; map.dirty = true;
  const d = S.pos ? Math.round(E.dist(S.pos, g)) : null;
  const inRange = arrivedAt(S.pos, g);
  const distLabel = d == null ? 'not on the map yet' : inRange ? 'the party is here' : (d < 1000 ? d + ' m' : (d / 1000).toFixed(1) + ' km') + ' off';
  const locked = !!g.vehicleLocked;
  const cost = S.pos && S.cult && !inRange ? journeyHours(S.pos, g, S.cult) : 0;
  const label = S.cult ? travelActionLabel(S.cult, cost) : 'Walk';
  const hours = S.cult ? travelNow() : null;
  const shortHours = !!(cost > 0 && hours && !travelHoursAfford(S.cult, today(), cost));
  const notice = locked ? tierNotice(g.vehicleTier || requiredVehicleTier(g, S.cult)) : '';
  const found = garageDiscovered(S.cult, g.id);
  sheet(`<div class="garage-sheet">
    <p class="tiny mute">Town garage · ${esc(g.town)}</p>
    <h2>${esc(g.name)}</h2>
    <p>${esc(g.blurb)}</p>
    <p class="small"><span class="pill">${esc(distLabel)}</span>${found ? ' <span class="pill">Found</span>' : ' <span class="pill">Motors still under the sheet</span>'}</p>
    ${locked ? `<div class="banner vehicle-lock">${esc(notice)}</div><div class="row" style="margin:8px 0 12px"><button type="button" class="primary journey" data-yard-motors="1">Browse Motors</button><button id="centerBtn">Centre map</button></div>` : ''}
    ${hours && !locked ? `<p class="small journey-cost">This journey: <b>${esc(label)}</b>${hours ? ` · ${formatTravelHours(hours.left)} left today` : ''}</p>` : ''}
    ${!locked && shortHours ? `<p class="banner daylight-lock">${esc(daylightMessage(S.cult))}</p><div class="row"><button type="button" class="journey" data-yard-motors="1">The Yard → Motors</button></div>` : ''}
    ${locked ? '' : `<div class="row">${inRange ? `<button class="primary journey" id="garageOpenBtn">${found ? 'Look at the motors' : 'Step onto the forecourt'}</button>` : `<button class="primary journey" id="walkBtn" ${shortHours ? 'disabled' : ''}>${esc(label)}</button>`}<button id="centerBtn">Centre map</button></div>`}
  </div>`);
  $('centerBtn') && ($('centerBtn').onclick = () => { map.centerOn(g.E, g.N, Math.max(map.view.s, 0.12)); });
  if ($('walkBtn')) $('walkBtn').onclick = () => ($('walkBtn').disabled ? null : startTravel(g, async () => {
    await maybeDiscoverNearbyGarages();
    closeSheet();
    openGarageCard(g);
  }));
  if ($('garageOpenBtn')) $('garageOpenBtn').onclick = async () => {
    await maybeDiscoverNearbyGarages();
    closeSheet();
    openGarageCard(g);
  };
  $('sheetBody').onclick = e => {
    if (e.target.closest('[data-yard-motors]')) openYardMotors();
  };
}
function zoneSheet(z) {
  const zone = typeof z === 'string' ? zoneById(z) : z;
  const reason = S.cult ? lockReason(S.cult, zone.id, { heldAnchors: heldMineAnchors() }) : 'Found a cult to open a starting town.';
  const turf = Object.entries(S.turf || {}).map(([anchorId, t]) => ({ anchorId, ...t }));
  const ctrl = S.cult ? townControl(zone.id, { anchors: allAnchors(), turf, uid: S.uid }) : null;
  sheet(`<h2>${esc(zone.name)}</h2><p>${esc(zone.blurb || '')}</p><p class="banner">${esc(reason)}</p>${ctrl ? `<p class="small town-status">${esc(townStatusLine(ctrl))}</p>` : ''}<p class="small mute">Sealed towns stay on the map so you can see what is still to come. They open when the milestone is met. A town is held with most of its spots and its Seat of Power.</p>`);
}
function contestIntentOf(el) {
  const btn = el?.closest?.('[data-contest], [data-intent], [data-fortify-tip], #fortBtn, [data-fort]');
  if (!btn) return null;
  if (btn.matches?.('[data-fortify-tip], #fortBtn, [data-fort]')) return { rules: FORTIFY_RULES };
  return TURF_INTENTS[btn.dataset.contest || btn.dataset.intent] || null;
}
function ensureContestTip() {
  let tip = $('contestTip');
  if (tip) return tip;
  tip = document.createElement('div');
  tip.id = 'contestTip';
  tip.className = 'contest-tip';
  tip.setAttribute('role', 'tooltip');
  tip.hidden = true;
  document.body.appendChild(tip);
  return tip;
}
function hideContestTip() {
  const tip = $('contestTip');
  if (tip) tip.hidden = true;
}
function showContestTip(btn) {
  const spec = contestIntentOf(btn);
  if (!spec?.rules) { hideContestTip(); return; }
  const tip = ensureContestTip();
  tip.textContent = spec.rules;
  tip.hidden = false;
  const box = btn.getBoundingClientRect();
  const width = Math.min(280, window.innerWidth - 16);
  tip.style.width = `${width}px`;
  const height = tip.offsetHeight || 88;
  let left = Math.min(window.innerWidth - width - 8, Math.max(8, box.left));
  let top = box.top - height - 10;
  if (top < 8) top = Math.min(window.innerHeight - height - 8, box.bottom + 10);
  tip.style.left = `${left}px`;
  tip.style.top = `${top}px`;
}
function bindContestTips() {
  const btnOf = e => e.target.closest?.('[data-contest], [data-intent], [data-fortify-tip], #fortBtn, [data-fort]');
  document.addEventListener('pointerover', e => {
    const btn = btnOf(e);
    if (btn) showContestTip(btn);
  });
  document.addEventListener('pointerout', e => {
    const btn = btnOf(e);
    if (btn && !btn.contains(e.relatedTarget)) hideContestTip();
  });
  document.addEventListener('focusin', e => {
    const btn = btnOf(e);
    if (btn) showContestTip(btn);
  });
  document.addEventListener('focusout', e => {
    if (btnOf(e)) hideContestTip();
  });
  document.addEventListener('pointerdown', e => {
    const btn = btnOf(e);
    if (btn && e.pointerType !== 'mouse') showContestTip(btn);
  });
  document.addEventListener('scroll', hideContestTip, true);
}
function seanceTipTarget(el) {
  return el?.closest?.('[data-seance-member], [data-seance-ritual]');
}
function ensureSeanceTip() {
  let tip = $('seanceTip');
  if (tip) return tip;
  tip = document.createElement('div');
  tip.id = 'seanceTip';
  tip.className = 'seance-tip';
  tip.setAttribute('role', 'tooltip');
  tip.hidden = true;
  document.body.appendChild(tip);
  return tip;
}
function hideSeanceTip() {
  const tip = $('seanceTip');
  if (tip) tip.hidden = true;
}
function seanceTipHTMLFor(btn) {
  if (!btn) return '';
  if (btn.matches?.('[data-seance-ritual]')) {
    const site = seanceSiteById(btn.getAttribute('data-seance-ritual')) || S.seanceSite;
    return seanceRitualTipHTML(site, S.cult);
  }
  const id = btn.getAttribute('data-seance-member');
  const member = (S.seanceSitters || []).find(m => m.id === id)
    || (id === 'leader' ? { id: 'leader', name: S.cult?.leader?.name || 'Leader', rarity: S.cult?.leader?.rarity || 'rare', role: 'Cult Leader', stats: effectiveLeaderStats(S.cult, living()) } : living().find(m => m.id === id));
  return member ? seanceFollowerTipHTML(member, S.cult) : '';
}
function showSeanceTip(btn) {
  const html = seanceTipHTMLFor(btn);
  if (!html) { hideSeanceTip(); return; }
  const tip = ensureSeanceTip();
  tip.innerHTML = html;
  tip.hidden = false;
  const box = btn.getBoundingClientRect();
  const width = Math.min(300, window.innerWidth - 16);
  tip.style.width = `${width}px`;
  const height = tip.offsetHeight || 120;
  let left = Math.min(window.innerWidth - width - 8, Math.max(8, box.left));
  let top = box.top - height - 10;
  if (top < 8) top = Math.min(window.innerHeight - height - 8, box.bottom + 10);
  if (top < 8) top = 8;
  tip.style.left = `${left}px`;
  tip.style.top = `${top}px`;
}
function bindSeanceTips() {
  document.addEventListener('pointerover', e => {
    const btn = seanceTipTarget(e.target);
    if (btn) showSeanceTip(btn);
  });
  document.addEventListener('pointerout', e => {
    const btn = seanceTipTarget(e.target);
    if (btn && !btn.contains(e.relatedTarget)) hideSeanceTip();
  });
  document.addEventListener('focusin', e => {
    const btn = seanceTipTarget(e.target);
    if (btn) showSeanceTip(btn);
  });
  document.addEventListener('focusout', e => {
    if (seanceTipTarget(e.target)) hideSeanceTip();
  });
  document.addEventListener('pointerdown', e => {
    const btn = seanceTipTarget(e.target);
    if (btn && e.pointerType !== 'mouse') showSeanceTip(btn);
  });
  document.addEventListener('scroll', hideSeanceTip, true);
}
function rivalHoldCard(rival) {
  const leader = rival?.leader || {};
  const leaderName = leader.name || 'their leader';
  return `<button type="button" class="spot-rival" data-scout-rival="${esc(rival.uid)}" style="--hall:${esc(rival.color || '#b3231c')}" aria-label="${esc(rival.name)}, kept by ${esc(leaderName)}. Opens their hall.">
    <span class="spot-rival-plate">${portraitHTML({ name: leaderName, rarity: leader.rarity || 'uncommon', portrait: leader.portrait, portraitPath: leader.portraitPath, portraitProvider: leader.portraitProvider, gender: leader.gender }, { zoom: false, eager: true, living: true })}</span>
    <span class="spot-rival-copy">
      <b>${esc(rival.name)}</b>
      <span class="tiny mute">Kept by ${esc(leaderName)}</span>
      <span class="spot-rival-cue">Tap for their hall</span>
    </span>
  </button>`;
}
function anchorSheet(a) {
  a = playableAnchors().find(x => x.id === a.id) || a;
  if (!a.st) a = { ...a, st: E.anomalyState(a.id, S.anomalies?.[a.id], now()), landmarkTier: landmarkTier(a) };
  if (a.sealed) { zoneSheet(zoneIdForAnchor(a)); return; }
  S.focus = a; map.dirty = true;
  const st = a.st, t = st.tier, d = S.pos ? Math.round(E.dist(S.pos, a)) : null;
  const inRange = arrivedAt(S.pos, a);
  const prev = S.anomalies[a.id];
  const hap = currentHappenings().find(h => h.anchorId === a.id);
  const place = spotPlace(a);
  const hold = holdOf(a.id);
  const rival = hold && !hold.mine && hold.ai ? S.cults[hold.uid] : null;
  const words = S.cult ? wordsNow() : null;
  const waiting = prev?.pitches?.[S.uid] ? ['open', 'near'].includes(prev.pitches[S.uid].status) : (prev?.encounter?.uid === S.uid && ['open', 'near'].includes(prev.encounter.status));
  const wordsBlocked = !!(words && words.left <= 0 && !waiting);
  const distLabel = d == null ? 'not on the map yet' : inRange ? 'the party is here' : (d < 1000 ? d + ' m' : (d / 1000).toFixed(1) + ' km') + ' off';
  const locked = !!a.vehicleLocked;
  const cost = S.pos && S.cult && !inRange ? journeyHours(S.pos, a, S.cult) : 0;
  const label = S.cult ? travelActionLabel(S.cult, cost) : 'Walk';
  const hours = S.cult ? travelNow() : null;
  const shortHours = !!(cost > 0 && hours && !travelHoursAfford(S.cult, today(), cost));
  const hallRoom = S.cult ? canAdmit(S.cult, living()) : { ok: true };
  const hallBlocked = !hallRoom.ok;
  const hallWarn = hallBlocked ? 'Hall is full — clear a space in the Hall to recruit here.' : '';
  const enterLabel = waiting ? 'They are still waiting' : 'Enter';
  const notice = locked ? tierNotice(a.vehicleTier || requiredVehicleTier(a, S.cult)) : '';
  setScene(encounterScene(a), { lock: true });
  const lockBlock = locked ? `<div class="banner vehicle-lock">${esc(notice)}</div>${a.moorland ? `<p class="small moor-haul">${esc(MOOR_HAUL_NOTE)}</p>` : ''}${a.hiddenSpot ? `<p class="small hidden-haul">${esc(HIDDEN_HAUL_NOTE)}</p>` : ''}<div class="row" style="margin:8px 0 12px"><button type="button" class="primary journey" data-yard-motors="1">Browse Motors</button><button id="centerBtn">Centre map</button></div>` : '';
  sheet(`${lockBlock}${spotBanner(a)}<div class="row" style="align-items:flex-start;gap:14px"><div aria-hidden="true">${sigilSVG(E.hash(a.id) % SIGILS, hold?.color || (st.ready ? t.color : '#6b5f4b'), 64)}</div><div class="grow">
    <h2 style="margin:0">${esc(a.name)}</h2><div class="mute small">${esc(buildingTypeLabel(a))} · ${esc(a.town || settName(a.settlement))} · built ${esc(a.built || 'before 1940')}</div>
    ${a.note ? `<p class="small" style="margin:6px 0 0">${esc(a.note)}</p>` : ''}
    <div class="row" style="margin-top:6px"><span class="pill">${esc(landmarkLabel(a.landmarkTier || landmarkTier(a)))}</span>${st.ready ? `<span class="pill">${tierIconSVG(t, 15)} ${t.name} if you go now</span>` : `<span class="pill">Quiet · back in ${fmtDur(st.cooldownLeft)}</span>`}<span class="pill">${esc(distLabel)}</span>${hold ? `<span class="pill" style="border-color:${esc(hold.color)}">${hold.mine ? 'Yours' : esc(hold.name)}</span>` : ''}${locked ? `<span class="pill access-badge">${esc(({ wheels: 'Valley roads', motor: 'Moors & reservoirs', 'long-haul': 'All West Riding' })[a.vehicleTier] || 'Locked')}</span>` : ''}</div>
    <p class="small" style="margin:8px 0 0"><b>${esc(landmarkPerk(a).name)}.</b> ${esc(landmarkPerk(a).text)}</p></div></div>
    ${rival ? rivalHoldCard(rival) : hold?.mine ? '<p class="small">Your cult holds this spot. You can still recruit here when it becomes active again, or fortify it.</p>' : ''}
    ${hap ? `<div class="banner" style="margin-top:10px"><b>Something is off.</b> ${esc(E.happeningText(hap, place))}<br><span class="tiny">People who visit while it is still odd tend to come back with stranger company, or with more Cash than they should. Rival cults know this too.</span></div>` : ''}
    ${st.gate?.mythicLocked ? `<div class="banner mythic-lock">${esc(st.gate.hint || P.MYTHIC_HINT)}</div>` : ''}
    ${!locked && a.moorland ? `<p class="small moor-haul">${esc(MOOR_HAUL_NOTE)}</p>` : ''}
    ${!locked && a.hiddenSpot ? `<p class="small hidden-haul">${esc(HIDDEN_HAUL_NOTE)}</p>` : ''}
    ${seanceSiteForAnchor(a.id) ? `<p class="small seance-line">${seanceUnlocked(S.cult, seanceSiteForAnchor(a.id).id) ? 'Hold Seance is open at this landmark.' : 'A seance site. Uncover it, then Hold Seance.'} <button type="button" id="holdSeanceBtn" data-seance-ritual="${esc(seanceSiteForAnchor(a.id).id)}" data-seance-tip="ritual" aria-describedby="seanceTip">Hold Seance</button></p>` : ''}
    ${st.ready ? `<p class="small">Left alone for ${st.weeks.toFixed(1)} weeks. ${st.nextTier ? `Rarity will rise to <b>${st.nextTier.name}</b> in ${fmtDur(st.nextIn)} if nobody visits.` : 'This is the highest rarity this spot can reach.'}</p>` : `<p class="small">${prev?.lastClaimBy ? `Last looked at by ${esc(prev.lastClaimBy === S.uid ? 'your cult' : cultName(prev.lastClaimBy))}.` : ''} Every cult sees the same wait.</p>`}
    ${words ? `<p class="small pace-words-line">Approaches: <b>${words.left} / ${words.budget}</b> today</p>` : ''}
    ${hours && !locked ? `<p class="small journey-cost">This journey: <b>${esc(label)}</b>${hours ? ` · ${formatTravelHours(hours.left)} left today` : ''}</p>` : ''}
    ${wordsBlocked ? `<p class="banner visit-block" id="visitBlock">${esc(P.APPROACHES_EMPTY)}</p>` : ''}
    ${hallBlocked && st.ready && !rival ? `<p class="banner visit-block" id="hallFullWarn">${esc(hallWarn)}</p>` : ''}
    ${!locked && shortHours ? `<p class="banner daylight-lock visit-block" id="travelHoursWarn">${esc(daylightMessage(S.cult))}</p><div class="row"><button type="button" class="journey" data-yard-motors="1">The Yard → Motors</button></div>` : ''}
    ${locked ? '' : rival ? `<div class="actions contest-acts">${Object.values(TURF_INTENTS).map(intent => `<button type="button" class="act" data-contest="${intent.id}" aria-describedby="contestTip" ${shortHours ? 'disabled' : ''}><b>${intent.label}</b></button>`).join('')}</div>${siegeSpotHTML(a, rival, inRange)}<div class="row" style="margin-top:8px">${inRange ? '' : `<button class="primary journey" id="walkBtn" ${shortHours ? 'disabled' : ''}>${esc(label)}</button>`}<button id="centerBtn">Centre map</button><button id="scoutHere">Scout this cult</button></div>` : `<div class="row">${inRange ? '' : `<button class="primary journey" id="walkBtn" ${shortHours ? 'disabled' : ''}>${esc(label)}</button>`}${inRange && st.ready ? `<button class="primary grow journey" id="discBtn">${esc(enterLabel)}</button>` : ''}${hold?.mine ? '<button id="fortBtn" data-fortify-tip="1" aria-describedby="contestTip">Fortify this spot</button>' : ''}<button id="centerBtn">Centre map</button></div>`}`);
  $('centerBtn') && ($('centerBtn').onclick = () => { map.centerOn(a.E, a.N, Math.max(map.view.s, 0.12)); });
  if ($('walkBtn')) $('walkBtn').onclick = () => ($('walkBtn').disabled ? null : startTravel(a, () => anchorSheet(a)));
  if ($('fortBtn')) $('fortBtn').onclick = () => garrison(a);
  if ($('scoutHere') && rival) $('scoutHere').onclick = () => openScout(rival.uid);
  if ($('holdSeanceBtn')) $('holdSeanceBtn').onclick = async () => {
    const site = seanceSiteForAnchor(a.id);
    if (!site) return;
    if (!(await ensureStanding(a))) { anchorSheet(a); return; }
    await G.uncoverSeanceSite(S.db, S.uid, site.id);
    S.cult = await G.getCult(S.db, S.uid);
    closeSheet();
    openSeanceSite(site);
  };
  if ($('discBtn')) $('discBtn').onclick = async e => {
    const btn = e.currentTarget;
    const room = S.cult ? canAdmit(S.cult, living()) : { ok: true };
    if (!room.ok) {
      toast('Hall is full — clear a space in the Hall to recruit here.');
      anchorSheet(a);
      return;
    }
    if (wordsBlocked) {
      toast(P.APPROACHES_EMPTY);
      anchorSheet(a);
      return;
    }
    if (btn) { btn.disabled = true; btn.textContent = 'Looking…'; }
    if (!(await ensureStanding(a))) {
      if (S.cult && !(a.vehicleLocked || anchorIsVehicleLocked(a))) toast('The party could not stand at this spot.');
      anchorSheet(a);
      return;
    }
    const r = await G.openEncounter(S.db, S.uid, a, S.pos, now(), happeningIds());
    if (!r.ok) { toast(r.msg); anchorSheet(a); return; }
    closeSheet();
    if (r.repeat) reveal(r.member, true);
    else openPitch(a, r);
  };
  $('sheetBody').onclick = async e => {
    if (e.target.closest('[data-yard-motors]')) { openYardMotors(); return; }
    const scout = e.target.closest('[data-scout-rival]');
    if (scout) { openScout(scout.dataset.scoutRival); return; }
    const siegeBtn = e.target.closest('[data-siege-stakes]');
    if (siegeBtn) { launchStakedSiege(a, siegeBtn.dataset.siegeStakes); return; }
    const travelSiege = e.target.closest('[data-siege-travel]');
    if (travelSiege) { startTravel(a, () => launchStakedSiege(a, travelSiege.dataset.siegeTravel)); return; }
    const b = e.target.closest('[data-contest]');
    if (!b || b.disabled) return;
    if (!arrivedAt(S.pos, a)) { startTravel(a, () => openContest(a, b.dataset.contest)); return; }
    openContest(a, b.dataset.contest);
  };
}
function siegeReadyCount() {
  return living().filter(m => siegeEligible(m, today())).length;
}
function siegeSpotHTML(a, rival, inRange) {
  if (!rival) return '';
  if (!inRange) return `<p class="banner siege-travel-cue">Travel onto ${esc(rival.name)}'s territory to play Siege the Altar for stakes.</p><p class="small"><button type="button" class="primary" data-siege-travel="${esc(rival.uid)}">Travel there for Siege the Altar</button></p>`;
  if (siegeReadyCount() < SIEGE_MIN_FOLLOWERS) return `<p class="banner" id="siegeWeak">${esc(SIEGE_WEAK_MSG)}</p>`;
  return `<p class="small" style="margin-top:10px"><button type="button" class="primary" data-siege-stakes="${esc(rival.uid)}">Siege the Altar</button></p><p class="tiny mute">Staked match on their ground. The winner takes the pressure difference in Cash, and a win can take followers.</p>`;
}
async function launchStakedSiege(anchor, rivalUid) {
  if (siegeReadyCount() < SIEGE_MIN_FOLLOWERS) { toast(SIEGE_WEAK_MSG); return; }
  if (!arrivedAt(S.pos, anchor)) { startTravel(anchor, () => launchStakedSiege(anchor, rivalUid)); return; }
  closeSheet();
  openAltar(rivalUid, { stakes: true, anchorId: anchor.id });
}
async function ensureStanding(a) {
  if (!S.cult) { toast('Create your cult first.'); return false; }
  if (a.vehicleLocked || anchorIsVehicleLocked(a)) {
    toast(tierNotice(a.vehicleTier || requiredVehicleTier(a, S.cult)) || 'This spot needs a better motor.');
    return false;
  }
  ensurePartyPos();
  if (arrivedAt(S.pos, a)) { if (S.pos) S.pos.at = now(); return true; }
  await travelTo(a);
  return arrivedAt(S.pos, a);
}
const PIPS = {
  1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8],
};
function dieHTML(face, tumbling) {
  const n = Math.max(1, Math.min(6, face | 0));
  const cells = Array.from({ length: 9 }, (_, i) => `<i class="${PIPS[n].includes(i) ? 'pip' : ''}"></i>`).join('');
  return `<span class="die6${tumbling ? ' tumble' : ''}" data-face="${n}" aria-label="Die showing ${n}">${cells}</span>`;
}
function pitchRecruiters() {
  return [leaderAsSpeaker(S.cult), ...E.eligibleRecruiters(living(), today())];
}
function pitchState() {
  if (!S.pitch) S.pitch = { approach: 'charm', recruiterId: null, sweetener: false, rolling: false };
  return S.pitch;
}
function pitchOdds(stranger, approach, sweetener, recruiter) {
  return E.encounterOdds({
    recruiter,
    cult: S.cult,
    stranger,
    approach,
    sweetener,
    dcBonus: claimDcBonus(S.pitch?.anchor, CONFIG.landmarks),
    pitchBonus: G.hallPitchBonus(S.cult, living(), heldMineAnchors()),
  });
}
function currentOdds(stranger) {
  const st = pitchState();
  const rec = pitchRecruiters().find(m => m.id === st.recruiterId) || leaderAsSpeaker(S.cult);
  return { rec, odds: pitchOdds(stranger, st.approach, st.sweetener, rec) };
}
function openPitch(anchor, opened) {
  const stranger = opened.stranger || opened.encounter?.stranger;
  if (!stranger) return toast('This spot did not produce a recruit.');
  const enc = opened.encounter || {};
  S.pitch = {
    anchor, stranger, encounter: enc, happening: opened.happening || null,
    approach: enc.approach || 'charm',
    recruiterId: enc.recruiterId || 'leader',
    sweetener: !!enc.sweetenerSpent,
    rolling: false, picking: false, result: enc.last || null,
  };
  if (!enc.recruiterId) S.pitch.recruiterId = 'leader';
  S.pitch.drawn = false;
  drawPitch();
}
function talkChoices(p) {
  const enc = p.encounter || {};
  const near = enc.status === 'near';
  return E.conversationChoices({
    stranger: p.stranger,
    cash: S.cult?.attrs?.resources || 0,
    seed: `${p.anchor?.id || 'spot'}:${enc.cycle || 0}:${enc.openedAt || 0}`,
    followUp: near,
    bribeMultiplier: P.bribeMultiplier(shownNotoriety(S.cult)),
  });
}
function drawPitch() {
  const p = S.pitch; if (!p) return;
  const m = p.stranger, t = tier(m.rarity);
  const enc = p.encounter || {};
  const { rec } = currentOdds(m);
  const near = enc.status === 'near';
  const done = enc.status === 'won' || enc.status === 'lost';
  const recruited = enc.status === 'won';
  const slamStamp = recruited && !p.stampSlammed;
  const last = enc.last || p.result;
  const opening = enc.opening || E.prospectOpening(m);
  const tell = E.prospectTell(m);
  const hap = p.happening || (enc.hap ? { text: enc.hap.text } : null);
  const recs = pitchRecruiters();
  const choices = talkChoices(p);
  const speakerStats = E.speakerStats(rec);
  const words = wordsNow();
  const pitchBlocked = !done && !near && words.left <= 0;
  const talkBtns = done ? '' : pitchBlocked
    ? `<p class="banner">${esc(P.APPROACHES_EMPTY)}</p>`
    : `<div class="talk-choices">${choices.map(c => `<button type="button" class="talk-line" data-line="${esc(c.id)}" ${p.rolling ? 'disabled' : ''}><span>${esc(c.text)}</span></button>`).join('')}</div>`;
  const recCard = rec ? `<div class="row" style="align-items:flex-start;gap:10px"><div class="pitch-rec">${portraitHTML(rec, { living: true })}</div><div class="grow"><b>${esc(rec.name)}</b><div class="tiny mute">${esc(rec.role || 'Cult Leader')}</div><div class="stats">${STAT_KEYS.map(k => `${STAT_LABELS[k]} ${speakerStats[k]}`).join(' · ')}</div></div>${done || recs.length < 2 ? '' : '<button id="swapRec">Someone else</button>'}</div>` : '<p class="banner">The leader is not here to speak.</p>';
  const picker = p.picking ? `<div class="box" style="margin-top:8px"><p class="tiny mute">The leader can speak alone. Tap a follower if you would rather send them.</p><div class="list">${recs.map(x => `<button class="hit" data-rec="${esc(x.id)}"><span class="grow"><b>${esc(x.name)}</b><br><span class="tiny mute">${esc(x.role || 'Cult Leader')}</span></span>${x.id === rec?.id ? '<span class="pill">Speaking</span>' : ''}</button>`).join('')}</div></div>` : '';
  let outcome = '';
  if (last && enc.status && enc.status !== 'open') {
    const won = last.outcome === 'success' || last.outcome === 'crit';
    const spoken = last.spoken ? `<p class="small talk-said">You said: “${esc(last.spoken)}”</p>` : '';
    outcome = `<div class="box pitch-out ${won ? 'win' : last.outcome === 'near' ? 'near' : 'loss'}" id="pitchOut">
      ${won ? `<div class="recruited-stamp-row">${recruitedStampHTML({ slam: slamStamp, hero: true })}</div>` : ''}
      ${spoken}
      <p class="small" style="margin:8px 0 0">${esc(last.line || (won ? 'They come in out of the rain.' : last.outcome === 'near' ? 'They waver. One more word, or let them go.' : 'They slip off into the drizzle.'))}</p></div>`;
  }
  const actions = [];
  if (!done && !near) actions.push('<button id="leaveBtn">Leave them be</button>');
  else if (near) actions.push('<button id="leaveBtn">Let them go</button>');
  else if (enc.status === 'won' && p.member) {
    actions.push('<button class="primary" id="seeJoined">See their card</button><button id="okBtn">Carry on</button>');
  } else {
    actions.push('<button class="primary" id="okBtn">Back to the spot</button>');
  }
  const spotScene = encounterScene(p.anchor);
  setScene(spotScene, { lock: true });
  modal(`<div class="pitch talk${slamStamp ? ' is-stamp-slam' : ''}">
    ${spotBanner(p.anchor, p.anchor.name || 'At this spot')}
    <p class="mute tiny">${esc(buildingTypeLabel(p.anchor))} · ${esc(p.anchor.town || '')}${p.anchor.built ? ' · built ' + esc(p.anchor.built) : ''}</p>
    ${p.anchor.note ? `<p class="tiny mute">${esc(p.anchor.note)}</p>` : ''}
    <div class="pitch-head">
      <div class="pitch-plate${recruited ? ' is-recruited' : ''}">${portraitHTML(m, { living: true })}${recruited ? recruitedStampHTML({ slam: slamStamp }) : ''}</div>
      <div class="grow">
        <h2 style="margin:0">${esc(m.name)}</h2>
        <div class="row small">${tierIconSVG(t, 16)} ${t.name} ${esc(m.role)}</div>
        <p class="pitch-quote">“${esc(m.quote)}”</p>
      </div>
    </div>
    ${hap ? `<p class="banner">${esc(E.happeningText(hap, spotPlace(p.anchor)))}</p>` : ''}
    <p class="small pace-words-line">Approaches: <b>${words.left} / ${words.budget}</b> today</p>
    <div class="box talk-open"><p class="small" style="margin:0"><b>${esc(m.name.split(' ')[0])} says:</b> “${esc(opening)}”</p></div>
    ${done ? '' : `<div class="talk-tell"><p class="small" style="margin:0">${esc(tell)}</p></div>`}
    <h3 style="margin-top:12px">Who speaks</h3>
    ${recCard}${picker}
    ${done ? '' : `<h3 style="margin-top:12px">${near ? 'They are wavering' : 'What you say'}</h3>
    <p class="tiny mute">${near ? 'They have not gone. One more line, or leave them to the weather.' : 'They are still stood there. Have a look at them, then say your piece.'}</p>
    ${talkBtns}`}
    ${outcome}
    <div class="row pitch-actions">${actions.join('')}</div>
  </div>`, { keepScroll: !!p.drawn });
  p.drawn = true;
  bindPitch();
  if (slamStamp) {
    p.stampSlammed = true;
    playStampThwack();
  }
  if (enc.status && enc.status !== 'open') {
    requestAnimationFrame(() => $('pitchOut')?.scrollIntoView({ block: 'nearest' }));
  }
}
function bindPitch() {
  const p = S.pitch; if (!p) return;
  $('modalBody').onclick = async e => {
    const line = e.target.closest('[data-line]');
    if (line && !line.disabled) {
      p.lineId = line.dataset.line;
      const choice = talkChoices(p).find(c => c.id === p.lineId);
      p.approach = choice?.approach || p.approach;
      return doPitchRoll(p.encounter?.status === 'near');
    }
    const rec = e.target.closest('[data-rec]');
    if (rec) { p.recruiterId = rec.dataset.rec; p.picking = false; drawPitch(); return; }
    if (e.target.id === 'swapRec') { p.picking = !p.picking; drawPitch(); return; }
    if (e.target.id === 'leaveBtn') return doPitchLeave();
    if (e.target.id === 'okBtn') { closeModal(); S.pitch = null; return; }
    if (e.target.id === 'seeJoined' && p.member) return memberDetail(p.member.id);
  };
}
async function playDice(dice) {
  const stage = $('diceStage');
  if (!stage) return;
  const reduce = matchMedia('(prefers-reduced-motion:reduce)').matches;
  stage.hidden = false;
  if (reduce) { stage.innerHTML = `${dieHTML(dice[0])}${dieHTML(dice[1])}`; return; }
  const started = Date.now();
  while (Date.now() - started < 780) {
    stage.innerHTML = `${dieHTML(1 + Math.floor(Math.random() * 6), true)}${dieHTML(1 + Math.floor(Math.random() * 6), true)}<span class="mute">The dice are rolling…</span>`;
    await new Promise(r => setTimeout(r, 70));
  }
  stage.innerHTML = `${dieHTML(dice[0])}${dieHTML(dice[1])}<span class="mute">Settled.</span>`;
  await new Promise(r => setTimeout(r, 280));
}
async function doPitchRoll(reroll) {
  const p = S.pitch; if (!p || p.rolling) return;
  p.rolling = true; drawPitch();
  const opts = { approach: p.approach, recruiterId: p.recruiterId || 'leader', lineId: p.lineId };
  const r = reroll ? await G.rerollEncounter(S.db, S.uid, p.anchor, S.pos, now(), opts) : await G.rollEncounter(S.db, S.uid, p.anchor, S.pos, now(), opts);
  if (!r.ok) { p.rolling = false; toast(r.msg); drawPitch(); return; }
  p.rolling = false;
  p.encounter = r.encounter;
  p.result = r.encounter?.last || r.roll;
  p.member = r.member || null;
  if (r.success) toast(`${r.member.name} is among the followers.`);
  else if (r.nearMiss) toast('They waver. One more word, or let them go.');
  else toast('They slipped off into the drizzle.');
  S.cult = await G.getCult(S.db, S.uid);
  drawPitch();
  maybeShowHeatInspection();
}
async function doPitchLeave() {
  const p = S.pitch; if (!p) return;
  const r = await G.walkAwayEncounter(S.db, S.uid, p.anchor, S.pos, now());
  if (!r.ok) { toast(r.msg); return; }
  toast('They keep the evening. This spot stays quiet for a few hours.');
  closeModal(); S.pitch = null;
}
function reveal(m, repeat) {
  const t = tier(m.rarity);
  const odd = m.origin?.happening?.text ? `<p class="small">${esc(E.happeningText({ text: m.origin.happening.text }, m.origin.portal || 'that spot'))}</p>` : '';
  if (!repeat) playStampThwack();
  modal(`<div style="text-align:center;perspective:900px"><p class="mute">${repeat ? 'Already among your followers. Here is their card.' : 'They were waiting at this spot.'}</p>
  <div class="reveal recruited-plate${!repeat ? ' is-stamp-slam' : ''}" style="max-width:280px;margin:8px auto 0">${portraitHTML(m, { living: true })}${repeat ? '' : recruitedStampHTML({ slam: true })}</div>
  <h2 style="margin-top:14px">${esc(m.name)}</h2><div class="row" style="justify-content:center">${tierIconSVG(t, 18)} ${t.name} ${esc(m.role)}</div>
  <p style="font-style:italic;font-family:'IM Fell English',serif;font-size:19px">“${esc(m.quote)}”</p>
  ${odd}<p class="small">${esc(m.backstory)}</p>
  <div class="row" style="justify-content:center"><button class="primary" id="seeCard">See their card</button><button id="okBtn">Carry on</button></div></div>`);
  $('okBtn').onclick = closeModal; $('seeCard').onclick = () => memberDetail(m.id);
}
$('search').addEventListener('change', e => {
  const name = e.target.value.trim().toLowerCase();
  const s = S.geo.settlements.find(x => x.name.toLowerCase() === name);
  if (!s) { toast('Nobody round here calls it that.'); return; }
  if (S.cult && !settlementRevealed(cultFog(), s) && !(S.pos && Math.hypot(S.pos.E - s.E, S.pos.N - s.N) < 700)) {
    toast('The fog still sits on that name. Walk or scout first.');
    e.target.blur();
    return;
  }
  startTravel({ E: s.E, N: s.N, name: s.name, radius: 180 }, () => map.centerOn(s.E, s.N, 0.09));
  e.target.blur();
});
$('fitBtn').onclick = () => map.fit();
$('zoomInBtn').onclick = () => map.zoomBy(1.45);
$('zoomOutBtn').onclick = () => map.zoomBy(1 / 1.45);
$('locBtn').onclick = () => { ensurePartyPos(); if (S.pos && map) map.centerOn(S.pos.E, S.pos.N, Math.max(map.view?.s || START_ZOOM, START_ZOOM)); };
function nearby() {
  ensurePartyPos();
  const ref = S.pos || map.toWorld(map.w / 2, map.h2 / 2);
  const list = [
    ...playableAnchors().filter(a => !a.fogged).map(a => ({ a, d: E.dist(ref, a), garage: false })),
    ...playableGarages().filter(g => !g.fogged).map(g => ({ a: g, d: E.dist(ref, g), garage: true })),
  ].sort((x, y) => x.d - y.d).slice(0, 25);
  const odd = new Set(currentHappenings().map(h => h.anchorId));
  const where = S.pos ? 'where the party is stood on the map' : 'the middle of the map';
  sheet(`<h3>What's near</h3><p class="tiny mute">Measured from ${where}.</p><div class="list">${list.map(({ a, d, garage }) => { if (garage) return `<button class="hit" data-garage="${esc(a.id)}"><span class="pill">garage</span><span class="grow"><b>${esc(a.name)}</b><br><span class="tiny mute">${esc(a.town)} · town garage</span></span><span class="tiny">${d < 1000 ? Math.round(d) + ' m' : (d / 1000).toFixed(1) + ' km'}</span></button>`; const hold = holdOf(a.id); return `<button class="hit" data-anchor="${esc(a.id)}">${a.st.ready ? tierIconSVG(a.st.tier, 20) : '<span class="pill">quiet</span>'}<span class="grow"><b>${esc(a.name)}</b>${odd.has(a.id) ? ' <span class="pill">odd</span>' : ''}${hold ? ` <span class="pill">${hold.mine ? 'yours' : esc(hold.name)}</span>` : ''}<br><span class="tiny mute">${esc(spotLine(a))} · ${a.st.ready ? a.st.tier.name : 'back in ' + fmtDur(a.st.cooldownLeft)}</span></span><span class="tiny">${d < 1000 ? Math.round(d) + ' m' : (d / 1000).toFixed(1) + ' km'}</span></button>`; }).join('') || '<p>Nothing to stand on.</p>'}</div>`);
  $('sheetBody').onclick = e => { const g = e.target.closest('[data-garage]'); if (g) { const garage = playableGarages().find(x => x.id === g.dataset.garage); if (!garage) return; map.centerOn(garage.E, garage.N, Math.max(map.view.s, 0.1)); goToGarage(garage); return; } const b = e.target.closest('[data-anchor]'); if (!b) return; const a = playableAnchors().find(x => x.id === b.dataset.anchor); map.centerOn(a.E, a.N, Math.max(map.view.s, 0.1)); goToAnchor(a); };
}
$('nearbyBtn').onclick = nearby;
function scoutFogSheet() {
  if (!S.cult) { toast('Create your cult first.'); return; }
  ensurePartyPos();
  const day = today();
  const words = wordsNow();
  const hours = travelNow();
  const plan = scoutPlan(S.cult, living(), day, { approachesLeft: words.left, hoursLeft: hours.left });
  const staffed = plan.staffed;
  sheet(`<div class="scout-fog-sheet">
    <h3>Scout the fog</h3>
    <p>${esc(plan.line || plan.msg || 'The mist sits on the rest of the sheet.')}</p>
    <p class="tiny mute">${staffed ? 'Parish Survey can clear one patch a day without spending a Word.' : 'Staff Parish Survey and they will walk the fog line once a day.'} Walking to a clear spot also pushes the mist back.</p>
    <div class="row" style="margin-top:10px">
      <button type="button" class="primary scout-fog-card" id="scoutFogGo" ${plan.ok ? '' : 'disabled'}>Scout the fog</button>
      <button type="button" id="scoutFogClose">Leave it</button>
    </div>
  </div>`);
  $('scoutFogClose') && ($('scoutFogClose').onclick = closeSheet);
  $('scoutFogGo') && ($('scoutFogGo').onclick = async () => {
    $('scoutFogGo').disabled = true;
    const r = await G.scoutFogPatch(S.db, S.uid, now(), allAnchors(), S.pos);
    if (!r.ok) { toast(r.msg); scoutFogSheet(); return; }
    S.cult = { ...S.cult, ...r.fog, approachesDay: r.approachesDay ?? S.cult.approachesDay, approachesSpent: r.approachesSpent ?? S.cult.approachesSpent, travelHoursDay: r.travelHoursDay ?? S.cult.travelHoursDay, travelHoursUsed: r.travelHoursUsed ?? S.cult.travelHoursUsed, fogScoutDay: r.fog?.fogScoutDay ?? S.cult.fogScoutDay };
    refreshSettlementList();
    closeSheet();
    map && (map.dirty = true);
    renderPaceSticker();
    toast(r.free ? 'Parish Survey marked a new patch. The fog has drawn back.' : 'You scouted the fog. A new patch of the sheet is clear.');
    if (r.target && map) map.centerOn(r.target.E, r.target.N, Math.max(map.view?.s || START_ZOOM, START_ZOOM));
  });
}
$('scoutFogBtn')?.addEventListener('click', scoutFogSheet);
function myHeldSpots() {
  return heldMineAnchors().map(a => {
    const ref = S.pos || sett(S.cult?.hq);
    return { a, d: ref ? E.dist(ref, a) : 0 };
  }).sort((x, y) => x.d - y.d);
}
function homeHallSpot() {
  const hq = sett(S.cult?.hq);
  if (!hq) return null;
  const local = playableAnchors().filter(a => a.settlement === hq.id);
  local.sort((a, b) => E.dist(hq, a) - E.dist(hq, b));
  return local[0] || { id: hq.id, name: hq.name, E: hq.E, N: hq.N, town: hq.name, settlement: hq.id, homeHall: true };
}
function openMySpots() {
  if (!S.cult) { toast('Create your cult first.'); return; }
  go('map');
  const holds = myHeldSpots();
  if (holds.length) {
    sheet(`<h3>Your spots</h3><p class="tiny mute">Tap a spot to jump there on the map.</p><div class="list">${holds.map(({ a, d }) => `<button class="hit" data-mine-spot="${esc(a.id)}"><span class="grow"><b>${esc(a.name)}</b><br><span class="tiny mute">${esc(spotLine(a))}</span></span><span class="tiny">${d < 1000 ? Math.round(d) + ' m' : (d / 1000).toFixed(1) + ' km'}</span></button>`).join('')}</div>`);
    $('sheetBody').onclick = e => {
      const b = e.target.closest('[data-mine-spot]'); if (!b) return;
      const a = playableAnchors().find(x => x.id === b.dataset.mineSpot) || allAnchors().find(x => x.id === b.dataset.mineSpot);
      if (!a) return;
      map.centerOn(a.E, a.N, Math.max(map.view.s, 0.12));
      goToAnchor(a);
    };
    return;
  }
  const home = homeHallSpot();
  if (home) {
    sheet(`<h3>Your spots</h3><p class="banner">You occupy no spots yet.</p><p class="tiny mute">The hall is still the place to start from.</p><div class="list"><button class="hit" data-home-hall="1"><span class="grow"><b>Home hall</b><br><span class="tiny mute">${esc(home.name || settName(S.cult.hq))} · ${esc(settName(S.cult.hq))}</span></span><span class="tiny">Jump</span></button></div>`);
    $('sheetBody').onclick = e => {
      if (!e.target.closest('[data-home-hall]')) return;
      closeSheet();
      map.centerOn(home.E, home.N, Math.max(map.view?.s || 0.1, 0.1));
      if (!home.homeHall) {
        const live = playableAnchors().find(x => x.id === home.id);
        if (live) goToAnchor(live);
      }
    };
    return;
  }
  sheet(`<h3>Your spots</h3><p class="banner">You occupy no spots yet.</p>`);
}
function goToHq(h) {
  startTravel({ E: h.E, N: h.N, name: settName(h.id), radius: 180 }, () => hqSheet(h));
}
function hqSheet(h) {
  const cs = h.ids.map(id => S.cults[id]).filter(Boolean);
  sheet(`<h3>${esc(settName(h.id))}</h3><p class="tiny mute">A cult names a town, never a street. That's as close as anyone else gets.</p><div class="list">${cs.map(c => `<div class="row"><span>${cultEmblem(c, 30)}</span><span class="grow"><b>${esc(c.name)}</b>${c.ai ? ' <span class="pill">rival</span>' : ''}<br><span class="tiny mute">${c.ai ? esc(c.leader?.name || '') + ' · ' : ''}Rank ${E.rankOf(c.xp)} · spots ${c.anchorsHeld ?? '—'} · followers ${c.uid === S.uid ? living().length : (c.roll ?? '—')}</span></span>${c.uid === S.uid ? '<span class="pill">You</span>' : c.ai ? `<button data-scout="${esc(c.uid)}">Scout</button>` : `<button data-profile="${esc(c.uid)}">Have a look</button>`}</div>`).join('')}</div>`);
  $('sheetBody').onclick = e => { const s = e.target.closest('[data-scout]'); const b = e.target.closest('[data-profile]'); if (s) openScout(s.dataset.scout); else if (b) rivalProfile(b.dataset.profile); };
}

// ---------- cards ----------
function cardHTML(m, o = {}) {
  const t = tier(m.rarity), life = E.lifeState(m, today());
  const rankName = t.name;
  return `<button class="card${o.sel ? ' sel' : ''}${m.spirit ? ' spirit-card' : ''}" data-mid="${esc(m.id)}" aria-label="${esc(m.name)}, ${m.spirit ? 'Spirit ' : ''}${rankName} ${esc(m.role)}, total stats ${E.power(m)}" ${o.disabled ? 'disabled' : ''}>
  <span class="art">${portraitHTML(m)}</span>
  <span class="rk"><span class="pill${m.spirit ? ' spirit-pill' : ''}" style="background:#000a">${m.spirit ? `Spirit · ${tierIconSVG(t, 14)}${t.name}` : `${tierIconSVG(t, 14)}${t.name}`}</span></span>
  ${m.lock ? '<span class="lockb pill" style="background:#000a">Promised</span>' : isAwayOnJob(m) ? '<span class="lockb pill" style="background:#000a">Away</span>' : S.favs.has(m.id) ? '<span class="lockb pill" style="background:#000a">★</span>' : ''}
  <span class="meta"><span class="nm">${esc(m.name)}</span><br><span class="tiny mute">${esc(m.role)} · ${esc(careerTitle(m))} · ${life.dead ? 'Deceased' : m.status === 'retired' ? 'Retired' : isAwayOnJob(m) ? jobAwayLine(m, S.cult, today()) : life.label}${m.protected ? ' · Kept' : ''}</span>
  <span class="perkline tiny">${perkLine(m)}</span>
  <span class="stats">${statLine(m)}</span>
  <span class="siege-bonus tiny">${esc(siegeBonusLine(m))}</span></span></button>`;
}
function sortMembers(list, how) {
  const f = { power: (a, b) => E.power(b) - E.power(a), rarity: (a, b) => E.rarityIndex(b.rarity) - E.rarityIndex(a.rarity) || E.power(b) - E.power(a), role: (a, b) => a.role.localeCompare(b.role), name: (a, b) => a.name.localeCompare(b.name), life: (a, b) => E.lifeState(a, today()).left - E.lifeState(b, today()).left, newest: (a, b) => (b.acquiredAt || 0) - (a.acquiredAt || 0) }[how];
  return list.slice().sort((a, b) => (S.favs.has(b.id) - S.favs.has(a.id)) || f(a, b));
}
function capacityMeter(cult, members) {
  const occ = occupancy(cult || {}, members || []);
  const pct = Math.min(100, Math.round((occ.count / Math.max(1, occ.living)) * 100));
  return `<div class="cap-meter" role="meter" aria-valuemin="0" aria-valuemax="${occ.living}" aria-valuenow="${occ.count}" aria-label="Hall capacity ${occ.label}">
    <div class="row"><b>Hall capacity</b><span class="grow"></span><b>${esc(occ.label)}</b></div>
    <div class="bar"><i style="width:${pct}%;background:${occ.full ? 'var(--wine)' : 'var(--brass)'}"></i></div>
    <p class="tiny mute" style="margin:6px 0 0">Capacity follows the best owned base, from 6 on the pavement up to 85 at the manor. Every living follower counts, including reserve, recovering, and those locked for a contest. The leader is separate. The back room and Reserve quarters add spaces on top.${occ.full ? ' The hall is full. Retire someone, buy a bigger base, or build those rooms before taking anyone else in.' : ''}</p>
  </div>`;
}
function renderCards() {
  if (!S.cult) { $('cardsBody').innerHTML = ''; return; }
  const cap = E.capacity(S.cult), L = living();
  const counts = { active: L.filter(m => m.slot === 'active').length, reserve: L.filter(m => m.slot === 'reserve').length, retired: S.members.filter(m => m.status === 'retired').length, fallen: S.members.filter(m => m.status === 'deceased').length };
  const fl = { active: m => m.status !== 'deceased' && m.status !== 'retired' && m.slot === 'active', reserve: m => m.status !== 'deceased' && m.status !== 'retired' && m.slot === 'reserve', retired: m => m.status === 'retired', fallen: m => m.status === 'deceased', all: () => true }[S.cardFilter] || (() => true);
  const list = sortMembers(S.members.filter(fl), S.cardSort);
  $('cardsBody').innerHTML = `${sceneBanner('graveyard')}<h1>Followers</h1>
  ${capacityMeter(S.cult, L)}
  <div class="tabs2" role="group" aria-label="Filter">${[['active', `Active ${counts.active}/${cap.active}`], ['reserve', `Reserve ${counts.reserve}/${cap.reserve}`], ['retired', `Retired ${counts.retired}`], ['fallen', `Deceased ${counts.fallen}`], ['all', 'All']].map(([k, l]) => `<button data-cf="${k}" aria-pressed="${S.cardFilter === k}">${l}</button>`).join('')}
  <select id="cardSort" aria-label="Sort" style="width:auto">${[['power', 'total stats'], ['rarity', 'rarity'], ['role', 'job'], ['name', 'name'], ['life', 'years left'], ['newest', 'newest']].map(([k, l]) => `<option value="${k}" ${S.cardSort === k ? 'selected' : ''}>Sort: ${l}</option>`).join('')}</select></div>
  <div class="grid2">${list.map(m => cardHTML(m)).join('') || `<p class="mute">${L.length ? 'Nobody in this group of followers. Either the cult is new, or they have left.' : 'The hall is empty of followers. The leader can walk out and recruit alone.'}</p>`}</div>`;
  bindSceneFades($('cardsBody'));
}
$('cardsBody').addEventListener('click', e => { const f = e.target.closest('[data-cf]'); if (f) { S.cardFilter = f.dataset.cf; renderCards(); return; } const c = e.target.closest('[data-mid]'); if (c) memberDetail(c.dataset.mid); });
$('cardsBody').addEventListener('change', e => { if (e.target.id === 'cardSort') { S.cardSort = e.target.value; renderCards(); } });
function careerXpHowLine() {
  const c = CONFIG.career || {};
  return `Career XP is earned by first assigning a department (+${c.assignXp || 4}), training this follower (+${c.trainXp || 10}, plus any faith bonus), a successful pavement pitch they make (+${c.recruitXp || 8}), and, if they serve in Ministry / Clergy, each rite the hall holds (+${c.ritualXp || 4}).`;
}
function departmentWorkLine(d) {
  if (!d) return '';
  const daily = departmentOutputLine(d.id);
  if (d.id === 'priesthood') return `${daily} Ministry followers earn career XP when the hall holds a rite. A Priest opens the First Convocation.`;
  return daily || d.purpose;
}
function promotionNeedLines(m, dept) {
  const rank = careerRankIndex(m);
  const xpNeed = (CONFIG.career?.xp || [0, 20, 60, 120, 220])[rank + 1];
  const stats = E.memberStats(m);
  const primary = dept.stats[0];
  const needStat = rank >= 1 ? 3 : 2;
  const cost = CONFIG.career?.promoteCost || 2;
  const haveXp = careerXpOf(m);
  const haveStat = stats[primary] || 0;
  const haveRes = S.cult?.attrs?.resources || 0;
  const lines = [
    `Career XP ${haveXp} of ${xpNeed}${haveXp >= xpNeed ? ' — met' : ` — still needs ${xpNeed - haveXp}`}`,
    `${STAT_LABELS[primary] || primary} ${haveStat} of ${needStat}${haveStat >= needStat ? ' — met' : ` — still needs ${needStat - haveStat}`}`,
    `Cash ${formatCash(haveRes)} of ${formatCash(cost)}${haveRes >= cost ? ' — met' : ` — still needs ${formatCash(cost - haveRes)}`}`,
  ];
  if (dept.id === 'priesthood' && rank + 1 === (CONFIG.career?.priestRank ?? 2)) {
    const ease = heldLandmarkEffects(heldMineAnchors()).priestEase;
    const devNeed = ease ? Math.max(2, (CONFIG.career?.priestDevotion || 3) - 1) : (CONFIG.career?.priestDevotion || 3);
    const occNeed = CONFIG.career?.priestOccult || 2;
    const haveDev = stats.devotion || 0, haveOcc = stats.occult || 0;
    lines.push(`Priest wants Devotion ${devNeed}${haveDev >= devNeed ? ' — met' : ` — ${m.name} has ${haveDev}`}${ease ? ' (easier while the hall holds Halifax Minster)' : ''}`);
    lines.push(`Priest wants Occult ${occNeed}${haveOcc >= occNeed ? ' — met' : ` — ${m.name} has ${haveOcc}`}`);
  }
  if (m.lock) lines.push('They are locked for a contest, so they cannot be promoted yet.');
  return lines;
}
function careerPanelHTML(m) {
  const L = living();
  const dept = DEPARTMENTS.find(d => d.id === m.departmentId) || null;
  const rec = DEPARTMENTS.find(d => d.id === recommendDepartment(m));
  const rank = careerRankIndex(m);
  const title = careerTitle(m);
  const land = heldLandmarkEffects(heldMineAnchors());
  const q = qualifyPromotion(m, { ...(S.cult || {}), landmarkPriestEase: land.priestEase }, L);
  const nextTitle = dept && rank < 4 ? dept.ranks[rank + 1] : null;
  const cost = CONFIG.career?.promoteCost || 2;
  const promoteLabel = q.ok ? `Promote to ${q.title} (${formatCash(q.cost)})` : nextTitle ? `Promote to ${nextTitle}` : 'Promote';
  return `<div class="box career-box" style="margin-top:12px"><b>Career</b>
    <p class="small" style="margin:6px 0 0"><b>Choose a department.</b> This is a career choice: it sets their rank titles, which stats promotions lean on, and the work they do for the hall.</p>
    <p class="small" style="margin:6px 0 0">Currently: <b>${dept ? esc(dept.name) : 'Not yet assigned'}</b>${dept ? ` · ${esc(title)}` : ' · New Face'} · career XP ${careerXpOf(m)}${m.officeId ? ' · office held' : ''}</p>
    ${dept ? `<p class="small" style="margin:4px 0 0">${esc(departmentWorkLine(dept))}</p>` : '<p class="small" style="margin:4px 0 0">They have no department yet, so they cannot be promoted. The first assignment also grants career XP.</p>'}
    <p class="tiny mute" style="margin:6px 0 0">Suggested for their job: ${esc(rec?.name || '')}. Moving later keeps career XP and the rank number; the rank title follows the new department.</p>
    <div class="career-depts">${DEPARTMENTS.map(d => {
      const open = departmentUnlocked(d, L.length);
      const active = m.departmentId === d.id;
      const lock = open ? '' : `Locked — needs ${d.unlockFollowers} living followers. The hall has ${L.length}.`;
      return `<button type="button" class="career-dept${active ? ' is-active' : ''}" data-assign="${d.id}" ${open ? '' : 'disabled'} aria-pressed="${active}" title="${esc(lock || departmentWorkLine(d))}"><b>${active ? '✓ ' : ''}${esc(d.name)}${active ? ' · Active' : ''}${open ? '' : ' · Locked'}</b><span class="tiny">${esc(departmentWorkLine(d))}</span>${lock ? `<span class="tiny career-lock">${esc(lock)}</span>` : ''}</button>`;
    }).join('')}</div></div>
    <div class="box promo-box" style="margin-top:12px"><b>Promotion</b>
    <p class="small" style="margin:6px 0 0">Current rank: <b>${esc(title)}</b>. ${nextTitle ? `Next rank: <b>${esc(nextTitle)}</b>.` : dept ? '<b>Top rank reached.</b>' : 'Assign a department before they can rise.'}</p>
    ${dept && nextTitle ? `<p class="small" style="margin:6px 0 0">To promote to ${esc(nextTitle)} they need:</p><ul class="small career-need">${promotionNeedLines(m, dept).map(line => `<li>${esc(line)}</li>`).join('')}</ul>` : ''}
    <p class="tiny mute" style="margin:6px 0 0">${esc(careerXpHowLine())} Promotion keeps their plate, rarity and stats, and spends ${formatCash(cost)}.</p>
    ${q.ok ? `<p class="small" style="margin:8px 0 0">They meet the requirements. Promote them to ${esc(q.title)} for ${formatCash(q.cost)}.</p>` : `<p class="small" style="margin:8px 0 0">${esc(q.msg)}</p>`}
    <div class="row" style="margin-top:8px"><button class="primary" id="promoteBtn" ${q.ok ? '' : 'disabled'}>${esc(promoteLabel)}</button></div></div>
    <div class="box retire-box" style="margin-top:12px"><b>Retire this follower</b>
    <p class="small" style="margin:6px 0 0">Retirement is separate from promotion. They leave the living followers, free a place in the hall, and stay in the chronicle. This cannot be undone.</p>
    <div class="row" style="margin-top:8px"><button id="retireBtn" class="wine">Retire this follower</button></div></div>`;
}
async function memberDetail(id, { keepScroll = false } = {}) {
  let m = S.members.find(x => x.id === id);
  if (!m) { const s = await S.db.doc('members/' + id).get(); if (!s.exists) return toast('No plate by that name.'); m = s.data(); }
  const t = tier(m.rarity), life = E.lifeState(m, today()), mine = m.owner === S.uid;
  const years = m.ageYears + Math.floor((today() - (m.bornDay || 0)) / 365);
  const cap = E.capacity(S.cult || {}); const L = living();
  const canActive = mine && m.slot !== 'active' && L.filter(x => x.slot === 'active').length < cap.active && !life.dead;
  const canReserve = mine && m.slot !== 'reserve' && L.filter(x => x.slot === 'reserve').length < cap.reserve && !life.dead;
  const perks = (m.perks || []).map(p => `<p class="small ${p.kind === 'liability' ? 'liability' : ''}" style="margin:4px 0"><b>${p.kind === 'liability' ? 'Liability' : 'Perk'} · ${esc(p.name)}.</b> ${esc(p.text)}</p>`).join('') || `<p class="small"><b>Note:</b> ${esc(m.ability || 'No perk or note recorded.')}</p>`;
  const parishTrick = parishTrickFor(m, S.members.filter(x => x.owner === m.owner));
  const trickBlock = parishTrick
    ? `<div class="box" style="margin-top:10px"><b>Parish Trick · ${esc(parishTrick.name)}</b><p class="small" style="margin:6px 0 0">${esc(parishTrick.reason)}</p></div>`
    : `<div class="box" style="margin-top:10px"><b>Parish Trick</b><p class="small" style="margin:6px 0 0">This plate carries no Parish Trick.</p></div>`;
  modal(`<div class="row" style="align-items:flex-start;gap:16px"><div style="flex:1 1 220px;max-width:280px">${portraitHTML(m, { living: true })}</div>
  <div style="flex:2 1 280px"><h2 style="margin:0">${esc(m.name)}</h2>
  ${mine && m.status !== 'deceased' ? `<div class="rename-row"><label for="renameIn">Name in the hall</label><div class="row"><input id="renameIn" maxlength="40" value="${esc(m.name)}" autocomplete="nickname"><button type="button" id="renameGo">Keep this name</button></div><p class="tiny mute">A new name is kept in the save, and used wherever this follower is mentioned.</p></div>` : ''}
  <div class="row small">${m.spirit ? `<span class="pill spirit-pill">Spirit</span> ${tierIconSVG(t, 18)} ${t.name}` : `${tierIconSVG(t, 18)} ${t.name}`} ${esc(m.role)} · Total stats ${E.power(m)} <span class="tiny mute">(cap ${E.statCapFor(m.rarity)} a stat)</span></div>
  ${m.spirit ? `<p class="small spirit-note">A very special cult member, found with the Ouija board. ${esc(SPIRIT_CAP_NOTE)}</p>` : ''}
  ${statBars(m)}
  <div class="box siege-bonus-box" style="margin-top:10px"><b>Siege card bonus</b><p class="small" style="margin:6px 0 0">${esc(siegeBonusLine(m))}</p></div>
  ${perks}
  ${trickBlock}
  <p class="small"><b>Stands out at:</b> ${esc(bestName(m))} · <b>Goes quiet at:</b> ${esc(worstName(m))}<br><b>Manner:</b> ${esc((m.personality || []).join(', '))}<br><b>Quirk:</b> ${esc(m.quirk)}</p>
  <p style="font-style:italic;font-family:'IM Fell English',serif;font-size:18px">“${esc(m.quote)}”</p><p class="small">${esc(m.backstory)}</p></div></div>
  <div class="box" style="margin-top:12px"><div class="row small"><span class="pill">${life.dead ? 'Deceased' : life.label}</span><span>Age ${years} · ${life.dead ? m.lifespan + ' days as a follower' : life.left + ' of ' + m.lifespan + ' days left'}</span><span>Sworn ${m.allegiance ?? 7}/10${(m.allegiance ?? 7) < 6 ? ' (still settling)' : ''}</span>${m.status === 'recovering' ? '<span class="pill">Held overnight</span>' : ''}${isAwayOnJob(m) ? `<span class="pill">${esc(jobAwayLine(m, S.cult, today()))}</span>` : ''}<span>XP ${m.xp || 0}</span><span>${m.slot === 'active' ? 'Active followers' : m.slot === 'reserve' ? 'Reserve' : m.slot === 'pending' ? 'Overflow' : esc(m.slot)}</span>${m.protected ? '<span class="pill">Founding follower, cannot be taken</span>' : ''}${m.lock ? '<span class="pill">Locked for a contest</span>' : ''}</div>
  <p class="tiny mute" style="margin:8px 0 0">Their years were fixed when they joined and run one game-day to the real day. Changing cults does not reset their age.</p></div>
  <h3 style="margin-top:14px">Where they came from</h3><p class="small">${esc(m.origin?.kind || 'nobody wrote it down')}${m.origin?.portal ? `, at ${esc(m.origin.portal)}, ${esc(settName(m.origin.settlement))} (the ${m.origin.cycle + 1}${['st', 'nd', 'rd'][m.origin.cycle] || 'th'} time that spot woke)` : ''}. First recruited by ${esc(cultName(m.originalOwner))}.</p>
  <div class="list small">${(m.history || []).map(h => `<div>${new Date(h.at).toLocaleDateString('en-GB')} · ${esc(h.how)} → ${esc(cultName(h.owner))}${h.from ? ` (from ${esc(cultName(h.from))})` : ''}</div>`).join('')}</div>
  ${mine && m.status !== 'retired' && !life.dead && !isAwayOnJob(m) ? careerPanelHTML(m) : isAwayOnJob(m) ? `<div class="box" style="margin-top:12px"><b>Out on odd work</b><p class="small" style="margin:6px 0 0">${esc(jobAwayLine(m, S.cult, today()))} They cannot speak, train, gather, or keep a department desk until they come back.</p></div>` : ''}
  ${mine ? `<div class="keep-close"><div class="row"><button id="favBtn">${S.favs.has(m.id) ? '★ Kept close — take the star off' : '★ Keep this one close'}</button>${canActive ? '<button id="toActive">Make active</button>' : ''}${canReserve ? '<button id="toReserve">Move to reserve</button>' : ''}</div>
    <p class="tiny"><b>Keep this one close: ${S.favs.has(m.id) ? 'ON' : 'OFF'}.</b> This pins them to the top of the Followers list and marks their plate with a star. It is saved on this device only.</p></div>` : ''}
  <p class="tiny mute">ID ${esc(m.id)} · ${esc(m.loreSource || 'followers')} · plate ${esc(m.portrait || 'unnumbered')}</p>`, { keepScroll });
  const mv = slot => async () => { await S.db.doc('members/' + m.id).update({ slot }); toast(`${m.name} moved to ${slot}.`); closeModal(); };
  if ($('favBtn')) $('favBtn').onclick = () => { S.favs.has(m.id) ? S.favs.delete(m.id) : S.favs.add(m.id); ls.set('favs', [...S.favs]); memberDetail(m.id, { keepScroll: true }); renderCards(); };
  if ($('renameGo')) $('renameGo').onclick = async () => {
    const r = await G.renameMember(S.db, S.uid, m.id, $('renameIn')?.value, now());
    toast(r.ok ? (r.unchanged ? 'The name stays as it was.' : `${r.member.name} is the name in the hall now.`) : r.msg);
    if (r.ok) { renderCards(); memberDetail(m.id, { keepScroll: true }); }
  };
  if ($('renameIn')) $('renameIn').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); $('renameGo')?.click(); } });
  if ($('toActive')) $('toActive').onclick = mv('active');
  if ($('toReserve')) $('toReserve').onclick = mv('reserve');
  $('modalBody').onclick = async e => {
    const as = e.target.closest('[data-assign]');
    if (as) { const r = await G.assignDepartment(S.db, S.uid, m.id, as.dataset.assign, now()); toast(r.ok ? `${m.name} assigned.` : r.msg); if (r.ok) memberDetail(m.id, { keepScroll: true }); }
  };
  if ($('promoteBtn')) $('promoteBtn').onclick = async () => {
    const r = await G.promoteMember(S.db, S.uid, m.id, now());
    toast(r.ok ? `${m.name} is now ${r.title}.` : r.msg);
    if (r.ok && r.hidden?.revealed) toast('Parish Survey marked the blank corners. The sheet has extra places now.');
    if (r.ok && r.convocation) openConvocation(m);
    else if (r.ok) memberDetail(m.id, { keepScroll: true });
  };
  if ($('retireBtn')) $('retireBtn').onclick = () => {
    modal(`<h2>Retire ${esc(m.name)}?</h2><p>They leave the living followers. Their plate, years and history stay in the chronicle. This cannot be undone, and they will not walk back in for free.</p><button class="wine" id="retireGo">Retire ${esc(m.name)}</button>`);
    $('retireGo').onclick = async () => { const r = await G.retireMember(S.db, S.uid, m.id, now()); toast(r.ok ? `${m.name} has been retired.` : r.msg); closeModal(); };
  };
}

// ---------- cult dashboard ----------
const ATTR_HELP = { faith: 'How well the cult holds together', mystery: 'Occult knowledge the cult has gathered', resources: 'Hard Cash in 1970s pounds, kept in the tin', recruitment: 'How likely a window notice is to recruit someone', chaos: 'How many people have noticed (lower is better)', doubt: 'How many of your own are unconvinced (lower is better)' };
const HALL_STAT_SHORT = { devotion: 'DEV', charm: 'CHM', menace: 'MEN', occult: 'OCC' };
function hallStatHTML(key, value) {
  return `<span class="hall-stat" data-stat="${esc(key)}">${statIconHTML(key, 26)}<span class="hall-stat-line"><b>${esc(HALL_STAT_SHORT[key] || key)}</b> <span class="hall-stat-n">${esc(value)}</span></span></span>`;
}
function hallCapHTML(cult, members) {
  const occ = occupancy(cult || {}, members || []);
  const pct = Math.min(100, Math.round((occ.count / Math.max(1, occ.living)) * 100));
  return `<div class="hall-cap" role="meter" aria-valuemin="0" aria-valuemax="${occ.living}" aria-valuenow="${occ.count}" aria-label="Hall capacity ${occ.label}">
    <div class="row"><b>Hall</b><span class="grow"></span><b>${esc(occ.label)}</b><button type="button" class="hall-cap-help" title="Capacity follows the best owned base. Every living follower counts." aria-label="How hall capacity works">?</button></div>
    <div class="bar"><i style="width:${pct}%;background:${occ.full ? 'var(--wine)' : 'var(--brass)'}"></i></div>
  </div>`;
}
function hallKitPlate({ src, name, badge, meta, featured = false, kind = '' }) {
  const photoMeta = meta || badge || '';
  return `<figure class="polaroid hall-kit${featured ? ' is-featured' : ''}${kind ? ` hall-kit-${kind}` : ''} photo-zoom" data-photo-src="${esc(src)}" data-photo-caption="${esc(name)}" data-photo-meta="${esc(photoMeta)}" role="button" tabindex="0" aria-label="Enlarge photograph: ${esc(name)}">
    <img src="${esc(src)}" alt="${esc(name)}" decoding="async" loading="eager">
    <figcaption class="plab">${esc(name)}</figcaption>
    ${badge ? `<span class="hall-kit-badge">${esc(badge)}</span>` : ''}
  </figure>`;
}
function hallEmptyPlate(yardTab, label) {
  return `<button type="button" class="hall-plate-empty" data-hall-yard="${esc(yardTab)}"><span class="hall-empty-frame">${esc(label)}</span></button>`;
}
function weaponHallTag(w) {
  return gearHallTag(w);
}
function hallShowcaseHTML(c) {
  const hq = activeProperty(c);
  const ownedBases = ownedPropertyIds(c).map(id => propertyById(id)).filter(Boolean);
  const otherBases = ownedBases.filter(p => p.id !== hq?.id);
  const motors = ownedVehicleIds(c).map(id => vehicleById(id)).filter(Boolean).sort((a, b) => (b.speed || 0) - (a.speed || 0));
  const ride = transportOf(c);
  const weapons = ownedWeaponIds(c).map(id => weaponById(id)).filter(Boolean);
  const carried = heaviestWeapon(c);
  const baseBlock = hq
    ? `<div class="hall-base-main">${hallKitPlate({ src: hq.photo, name: hq.name, badge: `cap ${hq.cap}`, featured: true, kind: 'base' })}
        <p class="hall-kit-meta"><b>${esc(hq.name)}</b> <span class="pill">cap ${hq.cap}</span> <span class="pill">${esc(hq.effect)}</span></p>
        ${otherBases.length ? `<div class="hall-thumb-strip" aria-label="Other owned bases">${otherBases.map(p => `<button type="button" class="hall-thumb" data-hall-hq="${esc(p.id)}" title="Meet at ${esc(p.name)}"><img src="${esc(p.photo)}" alt="${esc(p.name)}"><span>${esc(p.name)}</span></button>`).join('')}</div>` : ''}
      </div>`
    : hallEmptyPlate('bases', 'No base yet — Browse Bases');
  const motorBlock = motors.length
    ? `<div class="hall-kit-grid">${motors.map(v => hallKitPlate({ src: v.photo, name: v.badge || v.name, badge: v.id === ride.id ? `×${Number(v.speed).toFixed(2)} pace` : `${v.seats} rider${v.seats === 1 ? '' : 's'}`, featured: v.id === ride.id, kind: 'motor' })).join('')}</div>`
    : hallEmptyPlate('motors', 'Add motor');
  const gearBlock = weapons.length
    ? `<div class="hall-kit-grid">${weapons.map(w => `<div class="hall-kit-card">${hallKitPlate({ src: w.photo, name: w.name, meta: w.effect, featured: carried?.id === w.id, kind: 'gear' })}<p class="hall-kit-perk">${esc(weaponHallTag(w))}</p></div>`).join('')}</div>`
    : hallEmptyPlate('gear', 'No gear yet — The Yard');
  return `<section class="hall-showcase" aria-label="Hall kit">
    <div class="hall-kit-block"><h2>Your Base</h2>${baseBlock}</div>
    <div class="hall-kit-block"><h2>Your Motors</h2>${motorBlock}</div>
    <div class="hall-kit-block"><h2>Your Gear</h2>${gearBlock}</div>
  </section>`;
}
function deptFacesHTML(members) {
  const shown = members.slice(0, 4);
  return `<span class="dept-faces">${shown.map(m => portraitHTML(m, { zoom: false, eager: true })).join('')}${members.length > 4 ? `<span class="dept-more">+${members.length - 4}</span>` : ''}</span>`;
}
function departmentsHTML() {
  const L = living();
  return `<div class="dept-grid">${DEPARTMENTS.map(d => {
    const assigned = L.filter(m => m.departmentId === d.id);
    const awayHere = assigned.filter(m => isAwayOnJob(m)).length;
    const open = departmentUnlocked(d, L.length);
    const role = (d.purpose || '').split(',')[0];
    return `<button type="button" class="dept-card${open ? '' : ' is-locked'}" data-dept="${esc(d.id)}" ${open ? '' : 'disabled'} aria-label="${esc(d.name)}, ${open ? assigned.length + ' assigned' : 'locked'}">
      <span class="dept-card-top"><b>${esc(d.name)}</b><span class="pill">${open ? assigned.length + ' assigned' + (awayHere ? ` · ${awayHere} away` : '') : 'Locked'}</span></span>
      <span class="tiny mute">${esc(role)}</span>
      <span class="tiny dept-output">${esc(departmentOutputLine(d.id))}</span>
      ${d.id === 'survey' ? `<span class="tiny dept-hidden">${esc(surveyHiddenProgress(S.cult, L).line)}</span>` : ''}
      ${assigned.length ? deptFacesHTML(assigned) : `<span class="tiny mute">${open ? 'Tap to add followers' : `Opens at ${d.unlockFollowers} followers`}</span>`}
    </button>`;
  }).join('')}</div>`;
}
function deptStatValue(m, dept) {
  const stats = E.memberStats(m);
  const key = dept?.stats?.[0] || 'devotion';
  return stats[key] || 0;
}
function deptPickerRow(m, dept, { assigned = false } = {}) {
  const key = dept.stats[0];
  const stats = E.memberStats(m);
  const other = m.departmentId && m.departmentId !== dept.id ? departmentById(m.departmentId) : null;
  const action = isAwayOnJob(m)
    ? `<span class="pill">Away</span>`
    : assigned
    ? `<button type="button" class="wine" data-dept-remove="${esc(m.id)}">Remove</button>`
    : `<button type="button" class="primary" data-dept-add="${esc(m.id)}">${other ? 'Move here' : 'Add'}</button>`;
  return `<div class="dept-pick-row" data-pick-id="${esc(m.id)}">
    <span class="dept-pick-plate">${portraitHTML(m, { zoom: false, eager: true })}</span>
    <span class="dept-pick-copy"><b>${esc(m.name)}</b>
      <span class="row"><span class="pill">${esc(HALL_STAT_SHORT[key] || key)} ${stats[key] || 0}</span>${assigned ? '' : other ? `<span class="pill">${esc(other.name)}</span>` : '<span class="pill">Unassigned</span>'}</span>
    </span>
    ${action}
  </div>`;
}
function departmentPickerHTML(deptId) {
  const dept = departmentById(deptId);
  if (!dept) return '<p>That department is not in the book.</p>';
  const L = living();
  const here = L.filter(m => m.departmentId === dept.id);
  const rest = L.filter(m => m.departmentId !== dept.id && !isAwayOnJob(m)).sort((a, b) => {
    const au = a.departmentId ? 1 : 0, bu = b.departmentId ? 1 : 0;
    if (au !== bu) return au - bu;
    return deptStatValue(b, dept) - deptStatValue(a, dept) || a.name.localeCompare(b.name);
  });
  const emptyAdd = L.length ? 'Everyone living is already here.' : 'Nobody in the hall yet. Recruit on the map, then come back.';
  return `<div class="dept-picker" data-dept-picker="${esc(dept.id)}">
    <h2>${esc(dept.name)}</h2>
    <p class="small mute">${esc(dept.purpose)}</p>
    <p class="small dept-output"><b>Daily output.</b> ${esc(departmentOutputLine(dept.id))}</p>
    ${dept.id === 'survey' ? `<p class="small dept-hidden">${esc(surveyHiddenProgress(S.cult, L).line)}</p>` : ''}
    <h3>Assigned here</h3>
    <div class="dept-pick-list">${here.map(m => deptPickerRow(m, dept, { assigned: true })).join('') || '<p class="small mute">Nobody is on this desk yet.</p>'}</div>
    <h3>Add followers</h3>
    <div class="dept-pick-list">${rest.map(m => deptPickerRow(m, dept)).join('') || `<p class="small mute">${emptyAdd}</p>`}</div>
    <p class="row" style="margin-top:12px"><button type="button" class="primary" id="deptDone">Done</button></p>
  </div>`;
}
async function refreshHallMembers() {
  if (!S.db || !S.uid) return;
  S.members = await G.membersOf(S.db, S.uid);
}
function openDepartmentPicker(deptId, { keepScroll = false } = {}) {
  const dept = departmentById(deptId);
  if (!dept) return;
  if (!departmentUnlocked(dept, living().length)) { toast(`${dept.name} opens at ${dept.unlockFollowers} followers.`); return; }
  S.deptPicker = dept.id;
  modal(departmentPickerHTML(dept.id), { keepScroll, wide: true });
  $('modalBody').onclick = async e => {
    if (e.target.closest('#deptDone')) { S.deptPicker = null; closeModal(); renderCult(); return; }
    const add = e.target.closest('[data-dept-add]');
    if (add) {
      add.disabled = true;
      const r = await G.assignDepartment(S.db, S.uid, add.dataset.deptAdd, dept.id, now());
      toast(r.ok ? 'Assigned.' : r.msg);
      await refreshHallMembers();
      renderCult();
      if (r.ok) openDepartmentPicker(dept.id, { keepScroll: true });
      else add.disabled = false;
      return;
    }
    const rem = e.target.closest('[data-dept-remove]');
    if (rem) {
      rem.disabled = true;
      const r = await G.unassignDepartment(S.db, S.uid, rem.dataset.deptRemove, now());
      toast(r.ok ? 'Back to general duties.' : r.msg);
      await refreshHallMembers();
      renderCult();
      if (r.ok) openDepartmentPicker(dept.id, { keepScroll: true });
      else rem.disabled = false;
    }
  };
}
function dueLabel(days) {
  if (days <= 0) return 'due today';
  if (days === 1) return 'due in 1 day';
  return `due in ${days} days`;
}
function parishBooksHTML(c) {
  const words = wordsNow();
  const bill = upkeepNow();
  const income = incomeNow();
  const net = income.total - bill.total;
  const band = P.notorietyBand(shownNotoriety(c));
  const laid = c.layLowDay === today();
  const errandSpent = c.lastActionDay === today();
  const cash = c.attrs?.resources || 0;
  const quiet = shownNotoriety(c) <= 0;
  const incomeHint = income.total
    ? 'Treasury, held mill towns, and odd jobs due back this week.'
    : 'Nobody is bringing cash in yet. Staff the Workshop, hold a mill town, or send someone out on odd work.';
  return `<section class="parish-books" aria-label="Notoriety and upkeep">
    <div class="row" style="align-items:flex-end">
      <span class="heat-band${band.id === 'quiet' ? '' : ' hot'}">${esc(band.name)}</span>
      <span class="pace-words">${words.left} / ${words.budget} WORDS</span>
    </div>
    ${heatMeterHTML(c, esc)}
    ${inspectionDue(c, today()) ? '<p class="small"><button type="button" class="primary" id="openHeatInspect">Someone is at the door</button></p>' : ''}
    <h2 style="margin-top:14px">Weekly upkeep</h2>
    <p class="small mute">The shared week. ${esc(dueLabel(bill.daysUntil))}. Base rates, tea and biscuits, then fuel. Income is the week's take against that bill.</p>
    <div class="box upkeep-bill">
      <div class="row upkeep-head"><span class="grow">Income</span></div>
      <div class="row"><span class="grow">Treasury &amp; Workshop</span><b>${formatCash(income.treasuryWeek)}</b></div>
      <p class="tiny mute upkeep-note">${income.treasuryDaily ? `${formatCash(income.treasuryDaily)} a day while the Workshop is staffed.` : 'No hands in the Workshop today.'}</p>
      <div class="row"><span class="grow">Held mill towns</span><b>${formatCash(income.millWeek)}</b></div>
      <p class="tiny mute upkeep-note">${income.millDaily ? `${formatCash(income.millDaily)} a day from mill towns you still hold.` : 'No mill town is held yet.'}</p>
      <div class="row"><span class="grow">Odd jobs due this week</span><b>${formatCash(income.jobs)}</b></div>
      <p class="tiny mute upkeep-note">${esc(incomeHint)}</p>
      <div class="row"><span class="grow">The week's take</span><b>${formatCash(income.total)}</b></div>
      <div class="row upkeep-head"><span class="grow">Outgoings</span></div>
      <div class="row"><span class="grow">Base rates</span><b>${formatCash(bill.baseRates)}</b></div>
      <div class="row"><span class="grow">Tea &amp; biscuits</span><b>${formatCash(bill.tea)}</b></div>
      <div class="row"><span class="grow">Fuel</span><b>${formatCash(bill.fuel)}</b></div>
      <div class="row"><span class="grow">The bill</span><b>${formatCash(bill.total)}</b></div>
      <div class="row upkeep-net"><span class="grow">Left after the bill</span><b>${formatCash(net)}</b></div>
    </div>
    <h2 style="margin-top:16px">Keeping your head down</h2>
    <p class="small mute">${laid ? 'Heads are already down today.' : 'Lay low once a day: two approaches, or today\'s errand. Or a quiet cheque to the vicar.'}</p>
    <div class="actions">
      <button class="act" id="layLowWords" ${laid || quiet || words.left < 2 ? 'disabled' : ''}><b>Lay low</b><span class="small mute">−12 Notoriety · 2 approaches</span></button>
      <button class="act" id="layLowErrand" ${laid || quiet || errandSpent ? 'disabled' : ''}><b>Lay low</b><span class="small mute">−12 Notoriety · today's errand</span></button>
      <button class="act" id="roofFund" ${quiet || cash < P.ROOF_COST ? 'disabled' : ''}><b>Parish roof fund</b><span class="small mute">Quiet cheque to the vicar's roof appeal · ${formatCash(P.ROOF_COST)} · −15 Notoriety</span></button>
    </div>
  </section>`;
}
function oddJobsHTML(c) {
  const day = today();
  const L = living();
  const active = jobsOf(c);
  const cards = ODD_JOBS.map(job => {
    const row = active.find(j => j.jobId === job.id);
    const worker = row ? L.find(m => m.id === row.memberId) : null;
    const left = row ? jobDaysLeft(row, day) : 0;
    const leftLine = !row ? '' : left <= 0 ? 'Due back today.' : left === 1 ? '1 day left.' : `${left} days left.`;
    const need = job.need ? `${STAT_LABELS[job.stat] || job.stat} ${job.need}` : 'Any follower';
    const bonus = `Matching ${STAT_LABELS[job.stat] || job.stat} ${job.bonusAt}+ adds ${formatCash(job.bonus)}.`;
    return `<article class="job-card${row ? ' is-out' : ''}" data-job="${esc(job.id)}">
      ${jobPolaroidHTML(job)}
      <b>${esc(job.title)}</b>
      <p class="small">${esc(job.blurb)}</p>
      <p class="tiny mute">${job.days} day${job.days === 1 ? '' : 's'} · ${esc(need)} · ${formatCash(job.pay)}. ${esc(bonus)}</p>
      ${row
        ? `<p class="small job-away"><b>${esc(worker?.name || 'A follower')}</b> is out. ${esc(leftLine)} ${formatCash(row.pay)} on return.</p>`
        : `<button type="button" class="primary" data-job-send="${esc(job.id)}">Send someone</button>`}
    </article>`;
  }).join('');
  return `<section class="odd-jobs" aria-label="Weird jobs">
    <h2>Odd Jobs</h2>
    <p class="small mute">Odd work from the valley. Send one follower for a day or four. They are out until they come back with the cash, and they cannot speak, train, or keep a department desk while they are gone. The leader stays in the hall.</p>
    <div class="job-grid">${cards}</div>
  </section>`;
}
function openJobPicker(jobId) {
  const job = jobById(jobId);
  if (!job) return toast('That job is not on the board.');
  if (jobsOf(S.cult).some(j => j.jobId === job.id)) return toast('Somebody is already out on that job.');
  const day = today();
  const pool = living().filter(m => canTakeJob(m, job, day).ok);
  const blocked = living().filter(m => !canTakeJob(m, job, day).ok);
  modal(`<h2>${esc(job.title)}</h2>
    <p class="small">${esc(job.blurb)}</p>
    <p class="tiny mute">${job.days} day${job.days === 1 ? '' : 's'} away. Pay starts at ${formatCash(job.pay)}. A matching ${esc(STAT_LABELS[job.stat] || job.stat)} can add a little.</p>
    ${pool.length ? `<div class="list">${pool.map(m => `<button type="button" class="hit" data-job-member="${esc(m.id)}"><span class="grow"><b>${esc(m.name)}</b><br><span class="tiny mute">${esc(STAT_LABELS[job.stat] || job.stat)} ${E.memberStats(m)[job.stat] || 0} · ${formatCash(jobPayFor(job, m))}</span></span></button>`).join('')}</div>` : '<p class="banner">Nobody free can take this job. The leader stays to keep the hall.</p>'}
    ${blocked.length ? `<p class="tiny mute" style="margin-top:8px">${blocked.map(m => esc(canTakeJob(m, job, day).msg)).join(' ')}</p>` : ''}`);
  $('modalBody').onclick = async e => {
    const pick = e.target.closest('[data-job-member]');
    if (!pick) return;
    pick.disabled = true;
    const r = await G.assignOddJob(S.db, S.uid, pick.dataset.jobMember, job.id, now());
    toast(r.ok ? r.msg : r.msg);
    if (r.ok) {
      closeModal();
      await refreshHallMembers();
      S.cult = await G.getCult(S.db, S.uid);
      renderCult();
    } else pick.disabled = false;
  };
}
function turfSpotCardHTML(anchor, { held = false } = {}) {
  const photo = turfPhotoForSpot(anchor);
  const tier = landmarkLabel(anchor.landmarkTier || landmarkTier(anchor));
  const hold = holdOf(anchor.id);
  const holdLine = hold?.mine ? 'Yours' : hold ? hold.name : 'Unheld';
  return `<div class="town-chip turf-spot-card${held || hold?.mine ? ' is-held' : ''}" data-turf-spot="${esc(anchor.id)}" role="button" tabindex="0">
    ${turfPolaroidHTML(photo, { lazy: true, caption: photo?.landmark })}
    <b>${esc(anchor.name)}</b>
    <span class="tiny">${esc(tier)} · ${esc(anchor.town || '')} · ${esc(holdLine)}</span>
    ${photo?.caption ? `<span class="tiny mute turf-caption">${esc(photo.caption)}</span>` : ''}
  </div>`;
}
function townBoardHTML() {
  if (!S.cult) return '';
  const anchors = allAnchors();
  const turf = Object.entries(S.turf || {}).map(([anchorId, t]) => ({ anchorId, ...t }));
  const rows = TOWN_ZONES.map(z => townControl(z.id, { anchors, turf, uid: S.uid }));
  const held = rows.filter(r => r.heldTown);
  const heldSpots = heldMineAnchors();
  const landmarks = anchors.filter(a => {
    const tier = landmarkTier(a);
    return tier === 'stronghold' || tier === 'seat';
  });
  return `<section class="town-board" aria-label="Town turf">
    <h2>Turf &amp; Strongholds</h2>
    <p class="small mute">A town is held when you keep most of its spots and its Seat of Power. Mill towns bring Cash. Moorland towns bring Occult. Losing a spot can lose the town.</p>
    ${S.campaign || isCampaignSave(S.cult) ? `<div class="box campaign-papers-box" style="margin:8px 0"><b>Campaign papers</b>${campaignPapersHTML(S.cult, esc)}<p class="tiny mute">The last chapter is ${esc(campaignBoss().name)}. The Bradford boss cult is ${esc(LISTER_MILL_DIRECTORATE)}.</p></div>` : ''}
    <div class="town-grid">${rows.map(r => {
      const photo = turfPhotoForZone(r.id);
      return `<div class="town-chip${r.heldTown ? ' is-held' : ''}" data-town="${esc(r.id)}">${turfPolaroidHTML(photo, { lazy: true, caption: photo?.landmark })}<b>${esc(r.name)}${TOWN_ZONES.find(z => z.id === r.id)?.boss ? ' · BOSS' : ''}</b><span class="tiny">${esc(townStatusLine(r))}</span>${photo?.caption ? `<span class="tiny mute turf-caption">${esc(photo.caption)}</span>` : ''}</div>`;
    }).join('')}</div>
    ${held.length ? `<p class="tiny mute">${held.length} town${held.length === 1 ? '' : 's'} held.</p>` : ''}
    <h2 class="turf-subhead">Held spots</h2>
    ${heldSpots.length ? `<div class="town-grid turf-spot-grid">${heldSpots.map(a => turfSpotCardHTML(a, { held: true })).join('')}</div>` : '<p class="small mute">No spots held yet. Contest a ring on the map.</p>'}
    <h2 class="turf-subhead">Strongholds &amp; Seats of Power</h2>
    <p class="small mute">Town halls, lodges, manors, castles, and the seats that keep a town.</p>
    <div class="town-grid turf-spot-grid">${landmarks.map(a => turfSpotCardHTML(a)).join('')}</div>
    ${(S.cult.parishHints || []).length ? `<div class="box" style="margin-top:8px">${(S.cult.parishHints || []).map(h => `<p class="small">${esc(h.text || h.name || '')}</p>`).join('')}</div>` : ''}
  </section>`;
}
function gatherPicker() {
  const c = S.cult; if (!c) return;
  const seats = seatsFor(c);
  const cap = partyCap(c, Math.max(3, seats));
  const elig = living().filter(m => !m.lock && m.slot !== 'pending' && !isAwayOnJob(m));
  const sel = [];
  const draw = () => {
    modal(`<h2>Gathering trip</h2>
      <p class="small crew-limits">${esc(crewLine(c))}</p>
      <p class="small mute">Boot space limits the Cash and gear this trip brings home. Pick up to ${cap} for the seats. The leader can go alone if the hall is empty.</p>
      ${elig.length ? `<div class="grid2">${elig.slice(0, 12).map(m => cardHTML(m, { sel: sel.includes(m.id) })).join('')}</div>` : '<p class="banner">Nobody else is in. The leader will take the tin on their own.</p>'}
      <div class="box" style="margin-top:12px"><button class="primary" id="gatherGo">Send the trip</button> <span class="tiny mute">${sel.length} of ${cap} seats filled.</span></div>`);
    $('modalBody').onclick = async e => {
      const card = e.target.closest('[data-mid]');
      if (card) {
        const i = sel.indexOf(card.dataset.mid);
        if (i >= 0) sel.splice(i, 1);
        else if (sel.length < cap) sel.push(card.dataset.mid);
        else toast(`The motor only has ${seats} seat${seats === 1 ? '' : 's'}.`);
        draw();
        return;
      }
      if (e.target.id === 'gatherGo') {
        e.target.disabled = true;
        await runAction('gather', { crewIds: sel.slice() });
      }
    };
  };
  draw();
}
const HALL_SUBPAGES = ['hub', 'followers', 'jobs', 'turf', 'rites', 'kit', 'books'];
const HALL_SUBNAV = [
  ['hub', 'Hall'],
  ['followers', 'Followers'],
  ['jobs', 'Odd Jobs'],
  ['turf', 'Turf'],
  ['rites', 'Rites'],
  ['kit', 'Kit'],
  ['books', 'Books'],
];
let hallPainted = '';
function hallSubpage() {
  return HALL_SUBPAGES.includes(S.hallSubpage) ? S.hallSubpage : 'hub';
}
function hallTurfRows() {
  const anchors = allAnchors();
  const turf = Object.entries(S.turf || {}).map(([anchorId, t]) => ({ anchorId, ...t }));
  return TOWN_ZONES.map(z => townControl(z.id, { anchors, turf, uid: S.uid }));
}
function hallHeldSpots() {
  return hallTurfRows().reduce((n, r) => n + (r.held || 0), 0);
}
function hallHeadHTML(c, { compact = false } = {}) {
  const rank = E.rankOf(c.xp);
  const nextXp = CONFIG.rankXp[rank + 1];
  const faith = c.faithId ? faithById(c.faithId) : null;
  const priests = priestsOf(living());
  const statsNow = effectiveLeaderStats(c, living());
  const town = zoneById(startingZoneOf(c)).name;
  return `<div class="hall-head${compact ? ' is-compact' : ''}">
    <div class="hall-leader">${portraitHTML({ name: c.leader.name, rarity: c.leader.rarity || 'uncommon', portrait: c.leader.portrait, portraitPath: c.leader.portraitPath, portraitProvider: c.leader.portraitProvider, gender: c.leader.gender }, { eager: true, living: true })}</div>
    <div class="hall-head-copy">
      <div class="row hall-badge-row">${cultEmblem(c, 36)}<h1 style="margin:0">${esc(c.name)}</h1><button type="button" class="hall-edit-badge" id="editBadge">Edit badge</button></div>
      <p class="hall-kept">Kept by ${esc(c.leader.name)} · ${esc(town)}</p>
      ${c.leader.stats ? `<div class="hall-stats" aria-label="Leader stats">${hallStatHTML('devotion', statsNow.devotion)}${hallStatHTML('charm', statsNow.charm)}${hallStatHTML('menace', statsNow.menace)}${hallStatHTML('occult', statsNow.occult)}</div>` : ''}
      ${hallCapHTML(c, living())}
      <p class="tiny mute">${faith ? esc(faith.name) : esc(priests.length ? 'Independent' : unalignedLabel())}${priests.length ? ` · Priest: ${esc(priests[0].name)}` : ''}</p>
      <div class="tiny">Rank ${rank} · ${c.xp} XP${nextXp ? ` · ${nextXp - c.xp} to rank ${rank + 1}` : ''}</div><div class="bar"><i style="width:${nextXp ? Math.min(100, (c.xp - CONFIG.rankXp[rank]) / (nextXp - CONFIG.rankXp[rank]) * 100) : 100}%"></i></div>
    </div>
  </div>`;
}
function hallHubCard({ id, title, line, stamp }) {
  return `<button type="button" class="hall-hub-card" data-hall-sub="${esc(id)}">
    <span class="hall-hub-top"><b>${esc(title)}</b><span class="hall-stamp">${esc(stamp)}</span></span>
    <span class="small mute">${esc(line)}</span>
  </button>`;
}
function hallHubHTML(c) {
  const L = living();
  const jobs = jobsOf(c);
  const spots = hallHeldSpots();
  const towns = hallTurfRows().filter(r => r.heldTown).length;
  const used = c.lastActionDay === today();
  const hq = activeProperty(c);
  const motors = ownedVehicleIds(c).length;
  const gear = ownedWeaponIds(c).length;
  const band = P.notorietyBand(shownNotoriety(c));
  const staffed = DEPARTMENTS.filter(d => L.some(m => m.departmentId === d.id)).length;
  return `${hallBanner(c)}${hallHeadHTML(c, { compact: true })}
  <p class="small mute hall-hub-lead">The hall book, cut into pages. Tap a card.</p>
  <div class="hall-hub-grid" role="navigation" aria-label="Hall sections">
    ${hallHubCard({ id: 'followers', title: 'Followers', stamp: `${L.length} follower${L.length === 1 ? '' : 's'}`, line: staffed ? `${staffed} department${staffed === 1 ? '' : 's'} staffed` : 'Nobody is on a desk yet' })}
    ${hallHubCard({ id: 'jobs', title: 'Odd Jobs', stamp: `${jobs.length} active job${jobs.length === 1 ? '' : 's'}`, line: jobs.length ? 'Someone is out on valley work' : 'The board is quiet' })}
    ${hallHubCard({ id: 'turf', title: 'Turf & Strongholds', stamp: `${spots} spot${spots === 1 ? '' : 's'} held`, line: towns ? `${towns} town${towns === 1 ? '' : 's'} held` : 'No town is held yet' })}
    ${hallHubCard({ id: 'rites', title: 'Rites & Actions', stamp: used ? 'Action spent' : 'Action ready', line: used ? 'Another daily action after midnight' : 'One daily action still in hand' })}
    ${hallHubCard({ id: 'kit', title: 'Kit & Base', stamp: hq ? hq.name : 'No base yet', line: `${motors} motor${motors === 1 ? '' : 's'} · ${gear} piece${gear === 1 ? '' : 's'} of gear` })}
    ${hallHubCard({ id: 'books', title: 'Parish Books', stamp: band.name, line: 'Upkeep, doctrines, and how the hall stands' })}
  </div>`;
}
function hallSubnavHTML(page) {
  return `<div class="hall-subnav-wrap">
    <button type="button" class="hall-back" data-hall-sub="hub">← Hall</button>
    <div class="tabs2 hall-subnav" role="tablist" aria-label="Hall pages">
      ${HALL_SUBNAV.map(([id, label]) => `<button type="button" data-hall-sub="${id}" aria-pressed="${page === id}">${label}</button>`).join('')}
    </div>
  </div>`;
}
function hallFollowersHTML() {
  const L = living();
  const occ = occupancy(S.cult || {}, L);
  const roster = L.length
    ? `<div class="hall-roster">${L.map(m => `<button type="button" class="hall-roster-row" data-mid="${esc(m.id)}">
        <span class="hall-roster-plate">${portraitHTML(m, { zoom: false, eager: true })}</span>
        <span class="grow"><b>${esc(m.name)}</b><br><span class="tiny mute">${esc(m.role)} · ${m.slot === 'active' ? 'Active' : m.slot === 'reserve' ? 'Reserve' : esc(m.slot || 'Hall')}${isAwayOnJob(m) ? ' · Away on odd work' : ''}</span></span>
      </button>`).join('')}</div>`
    : `<p class="small mute">Nobody in the hall yet. Recruit on the map, then come back.</p>`;
  return `<section class="hall-followers" aria-label="Followers">
    <h2>Followers</h2>
    <p class="small mute">${L.length} living · ${esc(occ.label)}. Tap a plate, or staff a department.</p>
    <p class="small"><button type="button" id="openFollowersTab">Open the Followers book</button></p>
    ${roster}
    <h2 style="margin-top:20px">Departments</h2>
    <p class="small mute">Tap a department to staff it.</p>
    ${departmentsHTML()}
  </section>`;
}
function hallRitesHTML(c) {
  const day = today(), used = c.lastActionDay === day, ev = E.eventFor(c, day);
  const act = (k, title, text, dis) => `<button class="act" data-act="${k}" ${used || dis ? 'disabled' : ''}><b>${title}</b><span class="small mute">${text}</span></button>`;
  const faith = c.faithId ? faithById(c.faithId) : null;
  const priests = priestsOf(living());
  return `<section class="hall-rites" aria-label="Rites and actions">
    <h2>Today's daily action</h2>
    <p class="small mute">${used ? 'Spent. Another is available after midnight.' : 'One daily action a day. Visiting a spot on the map is separate, and does not spend it.'}</p>
    ${S.lastResult ? `<div class="box small" style="margin-bottom:10px;border-color:var(--brass)">${esc(S.lastResult)}</div>` : ''}
    <div class="actions">${act('ritual', 'Hold a rite', 'Raises Faith, settles one wavering follower, lowers Doubt')}${act('recruit', 'Recruit with a notice', `Costs ${formatCash(G.hallRecruitCost(c))} · ${Math.round(Math.min(CONFIG.recruit.cap, CONFIG.recruit.base + CONFIG.recruit.perPoint * c.attrs.recruitment) * 100)}% chance someone answers`, c.attrs.resources < G.hallRecruitCost(c))}${act('research', 'Research', 'Raises Mystery, and a little XP')}${act('train', 'Train a follower', `Costs ${formatCash(CONFIG.cash?.train || 25)} · +1 to a stat, up to their cap`, c.attrs.resources < (CONFIG.cash?.train || 25))}${act('gather', 'Collect cash', `Gathering trip. ${seatsFor(c)} seat${seatsFor(c) === 1 ? '' : 's'}, boot holds ${formatCash(bootCashCap(c))}`)}
    <button class="act" data-act="event" ${used ? 'disabled' : ''}><b>${esc(ev.title)}</b><span class="small mute">Today's event: ${esc(ev.body)}</span></button></div>
    <h2 style="margin-top:20px">Faith</h2>
    <p class="small">${faith ? esc(faith.lore) : priests.length ? 'A Priest is ordained. Hold the First Convocation to adopt a faith, or remain Independent.' : 'Religion is earned through the priesthood. New halls start unaligned.'}</p>
    ${c.convocationPending || (priests.length && !c.faithId && c.faithState !== 'independent') ? '<button class="primary" id="openConv">Open the First Convocation</button>' : ''}
    ${faith || c.faithState === 'independent' ? '<button id="openFaiths">Faith directory</button>' : ''}
    ${faith && faithSignature(faith.id) ? `<div class="box faith-sig" style="margin-top:10px"><b>${esc(faithSignature(faith.id).name)}</b><p class="small" style="margin:6px 0">${esc(faithSignature(faith.id).text)}</p><button type="button" class="primary" id="faithSig" ${c.faithActionDay === today() ? 'disabled' : ''}>${c.faithActionDay === today() ? 'Kept today' : 'Keep the signature action'}</button></div>` : ''}
    <h2 style="margin-top:20px">Siege the Altar</h2>
    <p class="small"><button type="button" class="primary wh-hallbtn" data-whist="1">Play Siege the Altar</button></p>
    <p class="tiny mute">Practice table. Eight turns on the 4×4 altar. Nothing is taken. Staked Siege is played on a rival's territory.</p>
    ${siegeReadyCount() < SIEGE_MIN_FOLLOWERS ? `<p class="banner" id="siegeWeakHall">${esc(SIEGE_WEAK_MSG)}</p>` : ''}
  </section>`;
}
function hallKitHTML(c) {
  const nextHall = nextHallTier(c);
  const used = c.lastActionDay === today();
  return `${hallBanner(c)}
  <h2>Kit &amp; Base</h2>
  ${nextHall ? `<p class="small"><button id="expandHall" ${c.attrs.resources < nextHall.cost ? 'disabled' : ''}>Expand the hall to ${nextHall.to} (${formatCash(nextHall.cost)})</button></p>` : ''}
  ${hallShowcaseHTML(c)}
  <h2 style="margin-top:20px">The rooms</h2><p class="small mute">Building work spends the day's daily action as well. Watch your Cash.</p>
  <div class="actions">${ROOMS.map(r => { const lvl = (c.rooms || {})[r.id] || 0, cost = CONFIG.roomCost(lvl), max = lvl >= CONFIG.roomMaxLevel; return `<div class="box"><b style="font-family:'IM Fell English',serif;font-size:19px">${r.name}</b> <span class="pill">Level ${lvl}</span><p class="small mute" style="margin:4px 0 8px">${r.text}</p><button data-room="${r.id}" ${used || max || c.attrs.resources < cost ? 'disabled' : ''}>${max ? 'Complete' : `Build (${formatCash(cost)})`}</button></div>`; }).join('')}</div>`;
}
function hallBooksHTML(c) {
  const cap = E.capacity(c);
  return `<section class="hall-books" aria-label="Parish books">
    <h2>Parish Books</h2>
    <div class="box" style="margin-top:14px">${Object.keys(ATTR_HELP).map(k => `<div class="attr"><span class="small">${k === 'resources' ? 'Cash' : k[0].toUpperCase() + k.slice(1)}</span><span class="bar" title="${ATTR_HELP[k]}"><i style="width:${Math.min(100, k === 'resources' ? (c.attrs[k] || 0) / 25 : c.attrs[k] * 2.5)}%;background:${['chaos', 'doubt'].includes(k) ? 'var(--wine)' : 'var(--brass)'}"></i></span><b>${k === 'resources' ? formatCash(c.attrs[k]) : c.attrs[k]}</b></div>`).join('')}</div>
    ${parishBooksHTML(c)}
    <h2 style="margin-top:20px">What you hold to</h2><p class="small mute">${(c.doctrines || []).length} of ${cap.doctrineSlots} kept. More slots open as the cult rises in rank.</p>
    <div class="list">${DOCTRINES.map(d => { const on = c.doctrines.includes(d.id); return `<div class="row"><span class="grow"><b>${d.name}</b><br><span class="small mute">${d.text}</span></span>${on ? '<span class="pill">Held</span>' : `<button data-doc="${d.id}" ${c.doctrines.length >= cap.doctrineSlots ? 'disabled' : ''}>Adopt</button>`}</div>`; }).join('')}</div>
    ${c.lore ? `<p class="small"><b>In our own words:</b> ${esc(c.lore)} <span class="mute">(said, not scored)</span></p>` : ''}
    <h2 style="margin-top:20px">How you stand</h2><div class="row small"><span class="pill">Rating ${c.rating}</span><span class="pill">${c.wins || 0} won · ${c.losses || 0} lost · ${c.draws || 0} drawn</span><span class="pill">${c.discoveries || 0} spots visited</span><span class="pill">Reputation ${c.reputation || 0}</span></div>
    <label class="row" style="margin-top:12px"><input type="checkbox" id="chOff" style="width:auto;min-height:0" ${c.challengesOff ? '' : 'checked'}> Accept challenges from other cults</label>
  </section>`;
}
function hallPageHTML(c, page) {
  if (page === 'followers') return hallFollowersHTML();
  if (page === 'jobs') return oddJobsHTML(c);
  if (page === 'turf') return townBoardHTML();
  if (page === 'rites') return hallRitesHTML(c);
  if (page === 'kit') return hallKitHTML(c);
  if (page === 'books') return hallBooksHTML(c);
  return hallHubHTML(c);
}
function renderCult() {
  const c = S.cult; if (!c) { $('cultBody').innerHTML = ''; hallPainted = ''; return; }
  const view = $('v-cult');
  const page = hallSubpage();
  const keep = hallPainted === page;
  const y = keep && view ? view.scrollTop : 0;
  const body = page === 'hub' ? hallHubHTML(c) : `${hallSubnavHTML(page)}${hallPageHTML(c, page)}`;
  $('cultBody').innerHTML = `<div class="hall-shell" data-hall-page="${esc(page)}">${body}</div>`;
  hallPainted = page;
  bindSceneFades($('cultBody'));
  if (view) {
    view.scrollTop = y;
    if (keep) requestAnimationFrame(() => { view.scrollTop = y; });
  }
}
function renderHall() { return renderCult(); }
$('cultBody').addEventListener('keydown', e => {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  const turfSpot = e.target.closest?.('[data-turf-spot]');
  if (!turfSpot) return;
  e.preventDefault();
  turfSpot.click();
});
$('cultBody').addEventListener('click', async e => {
  const hallJump = e.target.closest('[data-hall-sub]');
  if (hallJump) {
    const next = hallJump.dataset.hallSub;
    S.hallSubpage = HALL_SUBPAGES.includes(next) ? next : 'hub';
    renderCult();
    const view = $('v-cult');
    if (view) view.scrollTop = 0;
    return;
  }
  const roster = e.target.closest('.hall-roster-row[data-mid]');
  if (roster) { memberDetail(roster.dataset.mid); return; }
  const turfSpot = e.target.closest('[data-turf-spot]');
  if (turfSpot) {
    const a = playableAnchors().find(x => x.id === turfSpot.dataset.turfSpot) || allAnchors().find(x => x.id === turfSpot.dataset.turfSpot);
    if (!a) return;
    go('map');
    if (map && Number.isFinite(a.E) && Number.isFinite(a.N)) map.centerOn(a.E, a.N, Math.max(map.view?.s || 0.12, 0.12));
    goToAnchor(a);
    return;
  }
  const yardJump = e.target.closest('[data-hall-yard]');
  if (yardJump) {
    const tab = yardJump.dataset.hallYard;
    S.yardTab = tab === 'gear' || tab === 'bases' ? tab : 'motors';
    go('yard');
    return;
  }
  const hqBtn = e.target.closest('[data-hall-hq]');
  if (hqBtn && !hqBtn.disabled) {
    hqBtn.disabled = true;
    const r = await G.setHallProperty(S.db, S.uid, hqBtn.dataset.hallHq, now());
    toast(r.ok ? `${r.property.name} is the headquarters now.` : r.msg);
    renderCult();
    return;
  }
  const deptBtn = e.target.closest('[data-dept]');
  if (deptBtn) {
    if (deptBtn.disabled) return;
    openDepartmentPicker(deptBtn.dataset.dept);
    return;
  }
  const jobSend = e.target.closest('[data-job-send]');
  if (jobSend) {
    openJobPicker(jobSend.dataset.jobSend);
    return;
  }
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  if (b.id === 'expandHall') { const r = await G.expandHall(S.db, S.uid, now()); toast(r.ok ? `The hall now holds ${r.next.to}.` : r.msg); return; }
  if (b.dataset.whist) { if (siegeReadyCount() < SIEGE_MIN_FOLLOWERS) { toast(SIEGE_WEAK_MSG); return; } openAltar(); return; }
  if (b.id === 'layLowWords' || b.id === 'layLowErrand') {
    b.disabled = true;
    const r = await G.layLow(S.db, S.uid, b.id === 'layLowErrand' ? 'errand' : 'words', now());
    toast(r.ok ? r.msg : r.msg);
    if (S.cult && r.ok) S.cult = { ...S.cult, ...r.cult };
    renderCult();
    renderHeader();
    return;
  }
  if (b.id === 'roofFund') {
    b.disabled = true;
    const r = await G.roofFund(S.db, S.uid, now());
    toast(r.ok ? 'Quiet cheque to the vicar\'s roof appeal.' : r.msg);
    if (S.cult && r.ok) S.cult = { ...S.cult, ...r.cult };
    renderCult();
    renderHeader();
    return;
  }
  if (b.id === 'openHeatInspect') { openHeatInspectionModal(); return; }
  if (b.id === 'editBadge') return openEmblemEditor();
  if (b.id === 'openFollowersTab') { go('cards'); return; }
  if (b.id === 'openYard') { go('yard'); return; }
  if (b.id === 'openBases') { S.yardTab = 'bases'; go('yard'); return; }
  if (b.id === 'openConv' || b.id === 'openFaiths') return openFaithDirectory(b.id === 'openConv');
  if (b.id === 'faithSig') {
    b.disabled = true;
    const r = await G.useFaithSignature(S.db, S.uid, now(), allAnchors());
    toast(r.ok ? r.msg : r.msg);
    renderCult();
    return;
  }
  if (b.dataset.act === 'train') return trainPicker();
  if (b.dataset.act === 'event') return eventPicker();
  if (b.dataset.act === 'gather') return gatherPicker();
  if (b.dataset.act) return runAction(b.dataset.act, {});
  if (b.dataset.room) return runAction('upgrade', { room: b.dataset.room });
  if (b.dataset.doc) { await S.db.doc('cults/' + S.uid).update({ doctrines: [...S.cult.doctrines, b.dataset.doc] }); await G.chronicle(S.db, S.uid, now(), `The cult adopted the ${DOCTRINES.find(d => d.id === b.dataset.doc).name}.`, 'doctrine'); }
});
$('cultBody').addEventListener('change', async e => { if (e.target.id === 'chOff') await S.db.doc('cults/' + S.uid).update({ challengesOff: !e.target.checked }); });
function openOuijaResult(r) {
  const board = weaponById('ouija-board');
  const spirit = r.member || r.spirit;
  const plate = r.found && spirit
    ? `<figure class="polaroid photo-zoom" data-living data-photo-src="${esc(spirit.portraitPath || r.spirit.photo)}" data-photo-caption="${esc(spirit.name)}" data-photo-meta="Spirit" role="button" tabindex="0"><img src="${esc(spirit.portraitPath || r.spirit.photo)}" alt="${esc(spirit.name)}"><figcaption class="plab">${esc(spirit.name)}</figcaption></figure>`
    : `<figure class="polaroid"><img src="${esc(board.photo)}" alt="Ouija Board"><figcaption class="plab">The board</figcaption></figure>`;
  modal(`<h2>The Ouija board</h2>
    ${plate}
    <p>${esc(r.msg)}</p>
    ${r.found && r.member ? `<p class="small"><b>${esc(r.member.name)}</b> is a very special cult member. ${esc(r.member.perks?.[0]?.text || '')}</p><p class="tiny mute">${esc(SPIRIT_CAP_NOTE)}</p><p><button type="button" class="primary" data-mid="${esc(r.member.id)}">See their card</button></p>` : `<p class="tiny mute">One sitting a day. Occult makes a finding more likely.</p>`}`);
  $('modalBody').onclick = e => {
    const card = e.target.closest('[data-mid]');
    if (card) { closeModal(); memberDetail(card.dataset.mid); }
  };
}
function yardTab() {
  return S.yardTab === 'gear' || S.yardTab === 'bases' ? S.yardTab : 'motors';
}
function renderYard() {
  const c = S.cult; const body = $('yardBody'); if (!body) return;
  if (!c) { body.innerHTML = ''; return; }
  const cash = c.attrs?.resources || 0;
  const fleet = fleetSummary(c);
  const gear = gearSummary(c);
  const tab = yardTab();
  const bases = propertySummary(c);
  const tabs = `<div class="tabs2 yard-tabs" role="tablist" aria-label="Yard shelves">
    <button type="button" data-yard-tab="motors" aria-pressed="${tab === 'motors'}">Motors</button>
    <button type="button" data-yard-tab="gear" aria-pressed="${tab === 'gear'}">Gear</button>
    <button type="button" data-yard-tab="bases" aria-pressed="${tab === 'bases'}">Bases</button>
  </div>`;
  if (tab === 'bases') {
    body.innerHTML = `${bases.photo ? `<figure class="scene-banner photo-zoom" data-photo-src="${esc(bases.photo)}" data-photo-caption="${esc(bases.name)}" data-photo-meta="${esc(bases.line)}" role="button" tabindex="0" aria-label="Enlarge photograph: ${esc(bases.name)}"><img src="${esc(bases.photo)}" alt="${esc(bases.name)}" decoding="async" loading="eager"><figcaption>${esc(bases.name)}</figcaption></figure>` : sceneBanner('hall', 'The pavement, and a borrowed back room')}
    <h1>The Yard</h1>
    ${tabs}
    <p>Deeds, padlocks, and Polaroids of places a circle can meet. Cash in the tin: <b>${formatCash(cash)}</b>. An old base can go back at 60% if the next step up needs the money. Nobody already inside is turned out.</p>
    <div class="box yard-summary"><b>${bases.count} of ${bases.total} on the books</b><p class="small" style="margin:6px 0 0">Headquarters: <b>${esc(bases.name)}</b></p><p class="small" style="margin:6px 0 0">${esc(bases.line)}</p></div>
    <div class="yard-grid">${PROPERTIES.map(p => {
      const owned = ownsProperty(c, p.id);
      const active = c.activeProperty === p.id || (!c.activeProperty && bases.hq?.id === p.id);
      const canBuy = !owned && cash >= p.price;
      const refund = resaleValue(p.price);
      return `<article class="veh-card prop-card${owned ? ' owned' : ''}${active ? ' hq' : ''}">
        <figure class="polaroid veh-polaroid photo-zoom" data-photo-src="${esc(p.photo)}" data-photo-caption="${esc(p.name)}" data-photo-meta="${esc(formatCash(p.price))}" role="button" tabindex="0" aria-label="Enlarge photograph: ${esc(p.name)}">
          <img src="${esc(p.photo)}" alt="${esc(p.name)}" decoding="async" loading="eager">
          <figcaption class="plab">${esc(p.name)}</figcaption>
        </figure>
        <div class="veh-meta">
          <h2>${esc(p.name)}</h2>
          <p class="veh-price">${formatCash(p.price)}</p>
          <p class="small">${esc(p.blurb)}</p>
          <p><span class="pill">${esc(p.effect)}</span></p>
          <p class="tiny mute">Follower cap ${p.cap}</p>
          ${owned ? `<p class="yard-stamp">${active ? 'HEADQUARTERS' : 'ON THE BOOKS'}</p>
            ${active ? '' : `<button data-hq-prop="${esc(p.id)}">Meet here</button>`}
            <button class="wine" data-sell-prop="${esc(p.id)}">Sell for ${formatCash(refund)} (60%)</button>` : `<button class="primary" data-buy-prop="${esc(p.id)}" ${canBuy ? '' : 'disabled'}>Buy (${formatCash(p.price)})</button>`}
        </div>
      </article>`;
    }).join('')}</div>`;
    bindSceneFades(body);
    return;
  }
  if (tab === 'gear') {
    body.innerHTML = `${sceneBanner('alley', 'The Boot')}
    <h1>The Yard</h1>
    ${tabs}
    <p>The boot, the back shelf, and Polaroids that still smell of the flashbulb. Cash in the tin: <b>${formatCash(cash)}</b>. Older pieces can go back over the counter at 60%.</p>
    <div class="box yard-summary"><b>${gear.count} of ${gear.total} in the boot</b><p class="small" style="margin:6px 0 0">${esc(gear.list)}</p><p class="small" style="margin:6px 0 0">${esc(gear.line)}</p></div>
    ${GEAR_KINDS.map(kind => {
      const pieces = WEAPONS.filter(w => (w.kind || 'weapon') === kind.id);
      if (!pieces.length) return '';
      return `<h2 class="yard-kind">${esc(kind.name)}</h2><div class="yard-grid">${pieces.map(w => {
      const owned = ownsWeapon(c, w.id);
      const canBuy = !owned && cash >= w.price;
      const refund = resaleValue(w.price);
      const sit = w.ouija && owned ? `<button class="primary" data-sit-ouija ${c.ouijaDay === today() ? 'disabled' : ''}>Sit the board</button>` : '';
      return `<article class="veh-card wep-card${owned ? ' owned' : ''}${w.ouija ? ' ouija-card' : ''}">
        <figure class="polaroid veh-polaroid photo-zoom" data-photo-src="${esc(w.photo)}" data-photo-caption="${esc(w.name)}" data-photo-meta="${esc(formatCash(w.price))}" role="button" tabindex="0" aria-label="Enlarge photograph: ${esc(w.name)}">
          <img src="${esc(w.photo)}" alt="${esc(w.name)}" decoding="async" loading="eager">
          <figcaption class="plab">${esc(w.name)}</figcaption>
        </figure>
        <div class="veh-meta">
          <h2>${esc(w.name)}</h2>
          <p class="veh-price wep-price">${formatCash(w.price)}</p>
          <p class="small">${esc(w.blurb)}</p>
          <p><span class="pill">${esc(w.effect)}</span></p>
          ${w.heat ? `<p class="tiny mute">Flashing this raises Notoriety by ${w.heat}.</p>` : ''}
          ${w.ouija ? `<p class="tiny mute">${esc(SPIRIT_CAP_NOTE)} One sitting a day. Spirits found: ${livingSpirits(living()).length}.</p>` : ''}
          ${owned ? `<p class="yard-stamp">IN THE BOOT</p>${sit}<button class="wine" data-sell-wep="${esc(w.id)}">Sell for ${formatCash(refund)} (60%)</button>` : `<button class="primary" data-buy-wep="${esc(w.id)}" ${canBuy ? '' : 'disabled'}>Buy (${formatCash(w.price)})</button>`}
        </div>
      </article>`;
    }).join('')}</div>`;
    }).join('')}`;
    bindSceneFades(body);
    return;
  }
  body.innerHTML = `${sceneBanner('alley', 'The Yard')}
  <h1>The Yard</h1>
  ${tabs}
  <p>Dodgy motors, honest prices, and Polaroids that still smell of the flashbulb. Cash in the tin: <b>${formatCash(cash)}</b>. The party is travelling as <b>${esc(travelBadge(c))}</b>, ${travelSeats(c)} rider${travelSeats(c) === 1 ? '' : 's'}, pace ×${travelSpeed(c).toFixed(2)}. ${esc(crewLine(c))} ${esc(getawayLine(c))} A pushbike opens the valley roads. A car opens the moors. A van, Land Rover, or coach opens the whole Riding.</p>
  <div class="box yard-summary"><b>${fleet.count} of ${fleet.total} in the yard</b><p class="small" style="margin:6px 0 0">${esc(fleet.line)}</p></div>
  <p class="box yard-garage-note">${esc(garageNote(c))}</p>
  <div class="yard-grid">${visibleVehicles(c).map(v => {
    const owned = ownsVehicle(c, v.id);
    const canBuy = !owned && cash >= v.price;
    const refund = resaleValue(v.price);
    const garage = garageForVehicle(v.id);
    return `<article class="veh-card${owned ? ' owned' : ''}${garage ? ' garage-find' : ''}">
      <figure class="polaroid veh-polaroid photo-zoom" data-photo-src="${esc(v.photo)}" data-photo-caption="${esc(v.name)}" data-photo-meta="${esc(formatCash(v.price))}" role="button" tabindex="0" aria-label="Enlarge photograph: ${esc(v.name)}">
        <img src="${esc(v.photo)}" alt="${esc(v.name)}" decoding="async" loading="eager">
        <figcaption class="plab">${esc(v.name)}</figcaption>
      </figure>
      <div class="veh-meta">
        <h2>${esc(v.name)}</h2>
        <p class="veh-price">${formatCash(v.price)}</p>
        ${garage ? `<p class="tiny garage-tag">${esc(garage.name)} · ${esc(garage.town)}</p>` : ''}
        <p class="small">${esc(v.blurb)}</p>
        <p class="tiny mute">${v.seats} rider${v.seats === 1 ? '' : 's'} · boot ${bootOf({ vehicles: [v.id] })} · travel ×${Number(v.speed).toFixed(2)}</p>
        <p><span class="pill access-badge" data-access-tier="${esc(vehicleTierOf(v))}">${esc(accessBadge(v))}</span> <span class="pill">${esc(v.effect)}</span></p>
        ${owned ? `<p class="yard-stamp">IN THE YARD</p><button class="wine" data-sell-veh="${esc(v.id)}">Sell for ${formatCash(refund)} (60%)</button>` : `<button class="primary" data-buy-veh="${esc(v.id)}" ${canBuy ? '' : 'disabled'}>Buy (${formatCash(v.price)})</button>`}
      </div>
    </article>`;
  }).join('')}</div>
  <p class="tiny mute yard-garage-foot">${esc(garageSummary(c).line)}</p>`;
  bindSceneFades(body);
}
$('yardBody')?.addEventListener('click', async e => {
  const tabBtn = e.target.closest('[data-yard-tab]');
  if (tabBtn) {
    const next = tabBtn.dataset.yardTab;
    S.yardTab = next === 'gear' || next === 'bases' ? next : 'motors';
    renderYard();
    return;
  }
  const buyProp = e.target.closest('[data-buy-prop]');
  if (buyProp && !buyProp.disabled) {
    buyProp.disabled = true;
    const r = await G.buyHallProperty(S.db, S.uid, buyProp.dataset.buyProp, now());
    toast(r.ok ? `${r.property.name} is the headquarters now.` : r.msg);
    renderYard();
    return;
  }
  const sellProp = e.target.closest('[data-sell-prop]');
  if (sellProp && !sellProp.disabled) {
    sellProp.disabled = true;
    const r = await G.sellHallProperty(S.db, S.uid, sellProp.dataset.sellProp, now());
    toast(r.ok ? `${r.property.name} went for ${formatCash(r.refund)}.` : r.msg);
    renderYard();
    return;
  }
  const hqProp = e.target.closest('[data-hq-prop]');
  if (hqProp && !hqProp.disabled) {
    hqProp.disabled = true;
    const r = await G.setHallProperty(S.db, S.uid, hqProp.dataset.hqProp, now());
    toast(r.ok ? `${r.property.name} is the headquarters now.` : r.msg);
    renderYard();
    return;
  }
  const sitBoard = e.target.closest('[data-sit-ouija]');
  if (sitBoard && !sitBoard.disabled) {
    sitBoard.disabled = true;
    const r = await G.sitHallOuija(S.db, S.uid, now());
    if (r.ok) {
      await refreshHallMembers();
      S.cult = await G.getCult(S.db, S.uid);
      openOuijaResult(r);
    } else toast(r.msg);
    renderYard();
    return;
  }
  const buyWep = e.target.closest('[data-buy-wep]');
  if (buyWep && !buyWep.disabled) {
    buyWep.disabled = true;
    const r = await G.buyHallWeapon(S.db, S.uid, buyWep.dataset.buyWep, now());
    toast(r.ok ? `${r.weapon.name} is in the boot.` : r.msg);
    renderYard();
    return;
  }
  const sellWep = e.target.closest('[data-sell-wep]');
  if (sellWep && !sellWep.disabled) {
    sellWep.disabled = true;
    const r = await G.sellHallWeapon(S.db, S.uid, sellWep.dataset.sellWep, now());
    toast(r.ok ? `${r.weapon.name} went for ${formatCash(r.refund)}.` : r.msg);
    renderYard();
    return;
  }
  const buy = e.target.closest('[data-buy-veh]');
  if (buy && !buy.disabled) {
    buy.disabled = true;
    const r = await G.buyHallVehicle(S.db, S.uid, buy.dataset.buyVeh, now());
    toast(r.ok ? `${r.vehicle.name} is in the yard.` : r.msg);
    renderYard(); refreshTravelPace();
    return;
  }
  const sell = e.target.closest('[data-sell-veh]');
  if (!sell || sell.disabled) return;
  sell.disabled = true;
  const r = await G.sellHallVehicle(S.db, S.uid, sell.dataset.sellVeh, now());
  toast(r.ok ? `${r.vehicle.name} went for ${formatCash(r.refund)}.` : r.msg);
  renderYard(); refreshTravelPace();
});
async function runAction(kind, opts) {
  document.querySelectorAll('#cultBody button').forEach(x => (x.disabled = true));
  const r = await G.dailyAction(S.db, S.uid, kind, { ...opts, moorland: kind === 'gather' && partyOnMoor(), hidden: kind === 'gather' && partyOnHidden() }, now());
  if (!r.ok) { toast(r.msg); renderCult(); return; }
  S.lastResult = r.res.text + ' ' + r.res.effects.map(([k, v]) => k === 'resources' ? `Cash ${v > 0 ? '+' : '-'}${formatCash(Math.abs(v))}` : `${k} ${v > 0 ? '+' : ''}${v}`).join(', ');
  closeModal(); if (r.recruited) reveal(r.recruited);
  S.cult = await G.getCult(S.db, S.uid);
  if (kind === 'ritual') maybeShowHeatInspection();
}
function faithFxLabel(fx) {
  const names = { dailyFaithBonus: 'Faith', researchMysteryBonus: 'Mystery', trainingCareerXpBonus: 'career XP', recruitmentPitchBonus: 'pitch', resourceGatherBonus: 'Cash', careAllegianceBonus: 'allegiance', turfDefenceBonus: 'defence', chaosDelta: 'Chaos', roomCostDelta: 'room cost', researchCostDelta: 'research cost' };
  return Object.entries(fx || {}).filter(([, v]) => v).map(([k, v]) => k === 'resourceGatherBonus' ? `Cash ${v > 0 ? '+' : '-'}${formatCash(Math.abs(v) * 25)}` : `${names[k] || k} ${v > 0 ? '+' : ''}${v}`).join(', ') || 'none';
}
function faithCard(f, selected) {
  return `<button class="faith-card${selected ? ' sel' : ''}" data-faith="${esc(f.id)}" style="border-color:${esc(f.colour)}">
    <div class="row">${faithSigilSVG(f, 34)}<span class="grow"><b>${esc(f.name)}</b><br><span class="tiny mute">${esc(f.inspiration)}</span></span></div>
    <p class="small">${esc(f.lore)}</p>
    <p class="tiny mute">${esc(f.inspirationNote)}</p>
    <p class="tiny">Primary ${esc(faithFxLabel(f.primary))} · Trade-off ${esc(faithFxLabel(f.tradeoff))}</p>
    <p class="tiny faith-sig-line"><b>${esc(faithSignature(f.id)?.name || f.ceremony)}</b> — ${esc(faithSignature(f.id)?.text || '')}</p>
  </button>`;
}
function openFaithDirectory(convocation) {
  const priest = priestsOf(living())[0];
  modal(`<h2>${convocation ? 'First Convocation' : 'Faith directory'}</h2>
    <p class="small">${convocation && priest ? `${esc(priest.name)} has been ordained. Choose a faith, or remain Independent.` : 'Thirty playable faiths. Real names are inspiration labels only. Every path is fictional.'}</p>
    <label>Search <input id="faithSearch" placeholder="Name or inspiration"></label>
    <div class="faith-grid" id="faithGrid">${FAITH_GROUPS.map(g => `<h3>${esc(g.name)}</h3>${FAITHS.filter(f => f.group === g.id).map(f => faithCard(f, S.cult?.faithId === f.id)).join('')}`).join('')}</div>
    <div class="row" style="margin-top:12px"><button id="stayIndep">Remain Independent</button></div>`);
  $('faithSearch').oninput = () => {
    const q = $('faithSearch').value.trim().toLowerCase();
    $('faithGrid').innerHTML = FAITH_GROUPS.map(g => {
      const rows = FAITHS.filter(f => f.group === g.id && (!q || `${f.name} ${f.inspiration} ${f.lore}`.toLowerCase().includes(q)));
      return rows.length ? `<h3>${esc(g.name)}</h3>${rows.map(f => faithCard(f, S.cult?.faithId === f.id)).join('')}` : '';
    }).join('');
  };
  $('modalBody').onclick = async e => {
    if (e.target.id === 'stayIndep') { const r = await G.adoptFaith(S.db, S.uid, 'independent', now()); toast(r.ok ? 'The hall remains Independent.' : r.msg); closeModal(); return; }
    const card = e.target.closest('[data-faith]'); if (!card) return;
    const f = faithById(card.dataset.faith);
    modal(`<h2>${esc(f.name)}</h2>${faithSigilSVG(f, 48)}<p>${esc(f.lore)}</p><p class="small mute">${esc(f.inspiration)} · ${esc(f.inspirationNote)}</p>
      <p class="small"><b>Ceremony:</b> ${esc(f.ceremony)}</p>
      <p class="small"><b>Signature action:</b> ${esc(faithSignature(f.id)?.name || '')}. ${esc(faithSignature(f.id)?.text || '')}</p>
      <p class="small"><b>Preferred departments:</b> ${esc((f.departments || []).map(id => DEPARTMENTS.find(d => d.id === id)?.name || id).join(', '))}</p>
      <div class="list">${(f.doctrines || []).map(d => `<div><b>${esc(d.name)}</b><br><span class="small mute">${esc(d.text)}</span></div>`).join('')}</div>
      <button class="primary" id="adoptFaith">Adopt ${esc(f.name)}</button>`);
    $('adoptFaith').onclick = async () => { const r = await G.adoptFaith(S.db, S.uid, f.id, now()); toast(r.ok ? `${f.name} is now the hall's faith.` : r.msg); closeModal(); };
  };
}
function openConvocation(priest) {
  setScene('hall', { lock: true });
  modal(`${sceneBanner('hall', 'First Convocation')}<h2>First Convocation</h2><p>${esc(priest.name)} has been ordained as Priest. The hall may now adopt a faith, or remain Independent.</p><button class="primary" id="convGo">Open the faith directory</button>`);
  $('convGo').onclick = () => openFaithDirectory(true);
}
function trainPicker() {
  const L = living().filter(m => !m.lock && m.slot !== 'pending' && !isAwayOnJob(m));
  if (!L.length) {
    modal(`<h2>Train a follower</h2><p>There is nobody in the hall to train yet. The leader can walk out and recruit alone. Training waits until someone has joined.</p><button class="primary" id="okBtn">Carry on</button>`);
    $('okBtn').onclick = closeModal;
    return;
  }
  modal(`<h2>Train a follower</h2><p class="small mute">Raise one stat by 1, up to that follower's own cap (a Mythic can go past 10; a Common stops at 5). Costs ${formatCash(CONFIG.cash?.train || 25)} and the day's daily action.</p>
  <label>Stat <select id="trStat">${STAT_KEYS.map(k => `<option value="${k}">${STAT_LABELS[k]}</option>`).join('')}</select></label>
  <div class="grid2" style="margin-top:10px">${sortMembers(L, 'power').map(m => cardHTML(m)).join('')}</div>`);
  $('modalBody').onclick = e => { const c = e.target.closest('[data-mid]'); if (c) runAction('train', { memberId: c.dataset.mid, stat: $('trStat').value }); };
}
function eventPicker() {
  const ev = E.eventFor(S.cult, today());
  modal(`<h2>${esc(ev.title)}</h2><p>${esc(ev.body)}</p><div class="list">${ev.choices.map((c, i) => `<div><button class="primary" data-choice="${i}">${esc(c.label)}</button> <span class="small mute">${Object.entries(c.fx).map(([k, v]) => k === 'resources' ? `Cash ${v > 0 ? '+' : '-'}${formatCash(Math.abs(v) * 25)}` : `${k} ${v > 0 ? '+' : ''}${v}`).join(', ')}${c.recruit ? ', may bring a newcomer' : ''}</span></div>`).join('')}</div>`);
  $('modalBody').onclick = e => { const c = e.target.closest('[data-choice]'); if (c) runAction('event', { choice: +c.dataset.choice }); };
}

// ---------- rivals & battles ----------
const myOpen = () => [...S.chFrom, ...S.chTo];
function turfCount(uid) { return Object.values(S.turf || {}).filter(t => t.holder === uid).length; }
function rivalDefOf(c) {
  return RIVAL_CULTS.find(d => d.id === (c?.rivalId || c?.uid)) || null;
}
function standMotto(c) {
  const motto = String(c?.motto || rivalDefOf(c)?.motto || c?.lore || '').trim();
  return motto;
}
function standPower(c, mine) {
  if (mine) return rosterPower(living());
  if (Number.isFinite(c?.power)) return c.power;
  const roll = Number(c?.roll);
  return Number.isFinite(roll) ? Math.max(0, roll) * 16 : 0;
}
function standCard(c) {
  const mine = c.uid === S.uid;
  const holds = turfCount(c.uid) || c.anchorsHeld || 0;
  const roll = mine ? living().length : (c.roll ?? '—');
  const host = mine ? null : (c.hostility ?? 0);
  const motto = standMotto(c);
  const power = standPower(c, mine);
  const recentLines = [];
  for (const row of c.recent || []) {
    const text = row?.text;
    if (!text || recentLines[recentLines.length - 1] === text) continue;
    recentLines.push(text);
    if (recentLines.length === 2) break;
  }
  const recent = recentLines.map(text => `<div class="stand-recent">${esc(text)}</div>`).join('') || '<div class="stand-recent">No recent activity yet.</div>';
  return `<article class="stand">
    <div class="leader-mini">${portraitHTML({ name: c.leader?.name, rarity: c.leader?.rarity || 'uncommon', portrait: c.leader?.portrait, portraitPath: c.leader?.portraitPath, portraitProvider: c.leader?.portraitProvider }, { living: true, eager: true })}</div>
    <div class="stand-body">
      <div class="stand-head">
        <div class="stand-id">
          <div class="stand-title">${cultEmblem(c, 32)}<h2 class="stand-name">${esc(c.name)}</h2>${mine ? '<span class="stand-you">You</span>' : ''}</div>
          <p class="stand-leader">Led by ${esc(c.leader?.name || 'someone the book will not name')}</p>
        </div>
        <div class="power-stamp" title="Roster strength"><span>Power</span><b>${esc(power)}</b></div>
      </div>
      ${motto ? `<blockquote class="stand-motto">“${esc(motto)}”</blockquote>` : ''}
      <div class="stand-tally">
        <span>${esc(settName(c.hq))}</span>
        <span>Followers ${esc(roll)}</span>
        <span>Spots ${esc(holds)}</span>
        <span>Notoriety ${esc(c.notoriety || c.reputation || 0)}</span>
        ${host == null ? '' : `<span class="host-stamp">${esc(hostilityLabel(host))}</span>`}
      </div>
      ${recent}
      <div class="acts">${mine ? `<button data-fort="1" data-fortify-tip="1" aria-describedby="contestTip">Fortify</button><button data-rt="board">Standings</button><button id="standMap">Map</button>` : `<button data-scout="${esc(c.uid)}">Scout</button><button class="primary" data-qcontest="${esc(c.uid)}">Contest</button><button data-whist="${esc(c.uid)}">Practice Siege</button><button data-showhall="${esc(c.uid)}">On the map</button>`}</div>
    </div>
  </article>`;
}
function renderRivals() {
  if (!S.cult) { $('rivalsBody').innerHTML = ''; return; }
  const inbox = S.chTo.filter(c => c.status === 'pending'), out = S.chFrom.filter(c => c.status === 'pending');
  const hist = myOpen().filter(c => !['pending'].includes(c.status)).sort((a, b) => b.createdAt - a.createdAt);
  const ais = Object.values(S.cults).filter(c => c.ai).sort((a, b) => (b.anchorsHeld || 0) - (a.anchorsHeld || 0) || a.name.localeCompare(b.name));
  const humans = Object.values(S.cults).filter(c => c.uid !== S.uid && !c.ai && !(S.cult.blocked || []).includes(c.uid));
  let body = '';
  if (S.rivalsTab === 'standings') body = `${ais.length ? [S.cult, ...ais].map(standCard).join('') : '<p>The rival cults are still getting ready.</p>'}${humans.length ? `<h3>Other player cults</h3><div class="list">${humans.map(c => `<div class="row"><span>${cultEmblem(c, 32)}</span><span class="grow"><b>${esc(c.name)}</b><br><span class="tiny mute">${esc(settName(c.hq))} · rating ${c.rating}</span></span><button data-profile="${esc(c.uid)}">Have a look</button><button class="primary" data-challenge="${esc(c.uid)}" ${c.challengesOff ? 'disabled' : ''}>Challenge them</button></div>`).join('')}</div>` : ''}`;
  else if (S.rivalsTab === 'inbox') body = `<h3>Sent to you</h3>${inbox.map(c => `<div class="box" style="margin-bottom:8px"><b>${esc(cultName(c.from))}</b> wants a ${c.ranked ? `<b>ranked</b> contest. Up to <b>${c.stake}</b> of your followers could change cults` : 'practice, with nothing taken'}. <span class="tiny mute">Goes cold in ${fmtDur(c.expiresAt - now())}.</span><div class="row" style="margin-top:8px"><button class="primary" data-accept="${c.id}">Pick a hand</button><button data-decline="${c.id}">Not tonight</button></div></div>`).join('') || '<p class="mute">No challenges waiting.</p>'}
    <h3>You sent</h3>${out.map(c => `<div class="row"><span class="grow">To ${esc(cultName(c.to))} · ${c.ranked ? 'ranked, up to ' + c.stake : 'practice'} · goes cold in ${fmtDur(c.expiresAt - now())}</span><button data-cancel="${c.id}">Withdraw</button></div>`).join('') || '<p class="mute">No challenges sent.</p>'}`;
  else if (S.rivalsTab === 'history') body = `<div class="list">${hist.map(c => { const R = c.result; const won = R?.winner === S.uid, lost = R?.loser === S.uid; return `<div class="row"><span class="grow"><b>${esc(cultName(c.from === S.uid ? c.to : c.from))}</b> · ${c.ranked ? 'ranked' : 'practice'}<br><span class="tiny mute">${new Date(c.createdAt).toLocaleString('en-GB')} · ${c.status}${R ? ` · ${won ? 'you won' : lost ? 'you lost' : 'draw'} (${R.tier})${R.transfers.length ? ` · ${R.transfers.length} changed cults` : ''}` : ''}</span></span>${R ? `<button data-battle="${c.id}">The result</button>` : ''}</div>`; }).join('') || '<p class="mute">No past battles yet.</p>'}</div>`;
  else { const all = Object.values(S.cults); const by = S.lbSort || 'anchorsHeld'; const lbLabels = { anchorsHeld: 'spots', roll: 'followers', notoriety: 'notoriety', rating: 'rating' }; body = `<div class="tabs2">${[['anchorsHeld', 'spots'], ['roll', 'followers'], ['notoriety', 'notoriety'], ['rating', 'rating']].map(([k, l]) => `<button data-lb="${k}" aria-pressed="${by === k}">${l}</button>`).join('')}</div><div class="scroll"><table><thead><tr><th>#</th><th>Cult</th><th>Town</th><th>${esc(lbLabels[by] || by)}</th></tr></thead><tbody>${all.sort((a, b) => ((b.uid === S.uid ? turfCount(b.uid) : b[by]) || 0) - ((a.uid === S.uid ? turfCount(a.uid) : a[by]) || 0)).map((c, i) => `<tr><td>${i + 1}</td><td><span class="stand-emblem">${cultEmblem(c, 22)}${esc(c.name)}${c.uid === S.uid ? ' (you)' : ''}</span></td><td>${esc(settName(c.hq))}</td><td>${c.uid === S.uid && by === 'anchorsHeld' ? turfCount(c.uid) : (by === 'roll' && c.uid === S.uid ? living().length : (c[by] || 0))}</td></tr>`).join('')}</tbody></table></div><p class="tiny mute">The town is the one the cult declared. It is never a player's real location.</p>`; }
  $('rivalsBody').innerHTML = `${sceneBanner('alley')}<button type="button" class="primary pb-playbtn wh-playbtn" data-parish="1">Play Siege the Altar</button><p class="tiny mute" style="margin:-6px 0 12px">Practice match. No cooldown, and no follower changes cults. Staked Siege the Altar is played on a rival-held spot.</p>${siegeReadyCount() < SIEGE_MIN_FOLLOWERS ? `<p class="banner">${esc(SIEGE_WEAK_MSG)}</p>` : ''}<h1>Rival Cults</h1><p class="small mute">Four rival cults are already active across the valley. They recruit followers, race you to landmarks, and will challenge any spot you leave undefended. They can't wipe out your followers while you're away.</p><div class="tabs2">${[['standings', 'Rival Cults'], ['inbox', `Challenges${inbox.length ? ' (' + inbox.length + ')' : ''}`], ['history', 'Past Battles'], ['board', 'Standings']].map(([k, l]) => `<button data-rt="${k}" aria-pressed="${S.rivalsTab === k}">${l}</button>`).join('')}</div>${body}`;
  bindSceneFades($('rivalsBody'));
  const sm = $('standMap'); if (sm) sm.onclick = () => go('map');
}
$('rivalsBody').addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.parish) { if (siegeReadyCount() < SIEGE_MIN_FOLLOWERS) { toast(SIEGE_WEAK_MSG); return; } openAltar(); return; }
  if (d.whist) { if (siegeReadyCount() < SIEGE_MIN_FOLLOWERS) { toast(SIEGE_WEAK_MSG); return; } openAltar(d.whist); return; }
  if (d.rt) { S.rivalsTab = d.rt; renderRivals(); }
  else if (d.lb) { S.lbSort = d.lb; renderRivals(); }
  else if (d.profile) rivalProfile(d.profile);
  else if (d.scout) openScout(d.scout);
  else if (d.qcontest) quickContest(d.qcontest);
  else if (d.showhall) showRival(d.showhall);
  else if (d.fort) fortifyPicker();
  else if (d.challenge) challengeSetup(d.challenge);
  else if (d.accept) acceptFlow(myOpen().find(c => c.id === d.accept));
  else if (d.decline) { b.disabled = true; const r = await G.respondChallenge(S.db, S.uid, d.decline, false, [], now()); toast(r.ok ? 'Not tonight. Their hand is free.' : r.msg); }
  else if (d.cancel) { b.disabled = true; const r = await G.cancelChallenge(S.db, S.uid, d.cancel, now()); toast(r.ok ? 'Withdrawn.' : r.msg); }
  else if (d.battle) battleView(myOpen().find(c => c.id === d.battle));
});
function rivalAnchors(uid) {
  const home = sett(S.cult?.hq);
  const ref = S.pos || (home ? { E: home.E, N: home.N } : null);
  return Object.entries(S.turf || {}).filter(([, t]) => t.holder === uid).map(([id]) => anchorById(id)).filter(Boolean).map(a => ({ a, d: ref ? E.dist(ref, a) : 0 })).sort((x, y) => x.d - y.d);
}
function showRival(uid) {
  const hit = rivalAnchors(uid)[0];
  if (!hit) { toast('They do not hold a spot you can see.'); return; }
  go('map'); requestAnimationFrame(() => { map.resize(); map.centerOn(hit.a.E, hit.a.N, Math.max(map.view?.s || 0.08, 0.08)); anchorSheet(hit.a); });
}
function quickContest(uid) {
  const hit = rivalAnchors(uid)[0];
  if (!hit) { toast('Nothing of theirs to contest yet.'); return; }
  startTravel(hit.a, () => openContest(hit.a, 'flip'));
}
async function garrison(anchor) {
  const r = await G.fortifyTurf(S.db, S.uid, { id: anchor.id, name: anchor.name, near: anchor.near }, now());
  toast(r.ok ? r.text : r.msg);
  if (r.ok) closeSheet();
}
function fortifyPicker() {
  const mine = rivalAnchors(S.uid);
  if (!mine.length) { toast('You do not hold a spot yet. Visit one, or take one.'); return; }
  modal(`<h2>Fortify a spot</h2><p class="small mute">${esc(FORTIFY_RULES)}</p><div class="list">${mine.map(({ a }) => `<button class="hit" data-fort-anchor="${esc(a.id)}" data-fortify-tip="1" aria-describedby="contestTip"><span class="grow"><b>${esc(a.name)}</b><br><span class="tiny mute">${esc(spotLine(a))}</span></span></button>`).join('')}</div>`);
  $('modalBody').onclick = async e => { const b = e.target.closest('[data-fort-anchor]'); if (!b) return; b.disabled = true; await garrison(anchorById(b.dataset.fortAnchor) || { id: b.dataset.fortAnchor }); closeModal(); };
}
async function openScout(uid) {
  const c = S.cults[uid]; if (!c) return;
  const members = (await G.membersOf(S.db, uid)).filter(m => m.status !== 'deceased');
  const lean = leanStat(members);
  const holds = rivalAnchors(uid);
  closeSheet();
  modal(`<div class="stand"><div class="leader-mini">${portraitHTML({ name: c.leader?.name, rarity: c.leader?.rarity || 'rare', portrait: c.leader?.portrait, portraitPath: c.leader?.portraitPath, portraitProvider: c.leader?.portraitProvider }, { living: true, eager: true })}</div><div class="stand-body"><div class="stand-head"><div class="stand-id"><div class="stand-title">${cultEmblem(c, 32)}<h2 class="stand-name">${esc(c.name)}</h2></div><p class="stand-leader">Led by ${esc(c.leader?.name || '')} · ${esc(settName(c.hq))}</p></div><div class="power-stamp"><span>Power</span><b>${esc(rosterPower(members))}</b></div></div>${standMotto(c) ? `<blockquote class="stand-motto">“${esc(standMotto(c))}”</blockquote>` : ''}<p>${esc(c.bio || '')}</p><div class="stand-tally"><span>Followers ${members.length}</span><span>Spots ${holds.length}</span><span>Leans ${esc(STAT_LABELS[lean.best] || lean.best)}</span><span class="host-stamp">${esc(hostilityLabel(c.hostility || 0))}</span></div></div></div>
  <h3>Where they are stood</h3><div class="list">${holds.slice(0, 8).map(({ a, d }) => `<button class="hit" data-go="${esc(a.id)}"><span class="grow"><b>${esc(a.name)}</b><br><span class="tiny mute">${esc(spotLine(a))} · ${d < 1000 ? Math.round(d) + ' m' : (d / 1000).toFixed(1) + ' km'}</span></span><span class="tiny">Contest</span></button>`).join('') || '<p class="mute">They do not hold any spots.</p>'}</div>
  <p class="tiny mute">You can see how many followers they have, not their names. Contest a spot to meet the followers defending it.</p>`);
  $('modalBody').onclick = e => { const b = e.target.closest('[data-go]'); if (!b) return; const a = anchorById(b.dataset.go); if (!a) return; closeModal(); showRivalAnchor(a); };
}
function showRivalAnchor(a) { go('map'); requestAnimationFrame(() => { map.resize(); map.centerOn(a.E, a.N, Math.max(map.view?.s || 0.1, 0.1)); goToAnchor(a); }); }
async function openContest(anchor, intent) {
  const hold = holdOf(anchor.id);
  const cult = hold && S.cults[hold.uid];
  if (!cult?.ai) { toast('No rival cult holds this spot.'); return; }
  if (!S.cult) { toast('Create your cult first.'); return; }
  const defenders = (await G.membersOf(S.db, cult.uid)).filter(m => m.status !== 'deceased');
  const lean = leanStat(defenders);
  let chosen = TURF_INTENTS[intent] ? intent : 'flip';
  const elig = sortMembers(living().filter(m => !m.lock && m.slot !== 'pending' && !E.lifeState(m, today()).dead), 'power');
  const sel = [];
  const seatCap = contestPartyCap(S.cult);
  let drawn = false;
  const draw = () => {
    const spec = TURF_INTENTS[chosen];
    const picked = sel.map(id => elig.find(m => m.id === id)).filter(Boolean);
    const preview = picked.length ? groupScore(picked, spec.weights, 'preview:' + chosen + ':' + sel.join(',')) : { total: 0 };
    const gearBonus = picked.length ? gearContestBonus(S.cult, spec.weights) : 0;
    const previewTotal = preview.total + gearBonus;
    setScene(encounterScene(anchor), { lock: true });
    modal(`${spotBanner(anchor)}<h2>${esc(spec.label)}</h2><p class="small">${esc(anchor.name)} · ${esc(spotLine(anchor))} · ${esc(cult.name)}. Their followers lean to <b>${esc(STAT_LABELS[lean.best])}</b>. Hover or focus a goal for the rules.</p>
      <div class="tabs2 contest-acts">${Object.values(TURF_INTENTS).map(it => `<button type="button" data-intent="${it.id}" aria-pressed="${chosen === it.id}" aria-describedby="contestTip">${it.label}</button>`).join('')}</div>
      <p class="small crew-limits">${esc(crewLine(S.cult))} Raids and contests need a seat for everyone sent.</p>
      <p class="small">Send up to ${seatCap}. Seats on this motor: ${seatsFor(S.cult)}. Contests take at most 6. Your contest score so far: <b>${previewTotal}</b>${gearBonus ? ` (gear ${gearBonus > 0 ? '+' : ''}${gearBonus})` : ''}. A small random swing still applies.</p>
      ${elig.length ? `<div class="grid2">${elig.slice(0, 12).map(m => cardHTML(m, { sel: sel.includes(m.id) })).join('')}</div>` : '<p class="banner">Nobody among the active followers can stand.</p>'}
      <div class="box" style="margin-top:12px"><button class="primary" id="contestGo" ${sel.length ? '' : 'disabled'}>Send ${sel.length || ''} </button> <span class="tiny mute">${sel.length} of ${seatCap} selected.</span></div>
      <p class="small" style="margin-top:10px"><button type="button" class="primary" id="contestSiege">Siege the Altar</button></p>
      <p class="tiny mute">Staked match on ${esc(cult.name)}'s territory. Practice tables stay in the Hall and Rivals tabs.</p>
      ${siegeReadyCount() < SIEGE_MIN_FOLLOWERS ? `<p class="banner">${esc(SIEGE_WEAK_MSG)}</p>` : ''}`, { keepScroll: drawn });
    drawn = true;
    $('modalBody').onclick = async e => {
      if (e.target.closest('#contestSiege')) {
        if (siegeReadyCount() < SIEGE_MIN_FOLLOWERS) { toast(SIEGE_WEAK_MSG); return; }
        closeModal();
        launchStakedSiege(anchor, cult.uid);
        return;
      }
      const intentBtn = e.target.closest('[data-intent]');
      if (intentBtn) { chosen = intentBtn.dataset.intent; draw(); return; }
      const card = e.target.closest('[data-mid]');
      if (card) { const i = sel.indexOf(card.dataset.mid); if (i >= 0) sel.splice(i, 1); else if (sel.length < seatCap) sel.push(card.dataset.mid); else toast(`The motor only has ${seatsFor(S.cult)} seat${seatsFor(S.cult) === 1 ? '' : 's'}.`); draw(); return; }
      if (e.target.id === 'contestGo') {
        e.target.disabled = true; e.target.textContent = 'Contesting…';
        if (!arrivedAt(S.pos, anchor)) await travelTo(anchor);
        const r = await G.contestTurf(S.db, S.uid, { id: anchor.id, name: anchor.name, near: anchor.near, E: anchor.E, N: anchor.N }, chosen, sel.slice(), now());
        if (!r.ok) { toast(r.msg); e.target.disabled = false; e.target.textContent = 'Send them'; return; }
        modal(`<h2>${r.win ? 'You won the contest' : 'They kept the spot'}</h2><p>${esc(r.text)}</p><p class="small mute">Your score ${r.atk?.total ?? '—'} · theirs ${r.def?.total ?? '—'} · ${esc(r.tier || '')}${r.nicked ? ` · Cash taken ${formatCash(r.nicked)}` : ''}${r.flipped ? ' · the spot changed hands' : ''}${r.hexed ? ` · hexed · Mystery +${r.mysteryGain || 0} · XP +${r.xpGain || 0}` : ''}</p><button class="primary" id="contestDone">Back to the map</button>`);
        $('contestDone').onclick = () => { closeModal(); go('map'); };
      }
    };
  };
  closeSheet();
  draw();
}
async function rivalProfile(uid) {
  const c = S.cults[uid]; if (!c) return;
  const n = (await S.db.collection('members').where('owner', '==', uid).get()).docs.filter(d => d.data().status !== 'deceased').length;
  const band = n < 8 ? 'small (under 8)' : n < 15 ? 'modest (8–14)' : n < 25 ? 'large (15–24)' : 'vast (25+)';
  closeSheet();
  modal(`<div class="row">${cultEmblem(c, 64)}<div><h2 style="margin:0">${esc(c.name)}</h2><div class="small mute">Kept by ${esc(c.leader.name)} · ${esc(settName(c.hq))}</div></div></div>
  <p>${esc(c.bio || 'They have not written any public lore.')}</p><div class="row small"><span class="pill">${today() - c.foundedDay} days since founding</span><span class="pill">Rank ${E.rankOf(c.xp)}</span><span class="pill">Rating ${c.rating}</span><span class="pill">${c.wins || 0}–${c.losses || 0}–${c.draws || 0}</span><span class="pill">Followers: ${band}</span><span class="pill">${(c.doctrines || []).map(id => DOCTRINES.find(d => d.id === id)?.name).join(', ')}</span></div>
  <p class="tiny mute">You cannot see their followers or their contest hand. This is the public profile.</p>
  <div class="row" style="margin-top:10px"><button class="primary" id="pfCh" ${c.challengesOff ? 'disabled' : ''}>Challenge this cult</button>${c.npc ? '' : '<button id="pfBlock">Block this cult</button><button id="pfReport">Report this cult</button>'}</div>`);
  $('pfCh').onclick = () => challengeSetup(uid);
  if ($('pfBlock')) $('pfBlock').onclick = async () => { await S.db.doc('cults/' + S.uid).update({ blocked: [...(S.cult.blocked || []), uid] }); toast('Done. Neither cult can challenge the other.'); closeModal(); };
  if ($('pfReport')) $('pfReport').onclick = () => {
    modal(`<h3>A word about ${esc(c.name)}</h3><label for="rpWhy">What have they done?</label><textarea id="rpWhy" rows="4" maxlength="500"></textarea><div class="row" style="margin-top:8px"><button class="primary" id="rpGo">Send the report</button></div>`);
    $('rpGo').onclick = async () => { await S.db.collection('reports').add({ by: S.uid, about: uid, text: $('rpWhy').value.slice(0, 500), at: now() }); toast('The report has been sent.'); closeModal(); };
  };
}
function challengeSetup(uid) {
  const c = S.cults[uid];
  modal(`<h2>Challenge ${esc(c.name)}</h2>
  <div class="tabs2"><button id="mRanked" aria-pressed="true">Ranked</button><button id="mPractice" aria-pressed="false">Practice (nothing taken)</button></div>
  <div id="stakeBox"><label for="stake">Followers who might change cults: <b id="stakeV">1</b></label><input type="range" id="stake" min="1" max="${CONFIG.maxStake}" value="1" style="padding:0">
  <p class="small" id="stakeTxt"></p></div>
  <p class="tiny mute">Followers who change cults are drawn at random, not picked. The winner does not choose. The draw comes from the loser's whole eligible followers, not just the contest hand. Leaders, founding followers and the deceased are never taken, and no cult drops under ${CONFIG.rosterFloor}. ${CONFIG.rankedPerDay} ranked contest a day, and a day between the same two cults.</p>
  <button class="primary" id="toHand">Pick your ${CONFIG.handSize}</button>`);
  let ranked = true; const upd = () => { const s = +$('stake').value; $('stakeV').textContent = s; $('stakeTxt').textContent = `A narrow win (under ${CONFIG.margin.narrow * 100}%): up to ${Math.min(1, s)} · a solid one: up to ${Math.min(2, s)} · a decisive win (over ${CONFIG.margin.solid * 100}%): up to ${Math.min(3, s)}. The same if you lose.`; };
  upd(); $('stake').oninput = upd;
  $('mRanked').onclick = () => { ranked = true; $('mRanked').ariaPressed = 'true'; $('mPractice').ariaPressed = 'false'; $('stakeBox').hidden = false; };
  $('mPractice').onclick = () => { ranked = false; $('mRanked').ariaPressed = 'false'; $('mPractice').ariaPressed = 'true'; $('stakeBox').hidden = true; };
  $('toHand').onclick = () => { const stake = +$('stake').value; handBuilder({ title: `Your hand against ${c.name}`, stakeText: ranked ? `Ranked. Up to ${stake} ${stake > 1 ? 'followers' : 'follower'} could change cults, either way.` : 'Practice. Nobody changes cults.', go: async hand => G.createChallenge(S.db, S.uid, uid, { ranked, stake, hand }, now()) }); };
}
function acceptFlow(c) {
  handBuilder({ title: `Answer ${cultName(c.from)}`, stakeText: c.ranked ? `By confirming the hand you accept that up to ${c.stake} of your eligible followers may be drawn away if you lose. Founding followers, and a floor of ${CONFIG.rosterFloor}, stay.` : 'Practice. Nobody changes cults.', go: hand => G.respondChallenge(S.db, S.uid, c.id, true, hand, now()) });
}
function handBuilder({ title, stakeText, go }) {
  const elig = sortMembers(S.members.filter(m => G.eligibleForHand(m, S.uid, today())), 'power');
  const sel = [];
  let drawn = false;
  const draw = () => {
    const tot = sel.reduce((a, id) => a + E.power(elig.find(m => m.id === id)), 0);
    const presets = S.cult.presets || {};
    modal(`<h2>${esc(title)}</h2>
    ${elig.length < CONFIG.handSize ? `<p class="banner">You need ${CONFIG.handSize} who can stand (still with us, not already locked for a contest, not waiting as overflow). You have ${elig.length}.</p>` : ''}
    <div class="row" style="position:sticky;top:-16px;background:#0c0a08;padding:8px 0;z-index:2;gap:6px">${Array.from({ length: CONFIG.handSize }, (_, i) => { const m = elig.find(x => x.id === sel[i]); return `<span class="pill" style="min-width:90px">${m ? esc(m.name.split(' ')[0]) + ' ' + E.power(m) : 'Empty'}</span>`; }).join('')}<b class="grow" style="text-align:right">Total stats ${tot}</b></div>
    <div class="row small" style="margin:6px 0">${Object.keys(presets).map(n => `<button data-preset="${esc(n)}">Load “${esc(n)}”</button>`).join('')}<button id="savePreset" ${sel.length !== CONFIG.handSize ? 'disabled' : ''}>Save preset</button></div>
    <div class="grid2">${elig.map(m => cardHTML(m, { sel: sel.includes(m.id) })).join('')}</div>
    <div class="box" style="margin-top:12px;position:sticky;bottom:-20px"><p class="small" style="margin-top:0">${esc(stakeText)}</p><button class="primary" id="commit" ${sel.length !== CONFIG.handSize ? 'disabled' : ''}>Confirm this hand</button> <span class="tiny mute">Selected followers can't be trained or sent to another contest until this one ends.</span></div>`, { keepScroll: drawn });
    drawn = true;
    $('modalBody').onclick = async e => {
      const c = e.target.closest('[data-mid]'); if (c) { const i = sel.indexOf(c.dataset.mid); i >= 0 ? sel.splice(i, 1) : sel.length < CONFIG.handSize && sel.push(c.dataset.mid); draw(); return; }
      const p = e.target.closest('[data-preset]'); if (p) { sel.length = 0; for (const id of presets[p.dataset.preset]) if (elig.some(m => m.id === id) && sel.length < CONFIG.handSize) sel.push(id); draw(); return; }
      if (e.target.id === 'savePreset') { const n = 'Hand ' + (Object.keys(presets).length + 1); await S.db.doc('cults/' + S.uid).update({ presets: { ...presets, [n]: sel.slice() } }); toast('Kept as ' + n); }
      if (e.target.id === 'commit') {
        e.target.disabled = true; e.target.textContent = 'Confirming…';
        const r = await go(sel.slice());
        if (!r.ok) { toast(r.msg); e.target.disabled = false; e.target.textContent = 'Confirm this hand'; return; }
        const cid = r.id || r.challenge?.id; const ch = (await S.db.doc('challenges/' + cid).get()).data();
        if (ch.status === 'resolved') battleView(ch); else { closeModal(); toast('Sent. Those followers stay locked until they answer, or the challenge expires.'); }
      }
    };
  };
  draw();
}
async function battleView(c) {
  const R = c.result; const meA = c.from === S.uid;
  const led = (await S.db.collection('ledger').where('match', '==', c.id).get()).docs.map(d => d.data());
  const col = (snap, sc, who) => `<div><h3>${esc(cultName(who))}</h3>${sc.rows.map((row, i) => { const m = snap.find(x => x.id === row.id) || row; return `<div class="mini" style="animation-delay:${i * 0.25}s">${portraitHTML({ ...m, name: m.name, rarity: m.rarity || 'common' })}<span class="grow small"><b>${esc(row.name)}</b><br>${esc(m.role || '')} · ${row.base} ${row.v >= 0 ? '+' : ''}${row.v}</span></div>`; }).join('')}${sc.syn.map(s => `<div class="pill">${esc(s)}</div>`).join(' ')}${sc.chaos ? `<div class="tiny liability">Chaos left behind +${sc.chaos}</div>` : ''}<h2 style="margin-top:8px">${sc.total}</h2></div>`;
  const won = R.winner === S.uid, lost = R.loser === S.uid;
  modal(`<p class="banner">Scored with the temporary contest rules (${esc(c.resolver)}). The full card rules are not in this build yet.</p>
  <h2 style="text-align:center">${R.winner ? (won ? 'You won' : lost ? 'You lost' : esc(cultName(R.winner)) + ' had it') : 'Draw'}</h2>
  <p style="text-align:center" class="small">Margin ${Math.round(R.margin * 100)}% · ${R.tier} · ${c.ranked ? 'ranked' : 'practice'}</p>
  <div class="vs">${col(c.snapFrom, R.A, c.from)}<div style="padding-top:40px;font-family:'IM Fell English',serif;font-size:26px">vs</div>${col(c.snapTo, R.B, c.to)}</div>
  <div class="box" style="margin-top:12px"><h3>Followers who changed cults</h3>${led.length ? led.map(l => `<div class="row small"><b>${esc(l.name)}</b> left ${esc(cultName(l.from))} for ${esc(cultName(l.to))} <button data-mid="${esc(l.member)}">See their card</button></div>`).join('') : `<p class="small">Nobody went${c.ranked ? '' : ' (it was only practice)'}.</p>`}
  ${R.limits?.length ? `<p class="tiny mute">Fewer than the margin allowed (${R.transferWanted}) because ${esc(R.limits.join(' and '))}.</p>` : ''}${R.pending?.length ? '<p class="tiny mute">Some are waiting as overflow: the winner\'s active and reserve places were full.</p>' : ''}
  <p class="tiny mute">Same plates, same years. How tightly they're sworn resets to ${CONFIG.transferLoyalty}/10 and mends. Record: contest ${esc(c.id)} · rules ${esc(c.rules)}.</p></div>`);
  $('modalBody').onclick = e => { const b = e.target.closest('[data-mid]'); if (b) memberDetail(b.dataset.mid); };
}

// ---------- chronicle, achievements, settings ----------
function achievements() {
  const c = S.cult, L = living(), byR = r => S.members.some(m => m.rarity === r);
  return [['First look', 'Visit this spot, once', c.discoveries >= 1], ['Regular', 'Visit this spot, ten times', c.discoveries >= 10], ['A full back room', 'Twelve living followers', L.length >= 12], ['Odd company', 'Have an Epic among the followers', byR('epic')], ['Someone walked in', 'Have a Legendary among the followers', byR('legendary')], ['The plate that shouldn\'t', 'Have a Mythic among the followers', byR('mythic')], ['First ranked win', 'Win a ranked contest', c.wins >= 1], ['Builder\'s tea', 'Take any room to level 3', Object.values(c.rooms || {}).some(v => v >= 3)], ['Two things you hold to', 'Keep two doctrines', c.doctrines.length >= 2], ['Old hands', 'Reach rank 5', E.rankOf(c.xp) >= 5]];
}
function renderChron() {
  if (!S.cult) { $('chronBody').innerHTML = ''; return; }
  let body = '';
  if (S.chronTab === 'log') {
    const days = S.chron.slice().sort((a, b) => b.day - a.day);
    body = days.map(d => `<h3 style="margin-top:14px">Day ${d.day - S.cult.foundedDay + 1} <span class="tiny mute">${new Date(CONFIG.worldEpoch + d.day * E.DAY).toLocaleDateString('en-GB')}</span></h3><div class="list">${d.entries.slice().reverse().map(x => `<div class="small"><span class="pill">${esc(x.kind)}</span> ${esc(x.text)}</div>`).join('')}</div>`).join('') || '<p class="mute">The chronicle is still blank.</p>';
  } else if (S.chronTab === 'ach') body = `<div class="list">${achievements().map(([n, t, ok]) => `<div class="row"><span style="font-size:22px">${ok ? '✦' : '·'}</span><span class="grow"><b>${n}</b><br><span class="small mute">${t}</span></span>${ok ? '<span class="pill">Earned</span>' : ''}</div>`).join('')}</div>`;
  else body = settingsHTML();
  $('chronBody').innerHTML = `${sceneBanner('woods')}<h1>Chronicle</h1><div class="tabs2">${[['log', 'Chronicle'], ['ach', 'Achievements'], ['set', 'Settings']].map(([k, l]) => `<button data-ct="${k}" aria-pressed="${S.chronTab === k}">${l}</button>`).join('')}</div>${body}`;
  bindSceneFades($('chronBody'));
}
function settingsHTML() {
  const src = S.geo.meta.sources;
  return `${S.owner ? '<div class="box" style="margin-bottom:12px"><b>You keep the map.</b> Review spots, check coverage, import landmark lists, and add a test rival. <button class="primary" id="openAdmin">Open admin</button></div>' : ''}
  <h2>Settings</h2>
  <p>The wireless, the blacklight, and the book now live on the Settings page. <button type="button" id="openSettingsPage">Open Settings</button></p>
  <h2>Development tools</h2><p class="banner">For testing. They wear a DEV badge wherever they're on. A proper hosted build would leave them in the shed.</p>
  <p><button id="prepPriest">Prepare a test Priest</button> <span class="tiny mute">DEV fixture. Ordains a Priest so the First Convocation and faith directory can be tried at once.</span></p>
  <label for="clockIn">Development clock (days ahead)</label><div class="row"><input id="clockIn" type="number" min="0" max="400" step="1" value="${S.clockDays}" style="width:120px"><button id="clockGo">Wind it</button></div>
  <p class="tiny mute">Moves only your clock, so you can watch spot rarity rise, daily actions return, and people age. Everyone else keeps the real day.</p>
  <p class="small">The party walks and rides on the parish map. Tap a spot, a town, or a rival, and they go there along the ink line. The crosshair finds the party again.</p>
  <h2>What other cults can see</h2><p class="small">The party's place on the map is kept with your save so the walk can continue. Other cults see your name, sigil, your public lore, your chosen town, your age, rank and record. Not the followers you haven't shown.</p>
  <p class="small mute">Honest limit of this build: there is no separate server. The rules run on each player's own device against the shared store, so it suits people you trust. The followers stay hidden because the screens hide them, not because the store refuses to answer.</p>
  <div class="row"><button type="button" id="openSettingsSave">Save and hall</button></div>
  <h2>Credits and data</h2><ul class="small">${src.map(s => `<li>${esc(s.name)}, via ${esc(s.via)}: ${esc(s.licence)}. ${esc(s.attribution)}.</li>`).join('')}<li>The map is drawn from those sets. No one else's tiles.</li><li>The plates are the 1970s Polaroids in the portrait drawer. Sigils are original to the game.</li></ul>
  <p class="tiny mute">Rules ${CONFIG.rulesVersion} · region ${esc(S.geo.meta.regionVersion)} · data built ${esc(S.geo.meta.generated)}</p>
  <p class="tiny mute">The valley plates behind the screens are original 1970s-style Yorkshire photographs made for this game.</p>`;
}
$('chronBody').addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.ct) { S.chronTab = b.dataset.ct; renderChron(); }
  if (b.id === 'openSettingsPage' || b.id === 'openSettingsSave') openSettings();
  if (b.id === 'exportMe') copyText(JSON.stringify({ cult: S.cult, members: S.members, chronicle: S.chron }, null, 1));
  if (b.id === 'openAdmin') go('admin');
  if (b.id === 'clockGo') { S.clockDays = Math.max(0, Math.min(400, +$('clockIn').value | 0)); ls.set('clockDays', S.clockDays); toast(S.clockDays ? `Dev clock: +${S.clockDays} days.` : 'Real clock restored.'); await tick(); renderAll(); }
  if (b.id === 'prepPriest') { const r = await G.prepareTestPriest(S.db, S.uid, now()); toast(r.ok ? 'A test Priest is ready. Open the Hall tab for the First Convocation.' : r.msg); if (r.ok) { go('cult'); openFaithDirectory(true); } }
  if (b.id === 'exportMe') copyText(JSON.stringify({ cult: S.cult, members: S.members, chronicle: S.chron }, null, 1));
  if (b.id === 'deleteMe') {
    modal(`<h2>Delete ${esc(S.cult.name)}?</h2><p>This deletes the cult, all ${S.members.length} followers, and the chronicle. It does not come back. Contest records you were part of stay, unaltered.</p><button class="wine" id="delGo">Delete it</button>`);
    $('delGo').onclick = async () => { $('delGo').disabled = true; for (const m of S.members) await S.db.doc('members/' + m.id).delete(); for (const c of S.chron) await S.db.doc(`chron/${S.uid}-${c.day}`).delete(); await S.db.doc('cults/' + S.uid).delete(); closeModal(); toast('The cult has been deleted.'); };
  }
});

// ---------- menu and settings ----------
function deskOpen(id, on) {
  const el = $(id); if (!el) return;
  el.hidden = !on;
  el.classList.toggle('on', !!on);
}
function closeMenu() {
  S.menuOpen = false;
  deskOpen('menuScreen', false);
  if (!S.settingsOpen && !S.testRoomOpen) { document.body.dataset.sceneLock = ''; applyTabScene(); }
}
function closeSettings() {
  S.settingsOpen = false;
  deskOpen('settingsScreen', false);
  if (!S.menuOpen && !S.testRoomOpen) { document.body.dataset.sceneLock = ''; applyTabScene(); }
}
function closeTestRoom() {
  S.testRoomOpen = false;
  deskOpen('testRoomScreen', false);
  if (!S.menuOpen && !S.settingsOpen) { document.body.dataset.sceneLock = ''; applyTabScene(); }
}
function enterHall() {
  S.enteredHall = true;
  S.menuNote = '';
  closeSettings();
  closeTestRoom();
  closeMenu();
  if (!S.cult) onboarding();
  else { go(S.tab || 'map'); maybeFocusStartSafe(); }
}
function maybeFocusStartSafe() {
  try { maybeFocusStart(); } catch {}
}
function sharedValleyReady() {
  return multiplayerReady({ mode: S.mode, claude: typeof window !== 'undefined' ? window.claude : null });
}
function menuHTML() {
  const hall = S.cult;
  const continueBtn = hall ? `<button type="button" class="primary" id="menuContinue">Continue</button>` : '';
  const vsActions = hall
    ? `<div class="row"><button type="button" class="primary" id="menuVsAi">Continue</button><button type="button" id="menuVsAiFresh">Start fresh</button></div>`
    : `<div class="row"><button type="button" class="primary" id="menuVsAi">Keep a hall</button></div>`;
  const multiNote = S.menuNote ? `<p class="banner" id="menuMultiNote">${esc(S.menuNote)}</p>` : '';
  return `${sceneBanner('moor', 'The valley, about 1974')}
    <h1>Menu</h1>
    <p class="desk-lead">Rain on the flags. Four rival halls already out. Pick how you mean to keep yours.</p>
    ${hall ? `<p class="banner">${esc(hall.name)} is still standing. One tap puts you back in.</p><div class="desk-actions">${continueBtn}</div>` : ''}
    ${multiNote}
    <div class="mode-grid">
      <article class="mode-card" id="modeVsAi">
        <h2>Vs AI</h2>
        <p>Keep a hall on this device and contest the four rival AI cults already walking Calderdale and Huddersfield.</p>
        ${vsActions}
      </article>
      <article class="mode-card" id="modeMulti">
        <h2>Multiplayer</h2>
        <p>Enter the shared valley, where other players keep their own halls on the same map.</p>
        <div class="row"><button type="button" class="primary" id="menuMulti">Enter the valley</button></div>
      </article>
      <article class="mode-card" id="modeCampaign">
        <h2>Campaign</h2>
        <p>The parish papers are out of the filing cabinet. Ten chapters, east from the Calder Valley to Bradford, where ${LISTER_MILL_DIRECTORATE} still keeps the mill.</p>
        <div class="row"><button type="button" class="primary" id="menuCampaign">${S.cult && isCampaignSave(S.cult) ? 'Continue the papers' : 'Open the papers'}</button></div>
      </article>
    </div>
    <div class="desk-actions">
      <button type="button" id="menuSettings">Settings</button>
      <button type="button" id="menuTestRoom">Test Room</button>
      ${hall || S.enteredHall ? '<button type="button" id="menuBack">Back to the hall</button>' : ''}
    </div>`;
}
function testRoomHTML() {
  const setup = testRoomSeanceSetup();
  const site = setup.site;
  return `${sceneBanner('moor', 'The back room, taped shut')}
    <h1>Test Room</h1>
    <p class="desk-lead">Practice tables. Nothing here writes to the book, and there is no daily, approach, or cooldown lock.</p>
    <div class="test-grid">
      <article class="test-card" id="testSiegeCard">
        <h2>Siege the Altar</h2>
        <p>A practice 4×4 table on the pub pool cloth. Nothing is taken.</p>
        <div class="row"><button type="button" class="primary" id="testLaunchSiege">Play Siege the Altar</button></div>
      </article>
      <article class="test-card" id="testSeanceCard">
        <h2>Seance · Dowsing Ouija</h2>
        <p>Sit the board at ${esc(site?.name || 'Stoodley Pike')}, ${esc(site?.town || 'Todmorden')} and spell the spirit's name. Sample sitters are already chalked in.</p>
        <ul class="test-sitters small">${TEST_ROOM_SITTERS.map(s => `<li>${esc(s.name)} · Occult ${s.stats.occult}</li>`).join('')}</ul>
        <div class="row"><button type="button" class="primary" id="testLaunchSeance">Sit the Dowsing Ouija</button></div>
      </article>
    </div>
    <div class="desk-actions">
      <button type="button" id="testRoomMenu">Return to Menu</button>
      ${S.cult || S.enteredHall ? '<button type="button" id="testRoomBack">Back to the hall</button>' : ''}
    </div>`;
}
function settingsPageHTML() {
  const uv = uvDarkOn();
  const musicOff = isMusicMuted();
  const sfxOff = isSfxMuted();
  const polaroids = movingPolaroidsOn();
  const vol = Math.round(getMusicVolume() * 100);
  const src = S.geo?.meta?.sources || [];
  return `${sceneBanner('woods', 'The wireless and the book')}
    <h1>Settings</h1>
    <p class="desk-lead">The wireless, the blacklight, and the book. Nothing here changes the rules.</p>
    <div class="set-grid">
      <article class="set-card">
        <h2>Light</h2>
        <p class="small mute">Daylight is the stained paper. UV Dark inspects the same slips under a blacklight.</p>
        <button type="button" class="set-toggle" id="setDaylight" aria-pressed="${uv ? 'false' : 'true'}">Daylight</button>
        <button type="button" class="set-toggle" id="setUv" aria-pressed="${uv ? 'true' : 'false'}" style="margin-top:8px">UV Dark</button>
      </article>
      <article class="set-card">
        <h2>Wireless</h2>
        <p class="small mute">The hall theme stays quiet until you tap, then loops under the map and Siege the Altar.</p>
        ${musicToggleHTML()}
        <label for="setMusicVol">Music volume</label>
        <input id="setMusicVol" type="range" min="0" max="100" step="1" value="${vol}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${vol}">
        <button type="button" class="set-toggle" id="setSfx" aria-pressed="${sfxOff ? 'false' : 'true'}" style="margin-top:8px">${sfxOff ? 'Sound effects off' : 'Sound effects on'}</button>
      </article>
      <article class="set-card">
        <h2>Polaroids</h2>
        <p class="small mute">Some plates move when you look closer. Switch that off if the valley should stay still.</p>
        <button type="button" class="set-toggle" id="setPolaroids" aria-pressed="${polaroids ? 'true' : 'false'}">${polaroids ? 'Moving Polaroids on' : 'Moving Polaroids off'}</button>
      </article>
      <article class="set-card">
        <h2>Save and hall</h2>
        <p class="small mute">Copy the book, bring a book back, or start a new hall. A wipe does not come back.</p>
        <div class="row">
          <button type="button" id="exportMe">Copy my save (JSON)</button>
          <button type="button" id="importMe">Import a save</button>
        </div>
        <label for="importSaveText">Paste a copied save</label>
        <textarea id="importSaveText" rows="4" maxlength="200000" placeholder="Paste the JSON here"></textarea>
        <div class="row" style="margin-top:8px">
          <button type="button" id="settingsMenu">Return to Menu</button>
          <button type="button" id="settingsTestRoom">Test Room</button>
          <button type="button" class="wine" id="wipeHall">Start a new hall</button>
        </div>
      </article>
    </div>
    ${S.owner ? '<div class="box" style="margin-bottom:12px"><b>You keep the map.</b> Review spots, check coverage, import landmark lists, and add a test rival. <button class="primary" id="openAdminFromSettings">Open admin</button></div>' : ''}
    <h2>Credits and data</h2>
    <ul class="small">${src.map(s => `<li>${esc(s.name)}, via ${esc(s.via)}: ${esc(s.licence)}. ${esc(s.attribution)}.</li>`).join('')}<li>The map is drawn from those sets. No one else's tiles.</li></ul>
    <p class="tiny mute">Rules ${CONFIG.rulesVersion}${S.geo?.meta ? ` · region ${esc(S.geo.meta.regionVersion)}` : ''}</p>
    <div class="desk-actions"><button type="button" id="settingsClose">Close Settings</button></div>`;
}
function paintMenu() {
  const body = $('menuBody'); if (!body) return;
  body.innerHTML = menuHTML();
  bindSceneFades(body);
}
function paintSettings() {
  const body = $('settingsBody'); if (!body) return;
  body.innerHTML = settingsPageHTML();
  bindSceneFades(body);
  syncMusicToggles(body);
  syncThemeToggles(body);
  const uv = uvDarkOn();
  $('setDaylight')?.setAttribute('aria-pressed', uv ? 'false' : 'true');
  $('setUv')?.setAttribute('aria-pressed', uv ? 'true' : 'false');
  $('setDaylight')?.classList.toggle('on', !uv);
  $('setUv')?.classList.toggle('on', uv);
}
function paintTestRoom() {
  const body = $('testRoomBody'); if (!body) return;
  body.innerHTML = testRoomHTML();
  bindSceneFades(body);
}
function openTestRoom() {
  closeSheet();
  if ($('modal')?.classList.contains('on') && !S.testSeance) closeModal();
  S.testRoomOpen = true;
  S.menuOpen = false;
  S.settingsOpen = false;
  deskOpen('menuScreen', false);
  deskOpen('settingsScreen', false);
  setScene('moor', { lock: true });
  paintTestRoom();
  deskOpen('testRoomScreen', true);
}
function practiceSeanceActsHTML() {
  return `<div class="ouija-practice-acts" id="ouijaPracticeActs">
    <button type="button" class="primary" id="ouijaRunAgain">Run Again</button>
    <button type="button" id="ouijaNewWord">New Spirit</button>
    <button type="button" id="ouijaBackTestRoom">Back to Test Room</button>
  </div>`;
}
function bindPracticeSeanceActs() {
  $('ouijaRunAgain')?.addEventListener('click', () => openTestSeance({ reuseWord: true }));
  $('ouijaNewWord')?.addEventListener('click', () => openTestSeance({ reuseWord: false }));
  $('ouijaBackTestRoom')?.addEventListener('click', () => { closeModal(); openTestRoom(); });
}
function openTestSeance({ reuseWord = false } = {}) {
  const setup = testRoomSeanceSetup();
  const site = setup.site;
  const member = setup.sitter;
  if (!site || !member) { toast('The practice sitting is not chalked in.'); return; }
  S.testSeance = true;
  S.testRoomOpen = true;
  deskOpen('testRoomScreen', true);
  const occult = setup.occult;
  if (!reuseWord || !S.testSeanceWord) S.testSeanceWord = nextPracticeOuijaWord({ cult: S.cult || {}, members: S.members || [] });
  modal(ouijaSittingHTML({ siteName: site.name, sitterName: member.name, occult }));
  $('modal')?.classList.add('is-ouija');
  const showPractice = async r => {
    await new Promise(resolve => setTimeout(resolve, r?.success || r?.partial ? 420 : 980));
    const out = document.createElement('div');
    out.id = 'seanceResult';
    out.innerHTML = `${seanceResultHTML(r)}${practiceSeanceActsHTML()}`;
    $('ouijaSitting')?.append(out);
    bindPracticeSeanceActs();
    toast(r.ok ? `${r.success ? 'THE DARK ANSWERED' : (r.partial ? 'GOODBYE' : 'SEANCE BOTCHED')}: ${seanceMechanicalSummary(r)}` : r.msg);
    if (r.ok) playStampThwack();
  };
  startSeanceOuija({
    occult,
    siteName: site.name,
    sitterName: member.name,
    word: S.testSeanceWord,
    spirit: practiceSpiritForWord(S.testSeanceWord),
    cult: S.cult,
    members: S.members,
    onSettle: async sitting => practiceSeanceResult({ site, member, sitting }),
    onChase: chase => beginSpiritChase({
      spirit: chase.spirit || practiceSpiritForWord(chase.word),
      practice: true,
      onCaught: async () => {
        const r = practiceSeanceResult({ site, member, sitting: { outcome: 'held', word: chase.word, found: chase.found, omen: chase.omen, chaseCaught: true } });
        await showPractice(r);
      },
      onEscaped: async () => {
        const r = practiceSeanceResult({ site, member, sitting: { outcome: 'held', word: chase.word, found: chase.found, omen: chase.omen, chaseEscaped: true } });
        await showPractice(r);
      },
    }),
    onResult: showPractice,
  });
}

function beginSpiritChase({ spirit, onCaught, onEscaped } = {}) {
  stopSeanceOuija();
  startSpiritChase({
    spirit,
    onDone: async ({ caught }) => {
      if (caught) await onCaught?.(spirit);
      else await onEscaped?.(spirit);
    },
  });
}
function openMenu() {
  closeSheet();
  if ($('modal')?.classList.contains('on') && !S.cult) closeModal();
  S.menuOpen = true;
  S.settingsOpen = false;
  S.testRoomOpen = false;
  deskOpen('settingsScreen', false);
  deskOpen('testRoomScreen', false);
  setScene('moor', { lock: true });
  paintMenu();
  deskOpen('menuScreen', true);
}
function openSettings() {
  closeSheet();
  S.settingsOpen = true;
  S.testRoomOpen = false;
  deskOpen('testRoomScreen', false);
  setScene('woods', { lock: true });
  paintSettings();
  deskOpen('settingsScreen', true);
}
async function wipeHallAndRestart() {
  try {
    if (S.db && S.uid) {
      for (const m of S.members) await S.db.doc('members/' + m.id).delete();
      for (const c of S.chron) await S.db.doc(`chron/${S.uid}-${c.day}`).delete();
      await S.db.doc('cults/' + S.uid).delete();
    }
  } catch (e) { console.warn(e); }
  try { localStorage.removeItem('cv:demo-db'); } catch {}
  location.reload();
}
async function importHallSave(raw) {
  let data;
  try { data = JSON.parse(raw); } catch { toast('That is not a copied save.'); return; }
  if (!data?.cult || !S.db || !S.uid) { toast('That save has no hall in it.'); return; }
  const cult = { ...data.cult, id: S.uid };
  await S.db.doc('cults/' + S.uid).set(cult);
  for (const m of data.members || []) {
    if (!m?.id) continue;
    await S.db.doc('members/' + m.id).set({ ...m, owner: S.uid, hallId: S.uid });
  }
  for (const c of data.chronicle || []) {
    if (c?.day == null) continue;
    await S.db.doc(`chron/${S.uid}-${c.day}`).set({ ...c, uid: S.uid });
  }
  toast('The book is back on the table.');
  S.enteredHall = true;
  closeSettings();
  closeMenu();
}
function bindFrontDesk() {
  $('menuBtn')?.addEventListener('click', () => openMenu());
  $('settingsBtn')?.addEventListener('click', () => openSettings());
  $('statsPop')?.addEventListener('click', e => {
    if (e.target.closest('#statsSettings')) { S.statsOpen = false; renderResources(); openSettings(); }
  });
  $('menuBody')?.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'menuContinue' || b.id === 'menuBack') { enterHall(); return; }
    if (b.id === 'menuVsAi') { S.menuNote = ''; enterHall(); return; }
    if (b.id === 'menuVsAiFresh') {
      modal(`<h2>Start a fresh hall?</h2><p>This wipes ${esc(S.cult?.name || 'the hall')} and the chronicle. It does not come back.</p><button class="wine" id="freshGo">Wipe it and start again</button>`);
      $('delGo')?.remove();
      $('freshGo').onclick = () => { closeModal(); wipeHallAndRestart(); };
      return;
    }
    if (b.id === 'menuMulti') {
      if (!sharedValleyReady()) { S.menuNote = multiplayerNotice(); paintMenu(); return; }
      S.menuNote = '';
      enterHall();
      return;
    }
    if (b.id === 'menuCampaign') {
      S.campaign = true;
      ls.set('campaign', true);
      S.menuNote = '';
      if (S.cult && isCampaignSave(S.cult)) { enterHall(); return; }
      if (S.cult && !isCampaignSave(S.cult)) {
        modal(`<h2>Open the campaign papers?</h2><p>This hall was not founded on the campaign papers. Wipe it and start the expulsion, or go back to the hall.</p><button class="wine" id="campaignFresh">Wipe and open the papers</button>`);
        $('campaignFresh').onclick = () => { closeModal(); wipeHallAndRestart(); S.campaign = true; ls.set('campaign', true); };
        return;
      }
      closeMenu();
      S.enteredHall = true;
      onboarding();
      return;
    }
    if (b.id === 'menuSettings') { openSettings(); return; }
    if (b.id === 'menuTestRoom') { openTestRoom(); return; }
  });
  $('testRoomBody')?.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'testLaunchSiege') { openAltar(); return; }
    if (b.id === 'testLaunchSeance') { openTestSeance({ reuseWord: false }); return; }
    if (b.id === 'testRoomMenu') { closeTestRoom(); openMenu(); return; }
    if (b.id === 'testRoomBack') { closeTestRoom(); if (S.cult) enterHall(); else openMenu(); return; }
  });
  $('settingsBody')?.addEventListener('click', async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.id === 'setDaylight') { setUvDark(false); paintSettings(); return; }
    if (b.id === 'setUv') { setUvDark(true); paintSettings(); return; }
    if (b.dataset.themeToggle) { setTimeout(paintSettings, 0); return; }
    if (b.dataset.musicToggle) { setTimeout(paintSettings, 0); return; }
    if (b.id === 'setSfx') { setSfxMuted(!isSfxMuted()); paintSettings(); return; }
    if (b.id === 'setPolaroids') {
      setMovingPolaroids(!movingPolaroidsOn());
      if (!movingPolaroidsOn()) restLivingPlates();
      else watchLivingPlates();
      paintSettings();
      return;
    }
    if (b.id === 'exportMe') {
      if (!S.cult) { toast('There is no hall to copy yet.'); return; }
      copyText(JSON.stringify({ cult: S.cult, members: S.members, chronicle: S.chron }, null, 1));
      return;
    }
    if (b.id === 'importMe') { await importHallSave($('importSaveText')?.value || ''); return; }
    if (b.id === 'settingsMenu') { closeSettings(); openMenu(); return; }
    if (b.id === 'settingsTestRoom') { openTestRoom(); return; }
    if (b.id === 'settingsClose') { closeSettings(); if (!S.enteredHall && !S.cult && !freshStart) openMenu(); return; }
    if (b.id === 'openAdminFromSettings') { closeSettings(); closeMenu(); go('admin'); return; }
    if (b.id === 'wipeHall') {
      modal(`<h2>Start a new hall?</h2><p>This deletes the cult, the followers, and the chronicle. It does not come back.</p><button class="wine" id="wipeGo">Wipe the hall</button>`);
      $('wipeGo').onclick = () => { closeModal(); wipeHallAndRestart(); };
    }
  });
  $('settingsBody')?.addEventListener('input', e => {
    if (e.target.id !== 'setMusicVol') return;
    const pct = Math.max(0, Math.min(100, +e.target.value | 0));
    setMusicVolume(pct / 100);
    e.target.setAttribute('aria-valuenow', String(pct));
  });
}

// ---------- onboarding ----------
function foundingRolls(st) {
  const leader = leaderById(st.leaderId) || FOUNDING_LEADERS[0] || CULT_LEADERS[0];
  return E.rollFoundingSet(S.uid, leader.id, { rerollStat: st.rerollStat });
}
function leaderCardHTML(leader, selected) {
  const plate = leaderPortraitMember(leader);
  return `<button type="button" class="leader-card${selected ? ' is-on' : ''}${leader.mugshot ? ' mugshot' : ''}" data-leader="${esc(leader.id)}" aria-pressed="${selected ? 'true' : 'false'}">
    <span class="leader-plate">${portraitHTML(plate, { zoom: false, eager: true, living: true })}</span>
    <b>${esc(leader.name)}</b>
    <span class="tiny">${esc(leaderCaption(leader))}</span>
    <span class="tiny mute">${esc(leader.bio)}</span>
    <span class="tiny leader-play"><b>${esc(leader.styleName || '')}</b> ${esc(leader.play || '')}</span>
  </button>`;
}
function foundingStatLabel(stat) {
  return stat === 'cash' ? 'Starting Cash (£)' : STAT_LABELS[stat];
}
function emblemDraft(src = {}) {
  const colors = emblemColors(src);
  return { sigil: Number.isFinite(+src.sigil) ? (+src.sigil | 0) : 0, sigilBg: colors.bg, sigilFg: colors.fg, color: colors.bg };
}
function emblemCustomiserHTML(st, { previewSize = 80 } = {}) {
  const preview = { sigil: st.sigil, sigilBg: st.sigilBg, sigilFg: st.sigilFg, color: st.sigilBg };
  const swatch = (kind, hex, name, on) => `<button type="button" class="emblem-swatch" data-${kind}="${hex}" aria-label="${kind === 'bg' ? 'Background' : 'Foreground'} ${esc(name)}" title="${esc(name)}" aria-pressed="${on ? 'true' : 'false'}" style="background:${hex}"></button>`;
  return `<div class="emblem-preview" id="emblemPreview">${cultEmblem(preview, previewSize)}<div><b>${esc(sigilName(st.sigil))}</b><p class="tiny mute" style="margin:4px 0 0">The badge other halls will see.</p></div></div>
    <p>Cult symbol</p>
    <div class="sigil-grid">${SIGIL_LIBRARY.map(mark => `<button type="button" data-sig="${mark.id}" aria-pressed="${st.sigil === mark.id ? 'true' : 'false'}" aria-label="${esc(mark.name)}" title="${esc(mark.name)}">${cultEmblem({ ...preview, sigil: mark.id }, 34)}</button>`).join('')}</div>
    <p>Background</p>
    <div class="emblem-swatches" role="list">${EMBLEM_PALETTE.map(c => swatch('bg', c.hex, c.name, st.sigilBg === c.hex)).join('')}</div>
    <div class="row" style="align-items:center;gap:8px"><p style="margin:0">Foreground</p><span class="grow"></span><button type="button" class="emblem-swap" id="emblemSwap">Swap</button></div>
    <div class="emblem-swatches" role="list">${EMBLEM_PALETTE.map(c => swatch('fg', c.hex, c.name, st.sigilFg === c.hex)).join('')}</div>`;
}
function applyEmblemPick(st, btn) {
  if (btn.dataset.sig != null && btn.dataset.sig !== '') { st.sigil = +btn.dataset.sig; return true; }
  if (btn.dataset.bg) { st.sigilBg = btn.dataset.bg; st.color = btn.dataset.bg; return true; }
  if (btn.dataset.fg) { st.sigilFg = btn.dataset.fg; return true; }
  if (btn.id === 'emblemSwap') { const bg = st.sigilBg; st.sigilBg = st.sigilFg; st.sigilFg = bg; st.color = st.sigilBg; return true; }
  return false;
}
function openEmblemEditor() {
  if (!S.cult) return;
  const st = emblemDraft(S.cult);
  const draw = ({ keepScroll = false } = {}) => {
    modal(`<h2>Edit badge</h2><p class="small mute">Pick an occult mark, then the cloth and the ink.</p>${emblemCustomiserHTML(st, { previewSize: 72 })}<div class="row" style="margin-top:12px"><button type="button" id="badgeCancel">Leave it</button><span class="grow"></span><button type="button" class="primary" id="badgeSave">Keep this badge</button></div>`, { keepScroll });
    $('modalBody').onclick = async e => {
      const b = e.target.closest('button'); if (!b) return;
      if (applyEmblemPick(st, b)) { draw({ keepScroll: true }); return; }
      if (b.id === 'badgeCancel') { closeModal(); return; }
      if (b.id === 'badgeSave') {
        b.disabled = true;
        const r = await G.updateCultEmblem(S.db, S.uid, st);
        if (!r.ok) { toast(r.msg); b.disabled = false; return; }
        closeModal(); toast('The badge is changed.');
      }
    };
  };
  draw();
}
function onboarding() {
  const firstLeader = FOUNDING_LEADERS[0] || CULT_LEADERS[0];
  const st = {
    step: 0, leaderId: firstLeader.id, leaderName: foundingLeaderName(firstLeader), leaderStyle: firstLeader.style,
    rolled: { devotion: false, charm: false, menace: false, occult: false, cash: false },
    rerollStat: null, name: '', sigil: 0, sigilBg: '#8b1e1e', sigilFg: '#f6f1e3', color: '#8b1e1e', bio: '', lore: '',
    hq: S.campaign ? 'todmorden-calderdale' : 'halifax-calderdale', startingZone: S.campaign ? CAMPAIGN_START_ZONE : 'halifax', doctrine: 'knowledge',
    noticeAck: !S.campaign,
  };
  const stepIds = S.campaign ? ['leader', 'notice', 'roll', 'cult', 'doctrine'] : ['intro', 'leader', 'roll', 'cult', 'doctrine'];
  const draw = ({ keepScroll = false } = {}) => {
    const leader = leaderById(st.leaderId) || firstLeader;
    const rolls = foundingRolls(st);
    const allRolled = E.FOUNDING_STATS.every(k => st.rolled[k]);
    const rerollLeft = !st.rerollStat;
    const nextStat = E.FOUNDING_STATS.find(k => !st.rolled[k]) || null;
    const rollRows = E.FOUNDING_STATS.map(stat => {
      const done = !!st.rolled[stat];
      const row = rolls[stat];
      const canRoll = nextStat === stat;
      const canReroll = done && allRolled && rerollLeft;
      return `<div class="found-stat${done ? ' is-rolled' : ''}${canRoll ? ' is-next' : ''}" data-found-stat="${esc(stat)}">
        <div class="row">${statIconHTML(stat, 28)}<b>${esc(foundingStatLabel(stat))}</b><span class="grow"></span>${done ? `<b>${stat === 'cash' ? formatCash(row.value) : row.value}</b>` : '<span class="tiny mute">Not rolled</span>'}</div>
        ${done ? `<p class="tiny mute">${row.dice.map(d => `<span class="die">${d}</span>`).join('')} ${esc(row.expr)}${st.rerollStat === stat ? ' · rerolled' : ''}</p>` : ''}
        ${canRoll ? `<button type="button" class="primary" data-roll="${stat}">Roll ${esc(foundingStatLabel(stat))}</button>` : ''}
        ${canReroll ? `<button type="button" data-reroll="${stat}">Reroll ${esc(foundingStatLabel(stat))}</button>` : ''}
      </div>`;
    }).join('');
    const displayName = st.leaderName || foundingLeaderName(leader);
    const chosenStyle = st.leaderStyle || leader.style;
    const stylePlay = leaderPlay({ leaderId: leader.id, leaderStyle: chosenStyle, style: chosenStyle });
    const introHTML = `<h1>Cultivation</h1><p style="font-family:'IM Fell English',serif;font-size:21px">Rain on the streets. Mill chimneys against a sky the colour of a used tea towel. Calderdale and Huddersfield, about 1974, and a lot of people who will not quite say what they do on a Tuesday.</p>
       <p>You will lead a cult. You will visit historic spots, notice when a place has gone odd, recruit uneasy locals, and contest rival cults for the spots worth keeping. Four rival cults are already out there. They do not wait.</p>
       <p class="small mute">You start alone, on foot, on your home patch. Only the nearest places are clear. The rest of the sheet sits under fog until you walk or scout. Tap a clear spot and the party walks or rides there. Recruiting with a window notice still works, on the Hall tab.</p>
       ${S.mode === 'demo' ? '<p class="banner">This is a single-device demo. Nothing here is shared with another player.</p>' : ''}`;
    const leaderHTML = `<h2>Who leads the cult</h2><p class="small mute">Tap a face, write the name the parish will use, and keep or change the style.</p>
       <div class="leader-grid">${FOUNDING_LEADERS.map(l => leaderCardHTML(l, l.id === st.leaderId)).join('')}</div>
       <div class="box" style="margin-top:12px"><b>${esc(leader.name)}</b><p class="small" style="margin:6px 0 0">${esc(leader.bio)}</p><p class="tiny mute">${esc(leader.flavour)}${leader.mugshot ? ` Custody ref ${esc(leader.mugshot)}.` : ''}</p>
       <label for="leaderRename" class="leader-rename-label">Leader's name</label>
       <input id="leaderRename" class="leader-rename" maxlength="40" value="${esc(displayName)}" placeholder="Arthur Sutcliffe" autocomplete="off">
       <p class="leader-rename-label">Leader style</p>
       <div class="leader-styles" role="group" aria-label="Leader style">${LEADER_STYLES.map(s => `<button type="button" class="leader-style" data-leader-style="${esc(s.id)}" aria-pressed="${chosenStyle === s.id ? 'true' : 'false'}">${esc(s.name)}</button>`).join('')}</div>
       <p class="small leader-play" style="margin:8px 0 0"><b>${esc(stylePlay.styleName || leaderStyleMeta(chosenStyle)?.name || 'Leader')}</b> — ${esc(stylePlay.play || '')}</p></div>`;
    const rollHTML = `<h2>Roll the leader</h2>
       <p class="small mute">Five attributes, one at a time. ${S.campaign ? `${esc(displayName)} starts with a cellar spirit and one loyal follower.` : `${esc(displayName)} starts alone.`} You get exactly one reroll, on any single stat, including Starting Cash.</p>
       <p class="banner reroll-state" id="rerollState">${rerollLeft ? '1 reroll left' : 'Reroll used'}</p>
       <div class="found-stats">${rollRows}</div>
       ${allRolled ? `<p class="tiny mute">Locked numbers: Devotion ${rolls.devotion.value}, Charm ${rolls.charm.value}, Menace ${rolls.menace.value}, Occult ${rolls.occult.value}, Starting Cash ${formatCash(rolls.cash.value)}.</p>` : `<p class="tiny mute">Roll ${esc(foundingStatLabel(nextStat))} next.</p>`}`;
    const cultHTML = `<h2>Name the cult</h2><label for="cName">Cult name</label><input id="cName" maxlength="40" value="${esc(st.name)}" placeholder="e.g. The Tuesday Committee">
       ${emblemCustomiserHTML(st, { previewSize: 80 })}
       <label for="cBio" style="display:block;margin-top:10px">Public lore (rivals see this)</label><textarea id="cBio" maxlength="200" rows="2">${esc(st.bio || leader.bio)}</textarea>`;
    const doctrineHTML = `<h2>What you'll hold to</h2><p class="small mute">Start with one. More doctrine slots open as your cult rises in rank.</p><div class="list">${DOCTRINES.map(d => `<label class="row"><input type="radio" name="doc" value="${d.id}" ${st.doctrine === d.id ? 'checked' : ''} style="width:auto;min-height:0"><span><b>${d.name}</b><br><span class="small mute">${d.text}</span></span></label>`).join('')}</div>
       <label for="cLore" style="display:block;margin-top:8px">A private motto (optional, not scored)</label><input id="cLore" maxlength="200" value="${esc(st.lore)}">
       <label for="cHq" style="display:block;margin-top:10px">Starting town</label>
       <div class="list">${startingTownZones().map(z => `<label class="row"><input type="radio" name="zone" value="${z.id}" ${st.startingZone === z.id ? 'checked' : ''} style="width:auto;min-height:0"><span><b>${esc(z.name)}</b><br><span class="small mute">${esc(z.blurb)}</span></span></label>`).join('')}</div>
       <p class="tiny mute">You begin with a few nearby places clear of fog. Neighbouring towns stay sealed until you meet their milestones, and the rest of the sheet stays under fog until you walk or scout. Bradford stays the last chapter.</p>`;
    const byId = { intro: introHTML, leader: leaderHTML, notice: expulsionNoticeHTML(displayName), roll: rollHTML, cult: cultHTML, doctrine: doctrineHTML };
    const stepId = stepIds[st.step] || stepIds[0];
    const wide = stepId === 'leader' || stepId === 'cult';
    const maxW = stepId === 'leader' ? '920px' : stepId === 'cult' ? '640px' : stepId === 'notice' ? '620px' : '560px';
    setScene(stepId === 'intro' || stepId === 'notice' ? 'moor' : 'alley', { lock: true });
    const nextLabel = st.step === stepIds.length - 1 ? 'Create the cult' : stepId === 'intro' || stepId === 'notice' ? 'Come in' : 'Next';
    modal(`<div style="max-width:${maxW};margin:0 auto">${stepId === 'intro' ? sceneBanner('moor', 'Come in out of the rain') : ''}${byId[stepId]}<div class="row" style="margin-top:16px">${st.step ? '<button id="obBack">Back</button>' : ''}<span class="grow"></span><button class="primary" id="obNext">${nextLabel}</button></div><p class="tiny mute">Step ${st.step + 1} of ${stepIds.length}</p></div>`, { keepScroll, wide });
    $('modalX').hidden = true;
    const grab = () => { st.name = $('cName')?.value ?? st.name; st.bio = $('cBio')?.value ?? st.bio; st.lore = $('cLore')?.value ?? st.lore; const z = document.querySelector('[name=zone]:checked'); if (z) { st.startingZone = z.value; st.hq = zoneById(z.value).hq; } const d = document.querySelector('[name=doc]:checked'); if (d) st.doctrine = d.value; const renamed = $('leaderRename')?.value; if (renamed != null) st.leaderName = renamed.trim() || foundingLeaderName(leader); const styleBtn = document.querySelector('[data-leader-style][aria-pressed="true"]'); if (styleBtn) st.leaderStyle = styleBtn.dataset.leaderStyle; };
    $('modalBody').onclick = async e => {
      const pick = e.target.closest('[data-leader]');
      if (pick) { grab(); st.leaderId = pick.dataset.leader; const next = leaderById(st.leaderId); st.leaderName = foundingLeaderName(next) || st.leaderName; st.leaderStyle = next?.style || st.leaderStyle; st.rolled = { devotion: false, charm: false, menace: false, occult: false, cash: false }; st.rerollStat = null; draw({ keepScroll: true }); return; }
      const stylePick = e.target.closest('[data-leader-style]');
      if (stylePick) { grab(); st.leaderStyle = stylePick.dataset.leaderStyle; draw({ keepScroll: true }); return; }
      const rollBtn = e.target.closest('[data-roll]');
      if (rollBtn) { st.rolled[rollBtn.dataset.roll] = true; draw({ keepScroll: true }); return; }
      const rerollBtn = e.target.closest('[data-reroll]');
      if (rerollBtn && !st.rerollStat) { st.rerollStat = rerollBtn.dataset.reroll; draw({ keepScroll: true }); return; }
      const b = e.target.closest('button'); if (!b) return;
      if (applyEmblemPick(st, b)) { grab(); draw({ keepScroll: true }); return; }
      if (b.id === 'obBack') { grab(); st.step--; draw(); }
      if (b.id === 'obNext') {
        grab();
        if (stepId === 'leader' && !leaderById(st.leaderId)) return toast('Pick a leader.');
        if (stepId === 'leader' && String(st.leaderName || '').trim().length < 2) return toast('The leader needs a name.');
        if (stepId === 'roll' && !E.FOUNDING_STATS.every(k => st.rolled[k])) return toast('Roll each attribute before you go on.');
        if (stepId === 'cult' && st.name.trim().length < 3) return toast('The cult name needs at least three letters.');
        if (st.step < stepIds.length - 1) { st.step++; draw(); return; }
        b.disabled = true; b.textContent = 'Creating the cult…';
        st.campaign = !!S.campaign;
        const r = await G.createCult(S.db, S.uid, st, now());
        if (!r.ok) { toast(r.msg); b.disabled = false; return; }
        S.enteredHall = true; $('modalX').hidden = false; closeModal();
        S.cult = r.cult;
        S.members = await G.membersOf(S.db, S.uid);
        S.pos = null;
        try { localStorage.removeItem('cv:mapPos'); } catch {}
        try {
          await G.ensureFogSave(S.db, S.uid, allAnchors());
          S.cult = await G.getCult(S.db, S.uid);
        } catch (e) { console.warn(e); }
        ensurePartyPos();
        S.mapHomeFocused = false;
        if (st.campaign) {
          toast(`${st.name} is founded west of Halifax, with a cellar spirit and one loyal follower.`);
          openChapterBriefing();
        } else {
          toast(`${st.name} is founded. ${st.leaderName || leader.shortName} starts alone, with ${formatCash(r.cult.attrs.resources)} in the tin.`);
        }
        go('cult');
      }
    };
  };
  draw();
}

export function showOnMap(a) { go('map'); requestAnimationFrame(() => { map.resize(); map.centerOn(a.E, a.N, DISPATCH_FIND_ZOOM); S.focus = a; map.dirty = true; }); }
// ---------- routing & rendering ----------
const TABS = ['map', 'cult', 'yard', 'cards', 'rivals', 'chronicle', 'admin'];
function go(tab) {
  if (!TABS.includes(tab) || (tab === 'admin' && !S.owner)) tab = 'map';
  if (tab === 'cult') S.hallSubpage = 'hub';
  S.tab = tab; S.statsOpen = false; if (location.hash.slice(1) !== tab) history.replaceState(null, '', '#' + tab);
  document.body.dataset.tab = tab;
  document.querySelectorAll('.view').forEach(v => v.classList.toggle('on', v.id === 'v-' + tab));
  document.querySelectorAll('#tabs button').forEach(b => b.dataset.tab === tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  applyTabScene();
  renderAll(); if (tab === 'map') { map?.resize(); maybeFocusStart(); }
}
$('tabs').onclick = e => { const b = e.target.closest('button'); if (b) go(b.dataset.tab); };
addEventListener('hashchange', () => go(location.hash.slice(1)));
let rq = 0;
function dispatchItems() {
  const items = happeningDispatchItems(currentHappenings(), {
    window: E.happeningWindow(now()),
    placeFor: h => {
      const a = anchorById(h.anchorId);
      return a ? spotPlace(a) : 'a building on the map';
    },
    textFor: (h, place) => E.happeningText(h, place),
    dismissed: S.dispatchDismissed,
  });
  for (const note of (S.rivalMeta?.notices || []).filter(n => n?.text)) {
    items.push({ id: 'note:' + (note.by || '') + ':' + note.text, kind: 'note', title: (note.by || 'Another cult') + '.', text: note.text });
  }
  items.push(...hiddenDispatchItems(S.cult, { dismissed: S.dispatchDismissed }));
  return items.filter(item => !S.dispatchDismissed.has(item.id));
}
function shownDispatch() {
  const items = dispatchItems();
  const shown = currentDispatchItem(items, S.dispatchIndex);
  S.dispatchIndex = shown.index;
  return { items, item: shown.item };
}
function jumpDispatchToMap() {
  const { item } = shownDispatch();
  const id = dispatchJumpAnchorId(item);
  if (!id) return false;
  const a = playableAnchors().find(x => x.id === id) || anchorById(id);
  if (!a) return false;
  closeSheet();
  showOnMap(a);
  return true;
}
function shortMapChrome() {
  const mapBox = $('v-map')?.getBoundingClientRect();
  return (mapBox?.height || window.innerHeight) < 520 || window.innerHeight < 700;
}
export function renderTicker() {
  const el = $('ticker'); if (!el) return;
  const items = dispatchItems();
  if (!items.length || !S.cult) { el.hidden = true; el.innerHTML = ''; return; }
  const hap = items.find(i => i.kind === 'hap');
  if (hap) {
    const w = E.happeningWindow(now());
    if (hapSeen !== w) { hapSeen = w; }
  }
  const shown = currentDispatchItem(items, S.dispatchIndex);
  S.dispatchIndex = shown.index;
  const item = shown.item;
  const collapsed = shortMapChrome() && !S.dispatchOpen;
  const canJump = !!dispatchJumpAnchorId(item);
  el.hidden = false;
  el.innerHTML = collapsed
    ? `<button type="button" class="dispatch-badge" id="dispatchBadge">${items.length} dispatch${items.length === 1 ? '' : 'es'}</button>`
    : `<div class="dispatch-card" id="dispatchCard"${canJump ? ` data-anchor-id="${esc(item.anchorId)}"` : ''}>
        <button type="button" class="dispatch-body" id="${item.kind === 'hap' || item.kind === 'hidden' ? 'hapBtn' : 'noteBtn'}"${canJump ? ' aria-label="Find this place on the map"' : ''}><b>${esc(item.title)}</b> ${esc(item.text)}</button>
        <div class="dispatch-actions">
          ${canJump ? '<button type="button" class="dispatch-find" id="dispatchFind" aria-label="Find this place on the map">Find</button>' : ''}
          ${items.length > 1 ? '<button type="button" id="dispatchCycle" aria-label="Next dispatch">›</button>' : ''}
          <button type="button" id="dispatchX" aria-label="Dismiss dispatch">×</button>
        </div>
      </div>`;
}
function digestLineHTML(d) {
  const text = String(d?.text || '');
  const m = /^(.*) \(([^)]+)\)\.$/.exec(text);
  if (!m) return `<div class="small digest-line">${esc(text)}</div>`;
  const fx = m[2].split(', ').map(part => esc(part).replace(/ /g, '&nbsp;')).join(', ');
  return `<div class="small digest-line">${esc(m[1])}.<span class="digest-fx">(${fx}).</span></div>`;
}
function maybeDigest() {
  const meta = S.rivalMeta;
  if (!meta?.digest?.length || !S.cult) return;
  if (ls.get('digestSeen') === meta.digestTick) return;
  if ($('modal').classList.contains('on') || S.menuOpen || S.settingsOpen) return;
  ls.set('digestSeen', meta.digestTick);
  setScene('moor', { lock: true });
  modal(`${sceneBanner('moor', 'See rival cults')}<h2>While you were away…</h2><div class="list digest-list">${meta.digest.map(d => digestLineHTML(d)).join('')}</div><p class="tiny mute">Rival actions while you were away are capped: they can take one spot and recruit one wavering follower, then they stop.</p><button class="primary" id="digestOk">See rival cults</button>`);
  $('digestOk').onclick = () => { closeModal(); go('rivals'); };
}
export function renderAll() {
  cancelAnimationFrame(rq);
  rq = requestAnimationFrame(() => {
    renderHeader(); renderLegend(); renderTicker(); if (map) map.dirty = true;
    renderTravelBadge();
    renderScoutFogBtn();
    maybeDigest();
    if (S.tab === 'cult') renderCult(); if (S.tab === 'yard') renderYard(); if (S.tab === 'cards') renderCards(); if (S.tab === 'rivals') renderRivals(); if (S.tab === 'chronicle') renderChron(); if (S.tab === 'admin') renderAdmin();
    if (S.menuOpen) paintMenu();
    bindSceneFades($('main'));
    const n = S.chTo.filter(c => c.status === 'pending').length; const rb = document.querySelector('[data-tab=rivals]'); rb.lastChild.textContent = n ? `Rivals (${n})` : 'Rivals';
  });
}
$('adminBody').addEventListener('click', e => adminClick(e));
$('adminBody').addEventListener('change', e => adminChange(e));

async function tick() {
  if (!S.cult) return;
  try {
    const r = await G.lifeTick(S.db, S.uid, now(), allAnchors());
    if (r?.died?.length) toast(`${r.died.map(m => m.name).join(', ')} have died.`);
    if (r?.away > 1) toast(`You're back. ${r.away} days, and the cult carried on without you.`);
    if (r?.raids?.length) toast(r.raids[r.raids.length - 1].note);
    if (r?.upkeep?.short) toast(P.UPKEEP_SHORT_LINE);
    else if (r?.upkeep?.paid) toast(`Weekly upkeep: ${formatCash(r.upkeep.paid)} for rates, tea and biscuits, and fuel.`);
    if (r?.departments?.notes?.length) toast(r.departments.notes[0]);
    if (S.cult?.hiddenSpotsFound && !S.cult?.hiddenNoticeAck) renderTicker();
    if (r?.towns?.cash) toast(`Held mill towns brought ${formatCash(r.towns.cash)}.`);
    if (r?.jobs?.returned?.length) toast(r.jobs.returned[r.jobs.returned.length - 1].line);
    S.cult = await G.getCult(S.db, S.uid);
    maybeShowHeatInspection();
    await G.sweepExpired(S.db, S.uid, now());
  } catch (e) { console.warn(e); }
}

// ---------- boot ----------
async function loadGeo() {
  const res = await fetch('data/geo.json'); const total = Number(res.headers.get('content-length')) || 410000; const rd = res.body.getReader(); let got = 0; const parts = [];
  for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; $('hSub').textContent = `Loading the map… ${Math.min(99, Math.round(got / total * 100))}%`; }
  return JSON.parse(new TextDecoder().decode(await new Blob(parts).arrayBuffer()));
}
async function connect() {
  const cl = window.claude;
  if (cl?.use) {
    const timeout = new Promise(r => setTimeout(() => r(null), 15000));
    const db = await Promise.race([cl.use('db'), timeout]);
    const user = db && await Promise.race([cl.use('user'), timeout]);
    const uid = user && await user.id();
    if (db && uid) { S.db = db; S.uid = uid; S.owner = (await user.isOwner()) ?? false; S.mode = 'shared'; return; }
  }
  S.db = createMemoryDB({ persistKey: 'cv:demo-db' }); S.uid = 'demo-player'; S.owner = true; S.mode = 'demo';
}
function subscribe() {
  const db = S.db; const onErr = e => { console.warn(e); toast('Lost connection to the shared world. Showing what was last loaded.'); };
  db.collection('cults').onSnapshot(q => { S.cults = Object.fromEntries(q.docs.map(d => [d.id, d.data()])); const had = !!S.cult; S.cult = S.cults[S.uid] || null; if (S.cult) { ensurePartyPos(); ensureFogNow(); } if (!q.metadata.fromCache) { const first = !S.cultsLoaded; S.cultsLoaded = true; if (!S.cult && !$('modal').classList.contains('on') && (freshStart || S.enteredHall) && !S.menuOpen) onboarding(); if (first || !had) tick(); if (S.cult && (first || !had)) syncRivalsSafe(); } renderAll(); if (S.cult && !had) maybeFocusStart(); }, onErr);
  db.collection('members').where('owner', '==', S.uid).onSnapshot(q => { S.members = q.docs.map(d => d.data()); renderAll(); }, onErr);
  db.collection('anomalies').onSnapshot(q => { S.anomalies = Object.fromEntries(q.docs.map(d => [d.id, d.data()])); renderAll(); }, onErr);
  db.collection('challenges').where('from', '==', S.uid).onSnapshot(q => { S.chFrom = q.docs.map(d => d.data()); renderAll(); }, onErr);
  db.collection('challenges').where('to', '==', S.uid).onSnapshot(q => { const before = new Set(S.chTo.filter(c => c.status === 'pending').map(c => c.id)); S.chTo = q.docs.map(d => d.data()); const nw = S.chTo.filter(c => c.status === 'pending' && !before.has(c.id)); if (nw.length && S.cultsLoaded && before.size >= 0 && S._chToLoaded) toast(`${cultName(nw[0].from)} has challenged you. See Rivals › Challenges.`); S._chToLoaded = true; renderAll(); }, onErr);
  db.collection('chron').where('uid', '==', S.uid).onSnapshot(q => { S.chron = q.docs.map(d => d.data()); renderAll(); }, onErr);
  db.doc('config/review').onSnapshot(s => { S.review = s.exists ? { anchors: {}, extra: {}, ...s.data() } : { anchors: {}, extra: {} }; renderAll(); }, onErr);
  db.collection('heritage').onSnapshot(q => { S.heritage = q.docs.flatMap(d => d.data().sites || []); renderAll(); }, onErr);
  db.collection('turf').onSnapshot(q => { S.turf = Object.fromEntries(q.docs.map(d => [d.id, d.data()])); renderAll(); }, onErr);
  db.doc('config/rivals').onSnapshot(s => { S.rivalMeta = s.exists ? s.data() : null; renderAll(); }, onErr);
}
async function syncRivalsSafe() {
  if (!S.db || !S.geo || S._syncing) return;
  S._syncing = true;
  try { await G.syncRivals(S.db, S.uid, liveAnchorRecords(), now()); }
  catch (e) { console.warn(e); }
  finally { S._syncing = false; }
}
(async () => {
  if (freshStart) { try { await wipeIndexedSave(typeof indexedDB !== 'undefined' ? indexedDB : null); } catch {} }
  try { S.geo = await loadGeo(); } catch (e) { $('hSub').textContent = 'The map failed to load. Reload and try again.'; return; }
  try { await loadManifest(); } catch (e) { toast('Portraits failed to load. Names will have to do.'); }
  preloadBackdrops();
  setScene('moor');
  refreshSettlementList();
  map = new MapView($('mapc'), S.geo, { state: mapState, startView: mapStartView, onAnchor: goToAnchor, onGarage: goToGarage, onTombola: openTombolaEvent, onSeance: openSeanceSite, onHq: goToHq, onZone: zoneSheet, onEmpty: walkToPoint });
  renderChips(); renderLegend();
  $('hSub').textContent = 'Loading other cults…';
  await connect();
  try { await migrateSavedAnchors(S.db, knownAnchorRecords(), S.uid); } catch (e) { console.warn(e); }
  try { await migrateSavedCash(S.db); } catch (e) { console.warn(e); }
  try { if (S.uid) await G.migrateHallSave(S.db, S.uid, now(), knownAnchorRecords()); } catch (e) { console.warn(e); }
  try { if (S.uid) await G.ensureFogSave(S.db, S.uid, knownAnchorRecords()); } catch (e) { console.warn(e); }
  subscribe();
  syncRivalsSafe();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  bindAltar({ S, toast, now, liveAnchors: liveAnchorRecords });
  bindContestTips();
  bindSeanceTips();
  initMusic();
  syncMusicToggles();
  initTheme();
  syncThemeToggles();
  bindFrontDesk();
  startValleyClock();
  window.__cv = { S, map, anchorSheet, goToAnchor, goToGarage, garageSheet, openGarageCard, startTravel, finishTravel, travelTo, walkToPoint, walkSheet, playableAnchors, playableGarages, currentHappenings, openContest, openParishBoard, openWhist: openAltar, openAltar, ensurePartyPos, renderYard, renderCult, renderHall, openDepartmentPicker, playStampThwack, scoutFogSheet, cultFog, maybeDiscoverNearbyGarages, openMenu, openSettings, closeMenu, closeSettings, openTestRoom, closeTestRoom, openTestSeance, openTombolaEvent, openSeanceSite, openHeatInspectionModal, expulsionNoticeHTML, openChapterBriefing, maybeShowHeatInspection, seanceOuijaDebug, spiritChaseDebug, spiritChaseLive };
  go(location.hash.slice(1) || 'map');
  if (freshStart) { S.enteredHall = true; if (!S.cult && S.cultsLoaded) onboarding(); }
  else openMenu();
  setInterval(() => { map.dirty = true; renderHeader(); }, 30000);
  setInterval(tick, 5 * 60000);
  setInterval(syncRivalsSafe, 60000);
  setTimeout(() => { if (!S.cultsLoaded) toast('The shared game data is slow to load. What you can see may be out of date.'); }, 10000);
  addEventListener('resize', () => { if (S.tab === 'map') renderTicker(); });
  document.getElementById('main').addEventListener('click', e => {
    if (e.target.closest('#dispatchX')) {
      const items = dispatchItems();
      const item = items[S.dispatchIndex] || items[0];
      if (item) S.dispatchDismissed.add(item.id);
      if (item?.kind === 'hidden' && S.db && S.uid) G.ackHiddenNotice(S.db, S.uid).catch(() => {});
      S.dispatchIndex = 0;
      renderTicker();
      return;
    }
    if (e.target.closest('#dispatchCycle')) {
      const items = dispatchItems();
      S.dispatchIndex = nextDispatchIndex(items, S.dispatchIndex);
      renderTicker();
      return;
    }
    if (e.target.closest('#dispatchBadge')) { S.dispatchOpen = true; renderTicker(); return; }
    if (e.target.closest('#dispatchFind') || e.target.closest('#hapBtn')) { jumpDispatchToMap(); return; }
    if (e.target.closest('#noteBtn')) { go('rivals'); return; }
  });
})();
