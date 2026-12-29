import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { unlockAudio } from '../lib/sound.js';
import { resolveNav } from '../lib/nav.js';
import { readLive, saveLive } from '../lib/live.js';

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
    // Screens that moved when Plan and Life were merged: point the memory at their new home.
    const fixed = {};
    for (const [c, sb] of Object.entries(last || {})) {
      const r = resolveNav(c, sb);
      if (!fixed[r.cat] || c === r.cat) fixed[r.cat] = r.sub;
    }
    const h = here?.cat ? resolveNav(here.cat, here.sub) : null;
    return { cat: h?.cat || 'home', sub: h?.sub || null, view: h?.view || null, stamp: 0, last: fixed };
  });
  const [rest, setRest] = useState(null);
  const [trainView, setTrainView] = useState(null);

  // view: open a screen on one of its segments (e.g. Agenda › Inbox).
  const go = useCallback((rawCat, rawSub = null, rawView = null) => {
    const { cat, sub, view } = resolveNav(rawCat, rawSub, rawView);
    setNav((n) => {
      const next = sub || n.last[cat] || null;
      const last = next && cat !== 'more' ? { ...n.last, [cat]: next } : n.last;
      try {
        localStorage.setItem('apex_nav', JSON.stringify(last));
        sessionStorage.setItem('apex_here', JSON.stringify({ cat, sub: next }));
      } catch {
        /* ignore */
      }
      return { cat, sub: next, view, stamp: n.stamp + 1, last };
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
  const [timers, setTimers] = useState(() => (readLive('timers', 12) || []).filter((t) => t?.endsAt > Date.now() - 3600e3));
  useEffect(() => saveLive('timers', timers.length ? timers : null), [timers]);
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
