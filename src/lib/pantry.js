// Pantry: what's in the kitchen, where it's kept, when to use it, and which
// recipes it covers. Product details come from Open Food Facts (free, open
// data, no key); only the barcode number is sent.
import { fetchWithTimeout } from './net.js';
import { addDays, daysBetween, todayKey, uid } from './util.js';
import { convert, guessAisle, groceryKey } from './kitchen.js';
import { pieceOf } from './portions.js';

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
    ingredients: fields.ingredients || '',
    size: fields.size || '',
    pack: fields.pack || null,
    leftover: !!fields.leftover,
    recipeId: fields.recipeId || null,
    addedAt: new Date().toISOString(),
  };
}

// ---------- matching pantry items to recipe ingredients ----------

// Words that don't change what the food is ("fresh", "large", "chopped").
const IGNORE = new Set(['a', 'an', 'the', 'of', 'and', 'with', 'fresh', 'large', 'small', 'medium', 'boneless', 'skinless', 'plain', 'low', 'fat', 'lowfat', 'reduced', 'whole', 'organic', 'raw', 'dry', 'dried', 'chopped', 'sliced', 'diced', 'minced', 'baby', 'ripe', 'lean', 'natural', 'extra', 'virgin', 'unsalted', 'salted', 'free', 'range', 'mixed', 'pure', 'light', 'nonfat', 'skim', 'percent', 'bag', 'pack', 'can', 'canned', 'jar', 'more', 'few', 'drop', 'pinch', 'dash', 'splash', 'coarse', 'coarsely', 'flaky', 'toasted', 'shredded', 'grated', 'packed', 'cooked', 'leftover', 'optional']);
// Words that turn one food into a different product (garlic vs garlic powder).
const CHANGES_MEANING = new Set(['powder', 'sauce', 'paste', 'juice', 'milk', 'flour', 'oil', 'vinegar', 'stock', 'broth', 'seasoning', 'syrup', 'extract', 'flake', 'butter', 'chip', 'bar', 'cream', 'cheese', 'yogurt', 'peanut', 'almond', 'cashew', 'coconut', 'soy', 'oat', 'apple', 'bread', 'noodle', 'cake', 'cookie', 'cracker', 'dressing', 'spread', 'jam', 'ice', 'frozen', 'smoothie', 'drink', 'soda', 'water', 'protein', 'powdered']);
// Words that make a different thing you'd buy separately (sugar vs brown sugar,
// onion vs green onion, pepper vs bell pepper, rice vs cauliflower rice).
const QUALIFIERS = new Set(['ground', 'sweet', 'brown', 'green', 'smoked', 'condensed', 'sweetened', 'evaporated', 'bell', 'cayenne', 'chipotle', 'jalapeno', 'sour', 'cottage', 'sun', 'cauliflower', 'broccoli', 'red', 'white', 'wild', 'instant', 'self', 'rising', 'bread', 'cake', 'pastry', 'corn', 'rice', 'egg', 'wheat', 'almond', 'wine', 'balsamic', 'crushed', 'pepperoncini', 'banana', 'poblano', 'serrano', 'habanero', 'chili', 'chile', 'hot', 'cotija', 'swis', 'blue', 'goat', 'mozzarella', 'parmesan', 'feta', 'ricotta', 'string', 'pepper', 'celery', 'garlic', 'onion', 'seasoned', 'truffle', 'pasta', 'coconut']);
// "Chicken" in the pantry covers "chicken breast" or "chicken thighs".
const PROTEINS = new Set(['chicken', 'beef', 'pork', 'turkey', 'lamb', 'salmon', 'shrimp', 'tuna', 'fish', 'cod', 'tilapia', 'steak']);
const CUTS = new Set(['breast', 'thigh', 'wing', 'drumstick', 'tenderloin', 'tender', 'fillet', 'filet', 'steak', 'chop', 'loin', 'leg', 'belly', 'shoulder', 'roast', 'cutlet', 'strip', 'cube', 'piece']);
// "Ground" matters for meat (ground beef vs steak) but not for spices
// (ground cumin is just cumin).
const MEATS = new Set(['beef', 'chicken', 'pork', 'turkey', 'lamb', 'bison', 'venison', 'veal', 'sausage', 'meat']);
// White and black aren't qualifiers for pepper, beans or rice you'd keep anyway.
const SOFT = new Set(['white', 'red']);

const sing = (w) => (w.length > 3 ? w.replace(/(ies)$/, 'y').replace(/(oes)$/, 'o').replace(/([^s])s$/, '$1') : w);

// The food part of an ingredient line: drop notes after the first comma
// ("chicken breast, cut into strips") and anything in brackets.
const mainPhrase = (s = '') => {
  const parts = s.replace(/\(.*?\)/g, ' ').replace(/\s+(in|packed in)\s+.*$/i, '').split(',');
  // "boneless, skinless chicken breasts": skip leading parts that are only describing words.
  for (const part of parts) if (rawTokens(part).some((w) => !IGNORE.has(w))) return part;
  return parts[0] || '';
};
const rawTokens = (s = '') =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/garlic cloves?/g, 'garlic')
    .replace(/[^a-z\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .map(sing);

// "Cheddar cheese" and "shredded cheddar" are the same; "cream cheese" isn't cheese you grate.
const KEEP_CHEESE = new Set(['cream', 'cottage', 'string', 'goat', 'blue']);
// Names repeat a lot (1,000 recipes share a few hundred ingredients), so each
// one is worked out once. Callers never change the returned arrays.
const remember = (fn) => {
  const seen = new Map();
  return (s = '') => {
    let v = seen.get(s);
    if (v === undefined) {
      if (seen.size > 5000) seen.clear();
      seen.set(s, (v = fn(s)));
    }
    return v;
  };
};
export const tokens = remember((s) => {
  let all = rawTokens(mainPhrase(s)).filter((w) => w.length > 1);
  const n = all.length;
  if (n > 1 && all[n - 1] === 'cheese' && !KEEP_CHEESE.has(all[n - 2])) all = all.slice(0, -1);
  const meat = all.some((w) => MEATS.has(w));
  return all.filter((w) => w !== 'or' && !IGNORE.has(w) && (w !== 'ground' || meat));
});

// "butter or ghee", "chicken broth/stock" -> each choice on its own.
const choices = remember((s) => {
  const main = mainPhrase(s);
  const alts = main.split(/\s+or\s+|\//i).map((x) => x.trim()).filter(Boolean);
  if (alts.length < 2) return [main];
  // "chicken or vegetable broth" means chicken broth, not chicken.
  const last = alts[alts.length - 1].split(/\s+/);
  const head = last[last.length - 1];
  return alts.map((a, i) => (i < alts.length - 1 && last.length > 1 && !/\s/.test(a) && a.toLowerCase() !== head.toLowerCase() ? `${a} ${head}` : a));
});

// Does `big` describe the same food as `small`, just more specifically?
function covers(big, small) {
  if (!small.length || small.length > big.length) return false;
  if (!small.every((w) => big.includes(w))) return false;
  const extra = big.filter((w) => !small.includes(w));
  if (extra.some((w) => CHANGES_MEANING.has(w) || (QUALIFIERS.has(w) && !SOFT.has(w)))) return false;
  const head = big[big.length - 1];
  if (head === small[small.length - 1]) return true;
  // One protein word covers its cuts: "chicken" -> "chicken thighs".
  return small.length === 1 && PROTEINS.has(small[0]) && CUTS.has(head);
}

const same = (a, b) => a.length && b.length && (covers(a, b) || covers(b, a));

export function pantryMatches(pantryItem, ingredientName) {
  const a = tokens(pantryItem.item || pantryItem.name);
  if (!a.length) return false;
  return choices(ingredientName).some((c) => same(a, tokens(c)));
}

// Leftovers are cooked meals, not ingredients, so they never count as having
// an ingredient ("teriyaki chicken bowls" isn't chicken for a new recipe).
export const findInPantry = (pantry, ingredientName) => (pantry || []).find((p) => !p.leftover && pantryMatches(p, ingredientName)) || null;

// ---------- basics you always have ----------

// Assumed to be in every kitchen, so they never show as missing and never go
// on the grocery list. Editable in Pantry > Basics I always have. Anything
// more unusual (smoked paprika, garam masala, sesame oil) shows as needed
// unless it's actually in the pantry.
export const DEFAULT_BASICS = ['salt', 'black pepper', 'water', 'ice cubes', 'butter', 'olive oil', 'vegetable oil', 'canola oil', 'cooking oil', 'avocado oil', 'cooking spray', 'sugar', 'all-purpose flour', 'garlic powder', 'onion powder', 'paprika', 'chili powder', 'ground cumin', 'dried oregano', 'ground cinnamon', 'red pepper flakes'];

export const basicsOf = (state) => (Array.isArray(state?.basics) ? state.basics : DEFAULT_BASICS);

// True when every part of the ingredient is a basic ("salt and black pepper").
export function isBasic(basics = DEFAULT_BASICS, name = '') {
  const parts = mainPhrase(name).split(/\s+and\s+|\s*&\s*/i).map((x) => x.trim()).filter(Boolean);
  if (!parts.length) return false;
  return parts.every((part) => basics.some((b) => pantryMatches({ item: b }, part)));
}

// Ingredients you don't need to check or buy: marked "have" on the recipe, or
// one of your basics. Older callers that pass no list get the defaults.
export const isStaple = (ing, basics = DEFAULT_BASICS) => !!ing.have || isBasic(basics, ing.item || '');

// What to leave off a shopping trip: basics, and anything already in the
// pantry. When the pantry has some but not enough (1 lb of salmon, recipe
// needs 2), returns { qty } so only the rest goes on the list.
// For several recipes at once: pantry food used by one recipe is gone for the
// next, so 2 lb of chicken isn't counted for two dinners. isHome decides which
// basics are assumed to be at home.
export function shopSkipShared(pantry, basics, isHome = (ing) => isStaple(ing, basics)) {
  const left = (pantry || []).map((p) => ({ ...p }));
  return (ing, need) => {
    if (isHome(ing)) return true;
    const p = findInPantry(left, ing.item);
    if (!p) return false;
    if (need == null || p.qty == null) return true;
    const have = convertFor(p, p.qty, p.unit || '', ing.unit || '');
    if (have == null) return true;
    if (have >= need * 0.95) {
      p.qty = have ? Math.max(0, p.qty * (1 - need / have)) : 0;
      return true;
    }
    p.qty = 0;
    if (have <= 0) return false;
    return { qty: ing.unit ? need - have : Math.ceil(need - have - 0.05) };
  };
}

export const shopSkip = (pantry, basics) => (ing, need) => {
  if (isStaple(ing, basics)) return true;
  const p = findInPantry(pantry, ing.item);
  if (!p) return false;
  if (need == null || p.qty == null) return true;
  const have = convertFor(p, p.qty, p.unit || '', ing.unit || '');
  if (have == null || have >= need * 0.95) return true;
  // Counted things (fillets, eggs) round up: you can't buy half a fillet.
  return { qty: ing.unit ? need - have : Math.ceil(need - have - 0.05) };
};

// How far a pantry amount goes in a recipe: what you have in the recipe's
// unit, and how many servings that covers. null when the units don't mix.
export function stretch(p, ing, baseServings = 1) {
  if (!p || p.qty == null || ing.qty == null || !ing.qty) return null;
  const have = convertFor(p, p.qty, p.unit || '', ing.unit || '');
  if (have == null) return null;
  return { have, servings: have / (ing.qty / (baseServings || 1)) };
}

// How much of a recipe the pantry covers.
export function recipeCoverage(recipe, pantry, basics = DEFAULT_BASICS) {
  const ings = (recipe.ingredients || []).filter((i) => !isStaple(i, basics));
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

async function offLookup(clean, signal) {
  let res;
  try {
    res = await fetchWithTimeout(`https://world.openfoodfacts.org/api/v2/product/${clean}.json?fields=${OFF_FIELDS}`, { signal });
  } catch (e) {
    if (e?.name === 'AbortError') throw e;
    throw new Error('No connection. You can still add the item by typing its name.');
  }
  if (res.status === 404) return null;
  if (res.status === 429) throw new Error('Too many scans in a row. Wait a minute and scan again, or type the name.');
  if (!res.ok) throw new Error('The product database is busy. Try again in a moment, or type the name.');
  const data = await res.json().catch(() => null);
  if (!data || data.status === 0 || !data.product) return null;
  return toProduct(clean, data.product);
}

// Open Food Facts first. With your free USDA key, USDA fills in products or
// ingredient lists that Open Food Facts doesn't have.
export async function lookupBarcode(code, { signal, usdaKey = '' } = {}) {
  const clean = String(code).replace(/\D/g, '');
  if (clean.length < 6) throw new Error('That barcode looks too short. Check the numbers and try again.');
  let off = null;
  let err = null;
  try {
    off = await offLookup(clean, signal);
  } catch (e) {
    if (e?.name === 'AbortError' || !usdaKey) throw e;
    err = e;
  }
  if (!usdaKey || (off && off.ingredients && off.nutrition)) return off;
  const usda = await usdaLookup(clean, usdaKey, signal).catch((e) => {
    if (e?.name === 'AbortError') throw e;
    // Not found in one place and no answer from the other isn't "not found".
    if (!off && !err) err = e;
    return null;
  });
  if (!usda) {
    if (!off && err) throw err;
    return off;
  }
  if (!off) return usda;
  const ingredients = off.ingredients || usda.ingredients;
  return { ...off, ingredients, pack: off.pack || usda.pack, size: off.size || usda.size, nutrition: off.nutrition || usda.nutrition, grade: off.ingredients ? off.grade : gradeIngredients(ingredients, off.additives || [], off.nova, off.sugar100 != null ? { sugars_100g: off.sugar100 } : { sugars_100g: usda.sugar100 }), source: 'Open Food Facts and USDA' };
}

// ---------- USDA FoodData Central (optional, your own free key) ----------

const sameCode = (a, b) => String(a).replace(/\D/g, '').replace(/^0+/, '') === String(b).replace(/\D/g, '').replace(/^0+/, '');

async function usdaSearch(query, key, signal) {
  return fetchWithTimeout('https://api.nal.usda.gov/fdc/v1/foods/search', { method: 'POST', headers: { 'content-type': 'application/json', 'x-api-key': key }, body: JSON.stringify({ query, dataType: ['Branded'], pageSize: 10 }), signal });
}

export async function testUsda(key) {
  let res;
  try {
    res = await usdaSearch('cheddar', key);
  } catch {
    throw new Error('No connection. Check your internet and try again.');
  }
  if (res.status === 403 || res.status === 401) throw new Error('USDA rejected that key. Check it and try again.');
  if (res.status === 429) throw new Error('Too many USDA requests this hour. Try again later.');
  if (!res.ok) throw new Error('USDA is busy right now. Try again in a moment.');
  return true;
}

async function usdaLookup(clean, key, signal) {
  const bare = clean.replace(/^0+/, '');
  // Codes are stored with different numbers of leading zeros.
  for (const q of [...new Set([bare.padStart(12, '0'), clean, bare.padStart(14, '0')])]) {
    const res = await usdaSearch(q, key, signal);
    if (res.status === 429) throw new Error('Too many USDA lookups this hour. Type the name, or scan it again later.');
    if (res.status >= 500) throw new Error('USDA is busy right now. Try again in a moment, or type the name.');
    if (!res.ok) return null;
    const data = await res.json().catch(() => null);
    const hit = (data?.foods || []).filter((f) => sameCode(f.gtinUpc, clean)).sort((x, y) => (x.publishedDate < y.publishedDate ? 1 : -1))[0];
    if (hit) return fromUsda(clean, hit);
  }
  return null;
}

const titleCase = (t = '') => (t === t.toUpperCase() ? t.toLowerCase().replace(/(^|[\s(-])([a-z])/g, (m, p, c) => p + c.toUpperCase()) : t);
const sentence = (t = '') => (t === t.toUpperCase() ? t.toLowerCase().replace(/^./, (c) => c.toUpperCase()) : t);

export function fromUsda(code, f) {
  const per100 = (id) => f.foodNutrients?.find((n) => n.nutrientId === id)?.value ?? null;
  const unit = /^(ml|mlt)$/i.test(f.servingSizeUnit || '') ? 'ml' : 'g';
  const size = Number(f.servingSize) || null;
  const k = size ? size / 100 : 1;
  const kcal = per100(1008);
  const at = (id, d = 1) => round((per100(id) || 0) * k, d) || 0;
  const label = size ? `${f.householdServingFullText ? `${f.householdServingFullText} (${round(size, 1)} ${unit})` : `${round(size, 1)} ${unit}`}` : '100 g';
  const name = titleCase(f.description || '').trim();
  const item = (f.description || '').toLowerCase();
  const ingredients = sentence(f.ingredients || '');
  const sugar100 = per100(2000);
  const grams = (f.packageWeight || '').match(/([\d.]+)\s*(g|ml)\b/i);
  return {
    barcode: code,
    name: name || 'Unnamed product',
    item,
    brand: titleCase(f.brandName || f.brandOwner || ''),
    size: (f.packageWeight || '').split('/')[0].trim(),
    qty: 1,
    unit: 'package',
    pack: grams ? { qty: Math.round(Number(grams[1])), unit: grams[2].toLowerCase(), cupG: cupGrams(label, size) } : null,
    image: '',
    nutrition: kcal == null ? null : { portion: label, basis: size ? 'serving' : '100g', kcal: round(kcal * k), p: at(1003), c: at(1005), f: at(1004) },
    ingredients,
    additives: [],
    nova: null,
    sugar100,
    grade: gradeIngredients(ingredients, [], null, { sugars_100g: sugar100 }),
    aisle: guessAisle(`${item} ${f.foodCategory || ''}`),
    source: 'USDA',
  };
}

const round = (v, d = 0) => (v == null || !Number.isFinite(Number(v)) ? null : Math.round(Number(v) * 10 ** d) / 10 ** d);

// "1/4 cup (28 g)" tells us how much a cup of this food weighs.
export function cupGrams(serving = '', grams = null) {
  const m = String(serving || '').match(/(\d+\s+\d+\/\d+|\d+\/\d+|\d*\.?\d+)\s*(cup|tbsp|tablespoon|tsp|teaspoon)/i);
  const g = Number(grams) || Number((String(serving || '').match(/([\d.]+)\s*g\b/i) || [])[1]) || null;
  if (!m || !g) return null;
  const amount = m[1].split(/\s+/).reduce((a, x) => a + (x.includes('/') ? Number(x.split('/')[0]) / Number(x.split('/')[1]) : Number(x)), 0);
  const cups = amount / (/^cup/i.test(m[2]) ? 1 : /^t(bsp|able)/i.test(m[2]) ? 16 : 48);
  return cups > 0 ? Math.round(g / cups) : null;
}

const G_PER = { g: 1, kg: 1000, oz: 28.3495, lb: 453.592 };
const ML_PER = { ml: 1, tsp: 4.929, tbsp: 14.787, cup: 236.588 };

// Converts an amount of one pantry item. Besides normal units it knows what one
// package holds, and what a cup of it weighs when the label says so.
export function convertFor(p, qty, from = '', to = '') {
  if (qty == null) return null;
  if (from === to) return qty;
  const pack = p.pack;
  const base = pack?.unit === 'ml' ? 'ml' : 'g';
  const size = (u) => {
    if (u === 'package') return pack?.qty || null;
    if (base === 'ml') return ML_PER[u] || null;
    if (u in G_PER) return G_PER[u];
    if (u in ML_PER && pack?.cupG) return (ML_PER[u] / ML_PER.cup) * pack.cupG;
    // Pieces of a food that comes in pieces: 1 salmon fillet is about 6 oz.
    const piece = pieceOf(p.item || p.name || '');
    if (piece && (!u || u === 'count' || u === piece.piece)) return piece.oz * G_PER.oz;
    return null;
  };
  const a = size(from);
  const b = size(to);
  if (a && b) return (qty * a) / b;
  return convert(qty, from, to);
}

// The label size in plain words, like "8 oz package".
export const packNote = (p) => (p.size || (p.pack ? `${p.pack.qty} ${p.pack.unit}` : ''));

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

  const name = (p.product_name || p.generic_name || '').trim().replace(/[.,;:]+$/, '');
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
  const sizeQty = qty ? Math.round(qty) : null;
  // Alcoholic drinks: Open Food Facts stores alcohol as % by volume. Many beers
  // and wines have no calories listed, so the drink's size and % are kept to
  // estimate them (see drinkFromProduct in alcohol.js).
  const abv = Number(n.alcohol_value ?? n.alcohol_100g ?? n.alcohol) || 0;
  const boozy = (p.categories_tags || []).some((t) => /alcoholic-beverages|beers|wines|spirits|ciders|hard-seltzers|liqueurs/.test(t)) && !/non-alcoholic|alcohol-free/.test((p.categories_tags || []).join(' '));
  const servingMl = /ml|cl|l\b|oz/i.test(p.serving_size || '') && servingG ? servingG : unit === 'ml' && qty && qty <= 1000 ? qty : null;
  const drink = abv >= 0.5 || (boozy && abv) ? { abv: Math.round(abv * 10) / 10, oz: servingMl ? Math.round((servingMl / 29.5735) * 10) / 10 : null } : null;
  return {
    drink,
    barcode: code,
    name: name || 'Unnamed product',
    item: generic,
    brand: (p.brands || '').split(',')[0].trim(),
    size: (p.quantity || '').replace(/\s+[e℮]$/i, ''),
    // You bought one package; the label size is kept beside it.
    qty: 1,
    unit: 'package',
    pack: sizeQty ? { qty: sizeQty, unit, cupG: cupGrams(p.serving_size, servingG) } : null,
    additives: p.additives_tags || [],
    nova: p.nova_group || null,
    sugar100: n.sugars_100g ?? null,
    source: 'Open Food Facts',
    image: p.image_front_small_url || '',
    nutrition,
    ingredients,
    grade: gradeIngredients(ingredients, p.additives_tags || [], p.nova_group, n),
    aisle: productAisle(p.categories_tags, generic, name),
  };
}

// The store aisle for a scanned product. Its categories are a long list from
// broad to narrow ("...salty-snacks, crisps, sour-cream-and-onion..."), so exact
// category tags decide first, then its everyday name, then the rest.
const TAG_AISLES = [
  ['frozen', ['frozen-foods', 'ice-creams', 'frozen-desserts']],
  ['pantry', ['snacks', 'salty-snacks', 'sweet-snacks', 'crisps', 'chips-and-fries', 'crackers', 'biscuits-and-cakes', 'biscuits', 'confectioneries', 'chocolates', 'breakfast-cereals', 'sodas', 'carbonated-drinks', 'energy-drinks', 'canned-foods', 'pastas', 'rices', 'sauces', 'dips', 'spreads', 'nuts-and-their-products', 'dietary-supplements']],
  ['spices', ['spices', 'condiments-spices', 'vegetable-oils', 'olive-oils', 'vinegars', 'salts', 'seasonings']],
  ['bakery', ['breads', 'tortillas', 'flatbreads', 'buns', 'bagels']],
  ['dairy', ['milks', 'yogurts', 'cheeses', 'eggs', 'butters', 'creams', 'dairies']],
  ['meat', ['meats', 'fresh-meats', 'poultries', 'seafood', 'fishes', 'meats-and-their-products', 'sausages', 'hams']],
  ['produce', ['fresh-fruits', 'fresh-vegetables', 'salads']],
];
export function productAisle(tags = [], generic = '', name = '') {
  const have = new Set((tags || []).map((t) => t.replace(/^en:/, '')));
  for (const [aisle, list] of TAG_AISLES) if (list.some((t) => have.has(t))) return aisle;
  const g = guessAisle(generic);
  if (g !== 'other') return g;
  const n = guessAisle(name);
  return n !== 'other' ? n : guessAisle([...have].join(' '));
}

// A short everyday name ("penne", "greek yogurt") used to match recipes.
function genericName(p, name) {
  const cats = (p.categories_tags || []).filter((c) => c.startsWith('en:')).map((c) => c.slice(3).replace(/-/g, ' '));
  const last = cats[cats.length - 1];
  if (p.generic_name && p.generic_name.length <= 30) return p.generic_name.trim().toLowerCase().replace(/[.,;:]+$/, '');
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

const NOVA_TEXT = { 1: 'Unprocessed', 2: 'Basic cooking ingredient', 3: 'Processed', 4: 'Ultra-processed' };
export const novaText = (n) => NOVA_TEXT[n] || '';

// Starts at 100. Every deduction is kept in `steps` so the score can be explained.
export function gradeIngredients(text = '', additives = [], nova = null, nutriments = {}) {
  if (!text && !additives.length && !nova) return null;
  const flags = [];
  const steps = [];
  const cut = (points, reason) => steps.push({ points, reason });
  for (const f of FLAGS) {
    const m = text.match(f.re);
    if (m) {
      flags.push({ name: m[0].trim(), kind: f.kind, why: f.why });
      cut(f.cost, `${m[0].trim()}: ${f.why.toLowerCase()}`);
    }
  }
  const extra = Math.max(0, additives.length - flags.length);
  if (extra) cut(Math.min(20, extra * 4), `${extra} more listed ${extra === 1 ? 'additive' : 'additives'} (4 points each, 20 at most)`);
  if (nova === 4) cut(15, 'Processing level 4 of 4: ultra-processed');
  else if (nova === 3) cut(5, 'Processing level 3 of 4: processed');
  const parts = text.toLowerCase().split(',').map((x) => x.trim());
  if (/\bsugar\b/.test(parts[0] || '')) {
    cut(25, 'Sugar is the main ingredient');
    flags.push({ name: 'Sugar', kind: 'sweetener', why: 'Is the main ingredient' });
  } else if (/\bsugar\b/.test(parts.slice(1, 3).join(','))) {
    cut(12, 'Sugar is one of the first 3 ingredients');
    flags.push({ name: 'Sugar', kind: 'sweetener', why: 'Is one of the first 3 ingredients' });
  }
  const sugar100 = Number(nutriments.sugars_100g);
  if (sugar100 > 22.5) {
    cut(15, `${Math.round(sugar100)} g of sugar per 100 g, which counts as high`);
    flags.push({ name: `${Math.round(sugar100)} g sugar`, kind: 'sweetener', why: 'Per 100 g, which counts as high' });
  }
  const total = steps.reduce((x, y) => x + y.points, 0);
  const score = Math.max(0, 100 - total);
  return { score, color: score >= 70 ? 'green' : score >= 40 ? 'yellow' : 'red', flags, steps, nova: nova || null, noList: !text };
}

// Splits an ingredient list into pieces, marking the flagged ones.
export function markIngredients(text = '') {
  const hits = [];
  for (const f of FLAGS) {
    const re = new RegExp(f.re.source, 'gi');
    for (let m = re.exec(text); m; m = re.exec(text)) hits.push({ a: m.index, b: m.index + m[0].length, why: f.why });
  }
  const first = text.split(',').slice(0, 3).join(',');
  const sugar = first.match(/\bsugar\b/i);
  if (sugar) hits.push({ a: sugar.index, b: sugar.index + 5, why: 'One of the first 3 ingredients' });
  hits.sort((x, y) => x.a - y.a || y.b - x.b);
  const out = [];
  let at = 0;
  for (const h of hits) {
    if (h.a < at) continue;
    if (h.a > at) out.push({ text: text.slice(at, h.a) });
    out.push({ text: text.slice(h.a, h.b), why: h.why });
    at = h.b;
  }
  if (at < text.length) out.push({ text: text.slice(at) });
  return out;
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
