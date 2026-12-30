// Lifting programs (the card, the picker and one session's detail) and the
// soreness check, both on Train › Workout.
import React, { useEffect, useMemo, useState } from 'react';
import { Activity, Check, ChevronRight, ClipboardList, Play, Settings2, SkipForward, CalendarClock } from 'lucide-react';
import { useStore, ensureDay } from '../../state/store.jsx';
import { useUI } from '../../state/ui.jsx';
import { Button, Card, CardHeader, DateInput, IconBtn, ProgressBar, Segmented, Sheet, confirmAsk, toast, cx } from '../../components/ui.jsx';
import { haptic, withUndo } from '../../components/gestures.jsx';
import { MUSCLES, getExercise } from '../../data/exercises.js';
import { PROGRAMS, catchUp, defaultDays, makeProgram, programStatus, sessionItems, workoutFromSession } from '../../lib/programs.js';
import { alsoOn, moveTraining, skipTraining } from '../../lib/schedule.js';
import { SORE, likelySore, soreAnswered, soreList, soreToday } from '../../lib/soreness.js';
import { easeOn } from '../../lib/ease.js';
import { addDays, cap1, dayWord, todayKey, weekStartKey } from '../../lib/util.js';

const DOW = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
const ensureFitness = (d) => (d.fitness ||= {});

// Starts a program's session, asking first if a workout is already going.
export async function startSession(state, updateMasterState, s) {
  if (state.activeWorkout) {
    const ok = await confirmAsk({ title: 'Replace the workout in progress?', message: `${state.activeWorkout.title} is still going. Sets you logged in it will be deleted.`, confirm: `Start ${s.title}`, danger: true });
    if (!ok) return false;
  }
  const w = workoutFromSession(state, s);
  if (!w) {
    toast('Nothing in this session fits this gym. Add equipment or switch gyms.');
    return false;
  }
  updateMasterState((d) => {
    d.activeWorkout = w;
  });
  haptic('success');
  toast(`${s.title} started. Let’s go 💪`);
  window.scrollTo({ top: 0 });
  return true;
}

const when = (s, today = todayKey()) => {
  if (s.done) return `Done ${dayWord(s.date)}`;
  if (s.skipped) return 'Skipped';
  if (s.date === today) return 'Today';
  return cap1(dayWord(s.date));
};

export function ProgramCard() {
  const { state, updateMasterState } = useStore();
  const { go } = useUI();
  const [picker, setPicker] = useState(false);
  const [open, setOpen] = useState(null);
  const [all, setAll] = useState(false);
  const st = useMemo(() => programStatus(state), [state]);
  const items = useMemo(() => (st?.next ? sessionItems(state, st.next) : []), [state, st]);
  const today = todayKey();

  if (!st)
    return (
      <>
        <button type="button" onClick={() => setPicker(true)} className="flex min-h-[44px] w-full items-center gap-2 rounded-full bg-pill px-4 text-foot font-semibold active:scale-[0.98]">
          <ClipboardList size={15} className="shrink-0 text-[#BF5AF2]" aria-hidden />
          <span className="truncate">Follow a program</span>
          <span className="ml-auto flex shrink-0 items-center gap-1 text-cap font-normal text-label2">
            6 to 8 weeks, day by day <ChevronRight size={13} aria-hidden />
          </span>
        </button>
        <ProgramSheet open={picker} onClose={() => setPicker(false)} />
      </>
    );

  const { g, next, missed } = st;
  const eased = !!easeOn(state);
  const behind = missed.length > 0 && !eased;
  const label = !next ? '' : next.date === today ? 'Today' : next.date < today ? 'Ready when you are' : `Next: ${dayWord(next.date)}`;
  return (
    <Card>
      <CardHeader icon={ClipboardList} tone="text-[#BF5AF2]" title={g.name} sub={st.finished ? 'Program complete' : `Week ${st.week} of ${g.weeks} · ${st.doneN} of ${st.total} workouts done`} action={<IconBtn icon={Settings2} label="Change program" onClick={() => setPicker(true)} />} />
      <ProgressBar value={st.doneN} max={st.total} color={g.color} label="Program progress" />
      {st.finished ? (
        <div className="mt-3 rounded-2xl bg-vital/15 p-4 text-center">
          <p className="text-headline">🏁 You finished {g.name}!</p>
          <p className="mt-1 text-foot text-label2">{st.doneN} workouts in the bank. Go again, or pick something new.</p>
          <Button variant="primary" className="mt-3" onClick={() => setPicker(true)}>
            Choose the next one
          </Button>
        </div>
      ) : (
        <>
          <div className="mt-3 rounded-2xl bg-pill p-3">
            <p className="text-cap font-semibold uppercase tracking-wide text-label2">
              {label}
              {eased ? ' · easy version' : next.light ? ' · light week' : ''}
            </p>
            <button type="button" onClick={() => setOpen(next)} className="mt-0.5 flex w-full items-center gap-2 text-left">
              <span className="min-w-0 flex-1">
                <span className="block text-headline">{next.title}</span>
                <span className="block text-foot text-label2">{items.map((it) => getExercise(it.exId, state.customExercises)?.name).join(', ')}</span>
              </span>
              <ChevronRight size={16} className="shrink-0 text-label3" aria-hidden />
            </button>
            <Button variant="primary" full icon={Play} className="mt-3" onClick={() => startSession(state, updateMasterState, next)}>
              Start {next.title}
            </Button>
          </div>
          {behind && (
            <div className="mt-2 flex items-center gap-2 rounded-2xl bg-ember/10 py-1 pl-3.5 pr-1.5">
              <p className="min-w-0 flex-1 py-1.5 text-foot">{missed.length === 1 ? 'One workout slipped by.' : `${missed.length} workouts slipped by.`} <span className="text-label2">No harm done.</span></p>
              <Button size="sm" variant="ember" onClick={() => withUndo(updateMasterState, 'Your plan now starts from today', (d) => catchUp(d))}>
                Shift my plan
              </Button>
            </div>
          )}
          <div className="mt-1 grid grid-cols-2">
            <button type="button" className="min-h-[44px] text-foot font-semibold text-signal" onClick={() => setAll(!all)}>
              {all ? 'Hide the plan' : 'See every day'}
            </button>
            <button type="button" className="min-h-[44px] text-foot font-semibold text-signal" onClick={() => go('train', 'history')}>
              Open calendar
            </button>
          </div>
        </>
      )}
      {all && !st.finished && <SessionList st={st} onOpen={setOpen} />}
      <SessionSheet session={open} onClose={() => setOpen(null)} />
      <ProgramSheet open={picker} onClose={() => setPicker(false)} />
    </Card>
  );
}

function SessionList({ st, onOpen }) {
  const weeks = [...new Set(st.all.map((s) => s.week))];
  return (
    <div className="space-y-3">
      {weeks.map((w) => (
        <div key={w}>
          <p className={cx('mb-1 px-1 text-cap font-semibold', w === st.week ? 'text-white' : 'text-label3')}>
            Week {w}
            {st.g.light.includes(w) ? ', light' : ''}
          </p>
          <ul className="space-y-1">
            {st.all
              .filter((s) => s.week === w)
              .map((s) => (
                <li key={s.id}>
                  <button type="button" onClick={() => onOpen(s)} className={cx('flex min-h-[44px] w-full items-center gap-2.5 rounded-xl px-2.5 text-left text-foot', w === st.week ? 'bg-pill' : 'bg-white/[0.03]')}>
                    <span className={cx('grid h-5 w-5 shrink-0 place-items-center rounded-full', s.done ? 'bg-vital text-black' : 'border border-white/20')}>{s.done && <Check size={12} aria-hidden />}</span>
                    <span className={cx('min-w-0 flex-1 truncate', (s.done || s.skipped) && 'text-label2')}>{s.title}</span>
                    <span className="shrink-0 text-cap text-label2">{when(s)}</span>
                  </button>
                </li>
              ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

// One day of the program: its exercises at your gym, start, move or skip.
export function SessionSheet({ session, onClose }) {
  const { state, updateMasterState } = useStore();
  const items = useMemo(() => (session ? sessionItems(state, session) : []), [state, session]);
  if (!session) return <Sheet open={false} onClose={onClose} title="" />;
  const item = { kind: 'program', id: session.id };
  const start = async () => (await startSession(state, updateMasterState, session)) && onClose();
  return (
    <Sheet open onClose={onClose} title={session.title} footer={!session.done && <Button variant="primary" full size="lg" icon={Play} onClick={start}>Start {session.title}</Button>}>
      <p className="mb-3 text-foot text-label2">
        Week {session.week}, {session.done ? `done ${dayWord(session.date)}` : session.skipped ? 'skipped' : dayWord(session.date)}.{session.light ? ' A light week on purpose: fewer sets, easier weights.' : ''} Weights follow what you lifted last time.
      </p>
      <ul className="space-y-1.5">
        {items.map((it) => {
          const ex = getExercise(it.exId, state.customExercises);
          const work = it.sets.filter((x) => x.type !== 'warmup');
          const t = work[0] || {};
          return (
            <li key={it.uid} className="rounded-2xl bg-pill px-3.5 py-2.5">
              <p className="text-sub font-semibold">{ex.name}</p>
              <p className="font-round text-cap tabular-nums text-label2">
                {work.length} × {t.seconds ? `${t.seconds}s` : t.reps}
                {t.weight ? ` @ ${t.weight} lb` : ''}
                {it.sets.length > work.length ? `  +${it.sets.length - work.length} warm-up` : ''}
              </p>
            </li>
          );
        })}
      </ul>
      {!session.done && (
        <div className="mt-4 space-y-2">
          <MovePicker
            date={session.date}
            onMove={(date) => {
              withUndo(updateMasterState, `${session.title} moved to ${dayWord(date)}${alsoOn(state, date, item)}`, (d) => moveTraining(d, item, date));
              onClose();
            }}
          />
          <Button
            full
            icon={SkipForward}
            onClick={() => {
              withUndo(updateMasterState, session.skipped ? `${session.title} is back on` : `Skipped ${session.title}`, (d) => skipTraining(d, item, !session.skipped));
              onClose();
            }}
          >
            {session.skipped ? 'Put it back' : 'Skip this one'}
          </Button>
        </div>
      )}
    </Sheet>
  );
}

// The next week as buttons, plus any date.
export function MovePicker({ date, onMove, label = 'Move it to' }) {
  const today = todayKey();
  return (
    <div className="rounded-2xl bg-pill p-3">
      <p className="mb-2 flex items-center gap-1.5 text-foot font-semibold text-label2">
        <CalendarClock size={15} aria-hidden /> {label}
      </p>
      <div className="grid grid-cols-7 gap-1">
        {Array.from({ length: 7 }, (_, i) => addDays(today, i)).map((k) => (
          <button key={k} type="button" disabled={k === date} onClick={() => onMove(k)} className="min-h-[52px] rounded-xl bg-white/[0.07] text-center active:scale-95 disabled:bg-signal/30">
            <span className="block text-cap text-label2">{k === today ? 'Today' : DOW[(new Date(`${k}T12:00:00`).getDay() + 6) % 7]}</span>
            <span className="block font-round text-sub font-bold tabular-nums">{Number(k.slice(8))}</span>
          </button>
        ))}
      </div>
      <div className="mt-2">
        <DateInput aria-label="Another day" value={date} min={today} onChange={(v) => v && v >= today && v !== date && onMove(v)} />
      </div>
    </div>
  );
}

export function ProgramSheet({ open, onClose }) {
  const { state, updateMasterState } = useStore();
  const cur = state.fitness?.program || null;
  const [id, setId] = useState(null);
  const [days, setDays] = useState([]);
  const [start, setStart] = useState('now');
  useEffect(() => {
    if (open) {
      setId(cur?.id || null);
      setDays(cur?.days || []);
      setStart('now');
    }
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const g = id && PROGRAMS[id];
  const same = cur && cur.id === id;
  const today = todayKey();
  const dow = (new Date(`${today}T12:00:00`).getDay() + 6) % 7;
  const pick = (k) => {
    setId(k);
    setDays(cur?.id === k ? cur.days : defaultDays(PROGRAMS[k].perWeek));
    haptic('light');
  };
  const toggle = (i) => setDays((x) => (x.includes(i) ? x.filter((y) => y !== i) : x.length >= g.perWeek ? [...x.slice(1), i] : [...x, i]).sort((a, b) => a - b));
  const ready = g && days.length === g.perWeek;
  const begin = async () => {
    if (cur && !(await confirmAsk({ title: same ? 'Start it over?' : `Switch to ${g.name}?`, message: 'The workouts you did stay in your history. The plan starts from week 1.', confirm: same ? 'Start over' : 'Switch' }))) return;
    const monday = start === 'now' ? weekStartKey() : addDays(weekStartKey(), 7);
    updateMasterState((d) => {
      const p = makeProgram(id, days, monday);
      ensureFitness(d).program = p;
      // Started midweek: line the plan up from today instead of marking the
      // days already gone this week as missed.
      if (start === 'now' && days.some((x) => x < dow)) catchUp(d);
    });
    haptic('success');
    toast(`${g.name} is on. ${start === 'now' ? 'First workout is waiting for you 💪' : 'It starts Monday 💪'}`);
    onClose();
  };
  const saveDays = () => {
    updateMasterState((d) => {
      const p = d.fitness.program;
      p.days = days;
      p.moved = {};
      if (programStatus(d)?.missed.length) catchUp(d);
    });
    toast('Training days updated');
    onClose();
  };
  const changed = same && days.join() !== cur.days.join();
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Lifting programs"
      footer={
        g && (
          <div className="space-y-2">
            {changed && <Button variant="primary" full disabled={!ready} onClick={saveDays}>Save training days</Button>}
            <Button variant={changed ? 'glass' : 'primary'} full disabled={!ready} onClick={begin}>
              {same ? 'Start over from week 1' : `Start ${g.name}`}
            </Button>
            {cur && (
              <Button full className="text-flare" onClick={async () => (await confirmAsk({ title: 'End this program?', message: 'Your workouts stay in your history.', confirm: 'End program', danger: true })) && (updateMasterState((d) => void (d.fitness.program = null)), onClose())}>
                End program
              </Button>
            )}
          </div>
        )
      }
    >
      <p className="mb-3 text-foot text-label2">Every day laid out for you, with weights that follow what you actually lift. It uses the gym you have picked and swaps in what it has.</p>
      <div className="space-y-1.5">
        {Object.entries(PROGRAMS).map(([k, p]) => (
          <button key={k} type="button" aria-pressed={id === k} onClick={() => pick(k)} className={cx('w-full rounded-2xl border p-3 text-left transition active:scale-[0.98]', id === k ? 'border-signal/70 bg-signal/15' : 'border-white/10 bg-pill')}>
            <span className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: p.color }} aria-hidden />
              <span className="text-sub font-semibold">{p.name}</span>
              <span className="ml-auto text-cap text-label2">{p.level}</span>
            </span>
            <span className="mt-1 block text-cap text-label2">
              {p.weeks} weeks, {p.perWeek} days a week. {p.desc}
            </span>
          </button>
        ))}
      </div>
      {g && (
        <>
          <p className="mb-2 mt-4 text-foot font-medium text-label2">Training days (pick {g.perWeek})</p>
          <div className="grid grid-cols-7 gap-1">
            {DOW.map((d, i) => (
              <button key={d} type="button" aria-pressed={days.includes(i)} onClick={() => toggle(i)} className={cx('min-h-[44px] rounded-xl text-foot font-semibold', days.includes(i) ? 'bg-signal text-white' : 'bg-pill text-label2')}>
                {d}
              </button>
            ))}
          </div>
          {!same && (
            <div className="mt-4">
              <Segmented label="Start" value={start} onChange={setStart} options={[{ value: 'now', label: 'Start now' }, { value: 'next', label: 'Next Monday' }]} />
            </div>
          )}
          <p className="mb-2 mt-4 text-foot font-medium text-label2">What a week looks like</p>
          <ul className="space-y-1.5">
            {g.days.map((d) => (
              <li key={d.name} className="rounded-2xl bg-pill px-3.5 py-2.5">
                <p className="text-sub font-semibold">{d.name}</p>
                <p className="text-cap text-label2">{d.slots.map((s) => getExercise(s.ids[0])?.name).join(', ')}</p>
              </li>
            ))}
          </ul>
        </>
      )}
    </Sheet>
  );
}

// ---------- soreness ----------

export function SoreRow() {
  const { state } = useStore();
  const [open, setOpen] = useState(false);
  const list = soreList(state);
  const answered = soreAnswered(state);
  const likely = likelySore(state);
  const text = list.length ? list.slice(0, 3).map((x) => `${x.label.toLowerCase()} ${SORE[x.v].label.toLowerCase()}`).join(', ') : answered ? 'Nothing sore. Full send.' : likely.length ? `Say so and today’s sets adjust` : 'Tell me and today’s sets adjust';
  const top = list[0]?.v || 0;
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={cx('flex min-h-[48px] w-full items-center gap-2.5 rounded-2xl px-3.5 text-left active:scale-[0.98]', !answered && likely.length ? 'bg-signal/10' : 'bg-pill')}>
        <Activity size={17} className="shrink-0" style={{ color: answered ? SORE[top].color : '#0A84FF' }} aria-hidden />
        <span className="min-w-0 flex-1 py-1.5">
          <span className="block text-foot font-semibold">{answered ? 'Soreness today' : 'Sore anywhere?'}</span>
          <span className="block truncate text-cap text-label2 first-letter:uppercase">{text}</span>
        </span>
        <ChevronRight size={15} className="shrink-0 text-label3" aria-hidden />
      </button>
      <SoreSheet open={open} onClose={() => setOpen(false)} />
    </>
  );
}

export function SoreSheet({ open, onClose }) {
  const { state, updateMasterState } = useStore();
  const today = todayKey();
  const [v, setV] = useState({});
  const likely = useMemo(() => (open ? likelySore(state) : []), [open]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (open) setV({ ...soreToday(state) });
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const keys = [...likely, ...Object.keys(MUSCLES).filter((m) => !likely.includes(m))];
  const save = (vals) => {
    // Every muscle gets an answer, so "nothing sore" counts as asked too.
    const full = Object.fromEntries(Object.keys(MUSCLES).map((m) => [m, vals[m] || 0]));
    updateMasterState((d) => {
      ensureDay(d, today).sore = full;
    });
    const hard = Object.values(full).filter((x) => x >= 2).length;
    haptic('success');
    toast(hard ? 'Got it. Today’s sets are adjusted.' : Object.values(full).some(Boolean) ? 'Got it. A little sore is fine to train.' : 'Fresh! Full workout today 💪');
    onClose();
  };
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="How sore are you?"
      footer={
        <div className="grid grid-cols-2 gap-2">
          <Button onClick={() => save({})}>Nothing’s sore</Button>
          <Button variant="primary" onClick={() => save(v)}>
            Save
          </Button>
        </div>
      }
    >
      <p className="mb-3 text-foot text-label2">Sore takes a set off that muscle today. Very sore takes two off and goes lighter. Tomorrow starts fresh.</p>
      <ul className="space-y-1.5">
        {keys.map((m, i) => (
          <li key={m} className="rounded-2xl bg-pill px-3 py-2">
            <p className="mb-1.5 flex items-baseline justify-between text-sub font-semibold">
              {MUSCLES[m].label}
              {i < likely.length && <span className="text-cap font-normal text-label2">trained lately</span>}
            </p>
            <div className="grid grid-cols-4 gap-1" role="group" aria-label={`${MUSCLES[m].label} soreness`}>
              {SORE.map((s, k) => {
                const on = (v[m] || 0) === k;
                return (
                  <button key={s.label} type="button" aria-pressed={on} onClick={() => { haptic('light'); setV({ ...v, [m]: k }); }} className={cx('min-h-[44px] rounded-xl text-cap font-semibold', on ? 'text-black' : 'bg-white/[0.06] text-label2')} style={on ? { background: s.color } : undefined}>
                    {s.label}
                  </button>
                );
              })}
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-cap text-label3">Sore is a dull ache after training. Sharp pain, swelling or pain in a joint is different: skip it and get it checked.</p>
    </Sheet>
  );
}

