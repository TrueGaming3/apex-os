// Fitness extras that top fitness apps have: weekly training goal and week streak,
// running records and weekly miles, run plans, shoe mileage, strength goals with an
// ETA and a monthly recap. Pure logic; the screens live in tabs/train/Fitness.jsx.
//
// Runs come from state.workouts like every other workout: a finished entry whose
// exercises hold a cardio item (outdoor-run, treadmill-run, walk, ...) with sets
// { minutes, distance (miles), kcal }. Apple Health imports set w.source = 'health'.
// w.effort is 1 to 10 (null until answered). w.shoeId is optional.
import { finishedWorkouts, workoutVolume, e1rm } from '../state/derive.js';
import { getExercise } from '../data/exercises.js';
import { easeOn, easedInWeek } from './ease.js';
import { addDays, clamp, dateKey, daysBetween, parseKey, sum, todayKey, uid, weekStartKey } from './util.js';

export const RUN_IDS = new Set(['outdoor-run', 'treadmill-run']);
export const FOOT_IDS = new Set(['outdoor-run', 'treadmill-run', 'walk', 'hike']);
export const MEASURES = [
  { key: 'waist', label: 'Waist', unit: 'in', down: true },
  { key: 'chest', label: 'Chest', unit: 'in' },
  { key: 'arms', label: 'Arms', unit: 'in' },
  { key: 'thighs', label: 'Thighs', unit: 'in' },
  { key: 'hips', label: 'Hips', unit: 'in', down: true },
  { key: 'neck', label: 'Neck', unit: 'in' },
  { key: 'bodyFat', label: 'Body fat', unit: '%', down: true },
];

export const fitnessData = (state) => ({ weeklyGoal: 4, mileGoal: 10, measurements: [], photos: [], liftGoals: [], runPlan: null, shoes: [], program: null, planned: [], sessions: [], ...(state.fitness || {}) });

// ---------- runs ----------

// One entry per cardio item in a finished workout.
export function cardioSessions(state) {
  const out = [];
  for (const w of finishedWorkouts(state)) {
    for (const it of w.exercises || []) {
      const ex = getExercise(it.exId, state.customExercises);
      if (!ex || ex.mode !== 'cardio') continue;
      const done = (it.sets || []).filter((s) => s.done);
      if (!done.length) continue;
      const minutes = sum(done.map((s) => s.minutes));
      const miles = sum(done.map((s) => s.distance));
      out.push({ w, exId: it.exId, name: ex.name, date: w.date, at: w.endedAt, minutes, miles, kcal: sum(done.map((s) => s.kcal)), run: RUN_IDS.has(it.exId), foot: FOOT_IDS.has(it.exId), effort: w.effort ?? null, shoeId: w.shoeId || null });
    }
  }
  return out.sort((a, b) => (a.at < b.at ? 1 : -1));
}

export const runs = (state) => cardioSessions(state).filter((s) => s.run);

export function fmtPace(minPerMile) {
  if (!minPerMile || !Number.isFinite(minPerMile)) return '–';
  const total = Math.round(minPerMile * 60);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}

// Reads a time typed the way people say it: "28:45", "1:02:30", "30" or
// "30.5" (minutes). Returns minutes, or null when it can't.
export function parseClock(text) {
  let t = String(text ?? '').trim().replace(/[^\d:.,]/g, '').replace(/,/g, '.');
  if (!t) return null;
  // The iPhone number pad has no colon, so 2845 and 28.45 both mean 28:45.
  if (/^\d{3,6}$/.test(t)) t = `${t.slice(0, -4) ? `${t.slice(0, -4)}:` : ''}${t.slice(-4, -2)}:${t.slice(-2)}`;
  else if (/^\d+\.\d{2}(\.\d{2})?$/.test(t)) t = t.replace(/\./g, ':');
  if (!t.includes(':')) {
    const n = Number(t);
    return Number.isFinite(n) && n > 0 ? n : null;
  }
  const parts = t.split(':').map(Number);
  if (parts.some((n) => !Number.isFinite(n)) || parts.length > 3) return null;
  const [h, m, s] = parts.length === 3 ? parts : [0, ...parts];
  const min = h * 60 + m + s / 60;
  return min > 0 ? min : null;
}

// A workout can hold lifts and a cardio finisher. Editing or deleting "the run"
// must only touch its cardio part.
export const cardioItem = (w) => (w?.exercises || []).find((it) => getExercise(it.exId)?.mode === 'cardio') || w?.exercises?.[0] || null;
export const isMixed = (w) => (w?.exercises || []).length > 1;
export function removeCardio(d, id) {
  const w = d.workouts.find((x) => x.id === id);
  if (w && isMixed(w)) {
    const it = cardioItem(w);
    w.exercises = w.exercises.filter((x) => x !== it);
  } else d.workouts = d.workouts.filter((x) => x.id !== id);
}

// Any two of distance, time and pace give the third. Pace is minutes per mile.
export function solveRun({ miles, minutes, pace }) {
  const mi = Number(miles) > 0 ? Number(miles) : null;
  let min = Number(minutes) > 0 ? Number(minutes) : null;
  let p = Number(pace) > 0 ? Number(pace) : null;
  if (!min && mi && p) min = mi * p;
  if (!p && mi && min) p = min / mi;
  return { miles: mi, minutes: min, pace: p };
}

export function fmtDuration(min) {
  if (!min) return '–';
  const s = Math.round(min * 60);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}` : `${m}:${String(sec).padStart(2, '0')}`;
}

// Best times are estimated from whole-run pace, so a 4-mile run at 8:00/mi
// counts as an 8:00 mile and a 24:51 5K. Paces faster than 3:30/mi are ignored as bad data.
const DISTANCES = [
  { key: 'mile', label: 'Fastest mile', miles: 1 },
  { key: '5k', label: 'Fastest 5K', miles: 3.107 },
  { key: '10k', label: 'Fastest 10K', miles: 6.214 },
  { key: 'half', label: 'Fastest half marathon', miles: 13.109 },
];

export function runRecords(state, list = runs(state)) {
  const valid = list.filter((r) => r.miles > 0 && r.minutes > 0 && r.minutes / r.miles >= 3.5);
  const records = [];
  for (const d of DISTANCES) {
    const pool = valid.filter((r) => r.miles >= d.miles - 0.02);
    if (!pool.length) continue;
    const best = pool.reduce((a, b) => (b.minutes / b.miles < a.minutes / a.miles ? b : a));
    records.push({ key: d.key, label: d.label, value: fmtDuration((best.minutes / best.miles) * d.miles), date: best.date, workoutId: best.w.id });
  }
  if (valid.length) {
    const longest = valid.reduce((a, b) => (b.miles > a.miles ? b : a));
    records.push({ key: 'longest', label: 'Longest run', value: `${longest.miles.toFixed(1)} mi`, date: longest.date, workoutId: longest.w.id });
  }
  const weeks = {};
  list.forEach((r) => (weeks[weekStartKey(r.date)] = (weeks[weekStartKey(r.date)] || 0) + (r.miles || 0)));
  const bestWeek = Object.entries(weeks).sort((a, b) => b[1] - a[1])[0];
  if (bestWeek && bestWeek[1] > 0) records.push({ key: 'week', label: 'Most miles in a week', value: `${bestWeek[1].toFixed(1)} mi`, date: bestWeek[0] });
  return records;
}

// Records the newest run set (it holds a record nobody else beat before it).
export function newRunRecords(state) {
  const list = runs(state);
  if (!list.length) return [];
  const latest = list[0];
  const before = runRecords(state, list.slice(1));
  const now = runRecords(state, list);
  return now.filter((r) => r.workoutId === latest.w.id && r.key !== 'week' && (before.find((b) => b.key === r.key)?.workoutId ?? null) !== r.workoutId);
}

export function weekMiles(state, key = todayKey(), runOnly = true) {
  const start = weekStartKey(key);
  const end = addDays(start, 6);
  return sum(cardioSessions(state).filter((s) => (runOnly ? s.run : s.foot) && s.date >= start && s.date <= end).map((s) => s.miles));
}

// ---------- weekly goal and week streak ----------

export function trainingDays(state) {
  return new Set(finishedWorkouts(state).map((w) => w.date));
}

export function weekDaysTrained(state, key = todayKey(), days = trainingDays(state)) {
  const start = weekStartKey(key);
  let n = 0;
  for (let i = 0; i < 7; i++) if (days.has(addDays(start, i))) n++;
  return n;
}

// Weeks in a row (Monday to Sunday) that met the goal. This week only counts once
// it's met, and never breaks the streak while it's still running.
export function weekStreak(state, goal = fitnessData(state).weeklyGoal) {
  const days = trainingDays(state);
  const thisWeek = weekStartKey();
  const thisMet = weekDaysTrained(state, thisWeek, days) >= goal;
  let streak = thisMet ? 1 : 0;
  let wk = addDays(thisWeek, -7);
  let best = 0;
  // A week cut short by easy days ("Not feeling 100%") holds the streak.
  const held = (k) => {
    const e = easedInWeek(state, k);
    return e > 0 && weekDaysTrained(state, k, days) >= goal - e;
  };
  for (let i = 0; i < 520; i++) {
    if (weekDaysTrained(state, wk, days) >= goal) streak++;
    else if (!held(wk)) break;
    wk = addDays(wk, -7);
  }
  // Best streak over the last 2 years.
  let run = 0;
  for (let i = 104; i >= 0; i--) {
    const k = addDays(thisWeek, -7 * i);
    if (weekDaysTrained(state, k, days) >= goal) best = Math.max(best, ++run);
    else if (i > 0 && !held(k)) run = 0;
  }
  return { streak, best: Math.max(best, streak), thisMet };
}

// The last n weeks for a small history strip.
export function recentWeeks(state, n = 8, goal = fitnessData(state).weeklyGoal) {
  const days = trainingDays(state);
  const thisWeek = weekStartKey();
  return Array.from({ length: n }, (_, i) => {
    const k = addDays(thisWeek, -7 * (n - 1 - i));
    const d = weekDaysTrained(state, k, days);
    return { week: k, days: d, met: d >= goal, current: k === thisWeek };
  });
}

// A short nudge that says what's left this week.
export function weekNudge(state) {
  const goal = fitnessData(state).weeklyGoal;
  const done = weekDaysTrained(state);
  const daysLeft = 7 - ((parseKey(todayKey()).getDay() + 6) % 7);
  const trainedToday = trainingDays(state).has(todayKey());
  const left = goal - done;
  if (left <= 0) return done > goal ? `Goal smashed: ${done} of ${goal} days. Anything more is a bonus.` : 'Weekly goal done. Your streak is safe.';
  if (easeOn(state)) return 'Easing off. Your week streak is safe.';
  const slots = daysLeft - (trainedToday ? 1 : 0);
  if (left > slots) return `${left} more days would have been needed. New week, new streak on Monday.`;
  if (left === slots) return `${left} more ${left === 1 ? 'day' : 'days'}, and ${slots === 1 ? 'today is the last chance' : 'every day left counts'}.`;
  return `${left} more ${left === 1 ? 'day' : 'days'} to keep the streak. ${slots} days left this week.`;
}

// ---------- shoes ----------

// Miles per shoe. A run counts toward its own w.shoeId, or toward the default
// shoe if it has none and happened while that shoe was in use.
export function shoeMiles(state) {
  const f = fitnessData(state);
  const out = Object.fromEntries(f.shoes.map((s) => [s.id, Number(s.startMiles) || 0]));
  const def = f.shoes.find((s) => s.default && !s.retired);
  for (const s of cardioSessions(state)) {
    if (!s.foot || !s.miles) continue;
    if (s.exId === 'walk' && !s.shoeId) continue; // walks only count when picked on purpose
    const id = s.shoeId && out[s.shoeId] != null ? s.shoeId : def && s.date >= def.added ? def.id : null;
    if (id) out[id] += s.miles;
  }
  return out;
}

// ---------- strength goals ----------

// Best estimated 1-rep max per workout day for one exercise, oldest first.
export function e1rmSeries(state, exId) {
  const byDay = {};
  for (const w of finishedWorkouts(state)) {
    for (const it of w.exercises || []) {
      if (it.exId !== exId) continue;
      for (const s of it.sets || []) {
        if (!s.done || s.type === 'warmup') continue;
        const v = e1rm(Number(s.weight), Number(s.reps));
        if (v > (byDay[w.date] || 0)) byDay[w.date] = v;
      }
    }
  }
  return Object.entries(byDay)
    .sort((a, b) => (a[0] < b[0] ? -1 : 1))
    .map(([date, v]) => ({ date, v: Math.round(v) }));
}

// Progress toward a lift goal plus an ETA from the trend of the last 10 weeks.
export function liftGoalStatus(state, goal) {
  const series = e1rmSeries(state, goal.exId);
  const target = e1rm(Number(goal.weight), Number(goal.reps) || 1);
  const current = series.length ? Math.max(...series.slice(-3).map((p) => p.v)) : 0;
  const best = series.length ? Math.max(...series.map((p) => p.v)) : 0;
  const start = goal.start ?? (series[0]?.v || 0);
  const pct = target > start ? clamp((best - start) / (target - start), 0, 1) : best >= target ? 1 : 0;
  const done = best >= target;
  let eta = null;
  let perWeek = null;
  const recent = series.filter((p) => daysBetween(p.date, todayKey()) <= 70);
  if (!done && recent.length >= 3) {
    // Least-squares slope in lb per day.
    const xs = recent.map((p) => daysBetween(recent[0].date, p.date));
    const ys = recent.map((p) => p.v);
    const mx = sum(xs) / xs.length;
    const my = sum(ys) / ys.length;
    const den = sum(xs.map((x) => (x - mx) ** 2));
    const slope = den ? sum(xs.map((x, i) => (x - mx) * (ys[i] - my))) / den : 0;
    perWeek = Math.round(slope * 7 * 10) / 10;
    if (slope > 0.02) {
      const days = Math.ceil((target - current) / slope);
      if (days < 730) eta = addDays(todayKey(), Math.max(1, days));
    }
  }
  return { series, target: Math.round(target), current, best, start, pct, done, eta, perWeek };
}

// ---------- monthly recap ----------

const HEAVY = [
  [400000, 'a blue whale', 300000],
  [90000, 'a loaded semi truck', 80000],
  [13000, 'an elephant', 13000],
  [4000, 'a car', 4000],
  [1000, 'a grand piano', 1000],
  [0, 'a fridge', 250],
];

export function heavyThing(lbs) {
  const [, name, each] = HEAVY.find(([min]) => lbs >= min);
  const n = lbs / each;
  return n >= 1.5 ? `${Math.round(n).toLocaleString()} × ${name.replace(/^an? /, '')}${Math.round(n) === 1 ? '' : 's'}` : name;
}

// uptoDay (1-31) limits the month to its first days, so this month so far can be
// compared fairly with the same point last month.
export function monthStats(state, month, uptoDay = 31) {
  const inMonth = (d) => d.startsWith(month) && Number(d.slice(8, 10)) <= uptoDay;
  const ws = finishedWorkouts(state).filter((w) => inMonth(w.date));
  const cardio = cardioSessions(state).filter((s) => inMonth(s.date));
  const days = new Set(ws.map((w) => w.date));
  const minutes = sum(ws.map((w) => w.durationMin ?? (w.endedAt && w.startedAt ? (new Date(w.endedAt) - new Date(w.startedAt)) / 6e4 : 0)));
  const volume = sum(ws.map((w) => w.volume || workoutVolume(w)));
  const prs = sum(ws.map((w) => w.prCount || 0));
  const sets = sum(ws.flatMap((w) => (w.exercises || []).map((it) => (it.sets || []).filter((s) => s.done && s.type !== 'warmup').length)));
  const exCount = {};
  ws.forEach((w) => (w.exercises || []).forEach((it) => getExercise(it.exId, state.customExercises)?.mode !== 'cardio' && (exCount[it.exId] = (exCount[it.exId] || 0) + (it.sets || []).filter((s) => s.done).length)));
  const topId = Object.entries(exCount).sort((a, b) => b[1] - a[1])[0]?.[0];
  const weeks = {};
  [...days].forEach((d) => (weeks[weekStartKey(d)] = (weeks[weekStartKey(d)] || 0) + 1));
  const bestWeek = Object.entries(weeks).sort((a, b) => b[1] - a[1])[0];
  const efforts = ws.map((w) => w.effort).filter((e) => e != null);
  return {
    month,
    workouts: ws.length,
    days: days.size,
    hours: Math.round((minutes / 60) * 10) / 10,
    volume: Math.round(volume),
    prs,
    sets,
    miles: Math.round(sum(cardio.filter((c) => c.run).map((c) => c.miles)) * 10) / 10,
    cardioMin: Math.round(sum(cardio.map((c) => c.minutes))),
    topExercise: topId ? getExercise(topId, state.customExercises)?.name : null,
    bestWeek: bestWeek ? { week: bestWeek[0], days: bestWeek[1] } : null,
    avgEffort: efforts.length ? Math.round((sum(efforts) / efforts.length) * 10) / 10 : null,
  };
}

export const prevMonth = (month) => {
  const d = parseKey(`${month}-01`);
  d.setMonth(d.getMonth() - 1);
  return dateKey(d).slice(0, 7);
};

export const monthName = (month) => parseKey(`${month}-01`).toLocaleString('en-US', { month: 'long', year: 'numeric' });

// ---------- run plans ----------
// A plan is stored as its settings only ({ goal, start, days, done }); the sessions
// are rebuilt from those, so plan wording can improve without touching saved data.

export const RUN_GOALS = {
  first5k: { label: 'First 5K', weeks: 8, perWeek: 3, desc: 'Walk/run intervals up to 30 minutes of running' },
  faster5k: { label: 'Faster 5K', weeks: 6, perWeek: 3, desc: 'Easy runs, speed intervals and a longer run' },
  '10k': { label: '10K', weeks: 8, perWeek: 3, desc: 'Build to 6+ miles with one quality session a week' },
  half: { label: 'Half marathon', weeks: 12, perWeek: 4, desc: 'Long runs up to 11 miles, then a taper' },
};

const st = (kind, min) => ({ kind, sec: Math.round(min * 60) });
const repeat = (n, a, b) => Array.from({ length: n }, (_, i) => (i < n - 1 || !b ? [a, b] : [a])).flat().filter(Boolean);

// Walk/run progression for a first 5K (minutes run / walk, reps).
const C5K = [
  [1, 1.5, 8], [1.5, 2, 6], [2, 1.5, 6], [3, 1.5, 5],
  [5, 2, 3], [8, 2, 2], [12, 2, 2], [20, 0, 1],
];

function session(goal, week, n, total) {
  const taper = week === total;
  const id = `${goal}-${week}-${n}`;
  if (goal === 'first5k') {
    let [run, walk, reps] = C5K[week - 1];
    if (week === 8) [run, walk, reps] = n === 1 ? [22, 0, 1] : n === 2 ? [25, 0, 1] : [30, 0, 1];
    const steps = [st('warm', 5), ...repeat(reps, st('run', run), walk ? st('walk', walk) : null), st('cool', 5)];
    return { id, week, n, type: 'walkrun', title: walk ? `Run ${run} min, walk ${walk} min × ${reps}` : `Run ${run} minutes without stopping`, steps };
  }
  const base = { faster5k: 2.5, '10k': 3, half: 3.5 }[goal];
  const grow = { faster5k: 0.25, '10k': 0.35, half: 0.4 }[goal];
  const easyMi = Math.round((base + grow * Math.min(week - 1, total - 3)) * (taper ? 0.6 : 1) * 2) / 2;
  if (n === 1 || (goal === 'half' && n === 3)) {
    return { id, week, n, type: 'easy', title: `Easy ${easyMi} miles`, miles: easyMi, steps: [st('easy', easyMi * 11)] };
  }
  if (n === 2) {
    if (week % 2 === 1 || goal === 'faster5k') {
      const reps = clamp(3 + Math.floor(week / 2), 4, 8) - (taper ? 2 : 0);
      const fast = goal === 'faster5k' ? 1.5 : 2;
      return { id, week, n, type: 'intervals', title: `Speed: ${reps} × ${fast} min fast`, steps: [st('warm', 10), ...repeat(reps, st('fast', fast), st('jog', 1.5)), st('cool', 8)] };
    }
    const tempo = clamp(8 + week * 2, 10, 30) - (taper ? 8 : 0);
    return { id, week, n, type: 'tempo', title: `Tempo: ${tempo} min comfortably hard`, steps: [st('warm', 10), st('tempo', tempo), st('cool', 8)] };
  }
  const longTop = { faster5k: 5, '10k': 7, half: 11 }[goal];
  const longStart = { faster5k: 3, '10k': 4, half: 5 }[goal];
  let longMi = Math.round(longStart + ((longTop - longStart) * (week - 1)) / Math.max(1, total - 2));
  if (week >= total - 1) longMi = week === total ? (goal === 'half' ? 13.1 : goal === '10k' ? 6.2 : 3.1) : longTop;
  const race = week === total;
  return { id, week, n, type: race ? 'race' : 'long', title: race ? `Race day: ${longMi} miles, go for it` : `Long run: ${longMi} miles easy`, miles: longMi, steps: [st(race ? 'race' : 'easy', longMi * (race ? 9.5 : 11.5))] };
}

export function planSessions(plan) {
  if (!plan) return [];
  const g = RUN_GOALS[plan.goal];
  if (!g) return [];
  const days = [...(plan.days || [])].sort((a, b) => a - b).slice(0, g.perWeek);
  const out = [];
  for (let wk = 1; wk <= g.weeks; wk++) {
    for (let n = 1; n <= g.perWeek; n++) {
      const s = session(plan.goal, wk, n, g.weeks);
      const dow = days[n - 1] ?? Math.min(6, (n - 1) * 2);
      s.date = plan.moved?.[s.id] || addDays(plan.start, (wk - 1) * 7 + dow); // moved: from the training calendar
      s.done = plan.done?.[s.id] || null;
      s.skipped = !s.done && !!plan.skipped?.[s.id];
      out.push(s);
    }
  }
  return out;
}

export function planStatus(plan) {
  const all = planSessions(plan);
  if (!all.length) return null;
  const today = todayKey();
  const next = all.find((s) => !s.done && !s.skipped);
  const doneN = all.filter((s) => s.done).length;
  const week = clamp(Math.floor(daysBetween(plan.start, today) / 7) + 1, 1, RUN_GOALS[plan.goal].weeks);
  const thisWeek = all.filter((s) => s.week === week);
  return { all, next, doneN, total: all.length, week, weeks: RUN_GOALS[plan.goal].weeks, thisWeek, today: all.find((s) => s.date === today && !s.done && !s.skipped) || null, finished: !next };
}

export const STEP_LABEL = { warm: 'Warm up: brisk walk', run: 'Run', walk: 'Walk', cool: 'Cool down: walk', easy: 'Easy run', fast: 'Fast', jog: 'Easy jog', tempo: 'Tempo: comfortably hard', race: 'Race pace' };
export const STEP_COLOR = { warm: '#FF9F0A', run: '#30D158', walk: '#0A84FF', cool: '#5E5CE6', easy: '#30D158', fast: '#FF453A', jog: '#0A84FF', tempo: '#FF9F0A', race: '#FF375F' };

// Saves a finished run as a workout so history, XP, recovery and records all see it.
export function makeRunWorkout(state, { exId = 'outdoor-run', minutes, miles, effort = null, startedAt, endedAt, title, planSession = null, shoeId = null, kcal = null, source = 'manual' }) {
  const end = endedAt ? new Date(endedAt) : new Date();
  const start = startedAt ? new Date(startedAt) : new Date(end.getTime() - (Number(minutes) || 0) * 6e4);
  return {
    id: uid(),
    date: dateKey(start),
    startedAt: start.toISOString(),
    endedAt: end.toISOString(),
    gymId: null,
    splitDay: 'cardio',
    goal: 'endurance',
    title: title || getExercise(exId)?.name || 'Run',
    exercises: [{ uid: uid(), exId, rest: 0, note: '', group: null, sets: [{ id: uid(), type: 'working', minutes: Number(minutes) || 0, distance: miles ? Number(miles) : null, kcal: kcal ? Number(kcal) : null, done: true }] }],
    notes: '',
    prCount: 0,
    durationMin: Math.round(Number(minutes) || 0),
    effort: effort == null ? null : clamp(Math.round(effort), 1, 10),
    source,
    shoeId,
    planSession,
  };
}
