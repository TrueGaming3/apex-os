// Pieces shared by Life › Agenda (Agenda.jsx) and the Today card (today/PlanCard.jsx).
import React, { useMemo } from 'react';
import { CalendarDays, Cake, CalendarHeart, RotateCw, MapPin } from 'lucide-react';
import { useStore } from '../../state/store.jsx';
import { useUI } from '../../state/ui.jsx';
import { calendarEvents, SOURCES } from '../../lib/calendar.js';
import { upcomingDates } from '../../lib/life.js';
import { addDays, fmtDay, fmtTime, todayKey } from '../../lib/util.js';

export const AGENDA_DAYS = 14;

// Calendar events and People dates for the agenda, worked out once per state.
export function useAgendaExtras(days = AGENDA_DAYS) {
  const { state } = useStore();
  const today = todayKey();
  return useMemo(() => {
    const m = state.settings.enabledModules;
    const events = m.calendarSync ? calendarEvents(state, today, addDays(today, days)) : [];
    const dates = m.peopleDates ? upcomingDates(state, days, today) : [];
    return { events, dates };
  }, [state, today, days]);
}

export function EventLine({ e }) {
  return (
    <li className="flex min-h-[52px] items-center gap-3 rounded-2xl border border-signal/20 bg-signal/[0.08] px-3.5 py-2">
      <span className="w-[62px] shrink-0 font-round text-cap font-semibold tabular-nums text-signal">{e.time ? fmtTime(e.time) : 'All day'}</span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-body">{e.title}</span>
        <span className="block truncate text-cap text-label2">
          {[e.endTime && !e.endDate && `until ${fmtTime(e.endTime)}`, e.endDate && `until ${fmtDay(e.endDate, { short: true })}`, e.where, `${SOURCES[e.source] || 'Calendar'}${e.cal ? ` · ${e.cal}` : ''}`].filter(Boolean).join(' · ')}
        </span>
      </span>
      {e.where && <MapPin size={14} className="shrink-0 text-label3" aria-hidden />}
    </li>
  );
}

export function DateLine({ x }) {
  const { go } = useUI();
  const I = x.kind === 'birthday' ? Cake : x.kind === 'renewal' ? RotateCw : CalendarHeart;
  return (
    <li>
      <button type="button" onClick={() => go('life', 'people', x.kind === 'birthday' ? 'birthdays' : 'dates')} className="flex min-h-[52px] w-full items-center gap-3 rounded-2xl border border-flare/20 bg-flare/[0.08] px-3.5 py-2 text-left">
        <I size={18} className="shrink-0 text-flare" aria-hidden />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-body">{x.title}</span>
          {x.sub && <span className="block truncate text-cap text-label2">{x.sub}</span>}
        </span>
      </button>
    </li>
  );
}

// Shown at the top of Today when Calendar is on but nothing is connected yet.
export function ConnectCalendarRow() {
  const { go } = useUI();
  return (
    <button type="button" onClick={() => go('more', 'calendar')} className="mb-3 flex min-h-[44px] w-full items-center gap-2 rounded-2xl bg-signal/10 px-3 text-left text-foot text-signal active:scale-[0.98]">
      <CalendarDays size={16} aria-hidden /> Connect Google or iPhone Calendar to see your events here
    </button>
  );
}
