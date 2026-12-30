import React, { useEffect, useMemo, useState } from 'react';
import { Building2, ChevronDown, Activity, Sparkles, Play, RefreshCw, ArrowLeftRight, Trash2, Library, History, Trophy, Plus, Zap, Settings2, Share2, Footprints, BookmarkPlus } from 'lucide-react';
import { useStore } from '../../state/store.jsx';
import { useUI } from '../../state/ui.jsx';
import { Card, CardHeader, Button, IconBtn, Segmented, Toggle, Chip, Sheet, Empty, ProgressBar, Row, Field, NumInput, TextInput, confirmAsk, toast, cx } from '../../components/ui.jsx';
import { SwipeRow, withUndo } from '../../components/gestures.jsx';
import { useFloatingCount } from '../../components/Timers.jsx';
import { DragList } from '../../components/DragList.jsx';
import { BodyMap, recoveryColor, weekColor } from '../../components/BodyMap.jsx';
import { DETAIL } from '../../lib/muscles.js';
import { ActiveWorkout } from './ActiveWorkout.jsx';
import { FavoriteStarts, SavedWorkoutsCard, draftFrom, openSaveWorkout, startSaved } from './SavedWorkouts.jsx';
import { openCardioLog } from '../../components/EffortPrompt.jsx';
import { GymSheet, autoPickGym } from './GymSheet.jsx';
import { LibrarySheet, ExerciseSheet } from './Library.jsx';
import { MUSCLES, MUSCLE_GROUPS, getExercise, allExercises, isAvailable } from '../../data/exercises.js';
import { detectPRs, muscleRecovery, workoutScore, weeklyEffective, strengthScores, weeklySetsByGroup, finishedWorkouts, workoutVolume } from '../../state/derive.js';
import { GOALS, EXPERIENCE, SPLITS, DAY_LABEL, EQUIP_FILTERS, activeGym, generateWorkout, nextSplitDay, startWorkoutFromPlan, swapCandidates, buildItem, effectiveGym, moveExercise } from '../../lib/workout.js';
import { easeOn } from '../../lib/ease.js';
import { ProgramCard, SessionSheet, MovePicker, SoreRow, startSession } from './Programs.jsx';
import { SCHEDULE_STATUS, addPlanned, alsoOn, moveTraining, removePlanned, skipTraining, trainingDays } from '../../lib/schedule.js';
import { programStatus } from '../../lib/programs.js';
import { soreList } from '../../lib/soreness.js';
import { LIFT_RANKS, liftRanks } from '../../lib/ranks.js';
import { hush, speak } from '../../lib/voice.js';
import { LiftBadge } from '../../components/LiftBadge.jsx';
import { ToolPills } from '../../components/Mobility.jsx';
import { EaseBanner, EaseButton } from '../../components/Ease.jsx';
import { addDays, dateKey, dayWord, fmt, fmtDay, parseKey, relDay, todayKey, uid } from '../../lib/util.js';

export function WorkoutScreen() {
  const { state, updateMasterState } = useStore();
  const [gymOpen, setGymOpen] = useState(false);
  const gym = activeGym(state);
  const programOn = !!state.fitness?.program;

  useEffect(() => {
    autoPickGym(state, updateMasterState);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const gymButton = (
    <button type="button" onClick={() => setGymOpen(true)} className="flex min-h-[44px] w-full items-center gap-2 rounded-full bg-pill px-4 text-foot font-semibold active:scale-[0.98]">
      <Building2 size={15} className="shrink-0 text-signal" aria-hidden />
      <span className="truncate">{gym.name}</span>
      <ChevronDown size={15} className="ml-auto shrink-0 text-label2" aria-hidden />
    </button>
  );

  return (
    <div className="space-y-4">
      {!state.activeWorkout && gymButton}
      {state.activeWorkout ? (
        <ActiveWorkout />
      ) : (
        <>
          <EaseBanner />
          <FavoriteStarts />
          {programOn && <ProgramCard />}
          <BuilderCard />
          <SavedWorkoutsCard />
          {!programOn && <ProgramCard />}
          <ToolPills day={programStatus(state)?.next?.splitDay || nextSplitDay(state, state.settings.split)} />
          <EaseButton />
          <button type="button" onClick={openCardioLog} className="flex min-h-[44px] w-full items-center gap-2 rounded-full bg-pill px-4 text-foot font-semibold active:scale-[0.98]">
            <Footprints size={15} className="shrink-0 text-vital" aria-hidden />
            <span className="truncate">Log run or ride</span>
            <span className="ml-auto shrink-0 text-cap font-normal text-label2">Apple Watch or by hand</span>
          </button>
        </>
      )}
      {state.activeWorkout && gymButton}
      <LibraryCard />
      <GymSheet open={gymOpen} onClose={() => setGymOpen(false)} />
    </div>
  );
}

// ---------- recovery ----------

const REGION_ORDER = ['chest', 'frontDelts', 'sideDelts', 'rearDelts', 'traps', 'lats', 'upperBack', 'lowerBack', 'biceps', 'triceps', 'forearms', 'abs', 'obliques', 'glutes', 'abductors', 'adductors', 'quads', 'hamstrings', 'calves'];
const ago = (t) => {
  const d = relDay(dateKey(new Date(t)));
  return d === 'Today' || d === 'Yesterday' ? d.toLowerCase() : d;
};
const HEADLINE_ORDER = ['chest', 'lats', 'quads', 'glutes', 'hamstrings', 'upperBack', 'frontDelts', 'sideDelts', 'biceps', 'triceps', 'calves', 'abs', 'rearDelts', 'traps', 'lowerBack', 'obliques'];
const listNames = (ms) => (ms.length > 2 ? `${ms.slice(0, -1).join(', ')} and ${ms[ms.length - 1]}` : ms.join(' and '));

export function RecoveryCard() {
  const { state } = useStore();
  const rec = useMemo(() => muscleRecovery(state), [state]);
  const week = useMemo(() => weeklyEffective(state), [state]);
  const [view, setView] = useState('map');
  const [picked, setPicked] = useState(null);
  const fresh = HEADLINE_ORDER.filter((m) => rec[m].pct >= 90);
  const tired = REGION_ORDER.filter((m) => rec[m].pct < 60).sort((a, b) => rec[a].pct - rec[b].pct);
  const behind = REGION_ORDER.filter((m) => week[m].pct < 0.5 && rec[m].pct >= 75).sort((a, b) => week[a].pct - week[b].pct);
  const hitTarget = REGION_ORDER.filter((m) => week[m].pct >= 1);
  const label = (m) => DETAIL[m].label;

  let headline;
  if (view === 'week') headline = hitTarget.length ? `🎯 ${hitTarget.length} of 19 muscles hit their weekly target${behind.length ? `. ${listNames(behind.slice(0, 2).map(label))} want${behind.length === 1 ? 's' : ''} work next.` : '. Keep it rolling.'}` : behind.length ? `Fresh week. ${listNames(behind.slice(0, 3).map(label))} are first in line.` : 'Every muscle is on its way.';
  else if (!tired.length) headline = '🟢 Everything is recovered. Any workout you pick today is a green light.';
  else headline = `${fresh.length ? `💪 Ready to hit: ${listNames(fresh.slice(0, 3).map(label))}. ` : ''}Recovering: ${listNames(tired.slice(0, 2).map(label))}.`;

  const r = picked && rec[picked];
  const wk = picked && week[picked];
  return (
    <Card>
      <CardHeader icon={Activity} tone="text-vital" title="Muscle recovery" sub="19 muscles. Lifts, runs and rides all count." />
      <Segmented
        label="Recovery view"
        value={view}
        onChange={(v) => setView(v)}
        options={[
          { value: 'map', label: 'Recovery' },
          { value: 'week', label: 'This week' },
          { value: 'list', label: 'List' },
        ]}
      />
      <p className="mt-3 text-foot text-label2">{headline}</p>
      {view === 'list' ? (
        <ul className="mt-3 space-y-2">
          {REGION_ORDER.map((m) => (
            <li key={m} className="flex items-center gap-3">
              <span className="w-24 truncate text-foot">{label(m)}</span>
              <div className="flex-1">
                <ProgressBar value={rec[m].pct} max={100} color={recoveryColor(rec[m].pct)} label={`${label(m)} recovery`} />
              </div>
              <span className="w-10 text-right font-round text-foot tabular-nums">{rec[m].pct}%</span>
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-3">
          {view === 'map' ? (
            <BodyMap values={rec} onPick={(m) => setPicked((p) => (p === m ? null : m))} selected={picked} />
          ) : (
            <BodyMap values={Object.fromEntries(REGION_ORDER.map((m) => [m, { pct: week[m].pct }]))} color={weekColor} onPick={(m) => setPicked((p) => (p === m ? null : m))} selected={picked} label={(v) => `${Math.round(v * 100)}% of weekly target`} />
          )}
          <div className="mt-2 flex justify-center gap-3 text-cap text-label2">
            {(view === 'map'
              ? [['Tired', recoveryColor(15)], ['Recovering', recoveryColor(55)], ['Ready', recoveryColor(100)]]
              : [['Not yet', weekColor(0)], ['Building', weekColor(0.5)], ['Target hit', weekColor(1)], ['Bonus', weekColor(1.4)]]
            ).map(([t, c]) => (
              <span key={t} className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: c }} aria-hidden /> {t}
              </span>
            ))}
          </div>
          <div className="mt-3 min-h-[56px] rounded-2xl bg-pill px-3.5 py-2.5" aria-live="polite">
            {!picked ? (
              <p className="text-foot text-label2">Tap a muscle to see what hit it and when it&rsquo;s ready.</p>
            ) : view === 'map' ? (
              <>
                <p className="flex items-baseline justify-between text-sub font-semibold">
                  <span>{label(picked)}</span>
                  <span className="font-round tabular-nums" style={{ color: recoveryColor(r.pct) }}>
                    {r.pct}%
                  </span>
                </p>
                <p className="text-foot text-label2">{r.pct >= 90 ? 'Fully charged. Go train it.' : r.hoursLeft ? `Back to full in about ${r.hoursLeft < 24 ? `${r.hoursLeft} hours` : `${Math.round(r.hoursLeft / 24)} day${Math.round(r.hoursLeft / 24) > 1 ? 's' : ''}`}. ${r.pct >= 70 ? 'Light work is fine.' : 'Let it rebuild stronger.'}` : 'Ready.'}</p>
                {r.sources.length > 0 && (
                  <ul className="mt-1.5 space-y-0.5 text-cap text-label2">
                    {r.sources.map((s) => (
                      <li key={s.workoutId + s.exName}>
                        {s.cardio ? '🏃' : '🏋️'} {s.cardio ? s.exName : s.title}, {ago(s.at)}
                        {s.cardio ? (s.effort ? `, effort ${s.effort}/10` : ', effort not rated yet') : ''}: <span className="text-flare">−{Math.min(100, s.hit)}%</span>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            ) : (
              <>
                <p className="flex items-baseline justify-between text-sub font-semibold">
                  <span>{label(picked)}</span>
                  <span className="font-round tabular-nums">
                    {wk.sets} / {wk.target} sets
                  </span>
                </p>
                <p className="text-foot text-label2">{wk.sets >= wk.target ? `Target smashed${wk.sets >= wk.target * 1.3 ? ', bonus volume banked' : ''}. 🎯` : `${Math.ceil(wk.target - wk.sets)} more hard set${Math.ceil(wk.target - wk.sets) === 1 ? '' : 's'} this week to hit your target.`} Hard and all-out sets count extra.</p>
              </>
            )}
          </div>
        </div>
      )}
    </Card>
  );
}

// ---------- builder ----------

// The suggested workout, kept while APEX is open so your order and swaps are still
// there after a look at another screen. A new day, setting or workout rebuilds it.
const kept = { key: '', plan: null };

function BuilderCard() {
  const { state, updateMasterState } = useStore();
  const floating = useFloatingCount();
  const s = state.settings;
  const [filter, setFilter] = useState('gym');
  const [day, setDay] = useState(null);
  const [pickMuscles, setPickMuscles] = useState(false);
  const [muscles, setMuscles] = useState([]);
  const [cardio, setCardio] = useState(false);
  const [plan, showPlan] = useState(null);
  const setPlan = (p) => {
    kept.plan = p;
    showPlan(p);
  };
  const [swapFor, setSwapFor] = useState(null);
  const [adding, setAdding] = useState(false);
  const [more, setMore] = useState(false);
  const [detail, setDetail] = useState(null);
  const auto = nextSplitDay(state, s.split);
  const activeDay = day || auto;
  // "Not feeling 100%": same weights, 2 sets each, 4 exercises at most.
  const eased = !!easeOn(state);
  const sore = soreList(state).map((x) => `${x.m}${x.v}`).join();

  const set = (patch) =>
    updateMasterState((d) => {
      Object.assign(d.settings, patch);
    });

  const build = () => {
    const p = generateWorkout(state, { split: s.split, day: pickMuscles ? 'custom' : activeDay, goal: s.trainingGoal, minutes: s.sessionMinutes, express: s.expressMode, filter, muscles: pickMuscles ? muscles : null, easy: eased });
    if (pickMuscles) p.title = `Custom: ${muscles.map((m) => MUSCLES[m].label).join(', ')}`;
    if (cardio && !s.expressMode) {
      const g = effectiveGym(state, filter);
      const c = allExercises(state.customExercises).find((e) => e.mode === 'cardio' && e.equip.length && isAvailable(e, g)) || allExercises([]).find((e) => e.id === 'walk');
      if (c) p.items.push({ ...buildItem(state, c, { goal: s.trainingGoal, gym: g }), sets: [{ id: uid(), type: 'working', minutes: 12, done: false }] });
    }
    setPlan(p);
  };

  // Rebuild automatically whenever the inputs change.
  useEffect(() => {
    const key = JSON.stringify([todayKey(), s.split, s.trainingGoal, s.sessionMinutes, s.expressMode, s.experience, s.warmups, activeGym(state), filter, activeDay, pickMuscles, muscles, cardio, eased, sore, state.workouts.length, state.exPrefs]);
    const same = kept.key === key && kept.plan;
    kept.key = key;
    if (same) showPlan(kept.plan);
    else if (!pickMuscles || muscles.length) build();
    else setPlan(null);
  }, [s.split, s.trainingGoal, s.sessionMinutes, s.expressMode, s.experience, s.warmups, state.activeGymId, filter, activeDay, pickMuscles, muscles.join(), cardio, eased, sore]); // eslint-disable-line react-hooks/exhaustive-deps

  const start = () => {
    if (!plan?.items.length) return;
    updateMasterState((d) => {
      d.activeWorkout = startWorkoutFromPlan(d, plan);
    });
    window.scrollTo({ top: 0 });
  };
  const startEmpty = () =>
    updateMasterState((d) => {
      d.activeWorkout = startWorkoutFromPlan(d, { title: 'Workout', items: [], gymId: d.activeGymId, splitDay: 'custom', goal: d.settings.trainingGoal });
    });

  const days = SPLITS[s.split]?.days;
  const gym = effectiveGym(state, filter);
  const splitName = s.split === 'ppl' ? 'Push, pull, legs' : s.split === 'ul' ? 'Upper, lower' : s.split === 'full' ? 'Full body' : SPLITS[s.split]?.label;
  // What the workout is built from, as small chips. Tapping one opens every setting.
  const adjust = [`${s.sessionMinutes} min`, pickMuscles ? 'My muscles' : splitName, EQUIP_FILTERS[filter]?.label, s.expressMode && 'Express', cardio && !s.expressMode && 'Cardio finisher'].filter(Boolean);
  const est = plan ? plan.items.reduce((a, it) => a + it.sets.length, 0) : 0;

  return (
    <Card>
      <CardHeader icon={Sparkles} tone="text-signal" title={state.fitness?.program ? 'Or build your own' : "Today's workout"} sub={plan ? `${plan.title}, ${plan.items.length} exercises, ${est} sets` : 'Pick target muscles to build it'} action={<IconBtn icon={Settings2} label="Workout settings" onClick={() => setMore(true)} />} />
      <div className="space-y-2">
        {days && days.length > 1 && !pickMuscles && (
          <div className="flex gap-1.5">
            {days.map((d) => (
              <Chip key={d} active={activeDay === d} onClick={() => setDay(d)} className="flex-1">
                {DAY_LABEL[d]}
                {d === auto ? ' (next)' : ''}
              </Chip>
            ))}
          </div>
        )}
        <div className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4">
          {adjust.map((t) => (
            <button key={t} type="button" onClick={() => setMore(true)} aria-label={`${t}. Change workout settings`} className="flex min-h-[44px] shrink-0 items-center gap-1 rounded-full border border-white/10 bg-pill px-3.5 text-foot font-semibold text-label2 active:scale-[0.97]">
              {t} <ChevronDown size={13} aria-hidden />
            </button>
          ))}
        </div>
        <SoreRow />
      </div>

      {plan && (
        <div className="mt-3">
          {plan.items.length ? (
            <DragList
              items={plan.items}
              keyOf={(it) => it.uid}
              label="Exercises in this workout"
              onMove={(from, to) => setPlan({ ...plan, items: moveExercise(plan.items.map((x) => ({ ...x })), from, to) })}
            >
              {(it, i, grip) => {
                const ex = getExercise(it.exId, state.customExercises);
                const work = it.sets.filter((x) => x.type !== 'warmup');
                const warm = it.sets.length - work.length;
                const t = work[0] || {};
                return (
                  <div className="flex items-center rounded-2xl bg-pill">
                    {grip(ex.name)}
                    <button type="button" onClick={() => setDetail(ex)} className="min-h-[56px] min-w-0 flex-1 py-2 text-left">
                      <span className="block truncate text-sub font-semibold">{ex.name}</span>
                      <span className="block truncate font-round text-cap tabular-nums text-label2">
                        {ex.mode === 'cardio' ? `${t.minutes || 12} min` : `${work.length} × ${t.reps ?? t.seconds ?? ''}${t.seconds ? 's' : ''}${t.weight ? ` @ ${t.weight} lb` : ''}`}
                        {warm ? `  +${warm} warm-up` : ''}
                      </span>
                    </button>
                    <IconBtn icon={ArrowLeftRight} label={`Swap ${ex.name}`} filled={false} size={16} onClick={() => setSwapFor(it)} />
                    <IconBtn icon={Trash2} label={`Remove ${ex.name}`} filled={false} size={16} tone="text-label3" onClick={() => setPlan({ ...plan, items: plan.items.filter((x) => x.uid !== it.uid) })} />
                  </div>
                );
              }}
            </DragList>
          ) : (
            <Empty icon={Building2} title="Nothing fits this gym" text="Add equipment to this gym or switch the equipment filter." />
          )}
          <div className="sticky z-10 -mx-2 mt-3 grid grid-cols-[auto_auto_auto_1fr] gap-2 rounded-full bg-[rgba(24,24,30,0.94)] p-2" style={{ bottom: `calc(env(safe-area-inset-bottom) + ${96 + floating * 68}px)` }}>
            <IconBtn icon={RefreshCw} label="Build a different workout" onClick={build} />
            <IconBtn icon={Plus} label="Add an exercise" onClick={() => setAdding(true)} />
            <IconBtn icon={BookmarkPlus} label="Save this workout to My workouts" onClick={() => openSaveWorkout(draftFrom(plan.title, plan.items))} disabled={!plan.items.length} />
            <Button variant="primary" size="lg" icon={Play} onClick={start} disabled={!plan.items.length} className="whitespace-nowrap !px-3">
              Start workout
            </Button>
          </div>
        </div>
      )}
      <button type="button" onClick={startEmpty} className="mt-2 min-h-[44px] w-full text-foot font-semibold text-signal">
        Or start an empty workout
      </button>

      <Sheet open={!!swapFor} onClose={() => setSwapFor(null)} title="Swap exercise">
        {swapFor && (
          <ul className="space-y-1.5">
            {swapCandidates(state, swapFor.exId, gym, 10).map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  className="flex min-h-[56px] w-full flex-col justify-center rounded-2xl bg-pill px-3.5 text-left active:scale-[0.98]"
                  onClick={() => {
                    const fresh = buildItem(state, c, { goal: s.trainingGoal, gym, warmup: swapFor.sets.some((x) => x.type === 'warmup') });
                    setPlan({ ...plan, items: plan.items.map((x) => (x.uid === swapFor.uid ? fresh : x)) });
                    setSwapFor(null);
                  }}
                >
                  <span className="text-sub font-semibold">{c.name}</span>
                  <span className="text-cap text-label2">{c.primary.map((m) => MUSCLES[m]?.label).join(', ')}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </Sheet>
      <LibrarySheet
        open={adding}
        onClose={() => setAdding(false)}
        title="Add to workout"
        onPick={(ex) => {
          setPlan({ ...plan, items: [...plan.items, buildItem(state, ex, { goal: s.trainingGoal, gym })] });
          setAdding(false);
        }}
      />
      <ExerciseSheet ex={detail} onClose={() => setDetail(null)} />
      <Sheet open={more} onClose={() => setMore(false)} title="Workout settings" footer={<Button variant="primary" full onClick={() => setMore(false)}>Done</Button>}>
        <div className="space-y-4">
          <div className="space-y-3">
            <Segmented
              label="Split"
              size="sm"
              value={s.split}
              onChange={(v) => {
                setDay(null);
                setPickMuscles(false);
                set({ split: v });
              }}
              options={Object.entries(SPLITS).map(([k, v]) => ({ value: k, label: k === 'ppl' ? 'PPL' : k === 'ul' ? 'Up/Low' : k === 'full' ? 'Full' : v.label }))}
            />
            <Segmented label="Equipment" size="sm" value={filter} onChange={setFilter} options={Object.entries(EQUIP_FILTERS).map(([k, v]) => ({ value: k, label: k === 'dumbbells' ? 'Dumbbells' : v.label }))} />
            <div className="rounded-2xl bg-pill px-4 py-3">
              <div className="flex items-baseline justify-between">
                <label htmlFor="duration" className="text-foot text-label2">
                  Session length
                </label>
                <span className="font-round text-sub font-bold tabular-nums">{s.sessionMinutes} min</span>
              </div>
              <input id="duration" type="range" min={20} max={90} step={5} value={s.sessionMinutes} onChange={(e) => set({ sessionMinutes: Number(e.target.value) })} className="mt-1 h-11 w-full accent-[#0A84FF]" />
            </div>
            <div className="flex items-center justify-between rounded-2xl bg-pill pl-4">
              <div className="py-2 pr-2">
                <p className="flex items-center gap-1.5 text-body">
                  <Zap size={16} className="text-ember" aria-hidden /> Low-energy express mode
                </p>
                <p className="text-cap text-label2">Just the top 3 compound lifts</p>
              </div>
              <Toggle checked={s.expressMode} onChange={(v) => set({ expressMode: v })} label="Express mode" />
            </div>
            <div className="flex items-center justify-between rounded-2xl bg-pill pl-4">
              <span className="text-body">Choose muscles myself</span>
              <Toggle checked={pickMuscles} onChange={setPickMuscles} label="Choose muscles myself" />
            </div>
            {pickMuscles && (
              <div className="flex flex-wrap gap-1.5">
                {Object.keys(MUSCLES).map((m) => (
                  <Chip key={m} active={muscles.includes(m)} onClick={() => setMuscles((xs) => (xs.includes(m) ? xs.filter((x) => x !== m) : [...xs, m]))}>
                    {MUSCLES[m].label}
                  </Chip>
                ))}
              </div>
            )}
            {!s.expressMode && (
              <div className="flex items-center justify-between rounded-2xl bg-pill pl-4">
                <span className="text-body">Add a cardio finisher</span>
                <Toggle checked={cardio} onChange={setCardio} label="Add a cardio finisher" />
              </div>
            )}
          </div>
          <div>
            <p className="mb-1.5 text-foot font-semibold text-label2">Goal</p>
            <Segmented label="Training goal" size="sm" value={s.trainingGoal} onChange={(v) => set({ trainingGoal: v })} options={Object.entries(GOALS).map(([k, v]) => ({ value: k, label: v.label.split(' ')[0] }))} />
            <p className="mt-1.5 text-cap text-label2">
              {GOALS[s.trainingGoal].sets} sets of {GOALS[s.trainingGoal].reps.join('–')} reps on big lifts, rest {GOALS[s.trainingGoal].rest >= 120 ? `${GOALS[s.trainingGoal].rest / 60} min` : `${GOALS[s.trainingGoal].rest}s`}.
            </p>
          </div>
          <div>
            <p className="mb-1.5 text-foot font-semibold text-label2">Experience</p>
            <Segmented label="Experience" size="sm" value={s.experience} onChange={(v) => set({ experience: v })} options={Object.entries(EXPERIENCE).map(([k, v]) => ({ value: k, label: v.label }))} />
          </div>
          <div className="flex items-center justify-between rounded-2xl bg-pill pl-4">
            <div className="py-2">
              <p className="text-body">Warm-up sets</p>
              <p className="text-cap text-label2">Ramp-up sets before your first two big lifts</p>
            </div>
            <Toggle checked={s.warmups} onChange={(v) => set({ warmups: v })} label="Warm-up sets" />
          </div>
          <div className="flex items-center justify-between rounded-2xl bg-pill pl-4">
            <div className="py-2">
              <p className="text-body">Ask how each set felt</p>
              <p className="text-cap text-label2">Easy, Good, Hard or All out. Sharpens your next targets, recovery and workout score</p>
            </div>
            <Toggle checked={s.askSetFeel !== false} onChange={(v) => set({ askSetFeel: v })} label="Ask how each set felt" />
          </div>
          <VoiceToggle />
        </div>
      </Sheet>
    </Card>
  );
}

// The lifting voice coach, off until you want it.
export function VoiceToggle() {
  const { state, updateMasterState } = useStore();
  const on = !!state.settings.liftVoice;
  return (
    <div className="flex items-center justify-between rounded-2xl bg-pill pl-4">
      <div className="py-2 pr-2">
        <p className="text-body">Voice coach</p>
        <p className="text-cap text-label2">Says when rest is over and what’s next</p>
      </div>
      <Toggle
        checked={on}
        label="Voice coach"
        onChange={(v) => {
          updateMasterState((d) => {
            d.settings.liftVoice = v;
          });
          if (v) speak('Voice coach on. I’ll call out your rests.');
          else hush();
        }}
      />
    </div>
  );
}

// ---------- progress ----------

export function ProgressCard() {
  const { state } = useStore();
  const str = useMemo(() => strengthScores(state), [state]);
  const weekly = useMemo(() => weeklySetsByGroup(state), [state]);
  const prs = useMemo(
    () =>
      finishedWorkouts(state)
        .sort((a, b) => (a.endedAt < b.endedAt ? 1 : -1))
        .flatMap((w) => w.exercises.flatMap((it) => [...new Set(it.sets.flatMap((s) => s.prs || []))].map((p) => ({ date: w.date, ex: getExercise(it.exId, state.customExercises)?.name, p }))))
        .slice(0, 6),
    [state],
  );
  if (!finishedWorkouts(state).length)
    return (
      <Card>
        <Empty icon={Trophy} title="No progress yet" text="Finish your first workout to see strength scores, weekly sets and records." />
      </Card>
    );
  const maxSets = Math.max(10, ...Object.values(weekly));
  return (
    <Card>
      <CardHeader icon={Trophy} tone="text-ember" title="Progress" sub="Workout score, strength, weekly volume and records" />
      <ScoreTrend />
      <div className="flex items-center gap-4 rounded-[20px] bg-pill p-3">
        <div className="text-center">
          <p className="font-round text-[40px] font-bold leading-none tabular-nums text-ember">{str.overall ?? '–'}</p>
          <p className="mt-1 text-cap text-label2">Strength score</p>
        </div>
        <ul className="flex-1 space-y-1">
          {Object.entries(str.scores).map(([g, v]) => (
            <li key={g} className="flex items-center gap-2 text-cap">
              <span className="w-20 text-label2">{g}</span>
              <div className="flex-1">
                <ProgressBar value={v} max={100} color="#FF9F0A" height={5} label={`${g} strength`} />
              </div>
              <span className="w-6 text-right font-round tabular-nums">{v}</span>
            </li>
          ))}
        </ul>
      </div>
      <LiftRanks />
      <p className="mb-2 mt-4 px-1 text-foot font-semibold text-label2">Hard sets in the last 7 days</p>
      <ul className="space-y-1.5">
        {MUSCLE_GROUPS.map((g) => (
          <li key={g} className="flex items-center gap-3">
            <span className="w-24 text-foot">{g}</span>
            <div className="flex-1">
              <ProgressBar value={weekly[g] || 0} max={maxSets} color={(weekly[g] || 0) >= 10 ? '#30D158' : '#0A84FF'} height={6} label={`${g} weekly sets`} />
            </div>
            <span className="w-8 text-right font-round text-foot tabular-nums">{weekly[g] || 0}</span>
          </li>
        ))}
      </ul>
      <p className="mt-1.5 px-1 text-cap text-label3">10 to 20 hard sets per muscle a week is a solid range for growth.</p>
      {prs.length > 0 && (
        <>
          <p className="mb-2 mt-4 px-1 text-foot font-semibold text-label2">Recent records</p>
          <ul className="space-y-1.5">
            {prs.map((x, i) => (
              <li key={i} className="flex items-center justify-between rounded-2xl bg-pill px-3 py-2 text-foot">
                <span className="min-w-0 truncate">
                  <span className="font-semibold">{x.ex}</span> <span className="text-label2">{x.p.toLowerCase()}</span>
                </span>
                <span className="shrink-0 text-cap text-label3">{relDay(x.date)}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </Card>
  );
}

// Each lift's own rank, from Iron to Apex, and what the next one takes.
function LiftRanks() {
  const { state } = useStore();
  const [all, setAll] = useState(false);
  const [open, setOpen] = useState(null);
  const list = useMemo(() => liftRanks(state), [state]);
  if (!list.length) return null;
  const shown = all ? list : list.slice(0, 5);
  return (
    <>
      <p className="mb-2 mt-4 px-1 text-foot font-semibold text-label2">Lift ranks</p>
      <ul className="space-y-1.5">
        {shown.map((r) => (
          <li key={r.exId}>
            <button type="button" onClick={() => setOpen(r)} className="flex w-full items-center gap-3 rounded-2xl bg-pill px-3 py-2.5 text-left active:scale-[0.98]">
              <LiftBadge rank={r.rank.name} size={42} />
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-2">
                  <span className="truncate text-sub font-semibold">{r.name}</span>
                  <span className="shrink-0 text-foot font-semibold" style={{ color: r.rank.color }}>{r.rank.name}</span>
                </span>
                <span className="mt-1.5 block">
                  <ProgressBar value={r.pct} max={1} color={(r.next || r.rank).color} height={5} label={`${r.name}, progress to ${r.next?.name || 'the top'}`} />
                </span>
                <span className="mt-1 block truncate font-round text-cap tabular-nums text-label2">{r.next ? `${r.next.name} at ${goalText(r)}` : 'Top rank. Nothing left to prove.'}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {list.length > 5 && (
        <button type="button" onClick={() => setAll(!all)} className="mt-1 min-h-[44px] w-full text-foot font-semibold text-signal">
          {all ? 'Show fewer' : `Show all ${list.length} lifts`}
        </button>
      )}
      <Sheet open={!!open} onClose={() => setOpen(null)} title={open?.name || ''}>
        {open && (
          <div>
            <div className="flex items-center gap-4 rounded-[20px] bg-pill p-4">
              <LiftBadge rank={open.rank.name} size={72} />
              <div className="min-w-0">
                <p className="text-[24px] font-bold leading-7" style={{ color: open.rank.color }}>{open.rank.name}</p>
                <p className="mt-1 text-foot text-label2">
                  Best: {open.best.weight ? `${open.best.weight} lb × ${open.best.reps}` : `${open.best.reps} reps`}, {fmtDay(open.best.date, { short: true })}
                </p>
                {open.next && <p className="text-foot">Next: {goalText(open)} for {open.next.name}</p>}
              </div>
            </div>
            <ol className="mt-3 grid grid-cols-7 gap-1">
              {LIFT_RANKS.map((x, i) => (
                <li key={x.name} className={cx('flex flex-col items-center gap-1', i > open.index && 'opacity-35')}>
                  <LiftBadge rank={x.name} size={34} />
                  <span className="text-[10px] text-label2">{x.name}</span>
                </li>
              ))}
            </ol>
            <p className="mt-4 text-foot text-label2">Your rank comes from your best set ever, compared with what you weighed that day. It never goes down. The steps are APEX’s own yardstick, not a competition standard.</p>
          </div>
        )}
      </Sheet>
    </>
  );
}
const goalText = (r) => (r.goal?.weight ? `${r.goal.weight} lb × ${r.goal.reps}` : `${r.goal?.reps} reps`);

// Last workouts' scores, newest on the right, with what made up the latest one.
function ScoreTrend() {
  const { state } = useStore();
  const recent = useMemo(
    () =>
      finishedWorkouts(state)
        .sort((a, b) => (a.endedAt < b.endedAt ? -1 : 1))
        .slice(-8)
        .map((w) => ({ w, sc: workoutScore(state, w) })),
    [state],
  );
  if (!recent.length) return null;
  const last = recent[recent.length - 1];
  const prevAvg = recent.length > 1 ? Math.round(recent.slice(0, -1).reduce((a, x) => a + x.sc.score, 0) / (recent.length - 1)) : null;
  const best = Math.max(...recent.map((x) => x.sc.score));
  return (
    <div className="mb-4 rounded-[20px] bg-pill p-3">
      <div className="flex items-end gap-3">
        <div>
          <p className="font-round text-[40px] font-bold leading-none tabular-nums text-vital">{last.sc.score}</p>
          <p className="mt-1 text-cap text-label2">Last workout score</p>
        </div>
        <div className="flex h-12 flex-1 items-end gap-1" aria-label="Recent workout scores">
          {recent.map((x, i) => (
            <div key={x.w.id} className={cx('flex-1 rounded-t-md', i === recent.length - 1 ? 'bg-vital' : 'bg-white/20')} style={{ height: `${Math.max(8, x.sc.score)}%` }} title={`${x.w.title}: ${x.sc.score}`} />
          ))}
        </div>
      </div>
      <p className="mt-2 text-foot font-semibold">
        {last.sc.label}
        {last.sc.score === best && recent.length > 2 ? ' · best of your last ' + recent.length + ' 🏆' : prevAvg != null && last.sc.score > prevAvg ? ` · +${last.sc.score - prevAvg} on your average 📈` : ''}
      </p>
      <ul className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5">
        {last.sc.parts.map((p) => (
          <li key={p.key} className="text-cap">
            <div className="flex justify-between text-label2">
              <span>{p.label}</span>
              <span className="font-round tabular-nums">
                {p.pts}/{p.max}
              </span>
            </div>
            <ProgressBar value={p.pts} max={p.max} color="#30D158" height={4} label={p.label} />
          </li>
        ))}
      </ul>
      {last.sc.parts.find((p) => p.key === 'effort')?.note.startsWith('Rate') && <p className="mt-2 text-cap text-label3">Tip: tap how each set felt during your workout to unlock the full effort score.</p>}
    </div>
  );
}

// ---------- history ----------

// One calendar for all your training: what you did, what's planned (program,
// run plan, or one you added) and what slipped by. Tap a day to open it.
const STATUS_STYLE = {
  done: 'bg-vital/25 font-bold text-white',
  planned: 'border border-signal/70 text-white',
  missed: 'border border-dashed border-ember/80 text-white',
};

export function HistoryCard() {
  const { go } = useUI();
  const { state, updateMasterState } = useStore();
  const today = todayKey();
  const [month, setMonth] = useState(today.slice(0, 7));
  const [open, setOpen] = useState(null);
  const [dayOpen, setDayOpen] = useState(null);
  const ws = finishedWorkouts(state).sort((a, b) => (a.endedAt < b.endedAt ? 1 : -1));
  const plan = useMemo(() => trainingDays(state, today), [state, today]);
  const first = parseKey(`${month}-01`);
  const startPad = (first.getDay() + 6) % 7;
  const daysIn = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const cells = [...Array(startPad).fill(null), ...Array.from({ length: daysIn }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`)];
  const shift = (n) => {
    const d = new Date(first);
    d.setMonth(d.getMonth() + n);
    setMonth(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  };
  const statusOf = (list) => (['done', 'planned', 'missed'].find((x) => list.some((i) => i.status === x)) || null);
  const inMonth = cells.filter(Boolean).flatMap((k) => plan[k] || []);
  const n = (x) => inMonth.filter((i) => i.status === x).length;
  const missed = Object.keys(plan).filter((k) => k < today && k >= addDays(today, -14)).flatMap((k) => plan[k]).filter((i) => i.status === 'missed');
  return (
    <Card>
      <CardHeader icon={History} title="Training calendar" sub={ws.length ? `${ws.length} workout${ws.length === 1 ? '' : 's'} logged` : 'Done, planned and missed in one place'} action={<Button size="sm" onClick={() => go('life', 'agenda', 'back')}>Whole day</Button>} />
      <div className="mb-2 flex items-center justify-between">
        <Button size="sm" onClick={() => shift(-1)} aria-label="Previous month">
          {'‹'}
        </Button>
        <button type="button" onClick={() => setMonth(today.slice(0, 7))} className="min-h-[44px] px-3 text-sub font-semibold" aria-label="Back to this month">
          {first.toLocaleString('en-US', { month: 'long', year: 'numeric' })}
        </button>
        <Button size="sm" onClick={() => shift(1)} aria-label="Next month">
          {'›'}
        </Button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center">
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
          <span key={i} className="text-cap text-label3">
            {d}
          </span>
        ))}
        {cells.map((k, i) => {
          if (!k) return <span key={i} />;
          const list = plan[k] || [];
          const st = statusOf(list);
          return (
            <button key={k} type="button" onClick={() => setDayOpen(k)} aria-label={`${fmtDay(k)}${st ? `, ${list.map((x) => `${x.title} ${SCHEDULE_STATUS[x.status].label.toLowerCase()}`).join(', ')}` : ''}`} className={cx('relative aspect-square rounded-xl font-round text-foot tabular-nums active:scale-95', st ? STATUS_STYLE[st] : 'text-label3', k === today && 'ring-2 ring-white/70')}>
              {Number(k.slice(8))}
              {list.length > 1 && (
                <span className="absolute inset-x-0 bottom-1 flex justify-center gap-0.5" aria-hidden>
                  {list.slice(0, 3).map((x) => (
                    <span key={x.kind + x.id} className="h-1 w-1 rounded-full" style={{ background: SCHEDULE_STATUS[x.status].color }} />
                  ))}
                </span>
              )}
            </button>
          );
        })}
      </div>
      <div className="mt-2.5 flex justify-center gap-4 text-cap text-label2">
        {[['done', 'bg-vital/60'], ['planned', 'border border-signal'], ['missed', 'border border-dashed border-ember']].map(([x, c]) => (
          <span key={x} className="flex items-center gap-1.5">
            <span className={cx('h-3 w-3 rounded-[4px]', c)} aria-hidden /> {n(x)} {x}
          </span>
        ))}
      </div>
      {missed.length > 0 && (
        <button type="button" onClick={() => setDayOpen(missed[missed.length - 1].date)} className="mt-3 flex min-h-[48px] w-full items-center gap-2 rounded-2xl bg-ember/10 px-3.5 text-left active:scale-[0.98]">
          <span className="min-w-0 flex-1 py-2 text-foot">
            <span className="font-semibold">{missed[missed.length - 1].title}</span> <span className="text-label2">slipped by {dayWord(missed[missed.length - 1].date)}. Move it to a better day?</span>
          </span>
          <ChevronDown size={15} className="shrink-0 -rotate-90 text-label2" aria-hidden />
        </button>
      )}
      {ws.length > 0 && <p className="mb-2 mt-4 px-1 text-foot font-semibold text-label2">Latest workouts</p>}
      <ul className={cx('space-y-1.5', !ws.length && 'mt-3')}>
        {ws.slice(0, 5).map((w) => (
          <SwipeRow key={w.id} title={w.title} onDelete={async () => (await confirmAsk({ title: 'Delete this workout?', message: 'Its sets, PRs and XP are removed from your history.', confirm: 'Delete workout', danger: true })) && withUndo(updateMasterState, `Deleted ${w.title}`, (d) => { d.workouts = d.workouts.filter((x) => x.id !== w.id); })} onEdit={() => setOpen(w)} editLabel="Open workout">
            <Row onClick={() => setOpen(w)} chevron>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sub font-semibold">{w.title}</p>
                <p className="font-round text-cap tabular-nums text-label2">
                  {relDay(w.date)}, {w.durationMin ?? '–'} min{w.volume || workoutVolume(w) ? `, ${fmt(w.volume || workoutVolume(w))} lb` : ''}{w.prCount ? `, ${w.prCount} PR` : ''}, score {workoutScore(state, w).score}
                </p>
              </div>
            </Row>
          </SwipeRow>
        ))}
      </ul>
      <TrainingDaySheet date={dayOpen} onClose={() => setDayOpen(null)} onWorkout={(w) => { setDayOpen(null); setOpen(w); }} />
      <WorkoutDetail workout={open} onClose={() => setOpen(null)} />
    </Card>
  );
}

// Everything training on one day: open, start, move or skip it, or plan more.
function TrainingDaySheet({ date, onClose, onWorkout }) {
  const { state, updateMasterState } = useStore();
  const { go } = useUI();
  const [moving, setMoving] = useState(null);
  const [adding, setAdding] = useState(false);
  const [session, setSession] = useState(null);
  useEffect(() => {
    setMoving(null);
    setAdding(false);
    setSession(null);
  }, [date]);
  if (!date) return <Sheet open={false} onClose={onClose} title="" />;
  const today = todayKey();
  const list = trainingDays(state)[date] || [];
  const past = date < today;
  const start = async (x) => {
    let ok = true;
    if (x.kind === 'program') ok = await startSession(state, updateMasterState, x.session);
    else if (x.kind === 'run') return onClose(), go('train', 'run');
    else if (x.plan.run) return onClose(), openCardioLog();
    else if (x.plan.templateId && state.templates.some((t) => t.id === x.plan.templateId)) ok = await startSaved(state, updateMasterState, state.templates.find((t) => t.id === x.plan.templateId));
    if (!ok) return undefined;
    onClose();
    return go('train', 'workout');
  };
  const plan = (p) => {
    withUndo(updateMasterState, `${p.title} planned for ${dayWord(date)}`, (d) => addPlanned(d, { id: uid(), date, ...p }));
    setAdding(false);
  };
  const choices = [
    ...['push', 'pull', 'legs', 'upper', 'lower', 'full'].map((k) => ({ title: DAY_LABEL[k], splitDay: k })),
    { title: 'Run or cardio', run: true },
    ...state.templates.map((t) => ({ title: t.name, templateId: t.id })),
  ];
  return (
    <Sheet open onClose={onClose} title={fmtDay(date)}>
      <ul className="space-y-2">
        {list.map((x) => {
          const s = SCHEDULE_STATUS[x.status];
          const isOpen = x.kind !== 'workout';
          return (
            <li key={x.kind + x.id} className="rounded-2xl bg-pill p-3">
              <button type="button" disabled={x.kind === 'run' || x.kind === 'plan'} onClick={() => (x.workout ? onWorkout(x.workout) : setSession(x.session))} className="flex w-full items-center gap-3 text-left">
                <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: s.color }} aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className="block text-sub font-semibold">{x.title}</span>
                  <span className="block text-cap text-label2">
                    {s.label}
                    {x.sub ? ` · ${x.sub}` : ''}
                    {x.workout ? ` · ${x.workout.durationMin ?? '–'} min${x.workout.prCount ? ` · ${x.workout.prCount} PR` : ''}` : ''}
                  </span>
                </span>
              </button>
              {isOpen && (
                <div className="mt-2.5 flex flex-wrap gap-1.5">
                  {date <= today && x.status !== 'skipped' && (
                    <Button size="sm" variant="primary" icon={Play} onClick={() => start(x)}>
                      {past ? 'Do it now' : 'Start'}
                    </Button>
                  )}
                  <Button size="sm" onClick={() => setMoving(moving === x.id ? null : x.id)}>Move</Button>
                  <Button size="sm" onClick={() => withUndo(updateMasterState, x.status === 'skipped' ? `${x.title} is back on` : `Skipped ${x.title}`, (d) => skipTraining(d, x, x.status !== 'skipped'))}>{x.status === 'skipped' ? 'Put it back' : 'Skip'}</Button>
                  {x.kind === 'plan' && <Button size="sm" className="text-flare" onClick={() => withUndo(updateMasterState, `Removed ${x.title}`, (d) => removePlanned(d, x.id))}>Remove</Button>}
                </div>
              )}
              {moving === x.id && (
                <div className="mt-2">
                  <MovePicker
                    date={date}
                    onMove={(to) => {
                      withUndo(updateMasterState, `${x.title} moved to ${dayWord(to)}${alsoOn(state, to, x)}`, (d) => moveTraining(d, x, to));
                      onClose();
                    }}
                  />
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {!list.length && <p className="rounded-2xl bg-pill p-4 text-center text-foot text-label2">{past ? 'A rest day. Those count too.' : 'Nothing planned. Rest, or add something.'}</p>}
      {!past &&
        (adding ? (
          <div className="mt-3 rounded-2xl bg-pill p-3">
            <p className="mb-2 text-foot font-semibold text-label2">What’s the plan?</p>
            <div className="flex flex-wrap gap-1.5">
              {choices.map((c) => (
                <Chip key={c.templateId || c.title} onClick={() => plan(c)}>
                  {c.title}
                </Chip>
              ))}
            </div>
          </div>
        ) : (
          <Button full icon={Plus} className="mt-3" onClick={() => setAdding(true)}>
            Plan a workout
          </Button>
        ))}
      <SessionSheet session={session} onClose={() => setSession(null)} />
    </Sheet>
  );
}

export function WorkoutDetail({ workout, onClose }) {
  const { state, updateMasterState } = useStore();
  const [draft, setDraft] = useState(null);
  useEffect(() => setDraft(workout ? structuredClone(workout) : null), [workout]);
  if (!workout || !draft) return <Sheet open={false} onClose={onClose} title="" />;
  const save = () => {
    updateMasterState((d) => {
      const i = d.workouts.findIndex((x) => x.id === draft.id);
      if (i < 0) return;
      // Records are worked out again against what came before this workout, so a fixed typo doesn't keep its PRs.
      const before = { ...d, workouts: d.workouts.filter((x) => x.endedAt && x.endedAt < draft.endedAt) };
      const old = d.workouts[i];
      const key = (s) => `${s.weight}|${s.reps}|${s.type}`;
      const was = new Map((old.exercises || []).flatMap((it) => it.sets.map((s) => [s.id, key(s)])));
      let changed = false;
      const exercises = draft.exercises.map((it) => ({
        ...it,
        sets: it.sets.map((s) => {
          if (was.get(s.id) === key(s)) return s;
          changed = true;
          return { ...s, prs: s.done && s.type !== 'warmup' && getExercise(it.exId, d.customExercises)?.mode !== 'cardio' ? detectPRs(before, it.exId, s, draft.id) : [] };
        }),
      }));
      const prCount = changed ? exercises.reduce((a, it) => a + new Set(it.sets.flatMap((s) => s.prs || [])).size, 0) : draft.prCount;
      d.workouts[i] = { ...draft, exercises, prCount, volume: workoutVolume(draft) };
    });
    toast('Workout updated');
    onClose();
  };
  const remove = async () => {
    const ok = await confirmAsk({ title: 'Delete this workout?', message: 'Its sets, PRs and XP are removed from your history.', confirm: 'Delete workout', danger: true });
    if (!ok) return;
    updateMasterState((d) => {
      d.workouts = d.workouts.filter((x) => x.id !== draft.id);
    });
    onClose();
  };
  const patch = (ei, si, p) =>
    setDraft((w) => {
      const x = structuredClone(w);
      Object.assign(x.exercises[ei].sets[si], p);
      return x;
    });
  return (
    <Sheet
      open
      onClose={onClose}
      title={`${draft.title}, ${fmtDay(draft.date, { short: true })}`}
      footer={
        <div className="flex gap-3">
          <IconBtn icon={Trash2} label="Delete workout" tone="text-flare" onClick={remove} />
          <IconBtn icon={Share2} label="Share workout summary" onClick={() => shareWorkout(draft, state)} />
          <IconBtn icon={BookmarkPlus} label="Save as a workout to do again" onClick={() => {
              const t = draft.templateId && state.templates.find((x) => x.id === draft.templateId);
              if (t) toast(`Already in My workouts as ${t.name}`);
              openSaveWorkout(t || draftFrom(draft.title, draft.exercises));
            }} />
          <Button variant="primary" full onClick={save}>
            Save changes
          </Button>
        </div>
      }
    >
      <div className="space-y-3">
        {draft.exercises.map((it, ei) => {
          const ex = getExercise(it.exId, state.customExercises);
          return (
            <div key={it.uid || ei} className="rounded-[20px] bg-pill p-3">
              <p className="mb-2 text-sub font-semibold">{ex?.name || it.exId}</p>
              <div className="space-y-1.5">
                {it.sets.map((s, si) => (
                  <div key={s.id || si} className="flex items-center gap-2">
                    <span className="w-6 font-round text-cap tabular-nums text-label3">{s.type === 'warmup' ? 'W' : si + 1}</span>
                    {ex?.mode === 'cardio' ? (
                      <div className="flex-1">
                        <NumInput value={s.minutes} onChange={(v) => patch(ei, si, { minutes: v })} suffix="min" />
                      </div>
                    ) : ex?.mode === 'time' ? (
                      <div className="flex-1">
                        <NumInput value={s.seconds} onChange={(v) => patch(ei, si, { seconds: v })} suffix="sec" />
                      </div>
                    ) : (
                      <>
                        <div className="flex-1">
                          <NumInput value={s.weight} onChange={(v) => patch(ei, si, { weight: v })} suffix="lb" />
                        </div>
                        <div className="w-24">
                          <NumInput value={s.reps} onChange={(v) => patch(ei, si, { reps: v })} suffix="reps" />
                        </div>
                      </>
                    )}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </Sheet>
  );
}

async function shareWorkout(w, state) {
  const lines = [`${w.title}, ${fmtDay(w.date)}`, `${w.durationMin ?? '–'} min, ${fmt(w.volume || workoutVolume(w))} lb total${w.prCount ? `, ${w.prCount} PR` : ''}`, ''];
  for (const it of w.exercises) {
    const ex = getExercise(it.exId, state.customExercises);
    lines.push(`${ex?.name}: ${it.sets.filter((s) => s.type !== 'warmup').map((s) => (s.minutes ? `${s.minutes} min` : s.seconds ? `${s.seconds}s` : Number(s.weight) ? `${s.weight}×${s.reps}` : `${s.reps} reps`)).join(', ')}`);
  }
  lines.push('', 'Logged with APEX OS');
  const text = lines.join('\n');
  try {
    if (navigator.share) {
      await navigator.share({ title: w.title, text });
      return;
    }
  } catch (e) {
    if (e?.name === 'AbortError') return;
  }
  try {
    await navigator.clipboard.writeText(text);
    toast('Workout summary copied');
  } catch {
    toast('Sharing isn’t available here.');
  }
}

export function LibraryCard() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="flex min-h-[44px] w-full items-center gap-2 rounded-full bg-pill px-4 text-foot font-semibold active:scale-[0.98]">
        <Library size={15} className="shrink-0 text-signal" aria-hidden />
        <span className="truncate">Exercise library</span>
        <span className="ml-auto shrink-0 text-cap font-normal text-label2">220+ with demos and form tips</span>
      </button>
      <LibrarySheet open={open} onClose={() => setOpen(false)} />
    </>
  );
}
