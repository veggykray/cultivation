// Owner-only admin: coverage audit, safe-anchor review, landmark import, test rivals, reports, balance.
import { S, esc, toast, modal, closeModal, copyText, now, allAnchors, renderAll, showOnMap } from './app.js';
import { CONFIG } from './config.js';
import * as E from './engine.js';
import * as G from './game.js';

const $ = id => document.getElementById(id);
const OVERPASS = `[out:json][timeout:180];
area["name"="Calderdale"]["admin_level"="8"]->.c;
area["name"="Kirklees"]["admin_level"="8"]->.k;
(
  nwr["amenity"="place_of_worship"]["religion"="christian"](area.c);
  nwr["building"~"^(church|chapel|cathedral)$"](area.c);
  nwr["club"="freemasonry"](area.c);
  nwr["historic"](area.c);
  nwr["amenity"="place_of_worship"]["religion"="christian"](area.k);
  nwr["building"~"^(church|chapel|cathedral)$"](area.k);
  nwr["club"="freemasonry"](area.k);
  nwr["historic"](area.k);
);
out center tags;`;
const regionRings = () => [...(S.geo.regions.calderdale || []), ...(S.geo.regions.hudFootprint || []), ...(S.geo.regions.bradford || [])];
const nearestSett = (E0, N0) => S.geo.settlements.reduce((b, s) => Math.hypot(s.E - E0, s.N - N0) < Math.hypot(b.E - E0, b.N - N0) ? s : b);

function coverage() {
  const anchors = allAnchors();
  const approved = anchors.filter(a => a.review?.s === 'approved');
  return S.geo.settlements.map(s => {
    const cand = anchors.filter(a => a.settlement === s.id);
    const ap = cand.filter(a => a.review?.s === 'approved').length;
    const near = approved.reduce((m, a) => Math.min(m, Math.hypot(a.E - s.E, a.N - s.N)), Infinity);
    const her = S.heritage.filter(h => h.settlement === s.id);
    return { s, cand: cand.length, ap, dis: cand.filter(a => a.review?.s === 'disabled').length, near, churches: her.filter(h => h.category === 'church').length, masonic: her.filter(h => h.category === 'masonic').length, heritage: her.filter(h => h.category === 'heritage').length };
  });
}
export function renderAdmin() {
  if (!S.owner) { $('adminBody').innerHTML = '<p>Owner only.</p>'; return; }
  const anchors = allAnchors(), cov = coverage();
  const ap = anchors.filter(a => a.review?.s === 'approved').length, dis = anchors.filter(a => a.review?.s === 'disabled').length;
  const cats = ['church', 'masonic', 'heritage'].map(k => [k, S.heritage.filter(h => h.category === k).length]);
  const uncovered = cov.filter(c => !c.ap).length;
  const sel = S.adminState.sett; const list = sel ? anchors.filter(a => a.settlement === sel) : [];
  $('adminBody').innerHTML = `<h1>Admin</h1>
  <p class="small mute">Only the site admin sees this. What you change here, every cult sees.</p>
  <div class="row" style="gap:8px">${[['Settlements', S.geo.settlements.length], ['Candidate sites', anchors.length], ['Approved', ap], ['Disabled', dis], ['Settlements with no approved site', uncovered], ['Unplaced audit names', S.geo.auditGaps.length], ...cats.map(([k, v]) => ['Imported ' + k, v])].map(([k, v]) => `<div class="box" style="flex:1 1 140px"><div class="tiny mute">${k}</div><div style="font-size:28px;font-family:'IM Fell English',serif">${v}</div></div>`).join('')}</div>

  <h2 style="margin-top:20px">1 · Review safe anomaly sites</h2>
  <p class="small">The map now uses ${S.geo.anchors.length} verified historic spots: churches, mills, town halls, graveyards, Masonic halls, woods, castles and towers, and historic manors. The party walks or rides to a spot on the map, then stands within ${CONFIG.claimRadiusM} m of it. They are live unless you disable them. Approving one only clears the orange dot on your own map.</p>
  <label class="row"><input type="checkbox" id="showCand" style="width:auto;min-height:0" ${S.showCandidates ? 'checked' : ''}> Show unreviewed candidates on my map (orange dot)</label>
  <div class="row" style="margin-top:8px"><select id="admSett" style="max-width:340px"><option value="">Choose a settlement to review…</option>${S.geo.settlements.slice().sort((a, b) => a.name.localeCompare(b.name)).map(s => `<option value="${s.id}" ${sel === s.id ? 'selected' : ''}>${esc(s.name)} (${s.district})</option>`).join('')}</select>
  ${sel ? '<button id="apSett">Approve all in this settlement</button>' : ''}<button id="apAll">Approve every unreviewed candidate…</button></div>
  ${sel ? `<table style="margin-top:8px"><thead><tr><th>Spot</th><th>Near</th><th>Status</th><th></th></tr></thead><tbody>${list.map(a => `<tr><td>${esc(a.name)}${a.heritage ? ' <span class="pill">heritage</span>' : ''}</td><td>${esc(a.near)}</td><td>${esc(a.review?.s || 'unreviewed')}</td><td class="row" style="gap:4px"><button data-ap="${a.id}">Approve</button><button data-dis="${a.id}">Disable</button><button data-show="${a.id}">Map</button></td></tr>`).join('')}</tbody></table>` : ''}

  <h2 style="margin-top:20px">2 · Coverage by settlement</h2>
  <p class="small">Settlements come from OS Open Names populated places attached to roads in the pilot region. Places marked <i>low</i> confidence were placed from roads named after them and need a human check. Imported landmark counts fill in after step 3.</p>
  <div class="scroll"><table><thead><tr><th>Settlement</th><th>District</th><th>Confidence</th><th>Roads</th><th>Candidates</th><th>Approved</th><th>Nearest live</th><th>Churches</th><th>Masonic</th><th>Heritage</th></tr></thead><tbody>
  ${cov.sort((a, b) => a.ap - b.ap || b.s.streets - a.s.streets).map(c => `<tr><td>${esc(c.s.name)}${c.s.aliases ? ` <span class="tiny mute">(${esc(c.s.aliases.join(', '))})</span>` : ''}</td><td>${c.s.district}</td><td>${c.s.confidence}</td><td>${c.s.streets}</td><td>${c.cand}</td><td>${c.ap || '<b style="color:var(--bad)">0</b>'}</td><td>${isFinite(c.near) ? (c.near / 1000).toFixed(1) + ' km' : '—'}</td><td>${c.churches}</td><td>${c.masonic}</td><td>${c.heritage}</td></tr>`).join('')}</tbody></table></div>
  <button id="covCsv" style="margin-top:8px">Copy coverage CSV</button>
  <h3 style="margin-top:14px">Audit names not yet placed (${S.geo.auditGaps.length})</h3>
  <p class="small">${esc(S.geo.auditGaps.join(', '))}</p>
  <p class="tiny mute">In the open data reachable from this build, these are filed under a bigger post town (for example Mixenden under Halifax), and no tight cluster of roads carries their name. They need the full OS Open Names populated-place layer, or a manual anchor. Nearby anchors in the parent town still cover them for play.</p>

  <h2 style="margin-top:20px">3 · Landmark catalogue (churches, Masonic venues, listed buildings)</h2>
  <p class="small">The catalogue is a list of old buildings, kept for the admin's eyes. Nothing in it is a place to stand until you add a public spot beside it. The game does not send anyone indoors.</p>
  <h3>Verified smoke-test records (Historic England NHLE)</h3>
  <table><thead><tr><th>NHLE</th><th>Name</th><th>Grade</th><th>District</th><th>Neutral anchor</th><th></th></tr></thead><tbody>${S.geo.heritage.map(h => `<tr><td><a href="${h.url}">${h.nhle}</a></td><td>${esc(h.name)}</td><td>${h.grade}</td><td>${h.district}</td><td>${esc(h.nearestRoad)} (${h.nearestRoadDist} m)</td><td>${S.review.extra?.['h-' + h.nhle] ? '<span class="pill">added</span>' : `<button data-hanchor="${h.id}">Add anchor</button>`}</td></tr>`).join('')}</tbody></table>
  <h3 style="margin-top:12px">Import a full dataset</h3>
  <ol class="small"><li>Open <a href="https://overpass-turbo.eu/">overpass-turbo.eu</a>, paste the query below, and press Run. <button id="cpQ">Copy query</button></li><li>Choose Export, then GeoJSON, then download.</li><li>Choose the file here. NHLE GeoJSON from <a href="https://historicengland.org.uk/listing/the-list/data-downloads/">Historic England's downloads</a> works too.</li></ol>
  <pre class="tiny" style="background:#f6f1e3;color:#17140f;padding:10px;border:2px solid #17140f;white-space:pre-wrap">${esc(OVERPASS)}</pre>
  <input type="file" id="impFile" accept=".geojson,.json,application/geo+json,application/json">
  <p class="tiny mute">The import clips every record to the pilot polygon. It drops duplicates (same source ID; the same place within 30 m; one Masonic hall however many lodges meet there) and saves the results to the shared catalogue. OpenStreetMap data is © OpenStreetMap contributors under ODbL. Don't import West Yorkshire HER data without written permission from WYAAS.</p>
  <div id="impReport"></div>
  ${S.heritage.length ? `<details><summary>${S.heritage.length} catalogued sites</summary><div class="scroll"><table><tbody>${S.heritage.slice(0, 600).map(h => `<tr><td>${esc(h.category)}</td><td>${esc(h.name)}</td><td>${esc(h.sources.map(s => s.type + ':' + s.id).join(' '))}</td><td>${esc(S.geo.settlements.find(s => s.id === h.settlement)?.name || '')}</td></tr>`).join('')}</tbody></table></div></details>` : ''}

  <h2 style="margin-top:20px">4 · Test rivals</h2>
  <p class="small">For testing on your own: a test cult run by the game. It is marked <i>(test rival)</i> so nobody takes it for a neighbour.</p>
  <button id="npc">Add a test rival</button> <span class="tiny mute">${Object.values(S.cults).filter(c => c.npc).length} active</span>
  <p style="margin-top:10px"><button id="prepPriest">Prepare a test Priest</button> <span class="tiny mute">DEV fixture. Ordains a Priest so promotion and the First Convocation can be tried immediately.</span></p>

  <h2 style="margin-top:20px">5 · Reports</h2><div id="reports" class="small mute">Loading…</div>

  <h2 style="margin-top:20px">6 · The numbers</h2><p class="small">Every figure the rite uses sits in <code>js/config.js</code>. Change a number there and both the game and this screen follow. The contest scorer is the temporary one; it can be swapped when the proper cards are copied up.</p>
  <button id="cpCfg">Copy current config</button>`;
  S.db.collection('reports').get().then(q => { const el = $('reports'); if (el) el.innerHTML = q.docs.map(d => d.data()).map(r => `<div>${new Date(r.at).toLocaleString('en-GB')} · about ${esc(S.cults[r.about]?.name || r.about)}: ${esc(r.text)}</div>`).join('') || 'No reports.'; });
}

async function setReview(fn) {
  const ref = S.db.doc('config/review');
  const s = await ref.get(); const cur = s.exists ? s.data() : { anchors: {}, extra: {} };
  cur.anchors ||= {}; cur.extra ||= {};
  fn(cur); cur.updatedAt = now(); await ref.set(cur);
}
const mark = (ids, st) => setReview(cur => { for (const id of ids) cur.anchors[id] = { s: st, by: S.uid, at: now() }; });

export async function adminClick(e) {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.ap) { await mark([d.ap], 'approved'); toast('Approved.'); }
  else if (d.dis) { await mark([d.dis], 'disabled'); toast('Disabled.'); }
  else if (d.show) { const a = allAnchors().find(x => x.id === d.show); showOnMap(a); toast(`${a.name}: ${a.town || ''} · built ${a.built || 'before 1940'}`); }
  else if (b.id === 'apSett') { const ids = allAnchors().filter(a => a.settlement === S.adminState.sett && !a.review).map(a => a.id); await mark(ids, 'approved'); toast(`Approved ${ids.length}.`); }
  else if (b.id === 'apAll') {
    const ids = allAnchors().filter(a => !a.review).map(a => a.id);
    modal(`<h2>Approve ${ids.length} historic buildings?</h2><p>Each one is a verified pre-1940 landmark. Approving means you accept the public pavement outside as a safe place to stand. You can disable any site later, and players are always told to stay public and outdoors.</p><button class="primary" id="apAllGo">Approve all ${ids.length}</button>`);
    $('apAllGo').onclick = async () => { $('apAllGo').disabled = true; await mark(ids, 'approved'); closeModal(); toast(`Approved ${ids.length} sites.`); };
  }
  else if (d.hanchor) {
    const h = S.geo.heritage.find(x => x.id === d.hanchor);
    await setReview(cur => { const id = 'h-' + h.nhle; cur.extra[id] = { id, name: 'The ' + ['Lantern', 'Ashen', 'Hollow', 'Mossed'][h.nhle % 4] + ' ' + ['Waymark', 'Threshold', 'Ledger', 'Lintel'][(h.nhle >> 3) % 4], near: h.nearestRoad, settlement: nearestSett(h.nearestRoadE, h.nearestRoadN).id, district: h.district, E: h.nearestRoadE, N: h.nearestRoadN, radius: CONFIG.claimRadiusM, kind: 'heritage', heritage: h.nhle, source: 'NHLE + nearest OS Open Names road point' }; });
    toast('Neutral anchor added as a candidate. Approve it in step 1.');
  }
  else if (b.id === 'cpQ') copyText(OVERPASS);
  else if (b.id === 'covCsv') copyText(['settlement,district,confidence,roads,candidates,approved,nearest_live_km,churches,masonic,heritage', ...coverage().map(c => [c.s.name, c.s.district, c.s.confidence, c.s.streets, c.cand, c.ap, isFinite(c.near) ? (c.near / 1000).toFixed(2) : '', c.churches, c.masonic, c.heritage].join(','))].join('\n'));
  else if (b.id === 'npc') { b.disabled = true; await G.createNpcCult(S.db, now(), Object.values(S.cults).filter(c => c.npc).length); toast('A test rival cult has been added.'); }
  else if (b.id === 'prepPriest') { const r = await G.prepareTestPriest(S.db, S.uid, now()); toast(r.ok ? 'A test Priest is ready. Open the Hall tab for the First Convocation.' : r.msg); }
  else if (b.id === 'cpCfg') copyText(JSON.stringify(CONFIG, (k, v) => typeof v === 'function' ? String(v) : v, 1));
}
export async function adminChange(e) {
  if (e.target.id === 'admSett') { S.adminState.sett = e.target.value; renderAdmin(); }
  if (e.target.id === 'showCand') { S.showCandidates = e.target.checked; renderAll(); }
  if (e.target.id === 'impFile' && e.target.files[0]) importFile(e.target.files[0]);
}

// ---------- import pipeline ----------
function centroid(g) {
  if (!g) return null;
  if (g.type === 'Point') return g.coordinates;
  const pts = []; const walk = c => typeof c[0] === 'number' ? pts.push(c) : c.forEach(walk); walk(g.coordinates);
  return pts.length ? [pts.reduce((a, p) => a + p[0], 0) / pts.length, pts.reduce((a, p) => a + p[1], 0) / pts.length] : null;
}
function classify(p) {
  const t = p.tags || p; const name = String(t.name || t.Name || t.NAME || '');
  if (t.club === 'freemasonry' || /masonic|freemason/i.test(name)) return 'masonic';
  if ((t.amenity === 'place_of_worship' && (t.religion === 'christian' || !t.religion)) || /^(church|chapel|cathedral)$/.test(t.building || '') || /\b(church|chapel|minster|cathedral)\b/i.test(name)) return 'church';
  if (t.historic || t.heritage || t.ListEntry || t.listentry || t.LIST_ENTRY || t.Grade || t.GRADE) return 'heritage';
  return null;
}
const norm = s => String(s || '').toLowerCase().replace(/\b(the|of|st|saint|church|chapel)\b/g, '').replace(/[^a-z0-9]/g, '');
async function importFile(file) {
  const out = $('impReport'); out.innerHTML = '<p>Reading…</p>';
  let gj; try { gj = JSON.parse(await file.text()); } catch { out.innerHTML = '<p class="banner">That file is not valid JSON.</p>'; return; }
  const feats = gj.features || []; const rings = regionRings();
  const rep = { raw: feats.length, unclassified: 0, outside: 0, dupSource: 0, dupNear: 0, kept: 0 };
  const existing = S.heritage.slice(); const seen = new Set(existing.flatMap(h => h.sources.map(s => s.type + ':' + s.id)));
  const added = [];
  for (const f of feats) {
    const p = f.properties || {}; const cat = classify(p); if (!cat) { rep.unclassified++; continue; }
    const c = centroid(f.geometry); if (!c) { rep.unclassified++; continue; }
    const bng = Math.abs(c[0]) <= 180 && Math.abs(c[1]) <= 90 ? E.wgs84ToBng(c[1], c[0]) : { E: c[0], N: c[1] };
    if (!E.pointInRings(bng.E, bng.N, rings)) { rep.outside++; continue; }
    const sid = String(p['@id'] || f.id || p.id || p.ListEntry || p.listentry || p.LIST_ENTRY || ''); const type = p.ListEntry || p.LIST_ENTRY || p.listentry ? 'nhle' : 'osm';
    if (sid && seen.has(type + ':' + sid)) { rep.dupSource++; continue; }
    const name = String(p.name || p.Name || p.NAME || (p.tags || {}).name || 'Unnamed ' + cat);
    const pool = existing.concat(added);
    const near = pool.find(h => h.category === cat && Math.hypot(h.E - bng.E, h.N - bng.N) < (cat === 'masonic' ? 40 : 30) && (cat === 'masonic' || norm(h.name) === norm(name) || norm(h.name).includes(norm(name)) || norm(name).includes(norm(h.name))));
    if (near) { near.sources.push({ type, id: sid }); seen.add(type + ':' + sid); rep.dupNear++; continue; }
    const s = nearestSett(bng.E, bng.N);
    added.push({ id: 'hs-' + E.hash(type + sid + name).toString(36), name: name.slice(0, 120), category: cat, E: Math.round(bng.E), N: Math.round(bng.N), grade: p.Grade || p.GRADE || p.heritage || null, sources: [{ type, id: sid }], settlement: s.id, district: s.district, verification: 'imported-unreviewed', importedAt: now(), file: file.name.slice(0, 80) });
    seen.add(type + ':' + sid); rep.kept++;
  }
  const ex = (await S.db.collection('heritage').get()).size;
  for (let i = 0; i < added.length; i += 400) await S.db.doc(`heritage/batch-${ex + i / 400}-${now().toString(36)}`).set({ sites: added.slice(i, i + 400), at: now(), file: file.name.slice(0, 80) });
  out.innerHTML = `<div class="box small"><b>Import finished: ${esc(file.name)}</b><br>Raw features ${rep.raw} · not a church, Masonic venue or heritage record ${rep.unclassified} · outside the pilot region ${rep.outside} · duplicate source IDs ${rep.dupSource} · merged as the same place ${rep.dupNear} · <b>new catalogue sites ${rep.kept}</b> (churches ${added.filter(a => a.category === 'church').length}, Masonic venues ${added.filter(a => a.category === 'masonic').length}, heritage ${added.filter(a => a.category === 'heritage').length}).<br>Catalogue sites stay inactive. Their nearest road anchors are already in the review list.</div>`;
}
