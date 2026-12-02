import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { STORAGE_KEY, SNAPSHOT_KEY, SCHEMA_VERSION, defaultState, emptyDay } from './defaults.js';
import { todayKey } from '../lib/util.js';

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
  merged.version = SCHEMA_VERSION;
  return merged;
}

export function loadState() {
  let raw = null;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    return normalize(JSON.parse(raw));
  } catch {
    // Unreadable data: keep a copy of the original before anything overwrites it.
    try {
      if (raw) localStorage.setItem(STORAGE_KEY + '_unreadable_backup', raw);
    } catch {
      /* ignore */
    }
    return defaultState();
  }
}

// Set right before an intentional wipe so the save-on-close can't write data back.
let suspended = false;
export function suspendPersistence() {
  suspended = true;
}

export function saveState(state) {
  if (suspended) return null;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    return null;
  } catch (e) {
    return e && (e.name === 'QuotaExceededError' || e.code === 22) ? 'quota' : 'unavailable';
  }
}

// One rolling snapshot per day, last 3 days, kept apart from live data.
function snapshot(state) {
  if (suspended) return false;
  const today = todayKey();
  if (state.meta?.lastSnapshot === today) return false;
  try {
    const list = JSON.parse(localStorage.getItem(SNAPSHOT_KEY) || '[]').filter((s) => s.day !== today);
    list.unshift({ day: today, data: state });
    localStorage.setItem(SNAPSHOT_KEY, JSON.stringify(list.slice(0, 3)));
    return true;
  } catch {
    try {
      // Out of room: keep only today's snapshot.
      localStorage.setItem(SNAPSHOT_KEY, JSON.stringify([{ day: today, data: state }]));
      return true;
    } catch {
      return false;
    }
  }
}

export function readSnapshots() {
  try {
    return JSON.parse(localStorage.getItem(SNAPSHOT_KEY) || '[]');
  } catch {
    return [];
  }
}

// ---------- store context ----------

const StoreCtx = createContext(null);

export function StoreProvider({ children }) {
  const [state, setState] = useState(loadState);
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

  useEffect(() => {
    const t = setTimeout(() => setSaveError(saveState(state)), 120);
    return () => clearTimeout(t);
  }, [state]);

  useEffect(() => {
    const flush = () => saveState(latest.current);
    const onHide = () => document.visibilityState === 'hidden' && flush();
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', onHide);
    try {
      navigator.storage?.persist?.();
    } catch {
      /* ignore */
    }
    // Daily snapshot + last-opened stamp.
    if (snapshot(latest.current)) {
      updateMasterState((d) => {
        d.meta.lastSnapshot = todayKey();
      });
    }
    updateMasterState((d) => {
      d.meta.lastOpened = new Date().toISOString();
    });
    return () => {
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', onHide);
    };
  }, [updateMasterState]);

  const value = useMemo(() => ({ state, updateMasterState, saveError }), [state, updateMasterState, saveError]);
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
