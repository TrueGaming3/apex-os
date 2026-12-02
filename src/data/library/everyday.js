// Burgers, protein salads, breakfasts and shakes: everyday food built from a
// few shared methods.
import { make, st } from './build.js';

const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);

// ---------- burgers (4 burgers) ----------
const PATTY = {
  beef: { name: '', ing: ['1⅓ lb ground-beef', '1 tsp salt', '½ tsp pepper'], shape: 'Divide the beef into 4 equal balls and press each into a patty ¾ inch thick and a little wider than the bun. Press a shallow dent in the center with your thumb so it doesn’t puff up.', cook: [4, 3], temp: 160, med: 'medhigh' },
  smash: { name: 'smash', ing: ['1⅓ lb ground-beef', '1 tsp salt', '½ tsp pepper'], smash: true, temp: 160, med: 'high' },
  turkey: { name: 'turkey', ing: ['1⅓ lb ground-turkey', '1 tsp worcestershire', '½ tsp garlic-powder', '1 tsp salt', '½ tsp pepper'], shape: 'Mix the turkey with the Worcestershire, garlic powder, salt and pepper, then shape into 4 patties ¾ inch thick. Wet your hands so it doesn’t stick.', cook: [5, 5], temp: 165, med: 'med' },
  chicken: { name: 'chicken', ing: ['1⅓ lb ground-chicken', '¼ cup panko', '1 tsp garlic-powder', '1 tsp salt', '½ tsp pepper'], shape: 'Mix the chicken with the panko, garlic powder, salt and pepper and shape into 4 patties. Wet your hands; it’s sticky.', cook: [5, 5], temp: 165, med: 'med' },
  salmon: { name: 'salmon', ing: ['1¼ lb salmon=skinless salmon fillet', '1 egg', '⅓ cup panko', '1 tbsp dijon', '2 scallions, sliced', '¾ tsp salt'], shape: 'Chop the salmon into very small pieces with a big knife (or pulse a few times in a food processor). Mix with the egg, panko, Dijon, scallions and salt and shape 4 patties. Chill 15 minutes to firm up.', cook: [4, 3], temp: 145, med: 'med' },
  'black-bean': { name: 'black bean', ing: ['2 can black-beans, drained and patted dry', '½ cup panko', '1 egg', '1 tsp cumin', '1 tsp chili-powder', '½ tsp garlic-powder', '½ tsp salt'], shape: 'Mash the beans with a fork, leaving some chunks. Mix in the panko, egg, cumin, chili powder, garlic powder and salt and shape 4 patties.', cook: [5, 4], temp: 0, med: 'med', veg: true },
  lamb: { name: 'lamb', ing: ['1⅓ lb ground-lamb', '1 tsp cumin', '1 tsp oregano', '1 clove garlic, grated', '1 tsp salt', '½ tsp pepper'], shape: 'Mix the lamb with the cumin, oregano, garlic, salt and pepper and shape 4 patties ¾ inch thick.', cook: [4, 4], temp: 160, med: 'medhigh' },
};
const STYLE = {
  classic: { name: 'Classic {p}cheeseburgers', top: ['4 slice american', '4 bun', '4 romaine=lettuce leaves', '1 tomato, sliced', '¼ red-onion, thinly sliced', '4 slice pickles', '2 tbsp ketchup', '1 tbsp mustard'], finish: 'Build: bun, lettuce, patty, tomato, onion, pickles, ketchup and mustard.', cheese: true },
  bacon: { name: 'Bacon BBQ {p}burgers', top: ['6 slice bacon', '4 slice cheddar', '4 bun', '¼ cup bbq-sauce', '1 cup onion=crispy onions or sliced raw onion'], pre: 'Cook the bacon in the skillet over medium heat until crisp, about 8 minutes. Drain on paper towels and cut each slice in half.', finish: 'Build: bun, patty, barbecue sauce, bacon and onions.', cheese: true },
  mushroom: { name: 'Mushroom Swiss {p}burgers', top: ['8 oz mushrooms, sliced', '1 tbsp butter', '4 slice swiss', '4 brioche-bun'], pre: 'Melt the butter in the skillet over medium-high heat and cook the mushrooms with a pinch of salt until browned, about 7 minutes. Set aside.', finish: 'Pile the mushrooms on each patty and close up the bun.', cheese: true },
  jalapeno: { name: 'Jalapeño popper {p}burgers', top: ['4 oz cream-cheese, softened', '2 jalapeno, minced', '4 slice pepper-jack', '4 bun', '4 romaine=lettuce leaves'], pre: 'Mix the cream cheese and minced jalapeños.', finish: 'Spread the jalapeño cream cheese on the top buns and build with lettuce and the patty.', cheese: true },
  hawaiian: { name: 'Teriyaki pineapple {p}burgers', top: ['4 slice pineapple=pineapple rings', '¼ cup teriyaki-sauce', '4 slice swiss', '4 bun'], pre: '', finish: 'Brush the patties with teriyaki sauce, sear the pineapple rings in the hot pan 1 minute per side, and stack them on.', cheese: true },
  greek: { name: 'Greek {p}burgers with tzatziki', top: ['½ cup feta', '½ cup tzatziki', '4 pita=pita or buns', '1 tomato, sliced', '¼ red-onion, thinly sliced', '½ cucumber, sliced'], finish: 'Stuff each pita or bun with a patty, tzatziki, feta, tomato, cucumber and onion.' },
  southwest: { name: 'Southwest {p}burgers with guacamole', top: ['4 slice pepper-jack', '½ cup guacamole', '¼ cup salsa', '4 bun'], finish: 'Top each patty with guacamole and salsa.', cheese: true },
  lettuce: { name: 'Lettuce-wrap {p}burgers', top: ['2 head butter-lettuce', '4 slice cheddar', '1 tomato, sliced', '4 slice pickles', '2 tbsp mustard', '4 slice bacon'], pre: 'Cook the bacon in the skillet over medium heat until crisp, about 8 minutes.', finish: 'Wrap each patty with cheese, bacon, tomato, pickles and mustard in a few big lettuce leaves instead of a bun.', cheese: true },
  'patty-melt': { name: '{p}patty melts', top: ['2 onion, thinly sliced', '1 tbsp butter', '8 slice swiss', '8 slice rye-bread', '2 tbsp butter=more butter, softened, for the bread'], pre: 'Melt 1 tablespoon butter in the skillet over medium-low heat and cook the onions, stirring now and then, until deep golden and sweet.', preMin: 20, finish: 'Make each sandwich: rye, Swiss, patty, onions, Swiss, rye. Butter the outsides and toast in the skillet over medium heat, 3 minutes per side, until golden and melty.', cheese: true, oval: true },
};
const BURGERS = 'beef:classic beef:bacon beef:mushroom beef:jalapeno beef:hawaiian beef:southwest beef:lettuce beef:patty-melt smash:classic smash:bacon smash:lettuce turkey:classic turkey:greek turkey:southwest turkey:lettuce chicken:hawaiian chicken:southwest salmon:greek black-bean:southwest black-bean:classic lamb:greek';

function burger(pk, sk) {
  const p = PATTY[pk];
  const s = STYLE[sk];
  const steps = [];
  if (s.pre) steps.push(st(s.pre.replace('the skillet', 'a large skillet'), s.preMin ? `medlow ${s.preMin}m #Onions` : ''));
  if (p.smash) {
    steps.push(st('Divide the beef into 8 loose balls (2 thin patties per burger). Don’t pack them.'));
    steps.push(st('Heat a large cast-iron skillet over high heat for 3 minutes until very hot. Add 2 or 3 balls, then smash each flat with a sturdy spatula pressed down hard for 10 seconds. Season the tops with salt and pepper.', 'high', '', 'Put a square of parchment between the meat and the spatula so it doesn’t stick.'));
    steps.push(st('Cook without moving until the edges are lacy and deep brown, then scrape them up and flip.', 'high 2m #Smash', 'A dark brown, crispy crust.'));
    steps.push(st(`Cook the second side${s.cheese ? ', with a slice of cheese on top of every other patty' : ''}, then stack two patties together.`, 'high 1m #Second side', 'Cooked through with no pink (they’re thin, so 1 minute is plenty).'));
  } else {
    steps.push(st(p.shape + (p.ing.length === 3 ? ' Season both sides with the salt and pepper right before cooking.' : '')));
    steps.push(st(`Heat 1 teaspoon of oil in a large skillet or grill pan over ${p.med === 'medhigh' ? 'medium-high' : 'medium'} heat. Cook the patties without pressing on them.`, `${p.med} ${p.cook[0]}m #First side`, 'A brown crust underneath.', 'Pressing squeezes out the juices.'));
    steps.push(st(`Flip and cook the other side${s.cheese ? '. Lay the cheese on for the last minute and cover the pan so it melts' : ''}.`, `${p.med} ${p.cook[1]}m #Second side`, p.temp ? `An instant-read thermometer reads ${p.temp}°F in the center.` : 'Hot through and crisp on both sides.'));
  }
  if (!s.oval) steps.push(st('Toast the cut sides of the buns in the hot pan for 1 minute.'));
  steps.push(st(s.finish));
  const pname = p.name ? `${p.name} ` : '';
  return make({
    id: `bg-${pk}-${sk}`,
    name: cap(s.name.replace('{p}', pk === 'smash' ? 'smash ' : pname).replace('{p}', pname)).replace('Classic smash cheeseburgers', 'Classic smash burgers'),
    blurb: `${p.smash ? 'Thin, crispy-edged smash patties' : 'Juicy, well-seasoned patties'} done in one skillet.`,
    cuisine: sk === 'greek' ? 'Greek' : 'American',
    cats: ['sandwiches', ...(p.veg ? [] : []), ...(sk === 'lettuce' ? [] : ['comfort'])],
    servings: 4,
    minutes: 25 + (s.preMin || 0) + (pk === 'salmon' ? 15 : 0),
    ing: [...p.ing, ...s.top, '1 tsp vegetable-oil'],
    steps,
    equipment: ['Large skillet (cast iron is best) or grill pan', 'Spatula', ...(p.temp ? ['Instant-read thermometer'] : [])],
    store: { prep: 'good', fridge: 3, freeze: 3, reheat: 'Store patties apart from the buns and toppings. Microwave a patty for 1 minute, or freeze cooked patties between parchment for quick lunches.' },
  });
}

// ---------- big salads with protein (2 servings) ----------
const SALAD_P = {
  chicken: { name: 'grilled chicken', ing: ['1 lb chicken-breast, 2 breasts', '1 tbsp olive-oil', '½ tsp salt', '½ tsp garlic-powder', '¼ tsp pepper'], steps: [st('Pound the chicken to an even ¾ inch, rub with oil and season with the salt, garlic powder and pepper.'), st('Cook in a skillet or grill pan over medium-high heat, flipping once.', 'medhigh 11m #Chicken', 'An instant-read thermometer reads 165°F.'), st('Rest 5 minutes, then slice.', '5m #Rest')] },
  steak: { name: 'steak', ing: ['¾ lb sirloin', '1 tsp olive-oil', '½ tsp salt', '¼ tsp pepper'], steps: [st('Pat the steak dry and season with salt and pepper.'), st('Sear in a very hot skillet with the oil over high heat, flipping once.', 'high 8m #Steak', '135°F in the center for medium.'), st('Rest 5 minutes, then slice thin across the grain.', '5m #Rest')] },
  salmon: { name: 'salmon', ing: ['2 salmon', '1 tsp olive-oil', '½ tsp salt', '¼ tsp pepper'], steps: [st('Pat the salmon dry and season with salt and pepper.'), st('Cook skin side down in a skillet with the oil over medium-high heat, then flip for the last 2 minutes.', 'medhigh 8m #Salmon', 'It flakes easily with a fork.')] },
  shrimp: { name: 'shrimp', ing: ['¾ lb shrimp', '1 tsp olive-oil', '½ tsp salt', '½ tsp garlic-powder', '¼ tsp paprika'], steps: [st('Toss the shrimp with the oil, salt, garlic powder and paprika.'), st('Cook in a hot skillet over medium-high heat in one layer, flipping once.', 'medhigh 4m #Shrimp', 'Pink and curled.')] },
  chickpea: { name: 'crispy chickpea', ing: ['1 can chickpeas, drained and patted dry', '1 tbsp olive-oil', '½ tsp smoked-paprika', '½ tsp salt'], steps: [st('Toss the chickpeas with the oil, smoked paprika and salt. Air fry at 400°F or pan-fry over medium-high heat, shaking often.', 'medhigh 12m #Chickpeas', 'Crunchy on the outside.')] },
};
const SALADS = [
  { key: 'caesar', name: '{P} Caesar salad', base: ['1 head romaine, chopped', '½ cup parmesan', '1 cup croutons=croutons'], dress: ['¼ cup caesar-dressing', '½ lemon, juiced'], ps: 'chicken steak salmon shrimp', text: 'Toss the romaine with the Caesar dressing and lemon juice, then the Parmesan and croutons.', cuisine: 'Italian-American' },
  { key: 'cobb', name: '{P} Cobb salad', base: ['1 head romaine, chopped', '4 slice bacon', '2 eggs', '1 avocado, diced', '1 cup cherry-tomatoes, halved', '¼ cup blue-cheese'], dress: ['3 tbsp ranch-dressing=ranch or blue cheese dressing'], ps: 'chicken steak shrimp', pre: [st('Boil the eggs for 10 minutes, cool in cold water, peel and chop.', 'high 10m #Eggs'), st('Cook the bacon in a skillet over medium heat until crisp, then crumble.', 'med 8m #Bacon')], text: 'Arrange the lettuce on plates with rows of the protein, bacon, egg, avocado, tomatoes and blue cheese. Drizzle with dressing.' },
  { key: 'greek', name: '{P} Greek salad', base: ['1 head romaine, chopped', '1 cucumber, chopped', '1 cup cherry-tomatoes, halved', '¼ red-onion, thinly sliced', '½ cup feta', '12 olives'], dress: ['3 tbsp olive-oil', '1 tbsp red-wine-vinegar', '½ lemon, juiced', '½ tsp oregano', '1 pinch salt'], ps: 'chicken shrimp salmon chickpea', text: 'Whisk the olive oil, vinegar, lemon, oregano and salt. Toss with the vegetables, then add feta and olives.', cuisine: 'Greek' },
  { key: 'asian', name: 'Asian sesame {p} salad', base: ['4 cup cabbage, shredded', '2 cup romaine, chopped', '1 carrot, grated', '1 can mandarin-oranges', '¼ cup sliced-almonds', '2 scallions, sliced'], dress: ['2 tbsp rice-vinegar', '1 tbsp soy-sauce', '1 tbsp sesame-oil', '1 tbsp honey', '1 tsp ginger, grated'], ps: 'chicken steak salmon shrimp', text: 'Whisk the vinegar, soy sauce, sesame oil, honey and ginger. Toss with the cabbage, lettuce and carrot, then top with oranges, almonds and scallions.', cuisine: 'Asian' },
  { key: 'southwest', name: 'Southwest {p} salad', base: ['1 head romaine, chopped', '1 can black-beans, drained and rinsed', '1 cup corn', '1 cup cherry-tomatoes, halved', '1 avocado, diced', '½ cup mexican-cheese', '1 cup tortilla-chips, crushed'], dress: ['⅓ cup ranch-dressing', '2 tbsp salsa', '½ lime, juiced'], ps: 'chicken steak shrimp', text: 'Stir the ranch, salsa and lime juice into a dressing. Toss with the lettuce, beans, corn and tomatoes, and top with avocado, cheese and crushed chips.', cuisine: 'Tex-Mex' },
  { key: 'strawberry', name: 'Strawberry spinach salad with {p}', base: ['6 cup spinach', '1½ cup strawberries, sliced', '¼ cup goat-cheese', '¼ cup pecans', '¼ red-onion, thinly sliced'], dress: ['3 tbsp olive-oil', '1 tbsp balsamic', '1 tsp honey', '1 tsp dijon'], ps: 'chicken salmon', text: 'Whisk the oil, balsamic, honey and Dijon. Toss with the spinach and onion, then top with strawberries, goat cheese and pecans.' },
  { key: 'kale', name: 'Kale crunch salad with {p}', base: ['1 bunch kale, stems removed, thinly sliced', '1 apple, diced', '¼ cup dried-cranberries', '¼ cup pumpkin-seeds', '¼ cup parmesan'], dress: ['3 tbsp olive-oil', '1 lemon, juiced', '1 tsp dijon', '1 tsp honey', '1 pinch salt'], ps: 'chicken salmon chickpea', text: 'Whisk the dressing. Massage it into the kale with your hands for 1 minute until the leaves darken and soften, then add the apple, cranberries, seeds and Parmesan.', tip: 'Massaging kale takes away its toughness and bitterness.' },
  { key: 'thai-beef', name: 'Thai {p} salad', base: ['4 cup mixed-greens', '1 cucumber, sliced', '1 cup cherry-tomatoes, halved', '¼ red-onion, thinly sliced', '½ cup mint', '½ cup cilantro'], dress: ['2 tbsp fish-sauce', '2 lime, juiced', '1 tbsp brown-sugar', '1 thai-chili, minced'], ps: 'steak shrimp', text: 'Stir the fish sauce, lime juice, brown sugar and chili until the sugar dissolves. Toss with the greens, vegetables and herbs.', cuisine: 'Thai' },
  { key: 'wedge', name: 'Steakhouse wedge salad with {p}', base: ['1 head iceberg, cut into 4 wedges', '4 slice bacon', '1 cup cherry-tomatoes, halved', '¼ cup blue-cheese', '2 tbsp red-onion, finely diced'], dress: ['⅓ cup ranch-dressing=blue cheese or ranch dressing'], ps: 'steak chicken', pre: [st('Cook the bacon over medium heat until crisp, then crumble.', 'med 8m #Bacon')], text: 'Put 2 wedges on each plate, pour the dressing over, and top with bacon, tomatoes, blue cheese and onion.' },
];

function salad(s, pk) {
  const p = SALAD_P[pk];
  const pn = p.name;
  return make({
    id: `sl-${s.key}-${pk}`,
    name: cap(s.name.replace('{P}', cap(pn)).replace('{p}', pn)),
    blurb: `A big, filling salad that eats like a meal.`,
    cuisine: s.cuisine || 'American',
    cats: ['salads'],
    servings: 2,
    minutes: 25,
    ing: [...p.ing, ...s.base, ...s.dress],
    steps: [...(s.pre || []), ...p.steps, st(`Make the dressing in a jar or bowl: ${s.dress.length > 1 ? 'mix the dressing ingredients' : 'have the dressing ready'}.`), st(s.text, '', '', s.tip || ''), st(`Top with the ${pn}.`)],
    equipment: ['Large bowl', 'Skillet or grill pan', 'Cutting board and knife'],
  });
}

// ---------- breakfast ----------
const OMELETS = [
  { key: 'western', name: 'Western omelet', fill: ['¼ cup ham, diced', '¼ bell-pepper, diced', '2 tbsp onion, diced', '¼ cup cheddar'], cook: true },
  { key: 'spinach-feta', name: 'Spinach and feta omelet', fill: ['1 cup spinach', '3 tbsp feta', '4 cherry-tomatoes, halved'], cook: true },
  { key: 'mushroom-swiss', name: 'Mushroom and Swiss omelet', fill: ['½ cup mushrooms, sliced', '1 slice swiss, torn'], cook: true },
  { key: 'bacon-cheddar', name: 'Bacon cheddar omelet', fill: ['2 slice bacon, cooked and crumbled', '¼ cup cheddar', '1 scallions, sliced'] },
  { key: 'mexican', name: 'Chorizo and pepper jack omelet', fill: ['2 oz chorizo', '¼ cup pepper-jack', '2 tbsp salsa', '¼ avocado, sliced'], cook: true },
  { key: 'greek', name: 'Greek omelet', fill: ['½ cup spinach', '2 tbsp feta', '4 olives, sliced', '2 tbsp tomato, diced'], cook: true },
  { key: 'caprese', name: 'Caprese omelet', fill: ['2 oz fresh-mozzarella', '4 cherry-tomatoes, halved', '4 basil'] },
  { key: 'lox', name: 'Smoked salmon and cream cheese omelet', fill: ['2 oz smoked-salmon', '1 tbsp cream-cheese', '1 tsp dill=fresh dill or chives'] },
  { key: 'egg-white', name: 'Egg white veggie omelet', fill: ['¼ bell-pepper, diced', '½ cup spinach', '2 tbsp onion, diced', '2 tbsp feta'], whites: true, cook: true },
];

function omelet(o) {
  const eggs = o.whites ? ['1 cup egg-whites'] : ['3 eggs', '1 tbsp milk'];
  return make({
    id: `om-${o.key}`,
    name: o.name,
    blurb: 'A soft, folded omelet in about 10 minutes. High protein, low carb.',
    cuisine: o.key === 'greek' ? 'Greek' : 'American',
    cats: ['breakfast'],
    servings: 1,
    minutes: 12,
    ing: [...eggs, '1 pinch salt', '1 pinch pepper', '2 tsp butter', ...o.fill],
    steps: [
      st('Beat the eggs (or whites) with the milk, salt and pepper in a bowl with a fork for 30 seconds until no streaks remain.'),
      ...(o.cook ? [st('Melt 1 teaspoon butter in an 8 to 10-inch nonstick skillet over medium heat and cook the vegetables and any raw meat, stirring, until soft. Move to a plate.', 'med 4m #Filling')] : []),
      st('Melt the remaining butter in the skillet over medium-low heat, swirling to coat. Pour in the eggs.', 'medlow'),
      st('As the edges set, push them toward the center with a spatula and tilt the pan so runny egg flows underneath. Keep going until the top is barely wet.', 'medlow 2m #Eggs', 'Set underneath, still a little glossy on top.'),
      st('Scatter the fillings (and any cheese) over one half. Fold the other half over and cook 1 minute more so the cheese melts.', 'low 1m #Fold'),
      st('Slide it onto a plate.'),
    ],
    equipment: ['8 to 10-inch nonstick skillet', 'Silicone spatula', 'Bowl and fork'],
    store: { prep: 'fresh', fridge: 2, freeze: 0, reheat: 'Best fresh. For meal prep, see the egg muffins and breakfast burritos.' },
  });
}

const OATS = [
  { key: 'pb-banana', name: 'Peanut butter banana overnight oats', add: ['1 tbsp peanut-butter', '½ banana, sliced'] },
  { key: 'chocolate', name: 'Chocolate protein overnight oats', add: ['1 tbsp cocoa-powder', '½ scoop whey-protein', '1 tbsp chocolate-chips'] },
  { key: 'berry', name: 'Berry cheesecake overnight oats', add: ['2 tbsp cream-cheese=whipped cream cheese', '½ cup berries', '1 tsp vanilla=a few drops vanilla'] },
  { key: 'apple-pie', name: 'Apple pie overnight oats', add: ['½ apple, diced', '½ tsp cinnamon', '1 pinch nutmeg', '1 tbsp walnuts'] },
  { key: 'tropical', name: 'Tropical mango coconut overnight oats', add: ['½ cup mango, diced', '1 tbsp coconut-flakes'] },
  { key: 'carrot-cake', name: 'Carrot cake overnight oats', add: ['¼ cup carrot=grated carrot', '½ tsp cinnamon', '1 tbsp raisins', '1 tbsp walnuts'] },
];

function oats(o) {
  return make({
    id: `oats-${o.key}`,
    name: o.name,
    blurb: 'Stir it together tonight, grab it from the fridge tomorrow. Make 4 jars on Sunday for the week.',
    cuisine: 'American',
    cats: ['breakfast'],
    servings: 1,
    minutes: 5,
    ing: ['½ cup oats', '½ cup milk=milk or almond milk', '⅓ cup greek-yogurt', '1 tsp chia-seeds', '1 tsp maple-syrup', ...o.add],
    steps: [
      st('In a jar or container with a lid, stir the oats, milk, yogurt, chia seeds and maple syrup.'),
      st('Stir in the flavorings (keep fresh fruit or crunchy toppings for the morning if you prefer).'),
      st('Cover and refrigerate overnight, at least 6 hours.', '', 'The oats are soft and creamy.'),
      st('In the morning, stir, add toppings, and eat cold. Too thick? Stir in a splash of milk.'),
    ],
    equipment: ['Jar or container with a lid'],
    store: { prep: 'great', fridge: 4, freeze: 0, reheat: 'Eat cold, or microwave 1 minute if you like it warm.' },
  });
}

const SHAKES = [
  { key: 'choc-pb', name: 'Chocolate peanut butter protein shake', ing: ['1 scoop whey-protein=chocolate whey protein', '1 tbsp peanut-butter', '1 banana, frozen', '1 cup milk', '½ cup ice'] },
  { key: 'strawberry-banana', name: 'Strawberry banana protein smoothie', ing: ['1 scoop whey-protein=vanilla whey protein', '1 cup strawberries, frozen', '½ banana', '1 cup almond-milk', '½ cup greek-yogurt'] },
  { key: 'green', name: 'Green protein smoothie', ing: ['1 scoop whey-protein=vanilla whey protein', '1 cup spinach', '½ banana, frozen', '½ cup pineapple, frozen', '1 tbsp almond-butter', '1 cup almond-milk'] },
  { key: 'berry', name: 'Triple berry smoothie', ing: ['1 cup berries, frozen', '½ cup greek-yogurt', '1 cup almond-milk', '1 tsp honey'] },
  { key: 'mocha', name: 'Mocha coffee protein shake', ing: ['1 scoop whey-protein=chocolate whey protein', '½ cup coffee', '½ cup milk', '1 tsp cocoa-powder', '1 cup ice'] },
  { key: 'mango-lassi', name: 'Mango lassi', ing: ['1 cup mango, frozen', '¾ cup greek-yogurt=plain yogurt', '½ cup milk', '1 tbsp honey', '1 pinch cardamom'], cuisine: 'Indian' },
  { key: 'pina', name: 'Piña colada protein smoothie', ing: ['1 scoop whey-protein=vanilla whey protein', '1 cup pineapple, frozen', '½ cup coconut-milk=light coconut milk', '½ cup water'], cuisine: 'Caribbean' },
  { key: 'keto', name: 'Keto chocolate avocado shake', ing: ['½ avocado', '1 tbsp cocoa-powder', '½ scoop whey-protein', '¼ cup heavy-cream', '¾ cup almond-milk', '2 tsp sweetener', '½ cup ice'] },
  { key: 'oat', name: 'Oatmeal breakfast smoothie', ing: ['¼ cup oats', '1 banana, frozen', '1 tbsp peanut-butter', '1 cup milk', '½ tsp cinnamon'] },
  { key: 'cookies', name: 'Cookies and cream protein shake', ing: ['1 scoop whey-protein=vanilla whey protein', '2 sandwich-cookies', '1 cup milk', '1 cup ice'] },
  { key: 'pb-j', name: 'PB and J smoothie', ing: ['1 cup strawberries, frozen', '1 tbsp peanut-butter', '½ cup greek-yogurt', '1 cup milk'] },
  { key: 'tropical-green', name: 'Tropical green smoothie', ing: ['1 cup spinach', '½ cup mango, frozen', '½ cup pineapple, frozen', '1 cup coconut-water', '1 tbsp chia-seeds'] },
];

function shake(s) {
  return make({
    id: `sh-${s.key}`,
    name: s.name,
    blurb: 'Blend and go. Prep tip: portion the dry and frozen parts into bags so mornings take 60 seconds.',
    cuisine: s.cuisine || 'American',
    cats: ['drinks', 'breakfast'],
    servings: 1,
    minutes: 5,
    ing: s.ing,
    steps: [
      st('Put the liquid in the blender first, then the soft things, then frozen fruit and ice on top.', '', '', 'Liquid at the bottom stops the blades from getting stuck.'),
      st('Blend on low for 10 seconds, then high until completely smooth.', '', 'No chunks or streaks.'),
      st('Too thick? Add a splash of liquid. Too thin? Add a few ice cubes. Pour and drink right away.'),
    ],
    equipment: ['Blender'],
  });
}

export function buildEveryday() {
  const out = [];
  for (const b of BURGERS.split(' ')) out.push(burger(...b.split(':')));
  for (const s of SALADS) for (const pk of s.ps.split(' ')) out.push(salad(s, pk));
  OMELETS.forEach((o) => out.push(omelet(o)));
  OATS.forEach((o) => out.push(oats(o)));
  SHAKES.forEach((s) => out.push(shake(s)));
  return out;
}
