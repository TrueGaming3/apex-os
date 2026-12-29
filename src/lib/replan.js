// Replan my day: you're running late, so the timed tasks you haven't done slide
// to the next free slot, around calendar events and anything you pinned.
// What no longer fits before bed goes to tomorrow at its usual time.
import { addDays } from './util.js';

const toMin = (t) => {
  const [h, m] = String(t).split(':').map(Number);
  return h * 60 + (m || 0);
};
const toTime = (n) => `${String(Math.floor(n / 60)).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`;
const len = (t) => Math.max(5, Number(t.minutes) || 15);

export const timedOpen = (tasks) => tasks.filter((t) => !t.done && t.time).sort((a, b) => (a.time < b.time ? -1 : 1));

// Tasks whose start time has passed (5 minutes of slack).
export function lateTasks(tasks, now = new Date()) {
  const n = now.getHours() * 60 + now.getMinutes();
  return timedOpen(tasks).filter((t) => toMin(t.time) < n - 5);
}

// Half an hour before the bedtime your wake time and sleep goal imply.
export function dayEnd(profile = {}) {
  const wake = toMin(profile.wakeTime || '07:00');
  const bed = (wake - (Number(profile.sleepGoal) || 7.5) * 60 + 1440) % 1440;
  const end = bed < 720 ? 1430 : bed - 30; // a bedtime after midnight ends the plan at 11:50 PM
  return Math.min(1430, Math.max(1200, Math.round(end / 5) * 5));
}

// Returns [{ task, from, to, tomorrow, pinned }] for every open timed task.
export function replan(tasks, events, { now = new Date(), end = 1350, pinned = new Set() } = {}) {
  const start = Math.ceil((now.getHours() * 60 + now.getMinutes()) / 5) * 5;
  const list = timedOpen(tasks);
  const busy = [
    ...events.filter((e) => e.time).map((e) => [toMin(e.time), e.endTime && !e.endDate ? Math.max(toMin(e.endTime), toMin(e.time) + 5) : toMin(e.time) + 60]),
    ...list.filter((t) => pinned.has(t.id)).map((t) => [toMin(t.time), toMin(t.time) + len(t)]),
  ];
  return list.map((t) => {
    if (pinned.has(t.id)) return { task: t, from: t.time, to: t.time, tomorrow: false, pinned: true };
    // First gap that fits, from now or its own time, whichever is later.
    let at = Math.max(start, toMin(t.time));
    for (const [a, b] of busy.sort((x, y) => x[0] - y[0])) if (at < b && at + len(t) > a) at = b;
    if (at + len(t) > end) return { task: t, from: t.time, to: t.time, tomorrow: true, pinned: false };
    busy.push([at, at + len(t)]);
    return { task: t, from: t.time, to: toTime(at), tomorrow: false, pinned: false };
  });
}

export function applyReplan(d, plan, today) {
  for (const p of plan) {
    const t = d.tasks.find((x) => x.id === p.task.id);
    if (!t || t.done || p.pinned) continue;
    if (p.tomorrow) {
      if (t.repeat) t.due = t.due || t.date;
      t.date = addDays(today, 1);
    } else t.time = p.to;
  }
}
