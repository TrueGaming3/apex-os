// "Not feeling 100%": a few days where the plan eases off and nothing you've
// built gets taken away. Stored as state.easeOff = [{ id, reason, from, to }]
// (dates included on both ends), so past easy days stay easy in every streak.
//
// While a day is eased: habits aren't due, a quiet day holds streaks instead of
// breaking them, Game mode takes no HP, coins or stats, training suggestions
// stop, and a workout you do want is a short one (2 sets, 4 exercises).
// Whatever you still do counts as normal.
import { addDays, daysBetween, todayKey, uid } from './util.js';

export const EASE_REASONS = {
  sick: { label: 'Sick', emoji: '🤒', on: 'Under the weather', tip: 'Rest, fluids and sleep are the whole plan.' },
  sore: { label: 'Sore or hurt', emoji: '🩹', on: 'Sore or hurt', tip: 'Easy walks and light movement help more than pushing.' },
  busy: { label: 'Busy or traveling', emoji: '🧳', on: 'Busy stretch', tip: 'Do what fits. The rest waits for you.' },
};

export const easeOn = (state, key = todayKey()) => (state.easeOff || []).find((e) => key >= e.from && key <= e.to) || null;

// How many of these 7 days were eased (key = the Monday).
export function easedInWeek(state, weekStart) {
  if (!state.easeOff?.length) return 0;
  let n = 0;
  for (let i = 0; i < 7; i++) if (easeOn(state, addDays(weekStart, i))) n++;
  return n;
}

// Cuts every stretch that touches from..to so they never overlap.
function clear(d, from, to) {
  const out = [];
  for (const e of d.easeOff || []) {
    if (e.to < from || e.from > to) out.push(e);
    else {
      if (e.from < from) out.push({ ...e, to: addDays(from, -1) });
      if (e.to > to) out.push({ ...e, id: uid(), from: addDays(to, 1) });
    }
  }
  d.easeOff = out;
}

export function startEase(d, { reason, from, to }) {
  clear(d, from, to);
  d.easeOff.push({ id: uid(), reason, from, to });
}

// Feeling better: today is a normal day again.
export function endEase(d, today = todayKey()) {
  d.easeOff = (d.easeOff || []).map((e) => (today >= e.from && today <= e.to ? { ...e, to: addDays(today, -1) } : e)).filter((e) => e.to >= e.from && e.from <= today);
}

export function extendEase(d, days = 1, today = todayKey()) {
  const e = (d.easeOff || []).find((x) => today >= x.from && today <= x.to);
  if (e) e.to = addDays(e.to, days);
}

export const easeDaysLeft = (e, today = todayKey()) => daysBetween(today, e.to) + 1;

// Tasks that can wait: no star, no deadline or repeat, planned while eased.
export const waitingTasks = (state, from, to) => (state.tasks || []).filter((t) => !t.done && t.date && t.date >= from && t.date <= to && !t.priority && !t.repeat && !t.due && !t.goalId && !t.time);
