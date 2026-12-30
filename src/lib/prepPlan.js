// "Plan my prep": picks recipes from the library that keep well, fit your
// calorie and protein targets, and use what's already in your pantry.
import { targets } from '../state/derive.js';
import { basicsOf, recipeCoverage, usablePantry } from './pantry.js';
import { findRecipe } from './recipes.js';
import { todayKey } from './util.js';

export const PREP_DIETS = [
  { key: '', label: 'Anything' },
  { key: 'low-carb', label: 'Low carb' },
  { key: 'keto', label: 'Keto' },
  { key: 'carnivore', label: 'Carnivore' },
  { key: 'vegetarian', label: 'Vegetarian' },
];

// The share of the day's food one prepped meal should be.
const SHARE = { 1: 0.35, 2: 0.34, 3: 0.3 };
const NOT_MEALS = ['desserts', 'snacks', 'drinks'];

const mainOf = (r) => {
  const t = r.ingredients.filter((i) => i.aisle === 'meat').map((i) => i.item.toLowerCase());
  return (t[0] || r.name.toLowerCase()).match(/chicken|turkey|beef|steak|pork|sausage|salmon|shrimp|cod|tuna|lamb|egg|tofu|bean|chickpea|lentil/)?.[0] || 'other';
};

function scored(state, lib, { perDay, days, diet }) {
  const t = targets(state, todayKey());
  const share = SHARE[perDay] || 0.3;
  const want = { kcal: t.kcal * share, p: t.protein * share };
  const pantry = usablePantry(state.pantry || []);
  const basics = basicsOf(state);
  const fav = new Set([...(state.favRecipes || []), ...(state.savedLibrary || [])]);
  return lib
    .filter((r) => r.store?.prep === 'great' && !(r.cats || []).some((c) => NOT_MEALS.includes(c)) && (!diet || (r.tags || []).includes(diet)) && (r.store.fridge >= days || r.store.freeze))
    .map((r) => {
      const cov = pantry.length ? recipeCoverage(r, pantry, basics) : { have: [], missing: r.ingredients, pct: 0, soon: 0, total: r.ingredients.length };
      const score =
        (Math.abs(r.kcal - want.kcal) / want.kcal) * 2 +
        (Math.max(0, want.p - r.p) / Math.max(want.p, 1)) * 3 +
        // Only-meat dishes when you didn't ask for them would surprise you.
        (!diet && (r.tags || []).includes('carnivore') ? 0.8 : 0) +
        Math.min(r.minutes || 0, 90) / 180 +
        r.ingredients.length / 40 -
        cov.pct -
        cov.soon * 0.4 -
        (fav.has(r.id) ? 0.4 : 0) +
        Math.random() * 0.35;
      return { r, cov, score, main: mainOf(r), breakfast: (r.cats || []).includes('breakfast') };
    })
    .sort((a, b) => a.score - b.score);
}

// Portions for each recipe: an even split, extras to the first ones.
const split = (total, n) => Array.from({ length: n }, (_, i) => Math.floor(total / n) + (i < total % n ? 1 : 0));

// keep = picks to hold on to (by position), avoid = ids already turned down.
export function planPrep(state, lib, { perDay = 2, days = 4, diet = '' }, { keep = [], avoid = new Set() } = {}) {
  const total = perDay * days;
  const list = scored(state, lib, { perDay, days, diet });
  const morning = perDay === 3;
  const mains = morning ? total - days : total;
  const count = mains <= 3 ? 1 : mains <= 6 ? 2 : morning ? 2 : 3;
  const slots = [...(morning ? [{ breakfast: true, servings: days }] : []), ...split(mains, count).map((servings) => ({ breakfast: false, servings }))];
  const picks = slots.map((s, i) => (keep[i] && list.find((x) => x.r.id === keep[i])) || null);
  slots.forEach((s, i) => {
    if (picks[i]) return;
    const used = picks.filter(Boolean);
    // A diet with no breakfast recipes (carnivore) still gets its morning portions.
    const fits = (x) => x.breakfast === s.breakfast || (s.breakfast && !list.some((y) => y.breakfast));
    const free = (strict) =>
      list
        .filter((x) => fits(x) && !used.some((u) => u.r.id === x.r.id) && (!strict || !avoid.has(x.r.id)))
        .map((x) => ({ x, v: x.score + (used.some((u) => u.main === x.main) ? 1.2 : 0) + (used.some((u) => u.r.cuisine && u.r.cuisine === x.r.cuisine) ? 0.3 : 0) }))
        .sort((a, b) => a.v - b.v)[0]?.x;
    picks[i] = free(true) || free(false) || null;
  });
  return slots.map((s, i) => picks[i] && { id: picks[i].r.id, r: findRecipe(state, picks[i].r.id) || picks[i].r, servings: s.servings, have: picks[i].cov.have.length, total: picks[i].cov.total, breakfast: s.breakfast }).filter(Boolean);
}

// What a day of the plan adds up to, for "about 1,300 kcal and 110 g protein a day".
export function planPerDay(picks, days) {
  const sum = (k) => Math.round(picks.reduce((n, x) => n + x.r[k] * x.servings, 0) / days);
  return { kcal: sum('kcal'), p: sum('p') };
}
