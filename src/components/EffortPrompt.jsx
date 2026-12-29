import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { useStore } from '../state/store.jsx';
import { Chip } from './ui.jsx';
import { CARDIO_KINDS, needsEffort } from '../lib/health.js';
import { RunLogSheet, EffortScale, afterEffortToast } from './RunLog.jsx';
import { getExercise } from '../data/exercises.js';
import { useUI } from '../state/ui.jsx';
import { relDay, dateKey } from '../lib/util.js';

export { EffortScale };

// Open the cardio log from anywhere: window.dispatchEvent(new CustomEvent('apex-log-cardio')).
export const openCardioLog = () => window.dispatchEvent(new CustomEvent('apex-log-cardio'));

const summary = (state, w) => {
  const it = w.exercises[0];
  const set = it?.sets?.[0] || {};
  const ex = getExercise(it?.exId, state.customExercises);
  const kind = CARDIO_KINDS.find((k) => k.exId === it?.exId);
  return { ex, kind, mins: set.minutes, miles: set.distance, label: `${kind?.emoji || '🏃'} ${[set.distance ? `${set.distance} mi` : null, set.minutes ? `${Math.round(set.minutes)} min` : null].filter(Boolean).join(', ')} ${(kind?.label || ex?.name || 'session').toLowerCase()}` };
};

// Floating "how hard was it?" card for imported or quick-logged cardio.
export function EffortHost() {
  const { state, updateMasterState } = useStore();
  const { nav } = useUI();
  const [later, setLater] = useState(() => new Set());
  const [logOpen, setLogOpen] = useState(false);
  useEffect(() => {
    const on = () => setLogOpen(true);
    window.addEventListener('apex-log-cardio', on);
    return () => window.removeEventListener('apex-log-cardio', on);
  }, []);
  const pending = needsEffort(state).filter((w) => !later.has(w.id));
  const w = pending[0];
  const pick = (n) => {
    updateMasterState((d) => {
      const x = d.workouts.find((y) => y.id === w.id);
      if (x) x.effort = n;
    });
    afterEffortToast(state, w, n);
  };
  const setKind = (exId) =>
    updateMasterState((d) => {
      const x = d.workouts.find((y) => y.id === w.id);
      if (!x) return;
      x.exercises[0].exId = exId;
      x.title = getExercise(exId)?.name || x.title;
      x.kindGuessed = false;
    });
  const s = w && summary(state, w);
  return (
    <>
      {/* Not over Train › Workout, where the pinned Start button lives. */}
      {w && !state.activeWorkout && !(nav.cat === 'train' && nav.sub === 'workout') && (
        <div className="fixed inset-x-0 z-30 mx-auto max-w-[430px] px-3" style={{ bottom: 'calc(env(safe-area-inset-bottom) + 92px)' }}>
          <div className="glass rounded-[24px] border border-white/15 bg-[rgba(22,22,30,0.92)] p-3.5 shadow-2xl backdrop-blur-xl" role="dialog" aria-label="How hard was your workout">
            <div className="flex items-start gap-2">
              <div className="min-w-0 flex-1">
                <p className="text-cap text-label2">
                  {relDay(dateKey(new Date(w.endedAt)))}
                  {w.source === 'health' ? ' · from Apple Watch' : w.stravaId ? ' · from Strava' : ''}
                </p>
                <p className="text-headline">How hard was that {s.label.replace(/^\S+\s/, '')}?</p>
              </div>
              <button type="button" aria-label="Ask me later" onClick={() => setLater((x) => new Set([...x, w.id]))} className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-label2 active:scale-[0.92]">
                <X size={18} aria-hidden />
              </button>
            </div>
            {w.kindGuessed && (
              <div className="mt-1 flex gap-1.5 overflow-x-auto pb-1" data-no-sheet-drag>
                {CARDIO_KINDS.slice(0, 6).map((k) => (
                  <Chip key={k.exId} active={w.exercises[0]?.exId === k.exId} onClick={() => setKind(k.exId)} className="shrink-0">
                    {k.emoji} {k.label}
                  </Chip>
                ))}
              </div>
            )}
            <div className="mt-2">
              <EffortScale value={null} onPick={pick} />
            </div>
            <div className="mt-1.5 flex justify-between text-cap text-label3">
              <span>1 easy chat</span>
              <span>5 steady</span>
              <span>10 all out</span>
            </div>
            <p className="mt-1.5 text-cap text-label2">This sets how much it drains your legs on the recovery map and your workout score.</p>
          </div>
        </div>
      )}
      <RunLogSheet open={logOpen} onClose={() => setLogOpen(false)} />
    </>
  );
}
