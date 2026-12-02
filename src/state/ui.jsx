import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { unlockAudio } from '../lib/sound.js';

// UI-only state (current tab, rest timer). Nothing here is saved.
const UICtx = createContext(null);

export function UIProvider({ children }) {
  const [tab, setTabRaw] = useState(() => {
    try {
      return sessionStorage.getItem('apex_tab') || 'today';
    } catch {
      return 'today';
    }
  });
  const [rest, setRest] = useState(null);
  const [trainView, setTrainView] = useState(null);

  const setTab = useCallback((t) => {
    setTabRaw(t);
    try {
      sessionStorage.setItem('apex_tab', t);
    } catch {
      /* ignore */
    }
    window.scrollTo({ top: 0 });
  }, []);

  const startRest = useCallback((seconds) => {
    unlockAudio();
    setRest({ endsAt: Date.now() + seconds * 1000, total: seconds });
  }, []);
  const stopRest = useCallback(() => setRest(null), []);
  const addRest = useCallback((s) => setRest((r) => (r ? { ...r, endsAt: r.endsAt + s * 1000, total: r.total + s } : r)), []);

  const value = useMemo(() => ({ tab, setTab, rest, startRest, stopRest, addRest, trainView, setTrainView }), [tab, setTab, rest, startRest, stopRest, addRest, trainView]);
  return <UICtx.Provider value={value}>{children}</UICtx.Provider>;
}

export const useUI = () => useContext(UICtx);

// Re-render on an interval while `active` (for live timers).
export function useNow(active = true, ms = 250) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!active) return undefined;
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(id);
  }, [active, ms]);
  return now;
}
