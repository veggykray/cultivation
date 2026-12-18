// Cultivation — app shell, views and wiring.
import { CONFIG, DOCTRINES, ROOMS, ARCHETYPES, ROLES } from './config.js';
import * as E from './engine.js';
import * as G from './game.js';
import { createMemoryDB } from './memdb.js';
import { MapView } from './map.js';
import { portraitSVG, sigilSVG, tierIconSVG, SIGILS } from './art.js';
import { loadPortraits } from './portraits.js';
import { renderAdmin, adminClick, adminChange } from './admin.js';

const $ = id => document.getElementById(id);
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ls = { get(k, d) { try { const v = localStorage.getItem('cv:' + k); return v == null ? d : JSON.parse(v); } catch { return d; } }, set(k, v) { try { localStorage.setItem('cv:' + k, JSON.stringify(v)); } catch {} } };

export const S = {
  geo: null, db: null, uid: null, owner: false, mode: 'loading', cult: null, cultsLoaded: false,
  members: [], cults: {}, anomalies: {}, chFrom: [], chTo: [], chron: [], review: { anchors: {}, extra: {} }, heritage: [],
  pos: null, devPosMode: false, clockDays: ls.get('clockDays', 0), tiersOn: new Set(CONFIG.tiers.map(t => t.id)), readyOnly: false,
  showCandidates: false, tab: 'map', cardFilter: 'active', cardSort: 'power', rivalsTab: 'rivals', chronTab: 'log', favs: new Set(ls.get('favs', [])),
  lastResult: null, adminState: { sett: '' },
};
export const now = () => Date.now() + S.clockDays * E.DAY;
export const today = () => E.worldDay(now());
let map;

// ---------- small UI kit ----------
export function toast(msg, ms = 3800) { const d = document.createElement('div'); d.className = 'toast'; d.textContent = msg; $('toasts').append(d); setTimeout(() => d.remove(), ms); }
export function sheet(html) { $('sheetBody').innerHTML = html; $('sheet').classList.add('on'); $('sheetBack').classList.add('on'); }
export function closeSheet() { $('sheet').classList.remove('on'); $('sheetBack').classList.remove('on'); S.focus = null; map && (map.dirty = true); }
export function modal(html) { $('modalBody').innerHTML = html; $('modal').classList.add('on'); $('modal').scrollTop = 0; }
export function closeModal() { $('modal').classList.remove('on'); $('modalBody').innerHTML = ''; }
$('sheetBack').onclick = closeSheet; $('sheetX').onclick = closeSheet; $('modalX').onclick = () => { closeModal(); if (!S.cult && S.cultsLoaded && S.mode !== 'loading') onboarding(); };
addEventListener('keydown', e => { if (e.key === 'Escape') { if ($('modal').classList.contains('on') && S.cult) closeModal(); else closeSheet(); } });
export async function copyText(t) { try { await navigator.clipboard.writeText(t); toast('Copied.'); } catch { modal(`<h3>Copy this</h3><textarea rows="14" readonly>${esc(t)}</textarea>`); } }
const fmtDur = ms => { if (ms <= 0) return 'now'; const d = Math.floor(ms / E.DAY), h = Math.floor(ms % E.DAY / 3600e3), m = Math.floor(ms % 3600e3 / 60e3); return d ? `${d}d ${h}h` : h ? `${h}h ${m}m` : `${m}m`; };
const sett = id => S.geo.settlements.find(s => s.id === id);
const settName = id => sett(id)?.name || 'Unknown';
const cultName = uid => S.cults[uid]?.name || (uid === S.uid ? S.cult?.name : 'A rival cult');
const tier = id => E.tierById(id);
const living = () => S.members.filter(m => m.status !== 'deceased');
const STATS = [['devotion', 'Dev', 'Devotion'], ['charm', 'Chm', 'Charm'], ['menace', 'Men', 'Menace'], ['occult', 'Occ', 'Occult']];
const STAT_NAME = { devotion: 'Devotion', charm: 'Charm', menace: 'Menace', occult: 'Occult', loyalty: 'Devotion', charisma: 'Charm', strength: 'Menace', cunning: 'Occult' };
const HOODED = new Set(['Pew-Opener', 'Tea-Leaf', 'Wire-Listener']);
function portraitHTML(m, rarity, opts = {}) {
  const tierId = CONFIG.tiers.some(t => t.id === (rarity || m?.rarity)) ? (rarity || m.rarity) : 'common';
  const seed = m?.seed || m?.portraitId || m?.portrait || 'plate';
  const path = m?.portraitPath || '';
  const cap = opts.caption ?? tier(tierId).name;
  const hood = opts.hood ?? HOODED.has(m?.role);
  if (!path) {
    const svgSeed = typeof m?.portrait === 'number' ? m.portrait : E.hash(String(seed));
    return `<div class="polaroid frame-${tierId}">${portraitSVG(svgSeed, tierId, hood)}<span class="cap">${esc(cap)}</span></div>`;
  }
  const alt = m?.name ? `Polaroid of ${m.name}` : 'Polaroid portrait';
  return `<div class="polaroid frame-${tierId}"><img src="${esc(path)}" alt="${esc(alt)}" loading="lazy" data-portrait-fallback="${esc(String(seed))}" data-fallback-rarity="${tierId}" data-fallback-hood="${hood ? '1' : ''}"><span class="cap">${esc(cap)}</span></div>`;
}
function statsRow(m) {
  const s = E.memberStats(m);
  return `<span class="stats">${STATS.map(([k, short, full]) => `<span class="${s[k] > 10 ? 'stat-hot' : ''}" title="${full}">${short} <b>${s[k]}</b></span>`).join('')}</span>`;
}
function statBars(m) {
  const s = E.memberStats(m);
  const cap = Math.max(1, E.statCapFor(m.rarity));
  return STATS.map(([k, , full]) => {
    const v = s[k];
    return `<div class="attr${v > 10 ? ' stat-hot' : ''}"><span class="small">${full}</span><span class="bar"><i style="width:${Math.min(100, (v / cap) * 100)}%"></i></span><b>${v}</b></div>`;
  }).join('');
}
function traitsBlock(m) {
  const perks = (m.perks || []).map(p => `<div class="perk"><b>${esc(p.name)}</b> <span class="tiny mute">${esc(p.scale || 'perk')}</span><br><span class="small">${esc(p.text)}</span></div>`).join('');
  const libs = (m.liabilities || []).map(p => `<div class="liability"><b>${esc(p.name)}</b> <span class="tiny mute">liability</span><br><span class="small">${esc(p.text)}</span></div>`).join('');
  if (!perks && !libs && m.ability) return `<p class="small"><b>Knack:</b> ${esc(m.ability)}</p>`;
  return perks + libs;
}
addEventListener('error', e => {
  const img = e.target;
  if (!(img instanceof HTMLImageElement) || img.dataset.portraitFallback == null || img.dataset.fell) return;
  img.dataset.fell = '1';
  const frame = img.parentElement;
  if (!frame) return;
  const cap = frame.querySelector('.cap');
  const svg = portraitSVG(E.hash(String(img.dataset.portraitFallback)), img.dataset.fallbackRarity || 'common', img.dataset.fallbackHood === '1');
  frame.innerHTML = svg + (cap ? cap.outerHTML : '<span class="cap">Plate spoiled</span>');
}, true);

// ---------- anchors (approved neutral outdoor positions) ----------
export function allAnchors() {
  const base = S.geo.anchors.concat(Object.values(S.review.extra || {}));
  return base.map(a => { const rv = S.review.anchors[a.id]; return rv?.dE || rv?.dN ? { ...a, E: a.E + (rv.dE || 0), N: a.N + (rv.dN || 0), review: rv } : { ...a, review: rv }; });
}
function playableAnchors() {
  const t = now();
  return allAnchors().filter(a => a.review?.s === 'approved' || (S.owner && S.showCandidates && !a.review)).map(a => ({ ...a, unreviewed: a.review?.s !== 'approved', st: E.anomalyState(a.id, S.anomalies[a.id], t) }));
}
function visibleAnchors() { return playableAnchors().filter(a => (a.st.ready ? S.tiersOn.has(a.st.tier.id) : !S.readyOnly)); }

// ---------- header ----------
function renderHeader() {
  const c = S.cult; const b = [];
  if (S.mode === 'demo') b.push('<span class="pill dev" title="Single-device demo: not shared with other players">Demo</span>');
  if (S.clockDays) b.push(`<span class="pill dev" title="Development clock">+${S.clockDays}d</span>`);
  if (S.pos?.dev) b.push('<span class="pill dev" title="Development position">DEV pos</span>');
  $('hBadges').innerHTML = b.join('');
  if (!c) { $('hSigil').innerHTML = sigilSVG(0, '#6b5f4b', 34); return; }
  $('hSigil').innerHTML = sigilSVG(c.sigil, c.color, 34); $('hName').textContent = c.name;
  const used = c.lastActionDay === today();
  const midnight = (today() + 1) * E.DAY + CONFIG.worldEpoch;
  $('hSub').textContent = `Rank ${E.rankOf(c.xp)} · ${c.attrs.resources} in the tin · ${used ? 'Job done, another in ' + fmtDur(midnight - now()) : 'A job going spare'}`;
}

// ---------- map ----------
function renderLegend() {
  const open = $('legend').querySelector('details')?.open ?? matchMedia('(min-width:700px)').matches;
  $('legend').innerHTML = `<details ${open ? 'open' : ''}><summary>Key</summary><div class="row" style="gap:8px;padding-bottom:6px">${CONFIG.tiers.map(t => `<span class="row" style="gap:3px">${tierIconSVG(t, 14)}${t.name}</span>`).join('')}<span class="row" style="gap:3px"><svg width="14" height="14" viewBox="0 0 20 20"><circle cx="10" cy="10" r="6" fill="#120f0c" stroke="#8f8068" stroke-width="2"/></svg>Resting</span><span class="row" style="gap:3px"><svg width="12" height="14" viewBox="0 0 20 22"><path d="M10 20 1 8V1h18v7z" fill="#8e2a3a"/></svg>Rival HQ</span></div></details>`;
  const nA = playableAnchors().length;
  if (!nA) $('legend').innerHTML += `<div class="tiny" style="margin-top:4px;color:#ffd7c4">No approved spots yet.${S.owner ? ' Settings › Admin is where the pavement gets a yes.' : ' The keeper of the map is still walking the candidates.'}</div>`;
}
function renderChips() {
  $('chips').innerHTML = CONFIG.tiers.map(t => `<button class="chip" data-tier="${t.id}" aria-pressed="${S.tiersOn.has(t.id)}">${tierIconSVG(t, 13)}${t.name}</button>`).join('') + `<button class="chip" data-ready="1" aria-pressed="${S.readyOnly}">Ready only</button>`;
}
$('chips').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.tier) { S.tiersOn.has(b.dataset.tier) ? S.tiersOn.delete(b.dataset.tier) : S.tiersOn.add(b.dataset.tier); } else S.readyOnly = !S.readyOnly; renderChips(); map.dirty = true; };
function mapState() {
  const hq = {};
  for (const c of Object.values(S.cults)) { const s = sett(c.hq); if (!s || (S.cult?.blocked || []).includes(c.uid)) continue; (hq[s.id] ||= { E: s.E, N: s.N, n: 0, ids: [], mine: false }); hq[s.id].n++; hq[s.id].ids.push(c.uid); if (c.uid === S.uid) hq[s.id].mine = true; }
  return { anchors: visibleAnchors(), hqs: Object.entries(hq).map(([id, h]) => ({ ...h, id })), pos: S.pos, focus: S.focus };
}
function anchorSheet(a) {
  a = playableAnchors().find(x => x.id === a.id) || a; S.focus = a; map.dirty = true;
  const st = a.st, t = st.tier, d = S.pos ? Math.round(E.dist(S.pos, a)) : null;
  const inRange = d != null && d <= (a.radius || CONFIG.claimRadiusM);
  const prev = S.anomalies[a.id];
  sheet(`<div class="row" style="align-items:flex-start;gap:14px"><div aria-hidden="true">${sigilSVG(E.hash(a.id) % 8, st.ready ? t.color : '#6b5f4b', 64)}</div><div class="grow">
    <h2 style="margin:0">${esc(a.name)}</h2><div class="mute small">Near ${esc(a.near)}, ${esc(settName(a.settlement))}${a.heritage ? ' · beside a listed building' : ''}</div>
    <div class="row" style="margin-top:6px">${st.ready ? `<span class="pill">${tierIconSVG(t, 15)} ${t.name} potential</span>` : `<span class="pill">Resting · stirs in ${fmtDur(st.cooldownLeft)}</span>`}${d != null ? `<span class="pill">${d < 1000 ? d + ' m' : (d / 1000).toFixed(1) + ' km'} away</span>` : ''}${a.unreviewed ? '<span class="pill dev">Unreviewed candidate (owner view)</span>' : ''}</div></div></div>
    ${st.ready ? `<p class="small">Unclaimed for ${st.weeks.toFixed(1)} weeks. ${st.nextTier ? `Grows to <b>${st.nextTier.name}</b> in ${fmtDur(st.nextIn)} if nobody claims it.` : 'It cannot grow stranger than this.'}</p>` : `<p class="small">${prev?.lastClaimBy ? `Last answered by ${esc(prev.lastClaimBy === S.uid ? 'your cult' : cultName(prev.lastClaimBy))}.` : ''} Every cult sees the same timer.</p>`}
    <p class="small mute">Stand on the public pavement, within ${a.radius || 100} m. Stay outdoors. Don't go into buildings, yards, or the road.</p>
    <div class="row">${st.ready ? `<button class="primary grow" id="discBtn" ${inRange ? '' : 'disabled'}>See who's here</button>` : ''}<button id="centerBtn">Centre map</button></div>
    ${st.ready && !inRange ? `<p class="tiny mute">${d == null ? 'Locate yourself first (or drop a development pin).' : 'Come closer. If you would rather not go out, the newsagent card is on the Hall tab.'}</p>` : ''}`);
  $('centerBtn').onclick = () => { map.centerOn(a.E, a.N, Math.max(map.view.s, 0.12)); };
  if ($('discBtn')) $('discBtn').onclick = async e => {
    e.target.disabled = true; e.target.textContent = 'Developing…';
    if (S.pos?.dev) S.pos.at = now();
    const r = await G.claimAnomaly(S.db, S.uid, a, S.pos, now());
    if (!r.ok) { toast(r.msg); anchorSheet(a); return; }
    closeSheet(); reveal(r.member, r.repeat);
  };
}
function reveal(m, repeat) {
  const t = tier(m.rarity);
  modal(`<div style="text-align:center;perspective:900px"><p class="mute">${repeat ? 'Already in the tin. Here is the plate again.' : 'The plate comes up…'}</p>
  <div class="reveal" style="max-width:280px;margin:0 auto">${portraitHTML(m, m.rarity)}</div>
  <h2 style="margin-top:14px">${esc(m.name)}</h2><div class="row" style="justify-content:center">${tierIconSVG(t, 18)} ${t.name} ${esc(m.role)}</div>
  <p style="font-style:italic;font-family:'IM Fell English',serif;font-size:19px">“${esc(m.quote)}”</p>
  <p class="small">${esc(m.backstory)}</p>${m.slot === 'pending' ? '<p class="banner">The hall is full. They are on a spare chair until someone makes room. Nobody gets lost.</p>' : ''}
  <div class="row" style="justify-content:center"><button class="primary" id="seeCard">Look closer</button><button id="okBtn">Carry on</button></div></div>`);
  $('okBtn').onclick = closeModal; $('seeCard').onclick = () => memberDetail(m.id);
}
$('search').addEventListener('change', e => { const s = S.geo.settlements.find(x => x.name.toLowerCase() === e.target.value.trim().toLowerCase()); if (s) { map.centerOn(s.E, s.N, 0.09); e.target.blur(); } else toast('No settlement by that name in the pilot region.'); });
$('fitBtn').onclick = () => map.fit();
$('devPosBtn').onclick = () => { S.devPosMode = !S.devPosMode; $('devPosBtn').classList.toggle('on', S.devPosMode); toast(S.devPosMode ? 'Development pin: tap the map where you are pretending to stand.' : 'Development pin off.'); };
$('locBtn').onclick = () => {
  if (!navigator.geolocation) return locFail();
  navigator.geolocation.getCurrentPosition(p => {
    const b = E.wgs84ToBng(p.coords.latitude, p.coords.longitude);
    S.pos = { E: b.E, N: b.N, accuracy: p.coords.accuracy, at: now(), dev: false };
    if (!E.pointInRings(b.E, b.N, [...S.geo.regions.calderdale, ...S.geo.regions.hudFootprint])) toast('You are outside Calderdale and Huddersfield. The newsagent card still works.');
    map.centerOn(b.E, b.N, Math.max(map.view.s, 0.1)); renderHeader();
  }, locFail, { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 });
};
function locFail() {
  sheet(`<h3>No fix from here</h3><p>This view can't ask the browser where you are. On a hosted copy, Discover uses a fresh fix and then forgets it.</p><p>Until then, tap the pin and then the map. That development position is labelled DEV and only you can see it.</p><p class="mute small">Nothing is tracked in the background, and rivals never see where you stood.</p>`);
}
function nearby() {
  const ref = S.pos || map.toWorld(map.w / 2, map.h2 / 2);
  const list = playableAnchors().map(a => ({ a, d: E.dist(ref, a) })).sort((x, y) => x.d - y.d).slice(0, 25);
  sheet(`<h3>Nearby</h3><p class="tiny mute">From ${S.pos ? (S.pos.dev ? 'your development pin' : 'where you are standing') : 'the middle of the map'}.</p><div class="list">${list.map(({ a, d }) => `<button style="all:unset;display:flex;gap:10px;align-items:center;cursor:pointer;width:100%" data-anchor="${esc(a.id)}">${a.st.ready ? tierIconSVG(a.st.tier, 20) : '<span class="pill">rest</span>'}<span class="grow"><b>${esc(a.name)}</b><br><span class="tiny mute">${esc(a.near)}, ${esc(settName(a.settlement))} · ${a.st.ready ? a.st.tier.name : 'stirs in ' + fmtDur(a.st.cooldownLeft)}</span></span><span class="tiny">${d < 1000 ? Math.round(d) + ' m' : (d / 1000).toFixed(1) + ' km'}</span></button>`).join('') || '<p>Nothing approved yet.</p>'}</div>`);
  $('sheetBody').onclick = e => { const b = e.target.closest('[data-anchor]'); if (!b) return; const a = playableAnchors().find(x => x.id === b.dataset.anchor); map.centerOn(a.E, a.N, Math.max(map.view.s, 0.1)); anchorSheet(a); };
}
$('nearbyBtn').onclick = nearby;
function hqSheet(h) {
  const cs = h.ids.map(id => S.cults[id]).filter(Boolean);
  sheet(`<h3>${esc(settName(h.id))}</h3><p class="tiny mute">Halls name a town, never a street. This is the town and nothing finer.</p><div class="list">${cs.map(c => `<div class="row"><span>${sigilSVG(c.sigil, c.color, 30)}</span><span class="grow"><b>${esc(c.name)}</b><br><span class="tiny mute">Rank ${E.rankOf(c.xp)} · ${c.wins || 0}–${c.losses || 0}–${c.draws || 0}</span></span>${c.uid !== S.uid ? `<button data-profile="${esc(c.uid)}">Profile</button>` : '<span class="pill">You</span>'}</div>`).join('')}</div>`);
  $('sheetBody').onclick = e => { const b = e.target.closest('[data-profile]'); if (b) rivalProfile(b.dataset.profile); };
}

// ---------- cards ----------
function cardHTML(m, o = {}) {
  const t = tier(m.rarity), life = E.lifeState(m, today());
  const knack = (m.perks && m.perks[0]?.name) || '';
  const burden = m.liabilities?.length ? m.liabilities[0].name : '';
  return `<button class="card${o.sel ? ' sel' : ''}" data-mid="${esc(m.id)}" aria-label="${esc(m.name)}, ${t.name} ${esc(m.role)}, power ${E.power(m)}" ${o.disabled ? 'disabled' : ''}>
  <span class="art">${portraitHTML(m)}</span>
  <span class="rk"><span class="pill" style="background:#000a">${tierIconSVG(t, 14)}${t.name}</span></span>
  ${m.lock ? '<span class="lockb pill" style="background:#000a">Out tonight</span>' : S.favs.has(m.id) ? '<span class="lockb pill" style="background:#000a">★</span>' : ''}
  <span class="meta"><span class="nm">${esc(m.name)}</span><br><span class="tiny mute">${esc(m.role)} · ${life.dead ? 'Gone' : life.label}${m.protected ? ' · Kept' : ''}</span>
  ${statsRow(m)}
  ${knack || burden ? `<span class="tiny mute">${esc(knack)}${burden ? ' · ' + esc(burden) : ''}</span>` : ''}</span></button>`;
}
function sortMembers(list, how) {
  const f = { power: (a, b) => E.power(b) - E.power(a), rarity: (a, b) => E.rarityIndex(b.rarity) - E.rarityIndex(a.rarity) || E.power(b) - E.power(a), role: (a, b) => a.role.localeCompare(b.role), name: (a, b) => a.name.localeCompare(b.name), life: (a, b) => E.lifeState(a, today()).left - E.lifeState(b, today()).left, newest: (a, b) => (b.acquiredAt || 0) - (a.acquiredAt || 0) }[how];
  return list.slice().sort((a, b) => (S.favs.has(b.id) - S.favs.has(a.id)) || f(a, b));
}
function renderCards() {
  if (!S.cult) { $('cardsBody').innerHTML = ''; return; }
  const cap = E.capacity(S.cult), L = living();
  const counts = { active: L.filter(m => m.slot === 'active').length, reserve: L.filter(m => m.slot === 'reserve').length, pending: L.filter(m => m.slot === 'pending').length, fallen: S.members.length - L.length };
  const fl = { active: m => m.status !== 'deceased' && m.slot === 'active', reserve: m => m.status !== 'deceased' && m.slot === 'reserve', pending: m => m.status !== 'deceased' && m.slot === 'pending', fallen: m => m.status === 'deceased', all: () => true }[S.cardFilter];
  const list = sortMembers(S.members.filter(fl), S.cardSort);
  $('cardsBody').innerHTML = `<h1>Our lot</h1>
  <div class="tabs2" role="group" aria-label="Filter">${[['active', `In the room ${counts.active}/${cap.active}`], ['reserve', `Spare chairs ${counts.reserve}/${cap.reserve}`], ['pending', `Waiting ${counts.pending}`], ['fallen', `Gone ${counts.fallen}`], ['all', 'All']].map(([k, l]) => `<button data-cf="${k}" aria-pressed="${S.cardFilter === k}">${l}</button>`).join('')}
  <select id="cardSort" aria-label="Sort" style="width:auto">${['power', 'rarity', 'role', 'name', 'life', 'newest'].map(k => `<option value="${k}" ${S.cardSort === k ? 'selected' : ''}>Sort: ${k}</option>`).join('')}</select></div>
  <div class="grid2">${list.map(m => cardHTML(m)).join('') || '<p class="mute">This drawer is empty. The hall is between oddballs.</p>'}</div>`;
}
$('cardsBody').addEventListener('click', e => { const f = e.target.closest('[data-cf]'); if (f) { S.cardFilter = f.dataset.cf; renderCards(); return; } const c = e.target.closest('[data-mid]'); if (c) memberDetail(c.dataset.mid); });
$('cardsBody').addEventListener('change', e => { if (e.target.id === 'cardSort') { S.cardSort = e.target.value; renderCards(); } });
async function memberDetail(id) {
  let m = S.members.find(x => x.id === id);
  if (!m) { const s = await S.db.doc('members/' + id).get(); if (!s.exists) return toast('That face is not in the tin.'); m = s.data(); }
  const t = tier(m.rarity), life = E.lifeState(m, today()), mine = m.owner === S.uid;
  const years = m.ageYears + Math.floor((today() - (m.bornDay || 0)) / 365);
  const cap = E.capacity(S.cult || {}); const L = living();
  const canActive = mine && m.slot !== 'active' && L.filter(x => x.slot === 'active').length < cap.active && !life.dead;
  const canReserve = mine && m.slot !== 'reserve' && L.filter(x => x.slot === 'reserve').length < cap.reserve && !life.dead;
  const forte = m.forte || (typeof m.strength === 'string' ? m.strength : '');
  modal(`<div class="row" style="align-items:flex-start;gap:16px"><div style="flex:1 1 220px;max-width:280px">${portraitHTML(m, m.rarity)}</div>
  <div style="flex:2 1 280px"><h2 style="margin:0">${esc(m.name)}</h2><div class="row small">${tierIconSVG(t, 18)} ${t.name} ${esc(m.role)} · Power ${E.power(m)} <span class="tiny mute">(cap ${E.statCapFor(m.rarity)} a stat)</span></div>
  ${statBars(m)}
  ${traitsBlock(m)}
  <p class="small"><b>Stands out:</b> ${esc(STAT_NAME[forte] || forte || '—')} · <b>Thin spot:</b> ${esc(STAT_NAME[m.weakness] || m.weakness || '—')}<br><b>Nature:</b> ${esc((m.personality || []).join(', '))}<br><b>Quirk:</b> ${esc(m.quirk)}</p>
  <p style="font-style:italic;font-family:'IM Fell English',serif;font-size:18px">“${esc(m.quote)}”</p><p class="small">${esc(m.backstory)}</p>
  ${m.portraitMeta?.props ? `<p class="tiny mute">In the picture: ${esc(m.portraitMeta.props)}</p>` : ''}</div></div>
  <div class="box" style="margin-top:12px"><div class="row small"><span class="pill">${life.dead ? 'Gone' : life.label}</span><span>Age ${years} · ${life.dead ? 'kept the hall ' + m.lifespan + ' days' : life.left + ' of ' + m.lifespan + ' days left'}</span><span>Allegiance ${m.allegiance ?? 7}/10${(m.allegiance ?? 7) < 6 ? ' (finding their feet)' : ''}</span><span>XP ${m.xp || 0}</span><span>${m.slot}</span>${m.protected ? '<span class="pill">Founding face, kept</span>' : ''}${m.lock ? '<span class="pill">Out at a match</span>' : ''}</div>
  <p class="tiny mute" style="margin:8px 0 0">Their days are fixed when they join: one game day to a real day. Changing halls does not wind the clock back.</p></div>
  <h3 style="margin-top:14px">How they got here</h3><p class="small">${esc(m.origin?.kind || 'unknown')}${m.origin?.portal ? ` at ${esc(m.origin.portal)}, ${esc(settName(m.origin.settlement))} (visit ${m.origin.cycle + 1})` : ''}. First sat down with ${esc(cultName(m.originalOwner))}.</p>
  <div class="list small">${(m.history || []).map(h => `<div>${new Date(h.at).toLocaleDateString('en-GB')} · ${esc(h.how)} → ${esc(cultName(h.owner))}${h.from ? ` (from ${esc(cultName(h.from))})` : ''}</div>`).join('')}</div>
  ${mine ? `<div class="row" style="margin-top:12px"><button id="favBtn">${S.favs.has(m.id) ? 'Take the star off' : '★ Keep an eye'}</button>${canActive ? '<button id="toActive">Into the room</button>' : ''}${canReserve ? '<button id="toReserve">Onto a spare chair</button>' : ''}</div>` : ''}
  <p class="tiny mute">Plate ${esc(m.portraitId || m.id)}${m.portraitPath ? '' : ' · no photograph, the chemist kept it'}</p>`);
  const mv = slot => async () => { await S.db.doc('members/' + m.id).update({ slot }); toast(`${m.name} moved to ${slot}.`); closeModal(); };
  if ($('favBtn')) $('favBtn').onclick = () => { S.favs.has(m.id) ? S.favs.delete(m.id) : S.favs.add(m.id); ls.set('favs', [...S.favs]); memberDetail(m.id); renderCards(); };
  if ($('toActive')) $('toActive').onclick = mv('active');
  if ($('toReserve')) $('toReserve').onclick = mv('reserve');
}

// ---------- cult dashboard ----------
const ATTR_HELP = { faith: 'Whether the room still believes itself', mystery: 'What the biscuit tin knows', resources: 'Coin, coppers, and loom parts', recruitment: 'Pull on people at bus stops', chaos: 'How many kettles are arguing (lower is calmer)', doubt: 'The quiet sceptic in the corner (lower is kinder)' };
function renderCult() {
  const c = S.cult; if (!c) { $('cultBody').innerHTML = ''; return; }
  const day = today(), used = c.lastActionDay === day, rank = E.rankOf(c.xp), cap = E.capacity(c);
  const nextXp = CONFIG.rankXp[rank + 1]; const ev = E.eventFor(c, day);
  const act = (k, title, text, dis) => `<button class="act" data-act="${k}" ${used || dis ? 'disabled' : ''}><b>${title}</b><span class="small mute">${text}</span></button>`;
  const leaderPlate = { portrait: c.leader.portrait, portraitPath: c.leader.portraitPath, portraitId: c.leader.portraitId, portraitMeta: c.leader.portraitMeta, seed: 'leader:' + c.uid, rarity: 'legendary' };
  $('cultBody').innerHTML = `
  <div class="row" style="gap:16px;align-items:flex-start"><div style="width:132px">${portraitHTML(leaderPlate, 'legendary')}</div>
  <div class="grow"><div class="row">${sigilSVG(c.sigil, c.color, 44)}<h1 style="margin:0">${esc(c.name)}</h1></div>
  <p class="small" style="margin:4px 0">Kept by <b>${esc(c.leader.name)}</b>, ${esc(ARCHETYPES.find(a => a.id === c.leader.archetype)?.name || '')} · ${esc(settName(c.hq))} · opened ${day - c.foundedDay} days ago</p>
  <p class="small mute" style="margin:0">${esc(c.bio)}</p>
  <div style="margin-top:8px" class="small">Rank ${rank} · ${c.xp} XP${nextXp ? ` · ${nextXp - c.xp} to rank ${rank + 1}` : ''}</div><div class="bar"><i style="width:${nextXp ? Math.min(100, (c.xp - CONFIG.rankXp[rank]) / (nextXp - CONFIG.rankXp[rank]) * 100) : 100}%"></i></div></div></div>
  <div class="box" style="margin-top:14px">${Object.keys(ATTR_HELP).map(k => `<div class="attr"><span class="small">${k[0].toUpperCase() + k.slice(1)}</span><span class="bar" title="${ATTR_HELP[k]}"><i style="width:${Math.min(100, c.attrs[k] * 2.5)}%;background:${['chaos', 'doubt'].includes(k) ? 'var(--wine)' : 'var(--brass)'}"></i></span><b>${c.attrs[k]}</b></div>`).join('')}
  <p class="tiny mute" style="margin:6px 0 0">${Object.entries(ATTR_HELP).map(([k, v]) => `${k}: ${v}`).join(' · ')}</p></div>
  <h2 style="margin-top:20px">Today's major action</h2>
  <p class="small mute">${used ? 'Done for today. Another proper job at midnight UTC.' : 'One proper job a day. Walking the map is extra and does not spend it.'}</p>
  ${S.lastResult ? `<div class="box small" style="margin-bottom:10px;border-color:var(--brass)">${esc(S.lastResult)}</div>` : ''}
  <div class="actions">${act('ritual', 'Put the lights down', 'Faith up, Doubt down, a few remember their allegiance')}${act('recruit', 'Card in the newsagent', `Costs ${CONFIG.recruit.cost} Resources · ${Math.round(Math.min(CONFIG.recruit.cap, CONFIG.recruit.base + CONFIG.recruit.perPoint * c.attrs.recruitment) * 100)}% chance`, c.attrs.resources < CONFIG.recruit.cost)}${act('research', 'Biscuit-tin archive', 'Mystery, and a bit of XP')}${act('train', 'Put someone through it', 'Costs 1 Resource · +1 to a stat, up to their sort', c.attrs.resources < 1)}${act('gather', 'Shake the tin', 'Jumble, coppers, loom parts')}
  <button class="act" data-act="event" ${used ? 'disabled' : ''}><b>${esc(ev.title)}</b><span class="small mute">Today's bother: ${esc(ev.body)}</span></button></div>
  <h2 style="margin-top:20px">The premises</h2><p class="small mute">Building work spends the day's job as well. Mind the dust.</p>
  <div class="actions">${ROOMS.map(r => { const lvl = (c.rooms || {})[r.id] || 0, cost = CONFIG.roomCost(lvl), max = lvl >= CONFIG.roomMaxLevel; return `<div class="box"><b style="font-family:'IM Fell English',serif;font-size:19px">${r.name}</b> <span class="pill">Level ${lvl}</span><p class="small mute" style="margin:4px 0 8px">${r.text}</p><button data-room="${r.id}" ${used || max || c.attrs.resources < cost ? 'disabled' : ''}>${max ? 'Complete' : `Build (${cost} Resources)`}</button></div>`; }).join('')}</div>
  <h2 style="margin-top:20px">What we hold</h2><p class="small mute">${(c.doctrines || []).length} of ${cap.doctrineSlots} held. More room as the hall gets a reputation.</p>
  <div class="list">${DOCTRINES.map(d => { const on = c.doctrines.includes(d.id); return `<div class="row"><span class="grow"><b>${d.name}</b><br><span class="small mute">${d.text}</span></span>${on ? '<span class="pill">Held</span>' : `<button data-doc="${d.id}" ${c.doctrines.length >= cap.doctrineSlots ? 'disabled' : ''}>Adopt</button>`}</div>`; }).join('')}</div>
  ${c.lore ? `<p class="small"><b>Our own line:</b> ${esc(c.lore)} <span class="mute">(said, not scored)</span></p>` : ''}
  <h2 style="margin-top:20px">How we are doing</h2><div class="row small"><span class="pill">Rating ${c.rating}</span><span class="pill">${c.wins || 0} won · ${c.losses || 0} lost · ${c.draws || 0} drawn</span><span class="pill">${c.discoveries || 0} found</span><span class="pill">Name about town ${c.reputation || 0}</span></div>
  <label class="row" style="margin-top:12px"><input type="checkbox" id="chOff" style="width:auto;min-height:0" ${c.challengesOff ? '' : 'checked'}> Take challenges from other halls</label>`;
}
$('cultBody').addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b || b.disabled) return;
  if (b.dataset.act === 'train') return trainPicker();
  if (b.dataset.act === 'event') return eventPicker();
  if (b.dataset.act) return runAction(b.dataset.act, {});
  if (b.dataset.room) return runAction('upgrade', { room: b.dataset.room });
  if (b.dataset.doc) { await S.db.doc('cults/' + S.uid).update({ doctrines: [...S.cult.doctrines, b.dataset.doc] }); await G.chronicle(S.db, S.uid, now(), `The hall took up the ${DOCTRINES.find(d => d.id === b.dataset.doc).name}.`, 'doctrine'); }
});
$('cultBody').addEventListener('change', async e => { if (e.target.id === 'chOff') await S.db.doc('cults/' + S.uid).update({ challengesOff: !e.target.checked }); });
async function runAction(kind, opts) {
  document.querySelectorAll('#cultBody button').forEach(x => (x.disabled = true));
  const r = await G.dailyAction(S.db, S.uid, kind, opts, now());
  if (!r.ok) { toast(r.msg); renderCult(); return; }
  S.lastResult = r.res.text + ' ' + r.res.effects.map(([k, v]) => `${k} ${v > 0 ? '+' : ''}${v}`).join(', ');
  closeModal(); if (r.recruited) reveal(r.recruited);
}
function trainPicker() {
  const L = living().filter(m => !m.lock && m.slot !== 'pending');
  modal(`<h2>Put someone through it</h2><p class="small mute">One stat, up by 1, no higher than that face's rarity allows. Costs 1 Resource and today's job. Stats past 10 burn gold.</p>
  <label>Stat <select id="trStat">${STATS.map(([k, , full]) => `<option value="${k}">${full}</option>`).join('')}</select></label>
  <div class="grid2" style="margin-top:10px">${sortMembers(L, 'power').map(m => cardHTML(m)).join('')}</div>`);
  $('modalBody').onclick = e => { const c = e.target.closest('[data-mid]'); if (c) runAction('train', { memberId: c.dataset.mid, stat: $('trStat').value }); };
}
function eventPicker() {
  const ev = E.eventFor(S.cult, today());
  modal(`<h2>${esc(ev.title)}</h2><p>${esc(ev.body)}</p><div class="list">${ev.choices.map((c, i) => `<div><button class="primary" data-choice="${i}">${esc(c.label)}</button> <span class="small mute">${Object.entries(c.fx).map(([k, v]) => `${k} ${v > 0 ? '+' : ''}${v}`).join(', ')}${c.recruit ? ', may bring a newcomer' : ''}</span></div>`).join('')}</div>`);
  $('modalBody').onclick = e => { const c = e.target.closest('[data-choice]'); if (c) runAction('event', { choice: +c.dataset.choice }); };
}

// ---------- rivals & battles ----------
const myOpen = () => [...S.chFrom, ...S.chTo];
function renderRivals() {
  if (!S.cult) { $('rivalsBody').innerHTML = ''; return; }
  const inbox = S.chTo.filter(c => c.status === 'pending'), out = S.chFrom.filter(c => c.status === 'pending');
  const hist = myOpen().filter(c => !['pending'].includes(c.status)).sort((a, b) => b.createdAt - a.createdAt);
  const others = Object.values(S.cults).filter(c => c.uid !== S.uid && !(S.cult.blocked || []).includes(c.uid));
  let body = '';
  if (S.rivalsTab === 'rivals') body = others.length ? `<div class="list">${others.sort((a, b) => Math.abs(a.rating - S.cult.rating) - Math.abs(b.rating - S.cult.rating)).map(c => `<div class="row"><span>${sigilSVG(c.sigil, c.color, 38)}</span><span class="grow"><b>${esc(c.name)}</b><br><span class="tiny mute">${esc(settName(c.hq))} · ${today() - c.foundedDay} days old · rank ${E.rankOf(c.xp)} · rating ${c.rating} (${Math.abs(c.rating - S.cult.rating) < 100 ? 'fair match' : c.rating > S.cult.rating ? 'stronger' : 'weaker'}) · ${c.wins || 0}–${c.losses || 0}–${c.draws || 0}${c.challengesOff ? ' · not accepting' : ''}</span></span><button data-profile="${esc(c.uid)}">Profile</button><button class="primary" data-challenge="${esc(c.uid)}" ${c.challengesOff ? 'disabled' : ''}>Challenge</button></div>`).join('')}</div>`
    : `<p>No other halls yet. Hand this page to someone you trust and let them open one.${S.owner ? ' Or summon a test rival from the Book › Settings › Admin.' : ''}</p>`;
  else if (S.rivalsTab === 'inbox') body = `<h3>On the mat</h3>${inbox.map(c => `<div class="box" style="margin-bottom:8px"><b>${esc(cultName(c.from))}</b> wants a ${c.ranked ? `<b>ranked</b> row. Up to <b>${c.stake}</b> of yours could change halls` : 'practice knock, nothing owed'}. <span class="tiny mute">Goes cold in ${fmtDur(c.expiresAt - now())}.</span><div class="row" style="margin-top:8px"><button class="primary" data-accept="${c.id}">Pick a hand</button><button data-decline="${c.id}">Not tonight</button></div></div>`).join('') || '<p class="mute">The mat is empty.</p>'}
    <h3>Sent by you</h3>${out.map(c => `<div class="row"><span class="grow">To ${esc(cultName(c.to))} · ${c.ranked ? 'ranked, up to ' + c.stake : 'practice'} · goes cold in ${fmtDur(c.expiresAt - now())}</span><button data-cancel="${c.id}">Take it back</button></div>`).join('') || '<p class="mute">You have sent nothing.</p>'}`;
  else if (S.rivalsTab === 'history') body = `<div class="list">${hist.map(c => { const R = c.result; const won = R?.winner === S.uid, lost = R?.loser === S.uid; return `<div class="row"><span class="grow"><b>${esc(cultName(c.from === S.uid ? c.to : c.from))}</b> · ${c.ranked ? 'ranked' : 'practice'}<br><span class="tiny mute">${new Date(c.createdAt).toLocaleString('en-GB')} · ${c.status}${R ? ` · ${won ? 'won' : lost ? 'lost' : 'draw'} (${R.tier})${R.transfers.length ? ` · ${R.transfers.length} changed halls` : ''}` : ''}</span></span>${R ? `<button data-battle="${c.id}">How it went</button>` : ''}</div>`; }).join('') || '<p class="mute">No rows in the book yet.</p>'}</div>`;
  else { const all = Object.values(S.cults); const by = S.lbSort || 'rating'; body = `<div class="tabs2">${['rating', 'wins', 'discoveries', 'reputation'].map(k => `<button data-lb="${k}" aria-pressed="${by === k}">${k}</button>`).join('')}</div><table><thead><tr><th>#</th><th>Hall</th><th>Town</th><th>${by}</th></tr></thead><tbody>${all.sort((a, b) => (b[by] || 0) - (a[by] || 0)).map((c, i) => `<tr><td>${i + 1}</td><td>${esc(c.name)}${c.uid === S.uid ? ' (you)' : ''}</td><td>${esc(settName(c.hq))}</td><td>${c[by] || 0}</td></tr>`).join('')}</tbody></table><p class="tiny mute">The town is the one the hall claims. Never a player's street.</p>`; }
  $('rivalsBody').innerHTML = `<h1>Other halls</h1><div class="tabs2">${[['rivals', 'Halls'], ['inbox', `Mat${inbox.length ? ' (' + inbox.length + ')' : ''}`], ['history', 'Book'], ['board', 'Board']].map(([k, l]) => `<button data-rt="${k}" aria-pressed="${S.rivalsTab === k}">${l}</button>`).join('')}</div>
  <p class="banner">The row is still a parish draft: we add the stats, the knacks, a bit of weather, and whoever the roles fancy. Don't stake the good teapot on it yet.</p>${body}`;
}
$('rivalsBody').addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.rt) { S.rivalsTab = d.rt; renderRivals(); }
  else if (d.lb) { S.lbSort = d.lb; renderRivals(); }
  else if (d.profile) rivalProfile(d.profile);
  else if (d.challenge) challengeSetup(d.challenge);
  else if (d.accept) acceptFlow(myOpen().find(c => c.id === d.accept));
  else if (d.decline) { b.disabled = true; const r = await G.respondChallenge(S.db, S.uid, d.decline, false, [], now()); toast(r.ok ? 'Not tonight. Their faces are free again.' : r.msg); }
  else if (d.cancel) { b.disabled = true; const r = await G.cancelChallenge(S.db, S.uid, d.cancel, now()); toast(r.ok ? 'Taken back.' : r.msg); }
  else if (d.battle) battleView(myOpen().find(c => c.id === d.battle));
});
async function rivalProfile(uid) {
  const c = S.cults[uid]; if (!c) return;
  const n = (await S.db.collection('members').where('owner', '==', uid).get()).docs.filter(d => d.data().status !== 'deceased').length;
  const band = n < 8 ? 'a handful (under 8)' : n < 15 ? 'a roomful (8–14)' : n < 25 ? 'a crowd (15–24)' : 'a problem (25+)';
  closeSheet();
  modal(`<div class="row">${sigilSVG(c.sigil, c.color, 64)}<div><h2 style="margin:0">${esc(c.name)}</h2><div class="small mute">Kept by ${esc(c.leader.name)} · ${esc(settName(c.hq))}</div></div></div>
  <p>${esc(c.bio || 'They have not said anything public.')}</p><div class="row small"><span class="pill">${today() - c.foundedDay} days old</span><span class="pill">Rank ${E.rankOf(c.xp)}</span><span class="pill">Rating ${c.rating}</span><span class="pill">${c.wins || 0}–${c.losses || 0}–${c.draws || 0}</span><span class="pill">${band}</span><span class="pill">${(c.doctrines || []).map(id => DOCTRINES.find(d => d.id === id)?.name).join(', ')}</span></div>
  <p class="tiny mute">You don't get their faces or their hand. This is the lot they are willing to show.</p>
  <div class="row" style="margin-top:10px"><button class="primary" id="pfCh" ${c.challengesOff ? 'disabled' : ''}>Challenge</button>${c.npc ? '' : '<button id="pfBlock">Block</button><button id="pfReport">Report</button>'}</div>`);
  $('pfCh').onclick = () => challengeSetup(uid);
  if ($('pfBlock')) $('pfBlock').onclick = async () => { await S.db.doc('cults/' + S.uid).update({ blocked: [...(S.cult.blocked || []), uid] }); toast('Blocked. Neither hall can knock.'); closeModal(); };
  if ($('pfReport')) $('pfReport').onclick = () => {
    modal(`<h3>A word about ${esc(c.name)}</h3><label for="rpWhy">What's the matter?</label><textarea id="rpWhy" rows="4" maxlength="500"></textarea><div class="row" style="margin-top:8px"><button class="primary" id="rpGo">Send it to the keeper</button></div>`);
    $('rpGo').onclick = async () => { await S.db.collection('reports').add({ by: S.uid, about: uid, text: $('rpWhy').value.slice(0, 500), at: now() }); toast('Sent to the keeper of the game.'); closeModal(); };
  };
}
function challengeSetup(uid) {
  const c = S.cults[uid];
  modal(`<h2>Challenge ${esc(c.name)}</h2>
  <div class="tabs2"><button id="mRanked" aria-pressed="true">Ranked</button><button id="mPractice" aria-pressed="false">Practice (no stakes)</button></div>
  <div id="stakeBox"><label for="stake">Members at stake: <b id="stakeV">1</b></label><input type="range" id="stake" min="1" max="${CONFIG.maxStake}" value="1" style="padding:0">
  <p class="small" id="stakeTxt"></p></div>
  <p class="tiny mute">Who changes halls is drawn, not picked. The winner does not choose. The pot is the loser's whole eligible lot, not just the five who turned up. Kept founders and the gone are never taken, and no hall drops below ${CONFIG.rosterFloor}. ${CONFIG.rankedPerDay} ranked knock a day, and a day between the same two halls.</p>
  <button class="primary" id="toHand">Choose ${CONFIG.handSize}</button>`);
  let ranked = true; const upd = () => { const s = +$('stake').value; $('stakeV').textContent = s; $('stakeTxt').textContent = `Narrow win (margin under ${CONFIG.margin.narrow * 100}%): up to ${Math.min(1, s)} · solid: up to ${Math.min(2, s)} · decisive (over ${CONFIG.margin.solid * 100}%): up to ${Math.min(3, s)}. The same applies to you if you lose.`; };
  upd(); $('stake').oninput = upd;
  $('mRanked').onclick = () => { ranked = true; $('mRanked').ariaPressed = 'true'; $('mPractice').ariaPressed = 'false'; $('stakeBox').hidden = false; };
  $('mPractice').onclick = () => { ranked = false; $('mRanked').ariaPressed = 'false'; $('mPractice').ariaPressed = 'true'; $('stakeBox').hidden = true; };
  $('toHand').onclick = () => { const stake = +$('stake').value; handBuilder({ title: `Your five against ${c.name}`, stakeText: ranked ? `Ranked. Up to ${stake} could change halls, either way.` : 'Practice. Everybody goes home with the same people.', go: async hand => G.createChallenge(S.db, S.uid, uid, { ranked, stake, hand }, now()) }); };
}
function acceptFlow(c) {
  handBuilder({ title: `Answer ${cultName(c.from)}`, stakeText: c.ranked ? `If you lose, up to ${c.stake} of your eligible lot may be drawn away. Founding faces you kept, and a floor of ${CONFIG.rosterFloor}, stay.` : 'A practice knock. Nobody changes halls.', go: hand => G.respondChallenge(S.db, S.uid, c.id, true, hand, now()) });
}
function handBuilder({ title, stakeText, go }) {
  const elig = sortMembers(S.members.filter(m => G.eligibleForHand(m, S.uid, today())), 'power');
  const sel = [];
  const draw = () => {
    const tot = sel.reduce((a, id) => a + E.power(elig.find(m => m.id === id)), 0);
    const presets = S.cult.presets || {};
    modal(`<h2>${esc(title)}</h2>
    ${elig.length < CONFIG.handSize ? `<p class="banner">You need ${CONFIG.handSize} who are still about, not already out, and not waiting on a chair. You have ${elig.length}.</p>` : ''}
    <div class="row" style="position:sticky;top:-16px;background:#0c0a08;padding:8px 0;z-index:2;gap:6px">${Array.from({ length: CONFIG.handSize }, (_, i) => { const m = elig.find(x => x.id === sel[i]); return `<span class="pill" style="min-width:90px">${m ? esc(m.name.split(' ')[0]) + ' ' + E.power(m) : 'Empty slot'}</span>`; }).join('')}<b class="grow" style="text-align:right">Power ${tot}</b></div>
    <div class="row small" style="margin:6px 0">${Object.keys(presets).map(n => `<button data-preset="${esc(n)}">Load “${esc(n)}”</button>`).join('')}<button id="savePreset" ${sel.length !== CONFIG.handSize ? 'disabled' : ''}>Save preset</button></div>
    <div class="grid2">${elig.map(m => cardHTML(m, { sel: sel.includes(m.id) })).join('')}</div>
    <div class="box" style="margin-top:12px;position:sticky;bottom:-20px"><p class="small" style="margin-top:0">${esc(stakeText)}</p><button class="primary" id="commit" ${sel.length !== CONFIG.handSize ? 'disabled' : ''}>Send them out</button> <span class="tiny mute">Once they're out they can't train or join another row until this one ends.</span></div>`);
    $('modalBody').onclick = async e => {
      const c = e.target.closest('[data-mid]'); if (c) { const i = sel.indexOf(c.dataset.mid); i >= 0 ? sel.splice(i, 1) : sel.length < CONFIG.handSize && sel.push(c.dataset.mid); draw(); return; }
      const p = e.target.closest('[data-preset]'); if (p) { sel.length = 0; for (const id of presets[p.dataset.preset]) if (elig.some(m => m.id === id) && sel.length < CONFIG.handSize) sel.push(id); draw(); return; }
      if (e.target.id === 'savePreset') { const n = 'Hand ' + (Object.keys(presets).length + 1); await S.db.doc('cults/' + S.uid).update({ presets: { ...presets, [n]: sel.slice() } }); toast('Saved as ' + n); }
      if (e.target.id === 'commit') {
        e.target.disabled = true; e.target.textContent = 'Sending them out…';
        const r = await go(sel.slice());
        if (!r.ok) { toast(r.msg); e.target.disabled = false; e.target.textContent = 'Send them out'; return; }
        const cid = r.id || r.challenge?.id; const ch = (await S.db.doc('challenges/' + cid).get()).data();
        if (ch.status === 'resolved') battleView(ch); else { closeModal(); toast('Sent. Your five stay out until they answer, or it goes cold.'); }
      }
    };
  };
  draw();
}
async function battleView(c) {
  const R = c.result; const meA = c.from === S.uid;
  const led = (await S.db.collection('ledger').where('match', '==', c.id).get()).docs.map(d => d.data());
  const col = (snap, sc, who) => `<div><h3>${esc(cultName(who))}</h3>${sc.rows.map((row, i) => { const m = snap.find(x => x.id === row.id) || { name: row.name, rarity: 'common', portrait: 1 }; return `<div class="mini" style="animation-delay:${i * 0.25}s">${portraitHTML(m, m.rarity)}<span class="grow small"><b>${esc(m.name)}</b><br>${esc(m.role || '')} · ${row.base} ${row.v >= 0 ? '+' : ''}${row.v}</span></div>`; }).join('')}${sc.syn.map(s => `<div class="pill">${esc(s)}</div>`).join(' ')}<h2 style="margin-top:8px">${sc.total}</h2></div>`;
  const won = R.winner === S.uid, lost = R.loser === S.uid;
  modal(`<p class="banner">Parish draft (${esc(c.resolver)}). Stats, knacks, a bit of weather. Not the finished row.</p>
  <h2 style="text-align:center">${R.winner ? (won ? 'You had them' : lost ? 'They had you' : esc(cultName(R.winner)) + ' had it') : 'A draw, awkwardly'}</h2>
  <p style="text-align:center" class="small">Margin ${Math.round(R.margin * 100)}% · ${R.tier} · ${c.ranked ? 'ranked' : 'practice'}${R.A.chaos || R.B.chaos ? ` · chaos on the night ${R.A.chaos || 0}/${R.B.chaos || 0}` : ''}</p>
  <div class="vs">${col(c.snapFrom, R.A, c.from)}<div style="padding-top:40px;font-family:'IM Fell English',serif;font-size:26px">vs</div>${col(c.snapTo, R.B, c.to)}</div>
  <div class="box" style="margin-top:12px"><h3>Changed halls</h3>${led.length ? led.map(l => `<div class="row small"><b>${esc(l.name)}</b> left ${esc(cultName(l.from))} for ${esc(cultName(l.to))} <button data-mid="${esc(l.member)}">Look</button></div>`).join('') : `<p class="small">Nobody moved${c.ranked ? '' : ' (it was only practice)'}.</p>`}
  ${R.limits?.length ? `<p class="tiny mute">Fewer than the margin suggested (${R.transferWanted}) because ${esc(R.limits.join(' and '))}.</p>` : ''}${R.pending?.length ? '<p class="tiny mute">Some are on the winner\'s spare chairs: the room was full.</p>' : ''}
  <p class="tiny mute">Same faces, same ages, same days left. Allegiance drops to ${CONFIG.transferAllegiance}/10 and climbs back. Receipt ${esc(c.id)} · ${esc(c.rules)}.</p></div>`);
  $('modalBody').onclick = e => { const b = e.target.closest('[data-mid]'); if (b) memberDetail(b.dataset.mid); };
}

// ---------- chronicle, achievements, settings ----------
function achievements() {
  const c = S.cult, L = living(), byR = r => S.members.some(m => m.rarity === r);
  return [['First plate', 'Find someone on the map', c.discoveries >= 1], ['Regular', 'Find ten', c.discoveries >= 10], ['A full back room', 'Twelve still breathing', L.length >= 12], ['Candle company', 'Keep an Epic', byR('epic')], ['The tops answer', 'Keep a Legendary', byR('legendary')], ['Reservoir depth', 'Keep a Mythic', byR('mythic')], ['First row won', 'Win a ranked knock', c.wins >= 1], ['Dust in the hair', 'Take any room to level 3', Object.values(c.rooms || {}).some(v => v >= 3)], ['Two lines', 'Hold two doctrines', c.doctrines.length >= 2], ['Known by the bus stop', 'Reach rank 5', E.rankOf(c.xp) >= 5]];
}
function renderChron() {
  if (!S.cult) { $('chronBody').innerHTML = ''; return; }
  let body = '';
  if (S.chronTab === 'log') {
    const days = S.chron.slice().sort((a, b) => b.day - a.day);
    body = days.map(d => `<h3 style="margin-top:14px">Day ${d.day - S.cult.foundedDay + 1} <span class="tiny mute">${new Date(CONFIG.worldEpoch + d.day * E.DAY).toLocaleDateString('en-GB')}</span></h3><div class="list">${d.entries.slice().reverse().map(x => `<div class="small"><span class="pill">${esc(x.kind)}</span> ${esc(x.text)}</div>`).join('')}</div>`).join('') || '<p class="mute">The book is still blank. Give it a day.</p>';
  } else if (S.chronTab === 'ach') body = `<div class="list">${achievements().map(([n, t, ok]) => `<div class="row"><span style="font-size:22px">${ok ? '✦' : '·'}</span><span class="grow"><b>${n}</b><br><span class="small mute">${t}</span></span>${ok ? '<span class="pill">Earned</span>' : ''}</div>`).join('')}</div>`;
  else body = settingsHTML();
  $('chronBody').innerHTML = `<h1>The book</h1><div class="tabs2">${[['log', 'Days'], ['ach', 'Notches'], ['set', 'Settings']].map(([k, l]) => `<button data-ct="${k}" aria-pressed="${S.chronTab === k}">${l}</button>`).join('')}</div>${body}`;
}
function settingsHTML() {
  const src = S.geo.meta.sources;
  return `${S.owner ? '<div class="box" style="margin-bottom:12px"><b>You keep the keys.</b> Approve pavements, check coverage, import landmarks, summon a test hall. <button class="primary" id="openAdmin">Open the back office</button></div>' : ''}
  <h2>Development tools</h2><p class="banner">For testing. Labelled DEV wherever they are on. A public build would leave them in the drawer.</p>
  <label for="clockIn">Development clock, days ahead</label><div class="row"><input id="clockIn" type="number" min="0" max="400" step="1" value="${S.clockDays}" style="width:120px"><button id="clockGo">Apply</button></div>
  <p class="tiny mute">Moves only your clock, so you can watch plates ripen, cooldowns, the daily job and people getting older. Everyone else keeps today.</p>
  <p class="small">Development pin: the pin button on the map, then tap where you are pretending to stand.</p>
  <h2>Privacy</h2><p class="small">Your position is used only when you tap to see who's there. It is not stored and not shown. Other halls see your name, sigil, public line, chosen town, age, rank and record. Not your street, and not your faces.</p>
  <p class="small mute">This build has no separate game server. The rules run on each player's device against the shared store, which is fine among people you trust. The hidden roster is hidden by the screen, not by a lock on the cupboard.</p>
  <div class="row"><button id="exportMe">Copy my book (JSON)</button><button class="wine" id="deleteMe">Close the hall</button></div>
  <h2>Credits and data</h2><ul class="small">${src.map(s => `<li>${esc(s.name)}, via ${esc(s.via)}: ${esc(s.licence)}. ${esc(s.attribution)}.</li>`).join('')}<li>Map drawn from those sets. No third-party tiles.</li><li>Portraits are the 1970s Polaroid library under assets/portraits. Sigils are drawn in the hall. A remote plate library can be plugged in later without moving the cards.</li></ul>
  <p class="tiny mute">Rules ${CONFIG.rulesVersion} · region ${esc(S.geo.meta.regionVersion)} · data built ${esc(S.geo.meta.generated)}</p>`;
}
$('chronBody').addEventListener('click', async e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.ct) { S.chronTab = b.dataset.ct; renderChron(); }
  if (b.id === 'openAdmin') go('admin');
  if (b.id === 'clockGo') { S.clockDays = Math.max(0, Math.min(400, +$('clockIn').value | 0)); ls.set('clockDays', S.clockDays); toast(S.clockDays ? `Dev clock: +${S.clockDays} days.` : 'Back on today.'); await tick(); renderAll(); }
  if (b.id === 'exportMe') copyText(JSON.stringify({ cult: S.cult, members: S.members, chronicle: S.chron }, null, 1));
  if (b.id === 'deleteMe') {
    modal(`<h2>Close ${esc(S.cult.name)}?</h2><p>This clears the hall, all ${S.members.length} faces, and the book. It does not come back. Match receipts you were in stay as they were.</p><button class="wine" id="delGo">Close it</button>`);
    $('delGo').onclick = async () => { $('delGo').disabled = true; for (const m of S.members) await S.db.doc('members/' + m.id).delete(); for (const c of S.chron) await S.db.doc(`chron/${S.uid}-${c.day}`).delete(); await S.db.doc('cults/' + S.uid).delete(); closeModal(); toast('The hall is shut.'); };
  }
});

// ---------- onboarding ----------
function onboarding() {
  const st = { step: 0, archetype: 'mystic', leaderName: '', attempt: 0, name: '', sigil: 0, color: '#d3a254', bio: '', lore: '', hq: S.geo.settlements[0].id, doctrine: 'knowledge' };
  const COLORS = ['#d3a254', '#8e2a3a', '#7d9a5e', '#6b8fb3', '#b178d6', '#c9b48a', '#d9735a', '#5aa39a'];
  const draw = () => {
    const arch = ARCHETYPES.find(a => a.id === st.archetype);
    const rolls = E.rollLeader(S.uid, st.attempt, arch);
    const steps = [
      `<h1>Cultivation</h1><p style="font-family:'IM Fell English',serif;font-size:21px">Rain on the setts. The chip shop has shut and the mill hasn't noticed. Calderdale, about 1974, or near enough that the clocks are pretending.</p>
       <p>You keep a small, shifty hall. You walk the real pavements, you clock the places that will not sit still, and you collect the sort of people other pubs are glad to lose. Other halls want them too.</p>
       <p class="small mute">Stay on the public pavement. Don't go into buildings, yards, or the road. If you'd rather not go out, the card in the newsagent still works from the back room.</p>
       ${S.mode === 'demo' ? '<p class="banner">This copy keeps its own kettle. Other players cannot see your hall from here.</p>' : ''}`,
      `<h2>Who keeps the keys</h2><div class="list">${ARCHETYPES.map(a => `<label class="row"><input type="radio" name="arch" value="${a.id}" ${st.archetype === a.id ? 'checked' : ''} style="width:auto;min-height:0"><span><b>${a.name}</b><br><span class="small mute">${a.text}</span></span></label>`).join('')}</div>
       <label for="lName" style="display:block;margin-top:10px">Their name</label><input id="lName" maxlength="40" value="${esc(st.leaderName)}" placeholder="e.g. Damp Hester Lumb">`,
      `<h2>Shake the tin</h2><p class="small mute">Rolled from a seed on your account, so refreshing the page changes nothing. One reroll of the whole set.</p>
       ${Object.entries(rolls).map(([k, v]) => `<div class="row"><span style="width:7.5em">${k[0].toUpperCase() + k.slice(1)} <span class="tiny mute">${v.expr}</span></span>${v.dice.map((d, i) => `<span class="die" style="animation-delay:${i * 0.12}s">${d}</span>`).join('')}<b>= ${v.total}</b></div>`).join('')}
       <p class="tiny mute">The headcount includes the Calderdale extra of +${CONFIG.yorkshireBonus}${arch.bonus ? ', and whatever your sort of keeper brings' : ''}.</p>
       <button id="reroll" ${st.attempt >= CONFIG.starterRerolls ? 'disabled' : ''}>${st.attempt >= CONFIG.starterRerolls ? 'That was your shake' : 'Shake it again (once)'}</button>`,
      `<h2>Name the hall</h2><label for="cName">What it says on the door</label><input id="cName" maxlength="40" value="${esc(st.name)}" placeholder="e.g. The Ninth Bobbin">
       <p>Sigil</p><div class="row">${Array.from({ length: SIGILS }, (_, i) => `<button data-sig="${i}" aria-pressed="${st.sigil === i}" style="${st.sigil === i ? 'border-color:var(--amber)' : ''}" aria-label="Sigil ${i + 1}">${sigilSVG(i, st.color, 34)}</button>`).join('')}</div>
       <p>Colour</p><div class="row">${COLORS.map(c => `<button data-col="${c}" aria-label="Colour ${c}" style="background:${c};width:44px;${st.color === c ? 'outline:3px solid #fff' : ''}"></button>`).join('')}</div>
       <label for="cBio" style="display:block;margin-top:10px">What other halls are allowed to read</label><textarea id="cBio" maxlength="200" rows="2">${esc(st.bio)}</textarea>`,
      `<h2>A line, and a town</h2><p class="small mute">Start holding one doctrine. More fit as you get known.</p><div class="list">${DOCTRINES.map(d => `<label class="row"><input type="radio" name="doc" value="${d.id}" ${st.doctrine === d.id ? 'checked' : ''} style="width:auto;min-height:0"><span><b>${d.name}</b><br><span class="small mute">${d.text}</span></span></label>`).join('')}</div>
       <label for="cLore" style="display:block;margin-top:8px">A line of your own (optional, said and not scored)</label><input id="cLore" maxlength="200" value="${esc(st.lore)}">
       <label for="cHq" style="display:block;margin-top:10px">Town the hall claims</label><select id="cHq">${S.geo.settlements.slice().sort((a, b) => a.name.localeCompare(b.name)).map(s => `<option value="${s.id}" ${st.hq === s.id ? 'selected' : ''}>${esc(s.name)} (${s.district})</option>`).join('')}</select>
       <p class="tiny mute">Other halls see this town and nothing finer. It need not be where you live.</p>`,
    ];
    modal(`<div style="max-width:560px;margin:0 auto">${steps[st.step]}<div class="row" style="margin-top:16px">${st.step ? '<button id="obBack">Back</button>' : ''}<span class="grow"></span><button class="primary" id="obNext">${st.step === steps.length - 1 ? 'Open the hall' : st.step === 0 ? 'Come in' : 'Next'}</button></div><p class="tiny mute">Step ${st.step + 1} of ${steps.length}</p></div>`);
    $('modalX').hidden = true;
    const grab = () => { st.leaderName = $('lName')?.value ?? st.leaderName; st.name = $('cName')?.value ?? st.name; st.bio = $('cBio')?.value ?? st.bio; st.lore = $('cLore')?.value ?? st.lore; st.hq = $('cHq')?.value ?? st.hq; const a = document.querySelector('[name=arch]:checked'); if (a) st.archetype = a.value; const d = document.querySelector('[name=doc]:checked'); if (d) st.doctrine = d.value; };
    $('modalBody').onclick = async e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.sig) { grab(); st.sigil = +b.dataset.sig; draw(); }
      if (b.dataset.col) { grab(); st.color = b.dataset.col; draw(); }
      if (b.id === 'reroll') { st.attempt = 1; draw(); }
      if (b.id === 'obBack') { grab(); st.step--; draw(); }
      if (b.id === 'obNext') {
        grab();
        if (st.step === 1 && st.leaderName.trim().length < 2) return toast('They need a name.');
        if (st.step === 3 && st.name.trim().length < 3) return toast('The door needs at least three letters.');
        if (st.step < steps.length - 1) { st.step++; draw(); return; }
        b.disabled = true; b.textContent = 'Opening…';
        const r = await G.createCult(S.db, S.uid, st, now());
        if (!r.ok) { toast(r.msg); b.disabled = false; return; }
        $('modalX').hidden = false; closeModal(); toast(`${st.name} is open, with ${r.followers} who had nowhere better.`); go('cult');
      }
    };
  };
  draw();
}

export function showOnMap(a) { go('map'); requestAnimationFrame(() => { map.resize(); map.centerOn(a.E, a.N, 0.15); S.focus = a; map.dirty = true; }); }
// ---------- routing & rendering ----------
const TABS = ['map', 'cult', 'cards', 'rivals', 'chronicle', 'admin'];
function go(tab) {
  if (!TABS.includes(tab) || (tab === 'admin' && !S.owner)) tab = 'map';
  S.tab = tab; if (location.hash.slice(1) !== tab) history.replaceState(null, '', '#' + tab);
  document.querySelectorAll('.view').forEach(v => v.classList.toggle('on', v.id === 'v-' + tab));
  document.querySelectorAll('#tabs button').forEach(b => b.dataset.tab === tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  renderAll(); if (tab === 'map') map?.resize();
}
$('tabs').onclick = e => { const b = e.target.closest('button'); if (b) go(b.dataset.tab); };
addEventListener('hashchange', () => go(location.hash.slice(1)));
let rq = 0;
export function renderAll() {
  cancelAnimationFrame(rq);
  rq = requestAnimationFrame(() => {
    renderHeader(); renderLegend(); if (map) map.dirty = true;
    if (S.tab === 'cult') renderCult(); if (S.tab === 'cards') renderCards(); if (S.tab === 'rivals') renderRivals(); if (S.tab === 'chronicle') renderChron(); if (S.tab === 'admin') renderAdmin();
    const n = S.chTo.filter(c => c.status === 'pending').length; const rb = document.querySelector('[data-tab=rivals]'); rb.lastChild.textContent = n ? `Rivals (${n})` : 'Rivals';
  });
}
$('adminBody').addEventListener('click', e => adminClick(e));
$('adminBody').addEventListener('change', e => adminChange(e));

async function tick() {
  if (!S.cult) return;
  try { const r = await G.lifeTick(S.db, S.uid, now()); if (r?.died?.length) toast(`${r.died.map(m => m.name).join(', ')} has gone where the last bus doesn't.`); if (r?.away > 1) toast(`You're back. ${r.away} days, and the kettle was still warm.`); await G.sweepExpired(S.db, S.uid, now()); } catch (e) { console.warn(e); }
}

// ---------- boot ----------
async function loadGeo() {
  const res = await fetch('data/geo.json'); const total = 310000; const rd = res.body.getReader(); let got = 0; const parts = [];
  for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; $('hSub').textContent = `Unfolding the map… ${Math.min(99, Math.round(got / total * 100))}%`; }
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
  db.collection('cults').onSnapshot(q => { S.cults = Object.fromEntries(q.docs.map(d => [d.id, d.data()])); const had = !!S.cult; S.cult = S.cults[S.uid] || null; if (!q.metadata.fromCache) { const first = !S.cultsLoaded; S.cultsLoaded = true; if (!S.cult && !$('modal').classList.contains('on')) onboarding(); if (first || !had) tick(); } renderAll(); }, onErr);
  db.collection('members').where('owner', '==', S.uid).onSnapshot(q => { S.members = q.docs.map(d => d.data()); renderAll(); }, onErr);
  db.collection('anomalies').onSnapshot(q => { S.anomalies = Object.fromEntries(q.docs.map(d => [d.id, d.data()])); renderAll(); }, onErr);
  db.collection('challenges').where('from', '==', S.uid).onSnapshot(q => { S.chFrom = q.docs.map(d => d.data()); renderAll(); }, onErr);
  db.collection('challenges').where('to', '==', S.uid).onSnapshot(q => { const before = new Set(S.chTo.filter(c => c.status === 'pending').map(c => c.id)); S.chTo = q.docs.map(d => d.data()); const nw = S.chTo.filter(c => c.status === 'pending' && !before.has(c.id)); if (nw.length && S.cultsLoaded && before.size >= 0 && S._chToLoaded) toast(`${cultName(nw[0].from)} has challenged you. See Rivals › Inbox.`); S._chToLoaded = true; renderAll(); }, onErr);
  db.collection('chron').where('uid', '==', S.uid).onSnapshot(q => { S.chron = q.docs.map(d => d.data()); renderAll(); }, onErr);
  db.doc('config/review').onSnapshot(s => { S.review = s.exists ? { anchors: {}, extra: {}, ...s.data() } : { anchors: {}, extra: {} }; renderAll(); }, onErr);
  db.collection('heritage').onSnapshot(q => { S.heritage = q.docs.flatMap(d => d.data().sites || []); renderAll(); }, onErr);
}
(async () => {
  try { S.geo = await loadGeo(); } catch (e) { $('hSub').textContent = 'The map would not unfold. Reload and try again.'; return; }
  try { await loadPortraits(); } catch (e) { console.warn('Portrait library', e); }
  $('settlementList').innerHTML = S.geo.settlements.map(s => `<option value="${esc(s.name)}">`).join('');
  map = new MapView($('mapc'), S.geo, { state: mapState, onAnchor: anchorSheet, onHq: hqSheet, onEmpty: w => { if (S.devPosMode) { S.pos = { E: w.E, N: w.N, accuracy: 5, at: now(), dev: true }; S.devPosMode = false; $('devPosBtn').classList.remove('on'); toast('Development position set. Its accuracy is shown as 5 m.'); renderHeader(); map.dirty = true; } } });
  renderChips(); renderLegend();
  $('hSub').textContent = 'Seeing who else is in…';
  await connect();
  subscribe();
  if (S.mode === 'demo') window.__cv = { S, map, anchorSheet, playableAnchors };
  go(location.hash.slice(1) || 'map');
  setInterval(() => { map.dirty = true; renderHeader(); }, 30000);
  setInterval(tick, 5 * 60000);
  setTimeout(() => { if (!S.cultsLoaded) toast('The shared world is slow to answer. It may be out of date.'); }, 10000);
})();
