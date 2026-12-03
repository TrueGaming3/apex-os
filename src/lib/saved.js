// Saved workouts (state.templates) and favorite meals (state.favRecipes).
//
// A saved workout is { id, name, exercises: [{ exId, sets, minutes? }], fav, createdAt }.
// Only the exercise list and set counts are stored: starting one asks buildItem
// for today's weights and reps, so a saved workout keeps progressing.
// Older templates have no fav/createdAt and work as they are.
//
// Favorite meals are recipe ids (your imports, starter recipes or library
// recipes) in state.favRecipes. Foods you log often stay in state.favorites.
import { getExercise, isAvailable } from '../data/exercises.js';
import { activeGym, buildItem, startWorkoutFromPlan } from './workout.js';
import { findRecipe, saveLibraryRecipe } from './recipes.js';
import { uid } from './util.js';

// ---------- saved workouts ----------

// Turns workout items ({ exId, sets: [...] }) into the saved shape. Warm-ups
// aren't counted; buildItem adds them again when the workout starts.
export function templateFrom(name, items, extra = {}) {
  const exercises = [];
  for (const it of items || []) {
    if (!it?.exId) continue;
    const work = (it.sets || []).filter((s) => s.type !== 'warmup');
    const ex = { exId: it.exId, sets: Math.max(1, Math.min(10, work.length || 3)) };
    const mins = work.reduce((a, s) => a + (Number(s.minutes) || 0), 0);
    if (mins) ex.minutes = Math.round(mins);
    exercises.push(ex);
  }
  return { id: uid(), name: (name || '').trim() || 'My workout', exercises, fav: false, createdAt: new Date().toISOString(), ...extra };
}

// Workouts that came from a saved workout: started from it (templateId), or,
// for workouts finished before templateId existed, the same title.
const statsCache = new WeakMap();
export function templateStats(state) {
  const ws = state.workouts || [];
  const key = ws;
  const hit = statsCache.get(key);
  if (hit && hit.templates === state.templates) return hit.out;
  const out = {};
  const byName = {};
  for (const t of state.templates || []) {
    out[t.id] = { count: 0, last: null, lastVolume: 0 };
    const n = (t.name || '').trim().toLowerCase();
    if (n && !(n in byName)) byName[n] = t.id;
  }
  for (const w of ws) {
    if (!w.endedAt) continue;
    const id = w.templateId && out[w.templateId] ? w.templateId : !w.templateId ? byName[(w.title || '').trim().toLowerCase()] : null;
    if (!id) continue;
    const s = out[id];
    s.count++;
    if (!s.last || w.date > s.last) {
      s.last = w.date;
      s.lastVolume = w.volume || 0;
    }
  }
  statsCache.set(key, { templates: state.templates, out });
  return out;
}

// Favorites first, then the ones you used most recently, then newest.
export function sortedTemplates(state) {
  const st = templateStats(state);
  return [...(state.templates || [])].sort((a, b) => !!b.fav - !!a.fav || (st[b.id]?.last || '').localeCompare(st[a.id]?.last || '') || (b.createdAt || '').localeCompare(a.createdAt || ''));
}

// Exercises in a saved workout that the current gym can't do.
export function missingAtGym(state, t) {
  const gym = activeGym(state);
  return (t.exercises || []).map((x) => getExercise(x.exId, state.customExercises)).filter((ex) => ex && !isAvailable(ex, gym));
}

// Builds the active workout for a saved workout, or null if none of its
// exercises exist any more (a deleted custom exercise).
export function workoutFromTemplate(state, t) {
  const gym = activeGym(state);
  const list = (t.exercises || []).map((x) => ({ x, ex: getExercise(x.exId, state.customExercises) })).filter((p) => p.ex);
  if (!list.length) return null;
  let big = 0;
  const items = list.map(({ x, ex }) => {
    const warm = state.settings.warmups && ex.compound && ex.mode === 'weight' && big++ < 2;
    const it = buildItem(state, ex, { goal: state.settings.trainingGoal, gym, sets: x.sets, warmup: warm });
    if (ex.mode === 'cardio' && x.minutes) it.sets = it.sets.map((s) => ({ ...s, minutes: x.minutes }));
    return it;
  });
  const w = startWorkoutFromPlan(state, { title: t.name, items, gymId: state.activeGymId, splitDay: 'custom', goal: state.settings.trainingGoal });
  w.templateId = t.id;
  return w;
}

// ---------- favorite meals ----------

export const isFavRecipe = (s, id) => (s.favRecipes || []).includes(id);

// Favoriting a library recipe also saves it to My recipes, so it shows in
// the Kitchen list and works offline the same way.
export function setFavRecipe(d, r, on) {
  const list = (d.favRecipes || []).filter((x) => x !== r.id);
  d.favRecipes = on ? [r.id, ...list] : list;
  if (on && r.library) saveLibraryRecipe(d, r.id);
}

// Favorite recipes that still exist (a deleted import drops out). Library
// recipes appear once the library has loaded.
export const favRecipes = (s) => (s.favRecipes || []).map((id) => findRecipe(s, id)).filter((r) => r && r.prep !== 'out' && !(s.hiddenMeals || []).includes(r.id));
