import React, { useEffect, useRef, useState } from 'react';
import { House, Dumbbell, Mountain, ChartSpline } from 'lucide-react';
import { useStore, normalize } from './state/store.jsx';
import { UIProvider, useUI } from './state/ui.jsx';
import { Dock } from './components/Dock.jsx';
import { ToastHost, ConfirmHost, toast } from './components/ui.jsx';
import { FloatingTimers, FlashHost } from './components/Timers.jsx';
import { PinGate } from './components/PinGate.jsx';
import { parseHealth, applyHealth } from './lib/health.js';
import { buildCSV } from './state/derive.js';
import { download, todayKey } from './lib/util.js';
import TodayTab from './tabs/today/TodayTab.jsx';
import TrainTab from './tabs/train/TrainTab.jsx';
import HorizonsTab from './tabs/horizons/HorizonsTab.jsx';
import InsightsTab from './tabs/insights/InsightsTab.jsx';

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
      updateMasterState((d) => applyHealth(d, parsed.values, parsed.date));
      toast('✅ Synced from Apple Health');
    }
    if (parsed.autosave) {
      const copy = structuredClone(stateRef.current);
      if (parsed.has) applyHealth(copy, parsed.values, parsed.date);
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
              updateMasterState((d) => applyHealth(d, parsed.values, parsed.date));
              toast('✅ Synced from Apple Health');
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

function Shell() {
  const { state } = useStore();
  const { tab, setTab } = useUI();
  const mods = state.settings.enabledModules;
  const pinOn = state.settings.pinEnabled && /^\d{4}$/.test(state.settings.pin || '');
  const [unlocked, setUnlocked] = useState(!pinOn);
  const hiddenAt = useRef(0);
  useLaunchLinks();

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

  const tabs = [
    { key: 'today', label: 'Today', icon: House },
    mods.fitbodWorkouts && { key: 'train', label: 'Train', icon: Dumbbell, badge: state.activeWorkout ? 'Workout in progress' : null },
    (mods.horizonGoals || mods.macrosAndMFP) && { key: 'horizons', label: 'Horizons', icon: Mountain },
    { key: 'insights', label: 'Insights', icon: ChartSpline },
  ].filter(Boolean);
  const active = tabs.some((t) => t.key === tab) ? tab : 'today';

  return (
    <>
      <Orbs />
      <main className="relative z-10 mx-auto w-full max-w-[430px] px-4" style={{ paddingTop: 'calc(env(safe-area-inset-top) + 14px)', paddingBottom: 'calc(env(safe-area-inset-bottom) + 132px)' }}>
        {unlocked && active === 'today' && <TodayTab />}
        {unlocked && active === 'train' && <TrainTab />}
        {unlocked && active === 'horizons' && <HorizonsTab />}
        {unlocked && active === 'insights' && <InsightsTab />}
      </main>
      {unlocked && <FloatingTimers />}
      {unlocked && <Dock tabs={tabs} active={active} onChange={setTab} />}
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
