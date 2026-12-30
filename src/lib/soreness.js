// The soreness check. You say how sore each muscle is today (0 fine, 1 a
// little, 2 sore, 3 very sore, kept in day.sore) and today's workout adjusts:
//   sore       one set fewer for that muscle
//   very sore  two sets fewer and about 10% lighter
// It also lowers that muscle's recovery for the day, so the workout builder
// reaches for fresher ones. It only ever takes work away.
import { MUSCLES } from '../data/exercises.js';
import { finishedWorkouts } from '../state/derive.js';
import { getExercise } from '../data/exercises.js';
import { addDays, todayKey } from './util.js';

export const SORE = [
  { label: 'Fine', color: '#30D158' },
  { label: 'A little', color: '#FFD60A' },
  { label: 'Sore', color: '#FF9F0A' },
  { label: 'Very sore', color: '#FF453A' },
];

export const soreToday = (state, key = todayKey()) => state.days?.[key]?.sore || {};
export const soreAnswered = (state, key = todayKey()) => Object.keys(soreToday(state, key)).length > 0;
export const soreList = (state, key = todayKey()) => Object.entries(soreToday(state, key)).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).map(([m, v]) => ({ m, v, label: MUSCLES[m]?.label || m }));

// Muscles you trained in the last two days: the ones worth asking about.
export function likelySore(state, key = todayKey()) {
  const from = addDays(key, -2);
  const out = new Set();
  for (const w of finishedWorkouts(state)) {
    if (w.date < from || w.date >= key) continue;
    for (const it of w.exercises || []) {
      const ex = getExercise(it.exId, state.customExercises);
      if (ex && ex.mode !== 'cardio') ex.primary.forEach((m) => out.add(m));
    }
  }
  return Object.keys(MUSCLES).filter((m) => out.has(m));
}

// Changes one built exercise for today's soreness. Returns the same item when
// there's nothing to change.
export function adjustForSoreness(state, item, ex, roundTo) {
  if (!ex || ex.mode === 'cardio') return item;
  const sore = soreToday(state);
  const level = Math.max(0, ...ex.primary.map((m) => sore[m] || 0));
  if (level < 2) return item;
  const where = ex.primary.filter((m) => sore[m] === level).map((m) => MUSCLES[m].label.toLowerCase()).join(' and ');
  const work = item.sets.filter((s) => s.type !== 'warmup');
  const keep = Math.max(1, work.length - (level === 3 ? 2 : 1));
  const drop = new Set(work.slice(keep).map((s) => s.id));
  const lighter = (w) => (level === 3 && w ? roundTo(w * 0.9) : w);
  const sets = item.sets.filter((s) => !drop.has(s.id)).map((s) => (s.type === 'warmup' || level < 3 ? s : { ...s, weight: lighter(s.weight), ...(s.target ? { target: { ...s.target, weight: lighter(s.target.weight) } } : {}) }));
  return { ...item, sets, note: `Your ${where} ${/s$/.test(where) || / and /.test(where) ? 'are' : 'is'} ${level === 3 ? 'very sore: fewer sets and a lighter weight' : 'sore: one set fewer'} today.` };
}
