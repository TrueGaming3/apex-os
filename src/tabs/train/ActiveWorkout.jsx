import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Plus, Minus, MoreHorizontal, ArrowLeftRight, Trash2, ArrowUp, ArrowDown, Link2, Timer, Trophy, Flag, X, TrendingUp, Star, ChevronLeft, ChevronRight, ListOrdered } from 'lucide-react';
import { useStore } from '../../state/store.jsx';
import { useNow, useUI } from '../../state/ui.jsx';
import { Card, Button, IconBtn, Sheet, NumInput, Chip, Toggle, Field, TextInput, confirmAsk, toast, cx } from '../../components/ui.jsx';
import { LibrarySheet, ExerciseSheet } from './Library.jsx';
import { Mannequin } from '../../components/Mannequin.jsx';
import { DragList } from '../../components/DragList.jsx';
import { useFloatingCount } from '../../components/Timers.jsx';
import { MUSCLES, getExercise } from '../../data/exercises.js';
import { detectPRs, workoutVolume, latestWeight, workoutScore } from '../../state/derive.js';
import { EFFORT_WORDS, FEELS, FEEL_KEYS } from '../../lib/muscles.js';
import { activeGym, buildItem, estimateCalories, lastSummary, machineFor, moveExercise, platesPerSide, swapCandidates } from '../../lib/workout.js';
import { fmt, fmtClock, uid, vibrate } from '../../lib/util.js';
import { unlockAudio } from '../../lib/sound.js';
import { templateFrom } from '../../lib/saved.js';
import { rankUp } from '../../lib/ranks.js';
import { secText, speak } from '../../lib/voice.js';
import { WarmupNudge, startMobility, stretchFor } from '../../components/Mobility.jsx';
import { VoiceToggle } from './TrainTab.jsx';

const TYPES = ['working', 'warmup', 'drop', 'failure'];
const TYPE_LABEL = { warmup: 'W', drop: 'D', failure: 'F' };
const TYPE_NAME = { working: 'Working set', warmup: 'Warm-up set', drop: 'Drop set', failure: 'To failure' };
const REST_CHOICES = [60, 90, 120, 180];

const prsFor = (state, exId, set, workoutId) => (set.type !== 'warmup' && getExercise(exId, state.customExercises)?.mode !== 'cardio' ? detectPRs(state, exId, set, workoutId) : []);

export function ActiveWorkout() {
  const { state, updateMasterState } = useStore();
  const { startRest } = useUI();
  const w = state.activeWorkout;
  const now = useNow(true, 1000);
  const [menu, setMenu] = useState(null);
  const [adding, setAdding] = useState(false);
  const [detail, setDetail] = useState(null);
  const [finishing, setFinishing] = useState(false);
  const [listOpen, setListOpen] = useState(false);
  const [curUid, setCurUid] = useState(null);
  const floating = useFloatingCount();
  const strip = useRef(null);
  // One exercise at a time by default; the full list is one toggle away.
  const single = state.settings.workoutView !== 'list' && w.exercises.length > 0;
  const firstOpen = w.exercises.findIndex((x) => x.sets.some((s) => !s.done));
  const found = w.exercises.findIndex((x) => x.uid === curUid);
  const at = found >= 0 ? found : Math.max(0, firstOpen);
  const show = (i) => {
    const it = w.exercises[i];
    if (!it) return;
    setCurUid(it.uid);
    window.scrollTo({ top: 0 });
  };
  useEffect(() => {
    const el = strip.current?.children[at];
    if (el) strip.current.scrollTo({ left: el.offsetLeft - strip.current.clientWidth / 2 + el.offsetWidth / 2, behavior: 'smooth' });
  }, [at, single]);
  const gym = state.gyms.find((g) => g.id === w.gymId) || activeGym(state);
  const elapsed = (now - new Date(w.startedAt).getTime()) / 1000;
  const doneSets = w.exercises.reduce((a, it) => a + it.sets.filter((s) => s.done).length, 0);
  const totalSets = w.exercises.reduce((a, it) => a + it.sets.length, 0);

  const patchSet = (itemUid, setId, patch) =>
    updateMasterState((d) => {
      const s = d.activeWorkout?.exercises.find((x) => x.uid === itemUid)?.sets.find((x) => x.id === setId);
      if (!s) return;
      Object.assign(s, patch);
      // Fixing a typo on a finished set also fixes (or removes) its records.
      if (s.done && !('prs' in patch) && ['weight', 'reps', 'type'].some((k) => k in patch)) s.prs = prsFor(d, d.activeWorkout.exercises.find((x) => x.uid === itemUid).exId, s, w.id);
    });

  const complete = (item, set) => {
    unlockAudio();
    setCurUid(item.uid);
    if (set.done) {
      patchSet(item.uid, set.id, { done: false, prs: [] });
      return;
    }
    const ex = getExercise(item.exId, state.customExercises);
    const filled = {
      weight: set.weight ?? set.target?.weight ?? null,
      reps: set.reps ?? set.target?.reps ?? null,
      seconds: set.seconds ?? set.target?.seconds ?? null,
    };
    const prs = prsFor(state, item.exId, { ...set, ...filled }, w.id);
    patchSet(item.uid, set.id, { ...filled, done: true, prs, doneAt: new Date().toISOString() });
    vibrate(15);
    const up = rankUp(state, item.exId, { ...set, ...filled });
    if (up) toast(`🏅 ${ex.name} is now ${up.name} rank!${prs.length ? ' New PR, too.' : ''}`, { duration: 4500 });
    else if (prs.length) toast(`🏆 New PR on ${ex?.name}: ${prs[0].toLowerCase()}`);
    // In a superset, rest only after the last exercise of the pair.
    const i = w.exercises.findIndex((x) => x.uid === item.uid);
    const next = w.exercises[i + 1];
    const inSuperset = item.group && next && next.group === item.group;
    const restFor = set.type === 'warmup' ? 60 : item.rest || 90;
    const last = !w.exercises.some((it) => it.sets.some((s) => !s.done && s.id !== set.id));
    if (!inSuperset && !(last && state.settings.liftVoice)) startRest(restFor);
    if (state.settings.liftVoice) speak(last ? 'That was the last set. Great work.' : inSuperset ? `Straight into ${getExercise(next.exId, state.customExercises)?.name}.` : `Rest ${secText(restFor)}.`);
  };

  const addSet = (item) =>
    updateMasterState((d) => {
      const it = d.activeWorkout.exercises.find((x) => x.uid === item.uid);
      const last = [...it.sets].reverse().find((s) => s.type !== 'warmup') || it.sets[it.sets.length - 1];
      it.sets.push({ id: uid(), type: 'working', weight: last?.weight ?? null, reps: last?.reps ?? null, seconds: last?.seconds ?? null, minutes: last?.minutes ?? null, done: false, target: last?.target || null });
    });
  const removeSet = (item) =>
    updateMasterState((d) => {
      const it = d.activeWorkout.exercises.find((x) => x.uid === item.uid);
      const idx = it.sets.map((s) => s.done).lastIndexOf(false);
      if (idx >= 0 && it.sets.length > 1) it.sets.splice(idx, 1);
    });

  const discard = async () => {
    const ok = await confirmAsk({ title: 'Discard this workout?', message: 'Sets you logged in this session will be deleted.', confirm: 'Discard', danger: true });
    if (ok)
      updateMasterState((d) => {
        d.activeWorkout = null;
      });
  };

  const groupLetter = useMemo(() => {
    const map = {};
    let n = 0;
    w.exercises.forEach((it) => {
      if (it.group && !(it.group in map)) map[it.group] = String.fromCharCode(65 + n++);
    });
    return map;
  }, [w.exercises]);

  return (
    <div className="space-y-3">
      <Card className="sticky z-20 bg-[rgba(16,16,22,0.55)]" style={{ top: 'calc(env(safe-area-inset-top) + 8px)' }}>
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-headline">{w.title}</p>
            <p className="text-foot text-label2">
              {gym?.name} <span className="font-round tabular-nums">{fmtClock(elapsed)}</span>
            </p>
          </div>
          <IconBtn icon={X} label="Discard workout" tone="text-label2" onClick={discard} />
          <Button variant="vital" icon={Flag} onClick={() => setFinishing(true)}>
            Finish
          </Button>
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
          <div className="h-full rounded-full bg-vital transition-[width] duration-500" style={{ width: `${totalSets ? (doneSets / totalSets) * 100 : 0}%` }} />
        </div>
      </Card>

      <WarmupNudge workout={w} />

      {single && (
        <div className="flex items-center gap-1.5">
          <div ref={strip} className="no-scrollbar relative flex min-w-0 flex-1 gap-1.5 overflow-x-auto" role="group" aria-label="Exercises">
            {w.exercises.map((it, i) => {
              const done = it.sets.length > 0 && it.sets.every((s) => s.done);
              const n = it.sets.filter((s) => s.done).length;
              return (
                <button key={it.uid} type="button" aria-current={i === at ? 'step' : undefined} aria-label={`Exercise ${i + 1}, ${getExercise(it.exId, state.customExercises)?.name}, ${n} of ${it.sets.length} sets done`} onClick={() => show(i)} className={cx('grid h-11 min-w-[44px] shrink-0 place-items-center rounded-full font-round text-sub font-bold tabular-nums transition active:scale-[0.94]', i === at ? 'bg-signal text-white' : done ? 'bg-vital/20 text-vital' : n ? 'bg-white/[0.14] text-white' : 'bg-pill text-label2')}>
                  {done && i !== at ? <Check size={17} strokeWidth={3} aria-hidden /> : i + 1}
                </button>
              );
            })}
          </div>
          <Button size="sm" icon={ListOrdered} onClick={() => setListOpen(true)}>
            List
          </Button>
        </div>
      )}

      {w.exercises.map((item, i) => {
        if (single && i !== at) return null;
        const ex = getExercise(item.exId, state.customExercises);
        if (!ex) return null;
        const last = lastSummary(state, ex.id);
        const nextIdx = item.sets.findIndex((s) => !s.done);
        const prev = w.exercises[i - 1];
        const linkedAbove = item.group && prev?.group === item.group;
        return (
          <Card key={item.uid} className={cx(linkedAbove && '-mt-1')}>
            {item.group && (
              <p className="mb-1 text-cap font-semibold text-[#BF5AF2]">
                Superset {groupLetter[item.group]}
                {linkedAbove ? ' (go straight into this)' : ''}
              </p>
            )}
            <div className={cx('flex gap-2', single ? 'items-center' : 'items-start')}>
              {single && (
                <div className="relative -ml-1 w-[124px] shrink-0 rounded-[18px] bg-black/25">
                  <div className="pointer-events-none [&>div>div.mt-2]:hidden" aria-hidden>
                    <Mannequin key={ex.id} ex={ex} height={320} />
                  </div>
                  <button type="button" onClick={() => setDetail(ex)} aria-label={`How to do ${ex.name}`} className="absolute inset-0 rounded-[18px]" />
                </div>
              )}
              <div className={cx('min-w-0 flex-1', !single && 'flex items-start gap-2')}>
                <button type="button" onClick={() => setDetail(ex)} className="min-h-[44px] w-full min-w-0 flex-1 text-left">
                  <span className="block text-headline">{ex.name}</span>
                  <span className="block text-cap text-label2">{ex.primary.map((m) => MUSCLES[m]?.label).join(', ')}</span>
                  {machineFor(ex, gym)?.note && <span className="block text-cap text-signal">{machineFor(ex, gym).note}</span>}
                </button>
                <div className={cx('flex shrink-0 gap-2', single && 'mt-1.5')}>
                  <IconBtn icon={ArrowLeftRight} label={`Swap ${ex.name}`} onClick={() => setMenu({ item, view: 'swap' })} />
                  <IconBtn icon={MoreHorizontal} label={`More options for ${ex.name}`} onClick={() => setMenu({ item, view: 'menu' })} />
                </div>
              </div>
            </div>

            <div className="mt-2 rounded-2xl bg-pill px-3 py-2">
              <p className="text-cap text-label2">
                Last time{last ? ` (${last.date.slice(5).replace('-', '/')})` : ''}
              </p>
              <p className="font-round text-sub tabular-nums">{last ? last.text : 'First time doing this one'}</p>
              {item.note && (
                <p className={cx('mt-1 flex gap-1.5 text-cap', /Move up/.test(item.note) ? 'text-vital' : 'text-label2')}>
                  {/Move up/.test(item.note) && <TrendingUp size={13} className="mt-0.5 shrink-0" aria-hidden />}
                  {item.note}
                </p>
              )}
            </div>

            <div className="mt-2 space-y-1.5">
              {item.sets.map((s, si) => (
                <SetRow key={s.id} askFeel={state.settings.askSetFeel !== false} ex={ex} item={item} set={s} index={item.sets.filter((x, k) => k <= si && x.type !== 'warmup').length} isNext={si === nextIdx} gym={gym} onPatch={(p) => patchSet(item.uid, s.id, p)} onDone={() => complete(item, s)} />
              ))}
            </div>

            {ex.mode === 'cardio' && (
              <EffortRow
                value={w.effort ?? null}
                onChange={(v) =>
                  updateMasterState((d) => {
                    d.activeWorkout.effort = v;
                  })
                }
              />
            )}

            <div className="mt-2 flex items-center gap-2">
              <Button size="sm" icon={Plus} onClick={() => addSet(item)}>
                Set
              </Button>
              <Button size="sm" icon={Minus} onClick={() => removeSet(item)} disabled={item.sets.length <= 1}>
                Set
              </Button>
              <span className="flex-1" />
              <button
                type="button"
                className="flex min-h-[44px] items-center gap-1 rounded-full bg-pill px-3 text-foot font-semibold text-label2 active:scale-[0.97]"
                onClick={() =>
                  updateMasterState((d) => {
                    const it = d.activeWorkout.exercises.find((x) => x.uid === item.uid);
                    const k = REST_CHOICES.indexOf(it.rest);
                    it.rest = REST_CHOICES[(k + 1) % REST_CHOICES.length];
                  })
                }
                aria-label="Change rest time"
              >
                <Timer size={14} aria-hidden /> Rest {item.rest >= 120 ? `${item.rest / 60}m` : `${item.rest}s`}
              </button>
            </div>
          </Card>
        );
      })}

      {single ? (
        <NextBar w={w} at={at} floating={floating} customExercises={state.customExercises} onLog={(set) => complete(w.exercises[at], set)} onShow={show} onFinish={() => setFinishing(true)} />
      ) : (
        <div className="grid grid-cols-2 gap-2">
          <Button icon={Plus} onClick={() => setAdding(true)}>
            Add exercise
          </Button>
          <Button icon={ListOrdered} onClick={() => setListOpen(true)}>
            Reorder
          </Button>
        </div>
      )}

      <Sheet open={listOpen} onClose={() => setListOpen(false)} title="This workout">
        <p className="mb-2 text-foot text-label2">Tap one to go to it. Drag the grip to change the order.</p>
        <DragList
          items={w.exercises}
          keyOf={(it) => it.uid}
          label="Exercises in this workout"
          onMove={(from, to) =>
            updateMasterState((d) => {
              moveExercise(d.activeWorkout.exercises, from, to);
            })
          }
        >
          {(it, i, grip) => {
            const ex = getExercise(it.exId, state.customExercises);
            const n = it.sets.filter((s) => s.done).length;
            return (
              <div className={cx('flex items-center rounded-2xl pr-1', i === at && single ? 'bg-signal/20' : 'bg-pill')}>
                {grip(ex?.name || 'exercise')}
                <button
                  type="button"
                  className="min-h-[56px] min-w-0 flex-1 py-2 text-left"
                  onClick={() => {
                    setListOpen(false);
                    if (single) show(i);
                  }}
                >
                  <span className="block truncate text-sub font-semibold">{ex?.name || 'Removed exercise'}</span>
                  <span className={cx('block font-round text-cap tabular-nums', n && n === it.sets.length ? 'text-vital' : 'text-label2')}>
                    {n} of {it.sets.length} {it.sets.length === 1 ? 'set' : 'sets'}
                    {it.group ? ` · Superset ${groupLetter[it.group]}` : ''}
                  </span>
                </button>
                <IconBtn icon={MoreHorizontal} label={`More options for ${ex?.name}`} filled={false} onClick={() => { setListOpen(false); setMenu({ item: it, view: 'menu' }); }} />
              </div>
            );
          }}
        </DragList>
        <Button full className="mt-3" icon={Plus} onClick={() => { setListOpen(false); setAdding(true); }}>
          Add exercise
        </Button>
        <div className="mt-2 flex items-center justify-between rounded-2xl bg-pill pl-4">
          <div className="py-2 pr-2">
            <p className="text-body">One exercise at a time</p>
            <p className="text-cap text-label2">Off shows every exercise on one long page</p>
          </div>
          <Toggle
            checked={state.settings.workoutView !== 'list'}
            label="One exercise at a time"
            onChange={(v) =>
              updateMasterState((d) => {
                d.settings.workoutView = v ? 'one' : 'list';
              })
            }
          />
        </div>
        <div className="mt-2">
          <VoiceToggle />
        </div>
      </Sheet>

      <LibrarySheet
        open={adding}
        onClose={() => setAdding(false)}
        title="Add exercise"
        onPick={(ex) => {
          const item = buildItem(state, ex, { goal: w.goal, gym });
          updateMasterState((d) => {
            d.activeWorkout.exercises.push(item);
          });
          if (!w.exercises.length || firstOpen < 0) setCurUid(item.uid);
          setAdding(false);
          toast(`${ex.name} added`);
        }}
      />
      <ExerciseSheet ex={detail} onClose={() => setDetail(null)} />
      <ItemMenu menu={menu} onClose={() => setMenu(null)} gym={gym} />
      <FinishSheet open={finishing} onClose={() => setFinishing(false)} />
    </div>
  );
}

// The one button you need between sets, pinned where your thumb is: log this
// set, then go to the next exercise, then finish.
function NextBar({ w, at, floating, customExercises, onLog, onShow, onFinish }) {
  const item = w.exercises[at];
  if (!item) return null;
  const ex = getExercise(item.exId, customExercises);
  const open = (it) => !!it && it.sets.some((s) => !s.done);
  const set = item.sets.find((s) => !s.done);
  const nth = item.sets.filter((s) => s.type !== 'warmup').indexOf(set) + 1;
  // Superset partners take turns: after your set here, go to the one with fewer sets done.
  const doneN = (it) => it.sets.filter((s) => s.done && s.type !== 'warmup').length;
  const partner = item.group && set?.type !== 'warmup' ? w.exercises.map((it, i) => ({ it, i })).filter(({ it, i }) => i !== at && it.group === item.group && open(it) && doneN(it) < doneN(item) + (i < at ? 1 : 0)).sort((a, b) => doneN(a.it) - doneN(b.it))[0] : null;
  const after = [...w.exercises.keys()].map((k) => (at + 1 + k) % w.exercises.length).find((i) => i !== at && open(w.exercises[i]));
  const name = (i) => getExercise(w.exercises[i].exId, customExercises)?.name || 'next exercise';

  let main;
  if (partner) main = { label: `Superset: ${name(partner.i)}`, icon: ChevronRight, variant: 'primary', run: () => onShow(partner.i) };
  else if (set) {
    const wt = set.weight ?? set.target?.weight;
    const reps = set.reps ?? set.target?.reps;
    const sec = set.seconds ?? set.target?.seconds;
    const what = ex?.mode === 'cardio' ? (set.minutes ? `${set.minutes} min` : '') : ex?.mode === 'time' ? (sec ? `${sec} sec` : '') : wt ? `${wt} × ${reps ?? '?'}` : reps ? `${reps} reps${ex?.mode === 'weight' ? ', no weight' : ''}` : '';
    main = { label: `Log ${set.type === 'warmup' ? 'warm-up' : ex?.mode === 'cardio' ? '' : `set ${nth}`}${what ? `${ex?.mode === 'cardio' ? '' : ': '}${what}` : ''}`, icon: Check, variant: 'vital', run: () => onLog(set) };
  } else if (after != null) main = { label: `Next: ${name(after)}`, icon: ChevronRight, variant: 'primary', run: () => onShow(after) };
  else main = { label: 'Finish workout', icon: Flag, variant: 'vital', run: onFinish };

  return (
    <div className="sticky z-20 flex items-center gap-2 rounded-full bg-[rgba(24,24,30,0.94)] p-2" style={{ bottom: `calc(env(safe-area-inset-bottom) + ${96 + floating * 68}px)` }}>
      <IconBtn icon={ChevronLeft} label="Previous exercise" disabled={at === 0} className="disabled:opacity-30" onClick={() => onShow(at - 1)} />
      <Button variant={main.variant} size="lg" icon={main.icon} onClick={main.run} className="min-w-0 flex-1 !px-3 font-round tabular-nums">
        <span className="truncate">{main.label}</span>
      </Button>
      <IconBtn icon={ChevronRight} label="Next exercise" disabled={at === w.exercises.length - 1} className="disabled:opacity-30" onClick={() => onShow(at + 1)} />
    </div>
  );
}

function FeelRow({ set, onPatch }) {
  return (
    <div className="px-1 pb-1 pt-1.5">
      <p className="mb-1 px-1 text-cap text-label2">{set.feel ? `${FEELS[set.feel].emoji} ${FEELS[set.feel].hint}` : 'How did that feel?'}</p>
      <div className="grid grid-cols-4 gap-1" role="radiogroup" aria-label="How did that set feel">
        {FEEL_KEYS.map((k) => {
          const f = FEELS[k];
          const on = set.feel === k;
          return (
            <button
              key={k}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => {
                vibrate(8);
                onPatch({ feel: on ? null : k });
                if (!on && k === 'max') toast('💀 All out. That’s how you grow. Extra XP banked.');
              }}
              className={cx('flex min-h-[40px] items-center justify-center gap-1 rounded-xl text-cap font-semibold transition active:scale-[0.95]', on ? 'bg-white/[0.18] text-white ring-1 ring-white/40' : set.feel ? 'bg-white/[0.04] text-label3' : 'bg-white/[0.07] text-label2')}
            >
              <span aria-hidden>{f.emoji}</span> {f.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function EffortRow({ value, onChange }) {
  return (
    <div className="mt-2 rounded-2xl bg-pill px-3 py-2">
      <p className="mb-1.5 text-cap text-label2">How hard was it? {value ? <b className="text-white">{value}/10 · {EFFORT_WORDS[value]}</b> : '(tap 1–10)'}</p>
      <div className="grid grid-cols-10 gap-0.5">
        {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
          <button key={n} type="button" aria-label={`Effort ${n} of 10`} aria-pressed={value === n} onClick={() => onChange(value === n ? null : n)} className={cx('min-h-[40px] rounded-lg font-round text-cap font-bold tabular-nums active:scale-[0.92]', value && n <= value ? (n >= 8 ? 'bg-flare text-black' : n >= 5 ? 'bg-ember text-black' : 'bg-vital text-black') : 'bg-white/[0.07] text-label2')}>
            {n}
          </button>
        ))}
      </div>
    </div>
  );
}

function SetRow({ ex, item, set, index, isNext, gym, onPatch, onDone, askFeel }) {
  const t = set.target || {};
  const cycleType = () => onPatch({ type: TYPES[(TYPES.indexOf(set.type) + 1) % TYPES.length] });
  const plates = ex.load === 'bar' && isNext && (set.weight ?? t.weight) ? platesPerSide(set.weight ?? t.weight, gym) : null;
  const badge = (
    <button type="button" onClick={cycleType} aria-label={`${TYPE_NAME[set.type]}. Tap to change.`} className={cx('grid h-11 w-9 shrink-0 place-items-center rounded-xl font-round text-sub font-bold tabular-nums', set.type === 'warmup' ? 'text-label3' : set.type === 'drop' ? 'text-[#BF5AF2]' : set.type === 'failure' ? 'text-flare' : 'text-label2')}>
      {TYPE_LABEL[set.type] || index}
    </button>
  );
  const check = (
    <button type="button" onClick={onDone} aria-label={set.done ? 'Mark set not done' : 'Complete set'} className={cx('grid h-11 w-11 shrink-0 place-items-center rounded-xl transition active:scale-[0.92]', set.done ? 'bg-vital text-black' : 'bg-white/10 text-label2')}>
      <Check size={20} strokeWidth={3} aria-hidden className={set.done ? 'animate-[pop_.3s_ease-out]' : ''} />
    </button>
  );

  return (
    <div className={cx('rounded-2xl px-1 py-1', set.done ? 'bg-vital/10' : isNext ? 'bg-white/[0.08]' : 'bg-pill')}>
      <div className="flex items-center gap-1.5">
        {badge}
        {ex.mode === 'cardio' ? (
          <>
            <div className="min-w-0 flex-1">
              <NumInput compact aria-label="Minutes" value={set.minutes} onChange={(v) => onPatch({ minutes: v })} suffix="min" placeholder="20" />
            </div>
            <div className="min-w-0 flex-1">
              <NumInput compact aria-label="Miles" value={set.distance} onChange={(v) => onPatch({ distance: v })} suffix="mi" placeholder="0" />
            </div>
            <div className="min-w-0 flex-1">
              <NumInput compact aria-label="Calories" value={set.kcal} onChange={(v) => onPatch({ kcal: v })} suffix="cal" placeholder="0" />
            </div>
          </>
        ) : ex.mode === 'time' ? (
          <div className="min-w-0 flex-1">
            <NumInput compact aria-label={`${ex.name}, set ${index}, seconds`} value={set.seconds} onChange={(v) => onPatch({ seconds: v })} suffix="sec" placeholder={t.seconds != null ? String(t.seconds) : '30'} />
          </div>
        ) : (
          <>
            <div className="min-w-0 flex-1">
              <NumInput compact aria-label={`${ex.name}, set ${index}, weight in pounds`} value={set.weight} onChange={(v) => onPatch({ weight: v })} suffix={ex.load === 'bw' ? '+lb' : 'lb'} placeholder={t.weight != null ? String(t.weight) : ex.load === 'bw' ? '0' : '–'} />
            </div>
            <span className="text-label3" aria-hidden>
              {'×'}
            </span>
            <div className="w-[84px] shrink-0">
              <NumInput compact aria-label={`${ex.name}, set ${index}, reps`} value={set.reps} onChange={(v) => onPatch({ reps: v == null ? null : Math.round(v) })} suffix="reps" placeholder={t.reps != null ? String(t.reps) : '8'} />
            </div>
          </>
        )}
        {check}
      </div>
      {askFeel && set.done && set.type !== 'warmup' && ex.mode !== 'cardio' && <FeelRow set={set} onPatch={onPatch} />}
      {(plates?.length > 0 || set.prs?.length > 0) && (
        <div className="flex flex-wrap items-center gap-2 px-2 pb-1 pt-1">
          {plates?.length > 0 && <span className="font-round text-cap tabular-nums text-label2">Per side: {plates.join(' + ')}</span>}
          {set.prs?.map((p) => (
            <span key={p} className="flex animate-[pop_.4s_ease-out] items-center gap-1 rounded-full bg-ember/20 px-2 py-0.5 text-cap font-semibold text-ember">
              <Trophy size={11} aria-hidden /> PR: {p}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function ItemMenu({ menu, onClose, gym }) {
  const { state, updateMasterState } = useStore();
  if (!menu) return <Sheet open={false} onClose={onClose} title="" />;
  const { item, view } = menu;
  const ex = getExercise(item.exId, state.customExercises);
  const w = state.activeWorkout;
  const i = w.exercises.findIndex((x) => x.uid === item.uid);

  if (view === 'swap') {
    const options = swapCandidates(state, item.exId, gym, 10);
    return (
      <Sheet open onClose={onClose} title={`Swap ${ex?.name}`}>
        <p className="mb-3 text-foot text-label2">Same muscles, using what {gym?.name} has. Sets you already logged stay; the rest move to the new exercise.</p>
        <ul className="space-y-1.5">
          {options.map((c) => (
            <li key={c.id}>
              <button
                type="button"
                className="flex min-h-[56px] w-full flex-col justify-center rounded-2xl bg-pill px-3.5 text-left active:scale-[0.98]"
                onClick={() => {
                  const fresh = buildItem(state, c, { goal: w.goal, gym, sets: item.sets.filter((s) => s.type !== 'warmup').length });
                  updateMasterState((d) => {
                    const it = d.activeWorkout.exercises.find((x) => x.uid === item.uid);
                    const done = it.sets.filter((s) => s.done);
                    const swapped = { exId: c.id, sets: fresh.sets, note: fresh.note, rest: fresh.rest };
                    if (!done.length) return void Object.assign(it, swapped);
                    // Already started: keep what you did and put the new one right after it.
                    const left = it.sets.filter((s) => !s.done && s.type !== 'warmup').length;
                    const warm = fresh.sets.filter((s) => s.type === 'warmup');
                    const work = fresh.sets.filter((s) => s.type !== 'warmup').slice(0, Math.max(1, left));
                    it.sets = done;
                    const arr = d.activeWorkout.exercises;
                    arr.splice(arr.indexOf(it) + 1, 0, { ...fresh, ...swapped, sets: [...warm, ...work], group: it.group || null });
                  });
                  toast(`Swapped to ${c.name}`);
                  onClose();
                }}
              >
                <span className="text-sub font-semibold">{c.name}</span>
                <span className="text-cap text-label2">{c.primary.map((m) => MUSCLES[m]?.label).join(', ')}</span>
              </button>
            </li>
          ))}
        </ul>
        {!options.length && <p className="text-foot text-label2">No alternatives with this gym&rsquo;s equipment.</p>}
      </Sheet>
    );
  }

  const move = (dir) =>
    updateMasterState((d) => {
      const arr = d.activeWorkout.exercises;
      const j = i + dir;
      if (j < 0 || j >= arr.length) return;
      moveExercise(arr, i, j);
    });

  return (
    <Sheet open onClose={onClose} title={ex?.name || 'Exercise'}>
      <div className="space-y-2">
        <div className="grid grid-cols-2 gap-2">
          <Button icon={ArrowUp} onClick={() => move(-1)} disabled={i === 0}>
            Move up
          </Button>
          <Button icon={ArrowDown} onClick={() => move(1)} disabled={i === w.exercises.length - 1}>
            Move down
          </Button>
        </div>
        <Button
          full
          icon={Link2}
          disabled={i === w.exercises.length - 1}
          onClick={() => {
            updateMasterState((d) => {
              const arr = d.activeWorkout.exercises;
              const a = arr[i];
              const b = arr[i + 1];
              if (a.group && b.group === a.group) {
                b.group = null;
                if (!arr.some((x, k) => k !== i && x.group === a.group)) a.group = null;
              } else {
                const g = a.group || uid();
                a.group = g;
                b.group = g;
              }
            });
            onClose();
          }}
        >
          {item.group && w.exercises[i + 1]?.group === item.group ? 'Unlink superset' : 'Superset with next exercise'}
        </Button>
        <div className="rounded-2xl bg-pill p-3">
          <p className="mb-2 text-foot text-label2">Rest between sets</p>
          <div className="grid grid-cols-4 gap-1.5">
            {REST_CHOICES.map((r) => (
              <Chip
                key={r}
                active={item.rest === r}
                onClick={() =>
                  updateMasterState((d) => {
                    d.activeWorkout.exercises.find((x) => x.uid === item.uid).rest = r;
                  })
                }
              >
                {r >= 120 ? `${r / 60}m` : `${r}s`}
              </Chip>
            ))}
          </div>
        </div>
        <Button
          full
          variant="danger"
          icon={Trash2}
          onClick={async () => {
            const n = w.exercises[i]?.sets.filter((s) => s.done).length;
            if (n && !(await confirmAsk({ title: `Remove ${ex?.name}?`, message: `The ${n} ${n === 1 ? 'set' : 'sets'} you logged on it will be deleted.`, confirm: 'Remove', danger: true }))) return;
            updateMasterState((d) => {
              d.activeWorkout.exercises = d.activeWorkout.exercises.filter((x) => x.uid !== item.uid);
            });
            onClose();
          }}
        >
          Remove from workout
        </Button>
      </div>
    </Sheet>
  );
}

function FinishSheet({ open, onClose }) {
  const { state, updateMasterState } = useStore();
  const { stopRest, go } = useUI();
  const w = state.activeWorkout;
  // Started from a saved workout: offer to update it instead of saving a copy.
  const fromSaved = w?.templateId ? state.templates.find((t) => t.id === w.templateId) : null;
  const [asTemplate, setAsTemplate] = useState(false);
  const [fav, setFav] = useState(false);
  const [name, setName] = useState('');
  if (!open || !w) return <Sheet open={false} onClose={onClose} title="" />;

  const ended = new Date();
  const trimmed = { ...w, endedAt: ended.toISOString(), exercises: w.exercises.map((it) => ({ ...it, sets: it.sets.filter((s) => s.done) })).filter((it) => it.sets.length) };
  const mins = Math.round((ended - new Date(w.startedAt)) / 60000);
  const vol = workoutVolume(trimmed);
  const prs = trimmed.exercises.flatMap((it) => {
    const set = new Set(it.sets.flatMap((s) => s.prs || []));
    return [...set].map((p) => ({ ex: getExercise(it.exId, state.customExercises)?.name, p }));
  });
  const muscles = [...new Set(trimmed.exercises.flatMap((it) => getExercise(it.exId, state.customExercises)?.primary || []))];
  const kcal = estimateCalories(trimmed, latestWeight(state));
  const sets = trimmed.exercises.reduce((a, it) => a + it.sets.length, 0);
  const plannedSets = w.exercises.reduce((a, it) => a + it.sets.filter((s) => s.type !== 'warmup').length, 0);
  const preview = { ...trimmed, prCount: prs.length, plannedSets };
  const sc = workoutScore({ ...state, workouts: [...state.workouts] }, preview);
  const bonus = Math.round(sc.score / 5);

  const save = () => {
    updateMasterState((d) => {
      const fin = { ...trimmed, prCount: prs.length, volume: vol, kcal, durationMin: mins, plannedSets };
      d.workouts.push(fin);
      if (asTemplate && fromSaved) {
        const t = d.templates.find((x) => x.id === fromSaved.id);
        if (t) t.exercises = templateFrom(t.name, w.exercises).exercises;
      } else if (asTemplate) {
        const t = templateFrom(name.trim() || w.title, w.exercises, { fav });
        d.templates.push(t);
        fin.templateId = t.id;
      }
      d.activeWorkout = null;
    });
    stopRest();
    toast(`${sc.score >= 78 ? '🔥' : '💪'} ${sc.label}! Score ${sc.score}. +${50 + prs.length * 20 + bonus} XP${prs.length ? ` with ${prs.length} PR${prs.length > 1 ? 's' : ''}` : ''}`, trimmed.exercises.length > 1 ? { duration: 6500, action: { label: 'Stretch', onClick: () => startMobility(stretchFor(w.splitDay)) } } : {});
    onClose();
    go('train', 'workout');
  };

  return (
    <Sheet open onClose={onClose} title="Finish workout" footer={<Button variant="vital" full size="lg" onClick={save} disabled={!sets}>{sets ? 'Save workout' : 'Log at least one set'}</Button>}>
      <div className="space-y-4">
        {sets > 0 && (
          <div className="rounded-[20px] bg-vital/10 p-3">
            <div className="flex items-center gap-3">
              <p className="font-round text-[44px] font-bold leading-none tabular-nums text-vital">{sc.score}</p>
              <div>
                <p className="text-headline">{sc.label}</p>
                <p className="text-cap text-label2">Workout score · +{bonus} bonus XP</p>
              </div>
            </div>
            <ul className="mt-2 space-y-0.5 text-cap text-label2">
              {sc.parts.map((p) => (
                <li key={p.key} className="flex justify-between gap-2">
                  <span>
                    {p.label}: {p.note}
                  </span>
                  <span className="shrink-0 font-round tabular-nums text-white">
                    {p.pts}/{p.max}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="grid grid-cols-2 gap-2">
          <Big label="Duration" value={mins} unit="min" />
          <Big label="Volume" value={fmt(vol)} unit="lb" />
          <Big label="Sets" value={sets} />
          <Big label="Est. calories" value={fmt(kcal)} unit="kcal" />
        </div>
        {prs.length > 0 && (
          <div className="rounded-[20px] bg-ember/10 p-3">
            <p className="mb-1 flex items-center gap-1.5 text-sub font-semibold text-ember">
              <Trophy size={16} aria-hidden /> Personal records
            </p>
            <ul className="space-y-0.5 text-foot">
              {prs.map((x, k) => (
                <li key={k}>
                  {x.ex}: {x.p.toLowerCase()}
                </li>
              ))}
            </ul>
          </div>
        )}
        {muscles.length > 0 && (
          <div>
            <p className="mb-1.5 text-foot font-semibold text-label2">Muscles worked</p>
            <div className="flex flex-wrap gap-1.5">
              {muscles.map((m) => (
                <span key={m} className="rounded-full bg-pill px-3 py-1 text-foot">
                  {MUSCLES[m]?.label}
                </span>
              ))}
            </div>
          </div>
        )}
        <div className="flex items-center justify-between rounded-2xl bg-pill pl-4">
          <div className="py-2 pr-2">
            <p className="text-body">{fromSaved ? `Update ${fromSaved.name}` : 'Save to My workouts'}</p>
            <p className="text-cap text-label2">{fromSaved ? 'Keep today’s exercises and set counts for next time' : 'Start it again in one tap'}</p>
          </div>
          <Toggle checked={asTemplate} onChange={setAsTemplate} label={fromSaved ? `Update ${fromSaved.name}` : 'Save to My workouts'} />
        </div>
        {asTemplate && !fromSaved && (
          <>
            <Field label="Name">
              <TextInput value={name} onChange={(e) => setName(e.target.value)} placeholder={w.title} maxLength={40} />
            </Field>
            <div className="flex items-center justify-between rounded-2xl bg-pill pl-4">
              <span className="flex items-center gap-2 text-body">
                <Star size={17} className={fav ? 'text-ember' : 'text-label2'} fill={fav ? '#FF9F0A' : 'none'} aria-hidden /> Favorite
              </span>
              <Toggle checked={fav} onChange={setFav} label="Favorite" />
            </div>
          </>
        )}
      </div>
    </Sheet>
  );
}

function Big({ label, value, unit }) {
  return (
    <div className="rounded-2xl bg-pill p-3">
      <p className="text-cap text-label2">{label}</p>
      <p className="font-round text-[26px] font-bold tabular-nums">
        {value}
        {unit && <span className="ml-1 text-foot text-label2">{unit}</span>}
      </p>
    </div>
  );
}
