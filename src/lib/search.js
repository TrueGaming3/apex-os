// Search everything: one box over what you've saved and logged, plus the
// app's own screens, exercises and recipes. Runs on the phone, so it works
// offline and nothing you type leaves it.
import { EXERCISES, getExercise } from '../data/exercises.js';
import { activeHabits, finishedWorkouts } from '../state/derive.js';
import { calendarEvents } from './calendar.js';
import { visibleCategories } from './nav.js';
import { SCREEN_WORDS } from './searchWords.js';
import { myRecipes } from './recipes.js';
import { addDays, dateKey, fmtDay, todayKey } from './util.js';

const norm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f’']/g, '');

// 0 = no match. Every word has to appear in the title or the text; words that
// start the title count most.
function score(words, title, text = '') {
  const t = norm(title);
  const x = norm(text);
  let n = 0;
  for (const w of words) {
    if (t.startsWith(w)) n += 6;
    else if (t.includes(` ${w}`)) n += 4;
    else if (t.includes(w)) n += 3;
    else if (x.includes(w)) n += 1;
    else return 0;
  }
  if (t === words.join(' ')) n += 5;
  return n;
}

const short = (k) => fmtDay(k, { short: true });
const line = (text, words) => {
  // The part of a longer text around the first match.
  const flat = String(text || '').replace(/\s+/g, ' ').trim();
  const at = Math.max(0, norm(flat).indexOf(words[0]));
  const from = at > 30 ? flat.lastIndexOf(' ', at - 15) + 1 : 0;
  return (from ? '…' : '') + flat.slice(from, from + 90);
};

export function searchAll(state, q, { library = [], pages = [] } = {}) {
  const words = norm(q).split(/\s+/).filter(Boolean);
  if (!words.length || words.join('').length < 2) return [];
  const m = state.settings.enabledModules || {};
  const today = todayKey();
  const groups = [];
  const add = (key, label, on, rows) => {
    if (!on) return;
    const items = rows.filter((r) => r.score > 0).sort((a, b) => b.score - a.score || (b.when || '').localeCompare(a.when || ''));
    if (items.length) groups.push({ key, label, items, top: items[0].score });
  };
  const row = (id, title, sub, text, open, when = '') => ({ id, title, sub, score: score(words, title, text), open, when });

  // --- things you wrote or planned ---
  const planOn = m.tickTickTimeline || m.inboxCapture || m.horizonGoals || m.lumasGentleGuide;
  add('tasks', 'Tasks', planOn, state.tasks.map((t) => {
    const r = row(t.id, t.title, t.done ? `Done ${t.date ? short(t.date) : ''}`.trim() : t.date ? `${t.date < today ? 'Late, from ' : ''}${short(t.date)}` : 'No date', (t.steps || []).map((s) => s.text).join(' '), { task: t.id }, t.date || '');
    return t.done ? { ...r, score: r.score && r.score * 0.6 } : r;
  }));
  add('inbox', 'Inbox', m.inboxCapture, state.inbox.map((x) => row(x.id, x.text, 'Inbox', '', { go: ['life', 'agenda', 'inbox'] }, x.at)));
  add('notes', 'Notes', m.listsNotes, state.notes.map((x) => row(x.id, x.title || (x.text || '').split('\n')[0] || 'Note', line(x.title ? x.text : (x.text || '').split('\n').slice(1).join(' '), words), x.text, { go: ['life', 'lists', 'notes'], item: ['note', x.id] }, x.at)));
  add('lists', 'Checklists', m.listsNotes, state.lists.map((l) => {
    const hit = l.items.find((i) => words.some((w) => norm(i.text).includes(w)));
    return row(l.id, l.name, hit ? `Has “${hit.text}”` : `${l.items.length} items`, l.items.map((i) => i.text).join(' '), { go: ['life', 'lists', 'lists'], item: ['list', l.id] });
  }));
  add('goals', 'Goals', m.horizonGoals, state.goals.filter((g) => !g.archived).map((g) => row(g.id, g.title, `This ${g.horizon}`, (g.milestones || []).map((x) => x.text).join(' '), { go: ['life', 'goals', 'goals'], item: ['goal', g.id] })));
  add('people', 'People', m.peopleDates, state.people.map((p) => row(p.id, p.name, p.notes || 'Person', `${p.notes || ''} ${p.gifts || ''}`, { go: ['life', 'people', 'people'], item: ['person', p.id] })));
  add('dates', 'Dates', m.peopleDates, state.dates.map((d) => row(d.id, d.title, short(d.date), d.notes, { go: ['life', 'people', 'dates'], item: ['date', d.id] }, d.date)));
  add('events', 'Calendar', m.calendarSync, calendarEvents(state, today, addDays(today, 60)).map((e) => row(e.key || `${e.id}:${e.date}`, e.title, `${short(e.date)}${e.where ? `, ${e.where}` : ''}`, e.where, { go: ['life', 'agenda', 'agenda'], item: ['event', e.key] }, e.date)));
  add('meds', 'Meds', m.medsTracker, state.meds.filter((x) => !x.archived).map((x) => row(x.id, x.name, x.dose || 'Medicine or supplement', x.notes, { go: ['life', 'meds'], item: ['med', x.id] })));
  add('upkeep', 'Upkeep', m.homeUpkeep, state.upkeep.map((x) => row(x.id, x.title, `Every ${x.every} ${x.unit}`, x.notes, { go: ['life', 'upkeep'], item: ['upkeep', x.id] })));
  add('books', 'Books', m.readingLog, state.books.map((b) => row(b.id, b.title, b.author || 'Book', `${b.author || ''} ${(b.quotes || []).map((x) => x.text || x).join(' ')}`, { go: ['life', 'lists', 'books'], item: ['book', b.id] })));

  // --- habits and routines ---
  add('habits', 'Habits', m.habitHeatmaps, activeHabits(state).map((h) => row(h.id, h.name, 'Habit', '', { go: ['mind', 'habits', 'build'], item: ['habit', h.id] })));
  add('quit', 'Quitting', m.badHabitReset, state.badHabits.map((h) => row(h.id, h.name, h.replacement || 'Quit tracker', h.replacement, { go: ['mind', 'habits', 'quit'], item: ['quit', h.id] })));
  add('routines', 'Routines', m.routineryAndTimers, state.routines.map((r) => row(r.id, r.name, `${r.steps.length} steps`, r.steps.map((s) => s.text).join(' '), { go: ['mind', 'focus'], item: ['routine', r.id] })));

  // --- training ---
  add('workouts', 'Workouts you did', m.fitbodWorkouts || m.runCoach, finishedWorkouts(state).map((w) => {
    const names = (w.exercises || []).map((i) => getExercise(i.exId, state.customExercises)?.name).filter(Boolean);
    const hit = names.find((n) => words.every((x) => norm(n).includes(x)));
    return row(w.id, w.title, `${short(w.date)}${hit ? `, with ${hit}` : names.length ? `, ${names.length} exercise${names.length === 1 ? '' : 's'}` : ''}`, `${names.join(' ')} ${w.note || w.notes || ''}`, { workout: w.id }, w.date);
  }));
  add('saved', 'Saved workouts', m.fitbodWorkouts, (state.templates || []).map((t) => row(t.id, t.name, `${t.exercises.length} exercises`, t.exercises.map((x) => getExercise(x.exId, state.customExercises)?.name).join(' '), { saved: t.id })));
  add('exercises', 'Exercises', m.fitbodWorkouts, [...(state.customExercises || []), ...EXERCISES].map((e) => row(e.id, e.name, (e.primary || []).join(', '), (e.primary || []).join(' '), { exercise: e.id })));

  // --- food ---
  const mine = m.macrosAndMFP ? myRecipes(state) : [];
  const have = new Set(mine.map((r) => r.id));
  const rec = (r) => row(r.id, r.name, `${Math.round(r.kcal)} kcal, ${Math.round(r.p)} g protein`, `${(r.ingredients || []).map((i) => i.item).join(' ')} ${(r.tags || []).join(' ')}`, { recipe: r.id });
  add('recipes', 'Your recipes', true, mine.map(rec));
  add('library', 'Recipe library', m.macrosAndMFP, library.filter((r) => !have.has(r.id) && r.prep !== 'out').map(rec));
  if (m.macrosAndMFP) {
    // Each food you've logged, once, with the last day you had it.
    const eaten = new Map();
    for (const k of Object.keys(state.days)) {
      for (const f of state.days[k].food || []) {
        const key = norm(f.name);
        if (!words.every((w) => key.includes(w))) continue;
        const e = eaten.get(key) || { name: f.name, n: 0, last: k };
        e.n++;
        if (k > e.last) e.last = k;
        eaten.set(key, e);
      }
    }
    add('foods', 'Food you logged', true, [...eaten.values()].map((e) => row(e.name, e.name, `${e.n === 1 ? 'Once' : `${e.n} times`}, last on ${short(e.last)}`, '', { day: e.last }, e.last)));
  }
  add('shopping', 'Groceries', m.macrosAndMFP, state.grocery.map((g) => row(g.id, g.name || g.item || g.text, g.done || g.checked ? 'Bought' : 'On your list', '', { go: ['food', 'groceries'] })));
  add('pantry', 'Pantry', m.macrosAndMFP, state.pantry.map((g) => row(g.id, g.name || g.item, 'In your pantry', '', { go: ['food', 'pantry'] })));

  // --- your words ---
  if (m.daylioAndBearable) {
    const out = [];
    for (const j of state.journal) out.push(row(j.id, short(j.date || dateKey(new Date(j.at))), line(j.text, words), j.text, { day: j.date || dateKey(new Date(j.at)) }, j.date));
    for (const [k, d] of Object.entries(state.days)) {
      if (d.note) out.push(row(`n-${k}`, short(k), line(d.note, words), d.note, { day: k }, k));
      for (const [p, t] of Object.entries(d.prompts || {})) if (typeof t === 'string' && t) out.push(row(`p-${k}-${p}`, short(k), line(t, words), t, { day: k }, k));
    }
    add('journal', 'Journal', true, out);
  }

  // --- the app itself ---
  const screens = [];
  for (const c of visibleCategories(m)) for (const s of c.subs) screens.push(row(`${c.key}.${s.key}`, s.title, `${c.label} › ${s.label}`, `${c.label} ${s.label} ${SCREEN_WORDS[`${c.key}.${s.key}`] || ''}`, { go: [c.key, s.key] }));
  for (const [key, title, sub] of pages) screens.push(row(`more.${key}`, title, `Settings › ${title}`, `${sub} ${SCREEN_WORDS[`more.${key}`] || ''}`, { go: ['more', key] }));
  add('screens', 'In the app', true, screens);

  // Best group first, so the likeliest answer is at the top.
  return groups.sort((a, b) => b.top - a.top);
}
