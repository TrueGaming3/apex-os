// Ingredient swaps: what works when you don't have something, how much to use,
// and how the macros move. Foods are keys of the library's ingredient table
// (data/library/ing.js), which loads with the recipe library.
//
// A swap you pick is saved in state.recipeSwaps[recipeId][ingredient name] =
// { item, qty, unit, aisle, note, d: { kcal, p, c, f } per serving }. It carries its own
// numbers, so applying it never needs the table. findRecipe() applies it, so the
// recipe, cook mode, prep session, week plan and grocery list all agree.
import { pantryMatches } from './pantry.js';
import { addIngredientsToGrocery, convert, groceryKey } from './kitchen.js';
import { ingTable } from './ingTable.js';

const G = { g: 1, oz: 28.3495, lb: 453.592 };
const VOL = { tsp: 1, tbsp: 3, cup: 48, ml: 0.2029 };
const SAUTE = 'Cooks the same way. Cook it to 165°F inside.';
const HERB = 'Different flavor, same freshness. Add it at the end.';

// key: [[swap key, how much of it per 1 of the original, what to know, special]]
// special 'dried': fresh herb -> dried spoonfuls. 'clove': garlic cloves -> powder.
const SWAPS = {
  'chicken-thigh': [['chicken-breast', 1, 'Leaner, so it dries out faster. Take it off the heat at 165°F.'], ['ground-turkey', 1, SAUTE], ['pork-tenderloin', 1, 'Slice it thin. Done at 145°F, then rest 3 minutes.'], ['tofu-firm', 1, 'Press it dry first. It only needs browning.']],
  'chicken-breast': [['chicken-thigh', 1, 'Juicier and harder to overcook. A few minutes longer, to 165°F.'], ['chicken-tenders', 1, 'Thinner, so check it a few minutes early. 165°F.'], ['pork-tenderloin', 1, 'Done at 145°F, then rest 3 minutes.'], ['tofu-firm', 1, 'Press it dry first. It only needs browning.']],
  'chicken-tenders': [['chicken-breast', 1, 'Cut it into strips. 165°F inside.'], ['shrimp', 1, 'Cooks in 2 to 3 minutes a side.']],
  'ground-beef': [['ground-beef-lean', 1, 'Leaner. Add a little oil to the pan.'], ['ground-turkey', 1, 'Milder. Cook it to 165°F.'], ['ground-pork', 1, 'Richer. Cook it to 160°F.']],
  'ground-beef-lean': [['ground-beef', 1, 'Fattier. Drain the pan after browning.'], ['ground-turkey', 1, 'Milder. Cook it to 165°F.']],
  'ground-turkey': [['ground-chicken', 1, SAUTE], ['ground-beef-lean', 1, 'Cook it to 160°F.']],
  'ground-chicken': [['ground-turkey', 1, SAUTE]],
  'ground-pork': [['ground-turkey', 1, 'Leaner. Cook it to 165°F.'], ['ground-beef', 1, 'Cook it to 160°F.']],
  sirloin: [['flank', 1, 'Slice it thin, across the lines in the meat.'], ['ny-strip', 1, 'Fattier, so a little richer.']],
  flank: [['skirt', 1, 'Thinner, so it cooks faster.'], ['sirloin', 1, 'Slice it thin, across the lines in the meat.']],
  skirt: [['flank', 1, 'Thicker, so give it a few more minutes.'], ['sirloin', 1, 'Slice it thin.']],
  ribeye: [['ny-strip', 1, 'Leaner. Cook it the same way.'], ['sirloin', 1, 'Leaner. Pull it off a little early.']],
  'ny-strip': [['ribeye', 1, 'Fattier. Cook it the same way.'], ['sirloin', 1, 'Leaner. Pull it off a little early.']],
  'pork-chops': [['pork-chops-boneless', 1, 'Thinner, so check early. 145°F, then rest 3 minutes.'], ['chicken-breast', 1, 'Cook it to 165°F.']],
  'pork-chops-boneless': [['chicken-breast', 1, 'Cook it to 165°F.'], ['pork-tenderloin', 1, 'Slice it into rounds. 145°F.']],
  'pork-tenderloin': [['chicken-breast', 1, 'Cook it to 165°F.'], ['pork-chops-boneless', 1, '145°F, then rest 3 minutes.']],
  bacon: [['prosciutto', 1, 'Crisps faster, so watch it.'], ['ham', 1, 'Leaner. Brown it in a little oil.']],
  'italian-sausage': [['ground-pork', 1, 'Add a pinch of Italian seasoning and salt.'], ['smoked-sausage', 1, 'Already cooked, so it only needs browning.']],
  'smoked-sausage': [['italian-sausage', 1, 'Raw, so cook it to 160°F first.'], ['ham', 1, 'Leaner. It only needs browning.']],
  salmon: [['cod', 1, 'Leaner and flakier. A few minutes faster.'], ['mahi-mahi', 1, 'Firmer and milder. Cook it the same way.']],
  cod: [['tilapia', 1, 'Thinner, so it cooks faster.'], ['halibut', 1, 'Thicker. Give it a few more minutes.']],
  tilapia: [['cod', 1, 'Thicker. Give it a few more minutes.'], ['catfish', 1, 'Cook it the same way.']],
  halibut: [['cod', 1, 'Cook it the same way.'], ['mahi-mahi', 1, 'Cook it the same way.']],
  shrimp: [['scallops', 1, 'Sear 2 minutes a side.'], ['chicken-breast', 1, 'Cut it small and cook it to 165°F.']],
  'tofu-firm': [['tempeh', 1, 'Nuttier and firmer. No pressing needed.'], ['chickpeas', 1, 'Already cooked. Add them at the end.']],

  'sour-cream': [['greek-yogurt', 1, 'Same tang, more protein. Stir it in off the heat.'], ['cottage-cheese', 1, 'Blend it smooth first.']],
  'greek-yogurt': [['sour-cream', 1, 'Richer, with less protein.'], ['cottage-cheese', 1, 'Blend it smooth first.']],
  'heavy-cream': [['half-and-half', 1, 'Lighter. Don’t let it boil. It won’t whip.'], ['evaporated-milk', 1, 'Good in sauces and soups. It won’t whip.'], ['coconut-milk', 1, 'Dairy-free, with a light coconut taste.']],
  'half-and-half': [['heavy-cream', 0.5, 'Use half, and top it up with the same amount of water or milk.'], ['evaporated-milk', 1, 'Good in sauces and soups.'], ['milk', 1, 'Thinner sauce.']],
  buttermilk: [['milk', 1, 'Add 1 tbsp lemon juice or vinegar per cup and wait 5 minutes.'], ['greek-yogurt', 0.75, 'Thin it with a splash of water or milk.']],
  milk: [['almond-milk', 1, 'Dairy-free and thinner.'], ['half-and-half', 0.5, 'Use half, and top it up with the same amount of water.']],
  'cream-cheese': [['mascarpone', 1, 'Milder and richer.'], ['goat-cheese', 1, 'Tangier.'], ['greek-yogurt', 1, 'Lighter and looser. Fine in dips and sauces, not in baking.']],
  cheddar: [['monterey-jack', 1, 'Milder. Melts better.'], ['mexican-cheese', 1, 'Melts the same.'], ['mozzarella', 1, 'Milder and stretchier.']],
  mozzarella: [['provolone', 1, 'A bit sharper. Weigh it, or tear up slices.', 'weight'], ['monterey-jack', 1, 'Melts the same.']],
  'monterey-jack': [['mozzarella', 1, 'Melts the same.'], ['cheddar', 1, 'Sharper.']],
  'pepper-jack': [['monterey-jack', 1, 'Add a pinch of red pepper flakes for the heat.'], ['cheddar', 1, 'Sharper, not spicy.']],
  'mexican-cheese': [['cheddar', 1, 'Melts the same.'], ['monterey-jack', 1, 'Milder.']],
  parmesan: [['nutritional-yeast', 1, 'Dairy-free, savory and cheesy.'], ['feta', 1, 'Saltier. It softens instead of melting.']],
  feta: [['goat-cheese', 1, 'Creamier and tangy.'], ['cotija', 1, 'Salty and crumbly.']],
  cotija: [['feta', 1, 'Tangier, same crumble.'], ['parmesan', 1, 'Drier and saltier.']],
  'goat-cheese': [['feta', 1, 'Saltier and firmer.'], ['cream-cheese', 1, 'Milder.']],
  ricotta: [['cottage-cheese', 1, 'Blend it if you want it smooth.']],
  'cottage-cheese': [['ricotta', 1, 'Creamier, with less protein.'], ['greek-yogurt', 1, 'Smoother and tangier.']],
  butter: [['ghee', 1, 'Fine for cooking and searing.'], ['olive-oil', 0.75, 'For cooking, not for baking.']],

  rice: [['jasmine-rice', 1, 'Use the package’s water and time.'], ['brown-rice', 1, 'Takes about 45 minutes and more water.'], ['quinoa', 1, 'Rinse it. 15 minutes in 2 parts water.'], ['riced-cauliflower', 2, 'Low carb. Cook it 5 minutes in the pan and skip the water.']],
  'jasmine-rice': [['rice', 1, 'Use the package’s water and time.'], ['basmati-rice', 1, 'Less sticky.'], ['riced-cauliflower', 2, 'Low carb. Cook it 5 minutes in the pan and skip the water.']],
  'basmati-rice': [['jasmine-rice', 1, 'Stickier.'], ['rice', 1, 'Use the package’s water and time.']],
  'brown-rice': [['rice', 1, 'Faster: about 18 minutes, with less water.'], ['quinoa', 1, 'Rinse it. 15 minutes in 2 parts water.']],
  'sushi-rice': [['jasmine-rice', 1, 'Less sticky, but close.']],
  'arborio-rice': [['sushi-rice', 1, 'Short grain, so it still turns creamy.']],
  quinoa: [['rice', 1, 'Use the package’s water and time.'], ['couscous', 1, 'Ready in 5 minutes. Contains gluten.']],
  couscous: [['quinoa', 1, 'Rinse it. 15 minutes in 2 parts water.'], ['orzo', 1, 'Boil it like pasta.']],
  pasta: [['egg-noodles', 1, 'Cooks faster. Follow the package.'], ['zucchini', 1.5, 'Low carb. Peel it into ribbons and cook 2 minutes.', 'weight']],
  'rice-noodles': [['lo-mein', 1, 'Boil it. Contains gluten.'], ['vermicelli', 1, 'Thinner, so soak it for less time.']],
  'lo-mein': [['pasta', 1, 'Spaghetti works best.'], ['ramen', 1, 'Toss the flavor packet.']],
  panko: [['breadcrumbs', 0.75, 'Finer, and already seasoned.'], ['pork-rinds', 1, 'No carbs. Crush them fine.']],
  breadcrumbs: [['panko', 1.25, 'Crunchier. Add a pinch of Italian seasoning.'], ['oats', 1, 'Pulse them in a blender first.']],
  tortilla: [['corn-tortilla', 2, 'Smaller, so use two for each one. Warm them first.', 'count'], ['pita', 1, 'Thicker.', 'count']],
  'corn-tortilla': [['tortilla', 0.5, 'Larger, so one replaces two. Contains gluten.', 'count']],
  bun: [['brioche-bun', 1, 'Softer and sweeter.', 'count'], ['bread', 2, 'Two slices for each bun. Toast them.', 'count']],
  'brioche-bun': [['bun', 1, 'Toast it with a little butter.', 'count']],
  naan: [['pita', 1, 'Thinner. Warm it first.', 'count'], ['tortilla', 1, 'Thinner still.', 'count']],
  pita: [['naan', 1, 'Thicker and softer.', 'count'], ['tortilla', 1, 'Thinner.', 'count']],

  'black-beans': [['pinto-beans', 1, 'Creamier.'], ['kidney-beans', 1, 'Firmer.']],
  'pinto-beans': [['black-beans', 1, 'Firmer.'], ['kidney-beans', 1, 'Firmer.']],
  'kidney-beans': [['pinto-beans', 1, 'Creamier.'], ['black-beans', 1, 'Smaller.']],
  chickpeas: [['white-beans', 1, 'Softer. They won’t crisp as well.']],
  'white-beans': [['chickpeas', 1, 'Firmer and nuttier.']],

  onion: [['shallot', 1, 'Milder and sweeter.', 'weight'], ['red-onion', 1, 'Sharper. Fine cooked or raw.'], ['leek', 1, 'Milder. White part only, washed well.', 'weight']],
  'red-onion': [['onion', 1, 'Fine cooked. If raw, soak it in cold water 10 minutes.'], ['shallot', 1, 'Milder.', 'weight']],
  shallot: [['red-onion', 1, 'A little stronger.', 'weight'], ['onion', 1, 'A little stronger.', 'weight']],
  scallions: [['red-onion', 0.5, 'Stronger. Slice it very thin.', 'weight'], ['shallot', 0.5, 'Slice it very thin.', 'weight']],
  garlic: [['garlic-powder', 1, 'Mix it in with the other seasonings. It burns if it hits a hot pan alone.', 'clove']],
  ginger: [['ground-ginger', 0.25, 'Stronger, so use much less.', 'dried']],
  'bell-pepper': [['poblano', 1, 'A little heat, darker flavor.', 'weight'], ['roasted-peppers', 1, 'Already soft. Add them at the end.', 'weight'], ['zucchini', 1, 'Softer. Add it later.', 'weight']],
  jalapeno: [['green-chiles', 1, 'Milder and already soft.', 'weight'], ['poblano', 1, 'Milder.', 'weight']],
  broccoli: [['cauliflower', 1, 'Cooks in about the same time.', 'weight'], ['green-beans', 1, 'Cooks in about the same time.', 'weight'], ['broccolini', 1, 'Thinner, so it cooks faster.', 'weight']],
  cauliflower: [['broccoli', 1, 'Cooks in about the same time.', 'weight']],
  'green-beans': [['asparagus', 1, 'Cooks a little faster.', 'weight'], ['broccoli', 1, 'Cooks in about the same time.', 'weight']],
  asparagus: [['green-beans', 1, 'Takes a few minutes longer.', 'weight'], ['broccolini', 1, 'Cooks in about the same time.', 'weight']],
  zucchini: [['yellow-squash', 1, 'Cooks the same.', 'weight'], ['bell-pepper', 1, 'Firmer. Give it a bit longer.', 'weight']],
  spinach: [['kale', 1, 'Tougher. Cook it a few minutes longer.', 'weight'], ['mixed-greens', 1, 'Best raw.', 'weight']],
  kale: [['spinach', 1, 'Wilts in a minute. Add it last.', 'weight']],
  romaine: [['iceberg', 1, 'Crunchier.', 'weight'], ['mixed-greens', 1, 'Softer.', 'weight']],
  mushrooms: [['shiitake', 1, 'Meatier. Throw away the stems.', 'weight'], ['zucchini', 1, 'Milder. Cook it until browned.', 'weight']],
  carrot: [['sweet-potato', 1, 'Softer and sweeter.', 'weight'], ['butternut-squash', 1, 'Softer. Cooks a bit faster.', 'weight']],
  potato: [['yukon-potatoes', 1, 'Creamier.', 'weight'], ['sweet-potato', 1, 'Sweeter. Cooks a bit faster.', 'weight']],
  'sweet-potato': [['potato', 1, 'Less sweet.', 'weight'], ['butternut-squash', 1, 'Fewer carbs. Cooks a bit faster.', 'weight']],
  'baby-potatoes': [['yukon-potatoes', 1, 'Cut them into bite-size pieces.', 'weight']],
  'cherry-tomatoes': [['roma-tomato', 1, 'Chop them small.', 'weight'], ['tomato', 1, 'Chop it and drain the juice.', 'weight']],
  tomato: [['roma-tomato', 1, 'Less juicy.', 'weight'], ['cherry-tomatoes', 1, 'Halve them.', 'weight']],
  'roma-tomato': [['tomato', 1, 'Juicier.', 'weight'], ['cherry-tomatoes', 1, 'Halve them.', 'weight']],
  lemon: [['lime', 1.5, 'A little sharper.', 'count']],
  lime: [['lemon', 0.75, 'A little sweeter.', 'count']],
  cilantro: [['parsley', 1, HERB], ['scallions', 1, 'Use the green tops, sliced thin.']],
  parsley: [['cilantro', 1, HERB], ['dried-parsley', 1 / 3, 'Add it while cooking, not at the end.', 'dried']],
  basil: [['dried-basil', 1 / 3, 'Add it while cooking, not at the end.', 'dried'], ['parsley', 1, HERB]],
  dill: [['dried-dill', 1 / 3, 'Add it a few minutes before the end.', 'dried']],
  rosemary: [['dried-rosemary', 1 / 3, 'Crush it between your fingers.', 'dried']],
  thyme: [['dried-thyme', 1 / 3, 'Add it early.', 'dried']],

  'soy-sauce': [['worcestershire', 0.5, 'Use half, and add a pinch of salt. Contains fish.'], ['fish-sauce', 0.5, 'Much saltier, so start with half.'], ['teriyaki-sauce', 1, 'Sweeter. Leave out any sugar in the recipe.']],
  'fish-sauce': [['soy-sauce', 1.5, 'Less funky, still savory.']],
  'oyster-sauce': [['hoisin', 1, 'Sweeter.'], ['soy-sauce', 0.75, 'Thinner and saltier. Add a pinch of sugar.']],
  hoisin: [['oyster-sauce', 1, 'Less sweet. Add a pinch of sugar.'], ['bbq-sauce', 1, 'Add a splash of soy sauce.'], ['teriyaki-sauce', 1, 'Thinner.']],
  mirin: [['shaoxing', 1, 'Add ½ tsp sugar for each tbsp.'], ['rice-vinegar', 1, 'Tangier. Add ½ tsp sugar for each tbsp.'], ['white-wine', 1, 'Add ½ tsp sugar for each tbsp.']],
  shaoxing: [['mirin', 1, 'Sweeter. Cut some sugar elsewhere.'], ['chicken-broth', 1, 'No alcohol, milder.']],
  'white-wine': [['chicken-broth', 1, 'Add a squeeze of lemon.'], ['veg-broth', 1, 'Add a squeeze of lemon.']],
  'red-wine': [['beef-broth', 1, 'Add a splash of vinegar.']],
  'rice-vinegar': [['cider-vinegar', 1, 'A bit sharper. Add a pinch of sugar.'], ['white-vinegar', 0.75, 'Sharper. Add a pinch of sugar.']],
  'cider-vinegar': [['white-vinegar', 1, 'Sharper.'], ['rice-vinegar', 1, 'Milder.']],
  'red-wine-vinegar': [['cider-vinegar', 1, 'Fruitier.'], ['balsamic', 1, 'Sweeter and darker.']],
  balsamic: [['red-wine-vinegar', 1, 'Add a pinch of sugar.']],
  'chicken-broth': [['veg-broth', 1, 'Works the same.'], ['beef-broth', 1, 'Stronger and darker.']],
  'beef-broth': [['chicken-broth', 1, 'Lighter. Add a splash of soy sauce for depth.']],
  'veg-broth': [['chicken-broth', 1, 'Works the same.']],
  'coconut-milk': [['light-coconut-milk', 1, 'Thinner and much lighter.'], ['half-and-half', 1, 'No coconut taste. Don’t let it boil.']],
  'crushed-tomatoes': [['tomato-sauce', 1, 'Smoother.'], ['diced-tomatoes', 1, 'Crush them with a spoon as they cook.']],
  'diced-tomatoes': [['crushed-tomatoes', 1, 'Smoother.'], ['rotel', 1, 'A little spicy.']],
  'tomato-sauce': [['crushed-tomatoes', 1, 'Chunkier.'], ['marinara', 1, 'Already seasoned, so add less salt.']],
  'tomato-paste': [['ketchup', 1, 'Sweeter. Leave out any sugar.'], ['tomato-sauce', 3, 'Thinner. Simmer it a few minutes longer.']],
  marinara: [['tomato-sauce', 1, 'Add Italian seasoning and garlic powder.'], ['crushed-tomatoes', 1, 'Add Italian seasoning and garlic powder.']],
  salsa: [['rotel', 1, 'Drain it a little.'], ['salsa-verde', 1, 'Tangier.']],
  sriracha: [['hot-sauce', 1, 'Thinner and tangier.'], ['chili-garlic', 1, 'Chunkier, less sweet.']],
  gochujang: [['sriracha', 1, 'Thinner. Add a pinch of sugar.'], ['miso', 1, 'Savory, not spicy. Add hot sauce to taste.']],
  'chili-garlic': [['sriracha', 1, 'Smoother and sweeter.']],
  'hot-sauce': [['sriracha', 1, 'Thicker and sweeter.']],
  'peanut-butter': [['almond-butter', 1, 'Milder.'], ['tahini', 1, 'More bitter. Add a little honey.']],
  tahini: [['peanut-butter', 1, 'Sweeter, and it tastes of peanut.'], ['almond-butter', 1, 'Sweeter.']],
  honey: [['maple-syrup', 1, 'Thinner, with a maple taste.'], ['brown-sugar', 1, 'Add a splash of water.']],
  'maple-syrup': [['honey', 1, 'Thicker and sweeter.'], ['brown-sugar', 1, 'Add a splash of water.']],
  'brown-sugar': [['honey', 0.75, 'Sweeter, so use a bit less. It browns faster.'], ['sugar', 1, 'Less caramel taste.'], ['maple-syrup', 0.75, 'Thinner sauce.']],
  mayo: [['greek-yogurt', 1, 'Much lighter and tangier.'], ['sour-cream', 1, 'Tangier.']],
  dijon: [['mustard', 1, 'Milder and brighter.'], ['whole-grain-mustard', 1, 'Coarser.']],
  cornstarch: [['potato-starch', 1, 'Works the same.'], ['flour', 2, 'Use twice as much and simmer 2 minutes longer. Contains gluten.']],
  'sesame-oil': [['peanut-oil', 1, 'Less toasty.'], ['olive-oil', 1, 'You lose the toasted taste. Add sesame seeds if you have them.']],
  'sesame-seeds': [['peanuts', 1, 'Chop them. Skip if anyone has a peanut allergy.'], ['cashews', 1, 'Chop them.']],
  cashews: [['peanuts', 1, 'Crunchier.'], ['almonds', 1, 'Firmer.']],
  peanuts: [['cashews', 1, 'Softer and sweeter.'], ['almonds', 1, 'Firmer.']],
  walnuts: [['pecans', 1, 'Sweeter.'], ['almonds', 1, 'Firmer.']],
  pecans: [['walnuts', 1, 'A little more bitter.']],
  'pine-nuts': [['walnuts', 1, 'Chop them.'], ['sliced-almonds', 1, 'Toast them.']],

  'smoked-paprika': [['paprika', 1, 'No smoky taste.'], ['chipotle-powder', 0.5, 'Smoky and hot, so use half.']],
  'garam-masala': [['curry-powder', 1, 'Earthier and yellower.']],
  'curry-powder': [['garam-masala', 1, 'Warmer and sweeter.']],
  'italian-seasoning': [['oregano', 1, 'Add dried basil too if you have it.']],
  'cajun-seasoning': [['old-bay', 1, 'Add a pinch of cayenne.'], ['smoked-paprika', 1, 'Add salt, garlic powder and cayenne.']],
  'taco-seasoning': [['chili-powder', 1, 'Add cumin and salt.']],
  coriander: [['cumin', 0.5, 'Stronger, so use half.']],
  cayenne: [['red-pepper-flakes', 1.5, 'Same heat, with flecks.'], ['chipotle-powder', 1, 'Smoky.']],
};

export const swapKeys = SWAPS;

// ---------- food facts by name ----------

let byName = null;
const cache = new Map();
// "gochujang (Korean chili paste)" -> "gochujang". Meat keeps its lead ("boneless, skinless ...").
export const plainName = (name = '') => name.replace(/\s*\([^)]*\)/g, '').replace(/,\s*(skin on|about.*|peeled.*|cut.*|in .*|sliced|diced|shredded)$/i, '').trim();

const PASTA = /spaghetti|fettuccine|linguine|penne|rigatoni|macaroni|ziti|rotini|fusilli|farfalle|shells|ditalini|bucatini/;
// { key, row } from the ingredient table, or null (also while it's loading).
export function foodFacts(name = '') {
  const T = ingTable();
  if (!T || !name) return null;
  if (!byName) byName = new Map(Object.entries(T).map(([key, row]) => [row[0].toLowerCase(), key]));
  const n = name.toLowerCase();
  if (cache.has(n)) return cache.get(n);
  let key = byName.get(n);
  if (!key && PASTA.test(n) && !/squash|noodle/.test(n)) key = 'pasta';
  if (!key) {
    const hits = Object.keys(T).filter((k) => pantryMatches({ item: plainName(T[k][0]) }, name));
    // The one whose name is closest in length: "rice" is rice, not "sushi rice".
    key = hits.sort((a, b) => Math.abs(plainName(T[a][0]).length - n.length) - Math.abs(plainName(T[b][0]).length - n.length))[0];
  }
  const out = key ? { key, row: T[key] } : null;
  cache.set(n, out);
  return out;
}

// Grams of an amount, using the food's own cup and piece weights. null if unknown.
export function gramsOf(facts, qty, unit = '') {
  if (qty == null) return null;
  if (G[unit]) return qty * G[unit];
  const per = facts?.row[6] || {};
  if (per[unit]) return qty * per[unit];
  if (unit in VOL) for (const u of ['cup', 'tbsp', 'tsp']) if (per[u]) return (qty * VOL[unit] * per[u]) / VOL[u];
  return null;
}

const tidyQty = (q, step) => Math.max(step, Math.round(q / step) * step);

// How much of the swap to use: { qty, unit }, for the recipe's own batch.
function amountFor(ing, from, to, ratio, how) {
  if (ing.qty == null) return { qty: null, unit: ing.unit || '' };
  const unit = ing.unit || '';
  if (how === 'clove') {
    // 1 clove is about ⅛ tsp of garlic powder; 1 tbsp minced is about 3 cloves.
    const cloves = unit === 'clove' || unit === '' ? ing.qty : unit in VOL ? VOL[unit] * ing.qty : null;
    return cloves == null ? { qty: 0.5, unit: 'tsp' } : { qty: Math.round(cloves * 0.125 * 1000) / 1000, unit: 'tsp' };
  }
  if (how === 'dried') {
    const tsp = unit in VOL ? VOL[unit] * ing.qty : (() => { const g = gramsOf(from, ing.qty, unit); const per = from?.row[6]?.tbsp; return g && per ? (g / per) * 3 : null; })();
    return { qty: tsp == null ? 1 : Math.max(0.125, Math.round(tsp * ratio * 8) / 8), unit: 'tsp' };
  }
  if (unit in G || unit in VOL) {
    // A cup of one vegetable isn't a cup of another only when weight matters.
    if (how === 'weight' && unit in VOL && !gramsOf(to, 1, unit)) {
      const g = gramsOf(from, ing.qty, unit);
      if (g) return { qty: tidyQty((g * ratio) / G.oz, 0.5), unit: 'oz' };
    }
    return { qty: ing.qty * ratio, unit };
  }
  if (how === 'count') return { qty: tidyQty(ing.qty * ratio, 0.5), unit: to?.row[6]?.slice && !to.row[6][''] ? 'slice' : '' };
  // Counted things go by weight: 2 chicken breasts are about 4 thighs.
  const g = gramsOf(from, ing.qty, unit);
  const each = to?.row[6]?.[''];
  if (g && each && unit !== 'can') {
    // Close enough in size (salmon and cod fillets) stays one for one.
    const same = from?.row[6]?.[''];
    if (same && unit === '' && ratio === 1 && Math.abs(each / same - 1) < 0.2) return { qty: ing.qty, unit: '' };
    const n = (g * ratio) / each;
    if (each >= 40) return { qty: tidyQty(n, n < 1 ? 0.25 : n < 3 ? 0.5 : 1), unit: '' };
  }
  // Cans and jars of something you'd pour go by the cup.
  if (g && ['can', 'jar', 'package'].includes(unit) && !to?.row[6]?.[unit] && to?.row[6]?.cup && to.row[1] !== 'produce') return { qty: tidyQty((g * ratio) / to.row[6].cup, 0.25), unit: 'cup' };
  if (unit && to?.row[6]?.[unit]) return { qty: ing.qty * ratio, unit };
  if (g) return g * ratio >= G.lb * 0.75 ? { qty: tidyQty((g * ratio) / G.lb, 0.25), unit: 'lb' } : { qty: tidyQty((g * ratio) / G.oz, 0.5), unit: 'oz' };
  return { qty: ing.qty * ratio, unit };
}

const r1 = (n) => Math.round(n * 10) / 10;

export function hasSwaps(ing) {
  const f = !ing.have && foodFacts(ing.swapFrom?.item || ing.item);
  return !!(f && SWAPS[f.key]);
}

// The options for one ingredient of a recipe (as written, not scaled).
// d = change per serving, or null when it can't be worked out.
export function swapsFor(ing, servings = 1) {
  const from = foodFacts(ing.item);
  const T = ingTable();
  if (!from || !SWAPS[from.key]) return [];
  return SWAPS[from.key].map(([key, ratio, note, how]) => {
    const to = { key, row: T[key] };
    const { qty, unit } = amountFor(ing, from, to, ratio, how);
    const a = gramsOf(from, ing.qty, ing.unit || '');
    // No cup weight for the swap: the same volume is close to the same weight.
    const b = gramsOf(to, qty, unit) ?? (unit in VOL && unit === ing.unit && a != null ? a * ratio : null);
    const d =
      a == null || b == null
        ? null
        : Object.fromEntries(['kcal', 'p', 'c', 'f'].map((k, i) => [k, r1((to.row[2 + i] * b - from.row[2 + i] * a) / 100 / (servings || 1))]));
    return { item: plainName(to.row[0]), qty, unit, aisle: to.row[1], note, d };
  });
}

// ---------- applying saved swaps ----------

const DIET_SAFE = new Set(['high-protein', 'healthy']);
const applied = new WeakMap();
export function applySwaps(r, map) {
  if (!r || !map) return r;
  const hit = applied.get(r);
  if (hit && hit.map === map) return hit.out;
  let n = 0;
  const m = { kcal: r.kcal, p: r.p, c: r.c, f: r.f };
  const ingredients = r.ingredients.map((ing) => {
    const s = map[ing.item];
    if (!s) return ing;
    n++;
    if (s.d) for (const k of ['kcal', 'p', 'c', 'f']) m[k] = Math.max(0, r1((m[k] || 0) + (s.d[k] || 0)));
    return { ...ing, item: s.item, qty: s.qty, unit: s.unit || '', aisle: s.aisle || ing.aisle, note: s.note || '', swapFrom: ing };
  });
  // Diet labels (gluten-free, keto...) were for the original ingredients.
  const out = n ? { ...r, ...m, kcal: Math.round(m.kcal || 0), ingredients, tags: (r.tags || []).filter((t) => DIET_SAFE.has(t)), swapped: n } : r;
  applied.set(r, { map, out });
  return out;
}

export function saveSwap(d, recipeId, itemName, swap) {
  d.recipeSwaps = d.recipeSwaps || {};
  const m = { ...(d.recipeSwaps[recipeId] || {}) };
  if (swap) m[itemName] = swap;
  else delete m[itemName];
  if (Object.keys(m).length) d.recipeSwaps[recipeId] = m;
  else delete d.recipeSwaps[recipeId];
}

// The recipe's old ingredient is already on the grocery list: buy the new one
// instead. A line other recipes or you also asked for stays. have = it's at home.
export function swapOnList(d, recipeName, from, to, have = false) {
  const key = groceryKey(from.item);
  const line = (d.grocery || []).find((g) => !g.checked && (g.key || groceryKey(g.name)) === key);
  if (!line || !line.sources?.length || line.sources.some((x) => x !== recipeName) || key === groceryKey(to.item)) return;
  const a = (line.amounts || [])[0];
  const n = a && from.qty ? convert(a.qty, a.unit, from.unit || '') : null;
  d.grocery = d.grocery.filter((g) => g !== line);
  if (!have) addIngredientsToGrocery(d, [to], recipeName, n ? n / from.qty : 1);
}

// The swapped ingredients a step talks about, so "add the mirin" says what to use.
export function swapsInStep(r, text = '') {
  if (!r.swapped) return [];
  const t = text.toLowerCase();
  return r.ingredients.filter((i) => {
    if (!i.swapFrom) return false;
    const words = plainName(i.swapFrom.item).toLowerCase().split(/[\s,]+/).filter((w) => w.length > 3);
    const last = (words[words.length - 1] || '').replace(/s$/, '');
    return last && t.includes(last);
  });
}

