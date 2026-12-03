// The map of the app: categories in the bottom bar, each with short screens.
import { Footprints, House, Utensils, Dumbbell, Brain, CalendarCheck, Wrench, Flame, ChefHat, Package, ShoppingBasket, CalendarDays, Play, Activity, Trophy, History, Library, Repeat, Timer, Smile, Wind, Moon, CalendarRange, Mountain, Pill, Users, ListChecks } from 'lucide-react';

const s = (key, label, icon, on, title = label) => ({ key, label, icon, title, on });
const food = (m) => m.macrosAndMFP;
const train = (m) => m.fitbodWorkouts;

export const CATEGORIES = [
  {
    key: 'food',
    label: 'Food',
    icon: Utensils,
    color: '#30D158',
    subs: [
      s('fuel', 'Fuel', Flame, (m) => m.macrosAndMFP || m.fastingTimer, 'Today’s fuel'),
      s('kitchen', 'Kitchen', ChefHat, food),
      s('pantry', 'Pantry', Package, food),
      s('groceries', 'Shop', ShoppingBasket, food, 'Groceries'),
      s('week', 'Week', CalendarDays, food, 'Meal plan'),
    ],
  },
  {
    key: 'train',
    label: 'Train',
    icon: Dumbbell,
    color: '#4DA8FF',
    subs: [
      s('workout', 'Workout', Play, train),
      s('body', 'Body', Activity, (m) => m.fitbodWorkouts || m.appleHealthSync, 'Recovery'),
      s('run', 'Run', Footprints, (m) => m.runCoach, 'Running'),
      s('progress', 'Progress', Trophy, (m) => m.fitbodWorkouts || m.runCoach),
      s('history', 'History', History, train),
      s('library', 'Library', Library, train),
    ],
  },
  {
    key: 'mind',
    label: 'Mind',
    icon: Brain,
    color: '#D08BFF',
    subs: [
      s('habits', 'Habits', Repeat, (m) => m.habitHeatmaps || m.badHabitReset),
      s('focus', 'Focus', Timer, (m) => m.routineryAndTimers),
      s('journal', 'Journal', Smile, (m) => m.daylioAndBearable, 'Check-in'),
      s('calm', 'Calm', Wind, (m) => m.calmTools),
      s('sleep', 'Sleep', Moon, (m) => m.calmTools),
    ],
  },
  {
    // Plan and Life used to be two tabs. They are one now: the agenda (today,
    // the days ahead and your calendar), goals, people, chores, meds and lists.
    key: 'life',
    label: 'Life',
    icon: CalendarCheck,
    color: '#FF9F0A',
    subs: [
      s('agenda', 'Agenda', CalendarRange, (m) => m.tickTickTimeline || m.lumasGentleGuide || m.horizonGoals || m.inboxCapture || m.calendarSync, 'Agenda'),
      s('goals', 'Goals', Mountain, (m) => m.horizonGoals || m.existAndGamification),
      s('people', 'People', Users, (m) => m.peopleDates),
      s('upkeep', 'Upkeep', Wrench, (m) => m.homeUpkeep),
      s('meds', 'Meds', Pill, (m) => m.medsTracker),
      s('lists', 'Lists', ListChecks, (m) => m.listsNotes || m.readingLog, 'Lists, notes and books'),
    ],
  },
];

export const HOME_ITEM = { key: 'home', label: 'Home', icon: House };

// Categories and screens that are switched on.
export const visibleCategories = (mods) => CATEGORIES.map((c) => ({ ...c, subs: c.subs.filter((x) => x.on(mods)) })).filter((c) => c.subs.length);

// Old screen addresses (from before Plan and Life were merged) and where they
// live now: [cat, sub, view]. Saved "last screen" memory, Autopilot tips and
// links use these, so nothing points at a screen that is gone.
const MOVED = {
  'plan.today': ['life', 'agenda', 'agenda'],
  'plan.upcoming': ['life', 'agenda', 'agenda'],
  'plan.inbox': ['life', 'agenda', 'inbox'],
  'plan.goals': ['life', 'goals', 'goals'],
  'plan.review': ['life', 'goals', 'review'],
  'plan.': ['life', 'agenda', null],
  'life.books': ['life', 'lists', 'books'],
  'life.dates': ['life', 'people', 'dates'],
  'life.birthdays': ['life', 'people', 'birthdays'],
};
export function resolveNav(cat, sub = null, view = null) {
  const hit = MOVED[`${cat}.${sub || ''}`] || (cat === 'plan' ? MOVED['plan.'] : null);
  return hit ? { cat: hit[0], sub: hit[1], view: view || hit[2] } : { cat, sub, view };
}
