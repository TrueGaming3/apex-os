// "What should I eat now?" and prepped meals. A prepped meal is a pantry item
// with leftover: true (saved after cooking); its qty is the servings left.
import { ensureDay, getDay } from '../state/store.jsx';
import { dayTotals, targets } from '../state/derive.js';
import { addFoodItems } from '../components/food.jsx';
import { basicsOf, recipeCoverage, usablePantry } from './pantry.js';
import { findRecipe, myRecipes } from './recipes.js';
import { applySwaps } from './swaps.js';
import { todayKey } from './util.js';

const round = (n) => Math.round(n || 0);

// Calories for one serving: saved with the meal, or from its recipe.
export function mealNutrition(state, x) {
  if (x.nutrition) return x.nutrition;
  const r = findRecipe(state, x.recipeId);
  return r ? { portion: '1 serving', basis: 'serving', kcal: r.kcal, p: r.p, c: r.c, f: r.f } : null;
}

// Meals ready to eat, fridge first, then by eat-by date. Expired ones are left out.
export function preppedMeals(state) {
  return usablePantry(state.pantry || [])
    .filter((x) => x.leftover && (x.qty ?? 1) > 0)
    .map((x) => ({ id: x.id, item: x, name: x.item || x.name, left: x.qty ?? 1, expires: x.expires, frozen: x.location === 'freezer', n: mealNutrition(state, x) }))
    .filter((x) => x.n)
    .sort((a, b) => a.frozen - b.frozen || (a.expires || '9').localeCompare(b.expires || '9') || a.name.localeCompare(b.name));
}

// Logs one serving and takes it out of the pantry. The only place this happens.
export function eatPrepped(d, id, dayKey = todayKey()) {
  const x = (d.pantry || []).find((y) => y.id === id);
  const n = x && mealNutrition(d, x);
  if (!n) return false;
  ensureDay(d, dayKey);
  // The last half serving counts as half, not a full one.
  const part = Math.min(1, x.qty ?? 1);
  if (!(part > 0)) return false;
  addFoodItems(d, [{ name: x.item || x.name, portion: `${part === 1 ? '1 serving' : `${Math.round(part * 100) / 100} of a serving`} (leftovers)`, kcal: round(n.kcal * part), p: round(n.p * part), c: round(n.c * part), f: round(n.f * part), source: 'leftovers', ...(x.recipeId ? { recipeId: x.recipeId } : {}) }], dayKey);
  if ((x.qty ?? 1) <= 1) d.pantry = d.pantry.filter((y) => y.id !== id);
  else x.qty -= 1;
  return true;
}

export function leftToday(state) {
  const today = todayKey();
  const t = targets(state, today);
  const tot = dayTotals(getDay(state, today));
  return { kcal: round(t.kcal - tot.kcal), p: Math.max(0, round(t.protein - tot.p)) };
}

const NOT_MEALS = ['desserts', 'snacks', 'drinks'];
const mealsLeft = (h) => (h < 11 ? 3 : h < 16 ? 2 : 1);

// How far a serving is from what this meal should be. Lower is better. Going
// over the day's calories costs most, then missing protein.
function fit(n, want, left) {
  const over = Math.max(0, n.kcal - Math.max(left.kcal, 0)) / 200;
  const off = Math.abs(n.kcal - want.kcal) / Math.max(want.kcal, 300);
  const short = Math.max(0, want.p - n.p) / Math.max(want.p, 20);
  return over * 2 + off + short * 1.5;
}

// Prepped meals first, then what the pantry can make, then meals that need only
// one or two more things. Each: { kind, id, name, n, missing, meal|recipe }.
export function eatOptions(state, lib = null, now = new Date()) {
  const left = leftToday(state);
  const k = mealsLeft(now.getHours());
  const want = { kcal: Math.max(200, left.kcal / k), p: left.p / k };
  const seen = new Set();
  const once = (x) => !seen.has(x.name) && seen.add(x.name);
  const soonest = (m) => (m.frozen ? 1 : 0);
  const prepped = preppedMeals(state)
    .map((m) => ({ kind: 'prepped', id: m.id, name: m.name, n: m.n, missing: [], meal: m }))
    .sort((a, b) => soonest(a.meal) - soonest(b.meal) || (a.meal.expires || '9').localeCompare(b.meal.expires || '9') || fit(a.n, want, left) - fit(b.n, want, left))
    .filter(once);
  const pantry = usablePantry(state.pantry || []);
  const basics = basicsOf(state);
  // Your own recipes get a head start over the rest of the library.
  const mine = pantry.length ? myRecipes(state) : [];
  const ids = new Set(mine.map((r) => r.id));
  const cook = pantry.length
    ? [...mine, ...(lib || []).filter((r) => !ids.has(r.id))]
        .filter((r) => r.kcal && !(r.cats || []).some((c) => NOT_MEALS.includes(c)))
        .map((x) => applySwaps(x, state.recipeSwaps?.[x.id]))
        .map((r) => ({ r, cov: recipeCoverage(r, pantry, basics) }))
        .filter((x) => x.cov.have.length > 0 && x.cov.missing.length <= 2 && x.cov.pct >= 0.5)
        .map(({ r, cov }) => ({ kind: 'cook', id: r.id, name: r.name, n: r, missing: cov.missing, recipe: r, score: fit(r, want, left) - cov.soon * 0.3 - (ids.has(r.id) ? 0.5 : 0) }))
        .sort((a, b) => a.missing.length - b.missing.length || a.score - b.score)
        .filter(once)
    : [];
  return { left, options: [...prepped, ...cook] };
}
