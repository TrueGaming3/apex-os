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

  // Labeled kitchen timers ("Simmer", "Rice"). Several can run at once, and a
  // finished one stays on screen until you dismiss it.
  const [timers, setTimers] = useState([]);
  const startTimer = useCallback((seconds, label = 'Timer') => {
    unlockAudio();
    const t = { id: Math.random().toString(36).slice(2), label, endsAt: Date.now() + seconds * 1000, total: seconds };
    setTimers((xs) => [...xs.filter((x) => x.label !== label), t].slice(-4));
    return t.id;
  }, []);
  const stopTimer = useCallback((id) => setTimers((xs) => xs.filter((x) => x.id !== id)), []);
  const addTimer = useCallback((id, s) => setTimers((xs) => xs.map((x) => (x.id === id ? { ...x, endsAt: Math.max(Date.now(), x.endsAt) + s * 1000, total: x.total + s } : x))), []);

  const value = useMemo(
    () => ({ tab, setTab, rest, startRest, stopRest, addRest, trainView, setTrainView, timers, startTimer, stopTimer, addTimer }),
    [tab, setTab, rest, startRest, stopRest, addRest, trainView, timers, startTimer, stopTimer, addTimer],
  );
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
