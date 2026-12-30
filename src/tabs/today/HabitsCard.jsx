import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Repeat, Plus, Minus, Pencil, Trash2, Flame, SkipForward, Pause, Play, Check, Award } from 'lucide-react';
import { useOpenItem } from '../../lib/openItem.js';
import { useStore, ensureDay } from '../../state/store.jsx';
import { Card, CardHeader, IconBtn, Sheet, Field, TextInput, NumInput, Button, Segmented, Empty, Select, ProgressBar, confirmAsk, toast, cx } from '../../components/ui.jsx';
import { SwipeRow, haptic, withUndo } from '../../components/gestures.jsx';
import { ContributionGrid } from '../../components/charts.jsx';
import { iconFor, HABIT_ICON_CHOICES } from '../../components/icons.js';
import { activeHabits, habitDue, habitSkipped, habitStatus, habitWeekCount, habitsDone, habitStreak, habitTotal, nextMark, HABIT_MARKS } from '../../state/derive.js';
import { DayDots } from '../../components/RepeatPicker.jsx';
import { DOW_SHORT } from '../../lib/recur.js';
import { fmt, todayKey, uid } from '../../lib/util.js';

const scheduleText = (h) => (h.paused ? 'Paused' : h.days?.length ? [...h.days].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map((x) => DOW_SHORT[x]).join(', ') : h.perWeek ? `${h.perWeek} times a week` : 'Every day');

const LINK_LABEL = {
  protein: 'Auto: from your food log',
  steps: 'Auto: from your steps',
  workout: 'Auto: from logged workouts, or check it for a recovery day',
  water: 'Auto: from the water button',
  sleep: 'Auto: from your sleep',
  focus: 'Auto: from the focus timer',
};

export function HabitsCard() {
  const { state, updateMasterState } = useStore();
  const today = todayKey();
  // Expected today (or already done) first, days off after.
  const onToday = (h) => habitDue(state, today, h) || habitStatus(state, today, h).done;
  const habits = [...activeHabits(state)].sort((a, b) => Number(onToday(b)) - Number(onToday(a)));
  const summary = habitsDone(state, today);
  const [editing, setEditing] = useState(null);
  const [detail, setDetail] = useState(null);
  useOpenItem('habit', (id) => setDetail(state.habits.find((x) => x.id === id) || null));

  const gridValue = useMemo(() => {
    const cache = {};
    return (k) => {
      if (!(k in cache)) {
        const { done, total } = habitsDone(state, k);
        cache[k] = total ? done / total : 0;
      }
      return cache[k];
    };
  }, [state]);

  const toggle = (h) => {
    const n = habitTotal(state, h) + 1;
    if (!habitStatus(state, today, h).done && HABIT_MARKS.includes(n)) toast(`🎖️ ${h.name}: you’ve now done this ${fmt(n)} times`);
    updateMasterState((d) => {
      const day = ensureDay(d, today);
      if (day.habits[h.id] === true) delete day.habits[h.id];
      else day.habits[h.id] = true;
    });
  };

  const bump = (h, delta) =>
    updateMasterState((d) => {
      const day = ensureDay(d, today);
      if (h.link === 'water') day.waterOz = Math.max(0, (day.waterOz || 0) + delta);
      else day.habits[h.id] = Math.max(0, (Number(day.habits[h.id]) || 0) + delta);
    });

  const skipToday = (h) =>
    updateMasterState((d) => {
      const day = ensureDay(d, today);
      day.skips = day.skips || {};
      if (day.skips[h.id]) delete day.skips[h.id];
      else day.skips[h.id] = true;
    });
  const pauseHabit = (h) =>
    updateMasterState((d) => {
      const x = d.habits.find((y) => y.id === h.id);
      if (!x) return;
      if (x.paused) {
        x.pauses = [...(x.pauses || []), [x.paused, today]];
        x.paused = null;
      } else x.paused = today;
    });

  return (
    <Card>
      <CardHeader
        icon={Repeat}
        tone="text-vital"
        title="Habits"
        sub={`${summary.done} of ${summary.total} done today`}
        action={<IconBtn icon={Plus} label="Add habit" onClick={() => setEditing({ new: true })} />}
      />
      {habits.length ? (
        <ul className="space-y-1.5">
          {habits.map((h) => {
            const st = habitStatus(state, today, h);
            const Icon = iconFor(h.icon);
            const isCount = h.kind === 'count' && (h.link === 'water' || !h.link);
            const progress = st.target ? Math.min(1, (st.value || 0) / st.target) : st.done ? 1 : 0;
            return (
              <SwipeRow
                key={h.id}
                title={h.name}
                innerClassName={cx('relative overflow-hidden rounded-2xl bg-pill', !onToday(h) && 'opacity-60')}
                onEdit={() => setEditing(h)}
                editLabel="Edit habit"
                onDelete={() => withUndo(updateMasterState, `Deleted “${h.name}”`, (d) => {
                  const x = d.habits.find((y) => y.id === h.id);
                  if (x) x.archived = true;
                })}
                actions={h.paused ? [] : [{ label: habitSkipped(state, today, h) ? 'Unskip' : 'Skip today', icon: SkipForward, color: '#636366', onClick: () => skipToday(h) }]}
                menu={[
                  { label: 'Details and streak', icon: Flame, onClick: () => setDetail(h) },
                  ...(h.paused ? [] : [{ label: habitSkipped(state, today, h) ? 'Undo skip' : 'Skip today', icon: SkipForward, onClick: () => skipToday(h) }]),
                  { label: h.paused ? 'Resume' : 'Pause', icon: h.paused ? Play : Pause, onClick: () => pauseHabit(h) },
                ]}
              >
                {st.target != null && st.value != null && <span aria-hidden className="absolute inset-y-0 left-0 bg-vital/[0.12] transition-[width] duration-500" style={{ width: `${progress * 100}%` }} />}
                <div className="relative flex items-center gap-1 pr-1">
                  {isCount ? (
                    <IconBtn icon={Minus} label={`Less ${h.name}`} filled={false} onClick={() => bump(h, -(h.step || 1))} />
                  ) : (
                    <HoldCheck done={st.done} onDone={() => toggle(h)} label={`${h.name} ${st.done ? 'done' : 'not done'}`} />
                  )}
                  <button type="button" onClick={() => setDetail(h)} className="flex min-h-[52px] min-w-0 flex-1 items-center gap-2.5 text-left">
                    <Icon size={18} className={st.done ? 'text-vital' : 'text-label2'} aria-hidden />
                    <span className="min-w-0 flex-1">
                      <span className={cx('block truncate text-body', st.done && 'text-white')}>{h.name}</span>
                      {(h.days?.length > 0 || h.perWeek > 0 || h.paused || habitSkipped(state, today, h)) && (
                        <span className="block text-cap text-label2">{h.paused ? 'Paused' : habitSkipped(state, today, h) ? 'Skipped today' : h.perWeek ? `${habitWeekCount(state, today, h)} of ${h.perWeek} this week` : scheduleText(h)}</span>
                      )}
                      {st.value != null && st.target != null && (
                        <span className="font-round text-cap tabular-nums text-label2">
                          {fmt(st.value, 1)} / {fmt(st.target)} {h.unit}
                        </span>
                      )}
                    </span>
                    {(habitTotal(state, h) > 0 || habitStreak(state, h) > 1) && (
                      <span className="shrink-0 pr-2 text-right font-round text-cap leading-4 tabular-nums">
                        {habitStreak(state, h) > 1 && (
                          <span className="flex items-center justify-end gap-0.5 text-ember" aria-label={`${habitStreak(state, h)} in a row`}>
                            <Flame size={12} aria-hidden />
                            {habitStreak(state, h)}
                          </span>
                        )}
                        {habitTotal(state, h) > 0 && (
                          <span className="block text-label2" aria-label={`Done ${habitTotal(state, h)} times ever`}>
                            {fmt(habitTotal(state, h))} total
                          </span>
                        )}
                      </span>
                    )}
                  </button>
                  {isCount && <HoldAdd label={`Add ${h.step || 1} ${h.unit}`} fill={st.target && !st.done ? st.target - (st.value || 0) : 0} onAdd={() => bump(h, h.step || 1)} onFill={(n) => bump(h, n)} />}
                </div>
              </SwipeRow>
            );
          })}
        </ul>
      ) : (
        <Empty icon={Repeat} title="No habits yet" text="Add the few things you want to do every day." />
      )}

      <div className="mt-4">
        <p className="mb-2 px-1 text-foot font-semibold text-label2">Last 12 weeks</p>
        <ContributionGrid valueFor={gridValue} weeks={12} label="Habit completion over the last 12 weeks" />
      </div>

      <HabitEditor habit={editing} onClose={() => setEditing(null)} />
      <HabitDetail habit={detail} onClose={() => setDetail(null)} onEdit={(h) => { setDetail(null); setEditing(h); }} />
    </Card>
  );
}

const HOLD_MS = 550;

// Press and hold until the ring closes. Letting go early does nothing, so a
// brush of the thumb can't log a habit. onTap: what a quick tap does instead.
function useHold({ onHold, onTap, enabled = true }) {
  const [holding, setHolding] = useState(false);
  const t = useRef(null);
  const at = useRef(null);
  const swallow = useRef(false);
  const stop = () => {
    clearTimeout(t.current);
    t.current = null;
    setHolding(false);
  };
  useEffect(() => () => clearTimeout(t.current), []);
  return {
    holding,
    props: {
      onPointerDown: (e) => {
        swallow.current = false;
        if (!enabled || (e.pointerType === 'mouse' && e.button !== 0)) return;
        e.stopPropagation(); // the row's own hold menu stays out of it
        at.current = { x: e.clientX, y: e.clientY };
        setHolding(true);
        t.current = setTimeout(() => {
          swallow.current = true;
          stop();
          haptic('success');
          onHold();
        }, HOLD_MS);
      },
      onPointerMove: (e) => {
        if (t.current && Math.hypot(e.clientX - at.current.x, e.clientY - at.current.y) > 12) stop();
      },
      onPointerUp: stop,
      onPointerCancel: stop,
      onPointerLeave: stop,
      onContextMenu: (e) => {
        e.preventDefault();
        e.stopPropagation();
      },
      // detail 0 = keyboard or VoiceOver, where holding isn't possible.
      onClick: (e) => {
        if (swallow.current) {
          swallow.current = false;
          return;
        }
        onTap(e.detail === 0);
      },
    },
  };
}

function HoldRing({ holding, size = 30 }) {
  const c = 2 * Math.PI * 13;
  return (
    <svg width={size} height={size} viewBox="0 0 30 30" className="pointer-events-none absolute -rotate-90" aria-hidden>
      <circle cx="15" cy="15" r="13" fill="none" stroke="#30D158" strokeWidth="3" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={holding ? 0 : c} style={{ transition: holding ? `stroke-dashoffset ${HOLD_MS}ms linear` : 'stroke-dashoffset .15s ease-out', opacity: holding ? 1 : 0 }} />
    </svg>
  );
}

function HoldCheck({ done, onDone, label }) {
  const [hint, setHint] = useState(false);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  const { holding, props } = useHold({
    enabled: !done,
    onHold: onDone,
    onTap: (assistive) => {
      if (done || assistive) return onDone();
      setHint(true);
      clearTimeout(timer.current);
      timer.current = setTimeout(() => setHint(false), 1300);
      return undefined;
    },
  });
  return (
    <button type="button" aria-pressed={done} aria-label={label} {...props} className="relative grid h-11 w-11 shrink-0 touch-manipulation select-none place-items-center [-webkit-touch-callout:none]">
      <span className={cx('grid h-[26px] w-[26px] place-items-center rounded-full border-2 transition-transform duration-200', done ? 'animate-[pop_.35s_ease-out] border-vital bg-vital text-black' : holding ? 'scale-90 border-transparent bg-vital/25' : 'border-white/30')}>{done && <Check size={16} strokeWidth={3.2} aria-hidden />}</span>
      <HoldRing holding={holding} />
      {hint && <span className="pointer-events-none absolute left-11 z-10 animate-[fade-in_.15s_ease-out] whitespace-nowrap rounded-full bg-[rgb(58,58,68)] px-3 py-1.5 text-cap font-semibold">Hold to check off</span>}
    </button>
  );
}

// Tap adds one step; hold fills the rest of today's goal.
function HoldAdd({ label, fill, onAdd, onFill }) {
  const { holding, props } = useHold({ enabled: fill > 0, onHold: () => onFill(fill), onTap: onAdd });
  return (
    <button type="button" aria-label={label} title={fill > 0 ? 'Hold to finish the goal' : label} {...props} className="relative grid h-11 w-11 shrink-0 touch-manipulation select-none place-items-center rounded-full bg-pill text-vital transition-transform active:scale-[0.94] [-webkit-touch-callout:none]">
      <Plus size={18} strokeWidth={2.2} aria-hidden />
      <HoldRing holding={holding} size={42} />
    </button>
  );
}

function HabitDetail({ habit, onClose, onEdit }) {
  const { state, updateMasterState } = useStore();
  if (!habit) return <Sheet open={false} onClose={onClose} title="" />;
  const Icon = iconFor(habit.icon);
  const valueFor = (k) => (habitStatus(state, k, habit).done ? 1 : 0);
  let done30 = 0;
  for (let i = 0; i < 30; i++) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    if (habitStatus(state, k, habit).done) done30++;
  }
  const today = todayKey();
  const live = state.habits.find((h) => h.id === habit.id) || habit;
  const skipped = habitSkipped(state, today, live);
  const skip = () => {
    updateMasterState((d) => {
      const day = ensureDay(d, today);
      day.skips = day.skips || {};
      if (day.skips[habit.id]) delete day.skips[habit.id];
      else day.skips[habit.id] = true;
    });
  };
  const pause = () =>
    updateMasterState((d) => {
      const h = d.habits.find((x) => x.id === habit.id);
      if (!h) return;
      if (h.paused) {
        h.pauses = [...(h.pauses || []), [h.paused, today]];
        h.paused = null;
      } else h.paused = today;
    });
  return (
    <Sheet open onClose={onClose} title={habit.name}>
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <span className="grid h-12 w-12 place-items-center rounded-full bg-vital/15 text-vital">
            <Icon size={22} aria-hidden />
          </span>
          <p className="flex-1 text-foot text-label2">{LINK_LABEL[habit.link] || (habit.kind === 'count' ? `Count goal: ${habit.target} ${habit.unit}` : 'Check it off each day')}</p>
        </div>
        <LifetimeCount habit={live} />
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-2xl bg-pill p-3">
            <p className="text-cap text-label2">Current streak</p>
            <p className="font-round text-[26px] font-bold tabular-nums">{habitStreak(state, live)} {live.perWeek ? 'weeks' : 'days'}</p>
          </div>
          <div className="rounded-2xl bg-pill p-3">
            <p className="text-cap text-label2">Last 30 days</p>
            <p className="font-round text-[26px] font-bold tabular-nums">{Math.round((done30 / 30) * 100)}%</p>
          </div>
        </div>
        <ContributionGrid valueFor={valueFor} weeks={16} label={`${habit.name} over the last 16 weeks`} />
        <p className="px-1 text-foot text-label2">{scheduleText(live)}. Days off, skipped and paused days never break a streak.</p>
        <div className="grid grid-cols-2 gap-2">
          <Button icon={SkipForward} onClick={skip} disabled={!!live.paused}>
            {skipped ? 'Undo skip' : 'Skip today'}
          </Button>
          <Button icon={live.paused ? Play : Pause} onClick={pause}>
            {live.paused ? 'Resume' : 'Pause'}
          </Button>
        </div>
        <Button full icon={Pencil} onClick={() => onEdit(habit)}>
          Edit habit
        </Button>
      </div>
    </Sheet>
  );
}

// Every time you've ever done it. Streaks can break; this only goes up.
function LifetimeCount({ habit }) {
  const { state } = useStore();
  const n = habitTotal(state, habit);
  const next = nextMark(n);
  const last = [...HABIT_MARKS].reverse().find((x) => x <= n) || 0;
  return (
    <div className="rounded-[20px] bg-vital/10 p-4">
      <div className="flex items-center gap-3">
        <p className="font-round text-[44px] font-bold leading-none tabular-nums text-vital">{fmt(n)}</p>
        <p className="flex-1 text-sub">{n ? <>You&rsquo;ve done this {n === 1 ? 'once' : `${fmt(n)} times`}. <span className="text-label2">A missed day can&rsquo;t take that away.</span></> : <>Your first one starts the count. <span className="text-label2">It only ever goes up.</span></>}</p>
        {n >= 10 && <Award size={26} className="shrink-0 text-[#FFD60A]" aria-hidden />}
      </div>
      <div className="mt-3">
        <ProgressBar value={n - last} max={next - last} color="#30D158" height={6} label={`Progress to ${next} times`} />
      </div>
      <p className="mt-1.5 text-cap text-label2">
        {next - n} more to {fmt(next)}
      </p>
    </div>
  );
}

function HabitEditor({ habit, onClose }) {
  const { updateMasterState } = useStore();
  const [f, setF] = useState(null);
  const key = habit ? habit.id || 'new' : null;
  React.useEffect(() => {
    if (!habit) return setF(null);
    setF({ name: habit.name || '', icon: habit.icon || 'Check', kind: habit.kind || 'check', target: habit.target ?? 8, unit: habit.unit || '', step: habit.step || 1, sched: habit.days?.length ? 'days' : habit.perWeek ? 'week' : 'daily', days: habit.days || [1, 3, 5], perWeek: habit.perWeek || 3 });
    return undefined;
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!habit || !f) return <Sheet open={false} onClose={onClose} title="" />;
  const linked = !!habit.link;

  const save = () => {
    if (!f.name.trim()) return;
    updateMasterState((d) => {
      const data = { name: f.name.trim(), icon: f.icon, days: f.sched === 'days' && f.days.length && f.days.length < 7 ? f.days : null, perWeek: f.sched === 'week' ? Math.min(6, Math.max(1, Math.round(f.perWeek || 1))) : null };
      if (!linked) Object.assign(data, { kind: f.kind, target: f.kind === 'count' ? Number(f.target) || 1 : null, unit: f.kind === 'count' ? f.unit : '', step: Number(f.step) || 1 });
      else if (habit.kind === 'count' || habit.link === 'sleep') Object.assign(data, { target: Number(f.target) || habit.target });
      if (habit.new) d.habits.push({ id: uid(), link: null, archived: false, ...data });
      else Object.assign(d.habits.find((h) => h.id === habit.id), data);
    });
    onClose();
  };

  const remove = async () => {
    const ok = await confirmAsk({ title: `Delete “${habit.name}”?`, message: 'It disappears from your list. Past check-ins stay in your saved data and exports.', confirm: 'Delete', danger: true });
    if (!ok) return;
    updateMasterState((d) => {
      const h = d.habits.find((x) => x.id === habit.id);
      if (h) h.archived = true;
    });
    onClose();
  };

  return (
    <Sheet
      open
      onClose={onClose}
      title={habit.new ? 'New habit' : 'Edit habit'}
      footer={
        <div className="flex gap-3">
          {!habit.new && <IconBtn icon={Trash2} label="Delete habit" tone="text-flare" onClick={remove} />}
          <Button variant="primary" full onClick={save} disabled={!f.name.trim()}>
            Save
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <Field label="Name">
          <TextInput value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="e.g. Read 10 pages" />
        </Field>
        <div>
          <p className="mb-1.5 text-foot font-medium text-label2">Icon</p>
          <div className="grid grid-cols-6 gap-2">
            {HABIT_ICON_CHOICES.map((n) => {
              const I = iconFor(n);
              return (
                <button key={n} type="button" aria-label={n} aria-pressed={f.icon === n} onClick={() => setF({ ...f, icon: n })} className={cx('grid h-11 place-items-center rounded-xl', f.icon === n ? 'bg-vital/25 text-vital' : 'bg-pill text-label2')}>
                  <I size={18} aria-hidden />
                </button>
              );
            })}
          </div>
        </div>
        <div className="space-y-2">
          <Segmented
            label="How often"
            value={f.sched}
            onChange={(v) => setF({ ...f, sched: v })}
            options={[
              { value: 'daily', label: 'Every day' },
              { value: 'days', label: 'Some days' },
              { value: 'week', label: 'Per week' },
            ]}
          />
          {f.sched === 'days' && <DayDots value={f.days} onChange={(days) => setF({ ...f, days })} />}
          {f.sched === 'week' && <NumInput value={f.perWeek} onChange={(v) => setF({ ...f, perWeek: v })} suffix="times" aria-label="Times a week" />}
        </div>
        {linked ? (
          <>
            <p className="rounded-2xl bg-pill p-3 text-foot text-label2">{LINK_LABEL[habit.link]}</p>
            {(habit.kind === 'count' || habit.link === 'sleep') && (
              <Field label={`Daily target (${habit.unit})`}>
                <NumInput value={f.target} onChange={(v) => setF({ ...f, target: v })} />
              </Field>
            )}
          </>
        ) : (
          <>
            <Segmented
              label="Habit type"
              value={f.kind}
              onChange={(v) => setF({ ...f, kind: v })}
              options={[
                { value: 'check', label: 'Yes / no' },
                { value: 'count', label: 'Count goal' },
              ]}
            />
            {f.kind === 'count' && (
              <div className="grid grid-cols-3 gap-2">
                <Field label="Target">
                  <NumInput value={f.target} onChange={(v) => setF({ ...f, target: v })} />
                </Field>
                <Field label="Unit">
                  <TextInput value={f.unit} onChange={(e) => setF({ ...f, unit: e.target.value })} placeholder="pages" />
                </Field>
                <Field label="+ per tap">
                  <NumInput value={f.step} onChange={(v) => setF({ ...f, step: v })} />
                </Field>
              </div>
            )}
          </>
        )}
      </div>
    </Sheet>
  );
}
