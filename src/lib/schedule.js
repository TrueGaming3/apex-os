// The training calendar: finished workouts, the lifting program, the run plan
// and one-off planned workouts, each with a date and a status, so one screen
// can show and move all of them.
//
// One-off plans live in state.fitness.planned = [{ id, date, title,
// templateId? | splitDay? | run?: true, skipped? }]. They count as done when a
// workout of that kind was finished that day.
import { finishedWorkouts } from '../state/derive.js';
import { getExercise } from '../data/exercises.js';
import { easeOn } from './ease.js';
import { planSessions } from './fitness.js';
import { programSessions, programOf } from './programs.js';
import { todayKey } from './util.js';

export const SCHEDULE_STATUS = {
  done: { label: 'Done', color: '#30D158' },
  planned: { label: 'Planned', color: '#0A84FF' },
  missed: { label: 'Missed', color: '#FF9F0A' },
  skipped: { label: 'Skipped', color: '#8E8E93' },
  eased: { label: 'Eased off', color: '#8E8E93' },
};

const cardioOnly = (w, custom) => (w.exercises || []).length > 0 && w.exercises.every((it) => getExercise(it.exId, custom)?.mode === 'cardio');

const cache = new WeakMap();

// { date: [{ kind: workout|program|run|plan, id, date, title, sub, status, workout?, session? }] }
export function trainingDays(state, today = todayKey()) {
  const hit = cache.get(state);
  if (hit?.today === today) return hit.out;
  const out = {};
  const add = (x) => (out[x.date] ||= []).push(x);
  const open = (key, skipped) => (skipped ? 'skipped' : key >= today ? 'planned' : easeOn(state, key) ? 'eased' : 'missed');
  const runDone = new Map(Object.entries(state.fitness?.runPlan?.done || {}).map(([sid, wid]) => [wid, sid]));
  const byDay = {};
  for (const w of [...finishedWorkouts(state)].sort((a, b) => (a.endedAt < b.endedAt ? -1 : 1))) {
    const cardio = cardioOnly(w, state.customExercises);
    (byDay[w.date] ||= []).push({ w, cardio });
    add({ kind: 'workout', id: w.id, date: w.date, title: w.title, sub: w.programSession ? 'Program' : runDone.has(w.id) ? 'Run plan' : '', status: 'done', workout: w, cardio });
  }
  if (programOf(state)) for (const s of programSessions(state)) if (!s.done) add({ kind: 'program', id: s.id, date: s.date, title: s.title, sub: `Program, week ${s.week}`, status: open(s.date, s.skipped), session: s });
  const rp = state.fitness?.runPlan;
  if (rp) for (const s of planSessions(rp)) if (!s.done) add({ kind: 'run', id: s.id, date: s.date, title: s.title, sub: `Run plan, week ${s.week}`, status: open(s.date, rp.skipped?.[s.id]), session: s });
  for (const p of state.fitness?.planned || []) {
    const did = (byDay[p.date] || []).some((x) => (p.templateId && x.w.templateId === p.templateId) || x.cardio === !!p.run);
    if (!did) add({ kind: 'plan', id: p.id, date: p.date, title: p.title, sub: 'Planned by you', status: open(p.date, p.skipped), plan: p });
  }
  cache.set(state, { today, out });
  return out;
}

const list = (d) => {
  d.fitness ||= {};
  return (d.fitness.planned ||= []);
};

export const addPlanned = (d, p) => void list(d).push(p);

// Moves one planned thing to another day.
export function moveTraining(d, item, date) {
  if (item.kind === 'program') {
    const p = d.fitness.program;
    p.moved = { ...(p.moved || {}), [item.id]: date };
    if (p.skipped) delete p.skipped[item.id];
  } else if (item.kind === 'run') {
    const p = d.fitness.runPlan;
    p.moved = { ...(p.moved || {}), [item.id]: date };
    if (p.skipped) delete p.skipped[item.id];
  } else if (item.kind === 'plan') {
    const p = list(d).find((x) => x.id === item.id);
    if (p) Object.assign(p, { date, skipped: false });
  }
}

// ". That day also has Push A" for the note after moving something onto a full day.
export function alsoOn(state, date, item) {
  const other = trainingToday(state, date).find((x) => x.id !== item.id);
  return other ? `. That day also has ${other.title}` : '';
}

export function skipTraining(d, item, on = true) {
  if (item.kind === 'plan') {
    const p = list(d).find((x) => x.id === item.id);
    if (p) p.skipped = on;
    return;
  }
  const p = item.kind === 'program' ? d.fitness.program : d.fitness.runPlan;
  if (p) p.skipped = { ...(p.skipped || {}), [item.id]: on };
}

export const removePlanned = (d, id) => void (d.fitness.planned = list(d).filter((x) => x.id !== id));

// What's on for today, soonest-needed first: used on Home and in the agenda.
export const trainingToday = (state, key = todayKey()) => (trainingDays(state)[key] || []).filter((x) => x.kind !== 'workout' && x.status === 'planned');
