// Turns the short recipe notes in this folder into full recipe objects with the
// same shape as the starter recipes in ../meals.js, so the recipe sheet, cook
// mode, grocery list and meal plan all work on them unchanged.
//
// Ingredients are written as text: "1½ lb chicken-thigh, trimmed" means qty 1.5,
// unit lb, key chicken-thigh (from ing.js), note "trimmed". "key=shown name"
// changes the name on the list. Macros per serving are added up from ing.js.
//
// Steps: st(text, meta, done, tip). meta is a short code: heat (high, medhigh,
// med, medlow, low), oven temp (o425), minutes for a timer (8m) and a timer
// label after # ("med 8m #Onions").
import { ING } from './ing.js';

const UNITS = new Set(['tsp', 'tbsp', 'cup', 'oz', 'lb', 'g', 'ml', 'can', 'clove', 'pinch', 'slice', 'scoop', 'bunch', 'pouch', 'head', 'inch', 'package', 'handful', 'jar', 'pint', 'sprig']);
const FIXED = { lb: 453.6, oz: 28.35, g: 1, ml: 1 };
// Light, chopped things (herbs) measured by the spoon when ing.js has no better number.
const SPOON = { pinch: 0.3, tsp: 2, tbsp: 6, cup: 60, sprig: 1 };
const HEAT = { high: 'High', medhigh: 'Medium-high', med: 'Medium', medlow: 'Medium-low', low: 'Low' };
const GLYPHS = { '½': 0.5, '¼': 0.25, '¾': 0.75, '⅓': 1 / 3, '⅔': 2 / 3, '⅛': 0.125 };

function num(s) {
  if (!s) return NaN;
  let m = s.match(/^(\d+)?([½¼¾⅓⅔⅛])$/);
  if (m) return (+m[1] || 0) + GLYPHS[m[2]];
  m = s.match(/^(\d+)\/(\d+)$/);
  if (m) return +m[1] / +m[2];
  return /^\d+(\.\d+)?$/.test(s) ? +s : NaN;
}

export function ing(text) {
  const [head, ...rest] = text.split(',');
  const note = rest.join(',').trim();
  const words = head.trim().split(/\s+/);
  let qty = num(words[0]);
  if (Number.isFinite(qty)) words.shift();
  else qty = null;
  let unit = '';
  if (qty != null && UNITS.has(words[0])) unit = words.shift();
  let [key, shown] = words.join(' ').split('=');
  if (!ING[key] && ING[`${key}s`]) key = `${key}s`;
  else if (!ING[key] && ING[key.replace(/s$/, '')]) key = key.replace(/s$/, '');
  const row = ING[key];
  if (!row) throw new Error(`Unknown ingredient "${key}" in "${text}"`);
  const out = { qty, unit, item: shown || row[0], aisle: row[1], note, key };
  if (row[7].includes('K')) out.have = true;
  return out;
}

export function st(text, meta = '', done = '', tip = '') {
  const s = { text, min: 0, label: '', heat: '', temp: '', done, tip, learn: null };
  const [codes, label] = meta.split('#');
  for (const c of codes.trim().split(/\s+/).filter(Boolean)) {
    if (HEAT[c]) s.heat = HEAT[c];
    else if (/^o\d+$/.test(c)) s.temp = `${c.slice(1)}°F`;
    else if (/^\d+(\.\d+)?m$/.test(c)) s.min = +c.slice(0, -1);
    else throw new Error(`Bad step code "${c}"`);
  }
  if (label) s.label = label.trim();
  else if (s.min) s.label = text.split(/[.,]/)[0].slice(0, 24);
  return s;
}

// Explained the first time each one shows up in a recipe.
const LEARN = [
  [/\bdic(e|ed|ing)\b/i, 'Dice', 'Cut into small, even cubes so every piece cooks at the same speed.'],
  [/\bminc(e|ed|ing)\b/i, 'Mince', 'Chop as small as you can, almost to a paste. A garlic press works too.'],
  [/\bsaut(é|e)\b/i, 'Sauté', 'Cook small pieces in a little fat over medium to medium-high heat, stirring now and then. Say it "saw-tay".'],
  [/\bsimmer/i, 'Simmer', 'Small, lazy bubbles break the surface every second or two. If it is bubbling hard, turn the heat down.'],
  [/\b(rolling )?boil\b/i, 'Boil', 'Big bubbles all over the surface that don’t stop when you stir.'],
  [/\bsear/i, 'Sear', 'Brown the outside of meat in a very hot pan without moving it. That crust is where the flavor is.'],
  [/\bdeglaz/i, 'Deglaze', 'Pour liquid into a hot pan and scrape up the brown bits stuck to the bottom. They melt into the sauce.'],
  [/\bwhisk/i, 'Whisk', 'Stir fast with a whisk or fork so everything blends smoothly.'],
  [/\bfold (in|it in|them in|the \w+ into)\b|\bgently fold/i, 'Fold', 'Gently lift and turn the mixture with a spatula instead of stirring hard, so it stays light.'],
  [/\bmarinat/i, 'Marinate', 'Let food sit in a seasoned liquid so the flavor soaks in. Keep it in the fridge while it does.'],
  [/\blet (it|them|the \w+) rest\b|\brest (for|on|while)\b/i, 'Rest', 'Leave cooked meat on a plate or board for a few minutes before cutting. The juices settle back in instead of running out.'],
  [/\bpat\b.*\bdry\b/i, 'Pat dry', 'Press paper towels on the surface to soak up moisture. Dry food browns; wet food steams.'],
  [/\bdredg/i, 'Dredge', 'Roll food in flour or crumbs until it is coated all over, then shake off the extra.'],
  [/\bbroil/i, 'Broil', 'The oven heats from the top only, like an upside-down grill. Food can burn in a minute, so stay close.'],
  [/\bzest/i, 'Zest', 'The colored outer skin of a lemon or lime, grated finely. Stop before the bitter white layer.'],
  [/\bcaramelize/i, 'Caramelize', 'Cook slowly until the natural sugars turn golden brown and sweet.'],
  [/\brender/i, 'Render', 'Cook fatty meat slowly so the fat melts out and the meat crisps.'],
  [/\bbast(e|ing)\b/i, 'Baste', 'Spoon hot butter or juices over food while it cooks.'],
  [/\bknead/i, 'Knead', 'Push the dough away with the heel of your hand, fold it back, turn it, and repeat.'],
  [/\bpreheat/i, 'Preheat', 'Turn the oven or air fryer on ahead of time so it is fully hot when the food goes in. Most ovens beep when ready.'],
  [/\bshred/i, 'Shred', 'Pull cooked meat apart into thin strands with two forks.'],
  [/\bal dente\b/i, 'Al dente', 'Pasta that is cooked through but still has a little bite in the center. Taste a piece to check.'],
  [/\bblanch/i, 'Blanch', 'Cook vegetables briefly in boiling water, then cool them fast so they stay bright and crisp.'],
  [/\bthermometer\b/i, 'Instant-read thermometer', 'A probe you push into the thickest part of the meat. It is the surest way to know it is done and safe. About $15.'],
  [/\bslurry\b/i, 'Slurry', 'Cornstarch stirred into cold water. Added to a simmering sauce, it thickens it in seconds.'],
  [/\bscor(e|ing)\b/i, 'Score', 'Make shallow cuts across the surface so flavor gets in and it cooks evenly.'],
  [/\bpound\b/i, 'Pound', 'Flatten meat to an even thickness by tapping it with a rolling pin or heavy pan, between two sheets of plastic wrap.'],
  [/\bflakes? easily\b/i, 'Flakes easily', 'Press the thickest part with a fork. Cooked fish separates into layers instead of looking glassy.'],
  [/\bsmoke point|shimmer/i, 'Shimmering oil', 'Hot oil moves in faint ripples on the surface. That means it is ready for food.'],
  [/\breduce[sd]? by\b|\buntil (it is |it’s )?reduced\b/i, 'Reduce', 'Simmer a liquid uncovered so some water steams off and it gets thicker and stronger.'],
  [/\btoast(ed)?\b.*\b(nuts|seeds|spices)\b|\b(nuts|seeds|spices)\b.*\btoast/i, 'Toast', 'Heat in a dry pan until fragrant and a shade darker. It only takes a minute or two, so keep stirring.'],
  [/\bdeep[- ]fry|\b350°F oil|\bfrying oil\b/i, 'Frying safely', 'Use a heavy pot no more than half full of oil, keep a lid nearby, and never add water. If the oil smokes, turn the heat down.'],
];

function addLearn(steps) {
  const used = new Set();
  for (const s of steps) {
    if (s.learn) continue;
    for (const [re, term, text] of LEARN) {
      if (used.has(term) || !re.test(`${s.text} ${s.done}`)) continue;
      used.add(term);
      s.learn = [term, text];
      break;
    }
  }
}

const grams = (i) => {
  const row = ING[i.key];
  if (i.qty == null) return 0;
  const per = FIXED[i.unit] ?? row[6][i.unit] ?? SPOON[i.unit];
  if (per == null) throw new Error(`No grams for "${i.unit || 'each'}" of ${i.key}`);
  // Frying oil mostly stays in the pot. About a tenth soaks in.
  const eaten = /for (deep )?frying/i.test(i.note) ? 0.1 : /for (the )?pan|to coat the pan|for greasing/.test(i.note) ? 0.5 : 1;
  return i.qty * per * eaten;
};

// Breading and batter: about half of what goes in the bowls ends up on the food.
const COATING = /^(flour|cornmeal|panko|breadcrumbs|cornstarch|potato-starch|rice-flour|beer|buttermilk|club-soda|shredded-coconut)$/;
export function macros(ings, servings, coated = false) {
  const t = { kcal: 0, p: 0, c: 0, f: 0 };
  for (const i of ings) {
    const g = (grams(i) / 100) * (coated && COATING.test(i.key) ? 0.5 : 1);
    const row = ING[i.key];
    t.kcal += row[2] * g;
    t.p += row[3] * g;
    t.c += row[4] * g;
    t.f += row[5] * g;
  }
  return { kcal: Math.round(t.kcal / servings / 5) * 5, p: Math.round(t.p / servings), c: Math.round(t.c / servings), f: Math.round(t.f / servings) };
}

const flags = (i) => ING[i.key][7];
export const STEAK = new Set(['ribeye', 'ny-strip', 'sirloin', 'flank', 'skirt', 'filet', 'flat-iron', 'tri-tip', 'shaved-steak']);
const CHICKEN = /^(chicken-(breast|thigh|thigh-bone|wings|drumsticks|tenders)|ground-chicken|rotisserie-chicken|ground-turkey|duck-breast|chicken-liver)$/;
const PORK_LAMB = /^(pork-(?!rinds)|baby-back|ground-pork|italian-sausage|smoked-sausage|chorizo|ham$|lamb-|ground-lamb)/;
const SEA = /^(salmon|cod|tilapia|halibut|mahi-mahi|catfish|tuna-steak|sushi-(?:salmon|tuna)|shrimp|scallops|crab-meat|squid|mussels|clams|canned-tuna|canned-salmon|smoked-salmon|sardines|lobster-tail)/;
const NOT_EXOTIC = new Set(['Mediterranean', 'American', 'Southern', 'Tex-Mex', 'Italian', 'Italian-American', 'Mexican', 'French', 'British', 'Cajun', 'Classic', 'Diner', 'Canadian', 'German']);

// Beans, grains, potatoes and sugar rule out keto even when a big batch spreads them thin.
const KETO_BLOCK = /^(chickpeas|(?!green-)[a-z-]*beans|rice|[a-z-]*-rice|[a-z-]*potato(es)?|sugar|brown-sugar|honey|maple-syrup|flour|[a-z-]*tortilla|bread|[a-z-]*pasta|spaghetti|oats)$/;
export function dietTags(ings, m, o = {}) {
  const fs = ings.map(flags);
  const has = (c) => fs.some((f) => f.includes(c));
  const tags = [];
  const veg = !has('M') && !has('F');
  if (veg) tags.push('vegetarian');
  if (veg && !has('D') && !has('E') && !has('H')) tags.push('vegan');
  if (!has('D')) tags.push('dairy-free');
  if (!has('G')) tags.push('gluten-free');
  if (fs.every((f) => f.includes('C'))) tags.push('carnivore');
  const fatPct = m.kcal ? (m.f * 9) / m.kcal : 0;
  const starchy = ings.some((i) => KETO_BLOCK.test(i.key));
  if (m.c <= 12 && fatPct >= 0.45 && !o.sweet && !starchy) tags.push('keto');
  if (m.c <= 25) tags.push('low-carb');
  if (m.p >= 30 || (m.kcal && (m.p * 4) / m.kcal >= 0.3 && m.p >= 20)) tags.push('high-protein');
  if (!o.fried && !o.sweet && m.kcal <= 650 && m.p >= 20 && fatPct <= 0.42) tags.push('healthy');
  return tags;
}

export const slug = (s) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

// The same ingredient used twice (salt for the meat and for the side) becomes one line.
function mergeIng(list) {
  const out = [];
  for (const i of list) {
    const twin = i.key !== 'water' && out.find((x) => x.key === i.key && x.unit === i.unit && x.item === i.item && x.qty != null && i.qty != null);
    if (!twin) {
      out.push({ ...i });
      continue;
    }
    twin.qty = Math.round((twin.qty + i.qty) * 1000) / 1000;
    if (i.note && !twin.note.includes(i.note)) twin.note = twin.note ? `${twin.note}; ${i.note}` : i.note;
  }
  return out;
}

// How a dish holds up when you cook it ahead: days in the fridge, months in
// the freezer (0 = don't), how to reheat, and a prep grade:
// great (tastes just as good on day 4), good (fine for 2-3 days), fresh (eat it now).
const SAUCY = /soups|slow-cooker/;
function inferStore(o, cats, keys) {
  const c = [...cats].join(' ');
  const raw = keys.some((k) => /^sushi-(salmon|tuna)|smoked-salmon/.test(k));
  const fish = cats.has('seafood');
  if (raw) return { prep: 'fresh', fridge: 1, freeze: 0, reheat: 'Eat cold. Raw fish is a same-day food.' };
  if (o.fried) return { prep: 'fresh', fridge: 2, freeze: 1, reheat: 'Reheat in the air fryer at 400°F for 4 to 5 minutes (or the oven at 425°F for 8) so it crisps back up. The microwave makes it soggy.' };
  if (o.sweet) return { prep: 'good', fridge: 4, freeze: 2, reheat: 'Eat at room temperature or cold.' };
  if (cats.has('drinks')) return { prep: 'fresh', fridge: 1, freeze: 0, reheat: 'Best right after blending. Freeze the fruit in prep bags to blend fast later.' };
  if (SAUCY.test(c)) return { prep: 'great', fridge: 4, freeze: 3, reheat: 'Microwave covered for 2 to 3 minutes, stirring halfway, or warm in a pot with a splash of water.' };
  if (cats.has('salads')) return { prep: 'good', fridge: 3, freeze: 0, reheat: 'Pack the dressing and wet toppings separately and add them when you eat, so it stays crisp.' };
  if (fish) return { prep: 'good', fridge: 3, freeze: 0, reheat: 'Microwave at half power for 1 to 2 minutes so it doesn’t dry out, or eat it cold over greens.' };
  if (cats.has('steak')) return { prep: 'good', fridge: 3, freeze: 2, reheat: 'Slice it first, then warm gently: microwave at half power for 1 minute, or 1 minute in a hot skillet. Full power turns it gray and tough.' };
  if (cats.has('breakfast')) return { prep: 'good', fridge: 3, freeze: 1, reheat: 'Microwave for 45 to 60 seconds.' };
  if (cats.has('pasta')) return { prep: 'good', fridge: 3, freeze: 2, reheat: 'Add a splash of water and microwave covered for 2 minutes, stirring halfway.' };
  return { prep: 'great', fridge: 4, freeze: 2, reheat: 'Microwave covered for 2 minutes, or warm in a skillet with a splash of water.' };
}
const storeText = (s) => `${s.prep === 'fresh' ? 'Best eaten fresh. ' : ''}Keeps ${s.fridge} ${s.fridge === 1 ? 'day' : 'days'} in a sealed container in the fridge${s.freeze ? ` and ${s.freeze} ${s.freeze === 1 ? 'month' : 'months'} in the freezer` : ''}. ${s.reheat}`;

// o: { name, blurb, cuisine, cats, servings, minutes, ing: [text], steps: [st()], equipment, keeps, fried, sweet }
export function make(o) {
  const ingredients = mergeIng(o.ing.map((x) => (typeof x === 'string' ? ing(x) : x)));
  const servings = o.servings || 2;
  const m = macros(ingredients, servings, o.coated);
  const tags = dietTags(ingredients, m, o);
  const keys = ingredients.map((i) => i.key);
  const cats = new Set(o.cats || []);
  if (keys.some((k) => STEAK.has(k)) && !o.noSteak) cats.add('steak');
  if (keys.some((k) => CHICKEN.test(k)) && !cats.has('breakfast')) cats.add('chicken');
  if (keys.some((k) => SEA.test(k))) cats.add('seafood');
  if (keys.some((k) => PORK_LAMB.test(k)) && !cats.has('breakfast')) cats.add('pork-lamb');
  for (const t of ['keto', 'carnivore', 'healthy', 'vegetarian']) if (tags.includes(t) && !(t === 'healthy' && o.sweet)) cats.add(t);
  if (o.fried) cats.add('fried');
  if (o.cuisine && !NOT_EXOTIC.has(o.cuisine)) cats.add('exotic');
  if ((o.minutes || 0) <= 20) cats.add('quick');
  const store = { ...inferStore(o, cats, keys), ...(o.store || {}) };
  if (store.prep === 'great') cats.add('meal-prep');
  const steps = o.steps.map((s) => ({ ...s }));
  addLearn(steps);
  return {
    id: `lib-${o.id || slug(o.name)}`,
    name: o.name,
    blurb: o.blurb || '',
    cuisine: o.cuisine || 'American',
    cats: [...cats],
    prep: (o.minutes || 0) <= 15 ? 'quick' : servings >= 4 && o.keeps ? 'batch' : 'cook',
    minutes: o.minutes,
    servings,
    ...m,
    tags,
    equipment: o.equipment || [],
    ingredients: ingredients.map(({ key, ...rest }) => rest),
    steps,
    order: [],
    keeps: storeText(store),
    store,
    level: o.level || (steps.length > 12 || o.fried ? 'Takes some care' : steps.length > 8 ? 'Easy' : 'Very easy'),
    builtIn: true,
    library: true,
  };
}

// A short, readable name for an ingredient line, for use inside step text:
// "2 tbsp soy-sauce" -> "soy sauce", "1 lime, juiced" -> "lime juice".
const SHORT = { 'chili-garlic': 'chili garlic sauce', pepper: 'black pepper', 'cider-vinegar': 'vinegar', 'red-wine-vinegar': 'vinegar', 'sesame-oil': 'sesame oil', 'olive-oil': 'olive oil', 'vegetable-oil': 'oil', 'greek-yogurt': 'yogurt', 'fish-sauce': 'fish sauce', 'tomato-paste': 'tomato paste' };
export function shortName(text) {
  const i = ing(text);
  const key = text.split(',')[0].trim().split(/\s+/).find((w) => ING[w.split('=')[0]])?.split('=')[0] || '';
  if (/juiced/.test(i.note) && /lemon|lime|orange/.test(key)) return `${key} juice`;
  if (/zest/.test(i.note) && /lemon|lime|orange/.test(key)) return `${key} zest`;
  if (text.includes('=')) return i.item.replace(/\s*\(.*\)/, '');
  return SHORT[key] || key.replace(/-/g, ' ');
}
export const listText = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
