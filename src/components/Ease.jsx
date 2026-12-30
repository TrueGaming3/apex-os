import React, { useEffect, useState } from 'react';
import { HeartHandshake, Check } from 'lucide-react';
import { useStore } from '../state/store.jsx';
import { Card, Sheet, Button, Chip, Toggle, cx } from './ui.jsx';
import { withUndo } from './gestures.jsx';
import { gameOn, softenToday } from '../lib/game.js';
import { EASE_REASONS, easeDaysLeft, easeOn, endEase, extendEase, startEase, waitingTasks } from '../lib/ease.js';
import { addDays, fmtDay, todayKey } from '../lib/util.js';

export const openEase = () => window.dispatchEvent(new CustomEvent('apex-ease'));
const until = (k) => (k === todayKey() ? 'the end of today' : k === addDays(todayKey(), 1) ? 'tomorrow night' : fmtDay(k));

// Always mounted, so the button works from any screen.
export function EaseHost() {
  const { state, updateMasterState } = useStore();
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState(null);
  const [back, setBack] = useState(0);
  const [days, setDays] = useState(2);
  const [move, setMove] = useState(true);
  useEffect(() => {
    const on = () => {
      setReason(null);
      setBack(0);
      setDays(2);
      setMove(true);
      setOpen(true);
    };
    window.addEventListener('apex-ease', on);
    return () => window.removeEventListener('apex-ease', on);
  }, []);
  const today = todayKey();
  const to = addDays(today, days - 1);
  const after = addDays(to, 1);
  const waiting = open ? waitingTasks(state, today, to) : [];
  const start = () => {
    withUndo(updateMasterState, `Easing off until ${until(to)}. Take care of yourself.`, (d) => {
      startEase(d, { reason, from: addDays(today, -back), to });
      softenToday(d);
      if (move) {
        const ids = new Set(waiting.map((t) => t.id));
        for (const t of d.tasks) if (ids.has(t.id)) t.date = after;
      }
    });
    setOpen(false);
  };
  return (
    <Sheet
      open={open}
      onClose={() => setOpen(false)}
      title="Not feeling 100%?"
      footer={
        <Button variant="primary" size="lg" full disabled={!reason} onClick={start}>
          {reason ? `Ease off until ${until(to)}` : 'What’s going on?'}
        </Button>
      }
    >
      <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="What’s going on">
        {Object.entries(EASE_REASONS).map(([k, r]) => (
          <button key={k} type="button" role="radio" aria-checked={reason === k} onClick={() => setReason(k)} className={cx('flex min-h-[84px] flex-col items-center justify-center gap-1 rounded-2xl px-1 text-center transition active:scale-[0.96]', reason === k ? 'bg-signal/25 ring-1 ring-inset ring-signal/60' : 'bg-pill')}>
            <span className="text-[26px] leading-none" aria-hidden>
              {r.emoji}
            </span>
            <span className="text-foot font-semibold">{r.label}</span>
          </button>
        ))}
      </div>
      <p className="mb-1.5 mt-4 text-foot font-semibold text-label2">How long, counting today</p>
      <div className="grid grid-cols-6 gap-1.5">
        {[1, 2, 3, 5, 7, 14].map((n) => (
          <Chip key={n} active={days === n} onClick={() => setDays(n)} className="!px-0">
            {n === 1 ? '1 day' : n}
          </Chip>
        ))}
      </div>
      <p className="mb-1.5 mt-4 text-foot font-semibold text-label2">It started</p>
      <div className="flex gap-1.5">
        {['Today', 'Yesterday', '2 days ago'].map((x, i) => (
          <Chip key={x} active={back === i} onClick={() => setBack(i)} className="flex-1 !px-1">
            {x}
          </Chip>
        ))}
      </div>
      {waiting.length > 0 && (
        <div className="mt-4 flex items-center justify-between rounded-2xl bg-pill pl-4">
          <div className="py-2 pr-2">
            <p className="text-body">
              Move {waiting.length} {waiting.length === 1 ? 'task' : 'tasks'} to {fmtDay(after)}
            </p>
            <p className="text-cap text-label2">Only ones with no time, star, goal or deadline</p>
          </div>
          <Toggle checked={move} onChange={setMove} label="Move tasks that can wait" />
        </div>
      )}
      <ul className="mt-4 space-y-2 rounded-2xl bg-pill p-3.5 text-foot text-label2">
        {['Your streaks hold. A quiet day won’t break them.', gameOn(state) && 'Game mode takes no health, coins or stats.', 'No reminders to train. Any workout you build is a short one.', 'Anything you still do counts as normal.'].filter(Boolean).map((x) => (
          <li key={x} className="flex gap-2">
            <Check size={15} className="mt-0.5 shrink-0 text-vital" aria-hidden /> {x}
          </li>
        ))}
      </ul>
    </Sheet>
  );
}

// Shown at the top of Home and Train while easing off.
export function EaseBanner() {
  const { state, updateMasterState } = useStore();
  const e = easeOn(state);
  if (!e) return null;
  const r = EASE_REASONS[e.reason] || EASE_REASONS.busy;
  const left = easeDaysLeft(e);
  return (
    <Card aria-label="Easing off">
      <div className="flex items-start gap-3">
        <span className="text-[26px] leading-8" aria-hidden>
          {r.emoji}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-headline">{r.on}, easing off</p>
          <p className="text-foot text-label2">
            {left === 1 ? 'Last easy day.' : `${left} easy days left.`} Your streaks{gameOn(state) ? ' and health are' : ' are'} safe. {r.tip}
          </p>
        </div>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Button onClick={() => withUndo(updateMasterState, 'One more easy day', (d) => extendEase(d))}>One more day</Button>
        <Button variant="vital" onClick={() => withUndo(updateMasterState, 'Welcome back. Start small, it all still counts.', (d) => endEase(d))}>
          I’m better
        </Button>
      </div>
    </Card>
  );
}

export function EaseButton({ className = '' }) {
  const { state } = useStore();
  if (easeOn(state)) return null;
  return (
    <button type="button" onClick={openEase} className={cx('flex min-h-[48px] w-full items-center gap-2.5 rounded-full bg-pill px-5 text-left text-sub font-semibold active:scale-[0.98]', className)}>
      <HeartHandshake size={17} className="shrink-0 text-[#FF6482]" aria-hidden />
      <span className="flex-1">Not feeling 100%?</span>
      <span className="text-cap font-normal text-label2">Ease off a few days</span>
    </button>
  );
}
