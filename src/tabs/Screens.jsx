import React, { useEffect, useState } from 'react';
import { useUI } from '../state/ui.jsx';
import { Dices } from 'lucide-react';
import { useStore } from '../state/store.jsx';
import { Button, Segmented, toast } from '../components/ui.jsx';
import { FuelCard } from './today/FuelCard.jsx';
import { HabitsCard } from './today/HabitsCard.jsx';
import { QuitCard } from './today/QuitCard.jsx';
import { RoutinesCard } from './today/RoutinesCard.jsx';
import { CheckinCard } from './today/CheckinCard.jsx';
import { ReadinessCard } from './today/ReadinessCard.jsx';
import { FastingCard } from './food/Fasting.jsx';
import { KitchenCard, GroceryCard } from './horizons/Kitchen.jsx';
import { PantryCard, openRecipe } from './horizons/Pantry.jsx';
import { WeekCard } from './horizons/MealPlan.jsx';
import { GoalBoard } from './horizons/HorizonsTab.jsx';
import { WeekGoalCard, LiftGoalsCard, RecapCard, RunPlanCard, RunsCard, MeasureCard } from './train/Fitness.jsx';
import { SavedWorkoutsCard } from './train/SavedWorkouts.jsx';
import { WorkoutScreen, RecoveryCard, ProgressCard, HistoryCard, LibraryCard } from './train/TrainTab.jsx';
import { InboxCard, ReviewCard } from './plan/Plan.jsx';
import { AgendaView } from './life/Agenda.jsx';
import { CalmCard, SleepCard, SoundsCard } from './mind/Calm.jsx';
import { OnThisDayCard, PromptsCard } from './mind/Journal.jsx';
import { UpkeepCard } from './life/Upkeep.jsx';
import { MedsCard } from './life/Meds.jsx';
import { BirthdaysCard, DatesCard, PeopleCard } from './life/People.jsx';
import { ListsCard, NotesCard } from './life/Lists.jsx';
import { BooksCard } from './life/Books.jsx';
import { myRecipes } from '../lib/recipes.js';
import { basicsOf, recipeCoverage, usablePantry } from '../lib/pantry.js';

// Two or three short views on one screen instead of one long scroll.
// Each view is [key, label, Card, on].
// A link can open a screen on one of its views (go(cat, sub, view)).
function Views({ label, views }) {
  const on = views.filter((v) => v[3] !== false);
  const { nav } = useUI();
  const [v, setV] = useState(nav.view);
  useEffect(() => {
    if (nav.view && on.some((x) => x[0] === nav.view)) setV(nav.view);
  }, [nav.stamp]); // eslint-disable-line react-hooks/exhaustive-deps
  const cur = on.find((x) => x[0] === v) || on[0];
  if (!cur) return null;
  const Body = cur[2];
  return (
    <>
      {on.length > 1 && <Segmented label={label} value={cur[0]} onChange={setV} options={on.map((x) => ({ value: x[0], label: x[1] }))} />}
      <Body />
    </>
  );
}

function GoalsView() {
  const { state } = useStore();
  return (
    <>
      <WeekGoalCard />
      {state.settings.enabledModules.fitbodWorkouts && <LiftGoalsCard />}
    </>
  );
}

// Picks one dinner, leaning toward what the pantry already covers.
function PickDinner() {
  const { state } = useStore();
  const pick = () => {
    const pantry = usablePantry(state.pantry);
    const pool = myRecipes(state).filter((r) => !(r.cats || []).some((c) => c === 'desserts' || c === 'snacks' || c === 'drinks')).map((r) => ({ r, c: recipeCoverage(r, pantry, basicsOf(state)) }));
    const best = pool.sort((a, b) => b.c.soon - a.c.soon || b.c.pct - a.c.pct).slice(0, pantry.length ? 5 : pool.length);
    const one = best[Math.floor(Math.random() * best.length)];
    toast(`Tonight: ${one.r.name}${one.c.have.length ? `. You have ${one.c.have.length} of ${one.c.total}` : ''}`);
    openRecipe(one.r.id);
  };
  return (
    <Button full icon={Dices} onClick={pick}>
      Pick dinner for me
    </Button>
  );
}

export function Screen({ cat, sub }) {
  const { state } = useStore();
  const m = state.settings.enabledModules;
  switch (`${cat}.${sub}`) {
    case 'food.fuel':
      return <Views label="Fuel" views={[['fuel', 'Calories', FuelCard, m.macrosAndMFP], ['fast', 'Fasting', FastingCard, m.fastingTimer]]} />;
    case 'food.kitchen':
      return (
        <>
          <PickDinner />
          <KitchenCard />
        </>
      );
    case 'food.pantry':
      return <PantryCard />;
    case 'food.groceries':
      return <GroceryCard />;
    case 'food.week':
      return <WeekCard />;
    case 'train.workout':
      return <WorkoutScreen />;
    case 'train.body':
      return <Views label="Recovery" views={[['muscles', 'Muscles', RecoveryCard, m.fitbodWorkouts], ['ready', 'Readiness', ReadinessCard, m.appleHealthSync], ['measure', 'Measure', MeasureCard, m.fitbodWorkouts || m.runCoach]]} />;
    case 'train.run':
      return <Views label="Running" views={[['plan', 'Plan', RunPlanCard], ['runs', 'Runs', RunsCard]]} />;
    case 'train.progress':
      return <Views label="Progress" views={[['goals', 'Goals', GoalsView], ['strength', 'Strength', ProgressCard, m.fitbodWorkouts], ['recap', 'Recap', RecapCard]]} />;
    case 'train.history':
      return <HistoryCard />;
    case 'train.library':
      return (
        <>
          <LibraryCard />
          <SavedWorkoutsCard />
        </>
      );
    case 'mind.habits':
      return <Views label="Habits" views={[['build', 'Build', HabitsCard, m.habitHeatmaps], ['quit', 'Quit', QuitCard, m.badHabitReset]]} />;
    case 'mind.focus':
      return <RoutinesCard />;
    case 'mind.journal':
      return <Views label="Journal" views={[['checkin', 'Check-in', CheckinCard], ['prompts', 'Prompts', PromptsCard], ['back', 'Look back', OnThisDayCard]]} />;
    case 'mind.calm':
      return (
        <>
          <CalmCard />
          <SoundsCard />
        </>
      );
    case 'mind.sleep':
      return <SleepCard />;
    // Plan and Life are one tab. Agenda = what used to be Today and Next, plus
    // your calendar and birthdays; Inbox sits beside it.
    case 'life.agenda':
      return <Views label="Agenda" views={[['agenda', 'Agenda', AgendaView], ['inbox', `Inbox${state.inbox.length ? ` (${state.inbox.length})` : ''}`, InboxCard, m.inboxCapture]]} />;
    case 'life.goals':
      return <Views label="Goals" views={[['goals', 'Goals', GoalBoard, m.horizonGoals], ['review', 'Weekly review', ReviewCard, m.existAndGamification]]} />;
    case 'life.people':
      return <Views label="People" views={[['people', 'People', PeopleCard], ['birthdays', 'Birthdays', BirthdaysCard], ['dates', 'Dates', DatesCard]]} />;
    case 'life.upkeep':
      return <UpkeepCard />;
    case 'life.meds':
      return <MedsCard />;
    case 'life.lists':
      return <Views label="Lists" views={[['lists', 'Checklists', ListsCard, m.listsNotes], ['notes', 'Notes', NotesCard, m.listsNotes], ['books', 'Books', BooksCard, m.readingLog]]} />;
    default:
      return null;
  }
}
