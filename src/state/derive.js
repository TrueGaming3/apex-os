// Everything the app calculates from saved data lives here, so the numbers on
// screen and in the CSV export always come from one place.
import { ACTIVITY_LEVELS, PHASES, emptyDay } from './defaults.js';
import { alcoholOn } from '../lib/alcohol.js';
import { MUSCLES, getExercise } from '../data/exercises.js';
import { easeOn, easedInWeek } from '../lib/ease.js';
import { DETAIL, DETAIL_KEYS, FEELS, cardioLoad, detailFor, effortFactor } from '../lib/muscles.js';
import { addDays, avg, clamp, dateKey, daysBetween, parseKey, periodRange, roundTo, sum, todayKey, weekStartKey } from '../lib/util.js';

const getDayRaw = (state, key) => state.days[key] || emptyDay();

// ---------- body & nutrition ----------

// A frozen days object can't change, so its sorted weigh-in dates are cached.
// Game mode's replay freezes a copy so long histories stay fast.
const weightKeysCache = new WeakMap();

export function latestWeight(state, uptoKey = todayKey()) {
  const days = state.days;
  if (Object.isFrozen(days)) {
    let keys = weightKeysCache.get(days);
    if (!keys) weightKeysCache.set(days, (keys = Object.keys(days).filter((k) => days[k].weight).sort()));
    let lo = 0;
    let hi = keys.length - 1;
    let found = -1;
    while (lo <= hi) {
      const mid = (lo + hi) >> 1;
      if (keys[mid] <= uptoKey) (found = mid), (lo = mid + 1);
      else hi = mid - 1;
    }
    return found >= 0 ? days[keys[found]].weight : state.profile.weightLbs;
  }
  const keys = Object.keys(days).filter((k) => k <= uptoKey && days[k].weight).sort();
  const k = keys[keys.length - 1];
  return k ? days[k].weight : state.profile.weightLbs;
}

// Mifflin-St Jeor BMR x activity multiplier, then the goal phase adjustment.
// With settings.adaptiveCalories on (the default), the calorie target also
// follows the day's training (see dayActivity below): rest days come in under
// the plain target, training days over it, and the week averages out to about
// the same. Protein and fat stay put; carbs take up the difference.
export function targets(state, key = todayKey()) {
  const p = state.profile;
  const w = latestWeight(state, key) || 180;
  const kg = w * 0.453592;
  const cm = (p.heightIn || 70) * 2.54;
  const bmr = 10 * kg + 6.25 * cm - 5 * (p.age || 30) + (p.sex === 'female' ? -161 : 5);
  const mult = ACTIVITY_LEVELS[p.activity]?.mult || 1.55;
  const formula = bmr * mult;
  // Switched on in "How your targets are set": what you really burn, worked
  // out from your own food and weight, replaces the formula from that week on.
  const from = state.settings?.learnedFrom;
  const learned = from && key >= from ? learnedBurn(state, key) : null;
  const tdee = learned?.ready ? learned.tdee : formula;
  const phase = getDayRaw(state, key).phase || p.phase;
  const adj = PHASES[phase]?.adj ?? 0;
  const baseKcal = roundTo(tdee * (1 + adj), 10);
  const protein = Math.round(w * (p.proteinPerLb || 1));
  // Fat comes from the plain target so it doesn't swing day to day.
  const fat = Math.round(Math.max((baseKcal * 0.27) / 9, w * 0.3));
  let kcal = baseKcal;
  let day = null;
  if (state.settings?.adaptiveCalories !== false) {
    day = dayActivity(state, key, kg);
    const typical = learned?.ready ? learned.exercise : TYPICAL_EXERCISE[p.activity] ?? TYPICAL_EXERCISE.moderate;
    const floor = safeFloor(bmr, p.sex);
    const raw = roundTo((tdee - typical + day.burn) * (1 + adj), 10);
    // Never below the safe floor, and a rest day never drops more than 15%.
    const lowest = Math.max(floor, roundTo(baseKcal * 0.85, 10));
    kcal = Math.max(raw, Math.min(lowest, baseKcal));
    day = { ...day, typical, floor, floored: raw < kcal && kcal < baseKcal + 1, delta: kcal - baseKcal };
    // What a typical session would add, for "train today and it goes up" on a rest day.
    if (day.kind === 'rest') day.ifTrain = Math.max(kcal, roundTo((tdee - typical + SESSION_KCAL(kg)) * (1 + adj), 10));
  }
  const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
  return { bmr: Math.round(bmr), tdee: Math.round(tdee), mult, adj, phase, kcal, baseKcal, protein, carbs, fat, weight: w, day, formula: Math.round(formula), learned: learned?.ready ? learned : null };
}

// ---------- learned calories (what you really burn) ----------

// Food in, against which way your weight is heading: 3,500 kcal a pound. Uses
// the four weeks before this one, so the number moves once a week, not daily.
// Only well-logged days count, so a day with one snack in it doesn't make it
// look like you live on air. Needs 14 of those and 6 weigh-ins over 2 weeks.
export const LEARN = { days: 28, foodDays: 14, weighIns: 6, span: 13 };
const learnCache = new WeakMap();
export function learnedBurn(state, key = todayKey()) {
  const week = weekStartKey(key);
  const frozen = Object.isFrozen(state.days);
  let m = frozen ? learnCache.get(state.days) : null;
  if (frozen && !m) learnCache.set(state.days, (m = new Map()));
  if (m?.has(week)) return m.get(week);
  const out = learn(state, week);
  m?.set(week, out);
  return out;
}

function learn(state, week) {
  const p = state.profile;
  const kg = (latestWeight(state, addDays(week, -1)) || 180) * 0.453592;
  const bmr = 10 * kg + 6.25 * (p.heightIn || 70) * 2.54 - 5 * (p.age || 30) + (p.sex === 'female' ? -161 : 5);
  const formula = bmr * (ACTIVITY_LEVELS[p.activity]?.mult || 1.55);
  const food = [];
  const burns = [];
  const weights = [];
  for (let i = LEARN.days; i >= 1; i--) {
    const k = addDays(week, -i);
    const day = state.days[k];
    if (!day) continue;
    const kcal = dayTotals(day).kcal;
    if (kcal >= bmr * 0.6 && kcal < 8000) {
      food.push(kcal);
      burns.push(dayActivity(state, k, kg).burn);
    }
    if (Number(day.weight) > 0) weights.push([LEARN.days - i, Number(day.weight)]);
  }
  const span = weights.length > 1 ? weights[weights.length - 1][0] - weights[0][0] : 0;
  const base = { ready: false, foodDays: food.length, weighIns: weights.length, span, formula: Math.round(formula) };
  if (food.length < LEARN.foodDays || weights.length < LEARN.weighIns || span < LEARN.span) return base;
  // Straight line through the weigh-ins, so one heavy morning doesn't matter.
  const mx = avg(weights.map((x) => x[0]));
  const my = avg(weights.map((x) => x[1]));
  const slope = clamp(sum(weights.map(([x, y]) => (x - mx) * (y - my))) / sum(weights.map(([x]) => (x - mx) ** 2)), -0.4, 0.4);
  const eaten = avg(food);
  const raw = eaten - slope * 3500;
  // More logged days, more trust. It never strays more than 25% from the formula.
  const trust = clamp(0.5 + ((food.length - LEARN.foodDays) / (LEARN.days - LEARN.foodDays)) * 0.5, 0.5, 1);
  const tdee = roundTo(clamp(formula + (raw - formula) * trust, formula * 0.75, formula * 1.25), 10);
  return { ...base, ready: true, tdee, eaten: Math.round(eaten), perWeek: Math.round(slope * 70) / 10, trust, exercise: Math.round(avg(burns)) };
}

// ---------- adaptive calories (rest day vs training day) ----------

// Exercise calories a day that the activity multiplier already assumes:
// sessions a week x about 350 kcal, spread over 7 days. Taking it out and
// adding the day's real burn back is what makes rest days lower.
export const TYPICAL_EXERCISE = { sedentary: 0, light: 100, moderate: 200, very: 300, athlete: 350 };
const SESSION_KCAL = (kg) => Math.round(4.5 * kg * 0.75); // a 45-minute lift
const MAX_BURN = 1000; // the most one day's exercise can add

// Never below resting burn, and never below 1,500 (men) / 1,200 (women).
export const safeFloor = (bmr, sex) => roundTo(Math.max(bmr, sex === 'female' ? 1200 : 1500), 10);

const byDateCache = new WeakMap();
function workoutsByDate(state) {
  const ws = state.workouts || [];
  let m = byDateCache.get(ws);
  if (!m) {
    m = new Map();
    for (const w of ws) if (w.endedAt) (m.get(w.date) || m.set(w.date, []).get(w.date)).push(w);
    byDateCache.set(ws, m);
  }
  return m;
}

const minutesOf = (w) => {
  const m = Number(w.durationMin) || (w.startedAt && w.endedAt ? (new Date(w.endedAt) - new Date(w.startedAt)) / 60000 : 0);
  return m > 0 ? Math.min(m, 240) : 45;
};

// Calories one finished workout burned: the logged number when there is one
// (Apple Watch, run log), otherwise an estimate from distance or time.
export function workoutKcal(w, kg, custom = []) {
  if (Number(w.kcal) > 0) return Math.round(Number(w.kcal));
  let cardio = 0;
  let cardioMin = 0;
  let strengthSets = 0;
  for (const it of w.exercises || []) {
    const ex = getExercise(it.exId, custom);
    const done = (it.sets || []).filter((s) => s.done);
    if (ex?.mode === 'cardio') {
      for (const s of done) {
        const min = Number(s.minutes) || 0;
        const mi = Number(s.distance) || 0;
        cardioMin += min;
        if (Number(s.kcal) > 0) cardio += Number(s.kcal);
        else if (mi && (ex.pattern === 'run' || ex.pattern === 'walk')) cardio += mi * kg * (ex.pattern === 'run' ? 1.6 : 0.85);
        else if (min) cardio += min * kg * (3 + 0.6 * (Number(w.effort) || 5)) / 60;
      }
    } else strengthSets += done.filter((s) => s.type !== 'warmup').length;
  }
  if (strengthSets) {
    // Strength: about 4.5 METs for the time not spent on cardio.
    const min = Math.max(10, minutesOf(w) - cardioMin);
    cardio += 4.5 * kg * (min / 60);
  }
  return Math.round(cardio);
}

// Watch active calories on days without a workout, for comparing a day's
// active calories with a normal rest day. Needs 4 such days in the last 28.
function restActiveBaseline(state, key) {
  const byDate = workoutsByDate(state);
  const vals = [];
  for (let i = 1; i <= 28; i++) {
    const k = addDays(key, -i);
    const a = state.days[k]?.activeCal;
    if (a > 0 && !byDate.get(k)?.length) vals.push(a);
  }
  if (vals.length < 4) return null;
  vals.sort((a, b) => a - b);
  return vals[Math.floor(vals.length / 2)];
}

// What kind of day it was for food: workouts logged that day, plus Health
// active calories above a normal rest day (taking whichever is bigger, so a
// Watch workout isn't counted twice).
export function dayActivity(state, key = todayKey(), kg = latestWeight(state, key) * 0.453592) {
  const ws = workoutsByDate(state).get(key) || [];
  const fromWorkouts = sum(ws.map((w) => workoutKcal(w, kg, state.customExercises)));
  const active = state.days[key]?.activeCal || null;
  let fromHealth = 0;
  if (active) {
    const base = restActiveBaseline(state, key);
    if (base != null) fromHealth = Math.max(0, active - base);
  }
  const burn = Math.min(MAX_BURN, Math.round(Math.max(fromWorkouts, fromHealth)));
  const kind = ws.length ? (burn >= 600 ? 'big' : 'training') : fromHealth >= 250 ? 'active' : 'rest';
  return { kind, burn, workouts: ws.length, fromWorkouts: Math.round(fromWorkouts), fromHealth: Math.round(fromHealth), active, source: fromHealth > fromWorkouts ? 'health' : 'workouts' };
}

export const DAY_KINDS = {
  rest: { label: 'Rest day', color: '#8E8E93' },
  active: { label: 'Active day', color: '#64D2FF' },
  training: { label: 'Training day', color: '#30D158' },
  big: { label: 'Big training day', color: '#FF9F0A' },
};

export function dayTotals(day) {
  const items = day.food || [];
  const t = (f) => sum(items.map((i) => (Number(i[f]) || 0) * (i.qty ?? 1)));
  return { kcal: Math.round(t('kcal')), p: Math.round(t('p')), c: Math.round(t('c')), f: Math.round(t('f')) };
}

// ---------- activity ----------

export const finishedWorkouts = (state) => state.workouts.filter((w) => w.endedAt);
export const workoutsOn = (state, key) => finishedWorkouts(state).filter((w) => w.date === key);
export const focusMinutesOn = (state, key) => sum(state.focus.filter((f) => f.date === key).map((f) => f.minutes));
export const tasksOn = (state, key) => state.tasks.filter((t) => t.date === key);

export function workoutVolume(w) {
  let vol = 0;
  for (const ex of w.exercises || []) for (const s of ex.sets || []) if (s.done && s.type !== 'warmup') vol += (Number(s.weight) || 0) * (Number(s.reps) || 0);
  return Math.round(vol);
}

// ---------- habits ----------

export function habitStatus(state, key, habit) {
  const day = getDayRaw(state, key);
  const manual = day.habits?.[habit.id];
  let value = null;
  let target = habit.target;
  let done = false;
  switch (habit.link) {
    case 'protein': {
      value = dayTotals(day).p;
      target = targets(state, key).protein;
      done = value >= target;
      break;
    }
    case 'steps':
      value = day.steps || 0;
      target = state.profile.stepGoal;
      done = value >= target;
      break;
    case 'workout':
      value = workoutsOn(state, key).length;
      target = 1;
      done = value > 0;
      break;
    case 'water':
      value = day.waterOz || 0;
      done = value >= (target || 80);
      break;
    case 'sleep':
      value = day.sleep;
      done = value != null && value >= (target || 7);
      break;
    case 'focus':
      value = focusMinutesOn(state, key);
      done = value >= (target || 60);
      break;
    default:
      if (habit.kind === 'count') {
        value = Number(manual) || 0;
        done = value >= (target || 1);
      } else {
        done = manual === true;
      }
  }
  // A manual check always counts (e.g. marking a recovery day as done).
  if (manual === true) done = true;
  return { value, target, done, auto: !!habit.link };
}

export const activeHabits = (state) => state.habits.filter((h) => !h.archived);

export const habitSkipped = (state, key, h) => !!state.days[key]?.skips?.[h.id];

// How many times this habit was done in the week of `key`, up to and including it.
export function habitWeekCount(state, key, h, whole = false) {
  let n = 0;
  const start = weekStartKey(key);
  const end = whole ? addDays(start, 6) : key;
  for (let k = start; k <= end; k = addDays(k, 1)) if (habitStatus(state, k, h).done) n++;
  return n;
}

// Is the habit expected on this day? "x times a week" habits become due only
// when there are just enough days left to reach the number.
export function habitDue(state, key, h) {
  if (habitSkipped(state, key, h) || easeOn(state, key)) return false;
  if ((h.paused && key >= h.paused) || (h.pauses || []).some(([a, b]) => key >= a && key < b)) return false;
  if (h.days?.length) return h.days.includes(parseKey(key).getDay());
  if (h.perWeek) {
    const start = weekStartKey(key);
    const before = key === start ? 0 : habitWeekCount(state, addDays(key, -1), h);
    const left = 7 - daysBetween(start, key);
    return h.perWeek - before >= left;
  }
  return true;
}

// Only habits that are expected today, plus any extras you did anyway.
export function habitsDone(state, key) {
  let done = 0;
  let total = 0;
  for (const h of activeHabits(state)) {
    const d = habitStatus(state, key, h).done;
    if (d) done++;
    if (d || habitDue(state, key, h)) total++;
  }
  return { done, total };
}

export function dayHasData(state, key) {
  const d = state.days[key];
  if (d && (d.food?.length || d.weight || d.steps || d.sleep || d.mood || d.note || Object.keys(d.habits || {}).length || d.waterOz)) return true;
  return workoutsOn(state, key).length > 0 || tasksOn(state, key).some((t) => t.done) || focusMinutesOn(state, key) > 0;
}

// A day counts toward the streak when at least half your habits are done or you trained.
export function isActiveDay(state, key) {
  const { done, total } = habitsDone(state, key);
  return (total > 0 && done >= Math.ceil(total / 2)) || workoutsOn(state, key).length > 0;
}

export function streak(state) {
  const today = todayKey();
  const todayActive = isActiveDay(state, today);
  let cur = 0;
  let k = todayActive ? today : addDays(today, -1);
  // An easy day ("Not feeling 100%") holds the streak: it doesn't count, or break it.
  while (isActiveDay(state, k) || easeOn(state, k)) {
    if (isActiveDay(state, k)) cur++;
    k = addDays(k, -1);
    if (cur > 3650) break;
  }
  return { current: cur, todayActive };
}

// Days off and skipped days neither add to a streak nor break it. Habits with a
// weekly number count weeks instead of days.
// Every time you've ever done a habit. A missed day can't take one away.
const totalsCache = new WeakMap();
export function habitTotal(state, h) {
  let c = totalsCache.get(state);
  if (!c) totalsCache.set(state, (c = { view: { ...state, days: Object.freeze({ ...state.days }) }, n: new Map() }));
  if (c.n.has(h.id)) return c.n.get(h.id);
  // Workouts and focus time can sit on days without a saved day of their own.
  const keys = new Set(Object.keys(state.days));
  if (h.link === 'workout') for (const w of finishedWorkouts(state)) keys.add(w.date);
  if (h.link === 'focus') for (const f of state.focus) keys.add(f.date);
  let n = 0;
  for (const k of keys) if (habitStatus(c.view, k, h).done) n++;
  c.n.set(h.id, n);
  return n;
}
export const HABIT_MARKS = [10, 25, 50, 100, 200, 300, 500, 750, 1000, 1500, 2000, 3000, 5000];
export const nextMark = (n) => HABIT_MARKS.find((x) => x > n) || Math.ceil((n + 1) / 1000) * 1000;

export function habitStreak(state, habit) {
  const today = todayKey();
  if (habit.perWeek) {
    let n = 0;
    let k = weekStartKey(today);
    if (habitWeekCount(state, k, habit, true) < habit.perWeek) k = addDays(k, -7);
    for (let i = 0; i < 520; i++) {
      const c = habitWeekCount(state, k, habit, true);
      if (c >= habit.perWeek) n++;
      else if (!easedInWeek(state, k) || c < habit.perWeek - easedInWeek(state, k)) break; // easy days hold the week
      k = addDays(k, -7);
    }
    return n;
  }
  let k = habitStatus(state, today, habit).done ? today : addDays(today, -1);
  let n = 0;
  let idle = 0;
  while (n < 3650 && idle < 60) {
    if (habitStatus(state, k, habit).done) {
      n++;
      idle = 0;
    } else if (habitDue(state, k, habit)) break;
    else idle++;
    k = addDays(k, -1);
  }
  return n;
}

// ---------- XP & levels ----------

export function dayXP(state, key) {
  const day = getDayRaw(state, key);
  const parts = [];
  const hd = habitsDone(state, key).done;
  if (hd) parts.push(['Habits', hd * 10]);
  const tasks = tasksOn(state, key).filter((t) => t.done);
  if (tasks.length) parts.push(['Tasks', sum(tasks.map((t) => (t.priority ? 25 : 15)))]);
  const ws = workoutsOn(state, key);
  if (ws.length) parts.push(['Workouts', ws.length * 50 + sum(ws.map((w) => (w.prCount || 0) * 20))]);
  // Effort bonus: up to +20 per workout for pushing hard and beating last time.
  const bonus = sum(ws.map((w) => Math.round(workoutScore(state, w).score / 5)));
  if (bonus) parts.push(['Workout score', bonus]);
  const fm = focusMinutesOn(state, key);
  if (fm) parts.push(['Focus', Math.floor(fm / 5)]);
  if (day.mood) parts.push(['Check-in', 5]);
  if (day.note) parts.push(['Reflection', 5]);
  const logs = Math.min((day.food || []).length * 2, 20);
  if (logs) parts.push(['Food logging', logs]);
  const routines = Object.keys(day.routines || {}).length;
  if (routines) parts.push(['Routines', routines * 15]);
  if (day.urges) parts.push(['Urges resisted', day.urges * 10]);
  return { total: sum(parts.map((p) => p[1])), parts };
}

export function allActivityKeys(state) {
  const keys = new Set(Object.keys(state.days));
  state.workouts.forEach((w) => w.endedAt && keys.add(w.date));
  state.tasks.forEach((t) => t.done && t.date && keys.add(t.date));
  state.focus.forEach((f) => keys.add(f.date));
  return [...keys].sort();
}

export function totalXP(state) {
  return sum(allActivityKeys(state).map((k) => dayXP(state, k).total));
}

// Level n -> n+1 costs 100 + 50*(n-1) XP.
export function levelInfo(xp) {
  let level = 1;
  let floor = 0;
  let need = 100;
  while (xp >= floor + need) {
    floor += need;
    level++;
    need = 100 + 50 * (level - 1);
  }
  return { level, into: xp - floor, need, pct: (xp - floor) / need };
}

// ---------- recovery ----------

// Each hard set adds fatigue to the muscles it trains; fatigue fades linearly
// over 48h (smaller muscles) or 72h (larger ones). How the set felt scales it
// (easy 0.75x ... all out 1.4x). Cardio counts too: minutes x how hard the
// session was (w.effort 1-10, unanswered = moderate) x how leg-heavy it is.
function setLoad(s) {
  if (FEELS[s.feel]) return FEELS[s.feel].load;
  return s.type === 'failure' ? 1.3 : 1;
}

export function cardioMinutes(item) {
  return sum((item.sets || []).filter((s) => s.done).map((s) => Number(s.minutes) || (Number(s.distance) || 0) * 10 || 0));
}

function fatigueModel(state, now = Date.now()) {
  const base = Object.fromEntries(Object.keys(MUSCLES).map((m) => [m, 0]));
  const detail = Object.fromEntries(DETAIL_KEYS.map((m) => [m, 0]));
  const lastBase = {};
  const lastDetail = {};
  const sources = {};
  const ws = [...finishedWorkouts(state), ...(state.activeWorkout ? [state.activeWorkout] : [])];
  for (const w of ws) {
    const t = new Date(w.endedAt || w.startedAt).getTime();
    const hours = (now - t) / 36e5;
    if (!Number.isFinite(hours) || hours > 96 || hours < -1) continue;
    for (const item of w.exercises || []) {
      const ex = getExercise(item.exId, state.customExercises);
      if (!ex) continue;
      let amount; // fatigue points a main muscle gets from this item
      if (ex.mode === 'cardio') {
        const mins = cardioMinutes(item);
        if (!mins) continue;
        amount = Math.min(60, mins * cardioLoad(ex.id) * effortFactor(w.effort) * 0.9);
      } else {
        const sets = (item.sets || []).filter((s) => s.done && s.type !== 'warmup');
        if (!sets.length) continue;
        amount = sum(sets.map(setLoad)) * 11;
      }
      const fade = (win) => Math.max(0, 1 - Math.max(0, hours) / win);
      const applyBase = (m, share) => {
        if (!(m in base)) return;
        base[m] += amount * share * fade(MUSCLES[m].window);
        if (!lastBase[m] || lastBase[m] < t) lastBase[m] = t;
      };
      ex.primary.forEach((m) => applyBase(m, 1));
      ex.secondary.forEach((m) => applyBase(m, 4 / 11));
      for (const { m, w: share } of detailFor(ex)) {
        const hit = amount * share * fade(DETAIL[m].window);
        detail[m] += hit;
        if (!lastDetail[m] || lastDetail[m] < t) lastDetail[m] = t;
        if (hit >= 1) (sources[m] ||= []).push({ workoutId: w.id, title: ex.mode === 'cardio' ? ex.name : w.title || ex.name, exName: ex.name, at: t, hit: Math.round(hit), effort: ex.mode === 'cardio' ? w.effort ?? null : null, cardio: ex.mode === 'cardio' });
      }
    }
  }
  return { base, detail, lastBase, lastDetail, sources };
}

export function recovery(state, now = Date.now()) {
  const { base, lastBase } = fatigueModel(state, now);
  const out = {};
  const sore = state.days[dateKey(new Date(now))]?.sore || {};
  for (const m of Object.keys(MUSCLES)) out[m] = { pct: Math.round(Math.min(clamp(100 - base[m], 0, 100), SORE_CAP[sore[m]] ?? 100)), last: lastBase[m] || null };
  return out;
}

// Saying a muscle is sore today holds its recovery down for the day, whatever
// the training log says (lib/soreness.js).
const SORE_CAP = { 1: 85, 2: 55, 3: 25 };

// The detailed regions the body map draws, with what caused the fatigue.
export function muscleRecovery(state, now = Date.now()) {
  const { detail, lastDetail, sources } = fatigueModel(state, now);
  const out = {};
  const sore = state.days[dateKey(new Date(now))]?.sore || {};
  for (const m of DETAIL_KEYS) {
    const src = Object.values(
      (sources[m] || []).reduce((acc, s) => {
        const k = `${s.workoutId}:${s.cardio ? s.exName : ''}`;
        acc[k] = acc[k] ? { ...acc[k], hit: acc[k].hit + s.hit } : s;
        return acc;
      }, {}),
    ).sort((a, b) => b.hit - a.hit);
    const level = sore[DETAIL[m].parent] || 0;
    const pct = Math.round(Math.min(clamp(100 - detail[m], 0, 100), SORE_CAP[level] ?? 100));
    const hoursLeft = detail[m] > 0 ? Math.ceil((Math.min(100, detail[m]) / 100) * DETAIL[m].window) : 0;
    out[m] = { pct, last: lastDetail[m] || null, sources: src.slice(0, 3), hoursLeft, sore: level };
  }
  return out;
}

// Effective sets per region over the last 7 days (feel-weighted), against a
// weekly target, for the "This week" map.
export const WEEKLY_TARGET = { chest: 10, frontDelts: 6, sideDelts: 8, rearDelts: 6, traps: 6, lats: 10, upperBack: 8, lowerBack: 5, biceps: 8, triceps: 8, forearms: 4, abs: 8, obliques: 5, glutes: 10, abductors: 4, adductors: 4, quads: 10, hamstrings: 8, calves: 8 };
export function weeklyEffective(state, endKey = todayKey()) {
  const start = addDays(endKey, -6);
  const out = Object.fromEntries(DETAIL_KEYS.map((m) => [m, 0]));
  for (const w of finishedWorkouts(state)) {
    if (w.date < start || w.date > endKey) continue;
    for (const item of w.exercises || []) {
      const ex = getExercise(item.exId, state.customExercises);
      if (!ex) continue;
      let n;
      if (ex.mode === 'cardio') n = Math.min(4, (cardioMinutes(item) / 10) * cardioLoad(ex.id) * (effortFactor(w.effort) / 0.9));
      else n = sum((item.sets || []).filter((s) => s.done && s.type !== 'warmup').map((s) => FEELS[s.feel]?.effective ?? 1));
      for (const { m, w: share } of detailFor(ex)) out[m] += n * (share >= 1 ? 1 : share >= 0.5 ? 0.5 : share);
    }
  }
  return Object.fromEntries(DETAIL_KEYS.map((m) => [m, { sets: Math.round(out[m] * 10) / 10, target: WEEKLY_TARGET[m], pct: Math.min(1.5, out[m] / WEEKLY_TARGET[m]) }]));
}

// ---------- workout score ----------

// 0-100 for one finished workout, built so showing up always earns points and
// pushing (hard sets, hitting targets, beating last time) earns the rest.
const FEEL_PTS = { easy: 0.45, good: 0.8, hard: 1, max: 1 };
const scoreCache = new WeakMap();
export function workoutScore(state, w) {
  let byId = scoreCache.get(state.workouts);
  if (!byId) scoreCache.set(state.workouts, (byId = new Map()));
  const key = w.endedAt ? w.id : null;
  if (key && byId.has(key)) return byId.get(key);
  const res = scoreWorkout(state, w);
  if (key) byId.set(key, res);
  return res;
}
function scoreWorkout(state, w) {
  const parts = [];
  const items = (w.exercises || []).map((it) => ({ it, ex: getExercise(it.exId, state.customExercises) })).filter((x) => x.ex);
  const work = items.flatMap(({ it, ex }) => (it.sets || []).filter((s) => s.done && s.type !== 'warmup').map((s) => ({ s, ex, it })));
  const strength = work.filter((x) => x.ex.mode !== 'cardio');
  const cardio = items.filter((x) => x.ex.mode === 'cardio');
  // Showing up and finishing what was planned.
  const planned = Number(w.plannedSets) || work.length;
  const done = Math.min(1, planned ? work.length / planned : 1);
  parts.push({ key: 'done', label: 'Finished the plan', pts: Math.round(10 + 15 * done), max: 25, note: !strength.length && cardio.length ? `${Math.round(sum(cardio.map((x) => cardioMinutes(x.it))))} min logged` : planned ? `${work.length} of ${planned} sets` : 'Showed up' });
  // Hitting the targets.
  const withTarget = strength.filter((x) => x.s.target && (x.s.target.reps || x.s.target.seconds));
  const hit = withTarget.filter(({ s }) => (Number(s.weight) || 0) > (Number(s.target.weight) || 0) || (s.target.reps ? (Number(s.reps) || 0) >= s.target.reps : (Number(s.seconds) || 0) >= s.target.seconds));
  const hitPct = withTarget.length ? hit.length / withTarget.length : cardio.length ? 1 : 0.7;
  parts.push({ key: 'targets', label: 'Hit your targets', pts: Math.round(25 * hitPct), max: 25, note: withTarget.length ? `${hit.length} of ${withTarget.length} sets on target` : cardio.length && !strength.length ? 'Got it done' : 'No targets this time' });
  // Effort: how the sets felt, or how hard the cardio was.
  const feels = strength.map((x) => x.s.feel).filter((f) => FEEL_PTS[f] != null);
  let effort;
  let effortNote;
  if (feels.length) {
    effort = avg(feels.map((f) => FEEL_PTS[f]));
    const hardN = feels.filter((f) => f === 'hard' || f === 'max').length;
    effortNote = `${hardN} hard set${hardN === 1 ? '' : 's'} of ${feels.length} rated`;
  } else if (cardio.length && w.effort) {
    effort = Math.min(1, 0.35 + w.effort * 0.075);
    effortNote = `Effort ${w.effort}/10`;
  } else {
    effort = 0.7;
    effortNote = 'Rate your sets to earn the full effort points';
  }
  parts.push({ key: 'effort', label: 'Effort', pts: Math.round(25 * effort), max: 25, note: effortNote });
  // Beating last time.
  let better = 0;
  let up = 0;
  let compared = 0;
  for (const { it, ex } of items) {
    const sets = (it.sets || []).filter((s) => s.done && s.type !== 'warmup');
    if (!sets.length) continue;
    const prev = exerciseHistory(state, ex.id, w.id).find((h) => !w.endedAt || h.at < w.endedAt);
    if (!prev) continue;
    compared++;
    const score = (ss) =>
      ex.mode === 'cardio'
        ? sum(ss.map((s) => (Number(s.distance) || 0) * 10 || Number(s.minutes) || 0))
        : Math.max(...ss.map((s) => (ex.mode === 'time' ? Number(s.seconds) || 0 : e1rm(Number(s.weight) || 0, Number(s.reps) || 0) || Number(s.reps) || 0)));
    const now = score(sets);
    const then = score(prev.sets);
    if (now > then + 0.01) {
      better += 1;
      up += 1;
    }
    else if (now >= then - 0.01) better += 0.5;
  }
  const prN = w.prCount || 0;
  const prog = compared ? Math.min(1, better / compared + prN * 0.1) : prN ? 1 : 0.6;
  parts.push({ key: 'progress', label: 'Beat last time', pts: Math.round(25 * prog), max: 25, note: compared ? `${up} of ${compared} ${strength.length ? 'lifts' : 'sessions'} up${better > up ? `, ${Math.round((better - up) * 2)} matched` : ''}${prN ? `, ${prN} PR${prN > 1 ? 's' : ''}` : ''}` : prN ? `${prN} PR${prN > 1 ? 's' : ''}` : strength.length ? 'New lifts set your baseline' : 'First one sets your baseline' });
  const score = clamp(Math.round(sum(parts.map((p) => p.pts))), 0, 100);
  const label = score >= 90 ? 'Beast mode' : score >= 78 ? 'Strong session' : score >= 62 ? 'Solid work' : 'Showed up. That counts';
  return { score, label, parts };
}

export function groupRecovery(rec) {
  const groups = {};
  for (const [m, meta] of Object.entries(MUSCLES)) {
    (groups[meta.group] ||= []).push(rec[m].pct);
  }
  return Object.fromEntries(Object.entries(groups).map(([g, xs]) => [g, Math.round(avg(xs))]));
}

// ---------- readiness ----------

// Yesterday's steps count only when they're the whole day: typed in by hand,
// sent as yesterday's total (steps_y), or synced at 8 PM or later. A morning
// sync leaves a part-day number that would look like a lazy day.
// Steps that arrive wrong from the Health shortcut. A shortcut that sums raw
// step samples counts the iPhone and the Apple Watch both (about double); one
// filtered "in the last 1 day" carries yesterday into a morning sync. The
// number alone can't be corrected, so APEX spots it and keeps synced steps out
// of readiness until the shortcut is fixed. Returns null when steps look fine.
//  - 'double': the person typed a real total that was well under the synced one
//    (settings.stepsCheck, set by the Readiness edit sheet).
//  - 'rolling': a later sync on the same day came in lower than an earlier one,
//    or a sync before 5 AM already had thousands of steps (day.stepsLog).
export function stepsIssue(state, now = new Date()) {
  const chk = state.settings?.stepsCheck || null;
  const fixedAt = chk?.fixedAt ? new Date(chk.fixedAt).getTime() : 0;
  if (chk?.ratio >= 1.25 && chk.at && new Date(chk.at).getTime() > fixedAt) return { kind: 'double', ratio: chk.ratio, at: chk.at };
  for (let i = 0; i < 7; i++) {
    const key = addDays(dateKey(now), -i);
    const log = (state.days?.[key]?.stepsLog || []).filter((x) => new Date(x.at).getTime() > fixedAt);
    for (let j = 0; j < log.length; j++) {
      const t = new Date(log[j].at);
      if (dateKey(t) === key && t.getHours() < 5 && log[j].v > 4000) return { kind: 'rolling', at: log[j].at };
      if (j > 0 && log[j].v < log[j - 1].v - 500) return { kind: 'rolling', at: log[j].at };
    }
  }
  return null;
}

export function stepsFinal(day) {
  if (day?.steps == null) return false;
  if (day.stepsFinal) return true;
  const at = day.stepsAt || (day.synced?.fields?.includes('steps') ? day.synced.at : null);
  if (!at) return true;
  return new Date(at).getHours() >= 20;
}

// Readiness only scores what it knows. Anything missing (no sleep, no
// check-in, no full step count for yesterday) is left out and the rest is
// scaled up to 100, so a missing number never drags the score down or props it up.
export function readiness(state, key = todayKey()) {
  const day = getDayRaw(state, key);
  const prev = getDayRaw(state, addDays(key, -1));
  const parts = [];
  const goal = state.profile.sleepGoal || 7.5;
  if (day.sleep != null && day.sleep > 0) parts.push({ label: 'Sleep', pts: Math.round(clamp(day.sleep / goal, 0, 1) * 40), max: 40, note: `${day.sleep} of ${goal} hrs` });
  else parts.push({ label: 'Sleep', pts: 0, max: 40, note: 'No sleep logged, so it isn’t counted', missing: true });
  const rec = recovery(state);
  const recAvg = avg(Object.values(rec).map((r) => r.pct));
  parts.push({ label: 'Muscle recovery', pts: Math.round((recAvg / 100) * 30), max: 30, note: `${Math.round(recAvg)}% recovered on average` });
  if (day.mood || day.energy) {
    const m = ((day.mood || 3) + (day.energy || 3)) / 10;
    parts.push({ label: 'How you feel', pts: Math.round(m * 20), max: 20, note: `Mood ${day.mood ?? '–'}/5, energy ${day.energy ?? '–'}/5` });
  } else parts.push({ label: 'How you feel', pts: 0, max: 20, note: 'No check-in yet, so it isn’t counted', missing: true });
  const goalSteps = state.profile.stepGoal || 10000;
  const badSteps = stepsIssue(state) && !prev.stepsManual;
  if (prev.steps != null && stepsFinal(prev) && !badSteps) {
    // A normal or quiet day is full marks; only a much bigger day than your
    // goal costs a little, down to 4 at twice the goal.
    const r = prev.steps / goalSteps;
    const pts = r <= 1.3 ? 10 : Math.max(4, Math.round(10 - ((r - 1.3) / 0.7) * 6));
    parts.push({ label: 'Yesterday’s load', pts, max: 10, note: `${prev.steps.toLocaleString()} steps yesterday${pts < 10 ? ', a big day' : ''}` });
  } else
    parts.push({
      label: 'Yesterday’s load',
      pts: 0,
      max: 10,
      note: badSteps && prev.steps != null ? 'Your synced steps are coming in too high, so they’re left out until the Health shortcut is fixed' : prev.steps != null ? `Only part of yesterday was synced (${prev.steps.toLocaleString()} steps), so it isn’t counted` : 'No step data for yesterday, so it isn’t counted',
      missing: true,
    });
  const counted = parts.filter((p) => !p.missing);
  const max = sum(counted.map((p) => p.max));
  const score = clamp(Math.round((sum(counted.map((p) => p.pts)) / (max || 1)) * 100), 0, 100);
  const label = counted.length < 2 ? 'Log sleep or a check-in for a real score' : score >= 80 ? 'Ready to push' : score >= 60 ? 'Good to train' : score >= 40 ? 'Go moderate' : 'Prioritize recovery';
  return { score, label, parts, counted: counted.length };
}

// ---------- strength ----------

export const e1rm = (w, r) => (!w || !r ? 0 : r === 1 ? w : w * (1 + Math.min(r, 15) / 30));

// Completed sets of one exercise, newest workout first.
export function exerciseHistory(state, exId, excludeWorkoutId = null) {
  const out = [];
  for (const w of finishedWorkouts(state)) {
    if (w.id === excludeWorkoutId) continue;
    for (const item of w.exercises || []) {
      if (item.exId !== exId) continue;
      const sets = (item.sets || []).filter((s) => s.done && s.type !== 'warmup');
      if (sets.length) out.push({ date: w.date, workoutId: w.id, at: w.endedAt, sets });
    }
  }
  return out.sort((a, b) => (a.at < b.at ? 1 : -1));
}

export function bestStats(history) {
  let maxW = 0;
  let bestE = 0;
  let bestVol = 0;
  const repsAt = {};
  for (const h of history) {
    for (const s of h.sets) {
      const w = Number(s.weight) || 0;
      const r = Number(s.reps) || 0;
      maxW = Math.max(maxW, w);
      bestE = Math.max(bestE, e1rm(w, r));
      bestVol = Math.max(bestVol, w * r);
      repsAt[w] = Math.max(repsAt[w] || 0, r);
    }
  }
  return { maxW, bestE, bestVol, repsAt };
}

// Which records does a just-finished set beat?
export function detectPRs(state, exId, set, workoutId) {
  const hist = exerciseHistory(state, exId, workoutId);
  if (!hist.length) return [];
  const b = bestStats(hist);
  const w = Number(set.weight) || 0;
  const r = Number(set.reps) || 0;
  const prs = [];
  if (w > 0 && w > b.maxW) prs.push('Heaviest weight');
  if (w > 0 && e1rm(w, r) > b.bestE + 0.01) prs.push('Best estimated max');
  if (w > 0 && b.repsAt[w] != null && r > b.repsAt[w]) prs.push(`Most reps at ${w}`);
  if (w === 0 && r > (b.repsAt[0] || 0)) prs.push('Most reps');
  if (w > 0 && w * r > b.bestVol) prs.push('Best set volume');
  return prs;
}

// Strength score: best estimated max relative to body weight, scaled 0-100 per group.
const STRENGTH_REF = { Chest: 1.25, Back: 1.6, Shoulders: 0.75, Arms: 0.55, Quads: 1.6, Hamstrings: 1.6, Glutes: 1.8, Core: 0.5, Calves: 1.5 };
export function strengthScores(state) {
  const bw = latestWeight(state) || 180;
  const best = {};
  for (const w of finishedWorkouts(state)) {
    for (const item of w.exercises || []) {
      const ex = getExercise(item.exId, state.customExercises);
      if (!ex || ex.mode !== 'weight') continue;
      const top = Math.max(0, ...(item.sets || []).filter((s) => s.done && s.type !== 'warmup').map((s) => e1rm(Number(s.weight), Number(s.reps))));
      if (!top) continue;
      for (const m of ex.primary) {
        const g = MUSCLES[m]?.group;
        if (!g) continue;
        // Dumbbell and unilateral numbers are per hand/side; double them to compare.
        const adj = ex.load === 'db' || ex.load === 'kb' || ex.unilateral ? top * 2 : top;
        best[g] = Math.max(best[g] || 0, adj);
      }
    }
  }
  const scores = {};
  for (const [g, ref] of Object.entries(STRENGTH_REF)) {
    if (best[g]) scores[g] = Math.round(clamp((best[g] / bw / ref) * 70, 0, 100));
  }
  const vals = Object.values(scores);
  return { scores, overall: vals.length ? Math.round(avg(vals)) : null };
}

export function weeklySetsByGroup(state, endKey = todayKey()) {
  const start = addDays(endKey, -6);
  const out = {};
  for (const w of finishedWorkouts(state)) {
    if (w.date < start || w.date > endKey) continue;
    for (const item of w.exercises || []) {
      const ex = getExercise(item.exId, state.customExercises);
      if (!ex || ex.mode === 'cardio') continue;
      const n = (item.sets || []).filter((s) => s.done && s.type !== 'warmup').length;
      for (const m of ex.primary) {
        const g = MUSCLES[m]?.group;
        if (g) out[g] = (out[g] || 0) + n;
      }
    }
  }
  return out;
}

// ---------- goals ----------

// Week, month and year goals start fresh each period. manual counts for the
// period it was typed in (manualFor; older goals: the period they were made in).
export const goalPeriod = (goal, today = todayKey()) => (goal.horizon === 'custom' ? [goal.start, goal.end] : periodRange(goal.horizon, today));
export function goalManual(goal) {
  if (goal.horizon === 'custom') return Number(goal.manual) || 0;
  const from = goal.manualFor || goalPeriod(goal, goal.anchor || todayKey())[0];
  return from === goalPeriod(goal)[0] ? Number(goal.manual) || 0 : 0;
}

export function goalProgress(state, goal) {
  const [start, end] = goalPeriod(goal);
  const linked = state.tasks.filter((t) => t.goalId === goal.id && t.done && t.date >= start && t.date <= end);
  if (goal.kind === 'milestone') {
    const ms = goal.milestones || [];
    const done = ms.filter((m) => m.done || linked.some((t) => t.milestoneId === m.id)).length;
    return { value: done, target: ms.length || 1, pct: ms.length ? done / ms.length : 0, start, end, linked: linked.length };
  }
  const value = goalManual(goal) + linked.length * (Number(goal.perTask) || 1);
  const target = Number(goal.target) || 1;
  return { value, target, pct: clamp(value / target, 0, 1), start, end, linked: linked.length };
}

export const periodLeft = (end) => Math.max(0, daysBetween(todayKey(), end));

// ---------- correlations ----------

function split(keys, test, measure) {
  const yes = [];
  const no = [];
  for (const k of keys) {
    const m = measure(k);
    if (m == null) continue;
    (test(k) ? yes : no).push(m);
  }
  return { yes, no, a: avg(yes), b: avg(no) };
}

export function correlations(state) {
  const keys = allActivityKeys(state).filter((k) => k <= todayKey());
  const out = [];
  const MIN = 3;
  const mood = (k) => state.days[k]?.mood ?? null;
  const sleep = (k) => state.days[k]?.sleep ?? null;
  const t = targets(state);

  const r1 = split(keys, (k) => workoutsOn(state, k).length > 0, mood);
  out.push(
    r1.yes.length >= MIN && r1.no.length >= MIN
      ? { title: 'Mood on workout days', text: `Your mood averages ${r1.a.toFixed(1)} on workout days vs ${r1.b.toFixed(1)} on rest days.`, delta: r1.a - r1.b, n: r1.yes.length + r1.no.length }
      : { title: 'Mood on workout days', pending: `Needs ${Math.max(0, MIN - r1.yes.length)} more workout days and ${Math.max(0, MIN - r1.no.length)} more rest days with a mood check-in.` },
  );

  const r2 = split(keys, (k) => dayTotals(getDayRaw(state, k)).p >= t.protein * 0.9, sleep);
  out.push(
    r2.yes.length >= MIN && r2.no.length >= MIN
      ? { title: 'Sleep on high-protein days', text: `You sleep ${r2.a.toFixed(1)} hrs on days you hit protein vs ${r2.b.toFixed(1)} hrs when you don’t.`, delta: r2.a - r2.b, n: r2.yes.length + r2.no.length }
      : { title: 'Sleep on high-protein days', pending: 'Needs a few more days with both food and sleep logged.' },
  );

  const r3 = split(keys, (k) => (sleep(k) ?? 0) >= 7, (k) => (sleep(k) == null ? null : focusMinutesOn(state, k)));
  out.push(
    r3.yes.length >= MIN && r3.no.length >= MIN
      ? { title: 'Focus vs sleep', text: `After 7+ hrs of sleep you focus ${Math.round(r3.a)} min on average, vs ${Math.round(r3.b)} min after less.`, delta: r3.a - r3.b, n: r3.yes.length + r3.no.length }
      : { title: 'Focus vs sleep', pending: 'Needs more days with sleep logged, some above and some below 7 hrs.' },
  );

  // Best streak triggers: which habit lifts mood the most when done.
  const lifts = [];
  for (const h of activeHabits(state)) {
    const r = split(keys, (k) => habitStatus(state, k, h).done, mood);
    if (r.yes.length >= MIN && r.no.length >= MIN) lifts.push({ h, d: r.a - r.b, a: r.a, b: r.b });
  }
  lifts.sort((a, b) => b.d - a.d);
  if (lifts.length && lifts[0].d > 0) {
    const top = lifts.slice(0, 2).filter((x) => x.d > 0);
    out.push({
      title: 'Best streak triggers',
      text: top.map((x) => `${x.h.name}: mood ${x.a.toFixed(1)} vs ${x.b.toFixed(1)}`).join('. ') + '.',
      delta: top[0].d,
      n: keys.length,
    });
  } else {
    out.push({ title: 'Best streak triggers', pending: 'Needs about a week of habits plus mood check-ins.' });
  }

  const r5 = split(keys, (k) => (state.days[k]?.steps || 0) >= state.profile.stepGoal, (k) => state.days[k]?.energy ?? null);
  if (r5.yes.length >= MIN && r5.no.length >= MIN) {
    out.push({ title: 'Energy on step-goal days', text: `Energy averages ${r5.a.toFixed(1)} when you hit your step goal vs ${r5.b.toFixed(1)} when you don’t.`, delta: r5.a - r5.b, n: r5.yes.length + r5.no.length });
  }

  const factorLift = [];
  for (const f of ['Great Sleep', 'Stressed', 'Sore', 'Locked In', 'Social', 'Solo', 'High Energy', ...(state.customFactors || [])]) {
    const r = split(keys, (k) => (state.days[k]?.factors || []).includes(f), mood);
    if (r.yes.length >= MIN && r.no.length >= MIN) factorLift.push({ f, d: r.a - r.b });
  }
  if (factorLift.length) {
    factorLift.sort((a, b) => Math.abs(b.d) - Math.abs(a.d));
    const x = factorLift[0];
    out.push({ title: 'Biggest mood factor', text: `Days tagged “${x.f}” run ${Math.abs(x.d).toFixed(1)} points ${x.d >= 0 ? 'higher' : 'lower'} on mood.`, delta: x.d, n: keys.length });
  }
  return out;
}

// ---------- CSV ----------

export const CSV_COLUMNS = ['Date', 'Phase', 'Weight_lbs', 'Steps', 'Sleep_Hrs', 'Calories', 'Protein_g', 'Carbs_g', 'Fat_g', 'Mood_Score', 'Energy_Score', 'Habits_Completed', 'Tasks_Completed', 'Focus_Minutes', 'Workouts_Completed', 'XP_Earned', 'Daily_Note', 'Alcohol_Drinks', 'Alcohol_kcal'];

const csvCell = (v) => {
  if (v == null) return '';
  const s = String(v);
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function csvRow(state, key) {
  const day = getDayRaw(state, key);
  const t = dayTotals(day);
  const phase = day.phase || state.profile.phase;
  const alc = alcoholOn(day);
  return [
    key,
    PHASES[phase]?.label || phase,
    day.weight ?? '',
    day.steps ?? '',
    day.sleep ?? '',
    day.food?.length ? t.kcal : '',
    day.food?.length ? t.p : '',
    day.food?.length ? t.c : '',
    day.food?.length ? t.f : '',
    day.mood ?? '',
    day.energy ?? '',
    habitsDone(state, key).done,
    tasksOn(state, key).filter((x) => x.done).length,
    focusMinutesOn(state, key),
    workoutsOn(state, key).length,
    dayXP(state, key).total,
    day.note || '',
    alc.drinks.length ? alc.std : '',
    alc.drinks.length ? alc.kcal : '',
  ];
}

export function buildCSV(state, keys = null) {
  const ks = keys || allActivityKeys(state).filter((k) => dayHasData(state, k));
  const lines = [CSV_COLUMNS.join(',')];
  for (const k of ks) lines.push(csvRow(state, k).map(csvCell).join(','));
  return lines.join('\r\n') + '\r\n';
}

// ---------- end-of-day save chip ----------

export function readyToSave(state, key = todayKey()) {
  if (workoutsOn(state, key).length) return true;
  const tasks = tasksOn(state, key);
  if (tasks.length && tasks.filter((t) => t.done).length / tasks.length >= 0.85) return true;
  const kcal = dayTotals(getDayRaw(state, key)).kcal;
  return kcal > 0 && kcal / targets(state, key).kcal >= 0.85;
}
