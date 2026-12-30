// "Load Demo Day": fills today plus the 13 days before it with realistic sample
// data so every chart and insight can be tried. Everything it adds is tagged
// so "Remove demo data" takes it all back out. Days that already have your own
// data are never touched.
import { emptyDay, gameDefaults } from '../state/defaults.js';
import { GYM_PRESETS, makeGym } from './gyms.js';
import { addDays, parseKey, todayKey, weekStartKey } from '../lib/util.js';
import { makeDrink } from '../lib/alcohol.js';
import { groceryKey } from '../lib/kitchen.js';
import { makePantryItem } from '../lib/pantry.js';
import { catchUp, makeProgram, programSessions } from '../lib/programs.js';
import * as CAL from '../lib/calendar.js';
const { storeEvents } = CAL;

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

// Drinks for the Alcohol section: weekend nights, a glass of wine on a weeknight,
// 3 last night (so the "morning after" card shows) and two glasses of wine
// tonight, which lands the week near the 14-drink limit so those cards show.
const DRINKS = [
  { name: 'Modelo Especial', type: 'beer', oz: 12, abv: 4.4, kcal: 145, c: 14 },
  { name: 'Michelob Ultra', type: 'light', oz: 12, abv: 4.2, kcal: 95, c: 3 },
  { name: 'Cabernet Sauvignon', type: 'wine', oz: 5, abv: 13.5 },
  { name: 'Margarita', type: 'cocktail', oz: 8, abv: 12, kcal: 275, c: 30 },
  { name: 'White Claw', type: 'seltzer', oz: 12, abv: 5, kcal: 100, c: 2 },
  { name: 'Tequila shot', type: 'spirit', oz: 1.5, abv: 40 },
];
function demoDrinks(k, i) {
  const dow = parseKey(k).getDay();
  const plan = i === 0 ? [[2, 2]] : i === 1 ? [[0, 2], [5, 1]] : dow === 5 ? [[4, 2], [5, 2]] : dow === 6 ? [[3, 1], [0, 2]] : dow === 3 ? [[2, 1]] : [];
  return plan.map(([n, qty], j) => ({ ...makeDrink({ ...DRINKS[n], qty, source: 'demo' }), id: `demo-a-${k}-${j}`, time: `${19 + j}:30` }));
}

const PLAN = [
  { title: 'Push', items: [['bb-bench', 165, 8], ['ohp', 95, 8], ['db-incline', 55, 10], ['rope-pushdown', 50, 12]] },
  { title: 'Pull', items: [['bb-row', 155, 8], ['lat-pulldown', 140, 10], ['face-pull', 40, 15], ['db-curl', 30, 10]] },
  { title: 'Legs', items: [['back-squat', 225, 6], ['rdl', 185, 8], ['leg-press', 360, 10], ['standing-calf', 150, 12]] },
];

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

// Anything you logged makes the day yours. Marks the app sets by itself don't count.
const APP_FIELDS = ['synced', 'phase'];
const dayHasOwn = (day) => {
  const blank = emptyDay();
  return Object.keys(day).some((f) => !APP_FIELDS.includes(f) && day[f] != null && !same(day[f], blank[f]) && !(typeof day[f] === 'object' && !Object.keys(day[f]).length));
};

// Takes the sample values out of a demo day and keeps what you added or
// changed on top. base is the day as the demo wrote it (missing for demos
// loaded before APEX kept it: then the fields the demo always fills are dropped).
function stripDemoDay(day, base) {
  const out = emptyDay();
  for (const f of Object.keys(day)) {
    if (f === 'demo') continue;
    const v = day[f];
    if (f === 'food') {
      out.food = (v || []).filter((x) => !String(x.id || '').startsWith('demo-'));
    } else if (!base) {
      // Old demo: it filled these fields itself, so your own values in them can't be told apart.
      if (!DEMO_DAY_FIELDS.includes(f)) out[f] = v;
      else if (f === 'habits') out.habits = Object.fromEntries(Object.entries(v || {}).filter(([k]) => k !== 'h-caffeine'));
    } else if (same(v, base[f])) {
      continue;
    } else if (f === 'waterOz') out.waterOz = Math.max(0, (Number(v) || 0) - (Number(base.waterOz) || 0));
    else if (v && typeof v === 'object' && !Array.isArray(v)) out[f] = Object.fromEntries(Object.entries(v).filter(([k, x]) => !same(x, base[f]?.[k])));
    else out[f] = v;
  }
  return out;
}
const DEMO_DAY_FIELDS = ['weight', 'sleep', 'steps', 'stepsAt', 'stepsFinal', 'stepsLog', 'activeCal', 'waterOz', 'mood', 'energy', 'factors', 'habits', 'note'];

export function loadDemo(d) {
  const today = todayKey();
  const tag = { days: [], at: new Date().toISOString() };
  let w0 = 182.4;
  let workoutN = 0;
  for (let i = 13; i >= 0; i--) {
    const k = addDays(today, -i);
    const existing = d.days[k];
    const hasOwn = !!existing && dayHasOwn(existing);
    w0 -= r(0.02, 0.12);
    // Lifting every other day, with a few rest days (7, 6 and 4 days ago have
    // no lift or run) so the rest-day calorie target shows in Fuel's week list.
    const trained = (i % 2 === 0 && i !== 4 && i !== 6) || i === 0;
    const anyWork = trained || [13, 11, 9, 5, 3, 1].includes(i);
    const sleep = Math.round(r(5.8, 8.6) * 10) / 10;
    if (!hasOwn) {
      const day = { ...emptyDay(), ...(existing || {}) };
      day.weight = Math.round((w0 + r(-0.6, 0.6)) * 10) / 10;
      day.sleep = sleep;
      day.steps = ri(5200, 13800);
      // Synced like the Health shortcut does, with the log APEX checks for wrong counts.
      day.stepsAt = `${k}T21:00:00`;
      day.stepsFinal = i > 0;
      day.stepsLog = [{ at: `${k}T12:00:00`, v: Math.round(day.steps * 0.45) }, { at: `${k}T21:00:00`, v: day.steps }];
      // Watch active calories: lower on rest days, higher on workout days.
      day.activeCal = anyWork ? ri(560, 860) : ri(300, 420);
      day.waterOz = pick([48, 64, 72, 80, 88, 96]);
      day.mood = Math.max(1, Math.min(5, Math.round(2.4 + (sleep - 6.5) * 0.8 + (trained ? 0.8 : 0) + r(-0.6, 0.6))));
      day.energy = Math.max(1, Math.min(5, Math.round(2.6 + (sleep - 6.5) * 0.9 + r(-0.5, 0.8))));
      day.factors = [sleep > 7.5 && 'Great Sleep', trained && Math.random() > 0.5 && 'Sore', Math.random() > 0.7 && 'Stressed', Math.random() > 0.6 && 'Locked In', Math.random() > 0.7 && 'Social'].filter(Boolean);
      day.food = Array.from({ length: ri(3, 5) }, (_, j) => ({ id: `demo-f-${k}-${j}`, ...pick(FOODS), qty: 1, time: `${8 + j * 3}:00`, grade: null, source: 'demo', portion: '1 serving' }));
      day.food.push(...demoDrinks(k, i));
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
        templateId: `demo-tpl-${plan.title.toLowerCase()}`,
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
  // Game mode: start it two weeks back and give each demo day its quests, so
  // levels, stats, the weekly boss, coins and HP all have history to show.
  d.game = { ...gameDefaults(), ...(d.game || {}) };
  tag.game = { startedAt: d.game.startedAt, quests: [] };
  const gStart = addDays(today, -13);
  if (!d.game.startedAt || d.game.startedAt > gStart) d.game.startedAt = gStart;
  for (let i = 13; i >= 0; i--) {
    const k = addDays(today, -i);
    if (d.game.quests[k]) continue;
    d.game.quests[k] = i % 2 === 0 ? ['train', 'meals', 'checkin'] : i === 3 ? ['cardio', 'focus', 'journal'] : ['recover', 'focus', 'journal'];
    tag.game.quests.push(k);
  }
  // Last week's boss was beatable, so the demo shows a win as well as an escape.
  const lastWk = weekStartKey(addDays(today, -7));
  if (!d.game.bosses[lastWk]) {
    d.game.bosses[lastWk] = { name: 'Sugar Wraith', lore: 'Haunts the snack drawer after 9 PM.', parts: [{ key: 'workouts', target: 3 }, { key: 'quests', target: 10 }] };
    tag.game.boss = lastWk;
  }
  // A background and a title you'd have unlocked by now, only if you haven't
  // picked your own.
  if (d.game.look === 'midnight' && !d.game.title) {
    d.game.look = 'violet';
    d.game.title = 'w10';
    tag.game.unlocks = true;
  }
  const rewards = [
    ['demo-rw-1', 'Cheat meal', 300],
    ['demo-rw-2', 'Movie night', 200],
    ['demo-rw-3', 'New running shoes', 1500],
  ];
  for (const [id, name, cost] of rewards) if (!d.game.rewards.some((r) => r.id === id)) d.game.rewards.push({ id, name, cost });
  // A Watch run from this morning brought in from the Health app export (route
  // map, heart rate, climb) waiting for "how hard was it?" (prompt + leg
  // recovery), and an older Watch ride.
  const runs = [
    { id: 'demo-run-2', daysAgo: 0, hour: 7, exId: 'outdoor-run', minutes: 28, miles: 3.1, kcal: 350, effort: null, detail: { hkId: 'hk:demo-run', title: 'Outdoor run', avgHr: 156, maxHr: 178, climbFt: 112, polyline: 'oa|wFvikbMuJb@yIfB_HjD{EbFoCrGmAvH[nI@zIH|IDpIE|HIbHAbGZ`FlAzDnCxCzErB~GpAxIn@tJNtJOxIo@~GqAzEsBnCyClA{DZaFAcGIcHE}HDqIH}I@{I[oImAwHoCsG{EcF_HkDyIgBuJc@' } },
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
      healthId: x.detail ? null : `${x.exId}:demo-${x.daysAgo}`,
      ...(x.detail ? { hkId: x.detail.hkId, title: x.detail.title, avgHr: x.detail.avgHr, maxHr: x.detail.maxHr, climbFt: x.detail.climbFt, polyline: x.detail.polyline } : {}),
      effort: x.effort,
      demo: true,
    });
  }
  if (!d.goals.some((g) => g.id === 'demo-g1')) {
    d.goals.push({ id: 'demo-g1', title: 'Train 4 times', horizon: 'week', kind: 'numeric', target: 4, unit: 'sessions', perTask: 1, manual: 2, milestones: [], archived: false, anchor: today, createdAt: tag.at });
    d.goals.push({ id: 'demo-g2', title: 'Launch side project', horizon: 'month', kind: 'milestone', target: 0, unit: '', perTask: 1, manual: 0, milestones: [{ id: 'demo-m1', text: 'Write the plan', done: true }, { id: 'demo-m2', text: 'Build the first version', done: false }, { id: 'demo-m3', text: 'Share with 5 people', done: false }], archived: false, anchor: today, createdAt: tag.at });
  }
  if (!d.badHabits.some((b) => b.id === 'demo-b1')) d.badHabits.push({ id: 'demo-b1', name: 'Late-night scrolling', replacement: 'Read 5 pages in bed', icon: 'Smartphone', startedAt: new Date(Date.now() - 6.4 * 864e5).toISOString(), bestMs: 9 * 864e5, resets: [] });
  // A routine with pinned steps, to try "Short on time" on.
  if (!d.routines.some((r) => r.id === 'demo-rt1')) {
    const st = (n, text, min, keep = false) => ({ id: `demo-rt1-${n}`, text, seconds: min * 60, keep });
    d.routines.push({ id: 'demo-rt1', name: 'Out the door', icon: 'Timer', steps: [st(1, 'Shower', 8, true), st(2, 'Skincare', 3), st(3, 'Make breakfast', 10), st(4, 'Pack gym bag', 4, true), st(5, 'Tidy the kitchen', 6), st(6, 'Check today’s plan', 2)] });
  }
  if (!d.favorites.some((f) => f.id === 'demo-fav1')) d.favorites.push({ id: 'demo-fav1', name: 'Protein shake', portion: '1 scoop + milk', kcal: 250, p: 40, c: 10, f: 5 });
  // A second, detailed gym so the gym editor has something to show: a pinned
  // location, a machine out of order, notes and per-machine weight settings.
  if (!d.gyms.some((g) => g.id === 'demo-gym-1')) {
    const preset = GYM_PRESETS.commercial;
    d.gyms.push({
      ...makeGym('Downtown Iron (sample)', preset),
      id: 'demo-gym-1',
      equipment: [...preset.equipment, 'tbar', 'pendulum', 'sled', 'turf', 'battleropes'],
      dbMax: 150,
      details: {
        legpress: { note: 'Back corner, seat 4' },
        pendulum: { note: 'Usually free before 6 PM' },
        cablecross: { max: 200, step: 10 },
        pulldown: { max: 250, step: 10 },
        hacksquat: { out: true, note: 'Cable snapped, staff say fixed by Friday' },
      },
      location: { lat: 30.26715, lng: -97.74306, address: 'Congress Ave, Austin, TX', source: 'search' },
      radius: 250,
    });
  }
  addFitnessDemo(d, today);
  if (!d.favorites.some((f) => f.id === 'demo-fav2')) {
    const { id, time, qty, source, ...ultra } = makeDrink(DRINKS[1]);
    d.favorites.push({ ...ultra, id: 'demo-fav2' });
  }
  addKitchenDemo(d, today, tag);
  addSavedDemo(d, tag);
  // Shows the "steps coming in too high" fix on Readiness, as if a real total
  // of 7,900 was typed against a synced 15,200 (removed with the demo).
  if (!d.settings.weather) d.settings.weather = { name: 'Sample town', lat: 0, lon: 0, demo: true, was: d.settings.weather ?? null };
  if (!d.settings.stepsCheck) d.settings.stepsCheck = { synced: 15200, real: 7900, ratio: 1.92, at: new Date().toISOString(), demo: true };
  addAgendaDemo(d, today, tag);
  addPlanningDemo(d, today, tag);
  addTrainingDemo(d, today, tag);
  // What the demo wrote on each day, so removing it later keeps your own logs.
  tag.base = Object.fromEntries(tag.days.map((k) => [k, { ...structuredClone(d.days[k]), food: [] }]));
  d.meta.demo = tag;
  return d;
}

// Recipe library and meal prep: a few saved library recipes, a Sunday-style
// prep session (2 recipes, 9 portions) and two library dinners on the week
// plan, so Kitchen › My recipes, Meal prep and This week all show the new parts.
const DEMO_SAVED = ['lib-butter-basted-cast-iron-ribeye', 'lib-keto-egg-roll-in-a-bowl', 'lib-carnivore-smash-patties-with-butter', 'lib-meal-prep-breakfast-burritos', 'lib-sheet-pan-salmon-with-asparagus-and-potatoes', 'lib-pan-seared-salmon-in-butter'];
function addKitchenDemo(d, today, tag) {
  const already = new Set(d.savedLibrary || []);
  tag.savedLibrary = DEMO_SAVED.filter((id) => !already.has(id));
  d.savedLibrary = [...tag.savedLibrary, ...(d.savedLibrary || [])];
  if (!d.prepSession?.items?.length) {
    d.prepSession = { id: 'demo-prep', items: [{ id: 'lib-teriyaki-chicken-meal-prep-bowls', servings: 4 }, { id: 'lib-chipotle-style-chicken-burrito-bowl-meal-prep', servings: 5 }], createdAt: new Date().toISOString(), shopped: false, demo: true };
  }
  d.mealPlan = d.mealPlan || {};
  [[1, 'lib-keto-chili-no-beans', 6], [3, 'lib-butter-basted-cast-iron-ribeye', 2]].forEach(([n, recipeId, servings]) => {
    const k = addDays(today, n);
    if (!(d.mealPlan[k] || []).length) d.mealPlan[k] = [{ id: `demo-mp-${k}`, recipeId, servings }];
  });
  // Dinner logged with changed amounts: pan-seared salmon with two big 10 oz
  // fillets instead of 6 oz, 1½ servings, so the log shows the adjusted macros.
  const day = d.days[today];
  if (day?.demo && !day.food.some((f) => f.id === 'demo-recipe-log')) {
    day.food.push({ id: 'demo-recipe-log', time: '19:15', name: 'Pan-seared salmon in butter', portion: '1½ servings, your amounts', qty: 1.5, kcal: 691, p: 56.8, c: 0, f: 48.8, grade: { score: 90, color: 'green' }, source: 'recipe', recipeId: 'lib-pan-seared-salmon-in-butter' });
  }
  // A recipe imported from an Instagram reel that only said the recipe out
  // loud, so the "Written from the video" note shows in My recipes.
  d.recipes = d.recipes || [];
  if (!d.recipes.some((x) => x.id === 'demo-video-recipe')) {
    d.recipes.unshift({
      id: 'demo-video-recipe', builtIn: false, name: 'Hot honey salmon bites (sample)', prep: 'quick', minutes: 20, servings: 2, kcal: 520, p: 38, c: 22, f: 30, tags: ['high-protein', 'gluten-free'], equipment: ['Air fryer'],
      ingredients: [
        { qty: 1, unit: 'lb', item: 'salmon fillet', note: 'skin off, cut into 1-inch cubes', aisle: 'meat' },
        { qty: 1, unit: 'tbsp', item: 'olive oil', note: '', aisle: 'spices' },
        { qty: 1, unit: 'tsp', item: 'smoked paprika', note: '', aisle: 'spices' },
        { qty: 0.5, unit: 'tsp', item: 'garlic powder', note: '', aisle: 'spices' },
        { qty: 2, unit: 'tbsp', item: 'honey', note: '', aisle: 'pantry' },
        { qty: 1, unit: 'tsp', item: 'hot sauce', note: 'amount not said in the video, start here', aisle: 'pantry' },
      ],
      steps: [
        { text: 'Toss the salmon cubes with the oil, smoked paprika, garlic powder and a pinch of salt.', min: 0, label: 'Timer', heat: '', temp: '', done: '', tip: '', learn: null },
        { text: 'Air fry in one layer.', min: 8, label: 'Air fry', heat: '', temp: '400°F', done: 'Edges are browned and the centers flake.', tip: '', learn: null },
        { text: 'Stir the honey and hot sauce together, toss the hot bites in it and serve.', min: 0, label: 'Timer', heat: '', temp: '', done: '', tip: '', learn: null },
      ],
      order: [], keeps: '', source: { url: 'https://www.instagram.com/reel/sample/', kind: 'video', author: 'sample.kitchen' }, importedAt: new Date().toISOString(),
    });
  }
  // A small pantry that shows the matching and amounts: chicken thighs, rice, soy sauce and
  // broccoli cover most of the teriyaki prep bowls (salt, oil and water are
  // basics), eggs don't count as egg roll wrappers, and the leftover bowls
  // don't count as chicken for a new recipe.
  d.pantry = d.pantry || [];
  const items = [
    ['demo-pan-1', { name: 'Chicken thighs', item: 'chicken thighs', aisle: 'meat', qty: 2, unit: 'lb', expires: addDays(today, 2) }],
    // By weight, like a store pack: shows as about 4 to 5 fillets, and covers
    // 4 servings of the saved sheet-pan salmon (6 servings asks to buy more).
    ['demo-pan-8', { name: 'Salmon', item: 'salmon fillets', aisle: 'meat', location: 'fridge', qty: 1.67, unit: 'lb', expires: addDays(today, 2) }],
    ['demo-pan-2', { name: 'Long-grain white rice', aisle: 'pantry' }],
    ['demo-pan-3', { name: 'Soy sauce', aisle: 'pantry' }],
    ['demo-pan-4', { name: 'Broccoli', aisle: 'produce' }],
    ['demo-pan-5', { name: 'Eggs', item: 'eggs', aisle: 'dairy' }],
    ['demo-pan-6', { name: 'Black beans', aisle: 'pantry' }],
    ['demo-pan-7', { name: 'Teriyaki chicken meal prep bowls', aisle: 'other', location: 'fridge', leftover: true, recipeId: 'lib-teriyaki-chicken-meal-prep-bowls', expires: addDays(today, 3), qty: 4, unit: 'serving' }],
    // A second batch in the freezer, so Prepped meals on Home shows both.
    ['demo-pan-9', { name: 'Meal-prep breakfast burritos (leftovers)', item: 'Meal-prep breakfast burritos', aisle: 'other', location: 'freezer', leftover: true, recipeId: 'lib-meal-prep-breakfast-burritos', expires: addDays(today, 80), qty: 6, unit: 'serving' }],
  ];
  for (const [id, f] of items) if (!d.pantry.some((p) => p.id === id)) d.pantry.push({ ...makePantryItem(f), id });
  // A short grocery list for Scan while I shop, and prices so the teriyaki bowls
  // show a cost per serving. Their mirin is swapped for rice vinegar.
  for (const [id, name, aisle, qty, unit] of [
    ['demo-gro-1', 'Greek yogurt', 'dairy', 32, 'oz'],
    ['demo-gro-2', 'Bell peppers', 'produce', 3, ''],
    ['demo-gro-3', 'Potato chips', 'pantry', 1, 'package'],
  ])
    if (!d.grocery.some((g) => g.id === id || g.key === groceryKey(name))) d.grocery.push({ id, name, key: groceryKey(name), amounts: [{ qty, unit }], aisle, checked: false, source: 'manual' });
  d.prices = d.prices || {};
  for (const [name, price, qty, unit] of [
    ['chicken thighs', 8.98, 2, 'lb'],
    ['soy sauce', 3.49, 15, 'oz'],
    ['brown sugar', 2.29, 2, 'lb'],
    ['rice vinegar', 3.79, 12, 'oz'],
    ['garlic', 0.79, 10, 'clove'],
    ['fresh ginger', 1.49, 4, 'oz'],
    ['cornstarch', 1.99, 16, 'oz'],
    ['broccoli', 2.49, 1, 'head'],
    ['long-grain white rice', 3.99, 5, 'lb'],
    ['sesame seeds', 2.99, 2, 'oz'],
    ['Greek yogurt', 5.49, 32, 'oz'],
  ])
    if (!d.prices[groceryKey(name)]) d.prices[groceryKey(name)] = { name, price, qty, unit, pack: null, at: new Date().toISOString(), demo: true };
  const bowls = 'lib-teriyaki-chicken-meal-prep-bowls';
  d.recipeSwaps = d.recipeSwaps || {};
  if (!d.recipeSwaps[bowls]) d.recipeSwaps[bowls] = { 'mirin (sweet rice wine)': { item: 'rice vinegar', qty: 2, unit: 'tbsp', aisle: 'pantry', note: 'Tangier. Add ½ tsp sugar for each tbsp.', d: { kcal: -16.6, p: 0, c: -3.2, f: 0 }, demo: true } };
}

// Saved workouts and favorite meals: Push, Pull and Legs (the demo workouts
// were started from them, so each shows "done N×"), Push and Legs starred so
// they sit above the builder, a hotel-gym routine made by hand with a cardio
// finisher, and three favorite meals (a library recipe, a starter recipe and
// one more library dinner) so Fuel shows 1-tap meal chips.
const DEMO_FAV_MEALS = ['lib-teriyaki-chicken-meal-prep-bowls', 'chicken-rice', 'lib-butter-basted-cast-iron-ribeye'];
function addSavedDemo(d, tag) {
  d.templates = d.templates || [];
  const at = new Date().toISOString();
  PLAN.forEach((p) => {
    const id = `demo-tpl-${p.title.toLowerCase()}`;
    if (!d.templates.some((t) => t.id === id)) d.templates.push({ id, name: p.title, exercises: p.items.map(([exId]) => ({ exId, sets: 3 })), fav: p.title !== 'Pull', createdAt: at });
  });
  if (!d.templates.some((t) => t.id === 'demo-tpl-hotel'))
    d.templates.push({ id: 'demo-tpl-hotel', name: 'Hotel gym 30', exercises: [{ exId: 'goblet-squat', sets: 3 }, { exId: 'db-bench', sets: 3 }, { exId: 'db-row', sets: 3 }, { exId: 'treadmill-run', sets: 1, minutes: 10 }], fav: false, createdAt: at });
  const have = new Set(d.favRecipes || []);
  tag.favRecipes = DEMO_FAV_MEALS.filter((id) => !have.has(id));
  d.favRecipes = [...tag.favRecipes, ...(d.favRecipes || [])];
}

// Life › Agenda and People › Birthdays: a few sample calendar events (one is a
// duplicate of a task, so it's hidden), tasks for the coming days, an inbox
// thought, dates, and two birthdays that come in from the sample "Birthdays"
// calendar the same way Google or iPhone birthdays do.
function addAgendaDemo(d, today, tag) {
  const at = new Date().toISOString();
  const task = (id, title, date, extra = {}) => {
    if (!d.tasks.some((t) => t.id === id)) d.tasks.push({ id, title, date, time: null, priority: false, goalId: null, milestoneId: null, done: false, doneAt: null, createdAt: at, steps: [], ...extra });
  };
  task('demo-tu1', 'Pick up dry cleaning', addDays(today, 1), { minutes: 15 });
  task('demo-tu2', 'Dentist', addDays(today, 3), { time: '14:00', minutes: 60 });
  task('demo-tu3', 'Meal prep: chicken and rice bowls', addDays(today, 4), { minutes: 90, area: 'food' });
  task('demo-tu4', 'Fix the garage shelf', null);
  if (!d.inbox.some((x) => x.id === 'demo-in1')) d.inbox.unshift({ id: 'demo-in1', text: 'look into a new running watch', at });
  if (!d.people.some((p) => p.id === 'demo-pe1')) d.people.push({ id: 'demo-pe1', createdAt: at, name: 'Jamie (sample)', everyDays: 14, birthday: `1994${addDays(today, 6).slice(4)}`, birthYearKnown: true, notes: 'Loves hiking', gifts: 'Trail running socks', lastContact: addDays(today, -16) });
  if (!d.dates.some((x) => x.id === 'demo-dt1')) {
    d.dates.push({ id: 'demo-dt1', title: 'Trip to Denver (sample)', date: addDays(today, 12), kind: 'countdown', yearly: false, notes: '' });
    d.dates.push({ id: 'demo-dt2', title: 'Car registration (sample)', date: addDays(today, 40), kind: 'renewal', yearly: true, notes: '' });
  }
  const ev = (id, title, day, time, end, cal = 'Sample calendar', where = '') => {
    const k = addDays(today, day);
    return { id: `demo-${id}`, title, start: time ? new Date(`${k}T${time}:00`).toISOString() : k, end: time ? new Date(`${k}T${end}:00`).toISOString() : addDays(k, 1), allDay: !time, cal, where, demo: true };
  };
  const raw = [
    ev('e1', 'Team standup', 0, '09:30', '10:00', 'Work'),
    ev('e2', 'Lunch with Alex', 0, '12:30', '13:30', 'Sample calendar', 'Cafe Rio'),
    ev('e3', 'Haircut', 1, '17:00', '17:30'),
    ev('e4', 'Dentist appointment', 3, '14:00', '15:00'),
    ev('e5', 'Alex Rivera’s 30th Birthday', 4, null, null, 'Birthdays'),
    ev('e6', 'Taylor Brooks', 9, null, null, 'Birthdays'),
    ev('e7', 'Soccer game', 5, '18:30', '20:00', 'Family', 'City park'),
  ];
  const { normalizeEvent } = CAL;
  const before = new Set(Object.keys(d.calendar.bdaySeen || {}));
  storeEvents(d, 'demo', raw.map((x) => normalizeEvent(x, 'demo')).filter(Boolean), today);
  tag.bdaySeen = Object.keys(d.calendar.bdaySeen || {}).filter((k) => !before.has(k));
}

// Batch one of the top 25 features: a saved week menu, two sick days last week
// that held the streak, tomorrow's lunch already logged (copied ahead, the way
// meal prep works) and two timed tasks that slipped, so Replan my day shows.
function addPlanningDemo(d, today, tag) {
  const at = new Date().toISOString();
  d.weekMenus = d.weekMenus || [];
  if (!d.weekMenus.some((m) => m.id === 'demo-menu'))
    d.weekMenus.push({ id: 'demo-menu', name: 'High protein week', weekday: 1, createdAt: at, meals: [[0, 'lib-teriyaki-chicken-meal-prep-bowls', 4], [2, 'lib-sheet-pan-salmon-with-asparagus-and-potatoes', 2], [4, 'lib-keto-egg-roll-in-a-bowl', 4], [5, 'lib-butter-basted-cast-iron-ribeye', 2]].map(([day, recipeId, servings]) => ({ day, recipeId, servings })) });
  d.easeOff = d.easeOff || [];
  const from = addDays(today, -7);
  const to = addDays(today, -6);
  if (!d.easeOff.some((e) => e.from <= to && e.to >= from)) d.easeOff.push({ id: 'demo-ease', reason: 'sick', from, to });
  const next = addDays(today, 1);
  if (!d.days[next]) {
    d.days[next] = { ...emptyDay(), demo: true, food: [{ id: `demo-f-${next}-0`, ...FOODS[1], qty: 1, time: '12:00', grade: null, source: 'demo', portion: '1 serving' }] };
    tag.days.push(next);
  }
  // Two timed tasks an hour or so ago (none right after midnight).
  const now = new Date();
  const slot = (h) => `${String(h).padStart(2, '0')}:00`;
  const h = now.getHours();
  if (h >= 2)
    [['demo-late1', 'Laundry', h - 2, 30], ['demo-late2', 'Pay the electric bill', h - 1, 10]].forEach(([id, title, hour, minutes]) => {
      if (!d.tasks.some((t) => t.id === id)) d.tasks.push({ id, title, date: today, time: slot(hour), minutes, priority: false, goalId: null, milestoneId: null, repeat: null, area: '', done: false, doneAt: null, createdAt: at, steps: [] });
    });
}

// The rest of the top 25: five months of lighter days further back (so the year
// of moods, the lifetime habit counts and the learned calorie target have
// something to show), a push/pull/legs program the demo workouts count toward
// with one day that slipped by, stretch sessions, and today's soreness.
function addTrainingDemo(d, today, tag) {
  for (let i = 14; i <= 150; i++) {
    const k = addDays(today, -i);
    if (d.days[k] && dayHasOwn(d.days[k])) continue;
    // A few days with nothing on them, the way real months look.
    if (i > 40 && i % 11 === 0) continue;
    const swing = Math.sin(i / 9) * 0.9;
    const day = { ...emptyDay(), ...(d.days[k] || {}), demo: true, mood: Math.max(1, Math.min(5, Math.round(3.5 + swing + r(-0.9, 0.9)))) };
    day.energy = Math.max(1, Math.min(5, day.mood + pick([-1, 0, 0, 1])));
    if (Math.random() > 0.25) day.habits = { 'h-caffeine': true };
    if (i <= 36) {
      day.weight = Math.round((182.4 + (i - 13) * 0.08 + r(-0.5, 0.5)) * 10) / 10;
      day.food = [
        ['Eggs, oats and berries', 620, 38, 62, 22, '8:00'],
        ['Chicken burrito bowl', 820, 58, 84, 25, '12:30'],
        ['Protein shake and a banana', 360, 42, 38, 5, '16:00'],
        ['Steak, rice and greens', ri(740, 960), 60, 70, 34, '19:00'],
      ].map(([name, kcal, p, c, f, time], j) => ({ id: `demo-f-${k}-${j}`, name, kcal, p, c, f, qty: 1, time, grade: null, source: 'demo', portion: '1 serving' }));
    }
    d.days[k] = day;
    tag.days.push(k);
  }
  const f = d.fitness;
  const at = (k, t) => new Date(`${k}T${t}:00`).toISOString();
  f.sessions = f.sessions || [];
  [['Leg day warm-up', 'warmup', 5, 2, '17:20'], ['After legs', 'stretch', 6, 2, '18:35'], ['Morning wake-up', 'stretch', 5, 1, '07:10'], ['Tabata', 'interval', 4, 4, '12:10']].forEach(([name, kind, minutes, ago, t], j) => {
    const k = addDays(today, -ago);
    f.sessions.push({ id: `demo-ses-${j}`, date: k, at: at(k, t), kind, name, minutes });
  });
  f.planned = f.planned || [];
  f.planned.push({ id: 'demo-plan-1', date: addDays(today, 6), title: 'Hotel gym 30', templateId: 'demo-tpl-hotel' });
  if (!f.program) {
    f.program = { ...makeProgram('ppl', [0, 1, 2, 3, 4, 5], weekStartKey(addDays(today, -13))), key: 'demo-program', demo: true };
    const open = programSessions(d);
    d.workouts
      .filter((w) => String(w.id).startsWith('demo-w-'))
      .sort((a, b) => (a.date < b.date ? -1 : 1))
      .forEach((w) => {
        const s = open.find((x) => !x.used && x.splitDay === w.splitDay);
        if (!s) return;
        s.used = true;
        w.programKey = 'demo-program';
        w.programSession = s.id;
      });
    catchUp(d, today);
    const next = programSessions(d).filter((s) => !s.done);
    if (next[0]) f.program.moved[next[0].id] = addDays(today, -1);
    if (next[1]) f.program.moved[next[1].id] = today;
  }
  const day = d.days[today];
  if (day?.demo) day.sore = { quads: 2, hamstrings: 1, chest: 0, back: 0, shoulders: 0, biceps: 0, triceps: 0, core: 0, glutes: 1, calves: 0 };
}

// What Autopilot made out of demo data: groceries for the demo meals, favorites
// from demo food, gift and renewal tasks for demo people. Runs before the demo
// people are removed. Anything you added to those lines yourself stays.
function removeDemoAutopilot(d) {
  const log = d.autopilot?.log || [];
  const once = d.autopilot?.once || {};
  const eaten = new Set(Object.values(d.days).flatMap((x) => (x.food || []).map((f) => (f.name || '').trim().toLowerCase())));
  const isDemoEntry = (e) => (e.undo || []).some((u) => (u[0] === 'planShopped' && String(u[2]).startsWith('demo-')) || (u[0] === 'once' && String(u[1]).includes(':demo-')));
  const mine = log.filter(isDemoEntry);
  const meals = new Set(mine.map((e) => e.text.match(/^Added what you need for (.*) to groceries$/)?.[1]).filter(Boolean));
  const made = (list) => new Set(mine.flatMap((e) => (e.undo || []).filter((u) => u[0] === 'remove' && u[1] === list).map((u) => u[2])));
  const lines = made('grocery');
  const tasks = made('tasks');
  d.grocery = (d.grocery || []).filter((g) => !(lines.has(g.id) && (g.sources || []).every((s) => meals.has(s))));
  const gifts = new Set((d.people || []).filter((p) => String(p.id).startsWith('demo-')).map((p) => `Get something for ${p.name}’s birthday`));
  d.tasks = d.tasks.filter((t) => !(t.source === 'autopilot' && !t.done && (tasks.has(t.id) || gifts.has(t.title))));
  const favs = log.filter((e) => e.rule === 'autoFavorite');
  const drop = new Set(favs.flatMap((e) => e.undo.map((u) => u[2])));
  const gone = d.favorites.filter((f) => f.auto && drop.has(f.id) && !eaten.has((f.name || '').trim().toLowerCase()));
  d.favorites = d.favorites.filter((f) => !gone.includes(f));
  for (const f of gone) delete once[`fav:${f.name.trim().toLowerCase()}`];
  for (const k of Object.keys(once)) if (k.includes(':demo-')) delete once[k];
  const goneIds = new Set(gone.map((f) => f.id));
  if (d.autopilot) d.autopilot.log = log.filter((e) => !mine.includes(e) && !(e.rule === 'autoFavorite' && e.undo.some((u) => goneIds.has(u[2]))));
}

export function removeDemo(d) {
  const keys = d.meta.demo?.days || [];
  for (const k of keys) {
    if (!d.days[k]?.demo) continue;
    const own = stripDemoDay(d.days[k], d.meta.demo?.base?.[k]);
    if (dayHasOwn(own)) d.days[k] = own;
    else delete d.days[k];
  }
  const notDemo = (x) => !String(x.id || '').startsWith('demo-');
  d.weekMenus = (d.weekMenus || []).filter(notDemo);
  d.easeOff = (d.easeOff || []).filter(notDemo);
  d.focus = d.focus.filter(notDemo);
  d.tasks = d.tasks.filter(notDemo);
  d.journal = d.journal.filter(notDemo);
  d.workouts = d.workouts.filter(notDemo);
  d.goals = d.goals.filter(notDemo);
  d.badHabits = d.badHabits.filter(notDemo);
  d.routines = d.routines.filter(notDemo);
  d.favorites = d.favorites.filter(notDemo);
  removeDemoAutopilot(d);
  d.templates = (d.templates || []).filter(notDemo);
  const favByDemo = new Set(d.meta.demo?.favRecipes || []);
  d.favRecipes = (d.favRecipes || []).filter((id) => !favByDemo.has(id));
  const tg = d.meta.demo?.game;
  if (d.game) {
    if (tg) {
      for (const k of tg.quests || []) delete d.game.quests[k];
      if (tg.boss) delete d.game.bosses[tg.boss];
      if (tg.unlocks) {
        if (d.game.look === 'violet') d.game.look = 'midnight';
        if (d.game.title === 'w10') d.game.title = '';
      }
      if ('startedAt' in tg) d.game.startedAt = tg.startedAt;
    }
    d.game.rewards = (d.game.rewards || []).filter(notDemo);
    d.game.redeemed = (d.game.redeemed || []).filter((r) => !String(r.rewardId || '').startsWith('demo-'));
  }
  if (d.gyms.some((g) => !notDemo(g)) && d.gyms.some(notDemo)) {
    d.gyms = d.gyms.filter(notDemo);
    if (!d.gyms.some((g) => g.id === d.activeGymId)) d.activeGymId = d.gyms[0].id;
  }
  if (d.fitness) {
    for (const k of ['measurements', 'liftGoals', 'shoes']) d.fitness[k] = (d.fitness[k] || []).filter(notDemo);
    if (d.fitness.runPlan?.demo) d.fitness.runPlan = null;
    if (d.fitness.program?.demo) d.fitness.program = null;
    for (const k of ['sessions', 'planned']) d.fitness[k] = (d.fitness[k] || []).filter(notDemo);
  }
  // Kitchen: only what the demo added. Recipes you saved yourself stay saved.
  const savedByDemo = new Set(d.meta.demo?.savedLibrary || []);
  d.savedLibrary = (d.savedLibrary || []).filter((id) => !savedByDemo.has(id));
  if (d.prepSession?.demo) {
    // Keep anything you added to the demo session yourself.
    const demoIds = ['lib-teriyaki-chicken-meal-prep-bowls', 'lib-chipotle-style-chicken-burrito-bowl-meal-prep'];
    const own = (d.prepSession.items || []).filter((i) => !demoIds.includes(i.id));
    d.prepSession = own.length ? { ...d.prepSession, items: own, demo: false } : null;
  }
  if (d.settings.weather?.demo) d.settings.weather = d.settings.weather.was ?? null;
  if (d.settings.stepsCheck?.demo) d.settings.stepsCheck = null;
  d.pantry = (d.pantry || []).filter(notDemo);
  // A demo item you scanned or ticked off is gone with the rest.
  d.grocery = (d.grocery || []).filter(notDemo);
  for (const k of Object.keys(d.prices || {})) if (d.prices[k].demo) delete d.prices[k];
  for (const [id, m] of Object.entries(d.recipeSwaps || {})) {
    for (const k of Object.keys(m)) if (m[k].demo) delete m[k];
    if (!Object.keys(m).length) delete d.recipeSwaps[id];
  }
  d.recipes = (d.recipes || []).filter(notDemo);
  for (const k of Object.keys(d.mealPlan || {})) {
    d.mealPlan[k] = d.mealPlan[k].filter(notDemo);
    if (!d.mealPlan[k].length) delete d.mealPlan[k];
  }
  d.people = (d.people || []).filter(notDemo);
  d.dates = (d.dates || []).filter(notDemo);
  d.inbox = (d.inbox || []).filter(notDemo);
  if (d.calendar) {
    d.calendar.events = (d.calendar.events || []).filter((e) => e.source !== 'demo');
    if (d.calendar.sources) delete d.calendar.sources.demo;
    for (const k of d.meta.demo?.bdaySeen || []) delete d.calendar.bdaySeen?.[k];
  }
  d.meta.demo = null;
  return d;
}

// Runs (some "from Apple Watch"), a run plan, strength goals, measurements and
// shoes, so Train › Run, Progress › Goals and Recap and Body › Measure all show.
function addFitnessDemo(d, today) {
  d.fitness = { weeklyGoal: 4, mileGoal: 10, measurements: [], photos: [], liftGoals: [], runPlan: null, shoes: [], ...(d.fitness || {}) };
  const f = d.fitness;
  const runDays = [13, 11, 9, 5, 3, 1];
  runDays.forEach((i, n) => {
    const k = addDays(today, -i);
    const id = `demo-run-${k}`;
    if (d.workouts.some((w) => w.id === id)) return;
    const miles = [2.6, 3.2, 4.0, 3.1, 5.0, 3.3][n];
    const pace = [9.4, 9.1, 9.3, 8.7, 9.2, 8.45][n];
    const minutes = Math.round(miles * pace * 10) / 10;
    const start = new Date(`${k}T07:00:00`);
    d.workouts.push({
      id,
      date: k,
      startedAt: start.toISOString(),
      endedAt: new Date(start.getTime() + minutes * 60000).toISOString(),
      gymId: null,
      splitDay: 'cardio',
      goal: 'endurance',
      title: 'Outdoor run',
      exercises: [{ uid: `demo-ri-${k}`, exId: 'outdoor-run', rest: 0, note: '', group: null, sets: [{ id: `demo-rs-${k}`, type: 'working', minutes, distance: miles, kcal: Math.round(miles * 105), done: true }] }],
      notes: '',
      prCount: 0,
      durationMin: Math.round(minutes),
      effort: [4, 5, 7, 8, 6, null][n],
      source: n % 2 ? 'health' : 'manual',
      shoeId: null,
      demo: true,
    });
  });
  if (!f.runPlan) {
    // Started last Monday, Mon/Wed/Sat; the demo runs since then check it off.
    const mon = addDays(today, -((new Date().getDay() + 6) % 7) - 7);
    f.runPlan = { goal: 'faster5k', days: [0, 2, 5], start: mon, done: {}, createdAt: new Date().toISOString(), demo: true };
  }
  if (!f.liftGoals.some((g) => g.id === 'demo-lg1')) {
    f.liftGoals.push({ id: 'demo-lg1', exId: 'bb-bench', weight: 225, reps: 1, start: 205, createdAt: new Date().toISOString(), doneAt: null });
    f.liftGoals.push({ id: 'demo-lg2', exId: 'back-squat', weight: 315, reps: 3, start: 270, createdAt: new Date().toISOString(), doneAt: null });
  }
  if (!f.measurements.some((m) => String(m.id).startsWith('demo-'))) {
    f.measurements.push({ id: 'demo-ms1', date: addDays(today, -13), waist: 34.5, chest: 41, arms: 14.5, thighs: 23.5, bodyFat: 18.5 });
    f.measurements.push({ id: 'demo-ms2', date: addDays(today, -6), waist: 34.1, chest: 41.2, arms: 14.6, thighs: 23.6, bodyFat: 18 });
    f.measurements.push({ id: 'demo-ms3', date: today, waist: 33.75, chest: 41.5, arms: 14.75, thighs: 23.75, bodyFat: 17.4 });
  }
  if (!f.shoes.some((s) => s.id === 'demo-shoe1')) {
    const hasDefault = f.shoes.some((s) => s.default && !s.retired);
    f.shoes.push({ id: 'demo-shoe1', name: 'Daily trainers', startMiles: 342, limit: 400, default: !hasDefault, retired: false, added: addDays(today, -30), demo: true });
  }
}
