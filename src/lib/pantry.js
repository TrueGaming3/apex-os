// Pantry: what's in the kitchen, where it's kept, when to use it, and which
// recipes it covers. Product details come from Open Food Facts (free, open
// data, no key); only the barcode number is sent.
import { addDays, daysBetween, todayKey, uid } from './util.js';
import { guessAisle, groceryKey } from './kitchen.js';

export const LOCATIONS = [
  { value: 'fridge', label: 'Fridge' },
  { value: 'freezer', label: 'Freezer' },
  { value: 'cupboard', label: 'Cupboard' },
];

// Onions, potatoes, garlic, bananas and tomatoes keep best out of the fridge.
const COUNTER = /onion|potato|garlic|banana|tomato|avocado|squash|shallot/i;
export const locationFor = (aisle, name = '') => (aisle === 'frozen' ? 'freezer' : aisle === 'produce' && COUNTER.test(name) ? 'cupboard' : ['meat', 'dairy', 'produce'].includes(aisle) ? 'fridge' : 'cupboard');

// Rough keep times used as a starting point; you can change any date.
export function estimateUseBy(aisle, location, name = '') {
  const n = name.toLowerCase();
  if (location === 'freezer') return addDays(todayKey(), 90);
  if (location === 'cupboard') {
    if (aisle === 'produce') return addDays(todayKey(), /banana|avocado|tomato/.test(n) ? 4 : /potato|onion|garlic/.test(n) ? 21 : 7);
    if (aisle === 'bakery') return addDays(todayKey(), 5);
    return null;
  }
  if (aisle === 'meat') return addDays(todayKey(), /ground|mince|fish|salmon|shrimp|seafood/.test(n) ? 1 : 2);
  if (aisle === 'dairy') return addDays(todayKey(), /\beggs?\b/.test(n) ? 21 : /cheese|butter/.test(n) ? 21 : 7);
  if (aisle === 'produce') return addDays(todayKey(), /berr|spinach|greens|lettuce|herb/.test(n) ? 4 : 7);
  if (aisle === 'bakery') return addDays(todayKey(), 7);
  return null;
}

export function useByStatus(expires) {
  if (!expires) return null;
  const d = daysBetween(todayKey(), expires);
  if (d < 0) return { days: d, tone: 'flare', text: d === -1 ? 'Expired yesterday' : `Expired ${-d} days ago` };
  if (d === 0) return { days: d, tone: 'flare', text: 'Use today' };
  if (d <= 3) return { days: d, tone: 'ember', text: d === 1 ? 'Use by tomorrow' : `Use within ${d} days` };
  return { days: d, tone: 'label', text: `Use within ${d} days` };
}

export function makePantryItem(fields) {
  const name = (fields.name || '').trim();
  const aisle = fields.aisle || guessAisle(fields.item || name);
  const location = fields.location || locationFor(aisle, fields.item || name);
  return {
    id: uid(),
    name,
    item: (fields.item || name).trim(),
    brand: fields.brand || '',
    barcode: fields.barcode || '',
    qty: fields.qty ?? null,
    unit: fields.unit || '',
    aisle,
    location,
    expires: fields.expires === undefined ? estimateUseBy(aisle, location, fields.item || name) : fields.expires,
    image: fields.image || '',
    nutrition: fields.nutrition || null,
    grade: fields.grade || null,
    leftover: !!fields.leftover,
    recipeId: fields.recipeId || null,
    addedAt: new Date().toISOString(),
  };
}

// ---------- matching pantry items to recipe ingredients ----------

const IGNORE = new Set(['a', 'an', 'the', 'of', 'and', 'or', 'with', 'fresh', 'large', 'small', 'medium', 'boneless', 'skinless', 'plain', 'low', 'fat', 'lowfat', 'reduced', 'whole', 'organic', 'raw', 'dry', 'dried', 'ground', 'chopped', 'sliced', 'diced', 'minced', 'baby', 'ripe', 'lean', 'natural', 'extra', 'virgin', 'unsalted', 'salted', 'free', 'range', 'mixed', 'pure', 'light', 'nonfat', 'skim', 'percent', 'bag', 'pack', 'can', 'canned', 'jar']);
// Words that turn one food into a different product (garlic vs garlic powder).
const CHANGES_MEANING = new Set(['powder', 'sauce', 'paste', 'juice', 'milk', 'flour', 'oil', 'vinegar', 'stock', 'broth', 'seasoning', 'syrup', 'extract', 'flakes', 'butter', 'chips', 'bar', 'bars', 'cream', 'cheese', 'yogurt', 'peanut', 'almond', 'cashew', 'coconut', 'soy', 'oat', 'apple', 'bread', 'noodle', 'cake', 'cookie', 'cracker', 'dressing', 'spread', 'jam', 'ice', 'frozen', 'smoothie', 'drink', 'soda', 'water', 'protein', 'powdered']);

const sing = (w) => w.replace(/(ies)$/, 'y').replace(/(oes)$/, 'o').replace(/([^s])s$/, '$1');
export const tokens = (s = '') =>
  s
    .toLowerCase()
    .replace(/\(.*?\)/g, ' ')
    .replace(/[^a-z\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .map(sing)
    .filter((w) => !IGNORE.has(w) && w.length > 1);

function covers(big, small) {
  if (!small.length) return false;
  if (!small.every((w) => big.includes(w))) return false;
  const extra = big.filter((w) => !small.includes(w));
  return !extra.some((w) => CHANGES_MEANING.has(w));
}

export function pantryMatches(pantryItem, ingredientName) {
  const a = tokens(pantryItem.item || pantryItem.name);
  const b = tokens(ingredientName);
  if (!a.length || !b.length) return false;
  return covers(a, b) || covers(b, a);
}

export const findInPantry = (pantry, ingredientName) => pantry.find((p) => pantryMatches(p, ingredientName)) || null;

// Salt, pepper, oils, spices and water are assumed to be on hand.
const STAPLE = /^(salt|black pepper|salt and black pepper|water|ice cubes|olive oil|avocado oil|cooking oil)$/i;
export const isStaple = (ing) => ing.have || ing.aisle === 'spices' || STAPLE.test((ing.item || '').trim());

// How much of a recipe the pantry covers.
export function recipeCoverage(recipe, pantry) {
  const ings = (recipe.ingredients || []).filter((i) => !isStaple(i));
  const have = [];
  const missing = [];
  for (const i of ings) (findInPantry(pantry, i.item) ? have : missing).push(i);
  const soon = have.filter((i) => {
    const p = findInPantry(pantry, i.item);
    const s = useByStatus(p?.expires);
    return s && s.days <= 3;
  }).length;
  return { have, missing, total: ings.length, pct: ings.length ? have.length / ings.length : 0, soon };
}

// ---------- Open Food Facts ----------

const OFF_FIELDS = 'code,product_name,generic_name,brands,quantity,product_quantity,product_quantity_unit,serving_size,serving_quantity,nutriments,nova_group,categories_tags,ingredients_text,ingredients_text_en,additives_tags,image_front_small_url';

export async function lookupBarcode(code, signal) {
  const clean = String(code).replace(/\D/g, '');
  if (clean.length < 6) throw new Error('That barcode looks too short. Check the numbers and try again.');
  let res;
  try {
    res = await fetch(`https://world.openfoodfacts.org/api/v2/product/${clean}.json?fields=${OFF_FIELDS}`, { signal });
  } catch (e) {
    if (e?.name === 'AbortError') throw e;
    throw new Error('No connection. You can still add the item by typing its name.');
  }
  if (res.status === 404) return null;
  if (!res.ok) throw new Error('The product database is busy. Try again in a moment, or type the name.');
  const data = await res.json().catch(() => null);
  if (!data || data.status === 0 || !data.product) return null;
  return toProduct(clean, data.product);
}

const round = (v, d = 0) => (v == null || !Number.isFinite(Number(v)) ? null : Math.round(Number(v) * 10 ** d) / 10 ** d);

function toProduct(code, p) {
  const n = p.nutriments || {};
  const servingG = Number(p.serving_quantity) || null;
  const per = (key) => {
    if (n[`${key}_serving`] != null) return Number(n[`${key}_serving`]);
    if (servingG && n[`${key}_100g`] != null) return (Number(n[`${key}_100g`]) * servingG) / 100;
    return null;
  };
  let kcal = per('energy-kcal');
  let serving = p.serving_size || '';
  let basis = 'serving';
  if (kcal == null && n['energy-kcal_100g'] != null) {
    basis = '100g';
    serving = '100 g';
    kcal = Number(n['energy-kcal_100g']);
  }
  const pick = (k) => (basis === '100g' ? Number(n[`${k}_100g`]) : per(k));
  const nutrition =
    kcal == null
      ? null
      : { portion: serving || '1 serving', basis, kcal: round(kcal), p: round(pick('proteins'), 1) || 0, c: round(pick('carbohydrates'), 1) || 0, f: round(pick('fat'), 1) || 0 };

  const name = (p.product_name || p.generic_name || '').trim();
  const generic = genericName(p, name);
  const ingredients = p.ingredients_text_en || p.ingredients_text || '';
  const unitMap = { g: 'g', gr: 'g', grams: 'g', kg: 'g', ml: 'ml', l: 'ml', cl: 'ml', oz: 'oz', lb: 'lb', 'fl oz': 'ml' };
  const qUnit = (p.product_quantity_unit || '').toLowerCase();
  let qty = Number(p.product_quantity) || null;
  let unit = unitMap[qUnit] ?? (qty ? 'g' : '');
  if (qUnit === 'kg') qty = qty * 1000;
  if (qUnit === 'l') qty = qty * 1000;
  if (qUnit === 'cl') qty = qty * 10;
  if (qUnit === 'fl oz') qty = qty * 29.57;
  return {
    barcode: code,
    name: name || 'Unnamed product',
    item: generic,
    brand: (p.brands || '').split(',')[0].trim(),
    size: p.quantity || '',
    qty: qty ? Math.round(qty) : null,
    unit: qty ? unit : '',
    image: p.image_front_small_url || '',
    nutrition,
    ingredients,
    grade: gradeIngredients(ingredients, p.additives_tags || [], p.nova_group, n),
    aisle: guessAisle(`${generic} ${(p.categories_tags || []).join(' ')}`),
  };
}

// A short everyday name ("penne", "greek yogurt") used to match recipes.
function genericName(p, name) {
  const cats = (p.categories_tags || []).filter((c) => c.startsWith('en:')).map((c) => c.slice(3).replace(/-/g, ' '));
  const last = cats[cats.length - 1];
  if (p.generic_name && p.generic_name.length <= 30) return p.generic_name.toLowerCase();
  if (last && last.length <= 30 && !/^(plant based|beverages|foods|groceries|snacks)/.test(last)) return last.replace(/s$/, '');
  return name.toLowerCase();
}

// ---------- ingredient grade (same scale as the AI scanner) ----------

const FLAGS = [
  { kind: 'seed_oil', re: /\b(canola|rapeseed|soybean|soya|corn|cottonseed|sunflower|safflower|rice bran|grapeseed|vegetable) oil\b/i, why: 'Refined seed oil', cost: 15 },
  { kind: 'dye', re: /\b(red|yellow|blue|green) ?(no\.? ?)?\d+\b|\b(e1[0-4]\d|tartrazine|allura red|sunset yellow|brilliant blue|caramel colou?r|e150[a-d]?)\b/i, why: 'Artificial color', cost: 15 },
  { kind: 'preservative', re: /\b(bha|bht|tbhq|sodium benzoate|potassium sorbate|sodium nitrite|sodium nitrate|calcium propionate|e2[0-5]\d)\b/i, why: 'Synthetic preservative', cost: 12 },
  { kind: 'sweetener', re: /\b(sucralose|aspartame|acesulfame|saccharin|neotame|e95[0-5])\b/i, why: 'Artificial sweetener', cost: 12 },
  { kind: 'sweetener', re: /\b(high fructose corn syrup|corn syrup|glucose syrup|dextrose|maltodextrin)\b/i, why: 'Added syrup or refined sugar', cost: 10 },
  { kind: 'other', re: /\b(hydrogenated|partially hydrogenated)\b/i, why: 'Hydrogenated fat', cost: 15 },
  { kind: 'seed_oil', re: /\bpalm (kernel )?oil\b/i, why: 'Refined palm oil', cost: 10 },
];

export function gradeIngredients(text = '', additives = [], nova = null, nutriments = {}) {
  if (!text && !additives.length && !nova) return null;
  let score = 100;
  const flags = [];
  for (const f of FLAGS) {
    const m = text.match(f.re);
    if (m) {
      score -= f.cost;
      flags.push({ name: m[0].trim(), kind: f.kind, why: f.why });
    }
  }
  const extraAdditives = Math.max(0, additives.length - flags.length);
  score -= Math.min(20, extraAdditives * 4);
  if (nova === 4) score -= 15;
  else if (nova === 3) score -= 5;
  const parts = text.toLowerCase().split(',').map((x) => x.trim());
  if (/\bsugar\b/.test(parts[0] || '')) {
    score -= 25;
    flags.push({ name: 'Sugar', kind: 'sweetener', why: 'Is the main ingredient' });
  } else if (/\bsugar\b/.test(parts.slice(1, 3).join(','))) {
    score -= 12;
    flags.push({ name: 'Sugar', kind: 'sweetener', why: 'Is one of the first 3 ingredients' });
  }
  const sugar100 = Number(nutriments.sugars_100g);
  if (sugar100 > 22.5) {
    score -= 15;
    flags.push({ name: `${Math.round(sugar100)} g sugar`, kind: 'sweetener', why: 'Per 100 g, which counts as high' });
  }
  score = Math.max(0, Math.min(100, Math.round(score)));
  return { score, color: score >= 70 ? 'green' : score >= 40 ? 'yellow' : 'red', flags, nova: nova || null };
}

export const pantryKey = (p) => groceryKey(p.item || p.name);

// Items that haven't expired (expired food doesn't count as "on hand").
export const usablePantry = (pantry = []) => pantry.filter((p) => !p.expires || daysBetween(todayKey(), p.expires) >= 0);

// ---------- always-in-stock staples ----------

export const isStapleItem = (staples = [], name = '') => staples.some((st) => pantryMatches({ item: st.name }, name));

// Puts a staple back on the grocery list (once). Returns true if it was added.
export function restock(draft, name, aisle) {
  if (!isStapleItem(draft.staples, name)) return false;
  const key = groceryKey(name);
  if (draft.grocery.some((g) => !g.checked && (g.key || groceryKey(g.name)) === key)) return false;
  draft.grocery.push({ id: uid(), name, key, amounts: [], aisle: aisle || guessAisle(name), checked: false, source: 'Always in stock', sources: ['Always in stock'] });
  return true;
}

// Staples that are neither in the pantry nor already on the grocery list.
export function missingStaples(state) {
  const have = usablePantry(state.pantry || []);
  return (state.staples || []).filter((st) => !findInPantry(have, st.name) && !state.grocery.some((g) => !g.checked && pantryMatches({ item: st.name }, g.name)));
}
