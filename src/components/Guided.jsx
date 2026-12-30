// The guided timer: one big clock that walks you through timed steps with a
// voice and a chime. Stretches, warm-ups and interval rounds all play in it.
// Open it from anywhere with openGuided({ kind, title, steps, ... }).
//
// The clock runs on wall time, so locking the phone or switching apps doesn't
// slow it down, and a session that was going when iPhone closed APEX comes
// back where it should be.
import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play, SkipForward, SkipBack, Square, Volume2, VolumeX, Check } from 'lucide-react';
import { useStore } from '../state/store.jsx';
import { Button, IconBtn, NumInput, Ring, Sheet, confirmAsk, toast } from './ui.jsx';
import { haptic } from './gestures.jsx';
import { TargetMap } from './BodyMap.jsx';
import { EffortPicker } from '../tabs/train/Fitness.jsx';
import { chime, unlockAudio } from '../lib/sound.js';
import { hush, secText, speak } from '../lib/voice.js';
import { readLive, saveLive } from '../lib/live.js';
import { fmtDuration, makeRunWorkout } from '../lib/fitness.js';
import { getExercise } from '../data/exercises.js';
import { fmtClock, todayKey, uid } from '../lib/util.js';

export const openGuided = (session) => {
  unlockAudio();
  window.dispatchEvent(new CustomEvent('apex-guided', { detail: session }));
};

const COLOR = { ready: '#0A84FF', work: '#30D158', rest: '#FF9F0A' };
const WORD = { ready: 'Get ready', work: 'Go', rest: 'Rest' };

export function GuidedHost() {
  const [session, setSession] = useState(() => readLive('guided')?.session || null);
  useEffect(() => {
    const on = (e) => setSession(e.detail);
    window.addEventListener('apex-guided', on);
    return () => window.removeEventListener('apex-guided', on);
  }, []);
  if (!session) return null;
  return <Player key={session.key || session.title} session={session} onClose={() => setSession(null)} />;
}

function Player({ session, onClose }) {
  const { state, updateMasterState } = useStore();
  const steps = session.steps;
  const total = steps.reduce((a, s) => a + s.sec, 0);
  const starts = [];
  steps.reduce((a, s, i) => ((starts[i] = a), a + s.sec), 0);
  const [live] = useState(() => {
    const x = readLive('guided');
    return x?.session?.key === session.key ? x : null;
  });
  // clock: { at: when the timeline's zero was, pausedAt, t0: when you pressed
  // Start, rested: time spent paused }. Skipping moves `at`; t0 and rested
  // give the minutes you really did.
  const [clock, setClock] = useState(live?.clock || null);
  const [phase, setPhase] = useState(live?.phase || 'ready'); // ready | going | paused | finish
  const [now, setNow] = useState(Date.now());
  const [worked, setWorked] = useState(live?.worked ?? null);
  const [effort, setEffort] = useState(null);
  const [miles, setMiles] = useState(null);
  const said = useRef(-1);
  const warned = useRef(-1);
  const wake = useRef(null);
  const voice = state.settings.guidedVoice !== false;
  const say = (t) => voice && speak(t);

  const keep = (p, c, w = worked) => saveLive('guided', { session, phase: p, clock: c, worked: w });
  const elapsed = !clock ? 0 : Math.max(0, ((clock.pausedAt || now) - clock.at) / 1000);
  let idx = steps.findIndex((s, i) => elapsed < starts[i] + s.sec);
  if (idx < 0) idx = steps.length;
  const step = steps[Math.min(idx, steps.length - 1)];
  const left = phase === 'ready' ? steps[0].sec : idx < steps.length ? Math.max(0, starts[idx] + step.sec - elapsed) : 0;

  const screenOn = async () => {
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
  useEffect(() => () => release(), []);
  useEffect(() => {
    if (phase !== 'going') return undefined;
    const t = setInterval(() => setNow(Date.now()), 200);
    const vis = () => document.visibilityState === 'visible' && (setNow(Date.now()), screenOn());
    document.addEventListener('visibilitychange', vis);
    return () => {
      clearInterval(t);
      document.removeEventListener('visibilitychange', vis);
    };
  }, [phase]);

  const finish = () => {
    const sec = Math.min(total, ((clock.pausedAt || Date.now()) - clock.t0 - clock.rested) / 1000);
    release();
    setWorked(sec);
    keep('finish', clock, sec);
    setPhase('finish');
  };

  useEffect(() => {
    if (phase !== 'going') return;
    if (idx >= steps.length) {
      chime(3);
      haptic('success');
      say(session.done || 'All done. Nice work.');
      finish();
      return;
    }
    if (said.current !== idx) {
      said.current = idx;
      const s = steps[idx];
      chime(s.kind === 'work' ? 2 : 1);
      haptic('light');
      if (s.kind === 'ready') say(`${idx ? 'Next' : 'First'}: ${s.name}.`);
      else if (s.kind === 'rest') say(steps[idx + 1] ? `Rest. ${secText(s.sec)}.` : 'Rest.');
      else say([s.note === 'Other side' ? 'Other side.' : s.round ? `Round ${s.round}. Go!` : 'Go.', s.last ? 'Last one, give it everything!' : ''].filter(Boolean).join(' '));
      return;
    }
    // A long step gets a heads-up three seconds before it ends.
    if (step.sec >= 20 && left <= 3.2 && warned.current !== idx && step.kind !== 'ready') {
      warned.current = idx;
      say('Three, two, one.');
    }
  }, [idx, left, phase]); // eslint-disable-line react-hooks/exhaustive-deps

  const begin = () => {
    unlockAudio();
    const c = { at: Date.now(), pausedAt: 0, t0: Date.now(), rested: 0 };
    setNow(Date.now());
    setClock(c);
    setPhase('going');
    keep('going', c);
    screenOn();
  };
  const pause = () => {
    const c = { ...clock, pausedAt: Date.now() };
    setClock(c);
    setPhase('paused');
    keep('paused', c);
    hush();
    release();
  };
  const resume = () => {
    const c = { ...clock, at: clock.at + (Date.now() - clock.pausedAt), rested: clock.rested + (Date.now() - clock.pausedAt), pausedAt: 0 };
    setNow(Date.now());
    setClock(c);
    setPhase('going');
    keep('going', c);
    screenOn();
  };
  // Jumping moves the timeline so the wanted step starts now.
  const jump = (i) => {
    if (!clock) return;
    if (i >= steps.length) return finish();
    const base = clock.pausedAt || Date.now();
    const c = { ...clock, at: base - starts[Math.max(0, i)] * 1000 - 1 };
    said.current = -1;
    setNow(Date.now());
    setClock(c);
    keep(phase, c);
  };
  const close = () => {
    saveLive('guided', null);
    hush();
    release();
    onClose();
  };
  const stop = async () => {
    if (phase === 'ready' || phase === 'finish' || elapsed < 30) return close();
    if (phase === 'going') pause();
    if (await confirmAsk({ title: 'Finish now?', message: 'What you did still counts.', confirm: 'Finish' })) finish();
  };
  const save = () => {
    const minutes = Math.max(1, Math.round((worked || 0) / 60));
    const ex = session.exId && getExercise(session.exId, state.customExercises);
    updateMasterState((d) => {
      d.fitness ||= {};
      (d.fitness.sessions ||= []).push({ id: uid(), date: todayKey(), at: new Date().toISOString(), kind: session.kind, name: session.title, minutes });
      if (ex) d.workouts.push(makeRunWorkout(d, { exId: ex.id, minutes: Math.round(((worked || 0) / 60) * 10) / 10, miles, effort, title: `${ex.name}: ${session.title}` }));
    });
    toast(ex ? `${ex.name} saved to your workouts. Nice work 💪` : session.kind === 'warmup' ? 'Warmed up and ready. Go lift 🔥' : `${minutes} minute${minutes === 1 ? '' : 's'} of ${session.kind === 'interval' ? 'intervals' : 'stretching'} done 🙌`);
    close();
  };

  // What comes after this move (its own "get ready" seconds don't count).
  const next = steps.slice(idx + 1).filter((s) => s.kind !== 'ready')[step.kind === 'ready' ? 1 : 0];
  const color = COLOR[step.kind];
  const muscles = step.muscles?.map((m) => ({ m, w: 1 }));
  if (phase === 'finish')
    return (
      <Sheet open onClose={close} title={session.title} footer={<Button variant="vital" full size="lg" icon={Check} onClick={save}>{session.exId ? 'Save workout' : 'Done'}</Button>}>
        <p className="text-center text-headline">🎉 {fmtDuration((worked || 0) / 60)} done</p>
        <p className="mt-1 text-center text-foot text-label2">{session.kind === 'warmup' ? 'Warm muscles move better and lift more.' : session.kind === 'stretch' ? 'Your body will thank you tomorrow.' : 'Every round counted.'}</p>
        {session.exId && (
          <div className="mt-4 space-y-4">
            <div>
              <p className="mb-2 text-foot font-medium text-label2">How hard was it?</p>
              <EffortPicker value={effort} onChange={setEffort} />
            </div>
            {/run|bike|row|walk|elliptical/.test(session.exId) && (
              <div>
                <p className="mb-2 text-foot font-medium text-label2">Distance (optional)</p>
                <NumInput value={miles} onChange={setMiles} suffix="mi" aria-label="Distance in miles" />
              </div>
            )}
          </div>
        )}
      </Sheet>
    );

  const controls = (
    <div>
        <div className="flex items-center justify-center gap-2">
          <IconBtn icon={SkipBack} label="Back a step" onClick={() => jump(elapsed - (starts[idx] || 0) > 3 ? idx : idx - 1)} disabled={!clock} className="disabled:opacity-30" />
          {phase === 'ready' ? (
            <Button variant="primary" size="lg" icon={Play} onClick={begin} className="min-w-[170px]">Start</Button>
          ) : phase === 'going' ? (
            <Button size="lg" icon={Pause} onClick={pause} className="min-w-[170px]">Pause</Button>
          ) : (
            <Button variant="primary" size="lg" icon={Play} onClick={resume} className="min-w-[170px]">Resume</Button>
          )}
          <IconBtn icon={SkipForward} label="Skip ahead" onClick={() => jump(idx + 1)} disabled={!clock} className="disabled:opacity-30" />
        </div>
        <div className="mt-2 flex justify-center gap-2">
          <Button size="sm" icon={voice ? Volume2 : VolumeX} aria-pressed={voice} onClick={() => { hush(); updateMasterState((d) => void (d.settings.guidedVoice = !voice)); }}>
            {voice ? 'Voice on' : 'Voice off'}
          </Button>
          {phase !== 'ready' && (
            <Button size="sm" icon={Square} onClick={stop}>
              Finish
            </Button>
          )}
        </div>
    </div>
  );
  return (
    <Sheet open onClose={stop} title={session.title} footer={controls}>
      <div className="text-center" data-no-sheet-drag>
        <div className="mx-auto my-1 flex justify-center">
          <Ring value={phase === 'ready' ? 1 : left / step.sec} size={184} stroke={14} color={color} label="Time left in this step">
            <div>
              <p className="text-sub font-semibold" style={{ color }}>
                {phase === 'ready' ? 'Ready?' : step.round && step.kind === 'work' ? `Round ${step.round}` : WORD[step.kind]}
              </p>
              <p className="font-round text-[50px] font-bold leading-none tabular-nums">{fmtClock(Math.ceil(left))}</p>
              <p className="mt-1 text-cap text-label2">{fmtClock(Math.max(0, total - elapsed))} left in all</p>
            </div>
          </Ring>
        </div>
        <div className="mt-2 min-h-[84px]" aria-live="polite">
          <p className="text-[22px] font-bold leading-7">{step.name}</p>
          {step.note && step.kind === 'work' && <p className="text-sub font-semibold text-vital">{step.note}</p>}
          {step.tip && <p className="mx-auto mt-1 max-w-[320px] text-foot text-label2">{step.tip}</p>}
        </div>
        {muscles && (
          <div className="mx-auto max-w-[190px]">
            <TargetMap work={muscles} height={128} />
          </div>
        )}
        <div className="mt-3 flex h-2 overflow-hidden rounded-full bg-white/10" aria-hidden>
          {steps.map((s, i) => (
            <span key={s.id} style={{ flex: s.sec, background: COLOR[s.kind], opacity: i < idx ? 0.3 : i === idx ? 1 : 0.55 }} />
          ))}
        </div>
        <p className="mt-2 min-h-[20px] text-foot text-label2">{next ? `Next: ${next.kind === 'rest' ? 'rest' : next.note === 'Other side' ? 'other side' : next.round ? `round ${next.round}` : next.name}` : 'Last one'}</p>
        <p className={"mt-2 text-cap text-label3"}>Keep APEX open. iPhone goes quiet when the screen locks, and the clock catches up when you come back.</p>
      </div>
    </Sheet>
  );
}
