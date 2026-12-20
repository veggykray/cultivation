// Saved Cultivation state lives under the cv: prefix in localStorage.
// ?fresh=1 wipes that book, then the founding screen starts again.
export const SAVE_PREFIX = 'cv:';
export const DEMO_DB_KEY = 'cv:demo-db';

export function wantsFreshStart(search) {
  const raw = String(search || '');
  const q = new URLSearchParams(raw.startsWith('?') ? raw.slice(1) : raw);
  return q.get('fresh') === '1';
}

export function stripFreshParam(href) {
  const url = new URL(String(href || ''), 'https://cultivation.invalid/');
  url.searchParams.delete('fresh');
  const search = url.searchParams.toString();
  return url.pathname + (search ? '?' + search : '') + url.hash;
}

export function wipeLocalSave(storage) {
  if (!storage) return [];
  const keys = [];
  try {
    for (let i = 0; i < storage.length; i++) {
      const key = storage.key(i);
      if (key && key.startsWith(SAVE_PREFIX)) keys.push(key);
    }
    for (const key of keys) storage.removeItem(key);
  } catch {}
  return keys;
}

function cultivationDbName(name) {
  return !!name && /cultivation|^cv[:_-]/i.test(name);
}

export async function wipeIndexedSave(idb) {
  if (!idb) return [];
  const names = [];
  try {
    if (typeof idb.databases === 'function') {
      const list = await idb.databases();
      for (const db of list || []) {
        if (cultivationDbName(db?.name)) names.push(db.name);
      }
    }
  } catch {}
  await Promise.all(names.map(name => new Promise(resolve => {
    try {
      const req = idb.deleteDatabase(name);
      req.onsuccess = req.onerror = req.onblocked = () => resolve();
    } catch { resolve(); }
  })));
  return names;
}

export async function wipeSavedGame({ storage, indexedDB } = {}) {
  const local = wipeLocalSave(storage);
  const idb = await wipeIndexedSave(indexedDB);
  return { local, indexedDB: idb };
}
