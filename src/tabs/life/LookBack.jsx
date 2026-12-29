// Life › Agenda › Look back: a month calendar where any day opens to show
// everything logged on it, with quick ways to fix or add to that day.
import React, { useMemo, useRef, useState } from 'react';
import { CalendarSearch, ChevronLeft, ChevronRight, Dumbbell, Utensils, Repeat, Smile, ListTodo, NotebookPen, CalendarDays, Check, Wine } from 'lucide-react';
import { useOpenItem } from '../../lib/openItem.js';
import { useStore, ensureDay, getDay } from '../../state/store.jsx';
import { useUI } from '../../state/ui.jsx';
import { Card, CardHeader, Button, IconBtn, Segmented, ProgressBar, cx } from '../../components/ui.jsx';
import { haptic } from '../../components/gestures.jsx';
import { MOODS } from '../today/CheckinCard.jsx';
import { openFuelOn } from '../today/FuelCard.jsx';
import { dayName } from '../today/FoodSheets.jsx';
import { WorkoutDetail } from '../train/TrainTab.jsx';
import { activeHabits, dayHasData, dayTotals, finishedWorkouts, focusMinutesOn, habitDue, habitStatus, habitsDone, targets, tasksOn, workoutVolume, workoutsOn } from '../../state/derive.js';
import { getExercise } from '../../data/exercises.js';
import { alcoholOn, fmtDrinks, isDrink } from '../../lib/alcohol.js';
import { calendarEvents, eventsOn } from '../../lib/calendar.js';
import { EASE_REASONS, easeOn } from '../../lib/ease.js';
import { addDays, fmt, fmtTime, parseKey, todayKey } from '../../lib/util.js';
import { EventLine } from './agendaParts.jsx';

const COLORS = { workouts: '#0A84FF', food: '#30D158', habits: '#BF5AF2' };
const monthOf = (k) => k.slice(0, 7);
const shiftMonth = (m, n) => {
  const [y, mo] = m.split('-').map(Number);
  const d = new Date(y, mo - 1 + n, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
};

// What one square needs to know about its day.
function dayMarks(state, k, trained) {
  const day = state.days[k];
  const h = habitsDone(state, k);
  return {
    workouts: trained.get(k) || 0,
    kcal: day?.food?.length ? dayTotals(day).kcal : 0,
    habits: h.total ? h.done / h.total : 0,
    mood: day?.mood || null,
    eased: !!easeOn(state, k),
  };
}

export function LookBackView() {
  const { state } = useStore();
  const m = state.settings.enabledModules;
  const today = todayKey();
  const [picked, setPicked] = useState(today);
  const [month, setMonth] = useState(monthOf(today));
  const [show, setShow] = useState('all');
  const swipe = useRef(null);
  const detail = useRef(null);
  useOpenItem('day', (k) => {
    setPicked(k);
    setMonth(monthOf(k));
    setTimeout(() => detail.current?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 300);
  });

  const trained = useMemo(() => {
    const t = new Map();
    for (const w of finishedWorkouts(state)) t.set(w.date, (t.get(w.date) || 0) + 1);
    return t;
  }, [state.workouts]); // eslint-disable-line react-hooks/exhaustive-deps
  const cells = useMemo(() => {
    const first = parseKey(`${month}-01`);
    const n = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    const pad = (first.getDay() + 6) % 7;
    return [...Array(pad).fill(null), ...Array.from({ length: n }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`)].map((k) => k && { k, ...dayMarks(state, k, trained) });
  }, [state, month, trained]);

  const views = [['all', 'All'], (m.fitbodWorkouts || m.runCoach) && ['workouts', 'Train'], m.macrosAndMFP && ['food', 'Food'], m.habitHeatmaps && ['habits', 'Habits'], m.daylioAndBearable && ['mood', 'Mood']].filter(Boolean);
  const go = (k) => {
    if (k > today) return;
    haptic();
    setPicked(k);
    setMonth(monthOf(k));
  };
  // On a small screen the day sits below the calendar: bring it up when you pick one.
  const reveal = () => {
    const top = detail.current?.getBoundingClientRect().top;
    if (top > window.innerHeight * 0.55) window.scrollBy({ top: top - window.innerHeight * 0.3, behavior: 'smooth' });
  };
  const turn = (n) => {
    const to = shiftMonth(month, n);
    if (to > monthOf(today)) return;
    setMonth(to);
  };
  const live = cells.filter((c) => c && c.k <= today);
  const line = {
    all: `${live.filter((c) => c.workouts || c.kcal || c.habits || c.mood).length} days with something logged`,
    workouts: `${live.filter((c) => c.workouts).length} training days`,
    food: `${live.filter((c) => c.kcal).length} days with food logged`,
    habits: `${live.filter((c) => c.habits >= 1).length} days with every habit done`,
    mood: `${live.filter((c) => c.mood >= 4).length} good or great days`,
  }[show];

  return (
    <>
      <Card>
        <CardHeader icon={CalendarSearch} tone="text-signal" title="Look back" sub="Tap a day to see everything from it" />
        {views.length > 2 && <Segmented label="Show on the calendar" size="sm" value={show} onChange={setShow} options={views.map(([value, label]) => ({ value, label }))} />}
        <div className="mt-2 flex items-center justify-between">
          <IconBtn icon={ChevronLeft} label="Previous month" filled={false} onClick={() => turn(-1)} />
          <p className="text-sub font-semibold" aria-live="polite">
            {parseKey(`${month}-01`).toLocaleString('en-US', { month: 'long', year: 'numeric' })}
          </p>
          <IconBtn icon={ChevronRight} label="Next month" filled={false} disabled={month >= monthOf(today)} className="disabled:opacity-30" onClick={() => turn(1)} />
        </div>
        <div
          className="grid touch-pan-y grid-cols-7 gap-1 text-center"
          onTouchStart={(e) => (swipe.current = { x: e.touches[0].clientX, y: e.touches[0].clientY })}
          onTouchEnd={(e) => {
            const s = swipe.current;
            swipe.current = null;
            const dx = s ? e.changedTouches[0].clientX - s.x : 0;
            if (s && Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(e.changedTouches[0].clientY - s.y) * 2) turn(dx > 0 ? -1 : 1);
          }}
        >
          {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
            <span key={i} className="pb-1 text-cap text-label3" aria-hidden>
              {d}
            </span>
          ))}
          {cells.map((c, i) => (c ? <DaySquare key={c.k} c={c} show={show} on={c.k === picked} today={today} target={show === 'food' && c.kcal ? targets(state, c.k).kcal : 0} onPick={() => { go(c.k); reveal(); }} /> : <span key={i} />))}
        </div>
        <div className="mt-2 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-cap text-label2">
          {show === 'all' ? (
            [['workouts', 'Workout'], ['food', 'Food'], ['habits', 'Habits']].map(([k, t]) => (
              <span key={k} className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full" style={{ background: COLORS[k] }} aria-hidden /> {t}
              </span>
            ))
          ) : show === 'food' ? (
            <span>Green is near your target, orange is over or well under</span>
          ) : null}
          <span>{line}</span>
        </div>
      </Card>
      <div ref={detail}>
        <DayCard k={picked} today={today} onMove={(n) => go(addDays(picked, n))} />
      </div>
    </>
  );
}

function DaySquare({ c, show, on, today, target, onPick }) {
  const future = c.k > today;
  let bg = null;
  if (show === 'workouts' && c.workouts) bg = `${COLORS.workouts}${c.workouts > 1 ? 'CC' : '80'}`;
  if (show === 'food' && c.kcal) bg = c.kcal > target * 1.1 || c.kcal < target * 0.75 ? '#FF9F0A70' : '#30D15880';
  if (show === 'habits' && c.habits) bg = `${COLORS.habits}${Math.round(40 + c.habits * 160).toString(16).padStart(2, '0')}`;
  if (show === 'mood' && c.mood) bg = `${MOODS.find((x) => x.v === c.mood)?.color}80`;
  const said = [c.workouts && `${c.workouts} ${c.workouts === 1 ? 'workout' : 'workouts'}`, c.kcal && `${fmt(c.kcal)} calories`, c.habits && `${Math.round(c.habits * 100)}% of habits`, c.mood && `mood ${MOODS.find((x) => x.v === c.mood)?.label}`, c.eased && 'easy day'].filter(Boolean).join(', ');
  return (
    <button
      type="button"
      disabled={future}
      aria-pressed={on}
      aria-label={`${dayName(c.k)}${said ? `: ${said}` : ', nothing logged'}`}
      onClick={onPick}
      className={cx('flex min-h-[46px] flex-col items-center justify-center gap-1 rounded-xl font-round text-sub tabular-nums transition active:scale-[0.94]', future ? 'text-label3 opacity-40' : 'text-white', on ? 'ring-2 ring-white' : c.k === today && 'ring-1 ring-white/40', !bg && !future && 'bg-white/[0.04]')}
      style={bg ? { background: bg } : undefined}
    >
      <span className={cx(on && 'font-bold')}>{Number(c.k.slice(8))}</span>
      {show === 'all' && (
        <span className="flex h-1.5 gap-[3px]" aria-hidden>
          {c.workouts > 0 && <i className="h-1.5 w-1.5 rounded-full" style={{ background: COLORS.workouts }} />}
          {c.kcal > 0 && <i className="h-1.5 w-1.5 rounded-full" style={{ background: COLORS.food }} />}
          {c.habits >= 0.5 && <i className="h-1.5 w-1.5 rounded-full" style={{ background: COLORS.habits }} />}
        </span>
      )}
    </button>
  );
}

function Part({ icon: Icon, color, title, side, children }) {
  return (
    <section className="mt-4">
      <div className="mb-1.5 flex min-h-[28px] items-center gap-2 px-1">
        <Icon size={15} style={{ color }} aria-hidden />
        <h4 className="flex-1 text-foot font-semibold">{title}</h4>
        <span className="font-round text-cap tabular-nums text-label2">{side}</span>
      </div>
      {children}
    </section>
  );
}

const setLine = (it, ex) => {
  const sets = (it.sets || []).filter((s) => s.done && s.type !== 'warmup');
  if (ex?.mode === 'cardio') {
    const s = sets[0] || {};
    return [s.distance && `${fmt(s.distance, 2)} mi`, s.minutes && `${fmt(s.minutes)} min`, s.kcal && `${fmt(s.kcal)} cal`].filter(Boolean).join(', ');
  }
  return sets.map((s) => (s.seconds ? `${s.seconds}s` : Number(s.weight) ? `${s.weight}×${s.reps}` : `${s.reps ?? 0} reps`)).join(', ');
};

function DayCard({ k, today, onMove }) {
  const { state, updateMasterState } = useStore();
  const { go } = useUI();
  const [open, setOpen] = useState(null);
  const m = state.settings.enabledModules;
  const day = getDay(state, k);
  const ws = workoutsOn(state, k);
  const tot = dayTotals(day);
  const t = targets(state, k);
  const drinks = alcoholOn(day);
  const foods = m.alcoholTracker !== false ? day.food.filter((f) => !isDrink(f)) : day.food;
  const habits = m.habitHeatmaps ? activeHabits(state).filter((h) => habitDue(state, k, h) || habitStatus(state, k, h).done || easeOn(state, k)) : [];
  const hd = habitsDone(state, k);
  const tasks = tasksOn(state, k).filter((x) => x.done);
  const focus = focusMinutesOn(state, k);
  const notes = [day.note, ...Object.values(day.prompts || {}).filter((x) => typeof x === 'string'), ...state.journal.filter((j) => j.date === k).map((j) => j.text)].filter(Boolean);
  const events = m.calendarSync ? eventsOn(calendarEvents(state, k, k), k) : [];
  const mood = MOODS.find((x) => x.v === day.mood);
  const ease = easeOn(state, k);
  const stats = [
    day.steps != null && ['Steps', fmt(day.steps)],
    day.sleep != null && ['Sleep', `${fmt(day.sleep, 1)} h`],
    day.weight != null && ['Weight', `${fmt(day.weight, 1)}`],
    day.waterOz > 0 && ['Water', `${fmt(day.waterOz)} oz`],
    focus > 0 && ['Focus', `${fmt(focus)} min`],
    mood && ['Mood', mood.label],
    day.energy && ['Energy', `${day.energy}/5`],
  ].filter(Boolean);

  const toggle = (h) => {
    const st = habitStatus(state, k, h);
    haptic(st.done ? 'light' : 'success');
    updateMasterState((d) => {
      const x = ensureDay(d, k);
      x.habits = x.habits || {};
      if (h.kind === 'count' && !h.link) x.habits[h.id] = st.done ? 0 : h.target || 1;
      else if (x.habits[h.id] === true) delete x.habits[h.id];
      else x.habits[h.id] = true;
    });
  };

  return (
    <Card>
      <div className="flex items-center">
        <IconBtn icon={ChevronLeft} label="Day before" filled={false} onClick={() => onMove(-1)} />
        <div className="flex-1 text-center">
          <h3 className="text-headline">{dayName(k)}</h3>
          {ease && <p className="text-cap text-label2">{EASE_REASONS[ease.reason]?.emoji} Easy day, streaks held</p>}
        </div>
        <IconBtn icon={ChevronRight} label="Day after" filled={false} disabled={k >= today} className="disabled:opacity-30" onClick={() => onMove(1)} />
      </div>

      {stats.length > 0 && (
        <div className="mt-2 grid grid-cols-3 gap-2">
          {stats.map(([label, v]) => (
            <div key={label} className="rounded-2xl bg-pill px-2 py-2 text-center">
              <p className="truncate font-round text-body font-bold tabular-nums">{v}</p>
              <p className="text-cap text-label2">{label}</p>
            </div>
          ))}
        </div>
      )}
      {!dayHasData(state, k) && <p className="mt-2 rounded-2xl bg-pill px-4 py-3 text-center text-foot text-label2">Nothing logged {k === today ? 'yet today' : 'this day'}. You can still add to it below.</p>}

      {ws.length > 0 && (
        <Part icon={Dumbbell} color={COLORS.workouts} title="Workouts" side="">
          <ul className="space-y-1.5">
            {ws.map((w) => {
              const vol = w.volume || workoutVolume(w);
              return (
                <li key={w.id}>
                  <button type="button" onClick={() => setOpen(w)} className="w-full rounded-2xl bg-pill px-3.5 py-2.5 text-left active:scale-[0.98]">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className="truncate text-sub font-semibold">{w.title}</span>
                      <span className="shrink-0 font-round text-cap tabular-nums text-label2">{[w.durationMin && `${w.durationMin} min`, vol > 0 && `${fmt(vol)} lb`, w.prCount > 0 && `${w.prCount} PR`].filter(Boolean).join(', ')}</span>
                    </span>
                    {(w.exercises || []).map((it, i) => {
                      const ex = getExercise(it.exId, state.customExercises);
                      const line = setLine(it, ex);
                      return line ? (
                        <span key={it.uid || i} className="mt-1 block text-cap text-label2">
                          <b className="font-semibold text-white/80">{ex?.name || 'Exercise'}</b> <span className="font-round tabular-nums">{line}</span>
                        </span>
                      ) : null;
                    })}
                  </button>
                </li>
              );
            })}
          </ul>
        </Part>
      )}

      {m.macrosAndMFP && (
        <Part icon={Utensils} color={COLORS.food} title="Food" side={day.food.length ? `${fmt(tot.kcal)} of ${fmt(t.kcal)} kcal` : ''}>
          {day.food.length > 0 && (
            <div className="rounded-2xl bg-pill px-3.5 py-2.5">
              <ProgressBar value={tot.kcal} max={t.kcal} color="#FFFFFF" height={6} over label="Calories eaten" />
              <p className="mt-1.5 font-round text-cap tabular-nums text-label2">
                Protein {fmt(tot.p)}/{fmt(t.protein)} g, carbs {fmt(tot.c)} g, fat {fmt(tot.f)} g
              </p>
              <ul className="mt-1.5 space-y-1">
                {foods.map((f) => (
                  <li key={f.id} className="flex justify-between gap-3 text-foot">
                    <span className="truncate">
                      {f.name}
                      {f.qty !== 1 ? ` ×${fmt(f.qty, 2)}` : ''}
                    </span>
                    <span className="shrink-0 font-round tabular-nums text-label2">{fmt(f.kcal * f.qty)}</span>
                  </li>
                ))}
                {m.alcoholTracker !== false && drinks.std > 0 && (
                  <li className="flex justify-between gap-3 text-foot">
                    <span className="flex items-center gap-1.5">
                      <Wine size={13} className="text-ember" aria-hidden /> {fmtDrinks(drinks.std)}
                    </span>
                    <span className="shrink-0 font-round tabular-nums text-label2">{fmt(drinks.kcal)}</span>
                  </li>
                )}
              </ul>
            </div>
          )}
          <Button
            size="sm"
            full
            className="mt-1.5"
            onClick={() => {
              openFuelOn(k);
              go('food', 'fuel', 'fuel');
            }}
          >
            {day.food.length ? 'Add or change food' : 'Log food on this day'}
          </Button>
        </Part>
      )}

      {habits.length > 0 && (
        <Part icon={Repeat} color={COLORS.habits} title="Habits" side={`${hd.done} of ${hd.total}`}>
          <ul className="space-y-1">
            {habits.map((h) => {
              const st = habitStatus(state, k, h);
              const fixed = st.done && !!h.link && day.habits?.[h.id] !== true; // done by your data, nothing to undo
              return (
                <li key={h.id}>
                  <button type="button" role="checkbox" aria-checked={st.done} disabled={fixed} onClick={() => toggle(h)} className="flex min-h-[44px] w-full items-center gap-3 rounded-2xl bg-pill px-3.5 text-left">
                    <span className={cx('grid h-6 w-6 shrink-0 place-items-center rounded-full', st.done ? 'bg-vital text-black' : 'border-2 border-white/25')} aria-hidden>
                      {st.done && <Check size={14} strokeWidth={3} />}
                    </span>
                    <span className="min-w-0 flex-1 truncate text-foot">{h.name}</span>
                    {st.value != null && st.target != null && st.target > 1 && (
                      <span className="shrink-0 font-round text-cap tabular-nums text-label2">
                        {fmt(st.value, 1)}/{fmt(st.target)} {h.unit}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
          {k < today && <p className="mt-1.5 px-1 text-cap text-label3">Forgot to check one off? Tap it and your streak updates.</p>}
        </Part>
      )}

      {tasks.length > 0 && (
        <Part icon={ListTodo} color="#64D2FF" title="Done" side={`${tasks.length} ${tasks.length === 1 ? 'task' : 'tasks'}`}>
          <ul className="space-y-1 rounded-2xl bg-pill px-3.5 py-2.5 text-foot">
            {tasks.map((x) => (
              <li key={x.id} className="flex items-center gap-2">
                <Check size={13} className="shrink-0 text-vital" aria-hidden /> <span className="truncate">{x.title}</span>
              </li>
            ))}
          </ul>
        </Part>
      )}
      {events.length > 0 && (
        <Part icon={CalendarDays} color="#0A84FF" title="Calendar" side="">
          <ul className="space-y-1.5">
            {events.map((e) => (
              <EventLine key={e.key} e={e} />
            ))}
          </ul>
        </Part>
      )}
      {(notes.length > 0 || day.factors?.length > 0) && (
        <Part icon={mood ? Smile : NotebookPen} color="#FFD60A" title="Notes" side="">
          <div className="space-y-1.5 rounded-2xl bg-pill px-3.5 py-2.5 text-foot">
            {day.factors?.length > 0 && <p className="text-label2">{day.factors.join(', ')}</p>}
            {notes.map((n, i) => (
              <p key={i} className="whitespace-pre-wrap">
                {n}
              </p>
            ))}
          </div>
        </Part>
      )}
      <WorkoutDetail workout={open} onClose={() => setOpen(null)} />
    </Card>
  );
}
