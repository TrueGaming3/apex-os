// Kitchen helpers: kitchen fractions, scaling, store aisles and grocery merging.
import { uid } from './util.js';

export const AISLES = [
  { key: 'produce', label: 'Produce' },
  { key: 'meat', label: 'Meat & seafood' },
  { key: 'dairy', label: 'Dairy & eggs' },
  { key: 'bakery', label: 'Bakery' },
  { key: 'pantry', label: 'Pantry' },
  { key: 'frozen', label: 'Frozen' },
  { key: 'spices', label: 'Spices & oils' },
  { key: 'other', label: 'Everything else' },
];
export const AISLE_KEYS = AISLES.map((a) => a.key);

export const UNITS = ['', 'tsp', 'tbsp', 'cup', 'oz', 'lb', 'g', 'ml', 'can', 'clove', 'pinch', 'slice', 'scoop', 'bunch', 'pouch', 'head', 'inch', 'package', 'handful', 'serving'];

// ---------- fractions ----------

const GLYPH = { 0.125: '⅛', 0.25: '¼', 0.333: '⅓', 0.375: '⅜', 0.5: '½', 0.625: '⅝', 0.667: '⅔', 0.75: '¾', 0.875: '⅞' };
const EIGHTHS = [0, 0.125, 0.25, 0.333, 0.375, 0.5, 0.625, 0.667, 0.75, 0.875, 1];
const QUARTERS = [0, 0.25, 0.5, 0.75, 1];
const HALVES = [0, 0.5, 1];

function nearest(x, steps) {
  return steps.reduce((best, s) => (Math.abs(s - x) < Math.abs(best - x) ? s : best), steps[0]);
}

export function frac(q, steps = EIGHTHS) {
  if (q == null || !Number.isFinite(q)) return '';
  let whole = Math.floor(q);
  let part = nearest(q - whole, steps);
  if (part === 1) {
    whole += 1;
    part = 0;
  }
  if (!whole && !part) return q > 0 ? GLYPH[steps[1]] || '¼' : '0';
  return `${whole || ''}${part ? GLYPH[part] : ''}`;
}

// ---------- units ----------

const VOL_TSP = { tsp: 1, tbsp: 3, cup: 48, ml: 0.2029 };
const WT_OZ = { oz: 1, lb: 16, g: 0.035274 };
const family = (u) => (u in VOL_TSP ? 'vol' : u in WT_OZ ? 'wt' : `u:${u || ''}`);

const PLURAL_UNITS = { cup: 'cups', can: 'cans', clove: 'cloves', pinch: 'pinches', slice: 'slices', scoop: 'scoops', bunch: 'bunches', pouch: 'pouches', head: 'heads', package: 'packages', handful: 'handfuls', serving: 'servings' };
export const unitLabel = (unit, qty) => (qty > 1 && PLURAL_UNITS[unit] ? PLURAL_UNITS[unit] : unit);

export function pluralize(word, qty) {
  if (!(qty > 1) || !word) return word;
  // Already plural, an "x or y" / "ears of corn" phrase, or a word with no plural.
  const bare = word.replace(/\([^)]*\)/g, '').split(',')[0].trim();
  if (/s$/i.test(bare) || /\b(of|or)\b/i.test(bare) || /(thyme|basil|bread|lettuce|bok choy|zucchini|parsley|cilantro|rosemary|mint|dill|sage|spinach|kale)$/i.test(bare)) return word;
  // Only the first noun phrase before a comma or parenthesis gets pluralized.
  const m = word.match(/^([^,(]*?)(\s*[,(].*)?$/);
  const head = m ? m[1] : word;
  const tail = m && m[2] ? m[2] : '';
  if (/(s|sh|ch|x)$/i.test(head)) return `${head}${/s$/i.test(head) ? '' : 'es'}${tail}`;
  if (/[^aeiou]y$/i.test(head)) return `${head.slice(0, -1)}ies${tail}`;
  if (/(potato|tomato|mango)$/i.test(head)) return `${head}es${tail}`;
  if (/leaf$/i.test(head)) return `${head.slice(0, -1)}ves${tail}`;
  return `${head}s${tail}`;
}

// Picks a friendlier unit after scaling (16 tsp -> ⅓ cup, 20 oz -> 1¼ lb).
export function tidy(qty, unit) {
  if (qty == null) return { qty, unit };
  if (unit === 'tsp' && qty >= 3) return tidy(qty / 3, 'tbsp');
  if (unit === 'tbsp' && qty >= 4) return { qty: qty / 16, unit: 'cup' };
  if (unit === 'tbsp' && qty < 1) return { qty: qty * 3, unit: 'tsp' };
  if (unit === 'cup' && qty < 0.25) return tidy(qty * 16, 'tbsp');
  if (unit === 'oz' && qty >= 16) return { qty: qty / 16, unit: 'lb' };
  if (unit === 'lb' && qty < 1) return { qty: qty * 16, unit: 'oz' };
  return { qty, unit };
}

function fmtQty(qty, unit) {
  if (qty == null) return '';
  if (unit === 'g' || unit === 'ml') return String(qty >= 20 ? Math.round(qty / 5) * 5 : Math.round(qty));
  if (unit === 'oz') return qty < 4 ? frac(qty, QUARTERS) : frac(qty, HALVES);
  if (unit === 'lb') return frac(qty, QUARTERS);
  if (!unit || ['can', 'clove', 'slice', 'scoop', 'bunch', 'pouch', 'head', 'package', 'handful'].includes(unit)) return qty >= 3 ? frac(qty, HALVES) : frac(qty, QUARTERS);
  return frac(qty, EIGHTHS);
}

// "1½ cups", "6 oz", "2" (for counts), "" when there's no amount.
export function fmtAmount(qty, unit, { tidyUp = false } = {}) {
  if (qty == null || qty === 0) return '';
  const t = tidyUp ? tidy(qty, unit) : { qty, unit };
  const q = fmtQty(t.qty, t.unit);
  const shown = parseFloat(t.qty) || 0;
  return t.unit ? `${q} ${unitLabel(t.unit, shown)}` : q;
}

// Notes like "about 3 breasts" or "makes 4 cups" describe the original amount,
// so they're dropped once the amount is scaled.
const scaledNote = (note = '') =>
  note
    .split(/;\s*|,\s*/)
    .filter((c) => c && !/\b(about|makes)\b/i.test(c))
    .join(', ');

export function scaleIngredient(ing, factor) {
  if (ing.qty == null || factor === 1) return { ...ing, amount: fmtAmount(ing.qty, ing.unit), name: pluralize(ing.item, ing.unit ? 1 : ing.qty) };
  const qty = ing.qty * factor;
  return { ...ing, qty, note: scaledNote(ing.note), amount: fmtAmount(qty, ing.unit, { tidyUp: true }), name: pluralize(ing.item, ing.unit ? 1 : qty) };
}

// ---------- recipe helpers ----------

// 1 -> "1 serving", 1.5 -> "1½ servings", 0.25 -> "¼ serving".
const Q_GLYPH = { 0.25: '¼', 0.5: '½', 0.75: '¾' };
export function servingText(q = 1) {
  const whole = Math.floor(q);
  const part = Math.round((q - whole) * 100) / 100;
  const num = `${whole || ''}${part ? Q_GLYPH[part] || `.${String(part).slice(2)}` : ''}` || '0';
  return `${num} ${q > 1 ? 'servings' : 'serving'}`;
}

export const isOut = (r) => r.prep === 'out';

export function ovenTemp(r) {
  const temps = (r.steps || []).map((s) => s.temp).filter(Boolean);
  return temps[0] || null;
}

// Per-serving macros scale with nothing: a serving is a serving.
export const macroLine = (r) => `${Math.round(r.kcal)} kcal, ${Math.round(r.p)} g protein`;

// ---------- store aisles ----------

const AISLE_WORDS = [
  ['frozen', /frozen|ice cream|\bice\b/],
  // Packaged snacks and drinks first: "sour cream and onion chips" isn't dairy,
  // produce or a spice.
  ['pantry', /\bchips?\b|crisps|pringles|doritos|cheetos|popcorn|pretzel|tortilla chip|cracker|cookies\b|granola|(protein|snack|energy|candy) bar|\bcandy\b|gumm(y|ies)|trail mix|jerky|\bsoda\b|\bcola\b|energy drink|sports drink/],
  ['pantry', /peanut butter|almond butter|nut butter|coconut milk|broth|\bstock\b|crushed tomato|diced tomato|tomato sauce|tomato paste|canned|noodle|pasta|tuna in|chicken in/],
  ['meat', /chicken|beef|steak|sirloin|turkey|pork|bacon|sausage|ham\b|lamb|salmon|tuna steak|cod|tilapia|shrimp|fish|scallop|crab|ground meat|mince/],
  ['dairy', /\beggs?\b|egg white|milk|yogurt|yoghurt|cheese|feta|parmesan|mozzarella|cottage|butter|cream|kefir/],
  ['bakery', /bread|sourdough|bagel|bun\b|buns|tortilla|wrap|pita|naan|roll\b|rolls|croissant|muffin/],
  ['spices', /\boil\b|olive oil|avocado oil|vinegar|salt|pepper flakes|black pepper|cumin|paprika|chili powder|oregano|cinnamon|turmeric|garlic powder|onion powder|dill|thyme|rosemary|basil|seasoning|spice|nutmeg|cayenne|bay lea/],
  ['produce', /lettuce|spinach|kale|greens|salad|arugula|broccoli|cauliflower|carrot|celery|onion|garlic|ginger|pepper|tomato|potato|zucchini|squash|cucumber|asparagus|green bean|mushroom|avocado|lemon|lime|orange|apple|banana|berr|grape|pineapple|mango|peach|pear|herb|cilantro|parsley|scallion|tofu|fruit|vegetable|veggie/],
  ['pantry', /rice|pasta|noodle|oat|quinoa|lentil|bean|chickpea|flour|sugar|honey|syrup|peanut butter|almond butter|nut|almond|walnut|seed|tahini|sauce|salsa|soy|tamari|broth|stock|can\b|canned|tuna|protein powder|whey|cereal|cracker|coffee|tea|chocolate|jam/],
];

export function guessAisle(name = '') {
  const n = name.toLowerCase();
  for (const [aisle, re] of AISLE_WORDS) if (re.test(n)) return aisle;
  return 'other';
}

// ---------- grocery merging ----------

export const groceryKey = (name = '') =>
  name
    .toLowerCase()
    .replace(/\(.*?\)/g, '')
    // "boneless, skinless chicken thighs" is the thighs, not "boneless".
    .replace(/^((?:boneless|skinless|bone-in|skin-on)),\s*/, '$1 ')
    .replace(/,.*$/, '')
    .replace(/[^a-z\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/(ies)$/, 'y')
    .replace(/(oes)$/, 'o')
    .replace(/([^s])s$/, '$1');

function mergeAmount(amounts, qty, unit) {
  if (qty == null || qty === 0) return amounts;
  const fam = family(unit);
  const hit = amounts.find((a) => family(a.unit) === fam);
  if (!hit) return [...amounts, { qty, unit }];
  let add = qty;
  if (hit.unit !== unit) {
    if (fam === 'vol') add = (qty * VOL_TSP[unit]) / VOL_TSP[hit.unit];
    else if (fam === 'wt') add = (qty * WT_OZ[unit]) / WT_OZ[hit.unit];
  }
  return amounts.map((a) => (a === hit ? { ...a, qty: a.qty + add } : a));
}

// Converts between units of the same kind (tsp/tbsp/cup/ml, oz/lb/g); null if they don't mix.
export function convert(qty, from, to) {
  if (from === to) return qty;
  if (from in VOL_TSP && to in VOL_TSP) return (qty * VOL_TSP[from]) / VOL_TSP[to];
  if (from in WT_OZ && to in WT_OZ) return (qty * WT_OZ[from]) / WT_OZ[to];
  return null;
}

export const groceryAmount = (g) => (g.amounts || []).map((a) => fmtAmount(a.qty, a.unit, { tidyUp: true })).filter(Boolean).join(' + ');

// Adds a recipe's ingredients (scaled) to the grocery list, merging duplicates
// into one line. Returns how many lines were added or updated.
// skip(ing, qty) returning true leaves an ingredient off (e.g. it is already in
// the pantry). Returning { qty } adds only that much (the pantry has some).
export function addIngredientsToGrocery(draft, ingredients, recipeName, factor = 1, skip = null) {
  let n = 0;
  for (const ing of ingredients) {
    if (ing.have) continue;
    const need = ing.qty == null ? null : ing.qty * factor;
    const s = skip ? skip(ing, need) : false;
    if (s === true) continue;
    const key = groceryKey(ing.item);
    if (!key) continue;
    const qty = s && typeof s === 'object' && s.qty != null ? s.qty : need;
    const existing = draft.grocery.find((g) => !g.checked && (g.key || groceryKey(g.name)) === key);
    if (existing) {
      existing.key = key;
      existing.amounts = mergeAmount(existing.amounts || [], qty, ing.unit);
      existing.sources = Array.from(new Set([...(existing.sources || (existing.source && existing.source !== 'manual' ? [existing.source] : [])), recipeName]));
      if (!existing.aisle) existing.aisle = ing.aisle || guessAisle(ing.item);
    } else {
      draft.grocery.push({
        id: uid(),
        name: ing.item.replace(/\s*\(.*?\)\s*/g, ' ').trim(),
        key,
        amounts: mergeAmount([], qty, ing.unit),
        aisle: AISLE_KEYS.includes(ing.aisle) ? ing.aisle : guessAisle(ing.item),
        checked: false,
        source: recipeName,
        sources: [recipeName],
      });
    }
    n++;
  }
  return n;
}

// ---------- screen wake lock (keeps the phone awake in cook mode) ----------

export function keepAwake() {
  let lock = null;
  let stopped = false;
  const request = async () => {
    try {
      if (!stopped && document.visibilityState === 'visible' && navigator.wakeLock?.request) lock = await navigator.wakeLock.request('screen');
    } catch {
      lock = null;
    }
  };
  const onVis = () => document.visibilityState === 'visible' && request();
  request();
  document.addEventListener('visibilitychange', onVis);
  return () => {
    stopped = true;
    document.removeEventListener('visibilitychange', onVis);
    try {
      lock?.release?.();
    } catch {
      /* already released */
    }
  };
}
