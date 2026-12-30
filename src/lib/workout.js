// Workout builder: picks exercises from recovery, goal, split, time and the
// current gym's equipment, then sets targets with double progression.
import { MUSCLES, allExercises, getExercise, isAvailable } from '../data/exercises.js';
import { exerciseHistory, finishedWorkouts, recovery, latestWeight } from '../state/derive.js';
import { clamp, dateKey, uid } from './util.js';
import { adjustForSoreness } from './soreness.js';
import { EQUIPMENT_BY_ID, KB_STANDARD } from '../data/gyms.js';

export const GOALS = {
  strength: { label: 'Strength', sets: 4, reps: [4, 6], isoReps: [8, 12], rest: 180 },
  muscle: { label: 'Muscle', sets: 3, reps: [8, 12], isoReps: [10, 15], rest: 90 },
  endurance: { label: 'Endurance', sets: 3, reps: [12, 20], isoReps: [15, 20], rest: 60 },
  general: { label: 'General fitness', sets: 3, reps: [6, 10], isoReps: [10, 15], rest: 120 },
};

export const EXPERIENCE = {
  beginner: { label: 'Beginner', setsAdj: -1 },
  intermediate: { label: 'Intermediate', setsAdj: 0 },
  advanced: { label: 'Advanced', setsAdj: 1 },
};

export const SPLITS = {
  auto: { label: 'Auto', days: null },
  ppl: { label: 'Push/Pull/Legs', days: ['push', 'pull', 'legs'] },
  ul: { label: 'Upper/Lower', days: ['upper', 'lower'] },
  full: { label: 'Full body', days: ['full'] },
};

export const DAY_MUSCLES = {
  push: ['chest', 'shoulders', 'triceps'],
  pull: ['back', 'biceps', 'shoulders'],
  legs: ['quads', 'hamstrings', 'glutes', 'calves', 'core'],
  upper: ['chest', 'back', 'shoulders', 'biceps', 'triceps'],
  lower: ['quads', 'hamstrings', 'glutes', 'calves', 'core'],
  full: ['quads', 'chest', 'back', 'hamstrings', 'shoulders', 'core'],
};

export const DAY_LABEL = { push: 'Push', pull: 'Pull', legs: 'Legs', upper: 'Upper', lower: 'Lower', full: 'Full body', auto: 'Recovered muscles', custom: 'Custom' };

export const EQUIP_FILTERS = {
  gym: { label: 'Full gym' },
  dumbbells: { label: 'Dumbbells only', equipment: ['dumbbells', 'bench'] },
  bodyweight: { label: 'Bodyweight', equipment: ['pullupbar'] },
};

export const activeGym = (state) => state.gyms.find((g) => g.id === state.activeGymId) || state.gyms[0];

// The gym the builder should use after applying the equipment filter.
export function effectiveGym(state, filter = 'gym') {
  const gym = activeGym(state);
  if (filter === 'gym' || !EQUIP_FILTERS[filter]) return gym;
  const allowed = EQUIP_FILTERS[filter].equipment;
  return { ...gym, equipment: gym.equipment.filter((e) => allowed.includes(e)).concat(filter === 'bodyweight' ? [] : []) };
}

// Next day in the user's rotation, or the most recovered option.
export function nextSplitDay(state, split) {
  const days = SPLITS[split]?.days;
  if (!days) return 'auto';
  if (days.length === 1) return days[0];
  const last = finishedWorkouts(state)
    .filter((w) => days.includes(w.splitDay))
    .sort((a, b) => (a.endedAt < b.endedAt ? 1 : -1))[0];
  if (last) return days[(days.indexOf(last.splitDay) + 1) % days.length];
  const rec = recovery(state);
  const score = (d) => DAY_MUSCLES[d].reduce((a, m) => a + rec[m].pct, 0) / DAY_MUSCLES[d].length;
  return [...days].sort((a, b) => score(b) - score(a))[0];
}

// Freshest muscles first; ties go to big muscles, so a fully rested body gets a balanced full-body day.
const PRIORITY = ['quads', 'back', 'chest', 'hamstrings', 'shoulders', 'glutes', 'biceps', 'triceps', 'core'];
export function autoMuscles(state) {
  const rec = recovery(state);
  const ranked = [...PRIORITY].sort((a, b) => rec[b].pct - rec[a].pct || PRIORITY.indexOf(a) - PRIORITY.indexOf(b));
  const ready = ranked.filter((m) => rec[m].pct >= 75);
  const pool = ready.length >= 3 ? ready : ranked.slice(0, 4);
  return pool.slice(0, 5);
}

const LAST_N_IDS = (state, n = 2) => new Set(finishedWorkouts(state).sort((a, b) => (a.endedAt < b.endedAt ? 1 : -1)).slice(0, n).flatMap((w) => (w.exercises || []).map((e) => e.exId)));

export function candidatesFor(state, muscle, gym, { compound = null, exclude = new Set(), patterns = new Set() } = {}) {
  const prefs = state.exPrefs || {};
  const recent = LAST_N_IDS(state);
  return allExercises(state.customExercises)
    .filter((ex) => ex.mode !== 'cardio' && ex.primary.includes(muscle) && isAvailable(ex, gym) && !prefs[ex.id]?.excluded && !exclude.has(ex.id))
    .filter((ex) => compound == null || ex.compound === compound)
    .map((ex) => {
      const p = prefs[ex.id] || {};
      const has = exerciseHistory(state, ex.id).length > 0;
      let s = ex.rank * 3 + (ex.compound ? 1 : 0) + (p.fav ? 4 : 0) + (p.freq || 0) * 2.5 + (has ? 1.5 : 0) + Math.random() * 2;
      if (recent.has(ex.id)) s -= 2.5;
      if (patterns.has(ex.pattern)) s -= 3;
      if (ex.mode === 'time') s -= 2;
      if (ex.primary.length > 2) s -= 0.5;
      return { ex, s };
    })
    .sort((a, b) => b.s - a.s)
    .map((x) => x.ex);
}

// ---------- loads ----------

const KB_WEIGHTS = KB_STANDARD;

// The gym item an exercise runs on, and that item's saved details (heaviest
// pin, jumps). A cable exercise at a gym with a crossover uses the crossover's.
export function machineFor(ex, gym) {
  if (!gym?.equipment) return null;
  const details = gym.details || {};
  for (const group of ex.equip || []) {
    for (const item of group) {
      const own = gym.equipment.find((id) => (id === item || EQUIPMENT_BY_ID[id]?.provides?.includes(item)) && !details[id]?.out);
      if (own) return { id: own, ...(details[own] || {}) };
    }
  }
  return null;
}

export function roundLoad(w, ex, gym) {
  if (w == null || !Number.isFinite(w)) return null;
  if (ex.load === 'bar') {
    const bar = gym?.barWeight ?? 45;
    const minPlate = Math.min(...(gym?.plates?.length ? gym.plates : [2.5]));
    const step = minPlate * 2;
    return Math.max(bar, Math.round((w - bar) / step) * step + bar);
  }
  if (ex.load === 'db') {
    const st = gym?.dbStep || 5;
    const max = gym?.dbMax || 200;
    const min = Math.max(st, gym?.dbMin || st);
    return clamp(Math.round(w / st) * st, Math.min(min, max || 200), max || 200);
  }
  if (ex.load === 'kb') {
    const bells = gym?.kbWeights?.length ? gym.kbWeights : KB_WEIGHTS;
    return bells.reduce((a, b) => (Math.abs(b - w) < Math.abs(a - w) ? b : a));
  }
  if (ex.load === 'stack') {
    const m = machineFor(ex, gym);
    const st = m?.step || gym?.machineStep || 5;
    const r = Math.max(st, Math.round(w / st) * st);
    return m?.max ? Math.min(r, m.max) : r;
  }
  return Math.round(w * 2) / 2;
}

export function increment(ex, gym) {
  if (ex.load === 'bar') {
    const lower = ex.primary.some((m) => ['quads', 'hamstrings', 'glutes', 'back'].includes(m)) && ex.compound;
    return lower ? 10 : 5;
  }
  if (ex.load === 'db') return gym?.dbStep || 5;
  if (ex.load === 'kb') return 9;
  return machineFor(ex, gym)?.step || gym?.machineStep || 5;
}

export function platesPerSide(total, gym) {
  const bar = gym?.barWeight ?? 45;
  let side = (total - bar) / 2;
  if (side <= 0) return [];
  const plates = [...(gym?.plates?.length ? gym.plates : [45, 35, 25, 10, 5, 2.5])].sort((a, b) => b - a);
  const out = [];
  for (const p of plates) {
    while (side >= p - 1e-9) {
      out.push(p);
      side -= p;
    }
  }
  return out;
}

// ---------- targets (double progression) ----------

export function repRange(ex, goal) {
  const g = GOALS[goal] || GOALS.muscle;
  return ex.compound ? g.reps : g.isoReps;
}

// The heaviest load this gym has for an exercise, or null when there's no limit.
function gymMax(ex, gym) {
  if (ex.load === 'db') return gym?.dbMax || null;
  if (ex.load === 'stack') return machineFor(ex, gym)?.max || null;
  return null;
}

export function targetFor(state, ex, goal, gym) {
  const t = plainTarget(state, ex, goal, gym);
  const max = gymMax(ex, gym);
  if (max && t.weight > max) return { ...t, weight: max, reps: repRange(ex, goal)[1], note: `${gym.name} goes up to ${max} on this one. Slow the reps down and aim for the top of the range.` };
  return t;
}

function plainTarget(state, ex, goal, gym) {
  const [lo, hi] = repRange(ex, goal);
  const hist = exerciseHistory(state, ex.id);
  const last = hist[0];
  if (ex.mode === 'time') {
    const best = last ? Math.max(...last.sets.map((s) => Number(s.seconds) || 0)) : 0;
    return { seconds: best ? best + 5 : 30, note: best ? `Last time ${best}s. Try ${best + 5}s.` : 'Hold with perfect form.' };
  }
  if (ex.mode === 'reps' && ex.load === 'bw') {
    const best = last ? Math.max(...last.sets.map((s) => Number(s.reps) || 0)) : 0;
    const added = last ? Math.max(...last.sets.map((s) => Number(s.weight) || 0)) : 0;
    return { weight: added || null, reps: best ? Math.min(best + 1, 30) : lo, note: best ? `Best last time: ${best} reps. Beat it by one.` : `Aim for ${lo}–${hi} clean reps.` };
  }
  if (!last) {
    const bw = latestWeight(state) || 180;
    return { weight: null, reps: lo, note: `First time: pick a weight you could lift ${hi} times with 2 left in the tank.`, firstTime: true, bw };
  }
  const weights = last.sets.map((s) => Number(s.weight) || 0);
  const topW = Math.max(...weights);
  const atTop = last.sets.filter((s) => (Number(s.weight) || 0) === topW);
  const allHitTop = atTop.length >= Math.min(2, last.sets.length) && atTop.every((s) => (Number(s.reps) || 0) >= hi);
  // How the top sets felt last time steers the jump.
  const feels = atTop.map((s) => s.feel).filter(Boolean);
  const allEasy = feels.length && feels.every((f) => f === 'easy');
  const allOut = feels.length && feels.every((f) => f === 'max');
  if (allHitTop) {
    const jump = allEasy ? increment(ex, gym) * 2 : increment(ex, gym);
    const w = roundLoad(topW + jump, ex, gym);
    if (allEasy) return { weight: w, reps: lo, note: `${hi} reps felt easy at ${topW}. Move up to ${w}. You earned the big jump.`, progressed: true };
    return { weight: w, reps: lo, note: `You hit ${hi} reps on every set at ${topW}. Move up to ${w} and build back up to ${hi}.`, progressed: true };
  }
  const minReps = Math.min(...atTop.map((s) => Number(s.reps) || 0));
  if (allOut && minReps < lo) return { weight: topW, reps: lo, note: `Last time at ${topW} was all-out. Same weight today: own ${lo} clean reps and it gets easier from here.` };
  if (allEasy) return { weight: topW, reps: clamp(minReps + 2, lo, hi), note: `${topW} felt easy last time. Go for 2 more reps per set; ${hi} on every set unlocks the next weight.` };
  return { weight: topW, reps: clamp(minReps + 1, lo, hi), note: `Stay at ${topW}. Add a rep per set until every set hits ${hi}, then go up.` };
}

export function lastSummary(state, exId) {
  const last = exerciseHistory(state, exId)[0];
  if (!last) return null;
  return { date: last.date, text: last.sets.map((s) => (s.seconds ? `${s.seconds}s` : Number(s.weight) ? `${s.weight}×${s.reps}` : `${s.reps} reps`)).join(', ') };
}

function warmupSets(weight, ex, gym) {
  if (!weight || ex.load !== 'bar') {
    if (!weight || ex.load === 'bw') return [];
    return [{ pct: 0.6, reps: 8 }].map((w) => ({ id: uid(), type: 'warmup', weight: roundLoad(weight * w.pct, ex, gym), reps: w.reps, done: false }));
  }
  const bar = gym?.barWeight ?? 45;
  const steps = [
    { pct: 0, reps: 10 },
    { pct: 0.5, reps: 8 },
    { pct: 0.7, reps: 5 },
    { pct: 0.85, reps: 3 },
  ];
  const out = [];
  for (const s of steps) {
    const w = s.pct === 0 ? bar : roundLoad(weight * s.pct, ex, gym);
    if (w >= weight || (out.length && w <= out[out.length - 1].weight)) continue;
    out.push({ id: uid(), type: 'warmup', weight: w, reps: s.reps, done: false });
  }
  return out;
}

export function buildItem(state, ex, { goal, gym, warmup = false, sets: forceSets } = {}) {
  const g = GOALS[goal] || GOALS.muscle;
  const expAdj = EXPERIENCE[state.settings.experience]?.setsAdj || 0;
  const t = targetFor(state, ex, goal, gym);
  const n = forceSets || clamp(g.sets + (ex.compound ? expAdj : Math.min(0, expAdj)), 2, 5);
  const sets = [];
  if (warmup && ex.compound && ex.mode === 'weight') sets.push(...warmupSets(t.weight, ex, gym));
  if (ex.mode === 'cardio') {
    sets.push({ id: uid(), type: 'working', minutes: 20, distance: null, kcal: null, done: false });
  } else {
    for (let i = 0; i < n; i++) sets.push({ id: uid(), type: 'working', weight: t.weight, reps: t.reps ?? null, seconds: t.seconds ?? null, done: false, target: { weight: t.weight, reps: t.reps, seconds: t.seconds } });
  }
  const restPref = state.exPrefs?.[ex.id]?.restSec;
  const item = { uid: uid(), exId: ex.id, sets, rest: restPref || (ex.compound ? g.rest : Math.min(g.rest, 90)), note: t.note, group: null };
  return adjustForSoreness(state, item, ex, (w) => roundLoad(w, ex, gym));
}

// ---------- generator ----------

export function generateWorkout(state, opts) {
  const { split = 'auto', day, goal = 'muscle', minutes = 50, express = false, filter = 'gym', muscles: customMuscles, easy = false } = opts;
  const gym = effectiveGym(state, filter);
  const splitDay = day || nextSplitDay(state, split);
  let muscles = customMuscles?.length ? customMuscles : splitDay === 'auto' ? autoMuscles(state) : DAY_MUSCLES[splitDay];
  const count = express ? 3 : Math.min(easy ? 4 : 9, clamp(Math.round(minutes / 9), 3, 9));
  const chosen = [];
  const used = new Set();
  const patterns = new Set();

  // Pass 1: one compound per target muscle (in order), as many as fit.
  for (const m of muscles) {
    if (chosen.length >= (express ? 3 : Math.ceil(count * 0.6))) break;
    const c = candidatesFor(state, m, gym, { compound: true, exclude: used, patterns })[0];
    if (c) {
      chosen.push(c);
      used.add(c.id);
      patterns.add(c.pattern);
    }
  }
  // Pass 2 (skipped in express): fill with isolations / extra work, cycling muscles.
  let guard = 0;
  while (!express && chosen.length < count && guard++ < 40) {
    const m = muscles[guard % muscles.length];
    const c = candidatesFor(state, m, gym, { compound: guard > muscles.length * 2 ? null : false, exclude: used, patterns })[0] || candidatesFor(state, m, gym, { exclude: used })[0];
    if (c) {
      chosen.push(c);
      used.add(c.id);
      patterns.add(c.pattern);
    }
  }
  // Express: if fewer than 3 compounds were available, top up with anything.
  guard = 0;
  while (chosen.length < Math.min(count, 3) && guard++ < 20) {
    const m = muscles[guard % muscles.length];
    const c = candidatesFor(state, m, gym, { exclude: used })[0];
    if (!c) continue;
    chosen.push(c);
    used.add(c.id);
  }
  chosen.sort((a, b) => Number(b.compound) - Number(a.compound) || b.rank - a.rank);
  const warmCount = state.settings.warmups ? 2 : 0;
  const items = chosen.map((ex, i) => buildItem(state, ex, { goal, gym, warmup: i < warmCount, ...(easy ? { sets: 2 } : {}) }));
  return {
    splitDay,
    muscles,
    gymId: gym.id,
    goal,
    express,
    filter,
    title: `${DAY_LABEL[splitDay] || 'Workout'}${express ? ' (express)' : ''}${easy ? ', easy' : ''}`,
    items,
  };
}

// Moves an exercise and unlinks any superset it left behind (supersets only
// work when their exercises sit next to each other). Changes `arr` in place.
export function moveExercise(arr, from, to) {
  const [x] = arr.splice(from, 1);
  arr.splice(to, 0, x);
  const g = arr.map((it) => it.group || null);
  arr.forEach((it, i) => {
    if (g[i] && g[i - 1] !== g[i] && g[i + 1] !== g[i]) it.group = null;
  });
  return arr;
}

export function swapCandidates(state, exId, gym, limit = 8) {
  const ex = getExercise(exId, state.customExercises);
  if (!ex) return [];
  const prefs = state.exPrefs || {};
  // Overhead presses and rear-shoulder pulls both say "shoulders" but aren't a swap.
  const side = (e) => (/^ohp/.test(e.pattern || '') ? 'press' : /^(facepull|reardelt)/.test(e.pattern || '') ? 'pull' : '');
  const against = { press: 'pull', pull: 'press' }[side(ex)];
  return allExercises(state.customExercises)
    .filter((c) => c.id !== ex.id && !(against && side(c) === against) && c.mode === ex.mode && isAvailable(c, gym) && !prefs[c.id]?.excluded && c.primary.some((m) => ex.primary.includes(m)))
    .map((c) => ({ c, s: (c.pattern === ex.pattern ? 4 : 0) + (c.compound === ex.compound ? 2 : 0) + c.rank + (c.primary[0] === ex.primary[0] ? 2 : 0) + (prefs[c.id]?.fav ? 2 : 0) }))
    .sort((a, b) => b.s - a.s)
    .slice(0, limit)
    .map((x) => x.c);
}

export function startWorkoutFromPlan(state, plan) {
  return {
    id: uid(),
    date: dateKey(),
    startedAt: new Date().toISOString(),
    endedAt: null,
    gymId: plan.gymId || state.activeGymId,
    splitDay: plan.splitDay || 'custom',
    goal: plan.goal || state.settings.trainingGoal,
    title: plan.title || 'Workout',
    exercises: plan.items.map((it) => ({ ...it, sets: it.sets.map((s) => ({ ...s, done: false })) })),
    notes: '',
    prCount: 0,
  };
}

export function estimateCalories(w, bodyLbs) {
  const kg = (bodyLbs || 180) * 0.4536;
  const mins = w.endedAt && w.startedAt ? (new Date(w.endedAt) - new Date(w.startedAt)) / 60000 : 45;
  let cardioKcal = 0;
  for (const it of w.exercises || []) for (const s of it.sets || []) if (s.done && s.kcal) cardioKcal += Number(s.kcal) || 0;
  return Math.round(cardioKcal + (5 * 3.5 * kg * Math.min(mins, 180)) / 200);
}
