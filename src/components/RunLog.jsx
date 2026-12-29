// The one place to log (or fix) a run, ride or walk by hand. Used by Train ›
// "Log run or ride", Runs › +, and tapping a run in the Runs list.
// Any two of distance, time and pace fill in the third; average heart rate,
// calories, shoes and a note are optional. Saved as a normal finished cardio
// workout (lib/fitness.js makeRunWorkout), so recovery, records, miles,
// shoes and the workout score all read it.
import React, { useEffect, useMemo, useState } from 'react';
import { ClipboardPaste, Repeat, Trash2 } from 'lucide-react';
import { useStore } from '../state/store.jsx';
import { Button, Sheet, NumInput, Chip, Field, TextInput, DateInput, Select, toast, confirmAsk, cx } from './ui.jsx';
import { haptic } from './gestures.jsx';
import { RouteMap } from './Strava.jsx';
import { CARDIO_KINDS, WORKOUT_SHORTCUT_NAME, parseHealth, applyHealth, countNewWorkouts, absorbWatchDay } from '../lib/health.js';
import { cardioSessions, fitnessData, fmtDuration, fmtPace, makeRunWorkout, newRunRecords, cardioItem, isMixed, removeCardio, parseClock, solveRun, RUN_IDS } from '../lib/fitness.js';
import { EFFORT_WORDS, DETAIL } from '../lib/muscles.js';
import { muscleRecovery } from '../state/derive.js';
import { getExercise } from '../data/exercises.js';

const LEG_MUSCLES = ['quads', 'hamstrings', 'calves', 'glutes'];

// After effort is set, say what it did to the legs and what's still fresh.
export function afterEffortToast(state, w, effort) {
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

const DIST_CHIPS = {
  foot: [
    [1, '1 mi'],
    [2, '2 mi'],
    [3.11, '5K'],
    [4, '4 mi'],
    [6.21, '10K'],
  ],
  bike: [
    [5, '5 mi'],
    [10, '10 mi'],
    [15, '15 mi'],
    [20, '20 mi'],
    [30, '30 mi'],
  ],
};

const WHEN = [
  ['now', 'Just now'],
  ['morning', 'This morning'],
  ['yesterday', 'Yesterday'],
  ['pick', 'Pick'],
];

const localInput = (d) => {
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};

function endFor(when, pick) {
  const d = new Date();
  if (when === 'morning') d.setHours(8, 0, 0, 0);
  if (when === 'yesterday') {
    d.setDate(d.getDate() - 1);
    d.setHours(18, 0, 0, 0);
  }
  if (when === 'pick' && pick) {
    const x = new Date(pick);
    if (!Number.isNaN(x.getTime())) return x > new Date() ? new Date() : x;
  }
  return d;
}

const blank = (kind = 'outdoor-run') => ({ kind, miles: null, time: '', pace: '', lastTyped: 'time', hr: null, kcal: null, when: 'now', pick: localInput(new Date()), effort: null, shoeId: null, note: '' });

// editId: a finished cardio workout to fix instead of logging a new one.
export function RunLogSheet({ open, onClose, editId = null, kind: startKind = 'outdoor-run', allowPaste = true }) {
  const { state, updateMasterState } = useStore();
  const [f, setF] = useState(blank());
  const editing = editId ? state.workouts.find((w) => w.id === editId) : null;

  useEffect(() => {
    if (!open) return;
    if (editing) {
      const it = cardioItem(editing);
      const done = (it?.sets || []).filter((s) => s.done);
      const total = (k) => done.reduce((a, s) => a + (Number(s[k]) || 0), 0) || null;
      const set = { ...(done[0] || {}), minutes: total('minutes'), distance: total('distance'), kcal: total('kcal') };
      setF({
        ...blank(it?.exId || startKind),
        miles: set.distance || null,
        time: set.minutes ? fmtDuration(set.minutes) : '',
        hr: editing.avgHr || set.hr || null,
        kcal: (isMixed(editing) ? null : editing.kcal) || set.kcal || null,
        when: 'pick',
        pick: localInput(new Date(editing.endedAt)),
        effort: editing.effort ?? null,
        shoeId: editing.shoeId || null,
        note: editing.notes || '',
      });
    } else setF(blank(startKind));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editId]);

  const set = (k) => (v) => setF((x) => ({ ...x, [k]: v }));
  const kindInfo = CARDIO_KINDS.find((k) => k.exId === f.kind);
  const isBike = f.kind === 'bike';
  const showDistance = !['jump-rope', 'shadow-boxing'].includes(f.kind);
  const isRun = RUN_IDS.has(f.kind) || f.kind === 'walk';
  const shoes = fitnessData(state).shoes.filter((s) => !s.retired);

  // Distance + time, or distance + pace: whichever was typed last of time/pace wins.
  const typedMin = f.lastTyped === 'time' ? parseClock(f.time) : null;
  const typedPace = f.lastTyped === 'pace' ? parseClock(f.pace) : null;
  const solved = solveRun({ miles: f.miles, minutes: typedMin ?? (f.lastTyped === 'pace' ? null : parseClock(f.time)), pace: typedPace });
  const minutes = solved.minutes;
  const pace = solved.pace;

  const last = useMemo(() => cardioSessions(state).find((s) => s.exId === f.kind && s.w.id !== editId), [state, f.kind, editId]);
  const repeatLast = () =>
    setF((x) => ({ ...x, miles: last.miles || null, time: last.minutes ? fmtDuration(last.minutes) : '', pace: '', lastTyped: 'time', shoeId: last.shoeId || x.shoeId }));

  const paste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      const parsed = parseHealth(text);
      if (!parsed.has) {
        toast(`Nothing to paste. Run the “${WORKOUT_SHORTCUT_NAME}” shortcut first, or fill it in below.`);
        return;
      }
      const added = countNewWorkouts(state, parsed.workouts);
      updateMasterState((d) => applyHealth(d, parsed.values, parsed.date, parsed.workouts));
      toast(added ? `✅ Added ${added} Apple Watch workout${added > 1 ? 's' : ''}. Now rate how hard it was.` : 'Synced your Health numbers. No new workout came with them.');
      if (added) onClose();
    } catch {
      toast('Paste was blocked. Allow pasting when iPhone asks.');
    }
  };

  const save = () => {
    if (!minutes) return;
    const end = endFor(f.when, f.pick);
    const miles = showDistance && solved.miles ? Math.round(solved.miles * 100) / 100 : null;
    const hr = f.hr > 30 && f.hr < 230 ? Math.round(f.hr) : null;
    const kcal = f.kcal > 0 ? Math.round(f.kcal) : null;
    const fresh = makeRunWorkout(state, { exId: f.kind, minutes: Math.round(minutes * 100) / 100, miles, effort: f.effort, endedAt: end.toISOString(), shoeId: isRun ? f.shoeId : null, kcal });
    fresh.durationMin = Math.round(minutes);
    fresh.avgHr = hr;
    fresh.exercises[0].sets[0].hr = hr;
    fresh.notes = f.note.trim();
    if (!['outdoor-run', 'treadmill-run'].includes(f.kind)) fresh.goal = state.settings.trainingGoal;
    let saved = fresh;
    updateMasterState((d) => {
      if (editing) {
        const i = d.workouts.findIndex((w) => w.id === editing.id);
        if (i < 0) return;
        const old = d.workouts[i];
        if (isMixed(old)) {
          // Lifts and cardio in one workout: change only the cardio part.
          const it = cardioItem(old);
          const set = { ...(it.sets.find((s) => s.done) || it.sets[0]), ...fresh.exercises[0].sets[0] };
          saved = { ...old, avgHr: hr ?? old.avgHr ?? null, effort: f.effort, shoeId: fresh.shoeId, notes: fresh.notes, exercises: old.exercises.map((x) => (x === it ? { ...x, exId: f.kind, sets: [set] } : x)) };
          d.workouts[i] = saved;
          return;
        }
        // Keep the id and any plan link; a fixed Watch entry becomes yours, so syncs leave it alone.
        saved = { ...old, ...fresh, id: old.id, planSession: old.planSession || null, title: old.planSession ? old.title : fresh.title, source: 'manual', healthId: old.healthId || null, healthWindow: false, kindGuessed: false };
        d.workouts[i] = saved;
      } else d.workouts.push(fresh);
      absorbWatchDay(d, saved);
    });
    haptic('success');
    const after = newRunRecords({ ...state, workouts: [...state.workouts.filter((w) => w.id !== saved.id), saved] });
    if (after.length && after[0].workoutId === saved.id) toast(`🏅 New record: ${after.map((r) => r.label.toLowerCase()).join(', ')}!`);
    else if (f.effort) afterEffortToast({ ...state, workouts: [...state.workouts.filter((w) => w.id !== saved.id), saved] }, saved, f.effort);
    else toast(editing ? 'Saved.' : `Logged${miles ? ` ${miles} mi` : ''}${pace && miles ? ` at ${fmtPace(pace)}/mi` : ''}. Rate how hard it was so recovery is spot on.`);
    onClose();
  };

  const remove = async () => {
    if (!editing) return;
    if (!(await confirmAsk({ title: 'Delete this session?', message: isMixed(editing) ? 'Only the cardio part is removed. Your lifts from that workout stay.' : 'It comes out of your history, miles and records.', confirm: 'Delete', danger: true }))) return;
    updateMasterState((d) => removeCardio(d, editing.id));
    toast('Deleted.');
    onClose();
  };

  const title = editing ? `Edit ${(kindInfo?.label || 'session').toLowerCase()}` : 'Log a run, ride or walk';
  const summary = minutes ? [solved.miles && showDistance ? `${Math.round(solved.miles * 100) / 100} mi` : null, fmtDuration(minutes), pace && solved.miles && showDistance ? `${fmtPace(pace)}/mi` : null].filter(Boolean).join(' · ') : null;

  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={title}
      footer={
        <Button variant="vital" full size="lg" onClick={save} disabled={!minutes}>
          {minutes ? `Save · ${summary}` : showDistance ? 'Add time, or distance and pace' : 'Add the time'}
        </Button>
      }
    >
      <div className="space-y-4">
        {allowPaste && !editing && state.settings.watchWorkouts && (
          <Button full icon={ClipboardPaste} onClick={paste}>
            Paste from Apple Watch
          </Button>
        )}
        <div className="grid grid-cols-3 gap-1.5">
          {CARDIO_KINDS.map((k) => (
            <Chip key={k.exId} active={f.kind === k.exId} onClick={() => set('kind')(k.exId)}>
              {k.emoji} {k.label}
            </Chip>
          ))}
        </div>

        {editing && (editing.polyline || editing.maxHr || editing.climbFt) && (
          <div className="flex items-center gap-3 rounded-2xl bg-pill p-3">
            {editing.polyline && <RouteMap polyline={editing.polyline} size={96} className="shrink-0 rounded-xl bg-black/30" />}
            <div className="min-w-0 flex-1 text-foot text-label2">
              {(editing.stravaId || editing.hkId) && <p className="font-semibold text-white">{editing.stravaId ? "From Strava" : "From Apple Watch"}</p>}
              {editing.maxHr && <p>Max heart rate {editing.maxHr} bpm</p>}
              {editing.climbFt != null && <p>Climb {editing.climbFt} ft</p>}
            </div>
          </div>
        )}

        {last && !editing && (
          <button type="button" onClick={repeatLast} className="flex min-h-[44px] w-full items-center gap-2 rounded-2xl bg-pill px-3.5 text-left text-foot active:scale-[0.98]">
            <Repeat size={16} className="shrink-0 text-vital" aria-hidden />
            <span className="min-w-0 flex-1 truncate">
              Same as last time: <b className="font-semibold text-white">{[last.miles ? `${last.miles.toFixed(2)} mi` : null, fmtDuration(last.minutes)].filter(Boolean).join(' in ')}</b>
            </span>
          </button>
        )}

        {showDistance && (
          <div>
            <Field label="Distance">
              <NumInput value={f.miles} onChange={set('miles')} suffix="mi" placeholder={isBike ? '10' : '3.1'} inputMode="decimal" />
            </Field>
            <div className="mt-1.5 flex gap-1.5 overflow-x-auto pb-0.5" data-no-sheet-drag>
              {DIST_CHIPS[isBike ? 'bike' : 'foot'].map(([v, l]) => (
                <Chip key={l} active={Number(f.miles) === v} onClick={() => set('miles')(v)} className="shrink-0">
                  {l}
                </Chip>
              ))}
            </div>
          </div>
        )}

        <div className={cx('grid gap-2', showDistance ? 'grid-cols-2' : 'grid-cols-1')}>
          <Field label="Time" hint="Type 2845 for 28:45">
            <TextInput
              value={f.lastTyped === 'pace' && minutes ? fmtDuration(minutes) : f.time}
              onChange={(e) => setF((x) => ({ ...x, time: e.target.value, lastTyped: 'time' }))}
              onBlur={() => typedMin && setF((x) => ({ ...x, time: fmtDuration(typedMin) }))}
              placeholder="30:00"
              inputMode="decimal"
              aria-label="Time, minutes and seconds"
              className={cx('font-round tabular-nums', f.lastTyped === 'pace' && minutes && 'text-label2')}
            />
          </Field>
          {showDistance && (
            <Field label="Pace per mile" hint="Or type pace instead">
              <TextInput
                value={f.lastTyped === 'time' && pace && solved.miles ? fmtPace(pace) : f.pace}
                onChange={(e) => setF((x) => ({ ...x, pace: e.target.value, lastTyped: 'pace' }))}
                onBlur={() => typedPace && setF((x) => ({ ...x, pace: fmtPace(typedPace) }))}
                placeholder="10:00"
                inputMode="decimal"
                aria-label="Pace, minutes and seconds per mile"
                className={cx('font-round tabular-nums', f.lastTyped === 'time' && pace && 'text-label2')}
              />
            </Field>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2">
          <Field label="Avg heart rate">
            <NumInput value={f.hr} onChange={set('hr')} suffix="bpm" placeholder="opt." inputMode="numeric" />
          </Field>
          <Field label="Calories">
            <NumInput value={f.kcal} onChange={set('kcal')} suffix="cal" placeholder="opt." inputMode="numeric" />
          </Field>
        </div>

        <div>
          <p className="mb-1.5 text-foot font-medium text-label2">When</p>
          <div className="grid grid-cols-4 gap-1.5">
            {WHEN.map(([v, l]) => (
              <Chip key={v} active={f.when === v} onClick={() => set('when')(v)}>
                {l}
              </Chip>
            ))}
          </div>
          {f.when === 'pick' && <DateInput type="datetime-local" value={f.pick} onChange={(v) => set('pick')(v || localInput(new Date()))} max={localInput(new Date())} className="mt-2 w-full" aria-label="When it ended" />}
        </div>

        <div>
          <p className="mb-1.5 text-foot font-semibold text-label2">
            How hard was it? {f.effort ? <span className="text-white">{f.effort}/10 · {EFFORT_WORDS[f.effort]}</span> : ''}
          </p>
          <EffortScale value={f.effort} onPick={(n) => set('effort')(f.effort === n ? null : n)} />
        </div>

        {isRun && shoes.length > 0 && (
          <Field label="Shoes">
            <Select value={f.shoeId || ''} onChange={(v) => set('shoeId')(v || null)} options={[{ value: '', label: 'Default shoes' }, ...shoes.map((s) => ({ value: s.id, label: s.name }))]} />
          </Field>
        )}

        <Field label="Note">
          <TextInput value={f.note} onChange={(e) => set('note')(e.target.value)} placeholder="Hills, felt strong, new route… (optional)" />
        </Field>

        {editing && (
          <Button full variant="danger" icon={Trash2} onClick={remove}>
            Delete
          </Button>
        )}
      </div>
    </Sheet>
  );
}
