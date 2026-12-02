import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { unlockAudio } from '../lib/sound.js';

// UI-only state (current tab, rest timer). Nothing here is saved.
const UICtx = createContext(null);

export function UIProvider({ children }) {
  // { cat, sub } plus the last screen you used in each category. A workout in
  // progress or a fresh launch always starts on Home.
  const [nav, setNav] = useState(() => {
    let last = {};
    let here = null;
    try {
      last = JSON.parse(localStorage.getItem('apex_nav') || '{}');
      here = JSON.parse(sessionStorage.getItem('apex_here') || 'null');
    } catch {
      /* ignore */
    }
    return { cat: here?.cat || 'home', sub: here?.sub || null, last };
  });
  const [rest, setRest] = useState(null);
  const [trainView, setTrainView] = useState(null);

  const go = useCallback((cat, sub = null) => {
    setNav((n) => {
      const next = sub || n.last[cat] || null;
      const last = next && cat !== 'more' ? { ...n.last, [cat]: next } : n.last;
      try {
        localStorage.setItem('apex_nav', JSON.stringify(last));
        sessionStorage.setItem('apex_here', JSON.stringify({ cat, sub: next }));
      } catch {
        /* ignore */
      }
      return { cat, sub: next, last };
    });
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
    () => ({ nav, go, rest, startRest, stopRest, addRest, trainView, setTrainView, timers, startTimer, stopTimer, addTimer }),
    [nav, go, rest, startRest, stopRest, addRest, trainView, timers, startTimer, stopTimer, addTimer],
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
