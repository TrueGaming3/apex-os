import React, { useEffect, useRef, useState } from 'react';
import { Wind, Eye, Moon, Bell, AudioLines, Play, Square, CalendarPlus, Cloud } from 'lucide-react';
import { useStore } from '../../state/store.jsx';
import { useNow } from '../../state/ui.jsx';
import { Card, CardHeader, Button, Sheet, Field, NumInput, TextArea, DateInput, Segmented, confirmAsk, cx, toast } from '../../components/ui.jsx';
import { bedtimePlan, sleepDebt } from '../../lib/life.js';
import { addToCalendar } from '../../lib/ics.js';
import { bell, startNoise, stopNoise } from '../../lib/ambient.js';
import { unlockAudio } from '../../lib/sound.js';
import { keepAwake } from '../../lib/kitchen.js';
import { fmtClock, fmtDay, fmtTime, todayKey, dateKey, uid } from '../../lib/util.js';

// Phases are [label, seconds, circle size 0..1].
const PATTERNS = {
  calm: { name: 'Calm down', note: 'In 4, out 6', phases: [['Breathe in', 4, 1], ['Breathe out', 6, 0]] },
  box: { name: 'Focus', note: 'Box breathing, 4 each', phases: [['Breathe in', 4, 1], ['Hold', 4, 1], ['Breathe out', 4, 0], ['Hold', 4, 0]] },
  sleep: { name: 'Fall asleep', note: '4, 7, 8', phases: [['Breathe in', 4, 1], ['Hold', 7, 1], ['Breathe out', 8, 0]] },
};

const GROUND = [
  ['5', 'things you can see'],
  ['4', 'things you can feel'],
  ['3', 'things you can hear'],
  ['2', 'things you can smell'],
  ['1', 'thing you can taste'],
];

export function CalmCard() {
  const [breath, setBreath] = useState(null);
  const [ground, setGround] = useState(false);
  const [sit, setSit] = useState(false);
  const [worry, setWorry] = useState(false);
  return (
    <Card>
      <CardHeader icon={Wind} tone="text-[#64D2FF]" title="Calm" sub="Pick what you need right now" />
      <div className="grid grid-cols-3 gap-2">
        {Object.entries(PATTERNS).map(([k, p]) => (
          <button key={k} type="button" onClick={() => setBreath(k)} className="flex min-h-[96px] flex-col justify-between rounded-[20px] bg-pill p-3 text-left active:scale-[0.97]">
            <Wind size={20} className="text-[#64D2FF]" aria-hidden />
            <span>
              <span className="block text-sub font-semibold leading-tight">{p.name}</span>
              <span className="block text-cap text-label2">{p.note}</span>
            </span>
          </button>
        ))}
      </div>
      <div className="mt-2 grid grid-cols-3 gap-2">
        <Button size="sm" icon={Eye} onClick={() => setGround(true)}>
          Ground
        </Button>
        <Button size="sm" icon={Bell} onClick={() => setSit(true)}>
          Meditate
        </Button>
        <Button size="sm" icon={Cloud} onClick={() => setWorry(true)}>
          Worry
        </Button>
      </div>
      <p className="mt-3 px-1 text-cap text-label3">These are self-help tools, not treatment. In the US you can call or text 988 any time if you&rsquo;re in crisis.</p>
      {breath && <BreathSheet k={breath} onClose={() => setBreath(null)} />}
      <GroundSheet open={ground} onClose={() => setGround(false)} />
      {sit && <MeditateSheet onClose={() => setSit(false)} />}
      <ThoughtSheet open={worry} onClose={() => setWorry(false)} />
    </Card>
  );
}

function BreathSheet({ k, onClose }) {
  const p = PATTERNS[k];
  const [startAt] = useState(Date.now);
  const now = useNow(true, 200);
  useEffect(() => keepAwake(), []);
  const cycle = p.phases.reduce((a, x) => a + x[1], 0);
  const t = Math.max(0, (now - startAt) / 1000);
  let into = t % cycle;
  let i = 0;
  while (into >= p.phases[i][1]) {
    into -= p.phases[i][1];
    i++;
  }
  const [label, secs, size] = p.phases[i];
  return (
    <Sheet open onClose={onClose} title={p.name}>
      <div className="flex flex-col items-center pb-4">
        <div className="relative grid h-[260px] w-[260px] place-items-center">
          <div className="grid h-[240px] w-[240px] place-items-center rounded-full bg-[#64D2FF]/25" style={{ transform: `scale(${0.45 + 0.55 * size})`, transition: `transform ${secs}s ease-in-out` }} />
          <div className="absolute text-center" aria-live="polite">
            <p className="text-headline">{label}</p>
            <p className="font-round text-[40px] font-bold leading-none tabular-nums">{Math.ceil(secs - into)}</p>
          </div>
        </div>
        <p className="font-round text-foot tabular-nums text-label2">
          {fmtClock(t)}, {Math.floor(t / cycle)} breaths
        </p>
        <Button full className="mt-4" onClick={onClose}>
          I feel better
        </Button>
      </div>
    </Sheet>
  );
}

function GroundSheet({ open, onClose }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (open) setI(0);
  }, [open]);
  return (
    <Sheet open={open} onClose={onClose} title="Come back to the room">
      <div className="py-4 text-center">
        <p className="font-round text-[72px] font-bold leading-none text-[#64D2FF]">{GROUND[i][0]}</p>
        <p className="mt-2 text-title">{GROUND[i][1]}</p>
        <p className="mt-2 text-sub text-label2">Name them slowly, out loud or in your head.</p>
        <Button variant="primary" size="lg" full className="mt-6" onClick={() => (i < 4 ? setI(i + 1) : onClose())}>
          {i < 4 ? 'Next' : 'Done'}
        </Button>
      </div>
    </Sheet>
  );
}

function MeditateSheet({ onClose }) {
  const { updateMasterState } = useStore();
  const [mins, setMins] = useState(10);
  const [endsAt, setEndsAt] = useState(null);
  const now = useNow(!!endsAt, 250);
  const rung = useRef(false);
  const left = endsAt ? (endsAt - now) / 1000 : mins * 60;
  useEffect(() => {
    if (!endsAt) return undefined;
    return keepAwake();
  }, [endsAt]);
  const log = (m) => {
    if (m >= 1)
      updateMasterState((d) => {
        d.focus.push({ id: uid(), date: todayKey(), category: 'recovery', minutes: Math.round(m), label: 'Meditation', taskId: null, at: new Date().toISOString() });
      });
  };
  useEffect(() => {
    if (endsAt && left <= 0 && !rung.current) {
      rung.current = true;
      bell();
      log(mins);
      toast(`${mins} minutes logged to Recovery`);
    }
  }, [endsAt, left]); // eslint-disable-line react-hooks/exhaustive-deps
  const close = () => {
    if (endsAt && left > 0) log(mins - left / 60);
    onClose();
  };
  return (
    <Sheet open onClose={close} title="Meditate">
      <div className="text-center">
        {!endsAt && <Segmented label="Minutes" value={String(mins)} onChange={(v) => setMins(Number(v))} options={['3', '5', '10', '15', '20'].map((v) => ({ value: v, label: `${v}m` }))} />}
        <p className="my-8 font-round text-[72px] font-bold leading-none tabular-nums">{fmtClock(Math.max(0, left))}</p>
        <p className="mb-4 text-foot text-label2">A bell rings at the start and end. Keep the app open.</p>
        {!endsAt ? (
          <Button
            variant="vital"
            size="lg"
            full
            icon={Play}
            onClick={() => {
              unlockAudio();
              bell();
              setEndsAt(Date.now() + mins * 60000);
            }}
          >
            Start
          </Button>
        ) : (
          <Button size="lg" full onClick={close}>
            {left > 0 ? 'End early' : 'Done'}
          </Button>
        )}
      </div>
    </Sheet>
  );
}

const THOUGHT = [
  ['what', 'What’s the worry?', 'The thought, in one sentence'],
  ['for', 'What facts support it?', ''],
  ['against', 'What facts don’t fit it?', ''],
  ['friend', 'What would you tell a friend?', ''],
  ['step', 'One small thing you can do, if any', ''],
];

function ThoughtSheet({ open, onClose }) {
  const { state, updateMasterState } = useStore();
  const [f, setF] = useState({});
  useEffect(() => {
    if (open) setF({});
  }, [open]);
  const save = () => {
    updateMasterState((d) => {
      d.thoughts.unshift({ id: uid(), at: new Date().toISOString(), ...f });
    });
    toast('Saved. You looked at it from both sides.');
    onClose();
  };
  const tryClose = async () => {
    const typed = Object.values(f).some((v) => v?.trim());
    if (typed && !(await confirmAsk({ title: 'Leave without saving?', message: 'What you typed here will be lost.', confirm: 'Don’t save', danger: true }))) return;
    onClose();
  };
  return (
    <Sheet
      open={open}
      onClose={tryClose}
      title="Look at a worry"
      footer={
        <Button variant="primary" full disabled={!f.what?.trim()} onClick={save}>
          Save
        </Button>
      }
    >
      <div className="space-y-3">
        {THOUGHT.map(([k, q, ph]) => (
          <Field key={k} label={q}>
            <TextArea rows={2} value={f[k] || ''} placeholder={ph} onChange={(e) => setF({ ...f, [k]: e.target.value })} className="!min-h-[64px]" />
          </Field>
        ))}
        {state.thoughts.slice(0, 5).map((t) => (
          <div key={t.id} className="rounded-2xl bg-pill p-3 text-foot">
            <p className="text-cap text-label2">{fmtDay(dateKey(new Date(t.at)), { short: true })}</p>
            <p>{t.what}</p>
            {t.friend && <p className="mt-1 text-label2">{t.friend}</p>}
          </div>
        ))}
      </div>
    </Sheet>
  );
}

const SOUNDS = [
  ['brown', 'Brown noise'],
  ['pink', 'Pink noise'],
  ['rain', 'Rain'],
  ['waves', 'Waves'],
];

export function SoundsCard() {
  const [on, setOn] = useState(null);
  useEffect(() => () => stopNoise(), []);
  const pick = (k) => {
    if (on === k) {
      stopNoise();
      setOn(null);
    } else {
      startNoise(k);
      setOn(k);
    }
  };
  return (
    <Card>
      <CardHeader icon={AudioLines} tone="text-vital" title="Background sound" sub="Made on your phone, works offline" />
      <div className="grid grid-cols-2 gap-2">
        {SOUNDS.map(([k, label]) => (
          <Button key={k} variant={on === k ? 'vital' : 'glass'} icon={on === k ? Square : Play} aria-pressed={on === k} onClick={() => pick(k)}>
            {label}
          </Button>
        ))}
      </div>
      <p className="mt-2 px-1 text-cap text-label3">It stops when you leave this screen, and iPhone may pause it when the phone locks.</p>
    </Card>
  );
}

export function SleepCard() {
  const { state, updateMasterState } = useStore();
  const p = bedtimePlan(state.profile);
  const debt = sleepDebt(state);
  const set = (patch) =>
    updateMasterState((d) => {
      Object.assign(d.profile, patch);
    });
  const rows = [
    [p.caffeine, 'Last caffeine'],
    [p.screens, 'Screens away'],
    [p.windDown, 'Start winding down'],
    [p.bed, 'Lights out'],
    [p.wake, 'Wake up'],
  ];
  const alert = async () => {
    const r = await addToCalendar([{ title: 'Start winding down', date: todayKey(), time: p.windDown, repeat: { unit: 'day', every: 1 } }], 'wind-down');
    if (r !== 'cancelled') toast('Open the file and tap Add. iPhone Calendar will remind you.');
  };
  return (
    <Card>
      <CardHeader icon={Moon} tone="text-[#BF5AF2]" title="Sleep plan" sub={debt.debt == null ? 'Counts back from when you wake up' : `${debt.debt} hours behind over ${debt.nights} nights`} />
      <div className="grid grid-cols-2 gap-2">
        <Field label="Wake up at">
          <DateInput type="time" value={state.profile.wakeTime} onChange={(v) => v && set({ wakeTime: v })} />
        </Field>
        <Field label="Sleep goal">
          <NumInput value={state.profile.sleepGoal} onChange={(v) => v && set({ sleepGoal: v })} suffix="hrs" />
        </Field>
      </div>
      <ol className="mt-3 space-y-1">
        {rows.map(([time, label]) => (
          <li key={label} className={cx('flex min-h-[44px] items-center justify-between rounded-2xl bg-pill px-3.5', label === 'Lights out' && 'bg-[#BF5AF2]/15')}>
            <span className="text-sub">{label}</span>
            <span className="font-round text-sub font-semibold tabular-nums">{fmtTime(time)}</span>
          </li>
        ))}
      </ol>
      <Button full icon={CalendarPlus} className="mt-3" onClick={alert}>
        Wind-down alert in iPhone Calendar
      </Button>
      <p className="mt-2 px-1 text-cap text-label3">{debt.debt == null ? 'Log at least 3 nights of sleep to see how far behind you are. ' : 'Hours behind is your goal minus the sleep you logged in the last 2 weeks. '}Times allow 15 minutes to fall asleep.</p>
    </Card>
  );
}

