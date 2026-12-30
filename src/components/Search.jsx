// The search box for everything (lib/search.js does the looking). Opened from
// the magnifying glass on Home; mounted once in App.
import React, { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { AppWindow, BookOpen, CalendarDays, CalendarHeart, ChefHat, ChevronRight, Clock3, Dumbbell, Inbox, ListChecks, ListTodo, Mountain, NotebookPen, Package, Pill, Repeat, Search, ShieldCheck, ShoppingBasket, Smile, Star, Timer, Users, Utensils, Wrench, X } from 'lucide-react';
import { useStore } from '../state/store.jsx';
import { useUI } from '../state/ui.jsx';
import { Empty, Sheet, TextInput } from './ui.jsx';
import { TaskSheet } from '../tabs/today/PlanCard.jsx';
import { WorkoutDetail } from '../tabs/train/TrainTab.jsx';
import { ExerciseSheet } from '../tabs/train/Library.jsx';
import { openSaveWorkout } from '../tabs/train/SavedWorkouts.jsx';
import { PAGES } from '../tabs/More.jsx';
import { getExercise } from '../data/exercises.js';
import { searchAll } from '../lib/search.js';
import { useLibrary } from '../lib/recipes.js';
import { requestOpen } from '../lib/openItem.js';

const EVENT = 'apex-search';
export const openSearch = () => window.dispatchEvent(new CustomEvent(EVENT));

const ICONS = {
  tasks: [ListTodo, '#0A84FF'], inbox: [Inbox, '#FF9F0A'], notes: [NotebookPen, '#FFD60A'], lists: [ListChecks, '#30D158'], goals: [Mountain, '#0A84FF'],
  people: [Users, '#BF5AF2'], dates: [CalendarHeart, '#FF453A'], events: [CalendarDays, '#0A84FF'], meds: [Pill, '#64D2FF'], upkeep: [Wrench, '#FF9F0A'], books: [BookOpen, '#FF9F0A'],
  habits: [Repeat, '#BF5AF2'], quit: [ShieldCheck, '#30D158'], routines: [Timer, '#BF5AF2'], workouts: [Dumbbell, '#4DA8FF'], saved: [Star, '#FFD60A'], exercises: [Dumbbell, '#8E95A3'],
  recipes: [ChefHat, '#30D158'], library: [ChefHat, '#8E95A3'], foods: [Utensils, '#30D158'], shopping: [ShoppingBasket, '#30D158'], pantry: [Package, '#30D158'], journal: [Smile, '#D08BFF'], screens: [AppWindow, '#8E95A3'],
};
const RECENT = 'apex_searches';
const readRecent = () => {
  try {
    return JSON.parse(localStorage.getItem(RECENT) || '[]').slice(0, 6);
  } catch {
    return [];
  }
};
const TRY = ['chicken', 'bench', 'birthday', 'stretch', 'protein'];

export function SearchHost() {
  const { state } = useStore();
  const { go } = useUI();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [more, setMore] = useState({});
  const [recent, setRecent] = useState(readRecent);
  const [task, setTask] = useState(null);
  const [workout, setWorkout] = useState(null);
  const [ex, setEx] = useState(null);
  const box = useRef(null);
  const library = useLibrary();
  const slow = useDeferredValue(q);

  useEffect(() => {
    const on = () => {
      setQ('');
      setMore({});
      setOpen(true);
    };
    window.addEventListener(EVENT, on);
    return () => window.removeEventListener(EVENT, on);
  }, []);
  useEffect(() => {
    if (open) box.current?.focus();
  }, [open]);

  const groups = useMemo(() => (open ? searchAll(state, slow, { library: library || [], pages: PAGES }) : []), [open, state, slow, library]);

  const remember = () => {
    const w = q.trim();
    if (w.length < 2) return;
    const next = [w, ...readRecent().filter((x) => x.toLowerCase() !== w.toLowerCase())].slice(0, 6);
    setRecent(next);
    try {
      localStorage.setItem(RECENT, JSON.stringify(next));
    } catch {
      /* not worth a message */
    }
  };
  const pick = (o) => {
    remember();
    box.current?.blur();
    // These open on top, so closing them brings you back to your results.
    if (o.task) return setTask(state.tasks.find((t) => t.id === o.task) || null);
    if (o.workout) return setWorkout(state.workouts.find((w) => w.id === o.workout) || null);
    if (o.exercise) return setEx(getExercise(o.exercise, state.customExercises));
    if (o.saved) return openSaveWorkout(state.templates.find((t) => t.id === o.saved));
    if (o.recipe) return window.dispatchEvent(new CustomEvent('apex-open-recipe', { detail: { id: o.recipe } }));
    setOpen(false);
    if (o.day) {
      go('life', 'agenda', 'back');
      return requestOpen('day', o.day);
    }
    go(...o.go);
    if (o.item) requestOpen(...o.item);
    return undefined;
  };

  return (
    <>
      <Sheet open={open} onClose={() => setOpen(false)} title="Search">
        <div className="min-h-[62vh] pt-1">
          <div className="relative">
            <Search size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-label2" aria-hidden />
            <TextInput ref={box} type="search" enterKeyHint="search" autoCorrect="off" autoCapitalize="none" value={q} onChange={(e) => (setQ(e.target.value), setMore({}))} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} placeholder="Notes, recipes, tasks, workouts" aria-label="Search everything" className="pl-11 pr-11 [&::-webkit-search-cancel-button]:hidden" />
            {q && (
              <button type="button" onClick={() => (setQ(''), box.current?.focus())} aria-label="Clear" className="absolute right-0 top-0 grid h-full w-11 place-items-center text-label2">
                <X size={17} aria-hidden />
              </button>
            )}
          </div>

          {q.trim().length < 2 ? (
            <div className="mt-5">
              <p className="mb-2 px-1 text-foot font-semibold text-label2">{recent.length ? 'Recent' : 'Try'}</p>
              <ul className="space-y-1.5">
                {(recent.length ? recent : TRY).map((w) => (
                  <li key={w}>
                    <button type="button" onClick={() => setQ(w)} className="flex min-h-[48px] w-full items-center gap-3 rounded-2xl bg-pill px-3.5 text-left text-body active:scale-[0.98]">
                      {recent.length ? <Clock3 size={17} className="text-label2" aria-hidden /> : <Search size={17} className="text-label2" aria-hidden />}
                      {w}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : groups.length ? (
            <div className="mt-4 space-y-5" aria-live="polite">
              {groups.map((g) => {
                const [I, color] = ICONS[g.key] || [Search, '#8E95A3'];
                const n = more[g.key] ? 40 : 4;
                return (
                  <section key={g.key}>
                    <h3 className="mb-1.5 px-1 text-foot font-semibold text-label2">{g.label}</h3>
                    <ul className="space-y-1.5">
                      {g.items.slice(0, n).map((r) => (
                        <li key={r.id}>
                          <button type="button" onClick={() => pick(r.open)} className="flex min-h-[54px] w-full items-center gap-3 rounded-2xl bg-pill px-3.5 py-2 text-left active:scale-[0.98]">
                            <I size={18} className="shrink-0" style={{ color }} aria-hidden />
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-body">{r.title}</span>
                              {r.sub && <span className="block truncate text-cap text-label2">{r.sub}</span>}
                            </span>
                            <ChevronRight size={17} className="shrink-0 text-label3" aria-hidden />
                          </button>
                        </li>
                      ))}
                    </ul>
                    {g.items.length > 4 && !more[g.key] && (
                      <button type="button" onClick={() => setMore((x) => ({ ...x, [g.key]: true }))} className="min-h-[44px] w-full text-foot font-semibold text-signal">
                        Show {g.items.length > 40 ? 'more' : `all ${g.items.length}`}
                      </button>
                    )}
                    {more[g.key] && g.items.length > 40 && <p className="mt-2 text-center text-cap text-label2">Showing the best 40. Add a word to narrow it down.</p>}
                  </section>
                );
              })}
            </div>
          ) : (
            slow === q && <Empty icon={Search} title="Nothing found" text={`Nothing saved or logged matches “${q.trim()}”. Try fewer letters.`} />
          )}
        </div>
      </Sheet>
      <TaskSheet task={task} onClose={() => setTask(null)} />
      <WorkoutDetail workout={workout} onClose={() => setWorkout(null)} />
      <ExerciseSheet ex={ex} onClose={() => setEx(null)} />
    </>
  );
}
