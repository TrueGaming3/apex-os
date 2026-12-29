// Task rules shared by every screen that shows tasks.
import { addDays, todayKey, uid, weekStartKey, sum } from './util.js';
import { nextDate } from './recur.js';

export function makeTask(fields = {}) {
  return { id: uid(), title: '', date: todayKey(), time: null, minutes: null, priority: false, goalId: null, milestoneId: null, repeat: null, area: '', steps: [], done: false, doneAt: null, createdAt: new Date().toISOString(), ...fields };
}

// Checks a task on or off. A repeating task puts its next date on the list;
// unchecking takes that next one back off.
export function toggleTask(draft, id) {
  const t = draft.tasks.find((x) => x.id === id);
  if (!t) return;
  t.done = !t.done;
  t.doneAt = t.done ? new Date().toISOString() : null;
  if (t.done) {
    const today = todayKey();
    // Undated and overdue tasks count on the day you finish them.
    const due = t.due || t.date || today;
    if (!t.date || t.date < today) {
      t.wasDate = t.date;
      t.date = today;
    }
    if (t.repeat) {
      let next = nextDate(t.repeat, t.repeat.from === 'done' ? today : due);
      let guard = 0;
      while (next && next <= today && guard++ < 400) next = nextDate(t.repeat, next);
      if (next) {
        const n = makeTask({ title: t.title, date: next, time: t.time || t.missedTime || null, minutes: t.minutes || null, goalId: t.goalId || null, repeat: t.repeat, area: t.area || '', steps: (t.steps || []).map((s) => ({ ...s, id: uid(), done: false })) });
        draft.tasks.push(n);
        t.nextId = n.id;
      }
    }
    if (t.goalId && t.milestoneId) {
      const ms = draft.goals.find((g) => g.id === t.goalId)?.milestones?.find((m) => m.id === t.milestoneId);
      if (ms && !ms.done) {
        ms.done = true;
        t.didMilestone = true;
      }
    }
  } else {
    if (t.didMilestone) {
      const ms = draft.goals.find((g) => g.id === t.goalId)?.milestones?.find((m) => m.id === t.milestoneId);
      if (ms) ms.done = false;
      delete t.didMilestone;
    }
    if (t.wasDate !== undefined) {
      t.date = t.wasDate;
      delete t.wasDate;
    }
    if (t.nextId) {
      draft.tasks = draft.tasks.filter((x) => x.id !== t.nextId || x.done);
      t.nextId = null;
    }
  }
}

export const MOVES = () => {
  const today = todayKey();
  const ws = weekStartKey(today);
  const sat = addDays(ws, 5) > today ? addDays(ws, 5) : addDays(ws, 12);
  return [
    { label: 'Today', date: today },
    { label: 'Tomorrow', date: addDays(today, 1) },
    { label: 'Weekend', date: sat },
    { label: 'Next week', date: addDays(ws, 7) },
    { label: 'Someday', date: null },
  ];
};

// Minutes still planned for a list of tasks (15 when no estimate is set).
export const loadMinutes = (tasks) => sum(tasks.filter((t) => !t.done).map((t) => t.minutes || 15));

export const finishTime = (minutes, now = new Date()) => {
  const d = new Date(now.getTime() + minutes * 60000);
  return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
};
