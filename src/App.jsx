import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useStore, normalize } from './state/store.jsx';
import { UIProvider, useUI } from './state/ui.jsx';
import { Dock } from './components/Dock.jsx';
import { ToastHost, ConfirmHost, toast } from './components/ui.jsx';
import { FloatingTimers, FlashHost } from './components/Timers.jsx';
import { PinGate } from './components/PinGate.jsx';
import { parseHealth, applyHealth, countNewWorkouts } from './lib/health.js';
import { EffortHost } from './components/EffortPrompt.jsx';
import { buildCSV } from './state/derive.js';
import { download, todayKey } from './lib/util.js';
import { visibleCategories } from './lib/nav.js';
import { todayNeeds } from './lib/life.js';
import Home from './tabs/Home.jsx';
import More from './tabs/More.jsx';
import { Screen } from './tabs/Screens.jsx';
import { RecipeHost } from './tabs/horizons/Kitchen.jsx';
import { SavedWorkoutHost } from './tabs/train/SavedWorkouts.jsx';
import { PlanRecipeHost } from './tabs/horizons/MealPlan.jsx';
import { LibraryHost, PrepHost } from './tabs/horizons/RecipeLibrary.jsx';
import { loadLibrary } from './lib/recipes.js';
import { loadBody } from './lib/body3d.js';
import { TellHost } from './components/TellApex.jsx';
import { AutopilotHost } from './components/Autopilot.jsx';
import { CalendarHost } from './components/Calendar.jsx';
import { StravaHost } from './components/Strava.jsx';
import { GameHost } from './components/Game.jsx';
import { MenuHost } from './components/gestures.jsx';
import { useEdgeSwipeBack, usePullToRefresh } from './components/AppGestures.jsx';
import { shareBackup } from './lib/backup.js';
import { readLive } from './lib/live.js';

function Orbs() {
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" style={{ transform: 'translateZ(0)' }} aria-hidden>
      <div className="ambient-orb" style={{ top: '-55vmax', left: '-55vmax', background: 'radial-gradient(circle at center, rgba(10,132,255,0.14) 0%, rgba(10,132,255,0.05) 35%, rgba(10,132,255,0) 62%)' }} aria-hidden />
      <div
        className="ambient-orb"
        style={{ bottom: '-60vmax', right: '-60vmax', animationDuration: '34s', animationDirection: 'alternate-reverse', background: 'radial-gradient(circle at center, rgba(48,209,88,0.10) 0%, rgba(48,209,88,0.04) 35%, rgba(48,209,88,0) 62%)' }}
        aria-hidden
      />
    </div>
  );
}

// Shown whenever no copy of the latest change could be saved on this phone.
function SaveBanner() {
  const { state, updateMasterState, saveError, retrySave } = useStore();
  if (!saveError) return null;
  return (
    <div role="alert" className="fixed inset-x-0 top-0 z-[75] mx-auto max-w-[430px] px-4" style={{ paddingTop: 'calc(env(safe-area-inset-top) + 8px)' }}>
      <div className="rounded-2xl border border-flare/40 bg-[#2a0f0d] p-3 shadow-lg">
        <p className="text-sub font-semibold text-flare">Your latest changes couldn’t be saved</p>
        <p className="mt-1 text-cap text-label2">The phone refused to store them, usually because it’s almost out of space. Save a backup now so nothing is lost, then free up some space.</p>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <button type="button" className="min-h-[44px] rounded-full bg-flare text-foot font-semibold" onClick={() => shareBackup(state, updateMasterState)}>
            Save a backup
          </button>
          <button type="button" className="min-h-[44px] rounded-full bg-white/10 text-foot font-semibold" onClick={retrySave}>
            Try again
          </button>
        </div>
      </div>
    </div>
  );
}

function copyCSV(csv) {
  return navigator.clipboard.writeText(csv);
}

// Apple Health (?steps=&weight=&sleep=&active_cal=) and auto-backup (?autosave=1) links.
function useLaunchLinks() {
  const { state, updateMasterState } = useStore();
  const ran = useRef(false);
  const stateRef = useRef(state);
  stateRef.current = state;

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    const params = new URLSearchParams(window.location.search);
    if (![...params.keys()].length) return;
    const parsed = parseHealth(params);
    if (parsed.has) {
      const added = countNewWorkouts(stateRef.current, parsed.workouts);
      updateMasterState((d) => applyHealth(d, parsed.values, parsed.date, parsed.workouts));
      toast(added ? `✅ Synced from Apple Health, with ${added} workout${added > 1 ? 's' : ''}` : '✅ Synced from Apple Health');
    }
    if (parsed.autosave) {
      const copy = structuredClone(stateRef.current);
      if (parsed.has) applyHealth(copy, parsed.values, parsed.date, parsed.workouts);
      const csv = buildCSV(normalize(copy));
      copyCSV(csv)
        .then(() => toast('📋 Auto-Copied CSV for iCloud Backup', { duration: 4500 }))
        .catch(() =>
          toast('Your CSV backup is ready. iPhone needs one tap to copy it.', {
            sticky: true,
            action: {
              label: 'Copy CSV',
              onClick: () =>
                copyCSV(csv)
                  .then(() => toast('📋 Copied CSV for iCloud Backup'))
                  .catch(() => download(`apex-os-${todayKey()}.csv`, csv, 'text/csv')),
            },
          }),
        );
    }
    window.history.replaceState(null, '', window.location.pathname + window.location.hash);
  }, [updateMasterState]);

  // Coming back from the Health shortcut: offer to paste what it copied.
  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState !== 'visible') return;
      let since = 0;
      try {
        since = Number(sessionStorage.getItem('apex_await_health') || 0);
      } catch {
        /* ignore */
      }
      if (!since || Date.now() - since > 5 * 60 * 1000) return;
      try {
        sessionStorage.removeItem('apex_await_health');
      } catch {
        /* ignore */
      }
      toast('Back from Health. Paste the numbers it copied?', {
        sticky: true,
        action: {
          label: 'Paste',
          onClick: async () => {
            try {
              const text = await navigator.clipboard.readText();
              const parsed = parseHealth(text);
              if (!parsed.has) {
                toast('Nothing to paste: the clipboard didn’t have Health numbers.');
                return;
              }
              const added = countNewWorkouts(stateRef.current, parsed.workouts);
              updateMasterState((d) => applyHealth(d, parsed.values, parsed.date, parsed.workouts));
              toast(added ? `✅ Synced from Apple Health, with ${added} workout${added > 1 ? 's' : ''}` : '✅ Synced from Apple Health');
            } catch {
              toast('Paste was blocked. Allow pasting when iPhone asks.');
            }
          },
        },
      });
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [updateMasterState]);
}

function useToday() {
  const [today, setToday] = useState(todayKey());
  useEffect(() => {
    const check = () => setToday(todayKey());
    const id = setInterval(check, 5000);
    document.addEventListener('visibilitychange', check);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', check);
    };
  }, []);
  return today;
}

function Shell() {
  const { state } = useStore();
  const { nav, go, rest, timers } = useUI();
  useToday(); // redraws everything at midnight, so taps never land on yesterday
  const mods = state.settings.enabledModules;
  const pinOn = state.settings.pinEnabled && /^\d{4}$/.test(state.settings.pin || '');
  const [unlocked, setUnlocked] = useState(!pinOn);
  // The 1000-recipe library is its own file. Load it once the app has
  // settled, so meal plans and saved recipes that use it resolve, and so it
  // is cached for offline use.
  useEffect(() => {
    const t = setTimeout(() => loadLibrary().catch(() => {}), 1200);
    // The 3D body for the exercise figure, for the same reasons.
    const b = setTimeout(() => loadBody().catch(() => {}), 2500);
    return () => {
      clearTimeout(t);
      clearTimeout(b);
    };
  }, []);
  const hiddenAt = useRef(0);
  useLaunchLinks();
  // A voice-coach run was going when iPhone closed APEX: go straight back to it.
  useEffect(() => {
    if (readLive('run')) go('train', 'run');
  }, [go]);

  // Re-lock after 5 minutes in the background.
  useEffect(() => {
    if (!pinOn) return undefined;
    const on = () => {
      if (document.visibilityState === 'hidden') hiddenAt.current = Date.now();
      else if (hiddenAt.current && Date.now() - hiddenAt.current > 5 * 60 * 1000) setUnlocked(false);
    };
    document.addEventListener('visibilitychange', on);
    return () => document.removeEventListener('visibilitychange', on);
  }, [pinOn]);

  // Skip anything switched off: fall back to the category's first screen, or Home.
  const cats = visibleCategories(mods);
  const cat = cats.find((c) => c.key === nav.cat) || null;
  const sub = cat ? cat.subs.find((x) => x.key === nav.sub) || cat.subs[0] : null;
  const here = { cat: cat ? cat.key : nav.cat === 'more' ? 'more' : 'home', sub: sub ? sub.key : nav.sub };

  const badges = useMemo(() => {
    const b = {};
    if (state.activeWorkout) b.train = b['train.workout'] = true;
    for (const n of todayNeeds(state)) {
      const k = n.kind === 'dose' || n.kind === 'refill' ? 'meds' : n.kind === 'upkeep' ? 'upkeep' : 'people';
      b.life = b[`life.${k}`] = true;
    }
    if (state.inbox.length && mods.inboxCapture) b.life = b['life.agenda'] = true;
    return b;
  }, [state]);

  // Swipe in from the left edge to go back to Home; pull down to refresh.
  const mainRef = useRef(null);
  const goHome = useCallback(() => go('home'), [go]);
  const backHint = useEdgeSwipeBack({ enabled: unlocked && here.cat !== 'home', onBack: goHome, mainRef });
  const busyRef = useRef(false);
  busyRef.current = !!rest || timers.length > 0 || !!state.activeWorkout;
  const ptr = usePullToRefresh({
    enabled: unlocked,
    canRefresh: () => !busyRef.current,
    onBlocked: () => toast('Not refreshing while a timer or workout is running.'),
  });

  return (
    <>
      <Orbs />
      <main ref={mainRef} className="relative z-10 mx-auto w-full max-w-[430px] px-4" style={{ paddingTop: 'calc(env(safe-area-inset-top) + 14px)', paddingBottom: 'calc(env(safe-area-inset-bottom) + 132px)' }}>
        <div style={{ transform: ptr.pull ? `translate3d(0,${ptr.pull * 0.6}px,0)` : undefined, transition: ptr.pull && !ptr.busy ? 'none' : 'transform .3s cubic-bezier(.2,.9,.25,1)' }}>
          {unlocked && here.cat === 'home' && <Home />}
          {unlocked && here.cat === 'more' && <More page={here.sub} />}
          {unlocked && cat && (
            <div key={`${cat.key}.${sub.key}`} className="space-y-4">
              <h1 className="sr-only">{sub.title}</h1>
              <Screen cat={cat.key} sub={sub.key} />
            </div>
          )}
        </div>
      </main>
      {backHint}
      {ptr.indicator}
      {unlocked && <FloatingTimers />}
      {unlocked && <Dock cats={cats} nav={here} go={go} badges={badges} />}
      {unlocked && <PrepHost />}
      {unlocked && <LibraryHost />}
      {unlocked && <RecipeHost />}
      {unlocked && <PlanRecipeHost />}
      {unlocked && <TellHost />}
      {unlocked && <AutopilotHost />}
      {unlocked && <CalendarHost />}
      {unlocked && <StravaHost />}
      {unlocked && <GameHost />}
      {unlocked && <EffortHost />}
      {unlocked && <SavedWorkoutHost />}
      <MenuHost />
      <SaveBanner />
      <ToastHost />
      <ConfirmHost />
      <FlashHost />
      {!unlocked && <PinGate pin={state.settings.pin} onUnlock={() => setUnlocked(true)} />}
    </>
  );
}

export default function App() {
  return (
    <UIProvider>
      <Shell />
    </UIProvider>
  );
}
