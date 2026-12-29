import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { STORAGE_KEY, SCHEMA_VERSION, defaultState, emptyDay } from './defaults.js';
import { idbGetMaster, idbSetMaster, idbClearAll, lsSetMaster, lsClearAll, migrateSnapshots, putSnapshot, readSnapshots } from './persist.js';
import { todayKey } from '../lib/util.js';
import { normalizeGym } from '../data/gyms.js';
import { CLAUDE_MODEL } from '../lib/claude.js';

// ---------- persistence ----------

const isPlainObject = (v) => v && typeof v === 'object' && !Array.isArray(v);

// Saved values always win; defaults only fill in fields that don't exist yet.
// This is what keeps history safe when new features add new fields.
export function deepMerge(defaults, saved) {
  if (!isPlainObject(defaults)) return saved === undefined ? defaults : saved;
  if (!isPlainObject(saved)) return defaults;
  const out = { ...saved };
  for (const k of Object.keys(defaults)) {
    if (k in saved) {
      out[k] = isPlainObject(defaults[k]) && isPlainObject(saved[k]) ? deepMerge(defaults[k], saved[k]) : saved[k];
    } else {
      out[k] = defaults[k];
    }
  }
  return out;
}

export function normalize(raw) {
  const merged = deepMerge(defaultState(), raw || {});
  // Fill in day fields added in later versions without touching existing values.
  for (const k of Object.keys(merged.days || {})) merged.days[k] = deepMerge(emptyDay(), merged.days[k]);
  // Gyms live in an array, which the merge doesn't reach: fill in gym fields
  // added later (details, location radius, …) without changing saved values.
  if (Array.isArray(merged.gyms) && merged.gyms.length) merged.gyms = merged.gyms.map(normalizeGym);
  else {
    const fresh = defaultState();
    merged.gyms = fresh.gyms;
    merged.activeGymId = fresh.activeGymId;
  }
  // APEX only uses Haiku: a model picked in an older version (or in a restored
  // backup) is switched over. The field stays so older backups still load.
  merged.settings.model = CLAUDE_MODEL;
  merged.version = SCHEMA_VERSION;
  return merged;
}

// Unreadable saved text: keep a copy of the original before anything overwrites it.
function keepUnreadable(raw) {
  try {
    if (raw) localStorage.setItem(STORAGE_KEY + '_unreadable_backup', raw);
  } catch {
    /* ignore */
  }
}

const savedAt = (s) => (s && s.meta && s.meta.savedAt) || '';

// Picks the newest readable copy (IndexedDB or the localStorage fallback),
// moves old data into IndexedDB and checks the copy before relying on it.
// Returns { state, mode } where mode is 'idb' or 'ls' (IndexedDB not usable).
export async function loadState() {
  let fromIdb = null;
  let idbOk = true;
  try {
    fromIdb = await idbGetMaster();
  } catch {
    idbOk = false;
  }
  let fromLs = null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      try {
        fromLs = JSON.parse(raw);
      } catch {
        keepUnreadable(raw);
      }
    }
  } catch {
    /* localStorage unavailable */
  }

  let chosen = fromIdb;
  let source = 'idb';
  if (!fromIdb || (fromLs && savedAt(fromLs) > savedAt(fromIdb))) {
    chosen = fromLs;
    source = 'ls';
  }
  const state = chosen ? normalize(chosen) : defaultState();
  if (!idbOk) return { state, mode: 'ls' };

  if (source === 'ls' && chosen) {
    // First run after the upgrade (or IndexedDB was cleared): copy and verify.
    try {
      const copy = stamp(state);
      await idbSetMaster(copy);
      const back = await idbGetMaster();
      if (JSON.stringify(back) !== JSON.stringify(copy)) return { state, mode: 'ls' };
    } catch {
      return { state, mode: 'ls' };
    }
  }
  try {
    await migrateSnapshots();
  } catch {
    /* old restore points stay in localStorage */
  }
  return { state, mode: 'idb' };
}

// Set right before an intentional wipe so the save-on-close can't write data back.
let suspended = false;
export function suspendPersistence() {
  suspended = true;
}

// Deletes every copy of the data on this phone, then reloads.
export async function eraseAllData() {
  suspendPersistence();
  try {
    await idbClearAll();
  } catch {
    /* ignore */
  }
  lsClearAll();
  window.location.reload();
}

const stamp = (state) => ({ ...state, meta: { ...state.meta, savedAt: new Date().toISOString() } });

// One restore point per day (newest 7 kept), stored apart from live data.
async function snapshot(state, mode) {
  if (suspended) return false;
  const today = todayKey();
  if (state.meta?.lastSnapshot === today) return false;
  if (mode !== 'idb') return false;
  try {
    await putSnapshot(today, state);
    return true;
  } catch {
    return false;
  }
}

export { readSnapshots };

// ---------- store context ----------

const StoreCtx = createContext(null);

export function StoreProvider({ children }) {
  const [boot, setBoot] = useState(null);
  useEffect(() => {
    let live = true;
    loadState()
      .catch(() => ({ state: defaultState(), mode: 'ls' }))
      .then((b) => live && setBoot(b));
    return () => {
      live = false;
    };
  }, []);
  if (!boot) return <Loading />;
  return (
    <LoadedStore initial={boot.state} mode={boot.mode}>
      {children}
    </LoadedStore>
  );
}

function Loading() {
  return <div className="min-h-[100dvh] bg-obsidian" aria-busy="true" aria-label="Loading" />;
}

function LoadedStore({ initial, mode, children }) {
  const [state, setState] = useState(initial);
  const [saveError, setSaveError] = useState(null);
  const latest = useRef(state);
  latest.current = state;

  // The one way to change saved data. The updater gets a private copy it may
  // mutate freely (or it may return a whole new state object).
  const updateMasterState = useCallback((updaterFn) => {
    setState((prev) => {
      const draft = structuredClone(prev);
      const res = updaterFn(draft);
      return res && typeof res === 'object' && res !== draft ? normalize(res) : draft;
    });
  }, []);

  // Saving. IndexedDB writes run one at a time, newest state last, so an older
  // write can never land after a newer one. localStorage is a slower mirror.
  const writer = useRef({ busy: false, next: null, idbFailed: false, lsFailed: false });
  const report = useCallback(() => {
    const w = writer.current;
    // Data is safe while at least one copy saves.
    if (mode === 'idb') setSaveError(w.idbFailed && w.lsFailed ? 'failed' : null);
    else setSaveError(w.lsFailed ? 'failed' : null);
  }, [mode]);

  const mirror = useCallback(() => {
    if (suspended) return;
    writer.current.lsFailed = !!lsSetMaster(stamp(latest.current));
    report();
  }, [report]);

  const pump = useCallback(async () => {
    const w = writer.current;
    if (w.busy) return;
    w.busy = true;
    while (w.next && !suspended) {
      const s = w.next;
      w.next = null;
      try {
        await idbSetMaster(stamp(s));
        w.idbFailed = false;
      } catch {
        w.idbFailed = true;
        // Fall back to localStorage straight away so the change isn't lost.
        w.lsFailed = !!lsSetMaster(stamp(s));
      }
      report();
    }
    w.busy = false;
  }, [report]);

  const save = useCallback(() => {
    if (suspended) return;
    if (mode === 'idb') {
      writer.current.next = latest.current;
      pump();
    } else mirror();
  }, [mode, pump, mirror]);

  useEffect(() => {
    const t = setTimeout(save, 120);
    return () => clearTimeout(t);
  }, [state, save]);

  useEffect(() => {
    if (mode !== 'idb') return undefined;
    const t = setTimeout(mirror, 3000);
    return () => clearTimeout(t);
  }, [state, mode, mirror]);

  useEffect(() => {
    // Leaving the app: start the IndexedDB write and update the mirror at once.
    const flush = () => {
      save();
      if (mode === 'idb') mirror();
    };
    const onVis = () => {
      if (document.visibilityState === 'hidden') flush();
      else takeSnapshot();
    };
    // Daily restore point, also when the app stays open past midnight.
    const takeSnapshot = () =>
      snapshot(latest.current, mode).then((made) => {
        if (made)
          updateMasterState((d) => {
            d.meta.lastSnapshot = todayKey();
          });
      });
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', onVis);
    try {
      navigator.storage?.persist?.();
    } catch {
      /* ignore */
    }
    takeSnapshot();
    updateMasterState((d) => {
      d.meta.lastOpened = new Date().toISOString();
    });
    return () => {
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [updateMasterState, save, mirror, mode]);

  const retry = useCallback(() => {
    save();
    mirror();
  }, [save, mirror]);

  const value = useMemo(() => ({ state, updateMasterState, saveError, storageMode: mode, retrySave: retry }), [state, updateMasterState, saveError, mode, retry]);
  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}

export const useStore = () => useContext(StoreCtx);

// Get a day's log without creating it.
export const getDay = (state, key = todayKey()) => state.days[key] || emptyDay();

// Inside an updater: make sure a day exists and return it.
export const ensureDay = (draft, key = todayKey()) => {
  if (!draft.days[key]) draft.days[key] = emptyDay();
  return draft.days[key];
};

export const useModules = () => {
  const { state } = useStore();
  return state.settings.enabledModules;
};
