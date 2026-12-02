import React from 'react';
import { useStore } from '../../state/store.jsx';
import { fmtDay, todayKey } from '../../lib/util.js';
import { HeaderCard } from './HeaderCard.jsx';
import { ReadinessCard } from './ReadinessCard.jsx';
import { PlanCard } from './PlanCard.jsx';
import { HabitsCard } from './HabitsCard.jsx';
import { FuelCard } from './FuelCard.jsx';
import { RoutinesCard } from './RoutinesCard.jsx';
import { CheckinCard } from './CheckinCard.jsx';
import { QuitCard } from './QuitCard.jsx';

export default function TodayTab() {
  const { state } = useStore();
  const m = state.settings.enabledModules;
  return (
    <div className="space-y-4">
      <header className="px-1 pt-2">
        <p className="text-foot font-semibold text-label2">{fmtDay(todayKey())}</p>
        <h1 className="text-large">Today</h1>
      </header>
      <HeaderCard />
      {m.appleHealthSync && <ReadinessCard />}
      {(m.tickTickTimeline || m.lumasGentleGuide || m.horizonGoals) && <PlanCard />}
      {m.habitHeatmaps && <HabitsCard />}
      {m.macrosAndMFP && <FuelCard />}
      {m.routineryAndTimers && <RoutinesCard />}
      {m.daylioAndBearable && <CheckinCard />}
      {m.badHabitReset && <QuitCard />}
    </div>
  );
}
