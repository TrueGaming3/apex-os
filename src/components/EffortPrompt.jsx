import React, { useEffect, useState } from 'react';
import { X, ClipboardPaste, Footprints } from 'lucide-react';
import { useStore } from '../state/store.jsx';
import { useUI } from '../state/ui.jsx';
import { Button, Sheet, NumInput, Chip, toast, cx } from './ui.jsx';
import { CARDIO_KINDS, WORKOUT_SHORTCUT_NAME, guessKind, importWorkouts, needsEffort, parseHealth, applyHealth, countNewWorkouts } from '../lib/health.js';
import { EFFORT_WORDS, DETAIL } from '../lib/muscles.js';
import { muscleRecovery } from '../state/derive.js';
import { getExercise } from '../data/exercises.js';
import { relDay, dateKey, uid } from '../lib/util.js';

const T = ({ children }) => <b className="font-semibold text-white">{children}</b>;

// Open the cardio log from anywhere: window.dispatchEvent(new CustomEvent('apex-log-cardio')).
export const openCardioLog = () => window.dispatchEvent(new CustomEvent('apex-log-cardio'));

const LEG_MUSCLES = ['quads', 'hamstrings', 'calves', 'glutes'];

// After effort is set, tell the user what it did to their legs, in a way that
// points at what they can still train today.
function afterEffortToast(state, w, effort) {
  const rec = muscleRecovery({ ...state, workouts: state.workouts.map((x) => (x.id === w.id ? { ...x, effort } : x)) });
  const legs = Math.round(LEG_MUSCLES.reduce((a, m) => a + rec[m].pct, 0) / LEG_MUSCLES.length);
  const upper = ['chest', 'lats', 'upperBack', 'frontDelts', 'biceps', 'triceps'].filter((m) => rec[m].pct >= 85).map((m) => DETAIL[m].label);
  const word = effort >= 8 ? 'Big effort' : effort >= 5 ? 'Solid work' : 'Easy miles still count';
  toast(`${effort >= 8 ? '🔥' : '💪'} ${word}. Legs at ${legs}%${legs < 70 && upper.length ? `. Upper body is fresh: ${upper.slice(0, 2).join(' and ').toLowerCase()} are ready` : legs >= 85 ? ', still good to go' : ''}.`, { duration: 5000 });
}

export function EffortScale({ value, onPick }) {
  return (
    <div className="grid grid-cols-10 gap-0.5" role="radiogroup" aria-label="Effort from 1 to 10">
      {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
        <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n}, ${EFFORT_WORDS[n]}`} onClick={() => onPick(n)} className={cx('min-h-[42px] rounded-lg font-round text-foot font-bold tabular-nums active:scale-[0.9]', value && n <= value ? (n >= 8 ? 'bg-flare text-black' : n >= 5 ? 'bg-ember text-black' : 'bg-vital text-black') : 'bg-white/[0.08] text-label2')}>
          {n}
        </button>
      ))}
    </div>
  );
}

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
      {w && !state.activeWorkout && (
        <div className="fixed inset-x-0 z-30 mx-auto max-w-[430px] px-3" style={{ bottom: 'calc(env(safe-area-inset-bottom) + 92px)' }}>
          <div className="glass rounded-[24px] border border-white/15 bg-[rgba(22,22,30,0.92)] p-3.5 shadow-2xl backdrop-blur-xl" role="dialog" aria-label="How hard was your workout">
            <div className="flex items-start gap-2">
              <div className="min-w-0 flex-1">
                <p className="text-cap text-label2">
                  {relDay(dateKey(new Date(w.endedAt)))}
                  {w.source === 'health' ? ' · from Apple Watch' : ''}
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
      <CardioLogSheet open={logOpen} onClose={() => setLogOpen(false)} />
    </>
  );
}

// Log a run, ride or walk by hand, or paste what the Apple Watch automation copied.
export function CardioLogSheet({ open, onClose }) {
  const { state, updateMasterState } = useStore();
  const [kind, setKind] = useState('outdoor-run');
  const [mins, setMins] = useState(null);
  const [miles, setMiles] = useState(null);
  const [kcal, setKcal] = useState(null);
  const [effort, setEffort] = useState(null);
  const [when, setWhen] = useState('now');
  const [help, setHelp] = useState(false);
  useEffect(() => {
    if (open) {
      setMins(null);
      setMiles(null);
      setKcal(null);
      setEffort(null);
      setWhen('now');
    }
  }, [open]);

  const paste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      // Same payload as the daily Health sync, so steps/sleep/etc. come along too.
      const parsed = parseHealth(text);
      const list = parsed.workouts;
      if (!parsed.has) {
        toast(`Nothing to paste. Run the “${WORKOUT_SHORTCUT_NAME}” shortcut first, or fill it in below.`);
        return;
      }
      const added = countNewWorkouts(state, list);
      updateMasterState((d) => applyHealth(d, parsed.values, parsed.date, list));
      if (!added) {
        toast('Synced your Health numbers. No new workout: everything from today is already in APEX.');
        return;
      }
      toast(`✅ Added ${added} Apple Watch workout${added > 1 ? 's' : ''}. Now rate how hard it was.`);
      onClose();
    } catch {
      toast('Paste was blocked. Allow pasting when iPhone asks.');
    }
  };

  const save = () => {
    const end = when === 'now' ? new Date() : (() => {
      const d = new Date();
      if (when === 'morning') d.setHours(8, 0, 0, 0);
      if (when === 'yesterday') {
        d.setDate(d.getDate() - 1);
        d.setHours(18, 0, 0, 0);
      }
      return d;
    })();
    const m = mins || (miles ? Math.round(miles * (kind === 'walk' ? 18 : kind === 'bike' ? 4 : 10)) : null);
    if (!m) return;
    const id = uid();
    const entry = { id, exId: kind, minutes: m, miles: miles || null, kcal: kcal || null, end: end.toISOString(), effort };
    updateMasterState((d) => {
      importWorkouts(d, [entry], 'manual');
    });
    const w = { id, endedAt: entry.end, date: dateKey(end), effort, exercises: [{ exId: kind, sets: [{ done: true, type: 'working', minutes: m, distance: entry.miles }] }] };
    if (effort) afterEffortToast({ ...state, workouts: [...state.workouts, w] }, w, effort);
    else toast('Logged. Rate how hard it was so recovery is spot on.');
    onClose();
  };

  const canSave = !!(mins || miles);
  return (
    <Sheet open={open} onClose={onClose} title="Log a run, ride or walk" footer={<Button variant="vital" full size="lg" onClick={save} disabled={!canSave}>{canSave ? 'Save' : 'Add minutes or miles'}</Button>}>
      <div className="space-y-4">
        <Button full icon={ClipboardPaste} onClick={paste}>
          Paste from Apple Watch
        </Button>
        <div className="grid grid-cols-3 gap-1.5">
          {CARDIO_KINDS.map((k) => (
            <Chip key={k.exId} active={kind === k.exId} onClick={() => setKind(k.exId)}>
              {k.emoji} {k.label}
            </Chip>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-2">
          <NumInput value={mins} onChange={setMins} suffix="min" placeholder="30" />
          <NumInput value={miles} onChange={(v) => {
            setMiles(v);
            if (v && mins) setKind((k) => (['outdoor-run', 'walk', 'bike'].includes(k) ? guessKind('', mins, v) : k));
          }} suffix="mi" placeholder="3.1" />
          <NumInput value={kcal} onChange={setKcal} suffix="cal" placeholder="opt." />
        </div>
        <div className="grid grid-cols-3 gap-1.5">
          {[['now', 'Just now'], ['morning', 'This morning'], ['yesterday', 'Yesterday']].map(([v, l]) => (
            <Chip key={v} active={when === v} onClick={() => setWhen(v)}>
              {l}
            </Chip>
          ))}
        </div>
        <div>
          <p className="mb-1.5 text-foot font-semibold text-label2">How hard was it? {effort ? <span className="text-white">{effort}/10 · {EFFORT_WORDS[effort]}</span> : ''}</p>
          <EffortScale value={effort} onPick={(n) => setEffort(effort === n ? null : n)} />
        </div>
        <button type="button" onClick={() => setHelp((x) => !x)} className="flex min-h-[44px] w-full items-center gap-2 rounded-2xl bg-pill px-3.5 text-left text-foot font-semibold" aria-expanded={help}>
          <Footprints size={16} className="text-vital" aria-hidden /> {help ? 'Hide' : 'Set up'} automatic Apple Watch import
        </button>
        {help && <WatchSetup onGo={onClose} />}
      </div>
    </Sheet>
  );
}

// Watch workouts ride along in the one APEX Health Sync shortcut; the steps
// live in Settings › Apple Health so there's a single guide to follow.
function WatchSetup({ onGo }) {
  const { go } = useUI();
  return (
    <div className="space-y-2.5 rounded-2xl bg-pill p-3">
      <p className="text-sub text-label2">
        Your Apple Watch workouts come in with the same <T>{WORKOUT_SHORTCUT_NAME}</T> shortcut as your steps and sleep. Its setup has an <T>Apple Watch workout</T> part, plus an optional automation that runs it after every workout.
      </p>
      <Button
        full
        onClick={() => {
          onGo?.();
          go('more', 'health');
        }}
      >
        Open the Apple Health setup
      </Button>
    </div>
  );
}
