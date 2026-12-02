// "Tell APEX": one spoken or typed message, sorted by Claude into everything it
// touches (mood, journal, food, water, body stats, workouts, tasks, groceries,
// habits, notes). Nothing is saved until you confirm the list it shows.
import { askClaude } from './claude.js';
import { endFastOnFood } from './autopilot.js';
import { ensureDay } from '../state/store.jsx';
import { FACTORS } from '../state/defaults.js';
import { allExercises, getExercise } from '../data/exercises.js';
import { detectPRs, latestWeight, workoutVolume } from '../state/derive.js';
import { estimateCalories } from './workout.js';
import { makeTask } from './tasks.js';
import { groceryKey, guessAisle } from './kitchen.js';
import { addDays, timeNow, todayKey, uid } from './util.js';
import { makeDrink, fmtDrinks } from './alcohol.js';

const num = { type: 'number' };
const str = { type: 'string' };
const bool = { type: 'boolean' };
const obj = (properties) => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });
const arr = (items) => ({ type: 'array', items });

export const TELL_SCHEMA = obj({
  mood: num,
  energy: num,
  factors: arr(str),
  journal: str,
  food: arr(obj({ name: str, portion: str, kcal: num, p: num, c: num, f: num, daysAgo: num, abv: num, oz: num, count: num })),
  waterOz: num,
  weightLbs: num,
  sleepHours: num,
  steps: num,
  exercises: arr(obj({ exId: str, name: str, sets: arr(obj({ weight: num, reps: num, seconds: num, minutes: num, distance: num })) })),
  tasks: arr(obj({ title: str, date: str, time: str, top3: bool })),
  groceries: arr(str),
  habits: arr(obj({ habitId: str, amount: num })),
  notes: arr(str),
  reply: str,
});

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function systemPrompt(state) {
  const today = todayKey();
  const now = new Date();
  const factors = [...FACTORS, ...(state.customFactors || [])];
  const habits = (state.habits || []).filter((h) => !h.link || h.link === 'water' || h.link === 'focus' || h.link === null);
  const exercises = allExercises(state.customExercises || []).map((e) => `${e.id}=${e.name}${e.mode === 'cardio' ? ' (cardio)' : e.mode === 'time' ? ' (timed)' : ''}`);
  return `You sort what the user says into their private life-tracking app. They talk or type casually, often by voice dictation, so ignore filler words and fix obvious dictation mistakes. Respond only with JSON matching the schema. Never invent things they didn't say.

Today is ${WEEKDAYS[now.getDay()]} ${today}, local time ${timeNow()}.

Fill only what the message covers. Use 0, "" or [] for everything else.
- mood and energy: 1 (very low) to 5 (great), only when they describe how they feel or their energy. "Anxious", "stressed", "down" are usually 2; "rough", "awful" 1; "okay" 3; "good" 4; "amazing" 5. 0 when not mentioned.
- factors: tags for the day. Prefer these exact existing tags: ${factors.join(', ')}. You may add a new short tag in Title Case when a feeling or cause clearly doesn't fit (e.g. "Anxious", "Work Stress").
- journal: when they share feelings, events or reflections, write it as a short first-person journal line in their own words, cleaned up. "" when the message is only logging.
- food: each food or drink with calories (kcal) and protein (p), carbs (c), fat (f) in grams for the amount they ate; estimate a typical portion when they don't say. portion is a short household measure. daysAgo is 0 for today, 1 for yesterday. Don't put plain water here. Alcoholic drinks (beer, wine, spirits, cocktails, seltzers) go here too, one entry per kind of drink: abv is its alcohol percent by volume (typical value if not said), oz is the size of ONE drink in US fluid ounces (a can or bottle 12, a pint 16, a glass of wine 5, a shot 1.5), count is how many they had, and kcal and macros are for ONE drink. For food, abv and oz are 0 and count is 1.
- waterOz: plain water they drank, in ounces (a glass is 8, a bottle 16.9). 0 if none.
- weightLbs, sleepHours (last night), steps: only when stated.
- exercises: strength or cardio they DID (not plans). exId must be one id from this list, the closest match, or "" if nothing fits (then give a clear name): ${exercises.join('; ')}. One entry in sets per set: weight in lb (0 for bodyweight) and reps for lifts; seconds for timed holds; minutes, distance in miles for cardio. "3 sets of 10 at 135" is three sets. Unused set fields are 0.
- tasks: things they need or plan to do. date YYYY-MM-DD (today unless they say otherwise, tomorrow is ${addDays(today, 1)}), time HH:MM 24-hour or "". top3 only if they say it's important or a priority.
- groceries: items to buy, short singular names.
- habits: only these habits, when they say they did them: ${habits.map((h) => `${h.id}=${h.name}${h.kind === 'count' ? ` (count, unit ${h.unit})` : ''}`).join('; ')}. amount is 1 for check habits or the count for count habits. Skip water here (use waterOz).
- notes: ideas or things to remember that aren't tasks.
- reply: one short, warm sentence back to them, no exclamation marks. Nothing is saved until they confirm, so never say it is logged or saved. If they sound anxious or low, be kind and practical, not clinical.`;
}

export async function tellApex({ state, text, signal }) {
  return askClaude({
    apiKey: state.settings.apiKey,
    model: state.settings.model,
    schema: TELL_SCHEMA,
    maxTokens: 4000,
    system: systemPrompt(state),
    content: text,
    signal,
  });
}

const clamp15 = (v) => (v >= 1 ? Math.min(5, Math.round(v)) : null);
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

// Turns Claude's answer into a list of reviewable items, each able to save itself.
export function planItems(state, r, said) {
  const today = todayKey();
  const items = [];
  const add = (kind, title, sub, apply) => items.push({ id: uid(), kind, title, sub, apply });
  const mood = clamp15(r.mood);
  const energy = clamp15(r.energy);
  const factors = [...new Set((r.factors || []).map((f) => f.trim()).filter(Boolean))];

  if (mood || energy || factors.length) {
    const bits = [mood && `Mood ${mood}/5`, energy && `Energy ${energy}/5`].filter(Boolean).join(', ');
    add('mood', bits || 'Today’s tags', factors.join(', '), (d) => {
      const day = ensureDay(d, today);
      if (mood) day.mood = mood;
      if (energy) day.energy = energy;
      for (const f of factors) {
        const known = [...FACTORS, ...d.customFactors].find((x) => x.toLowerCase() === f.toLowerCase());
        if (!known) d.customFactors.push(f);
        const name = known || f;
        if (!day.factors.includes(name)) day.factors.push(name);
      }
    });
  }
  if (r.journal?.trim()) {
    const text = r.journal.trim();
    add('journal', 'Journal entry', text, (d) => {
      const day = ensureDay(d, today);
      d.journal.push({ id: uid(), date: today, at: new Date().toISOString(), text, mood: day.mood || mood || null, factors: day.factors || [], source: 'tell', said });
    });
  }
  for (const f of r.food || []) {
    if (!f.name) continue;
    const key = addDays(today, -Math.max(0, Math.min(6, Math.round(f.daysAgo || 0))));
    if (f.abv > 0 && state.settings.enabledModules?.alcoholTracker !== false) {
      const qty = Math.max(0.5, Math.round((f.count || 1) * 2) / 2);
      const drink = makeDrink({ name: f.name, oz: f.oz, abv: f.abv, kcal: f.kcal, c: f.c, qty, source: 'tell', time: key === today ? timeNow() : '20:00' });
      add('drink', `${qty !== 1 ? `${qty} × ` : ''}${drink.name}`, `${fmtDrinks(drink.alcohol.std * qty)}, ${Math.round(drink.kcal * qty)} kcal${key !== today ? ', yesterday' : ''}`, (d) => {
        if (key === today) endFastOnFood(d);
        ensureDay(d, key).food.push({ ...drink, id: uid() });
      });
      continue;
    }
    const food = { name: f.name, portion: f.portion || '', kcal: Math.round(f.kcal || 0), p: Math.round(f.p || 0), c: Math.round(f.c || 0), f: Math.round(f.f || 0) };
    add('food', f.name, `${food.portion ? `${food.portion}, ` : ''}${food.kcal} kcal, P ${food.p} C ${food.c} F ${food.f}${key !== today ? ', yesterday' : ''}`, (d) => {
      if (key === today) endFastOnFood(d);
      ensureDay(d, key).food.push({ id: uid(), time: key === today ? timeNow() : '12:00', qty: 1, grade: null, source: 'tell', ...food });
    });
  }
  if (r.waterOz > 0) {
    const oz = Math.round(r.waterOz);
    add('water', `${oz} oz water`, 'Added to today', (d) => {
      const day = ensureDay(d, today);
      day.waterOz = (day.waterOz || 0) + oz;
    });
  }
  const stats = [r.weightLbs > 0 && ['weight', Math.round(r.weightLbs * 10) / 10, 'lb'], r.sleepHours > 0 && ['sleep', Math.round(r.sleepHours * 10) / 10, 'hrs sleep'], r.steps > 0 && ['steps', Math.round(r.steps), 'steps']].filter(Boolean);
  for (const [k, v, unit] of stats) {
    add('stat', k === 'weight' ? `Weight ${v} lb` : `${v.toLocaleString()} ${unit}`, 'Saved to today', (d) => {
      ensureDay(d, today)[k] = v;
    });
  }
  const exercises = (r.exercises || []).filter((e) => (e.exId || e.name) && e.sets?.length);
  if (exercises.length) {
    const named = exercises.map((e) => {
      const ex = getExercise(e.exId, state.customExercises);
      return { ...e, ex, label: ex?.name || e.name };
    });
    const totalSets = named.reduce((a, e) => a + e.sets.length, 0);
    add('workout', 'Workout', named.map((e) => `${e.label}: ${describeSets(e)}`).join(' · ') || plural(totalSets, 'set'), (d) => logWorkout(d, named));
  }
  for (const t of r.tasks || []) {
    if (!t.title) continue;
    const date = /^\d{4}-\d{2}-\d{2}$/.test(t.date) ? t.date : today;
    const time = /^\d{2}:\d{2}$/.test(t.time) ? t.time : null;
    add('task', t.title, [date === today ? 'Today' : date === addDays(today, 1) ? 'Tomorrow' : date, time, t.top3 && 'Top 3'].filter(Boolean).join(', '), (d) => {
      const top3 = d.tasks.filter((x) => x.date === date && x.priority && !x.done).length;
      d.tasks.push(makeTask({ title: t.title, date, time, priority: !!t.top3 && top3 < 3 }));
    });
  }
  const groceries = (r.groceries || []).map((g) => g.trim()).filter(Boolean);
  if (groceries.length) {
    add('grocery', 'Groceries', groceries.join(', '), (d) => {
      for (const name of groceries) if (!d.grocery.some((g) => !g.checked && groceryKey(g.name) === groceryKey(name))) d.grocery.push({ id: uid(), name, key: groceryKey(name), amounts: [], aisle: guessAisle(name), checked: false, source: 'manual' });
    });
  }
  for (const h of r.habits || []) {
    const habit = state.habits.find((x) => x.id === h.habitId);
    if (!habit || habit.link === 'water') continue;
    add('habit', habit.name, habit.kind === 'count' ? `+${Math.round(h.amount || habit.step || 1)} ${habit.unit}` : 'Checked off', (d) => {
      const day = ensureDay(d, today);
      if (habit.kind === 'count') day.habits[habit.id] = (Number(day.habits[habit.id]) || 0) + Math.round(h.amount || habit.step || 1);
      else day.habits[habit.id] = true;
    });
  }
  for (const n of r.notes || []) {
    if (!n.trim()) continue;
    add('note', 'Note', n.trim(), (d) => {
      d.notes.unshift({ id: uid(), title: '', text: n.trim(), pinned: false, at: new Date().toISOString() });
    });
  }
  return items;
}

function describeSets(e) {
  const s = e.sets;
  const mode = e.ex?.mode || (s.some((x) => x.minutes > 0) ? 'cardio' : 'weight');
  if (mode === 'cardio') return s.map((x) => [x.minutes > 0 && `${x.minutes} min`, x.distance > 0 && `${x.distance} mi`].filter(Boolean).join(', ') || 'done').join(' + ');
  if (mode === 'time') return s.map((x) => `${x.seconds}s`).join(', ');
  const same = s.every((x) => x.weight === s[0].weight && x.reps === s[0].reps);
  const one = (x) => `${x.weight > 0 ? `${x.weight} lb × ` : ''}${x.reps} reps`;
  return same ? `${s.length} × ${one(s[0]).replace(' reps', '')}${s[0].weight > 0 ? '' : ' reps'}` : s.map(one).join(', ');
}

function logWorkout(d, named) {
  const today = todayKey();
  const now = new Date();
  const w = {
    id: uid(),
    date: today,
    startedAt: null,
    endedAt: now.toISOString(),
    gymId: d.activeGymId,
    splitDay: 'custom',
    goal: d.settings.trainingGoal,
    title: 'Logged with Tell APEX',
    exercises: [],
    notes: '',
    source: 'tell',
  };
  for (const e of named) {
    let exId = e.ex?.id;
    if (!exId) {
      const cardio = e.sets.some((x) => x.minutes > 0 || x.distance > 0);
      const existing = d.customExercises.find((c) => c.name.toLowerCase() === e.name.trim().toLowerCase());
      exId = existing?.id || `custom-${uid()}`;
      if (!existing) d.customExercises.push({ id: exId, name: e.name.trim(), primary: [], secondary: [], mode: cardio ? 'cardio' : e.sets.some((x) => x.weight > 0) ? 'weight' : 'reps', compound: false, equip: [], load: e.sets.some((x) => x.weight > 0) ? 'stack' : 'bw' });
    }
    const ex = getExercise(exId, d.customExercises);
    const sets = [];
    for (const x of e.sets) {
      const set = { id: uid(), type: 'working', done: true, prs: [] };
      if (ex.mode === 'cardio') Object.assign(set, { minutes: x.minutes || null, distance: x.distance || null, kcal: null });
      else if (ex.mode === 'time') set.seconds = x.seconds || null;
      else Object.assign(set, { weight: x.weight || (ex.load === 'bw' ? 0 : null), reps: x.reps ? Math.round(x.reps) : null });
      if (ex.mode !== 'cardio') set.prs = detectPRs(d, exId, set, w.id) || [];
      sets.push(set);
    }
    w.exercises.push({ uid: uid(), exId, rest: 90, note: '', group: null, sets });
  }
  const cardioMin = w.exercises.reduce((a, it) => a + it.sets.reduce((b, s) => b + (Number(s.minutes) || 0), 0), 0);
  const setCount = w.exercises.reduce((a, it) => a + it.sets.length, 0);
  const mins = Math.max(5, Math.round(cardioMin + setCount * 2.5));
  w.startedAt = new Date(now.getTime() - mins * 60000).toISOString();
  w.durationMin = mins;
  w.volume = workoutVolume(w);
  w.kcal = estimateCalories(w, latestWeight(d));
  w.prCount = w.exercises.reduce((a, it) => a + it.sets.reduce((b, s) => b + (s.prs?.length || 0), 0), 0);
  d.workouts.push(w);
}
