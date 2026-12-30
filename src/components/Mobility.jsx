// Warm-ups, stretches and the interval timer: the sheets that pick what the
// guided timer (Guided.jsx) plays.
import React, { useEffect, useState } from 'react';
import { ChevronRight, Flame, Minus, PersonStanding, Play, Plus, Timer } from 'lucide-react';
import { useStore } from '../state/store.jsx';
import { Button, IconBtn, Segmented, Select, Sheet, cx } from './ui.jsx';
import { openGuided } from './Guided.jsx';
import { MOBILITY, MOVES, PACES, mobilitySteps, stepsMinutes } from '../data/mobility.js';
import { getExercise } from '../data/exercises.js';
import { fitnessData } from '../lib/fitness.js';
import { fmtClock, todayKey, uid, weekStartKey } from '../lib/util.js';

export function startMobility(r, pace = 'normal') {
  openGuided({ key: uid(), kind: r.kind, title: r.name, steps: mobilitySteps(r, pace), done: r.kind === 'warmup' ? 'You’re warm. Go lift.' : 'All done. Nice work.' });
}

export const warmupFor = (splitDay) => MOBILITY.find((r) => r.kind === 'warmup' && r.days.includes(splitDay)) || MOBILITY.find((r) => r.id === 'warm-full');
export const stretchFor = (splitDay) => MOBILITY.find((r) => r.kind === 'stretch' && r.days.includes(splitDay)) || MOBILITY.find((r) => r.id === 'full');

export function MobilitySheet({ open, onClose, day }) {
  const { state } = useStore();
  const [pace, setPace] = useState('normal');
  const [peek, setPeek] = useState(null);
  const sessions = fitnessData(state).sessions;
  const week = sessions.filter((s) => s.date >= weekStartKey() && s.kind !== 'interval');
  const mins = week.reduce((a, s) => a + (s.minutes || 0), 0);
  const times = (r) => sessions.filter((s) => s.name === r.name).length;
  const first = day ? warmupFor(day) : null;
  const groups = [
    ['Before you train', MOBILITY.filter((r) => r.kind === 'warmup').sort((a, b) => (b === first) - (a === first))],
    ['Stretch and unwind', MOBILITY.filter((r) => r.kind === 'stretch')],
  ];
  const start = (r) => {
    startMobility(r, pace);
    setPeek(null);
    onClose();
  };
  return (
    <Sheet open={open} onClose={onClose} title="Warm up and stretch">
      <p className="mb-3 text-foot text-label2">{week.length ? `${week.length} session${week.length === 1 ? '' : 's'} and ${mins} minute${mins === 1 ? '' : 's'} this week. Keep it loose.` : 'Pick one, press Start and follow the voice.'}</p>
      <Segmented label="Pace" size="sm" value={pace} onChange={setPace} options={Object.entries(PACES).map(([k, v]) => ({ value: k, label: v.label }))} />
      {groups.map(([title, list]) => (
        <div key={title} className="mt-4">
          <p className="mb-2 px-1 text-foot font-semibold text-label2">{title}</p>
          <ul className="space-y-1.5">
            {list.map((r) => (
              <li key={r.id} className={cx('rounded-2xl', r === first ? 'bg-signal/15' : 'bg-pill')}>
                <div className="flex items-center gap-2 pr-2">
                  <button type="button" aria-expanded={peek === r.id} onClick={() => setPeek(peek === r.id ? null : r.id)} className="min-h-[60px] min-w-0 flex-1 px-3.5 py-2 text-left">
                    <span className="block truncate text-sub font-semibold">{r.name}</span>
                    <span className="block truncate text-cap text-label2">
                      {stepsMinutes(mobilitySteps(r, pace))} min · {r.desc}
                      {times(r) ? ` · done ${times(r)}×` : ''}
                    </span>
                  </button>
                  <Button size="sm" variant="primary" icon={Play} onClick={() => start(r)} aria-label={`Start ${r.name}`}>
                    Start
                  </Button>
                </div>
                {peek === r.id && (
                  <ol className="space-y-1 px-3.5 pb-3 text-foot text-label2">
                    {r.moves.map((id, i) => (
                      <li key={id}>
                        {i + 1}. {MOVES[id].name}
                        {MOVES[id].side ? ', each side' : ''}
                      </li>
                    ))}
                  </ol>
                )}
              </li>
            ))}
          </ul>
        </div>
      ))}
      <p className="mt-4 text-cap text-label3">Stretch to a gentle pull, never to pain. If something hurts sharply, stop.</p>
    </Sheet>
  );
}

// ---------- interval timer ----------

export const INTERVALS = [
  { id: 'tabata', name: 'Tabata', work: 20, rest: 10, rounds: 8 },
  { id: '30-30', name: 'Thirty thirty', work: 30, rest: 30, rounds: 10 },
  { id: '40-20', name: 'Forty twenty', work: 40, rest: 20, rounds: 8 },
  { id: 'emom', name: 'Every minute', work: 60, rest: 0, rounds: 10 },
  { id: 'boxing', name: 'Boxing rounds', work: 180, rest: 60, rounds: 5 },
];
const CARDIO = ['', 'jump-rope', 'bike-sprints', 'row-sprints', 'air-bike', 'battle-ropes', 'shadow-boxing', 'jumping-jacks', 'treadmill-run', 'outdoor-run', 'stair-climber', 'ski-erg'];

export function intervalSteps({ work, rest, rounds, warm = 10 }, name = 'Work') {
  const out = [];
  if (warm) out.push({ id: 'warm', kind: 'ready', name: 'Get in position', sec: warm });
  for (let r = 1; r <= rounds; r++) {
    out.push({ id: `${r}w`, kind: 'work', name, sec: work, round: `${r} of ${rounds}`, last: rounds > 1 && r === rounds });
    if (rest && r < rounds) out.push({ id: `${r}r`, kind: 'rest', name: 'Breathe', sec: rest });
  }
  return out;
}

const STEP = (v) => (v < 60 ? 5 : v < 180 ? 15 : 30);
function Dial({ label, value, onChange, min, max, unit }) {
  const time = unit === 'time';
  const go = (dir) => onChange(Math.max(min, Math.min(max, value + dir * (time ? STEP(dir < 0 ? value - 1 : value) : 1))));
  return (
    <div className="flex items-center rounded-2xl bg-pill py-1 pl-4 pr-1">
      <span className="flex-1 text-body">{label}</span>
      <IconBtn icon={Minus} label={`Less ${label.toLowerCase()}`} filled={false} disabled={value <= min} className="disabled:opacity-30" onClick={() => go(-1)} />
      <span className="w-[58px] text-center font-round text-headline tabular-nums" aria-live="polite">{time ? (value ? fmtClock(value) : 'None') : value}</span>
      <IconBtn icon={Plus} label={`More ${label.toLowerCase()}`} filled={false} disabled={value >= max} className="disabled:opacity-30" onClick={() => go(1)} />
    </div>
  );
}

export function IntervalSheet({ open, onClose }) {
  const { state, updateMasterState } = useStore();
  const [f, setF] = useState({ ...INTERVALS[0], exId: '' });
  useEffect(() => {
    if (open && state.settings.interval) setF({ ...INTERVALS[0], ...state.settings.interval });
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const preset = INTERVALS.find((p) => p.work === f.work && p.rest === f.rest && p.rounds === f.rounds);
  const ex = f.exId ? getExercise(f.exId) : null;
  const steps = intervalSteps(f, ex?.name || 'Work');
  const start = () => {
    updateMasterState((d) => {
      d.settings.interval = { work: f.work, rest: f.rest, rounds: f.rounds, exId: f.exId };
    });
    openGuided({ key: uid(), kind: 'interval', title: preset?.name || `${fmtClock(f.work)} on, ${f.rest ? `${fmtClock(f.rest)} off` : 'no rest'}`, steps, exId: f.exId || null, done: 'That’s every round. Great work.' });
    onClose();
  };
  return (
    <Sheet open={open} onClose={onClose} title="Interval timer" footer={<Button variant="primary" full size="lg" icon={Play} onClick={start}>Start, {fmtClock(steps.reduce((a, s) => a + s.sec, 0))} in all</Button>}>
      <div className="flex flex-wrap gap-1.5">
        {INTERVALS.map((p) => (
          <button key={p.id} type="button" aria-pressed={preset?.id === p.id} onClick={() => setF({ ...f, work: p.work, rest: p.rest, rounds: p.rounds })} className={cx('min-h-[52px] rounded-2xl px-3.5 text-left active:scale-[0.97]', preset?.id === p.id ? 'bg-signal text-white' : 'bg-pill')}>
            <span className="block text-foot font-semibold">{p.name}</span>
            <span className={cx('block font-round text-cap tabular-nums', preset?.id === p.id ? 'text-white/80' : 'text-label2')}>
              {fmtClock(p.work)} / {p.rest ? fmtClock(p.rest) : 'no rest'} × {p.rounds}
            </span>
          </button>
        ))}
      </div>
      <div className="mt-4 space-y-1.5">
        <Dial label="Work" unit="time" value={f.work} min={5} max={600} onChange={(work) => setF({ ...f, work })} />
        <Dial label="Rest" unit="time" value={f.rest} min={0} max={300} onChange={(rest) => setF({ ...f, rest })} />
        <Dial label="Rounds" value={f.rounds} min={1} max={40} onChange={(rounds) => setF({ ...f, rounds })} />
      </div>
      <p className="mb-2 mt-4 text-foot font-medium text-label2">What are you doing?</p>
      <Select value={f.exId} onChange={(v) => setF({ ...f, exId: v })} aria-label="What are you doing?" options={CARDIO.map((id) => ({ value: id, label: id ? getExercise(id).name : 'Just time me' }))} />
      <p className="mt-2 text-cap text-label2">{ex ? 'It’s saved to your workouts when you finish, so it counts for recovery, XP and your week.' : 'Pick a workout and it’s saved to your history when you finish.'}</p>
    </Sheet>
  );
}

const ToolPill = ({ icon: Icon, tone, label, sub, onClick }) => (
  <button type="button" onClick={onClick} className="flex min-h-[44px] w-full items-center gap-2 rounded-full bg-pill px-4 text-foot font-semibold active:scale-[0.98]">
    <Icon size={15} className={cx('shrink-0', tone)} aria-hidden />
    <span className="truncate">{label}</span>
    <span className="ml-auto flex shrink-0 items-center gap-1 text-cap font-normal text-label2">
      {sub} <ChevronRight size={13} aria-hidden />
    </span>
  </button>
);

// Two pills on Train › Workout.
export function ToolPills({ day }) {
  const { state } = useStore();
  const [sheet, setSheet] = useState(null);
  const today = fitnessData(state).sessions.filter((s) => s.date === todayKey());
  return (
    <>
      <ToolPill icon={PersonStanding} tone="text-[#64D2FF]" label="Warm up and stretch" sub={today.some((s) => s.kind !== 'interval') ? 'Done today ✓' : 'Guided, 4 to 10 min'} onClick={() => setSheet('move')} />
      <ToolPill icon={Timer} tone="text-ember" label="Interval timer" sub="Rounds with a voice" onClick={() => setSheet('interval')} />
      <MobilitySheet open={sheet === 'move'} onClose={() => setSheet(null)} day={day} />
      <IntervalSheet open={sheet === 'interval'} onClose={() => setSheet(null)} />
    </>
  );
}

// "Warm up first" while a workout has no sets logged yet.
export function WarmupNudge({ workout }) {
  const { state } = useStore();
  const started = workout.exercises.some((it) => it.sets.some((s) => s.done));
  const warmed = fitnessData(state).sessions.some((s) => s.kind === 'warmup' && s.at && Date.now() - new Date(s.at).getTime() < 90 * 60e3);
  if (started || warmed) return null;
  const r = warmupFor(workout.splitDay);
  return (
    <button type="button" onClick={() => startMobility(r)} className="flex min-h-[48px] w-full items-center gap-2 rounded-full bg-ember/10 px-4 text-left text-foot font-semibold active:scale-[0.98]">
      <Flame size={16} className="shrink-0 text-ember" aria-hidden />
      <span className="min-w-0 flex-1 truncate">Warm up first: {r.name.toLowerCase()}</span>
      <span className="shrink-0 text-cap font-normal text-label2">{stepsMinutes(mobilitySteps(r))} min</span>
    </button>
  );
}
