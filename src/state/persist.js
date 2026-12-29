// Where APEX OS keeps its data on the phone.
//
// Main copy: IndexedDB (database "apex_os", store "kv", key "master"). It holds
// far more than localStorage's ~5 MB and stores the state object without
// turning it into text first.
// Fallback copy: localStorage['apex_os_v1_master_data'], the original home of
// the data. It is still written on a slower schedule and when the app is hidden,
// as a best-effort mirror. If it no longer fits, that is fine as long as
// IndexedDB saved.
// Restore points: IndexedDB store "snapshots", one per day, newest 7 kept.
import { STORAGE_KEY, SNAPSHOT_KEY } from './defaults.js';
import { clearLive } from '../lib/live.js';

const DB_NAME = 'apex_os';
const DB_VERSION = 1;
const KV = 'kv';
const SNAPS = 'snapshots';
const MASTER = 'master';
export const SNAPSHOT_DAYS = 7;
const BEFORE_KEPT = 5; // "before import" and "before restore" points

let dbPromise = null;

function openDB() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    let req;
    try {
      if (typeof indexedDB === 'undefined') throw new Error('IndexedDB unavailable');
      req = indexedDB.open(DB_NAME, DB_VERSION);
    } catch (e) {
      reject(e);
      return;
    }
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(KV)) db.createObjectStore(KV);
      if (!db.objectStoreNames.contains(SNAPS)) db.createObjectStore(SNAPS, { keyPath: 'day' });
    };
    req.onsuccess = () => {
      const db = req.result;
      // If iOS closes the connection, open a fresh one next time.
      db.onclose = () => {
        dbPromise = null;
      };
      db.onversionchange = () => {
        db.close();
        dbPromise = null;
      };
      resolve(db);
    };
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error('IndexedDB blocked'));
  });
  dbPromise.catch(() => {
    dbPromise = null;
  });
  return dbPromise;
}

function run(store, mode, fn) {
  return openDB().then(
    (db) =>
      new Promise((resolve, reject) => {
        const tx = db.transaction(store, mode);
        const s = tx.objectStore(store);
        let result;
        const req = fn(s);
        if (req) req.onsuccess = () => (result = req.result);
        tx.oncomplete = () => resolve(result);
        tx.onerror = () => reject(tx.error);
        tx.onabort = () => reject(tx.error || new Error('aborted'));
      }),
  );
}

// ---------- main copy ----------

export const idbGetMaster = () => run(KV, 'readonly', (s) => s.get(MASTER));
export const idbSetMaster = (state) => run(KV, 'readwrite', (s) => s.put(state, MASTER));
// Other keys in the same store, such as progress photos ("photo:<id>"), kept out of
// the master state so they never weigh down saves or the localStorage mirror.
export const idbGetKey = (key) => run(KV, 'readonly', (s) => s.get(key));
export const idbSetKey = (key, value) => run(KV, 'readwrite', (s) => s.put(value, key));
export const idbDeleteKey = (key) => run(KV, 'readwrite', (s) => s.delete(key));
export const idbClearAll = () =>
  Promise.all([run(KV, 'readwrite', (s) => s.clear()), run(SNAPS, 'readwrite', (s) => s.clear())]);

// { raw, data } where data is null when the text can't be read; null when empty.
export function lsGetMaster() {
  let raw = null;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
  if (!raw) return null;
  try {
    return { raw, data: JSON.parse(raw) };
  } catch {
    return { raw, data: null };
  }
}

// Returns null on success, or 'quota' / 'unavailable'.
export function lsSetMaster(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return null;
  } catch (e) {
    return e && (e.name === 'QuotaExceededError' || e.code === 22) ? 'quota' : 'unavailable';
  }
}

export function lsClearAll() {
  try {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(SNAPSHOT_KEY);
    clearLive();
  } catch {
    /* ignore */
  }
}

// ---------- restore points ----------

function lsSnapshots() {
  try {
    const list = JSON.parse(localStorage.getItem(SNAPSHOT_KEY) || '[]');
    return Array.isArray(list) ? list.filter((s) => s && s.day && s.data) : [];
  } catch {
    return [];
  }
}

const byNewest = (a, b) => String(b.at || b.day).localeCompare(String(a.at || a.day));

export async function readSnapshots() {
  try {
    const list = await run(SNAPS, 'readonly', (s) => s.getAll());
    return (list || []).sort(byNewest);
  } catch {
    return lsSnapshots();
  }
}

// Keeps the newest SNAPSHOT_DAYS daily points plus the latest few "before import/restore" points.
export async function putSnapshot(day, data) {
  await run(SNAPS, 'readwrite', (s) => s.put({ day, at: new Date().toISOString(), data }));
  const all = (await readSnapshots()).sort(byNewest);
  const daily = all.filter((x) => !x.day.startsWith('before-'));
  const before = all.filter((x) => x.day.startsWith('before-'));
  const drop = [...daily.slice(SNAPSHOT_DAYS), ...before.slice(BEFORE_KEPT)];
  if (drop.length) await run(SNAPS, 'readwrite', (s) => drop.forEach((x) => s.delete(x.day)));
}

// Copies the old localStorage restore points into IndexedDB, then frees their
// localStorage space (they are full copies of the data and crowd out the mirror).
export async function migrateSnapshots() {
  const old = lsSnapshots();
  if (!old.length) return;
  const have = new Set((await readSnapshots()).map((s) => s.day));
  const add = old.filter((s) => !have.has(s.day));
  if (add.length) await run(SNAPS, 'readwrite', (s) => add.forEach((x) => s.put({ day: x.day, at: x.at || null, data: x.data })));
  // Only remove the old copies once every one of them is readable from IndexedDB.
  const now = new Set((await readSnapshots()).map((s) => s.day));
  if (old.every((s) => now.has(s.day))) {
    try {
      localStorage.removeItem(SNAPSHOT_KEY);
    } catch {
      /* ignore */
    }
  }
}

// ---------- storage meter ----------

export async function storageInfo(state) {
  let dataBytes = 0;
  try {
    dataBytes = new Blob([JSON.stringify(state)]).size;
  } catch {
    /* ignore */
  }
  let usage = null;
  let quota = null;
  let persisted = null;
  try {
    const est = await navigator.storage?.estimate?.();
    if (est) {
      usage = est.usage ?? null;
      quota = est.quota ?? null;
    }
    persisted = (await navigator.storage?.persisted?.()) ?? null;
  } catch {
    /* ignore */
  }
  return { dataBytes, usage, quota, persisted };
}
