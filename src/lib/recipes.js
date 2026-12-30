// One place to look up any recipe: your own (state.recipes), the starter
// recipes (data/meals.js) and the 1000-recipe library (data/library), which is
// a separate file the app loads in the background a moment after it opens.
// The library is never written into your saved data; saving a library recipe
// only stores its id in state.savedLibrary.
import { useEffect, useState } from 'react';
import { MEALS, visibleMeals } from '../data/meals.js';
import { setIngTable } from './ingTable.js';
import { applySwaps } from './swaps.js';

let LIB = null;
let BY_ID = null;
let loading = null;
const listeners = new Set();

export function loadLibrary() {
  if (LIB) return Promise.resolve(LIB);
  if (!loading) {
    loading = import('../data/library/index.js')
      .then((m) => {
        LIB = m.LIBRARY;
        setIngTable(m.ING);
        BY_ID = new Map(LIB.map((r) => [r.id, r]));
        for (const f of listeners) f(LIB);
        return LIB;
      })
      .catch((e) => {
        // Offline before the library was ever downloaded: try again next time.
        loading = null;
        throw e;
      });
  }
  return loading;
}

export const libraryLoaded = () => !!LIB;
export const isLibraryId = (id) => typeof id === 'string' && id.startsWith('lib-');
export const libRecipe = (id) => BY_ID?.get(id) || null;

// Re-renders when the library arrives. Returns the list, or null while loading.
export function useLibrary() {
  const [lib, setLib] = useState(LIB);
  useEffect(() => {
    if (LIB) {
      setLib(LIB);
      return undefined;
    }
    const on = (x) => setLib(x);
    listeners.add(on);
    loadLibrary().catch(() => {});
    return () => listeners.delete(on);
  }, []);
  return lib;
}

// Any recipe by id. Library recipes resolve once the library has loaded.
// Ingredient swaps you saved for a recipe are already applied.
export function findRecipe(s, id) {
  if (!id) return null;
  const r = (s.recipes || []).find((x) => x.id === id) || MEALS.find((x) => x.id === id) || libRecipe(id);
  return applySwaps(r, s.recipeSwaps?.[id]);
}

export const savedLibrary = (s) => (s.savedLibrary || []).map(libRecipe).filter(Boolean);
export const isSaved = (s, id) => (s.savedLibrary || []).includes(id);
export const saveLibraryRecipe = (d, id) => {
  d.savedLibrary = [id, ...(d.savedLibrary || []).filter((x) => x !== id)];
};
export const unsaveLibraryRecipe = (d, id) => {
  d.savedLibrary = (d.savedLibrary || []).filter((x) => x !== id);
};

// "My recipes": what Pick dinner, Autopilot and the pantry suggestions choose
// from. Your imports, the starter recipes you kept, and library recipes you
// saved. Eating-out guides are left out (that section was retired).
export const myRecipes = (s) => [...(s.recipes || []), ...savedLibrary(s), ...visibleMeals(s)].filter((r) => r.prep !== 'out');

// ---------- browsing ----------

// The library's category tiles, in the order shown.
export const LIB_CATS = [
  { key: 'meal-prep', label: 'Meal prep', icon: 'Boxes', tone: '#30D158' },
  { key: 'keto', label: 'Keto', icon: 'Egg', tone: '#FFD60A' },
  { key: 'carnivore', label: 'Carnivore', icon: 'Beef', tone: '#FF453A' },
  { key: 'steak', label: 'Steak dishes', icon: 'Flame', tone: '#FF9F0A' },
  { key: 'healthy', label: 'Healthy', icon: 'Leaf', tone: '#30D158' },
  { key: 'fried', label: 'Fried foods', icon: 'Drumstick', tone: '#FF9F0A' },
  { key: 'exotic', label: 'Exotic', icon: 'Globe', tone: '#BF5AF2' },
  { key: 'chicken', label: 'Chicken', icon: 'Drumstick', tone: '#FFD60A' },
  { key: 'seafood', label: 'Seafood', icon: 'Fish', tone: '#64D2FF' },
  { key: 'pork-lamb', label: 'Pork and lamb', icon: 'Ham', tone: '#FF6482' },
  { key: 'air-fryer', label: 'Air fryer', icon: 'Wind', tone: '#64D2FF' },
  { key: 'grill', label: 'Grill', icon: 'Flame', tone: '#FF453A' },
  { key: 'quick', label: '20 minutes or less', icon: 'Zap', tone: '#FFD60A' },
  { key: 'one-pan', label: 'One pan', icon: 'CookingPot', tone: '#FF9F0A' },
  { key: 'slow-cooker', label: 'Slow cooker', icon: 'Hourglass', tone: '#BF5AF2' },
  { key: 'soups', label: 'Soups and stews', icon: 'Soup', tone: '#FF9F0A' },
  { key: 'mexican', label: 'Mexican', icon: 'Sun', tone: '#30D158' },
  { key: 'pasta', label: 'Pasta', icon: 'Wheat', tone: '#FFD60A' },
  { key: 'salads', label: 'Salads and bowls', icon: 'Salad', tone: '#30D158' },
  { key: 'sandwiches', label: 'Burgers and sandwiches', icon: 'Sandwich', tone: '#FF9F0A' },
  { key: 'breakfast', label: 'Breakfast', icon: 'Coffee', tone: '#FFD60A' },
  { key: 'comfort', label: 'Comfort food', icon: 'Heart', tone: '#FF6482' },
  { key: 'vegetarian', label: 'Vegetarian', icon: 'Carrot', tone: '#30D158' },
  { key: 'snacks', label: 'Snacks and sides', icon: 'Cookie', tone: '#FF9F0A' },
  { key: 'desserts', label: 'Desserts', icon: 'CakeSlice', tone: '#FF6482' },
  { key: 'drinks', label: 'Shakes', icon: 'CupSoda', tone: '#64D2FF' },
];

export const LIB_DIETS = [
  { key: 'high-protein', label: 'High protein' },
  { key: 'low-carb', label: 'Low carb' },
  { key: 'keto', label: 'Keto' },
  { key: 'carnivore', label: 'Carnivore' },
  { key: 'gluten-free', label: 'Gluten-free' },
  { key: 'dairy-free', label: 'Dairy-free' },
  { key: 'vegetarian', label: 'Vegetarian' },
  { key: 'vegan', label: 'Vegan' },
];
// Labels for tags that show on a recipe but aren't filters.
export const TAG_LABELS = { healthy: 'Healthy' };

export const LIB_SORTS = [
  { key: 'best', label: 'Best' },
  { key: 'protein', label: 'Protein' },
  { key: 'kcal', label: 'Calories' },
  { key: 'time', label: 'Fastest' },
];

const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const haystack = new WeakMap();
const textOf = (r) => {
  let t = haystack.get(r);
  if (!t) {
    t = norm(`${r.name} ${r.cuisine || ''} ${(r.cats || []).join(' ')} ${(r.tags || []).join(' ')} ${r.ingredients.map((i) => i.item).join(' ')}`);
    haystack.set(r, t);
  }
  return t;
};

// Every word must appear somewhere (name, cuisine, category or an ingredient);
// name hits rank first.
export function searchLibrary(lib, { q = '', cat = '', diets = [], prepOnly = false, sort = 'best', maxMin = 0 }) {
  const words = norm(q).split(/\s+/).filter(Boolean);
  let out = lib.filter(
    (r) =>
      (!cat || r.cats.includes(cat)) &&
      diets.every((d) => r.tags.includes(d)) &&
      (!prepOnly || r.store?.prep === 'great') &&
      (!maxMin || r.minutes <= maxMin) &&
      words.every((w) => textOf(r).includes(w)),
  );
  const nameScore = (r) => words.filter((w) => norm(r.name).includes(w)).length;
  if (sort === 'protein') out = [...out].sort((a, b) => b.p - a.p);
  else if (sort === 'kcal') out = [...out].sort((a, b) => a.kcal - b.kcal);
  else if (sort === 'time') out = [...out].sort((a, b) => a.minutes - b.minutes);
  else if (words.length) out = [...out].sort((a, b) => nameScore(b) - nameScore(a));
  return out;
}

// ---------- meal prep ----------

// Cooking order for a prep session: long oven and slow-cooker jobs start
// first, then stovetop, then no-cook. The oven temps are listed so you can
// spot dishes that share the oven.
export function prepOrder(recipes) {
  const kind = (r) => {
    const steps = r.steps || [];
    if (steps.some((s) => s.temp)) return 0;
    if (steps.some((s) => s.heat)) return 1;
    return 2;
  };
  return [...recipes].sort((a, b) => kind(a) - kind(b) || (b.minutes || 0) - (a.minutes || 0));
}

// 45 -> "45 min", 480 -> "8 hr", 75 -> "1 hr 15 min".
export const fmtMinutes = (m = 0) => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} hr${m % 60 ? ` ${m % 60} min` : ''}`);

export const storageLabel = (r) => (r.store?.prep === 'great' ? 'Preps well' : r.store?.prep === 'fresh' ? 'Best fresh' : 'Good for 2 to 3 days');
