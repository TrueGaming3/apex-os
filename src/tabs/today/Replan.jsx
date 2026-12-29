import React, { useState } from 'react';
import { AlarmClock, ArrowRight, Lock, LockOpen } from 'lucide-react';
import { useStore } from '../../state/store.jsx';
import { useNow } from '../../state/ui.jsx';
import { Sheet, Button, cx } from '../../components/ui.jsx';
import { withUndo } from '../../components/gestures.jsx';
import { tasksOn } from '../../state/derive.js';
import { calendarEvents, eventsOn } from '../../lib/calendar.js';
import { applyReplan, dayEnd, lateTasks, replan } from '../../lib/replan.js';
import { addDays, fmtTime, todayKey } from '../../lib/util.js';

// Shows up only when a timed task has slipped past its time.
export function ReplanButton({ className = '' }) {
  const { state, updateMasterState } = useStore();
  const now = new Date(useNow(true, 60000));
  const [open, setOpen] = useState(false);
  const [pinned, setPinned] = useState(new Set());
  const today = todayKey();
  const tasks = tasksOn(state, today);
  const late = lateTasks(tasks, now);
  if (!late.length && !open) return null;
  const events = state.settings.enabledModules.calendarSync ? eventsOn(calendarEvents(state, today, addDays(today, 1)), today) : [];
  const plan = open ? replan(tasks, events, { now, end: dayEnd(state.profile), pinned }) : [];
  const moved = plan.filter((p) => p.tomorrow || p.to !== p.from);
  const out = plan.filter((p) => p.tomorrow).length;
  const go = () => {
    withUndo(updateMasterState, out ? `Day replanned, ${out} moved to tomorrow` : 'Day replanned. You’re back on track.', (d) => applyReplan(d, plan, today));
    setOpen(false);
  };
  return (
    <>
      <button type="button" onClick={() => { setPinned(new Set()); setOpen(true); }} className={cx('flex min-h-[48px] w-full items-center gap-2.5 rounded-2xl bg-ember/10 px-3.5 text-left text-foot text-ember active:scale-[0.98]', className)}>
        <AlarmClock size={16} className="shrink-0" aria-hidden />
        <span className="min-w-0 flex-1 truncate">{late.length === 1 ? `${late[0].title} was at ${fmtTime(late[0].time)}` : `${late.length} tasks are past their time`}</span>
        <span className="shrink-0 font-semibold">Replan my day</span>
      </button>
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title="Replan my day"
        footer={
          <Button variant="primary" size="lg" full disabled={!moved.length} onClick={go}>
            {moved.length ? `Move ${moved.length} ${moved.length === 1 ? 'task' : 'tasks'}` : 'Nothing needs to move'}
          </Button>
        }
      >
        <p className="mb-3 text-foot text-label2">Everything slides to the next free time{events.some((e) => e.time) ? ', around your calendar' : ''}. Tap the lock on anything that can’t move.</p>
        <ul className="space-y-1.5">
          {plan.map((p) => {
            const same = !p.tomorrow && p.to === p.from;
            return (
              <li key={p.task.id} className="flex items-center rounded-2xl bg-pill pl-3.5 pr-1">
                <span className="min-w-0 flex-1 py-2">
                  <span className="block truncate text-sub font-semibold">{p.task.title}</span>
                  <span className="flex items-center gap-1.5 font-round text-cap tabular-nums text-label2">
                    {fmtTime(p.from)}
                    {!same && (
                      <>
                        <ArrowRight size={12} aria-hidden />
                        <b className={p.tomorrow ? 'text-ember' : 'text-vital'}>{p.tomorrow ? `Tomorrow, ${fmtTime(p.to)}` : fmtTime(p.to)}</b>
                      </>
                    )}
                    {same && (p.pinned ? ' · stays put' : ' · still fits')}
                  </span>
                </span>
                <button
                  type="button"
                  aria-pressed={p.pinned}
                  aria-label={`Keep ${p.task.title} at ${fmtTime(p.from)}`}
                  onClick={() =>
                    setPinned((s) => {
                      const n = new Set(s);
                      if (!n.delete(p.task.id)) n.add(p.task.id);
                      return n;
                    })
                  }
                  className={cx('grid h-11 w-11 place-items-center rounded-full', p.pinned ? 'text-ember' : 'text-label3')}
                >
                  {p.pinned ? <Lock size={17} aria-hidden /> : <LockOpen size={17} aria-hidden />}
                </button>
              </li>
            );
          })}
        </ul>
      </Sheet>
    </>
  );
}
