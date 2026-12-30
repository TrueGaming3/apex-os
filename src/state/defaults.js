import { uid } from '../lib/util.js';
import { GYM_PRESETS, makeGym } from '../data/gyms.js';

export const STORAGE_KEY = 'apex_os_v1_master_data';
export const SNAPSHOT_KEY = 'apex_os_v1_snapshots';
export const SCHEMA_VERSION = 1;

// The switchboard modules. The first 12 keys come from the spec; labels are APEX OS's own.
export const MODULES = [
  { key: 'macrosAndMFP', label: 'Calories & macros', desc: 'Targets from your stats, goal phase, 1-tap favorites, meal templates' },
  { key: 'aiVisionScanner', label: 'AI food scanner', desc: 'Meal photos, nutrition labels, drinks, ingredient grades, menus' },
  { key: 'fitbodWorkouts', label: 'Strength training', desc: 'Gyms, workout builder, recovery map, PRs, rest timer' },
  { key: 'appleHealthSync', label: 'Health & readiness', desc: 'Steps, sleep, weight, active calories, readiness score' },
  { key: 'habitHeatmaps', label: 'Habits & heatmaps', desc: 'Daily habits, count goals, contribution grids' },
  { key: 'badHabitReset', label: 'Quit tracker', desc: 'Clean streaks for habits you are replacing' },
  { key: 'routineryAndTimers', label: 'Routines & focus', desc: 'Step-by-step routines, focus timer, time by category' },
  { key: 'lumasGentleGuide', label: 'Gentle guide', desc: 'Turn a heavy task into 3 tiny steps with a calm timer' },
  { key: 'horizonGoals', label: 'Horizon goals', desc: 'Weekly, monthly and yearly goals fed by your tasks' },
  { key: 'tickTickTimeline', label: 'Timeline & top 3', desc: 'Today on a timeline, plus 3 non-negotiables' },
  { key: 'daylioAndBearable', label: 'Mood & journal', desc: '5-second mood and energy check-in, factors, journal' },
  { key: 'existAndGamification', label: 'Insights & XP', desc: 'Patterns in your data, XP and levels' },
  { key: 'inboxCapture', label: 'Inbox & quick add', desc: 'Type it in plain words, sort it later' },
  { key: 'homeUpkeep', label: 'Upkeep', desc: 'Home, car, plant and pet chores with a how-due bar' },
  { key: 'medsTracker', label: 'Meds & supplements', desc: 'Doses by time of day, refills, as-needed log' },
  { key: 'peopleDates', label: 'People & dates', desc: 'Birthdays, keeping in touch, countdowns, renewals' },
  { key: 'listsNotes', label: 'Lists & notes', desc: 'Notes plus checklists you can reuse' },
  { key: 'readingLog', label: 'Books', desc: 'Reading list, pages, pace and yearly goal' },
  { key: 'calmTools', label: 'Calm & sleep', desc: 'Breathing, grounding, meditation, sounds, bedtime' },
  { key: 'fastingTimer', label: 'Fasting timer', desc: 'Start and end a fast, see your history' },
  { key: 'runCoach', label: 'Running & goals', desc: 'Run plans with a voice coach, run records, weekly goal streak, shoes, measurements, photos' },
  { key: 'alcoholTracker', label: 'Alcohol', desc: 'Drinks as their own section in Calories: scan or tap to log, standard drinks and a weekly limit' },
  { key: 'calendarSync', label: 'Calendar', desc: 'Google and iPhone Calendar events on Home and in Life › Agenda, birthdays into People, without duplicates' },
];

export const FACTORS = ['Great Sleep', 'Stressed', 'Sore', 'Locked In', 'Social', 'Solo', 'High Energy'];

export const FOCUS_CATEGORIES = [
  { key: 'deep', label: 'Deep Work', color: '#0A84FF' },
  { key: 'gym', label: 'Gym/Health', color: '#30D158' },
  { key: 'study', label: 'Study/Career', color: '#BF5AF2' },
  { key: 'recovery', label: 'Recovery', color: '#FF9F0A' },
];

export const ACTIVITY_LEVELS = {
  sedentary: { label: 'Mostly sitting', mult: 1.2 },
  light: { label: 'Light: 1–3 workouts a week', mult: 1.375 },
  moderate: { label: 'Moderate: 3–5 workouts a week', mult: 1.55 },
  very: { label: 'Very active: 6–7 a week', mult: 1.725 },
  athlete: { label: 'Athlete or physical job', mult: 1.9 },
};

export const PHASES = {
  cut: { label: 'Cut', adj: -0.2, note: '20% under maintenance' },
  lean: { label: 'Lean bulk', adj: 0.1, note: '10% over maintenance' },
  recomp: { label: 'Recomp', adj: -0.05, note: '5% under maintenance' },
  maintain: { label: 'Maintenance', adj: 0, note: 'At maintenance' },
};

export const defaultHabits = () => [
  { id: 'h-protein', name: 'Hit protein', icon: 'Beef', kind: 'check', link: 'protein', target: null, unit: 'g' },
  { id: 'h-steps', name: 'Step goal', icon: 'Footprints', kind: 'check', link: 'steps', target: null, unit: 'steps' },
  { id: 'h-workout', name: 'Workout or recovery', icon: 'Dumbbell', kind: 'check', link: 'workout', target: null, unit: '' },
  { id: 'h-water', name: '80oz+ water', icon: 'GlassWater', kind: 'count', link: 'water', target: 80, unit: 'oz', step: 8 },
  { id: 'h-sleep', name: '7+ hrs sleep', icon: 'Moon', kind: 'check', link: 'sleep', target: 7, unit: 'hrs' },
  { id: 'h-focus', name: 'Deep focus / study', icon: 'Brain', kind: 'count', link: 'focus', target: 60, unit: 'min', step: 15 },
  { id: 'h-caffeine', name: 'No late caffeine', icon: 'Coffee', kind: 'check', link: null, target: null, unit: '' },
];

const step = (text, seconds) => ({ id: uid(), text, seconds });

export const defaultRoutines = () => [
  {
    id: 'r-morning',
    name: 'Morning',
    icon: 'Sunrise',
    steps: [
      step('Glass of water + electrolytes', 60),
      step('Make the bed', 60),
      step('Sunlight walk', 600),
      step('Mobility flow', 300),
      step('Pick today’s top 3', 180),
    ],
  },
  {
    id: 'r-workout',
    name: 'Workout',
    icon: 'Dumbbell',
    steps: [
      step('Light cardio to warm up', 300),
      step('Dynamic stretches', 240),
      step('Activation: band pull-aparts + glute bridges', 180),
      step('Ramp-up sets on first lift', 300),
    ],
  },
  {
    id: 'r-evening',
    name: 'Evening',
    icon: 'MoonStar',
    steps: [
      step('Prep tomorrow’s food and clothes', 300),
      step('Write today’s win', 120),
      step('Stretch hips and back', 300),
      step('Screens away, read', 900),
    ],
  },
];

// Game mode (Settings › Game mode, lib/game.js). Only settings and picks are
// stored; levels, stats, coins, HP and badges are worked out from history.
// quests: { date: [quest ids] } frozen once shown; rerolls: { date: true };
// bosses: { weekStart: { name, lore, parts } }; rewards: your own shop items
// { id, name, cost }; redeemed: { id, rewardId, name, cost, date, at };
// seen: what celebrations were already shown.
export const gameDefaults = () => ({
  enabled: true,
  intensity: 'normal',
  calm: false,
  nudge: true,
  startedAt: null,
  quests: {},
  rerolls: {},
  bosses: {},
  rewards: [],
  redeemed: [],
  // Unlocks (lib/unlocks.js): the background look in use, and the badge or
  // rank worn as a title ('' = your rank).
  look: 'midnight',
  title: '',
  seen: { level: 0, badges: {}, bosses: {} },
});

export const emptyDay = () => ({
  weight: null,
  steps: null,
  sleep: null,
  activeCal: null,
  waterOz: 0,
  food: [],
  habits: {},
  mood: null,
  energy: null,
  factors: [],
  note: '',
  routines: {},
  urges: 0,
  phase: null,
  synced: null,
  meds: {},
  skips: {},
  prompts: {},
  sore: {}, // how sore each muscle is that day: { chest: 1-3 } (lib/soreness.js)
});

export const defaultState = () => {
  const home = makeGym('Main gym', GYM_PRESETS.commercial);
  return {
    version: SCHEMA_VERSION,
    meta: { createdAt: new Date().toISOString(), lastOpened: null, lastSnapshot: null, savedAt: null, lastBackup: null },
    profile: {
      name: '',
      sex: 'male',
      age: 30,
      heightIn: 70,
      weightLbs: 180,
      goalWeightLbs: 175,
      activity: 'moderate',
      stepGoal: 10000,
      proteinPerLb: 1,
      phase: 'recomp',
      sleepGoal: 7.5,
      wakeTime: '07:00',
      dayMinutes: 360,
      readingGoal: 12,
      drinkLimit: null,
    },
    settings: {
      apiKey: '',
      usdaKey: '',
      geminiKey: '', // free Google AI Studio key: lets the Google script watch recipe videos
      model: 'claude-haiku-5-5',
      pinEnabled: false,
      pin: '',
      enabledModules: Object.fromEntries(MODULES.map((m) => [m.key, true])),
      units: 'lbs',
      trainingGoal: 'muscle',
      experience: 'intermediate',
      split: 'auto',
      sessionMinutes: 50,
      expressMode: false,
      warmups: true,
      askSetFeel: true,
      liftVoice: false, // voice coach while lifting: says when rest is over and what's next
      guidedVoice: true, // voice in stretch, warm-up and interval sessions
      interval: null, // the interval timer's last own settings { work, rest, rounds, warm, exId }
      learnedFrom: null, // date the learned calorie target was switched on, null = off (derive.js learnedBurn)
      weather: null, // { name, lat, lon } for the forecast; null = not asked yet, false = no thanks (lib/weather.js)
      home: { order: [], hidden: [] }, // Arrange Home (tabs/HomeLayout.jsx); empty = the built-in layout
      workoutView: 'one', // workout in progress: 'one' exercise at a time or the full 'list'
      mobility: false,
      autoGym: false,
      siriShortcut: false,
      adaptiveCalories: true, // calorie target follows the day's training: lower on rest days (derive.js targets)
      stepsCheck: null, // { synced, real, ratio, at, fixedAt }: a typed real step total vs the synced one (derive.js stepsIssue)
      shortcutLinks: { health: '' }, // iCloud install links for APEX's iPhone shortcuts (lib/health.js)
      watchWorkouts: false, // turn the Health shortcut's day of Watch exercise into a workout (lib/health.js importWindow)
    },
    days: {},
    habits: defaultHabits(),
    badHabits: [],
    tasks: [],
    goals: [],
    routines: defaultRoutines(),
    focus: [],
    activeFocus: null,
    journal: [],
    favorites: [],
    grocery: [],
    recipes: [],
    hiddenMeals: [],
    favRecipes: [], // favorite meals: recipe ids (imports, starter or library recipes), newest first. Logged foods you favorite stay in favorites
    savedLibrary: [], // ids of recipe-library recipes saved to My recipes (the recipes themselves ship with the app)
    prepSession: null, // { id, items: [{ id, servings }], createdAt, shopped, done: {} } the meal-prep session being planned
    pantry: [],
    staples: [],
    prepPrefs: null, // last "Plan my prep" choices: { perDay, days, diet } (lib/prepPlan.js)
    recipeSwaps: {}, // ingredient swaps: { recipeId: { ingredient name: { item, qty, unit, aisle, note, d } } } (lib/swaps.js)
    prices: {}, // what food costs: { grocery key: { name, price, qty, unit, pack, at } } (lib/prices.js)
    basics: null, // things you always have (salt, butter, oil); null = the starter list in lib/pantry.js DEFAULT_BASICS
    mealPlan: {},
    easeOff: [], // "Not feeling 100%" stretches: { id, reason: sick|sore|busy, from, to } (lib/ease.js)
    weekMenus: [], // saved weeks of meals: { id, name, weekday, meals: [{ day 0-6, recipeId, servings }], createdAt } (WeekMenus.jsx)
    gyms: [home],
    activeGymId: home.id,
    workouts: [],
    activeWorkout: null,
    exPrefs: {},
    customExercises: [],
    templates: [], // saved workouts: { id, name, exercises: [{ exId, sets, minutes? }], fav, createdAt } (lib/saved.js)
    videoCache: {},
    inbox: [],
    upkeep: [],
    meds: [],
    medLog: [],
    people: [],
    dates: [],
    notes: [],
    lists: [],
    books: [],
    fasting: { active: null, goalHours: 16, log: [] },
    customFactors: [],
    thoughts: [],
    reviews: {},
    // Autopilot (Settings › Autopilot). off: rules switched off; dismissed: tip ids put away;
    // once: keys for things done once (gift tasks, review tasks); log: last 40 changes with undo;
    // bought: how often each grocery was checked off.
    autopilot: { off: {}, dismissed: {}, once: {}, log: [], lastRun: null, bought: {} },
    // Calendar import (Settings › Calendar). googleUrl: the Apps Script Web app URL (kept out
    // of backups); events: a mirror of imported events, replaced on each sync per source;
    // sources: { google|apple: { lastSync, lastTry, count, error } }; keep: event keys marked
    // "not a duplicate" (value: the event's date); apple: iPhone Calendar shortcut set up.
    // birthdays: add calendar birthdays to People (lib/birthdays.js); bdaySeen: "name|MM-DD"
    // → day first seen, so a deleted one isn't added again; bdayLast: { at, names, count };
    // bdayScanAt: last 12-month birthday scan (script v5).
    calendar: { googleUrl: '', apple: false, events: [], sources: {}, keep: {}, birthdays: true, bdaySeen: {}, bdayLast: null, bdayScanAt: null },
    // Strava (lib/strava.js): runs and rides come in through the Google script above.
    strava: { clientId: '', connected: false, athlete: '', lastSync: null, lastTry: null, error: null, count: 0 },
    // Last Health app export import (components/HealthImport.jsx): { lastAt, found, newest }.
    healthImport: null,
    game: gameDefaults(),
    // Fitness extras (Train). weeklyGoal: training days a week for the week streak;
    // mileGoal: running miles a week; measurements: [{ id, date, waist, chest, ... }];
    // photos: [{ id, date, pose }] (the images live in IndexedDB as "photo:<id>");
    // liftGoals: [{ id, exId, weight, reps, start, createdAt, doneAt }];
    // runPlan: { goal, start, days, done: { sessionId: workoutId } } or null;
    // shoes: [{ id, name, startMiles, limit, default, retired, added }];
    // program: the lifting program being followed (lib/programs.js) or null;
    // planned: one-off planned workouts (lib/schedule.js);
    // sessions: finished stretch, warm-up and interval sessions
    // [{ id, date, at, kind: stretch|warmup|interval, name, minutes }].
    // runPlan and program can also hold moved: { sessionId: date } and skipped.
    fitness: { weeklyGoal: 4, mileGoal: 10, measurements: [], photos: [], liftGoals: [], runPlan: null, shoes: [], program: null, planned: [], sessions: [] },
  };
};
