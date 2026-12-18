import assert from 'node:assert/strict';
import { createMemoryDB } from '../js/memdb.js';
import * as G from '../js/game.js';
import * as E from '../js/engine.js';
import { CONFIG } from '../js/config.js';
import { loadPortraits, pickPortrait, acquirePortrait, configurePortraits, portraitConfig } from '../js/portraits.js';
import fs from 'node:fs';
const geo = JSON.parse(fs.readFileSync(new URL('../data/geo.json', import.meta.url)));
let pass = 0, fail = 0; const results = [];
async function t(name, fn) { try { await fn(); pass++; results.push('PASS ' + name); } catch (e) { fail++; results.push('FAIL ' + name + ' :: ' + e.message); } }
let now = Date.UTC(2026, 11, 18, 12);
const clock = () => now;
const REFS = [[53.72,-1.86,409336.2,424852.4],[53.645,-1.78,414641.2,416521.5],[53.74,-2.1,393501.6,427073.2]];
const regionRings = [...geo.regions.calderdale, ...geo.regions.hudFootprint];

await t('geo: NHLE smoke records inside pilot region, correct districts', () => {
  const by = Object.fromEntries(geo.heritage.map(h => [h.nhle, h]));
  for (const n of [1273056, 1133928, 1420396]) { assert.equal(by[n].district, 'Calderdale'); assert.ok(E.pointInRings(by[n].E, by[n].N, regionRings)); }
  assert.equal(by[1277385].district, 'Kirklees'); assert.ok(E.pointInRings(by[1277385].E, by[1277385].N, geo.regions.hudFootprint));
});
await t('geo: future expansion sites are inactive and absent from anchors', () => {
  assert.ok(geo.futureTests.every(f => f.status === 'future-inactive'));
  assert.ok(!geo.anchors.some(a => /Riddlesden|Kirkstall|Pontefract/.test(a.near)));
});
await t('geo: all anchors inside region polygon; none on motorway/A-road-only names', () => {
  for (const a of geo.anchors) { assert.ok(E.pointInRings(a.E, a.N, regionRings), a.id); assert.ok(!/^(M\d|A\d+$)/.test(a.near), a.near); }
});
await t('geo: point outside region (Bradford city centre-ish grid) is rejected', () => { assert.ok(!E.pointInRings(416500, 433000, regionRings)); });
await t('geo: every settlement has an anchor within 1.5 km', () => {
  for (const s of geo.settlements) assert.ok(geo.anchors.some(a => Math.hypot(a.E - s.E, a.N - s.N) < 1500), s.name);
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
await t('members: rarity budgets, caps, spikes, perks, tiered names, legacy stats', () => {
  const gaps = { common: [], mythic: [] };
  let liabilities = 0, nCommon = 0;
  for (const rarity of Object.keys(CONFIG.statBudget)) {
    const [lo, hi] = CONFIG.statBudget[rarity];
    const cap = CONFIG.statCap[rarity];
    for (let i = 0; i < 40; i++) {
      const m = E.genMember(rarity + ':' + i, { rarity });
      const s = E.memberStats(m);
      const vals = E.STAT_KEYS.map(k => s[k]);
      const sum = vals.reduce((a, b) => a + b, 0);
      assert.ok(sum >= lo && sum <= hi, `${rarity} sum ${sum}`);
      assert.equal(sum, m.statTotal);
      assert.ok(vals.every(v => v >= 0 && v <= cap), `${rarity} ${vals} cap ${cap}`);
      assert.ok(E.nameInBand(m.name, rarity), `${rarity} name ${m.name}`);
      assert.ok(m.quirk && m.quote && m.backstory.length > 24);
      assert.ok(m.lifespan >= CONFIG.lifespan.min && m.lifespan <= CONFIG.lifespan.max);
      if (rarity === 'common') {
        nCommon++;
        assert.equal(m.perks.length, 1);
        assert.ok(m.perks[0].fx);
        assert.ok(m.liabilities.length <= 1);
        if (m.liabilities.length) { liabilities++; assert.ok(m.liabilities[0].fx); }
      } else if (rarity === 'uncommon' || rarity === 'rare' || rarity === 'epic') {
        assert.equal(m.perks.length, 1);
        assert.equal(m.liabilities.length, 0);
        assert.ok(m.perks[0].scale === 'solid' || m.perks[0].scale === 'strong');
      } else {
        assert.equal(m.perks.length, 2);
        assert.equal(m.liabilities.length, 0);
        assert.equal(m.perks[0].scale, 'major');
        assert.ok(Math.max(...vals) > 10, rarity + ' should break 10');
      }
      if (rarity === 'epic') assert.ok(Math.max(...vals) <= 10);
      if (rarity === 'common' || rarity === 'mythic') gaps[rarity].push(Math.max(...vals) - Math.min(...vals));
    }
  }
  const avg = arr => arr.reduce((a, b) => a + b, 0) / arr.length;
  assert.ok(avg(gaps.mythic) > avg(gaps.common) + 4, `mythic gap ${avg(gaps.mythic)} vs common ${avg(gaps.common)}`);
  const rate = liabilities / nCommon;
  assert.ok(rate > 0.15 && rate < 0.7, 'liability rate ' + rate);
  const quirks = Array.from({ length: 240 }, (_, i) => E.genMember('quirk-' + i, { rarity: 'common' }).quirk);
  assert.ok(quirks.some(q => /wet coins/i.test(q)));
  assert.ok(quirks.some(q => /bin lorry/i.test(q)));
  assert.ok(quirks.some(q => /raffle/i.test(q)));
  const legacy = { stats: { loyalty: 3, charisma: 4, strength: 5, cunning: 6 } };
  assert.deepEqual(E.memberStats(legacy), { devotion: 3, charm: 4, menace: 5, occult: 6 });
  assert.equal(E.power(legacy), 18);
  assert.equal(E.canonicalStat('loyalty'), 'devotion');
});
await t('portraits: 240 plates on disk, unique picks, fallback, remote hook', async () => {
  const manifest = await loadPortraits();
  assert.equal(manifest.length, 240);
  const counts = {};
  for (const p of manifest) {
    counts[p.tier] = (counts[p.tier] || 0) + 1;
    assert.equal(p.id, `${p.tier}-${p.id.split('-')[1]}`);
    assert.ok(p.path.startsWith(`assets/portraits/${p.tier}/`));
    assert.ok(fs.existsSync(new URL('../' + p.path, import.meta.url)), p.path);
  }
  assert.deepEqual(counts, { common: 60, uncommon: 50, rare: 45, epic: 35, legendary: 30, mythic: 20 });
  const taken = [];
  for (let i = 0; i < 60; i++) {
    const plate = pickPortrait({ tier: 'common', seed: 'plate-' + i, takenIds: taken });
    assert.equal(plate.fallback, false);
    assert.ok(!taken.includes(plate.id), plate.id);
    taken.push(plate.id);
  }
  assert.equal(new Set(taken).size, 60);
  const reused = pickPortrait({ tier: 'common', seed: 'overflow', takenIds: taken });
  assert.ok(taken.includes(reused.id));
  const fallback = pickPortrait({ tier: 'mythic', seed: 'empty', manifest: [] });
  assert.equal(fallback.fallback, true);
  assert.equal(fallback.path, '');
  const same = pickPortrait({ tier: 'rare', seed: 'stable', takenIds: [] });
  assert.deepEqual(same, pickPortrait({ tier: 'rare', seed: 'stable', takenIds: [] }));
  configurePortraits({ provider: 'remote', remote: { libraryUrl: 'https://portraits.invalid/library', generateUrl: 'https://portraits.invalid/generate' } });
  const orig = globalThis.fetch;
  globalThis.fetch = async () => { throw new Error('offline'); };
  try {
    const plate = await acquirePortrait({ tier: 'epic', seed: 'remote-fallback', takenIds: [] });
    assert.equal(plate.tier, 'epic');
    assert.ok(plate.path.endsWith('.webp'));
    assert.equal(portraitConfig.provider, 'remote');
  } finally {
    globalThis.fetch = orig;
    configurePortraits({ provider: 'local', remote: null });
  }
});
await t('onboarding: dice recomputed from seed, reroll capped, cohort persisted', async () => {
  const db = createMemoryDB({ clock });
  const r = await G.createCult(db, 'u1', { name: 'Order of Test', leaderName: 'Mags', archetype: 'scholar', attempt: 99, faith: 999, hq: 'halifax-calderdale' }, now);
  assert.ok(r.ok); assert.equal(r.cult.rollAttempt, CONFIG.starterRerolls);
  assert.equal(r.cult.attrs.faith, E.rollLeader('u1', 1, { bonus: { mystery: 2 } }).faith.total);
  assert.equal((await G.membersOf(db, 'u1')).length, r.followers);
  assert.equal((await G.createCult(db, 'u1', { name: 'Again', leaderName: 'X' }, now)).ok, false);
});
const anchor = geo.anchors[10];
const at = (dx = 0) => ({ E: anchor.E + dx, N: anchor.N, accuracy: 8, at: now });
await t('claims: GPS denied / inaccurate / out of range rejected gently', async () => {
  const db = createMemoryDB({ clock }); await G.createCult(db, 'u1', { name: 'Order A', leaderName: 'Ann' }, now);
  assert.equal((await G.claimAnomaly(db, 'u1', anchor, null, now)).code, 'no_position');
  assert.equal((await G.claimAnomaly(db, 'u1', anchor, { ...at(), accuracy: 90 }, now)).code, 'inaccurate');
  assert.equal((await G.claimAnomaly(db, 'u1', anchor, at(250), now)).code, 'range');
  assert.equal((await G.claimAnomaly(db, 'u1', anchor, { ...at(), at: now - 600000 }, now)).code, 'stale');
});
await t('claims: two concurrent claimers -> exactly one winner, unique member, cooldown set', async () => {
  const db = createMemoryDB({ clock });
  await G.createCult(db, 'u1', { name: 'Order A', leaderName: 'Ann' }, now); await G.createCult(db, 'u2', { name: 'Order B', leaderName: 'Bea' }, now);
  const [r1, r2] = await Promise.all([G.claimAnomaly(db, 'u1', anchor, at(), now), G.claimAnomaly(db, 'u2', anchor, at(20), now)]);
  const wins = [r1, r2].filter(r => r.ok); assert.equal(wins.length, 1, JSON.stringify([r1.code, r2.code]));
  const loserR = [r1, r2].find(r => !r.ok); assert.ok(['busy', 'cooldown', 'taken'].includes(loserR.code));
  const a = (await db.doc('anomalies/' + anchor.id).get()).data();
  assert.equal(a.cycle, 1); assert.equal(a.readySince, now + 7 * E.DAY);
  const ms = (await db.collection('members').get()).docs.filter(d => d.id.startsWith('m-' + anchor.id)); assert.equal(ms.length, 1);
  const retry = await G.claimAnomaly(db, wins[0].member.owner, anchor, at(), now); assert.ok(retry.ok && retry.repeat);
  assert.equal((await db.collection('members').get()).docs.filter(d => d.id.startsWith('m-' + anchor.id)).length, 1);
  now += 8 * E.DAY;
  const again = await G.claimAnomaly(db, 'u2', anchor, { ...at(), at: now }, now); assert.ok(again.ok); assert.equal(again.member.rarity, 'common');
  now -= 8 * E.DAY;
});
await t('daily: one major action per day, double-click safe, events + upgrades', async () => {
  const db = createMemoryDB({ clock }); await G.createCult(db, 'u1', { name: 'Order A', leaderName: 'Ann', doctrine: 'craft' }, now);
  const [a, b] = await Promise.all([G.dailyAction(db, 'u1', 'gather', {}, now), G.dailyAction(db, 'u1', 'ritual', {}, now)]);
  assert.equal([a, b].filter(x => x.ok).length, 1);
  assert.equal((await G.dailyAction(db, 'u1', 'research', {}, now)).code, 'used');
  const r = await G.dailyAction(db, 'u1', 'event', { choice: 1 }, now + E.DAY); assert.ok(r.ok);
  await db.doc('cults/u1').update({ attrs: { ...(await G.getCult(db, 'u1')).attrs, resources: 20 } });
  const u = await G.dailyAction(db, 'u1', 'upgrade', { room: 'meeting' }, now + 2 * E.DAY); assert.ok(u.ok); assert.equal((await G.getCult(db, 'u1')).rooms.meeting, 1);
});
await t('ageing: lifespan death archived, idempotent', async () => {
  const db = createMemoryDB({ clock }); await G.createCult(db, 'u1', { name: 'Order A', leaderName: 'Ann' }, now);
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
  for (const id of R.transfers) { const m = (await db.doc('members/' + id).get()).data(); const old = beforeB.find(x => x.id === id); assert.equal(m.owner, 'u1'); assert.equal(m.name, old.name); assert.equal(m.lifespan, old.lifespan); assert.equal(m.portrait, old.portrait); assert.equal(m.portraitId, old.portraitId); assert.equal(m.allegiance, CONFIG.transferAllegiance); }
  assert.equal((await db.collection('ledger').get()).size, 3);
  assert.ok((await db.collection('members').where('lock', '==', c.id).get()).empty);
  const again = await G.resolveChallenge(db, 'u2', c.id, now); assert.ok(again.ok); assert.equal((await db.collection('ledger').get()).size, 3);
  const total = (await db.collection('members').get()).size; assert.equal(total, beforeB.length + (await G.membersOf(db, 'u1')).length - 3);
  assert.equal((await G.createChallenge(db, 'u1', 'u2', { ranked: true, stake: 1, hand: await pick('u1') }, now + 3600e3)).ok, false, 'pairwise cooldown / daily limit');
});
await t('multiplayer: practice never transfers; decline/expiry release locks; grace protects new cults', async () => {
  const db = createMemoryDB({ clock });
  await G.createCult(db, 'u1', { name: 'Order A', leaderName: 'Ann' }, now - 3 * E.DAY); await G.createCult(db, 'u2', { name: 'Order B', leaderName: 'Bea' }, now - 3 * E.DAY); await G.createCult(db, 'u3', { name: 'Order C', leaderName: 'Cy' }, now);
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
  for (let i = 0; i < 4; i++) { const m = E.genMember(`n:${i}`, { rarity: 'epic', day: E.worldDay(now) }); await db.doc('members/' + m.id).set({ ...m, owner: 'u1', status: 'active', slot: 'reserve', protected: false, lock: null, history: [] }); }
  const npc = await G.createNpcCult(db, now, 0);
  const day = E.worldDay(now); const hand = (await G.membersOf(db, 'u1')).filter(m => G.eligibleForHand(m, 'u1', day)).slice(0, 5).map(m => m.id);
  const c = await G.createChallenge(db, 'u1', npc, { ranked: true, stake: 2, hand }, now); assert.ok(c.ok, c.msg);
  assert.equal((await db.doc('challenges/' + c.id).get()).data().status, 'resolved');
});
console.log(results.join('\n')); console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
