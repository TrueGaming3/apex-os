import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play, X, Timer, Plus, Minus } from 'lucide-react';
import { useStore } from '../state/store.jsx';
import { useNow, useUI } from '../state/ui.jsx';
import { alertDone } from '../lib/sound.js';
import { dateKey, fmtClock, uid } from '../lib/util.js';
import { nextSetLine } from '../lib/liftVoice.js';
import { speak } from '../lib/voice.js';
import { FOCUS_CATEGORIES } from '../state/defaults.js';

export function focusRemaining(f, now) {
  if (!f) return 0;
  const paused = f.pausedAt ? now - f.pausedAt : 0;
  const elapsed = now - f.startedAt - (f.pausedTotal || 0) - paused;
  return f.minutes * 60 - elapsed / 1000;
}

export function focusElapsedMin(f, now) {
  return Math.max(0, Math.round((f.minutes * 60 - focusRemaining(f, now)) / 60));
}

// Logs a focus session (full or partial) and clears the active timer.
export function finishFocus(draft, now, partial = false) {
  const f = draft.activeFocus;
  if (!f) return;
  const minutes = partial ? focusElapsedMin(f, now) : f.minutes;
  if (minutes >= 1 && !f.onBreak) {
    draft.focus.push({ id: uid(), date: dateKey(new Date(f.startedAt)), category: f.category, minutes, label: f.label || '', taskId: f.taskId || null, at: new Date().toISOString() });
  }
  // Rounds: focus, break, focus, until the last round is done.
  const p = f.pomodoro;
  if (!partial && p && (f.onBreak || p.round < p.of)) {
    const base = { ...f, startedAt: now, pausedAt: null, pausedTotal: 0 };
    draft.activeFocus = f.onBreak ? { ...base, onBreak: false, minutes: f.workMin, pomodoro: { ...p, round: p.round + 1 } } : { ...base, onBreak: true, workMin: f.minutes, minutes: p.breakMin };
    return;
  }
  draft.activeFocus = null;
}

function Capsule({ children, onClick, label }) {
  return (
    <div role={onClick ? 'button' : undefined} aria-label={label} onClick={onClick} className="liquid-glass pointer-events-auto flex items-center gap-2 rounded-full bg-[rgba(22,22,28,0.6)] py-1.5 pl-4 pr-1.5" style={{ willChange: 'transform', transform: 'translateZ(0)' }}>
      {children}
    </div>
  );
}

// Fires the alert once when a kitchen timer reaches zero. Kept here (always
// mounted) so it rings even while cook mode covers the floating capsules.
function useKitchenAlerts(timers, now) {
  const rung = useRef(new Set());
  useEffect(() => {
    for (const t of timers) {
      if (t.endsAt <= now && !rung.current.has(t.id + t.endsAt)) {
        rung.current.add(t.id + t.endsAt);
        alertDone('#FF9F0A');
      }
    }
  }, [timers, now]);
}

// How many timers float above the dock, so pinned buttons can sit above them.
export function useFloatingCount() {
  const { state } = useStore();
  const { rest, timers } = useUI();
  return (rest ? 1 : 0) + (state.activeFocus ? 1 : 0) + timers.length;
}

export function FloatingTimers() {
  const { state, updateMasterState } = useStore();
  const { rest, stopRest, addRest, go, timers, stopTimer, addTimer } = useUI();
  const focus = state.activeFocus;
  const now = useNow(!!rest || !!focus || timers.length > 0, 250);
  useKitchenAlerts(timers, now);
  const restAlerted = useRef(false);
  const [restDone, setRestDone] = useState(false);

  const restLeft = rest ? (rest.endsAt - now) / 1000 : 0;
  useEffect(() => {
    if (!rest) {
      restAlerted.current = false;
      setRestDone(false);
      return undefined;
    }
    if (restLeft <= 0 && !restAlerted.current) {
      restAlerted.current = true;
      setRestDone(true);
      alertDone('#0A84FF');
      // The lifting voice coach (off by default): after the chime, what's next.
      const line = state.settings.liftVoice && state.activeWorkout ? nextSetLine(state) : null;
      if (line) setTimeout(() => speak(line), 700);
      const t = setTimeout(stopRest, 3500);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [rest, restLeft, stopRest]);

  const focusLeft = focus ? focusRemaining(focus, now) : 0;
  useEffect(() => {
    if (focus && !focus.pausedAt && focusLeft <= 0) {
      updateMasterState((d) => finishFocus(d, Date.now(), false));
      alertDone('#30D158');
    }
  }, [focus, focusLeft, updateMasterState]);

  if (!rest && !focus && !timers.length) return null;
  const cat = focus && FOCUS_CATEGORIES.find((c) => c.key === focus.category);

  return (
    <div className="pointer-events-none fixed inset-x-0 z-30 mx-auto flex max-w-[430px] flex-col items-center gap-2 px-4" style={{ bottom: 'calc(env(safe-area-inset-bottom) + 92px)' }}>
      {focus && (
        <Capsule label="Focus timer">
          <span className="h-2.5 w-2.5 rounded-full" style={{ background: cat?.color }} aria-hidden />
          <button type="button" onClick={() => go('mind', 'focus')} className="min-h-[44px] text-left">
            <span className="block text-cap text-label2">{focus.onBreak ? 'Break' : focus.label || cat?.label}</span>
            <span className="font-round text-[20px] font-bold leading-6 tabular-nums">{fmtClock(focusLeft)}</span>
          </button>
          <button
            type="button"
            aria-label={focus.pausedAt ? 'Resume focus' : 'Pause focus'}
            className="grid h-11 w-11 place-items-center rounded-full bg-pill active:scale-[0.94]"
            onClick={() =>
              updateMasterState((d) => {
                const f = d.activeFocus;
                if (!f) return;
                if (f.pausedAt) {
                  f.pausedTotal = (f.pausedTotal || 0) + (Date.now() - f.pausedAt);
                  f.pausedAt = null;
                } else f.pausedAt = Date.now();
              })
            }
          >
            {focus.pausedAt ? <Play size={18} aria-hidden /> : <Pause size={18} aria-hidden />}
          </button>
          <button type="button" aria-label="Stop and log focus time" className="grid h-11 w-11 place-items-center rounded-full bg-pill active:scale-[0.94]" onClick={() => updateMasterState((d) => finishFocus(d, Date.now(), true))}>
            <X size={18} aria-hidden />
          </button>
        </Capsule>
      )}
      {timers.map((t) => {
        const left = (t.endsAt - now) / 1000;
        const done = left <= 0;
        return (
          <Capsule key={t.id} label={`${t.label} timer`}>
            <Timer size={18} className={done ? 'text-vital' : 'text-ember'} aria-hidden />
            <div className="min-w-[86px]" aria-live={done ? 'assertive' : 'off'}>
              <span className="block max-w-[120px] truncate text-cap text-label2">{done ? `${t.label} done` : t.label}</span>
              <span className="font-round text-[22px] font-bold leading-6 tabular-nums">{done ? 'Done' : fmtClock(Math.ceil(left))}</span>
            </div>
            <button type="button" aria-label={`Add 1 minute to ${t.label}`} className="flex h-11 min-w-[44px] items-center justify-center rounded-full bg-pill px-3 font-round text-foot font-semibold tabular-nums active:scale-[0.94]" onClick={() => addTimer(t.id, 60)}>
              +1 min
            </button>
            <button type="button" aria-label={done ? `Dismiss ${t.label}` : `Stop ${t.label}`} className="grid h-11 w-11 place-items-center rounded-full bg-pill active:scale-[0.94]" onClick={() => stopTimer(t.id)}>
              <X size={18} aria-hidden />
            </button>
          </Capsule>
        );
      })}
      {rest && (
        <Capsule label="Rest timer">
          <Timer size={18} className={restDone ? 'text-vital' : 'text-signal'} aria-hidden />
          <div className="min-w-[86px]">
            <span className="block text-cap text-label2">{restDone ? 'Rest done' : 'Rest'}</span>
            <span className="font-round text-[22px] font-bold leading-6 tabular-nums">{restDone ? 'Go' : fmtClock(Math.ceil(restLeft))}</span>
          </div>
          <button type="button" aria-label="15 seconds less" className="grid h-11 w-11 place-items-center rounded-full bg-pill active:scale-[0.94]" onClick={() => addRest(-15)}>
            <Minus size={18} aria-hidden />
          </button>
          <button type="button" aria-label="15 seconds more" className="grid h-11 w-11 place-items-center rounded-full bg-pill active:scale-[0.94]" onClick={() => addRest(15)}>
            <Plus size={18} aria-hidden />
          </button>
          <button type="button" aria-label="Skip rest" className="grid h-11 w-11 place-items-center rounded-full bg-pill active:scale-[0.94]" onClick={stopRest}>
            <X size={18} aria-hidden />
          </button>
        </Capsule>
      )}
    </div>
  );
}

export function FlashHost() {
  const [flash, setFlash] = useState(null);
  useEffect(() => {
    const on = (e) => {
      setFlash({ color: e.detail?.color || '#30D158', id: Math.random() });
      setTimeout(() => setFlash(null), 1300);
    };
    window.addEventListener('apex-flash', on);
    return () => window.removeEventListener('apex-flash', on);
  }, []);
  if (!flash) return null;
  return <div key={flash.id} aria-hidden className="pointer-events-none fixed inset-0 z-[90] animate-[flash_1.2s_ease-out]" style={{ boxShadow: `inset 0 0 0 6px ${flash.color}, inset 0 0 120px ${flash.color}66` }} />;
}
