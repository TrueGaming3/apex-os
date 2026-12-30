// Lifting programs: a plan for several weeks with each day laid out.
//
// Stored as settings only, like run plans: state.fitness.program =
// { id: which program, key: this run of it, start: Monday, days: [0-6, 0=Mon],
//   moved: { sessionId: date }, skipped: { sessionId: true }, createdAt }.
// Sessions are rebuilt from that. A session is done when a finished workout
// carries its key and session id, so deleting the workout opens it up again.
import { getExercise, isAvailable } from '../data/exercises.js';
import { finishedWorkouts } from '../state/derive.js';
import { activeGym, buildItem, roundLoad, startWorkoutFromPlan, swapCandidates } from './workout.js';
import { easeOn } from './ease.js';
import { addDays, clamp, daysBetween, todayKey, uid, weekStartKey } from './util.js';

// A slot is "exercise|backup|backup, sets". The first one your gym can do is used.
const day = (name, splitDay, ...slots) => ({ name, splitDay, slots: slots.map((s) => { const [ids, sets] = s.split(','); return { ids: ids.trim().split('|'), sets: Number(sets) || 3 }; }) });

const SQUAT = 'back-squat|smith-squat|leg-press|goblet-squat|bw-squat';
const BENCH = 'bb-bench|smith-bench|db-bench|machine-press|pushup';
const HINGE = 'rdl|db-rdl|cable-pull-through|sl-glute-bridge';
const DEAD = 'deadlift|trapbar-dl|db-deadlift|kb-deadlift|sl-glute-bridge';
const PRESS = 'ohp|seated-db-press|machine-shoulder|db-ohp|pike-pushup';
const ROW = 'bb-row|seated-cable-row|db-row|machine-row|inverted-row|band-row';
const PULL = 'lat-pulldown|pullup|assisted-pullup|band-pulldown|inverted-row';
const LEGCURL = 'seated-leg-curl|lying-leg-curl|ball-leg-curl|slider-curl';
const INCLINE = 'db-incline|bb-incline|machine-incline|smith-incline|decline-pushup';
const SIDE = 'lateral-raise|cable-lateral|machine-lateral|band-lateral';
const REAR = 'face-pull|reverse-pec-deck|rear-delt-fly|band-pull-apart';
const CURL = 'db-curl|ez-curl|cable-curl|bb-curl|band-curl';
const TRI = 'rope-pushdown|db-oh-ext|bench-dip|band-pushdown|diamond-pushup';
const CALF = 'standing-calf|leg-press-calf|smith-calf|db-calf|sl-calf';
const LUNGE = 'walking-lunge|reverse-lunge|bulgarian|bw-lunge';
const THRUST = 'hip-thrust|machine-hip-thrust|smith-hip-thrust|db-hip-thrust|sl-hip-thrust|glute-bridge';
const FLY = 'cable-fly|pec-deck|db-fly|band-fly';
const LEGEXT = 'leg-ext|split-squat|bw-lunge';

export const PROGRAMS = {
  start: {
    name: 'Start strong', weeks: 6, perWeek: 3, level: 'New or coming back', color: '#30D158',
    desc: 'Three full-body days. Learn the main lifts and add a little every time.',
    goals: ['general', 'general', 'general', 'general', 'general', 'general'], light: [],
    days: [
      day('Full body A', 'full', `${SQUAT},3`, `${BENCH},3`, `${ROW},3`, 'plank,3'),
      day('Full body B', 'full', `${HINGE},3`, `${PRESS},3`, `${PULL},3`, `${LUNGE},2`),
      day('Full body C', 'full', 'leg-press|goblet-squat|bw-squat,3', `${INCLINE},3`, 'seated-cable-row|db-row|machine-row|inverted-row,3', 'dead-bug,3'),
    ],
  },
  strength: {
    name: 'Get stronger', weeks: 8, perWeek: 3, level: 'Knows the big lifts', color: '#FF453A',
    desc: 'Squat, bench, deadlift and press, heavier as the weeks go. Week 4 is light, week 8 is for records.',
    goals: ['general', 'general', 'general', 'general', 'strength', 'strength', 'strength', 'strength'], light: [4],
    days: [
      day('Squat day', 'legs', `${SQUAT},4`, `${BENCH},3`, `${ROW},3`, `${LEGCURL},3`),
      day('Bench day', 'push', `${BENCH},4`, `${PRESS},3`, `${PULL},3`, `${TRI},2`),
      day('Deadlift day', 'pull', `${DEAD},3`, `${PRESS},4`, 'front-squat|leg-press|goblet-squat|bw-squat,3', `${ROW},3`),
    ],
  },
  upperlower: {
    name: 'Upper and lower', weeks: 8, perWeek: 4, level: 'Best all-rounder', color: '#0A84FF',
    desc: 'Every muscle twice a week for size and strength. Weeks 4 and 8 ease off so you grow.',
    goals: ['muscle', 'muscle', 'muscle', 'muscle', 'general', 'general', 'muscle', 'muscle'], light: [4, 8],
    days: [
      day('Upper A', 'upper', `${BENCH},4`, `${ROW},4`, `${PRESS},3`, `${PULL},3`, `${CURL},2`, `${TRI},2`),
      day('Lower A', 'lower', `${SQUAT},4`, `${HINGE},3`, `${LEGEXT},3`, `${CALF},3`, 'cable-crunch|hanging-knee-raise|crunch,3'),
      day('Upper B', 'upper', `${INCLINE},4`, `${PULL},4`, `${FLY},3`, `${SIDE},3`, `${REAR},3`, `${CURL},2`),
      day('Lower B', 'lower', `${THRUST},4`, `${LUNGE},3`, `${LEGCURL},3`, `${CALF},3`, 'side-plank,3'),
    ],
  },
  ppl: {
    name: 'Push, pull, legs', weeks: 6, perWeek: 6, level: 'Loves the gym', color: '#BF5AF2',
    desc: 'Six shorter days for the most muscle. Week 4 is light.',
    goals: ['muscle', 'muscle', 'muscle', 'muscle', 'muscle', 'muscle'], light: [4],
    days: [
      day('Push A', 'push', `${BENCH},4`, `${PRESS},3`, `${FLY},3`, `${SIDE},3`, `${TRI},3`),
      day('Pull A', 'pull', `${ROW},4`, `${PULL},3`, `${REAR},3`, `${CURL},3`),
      day('Legs A', 'legs', `${SQUAT},4`, `${HINGE},3`, `${LEGEXT},3`, `${CALF},4`),
      day('Push B', 'push', `${INCLINE},4`, 'seated-db-press|machine-shoulder|db-ohp|pike-pushup,3', `${FLY},3`, `${SIDE},4`, `${TRI},3`),
      day('Pull B', 'pull', `${PULL},4`, 'chest-supported-row|seated-cable-row|db-row|inverted-row,3', `${REAR},3`, 'hammer-curl|cable-hammer|band-curl,3'),
      day('Legs B', 'legs', `${THRUST},4`, `${LUNGE},3`, `${LEGCURL},3`, `${CALF},4`),
    ],
  },
  busy: {
    name: 'Two days, done', weeks: 6, perWeek: 2, level: 'Short on time', color: '#FF9F0A',
    desc: 'Two full-body days with only what matters. About 35 minutes each.',
    goals: ['muscle', 'muscle', 'muscle', 'general', 'general', 'general'], light: [],
    days: [
      day('Day one', 'full', `${SQUAT},3`, `${BENCH},3`, `${ROW},3`, `${SIDE},2`),
      day('Day two', 'full', `${HINGE},3`, `${PRESS},3`, `${PULL},3`, `${LUNGE},2`),
    ],
  },
  home: {
    name: 'Dumbbells at home', weeks: 6, perWeek: 3, level: 'No gym needed', color: '#64D2FF',
    desc: 'Dumbbells and the floor. Works with whatever gym you have picked, too.',
    goals: ['muscle', 'muscle', 'muscle', 'muscle', 'muscle', 'muscle'], light: [4],
    days: [
      day('Home A', 'full', 'goblet-squat|bw-squat,3', 'db-floor-press|pushup,3', 'db-row-2|inverted-row|band-row|prone-y-raise,3', 'lateral-raise|band-lateral|pike-pushup,3', 'plank,3'),
      day('Home B', 'full', 'db-rdl|sl-glute-bridge,3', 'db-ohp|pike-pushup,3', 'reverse-lunge|bw-lunge,3', 'db-curl|band-curl|incline-pushup,3', 'dead-bug,3'),
      day('Home C', 'full', 'db-squat|split-squat,3', 'pushup,3', 'db-row-2|inverted-row|band-row|bird-dog,3', 'db-oh-ext|band-pushdown|diamond-pushup,3', 'glute-bridge,3'),
    ],
  },
};

const DEFAULT_DAYS = { 2: [0, 3], 3: [0, 2, 4], 4: [0, 1, 3, 4], 6: [0, 1, 2, 3, 4, 5] };
export const defaultDays = (perWeek) => DEFAULT_DAYS[perWeek] || [0, 2, 4];

export const programOf = (state) => {
  const p = state.fitness?.program;
  return p && PROGRAMS[p.id] ? p : null;
};

export function makeProgram(id, days, start) {
  return { id, key: uid(), start, days: [...days].sort((a, b) => a - b), moved: {}, skipped: {}, createdAt: new Date().toISOString() };
}

// Every session of a program, in order, with its date and whether it's done.
export function programSessions(state, p = programOf(state)) {
  const g = p && PROGRAMS[p.id];
  if (!g) return [];
  const done = {};
  for (const w of finishedWorkouts(state)) if (w.programKey === p.key && w.programSession) done[w.programSession] ||= w;
  const out = [];
  for (let wk = 1; wk <= g.weeks; wk++)
    g.days.forEach((d, n) => {
      const id = `${wk}-${n + 1}`;
      const planned = addDays(p.start, (wk - 1) * 7 + (p.days[n] ?? n));
      const w = done[id];
      out.push({ id, week: wk, n, title: d.name, splitDay: d.splitDay, light: g.light.includes(wk), goal: g.goals[wk - 1] || 'muscle', planned, date: w ? w.date : p.moved?.[id] || planned, workoutId: w?.id || null, done: !!w, skipped: !w && !!p.skipped?.[id] });
    });
  return out;
}

export function programStatus(state) {
  const p = programOf(state);
  if (!p) return null;
  const g = PROGRAMS[p.id];
  const all = programSessions(state, p);
  const today = todayKey();
  const open = all.filter((s) => !s.done && !s.skipped);
  const missed = open.filter((s) => s.date < today);
  const due = open.find((s) => s.date === today);
  const next = missed[0] || due || [...open].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0))[0] || null;
  const week = next ? next.week : clamp(Math.floor(daysBetween(p.start, today) / 7) + 1, 1, g.weeks);
  return { p, g, all, open, missed, next, week, doneN: all.filter((s) => s.done).length, total: all.length, finished: !open.length };
}

const DOW = (key) => (new Date(`${key}T12:00:00`).getDay() + 6) % 7;

// "Pick up where I left off": the sessions still to do line up again from
// today on the plan's own training days. Nothing is lost or marked down.
export function catchUp(d, today = todayKey()) {
  const p = programOf(d);
  if (!p) return;
  const all = programSessions(d, p);
  const trainedToday = all.some((s) => s.done && s.date === today);
  let k = trainedToday ? addDays(today, 1) : today;
  p.moved = { ...(p.moved || {}) };
  all.filter((s) => !s.done && !s.skipped).forEach((s, i) => {
    if (i || trainedToday) while (!p.days.includes(DOW(k))) k = addDays(k, 1);
    p.moved[s.id] = k;
    k = addDays(k, 1);
  });
}

// The exercises for one session at the gym you're in, with today's weights.
// easy: "Not feeling 100%" is on, so 4 exercises and 2 working sets at most.
export function sessionItems(state, s, gym = activeGym(state), easy = !!easeOn(state, s.date > todayKey() ? s.date : todayKey())) {
  const p = programOf(state);
  const g = p && PROGRAMS[p.id];
  if (!g) return [];
  const used = new Set();
  let big = 0;
  const items = [];
  for (const slot of g.days[s.n].slots) {
    if (easy && items.length >= 4) break;
    const known = slot.ids.map((id) => getExercise(id)).filter((ex) => ex && !used.has(ex.id) && !state.exPrefs?.[ex.id]?.excluded);
    const ex = known.find((x) => isAvailable(x, gym)) || (known[0] && swapCandidates(state, known[0].id, gym, 6).find((x) => !used.has(x.id)));
    if (!ex) continue;
    used.add(ex.id);
    const warm = state.settings.warmups && ex.compound && ex.mode === 'weight' && big++ < 2;
    const it = buildItem(state, ex, { goal: s.goal, gym, sets: easy ? Math.min(2, slot.sets) : s.light ? Math.max(2, slot.sets - 1) : slot.sets, warmup: warm });
    if (s.light) {
      it.sets = it.sets.map((x) => (x.weight ? { ...x, weight: roundLoad(x.weight * 0.85, ex, gym), ...(x.target ? { target: { ...x.target, weight: roundLoad(x.weight * 0.85, ex, gym) } } : {}) } : x));
      it.note = 'Light week: easy sets on purpose. This is where the last weeks turn into muscle.';
    }
    if (easy) it.note = 'Easy day: two sets is plenty. Stop sooner if you need to.';
    items.push(it);
  }
  return items;
}

export function workoutFromSession(state, s) {
  const items = sessionItems(state, s, undefined, !!easeOn(state));
  if (!items.length) return null;
  const p = programOf(state);
  const w = startWorkoutFromPlan(state, { title: s.title, items, gymId: state.activeGymId, splitDay: s.splitDay, goal: s.goal });
  w.programKey = p.key;
  w.programSession = s.id;
  return w;
}

export const thisMonday = () => weekStartKey();
