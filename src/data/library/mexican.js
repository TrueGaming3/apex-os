// Tacos, burrito bowls, burritos, quesadillas and keto lettuce wraps. Each
// filling is cooked one way and served in the formats that suit it.
import { make, st } from './build.js';

const F = {
  asada: {
    name: 'carne asada', title: 'Carne asada', cuisine: 'Mexican', serves: 3, min: 35,
    ing: ['1¼ lb skirt=skirt or flank steak', '¼ cup orange-juice', '2 lime, juiced', '3 clove garlic, minced', '1 tsp cumin', '1 tsp chili-powder', '¾ tsp salt', '2 tbsp olive-oil'],
    steps: [
      st('In a zip-top bag or dish, mix the orange juice, lime juice, garlic, cumin, chili powder, salt and olive oil. Add the steak, turn to coat, and marinate in the fridge.', '30m #Marinate', '', 'Up to 8 hours is great. Longer and the citrus makes the meat mushy.'),
      st('Heat a grill pan, grill or cast-iron skillet over high heat until very hot. Lift the steak out of the marinade (throw the marinade away) and cook it without moving it.', 'high 4m #First side'),
      st('Flip and cook the other side.', 'high 3m #Second side', 'An instant-read thermometer reads 135°F for medium.'),
      st('Let the steak rest on a board for 5 minutes, then slice it thin across the grain and chop into small pieces.', '5m #Rest'),
    ],
    eq: ['Grill pan or cast-iron skillet', 'Instant-read thermometer'], formats: 'tacos bowl burrito quesadilla lettuce',
  },
  tinga: {
    name: 'chicken tinga', title: 'Chicken tinga', cuisine: 'Mexican', serves: 3, min: 35,
    ing: ['1¼ lb chicken-thigh', '1 onion, sliced', '2 clove garlic, minced', '1 can tomato-sauce, 8 oz', '2 chipotle-adobo, minced, plus 1 tbsp sauce', '½ tsp oregano', '½ tsp cumin', '½ tsp salt', '½ cup chicken-broth', '1 tbsp olive-oil'],
    steps: [
      st('Heat the oil in a deep skillet over medium heat and cook the onion until soft.', 'med 5m #Onion'),
      st('Add the garlic, oregano and cumin and stir for 30 seconds. Stir in the tomato sauce, chipotles and their sauce, broth and salt.'),
      st('Nestle the chicken thighs into the sauce, cover, and simmer, turning once.', 'medlow 18m #Chicken', 'The chicken reads 175°F and pulls apart easily.'),
      st('Shred the chicken in the pan with two forks and stir it into the sauce. Simmer uncovered until thick.', 'medlow 3m #Thicken'),
    ],
    eq: ['Deep skillet with a lid', 'Two forks'], formats: 'tacos bowl burrito quesadilla lettuce',
  },
  pastor: {
    name: 'al pastor pork', title: 'Al pastor-style pork', cuisine: 'Mexican', serves: 3, min: 40,
    ing: ['1¼ lb pork-shoulder, sliced ¼ inch thick', '½ cup pineapple-juice', '2 chipotle-adobo, minced', '1 tbsp chili-powder', '1 tsp cumin', '1 tsp oregano', '2 clove garlic, minced', '1 tbsp white-vinegar', '¾ tsp salt', '1 cup pineapple, diced small', '1 tbsp vegetable-oil'],
    steps: [
      st('Mix the pineapple juice, chipotles, chili powder, cumin, oregano, garlic, vinegar and salt. Toss the pork slices in it and marinate in the fridge.', '30m #Marinate', '', 'Ask the butcher to slice the pork shoulder thin, or freeze it 30 minutes and slice it yourself.'),
      st('Heat the oil in a large cast-iron skillet over medium-high heat. Lift the pork out of the marinade and cook it in batches in one layer.', 'medhigh 4m #First side'),
      st('Flip and cook until charred at the edges and cooked through.', 'medhigh 3m #Second side', 'No pink inside, with crispy brown edges.'),
      st('Chop the pork into small pieces. Add the diced pineapple to the hot pan and cook 2 minutes until browned, then toss with the pork.', 'medhigh 2m #Pineapple'),
    ],
    eq: ['Large cast-iron skillet'], formats: 'tacos bowl burrito',
  },
  carnitas: {
    name: 'carnitas', title: 'Carnitas', cuisine: 'Mexican', serves: 6, min: 180,
    ing: ['3 lb pork-shoulder, cut into 2-inch chunks', '1 orange, juiced, keep the squeezed halves', '1 onion, quartered', '4 clove garlic, smashed', '1 tsp cumin', '1 tsp oregano', '2 tsp salt', '1 cup water'],
    steps: [
      st('Put the pork, orange juice and squeezed orange halves, onion, garlic, cumin, oregano, salt and water in a Dutch oven or oven-safe pot.'),
      st('Cover and cook in the oven.', 'o325 150m #Carnitas', 'The pork falls apart when pressed with a fork.'),
      st('Lift the pork out, throw away the orange halves and onion, and shred the meat with two forks.'),
      st('For crispy edges: spread the pork on a sheet pan, drizzle with ¼ cup of the cooking juices, and broil on the top rack, watching closely.', '4m #Broil', 'Browned and crispy at the tips.'),
    ],
    eq: ['Dutch oven or oven-safe pot with a lid', 'Sheet pan', 'Two forks'], formats: 'tacos bowl burrito quesadilla', keeps: 'Keeps 5 days in the fridge and 3 months in the freezer. Re-crisp in a hot skillet.',
  },
  'ground-beef': {
    name: 'seasoned ground beef', title: 'Ground beef', cuisine: 'Tex-Mex', serves: 3, min: 15,
    ing: ['1 lb ground-beef-lean', '2 tsp chili-powder', '1 tsp cumin', '½ tsp garlic-powder', '½ tsp onion-powder', '½ tsp paprika', '¼ tsp oregano', '¾ tsp salt', '⅓ cup water'],
    steps: [
      st('Cook the ground beef in a large skillet over medium-high heat, breaking it into small crumbles with a spatula.', 'medhigh 7m #Beef', 'No pink left.'),
      st('Tilt the pan and spoon off any extra fat into a heatproof cup (not down the drain).'),
      st('Add all the spices and the water, stir, and simmer until the water is gone and the meat looks saucy.', 'med 4m #Simmer'),
    ],
    eq: ['Large skillet'], formats: 'tacos bowl burrito quesadilla lettuce nachos',
  },
  shrimp: {
    name: 'chili lime shrimp', title: 'Chili lime shrimp', cuisine: 'Mexican', serves: 2, min: 15,
    ing: ['1 lb shrimp', '1 tsp chili-powder', '½ tsp cumin', '½ tsp garlic-powder', '½ tsp salt', '1 tbsp olive-oil', '1 lime, juiced'],
    steps: [
      st('Pat the shrimp dry and toss with the chili powder, cumin, garlic powder and salt.'),
      st('Heat the oil in a large skillet over medium-high heat. Add the shrimp in one layer and cook, flipping once.', 'medhigh 4m #Shrimp', 'Pink and curled into a loose C.'),
      st('Squeeze the lime juice over the shrimp and toss.'),
    ],
    eq: ['Large skillet'], formats: 'tacos bowl burrito quesadilla lettuce',
  },
  fish: {
    name: 'grilled fish', title: 'Grilled fish', cuisine: 'Mexican', serves: 2, min: 20,
    ing: ['1 lb mahi-mahi=mahi-mahi or cod', '1 tsp chili-powder', '½ tsp cumin', '½ tsp garlic-powder', '½ tsp salt', '1 tbsp olive-oil', '1 lime, juiced'],
    steps: [
      st('Pat the fish dry, rub it with the oil, and season with the chili powder, cumin, garlic powder and salt.'),
      st('Heat a grill pan or nonstick skillet over medium-high heat and cook the fish, flipping once carefully with a wide spatula.', 'medhigh 7m #Fish', 'White all the way through and flakes easily.'),
      st('Squeeze the lime over it and break it into big flakes with a fork.'),
    ],
    eq: ['Grill pan or nonstick skillet', 'Wide spatula'], formats: 'tacos bowl lettuce',
  },
  'chicken-fajita': {
    name: 'chicken fajita', title: 'Chicken fajita', cuisine: 'Tex-Mex', serves: 3, min: 25,
    ing: ['1¼ lb chicken-breast, sliced into thin strips', '2 bell-pepper, sliced', '1 onion, sliced', '2 tsp chili-powder', '1 tsp cumin', '1 tsp smoked-paprika', '½ tsp garlic-powder', '1 tsp salt', '2 tbsp vegetable-oil', '1 lime, juiced'],
    steps: [
      st('Mix the chili powder, cumin, smoked paprika, garlic powder and salt. Toss half with the chicken and half with the peppers and onion.'),
      st('Heat 1 tablespoon oil in a large skillet over high heat. Cook the chicken strips in one layer, stirring now and then.', 'high 6m #Chicken', 'No pink inside.'),
      st('Move the chicken to a plate. Add the rest of the oil, the peppers and onion, and cook until charred in spots.', 'high 6m #Peppers', 'Soft with blackened edges.'),
      st('Put the chicken back in, squeeze the lime over, and toss.'),
    ],
    eq: ['Large skillet (cast iron is best)'], formats: 'tacos bowl burrito quesadilla lettuce',
  },
  'steak-fajita': {
    name: 'steak fajita', title: 'Steak fajita', cuisine: 'Tex-Mex', serves: 3, min: 25,
    ing: ['1 lb sirloin, sliced into thin strips across the grain', '2 bell-pepper, sliced', '1 onion, sliced', '2 tsp chili-powder', '1 tsp cumin', '1 tsp smoked-paprika', '½ tsp garlic-powder', '1 tsp salt', '2 tbsp vegetable-oil', '1 lime, juiced'],
    steps: [
      st('Mix the chili powder, cumin, smoked paprika, garlic powder and salt. Toss half with the steak and half with the peppers and onion.'),
      st('Heat 1 tablespoon oil in a large skillet over high heat. Sear the steak strips in one layer.', 'high 3m #Steak', 'Browned outside, slightly pink inside.'),
      st('Move the steak to a plate. Add the rest of the oil, the peppers and onion, and cook until charred in spots.', 'high 6m #Peppers'),
      st('Put the steak back in, squeeze the lime over, and toss.'),
    ],
    eq: ['Large skillet (cast iron is best)'], formats: 'tacos bowl burrito quesadilla lettuce',
  },
  barbacoa: {
    name: 'beef barbacoa', title: 'Beef barbacoa', cuisine: 'Mexican', serves: 6, min: 480,
    ing: ['3 lb chuck-roast, cut into 4 chunks', '3 chipotle-adobo, plus 2 tbsp sauce', '4 clove garlic', '1 lime, juiced', '2 tbsp cider-vinegar', '1 tbsp cumin', '1 tbsp oregano', '¼ tsp ground-cloves', '2 tsp salt', '½ cup beef-broth', '2 bay-leaves'],
    steps: [
      st('Blend the chipotles and their sauce, garlic, lime juice, vinegar, cumin, oregano, cloves, salt and broth until smooth. No blender? Mince the chipotles and garlic very finely and whisk everything together.'),
      st('Put the beef in a slow cooker, pour the sauce over, and tuck in the bay leaves.'),
      st('Cover and cook on low.', '480m #Slow cooker', 'The beef falls apart with a fork.', 'Or cook on high for 5 hours.'),
      st('Take out the bay leaves. Shred the beef with two forks right in the slow cooker and stir it into the juices.'),
    ],
    eq: ['Slow cooker', 'Blender (optional)', 'Two forks'], formats: 'tacos bowl burrito', slow: true, keeps: 'Keeps 5 days in the fridge and 3 months in the freezer, in its juices.',
  },
  bulgogi: {
    name: 'Korean bulgogi', title: 'Korean bulgogi', cuisine: 'Korean', serves: 3, min: 30,
    ing: ['1 lb shaved-steak', '3 tbsp soy-sauce', '1 tbsp brown-sugar', '1 tbsp sesame-oil', '3 clove garlic, grated', '1 tsp ginger, grated', '1 tbsp vegetable-oil'],
    steps: [
      st('Mix the soy sauce, brown sugar, sesame oil, garlic and ginger. Toss the shaved steak in it and let it sit 15 minutes.', '15m #Marinate'),
      st('Heat the oil in a large skillet over high heat and cook the beef in two batches, spreading it out, until browned with crispy edges.', 'high 3m #Beef'),
    ],
    eq: ['Large skillet'], formats: 'tacos bowl lettuce', fusion: true,
  },
  'sweet-potato': {
    name: 'sweet potato and black bean', title: 'Sweet potato and black bean', cuisine: 'Mexican', serves: 3, min: 35,
    ing: ['2 sweet-potato, cut into ½-inch cubes', '1 can black-beans, drained and rinsed', '2 tbsp olive-oil', '1 tsp chili-powder', '1 tsp cumin', '½ tsp smoked-paprika', '¾ tsp salt'],
    steps: [
      st('Preheat the oven to 425°F. Toss the sweet potato cubes with the oil, chili powder, cumin, smoked paprika and salt on a sheet pan.', 'o425'),
      st('Roast, stirring halfway.', 'o425 25m #Sweet potato', 'Soft inside and browned at the edges.'),
      st('Warm the black beans in a small pot or the microwave and mix them with the sweet potatoes.'),
    ],
    eq: ['Sheet pan'], formats: 'tacos bowl burrito quesadilla',
  },
  chorizo: {
    name: 'chorizo and potato', title: 'Chorizo and potato', cuisine: 'Mexican', serves: 3, min: 25,
    ing: ['½ lb chorizo, casings removed', '2 yukon-potatoes, cut into ½-inch cubes', '½ onion, diced', '1 tbsp vegetable-oil'],
    steps: [
      st('Microwave the potato cubes in a covered bowl with 2 tablespoons water until just tender.', '4m #Potatoes'),
      st('Cook the chorizo in a large skillet over medium heat, breaking it up, until the fat melts out.', 'med 5m #Chorizo'),
      st('Add the oil, onion and drained potatoes and cook, stirring now and then, until the potatoes are crispy and red from the chorizo.', 'medhigh 8m #Potatoes'),
    ],
    eq: ['Large skillet', 'Microwave-safe bowl'], formats: 'tacos burrito quesadilla',
  },
  'black-bean': {
    name: 'black bean and corn', title: 'Black bean and corn', cuisine: 'Mexican', serves: 2, min: 15,
    ing: ['1 can black-beans, drained and rinsed', '1 cup corn', '½ onion, diced', '1 tsp cumin', '½ tsp chili-powder', '½ tsp salt', '1 tbsp olive-oil', '½ lime, juiced'],
    steps: [
      st('Heat the oil in a skillet over medium heat and cook the onion until soft.', 'med 4m #Onion'),
      st('Add the corn, beans, cumin, chili powder and salt and cook, stirring, until hot. Mash about a quarter of the beans with a fork to make it hold together.', 'med 4m #Beans'),
      st('Squeeze in the lime juice.'),
    ],
    eq: ['Skillet'], formats: 'quesadilla burrito tacos',
  },
};

const FORMAT = {
  tacos: {
    name: '{T} tacos', extra: ['8 corn-tortilla', '½ onion=white onion, finely diced', '¼ cup cilantro, chopped', '1 lime, cut into wedges', '½ cup salsa=salsa or salsa verde'],
    steps: [
      st('Mix the diced onion and cilantro in a small bowl.'),
      st('Warm the tortillas one at a time in a dry skillet over medium-high heat, about 30 seconds per side, until soft and spotted. Stack them in a clean towel to stay warm.', 'medhigh', '', 'Doubling up two tortillas per taco, street-style, stops them from tearing.'),
      st('Fill each tortilla with the {n}, top with onion and cilantro, and serve with salsa and lime wedges.'),
    ],
  },
  bowl: {
    name: '{T} burrito bowl', extra: ['¾ cup rice', '1¼ cup water', '½ lime, juiced', '2 tbsp cilantro, chopped', '1 can black-beans, drained and rinsed', '½ cup corn', '2 cup romaine, shredded', '½ cup salsa', '½ cup mexican-cheese', '1 avocado, sliced', '2 tbsp sour-cream'],
    steps: [
      st('Rinse the rice, then put it in a small pot with 1¼ cups water and a pinch of salt. Bring to a boil, turn to low, cover and cook 15 minutes, then rest 10 minutes off the heat. Stir in the lime juice and cilantro.', 'low 15m #Rice'),
      st('Warm the black beans and corn together in a small pot over medium heat for about 4 minutes.', 'med 4m'),
      st('Build each bowl: cilantro-lime rice, beans and corn, the {n}, lettuce, salsa, cheese, avocado and a spoon of sour cream.'),
    ],
    cats: ['salads'],
  },
  burrito: {
    name: '{T} burritos', extra: ['3 large-tortilla', '½ cup rice', '1 cup water', '1 can pinto-beans, drained', '¾ cup mexican-cheese', '½ cup salsa', '3 tbsp sour-cream'],
    steps: [
      st('Rinse the rice, then put it in a small pot with 1 cup water and a pinch of salt. Bring to a boil, turn to low, cover and cook 15 minutes, then rest 10 minutes.', 'low 15m #Rice'),
      st('Warm each tortilla in the microwave for 15 seconds so it bends without tearing.'),
      st('In a line across the lower third of each tortilla, add rice, beans, the {n}, cheese, salsa and sour cream. Don’t overfill.'),
      st('Fold the bottom edge up over the filling, fold in both sides, then roll it up tightly away from you.', '', '', 'Tuck and roll firmly, like a sleeping bag.'),
      st('Toast the burritos seam side down in a dry skillet over medium heat until golden, then turn and toast the other side.', 'med 4m #Burritos', 'Golden and crisp, and the seam has sealed.'),
    ],
  },
  quesadilla: {
    name: '{T} quesadillas', extra: ['4 tortilla', '1½ cup mexican-cheese', '1 tbsp butter', '½ cup salsa', '3 tbsp sour-cream'],
    steps: [
      st('Lay a tortilla flat. Cover one half with cheese, then the {n}, then a little more cheese (the cheese glues it together). Fold it in half. Repeat.'),
      st('Melt a little butter in a large skillet over medium heat. Cook 2 quesadillas at a time, pressing gently with a spatula.', 'med 3m #First side', 'Golden underneath.'),
      st('Flip and cook the other side.', 'med 2m #Second side', 'Golden and the cheese is fully melted.'),
      st('Cut into wedges and serve with salsa and sour cream.'),
    ],
  },
  lettuce: {
    name: '{T} lettuce wrap tacos', extra: ['1 head butter-lettuce', '1 avocado, diced', '½ cup cheddar', '1 roma-tomato, diced', '2 tbsp red-onion, finely diced', '2 tbsp cilantro, chopped', '3 tbsp sour-cream', '½ lime'],
    steps: [
      st('Separate the lettuce leaves, rinse and pat dry. Pick the biggest, cup-shaped ones.'),
      st('Mix the tomato, red onion, cilantro and a squeeze of lime for a quick pico de gallo.'),
      st('Spoon the {n} into the lettuce cups and top with avocado, cheese, pico and sour cream.'),
    ],
    cats: ['keto'],
  },
  nachos: {
    name: 'Loaded {t} nachos', extra: ['6 oz tortilla-chips', '1½ cup mexican-cheese', '½ can black-beans, drained', '1 jalapeno, sliced', '1 roma-tomato, diced', '3 tbsp sour-cream', '½ avocado, diced'],
    steps: [
      st('Preheat the oven to 400°F. Line a sheet pan with foil.', 'o400'),
      st('Spread half the chips on the pan. Scatter over half the cheese, beans and {n}. Add the rest of the chips and repeat.'),
      st('Bake until the cheese melts.', 'o400 8m #Nachos', 'All the cheese is melted and bubbly.'),
      st('Top with jalapeño, tomato, avocado and sour cream and eat right away.'),
    ],
    cats: ['snacks'],
  },
};

export function buildMexican() {
  const out = [];
  for (const [fk, f] of Object.entries(F)) {
    for (const fmt of f.formats.split(' ')) {
      const t = FORMAT[fmt];
      const name = t.name.replace('{T}', f.title).replace('{t}', f.name);
      out.push(make({
        id: `mx-${fk}-${fmt}`,
        name,
        blurb: `${f.title} ${fmt === 'bowl' ? 'over cilantro-lime rice with all the toppings' : fmt === 'lettuce' ? 'in crisp lettuce cups instead of tortillas' : fmt === 'tacos' ? 'tacos, street-style' : fmt === 'burrito' ? 'rolled into big burritos with rice and beans' : fmt === 'nachos' ? 'on sheet pan nachos' : 'in crispy, cheesy quesadillas'}.`,
        cuisine: f.cuisine,
        cats: ['mexican', ...(t.cats || []), ...(f.slow ? ['slow-cooker'] : [])],
        servings: f.serves,
        minutes: f.min + (fmt === 'bowl' || fmt === 'burrito' ? 10 : 5),
        ing: [...f.ing, ...t.extra],
        steps: [...f.steps, ...t.steps.map((s) => ({ ...s, text: s.text.replace('{n}', f.name) }))],
        equipment: [...f.eq, 'Cutting board and knife', ...(fmt === 'bowl' || fmt === 'burrito' ? ['Small pot with a lid'] : []), ...(fmt === 'tacos' || fmt === 'quesadilla' || fmt === 'burrito' ? ['Skillet'] : [])],
        keeps: f.keeps || 'The filling keeps 4 days in the fridge. Build tacos and bowls fresh.',
      }));
    }
  }
  return out;
}
