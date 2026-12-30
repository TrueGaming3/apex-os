// A rank for each lift. Every weight exercise climbs its own ladder, from Iron
// to Apex, by your best estimated one-rep max against your bodyweight on the
// day you lifted it. Ranks come from your best ever, so they never drop.
//
// REF is roughly what a dedicated lifter reaches after years of training
// (times bodyweight for weights, reps for bodyweight moves). These are APEX's
// own yardsticks for motivation, not competition standards.
import { getExercise } from '../data/exercises.js';
import { e1rm, finishedWorkouts, latestWeight } from '../state/derive.js';

export const LIFT_RANKS = [
  { name: 'Iron', at: 0, color: '#8E95A3' },
  { name: 'Bronze', at: 0.3, color: '#D08B52' },
  { name: 'Silver', at: 0.45, color: '#C9D1DE' },
  { name: 'Gold', at: 0.6, color: '#FFD60A' },
  { name: 'Platinum', at: 0.75, color: '#5FE3D0' },
  { name: 'Diamond', at: 0.9, color: '#64B5FF' },
  { name: 'Apex', at: 1.1, color: '#FF453A' },
];

// The four big lifts plus others people chase, always listed first.
export const MAIN_LIFTS = ['bb-bench', 'back-squat', 'deadlift', 'ohp', 'bb-row', 'pullup'];

const REF = {
  'bb-bench': 1.6, 'bb-incline': 1.35, 'bb-decline': 1.7, 'cg-bench': 1.35, 'smith-bench': 1.6, 'smith-incline': 1.35, 'swiss-bench': 1.5,
  'back-squat': 2.1, 'front-squat': 1.7, 'pause-squat': 1.85, 'box-squat': 2.1, 'smith-squat': 2.1, 'ssb-squat': 1.95, 'hack-squat': 2.6, 'leg-press': 4.2, 'single-leg-press': 2.1,
  deadlift: 2.5, 'sumo-deadlift': 2.5, 'trapbar-dl': 2.6, 'rack-pull': 2.9, rdl: 1.9, 'stiff-leg-dl': 1.8, 'hip-thrust': 2.6, 'good-morning': 1.1,
  ohp: 1.05, 'push-press': 1.3, 'smith-ohp': 1.1, 'bb-row': 1.5, 'pendlay-row': 1.45, 'tbar-row': 1.5, 'bb-curl': 0.8, 'ez-curl': 0.8, 'skull-crusher': 0.75,
  'lat-pulldown': 1.45, 'seated-cable-row': 1.5, 'bb-shrug': 2.4,
  'db-bench': 1.35, 'db-incline': 1.2, 'seated-db-press': 0.95, 'db-ohp': 0.9, 'db-row': 1.5, 'lateral-raise': 0.35, 'db-curl': 0.65, 'hammer-curl': 0.75,
};
const REPS_REF = { pullup: 22, chinup: 24, 'neutral-pullup': 23, pushup: 60, 'chest-dip': 35, 'tricep-dip': 35, 'inverted-row': 30, 'hanging-leg-raise': 25 };

// Anything not listed: a fair guess from the muscle it trains.
const BY_MUSCLE = { chest: 1.4, back: 1.4, shoulders: 0.8, biceps: 0.7, triceps: 0.8, quads: 1.7, hamstrings: 1.3, glutes: 1.9, calves: 1.9, core: 0.8 };
const LOWER = new Set(['quads', 'hamstrings', 'glutes', 'calves']);

function refFor(ex, sex) {
  const small = sex === 'female' ? (LOWER.has(ex.primary[0]) ? 0.78 : 0.62) : 1;
  if (REPS_REF[ex.id]) return { by: 'reps', ref: REPS_REF[ex.id] * (sex === 'female' ? 0.5 : 1) };
  if (ex.mode !== 'weight') return null;
  const base = REF[ex.id] ?? (BY_MUSCLE[ex.primary[0]] || 1) * (ex.compound ? 1 : 0.6) * (ex.load === 'stack' ? 1.1 : 1);
  return { by: 'weight', ref: base * small };
}

// Dumbbell and one-side numbers are per hand; double them to compare. The
// weight shown to you is always the number you type.
const hands = (ex) => (ex.load === 'db' || ex.load === 'kb' || ex.unilateral ? 2 : 1);

const place = (score) => {
  let i = 0;
  LIFT_RANKS.forEach((r, k) => score >= r.at && (i = k));
  return i;
};

const round = (w, ex) => {
  const st = ex.load === 'db' ? 5 : 5;
  return Math.ceil(w / st) * st;
};

function build(ex, best, state) {
  const r = refFor(ex, state.profile?.sex);
  if (!r) return null;
  const i = place(best.score);
  const cur = LIFT_RANKS[i];
  const next = LIFT_RANKS[i + 1] || null;
  let goal = null;
  if (next) {
    if (r.by === 'reps') goal = { reps: Math.max(best.reps + 1, Math.ceil(next.at * r.ref)) };
    else {
      const bw = latestWeight(state) || 180;
      const one = (next.at * r.ref * bw) / hands(ex);
      const reps = Math.min(10, Math.max(3, best.reps || 5));
      goal = { weight: round(one / (1 + reps / 30), ex), reps };
    }
  }
  return {
    exId: ex.id, name: ex.name, index: i, rank: cur, next, goal, best, score: best.score,
    pct: next ? Math.max(0.03, Math.min(1, (best.score - cur.at) / (next.at - cur.at))) : 1,
    main: MAIN_LIFTS.includes(ex.id),
  };
}

const scoreSet = (ex, set, bw, sex) => {
  const r = refFor(ex, sex);
  if (!r || !set.done || set.type === 'warmup') return 0;
  const reps = Number(set.reps) || 0;
  if (r.by === 'reps') return reps / r.ref;
  return (e1rm(Number(set.weight) || 0, reps) * hands(ex)) / (bw || 180) / r.ref;
};

const cache = new WeakMap();
export function liftRanks(state) {
  const hit = cache.get(state);
  if (hit) return hit;
  const best = {};
  const goldAt = {}; // the first day each lift reached Gold
  const bwOn = {};
  for (const w of finishedWorkouts(state)) {
    const bw = (bwOn[w.date] ??= latestWeight(state, w.date) || 180);
    for (const it of w.exercises || []) {
      const ex = getExercise(it.exId, state.customExercises);
      if (!ex) continue;
      for (const s of it.sets || []) {
        const score = scoreSet(ex, s, bw, state.profile?.sex);
        if (score >= LIFT_RANKS[3].at && (!goldAt[ex.id] || w.date < goldAt[ex.id])) goldAt[ex.id] = w.date;
        if (score && score > (best[ex.id]?.score || 0)) best[ex.id] = { ex, score, weight: Number(s.weight) || null, reps: Number(s.reps) || 0, date: w.date };
      }
    }
  }
  const list = Object.values(best).map((b) => build(b.ex, b, state)).filter(Boolean);
  for (const r of list) r.goldAt = goldAt[r.exId] || null;
  list.sort((a, b) => b.main - a.main || (a.main ? MAIN_LIFTS.indexOf(a.exId) - MAIN_LIFTS.indexOf(b.exId) : b.score - a.score));
  cache.set(state, list);
  return list;
}

// The new rank when this set moves its lift up a rank, or null. The first
// time you do a lift doesn't count, so day one isn't a wall of messages.
export function rankUp(state, exId, set) {
  const ex = getExercise(exId, state.customExercises);
  if (!ex) return null;
  const old = liftRanks(state).find((r) => r.exId === exId);
  if (!old) return null;
  const inWorkout = (state.activeWorkout?.exercises || []).filter((it) => it.exId === exId).flatMap((it) => it.sets || []);
  const bw = latestWeight(state) || 180;
  const was = Math.max(old.score, ...inWorkout.map((s) => (s.id === set.id ? 0 : scoreSet(ex, s, bw, state.profile?.sex))));
  const now = place(scoreSet(ex, { ...set, done: true }, bw, state.profile?.sex));
  return now > place(was) ? LIFT_RANKS[now] : null;
}
