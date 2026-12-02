// The map of the app: categories in the bottom bar, each with short screens.
import { Footprints, House, Utensils, Dumbbell, Brain, ListTodo, Wrench, Flame, ChefHat, Package, ShoppingBasket, CalendarDays, Play, Activity, Trophy, History, Library, Repeat, Timer, Smile, Wind, Moon, CalendarRange, Inbox, Mountain, ClipboardCheck, Pill, Users, ListChecks, BookOpen } from 'lucide-react';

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
    key: 'plan',
    label: 'Plan',
    icon: ListTodo,
    color: '#FF9F0A',
    subs: [
      s('today', 'Today', ListTodo, (m) => m.tickTickTimeline || m.lumasGentleGuide || m.horizonGoals || m.inboxCapture),
      s('upcoming', 'Next', CalendarRange, (m) => m.tickTickTimeline || m.inboxCapture, 'Coming up'),
      s('inbox', 'Inbox', Inbox, (m) => m.inboxCapture),
      s('goals', 'Goals', Mountain, (m) => m.horizonGoals),
      s('review', 'Review', ClipboardCheck, (m) => m.existAndGamification, 'Weekly review'),
    ],
  },
  {
    key: 'life',
    label: 'Life',
    icon: Wrench,
    color: '#64D2FF',
    subs: [
      s('upkeep', 'Upkeep', Wrench, (m) => m.homeUpkeep),
      s('meds', 'Meds', Pill, (m) => m.medsTracker),
      s('people', 'People', Users, (m) => m.peopleDates),
      s('lists', 'Lists', ListChecks, (m) => m.listsNotes, 'Lists and notes'),
      s('books', 'Books', BookOpen, (m) => m.readingLog),
    ],
  },
];

export const HOME_ITEM = { key: 'home', label: 'Home', icon: House };

// Categories and screens that are switched on.
export const visibleCategories = (mods) => CATEGORIES.map((c) => ({ ...c, subs: c.subs.filter((x) => x.on(mods)) })).filter((c) => c.subs.length);
