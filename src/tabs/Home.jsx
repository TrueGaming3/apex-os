import React, { useEffect, useMemo, useState } from 'react';
import { Settings, Pill, Wrench, CalendarHeart, Users, Flame, ChevronRight, Check, CircleCheck, Inbox, Play, Trophy, LayoutList, CalendarSearch, Search } from 'lucide-react';
import { useStore, ensureDay, getDay } from '../state/store.jsx';
import { useUI } from '../state/ui.jsx';
import { Card, IconBtn, Ring, toast, cx } from '../components/ui.jsx';
import { QuickAdd } from '../components/QuickAdd.jsx';
import { SiriPastePill } from '../components/TellApex.jsx';
import { openSearch } from '../components/Search.jsx';
import { WeatherLine } from '../components/Weather.jsx';
import { TipsCard } from '../components/Autopilot.jsx';
import { CalendarCard } from '../components/Calendar.jsx';
import { GameCard } from '../components/Game.jsx';
import { EaseBanner, EaseButton } from '../components/Ease.jsx';
import { MealsCard } from '../components/Meals.jsx';
import { ArrangeHomeSheet, homeHidden, homeOrder } from './HomeLayout.jsx';
import { gameOn } from '../lib/game.js';
import { daySummary } from '../lib/autopilot.js';
import { TaskRow, TaskSheet, sortTasks } from './today/PlanCard.jsx';
import { ReplanButton } from './today/Replan.jsx';
import { toggleTask } from '../lib/tasks.js';
import { todayNeeds, toggleDose } from '../lib/life.js';
import { markUpkeep } from './life/Upkeep.jsx';
import { talkedTo } from './life/People.jsx';
import { buildCSV, dayTotals, habitsDone, levelInfo, readiness, readyToSave, streak, targets, tasksOn, totalXP } from '../state/derive.js';
import { greeting, fmt, fmtDay, shareOrDownload, todayKey } from '../lib/util.js';

// The gear slides away when you scroll down and returns when you scroll up.
function useHideOnScroll() {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    const on = () => {
      const y = Math.max(0, window.scrollY);
      if (y < 24) setHidden(false);
      else if (y > last + 6) setHidden(true);
      else if (y < last - 6) setHidden(false);
      else return;
      last = y;
    };
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  return hidden;
}

// Icon, color and screen for each kind of reminder.
const NEED = {
  dose: [Pill, '#64D2FF', 'meds'],
  refill: [Pill, '#FF9F0A', 'meds'],
  upkeep: [Wrench, '#FF9F0A', 'upkeep'],
  date: [CalendarHeart, '#FF453A', 'people'],
  reach: [Users, '#BF5AF2', 'people'],
};

export default function Home() {
  const { state, updateMasterState } = useStore();
  const { go } = useUI();
  const m = state.settings.enabledModules;
  const today = todayKey();
  const hidden = useHideOnScroll();
  const [edit, setEdit] = useState(null);
  const [all, setAll] = useState(false);
  const [arranging, setArranging] = useState(false);
  const day = getDay(state, today);
  const tasks = tasksOn(state, today).sort((a, b) => Number(!!b.priority) - Number(!!a.priority) || sortTasks(a, b));
  const open = tasks.filter((t) => !t.done);
  const needs = useMemo(() => todayNeeds(state, today), [state, today]);
  const hd = habitsDone(state, today);
  const t = targets(state, today);
  const eaten = dayTotals(day);
  const ready = useMemo(() => readiness(state, today), [state, today]);
  const st = useMemo(() => streak(state), [state]);
  const lv = useMemo(() => levelInfo(totalXP(state)), [state]);
  const late = state.tasks.filter((x) => !x.done && x.date && x.date < today).length;
  const inbox = m.inboxCapture ? state.inbox.length : 0;
  const summary = useMemo(() => daySummary(state), [state]);
  const listOn = m.tickTickTimeline || m.inboxCapture || m.horizonGoals || m.lumasGentleGuide;
  const game = gameOn(state);

  const rings = [
    m.appleHealthSync && { key: 'ready', label: 'Readiness', value: ready.score / 100, text: ready.score, sub: ready.label, color: ready.score >= 60 ? '#30D158' : ready.score >= 40 ? '#FF9F0A' : '#FF453A', to: ['train', 'body'] },
    m.macrosAndMFP && { key: 'fuel', label: 'Fuel', value: eaten.kcal / t.kcal, text: fmt(Math.abs(t.kcal - eaten.kcal)), sub: eaten.kcal > t.kcal ? 'kcal over' : 'kcal left', color: eaten.kcal > t.kcal ? '#FF453A' : '#0A84FF', to: ['food', 'fuel'] },
    m.habitHeatmaps && { key: 'habits', label: 'Habits', value: hd.total ? hd.done / hd.total : 0, text: `${hd.done}/${hd.total}`, sub: 'done today', color: '#BF5AF2', to: ['mind', 'habits'] },
  ].filter(Boolean);

  const act = (n) => {
    updateMasterState((d) => {
      if (n.kind === 'dose') {
        const x = d.meds.find((y) => y.id === n.dose.m.id);
        if (x) toggleDose(ensureDay(d, today), x, n.dose.id);
      }
      if (n.kind === 'upkeep') markUpkeep(d, n.id);
      if (n.kind === 'reach') talkedTo(d, n.id);
    });
    toast(`Done: ${n.title}`);
  };
  const save = async () => {
    const r = await shareOrDownload(`apex-os-${today}.csv`, buildCSV(state), 'text/csv');
    if (r === 'shared') toast('Saved. Pick iCloud Drive in the share sheet to keep it there.');
    if (r === 'downloaded') toast('CSV downloaded. Move it to iCloud Drive from Files.');
  };

  // Each card by key; the order and what's hidden come from Arrange Home.
  const cards = {
    add: (listOn || state.settings.apiKey) && <QuickAdd plain={m.inboxCapture ? 'inbox' : 'today'} smart />,
    game: game && <GameCard />,
    rings: rings.length > 0 && (
        <Card className="!p-3">
          <div className="grid" style={{ gridTemplateColumns: `repeat(${rings.length}, minmax(0, 1fr))` }}>
            {rings.map((r) => (
              <button key={r.key} type="button" onClick={() => go(...r.to)} aria-label={`${r.label}: ${r.text}, ${r.sub}`} className="flex min-w-0 flex-col items-center gap-1 rounded-2xl py-2 active:scale-[0.97]">
                <Ring value={r.value} size={84} stroke={9} color={r.color}>
                  <span className="font-round text-[21px] font-bold tabular-nums">{r.text}</span>
                </Ring>
                <span className="text-foot font-semibold">{r.label}</span>
                <span className="max-w-full truncate text-cap text-label2">{r.sub}</span>
              </button>
            ))}
          </div>
        </Card>
      ),
    meals: m.macrosAndMFP && <MealsCard />,
    needs: needs.length > 0 && (
        <Card>
          <h2 className="mb-2 px-1 text-headline">Needs you</h2>
          <ul className="space-y-1.5">
            {(all ? needs : needs.slice(0, 4)).map((n) => {
              const [I, color, sub] = NEED[n.kind];
              return (
                <li key={n.kind + n.id} className="flex items-center gap-1 rounded-2xl bg-pill pr-1">
                  <button type="button" onClick={() => go('life', sub, n.kind === 'date' ? (n.birthday ? 'birthdays' : 'dates') : null)} className="flex min-h-[52px] min-w-0 flex-1 items-center gap-3 py-1.5 pl-3.5 text-left">
                    <I size={18} className="shrink-0" style={{ color }} aria-hidden />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-body">{n.title}</span>
                      {n.sub && <span className="block truncate text-cap text-label2">{n.sub}</span>}
                    </span>
                  </button>
                  {['dose', 'upkeep', 'reach'].includes(n.kind) && <IconBtn icon={Check} label={`Done: ${n.title}`} tone="text-vital" onClick={() => act(n)} />}
                </li>
              );
            })}
          </ul>
          {needs.length > 4 && (
            <button type="button" onClick={() => setAll((x) => !x)} className="mt-1 min-h-[44px] w-full text-foot font-semibold text-signal">
              {all ? 'Show less' : `Show ${needs.length - 4} more`}
            </button>
          )}
        </Card>
      ),
    calendar: m.calendarSync && <CalendarCard />,
    tips: <TipsCard />,
    plan: listOn && (
        <Card>
          <button type="button" onClick={() => go('life', 'agenda', 'agenda')} className="mb-2 flex min-h-[44px] w-full items-center px-1 text-left">
            <span className="flex-1 text-headline">Today&rsquo;s plan</span>
            <span className="text-foot text-label2">{tasks.length ? `${tasks.length - open.length} of ${tasks.length} done` : ''}</span>
            <ChevronRight size={18} className="text-label3" aria-hidden />
          </button>
          <WeatherLine className="mb-1.5" />
          <ReplanButton className="mb-1.5" />
          {open.length ? (
            <ul className="space-y-1.5">
              {open.slice(0, 4).map((x) => (
                <TaskRow key={x.id} t={x} onToggle={(id) => updateMasterState((d) => toggleTask(d, id))} onOpen={setEdit} />
              ))}
            </ul>
          ) : (
            <p className="flex min-h-[52px] items-center gap-2 rounded-2xl bg-pill px-3.5 text-foot text-label2">
              {tasks.length > 0 && <CircleCheck size={17} className="shrink-0 text-vital" aria-hidden />}
              {tasks.length ? 'Everything for today is done.' : 'Nothing planned. Try “walk 20 min today” above.'}
            </p>
          )}
          {open.length > 4 && <p className="mt-2 px-1 text-foot text-label2">{open.length - 4} more in Life › Agenda</p>}
          {(late > 0 || inbox > 0) && (
            <button type="button" onClick={() => go('life', 'agenda', late ? 'agenda' : 'inbox')} className="mt-2 flex min-h-[44px] w-full items-center gap-2 px-1 text-left text-foot text-ember">
              <Inbox size={15} aria-hidden />
              {[late && `${late} unfinished from before`, inbox && `${inbox} in your inbox`].filter(Boolean).join(', ')}
            </button>
          )}
        </Card>
      ),
    streak: !game && (
      <div className={cx('grid gap-2', m.existAndGamification && 'grid-cols-2')}>
        <button type="button" onClick={() => go('more', 'insights')} className="liquid-glass flex min-h-[60px] items-center gap-2.5 px-4 text-left active:scale-[0.98]">
          <Flame size={20} className={st.current ? 'text-ember' : 'text-label3'} fill={st.current ? '#FF9F0A' : 'none'} aria-hidden />
          <span>
            <span className="block font-round text-body font-bold tabular-nums">
              {st.current}-day streak
            </span>
            <span className="block text-cap text-label2">{st.todayActive ? 'Today counts' : 'Not yet today'}</span>
          </span>
        </button>
        {m.existAndGamification && (
          <button type="button" onClick={() => go('more', 'insights')} className="liquid-glass flex min-h-[60px] items-center gap-2.5 px-4 text-left active:scale-[0.98]">
            <Trophy size={20} className="text-ember" aria-hidden />
            <span>
              <span className="block font-round text-body font-bold tabular-nums">Level {lv.level}</span>
              <span className="block font-round text-cap tabular-nums text-label2">{lv.need - lv.into} XP to go</span>
            </span>
          </button>
        )}
      </div>
      ),
    mood: m.daylioAndBearable && !day.mood && (
        <button type="button" onClick={() => go('mind', 'journal')} className="flex min-h-[48px] w-full items-center justify-between rounded-full bg-pill px-5 text-sub font-semibold active:scale-[0.98]">
          How are you feeling? <ChevronRight size={18} className="text-label3" aria-hidden />
        </button>
      ),
    save: readyToSave(state, today) && (
        <button type="button" onClick={save} className="flex min-h-[48px] w-full items-center justify-center rounded-full border border-white/15 bg-white/10 text-sub font-semibold active:scale-[0.97]">
          {'💾'} Save Today to iCloud (.csv)
        </button>
      ),
    ease: <EaseButton />,
  };
  const off = homeHidden(state);

  return (
    <div className="space-y-4">
      <div className={cx('pointer-events-none fixed inset-x-0 top-0 z-30 mx-auto flex max-w-[430px] justify-end gap-2 px-4 transition-transform duration-300', hidden && '-translate-y-[140px]')} style={{ paddingTop: 'calc(env(safe-area-inset-top) + 22px)' }}>
        <IconBtn icon={Search} label="Search everything" size={20} className="pointer-events-auto border border-white/10 !bg-[#1b1b22]" onClick={openSearch} tabIndex={hidden ? -1 : 0} />
        <IconBtn icon={Settings} label="Settings and more" size={21} className="pointer-events-auto border border-white/10 !bg-[#1b1b22]" onClick={() => go('more', 'index')} tabIndex={hidden ? -1 : 0} />
      </div>
      <header className="px-1 pr-[104px] pt-2">
        {listOn || m.calendarSync ? (
          <button type="button" onClick={() => go('life', 'agenda', 'back')} aria-label={`${fmtDay(today)}. Look back at past days`} className="-my-2.5 flex min-h-[44px] items-center gap-1.5 text-foot font-semibold text-label2">
            {fmtDay(today)}
            <span className="flex items-center gap-1 rounded-full bg-pill px-2 py-0.5 text-cap text-signal">
              <CalendarSearch size={12} aria-hidden /> Look back
            </span>
          </button>
        ) : (
          <p className="text-foot font-semibold text-label2">{fmtDay(today)}</p>
        )}
        <h1 className="text-[28px] font-bold leading-9">
          {greeting()}
          {state.profile.name ? `, ${state.profile.name}` : ''}
        </h1>
        {summary && <p className="mt-0.5 text-foot text-label2">{summary}</p>}
      </header>

      <SiriPastePill />
      <EaseBanner />
      {m.fitbodWorkouts && state.activeWorkout && (
        <button type="button" onClick={() => go('train', 'workout')} className="flex min-h-[56px] w-full items-center gap-3 rounded-full bg-signal px-5 text-left text-body font-semibold active:scale-[0.98]">
          <Play size={18} fill="currentColor" aria-hidden />
          <span className="flex-1">Back to your workout</span>
          <ChevronRight size={18} aria-hidden />
        </button>
      )}

      {homeOrder(state).map((k) => !off.has(k) && cards[k] && <React.Fragment key={k}>{cards[k]}</React.Fragment>)}

      <button type="button" onClick={() => setArranging(true)} className="flex min-h-[44px] w-full items-center justify-center gap-2 text-foot font-semibold text-label2">
        <LayoutList size={15} aria-hidden /> Arrange Home
      </button>
      <ArrangeHomeSheet open={arranging} onClose={() => setArranging(false)} />
      <TaskSheet task={edit} onClose={() => setEdit(null)} />
    </div>
  );
}
