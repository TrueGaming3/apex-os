// Game mode: APEX as an RPG of your own life.
//
// Everything here is derived from data the app already records, by replaying
// history one day at a time (simulate). Only a few things are stored, in
// state.game: the switch and its settings, the quests and boss picked for a
// day/week (frozen once shown so they don't shift as you log), rerolls, your
// own shop rewards and what you redeemed, and what celebrations you've seen.
//
// - Overall level = all the XP APEX has ever given you (dayXP) plus game
//   bonuses since Game mode started. It never goes down.
// - Five stats are your current form. They rust when you neglect them and
//   win back at double speed.
// - Consequences only count from the day Game mode was switched on.
import { activeHabits, dayTotals, e1rm, finishedWorkouts, focusMinutesOn, habitsDone, isActiveDay, levelInfo, dayXP, allActivityKeys, targets, tasksOn } from '../state/derive.js';
import { getExercise } from '../data/exercises.js';
import { gameDefaults } from '../state/defaults.js';
import { easeOn, easedInWeek } from './ease.js';
import { liftRanks } from './ranks.js';
import { addDays, clamp, daysBetween, sum, todayKey, weekStartKey } from './util.js';

export const GAME_EVENT = 'apex-open-game';
export const openGame = (tab = 'today') => window.dispatchEvent(new CustomEvent(GAME_EVENT, { detail: { tab } }));

// ---------- tables ----------

export const STATS = [
  { key: 'str', label: 'Strength', color: '#FF453A', grace: 4, feed: 'Lift' },
  { key: 'end', label: 'Endurance', color: '#FF9F0A', grace: 4, feed: 'Run, walk or hit your steps' },
  { key: 'fuel', label: 'Fuel', color: '#30D158', grace: 2, feed: 'Log food and hit protein' },
  { key: 'mind', label: 'Mind', color: '#BF5AF2', grace: 3, feed: 'Check in, journal or sleep well' },
  { key: 'disc', label: 'Discipline', color: '#0A84FF', grace: 2, feed: 'Habits, tasks, focus and routines' },
];
export const STAT = Object.fromEntries(STATS.map((s) => [s.key, s]));

export const RANKS = [
  { min: 1, name: 'Rookie', color: '#8E8E93' },
  { min: 10, name: 'Grinder', color: '#30D158' },
  { min: 20, name: 'Contender', color: '#0A84FF' },
  { min: 30, name: 'Athlete', color: '#BF5AF2' },
  { min: 40, name: 'Elite', color: '#FF9F0A' },
  { min: 50, name: 'Apex', color: '#FF453A' },
];
export const rankFor = (level) => {
  let r = 0;
  RANKS.forEach((x, i) => level >= x.min && (r = i));
  return { ...RANKS[r], index: r, next: RANKS[r + 1] || null };
};

// How harsh the consequences are. rust: share of a stat's XP lost per day once
// its grace runs out. hpMiss: HP lost per missed quest. steal: share of coins
// a boss takes when it escapes. ko: whether 0 HP knocks you out.
export const INTENSITY = {
  gentle: { label: 'Gentle', rust: 0.005, graceAdd: 2, hpMiss: 5, steal: 0.1, ko: false, shields: 4, scale: 0.75, blurb: 'Slow rust, small losses, never knocked out.' },
  normal: { label: 'Normal', rust: 0.01, graceAdd: 0, hpMiss: 10, steal: 0.25, ko: true, shields: 3, scale: 1, blurb: 'Skip things and you feel it. Show up and you win it back fast.' },
  hardcore: { label: 'Hardcore', rust: 0.02, graceAdd: -1, hpMiss: 20, steal: 0.5, ko: true, shields: 1, scale: 1.25, blurb: 'Fast rust, bosses take half your coins, one shield.' },
};

export const XP = { quest: 25, clear: 50, boss: 200, steps: 15, protein: 15, sleep: 10, recovery: 20, beatLast: 10 };
export const COINS = { quest: 10, boss: 150, level: 50 };
const FEEL_XP = { easy: 0, good: 1, hard: 3, max: 5 };

export { gameDefaults };

export const gameOn = (state) => !!state.game?.enabled;
const cfg = (state) => INTENSITY[state.game?.intensity] || INTENSITY.normal;

// Stat levels: level n -> n+1 costs 60 + 30*(n-1).
export function statLevel(xp) {
  let level = 1;
  let floor = 0;
  let need = 60;
  while (xp >= floor + need) {
    floor += need;
    level++;
    need = 60 + 30 * (level - 1);
  }
  return { level, into: Math.max(0, xp - floor), need };
}

// Small seeded random so a day's picks are the same every time.
function seeded(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

// targets() is slow over long histories (it finds the latest weight each
// time), so the replay asks once per day and state.
const tCache = new WeakMap();
function tgt(s, k) {
  let m = tCache.get(s);
  if (!m) tCache.set(s, (m = new Map()));
  if (!m.has(k)) m.set(k, targets(s, k));
  return m.get(k);
}

// ---------- workouts ----------

export function isCardio(w) {
  if (w.source === 'health' || w.source === 'manual' || w.cardio || w.type === 'cardio' || w.kind === 'cardio') return true;
  const items = w.exercises || [];
  return items.length > 0 && items.every((it) => getExercise(it.exId)?.mode === 'cardio');
}
const workoutMinutes = (w) => Number(w.durationMin) || Number(w.minutes) || (w.endedAt && w.startedAt ? Math.round((new Date(w.endedAt) - new Date(w.startedAt)) / 60000) : 0);
const workoutMiles = (w) => Number(w.distanceMi) || (Number(w.distanceKm) || 0) * 0.621371 || Number(w.distance) || sum((w.exercises || []).flatMap((it) => (it.sets || []).filter((x) => x.done).map((x) => Number(x.distance) || 0)));
const workingSets = (w) => (w.exercises || []).flatMap((it) => (it.sets || []).filter((s) => s.done && s.type !== 'warmup'));

// ---------- quests ----------

// Each quest: stat, module(s) it needs, words, and a check on one day.
const planOn = (m) => m.tickTickTimeline || m.inboxCapture || m.horizonGoals || m.lumasGentleGuide;
export const QUESTS = {
  train: {
    stat: 'str',
    on: (m) => m.fitbodWorkouts,
    title: () => 'Train today',
    check: (s, k) => ({ value: (s.workouts || []).filter((w) => w.endedAt && w.date === k && !isCardio(w)).length, target: 1 }),
  },
  recover: {
    stat: 'str',
    on: (m) => m.fitbodWorkouts && m.appleHealthSync,
    title: () => 'Active recovery: walk 5,000 steps',
    check: (s, k) => ({ value: s.days[k]?.steps || 0, target: 5000, unit: 'steps' }),
  },
  cardio: {
    stat: 'end',
    on: (m) => m.fitbodWorkouts || m.appleHealthSync,
    title: () => '20 minutes of cardio',
    check: (s, k) => ({ value: sum((s.workouts || []).filter((w) => w.endedAt && w.date === k && isCardio(w)).map(workoutMinutes)), target: 20, unit: 'min' }),
  },
  steps: {
    stat: 'end',
    on: (m) => m.appleHealthSync,
    title: (s) => `Hit ${(s.profile.stepGoal || 10000).toLocaleString()} steps`,
    check: (s, k) => ({ value: s.days[k]?.steps || 0, target: s.profile.stepGoal || 10000, unit: 'steps' }),
  },
  protein: {
    stat: 'fuel',
    on: (m) => m.macrosAndMFP,
    title: (s, k) => `Hit ${tgt(s, k).protein} g protein`,
    check: (s, k) => ({ value: s.days[k] ? dayTotals(s.days[k]).p : 0, target: tgt(s, k).protein, unit: 'g' }),
  },
  meals: {
    stat: 'fuel',
    on: (m) => m.macrosAndMFP,
    title: () => 'Log 3 meals',
    check: (s, k) => ({ value: (s.days[k]?.food || []).length, target: 3 }),
  },
  calories: {
    stat: 'fuel',
    on: (m) => m.macrosAndMFP,
    title: (s, k) => `Land within 10% of ${tgt(s, k).kcal.toLocaleString()} kcal`,
    check: (s, k) => {
      const t = tgt(s, k).kcal;
      const v = s.days[k] ? dayTotals(s.days[k]).kcal : 0;
      return { value: v, target: t, unit: 'kcal', done: v >= t * 0.9 && v <= t * 1.1 };
    },
  },
  water: {
    stat: 'fuel',
    on: (m) => m.macrosAndMFP,
    title: () => 'Drink 80 oz of water',
    check: (s, k) => ({ value: s.days[k]?.waterOz || 0, target: 80, unit: 'oz' }),
  },
  checkin: {
    stat: 'mind',
    on: (m) => m.daylioAndBearable,
    title: () => 'Do your mood check-in',
    check: (s, k) => ({ value: s.days[k]?.mood ? 1 : 0, target: 1 }),
  },
  journal: {
    stat: 'mind',
    on: (m) => m.daylioAndBearable,
    title: () => 'Write a journal line',
    check: (s, k) => ({ value: s.days[k]?.note || (s.journal || []).some((j) => j.date === k) ? 1 : 0, target: 1 }),
  },
  sleep: {
    stat: 'mind',
    on: (m) => m.appleHealthSync,
    title: (s) => `Sleep ${s.profile.sleepGoal || 7.5}+ hours`,
    check: (s, k) => ({ value: s.days[k]?.sleep || 0, target: s.profile.sleepGoal || 7.5, unit: 'hrs' }),
  },
  focus: {
    stat: 'disc',
    on: (m) => m.routineryAndTimers,
    title: () => 'Focus for 30 minutes',
    check: (s, k) => ({ value: focusMinutesOn(s, k), target: 30, unit: 'min' }),
  },
  routine: {
    stat: 'disc',
    on: (m) => m.routineryAndTimers,
    title: () => 'Finish a routine',
    check: (s, k) => ({ value: Object.keys(s.days[k]?.routines || {}).length ? 1 : 0, target: 1 }),
  },
  habits: {
    stat: 'disc',
    on: (m, s) => m.habitHeatmaps && activeHabits(s).length > 0,
    title: () => 'Finish all your habits',
    check: (s, k) => {
      const h = habitsDone(s, k);
      return { value: h.done, target: Math.max(1, h.total) };
    },
  },
  top3: {
    stat: 'disc',
    on: (m) => m.tickTickTimeline,
    title: () => 'Finish your starred tasks',
    check: (s, k) => {
      const p = tasksOn(s, k).filter((t) => t.priority);
      return { value: p.filter((t) => t.done).length, target: Math.max(1, p.length) };
    },
  },
  stretch: {
    since: '2026-12-30',
    stat: 'end',
    on: (m) => m.fitbodWorkouts,
    title: () => 'Do a stretch or warm-up routine',
    check: (s, k) => ({ value: (s.fitness?.sessions || []).filter((x) => x.date === k && x.kind !== 'interval').length, target: 1 }),
  },
  tasks: {
    stat: 'disc',
    on: (m) => planOn(m),
    title: () => 'Finish 3 tasks',
    check: (s, k) => ({ value: tasksOn(s, k).filter((t) => t.done).length, target: 3 }),
  },
};

export function questStatus(state, key, id) {
  const q = QUESTS[id];
  if (!q) return null;
  let r;
  try {
    r = q.check(state, key);
  } catch {
    r = { value: 0, target: 1 };
  }
  const done = r.done ?? r.value >= r.target;
  let title = id;
  try {
    title = q.title(state, key);
  } catch {
    /* keep id */
  }
  return { id, stat: q.stat, title, ...r, done, xp: XP.quest, coins: COINS.quest };
}

// `since` keeps a newer quest out of days before it existed, so old days are
// always replayed with the quests they really had.
const available = (state, key = todayKey()) => Object.keys(QUESTS).filter((id) => (!QUESTS[id].since || key >= QUESTS[id].since) && QUESTS[id].on(state.settings.enabledModules || {}, state));

// Three quests for a day, chosen from what happened before it: a body quest
// (train, or recover after back-to-back training), one for your weakest stat
// this week, and one more for variety.
const HARD_QUESTS = ['train', 'recover', 'cardio', 'steps', 'habits', 'calories', 'protein', 'top3', 'tasks', 'focus', 'routine'];

export function pickQuests(state, key, ctx = {}, salt = '') {
  // On an easy day, only quests that don't ask for effort.
  const easy = easeOn(state, key);
  const pool = available(state, key).filter((id) => !easy || !HARD_QUESTS.includes(id));
  if (!pool.length) return [];
  const rnd = seeded(`${key}:${salt}`);
  const out = [];
  const take = (ids) => {
    const c = ids.filter((id) => pool.includes(id) && !out.includes(id));
    if (c.length) out.push(c[Math.floor(rnd() * c.length)]);
  };
  const y = addDays(key, -1);
  const lifted = (k) => (state.workouts || []).some((w) => w.endedAt && w.date === k && !isCardio(w));
  if (easy) take(['water', 'sleep', 'checkin', 'meals', 'journal']);
  else if (pool.includes('train')) take(lifted(y) ? ['recover', 'cardio'] : ['train']);
  else take(['steps', 'cardio']);
  const recent = ctx.recent || {};
  const weakest = [...STATS].sort((a, b) => (recent[a.key] || 0) - (recent[b.key] || 0)).map((s) => s.key);
  for (const st of weakest) {
    if (out.length >= 2) break;
    take(pool.filter((id) => QUESTS[id].stat === st && !['train', 'recover'].includes(id)));
  }
  const used = new Set(out.map((id) => QUESTS[id].stat));
  take(pool.filter((id) => !used.has(QUESTS[id].stat) && id !== 'recover'));
  while (out.length < 3 && out.length < pool.length) take(pool.filter((id) => id !== 'recover'));
  return out.slice(0, 3);
}

// ---------- bosses ----------

const BOSS_NAMES = [
  ['The Couch Hydra', 'Grows a new head every lazy evening.'],
  ['Snooze Lich', 'Feeds on hit-snooze mornings.'],
  ['The Excuse Goblin King', 'Has a reason for everything.'],
  ['Sugar Wraith', 'Haunts the snack drawer after 9 PM.'],
  ['Doubt Golem', 'Made of every “I’ll start Monday.”'],
  ['The Scroll Serpent', 'Coils around your phone at midnight.'],
  ['Slump Titan', 'Strongest on the days you feel weakest.'],
  ['The Plateau Warden', 'Guards the weight you can’t pass.'],
  // Newer bosses only turn up in weeks from their date on, so a week you
  // already fought never changes.
  ['The Frost Colossus', 'Makes every warm bed feel like a trap.', '2027-01-04'],
  ['Takeout Mimic', 'Looks like dinner. Bites back.', '2027-01-04'],
  ['The Clutter Kraken', 'One arm for every unfinished thing.', '2027-01-04'],
  ['The Midnight Owlbear', 'Whispers “one more episode.”', '2027-01-04'],
];

const BOSS_PARTS = {
  workouts: { label: 'Workouts', on: (m) => m.fitbodWorkouts, base: (s) => clamp(Number(s.fitness?.weeklyGoal) || 4, 1, 7), unit: 'workouts' },
  protein: { label: 'Protein days', on: (m) => m.macrosAndMFP, base: () => 4, unit: 'days' },
  steps: { label: 'Step-goal days', on: (m) => m.appleHealthSync, base: () => 4, unit: 'days' },
  quests: { label: 'Quests cleared', on: () => true, base: () => 12, unit: 'quests' },
  habits: { label: 'All-habit days', on: (m, s) => m.habitHeatmaps && activeHabits(s).length > 0, base: () => 4, unit: 'days' },
  focus: { label: 'Focus minutes', on: (m) => m.routineryAndTimers, base: () => 150, unit: 'min' },
};

export function pickBoss(state, week) {
  const m = state.settings.enabledModules || {};
  const rnd = seeded(`boss:${week}`);
  const names = BOSS_NAMES.filter((b) => !b[2] || week >= b[2]);
  const [name, lore] = names[Math.floor(rnd() * names.length)];
  const scale = cfg(state).scale;
  const pool = Object.keys(BOSS_PARTS).filter((k) => k !== 'quests' && BOSS_PARTS[k].on(m, state));
  const parts = ['quests'];
  if (pool.includes('workouts')) parts.unshift('workouts');
  while (parts.length < 3 && pool.some((k) => !parts.includes(k))) {
    const c = pool.filter((k) => !parts.includes(k));
    parts.push(c[Math.floor(rnd() * c.length)]);
  }
  return {
    name,
    lore,
    parts: parts.map((k) => {
      const base = BOSS_PARTS[k].base(state);
      return { key: k, target: Math.max(1, k === 'workouts' ? base : Math.round(base * scale)) };
    }),
  };
}

// ---------- the replay ----------

const cache = new WeakMap();

// Replays history to today. Returns everything the screens show.
export function simulate(state, today = todayKey()) {
  const hit = cache.get(state);
  if (hit && hit.today === today) return hit;
  const res = run(state, today);
  res.today = today;
  cache.set(state, res);
  return res;
}

function run(original, today) {
  // A read-only view with frozen days, so derive.js can cache weigh-in lookups.
  const state = { ...original, days: Object.freeze({ ...original.days }) };
  const g = { ...gameDefaults(), ...(state.game || {}) };
  const c = cfg(state);
  const m = state.settings.enabledModules || {};
  const start = g.startedAt || today;
  const keys = allActivityKeys(state);
  const first = [keys[0], start].filter(Boolean).sort()[0] || today;

  // Workouts by date, oldest first, for effort and "beat last time".
  const byDate = {};
  for (const w of [...finishedWorkouts(state)].sort((a, b) => (a.endedAt < b.endedAt ? -1 : 1))) (byDate[w.date] ||= []).push(w);
  const lastBest = {};
  let longestRun = 0;

  const statXP = Object.fromEntries(STATS.map((s) => [s.key, 0]));
  const debt = Object.fromEntries(STATS.map((s) => [s.key, 0]));
  const lastFed = Object.fromEntries(STATS.map((s) => [s.key, null]));
  const daily = []; // [{key, stats:{...}}] for the last 7 days of feeding
  let baseXP = 0;
  let bonusXP = 0;
  let coins = 0;
  let hp = 100;
  let ko = false;
  let streakN = 0;
  let bestStreak = 0;
  let shields = 0;
  let idle = 0;
  let level = 1;
  const events = [];
  const counts = { workouts: 0, prs: 0, clears: 0, bosses: 0, quests: 0, miles: 0, volume: 0, checkins: 0, focus: 0, proteinDays: 0, comebacks: 0, hardSets: 0, rustFree: 0, stretches: 0, intervals: 0, gold: 0, program: 0, habits: 0, medals: 0 };
  const medals = {}; // monthly medals: { '2027-01': { clears, tier } }
  const goldOn = {};
  for (const l of liftRanks(state)) if (l.goldAt) goldOn[l.goldAt] = (goldOn[l.goldAt] || 0) + 1;
  const sessionsOn = {};
  for (const x of state.fitness?.sessions || []) (sessionsOn[x.date] ||= []).push(x);
  const badges = {};
  const bossLog = {};
  const questsOn = {};
  let todayInfo = null;
  const spentOn = {};
  for (const r of g.redeemed || []) spentOn[r.date] = (spentOn[r.date] || 0) + (Number(r.cost) || 0);

  const log = (key, kind, text, extra = {}) => key >= start && events.push({ key, kind, text, ...extra });
  const feed = (key, st, n) => {
    if (!n) return 0;
    let add = n;
    if (key >= start && debt[st] > 0) {
      const back = Math.min(n, debt[st]);
      debt[st] -= back;
      add += back;
    }
    statXP[st] += add;
    lastFed[st] = key;
    return add;
  };

  for (let k = first; k <= today; k = addDays(k, 1)) {
    const live = k >= start;
    const isToday = k === today;
    const fed = Object.fromEntries(STATS.map((s) => [s.key, 0]));
    const day = state.days[k];
    const eased = easeOn(state, k); // "Not feeling 100%": nothing is taken away today

    // --- base XP (the XP APEX has always given), mapped to stats ---
    const dx = dayXP(state, k);
    baseXP += dx.total;
    const ws = byDate[k] || [];
    const hasScore = dx.parts.some(([p]) => p === 'Workout score');
    for (const [part, v] of dx.parts) {
      if (part === 'Workouts' || part === 'Workout score') {
        const cardioN = ws.filter(isCardio).length;
        const share = ws.length ? cardioN / ws.length : 0;
        fed.end += feed(k, 'end', Math.round(v * share));
        fed.str += feed(k, 'str', v - Math.round(v * share));
      } else if (part === 'Food logging') fed.fuel += feed(k, 'fuel', v);
      else if (part === 'Check-in' || part === 'Reflection') fed.mind += feed(k, 'mind', v);
      else fed.disc += feed(k, 'disc', v);
    }

    // --- counters for badges (all history) ---
    for (const w of ws) {
      counts.workouts++;
      counts.prs += w.prCount || 0;
      if (isCardio(w)) counts.miles += workoutMiles(w);
      for (const s of workingSets(w)) {
        counts.volume += (Number(s.weight) || 0) * (Number(s.reps) || 0);
        if (s.feel === 'hard' || s.feel === 'max') counts.hardSets++;
      }
    }
    if (day?.mood) counts.checkins++;
    for (const x of sessionsOn[k] || []) counts[x.kind === 'interval' ? 'intervals' : 'stretches']++;
    for (const w of ws) if (w.programKey) counts.program++;
    counts.gold += goldOn[k] || 0;
    counts.habits += habitsDone(state, k).done;
    counts.focus += focusMinutesOn(state, k);

    let extra = 0;
    const gain = (st, n, why) => {
      if (!n) return;
      extra += n;
      fed[st] += feed(k, st, n);
      if (why && isToday) todayGains.push([why, n, st]);
    };
    const todayGains = [];

    if (live) {
      // Effort and progress, unless the workout score already counts it.
      for (const w of ws) {
        if (isCardio(w)) {
          const mins = Math.min(workoutMinutes(w), 120);
          const eff = clamp(Number(w.effort) || 5, 1, 10);
          if (!hasScore) gain('end', Math.round(mins * (eff / 10)), 'Cardio effort');
          const mi = workoutMiles(w);
          if (mi > longestRun && longestRun > 0) gain('end', XP.beatLast, 'Longest run yet');
          longestRun = Math.max(longestRun, mi);
          continue;
        }
        if (!hasScore) {
          gain('str', sum(workingSets(w).map((s) => FEEL_XP[s.feel] ?? 1)), 'Set effort');
          for (const it of w.exercises || []) {
            const best = Math.max(0, ...(it.sets || []).filter((s) => s.done && s.type !== 'warmup').map((s) => e1rm(Number(s.weight), Number(s.reps))));
            if (best && lastBest[it.exId] && best > lastBest[it.exId] * 1.001) gain('str', XP.beatLast, 'Beat last time');
          }
        }
      }
      // Targets hit.
      if (m.appleHealthSync && day?.steps >= (state.profile.stepGoal || 10000)) gain('end', XP.steps, 'Step goal');
      if (m.macrosAndMFP && day && dayTotals(day).p >= tgt(state, k).protein) {
        gain('fuel', XP.protein, 'Protein target');
        counts.proteinDays++;
      }
      if (m.appleHealthSync && day?.sleep >= (state.profile.sleepGoal || 7.5)) gain('mind', XP.sleep, 'Slept enough');
      // Rest smart: the day after lifting, no lifting.
      const liftedY = (byDate[addDays(k, -1)] || []).some((w) => !isCardio(w));
      const liftedT = ws.some((w) => !isCardio(w));
      if (liftedY && !liftedT && (isToday ? (day?.steps || day?.sleep || day?.mood) : true)) gain('str', XP.recovery, 'Recovery day');
    }
    for (const w of ws) for (const it of w.exercises || []) {
      const best = Math.max(0, ...(it.sets || []).filter((s) => s.done && s.type !== 'warmup').map((s) => e1rm(Number(s.weight), Number(s.reps))));
      if (best) lastBest[it.exId] = best;
    }
    if (!live) for (const w of ws) if (isCardio(w)) longestRun = Math.max(longestRun, workoutMiles(w));

    // --- quests ---
    let quests = [];
    if (live) {
      const recent = {};
      for (const d of daily.slice(-7)) for (const s of STATS) recent[s.key] = (recent[s.key] || 0) + d[s.key];
      const ids = g.quests[k] || pickQuests(state, k, { recent });
      quests = ids.map((id) => questStatus(state, k, id)).filter(Boolean);
      questsOn[k] = quests;
      const doneQ = quests.filter((q) => q.done);
      for (const q of doneQ) {
        gain(q.stat, XP.quest, isToday ? `Quest: ${q.title}` : null);
        counts.quests++;
        if (!ko) coins += COINS.quest;
      }
      const clear = quests.length > 0 && doneQ.length === quests.length;
      if (clear) {
        gain('disc', XP.clear, 'Cleared all quests');
        counts.clears++;
        const chest = 20 + Math.floor(seeded(`chest:${k}`)() * 21);
        if (!ko) coins += chest;
        if (ko) {
          ko = false;
          hp = 50;
          log(k, 'revive', 'Back on your feet. Cleared every quest, HP back to 50.');
        }
        if (isToday) todayInfo = { ...(todayInfo || {}), chest };
        const ym = k.slice(0, 7);
        if (ym >= MEDALS_FROM) {
          const md = (medals[ym] ||= { clears: 0, tier: null });
          md.clears++;
          const won = MONTH_MEDALS.find((x) => x.at === md.clears);
          if (won) {
            md.tier = won.key;
            counts.medals++;
            if (!ko) coins += won.coins;
            log(k, 'medal', `${won.label} medal for ${monthWord(ym)}: +${won.coins} coins.`);
          }
        }
      }
      // HP settles when the day is over.
      if (!isToday && quests.length) {
        const missed = quests.length - doneQ.length;
        if (clear) hp = Math.min(100, hp + 15);
        else if (missed && gentleStart(start, k)) log(k, 'ease', 'First day: no HP lost.');
        else if (missed && eased) log(k, 'ease', 'Easy day: no HP lost.');
        else if (missed) {
          hp -= missed * c.hpMiss;
          log(k, 'hp', `Missed ${missed} quest${missed > 1 ? 's' : ''}: −${missed * c.hpMiss} HP`);
        }
        if (hp <= 0) {
          if (c.ko && !ko) {
            ko = true;
            log(k, 'ko', 'Knocked out. No coins until you clear a full day of quests.');
          }
          hp = c.ko ? 0 : 1;
        }
      }
    }

    // --- streak, shields, comeback ---
    const active = isActiveDay(state, k) || quests.some((q) => q.done);
    if (active) {
      if (live && idle >= 3) {
        gain('disc', dx.total + extra, 'Comeback bonus (double XP)');
        counts.comebacks++;
        log(k, 'comeback', `Comeback after ${idle} days away: double XP.`);
      }
      idle = 0;
      streakN++;
      bestStreak = Math.max(bestStreak, streakN);
      if (live && streakN % 7 === 0 && shields < c.shields) {
        shields++;
        log(k, 'shield', `${streakN}-day streak: earned a Streak Shield.`);
      }
    } else if (!isToday && !eased) {
      idle++;
      if (streakN > 0) {
        if (live && shields > 0) {
          shields--;
          log(k, 'shield-used', `A Streak Shield saved your ${streakN}-day streak.`);
        } else {
          if (live && streakN >= 3) log(k, 'streak-lost', `Lost your ${streakN}-day streak.`);
          streakN = 0;
        }
      }
    }

    // Streak bonus: +5% per full week, up to +25%, on the day's XP.
    if (live && streakN >= 7) {
      const b = Math.round((dx.total + extra) * Math.min(0.25, Math.floor(streakN / 7) * 0.05));
      if (b) {
        bonusXP += b;
        if (isToday) todayGains.push([`Streak bonus +${Math.min(25, Math.floor(streakN / 7) * 5)}%`, b, null]);
      }
    }
    bonusXP += extra;

    // --- boss of the week ---
    if (live) {
      const wk = weekStartKey(k);
      const boss = g.bosses[wk] || pickBoss(state, wk);
      const end = addDays(wk, 6);
      const b = (bossLog[wk] ||= { ...boss, week: wk, end, beaten: null, escaped: false, progress: {} });
      if (!b.beaten && !b.escaped) {
        const from = wk < start ? start : wk;
        b.progress = bossProgress(state, b, from, k, questsOn);
        if (b.parts.every((p) => (b.progress[p.key] || 0) >= p.target)) {
          b.beaten = k;
          counts.bosses++;
          gain('disc', XP.boss, `Beat ${b.name}`);
          if (!ko) coins += COINS.boss;
          log(k, 'boss', `Beat ${b.name}: +${XP.boss} XP, +${COINS.boss} coins.`);
        } else if (k === end && !isToday) {
          b.escaped = true;
          if (easedInWeek(state, wk)) {
            log(k, 'ease', `${b.name} left without taking anything. You were easing off.`);
          } else {
            const stolen = Math.floor(coins * c.steal);
            coins -= stolen;
            hp = Math.max(c.ko ? 0 : 1, hp - 20);
            log(k, 'boss-lost', `${b.name} escaped and stole ${stolen} coins. −20 HP.`);
          }
        }
      }
    }

    // Easy days don't count toward rust: every stat's clock stops.
    if (eased) for (const s of STATS) if (lastFed[s.key] && lastFed[s.key] < k) lastFed[s.key] = addDays(lastFed[s.key], 1);

    // --- rust (only on finished days) ---
    if (live && !isToday) {
      for (const s of STATS) {
        const since = lastFed[s.key] ? daysBetween(lastFed[s.key], k) : 99;
        const grace = Math.max(1, s.grace + c.graceAdd);
        if (since >= grace && statXP[s.key] > 0) {
          const loss = Math.max(1, Math.round(statXP[s.key] * c.rust));
          statXP[s.key] -= loss;
          debt[s.key] += loss;
          if (since === grace) log(k, 'rust', `${s.label} started rusting.`, { stat: s.key });
        }
      }
    }

    // --- coins spent, level-up coins ---
    coins -= spentOn[k] || 0;
    const nl = levelInfo(baseXP + bonusXP).level;
    if (nl > level) {
      if (live) {
        if (!ko) coins += COINS.level * (nl - level);
        log(k, 'level', `Reached level ${nl}.`);
      }
      level = nl;
    }
    coins = Math.max(0, coins);

    // --- badges ---
    for (const b of BADGES) if (!badges[b.id] && b.test({ ...counts, streak: streakN, level })) badges[b.id] = k;

    daily.push(fed);
    if (isToday) todayInfo = { ...(todayInfo || {}), quests, gains: todayGains, key: k };
  }

  const total = baseXP + bonusXP;
  const lv = levelInfo(total);
  const wk = weekStartKey(today);
  const boss = bossLog[wk] || null;
  const stats = STATS.map((s) => {
    const xp = Math.max(0, Math.round(statXP[s.key]));
    const since = lastFed[s.key] ? daysBetween(lastFed[s.key], today) : null;
    const grace = Math.max(1, s.grace + c.graceAdd);
    return { ...s, xp, ...statLevel(xp), debt: Math.round(debt[s.key]), since, grace, rusting: since != null && since >= grace, daysLeft: since == null ? null : grace - since };
  });
  return {
    enabled: g.enabled,
    start,
    xp: total,
    baseXP,
    bonusXP,
    level: lv,
    rank: rankFor(lv.level),
    coins,
    hp: Math.max(0, Math.round(hp)),
    ko,
    streak: streakN,
    bestStreak,
    shields,
    maxShields: c.shields,
    stats,
    quests: todayInfo?.quests || [],
    gains: todayInfo?.gains || [],
    chest: todayInfo?.chest || null,
    boss: boss && { ...boss, daysLeft: daysBetween(today, boss.end) },
    events: events.slice(-40).reverse(),
    badges,
    medals,
    counts: { ...counts, streak: bestStreak, level: lv.level },
  };
}

function bossProgress(state, b, from, to, questsOn) {
  const p = {};
  for (const part of b.parts) p[part.key] = 0;
  for (let k = from; k <= to; k = addDays(k, 1)) {
    const day = state.days[k];
    for (const part of b.parts) {
      if (part.key === 'workouts') p.workouts += (state.workouts || []).filter((w) => w.endedAt && w.date === k).length;
      if (part.key === 'protein' && day && dayTotals(day).p >= tgt(state, k).protein) p.protein++;
      if (part.key === 'steps' && day?.steps >= (state.profile.stepGoal || 10000)) p.steps++;
      if (part.key === 'habits') {
        const h = habitsDone(state, k);
        if (h.total && h.done >= h.total) p.habits++;
      }
      if (part.key === 'focus') p.focus += focusMinutesOn(state, k);
      if (part.key === 'quests') p.quests += (questsOn[k] || []).filter((q) => q.done).length;
    }
  }
  return p;
}

// ---------- monthly medals ----------
// Every month is a fresh start: one medal to earn by clearing all your quests
// on enough days. Nothing is taken away if you don't.
export const MEDALS_FROM = '2026-12';
export const MONTH_MEDALS = [
  { key: 'bronze', label: 'Bronze', at: 5, coins: 30 },
  { key: 'silver', label: 'Silver', at: 12, coins: 60 },
  { key: 'gold', label: 'Gold', at: 20, coins: 120 },
];
export const monthWord = (ym) => new Date(`${ym}-15T12:00:00`).toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

// ---------- badges ----------

// Each badge is one count reaching a number, so the screens can show how close
// you are. The ids are saved, so never change one.
const B = (id, name, desc, count, at, icon = 'Trophy') => ({ id, name, desc, count, at, icon, test: (c) => (c[count] || 0) >= at });
export const BADGES = [
  B('w1', 'First rep', 'Finish your first workout', 'workouts', 1, 'Dumbbell'),
  B('w10', 'Regular', 'Finish 10 workouts', 'workouts', 10, 'Dumbbell'),
  B('w50', 'Gym rat', 'Finish 50 workouts', 'workouts', 50, 'Dumbbell'),
  B('w100', 'Centurion', 'Finish 100 workouts', 'workouts', 100, 'Dumbbell'),
  B('w250', 'Iron for life', 'Finish 250 workouts', 'workouts', 250, 'Dumbbell'),
  B('pr1', 'New best', 'Set your first PR', 'prs', 1, 'Medal'),
  B('pr25', 'Record breaker', 'Set 25 PRs', 'prs', 25, 'Medal'),
  B('pr100', 'Limitless', 'Set 100 PRs', 'prs', 100, 'Medal'),
  B('vol100k', 'Moved a house', 'Lift 100,000 lbs in total', 'volume', 100000, 'Weight'),
  B('vol1m', 'Moved a mountain', 'Lift 1,000,000 lbs in total', 'volume', 1000000, 'Mountain'),
  B('hard50', 'No easy sets', 'Rate 50 sets Hard or All out', 'hardSets', 50, 'Flame'),
  B('mi10', 'Ten miles', 'Run or ride 10 miles in total', 'miles', 10, 'Footprints'),
  B('mi100', 'Road warrior', '100 miles of cardio', 'miles', 100, 'Footprints'),
  B('s7', 'One week', '7-day streak', 'streak', 7, 'Flame'),
  B('s30', 'Locked in', '30-day streak', 'streak', 30, 'Flame'),
  B('s100', 'Unbreakable', '100-day streak', 'streak', 100, 'Flame'),
  B('q1', 'Quest taker', 'Clear your first quest', 'quests', 1, 'Swords'),
  B('c1', 'Full clear', 'Clear all 3 quests in a day', 'clears', 1, 'Swords'),
  B('c25', 'Daily grinder', 'Clear all quests on 25 days', 'clears', 25, 'Swords'),
  B('c100', 'Questmaster', 'Clear all quests on 100 days', 'clears', 100, 'Crown'),
  B('b1', 'Boss slayer', 'Beat your first weekly boss', 'bosses', 1, 'Skull'),
  B('b10', 'Monster hunter', 'Beat 10 bosses', 'bosses', 10, 'Skull'),
  B('b52', 'A year of bosses', 'Beat 52 bosses', 'bosses', 52, 'Crown'),
  B('p30', 'Fueled', 'Hit protein on 30 days', 'proteinDays', 30, 'Beef'),
  B('ci100', 'Self-aware', '100 mood check-ins', 'checkins', 100, 'Smile'),
  B('f1000', 'Deep worker', '1,000 focus minutes', 'focus', 1000, 'Timer'),
  B('cb1', 'Comeback', 'Come back after 3+ days away', 'comebacks', 1, 'RotateCcw'),
  B('l10', 'Grinder', 'Reach level 10', 'level', 10, 'Shield'),
  B('l20', 'Contender', 'Reach level 20', 'level', 20, 'Shield'),
  B('l30', 'Athlete', 'Reach level 30', 'level', 30, 'Shield'),
  B('l40', 'Elite', 'Reach level 40', 'level', 40, 'Shield'),
  B('l50', 'Apex', 'Reach level 50', 'level', 50, 'Crown'),
  B('w500', 'Lifer', 'Finish 500 workouts', 'workouts', 500, 'Dumbbell'),
  B('w1000', 'Four digits', 'Finish 1,000 workouts', 'workouts', 1000, 'Dumbbell'),
  B('pr250', 'Always more', 'Set 250 PRs', 'prs', 250, 'Medal'),
  B('vol5m', 'Moved a skyline', 'Lift 5,000,000 lbs in total', 'volume', 5000000, 'Mountain'),
  B('gold1', 'Gold standard', 'Take a lift to Gold rank', 'gold', 1, 'Gem'),
  B('gold5', 'All-around strong', 'Take 5 lifts to Gold rank', 'gold', 5, 'Gem'),
  B('pg12', 'Stuck to the plan', 'Finish 12 program workouts', 'program', 12, 'CalendarCheck'),
  B('pg50', 'Program loyal', 'Finish 50 program workouts', 'program', 50, 'CalendarCheck'),
  B('mi250', 'State line', '250 miles of cardio', 'miles', 250, 'Footprints'),
  B('mi500', 'Cross country', '500 miles of cardio', 'miles', 500, 'Footprints'),
  B('st10', 'Loosened up', 'Finish 10 stretch or warm-up routines', 'stretches', 10, 'StretchHorizontal'),
  B('st50', 'Bendy', 'Finish 50 stretch or warm-up routines', 'stretches', 50, 'StretchHorizontal'),
  B('iv10', 'Against the clock', 'Finish 10 interval timers', 'intervals', 10, 'Timer'),
  B('h100', 'Hundred wins', 'Check off 100 habits', 'habits', 100, 'Repeat'),
  B('h1000', 'Second nature', 'Check off 1,000 habits', 'habits', 1000, 'Repeat'),
  B('h5000', 'It’s just who you are', 'Check off 5,000 habits', 'habits', 5000, 'Repeat'),
  B('s200', 'Two hundred', '200-day streak', 'streak', 200, 'Flame'),
  B('s365', 'A whole year', '365-day streak', 'streak', 365, 'Flame'),
  B('p100', 'Protein machine', 'Hit protein on 100 days', 'proteinDays', 100, 'Beef'),
  B('p365', 'Built on protein', 'Hit protein on 365 days', 'proteinDays', 365, 'Beef'),
  B('ci365', 'Know yourself', '365 mood check-ins', 'checkins', 365, 'Smile'),
  B('f10k', 'Ten thousand', '10,000 focus minutes', 'focus', 10000, 'Timer'),
  B('b25', 'Boss breaker', 'Beat 25 bosses', 'bosses', 25, 'Skull'),
  B('c250', 'Quest legend', 'Clear all quests on 250 days', 'clears', 250, 'Crown'),
  B('md3', 'Medal case', 'Earn 3 monthly medals', 'medals', 3, 'Award'),
  B('md12', 'Trophy room', 'Earn 12 monthly medals', 'medals', 12, 'Award'),
  B('l75', 'Beyond Apex', 'Reach level 75', 'level', 75, 'Crown'),
  B('l100', 'Triple digits', 'Reach level 100', 'level', 100, 'Crown'),
];

// ---------- actions (run inside updateMasterState) ----------

export function ensureGame(d) {
  d.game = { ...gameDefaults(), ...(d.game || {}) };
  d.game.seen = { ...gameDefaults().seen, ...(d.game.seen || {}) };
  return d.game;
}

// Freeze today's quests and this week's boss so they don't shift as you log.
// Past picks are kept for good: the replay needs them, or old XP would be
// worked out again from different quests. Returns true if it changed anything.
export function freezeToday(d, sim, today = todayKey()) {
  const g = ensureGame(d);
  let changed = false;
  if (!g.startedAt) {
    g.startedAt = today;
    changed = true;
  }
  if (!g.quests[today] && sim.quests.length) {
    g.quests[today] = sim.quests.map((q) => q.id);
    changed = true;
  }
  const wk = weekStartKey(today);
  if (!g.bosses[wk] && sim.boss) {
    g.bosses[wk] = { name: sim.boss.name, lore: sim.boss.lore, parts: sim.boss.parts };
    changed = true;
  }
  const cut = addDays(today, -60);
  for (const k of Object.keys(g.rerolls)) if (k < cut) (delete g.rerolls[k], (changed = true));
  return changed;
}

// Swap one of today's quests for another. One reroll a day.
export function rerollQuest(d, state, id, today = todayKey()) {
  const g = ensureGame(d);
  if (g.rerolls[today]) return false;
  const cur = g.quests[today] || simulate(state, today).quests.map((q) => q.id);
  const pool = available(state, today).filter((x) => !cur.includes(x) && x !== 'recover' && !(id !== 'train' && x === 'train'));
  if (!pool.length) return false;
  const next = pool[Math.floor(seeded(`reroll:${today}:${id}`)() * pool.length)];
  g.quests[today] = cur.map((x) => (x === id ? next : x));
  g.rerolls[today] = true;
  return QUESTS[next].title(state, today);
}

// Your very first day never costs HP. Games started before this rule keep their history.
const gentleStart = (start, k) => k === start && start >= '2026-12-29';

// Starting an easy day: swap today's unfinished effort quests for gentle ones.
export function softenToday(d, today = todayKey()) {
  if (!d.game?.quests?.[today] || !easeOn(d, today)) return;
  const done = new Set(simulate(d, today).quests.filter((q) => q.done).map((q) => q.id));
  const cur = d.game.quests[today];
  const fresh = pickQuests(d, today).filter((id) => !cur.includes(id));
  d.game.quests[today] = cur.map((id) => (HARD_QUESTS.includes(id) && !done.has(id) ? fresh.shift() : id)).filter(Boolean);
}

export const rewardId = () => 'rw-' + Math.random().toString(36).slice(2, 9);

// What the evening nudge says, or null.
export function nudge(state, now = new Date()) {
  if (!gameOn(state) || state.game.nudge === false) return null;
  if (now.getHours() < 18 || easeOn(state)) return null;
  const sim = simulate(state);
  const left = sim.quests.filter((q) => !q.done);
  if (!left.length) return null;
  const c = cfg(state);
  const bossLeft = sim.boss && !sim.boss.beaten ? sum(sim.boss.parts.map((p) => Math.max(0, p.target - (sim.boss.progress[p.key] || 0)))) : 0;
  const them = left.length > 1 ? 'them' : 'it';
  const risk = gentleStart(state.game.startedAt || todayKey(), todayKey()) ? ' Your first day is free: nothing to lose.' : sim.hp - left.length * c.hpMiss <= 0 && c.ko ? ` Miss ${them} and you’re knocked out.` : ` Miss ${them} and you lose ${left.length * c.hpMiss} HP.`;
  return {
    title: `${left.length} quest${left.length > 1 ? 's' : ''} left: ${left.map((q) => q.title).join(', ')}`,
    sub: `Worth ${left.length * XP.quest} XP and ${left.length * COINS.quest} coins.${risk}${bossLeft && sim.boss.daysLeft <= 1 ? ` ${sim.boss.name} escapes ${sim.boss.daysLeft ? 'tomorrow night' : 'tonight'}.` : ''}`,
  };
}
