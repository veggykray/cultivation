// In-memory stand-in with the same surface as the platform `db` (doc/collection/get/set/update/acquire/onSnapshot).
// Used for automated tests, and for a clearly-labelled single-device offline demo when the shared store is unavailable.
export function createMemoryDB({ persistKey = null, clock = () => Date.now() } = {}) {
  let store = new Map(); // path -> {data, version}
  const leases = new Map();
  const listeners = new Set();
  if (persistKey) try { const raw = localStorage.getItem(persistKey); if (raw) store = new Map(JSON.parse(raw)); } catch {}
  const save = () => { if (persistKey) try { localStorage.setItem(persistKey, JSON.stringify([...store])); } catch {} };
  const snap = (path, rec) => ({ id: path.split('/').pop(), exists: !!rec, data: () => rec ? JSON.parse(JSON.stringify(rec.data)) : undefined, metadata: { fromCache: false, hasPendingWrites: false } });
  const notify = () => { for (const l of [...listeners]) l(); };
  const merge = (a, b) => { const o = { ...a }; for (const k in b) o[k] = b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object' && !Array.isArray(a[k]) ? merge(a[k], b[k]) : b[k]; return o; };
  const tick = () => new Promise(r => setTimeout(r, 0));
  function doc(path) {
    return {
      id: path.split('/').pop(), path,
      async get() { await tick(); return snap(path, store.get(path)); },
      async set(data) { await tick(); const v = (store.get(path)?.version || 0) + 1; store.set(path, { data: JSON.parse(JSON.stringify(data)), version: v }); save(); notify(); },
      async update(data) { await tick(); const cur = store.get(path); if (!cur) { const e = new Error('missing'); e.code = 'invalid_argument'; throw e; } store.set(path, { data: merge(cur.data, JSON.parse(JSON.stringify(data))), version: cur.version + 1 }); save(); notify(); },
      async delete() { await tick(); store.delete(path); save(); notify(); },
      async acquire({ holder, ttlMs = 30000 }) {
        await tick();
        const l = leases.get(path), now = clock();
        if (l && l.exp > now && l.holder !== holder) return { acquired: false, expiresAt: new Date(l.exp).toISOString() };
        leases.set(path, { holder, exp: now + Math.max(1000, ttlMs) });
        return { acquired: true, holder, version: store.get(path)?.version || 0 };
      },
      async release({ holder } = {}) {
        await tick();
        const l = leases.get(path);
        if (!holder || !l || l.holder === holder) leases.delete(path);
      },
      onSnapshot(next) { const f = () => next(snap(path, store.get(path))); listeners.add(f); setTimeout(f, 0); return () => listeners.delete(f); },
      collection(sub) { return collection(path + '/' + sub); },
    };
  }
  function query(cpath, filters = [], order = null, lim = null) {
    const run = () => {
      let docs = [...store.entries()].filter(([p]) => p.startsWith(cpath + '/') && p.split('/').length === cpath.split('/').length + 1).map(([p, rec]) => snap(p, rec));
      const ops = { '==': (a, b) => a === b, '!=': (a, b) => a !== b, '<': (a, b) => a < b, '<=': (a, b) => a <= b, '>': (a, b) => a > b, '>=': (a, b) => a >= b, in: (a, b) => b.includes(a), 'not-in': (a, b) => !b.includes(a), 'array-contains': (a, b) => Array.isArray(a) && a.includes(b) };
      for (const [f, op, v] of filters) docs = docs.filter(d => ops[op](d.data()[f], v));
      if (order) docs.sort((a, b) => { const x = a.data()[order[0]], y = b.data()[order[0]]; return (x < y ? -1 : x > y ? 1 : 0) * (order[1] === 'desc' ? -1 : 1); });
      if (lim) docs = docs.slice(0, lim);
      return { docs, size: docs.length, empty: !docs.length, docChanges: () => docs.map(d => ({ type: 'added', doc: d })), metadata: { fromCache: false, hasPendingWrites: false } };
    };
    return {
      where: (f, op, v) => query(cpath, [...filters, [f, op, v]], order, lim),
      orderBy: (f, dir = 'asc') => query(cpath, filters, [f, dir], lim),
      limit: n => query(cpath, filters, order, n),
      async get() { await tick(); return run(); },
      onSnapshot(next) { const f = () => next(run()); listeners.add(f); setTimeout(f, 0); return () => listeners.delete(f); },
    };
  }
  function collection(cpath) {
    let n = 0;
    return Object.assign(query(cpath), { path: cpath, doc: id => doc(cpath + '/' + (id || ('x' + Date.now().toString(36) + (n++) + Math.random().toString(36).slice(2, 7)))), async add(data) { const d = doc(cpath + '/' + 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8)); await d.set(data); return d; } });
  }
  return { doc, collection, _store: store, memory: true };
}
