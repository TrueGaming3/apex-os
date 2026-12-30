import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Timer, Play, Pause, SkipForward, ChevronLeft, Check, Pencil, Plus, Trash2, ArrowUp, ArrowDown, X, Clock3, Pin, Scissors } from 'lucide-react';
import { useOpenItem } from '../../lib/openItem.js';
import { useStore, getDay, ensureDay } from '../../state/store.jsx';
import { useNow } from '../../state/ui.jsx';
import { Card, CardHeader, Button, IconBtn, Chip, Sheet, Field, TextInput, NumInput, Select, Toggle, confirmAsk, toast, cx } from '../../components/ui.jsx';
import { Holdable, withUndo } from '../../components/gestures.jsx';
import { iconFor } from '../../components/icons.js';
import { FOCUS_CATEGORIES } from '../../state/defaults.js';
import { focusRemaining, finishFocus } from '../../components/Timers.jsx';
import { doneBy, routineSeconds, trimChoices, trimSteps } from '../../lib/routine.js';
import { alertDone, unlockAudio } from '../../lib/sound.js';
import { addDays, fmtClock, fmtMinutes, sum, todayKey, uid, weekStartKey } from '../../lib/util.js';

const DURATIONS = [15, 25, 45, 60, 90];

export function RoutinesCard() {
  const { state, updateMasterState } = useStore();
  const today = todayKey();
  const day = getDay(state, today);
  const [run, setRun] = useState(null);
  const [edit, setEdit] = useState(null);
  // From Search: ask first, so finding a routine doesn't start its timer.
  useOpenItem('routine', async (id) => {
    const r = state.routines.find((x) => x.id === id);
    if (r && (await confirmAsk({ title: `Start ${r.name}?`, message: `${r.steps.length} ${r.steps.length === 1 ? 'step' : 'steps'}, about ${fmtMinutes(Math.max(1, Math.round(routineSeconds(r.steps) / 60)))}.`, confirm: 'Start' }))) setRun(r);
  });
  const [cat, setCat] = useState('deep');
  const [mins, setMins] = useState(25);
  const [label, setLabel] = useState('');
  const [logOpen, setLogOpen] = useState(false);
  const [rounds, setRounds] = useState(false);
  const focus = state.activeFocus;
  const now = useNow(!!focus, 500);
  const clock = useNow(true, 20000); // keeps "done by" times honest while the screen stays open

  const todayByCat = useMemo(() => {
    const out = Object.fromEntries(FOCUS_CATEGORIES.map((c) => [c.key, 0]));
    state.focus.filter((f) => f.date === today).forEach((f) => (out[f.category] = (out[f.category] || 0) + f.minutes));
    return out;
  }, [state.focus, today]);
  const weekByCat = useMemo(() => {
    const start = weekStartKey(today);
    const out = Object.fromEntries(FOCUS_CATEGORIES.map((c) => [c.key, 0]));
    state.focus.filter((f) => f.date >= start && f.date <= today).forEach((f) => (out[f.category] = (out[f.category] || 0) + f.minutes));
    return out;
  }, [state.focus, today]);
  const todayTotal = sum(Object.values(todayByCat));
  const weekTotal = sum(Object.values(weekByCat));

  const start = () => {
    unlockAudio();
    updateMasterState((d) => {
      d.activeFocus = { category: cat, minutes: mins, startedAt: Date.now(), pausedAt: null, pausedTotal: 0, label: label.trim(), taskId: null, pomodoro: rounds ? { round: 1, of: 4, breakMin: Math.max(3, Math.round(mins / 5)) } : null };
    });
    setLabel('');
  };

  return (
    <Card>
      <CardHeader icon={Timer} tone="text-[#BF5AF2]" title="Routines & focus" sub={todayTotal ? `${fmtMinutes(todayTotal)} focused today` : 'Run a routine or start a focus block'} />

      <div className="grid grid-cols-3 gap-2">
        {state.routines.map((r) => {
          const Icon = iconFor(r.icon);
          const done = !!day.routines?.[r.id];
          const total = routineSeconds(r.steps);
          return (
            <Holdable
              key={r.id}
              className="relative"
              title={r.name}
              items={[
                { label: 'Start', icon: Play, onClick: () => setRun(r) },
                { label: 'Short on time', icon: Scissors, onClick: () => setRun({ ...r, short: true }) },
                { label: 'Edit routine', icon: Pencil, onClick: () => setEdit(r) },
                {
                  label: 'Delete',
                  icon: Trash2,
                  destructive: true,
                  onClick: () => withUndo(updateMasterState, `Deleted ${r.name}`, (d) => {
                    d.routines = d.routines.filter((x) => x.id !== r.id);
                  }),
                },
              ]}
            >
              <button type="button" onClick={() => setRun(r)} className={cx('flex min-h-[104px] w-full flex-col justify-between rounded-[20px] p-3 text-left active:scale-[0.97]', done ? 'bg-vital/15' : 'bg-pill')}>
                <Icon size={20} className={done ? 'text-vital' : 'text-label2'} aria-hidden />
                <span>
                  <span className="block text-sub font-semibold">{r.name}</span>
                  <span className="block text-cap text-label2">{done ? 'Done today' : `${r.steps.length} steps, ${fmtMinutes(total / 60)}`}</span>
                  {!done && <span className="block font-round text-cap tabular-nums text-label2">Done by {doneBy(total, clock).replace(/ [AP]M$/, '')}</span>}
                </span>
              </button>
              <button type="button" aria-label={`Edit ${r.name} routine`} onClick={() => setEdit(r)} className="absolute right-0 top-0 grid h-11 w-11 place-items-center text-label3">
                <Pencil size={14} aria-hidden />
              </button>
            </Holdable>
          );
        })}
      </div>

      <Button size="sm" full icon={Plus} className="mt-2" onClick={() => setEdit({ new: true, name: '', steps: [{ id: uid(), text: '', seconds: 120 }] })}>
        New routine
      </Button>

      <div className="mt-4 rounded-[20px] bg-pill p-3">
        {focus ? (
          <FocusRunning focus={focus} now={now} />
        ) : (
          <>
            <p className="mb-2 text-foot font-semibold text-label2">Focus timer</p>
            <div className="no-scrollbar -mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1">
              {FOCUS_CATEGORIES.map((c) => (
                <Chip key={c.key} active={cat === c.key} onClick={() => setCat(c.key)} className="shrink-0">
                  <span className="mr-1.5 inline-block h-2 w-2 rounded-full" style={{ background: c.color }} aria-hidden />
                  {c.label}
                </Chip>
              ))}
            </div>
            <div className="mt-2 grid grid-cols-5 gap-1.5">
              {DURATIONS.map((d) => (
                <button key={d} type="button" aria-pressed={mins === d} onClick={() => setMins(d)} className={cx('min-h-[44px] rounded-xl font-round text-sub font-bold tabular-nums', mins === d ? 'bg-white/20 text-white' : 'bg-white/[0.05] text-label2')}>
                  {d}
                </button>
              ))}
            </div>
            <div className="mt-2 flex items-center justify-between rounded-2xl bg-white/[0.05] pl-3.5">
              <span className="text-foot">
                4 rounds with {Math.max(3, Math.round(mins / 5))}-minute breaks
              </span>
              <Toggle checked={rounds} onChange={setRounds} label="Four rounds with breaks" />
            </div>
            <div className="mt-2 flex gap-2">
              <TextInput value={label} onChange={(e) => setLabel(e.target.value)} placeholder="What are you working on? (optional)" />
              <Button variant="vital" icon={Play} onClick={start} aria-label={`Start ${mins} minute focus`}>
                {mins}m
              </Button>
            </div>
          </>
        )}
      </div>

      <div className="mt-4">
        <div className="mb-2 flex items-center justify-between px-1">
          <p className="text-foot font-semibold text-label2">Time by category</p>
          <button type="button" onClick={() => setLogOpen(true)} className="min-h-[44px] text-foot font-semibold text-signal">
            Log time
          </button>
        </div>
        <div className="flex h-3 w-full overflow-hidden rounded-full bg-white/10" role="img" aria-label="Focus time this week by category">
          {FOCUS_CATEGORIES.map((c) => (weekByCat[c.key] ? <span key={c.key} style={{ width: `${(weekByCat[c.key] / weekTotal) * 100}%`, background: c.color }} /> : null))}
        </div>
        <div className="mt-2 grid grid-cols-2 gap-1.5">
          {FOCUS_CATEGORIES.map((c) => (
            <div key={c.key} className="rounded-xl bg-pill px-3 py-2">
              <span className="flex items-center gap-1.5 truncate text-cap text-label2">
                <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: c.color }} aria-hidden />
                {c.label}
              </span>
              <span className="block font-round text-sub font-semibold tabular-nums">
                {fmtMinutes(todayByCat[c.key])} <span className="text-cap font-normal text-label3">today</span>
              </span>
              <span className="block font-round text-cap tabular-nums text-label3">{fmtMinutes(weekByCat[c.key])} this week</span>
            </div>
          ))}
        </div>
      </div>

      <RoutineRunner routine={run} onClose={() => setRun(null)} />
      <RoutineEditor routine={edit} onClose={() => setEdit(null)} />
      <LogTimeSheet open={logOpen} onClose={() => setLogOpen(false)} />
    </Card>
  );
}

function FocusRunning({ focus, now }) {
  const { updateMasterState } = useStore();
  const left = focusRemaining(focus, now);
  const cat = FOCUS_CATEGORIES.find((c) => c.key === focus.category);
  const pct = 1 - left / (focus.minutes * 60);
  return (
    <div>
      <p className="text-foot font-semibold" style={{ color: cat?.color }}>
        {cat?.label}
        {focus.label ? `: ${focus.label}` : ''}
        {focus.pomodoro ? `. ${focus.onBreak ? 'Break after' : 'Round'} ${focus.pomodoro.round}${focus.onBreak ? '' : ` of ${focus.pomodoro.of}`}` : ''}
      </p>
      <p className="my-1 text-center font-round text-[56px] font-bold leading-none tabular-nums">{fmtClock(left)}</p>
      <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
        <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${Math.min(100, pct * 100)}%`, background: cat?.color }} />
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Button
          icon={focus.pausedAt ? Play : Pause}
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
          {focus.pausedAt ? 'Resume' : 'Pause'}
        </Button>
        <Button
          variant="danger"
          icon={X}
          onClick={() => {
            updateMasterState((d) => finishFocus(d, Date.now(), true));
            toast('Focus stopped. Time so far was logged.');
          }}
        >
          Stop & log
        </Button>
      </div>
    </div>
  );
}

function LogTimeSheet({ open, onClose }) {
  const { updateMasterState } = useStore();
  const [cat, setCat] = useState('deep');
  const [minutes, setMinutes] = useState(30);
  const [when, setWhen] = useState(todayKey());
  const [label, setLabel] = useState('');
  const save = () => {
    if (!minutes) return;
    updateMasterState((d) => {
      d.focus.push({ id: uid(), date: when, category: cat, minutes: Math.round(minutes), label: label.trim(), taskId: null, at: new Date().toISOString(), manual: true });
    });
    toast(`Logged ${fmtMinutes(minutes)}`);
    onClose();
  };
  return (
    <Sheet open={open} onClose={onClose} title="Log time" footer={<Button variant="primary" full onClick={save} disabled={!minutes}>Log time</Button>}>
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-1.5">
          {FOCUS_CATEGORIES.map((c) => (
            <Chip key={c.key} active={cat === c.key} onClick={() => setCat(c.key)}>
              {c.label}
            </Chip>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Minutes">
            <NumInput value={minutes} onChange={setMinutes} suffix="min" />
          </Field>
          <Field label="Day">
            <Select
              value={when}
              onChange={setWhen}
              options={[
                { value: todayKey(), label: 'Today' },
                { value: addDays(todayKey(), -1), label: 'Yesterday' },
              ]}
            />
          </Field>
        </div>
        <Field label="Note (optional)">
          <TextInput value={label} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. Studied chapter 4" />
        </Field>
      </div>
    </Sheet>
  );
}

// ---------- routine runner ----------

function RoutineRunner({ routine, onClose }) {
  const { updateMasterState } = useStore();
  const [idx, setIdx] = useState(0);
  const [endsAt, setEndsAt] = useState(null);
  const [pausedLeft, setPausedLeft] = useState(null);
  const [finished, setFinished] = useState(false);
  const [steps, setSteps] = useState([]); // today's version: may be trimmed
  const [short, setShort] = useState(false);
  const alerted = useRef(-1);
  const now = useNow(!!routine && !finished, 250);

  useEffect(() => {
    if (!routine) return setEndsAt(null);
    setIdx(0);
    setSteps(routine.steps);
    setShort(!!routine.short);
    setFinished(false);
    setPausedLeft(null);
    alerted.current = -1;
    setEndsAt(Date.now() + (routine.steps[0]?.seconds || 60) * 1000);
  }, [routine]);

  if (!routine) return <Sheet open={false} onClose={onClose} title="" />;
  const step = steps[idx];
  if (!step) return <Sheet open={false} onClose={onClose} title="" />;
  const left = pausedLeft != null ? pausedLeft : endsAt ? (endsAt - now) / 1000 : step?.seconds || 60;

  const goTo = (i) => {
    if (i >= steps.length) {
      setFinished(true);
      updateMasterState((d) => {
        ensureDay(d, todayKey()).routines[routine.id] = new Date().toISOString();
      });
      alertDone('#30D158');
      return;
    }
    setIdx(Math.max(0, i));
    setPausedLeft(null);
    setEndsAt(Date.now() + (steps[Math.max(0, i)].seconds || 60) * 1000);
  };

  if (!finished && !short && step && endsAt && left <= 0 && alerted.current !== idx && pausedLeft == null) {
    alerted.current = idx;
    setTimeout(() => {
      if (idx < steps.length - 1) alertDone('#BF5AF2');
      goTo(idx + 1);
    }, 0);
  }

  const rest = Math.max(0, left) + routineSeconds(steps.slice(idx + 1));
  // Use the shorter version for the steps still to go, from this one on.
  const useTrim = (t) => {
    const next = [...steps.slice(0, idx), ...t.steps];
    const same = t.steps[0]?.id === step.id;
    const lead = t.steps[0] ? t.steps[0].seconds : 0;
    setSteps(next);
    setShort(false);
    alerted.current = -1;
    // Time already spent on this step counts toward its shorter version.
    const secs = same ? Math.min(Math.max(0, left), lead) : lead;
    if (pausedLeft != null) setPausedLeft(secs);
    else setEndsAt(Date.now() + secs * 1000);
  };

  const pct = step ? 1 - Math.max(0, left) / step.seconds : 1;

  return (
    <Sheet open onClose={onClose} title={`${routine.name} routine`}>
      {finished ? (
        <div className="py-6 text-center">
          <span className="mx-auto grid h-16 w-16 animate-[pop_.4s_ease-out] place-items-center rounded-full bg-vital text-black">
            <Check size={32} strokeWidth={3} aria-hidden />
          </span>
          <p className="mt-4 text-title">{routine.name} done</p>
          <p className="mt-1 text-sub text-label2">+15 XP. Nice work showing up.</p>
          <Button variant="primary" full className="mt-6" onClick={onClose}>
            Close
          </Button>
        </div>
      ) : (
        <div>
          <div className="mb-4 flex gap-1" aria-hidden>
            {steps.map((s, i) => (
              <span key={s.id} className={cx('h-1 flex-1 rounded-full', i < idx ? 'bg-vital' : i === idx ? 'bg-white' : 'bg-white/15')} />
            ))}
          </div>
          <div className="mb-1 flex items-center justify-between gap-2">
            <p className="font-round text-sub font-semibold tabular-nums text-vital">Done by {doneBy(rest, now)}</p>
            {rest > 170 && (
              <button type="button" onClick={() => setShort(true)} className="-my-2 flex min-h-[44px] items-center gap-1.5 text-foot font-semibold text-signal">
                <Scissors size={15} aria-hidden /> Short on time
              </button>
            )}
          </div>
          <p className="text-foot text-label2">
            Step {idx + 1} of {steps.length}
          </p>
          <p className="mt-1 min-h-[56px] text-title">{step?.text}</p>
          <p className="my-6 text-center font-round text-[72px] font-bold leading-none tabular-nums">{fmtClock(Math.max(0, left))}</p>
          <div className="h-2 overflow-hidden rounded-full bg-white/10">
            <div className="h-full rounded-full bg-[#BF5AF2] transition-[width] duration-300" style={{ width: `${Math.min(100, pct * 100)}%` }} />
          </div>
          {steps[idx + 1] && <p className="mt-3 text-center text-foot text-label2">Next: {steps[idx + 1].text}</p>}
          <div className="mt-6 grid grid-cols-3 gap-2">
            <Button icon={ChevronLeft} onClick={() => goTo(idx - 1)} disabled={idx === 0}>
              Back
            </Button>
            <Button
              variant="primary"
              icon={pausedLeft != null ? Play : Pause}
              onClick={() => {
                if (pausedLeft != null) {
                  setEndsAt(Date.now() + pausedLeft * 1000);
                  setPausedLeft(null);
                } else setPausedLeft(Math.max(0, left));
              }}
            >
              {pausedLeft != null ? 'Go' : 'Pause'}
            </Button>
            <Button icon={idx === steps.length - 1 ? Check : SkipForward} onClick={() => goTo(idx + 1)}>
              {idx === steps.length - 1 ? 'Finish' : 'Next'}
            </Button>
          </div>
        </div>
      )}
      <ShortSheet open={short && !finished} onClose={() => setShort(false)} steps={[{ ...step, seconds: Math.max(5, Math.round(left)) }, ...steps.slice(idx + 1)]} rest={rest} now={now} onUse={useTrim} />
    </Sheet>
  );
}

// Pick how many minutes you have; see what gets shorter and what drops out
// before saying yes. Tap a step to keep it in, just for today.
function ShortSheet({ open, onClose, steps, rest, now, onUse }) {
  const [mins, setMins] = useState(null);
  const [keep, setKeep] = useState({});
  const base = useRef([]);
  const [room, setRoom] = useState([]);
  useEffect(() => {
    if (!open) return;
    base.current = steps;
    const c = trimChoices(rest);
    setRoom(c);
    setMins(c[Math.max(0, c.length - 2)] || Math.max(1, Math.floor(rest / 120)));
    setKeep({});
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!open || !mins) return <Sheet open={false} onClose={onClose} title="" />;
  const list = base.current.map((s) => ({ ...s, keep: keep[s.id] ?? s.keep }));
  const t = trimSteps(list, mins * 60);
  const after = Object.fromEntries(t.steps.map((s) => [s.id, s.seconds]));
  return (
    <Sheet
      open
      onClose={onClose}
      title="Short on time"
      footer={
        <Button variant="primary" full onClick={() => onUse(t)}>
          Go, done by {doneBy(t.total, now)}
        </Button>
      }
    >
      <div className="space-y-4">
        <p className="text-sub text-label2">How many minutes do you have?</p>
        <div className="flex gap-2">
          {room.map((m) => (
            <button key={m} type="button" aria-pressed={mins === m} onClick={() => setMins(m)} className={cx('min-h-[48px] flex-1 rounded-2xl font-round text-headline tabular-nums', mins === m ? 'bg-white text-black' : 'bg-pill')}>
              {m}
            </button>
          ))}
          <div className="w-[104px] shrink-0">
          <NumInput value={mins} onChange={(v) => setMins(Math.min(600, Math.max(1, Math.round(v || 1))))} suffix="min" aria-label="Minutes you have" />
          </div>
        </div>
        {!t.fits && <p className="rounded-2xl bg-ember/15 px-3.5 py-2.5 text-foot text-ember">The steps you&rsquo;re keeping need at least {fmtMinutes(Math.ceil(t.total / 60))}.</p>}
        <ul className="space-y-1.5">
          {list.map((s) => {
            const sec = after[s.id];
            const out = sec == null;
            return (
              <li key={s.id}>
                <button type="button" aria-pressed={!!s.keep} aria-label={`${s.text}: ${out ? 'skipped today' : fmtClock(sec)}. ${s.keep ? 'Kept in' : 'Tap to keep in'}`} onClick={() => setKeep((k) => ({ ...k, [s.id]: !s.keep }))} className="flex min-h-[48px] w-full items-center gap-3 rounded-2xl bg-pill px-3.5 text-left">
                  <Pin size={16} className={cx('shrink-0', s.keep ? 'text-ember' : 'text-label3')} fill={s.keep ? '#FF9F0A' : 'none'} aria-hidden />
                  <span className={cx('min-w-0 flex-1 truncate text-body', out && 'text-label3 line-through')}>{s.text}</span>
                  <span className="shrink-0 font-round text-foot tabular-nums text-label2">{out ? 'Skipped' : sec < s.seconds ? `${fmtClock(s.seconds)} to ${fmtClock(sec)}` : fmtClock(sec)}</span>
                </button>
              </li>
            );
          })}
        </ul>
        <p className="px-1 text-cap text-label2">Tap a step to keep it in. This only changes today&rsquo;s run, never the routine itself.</p>
      </div>
    </Sheet>
  );
}

function RoutineEditor({ routine, onClose }) {
  const { updateMasterState } = useStore();
  const [name, setName] = useState('');
  const [steps, setSteps] = useState([]);
  useEffect(() => {
    if (routine) {
      setName(routine.name);
      setSteps(routine.steps.map((s) => ({ ...s })));
    }
  }, [routine]);
  if (!routine) return <Sheet open={false} onClose={onClose} title="" />;

  const move = (i, d) => {
    const j = i + d;
    if (j < 0 || j >= steps.length) return;
    const next = [...steps];
    [next[i], next[j]] = [next[j], next[i]];
    setSteps(next);
  };
  const save = () => {
    const clean = steps.filter((s) => s.text.trim()).map((s) => ({ ...s, text: s.text.trim(), seconds: Math.max(5, Math.round(s.seconds || 60)) }));
    if (!clean.length) return;
    updateMasterState((d) => {
      if (routine.new) d.routines.push({ id: uid(), name: name.trim() || 'Routine', icon: 'Timer', steps: clean });
      const r = d.routines.find((x) => x.id === routine.id);
      if (r) {
        r.name = name.trim() || r.name;
        r.steps = clean;
      }
    });
    toast('Routine saved');
    onClose();
  };

  const remove = async () => {
    if (!(await confirmAsk({ title: `Delete ${routine.name}?`, message: 'The routine and its steps are removed. Days you already did it keep their XP.', confirm: 'Delete', danger: true }))) return;
    updateMasterState((d) => {
      d.routines = d.routines.filter((x) => x.id !== routine.id);
    });
    onClose();
  };

  return (
    <Sheet
      open
      onClose={onClose}
      title={routine.new ? 'New routine' : 'Edit routine'}
      footer={
        <div className="flex gap-3">
          {!routine.new && <IconBtn icon={Trash2} label="Delete routine" tone="text-flare" onClick={remove} />}
          <Button variant="primary" full onClick={save} disabled={!steps.some((s) => s.text.trim())}>
            Save routine
          </Button>
        </div>
      }
    >
      <div className="space-y-3">
        <Field label="Name">
          <TextInput value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <p className="text-foot font-medium text-label2">Steps</p>
        <ul className="space-y-2">
          {steps.map((s, i) => (
            <li key={s.id} className="rounded-2xl bg-pill p-2">
              <TextInput value={s.text} onChange={(e) => setSteps(steps.map((x) => (x.id === s.id ? { ...x, text: e.target.value } : x)))} placeholder="Step" />
              <div className="mt-2 flex items-center gap-1">
                <Clock3 size={14} className="ml-2 text-label3" aria-hidden />
                <div className="w-28">
                  <NumInput value={Math.round(s.seconds / 60 * 10) / 10} onChange={(v) => setSteps(steps.map((x) => (x.id === s.id ? { ...x, seconds: Math.round((v || 0) * 60) } : x)))} suffix="min" />
                </div>
                <span className="flex-1" />
                <IconBtn icon={Pin} label={s.keep ? 'Always kept when short on time' : 'Keep this step when short on time'} aria-pressed={!!s.keep} tone={s.keep ? 'text-ember' : 'text-label3'} filled={false} onClick={() => setSteps(steps.map((x) => (x.id === s.id ? { ...x, keep: !x.keep } : x)))} />
                <IconBtn icon={ArrowUp} label="Move up" filled={false} onClick={() => move(i, -1)} />
                <IconBtn icon={ArrowDown} label="Move down" filled={false} onClick={() => move(i, 1)} />
                <IconBtn icon={Trash2} label="Remove step" tone="text-flare" filled={false} onClick={() => setSteps(steps.filter((x) => x.id !== s.id))} />
              </div>
            </li>
          ))}
        </ul>
        <p className="px-1 text-cap text-label2">Total {fmtMinutes(routineSeconds(steps) / 60)}. Pin a step and it&rsquo;s never skipped when you&rsquo;re short on time.</p>
        <Button full icon={Plus} onClick={() => setSteps([...steps, { id: uid(), text: '', seconds: 120 }])}>
          Add step
        </Button>
      </div>
    </Sheet>
  );
}
