// Train extras from top fitness apps: weekly goal and week streak, strength goals,
// monthly recap, run plans with a voice coach, runs and records, shoes, and body
// measurements with progress photos. Logic lives in lib/fitness.js.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Flame, Target, CalendarCheck, Footprints, Play, Pause, Square, Plus, Trophy, Share2, Ruler, Camera, Trash2, ChevronLeft, ChevronRight, Check, Medal, Volume2, Images, Settings2 } from 'lucide-react';
import { useStore } from '../../state/store.jsx';
import { Card, CardHeader, Button, IconBtn, Segmented, Toggle, Chip, Sheet, Empty, ProgressBar, Ring, Stat, Row, Field, NumInput, TextInput, DateInput, Select, confirmAsk, toast, cx } from '../../components/ui.jsx';
import { SwipeRow, withUndo, haptic } from '../../components/gestures.jsx';
import { LineChart } from '../../components/charts.jsx';
import { LibrarySheet } from './Library.jsx';
import { RunLogSheet } from '../../components/RunLog.jsx';
import { RouteMap } from '../../components/Strava.jsx';
import { useHealthImport } from '../../components/HealthImport.jsx';
import { getExercise } from '../../data/exercises.js';
import { idbGetKey, idbSetKey, idbDeleteKey } from '../../state/persist.js';
import { compressImage } from '../../lib/image.js';
import { readLive, saveLive } from '../../lib/live.js';
import { chime, unlockAudio } from '../../lib/sound.js';
import { fmt, relDay, todayKey, uid, addDays, dateKey, fmtDay, weekStartKey, shareOrDownload } from '../../lib/util.js';
import {
  fitnessData, weekDaysTrained, weekStreak, recentWeeks, weekNudge, runs, cardioSessions, runRecords, newRunRecords, weekMiles, fmtPace, fmtDuration,
  shoeMiles, liftGoalStatus, monthStats, prevMonth, monthName, heavyThing, RUN_GOALS, planStatus, STEP_LABEL, STEP_COLOR, makeRunWorkout, MEASURES, RUN_IDS, isMixed, removeCardio,
} from '../../lib/fitness.js';

const ensureFitness = (d) => {
  d.fitness = { ...fitnessData(d), ...(d.fitness || {}) };
  return d.fitness;
};

// ---------- weekly goal and week streak ----------

export function WeekGoalCard() {
  const { state, updateMasterState } = useStore();
  const f = fitnessData(state);
  const done = weekDaysTrained(state);
  const { streak, best, thisMet } = useMemo(() => weekStreak(state), [state]);
  const weeks = useMemo(() => recentWeeks(state, 8), [state]);
  const [edit, setEdit] = useState(false);
  const runOn = state.settings.enabledModules.runCoach !== false;
  const miles = weekMiles(state);
  return (
    <Card>
      <CardHeader icon={Flame} tone="text-ember" title="This week" sub={`Train ${f.weeklyGoal} days a week to keep your streak`} action={<IconBtn icon={Settings2} label="Change weekly goal" onClick={() => setEdit(true)} />} />
      <div className="flex items-center gap-4">
        <Ring value={done / f.weeklyGoal} size={112} stroke={11} color={thisMet ? '#30D158' : '#FF9F0A'} label={`${done} of ${f.weeklyGoal} training days this week`}>
          <div>
            <p className="font-round text-[30px] font-bold leading-none tabular-nums">
              {done}
              <span className="text-[17px] text-label2">/{f.weeklyGoal}</span>
            </p>
            <p className="mt-1 text-cap text-label2">days</p>
          </div>
        </Ring>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-1.5 font-round text-[26px] font-bold leading-none tabular-nums">
            <Flame size={22} className={streak ? 'text-ember' : 'text-label3'} aria-hidden />
            {streak}
            <span className="text-foot font-semibold text-label2">{streak === 1 ? 'week' : 'weeks'} in a row</span>
          </p>
          <p className="mt-1 text-cap text-label3">Best: {best} {best === 1 ? 'week' : 'weeks'}</p>
          <p className="mt-2 text-foot text-label2">{weekNudge(state)}</p>
        </div>
      </div>
      <div className="mt-3 flex items-end justify-between gap-1" aria-label="Last 8 weeks">
        {weeks.map((w) => (
          <div key={w.week} className="flex flex-1 flex-col items-center gap-1">
            <div className="flex h-10 w-full items-end justify-center">
              <div className={cx('w-full max-w-[26px] rounded-md', w.met ? 'bg-vital' : w.current ? 'bg-ember/70' : 'bg-white/15')} style={{ height: `${Math.max(12, Math.min(1, w.days / f.weeklyGoal) * 100)}%` }} title={`${w.days} days`} />
            </div>
            <span className={cx('text-[10px] tabular-nums', w.current ? 'font-bold text-white' : 'text-label3')}>{w.current ? 'Now' : `${Number(w.week.slice(5, 7))}/${Number(w.week.slice(8))}`}</span>
          </div>
        ))}
      </div>
      {runOn && (
        <div className="mt-3 rounded-2xl bg-pill p-3">
          <div className="mb-1.5 flex items-center justify-between text-foot">
            <span className="flex items-center gap-1.5 font-semibold">
              <Footprints size={15} className="text-vital" aria-hidden /> Running this week
            </span>
            <span className="font-round tabular-nums text-label2">
              {miles.toFixed(1)} / {f.mileGoal} mi
            </span>
          </div>
          <ProgressBar value={miles} max={f.mileGoal || 1} color="#30D158" label="Weekly miles" />
        </div>
      )}
      <p className="mt-2 px-1 text-cap text-label3">Any workout or run counts as a training day. Rest days never break the streak; only a week under your goal does.</p>
      <Sheet open={edit} onClose={() => setEdit(false)} title="Weekly goal">
        <Field label="Training days a week">
          <Segmented label="Training days a week" value={f.weeklyGoal} onChange={(v) => updateMasterState((d) => void (ensureFitness(d).weeklyGoal = v))} options={[2, 3, 4, 5, 6].map((n) => ({ value: n, label: String(n) }))} />
        </Field>
        <p className="mt-2 text-foot text-label2">Pick a number you can hit on a busy week. A streak you keep beats a goal you miss.</p>
        {runOn && (
          <Field label="Running miles a week" className="mt-4">
            <NumInput value={f.mileGoal} onChange={(v) => updateMasterState((d) => void (ensureFitness(d).mileGoal = Math.max(1, Math.min(150, v || 1))))} suffix="mi" />
          </Field>
        )}
      </Sheet>
    </Card>
  );
}

// ---------- strength goals ----------

export function LiftGoalsCard() {
  const { state, updateMasterState } = useStore();
  const goals = fitnessData(state).liftGoals;
  const [adding, setAdding] = useState(false);
  const statuses = useMemo(() => goals.map((g) => ({ g, s: liftGoalStatus(state, g) })), [state, goals]);

  // Celebrate a goal the first time it's reached.
  useEffect(() => {
    const hit = statuses.filter(({ g, s }) => s.done && !g.doneAt);
    if (!hit.length) return;
    updateMasterState((d) => {
      for (const { g } of hit) {
        const x = ensureFitness(d).liftGoals.find((y) => y.id === g.id);
        if (x) x.doneAt = new Date().toISOString();
      }
    });
    hit.forEach(({ g }) => toast(`🏆 Goal reached: ${getExercise(g.exId, state.customExercises)?.name} ${g.weight} lb${Number(g.reps) > 1 ? ` × ${g.reps}` : ''}!`));
    haptic('success');
  }, [statuses]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Card>
      <CardHeader icon={Target} tone="text-signal" title="Strength goals" sub="How close you are, and when you'll get there" action={<IconBtn icon={Plus} label="Add a strength goal" onClick={() => setAdding(true)} />} />
      {!goals.length ? (
        <Empty icon={Target} title="Set a lift to chase" text="For example, bench 225 or squat 315 for 5. APEX tracks your best and predicts the date you'll hit it." action={<Button variant="primary" icon={Plus} onClick={() => setAdding(true)}>Add a goal</Button>} />
      ) : (
        <ul className="space-y-2">
          {statuses.map(({ g, s }) => {
            const ex = getExercise(g.exId, state.customExercises);
            return (
              <SwipeRow key={g.id} title={ex?.name} onDelete={() => withUndo(updateMasterState, 'Goal removed', (d) => void (ensureFitness(d).liftGoals = d.fitness.liftGoals.filter((x) => x.id !== g.id)))}>
                <div className="rounded-2xl bg-pill p-3">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="min-w-0 truncate text-sub font-semibold">
                      {ex?.name || 'Exercise'} <span className="text-label2">{g.weight} lb{Number(g.reps) > 1 ? ` × ${g.reps}` : ''}</span>
                    </p>
                    <span className={cx('shrink-0 font-round text-foot font-bold tabular-nums', s.done ? 'text-vital' : 'text-signal')}>{Math.round(s.pct * 100)}%</span>
                  </div>
                  <div className="mt-2">
                    <ProgressBar value={s.pct} max={1} color={s.done ? '#30D158' : '#0A84FF'} label={`${ex?.name} goal progress`} />
                  </div>
                  <p className="mt-1.5 text-cap text-label2">
                    {s.done
                      ? `Done${g.doneAt ? ` ${relDay(dateKey(new Date(g.doneAt))).toLowerCase()}` : ''}. Set the next one higher.`
                      : !s.series.length
                        ? 'Log this lift once to start tracking.'
                        : `Best estimated max ${s.best} lb, goal ${s.target} lb. ${s.eta ? `At this pace: ${`${fmtDay(s.eta, { short: true })}${s.eta.slice(0, 4) !== todayKey().slice(0, 4) ? `, ${s.eta.slice(0, 4)}` : ''}`}.` : s.perWeek != null && s.perWeek <= 0 ? 'Stalled lately: add a set or a rep before adding weight.' : 'Log it a few more times for a date.'}`}
                  </p>
                </div>
              </SwipeRow>
            );
          })}
        </ul>
      )}
      <AddLiftGoal open={adding} onClose={() => setAdding(false)} />
    </Card>
  );
}

function AddLiftGoal({ open, onClose }) {
  const { state, updateMasterState } = useStore();
  const [ex, setEx] = useState(null);
  const [picking, setPicking] = useState(false);
  const [weight, setWeight] = useState(null);
  const [reps, setReps] = useState(1);
  useEffect(() => {
    if (open) {
      setEx(null);
      setWeight(null);
      setReps(1);
    }
  }, [open]);
  const pre = ex ? liftGoalStatus(state, { exId: ex.id, weight: weight || 0, reps }) : null;
  const save = () => {
    const s = liftGoalStatus(state, { exId: ex.id, weight, reps });
    updateMasterState((d) => void ensureFitness(d).liftGoals.push({ id: uid(), exId: ex.id, weight, reps: reps || 1, start: s.best || 0, createdAt: new Date().toISOString(), doneAt: null }));
    toast('Goal set. Every set now counts toward it.');
    onClose();
  };
  return (
    <>
      <Sheet open={open && !picking} onClose={onClose} title="New strength goal" footer={<Button variant="primary" full disabled={!ex || !weight} onClick={save}>Set goal</Button>}>
        <Field label="Exercise">
          <Button full onClick={() => setPicking(true)}>{ex ? ex.name : 'Pick an exercise'}</Button>
        </Field>
        {pre && pre.best > 0 && <p className="mt-2 text-foot text-label2">Your best estimated max right now: {pre.best} lb.</p>}
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Field label="Weight">
            <NumInput value={weight} onChange={setWeight} suffix="lb" placeholder={pre?.best ? String(Math.ceil((pre.best * 1.1) / 5) * 5) : '225'} />
          </Field>
          <Field label="Reps">
            <NumInput value={reps} onChange={setReps} suffix="reps" />
          </Field>
        </div>
        <p className="mt-2 text-cap text-label3">Any rep range counts: 205 × 5 hits a 225 × 1 goal if it's the same strength.</p>
      </Sheet>
      <LibrarySheet open={open && picking} onClose={() => setPicking(false)} title="Pick the lift" onPick={(e) => { setEx(e); setPicking(false); }} />
    </>
  );
}

// ---------- monthly recap ----------

export function RecapCard() {
  const { state } = useStore();
  const [month, setMonth] = useState(todayKey().slice(0, 7));
  const isNow = month === todayKey().slice(0, 7);
  const s = useMemo(() => monthStats(state, month), [state, month]);
  // This month so far is compared with the same days of last month.
  const p = useMemo(() => monthStats(state, prevMonth(month), isNow ? Number(todayKey().slice(8)) : 31), [state, month, isNow]);
  const shift = (n) => {
    const d = new Date(`${month}-15T12:00:00`);
    d.setMonth(d.getMonth() + n);
    setMonth(d.toISOString().slice(0, 7));
  };
  // Ahead reads as a win; behind reads as what's left to catch up, never a minus sign.
  const when = isNow ? 'this point last month' : 'last month';
  const delta = (a, b, unit = '') => {
    if (!b) return null;
    const d = fmt(Math.abs(a - b), unit === 'mi' || unit === 'h' ? 1 : 0);
    return a > b ? `+${d}${unit} vs ${when}` : a < b ? `${d}${unit} to catch ${when}` : `Even with ${when}`;
  };
  const lines = [
    s.days && `${s.days} training ${s.days === 1 ? 'day' : 'days'}${p.days && s.days > p.days ? `, ${s.days - p.days} more than ${when}` : ''}.`,
    s.volume > 0 && `You moved ${fmt(s.volume)} lb. That's about ${heavyThing(s.volume)}.`,
    s.miles > 0 && `${s.miles} miles run.`,
    s.prs > 0 && `${s.prs} personal ${s.prs === 1 ? 'record' : 'records'}.`,
    s.bestWeek && s.bestWeek.days > 1 && `Best week: ${s.bestWeek.days} days, week of ${fmtDay(s.bestWeek.week, { short: true })}.`,
    s.topExercise && `Most sets: ${s.topExercise}.`,
  ].filter(Boolean);
  const share = () => shareOrDownload(`APEX ${monthName(month)}.txt`, [`My ${monthName(month)} in APEX`, ...lines.map((l) => `• ${l}`)].join('\n'));
  return (
    <Card>
      <CardHeader icon={CalendarCheck} tone="text-[#BF5AF2]" title="Monthly recap" sub={isNow ? 'So far this month' : 'How the month went'} action={s.workouts ? <IconBtn icon={Share2} label="Share recap" onClick={share} /> : null} />
      <div className="mb-3 flex items-center justify-between">
        <IconBtn icon={ChevronLeft} label="Previous month" onClick={() => shift(-1)} />
        <p className="text-sub font-semibold">{monthName(month)}</p>
        <IconBtn icon={ChevronRight} label="Next month" onClick={() => shift(1)} disabled={isNow} className={isNow ? 'opacity-30' : ''} />
      </div>
      {!s.workouts ? (
        <Empty icon={CalendarCheck} title="Nothing logged this month" text={isNow ? 'Your first workout starts the recap.' : 'No workouts were logged in this month.'} />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2">
            <Stat label="Workouts" value={s.workouts} sub={delta(s.workouts, p.workouts)} />
            <Stat label="Time" value={s.hours} unit="h" sub={delta(s.hours, p.hours, 'h')} />
            {s.volume > 0 || p.volume > 0 ? <Stat label="Lifted" value={s.volume >= 1e5 ? `${Math.round(s.volume / 1000)}k` : fmt(s.volume)} unit="lb" sub={delta(s.volume, p.volume)} /> : <Stat label="Training days" value={s.days} sub={delta(s.days, p.days)} />}
            {s.miles > 0 || p.miles > 0 ? <Stat label="Ran" value={s.miles} unit="mi" sub={delta(s.miles, p.miles, 'mi')} /> : <Stat label="Hard sets" value={s.sets} sub={delta(s.sets, p.sets)} />}
          </div>
          <ul className="mt-3 space-y-1.5">
            {lines.map((l, i) => (
              <li key={i} className="flex gap-2 text-foot">
                <Medal size={15} className="mt-0.5 shrink-0 text-ember" aria-hidden />
                <span>{l}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </Card>
  );
}

// ---------- effort ----------

const EFFORT = ['', 'Very easy', 'Easy', 'Easy', 'Moderate', 'Moderate', 'Moderate', 'Hard', 'Hard', 'All out', 'Max effort'];
const effortColor = (n) => (n >= 9 ? '#FF453A' : n >= 7 ? '#FF9F0A' : n >= 4 ? '#0A84FF' : '#30D158');

export function EffortPicker({ value, onChange }) {
  return (
    <div>
      <div className="grid grid-cols-10 gap-1">
        {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
          <button key={n} type="button" aria-pressed={value === n} aria-label={`${n}: ${EFFORT[n]}`} onClick={() => { haptic(); onChange(n); }} className={cx('min-h-[44px] rounded-xl font-round text-sub font-bold tabular-nums transition active:scale-95', value === n ? 'text-black' : 'bg-pill text-label2')} style={value === n ? { background: effortColor(n) } : undefined}>
            {n}
          </button>
        ))}
      </div>
      <p className="mt-1.5 min-h-[18px] text-center text-foot text-label2">{value ? EFFORT[value] : 'Tap a number'}</p>
    </div>
  );
}

// ---------- runs ----------

export function RunsCard() {
  const { state, updateMasterState } = useStore();
  const list = useMemo(() => cardioSessions(state).filter((s) => s.foot), [state]);
  const records = useMemo(() => runRecords(state), [state]);
  const f = fitnessData(state);
  const miles = weekMiles(state);
  const [logging, setLogging] = useState(false);
  const [editId, setEditId] = useState(null);
  const hk = useHealthImport();
  const [shoes, setShoes] = useState(false);
  const smiles = useMemo(() => shoeMiles(state), [state]);
  const worn = f.shoes.filter((s) => !s.retired && smiles[s.id] >= (s.limit || 400) * 0.9);
  const latestNew = useMemo(() => newRunRecords(state), [state]);
  return (
    <>
      <Card>
        <CardHeader icon={Footprints} tone="text-vital" title="Runs" sub="Runs you log, Watch imports and plan runs. Tap one to see or edit it" action={<IconBtn icon={Plus} label="Log a run" onClick={() => setLogging(true)} />} />
        <div className="flex items-center gap-4">
          <Ring value={miles / (f.mileGoal || 1)} size={96} stroke={10} color="#30D158" label={`${miles.toFixed(1)} of ${f.mileGoal} miles this week`}>
            <div>
              <p className="font-round text-[22px] font-bold leading-none tabular-nums">{miles.toFixed(1)}</p>
              <p className="mt-0.5 text-cap text-label2">of {f.mileGoal} mi</p>
            </div>
          </Ring>
          <div className="min-w-0 flex-1 text-foot text-label2">
            {miles >= f.mileGoal ? <p className="font-semibold text-vital">Weekly miles done. Nice work.</p> : <p>{(f.mileGoal - miles).toFixed(1)} miles to go this week.</p>}
            {latestNew.length > 0 && latestNew[0].date >= addDays(todayKey(), -3) && (
              <p className="mt-1 font-semibold text-ember">
                🏅 New {latestNew.map((r) => r.label.replace('Fastest ', 'fastest ').replace('Longest run', 'longest run')).join(' and ')}!
              </p>
            )}
          </div>
        </div>
        {worn.map((s) => (
          <p key={s.id} className="mt-3 rounded-2xl bg-ember/15 px-3 py-2 text-foot text-ember">
            {s.name} has {Math.round(smiles[s.id])} miles. Shoes usually last 300 to 500; time to think about a new pair.
          </p>
        ))}
        {list.length === 0 ? (
          <Empty icon={Footprints} title="No runs yet" text="Log a run in a few taps, or bring in every Watch run with heart rate and route from the Health app (free)." action={<Button variant="primary" icon={Plus} onClick={() => setLogging(true)}>Log a run</Button>} />
        ) : (
          <ul className="mt-3 space-y-1.5">
            {list.slice(0, 6).map((r) => (
              <SwipeRow key={r.w.id + r.exId} title={r.name} onDelete={async () => (await confirmAsk({ title: 'Delete this run?', message: isMixed(r.w) ? 'Only the cardio part is removed. Your lifts from that workout stay.' : 'It comes out of your history, miles and records.', confirm: 'Delete run', danger: true })) && withUndo(updateMasterState, 'Run deleted', (d) => removeCardio(d, r.w.id))}>
                <button type="button" onClick={() => setEditId(r.w.id)} aria-label={`Edit ${r.w.planSession || r.w.stravaId ? r.w.title : r.name}, ${relDay(r.date)}`} className="flex w-full items-center gap-3 rounded-2xl bg-pill px-3 py-2 text-left active:scale-[0.99]">
                  {r.w.polyline && <RouteMap polyline={r.w.polyline} size={40} className="shrink-0 rounded-lg bg-black/30" />}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sub font-semibold">
                      {r.w.planSession || r.w.stravaId ? r.w.title : r.name}
                      {(r.w.source === 'health' || r.w.hkId) && !r.w.stravaId && <span className="ml-1.5 text-cap font-normal text-label3"> Watch</span>}
                      {r.w.stravaId && <span className="ml-1.5 text-cap font-semibold text-[#FC4C02]"> Strava</span>}
                    </p>
                    <p className="font-round text-cap tabular-nums text-label2">
                      {relDay(r.date)} · {r.miles ? `${r.miles.toFixed(2)} mi · ` : ''}
                      {fmtDuration(r.minutes)}
                      {r.miles ? ` · ${fmtPace(r.minutes / r.miles)}/mi` : ''}
                      {r.w.avgHr ? ` · ♥ ${r.w.avgHr}` : ''}
                    </p>
                  </div>
                  {r.effort != null ? (
                    <span className="shrink-0 rounded-full px-2 py-0.5 font-round text-cap font-bold tabular-nums text-black" style={{ background: effortColor(r.effort) }} title="How hard it felt">
                      {r.effort}/10
                    </span>
                  ) : (
                    <span className="shrink-0 text-cap text-label3">Rate</span>
                  )}
                </button>
              </SwipeRow>
            ))}
          </ul>
        )}
        <div className="mt-3 flex gap-2">
          <Button size="sm" className="flex-1" icon={Plus} onClick={() => setLogging(true)}>
            Log a run
          </Button>
          <Button size="sm" className="flex-1" onClick={hk.pick} disabled={hk.progress != null}>
            {hk.progress != null ? `Reading… ${Math.round(hk.progress * 100)}%` : 'Import from Health'}
          </Button>
        </div>
        {hk.fileInput}
      </Card>
      {records.length > 0 && (
        <Card>
          <CardHeader icon={Trophy} tone="text-ember" title="Running records" sub="Estimated from whole-run pace" />
          <ul className="grid grid-cols-2 gap-2">
            {records.map((r) => (
              <li key={r.key} className="rounded-2xl bg-pill px-3 py-2.5">
                <p className="text-cap text-label2">{r.label}</p>
                <p className="font-round text-[20px] font-bold tabular-nums">{r.value}</p>
                <p className="text-cap text-label3">{relDay(r.date)}</p>
              </li>
            ))}
          </ul>
        </Card>
      )}
      <Card>
        <CardHeader icon={Footprints} title="Shoes" sub="Runs add miles to your shoes on their own" action={<IconBtn icon={Settings2} label="Manage shoes" onClick={() => setShoes(true)} />} />
        {!f.shoes.filter((s) => !s.retired).length ? (
          <Button full icon={Plus} onClick={() => setShoes(true)}>Add your running shoes</Button>
        ) : (
          <ul className="space-y-2">
            {f.shoes.filter((s) => !s.retired).map((s) => (
              <li key={s.id}>
                <div className="mb-1 flex justify-between text-foot">
                  <span className="font-semibold">
                    {s.name}
                    {s.default && <span className="ml-1.5 text-cap font-normal text-label3">default</span>}
                  </span>
                  <span className="font-round tabular-nums text-label2">
                    {Math.round(smiles[s.id] || 0)} / {s.limit || 400} mi
                  </span>
                </div>
                <ProgressBar value={smiles[s.id] || 0} max={s.limit || 400} color={(smiles[s.id] || 0) >= (s.limit || 400) * 0.9 ? '#FF9F0A' : '#30D158'} height={6} label={`${s.name} miles`} />
              </li>
            ))}
          </ul>
        )}
      </Card>
      <RunLogSheet open={logging || !!editId} editId={editId} onClose={() => {
        setLogging(false);
        setEditId(null);
      }} />
      <ShoesSheet open={shoes} onClose={() => setShoes(false)} />
    </>
  );
}

function ShoeSelect({ value, onChange }) {
  const { state } = useStore();
  const shoes = fitnessData(state).shoes.filter((s) => !s.retired);
  if (!shoes.length) return null;
  return (
    <Field label="Shoes" className="mt-3">
      <Select value={value || ''} onChange={(v) => onChange(v || null)} options={[{ value: '', label: 'Default shoes' }, ...shoes.map((s) => ({ value: s.id, label: s.name }))]} />
    </Field>
  );
}

function ShoesSheet({ open, onClose }) {
  const { state, updateMasterState } = useStore();
  const f = fitnessData(state);
  const smiles = shoeMiles(state);
  const [name, setName] = useState('');
  const [start, setStart] = useState(null);
  const add = () => {
    updateMasterState((d) => {
      const fit = ensureFitness(d);
      const first = !fit.shoes.some((s) => !s.retired);
      fit.shoes.push({ id: uid(), name: name.trim(), startMiles: start || 0, limit: 400, default: first, retired: false, added: todayKey() });
    });
    setName('');
    setStart(null);
  };
  const patch = (id, fn) => updateMasterState((d) => fn(ensureFitness(d).shoes, d.fitness.shoes.find((s) => s.id === id)));
  return (
    <Sheet open={open} onClose={onClose} title="Shoes">
      <p className="text-foot text-label2">Runs count toward your default pair unless you pick another when you log. Walks only count when you pick a pair.</p>
      <ul className="mt-3 space-y-2">
        {f.shoes.map((s) => (
          <li key={s.id} className={cx('rounded-2xl bg-pill p-3', s.retired && 'opacity-50')}>
            <div className="flex items-center justify-between gap-2">
              <p className="min-w-0 truncate text-sub font-semibold">{s.name}</p>
              <span className="font-round text-foot tabular-nums text-label2">{Math.round(smiles[s.id] || 0)} mi</span>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {!s.retired && (
                <Chip active={s.default} onClick={() => patch(s.id, (all, x) => all.forEach((y) => (y.default = y.id === x.id)))}>
                  {s.default ? 'Default' : 'Make default'}
                </Chip>
              )}
              <Chip onClick={() => patch(s.id, (all, x) => { x.retired = !x.retired; if (x.retired) x.default = false; })}>{s.retired ? 'Bring back' : 'Retire'}</Chip>
              <div className="w-28">
                <NumInput value={s.limit || 400} onChange={(v) => patch(s.id, (all, x) => void (x.limit = v || 400))} suffix="max" aria-label={`${s.name} mile limit`} />
              </div>
            </div>
          </li>
        ))}
      </ul>
      <p className="mb-2 mt-4 text-foot font-medium text-label2">Add a pair</p>
      <TextInput value={name} onChange={(e) => setName(e.target.value)} placeholder="Name, like Blue trainers" />
      <div className="mt-2 flex gap-2">
        <div className="flex-1">
          <NumInput value={start} onChange={setStart} suffix="mi" placeholder="Miles already on them" />
        </div>
        <Button variant="primary" icon={Plus} disabled={!name.trim()} onClick={add}>Add</Button>
      </div>
    </Sheet>
  );
}

// ---------- run plans ----------

const DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

// Links runs logged since the plan started (Apple Watch or by hand) to the next
// unfinished plan sessions, in order, so a watch run checks off the plan by itself.
function autoLink(draft) {
  const plan = draft.fitness?.runPlan;
  if (!plan) return false;
  // Forget links to runs that were deleted, so their session opens up again.
  const ids = new Set((draft.workouts || []).map((w) => w.id));
  const kept = Object.fromEntries(Object.entries(plan.done || {}).filter(([, wid]) => ids.has(wid)));
  let pruned = Object.keys(kept).length !== Object.keys(plan.done || {}).length;
  if (pruned) plan.done = kept;
  const linked = new Set(Object.values(plan.done || {}));
  const pending = runs(draft).filter((r) => r.date >= plan.start && r.date <= todayKey() && !linked.has(r.w.id) && r.minutes >= 8).reverse();
  if (!pending.length) return pruned;
  const st = planStatus(plan);
  const open = st.all.filter((s) => !s.done);
  let changed = pruned;
  let linkedNew = false;
  for (const r of pending) {
    const s = open.shift();
    if (!s) break;
    plan.done = { ...(plan.done || {}), [s.id]: r.w.id };
    changed = true;
    linkedNew = true;
  }
  draft.__linkedNew = linkedNew;
  return changed;
}

export function RunPlanCard() {
  const { state, updateMasterState } = useStore();
  const plan = fitnessData(state).runPlan;
  const [setup, setSetup] = useState(false);
  // A run that was going when iPhone closed APEX opens again by itself.
  const [guided, setGuided] = useState(() => readLive('run')?.session || null);
  const [showAll, setShowAll] = useState(false);
  const st = useMemo(() => (plan ? planStatus(plan) : null), [plan]);

  const linking = useRef(false);
  useEffect(() => {
    if (!plan || linking.current) return;
    const copy = JSON.parse(JSON.stringify({ fitness: state.fitness, workouts: state.workouts, customExercises: state.customExercises }));
    if (autoLink(copy)) {
      linking.current = true;
      setTimeout(() => (linking.current = false), 500);
      updateMasterState((d) => {
        autoLink(d);
        delete d.__linkedNew;
      });
      if (copy.__linkedNew) toast('Your run counted toward your plan ✅');
    }
  }, [state.workouts.length, plan?.start]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!plan || !st)
    return (
      <Card>
        <CardHeader icon={Footprints} tone="text-vital" title="Run plan" sub="A coach in your pocket" />
        <Empty icon={Footprints} title="Pick a running goal" text="First 5K, a faster 5K, a 10K or a half marathon. You get a week-by-week plan, and a voice coach tells you when to run, walk or push." action={<Button variant="primary" icon={Plus} onClick={() => setSetup(true)}>Start a plan</Button>} />
        <PlanSetup open={setup} onClose={() => setSetup(false)} />
      </Card>
    );
  const g = RUN_GOALS[plan.goal];
  const up = st.today || st.next;
  const weekDone = st.thisWeek.filter((s) => s.done).length;
  return (
    <Card>
      <CardHeader icon={Footprints} tone="text-vital" title={`${g.label} plan`} sub={st.finished ? 'Plan complete' : `Week ${st.week} of ${st.weeks} · ${weekDone} of ${st.thisWeek.length} runs this week`} action={<IconBtn icon={Settings2} label="Change plan" onClick={() => setSetup(true)} />} />
      <ProgressBar value={st.doneN} max={st.total} color="#30D158" label="Plan progress" />
      <p className="mt-1 text-cap text-label3">
        {st.doneN} of {st.total} runs done
      </p>
      {st.finished ? (
        <div className="mt-3 rounded-2xl bg-vital/15 p-4 text-center">
          <p className="text-headline">🏁 You finished the plan!</p>
          <p className="mt-1 text-foot text-label2">Pick a bigger goal to keep the momentum.</p>
          <Button variant="primary" className="mt-3" onClick={() => setSetup(true)}>Choose the next goal</Button>
        </div>
      ) : (
        <div className="mt-3 rounded-2xl bg-pill p-3">
          <p className="text-cap font-semibold uppercase tracking-wide text-vital">{st.today ? 'Today' : up.date < todayKey() ? 'Next up (catch-up)' : `Next: ${relDay(up.date)}`}</p>
          <p className="mt-0.5 text-headline">{up.title}</p>
          <div className="mt-2 flex h-2 overflow-hidden rounded-full" aria-hidden>
            {up.steps.map((s, i) => (
              <span key={i} style={{ flex: s.sec, background: STEP_COLOR[s.kind] }} className="border-r border-black/40 last:border-0" />
            ))}
          </div>
          <p className="mt-1.5 text-cap text-label2">About {Math.round(up.steps.reduce((a, s) => a + s.sec, 0) / 60)} minutes. Running with your Apple Watch? It checks this off after your next Health sync.</p>
          <Button variant="primary" full icon={Play} className="mt-3" onClick={() => { unlockAudio(); setGuided(up); }}>
            Start with voice coach
          </Button>
        </div>
      )}
      <button type="button" className="mt-3 min-h-[44px] w-full text-foot font-semibold text-signal" onClick={() => setShowAll(!showAll)}>
        {showAll ? 'Hide the full plan' : 'See the full plan'}
      </button>
      {showAll && (
        <ul className="space-y-1">
          {st.all.map((s) => (
            <li key={s.id} className={cx('flex items-center gap-2 rounded-xl px-2 py-1.5 text-foot', s.week === st.week && 'bg-pill')}>
              <span className={cx('grid h-5 w-5 shrink-0 place-items-center rounded-full', s.done ? 'bg-vital text-black' : 'border border-white/20')}>{s.done && <Check size={12} aria-hidden />}</span>
              <span className="w-16 shrink-0 text-cap text-label3">
                W{s.week} · {fmtDay(s.date).split(',')[0]}
              </span>
              <span className={cx('min-w-0 flex-1 truncate', s.done && 'text-label2 line-through')}>{s.title}</span>
            </li>
          ))}
        </ul>
      )}
      <PlanSetup open={setup} onClose={() => setSetup(false)} />
      <GuidedRun session={guided} onClose={() => setGuided(null)} />
    </Card>
  );
}

function PlanSetup({ open, onClose }) {
  const { state, updateMasterState } = useStore();
  const cur = fitnessData(state).runPlan;
  const [goal, setGoal] = useState('first5k');
  const [days, setDays] = useState([1, 3, 5]);
  const [start, setStart] = useState('this');
  useEffect(() => {
    if (open) {
      setGoal(cur?.goal || 'first5k');
      setDays(cur?.days || [1, 3, 5]);
      setStart('this');
    }
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const need = RUN_GOALS[goal].perWeek;
  const toggle = (i) => setDays((x) => (x.includes(i) ? x.filter((y) => y !== i) : x.length >= need ? [...x.slice(1), i] : [...x, i]).sort((a, b) => a - b));
  const save = (keep) => {
    updateMasterState((d) => {
      const fit = ensureFitness(d);
      if (keep && fit.runPlan) fit.runPlan.days = days;
      else fit.runPlan = { goal, days, start: start === 'this' ? weekStartKey() : addDays(weekStartKey(), 7), done: {}, createdAt: new Date().toISOString() };
    });
    toast(keep ? 'Run days updated' : `${RUN_GOALS[goal].label} plan started. Week 1, let's go!`);
    onClose();
  };
  const changingGoal = !cur || cur.goal !== goal;
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Run plan"
      footer={
        <div className="space-y-2">
          {cur && !changingGoal && <Button variant="primary" full disabled={days.length !== need} onClick={() => save(true)}>Save run days</Button>}
          <Button variant={cur && !changingGoal ? 'glass' : 'primary'} full disabled={days.length !== need} onClick={async () => (!cur || (await confirmAsk({ title: 'Start a new plan?', message: 'Your current plan restarts from week 1. Runs you already did stay in your history.', confirm: 'Start new plan' }))) && save(false)}>
            {cur && !changingGoal ? 'Restart from week 1' : 'Start plan'}
          </Button>
          {cur && (
            <Button full className="text-flare" onClick={async () => (await confirmAsk({ title: 'End this plan?', message: 'Your runs stay in your history.', confirm: 'End plan', danger: true })) && (updateMasterState((d) => void (ensureFitness(d).runPlan = null)), onClose())}>
              End plan
            </Button>
          )}
        </div>
      }
    >
      <p className="mb-2 text-foot font-medium text-label2">Goal</p>
      <div className="space-y-1.5">
        {Object.entries(RUN_GOALS).map(([k, g]) => (
          <button key={k} type="button" onClick={() => setGoal(k)} aria-pressed={goal === k} className={cx('w-full rounded-2xl border p-3 text-left transition active:scale-[0.98]', goal === k ? 'border-vital/70 bg-vital/15' : 'border-white/10 bg-pill')}>
            <p className="text-sub font-semibold">
              {g.label} <span className="text-cap font-normal text-label2">· {g.weeks} weeks, {g.perWeek} runs a week</span>
            </p>
            <p className="text-cap text-label2">{g.desc}</p>
          </button>
        ))}
      </div>
      <p className="mb-2 mt-4 text-foot font-medium text-label2">
        Run days (pick {need})
      </p>
      <div className="grid grid-cols-7 gap-1">
        {DOW.map((d, i) => (
          <button key={d} type="button" aria-pressed={days.includes(i)} onClick={() => toggle(i)} className={cx('min-h-[44px] rounded-xl text-foot font-semibold', days.includes(i) ? 'bg-vital text-black' : 'bg-pill text-label2')}>
            {d.slice(0, 2)}
          </button>
        ))}
      </div>
      {changingGoal && (
        <>
          <p className="mb-2 mt-4 text-foot font-medium text-label2">Start</p>
          <Segmented label="Start" value={start} onChange={setStart} options={[{ value: 'this', label: 'This week' }, { value: 'next', label: 'Next Monday' }]} />
        </>
      )}
    </Sheet>
  );
}

// ---------- guided run (voice coach) ----------

function speak(text) {
  try {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 1.02;
    window.speechSynthesis.speak(u);
  } catch {
    /* no voice */
  }
}

const CUE = {
  warm: 'Warm up with a brisk walk.',
  run: 'Run!',
  walk: 'Walk. Catch your breath.',
  cool: 'Cool down. Walk it out.',
  easy: 'Easy pace. You should be able to talk.',
  fast: 'Go fast! Push it.',
  jog: 'Ease off. Easy jog.',
  tempo: 'Tempo. Comfortably hard.',
  race: 'Race pace. You trained for this.',
};

const secText = (s) => (s >= 120 ? `${Math.round(s / 60)} minutes` : s >= 60 ? `${s % 60 ? `${Math.floor(s / 60)} minute ${s % 60} seconds` : '1 minute'}` : `${s} seconds`);

function GuidedRun({ session, onClose }) {
  const { state, updateMasterState } = useStore();
  const [phase, setPhase] = useState('ready'); // ready | going | paused | finish
  const [now, setNow] = useState(Date.now());
  const clock = useRef({ start: 0, paused: 0, pausedAt: 0 });
  const lastIdx = useRef(-1);
  const said = useRef({});
  const wake = useRef(null);
  const [form, setForm] = useState({ miles: null, effort: null, exId: 'outdoor-run', shoeId: null });
  const steps = session?.steps || [];
  const total = steps.reduce((a, s) => a + s.sec, 0);

  useEffect(() => {
    if (session) {
      const live = readLive('run');
      if (live?.session?.id === session.id && live.clock?.start) {
        clock.current = live.clock;
        lastIdx.current = -1;
        said.current = {};
        setNow(Date.now());
        setForm({ miles: live.miles ?? null, effort: null, exId: 'outdoor-run', shoeId: null });
        setPhase(live.phase);
        return;
      }
      setPhase('ready');
      clock.current = { start: 0, paused: 0, pausedAt: 0 };
      lastIdx.current = -1;
      said.current = {};
      setForm({ miles: session.miles || null, effort: null, exId: 'outdoor-run', shoeId: null });
    }
  }, [session]);

  // Written down on every change, so closing or reloading APEX never loses a run.
  const keep = (nextPhase, miles = form.miles) => saveLive('run', { session, phase: nextPhase, clock: clock.current, miles });

  const lockScreenOn = async () => {
    try {
      if ('wakeLock' in navigator) wake.current = await navigator.wakeLock.request('screen');
    } catch {
      /* not allowed */
    }
  };
  const release = () => {
    try {
      wake.current?.release();
    } catch {
      /* ignore */
    }
    wake.current = null;
  };
  useEffect(() => {
    if (phase !== 'going') return undefined;
    const t = setInterval(() => setNow(Date.now()), 250);
    const vis = () => document.visibilityState === 'visible' && lockScreenOn();
    document.addEventListener('visibilitychange', vis);
    return () => {
      clearInterval(t);
      document.removeEventListener('visibilitychange', vis);
    };
  }, [phase]);
  useEffect(() => () => release(), []);

  const elapsed = phase === 'ready' ? 0 : Math.max(0, ((phase === 'paused' || (phase === 'finish' && clock.current.pausedAt) ? clock.current.pausedAt : now) - clock.current.start - clock.current.paused) / 1000);
  let acc = 0;
  let idx = steps.length;
  for (let i = 0; i < steps.length; i++) {
    if (elapsed < acc + steps[i].sec) {
      idx = i;
      break;
    }
    acc += steps[i].sec;
  }
  const step = steps[idx];
  const left = step ? Math.ceil(acc + step.sec - elapsed) : 0;

  // Voice cues: on each new step, halfway through long steps, and 10 seconds out.
  useEffect(() => {
    if (phase !== 'going') return;
    if (idx >= steps.length) {
      chime(3);
      speak('Workout complete. Amazing job. Tell me how it felt.');
      haptic('success');
      release();
      // Stop the clock where the session ended, even if APEX was opened again much later.
      clock.current.pausedAt = clock.current.start + clock.current.paused + total * 1000;
      keep('finish');
      setPhase('finish');
      return;
    }
    if (idx !== lastIdx.current) {
      lastIdx.current = idx;
      chime(idx === 0 ? 1 : 2);
      const remainingRuns = steps.slice(idx).filter((s) => s.kind === step.kind).length;
      const last = ['run', 'fast'].includes(step.kind) && remainingRuns === 1 && steps.filter((s) => s.kind === step.kind).length > 1 ? ' Last one, give it everything!' : '';
      speak(`${CUE[step.kind] || STEP_LABEL[step.kind]} ${secText(step.sec)}.${last}`);
      return;
    }
    const key = `${idx}`;
    if (step.sec >= 300 && left <= step.sec / 2 && !said.current[`${key}h`]) {
      said.current[`${key}h`] = true;
      speak(`Halfway. ${secText(Math.round(left / 60) * 60)} to go. You've got this.`);
    }
    if (step.sec >= 45 && left <= 10 && !said.current[`${key}t`]) {
      said.current[`${key}t`] = true;
      const nxt = steps[idx + 1];
      speak(nxt ? `10 seconds, then ${STEP_LABEL[nxt.kind].split(':')[0].toLowerCase()}.` : '10 seconds left. Finish strong!');
    }
  }, [idx, left, phase]); // eslint-disable-line react-hooks/exhaustive-deps

  const begin = () => {
    unlockAudio();
    speak("Let's go.");
    clock.current = { start: Date.now(), paused: 0, pausedAt: 0 };
    setNow(Date.now());
    lockScreenOn();
    keep('going');
    setPhase('going');
  };
  const pause = () => {
    clock.current.pausedAt = Date.now();
    keep('paused');
    setPhase('paused');
    speak('Paused.');
    release();
  };
  const resume = () => {
    clock.current.paused += Date.now() - clock.current.pausedAt;
    clock.current.pausedAt = 0;
    keep('going');
    setNow(Date.now());
    speak('Back at it.');
    lockScreenOn();
    setPhase('going');
  };
  const endEarly = async () => {
    if (elapsed < 60) return close();
    if (phase === 'going') pause();
    if (await confirmAsk({ title: 'Finish now?', message: 'You can still save what you did.', confirm: 'Finish' })) {
      // Stopped early: the plan's distance isn't what you ran, so ask for it.
      setForm((x) => ({ ...x, miles: null }));
      keep('finish', null);
      setPhase('finish');
    }
  };
  const leave = async () => {
    if (phase === 'ready') return close();
    if (phase === 'going') return endEarly();
    if (await confirmAsk({ title: 'Leave without saving?', message: `Your ${fmtDuration(elapsed / 60)} run won’t be saved.`, confirm: 'Don’t save', danger: true })) close();
  };
  const close = () => {
    saveLive('run', null);
    try {
      window.speechSynthesis?.cancel();
    } catch {
      /* ignore */
    }
    release();
    onClose();
  };
  const save = () => {
    const minutes = Math.round((elapsed / 60) * 10) / 10;
    const startedAt = new Date(clock.current.start).toISOString();
    const w = makeRunWorkout(state, { exId: form.exId, minutes, miles: form.miles, effort: form.effort, startedAt, endedAt: new Date(clock.current.pausedAt || Date.now()).toISOString(), title: session.title, planSession: session.id, shoeId: form.shoeId });
    updateMasterState((d) => {
      d.workouts.push(w);
      const p = d.fitness?.runPlan;
      if (p) p.done = { ...(p.done || {}), [session.id]: w.id };
    });
    const recs = newRunRecords({ ...state, workouts: [...state.workouts, w] }).filter((r) => r.workoutId === w.id);
    toast(recs.length ? `🏅 New record: ${recs.map((r) => r.label.toLowerCase()).join(', ')}!` : 'Run saved. One step closer to the goal 💪');
    close();
  };

  if (!session) return null;
  const pct = total ? Math.min(1, elapsed / total) : 0;
  return (
    <Sheet open={!!session} onClose={leave} title={session.title}>
      {phase !== 'finish' ? (
        <div className="text-center" data-no-sheet-drag>
          <div className="mx-auto my-2 flex justify-center">
            <Ring value={step ? 1 - left / step.sec : 1} size={220} stroke={16} color={step ? STEP_COLOR[step.kind] : '#30D158'} label="Current step">
              <div>
                <p className="text-sub font-semibold" style={{ color: step ? STEP_COLOR[step.kind] : undefined }}>
                  {phase === 'ready' ? 'Ready?' : step ? STEP_LABEL[step.kind] : 'Done'}
                </p>
                <p className="font-round text-[52px] font-bold leading-none tabular-nums">{fmtDuration((phase === 'ready' ? steps[0]?.sec || 0 : left) / 60)}</p>
                <p className="mt-1 text-cap text-label2">
                  Step {Math.min(idx + 1, steps.length)} of {steps.length}
                </p>
              </div>
            </Ring>
          </div>
          <div className="mt-2 flex h-2.5 overflow-hidden rounded-full bg-white/10">
            {steps.map((s, i) => (
              <span key={i} style={{ flex: s.sec, background: STEP_COLOR[s.kind], opacity: i < idx ? 0.35 : i === idx ? 1 : 0.6 }} className="border-r border-black/50 last:border-0" />
            ))}
          </div>
          <div className="mt-1 flex justify-between font-round text-cap tabular-nums text-label2">
            <span>{fmtDuration(elapsed / 60)} done</span>
            <span>{fmtDuration(Math.max(0, total - elapsed) / 60)} left</span>
          </div>
          <div className="mt-1 h-1 overflow-hidden rounded-full bg-white/10">
            <div className="h-full bg-white/60" style={{ width: `${pct * 100}%` }} />
          </div>
          {steps[idx + 1] && phase !== 'ready' && (
            <p className="mt-3 text-foot text-label2">
              Next: {STEP_LABEL[steps[idx + 1].kind]} for {secText(steps[idx + 1].sec)}
            </p>
          )}
          <div className="mt-5 flex gap-2">
            {phase === 'ready' && (
              <Button variant="primary" full icon={Play} onClick={begin}>
                Start
              </Button>
            )}
            {phase === 'going' && (
              <Button full icon={Pause} onClick={pause}>
                Pause
              </Button>
            )}
            {phase === 'paused' && (
              <Button variant="primary" full icon={Play} onClick={resume}>
                Resume
              </Button>
            )}
            {phase !== 'ready' && (
              <Button full icon={Square} onClick={endEarly}>
                Finish
              </Button>
            )}
          </div>
          <p className="mt-3 flex items-center justify-center gap-1.5 text-cap text-label3">
            <Volume2 size={13} aria-hidden /> Turn your volume up. Keep APEX open: iPhone pauses web apps when the screen locks, and the timer catches up when you come back.
          </p>
        </div>
      ) : (
        <div>
          <p className="text-center text-headline">🎉 Run done: {fmtDuration(elapsed / 60)}</p>
          <Segmented label="Where" value={form.exId} onChange={(v) => setForm((x) => ({ ...x, exId: v }))} options={[{ value: 'outdoor-run', label: 'Outdoor' }, { value: 'treadmill-run', label: 'Treadmill' }]} />
          <Field label={elapsed < total * 0.98 ? 'How far did you get? (optional)' : 'Distance (optional)'} className="mt-3">
            <NumInput value={form.miles} onChange={(v) => setForm((x) => ({ ...x, miles: v }))} suffix="mi" placeholder="From your watch or treadmill" />
          </Field>
          <ShoeSelect value={form.shoeId} onChange={(v) => setForm((x) => ({ ...x, shoeId: v }))} />
          <p className="mb-2 mt-4 text-foot font-medium text-label2">How hard was it?</p>
          <EffortPicker value={form.effort} onChange={(v) => setForm((x) => ({ ...x, effort: v }))} />
          <Button variant="primary" full className="mt-4" onClick={save}>
            Save run
          </Button>
        </div>
      )}
    </Sheet>
  );
}

// ---------- measurements and progress photos ----------

export function MeasureCard() {
  const { state, updateMasterState } = useStore();
  const f = fitnessData(state);
  const list = [...f.measurements].sort((a, b) => (a.date < b.date ? -1 : 1));
  const [metric, setMetric] = useState('waist');
  const [adding, setAdding] = useState(false);
  const latest = {};
  const first = {};
  for (const m of list) for (const k of MEASURES.map((x) => x.key)) if (m[k] != null) (latest[k] = m[k]), first[k] ?? (first[k] = m[k]);
  const tracked = MEASURES.filter((m) => latest[m.key] != null);
  const cur = tracked.find((m) => m.key === metric) || tracked[0];
  const data = cur ? list.filter((m) => m[cur.key] != null).map((m) => ({ y: m[cur.key], label: fmtDay(m.date, { short: true }) })) : [];
  const lastDate = list.length ? list[list.length - 1].date : null;
  return (
    <>
      <Card>
        <CardHeader icon={Ruler} tone="text-signal" title="Measurements" sub={lastDate ? `Last measured ${relDay(lastDate).toLowerCase()}` : 'The scale doesn’t show muscle. A tape does.'} action={<IconBtn icon={Plus} label="Add measurements" onClick={() => setAdding(true)} />} />
        {!tracked.length ? (
          <Empty icon={Ruler} title="No measurements yet" text="Waist, chest, arms and more. Measure every 2 to 4 weeks, first thing in the morning." action={<Button variant="primary" icon={Plus} onClick={() => setAdding(true)}>Measure now</Button>} />
        ) : (
          <>
            <ul className="grid grid-cols-3 gap-2">
              {tracked.map((m) => {
                const d = Math.round((latest[m.key] - first[m.key]) * 10) / 10;
                const good = d === 0 ? null : m.down ? d < 0 : d > 0;
                return (
                  <li key={m.key}>
                    <button type="button" onClick={() => setMetric(m.key)} aria-pressed={cur?.key === m.key} className={cx('w-full rounded-2xl px-2.5 py-2 text-left', cur?.key === m.key ? 'bg-signal/20 ring-1 ring-signal/60' : 'bg-pill')}>
                      <p className="text-cap text-label2">{m.label}</p>
                      <p className="font-round text-sub font-bold tabular-nums">
                        {latest[m.key]}
                        <span className="text-cap font-normal text-label2">{m.unit === '%' ? '%' : '"'}</span>
                      </p>
                      <p className={cx('font-round text-cap tabular-nums', good == null ? 'text-label3' : good ? 'text-vital' : 'text-label2')}>{d === 0 ? '—' : `${d > 0 ? '+' : ''}${d}`}</p>
                    </button>
                  </li>
                );
              })}
            </ul>
            {cur && data.length > 1 && (
              <div className="mt-3">
                <LineChart data={data} color="#0A84FF" label={`${cur.label} trend`} yFmt={(v) => fmt(v, 1)} />
              </div>
            )}
            <p className="mt-1 px-1 text-cap text-label3">Green means moving the right way for that spot since your first measurement.</p>
          </>
        )}
      </Card>
      <PhotosCard />
      <MeasureSheet open={adding} onClose={() => setAdding(false)} last={list[list.length - 1]} onSave={(entry) => updateMasterState((d) => void ensureFitness(d).measurements.push(entry))} />
    </>
  );
}

function MeasureSheet({ open, onClose, last, onSave }) {
  const [form, setForm] = useState({});
  useEffect(() => {
    if (open) setForm({ date: todayKey() });
  }, [open]);
  const any = MEASURES.some((m) => form[m.key] != null);
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Measurements"
      footer={
        <Button variant="primary" full disabled={!any} onClick={() => { onSave({ id: uid(), ...form }); toast('Saved. Compare again in a few weeks.'); onClose(); }}>
          Save
        </Button>
      }
    >
      <p className="mb-3 text-foot text-label2">Fill in any you like. Measure at the same spot each time, tape snug but not tight.</p>
      <div className="grid grid-cols-2 gap-2">
        {MEASURES.map((m) => (
          <Field key={m.key} label={m.label}>
            <NumInput value={form[m.key] ?? null} onChange={(v) => setForm((x) => ({ ...x, [m.key]: v }))} suffix={m.unit} placeholder={last?.[m.key] != null ? String(last[m.key]) : ''} />
          </Field>
        ))}
      </div>
      <Field label="Day" className="mt-3">
        <DateInput value={form.date} onChange={(v) => setForm((x) => ({ ...x, date: v || todayKey() }))} max={todayKey()} />
      </Field>
    </Sheet>
  );
}

function usePhoto(id) {
  const [src, setSrc] = useState(null);
  useEffect(() => {
    let alive = true;
    setSrc(null);
    if (id)
      idbGetKey(`photo:${id}`)
        .then((v) => alive && setSrc(v || ''))
        .catch(() => alive && setSrc(''));
    return () => {
      alive = false;
    };
  }, [id]);
  return src;
}

function Thumb({ photo, onClick, selected }) {
  const src = usePhoto(photo.id);
  return (
    <button type="button" onClick={onClick} className={cx('relative aspect-[3/4] overflow-hidden rounded-xl bg-pill', selected && 'ring-2 ring-signal')} aria-label={`${photo.pose} photo, ${fmtDay(photo.date)}`}>
      {src ? <img src={src} alt="" className="h-full w-full object-cover" /> : <span className="grid h-full place-items-center text-cap text-label3">{src === '' ? 'Missing' : '…'}</span>}
      <span className="absolute inset-x-0 bottom-0 bg-black/55 px-1 py-0.5 text-[10px] tabular-nums">{fmtDay(photo.date, { short: true })}</span>
    </button>
  );
}

const POSES = [
  { value: 'front', label: 'Front' },
  { value: 'side', label: 'Side' },
  { value: 'back', label: 'Back' },
];

function PhotosCard() {
  const { state, updateMasterState } = useStore();
  const photos = [...fitnessData(state).photos].sort((a, b) => (a.date < b.date ? -1 : 1));
  const [pose, setPose] = useState('front');
  const [busy, setBusy] = useState(false);
  const [compare, setCompare] = useState(false);
  const [view, setView] = useState(null);
  const input = useRef(null);
  const ofPose = photos.filter((p) => p.pose === pose);
  const add = async (file) => {
    if (!file) return;
    setBusy(true);
    try {
      const { dataUrl } = await compressImage(file, 900, 0.8, 1400);
      const id = uid();
      await idbSetKey(`photo:${id}`, dataUrl);
      updateMasterState((d) => void ensureFitness(d).photos.push({ id, date: todayKey(), pose, at: new Date().toISOString() }));
      toast(ofPose.length ? 'Photo saved. Tap Compare to see the change.' : 'First photo saved. Future you will thank you.');
    } catch {
      toast('That photo couldn’t be saved. Try again, or free up space on the phone.');
    } finally {
      setBusy(false);
      if (input.current) input.current.value = '';
    }
  };
  const remove = async (p) => {
    if (!(await confirmAsk({ title: 'Delete this photo?', message: 'It’s removed from this phone for good.', confirm: 'Delete photo', danger: true }))) return;
    updateMasterState((d) => void (ensureFitness(d).photos = d.fitness.photos.filter((x) => x.id !== p.id)));
    idbDeleteKey(`photo:${p.id}`).catch(() => {});
    setView(null);
  };
  return (
    <Card>
      <CardHeader icon={Camera} tone="text-[#FF375F]" title="Progress photos" sub="Same pose, same light, every few weeks" action={ofPose.length >= 2 ? <IconBtn icon={Images} label="Compare photos" onClick={() => setCompare(true)} /> : null} />
      <Segmented label="Pose" value={pose} onChange={setPose} options={POSES} />
      <input ref={input} type="file" accept="image/*" className="hidden" onChange={(e) => add(e.target.files?.[0])} />
      <div className="mt-3 grid grid-cols-4 gap-1.5">
        {ofPose.slice(-7).map((p) => (
          <Thumb key={p.id} photo={p} onClick={() => setView(p)} />
        ))}
        <button type="button" disabled={busy} onClick={() => input.current?.click()} className="grid aspect-[3/4] place-items-center rounded-xl border border-dashed border-white/20 text-label2 active:scale-95">
          <span className="text-center text-cap">
            <Camera size={20} className="mx-auto mb-1" aria-hidden />
            {busy ? 'Saving…' : 'Add'}
          </span>
        </button>
      </div>
      {ofPose.length >= 2 && (
        <Button full icon={Images} className="mt-3" onClick={() => setCompare(true)}>
          Compare first and latest
        </Button>
      )}
      <p className="mt-2 px-1 text-cap text-label3">Photos stay only on this phone. They aren’t in backups, so save any you love to your camera roll too.</p>
      <PhotoCompare open={compare} onClose={() => setCompare(false)} photos={ofPose} />
      <Sheet open={!!view} onClose={() => setView(null)} title={view ? fmtDay(view.date) : ''}>
        {view && <BigPhoto photo={view} />}
        {view && (
          <Button full icon={Trash2} className="mt-3 text-flare" onClick={() => remove(view)}>
            Delete photo
          </Button>
        )}
      </Sheet>
    </Card>
  );
}

function BigPhoto({ photo }) {
  const src = usePhoto(photo.id);
  return src ? <img src={src} alt={`${photo.pose} progress photo`} className="w-full rounded-2xl" /> : <p className="py-10 text-center text-label2">{src === '' ? 'This photo isn’t on this phone.' : 'Loading…'}</p>;
}

function PhotoCompare({ open, onClose, photos }) {
  const [a, setA] = useState(null);
  const [b, setB] = useState(null);
  const [split, setSplit] = useState(50);
  useEffect(() => {
    if (open && photos.length >= 2) {
      setA(photos[0].id);
      setB(photos[photos.length - 1].id);
      setSplit(50);
    }
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const pa = photos.find((p) => p.id === a);
  const pb = photos.find((p) => p.id === b);
  const sa = usePhoto(a);
  const sb = usePhoto(b);
  const days = pa && pb ? Math.abs(Math.round((new Date(pb.date) - new Date(pa.date)) / 864e5)) : 0;
  return (
    <Sheet open={open} onClose={onClose} title="Before and after">
      {pa && pb && (
        <>
          <p className="mb-2 text-center text-foot text-label2">
            {days} days apart. Drag the slider to compare.
          </p>
          <div className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl bg-pill" data-no-sheet-drag>
            {sb && <img src={sb} alt="After" className="absolute inset-0 h-full w-full object-cover" />}
            {sa && <img src={sa} alt="Before" className="absolute inset-0 h-full w-full object-cover" style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }} />}
            <div className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow" style={{ left: `${split}%` }} />
            <span className="absolute left-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-cap">{fmtDay(pa.date, { short: true })}</span>
            <span className="absolute right-2 top-2 rounded-full bg-black/60 px-2 py-0.5 text-cap">{fmtDay(pb.date, { short: true })}</span>
          </div>
          <input type="range" min="0" max="100" value={split} onChange={(e) => setSplit(Number(e.target.value))} className="mt-3 w-full accent-[#0A84FF]" aria-label="Compare slider" data-no-sheet-drag />
          <p className="mb-1.5 mt-3 text-foot font-medium text-label2">Before</p>
          <div className="grid grid-cols-5 gap-1.5">
            {photos.map((p) => (
              <Thumb key={p.id} photo={p} selected={p.id === a} onClick={() => setA(p.id)} />
            ))}
          </div>
          <p className="mb-1.5 mt-3 text-foot font-medium text-label2">After</p>
          <div className="grid grid-cols-5 gap-1.5">
            {photos.map((p) => (
              <Thumb key={p.id} photo={p} selected={p.id === b} onClick={() => setB(p.id)} />
            ))}
          </div>
        </>
      )}
    </Sheet>
  );
}
