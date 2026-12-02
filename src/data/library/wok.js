// Stir-fries, curries, fried rice and noodles. Each family shares one tested
// method; the sauce, protein and vegetables change.
import { make, st, shortName, listText } from './build.js';
import { SIDES, riceFor } from './mains.js';

const RICE = SIDES.rice;
const RICE3 = riceFor(1);
const BASMATI3 = riceFor(1, 'basmati-rice');

// ---------- stir-fry proteins (2 servings) ----------
const SP = {
  chicken: { word: 'chicken', name: 'chicken', ing: ['1 lb chicken-thigh=boneless, skinless chicken thighs or breasts'], cut: 'Slice the chicken into thin, bite-size strips about ¼ inch thick.', velvet: true, cook: 5, done: 'No pink left inside a cut piece.' },
  beef: { word: 'beef', name: 'beef', ing: ['¾ lb flank=flank steak or sirloin'], cut: 'Slice the beef as thin as you can across the grain (across the lines in the meat), then cut long slices in half.', velvet: true, cook: 3, done: 'Browned outside with just a hint of pink.', tip: 'Put the steak in the freezer for 15 minutes first and it slices much more easily.' },
  shrimp: { word: 'shrimp', name: 'shrimp', ing: ['¾ lb shrimp'], cut: 'Thawed frozen shrimp? Pat them very dry with paper towels.', velvet: false, cook: 3, done: 'Pink and curled into a loose C.' },
  pork: { word: 'pork', name: 'pork', ing: ['¾ lb pork-tenderloin'], cut: 'Trim the silver skin off the tenderloin and slice it into thin strips about ¼ inch thick.', velvet: true, cook: 4, done: 'No pink left inside a cut piece.' },
  tofu: { word: 'tofu', name: 'tofu', ing: ['1 package tofu-firm, 14 oz', '1 tbsp cornstarch=more cornstarch, for the tofu'], cut: 'Press the tofu: wrap it in a towel under something heavy for 15 minutes. Cut into ¾-inch cubes and toss with the cornstarch.', velvet: false, cook: 8, done: 'Golden and crisp on most sides.', extraMin: 15 },
};

const SAUCES = [
  { key: 'kung-pao', name: 'Kung pao {p}', cuisine: 'Chinese', ps: 'chicken shrimp tofu pork', sauce: ['2 tbsp soy-sauce', '1 tbsp rice-vinegar', '1 tbsp sugar', '1 tsp cornstarch', '2 tbsp water', '1 tsp sesame-oil'], veg: ['1 bell-pepper, cut into 1-inch squares', '2 celery, sliced'], vegText: 'Cut the bell pepper into 1-inch squares and slice the celery.', vegMin: 3, aroma: ['3 clove garlic, minced', '1 tsp ginger, grated', '½ tsp red-pepper-flakes', '¼ tsp sichuan-pepper, crushed (optional, for a tingly kick)'], garnish: ['⅓ cup peanuts', '2 scallions, sliced'], garnishText: 'Stir in the peanuts and scallions.' },
  { key: 'broccoli', name: '{P} and broccoli', cuisine: 'Chinese', ps: 'beef chicken shrimp tofu', sauce: ['2 tbsp oyster-sauce', '1 tbsp soy-sauce', '1 tsp brown-sugar', '2 tsp cornstarch', '⅓ cup water', '1 tsp sesame-oil'], veg: ['1 head broccoli, cut into small florets'], vegText: 'Cut the broccoli into small bite-size florets.', vegMin: 4, steam: true, aroma: ['3 clove garlic, minced', '1 tsp ginger, grated'] },
  { key: 'mongolian', name: 'Mongolian {p}', cuisine: 'Chinese', ps: 'beef chicken tofu', sauce: ['3 tbsp soy-sauce', '2 tbsp brown-sugar', '3 tbsp water', '1 tsp cornstarch'], veg: ['4 scallions, cut into 2-inch pieces'], vegText: 'Cut the scallions into 2-inch pieces.', vegMin: 1, aroma: ['4 clove garlic, minced', '1 tsp ginger, grated', '¼ tsp red-pepper-flakes'] },
  { key: 'black-pepper', name: 'Black pepper {p}', cuisine: 'Chinese', ps: 'beef chicken tofu shrimp', sauce: ['1 tbsp oyster-sauce', '1 tbsp soy-sauce', '1 tsp pepper=coarsely ground black pepper', '1 tsp sugar', '1 tsp cornstarch', '3 tbsp water'], veg: ['1 onion, cut into wedges', '1 bell-pepper, cut into strips'], vegText: 'Cut the onion into thin wedges and the pepper into strips.', vegMin: 4, aroma: ['2 clove garlic, minced'] },
  { key: 'cashew', name: 'Cashew {p}', cuisine: 'Chinese', ps: 'chicken shrimp tofu', sauce: ['1 tbsp hoisin', '1 tbsp soy-sauce', '1 tbsp oyster-sauce', '1 tsp cornstarch', '3 tbsp water'], veg: ['1 bell-pepper, diced', '1 zucchini, diced'], vegText: 'Dice the bell pepper and zucchini into ¾-inch pieces.', vegMin: 4, aroma: ['2 clove garlic, minced', '1 tsp ginger, grated'], garnish: ['½ cup cashews', '2 scallions, sliced'], garnishText: 'Stir in the cashews and scallions.' },
  { key: 'szechuan', name: 'Szechuan {p} with green beans', cuisine: 'Chinese', ps: 'chicken beef pork tofu shrimp', sauce: ['1 tbsp chili-garlic', '2 tbsp soy-sauce', '1 tbsp rice-vinegar', '1 tsp sugar', '1 tsp cornstarch', '3 tbsp water'], veg: ['8 oz green-beans, trimmed and cut in half'], vegText: 'Trim the green beans and cut them in half.', vegMin: 5, steam: true, aroma: ['3 clove garlic, minced', '1 tsp ginger, grated', '½ tsp sichuan-pepper, crushed (optional)'] },
  { key: 'sweet-sour', name: 'Sweet and sour {p}', cuisine: 'Chinese', ps: 'chicken pork shrimp tofu', sauce: ['3 tbsp ketchup', '2 tbsp rice-vinegar', '2 tbsp brown-sugar', '1 tbsp soy-sauce', '2 tsp cornstarch', '¼ cup water'], veg: ['1 bell-pepper, cut into 1-inch squares', '½ onion, cut into 1-inch pieces', '1 cup pineapple'], vegText: 'Cut the bell pepper and onion into 1-inch pieces. Drain the pineapple if canned.', vegMin: 3, aroma: ['2 clove garlic, minced'] },
  { key: 'basil', name: 'Thai basil {p} (pad kra pao)', cuisine: 'Thai', ps: 'chicken beef pork shrimp tofu', sauce: ['1 tbsp oyster-sauce', '1 tbsp soy-sauce', '1 tbsp fish-sauce', '1 tsp brown-sugar', '2 tbsp water'], veg: ['½ onion, thinly sliced', '4 oz green-beans, cut into 1-inch pieces'], vegText: 'Slice the onion thin and cut the green beans into 1-inch pieces.', vegMin: 3, aroma: ['5 clove garlic, minced', '2 thai-chili, sliced (use 1 for mild)'], garnish: ['1 cup thai-basil, leaves only'], garnishText: 'Turn off the heat and stir in the basil leaves until they wilt.', noStarch: true, egg: true },
  { key: 'ginger-garlic', name: 'Ginger garlic {p} with snow peas', cuisine: 'Chinese', ps: 'chicken shrimp beef pork tofu', sauce: ['2 tbsp soy-sauce', '1 tbsp oyster-sauce', '1 tsp honey', '1 tsp cornstarch', '3 tbsp water', '1 tsp sesame-oil'], veg: ['2 cup snow-peas', '1 carrot, thinly sliced'], vegText: 'Pull the strings off the snow peas and slice the carrot into thin coins.', vegMin: 3, aroma: ['4 clove garlic, minced', '1 tbsp ginger, grated'] },
  { key: 'orange', name: 'Orange {p}', cuisine: 'Chinese', ps: 'chicken beef shrimp tofu', sauce: ['½ cup orange-juice', '1 orange=orange zest, from 1 orange', '2 tbsp soy-sauce', '1 tbsp honey', '1 tbsp rice-vinegar', '2 tsp cornstarch', '¼ tsp red-pepper-flakes'], veg: ['1 bell-pepper, cut into strips', '2 scallions, sliced'], vegText: 'Cut the pepper into strips and slice the scallions.', vegMin: 3, aroma: ['2 clove garlic, minced', '1 tsp ginger, grated'] },
  { key: 'peanut', name: 'Peanut {p} stir-fry', cuisine: 'Thai', ps: 'chicken tofu shrimp pork', sauce: ['2 tbsp peanut-butter', '2 tbsp soy-sauce', '1 lime, juiced', '1 tbsp honey', '1 tsp sriracha', '¼ cup water'], veg: ['1 bell-pepper, sliced', '1 carrot, thinly sliced', '2 cup cabbage, shredded'], vegText: 'Slice the pepper and carrot thin and shred the cabbage.', vegMin: 4, aroma: ['2 clove garlic, minced', '1 tsp ginger, grated'], garnish: ['2 tbsp peanuts, chopped', '2 tbsp cilantro, chopped'], garnishText: 'Top with chopped peanuts and cilantro.', noStarch: true },
  { key: 'korean', name: 'Spicy Korean {p} stir-fry', cuisine: 'Korean', ps: 'pork chicken tofu beef', sauce: ['2 tbsp gochujang', '1 tbsp soy-sauce', '1 tbsp honey', '1 tsp sesame-oil', '2 tbsp water'], veg: ['1 onion, sliced', '2 cup cabbage, chopped', '3 scallions, cut into 2-inch pieces'], vegText: 'Slice the onion, chop the cabbage into bite-size pieces and cut the scallions.', vegMin: 4, aroma: ['3 clove garlic, minced', '1 tsp ginger, grated'], garnish: ['1 tsp sesame-seeds'], garnishText: 'Sprinkle with sesame seeds.', noStarch: true },
  { key: 'lemon', name: 'Honey lemon {p} with snap peas', cuisine: 'Chinese', ps: 'chicken shrimp tofu', sauce: ['1 lemon, zested and juiced', '2 tbsp honey', '1 tbsp soy-sauce', '2 tsp cornstarch', '3 tbsp water'], veg: ['2 cup snow-peas', '1 bell-pepper=yellow bell pepper, sliced'], vegText: 'Pull the strings off the peas and slice the pepper.', vegMin: 3, aroma: ['2 clove garlic, minced'] },
];

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

function stirFry(s, pk) {
  const p = SP[pk];
  const steps = [...RICE.first];
  steps.push(st(p.cut, '', '', p.tip || ''));
  if (p.velvet) steps.push(st(`Toss the ${p.word} with 1 teaspoon cornstarch and 1 teaspoon soy sauce in a bowl.`, '', '', 'This thin coating, called velveting, keeps the meat juicy and helps the sauce cling.'));
  steps.push(st(`Make the sauce: in a small bowl, stir together the ${listText(s.sauce.map(shortName))}.`));
  steps.push(st(s.vegText + (s.aroma ? ' Have the garlic and other aromatics ready next to the stove.' : ''), '', '', 'Stir-frying is fast. Having everything cut before you turn on the heat is the secret.'));
  steps.push(st(`Heat 1 tablespoon of oil in a wok or large skillet over high heat until it shimmers, about 2 minutes. Add the ${p.word} in one layer, leave it for 1 minute to brown, then stir and keep cooking.`, `high ${p.cook}m #${cap(p.word)}`, p.done));
  steps.push(st(`Move the ${p.word} to a plate.`));
  steps.push(st(`Add 1 more tablespoon of oil and the vegetables. Stir-fry${s.steam ? ', then add 2 tablespoons water and cover for 2 minutes to steam' : ''}.`, `high ${s.vegMin}m #Vegetables`, 'Bright in color and crisp-tender: cooked but still with a little crunch.'));
  if (s.aroma) steps.push(st('Push the vegetables to the side, add the garlic and other aromatics to the empty spot, and stir them for 30 seconds until fragrant.'));
  steps.push(st(`Put the ${p.word} back in. Stir the sauce${s.noStarch ? '' : ' again (the cornstarch sinks)'} and pour it in. Toss everything together.`, 'high 1.5m #Sauce', 'The sauce bubbles, turns glossy and coats everything.'));
  if (s.garnishText) steps.push(st(s.garnishText));
  if (s.egg) steps.push(st('For the classic finish, fry an egg per person in a little oil over medium-high heat until the edges are crispy, about 3 minutes, and put it on top.', 'medhigh 3m #Fried egg'));
  steps.push(st(`Serve over the rice.`));
  const ing = [...p.ing, ...(p.velvet ? ['1 tsp cornstarch', '1 tsp soy-sauce'] : []), ...s.sauce, ...s.veg, ...(s.aroma || []), ...(s.garnish || []), '2 tbsp vegetable-oil', ...RICE.ing];
  if (s.egg) ing.push('2 eggs, optional');
  const pname = p.name;
  return make({
    id: `sf-${s.key}-${pk}`,
    name: cap(s.name.replace('{p}', pname).replace('{P}', cap(pname))),
    blurb: `A fast, takeout-style ${s.cuisine === 'Thai' ? 'Thai' : s.cuisine === 'Korean' ? 'Korean' : ''} stir-fry with ${pname}, over rice.`.replace('  ', ' '),
    cuisine: s.cuisine,
    cats: ['one-pan'],
    servings: 2,
    minutes: 30 + (p.extraMin || 0),
    ing,
    steps,
    equipment: ['Wok or large skillet', 'Spatula', 'Cutting board and knife', 'Small bowl', ...RICE.eq],
    keeps: 'Keeps 3 days in the fridge. Reheat in a skillet with a splash of water.',
  });
}

// ---------- curries ----------
// Each protein has its own cooking time in the sauce. Long ones simmer covered.
const CP = {
  chicken: { name: 'chicken', ing: ['1¼ lb chicken-thigh, cut into 1-inch pieces'], min: 12, done: 'No pink inside a cut piece.' },
  beef: { name: 'beef', ing: ['¾ lb sirloin=sirloin or flank steak, sliced thin'], min: 4, done: 'Just cooked through.', late: true },
  'beef-stew': { name: 'beef', ing: ['1¼ lb stew-beef'], min: 75, done: 'A piece falls apart when pressed with a spoon.', long: true },
  lamb: { name: 'lamb', ing: ['1¼ lb lamb-shoulder'], min: 75, done: 'A piece falls apart when pressed with a spoon.', long: true },
  pork: { name: 'pork', ing: ['1¼ lb pork-shoulder, cut into 1-inch cubes'], min: 60, done: 'Fork-tender.', long: true },
  shrimp: { name: 'shrimp', ing: ['1 lb shrimp'], min: 4, done: 'Pink and curled.', late: true },
  tofu: { name: 'tofu', ing: ['1 package tofu-firm, pressed and cubed'], min: 5, done: 'Hot through.', late: true },
  chickpea: { name: 'chickpea', ing: ['2 can chickpeas, drained and rinsed'], min: 10, done: 'The sauce has thickened around the chickpeas.' },
  paneer: { name: 'paneer', ing: ['8 oz paneer, cut into 1-inch cubes'], min: 5, done: 'Soft and hot through.', late: true },
  'cauli-chickpea': { name: 'cauliflower and chickpea', ing: ['½ head cauliflower, cut into small florets', '1 can chickpeas, drained and rinsed'], min: 15, done: 'The cauliflower is tender when pierced.' },
};

const THAI = [
  { key: 'green', name: 'Thai green curry with {p}', paste: '3 tbsp green-curry-paste', veg: ['1 zucchini, cut into half-moons', '1 bell-pepper, sliced', '1 cup thai-basil'], vegText: 'zucchini and bell pepper', ps: 'chicken beef shrimp tofu' },
  { key: 'red', name: 'Thai red curry with {p}', paste: '3 tbsp red-curry-paste', veg: ['1 bell-pepper=red bell pepper, sliced', '1 can bamboo-shoots, drained', '1 cup thai-basil'], vegText: 'bell pepper and bamboo shoots', ps: 'chicken beef shrimp tofu' },
  { key: 'panang', name: 'Panang curry with {p}', paste: '2 tbsp red-curry-paste', extra: ['2 tbsp peanut-butter'], veg: ['1 bell-pepper, sliced', '½ cup thai-basil'], vegText: 'bell pepper', ps: 'chicken beef shrimp tofu' },
  { key: 'massaman', name: 'Massaman curry with {p}', paste: '3 tbsp massaman-paste', veg: ['2 yukon-potatoes, cut into 1-inch chunks', '1 onion, cut into wedges', '¼ cup peanuts'], vegText: 'potatoes and onion', potato: true, ps: 'chicken beef-stew tofu' },
  { key: 'yellow', name: 'Thai yellow curry with {p}', paste: '2 tbsp red-curry-paste', extra: ['2 tsp curry-powder', '½ tsp turmeric'], veg: ['2 yukon-potatoes, cut into 1-inch chunks', '1 carrot, sliced', '½ onion, sliced'], vegText: 'potatoes, carrot and onion', potato: true, ps: 'chicken shrimp tofu' },
];

function thaiCurry(c, pk) {
  const p = CP[pk];
  const steps = [...RICE3.first];
  steps.push(st(`Cut up the ${c.vegText}.${pk === 'tofu' ? ' Press the tofu in a towel under something heavy for 10 minutes, then cube it.' : ''}`));
  steps.push(st('Shake the coconut milk can hard. Spoon 3 tablespoons of the thick cream from the top into a large pot or deep skillet over medium heat.'));
  steps.push(st(`Add the curry paste${c.extra ? ' and the other seasonings' : ''} and stir it into the coconut cream until it smells fragrant and the oil separates a little.`, 'med 2m #Curry paste', '', 'Frying the paste first wakes up the spices. This is the step that makes curry taste like a restaurant’s.'));
  if (!p.late && !p.long) steps.push(st(`Add the ${p.name} and stir to coat it in the paste for 2 minutes.`, 'med 2m'));
  steps.push(st('Pour in the rest of the coconut milk and ½ cup water, stir, and bring to a gentle simmer.', 'med'));
  if (p.long) steps.push(st(`Add the ${p.name}, cover with the lid slightly open, and simmer gently, stirring now and then.`, `low ${p.min}m #Curry`, p.done));
  if (c.potato) steps.push(st('Add the potatoes (and onion and carrot if using) and simmer until a fork slides in.', 'medlow 15m #Potatoes'));
  if (!p.late && !p.long) steps.push(st(`Let the ${p.name} simmer in the sauce.`, `medlow ${p.min}m #Curry`, p.done));
  steps.push(st(`Add the vegetables${p.late ? ` and the ${p.name}` : ''} and simmer until tender.`, `medlow ${p.late ? Math.max(4, p.min) : 4}m #Curry`, p.late ? p.done : 'The vegetables are just tender.'));
  steps.push(st('Stir in the fish sauce, brown sugar and lime juice. Taste: add more fish sauce if it needs salt, sugar if it’s too spicy, lime if it tastes flat. Stir in the basil.'));
  steps.push(st('Serve the curry over the rice.'));
  return make({
    id: `tc-${c.key}-${pk}`,
    name: c.name.replace('{p}', p.name),
    blurb: `Creamy coconut ${c.key === 'massaman' ? 'curry with potatoes and peanuts' : 'curry'}, ${p.name}, and jasmine rice. Milder than takeout; add chili to taste.`,
    cuisine: 'Thai',
    cats: ['soups'],
    servings: 3,
    minutes: 30 + (p.long ? p.min : 0) + (c.potato ? 10 : 0),
    ing: [...p.ing, c.paste, ...(c.extra || []), '1 can coconut-milk', '½ cup water', ...c.veg, '1 tbsp fish-sauce', '1 tsp brown-sugar', '1 lime, juiced', ...RICE3.ing],
    steps,
    equipment: ['Large pot or deep skillet', 'Cutting board and knife', ...RICE3.eq],
    keeps: 'Keeps 4 days in the fridge and tastes even better the next day. Freezes for 3 months (without potatoes).',
  });
}

const INDIAN = [
  { key: 'tikka', name: '{P} tikka masala', ps: 'chicken shrimp paneer chickpea', base: 'tomato', spices: ['2 tsp garam-masala', '1 tsp cumin', '1 tsp paprika', '½ tsp turmeric', '¼ tsp cayenne'], finish: ['½ cup heavy-cream'], finishText: 'Stir in the cream and simmer 2 minutes more.', sear: true },
  { key: 'butter', name: 'Butter {p}', ps: 'chicken paneer tofu', base: 'tomato', butter: true, spices: ['2 tsp garam-masala', '1 tsp paprika', '½ tsp cumin', '¼ tsp cayenne'], finish: ['⅓ cup heavy-cream', '2 tbsp butter=more butter, to finish'], finishText: 'Stir in the cream and the last 2 tablespoons of butter until melted. It should be silky and orange.', sear: true },
  { key: 'korma', name: '{P} korma', ps: 'chicken lamb cauli-chickpea', base: 'yogurt', spices: ['2 tsp garam-masala', '1 tsp coriander', '½ tsp turmeric', '¼ tsp cardamom'], finish: ['¼ cup heavy-cream', '⅓ cup sliced-almonds'], finishText: 'Stir in the cream and almonds. Korma is mild and creamy, not spicy.' },
  { key: 'vindaloo', name: '{P} vindaloo', ps: 'chicken lamb pork', base: 'vinegar', spices: ['2 tsp paprika', '1 tsp cumin', '1 tsp garam-masala', '½ tsp turmeric', '½ tsp cayenne', '¼ tsp cinnamon'], finish: [], finishText: '', hot: true },
  { key: 'madras', name: '{P} madras curry', ps: 'chicken lamb shrimp chickpea', base: 'coconut', spices: ['1 tbsp curry-powder', '1 tsp cumin', '½ tsp cayenne', '½ tsp turmeric'], finish: ['1 lime, juiced'], finishText: 'Stir in the lime juice.', hot: true },
  { key: 'saag', name: 'Saag {p}', ps: 'paneer chicken chickpea', base: 'spinach', spices: ['2 tsp garam-masala', '1 tsp cumin', '½ tsp turmeric', '¼ tsp cayenne'], finish: ['¼ cup heavy-cream'], finishText: 'Stir in the cream.' },
  { key: 'rogan-josh', name: 'Lamb rogan josh', ps: 'lamb', base: 'yogurt', spices: ['2 tsp paprika', '1 tsp garam-masala', '1 tsp cumin', '½ tsp ground-ginger', '¼ tsp cinnamon', '¼ tsp cayenne'], finish: [], finishText: '' },
  { key: 'jalfrezi', name: '{P} jalfrezi', ps: 'chicken paneer shrimp', base: 'tomato', spices: ['2 tsp garam-masala', '1 tsp cumin', '½ tsp turmeric', '½ tsp chili-powder'], vegs: ['2 bell-pepper, cut into strips'], finish: [], finishText: '', sear: true },
];

function indianCurry(c, pk) {
  const p = CP[pk];
  const steps = [...BASMATI3.first];
  steps.push(st('Dice the onion. Mince the garlic and grate the ginger.'));
  if (c.sear && !p.long && pk !== 'chickpea') steps.push(st(`Heat 1 tablespoon of oil in a large skillet or pot over medium-high heat. Brown the ${p.name} for a few minutes (it doesn’t need to cook through yet), then move it to a plate.`, `medhigh ${pk === 'shrimp' ? 2 : 4}m #Brown`, ''));
  steps.push(st(`${c.butter ? 'Melt 2 tablespoons of butter' : 'Heat 2 tablespoons of oil'} in the pot over medium heat. Add the onion and cook, stirring now and then.`, 'med 8m #Onion', 'Soft and golden at the edges.'));
  steps.push(st('Add the garlic and ginger and stir for 1 minute.', 'med 1m'));
  steps.push(st('Add all the dry spices and stir for 30 seconds until they smell toasty. Don’t let them burn.', 'med', '', 'Cooking spices in oil for a moment, called blooming, makes them taste much stronger and rounder.'));
  if (c.vegs) steps.push(st('Add the bell peppers and cook 3 minutes.', 'med 3m'));
  if (c.base === 'tomato') steps.push(st('Pour in the crushed tomatoes and ½ cup water, stir, and simmer.', 'medlow 10m #Sauce', 'Thickened, and darker red.'));
  if (c.base === 'yogurt') steps.push(st('Turn the heat to low. Stir 2 spoonfuls of the hot onions into the yogurt in its bowl (so it doesn’t curdle), then stir the yogurt into the pot with ¾ cup water.', 'low'));
  if (c.base === 'vinegar') steps.push(st('Add the crushed tomatoes, vinegar and ½ cup water and simmer.', 'medlow 5m #Sauce', '', 'Vindaloo is tangy from the vinegar and properly spicy. Halve the cayenne for medium.'));
  if (c.base === 'coconut') steps.push(st('Stir in the coconut milk and tomato paste and bring to a simmer.', 'medlow 3m'));
  if (c.base === 'spinach') steps.push(st('Add the spinach a handful at a time, stirring until it wilts, then add ½ cup water. Mash the spinach with a potato masher or blend it with an immersion blender until mostly smooth.', 'med 4m #Spinach'));
  if (p.long) steps.push(st(`Add the ${p.name}, cover with the lid slightly open, and simmer gently, stirring every 15 minutes. Add a splash of water if it gets thick.`, `low ${p.min}m #Curry`, p.done));
  else if (c.sear && pk !== 'chickpea') steps.push(st(`Put the ${p.name} back in and simmer until cooked through.`, `medlow ${pk === 'shrimp' ? 3 : pk === 'chicken' ? 10 : p.min}m #Curry`, p.done));
  else steps.push(st(`Add the ${p.name} and simmer.`, `medlow ${p.min}m #Curry`, p.done));
  if (c.finishText) steps.push(st(c.finishText, '', ''));
  steps.push(st('Taste and add salt, a pinch at a time, until the flavors pop. Sprinkle with cilantro and serve over the rice.'));
  const base = { tomato: ['1 can crushed-tomatoes=crushed tomatoes (half of a 28 oz can)', '½ cup water'], yogurt: ['1 cup greek-yogurt=plain whole-milk yogurt', '¾ cup water'], vinegar: ['1 can crushed-tomatoes=crushed tomatoes (half of a 28 oz can)', '3 tbsp cider-vinegar', '½ cup water'], coconut: ['1 can coconut-milk', '2 tbsp tomato-paste'], spinach: ['2 package spinach, 10 oz total', '½ cup water'] }[c.base];
  const ing = [...p.ing, '1 onion', '4 clove garlic', '1 tbsp ginger', ...c.spices, ...base, ...(c.vegs || []), ...c.finish, c.butter ? '2 tbsp butter' : '2 tbsp vegetable-oil', ...(c.sear ? ['1 tbsp vegetable-oil=more oil, for browning'] : []), '1 tsp salt', '2 tbsp cilantro, chopped', ...BASMATI3.ing];
  return make({
    id: `ic-${c.key}-${pk}`,
    name: cap(c.name.replace('{p}', p.name).replace('{P}', cap(p.name))),
    blurb: `${c.hot ? 'A spicy' : 'A rich'} North Indian-style curry with ${p.name}${c.base === 'spinach' ? ' in a garlicky spinach sauce' : ''}, served with basmati rice.`,
    cuisine: 'Indian',
    cats: ['soups'],
    servings: 3,
    minutes: 40 + (p.long ? p.min : 0),
    ing,
    steps,
    equipment: ['Large skillet or pot with a lid', 'Cutting board and knife', ...BASMATI3.eq],
    keeps: 'Keeps 4 days in the fridge and freezes for 3 months. Curries taste even better the next day.',
  });
}

function japaneseCurry(pk) {
  const p = { chicken: CP.chicken, 'beef-stew': { ...CP['beef-stew'], min: 45 }, pork: { ...CP.pork, min: 40 }, tofu: CP.tofu }[pk];
  const R = riceFor(1.5);
  const steps = [...R.first];
  steps.push(st('Cut the onion into thin wedges, peel and cut the carrots and potatoes into 1-inch chunks.'));
  steps.push(st(`Heat 1 tablespoon of oil in a pot over medium-high heat. ${pk === 'tofu' ? 'Add the onion' : `Brown the ${p.name} with the onion`}, stirring now and then.`, 'medhigh 5m #Brown'));
  steps.push(st('Add the carrots, potatoes and 2½ cups water. Bring to a boil, skim off any foam, then cover and simmer.', `medlow ${pk === 'chicken' || pk === 'tofu' ? 15 : p.min}m #Simmer`, 'A fork slides easily into the potatoes.'));
  if (pk === 'tofu') steps.push(st('Add the tofu cubes.'));
  steps.push(st('Turn off the heat. Break the curry roux blocks into pieces, drop them in, and stir until fully melted.', '', '', 'Adding the roux off the heat stops lumps.'));
  steps.push(st('Turn the heat back to low and simmer, stirring often so it doesn’t stick, until thick and glossy.', 'low 5m #Thicken'));
  steps.push(st('Serve the curry over the rice.'));
  return make({
    id: `jc-${pk}`,
    name: `Japanese curry with ${p.name}`,
    blurb: 'Thick, mild and a little sweet, made easy with curry roux blocks. Pure comfort food.',
    cuisine: 'Japanese',
    cats: ['soups', 'comfort'],
    servings: 4,
    minutes: 35 + (pk === 'chicken' || pk === 'tofu' ? 0 : p.min - 15),
    ing: [...p.ing, '1 onion', '2 carrot', '2 yukon-potatoes', '2½ cup water', '4 curry-roux, about half a box', '1 tbsp vegetable-oil', ...R.ing],
    steps,
    equipment: ['Large pot with a lid', 'Cutting board and knife', ...R.eq],
    keeps: 'Keeps 4 days in the fridge. Freezes well without the potatoes.',
  });
}

function jamaicanCurry(pk) {
  const p = CP[pk];
  return make({
    id: `jm-curry-${pk}`,
    name: `Jamaican curry ${p.name}`,
    blurb: 'Warm Caribbean curry with thyme, allspice and potatoes, served with rice.',
    cuisine: 'Jamaican',
    cats: ['soups'],
    servings: 3,
    minutes: 50,
    ing: [...p.ing, '2 tbsp curry-powder', '½ tsp allspice', '1 tsp dried-thyme', '1 onion', '3 clove garlic, minced', '1 tsp ginger, grated', '½ jalapeno, minced', '2 yukon-potatoes, cubed', '1 can coconut-milk=coconut milk (light is fine)', '1 cup water', '1 tsp salt', '2 tbsp vegetable-oil', ...RICE3.ing],
    steps: [
      ...RICE3.first,
      st('Dice the onion and cut the potatoes into 1-inch cubes.'),
      st('Heat the oil in a pot over medium heat. Add the curry powder and stir for 1 minute until it darkens slightly.', 'med 1m', '', 'Jamaican cooks toast the curry powder first. It makes the flavor deeper.'),
      st('Add the onion, garlic, ginger and jalapeño and cook, stirring, until soft.', 'med 4m #Onion'),
      st(`Add ${pk === 'shrimp' ? 'the potatoes' : `the ${p.name} and potatoes`}, allspice, thyme and salt, and stir to coat.`),
      st('Pour in the coconut milk and water, bring to a simmer, cover and cook.', `medlow ${pk === 'shrimp' ? 15 : 20}m #Curry`, 'The potatoes are tender and the sauce has thickened.'),
      ...(pk === 'shrimp' ? [st('Add the shrimp and simmer until pink.', 'medlow 4m #Shrimp', 'Pink and curled.')] : []),
      st('Taste, add salt if needed, and serve over the rice.'),
    ],
    equipment: ['Large pot with a lid', 'Cutting board and knife', ...RICE3.eq],
  });
}

// ---------- fried rice ----------
const FR = [
  { key: 'chicken', name: 'Chicken fried rice', p: ['¾ lb chicken-thigh, diced small'], pText: 'Cook the diced chicken, stirring, until no pink is left, then move it to a plate.', pMin: 5 },
  { key: 'shrimp', name: 'Shrimp fried rice', p: ['¾ lb shrimp, cut in half'], pText: 'Cook the shrimp until pink, then move them to a plate.', pMin: 3 },
  { key: 'pork', name: 'Pork fried rice', p: ['½ lb ground-pork'], pText: 'Cook the pork, breaking it up, until browned, then move it to a plate.', pMin: 5 },
  { key: 'beef', name: 'Beef fried rice', p: ['½ lb sirloin, diced small'], pText: 'Cook the beef until browned, about 2 minutes, then move it to a plate.', pMin: 2 },
  { key: 'egg', name: 'Egg fried rice', p: ['2 eggs=2 more eggs'], pText: '', pMin: 0, veg: true },
  { key: 'bacon', name: 'Bacon and egg fried rice', p: ['4 slice bacon, chopped'], pText: 'Cook the chopped bacon until crisp, then move it to a plate. Pour off all but 1 tablespoon of the fat and use that instead of oil below.', pMin: 6 },
  { key: 'pineapple', name: 'Thai pineapple fried rice', p: ['½ lb shrimp', '1 cup pineapple', '2 tbsp cashews'], pText: 'Cook the shrimp until pink, then move them to a plate. Add the pineapple with the vegetables.', pMin: 3, cuisine: 'Thai', fish: true },
  { key: 'kimchi', name: 'Kimchi fried rice', p: ['1 cup kimchi, chopped, plus 2 tbsp of its juice', '4 slice bacon=bacon or ham, chopped'], pText: 'Cook the bacon until crisp, then add the chopped kimchi and cook 3 minutes until it smells tangy and toasty.', pMin: 6, cuisine: 'Korean', gochu: true },
  { key: 'nasi-goreng', name: 'Indonesian nasi goreng', p: ['½ lb chicken-thigh, diced small', '1 shallot, sliced'], pText: 'Cook the chicken and shallot until the chicken has no pink, then move to a plate.', pMin: 5, cuisine: 'Indonesian', sweetSoy: true },
];

function friedRice(r) {
  const steps = [
    st('Use cold, cooked rice. Fresh hot rice turns mushy. Break up any clumps with your fingers.', '', '', 'No leftover rice? Cook it, spread it on a plate, and chill it uncovered in the fridge for 30 minutes.'),
    st('Dice the onion and carrot small. Slice the scallions, keeping the white and green parts apart.'),
    st(`Stir the soy sauce${r.sweetSoy ? ', brown sugar and sriracha' : r.gochu ? ', gochujang and sesame oil' : ', oyster sauce and sesame oil'} together in a small bowl.`),
  ];
  if (r.pText) steps.push(st(`Heat 1 tablespoon of oil in a wok or large skillet over medium-high heat. ${r.pText}`, `medhigh ${r.pMin}m #Protein`));
  steps.push(st('Add 1 tablespoon of oil, the onion, carrot, peas and the white scallion parts. Stir-fry until soft.', 'medhigh 3m #Vegetables'));
  steps.push(st('Push everything to one side. Crack the eggs into the empty spot and scramble them with the spatula until just set, then mix them in.', 'medhigh 1m'));
  steps.push(st('Turn the heat to high. Add the rice and spread it out. Let it sit 1 minute to toast, then stir and repeat a few times.', 'high 4m #Rice', 'The rice is hot and some grains are lightly crispy.'));
  steps.push(st('Put the cooked protein back in, pour the sauce over, and toss until every grain is colored.', 'high 1m'));
  steps.push(st('Stir in the green scallions and serve.'));
  return make({
    id: `fr-${r.key}`,
    name: r.name,
    blurb: 'Better than takeout and the best use for leftover rice. Ready in 20 minutes.',
    cuisine: r.cuisine || 'Chinese',
    cats: ['one-pan'],
    servings: 2,
    minutes: 20,
    ing: [...r.p, '3 cup cooked-rice', '2 eggs', '½ onion', '1 carrot', '½ cup peas', '3 scallions', '2 tbsp soy-sauce', ...(r.sweetSoy ? ['1 tbsp brown-sugar', '1 tsp sriracha'] : r.gochu ? ['1 tbsp gochujang', '1 tsp sesame-oil'] : ['1 tbsp oyster-sauce', '1 tsp sesame-oil']), '2 tbsp vegetable-oil'],
    steps,
    equipment: ['Wok or large skillet', 'Spatula', 'Cutting board and knife'],
    keeps: 'Keeps 3 days in the fridge. Reheat in a hot skillet.',
  });
}

// ---------- noodles ----------
const NOODLE_P = {
  chicken: { name: 'chicken', ing: ['¾ lb chicken-thigh, sliced thin'], min: 5 },
  beef: { name: 'beef', ing: ['¾ lb flank, sliced thin across the grain'], min: 3 },
  shrimp: { name: 'shrimp', ing: ['¾ lb shrimp'], min: 3 },
  tofu: { name: 'tofu', ing: ['1 package tofu-firm, pressed and cubed', '1 tbsp cornstarch'], min: 8 },
  pork: { name: 'pork', ing: ['¾ lb pork-tenderloin, sliced thin'], min: 4 },
  veggie: { name: 'vegetable', ing: [], min: 0 },
};

const NOODLES = [
  { key: 'lo-mein', name: '{P} lo mein', cuisine: 'Chinese', ps: 'chicken beef shrimp veggie', noodle: '8 oz lo-mein', cook: 'Cook the noodles in boiling water according to the package, drain, and rinse with cold water so they don’t stick.', sauce: ['3 tbsp soy-sauce', '1 tbsp oyster-sauce', '1 tsp sugar', '1 tsp sesame-oil'], veg: ['2 cup cabbage, shredded', '1 carrot, cut into thin sticks', '1 cup mushrooms, sliced', '3 scallions, cut into 2-inch pieces'], aroma: ['2 clove garlic, minced'] },
  { key: 'pad-thai', name: '{P} pad thai', cuisine: 'Thai', ps: 'chicken shrimp tofu', noodle: '6 oz rice-noodles', cook: 'Soak the rice noodles in very hot tap water for 10 minutes until bendy but still firm, then drain.', sauce: ['3 tbsp tamarind=tamarind concentrate (or 2 tbsp lime juice + 1 tbsp brown sugar)', '2 tbsp fish-sauce', '2 tbsp brown-sugar', '1 tsp sriracha'], veg: ['1 cup bean-sprouts', '3 scallions, cut into 2-inch pieces'], aroma: ['2 clove garlic, minced', '1 shallot, sliced'], egg: true, garnish: ['¼ cup peanuts, chopped', '1 lime, cut into wedges'], garnishText: 'Top with chopped peanuts, and squeeze lime over before eating.', tip: 'Pad thai noodles go from chewy to mushy fast. Underdo them in the soak; they finish in the pan.' },
  { key: 'drunken', name: 'Drunken noodles with {p}', cuisine: 'Thai', ps: 'chicken beef shrimp', noodle: '8 oz rice-noodles=wide rice noodles', cook: 'Soak the wide rice noodles in very hot tap water for 10 minutes until bendy, then drain.', sauce: ['2 tbsp oyster-sauce', '1 tbsp soy-sauce', '1 tbsp fish-sauce', '1 tsp brown-sugar', '1 tbsp water'], veg: ['1 bell-pepper, sliced', '½ onion, sliced', '1 cup thai-basil'], aroma: ['4 clove garlic, minced', '2 thai-chili, sliced'] },
  { key: 'pad-see-ew', name: 'Pad see ew with {p}', cuisine: 'Thai', ps: 'chicken beef', noodle: '8 oz rice-noodles=wide rice noodles', cook: 'Soak the wide rice noodles in very hot tap water for 10 minutes, then drain.', sauce: ['2 tbsp soy-sauce', '1 tbsp oyster-sauce', '1 tbsp brown-sugar', '1 tsp white-vinegar'], veg: ['1 bunch broccolini=Chinese broccoli or broccolini, cut into 2-inch pieces'], aroma: ['3 clove garlic, minced'], egg: true },
  { key: 'yakisoba', name: '{P} yakisoba', cuisine: 'Japanese', ps: 'pork chicken', noodle: '2 package ramen', cook: 'Cook the ramen noodles in boiling water for 2 minutes (toss the flavor packets), drain and rinse with cold water.', sauce: ['2 tbsp worcestershire', '1 tbsp soy-sauce', '1 tbsp ketchup', '1 tsp sugar'], veg: ['2 cup cabbage, chopped', '1 carrot, cut into thin sticks', '½ onion, sliced'], aroma: [] },
  { key: 'udon', name: '{P} udon stir-fry', cuisine: 'Japanese', ps: 'beef chicken', noodle: '2 package udon', cook: 'Loosen the udon in a bowl of hot tap water for 1 minute, then drain.', sauce: ['3 tbsp soy-sauce', '1 tbsp mirin', '1 tbsp oyster-sauce', '1 tsp sugar'], veg: ['1 cup mushrooms=shiitake mushrooms, sliced', '2 bok-choy, chopped', '2 scallions, sliced'], aroma: ['2 clove garlic, minced'] },
  { key: 'peanut-noodles', name: 'Spicy peanut noodles with {p}', cuisine: 'Asian', ps: 'chicken tofu', noodle: '8 oz lo-mein=spaghetti or lo mein noodles', cook: 'Cook the noodles according to the package, drain and rinse with cold water.', sauce: ['3 tbsp peanut-butter', '2 tbsp soy-sauce', '1 tbsp honey', '1 tbsp rice-vinegar', '1 tsp sriracha', '3 tbsp water=hot water'], veg: ['1 cucumber, cut into thin sticks', '1 carrot, grated', '2 scallions, sliced'], aroma: [], cold: true, garnish: ['2 tbsp peanuts, chopped'], garnishText: 'Top with chopped peanuts.' },
  { key: 'garlic-noodles', name: 'Garlic butter noodles with {p}', cuisine: 'Vietnamese', ps: 'shrimp chicken', noodle: '8 oz lo-mein=spaghetti', cook: 'Cook the spaghetti in salted boiling water according to the package and drain, saving ½ cup of the water.', sauce: ['2 tbsp oyster-sauce', '1 tbsp soy-sauce', '1 tsp sugar'], veg: ['3 scallions, sliced'], aroma: ['8 clove garlic, minced', '3 tbsp butter'], cheese: true },
  { key: 'singapore', name: 'Singapore noodles with {p}', cuisine: 'Singaporean', ps: 'shrimp chicken', noodle: '6 oz vermicelli', cook: 'Soak the thin rice noodles in very hot tap water for 5 minutes, then drain and cut into shorter lengths with scissors.', sauce: ['2 tbsp soy-sauce', '2 tsp curry-powder', '1 tsp sugar', '2 tbsp water'], veg: ['1 bell-pepper, sliced thin', '½ onion, sliced', '1 cup bean-sprouts'], aroma: ['2 clove garlic, minced'], egg: true },
  { key: 'japchae', name: 'Japchae (Korean glass noodles) with {p}', cuisine: 'Korean', ps: 'beef veggie', noodle: '6 oz glass-noodles', cook: 'Boil the glass noodles for 6 minutes, drain, rinse in cold water and cut into shorter lengths with scissors.', sauce: ['3 tbsp soy-sauce', '1 tbsp brown-sugar', '1 tbsp sesame-oil'], veg: ['1 carrot, cut into thin sticks', '½ onion, sliced', '1 cup mushrooms=shiitake mushrooms, sliced', '2 cup spinach'], aroma: ['2 clove garlic, minced'], garnish: ['1 tsp sesame-seeds'], garnishText: 'Sprinkle with sesame seeds. Japchae is good warm or at room temperature.' },
];

function noodles(n, pk) {
  const p = NOODLE_P[pk];
  const steps = [st(n.cook, '', '', n.tip || '')];
  if (p.ing.length) steps.push(st(`Slice or prep the ${p.name}${pk === 'tofu' ? ' and toss the cubes with the cornstarch' : ''}.`));
  steps.push(st(`Cut the vegetables. Stir the sauce ingredients together in a small bowl.`));
  if (p.ing.length) steps.push(st(`Heat 1 tablespoon of oil in a wok or large skillet over high heat. Cook the ${p.name}, stirring now and then, until cooked through, then move to a plate.`, `high ${p.min}m #${cap(p.name)}`));
  if (n.egg) steps.push(st('Add a little more oil, crack in the eggs and scramble them until just set. Push them to the side.', 'medhigh 1m'));
  if (n.aroma.length) steps.push(st(`${n.cheese ? 'Turn the heat to medium. Melt the butter, add the garlic and cook gently' : 'Add 1 tablespoon of oil and the garlic (and shallot or chili if using), and stir'} until fragrant.`, n.cheese ? 'med 2m #Garlic' : 'high', '', n.cheese ? 'Low and slow makes garlic sweet. Brown garlic tastes bitter.' : ''));
  if (!n.cold) steps.push(st('Add the vegetables (keep any basil or bean sprouts for the end) and stir-fry until crisp-tender.', 'high 3m #Vegetables'));
  if (n.cold) steps.push(st('Toss the noodles with the sauce until coated, then add the vegetables and the cooked protein. Serve cold or at room temperature.'));
  else steps.push(st(`Add the noodles, the ${p.ing.length ? p.name + ', ' : ''}and the sauce. Toss with tongs until the noodles soak up the sauce.${n.cheese ? ' Add splashes of the saved pasta water until glossy, then stir in the Parmesan.' : ''}`, 'high 2m #Toss', 'Every noodle is coated and hot.'));
  if (!n.cold) steps.push(st('Toss in any basil, bean sprouts or scallions and cook 30 seconds more.'));
  if (n.garnishText) steps.push(st(n.garnishText));
  const ing = [n.noodle, ...p.ing, ...n.sauce, ...n.veg, ...n.aroma, ...(n.egg ? ['2 eggs'] : []), ...(n.garnish || []), ...(n.cheese ? ['¼ cup parmesan'] : []), '2 tbsp vegetable-oil'];
  return make({
    id: `nd-${n.key}-${pk}`,
    name: cap(n.name.replace('{p}', p.name).replace('{P}', cap(p.name))),
    blurb: `Restaurant-style ${n.name.replace(/\{P\}|\{p\}|with/g, '').replace(/\(.*\)/, '').trim().toLowerCase()} you can make in one pan.`.replace(/thai|japanese|korean|singapore/gi, (w) => w[0].toUpperCase() + w.slice(1)),
    cuisine: n.cuisine,
    cats: ['pasta'],
    servings: 2,
    minutes: 25 + (pk === 'tofu' ? 15 : 0),
    ing,
    steps,
    equipment: ['Wok or large skillet', 'Large pot or bowl for the noodles', 'Tongs', 'Cutting board and knife'],
    keeps: 'Best fresh. Keeps 2 days in the fridge.',
  });
}

export function buildWok() {
  const out = [];
  for (const s of SAUCES) for (const pk of s.ps.split(' ')) out.push(stirFry(s, pk));
  for (const c of THAI) for (const pk of c.ps.split(' ')) out.push(thaiCurry(c, pk));
  for (const c of INDIAN) for (const pk of c.ps.split(' ')) out.push(indianCurry(c, pk));
  for (const pk of ['chicken', 'beef-stew', 'pork', 'tofu']) out.push(japaneseCurry(pk));
  for (const pk of ['chicken', 'shrimp', 'chickpea']) out.push(jamaicanCurry(pk));
  for (const r of FR) out.push(friedRice(r));
  for (const n of NOODLES) for (const pk of n.ps.split(' ')) out.push(noodles(n, pk));
  return out;
}
