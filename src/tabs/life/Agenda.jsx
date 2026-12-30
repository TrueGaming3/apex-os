// Life › Agenda: what used to be Plan › Today and Plan › Next, on one screen,
// with your Google and iPhone calendar events and birthdays in the same list.
//
// Top: today (top 3, list or timeline, gentle guide, anything left from before).
// Below: the next 14 days, each day with its tasks, events and birthdays, then
// Someday. Calendar events are read-only here (they live in your calendar);
// duplicates of tasks, birthdays and chores are already hidden by lib/calendar.js.
import React, { useState } from 'react';
import { CalendarRange } from 'lucide-react';
import { useStore } from '../../state/store.jsx';
import { Card, CardHeader, Empty, Sheet } from '../../components/ui.jsx';
import { DayWeather } from '../../components/Weather.jsx';
import { PlanCard, TaskRow, TaskSheet, sortTasks } from '../today/PlanCard.jsx';
import { useOpenItem } from '../../lib/openItem.js';
import { calendarEvents, eventsOn } from '../../lib/calendar.js';
import { loadMinutes, toggleTask } from '../../lib/tasks.js';
import { addDays, fmtDay, fmtMinutes, todayKey } from '../../lib/util.js';
import { AGENDA_DAYS, DateLine, EventLine, useAgendaExtras } from './agendaParts.jsx';

export function AgendaView() {
  return (
    <>
      <PlanCard />
      <ComingUpCard />
    </>
  );
}

// The next 14 days and Someday. Was its own screen ("Next"); now under Today.
export function ComingUpCard() {
  const { state, updateMasterState } = useStore();
  const [edit, setEdit] = useState(null);
  const { events, dates } = useAgendaExtras();
  const today = todayKey();
  // From Search: show that one event, even when it's further out than this list.
  const [shown, setShown] = useState(null);
  useOpenItem('event', (key) => setShown(calendarEvents(state, today, addDays(today, 60)).find((e) => e.key === key) || null));
  const toggle = (id) => updateMasterState((d) => toggleTask(d, id));
  const open = state.tasks.filter((t) => !t.done);
  const someday = open.filter((t) => !t.date);
  const days = [];
  for (let i = 1; i <= AGENDA_DAYS; i++) {
    const k = addDays(today, i);
    const ts = open.filter((t) => t.date === k).sort(sortTasks);
    const es = eventsOn(events, k);
    const ds = dates.filter((x) => x.date === k);
    if (ts.length || es.length || ds.length) days.push({ k, ts, es, ds });
  }
  const later = [...new Set(open.filter((t) => t.date && t.date > addDays(today, AGENDA_DAYS)).map((t) => t.date))].sort();
  const empty = !days.length && !someday.length && !later.length;
  const Head = ({ title, sub, day }) => (
    <h4 className="mb-1.5 flex items-baseline justify-between px-1">
      <span className="text-foot font-semibold text-label2">
        {title}
        {day && <DayWeather date={day} />}
      </span>
      {sub && <span className="font-round text-cap tabular-nums text-label3">{sub}</span>}
    </h4>
  );
  return (
    <Card>
      <CardHeader icon={CalendarRange} tone="text-signal" title="Coming up" sub="The next two weeks, then Someday" />
      {days.map(({ k, ts, es, ds }) => (
        <section key={k} className="mt-4 first-of-type:mt-0">
          <Head day={k} title={k === addDays(today, 1) ? 'Tomorrow' : fmtDay(k)} sub={[es.length && `${es.length} ${es.length === 1 ? 'event' : 'events'}`, ts.length && fmtMinutes(loadMinutes(ts))].filter(Boolean).join(' · ')} />
          <ul className="space-y-1.5">
            {ds.map((x) => (
              <DateLine key={x.id} x={x} />
            ))}
            {es.map((e) => (
              <EventLine key={e.key} e={e} />
            ))}
            {ts.map((t) => (
              <TaskRow key={t.id} t={t} onToggle={toggle} onOpen={setEdit} />
            ))}
          </ul>
        </section>
      ))}
      {later.map((k) => (
        <section key={k} className="mt-4">
          <Head title={fmtDay(k)} />
          <ul className="space-y-1.5">
            {open
              .filter((t) => t.date === k)
              .sort(sortTasks)
              .map((t) => (
                <TaskRow key={t.id} t={t} onToggle={toggle} onOpen={setEdit} />
              ))}
          </ul>
        </section>
      ))}
      {someday.length > 0 && (
        <section className="mt-4">
          <Head title="Someday" sub="No date" />
          <ul className="space-y-1.5">
            {someday.map((t) => (
              <TaskRow key={t.id} t={t} onToggle={toggle} onOpen={setEdit} />
            ))}
          </ul>
        </section>
      )}
      {empty && <Empty icon={CalendarRange} title="Nothing coming up" text="Add something with a day above, like “pay rent every month on the 1st”." />}
      <Sheet open={!!shown} onClose={() => setShown(null)} title={shown ? fmtDay(shown.date) : ''}>
        {shown && (
          <ul>
            <EventLine e={shown} />
          </ul>
        )}
      </Sheet>
      <TaskSheet task={edit} onClose={() => setEdit(null)} />
    </Card>
  );
}

