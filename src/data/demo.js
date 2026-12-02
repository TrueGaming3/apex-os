// "Load Demo Day": fills today plus the 13 days before it with realistic sample
// data so every chart and insight can be tried. Everything it adds is tagged
// so "Remove demo data" takes it all back out. Days that already have your own
// data are never touched.
import { emptyDay } from '../state/defaults.js';
import { addDays, todayKey } from '../lib/util.js';

const r = (a, b) => a + Math.random() * (b - a);
const ri = (a, b) => Math.round(r(a, b));
const pick = (xs) => xs[Math.floor(Math.random() * xs.length)];

const FOODS = [
  { name: 'Greek yogurt power bowl', kcal: 420, p: 35, c: 40, f: 13 },
  { name: 'Chicken, rice and broccoli', kcal: 560, p: 50, c: 55, f: 13 },
  { name: 'Protein shake', kcal: 250, p: 40, c: 10, f: 5 },
  { name: 'Salmon, potatoes and asparagus', kcal: 600, p: 42, c: 45, f: 26 },
  { name: 'Egg and veggie scramble', kcal: 440, p: 34, c: 30, f: 19 },
  { name: 'Apple and almonds', kcal: 220, p: 6, c: 25, f: 12 },
  { name: 'Turkey chili', kcal: 480, p: 42, c: 40, f: 14 },
];

const PLAN = [
  { title: 'Push', items: [['bb-bench', 165, 8], ['ohp', 95, 8], ['db-incline', 55, 10], ['rope-pushdown', 50, 12]] },
  { title: 'Pull', items: [['bb-row', 155, 8], ['lat-pulldown', 140, 10], ['face-pull', 40, 15], ['db-curl', 30, 10]] },
  { title: 'Legs', items: [['back-squat', 225, 6], ['rdl', 185, 8], ['leg-press', 360, 10], ['standing-calf', 150, 12]] },
];

export function loadDemo(d) {
  const today = todayKey();
  const tag = { days: [], at: new Date().toISOString() };
  let w0 = 182.4;
  let workoutN = 0;
  for (let i = 13; i >= 0; i--) {
    const k = addDays(today, -i);
    const existing = d.days[k];
    const hasOwn = existing && (existing.food?.length || existing.weight || existing.steps || existing.mood);
    w0 -= r(0.02, 0.12);
    const trained = i % 2 === 0 || i === 0;
    const sleep = Math.round(r(5.8, 8.6) * 10) / 10;
    if (!hasOwn) {
      const day = { ...emptyDay(), ...(existing || {}) };
      day.weight = Math.round((w0 + r(-0.6, 0.6)) * 10) / 10;
      day.sleep = sleep;
      day.steps = ri(5200, 13800);
      day.activeCal = ri(320, 780);
      day.waterOz = pick([48, 64, 72, 80, 88, 96]);
      day.mood = Math.max(1, Math.min(5, Math.round(2.4 + (sleep - 6.5) * 0.8 + (trained ? 0.8 : 0) + r(-0.6, 0.6))));
      day.energy = Math.max(1, Math.min(5, Math.round(2.6 + (sleep - 6.5) * 0.9 + r(-0.5, 0.8))));
      day.factors = [sleep > 7.5 && 'Great Sleep', trained && Math.random() > 0.5 && 'Sore', Math.random() > 0.7 && 'Stressed', Math.random() > 0.6 && 'Locked In', Math.random() > 0.7 && 'Social'].filter(Boolean);
      day.food = Array.from({ length: ri(3, 5) }, (_, j) => ({ id: `demo-f-${k}-${j}`, ...pick(FOODS), qty: 1, time: `${8 + j * 3}:00`, grade: null, source: 'demo', portion: '1 serving' }));
      day.habits = { 'h-caffeine': Math.random() > 0.3 };
      if (!day.habits['h-caffeine']) delete day.habits['h-caffeine'];
      day.note = pick(['Hit every set today.', 'Meal prepped for the week.', 'Long walk after dinner felt great.', 'Busy day, still got protein in.', 'Slept in and felt sharp.', '']);
      day.demo = true;
      d.days[k] = day;
      tag.days.push(k);
    }
    // Focus sessions and tasks
    d.focus.push({ id: `demo-fo-${k}`, date: k, category: pick(['deep', 'study', 'deep', 'recovery']), minutes: Math.round(r(20, 40 + sleep * 8)), label: '', taskId: null, at: `${k}T15:00:00` });
    d.tasks.push({ id: `demo-t-${k}`, title: pick(['Plan the week', 'Answer emails', 'Study for 45 min', 'Clean the kitchen', 'Call mom']), date: k, time: null, priority: true, goalId: null, milestoneId: null, done: Math.random() > 0.25, doneAt: `${k}T18:00:00`, createdAt: `${k}T08:00:00`, steps: [] });
    if (i % 4 === 1) d.journal.push({ id: `demo-j-${k}`, date: k, at: `${k}T21:30:00`, text: pick(['Felt strong in the gym. Squats moved fast.', 'Hard day at work but I still trained. Proud of that.', 'Noticed I sleep better when I stop screens early.', 'Grocery run done; fridge is full of good food.']), mood: d.days[k]?.mood ?? null, factors: [] });
    if (trained && i > 0) {
      const plan = PLAN[workoutN % 3];
      const bump = Math.floor(workoutN / 3) * 5;
      workoutN++;
      const start = new Date(`${k}T17:30:00`);
      d.workouts.push({
        id: `demo-w-${k}`,
        date: k,
        startedAt: start.toISOString(),
        endedAt: new Date(start.getTime() + 55 * 60000).toISOString(),
        gymId: d.activeGymId,
        splitDay: plan.title.toLowerCase(),
        goal: 'muscle',
        title: plan.title,
        exercises: plan.items.map(([exId, wt, reps], j) => ({
          uid: `demo-i-${k}-${j}`,
          exId,
          rest: 90,
          note: '',
          group: null,
          // How each set felt: easier early in the block, harder on the last set.
          sets: [0, 1, 2].map((s) => ({ id: `demo-s-${k}-${j}-${s}`, type: 'working', weight: wt + bump, reps: reps - (s === 2 ? 1 : 0), done: true, prs: [], feel: s === 2 ? pick(['hard', 'hard', 'max']) : s === 1 ? pick(['good', 'hard']) : pick(['easy', 'good']), target: { weight: wt + bump, reps } })),
        })),
        notes: '',
        prCount: workoutN > 3 ? 1 : 0,
        plannedSets: 12,
        durationMin: 55,
        demo: true,
      });
    }
  }
  // Apple Watch runs: one rated yesterday, one from this morning waiting for
  // "how hard was it?" so the prompt and the leg recovery both show up.
  const runs = [
    { id: 'demo-run-1', daysAgo: 1, hour: 7, exId: 'outdoor-run', minutes: 34, miles: 3.6, kcal: 410, effort: 7 },
    { id: 'demo-run-2', daysAgo: 0, hour: 7, exId: 'outdoor-run', minutes: 28, miles: 3.1, kcal: 350, effort: null },
    { id: 'demo-run-3', daysAgo: 5, hour: 9, exId: 'bike', minutes: 45, miles: 12.4, kcal: 520, effort: 5 },
  ];
  for (const x of runs) {
    if (d.workouts.some((w) => w.id === x.id)) continue;
    const end = new Date();
    end.setDate(end.getDate() - x.daysAgo);
    end.setHours(x.hour, 30, 0, 0);
    if (end > new Date()) end.setTime(Date.now() - 60 * 60000);
    const start = new Date(end.getTime() - x.minutes * 60000);
    d.workouts.push({
      id: x.id,
      date: addDays(today, -x.daysAgo),
      startedAt: start.toISOString(),
      endedAt: end.toISOString(),
      gymId: null,
      splitDay: 'cardio',
      goal: 'muscle',
      title: x.exId === 'bike' ? 'Stationary bike' : 'Outdoor run',
      exercises: [{ uid: `${x.id}-i`, exId: x.exId, rest: 0, note: '', group: null, sets: [{ id: `${x.id}-s`, type: 'working', done: true, minutes: x.minutes, distance: x.miles, kcal: x.kcal }] }],
      notes: '',
      prCount: 0,
      durationMin: x.minutes,
      kcal: x.kcal,
      source: 'health',
      healthId: `${x.exId}:demo-${x.daysAgo}`,
      effort: x.effort,
      demo: true,
    });
  }
  if (!d.goals.some((g) => g.id === 'demo-g1')) {
    d.goals.push({ id: 'demo-g1', title: 'Train 4 times', horizon: 'week', kind: 'numeric', target: 4, unit: 'sessions', perTask: 1, manual: 2, milestones: [], archived: false, anchor: today, createdAt: tag.at });
    d.goals.push({ id: 'demo-g2', title: 'Launch side project', horizon: 'month', kind: 'milestone', target: 0, unit: '', perTask: 1, manual: 0, milestones: [{ id: 'demo-m1', text: 'Write the plan', done: true }, { id: 'demo-m2', text: 'Build the first version', done: false }, { id: 'demo-m3', text: 'Share with 5 people', done: false }], archived: false, anchor: today, createdAt: tag.at });
  }
  if (!d.badHabits.some((b) => b.id === 'demo-b1')) d.badHabits.push({ id: 'demo-b1', name: 'Late-night scrolling', replacement: 'Read 5 pages in bed', icon: 'Smartphone', startedAt: new Date(Date.now() - 6.4 * 864e5).toISOString(), bestMs: 9 * 864e5, resets: [] });
  if (!d.favorites.some((f) => f.id === 'demo-fav1')) d.favorites.push({ id: 'demo-fav1', name: 'Protein shake', portion: '1 scoop + milk', kcal: 250, p: 40, c: 10, f: 5 });
  d.meta.demo = tag;
  return d;
}

export function removeDemo(d) {
  const keys = d.meta.demo?.days || [];
  for (const k of keys) if (d.days[k]?.demo) delete d.days[k];
  const notDemo = (x) => !String(x.id || '').startsWith('demo-');
  d.focus = d.focus.filter(notDemo);
  d.tasks = d.tasks.filter(notDemo);
  d.journal = d.journal.filter(notDemo);
  d.workouts = d.workouts.filter(notDemo);
  d.goals = d.goals.filter(notDemo);
  d.badHabits = d.badHabits.filter(notDemo);
  d.favorites = d.favorites.filter(notDemo);
  d.meta.demo = null;
  return d;
}
