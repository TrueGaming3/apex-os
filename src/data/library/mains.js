// Main dishes built from three parts: a protein, a flavor and a side.
// Every protein knows its own cooking times for each method, so a recipe like
// "Jerk air-fryer chicken thighs with rice and peas" gets correct times, temps
// and done signs. Each protein meets each flavor that suits it once.
import { make, st } from './build.js';

const OVEN = 425;

// ---------- proteins (amounts for 2 servings unless serves says otherwise) ----------
// sear: [first side, second side, heat], bake: minutes at 425°F, air: [temp, minutes], grill: [first, second, heat]
export const P = {
  'chicken-breast': {
    label: 'chicken breasts', g: 'poultry', ing: ['1 lb chicken-breast, 2 breasts'],
    prep: [st('Put the chicken breasts between two sheets of plastic wrap and pound the thick end with a rolling pin or the bottom of a heavy pan until the whole breast is about ¾ inch thick.', '', '', 'Even thickness means the thin end doesn’t dry out while the thick end finishes.')],
    sear: [6, 5, 'medhigh'], bake: 20, air: [380, 16], grill: [6, 5, 'medhigh'],
    temp: 165, look: 'The juices run clear and the inside is white, not pink.', rest: 5, word: 'chicken',
  },
  'chicken-thigh': {
    label: 'chicken thighs', g: 'poultry', ing: ['1¼ lb chicken-thigh, about 5 thighs'],
    prep: [st('Trim off any big flaps of fat with kitchen scissors.')],
    sear: [6, 5, 'medhigh'], bake: 22, air: [380, 18], grill: [5, 5, 'medhigh'],
    temp: 175, look: 'The juices run clear. Thighs stay juicy even at 175°F, which makes them tender.', rest: 5, word: 'chicken',
  },
  'chicken-wings': {
    label: 'chicken wings', g: 'poultry', ing: ['1½ lb chicken-wings', '1 tsp baking-powder, not baking soda; it makes the skin crisp'], wings: true, serves: 2,
    prep: [st('Pat the wings very dry with paper towels, then toss them in a big bowl with the baking powder until lightly coated.', '', '', 'Baking powder (not soda) draws moisture out of the skin so it crisps without frying.')],
    bake: 45, air: [400, 24], grill: [20, 0, 'med'],
    temp: 175, look: 'The skin is deep golden and crisp, and the meat pulls from the bone.', rest: 0, word: 'wings',
  },
  'chicken-drumsticks': {
    label: 'chicken drumsticks', g: 'poultry', ing: ['6 chicken-drumsticks'], serves: 3,
    prep: [st('Pat the drumsticks dry with paper towels.')],
    bake: 40, air: [380, 24], grill: [24, 0, 'med'],
    temp: 175, look: 'The skin is browned and the meat near the bone is no longer pink.', rest: 5, word: 'chicken',
  },
  ribeye: {
    label: 'ribeye', g: 'beef', ing: ['1¼ lb ribeye, 1 or 2 steaks'], steak: true,
    prep: [st('Take the steak out of the fridge 30 minutes before cooking and pat it very dry with paper towels.', '', '', 'A steak that isn’t ice cold cooks more evenly. Drying it gives a better crust.')],
    sear: [4, 4, 'high'], air: [400, 12], grill: [5, 4, 'high'],
    temp: 135, look: '135°F in the center for medium (warm pink). For no pink, go to 145°F.', rest: 5, word: 'steak',
  },
  'ny-strip': {
    label: 'New York strip', g: 'beef', ing: ['1¼ lb ny-strip, 2 steaks'], steak: true,
    prep: [st('Take the steaks out of the fridge 30 minutes before cooking and pat them very dry with paper towels.')],
    sear: [4, 4, 'high'], air: [400, 12], grill: [5, 4, 'high'],
    temp: 135, look: '135°F in the center for medium (warm pink). For no pink, go to 145°F.', rest: 5, word: 'steak',
  },
  sirloin: {
    label: 'sirloin steak', g: 'beef', ing: ['1 lb sirloin'], steak: true,
    prep: [st('Take the steak out of the fridge 30 minutes before cooking and pat it very dry with paper towels.')],
    sear: [4, 4, 'high'], air: [400, 11], grill: [5, 4, 'high'],
    temp: 135, look: '135°F in the center for medium (warm pink). For no pink, go to 145°F.', rest: 5, word: 'steak', slice: true,
  },
  flank: {
    label: 'flank steak', g: 'beef', ing: ['1¼ lb flank'], steak: true, serves: 3,
    prep: [st('Pat the flank steak dry with paper towels.')],
    sear: [5, 4, 'high'], grill: [5, 4, 'high'],
    temp: 135, look: '135°F in the thickest part for medium.', rest: 8, word: 'steak', slice: true, grain: true,
  },
  skirt: {
    label: 'skirt steak', g: 'beef', ing: ['1 lb skirt, cut into 2 or 3 pieces that fit your pan'], steak: true,
    prep: [st('Pat the skirt steak dry with paper towels.')],
    sear: [3, 3, 'high'], grill: [3, 3, 'high'],
    temp: 135, look: 'Skirt is thin, so go by time and the thermometer: 135°F for medium.', rest: 5, word: 'steak', slice: true, grain: true,
  },
  filet: {
    label: 'filet mignon', g: 'beef', ing: ['2 filet'], steak: true, filet: true,
    prep: [st('Take the filets out of the fridge 30 minutes before cooking and pat them very dry.')],
    sear: [4, 4, 'high'], grill: [5, 5, 'high'],
    temp: 130, look: '130°F in the center for medium-rare, 135°F for medium. For no pink, go to 145°F.', rest: 5, word: 'steaks',
  },
  'pork-chops': {
    label: 'pork chops', g: 'pork', ing: ['2 pork-chops'],
    prep: [st('Pat the pork chops dry with paper towels. Cut 2 small slits through the fat on the edge so the chops don’t curl up.')],
    sear: [5, 4, 'medhigh'], air: [400, 12], grill: [5, 4, 'medhigh'],
    temp: 145, look: '145°F in the center. A blush of pink is safe and keeps pork juicy.', rest: 3, word: 'pork',
  },
  'pork-tenderloin': {
    label: 'pork tenderloin', g: 'pork', ing: ['1 pork-tenderloin, about 1 lb'], serves: 3,
    prep: [st('Pat the tenderloin dry. Slide a small sharp knife under the thin, shiny strip of silver skin on top and trim it off.', '', '', 'Silver skin doesn’t melt when it cooks, so it stays chewy.')],
    bake: 22, air: [400, 18], grill: [18, 0, 'medhigh'],
    temp: 145, look: '145°F in the thickest part. It will be slightly pink and very juicy.', rest: 5, word: 'pork', slice: true,
  },
  'lamb-chops': {
    label: 'lamb chops', g: 'lamb', ing: ['1¼ lb lamb-chops, about 6 chops'],
    prep: [st('Pat the lamb chops dry with paper towels.')],
    sear: [4, 3, 'medhigh'], air: [400, 9], grill: [4, 3, 'high'],
    temp: 140, look: '140°F for medium (pink in the middle). For no pink, go to 145°F.', rest: 3, word: 'lamb',
  },
  salmon: {
    label: 'salmon', g: 'fish', ing: ['2 salmon, 6 oz each'], fish: true,
    prep: [st('Pat the salmon dry. Run your fingers along the top; if you feel small bones, pull them out with clean tweezers.')],
    sear: [5, 3, 'medhigh'], bake: 13, air: [400, 10], grill: [7, 2, 'med'],
    temp: 145, look: 'The thickest part flakes easily with a fork and is opaque pink, not glossy.', rest: 0, word: 'salmon', skin: true,
  },
  cod: {
    label: 'cod', g: 'whitefish', ing: ['2 cod, 6 oz each'], fish: true,
    prep: [st('Pat the cod very dry with paper towels. It is delicate, so handle it gently.')],
    sear: [4, 3, 'medhigh'], bake: 12, air: [400, 9],
    temp: 145, look: 'The fish turns from see-through to bright white and flakes easily with a fork.', rest: 0, word: 'fish',
  },
  'mahi-mahi': {
    label: 'mahi-mahi', g: 'whitefish', ing: ['2 mahi-mahi, 6 oz each'], fish: true,
    prep: [st('Pat the fish dry with paper towels.')],
    sear: [4, 3, 'medhigh'], bake: 13, air: [400, 10], grill: [4, 3, 'medhigh'],
    temp: 145, look: 'The fish is white all the way through and flakes easily with a fork.', rest: 0, word: 'fish',
  },
  'tuna-steak': {
    label: 'tuna steaks', g: 'tuna', ing: ['2 tuna-steak, sushi-grade if you like it pink inside'], fish: true,
    prep: [st('Pat the tuna dry with paper towels.')],
    sear: [2, 2, 'high'], grill: [2, 2, 'high'],
    temp: 0, look: 'A thin cooked band on the outside and pink in the middle. Want it cooked through? Give it 2 more minutes per side.', rest: 0, word: 'tuna', slice: true,
  },
  shrimp: {
    label: 'shrimp', g: 'shrimp', ing: ['1 lb shrimp, thawed if frozen'], fish: true,
    prep: [st('Frozen shrimp? Put them in a colander under cold running water for 5 minutes to thaw. Pat them dry with paper towels.')],
    sear: [2, 1.5, 'medhigh'], bake: 9, air: [400, 7], grill: [2, 2, 'medhigh'],
    temp: 0, look: 'Pink and opaque all over and curled into a loose C. A tight O means overcooked.', rest: 0, word: 'shrimp', skewer: true,
  },
  tofu: {
    label: 'tofu', g: 'plant', ing: ['1 package tofu-firm, 14 oz', '1 tbsp cornstarch'], plant: true,
    prep: [
      st('Drain the tofu, wrap it in a clean kitchen towel, and set something heavy on top (a pan with cans in it) for 15 minutes to press out water.', '15m #Press tofu'),
      st('Cut the tofu into 1-inch cubes and toss them gently with the cornstarch until lightly coated.', '', '', 'The cornstarch is what makes the outside crisp.'),
    ],
    sear: [4, 4, 'medhigh'], bake: 28, air: [400, 15], grill: [4, 4, 'medhigh'],
    temp: 0, look: 'Golden and crisp on the outside.', rest: 0, word: 'tofu',
  },
};

// ---------- flavors ----------
// pre: ingredients and the step that seasons the protein before cooking. kind: rub, marinade, salt.
// post: a glaze (brushed on near the end), a sauce (spooned over), or a pan sauce (sear only).
// pos: 'pre' makes the name "Cajun air-fryer salmon", 'post' makes "Grilled flank steak with chimichurri".
const SALT = { kind: 'salt', ing: ['¾ tsp salt', '¼ tsp pepper'], text: 'Season all over with the salt and pepper.' };

const F = [
  {
    key: 'lemon-herb', title: 'Lemon herb', cuisine: 'Mediterranean', groups: 'poultry beef pork lamb fish whitefish shrimp tuna plant',
    pre: { kind: 'marinade', ing: ['2 tbsp olive-oil', '1 lemon, zested and juiced', '2 clove garlic, minced', '1 tsp oregano', '½ tsp dried-thyme', '¾ tsp salt', '¼ tsp pepper'], text: 'In a bowl or zip-top bag, whisk the olive oil, lemon zest and juice, minced garlic, oregano, thyme, salt and pepper.' },
    sides: ['roast-potatoes', 'asparagus', 'greek-salad', 'couscous', 'cauli-rice'],
  },
  {
    key: 'garlic-butter', title: 'Garlic butter', cuisine: 'Classic', groups: 'poultry beef pork lamb fish whitefish shrimp',
    pre: SALT,
    post: { kind: 'pan', ing: ['3 tbsp butter', '4 clove garlic, minced', '1 tbsp parsley, chopped', '½ lemon, juiced'], make: 'Turn the heat to low. Add the butter and garlic to the same pan and stir for 1 minute until the garlic smells great but isn’t brown. Stir in the parsley and lemon juice.', use: 'Spoon the garlic butter over the {p} right before serving.', notSear: 'Melt the butter in a small pan over low heat, add the garlic and stir for 1 minute until fragrant, then stir in the parsley and lemon juice.' },
    sides: ['mash', 'broccoli', 'green-beans', 'cauli-mash', 'asparagus'],
  },
  {
    key: 'cajun', title: 'Cajun', cuisine: 'Cajun', groups: 'poultry beef pork fish whitefish shrimp tuna plant',
    pre: { kind: 'rub', ing: ['1 tbsp cajun-seasoning', '1 tsp smoked-paprika', '½ tsp garlic-powder', '1 tbsp olive-oil'], text: 'Rub the {p} with the olive oil, then sprinkle the Cajun seasoning, smoked paprika and garlic powder all over and press it on.', tip: 'Most Cajun seasoning is salty, so this recipe adds no extra salt.' },
    sides: ['rice', 'corn-salad', 'green-beans', 'coleslaw', 'cauli-rice'],
  },
  {
    key: 'blackened', title: 'Blackened', cuisine: 'Cajun', groups: 'poultry fish whitefish shrimp tuna', methods: 'sear',
    pre: { kind: 'rub', ing: ['2 tsp paprika', '½ tsp cayenne', '1 tsp dried-thyme', '1 tsp oregano', '1 tsp garlic-powder', '½ tsp onion-powder', '¾ tsp salt', '¼ tsp pepper', '2 tbsp butter, melted'], text: 'Mix the paprika, cayenne, thyme, oregano, garlic powder, onion powder, salt and pepper on a plate. Brush the {p} with the melted butter, then press both sides into the spice mix.', tip: 'Blackening makes smoke. Turn on the vent fan and crack a window.' },
    sides: ['rice', 'cauli-rice', 'coleslaw', 'corn-salad'],
  },
  {
    key: 'bbq', title: 'BBQ', cuisine: 'American', groups: 'poultry pork beef fish plant',
    pre: { kind: 'rub', ing: ['1 tbsp brown-sugar', '2 tsp smoked-paprika', '1 tsp garlic-powder', '½ tsp onion-powder', '¾ tsp salt', '¼ tsp pepper', '1 tbsp vegetable-oil'], text: 'Mix the brown sugar, smoked paprika, garlic powder, onion powder, salt and pepper. Rub the {p} with the oil, then the spice mix.' },
    post: { kind: 'glaze', ing: ['⅓ cup bbq-sauce'], what: 'barbecue sauce' },
    sides: ['coleslaw', 'sweet-potato', 'corn-salad', 'roast-potatoes'],
  },
  {
    key: 'honey-garlic', title: 'Honey garlic', cuisine: 'Asian', groups: 'poultry pork fish shrimp plant',
    pre: SALT,
    post: { kind: 'glaze', ing: ['3 tbsp honey', '2 tbsp soy-sauce', '3 clove garlic, minced', '1 tsp rice-vinegar', '1 tsp cornstarch', '2 tbsp water'], what: 'honey garlic sauce', make: 'Whisk the honey, soy sauce, minced garlic, rice vinegar, cornstarch and water in a small bowl.' },
    sides: ['rice', 'broccoli', 'bok-choy'],
  },
  {
    key: 'teriyaki', title: 'Teriyaki', cuisine: 'Japanese', groups: 'poultry beef pork fish whitefish shrimp tuna plant',
    pre: SALT,
    post: { kind: 'glaze', ing: ['3 tbsp soy-sauce', '2 tbsp mirin', '1 tbsp brown-sugar', '1 tsp ginger, grated', '1 clove garlic, grated', '1 tsp cornstarch', '2 tbsp water'], what: 'teriyaki sauce', make: 'Whisk the soy sauce, mirin, brown sugar, grated ginger, grated garlic, cornstarch and water in a small bowl.', garnish: '1 scallions, sliced' },
    sides: ['rice', 'cucumber-salad', 'bok-choy', 'broccoli'],
  },
  {
    key: 'korean-bbq', title: 'Korean BBQ', cuisine: 'Korean', groups: 'poultry beef pork plant',
    pre: { kind: 'marinade', ing: ['3 tbsp soy-sauce', '1 tbsp brown-sugar', '1 tbsp sesame-oil', '3 clove garlic, grated', '1 tsp ginger, grated', '2 scallions, sliced, white and green parts kept apart'], text: 'In a bowl or zip-top bag, mix the soy sauce, brown sugar, sesame oil, grated garlic, grated ginger and the white parts of the scallions.' },
    garnish: 'Sprinkle with the green scallion slices and a pinch of sesame seeds.', extra: ['1 tsp sesame-seeds'],
    sides: ['rice', 'cucumber-salad', 'bok-choy'],
  },
  {
    key: 'gochujang', title: 'Spicy gochujang', cuisine: 'Korean', groups: 'poultry pork fish shrimp plant',
    pre: SALT,
    post: { kind: 'glaze', ing: ['2 tbsp gochujang', '1 tbsp honey', '1 tbsp soy-sauce', '1 tsp sesame-oil', '1 clove garlic, grated'], what: 'gochujang glaze', make: 'Stir the gochujang, honey, soy sauce, sesame oil and grated garlic together in a small bowl.' },
    sides: ['rice', 'cucumber-salad', 'broccoli'],
  },
  {
    key: 'lemongrass', title: 'Thai lemongrass', cuisine: 'Thai', groups: 'poultry pork beef shrimp plant',
    pre: { kind: 'marinade', ing: ['1 lemongrass, bottom 4 inches only, minced', '2 tbsp fish-sauce', '1 tbsp brown-sugar', '2 clove garlic, minced', '1 lime, juiced', '1 tbsp vegetable-oil'], text: 'Peel the tough outer layer off the lemongrass and mince the tender bottom part very finely. In a bowl, mix it with the fish sauce, brown sugar, garlic, lime juice and oil.' },
    sides: ['coconut-rice', 'cucumber-salad', 'rice'],
  },
  {
    key: 'peanut', title: 'Thai peanut', cuisine: 'Thai', groups: 'poultry pork beef shrimp plant', pos: 'post',
    pre: SALT,
    post: { kind: 'sauce', name: 'peanut sauce', ing: ['3 tbsp peanut-butter', '1 tbsp soy-sauce', '1 lime, juiced', '2 tsp honey', '1 tsp sriracha', '3 tbsp water=warm water'], make: 'Whisk the peanut butter, soy sauce, lime juice, honey, sriracha and warm water in a small bowl until smooth. Add another spoon of water if it is too thick to drizzle.' },
    extra: ['2 tbsp peanuts, chopped'], garnish: 'Sprinkle the chopped peanuts on top.',
    sides: ['rice', 'cucumber-salad', 'coconut-rice'],
  },
  {
    key: 'sweet-chili', title: 'Sweet chili', cuisine: 'Thai', groups: 'poultry pork fish shrimp plant',
    pre: SALT,
    post: { kind: 'glaze', ing: ['¼ cup sweet-chili', '1 tbsp soy-sauce', '½ lime, juiced'], what: 'sweet chili glaze', make: 'Stir the sweet chili sauce, soy sauce and lime juice together in a small bowl.' },
    sides: ['rice', 'cucumber-salad', 'bok-choy'],
  },
  {
    key: 'tandoori', title: 'Tandoori', cuisine: 'Indian', groups: 'poultry lamb fish whitefish shrimp plant',
    pre: { kind: 'marinade', ing: ['½ cup greek-yogurt', '1 lemon, juiced', '2 clove garlic, grated', '1 tsp ginger, grated', '2 tsp garam-masala', '1 tsp paprika', '1 tsp cumin', '½ tsp turmeric', '¼ tsp cayenne', '¾ tsp salt'], text: 'In a bowl, stir together the yogurt, lemon juice, garlic, ginger, garam masala, paprika, cumin, turmeric, cayenne and salt.', tip: 'Yogurt tenderizes as it marinates. For chicken, longer is better: up to 24 hours in the fridge.' },
    sides: ['basmati', 'raita-salad', 'cauli-rice'],
  },
  {
    key: 'shawarma', title: 'Shawarma', cuisine: 'Middle Eastern', groups: 'poultry beef lamb plant',
    pre: { kind: 'marinade', ing: ['2 tbsp olive-oil', '1 lemon, juiced', '3 clove garlic, minced', '1 tsp cumin', '1 tsp paprika', '½ tsp coriander', '½ tsp turmeric', '¼ tsp cinnamon', '¾ tsp salt', '¼ tsp pepper'], text: 'In a bowl, mix the olive oil, lemon juice, garlic, cumin, paprika, coriander, turmeric, cinnamon, salt and pepper.' },
    post: { kind: 'sauce', name: 'garlic yogurt sauce', ing: ['⅓ cup greek-yogurt', '1 tbsp tahini', '1 clove garlic, grated', '½ lemon, juiced', '1 pinch salt'], make: 'Stir the yogurt, tahini, grated garlic, lemon juice and a pinch of salt together. Add a spoon of water if it’s too thick to drizzle.' },
    sides: ['pita-hummus', 'yellow-rice', 'greek-salad'],
  },
  {
    key: 'souvlaki', title: 'Greek souvlaki-style', cuisine: 'Greek', groups: 'poultry pork lamb shrimp',
    pre: { kind: 'marinade', ing: ['2 tbsp olive-oil', '1 lemon, juiced', '3 clove garlic, minced', '2 tsp oregano', '¾ tsp salt', '¼ tsp pepper'], text: 'In a bowl, whisk the olive oil, lemon juice, garlic, oregano, salt and pepper.' },
    post: { kind: 'sauce', name: 'tzatziki', ing: ['½ cup tzatziki'], make: '', use: 'Serve with the tzatziki on the side for dipping.' },
    sides: ['greek-salad', 'roast-potatoes', 'pita-hummus'],
  },
  {
    key: 'harissa', title: 'Harissa honey', cuisine: 'Moroccan', groups: 'poultry lamb fish shrimp plant',
    pre: SALT,
    post: { kind: 'glaze', ing: ['2 tbsp harissa', '1 tbsp honey', '1 tbsp olive-oil', '½ lemon, juiced'], what: 'harissa glaze', make: 'Stir the harissa, honey, olive oil and lemon juice together in a small bowl.' },
    extra: ['1 tbsp mint, chopped'], garnish: 'Scatter the chopped mint on top.',
    sides: ['couscous', 'greek-salad', 'yellow-rice'],
  },
  {
    key: 'chimichurri', title: 'chimichurri', cuisine: 'Argentinian', groups: 'poultry beef pork lamb fish shrimp tuna', pos: 'post',
    pre: SALT,
    post: { kind: 'sauce', name: 'chimichurri', ing: ['½ cup parsley, finely chopped', '2 clove garlic, minced', '½ tsp oregano', '2 tbsp red-wine-vinegar', '¼ cup olive-oil', '¼ tsp red-pepper-flakes', '1 pinch salt'], make: 'Make the chimichurri: stir the parsley, garlic, oregano, vinegar, olive oil, red pepper flakes and a pinch of salt in a small bowl. It tastes best after sitting 10 minutes.' },
    sides: ['roast-potatoes', 'side-salad', 'sweet-potato', 'cauli-mash'],
  },
  {
    key: 'peruvian', title: 'Peruvian-style', cuisine: 'Peruvian', groups: 'poultry pork',
    pre: { kind: 'marinade', ing: ['2 tbsp soy-sauce', '1 lime, juiced', '3 clove garlic, minced', '1 tsp cumin', '1 tsp paprika', '½ tsp oregano', '1 tbsp vegetable-oil', '¼ tsp pepper'], text: 'In a bowl, mix the soy sauce, lime juice, garlic, cumin, paprika, oregano, oil and pepper.' },
    post: { kind: 'sauce', name: 'green sauce', ing: ['½ cup cilantro', '1 jalapeno, seeds removed', '3 tbsp mayo', '½ lime, juiced', '1 clove garlic', '1 pinch salt'], make: 'Make the green sauce: chop the cilantro, jalapeño and garlic as finely as you can (or blend them), then stir in the mayo, lime juice and a pinch of salt.' },
    sides: ['roast-potatoes', 'yellow-rice', 'side-salad'],
  },
  {
    key: 'jerk', title: 'Jerk', cuisine: 'Jamaican', groups: 'poultry pork fish shrimp plant',
    pre: { kind: 'marinade', ing: ['1 tbsp jerk-seasoning', '1 lime, juiced', '1 tbsp soy-sauce', '1 tbsp brown-sugar', '1 tbsp vegetable-oil', '2 scallions, sliced', '¼ tsp allspice'], text: 'In a bowl, mix the jerk seasoning, lime juice, soy sauce, brown sugar, oil, scallions and allspice.' },
    sides: ['rice-peas', 'coconut-rice', 'mango-salad'],
  },
  {
    key: 'mango-salsa', title: 'mango salsa', cuisine: 'Caribbean', groups: 'poultry pork fish whitefish shrimp', pos: 'post',
    pre: { kind: 'rub', ing: ['1 tsp chili-powder', '½ tsp cumin', '¾ tsp salt', '1 tbsp olive-oil'], text: 'Rub the {p} with the olive oil, then season with the chili powder, cumin and salt.' },
    post: { kind: 'sauce', name: 'mango salsa', ing: ['1 mango, diced', '¼ red-onion, finely diced', '½ jalapeno, seeds removed, minced', '2 tbsp cilantro, chopped', '1 lime, juiced', '1 pinch salt'], make: 'Make the salsa: stir the diced mango, red onion, jalapeño, cilantro, lime juice and a pinch of salt in a bowl.', tip: 'To dice a mango, cut the two cheeks off either side of the flat pit, score them in a grid without cutting the skin, then scoop the cubes out with a spoon.' },
    sides: ['coconut-rice', 'black-beans', 'cilantro-rice'],
  },
  {
    key: 'chipotle-lime', title: 'Chipotle lime', cuisine: 'Mexican', groups: 'poultry beef pork shrimp fish plant',
    pre: { kind: 'marinade', ing: ['1 chipotle-adobo, minced, plus 1 tsp of the sauce', '1 lime, juiced', '2 clove garlic, minced', '1 tsp cumin', '1 tsp honey', '1 tbsp olive-oil', '¾ tsp salt'], text: 'In a bowl, mix the minced chipotle and its sauce, lime juice, garlic, cumin, honey, olive oil and salt.', tip: 'Freeze the leftover chipotles in an ice cube tray, one per cube.' },
    sides: ['cilantro-rice', 'black-beans', 'corn-salad'],
  },
  {
    key: 'mojo', title: 'Cuban mojo', cuisine: 'Cuban', groups: 'poultry pork beef shrimp',
    pre: { kind: 'marinade', ing: ['¼ cup orange-juice', '1 lime, juiced', '4 clove garlic, minced', '1 tsp cumin', '1 tsp oregano', '2 tbsp olive-oil', '¾ tsp salt'], text: 'In a bowl, whisk the orange juice, lime juice, garlic, cumin, oregano, olive oil and salt.' },
    sides: ['black-beans', 'yellow-rice', 'rice'],
  },
  {
    key: 'fajita', title: 'Fajita-spiced', cuisine: 'Tex-Mex', groups: 'poultry beef pork shrimp plant',
    pre: { kind: 'rub', ing: ['2 tsp chili-powder', '1 tsp cumin', '1 tsp smoked-paprika', '½ tsp garlic-powder', '¾ tsp salt', '1 tbsp olive-oil', '1 lime, juiced'], text: 'Mix the chili powder, cumin, smoked paprika, garlic powder and salt. Rub the {p} with the oil and lime juice, then the spice mix.' },
    sides: ['cilantro-rice', 'black-beans', 'corn-salad', 'cauli-rice'],
  },
  {
    key: 'buffalo', title: 'Buffalo', cuisine: 'American', groups: 'poultry shrimp plant',
    pre: { kind: 'rub', ing: ['1 tsp garlic-powder', '½ tsp salt', '1 tbsp vegetable-oil'], text: 'Rub the {p} with the oil, then season with the garlic powder and salt.' },
    post: { kind: 'toss', ing: ['¼ cup hot-sauce', '2 tbsp butter, melted'], what: 'buffalo sauce', make: 'Stir the hot sauce and melted butter together in a big bowl.' },
    extra: ['2 tbsp ranch-dressing, or blue cheese dressing', '2 celery, cut into sticks'], garnish: 'Serve with the celery sticks and ranch for dipping.',
    sides: ['side-salad', 'coleslaw', 'roast-potatoes'],
  },
  {
    key: 'lemon-pepper', title: 'Lemon pepper', cuisine: 'American', groups: 'poultry fish whitefish shrimp pork',
    pre: { kind: 'rub', ing: ['2 tsp lemon-pepper', '½ tsp garlic-powder', '1 tbsp olive-oil'], text: 'Rub the {p} with the olive oil, then sprinkle all over with the lemon pepper and garlic powder.' },
    post: { kind: 'squeeze', ing: ['½ lemon, cut into wedges'], use: 'Squeeze the lemon wedges over the {p} just before eating.' },
    sides: ['broccoli', 'rice', 'green-beans', 'asparagus'],
  },
  {
    key: 'pesto', title: 'pesto', cuisine: 'Italian', groups: 'poultry fish whitefish shrimp pork', pos: 'post',
    pre: SALT,
    post: { kind: 'sauce', name: 'pesto and tomatoes', ing: ['3 tbsp pesto', '1 cup cherry-tomatoes, halved'], make: 'Toss the halved cherry tomatoes with the pesto in a small bowl.' },
    sides: ['zucchini', 'side-salad', 'couscous', 'roast-potatoes'],
  },
  {
    key: 'tuscan', title: 'creamy Tuscan sauce', cuisine: 'Italian', groups: 'poultry fish shrimp pork', methods: 'sear', pos: 'post',
    pre: { kind: 'rub', ing: ['¾ tsp salt', '¼ tsp pepper', '1 tsp italian-seasoning'], text: 'Season the {p} all over with the salt, pepper and Italian seasoning.' },
    post: { kind: 'pan', ing: ['2 clove garlic, minced', '¼ cup sun-dried-tomatoes, chopped', '½ cup heavy-cream', '¼ cup chicken-broth', '2 cup spinach', '¼ cup parmesan'], make: 'Turn the heat to medium. In the same pan, cook the garlic and sun-dried tomatoes for 1 minute, stirring. Pour in the broth and scrape up the brown bits. Add the cream and simmer for 3 minutes until slightly thick. Stir in the spinach until it wilts, then the Parmesan.', use: 'Put the {p} back in the pan, spoon the sauce over and warm for 1 minute.', heatMin: 5 },
    sides: ['mash', 'cauli-mash', 'green-beans'],
  },
  {
    key: 'piccata', title: 'lemon caper sauce', cuisine: 'Italian', groups: 'poultry whitefish pork', methods: 'sear', pos: 'post',
    pre: { kind: 'rub', ing: ['¾ tsp salt', '¼ tsp pepper', '2 tbsp flour'], text: 'Season the {p} with the salt and pepper, then dust both sides lightly with the flour and shake off the extra.' },
    post: { kind: 'pan', ing: ['½ cup chicken-broth', '1 lemon, juiced', '2 tbsp capers, drained', '2 tbsp butter', '1 tbsp parsley, chopped'], make: 'Turn the heat to medium. Pour the broth and lemon juice into the same pan and scrape up the brown bits. Add the capers and simmer for 3 minutes until reduced by about half. Turn off the heat and stir in the butter until melted, then the parsley.', use: 'Spoon the sauce over the {p}.', heatMin: 3 },
    sides: ['mash', 'green-beans', 'spinach'],
  },
  {
    key: 'mushroom', title: 'mushroom cream sauce', cuisine: 'French', groups: 'poultry beef pork', methods: 'sear', pos: 'post',
    pre: SALT,
    post: { kind: 'pan', ing: ['8 oz mushrooms, sliced', '1 shallot, minced', '½ cup beef-broth=low-sodium broth (beef or chicken)', '⅓ cup heavy-cream', '½ tsp dried-thyme'], make: 'Turn the heat to medium. Add the mushrooms and shallot to the same pan and cook, stirring now and then, for 5 minutes until browned. Pour in the broth and scrape up the brown bits, then add the cream and thyme and simmer for 3 minutes until it coats a spoon.', use: 'Spoon the mushroom sauce over the {p}.', heatMin: 8 },
    sides: ['mash', 'green-beans', 'cauli-mash'],
  },
  {
    key: 'peppercorn', title: 'Peppercorn-crusted', cuisine: 'French', groups: 'beef pork', methods: 'sear',
    pre: { kind: 'rub', ing: ['1 tbsp pepper=whole black peppercorns, crushed', '¾ tsp salt'], text: 'Crush the peppercorns: put them in a zip-top bag and press with the bottom of a heavy pan. Season the {p} with salt, then press the crushed pepper onto both sides.' },
    post: { kind: 'pan', ing: ['1 shallot, minced', '½ cup beef-broth', '⅓ cup heavy-cream', '1 tsp dijon'], make: 'Turn the heat to medium and pour off all but 1 tablespoon of fat. Cook the shallot for 1 minute, add the broth and scrape up the brown bits, then simmer for 2 minutes. Stir in the cream and Dijon and simmer 2 minutes more until it coats a spoon.', use: 'Spoon the peppercorn sauce over the {p}.', heatMin: 5 },
    sides: ['mash', 'green-beans', 'asparagus'],
  },
  {
    key: 'balsamic', title: 'Balsamic glazed', cuisine: 'Italian', groups: 'poultry pork fish plant beef',
    pre: SALT,
    post: { kind: 'glaze', ing: ['3 tbsp balsamic', '1 tbsp honey', '1 clove garlic, minced'], what: 'balsamic glaze', make: 'Stir the balsamic vinegar, honey and garlic together in a small bowl.' },
    sides: ['roast-potatoes', 'asparagus', 'side-salad'],
  },
  {
    key: 'maple-dijon', title: 'Maple Dijon', cuisine: 'American', groups: 'poultry pork fish',
    pre: SALT,
    post: { kind: 'glaze', ing: ['2 tbsp maple-syrup', '2 tbsp dijon', '1 clove garlic, minced'], what: 'maple Dijon glaze', make: 'Stir the maple syrup, Dijon and garlic together in a small bowl.' },
    sides: ['roast-potatoes', 'green-beans', 'sweet-potato', 'brussels'],
  },
  {
    key: 'miso', title: 'Miso glazed', cuisine: 'Japanese', groups: 'fish whitefish poultry pork plant',
    pre: SALT,
    post: { kind: 'glaze', ing: ['2 tbsp miso', '1 tbsp mirin', '1 tbsp honey', '1 tsp soy-sauce'], what: 'miso glaze', make: 'Stir the miso, mirin, honey and soy sauce together until smooth.', tip: 'Miso is sweet and salty and browns fast, which is why it goes on near the end.' },
    sides: ['rice', 'bok-choy', 'cucumber-salad'],
  },
  {
    key: 'ginger-scallion', title: 'ginger scallion sauce', cuisine: 'Chinese', groups: 'poultry fish whitefish shrimp plant pork', pos: 'post',
    pre: SALT,
    post: { kind: 'sauce', name: 'ginger scallion sauce', ing: ['4 scallions, very thinly sliced', '1 tbsp ginger, finely grated', '¼ tsp salt', '3 tbsp vegetable-oil', '1 tsp soy-sauce'], make: 'Put the scallions, ginger and salt in a heatproof bowl. Heat the oil in a small pan over medium-high heat for about 2 minutes until it shimmers, then carefully pour it over. It will sizzle. Stir in the soy sauce.' },
    sides: ['rice', 'bok-choy', 'broccoli'],
  },
  {
    key: 'zaatar', title: 'Za’atar lemon', cuisine: 'Lebanese', groups: 'poultry lamb fish whitefish plant',
    pre: { kind: 'rub', ing: ['1 tbsp zaatar', '2 tbsp olive-oil', '½ lemon, juiced', '1 clove garlic, minced', '¾ tsp salt'], text: 'Mix the za’atar, olive oil, lemon juice, garlic and salt, then rub it all over the {p}.', tip: 'Za’atar is a blend of thyme, sesame and tangy sumac. Look for it near the other spices.' },
    sides: ['pita-hummus', 'couscous', 'greek-salad'],
  },
  {
    key: 'berbere', title: 'Ethiopian berbere', cuisine: 'Ethiopian', groups: 'poultry beef lamb plant',
    pre: { kind: 'rub', ing: ['1 tbsp berbere', '2 tbsp butter, melted', '1 clove garlic, minced', '½ tsp salt'], text: 'Mix the berbere, melted butter, garlic and salt, then rub it all over the {p}.', tip: 'Berbere is a warm, spicy Ethiopian blend with chili, ginger and fenugreek.' },
    sides: ['yellow-rice', 'spinach', 'cauli-rice'],
  },
  {
    key: 'piri-piri', title: 'Piri piri', cuisine: 'Portuguese', groups: 'poultry shrimp fish',
    pre: { kind: 'marinade', ing: ['2 tbsp olive-oil', '1 lemon, juiced', '1 tbsp red-wine-vinegar', '3 clove garlic, minced', '2 tsp paprika', '½ tsp cayenne', '½ tsp oregano', '¾ tsp salt'], text: 'In a bowl, whisk the olive oil, lemon juice, vinegar, garlic, paprika, cayenne, oregano and salt.' },
    sides: ['roast-potatoes', 'yellow-rice', 'side-salad'],
  },
  {
    key: 'garlic-parm', title: 'Garlic Parmesan', cuisine: 'Italian-American', groups: 'poultry shrimp fish',
    pre: { kind: 'rub', ing: ['1 tsp garlic-powder', '½ tsp salt', '¼ tsp pepper', '1 tbsp olive-oil'], text: 'Rub the {p} with the olive oil and season with the garlic powder, salt and pepper.' },
    post: { kind: 'toss', ing: ['2 tbsp butter, melted', '2 clove garlic, minced', '¼ cup parmesan', '1 tbsp parsley, chopped'], what: 'garlic Parmesan butter', make: 'Melt the butter in a small pan over low heat, add the garlic and cook for 1 minute until fragrant. Pour it into a big bowl and stir in the Parmesan and parsley.' },
    sides: ['broccoli', 'side-salad', 'roast-potatoes'],
  },
  {
    key: 'herb-crust', title: 'Herb-crusted', cuisine: 'Classic', groups: 'poultry fish whitefish pork lamb', methods: 'bake air',
    pre: { kind: 'crust', ing: ['¾ tsp salt', '2 tbsp dijon', '⅓ cup panko', '2 tbsp parsley, chopped', '1 clove garlic, minced', '2 tbsp parmesan', '1 tbsp olive-oil'], text: 'Season the {p} with salt and brush the tops with the Dijon. Mix the panko, parsley, garlic, Parmesan and olive oil, then press it firmly onto the mustard.' },
    sides: ['asparagus', 'roast-potatoes', 'side-salad'],
  },
  {
    key: 'huli-huli', title: 'Hawaiian huli huli', cuisine: 'Hawaiian', groups: 'poultry pork shrimp fish plant',
    pre: SALT,
    post: { kind: 'glaze', ing: ['¼ cup pineapple-juice', '2 tbsp soy-sauce', '2 tbsp brown-sugar', '1 tbsp ketchup', '1 tsp ginger, grated', '1 clove garlic, grated', '1 tsp cornstarch'], what: 'huli huli sauce', make: 'Whisk the pineapple juice, soy sauce, brown sugar, ketchup, ginger, garlic and cornstarch in a small pan. Bring to a simmer over medium heat and stir for 2 minutes until glossy and thick.' },
    sides: ['coconut-rice', 'rice', 'mango-salad'],
  },
  {
    key: 'sesame-ginger', title: 'Sesame ginger', cuisine: 'Asian', groups: 'poultry beef pork fish tuna shrimp plant',
    pre: { kind: 'marinade', ing: ['3 tbsp soy-sauce', '1 tbsp sesame-oil', '1 tbsp rice-vinegar', '1 tbsp honey', '2 tsp ginger, grated', '1 clove garlic, grated'], text: 'In a bowl, whisk the soy sauce, sesame oil, rice vinegar, honey, ginger and garlic.' },
    extra: ['1 tsp sesame-seeds', '1 scallions, sliced'], garnish: 'Sprinkle with sesame seeds and sliced scallion.',
    sides: ['rice', 'cucumber-salad', 'bok-choy', 'cauli-rice'],
  },
  {
    key: 'coffee', title: 'Coffee-rubbed', cuisine: 'American', groups: 'beef pork',
    pre: { kind: 'rub', ing: ['1 tbsp instant-coffee', '1 tbsp brown-sugar', '1 tsp smoked-paprika', '½ tsp chili-powder', '½ tsp garlic-powder', '1 tsp salt', '½ tsp pepper'], text: 'Mix the instant coffee, brown sugar, smoked paprika, chili powder, garlic powder, salt and pepper. Press it all over the {p}.', tip: 'Coffee doesn’t make it taste like coffee. It adds a deep, roasty crust.' },
    sides: ['sweet-potato', 'corn-salad', 'side-salad'],
  },
  {
    key: 'montreal', title: 'Montreal-style', cuisine: 'Canadian', groups: 'beef pork poultry',
    pre: { kind: 'rub', ing: ['2 tsp pepper=coarse black pepper', '1 tsp salt', '1 tsp garlic-powder', '½ tsp onion-powder', '½ tsp coriander', '¼ tsp red-pepper-flakes', '¼ tsp dried-dill', '1 tbsp vegetable-oil'], text: 'Mix the pepper, salt, garlic powder, onion powder, coriander, red pepper flakes and dill. Rub the {p} with the oil, then press the spice mix on.' },
    sides: ['roast-potatoes', 'asparagus', 'green-beans'],
  },
  {
    key: 'rosemary', title: 'Rosemary garlic', cuisine: 'Classic', groups: 'beef lamb pork poultry',
    pre: { kind: 'marinade', ing: ['2 tbsp olive-oil', '3 clove garlic, minced', '1 tbsp rosemary, finely chopped, from about 2 sprigs', '¾ tsp salt', '½ tsp pepper'], text: 'Mix the olive oil, garlic, chopped rosemary, salt and pepper, then rub it all over the {p}.' },
    sides: ['roast-potatoes', 'mash', 'asparagus', 'cauli-mash'],
  },
  {
    key: 'mint-gremolata', title: 'mint gremolata', cuisine: 'Italian', groups: 'lamb pork fish', pos: 'post',
    pre: SALT,
    post: { kind: 'sauce', name: 'mint gremolata', ing: ['3 tbsp mint, finely chopped', '3 tbsp parsley, finely chopped', '1 lemon, zested', '1 clove garlic, minced', '2 tbsp olive-oil', '1 pinch salt'], make: 'Make the gremolata: mix the mint, parsley, lemon zest, garlic, olive oil and a pinch of salt.' },
    sides: ['roast-potatoes', 'couscous', 'greek-salad'],
  },
  {
    key: 'memphis', title: 'Memphis dry-rub', cuisine: 'Southern', groups: 'poultry pork',
    pre: { kind: 'rub', ing: ['1 tbsp paprika', '2 tsp brown-sugar', '1 tsp garlic-powder', '1 tsp onion-powder', '½ tsp chili-powder', '½ tsp mustard-powder', '½ tsp cumin', '1 tsp salt', '½ tsp pepper', '1 tbsp vegetable-oil'], text: 'Mix the paprika, brown sugar, garlic powder, onion powder, chili powder, mustard powder, cumin, salt and pepper. Rub the {p} with oil, then the spice mix.' },
    sides: ['coleslaw', 'corn-salad', 'sweet-potato'],
  },
  {
    key: 'hot-honey', title: 'Hot honey', cuisine: 'Southern', groups: 'poultry pork fish',
    pre: SALT,
    post: { kind: 'glaze', ing: ['3 tbsp honey', '1 tsp red-pepper-flakes', '1 tsp cider-vinegar'], what: 'hot honey', make: 'Warm the honey and red pepper flakes in a small pan over low heat for 2 minutes, then stir in the vinegar.' },
    sides: ['coleslaw', 'roast-potatoes', 'green-beans'],
  },
  {
    key: 'ranch', title: 'Ranch', cuisine: 'American', groups: 'poultry pork fish',
    pre: { kind: 'rub', ing: ['1 tbsp ranch-seasoning', '1 tbsp olive-oil'], text: 'Rub the {p} with the olive oil, then sprinkle the ranch seasoning all over.' },
    sides: ['broccoli', 'roast-potatoes', 'corn-salad'],
  },
  {
    key: 'five-spice', title: 'Five-spice', cuisine: 'Chinese', groups: 'poultry pork',
    pre: { kind: 'marinade', ing: ['1 tsp five-spice', '2 tbsp soy-sauce', '1 tbsp honey', '1 clove garlic, grated', '1 tsp sesame-oil'], text: 'Mix the five-spice, soy sauce, honey, garlic and sesame oil in a bowl.' },
    sides: ['rice', 'bok-choy', 'cucumber-salad'],
  },
  {
    key: 'garam-butter', title: 'Butter masala', cuisine: 'Indian', groups: 'poultry shrimp plant', methods: 'sear', pos: 'pre',
    pre: { kind: 'rub', ing: ['1 tsp garam-masala', '½ tsp turmeric', '¾ tsp salt'], text: 'Season the {p} with the garam masala, turmeric and salt.' },
    post: { kind: 'pan', ing: ['1 tbsp butter', '2 clove garlic, minced', '1 tsp ginger, grated', '½ cup tomato-sauce', '1 tsp garam-masala=more garam masala', '¼ cup heavy-cream'], make: 'Turn the heat to medium. Melt the butter in the same pan, add the garlic and ginger and stir for 1 minute. Stir in the tomato sauce and garam masala and simmer for 4 minutes, then stir in the cream.', use: 'Put the {p} back into the sauce and warm through for 1 minute.', heatMin: 6 },
    extra: ['1 tbsp cilantro, chopped'], garnish: 'Top with chopped cilantro.',
    sides: ['basmati', 'cauli-rice', 'spinach'],
  },
];

// ---------- sides (2 servings) ----------
// when: 'first' starts before the main (long or cold), 'after' is cooked while the main rests.
export const SIDES = {
  rice: {
    title: 'rice', ing: ['¾ cup jasmine-rice', '1¼ cup water', '¼ tsp salt'], minutes: 25, when: 'first', eq: ['Small pot with a lid', 'Fine strainer'],
    first: [
      st('Rinse the rice in a fine strainer under cold water, swishing it with your hand, until the water runs mostly clear. About 30 seconds.', '', '', 'Rinsing washes off extra starch so the rice isn’t gummy.'),
      st('Put the rice, 1¼ cups water and salt in a small pot. Bring to a boil over high heat, then turn the heat to low, cover, and cook without lifting the lid.', 'low 15m #Rice'),
      st('Turn off the heat and leave the rice covered for 10 minutes, then fluff it with a fork.', '10m #Rice rest', 'The water is gone and the grains are tender.'),
    ],
  },
  basmati: {
    title: 'basmati rice', ing: ['¾ cup basmati-rice', '1¼ cup water', '¼ tsp salt', '1 tsp butter'], minutes: 25, when: 'first', eq: ['Small pot with a lid', 'Fine strainer'],
    first: [
      st('Rinse the rice in a fine strainer under cold water until the water runs mostly clear.'),
      st('Put the rice, 1¼ cups water, salt and butter in a small pot. Bring to a boil over high heat, then turn the heat to low, cover, and cook.', 'low 15m #Rice'),
      st('Turn off the heat and leave it covered for 10 minutes, then fluff with a fork.', '10m #Rice rest'),
    ],
  },
  'cilantro-rice': {
    title: 'cilantro lime rice', ing: ['¾ cup rice', '1¼ cup water', '¼ tsp salt', '½ lime, juiced', '¼ cup cilantro, chopped'], minutes: 25, when: 'first', eq: ['Small pot with a lid', 'Fine strainer'],
    first: [
      st('Rinse the rice in a fine strainer under cold water until the water runs mostly clear.'),
      st('Put the rice, 1¼ cups water and salt in a small pot. Bring to a boil over high heat, then turn the heat to low, cover, and cook.', 'low 15m #Rice'),
      st('Turn off the heat and leave it covered for 10 minutes. Fluff with a fork and stir in the lime juice and cilantro.', '10m #Rice rest'),
    ],
  },
  'coconut-rice': {
    title: 'coconut rice', ing: ['¾ cup jasmine-rice', '¾ cup coconut-milk', '½ cup water', '¼ tsp salt'], minutes: 25, when: 'first', eq: ['Small pot with a lid', 'Fine strainer'],
    first: [
      st('Rinse the rice in a fine strainer under cold water until the water runs mostly clear.'),
      st('Shake the can of coconut milk well. Put the rice, ¾ cup coconut milk, ½ cup water and salt in a small pot and bring to a boil over medium-high heat, stirring once.'),
      st('Turn the heat to low, cover, and cook without lifting the lid.', 'low 15m #Coconut rice'),
      st('Turn off the heat, leave it covered for 10 minutes, then fluff with a fork.', '10m #Rice rest'),
    ],
  },
  'yellow-rice': {
    title: 'turmeric rice', ing: ['¾ cup rice', '1¼ cup chicken-broth=chicken or vegetable broth', '¼ tsp turmeric', '½ tsp garlic-powder', '1 tsp olive-oil'], minutes: 25, when: 'first', eq: ['Small pot with a lid', 'Fine strainer'],
    first: [
      st('Rinse the rice in a fine strainer under cold water until the water runs mostly clear.'),
      st('Put the rice, broth, turmeric, garlic powder and olive oil in a small pot. Bring to a boil over high heat, then turn the heat to low, cover, and cook.', 'low 15m #Rice'),
      st('Turn off the heat, leave it covered for 10 minutes, then fluff with a fork.', '10m #Rice rest'),
    ],
  },
  'rice-peas': {
    title: 'rice and peas', ing: ['¾ cup rice', '½ can kidney-beans, drained and rinsed', '½ cup coconut-milk', '¾ cup water', '2 thyme, sprigs', '½ tsp salt'], minutes: 25, when: 'first', eq: ['Small pot with a lid', 'Fine strainer'],
    first: [
      st('Rinse the rice in a fine strainer under cold water. Drain and rinse the kidney beans.', '', '', 'In Jamaica the beans are called peas. Same dish.'),
      st('Put the rice, beans, coconut milk, water, thyme sprigs and salt in a small pot. Bring to a boil over high heat, then turn the heat to low, cover, and cook.', 'low 18m #Rice and peas'),
      st('Turn off the heat and leave it covered for 10 minutes. Pull out the thyme stems and fluff with a fork.', '10m #Rest'),
    ],
  },
  quinoa: {
    title: 'quinoa', ing: ['½ cup quinoa', '1 cup water', '¼ tsp salt'], minutes: 20, when: 'first', eq: ['Small pot with a lid', 'Fine strainer'],
    first: [
      st('Rinse the quinoa in a fine strainer under cold water for 30 seconds.', '', '', 'Rinsing removes a natural coating that tastes bitter.'),
      st('Put the quinoa, 1 cup water and salt in a small pot. Bring to a boil, then turn the heat to low, cover and cook.', 'low 15m #Quinoa', 'The water is absorbed and you can see little spiral tails on the grains.'),
    ],
  },
  couscous: {
    title: 'couscous', ing: ['¾ cup couscous', '¾ cup water', '1 tsp olive-oil', '¼ tsp salt'], minutes: 10, when: 'after', eq: ['Small pot with a lid'],
    after: [st('Bring ¾ cup water, the olive oil and salt to a boil in a small pot. Stir in the couscous, cover, take it off the heat and wait 5 minutes. Fluff with a fork.', '5m #Couscous')],
  },
  'roast-potatoes': {
    title: 'roasted potatoes', ing: ['1 lb baby-potatoes', '1 tbsp olive-oil', '½ tsp salt', '½ tsp garlic-powder'], minutes: 35, when: 'first', oven: true, eq: ['Sheet pan'],
    first: [
      st('Cut the potatoes in half (quarters if large). Toss them on a sheet pan with the olive oil, salt and garlic powder and spread them out, cut side down.'),
      st('Roast the potatoes.', 'o425 30m #Potatoes', 'Golden brown on the cut side and a fork slides in easily.'),
    ],
  },
  'sweet-potato': {
    title: 'roasted sweet potatoes', ing: ['1 sweet-potato, large', '1 tbsp olive-oil', '½ tsp salt', '½ tsp smoked-paprika'], minutes: 30, when: 'first', oven: true, eq: ['Sheet pan'],
    first: [
      st('Peel the sweet potato if you like (the skin is fine to eat) and cut it into ¾-inch cubes. Toss on a sheet pan with the olive oil, salt and smoked paprika and spread them out.'),
      st('Roast the sweet potatoes, stirring once halfway.', 'o425 25m #Sweet potatoes', 'Browned at the edges and soft when pierced with a fork.'),
    ],
  },
  mash: {
    title: 'mashed potatoes', ing: ['1 lb yukon-potatoes', '2 tbsp butter', '¼ cup milk', '½ tsp salt'], minutes: 30, when: 'first', eq: ['Medium pot', 'Potato masher or fork', 'Colander'],
    first: [
      st('Peel the potatoes and cut them into 2-inch chunks. Put them in a pot, cover with cold water by an inch, and add a big pinch of salt.'),
      st('Bring to a boil over high heat, then turn to medium and simmer.', 'med 15m #Potatoes', 'A fork slides into a chunk with no resistance.'),
      st('Drain the potatoes in a colander, put them back in the warm pot, and mash with the butter, milk and salt until smooth. Cover to keep warm.'),
    ],
  },
  'cauli-mash': {
    title: 'cauliflower mash', ing: ['1 package riced-cauliflower', '2 tbsp butter', '2 tbsp cream-cheese', '¼ cup parmesan', '¼ tsp salt', '¼ tsp garlic-powder'], minutes: 12, when: 'first', eq: ['Microwave-safe bowl', 'Potato masher or immersion blender'],
    first: [
      st('Microwave the riced cauliflower in a covered bowl until very soft. Drain off any water.', '8m #Cauliflower'),
      st('Mash it hard with the butter, cream cheese, Parmesan, salt and garlic powder until it’s as smooth as you can get it (an immersion blender makes it silky). Cover to keep warm.'),
    ],
  },
  'cauli-rice': {
    title: 'cauliflower rice', ing: ['1 package riced-cauliflower', '1 tbsp butter', '¼ tsp salt'], minutes: 8, when: 'after', eq: ['Large skillet'],
    after: [st('Melt the butter in a large skillet over medium-high heat. Add the frozen riced cauliflower and salt and cook, stirring every minute, until hot and the water has cooked off.', 'medhigh 7m #Cauliflower rice', 'Tender, not mushy, with a few golden bits.')],
  },
  broccoli: {
    title: 'roasted broccoli', ing: ['1 head broccoli, about 12 oz', '1 tbsp olive-oil', '¼ tsp salt', '1 pinch red-pepper-flakes'], minutes: 20, when: 'first', oven: true, eq: ['Sheet pan'],
    first: [
      st('Cut the broccoli into bite-size florets. Toss on a sheet pan with the olive oil, salt and red pepper flakes and spread out.'),
      st('Roast the broccoli.', 'o425 16m #Broccoli', 'The edges are browned and crispy and the stems are tender.'),
    ],
  },
  asparagus: {
    title: 'roasted asparagus', ing: ['1 bunch asparagus, about 1 lb', '1 tbsp olive-oil', '¼ tsp salt', '½ lemon'], minutes: 15, when: 'first', oven: true, eq: ['Sheet pan'],
    first: [
      st('Snap the woody ends off the asparagus: hold each spear at both ends and bend until it breaks. Toss on a sheet pan with the olive oil and salt.'),
      st('Roast the asparagus, then squeeze the lemon half over it.', 'o425 10m #Asparagus', 'Bright green and tender with a little crunch.'),
    ],
  },
  'green-beans': {
    title: 'garlic green beans', ing: ['12 oz green-beans, trimmed', '1 tbsp butter', '2 clove garlic, sliced', '¼ tsp salt', '2 tbsp water'], minutes: 10, when: 'after', eq: ['Large skillet with a lid'],
    after: [
      st('Put the green beans and 2 tablespoons water in a large skillet over medium-high heat, cover, and steam them.', 'medhigh 4m #Green beans'),
      st('Uncover, add the butter, garlic and salt, and cook, stirring, until the water is gone and the garlic is golden.', 'medhigh 3m #Green beans', 'Bright green and tender-crisp.'),
    ],
  },
  spinach: {
    title: 'garlic spinach', ing: ['1 package spinach, 5 oz', '1 tbsp olive-oil', '2 clove garlic, sliced', '1 pinch salt'], minutes: 5, when: 'after', eq: ['Large skillet'],
    after: [st('Heat the olive oil and garlic in a large skillet over medium heat until the garlic sizzles, about 1 minute. Add the spinach and salt and toss with tongs until it wilts.', 'med 2m #Spinach')],
  },
  zucchini: {
    title: 'sautéed zucchini', ing: ['2 zucchini', '1 tbsp olive-oil', '¼ tsp salt', '¼ tsp italian-seasoning'], minutes: 10, when: 'after', eq: ['Large skillet'],
    after: [st('Cut the zucchini into half-moons about ¼ inch thick. Heat the oil in a large skillet over medium-high heat and cook the zucchini with the salt and Italian seasoning, stirring now and then.', 'medhigh 6m #Zucchini', 'Golden in spots and just tender.')],
  },
  'bok-choy': {
    title: 'garlic bok choy', ing: ['4 bok-choy', '1 tsp sesame-oil', '1 clove garlic, minced', '1 tsp soy-sauce'], minutes: 8, when: 'after', eq: ['Large skillet'],
    after: [st('Cut the baby bok choy in half lengthwise and rinse out any grit. Heat the sesame oil in a skillet over medium-high heat, add the bok choy cut side down with the garlic, cook 2 minutes, then add the soy sauce and 2 tablespoons water and cover for 2 minutes.', 'medhigh 4m #Bok choy', 'The stems are tender and the leaves wilted.')],
  },
  brussels: {
    title: 'roasted Brussels sprouts', ing: ['12 oz brussels-sprouts', '1 tbsp olive-oil', '¼ tsp salt'], minutes: 25, when: 'first', oven: true, eq: ['Sheet pan'],
    first: [
      st('Trim the stem ends off the Brussels sprouts and cut them in half. Toss on a sheet pan with the olive oil and salt, cut side down.'),
      st('Roast the Brussels sprouts.', 'o425 20m #Brussels sprouts', 'Deep brown on the cut side and tender inside.'),
    ],
  },
  'side-salad': {
    title: 'a simple salad', ing: ['4 cup mixed-greens', '½ cucumber, sliced', '1 cup cherry-tomatoes, halved', '1 tbsp olive-oil', '2 tsp red-wine-vinegar', '1 pinch salt'], minutes: 5, when: 'first', eq: ['Salad bowl'],
    first: [st('Make the salad: put the greens, cucumber and tomatoes in a bowl. Right before eating, toss with the olive oil, vinegar and a pinch of salt.')],
  },
  'greek-salad': {
    title: 'Greek salad', ing: ['1 cucumber', '1 cup cherry-tomatoes, halved', '¼ red-onion, thinly sliced', '¼ cup feta', '8 olives', '1 tbsp olive-oil', '2 tsp red-wine-vinegar', '¼ tsp oregano'], minutes: 8, when: 'first', eq: ['Salad bowl'],
    first: [st('Make the Greek salad: chop the cucumber into chunks and toss with the tomatoes, red onion, olives, olive oil, vinegar and oregano. Scatter the feta on top.')],
  },
  'raita-salad': {
    title: 'cucumber raita and naan', ing: ['½ cucumber, grated', '½ cup greek-yogurt', '1 tbsp mint, chopped', '¼ tsp cumin', '1 pinch salt', '2 naan'], minutes: 8, when: 'first', eq: ['Bowl', 'Box grater'],
    first: [st('Make the raita: squeeze the grated cucumber in a paper towel to remove water, then stir it into the yogurt with the mint, cumin and a pinch of salt. Warm the naan in a dry skillet for 1 minute per side just before eating.')],
  },
  'cucumber-salad': {
    title: 'sesame cucumber salad', ing: ['1 cucumber', '1 tbsp rice-vinegar', '1 tsp sesame-oil', '1 tsp sugar', '1 pinch salt', '1 tsp sesame-seeds', '¾ cup jasmine-rice=jasmine rice (cooked as below)', '1¼ cup water'], minutes: 25, when: 'first', eq: ['Bowl', 'Small pot with a lid', 'Fine strainer'],
    first: [
      st('Rinse the rice in a fine strainer, then put it in a small pot with 1¼ cups water. Bring to a boil, turn to low, cover and cook 15 minutes, then rest off the heat for 10.', 'low 15m #Rice'),
      st('Make the cucumber salad: slice the cucumber thin and toss with the rice vinegar, sesame oil, sugar, salt and sesame seeds. Let it sit while you cook.'),
    ],
  },
  coleslaw: {
    title: 'coleslaw', ing: ['3 cup coleslaw-mix', '3 tbsp mayo', '1 tbsp cider-vinegar', '1 tsp sugar', '1 pinch salt', '1 pinch pepper'], minutes: 5, when: 'first', eq: ['Bowl'],
    first: [st('Make the coleslaw: stir the mayo, vinegar, sugar, salt and pepper in a bowl, then toss in the coleslaw mix. Chill while you cook.')],
  },
  'corn-salad': {
    title: 'street corn salad', ing: ['1½ cup corn', '1 tsp butter', '2 tbsp mayo', '2 tbsp cotija', '½ lime, juiced', '¼ tsp chili-powder', '1 tbsp cilantro, chopped'], minutes: 10, when: 'first', eq: ['Skillet', 'Bowl'],
    first: [st('Make the corn salad: cook the frozen corn in a skillet with the butter over medium-high heat, stirring now and then, until some kernels are browned, about 6 minutes. Toss with the mayo, cotija, lime juice, chili powder and cilantro.', 'medhigh 6m #Corn')],
  },
  'black-beans': {
    title: 'seasoned black beans and rice', ing: ['1 can black-beans, drained', '½ tsp cumin', '¼ tsp garlic-powder', '¼ cup water', '½ cup rice', '1 cup water=more water, for the rice', '¼ tsp salt'], minutes: 25, when: 'first', eq: ['Small pot with a lid', 'Small saucepan', 'Fine strainer'],
    first: [
      st('Rinse the rice, then put it in a small pot with 1 cup water and the salt. Bring to a boil, turn to low, cover and cook 15 minutes, then rest off the heat for 10.', 'low 15m #Rice'),
      st('Put the drained beans, cumin, garlic powder and ¼ cup water in a small saucepan and warm over medium-low heat, stirring now and then, for 5 minutes. Mash a few beans against the side to thicken.'),
    ],
  },
  'pita-hummus': {
    title: 'warm pita and hummus', ing: ['2 pita', '½ cup hummus', '1 tomato, sliced', '½ cucumber, sliced'], minutes: 5, when: 'after', eq: ['Skillet'],
    after: [st('Warm the pitas in a dry skillet over medium heat for about 1 minute per side. Serve with the hummus, sliced tomato and cucumber.', 'med 2m #Pita')],
  },
  'mango-salad': {
    title: 'mango cucumber salad and rice', ing: ['1 mango, diced', '½ cucumber, diced', '½ lime, juiced', '1 tbsp cilantro, chopped', '1 pinch salt', '¾ cup rice', '1¼ cup water'], minutes: 25, when: 'first', eq: ['Bowl', 'Small pot with a lid'],
    first: [
      st('Rinse the rice, then put it in a small pot with 1¼ cups water. Bring to a boil, turn to low, cover and cook 15 minutes, then rest off the heat for 10.', 'low 15m #Rice'),
      st('Toss the mango, cucumber, lime juice, cilantro and a pinch of salt in a bowl.'),
    ],
  },
};

// ---------- cooking ----------

const them = (w) => (/s$/.test(w) || w === 'shrimp' ? 'them' : 'it');
const METHOD_WORD = { sear: 'pan-seared', bake: 'oven-baked', air: 'air-fryer', grill: 'grilled' };
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const pName = (p, k) => (k === 'chicken-wings' ? 'wings' : p.label);

function doneText(p) {
  if (!p.temp) return p.look;
  return `An instant-read thermometer in the thickest part reads ${p.temp}°F. ${p.look}`;
}

function cookSteps(p, method, f, word) {
  const out = [];
  const glaze = f.post?.kind === 'glaze';
  const what = f.post?.what;
  if (method === 'sear') {
    const [a, b, heat] = p.sear;
    const hl = heat === 'high' ? 'high' : 'medium-high';
    if (f.key === 'blackened') out.push(st(`Heat a large cast-iron or heavy skillet with no oil over ${hl} heat for about 3 minutes, until a drop of water dances and disappears.`, heat));
    else out.push(st(`Heat 1 tablespoon of oil in a large skillet (cast iron is best) over ${hl} heat for about 2 minutes, until the oil shimmers.`, heat));
    const away = 'setting each piece down away from you so any splashes go away from you, not toward you';
    const lay = p.skin ? `Lay the ${word} in the pan skin side down, ${away}.` : p.plant ? 'Add the tofu in one layer with space between the pieces.' : `Lay the ${word} in the pan, ${away}.`;
    out.push(st(`${lay} Don’t move ${them(word)} while ${them(word) === 'it' ? 'it cooks' : 'they cook'}.`, `${heat} ${a}m #First side`, p.plant ? 'The bottom is golden and crisp.' : 'The bottom is deep golden brown and releases easily from the pan.'));
    if (p.plant) out.push(st('Turn the pieces with tongs and brown the other sides.', `${heat} ${b + 2}m #Tofu`, doneText(p)));
    else out.push(st(`Flip with tongs and cook the other side.${p.filet ? ' Then stand the filets on their sides with tongs for 30 seconds each to brown the edges.' : ''}`, `${heat} ${b}m #Second side`, doneText(p)));
    if (p.filet) out.push(st('Still not at temperature? Lower the heat to medium, add 1 tablespoon butter, and spoon it over the steaks for 1 to 2 minutes, checking with the thermometer.', 'med 2m #Baste'));
    if (glaze) out.push(st(`Turn the heat to low and pour in the ${what}. Turn the ${word} in it with tongs for 1 to 2 minutes until it bubbles, thickens and coats.`, 'low 2m #Glaze', 'Sticky and shiny.', 'Sugary sauces burn fast on high heat, which is why this goes in last.'));
  } else if (method === 'bake') {
    out.push(st(`Line a sheet pan with foil (easy cleanup)${p.wings ? ' and set a wire rack on top if you have one' : ''}. Arrange the ${word} in one layer with space between the pieces.`));
    const half = Math.round(p.bake / 2);
    if (glaze) {
      out.push(st(`Bake the ${word}.`, `o${OVEN} ${p.bake - 4}m #Bake`));
      out.push(st(`Brush the ${what} all over the ${word} and bake a few minutes more.`, `o${OVEN} 4m #Glaze`, doneText(p)));
    } else if (p.wings || p.bake >= 30) {
      out.push(st(`Bake the ${word}, then flip them with tongs.`, `o${OVEN} ${half}m #First half`));
      out.push(st(`Bake the other side.`, `o${OVEN} ${p.bake - half}m #Second half`, doneText(p)));
    } else out.push(st(`Bake the ${word}.`, `o${OVEN} ${p.bake}m #Bake`, doneText(p)));
  } else if (method === 'air') {
    const [t, m] = p.air;
    out.push(st(`Preheat the air fryer to ${t}°F for 3 minutes.`));
    out.push(st(`Put the ${word} in the basket in one layer, not touching${p.wings || p.plant ? '' : ', and lightly spray or brush with oil'}. Cook in two batches if they don’t fit.`));
    const half = Math.round(m / 2);
    out.push(st(`Air fry, then ${p.wings || p.plant || p.g === 'shrimp' ? 'shake the basket' : 'flip with tongs'}.`, `${half}m #Air fry`));
    if (glaze) {
      out.push(st(`Air fry the second side.`, `${m - half - 2}m #Air fry`));
      out.push(st(`Brush the ${what} all over and air fry 2 more minutes.`, '2m #Glaze', doneText(p)));
    } else out.push(st(`Air fry the second side.`, `${m - half}m #Air fry`, doneText(p)));
  } else if (method === 'grill') {
    const [a, b, heat] = p.grill;
    out.push(st(`Heat a grill or grill pan to ${heat === 'high' ? 'high' : heat === 'med' ? 'medium' : 'medium-high'} with the lid closed for 10 minutes. Fold a paper towel, dip it in oil, and wipe the grates using tongs.`, heat, '', 'Oiled, hot grates are what stop food from sticking.'));
    if (p.skewer) out.push(st('Thread the shrimp onto skewers so they’re easier to turn. Soak wooden skewers in water for 10 minutes first so they don’t burn.'));
    if (!b) {
      out.push(st(`Grill the ${word} with the lid closed, turning every 5 minutes with tongs.${glaze ? ` Brush with the ${what} for the last 4 minutes.` : ''}`, `${heat} ${a}m #Grill`, doneText(p), 'If flare-ups char the outside, move pieces to a cooler part of the grill.'));
    } else {
      out.push(st(`Lay the ${word} on the grill and close the lid. Leave it alone so it gets grill marks.${p.skin ? ' Start skin side down.' : ''}`, `${heat} ${a}m #First side`));
      out.push(st(`Flip and grill the other side.${glaze ? ` Brush with the ${what} for the last 2 minutes.` : ''}`, `${heat} ${b}m #Second side`, doneText(p)));
    }
  }
  return out;
}

function mainMinutes(p, method) {
  if (method === 'sear') return p.sear[0] + p.sear[1] + 3;
  if (method === 'bake') return p.bake + 2;
  if (method === 'air') return p.air[1] + 3;
  return (p.grill[0] + p.grill[1]) + 10;
}

const PREFER = ['air', 'sear', 'grill', 'bake'];

function compose(pk, f, method, sk) {
  const p = P[pk];
  const side = SIDES[sk];
  const word = pName(p, pk).includes('steak') || p.steak ? (pk === 'filet' ? 'steaks' : 'steak') : p.word;
  const sub = (t) => t.replace(/\{p\}/g, word);
  const steps = [];
  const ovenOn = side.oven || method === 'bake';
  if (ovenOn) steps.push(st(`Preheat the oven to ${OVEN}°F.`, `o${OVEN}`));
  if (side.when === 'first') steps.push(...side.first);
  steps.push(...p.prep);
  const pre = f.pre;
  const marinate = pre.kind === 'marinade';
  if (pre.kind === 'salt') steps.push(st(sub(`Season the {p} all over with the salt and pepper.`)));
  else if (marinate) {
    const fishy = p.fish;
    steps.push(st(sub(pre.text), '', '', pre.tip || ''));
    steps.push(st(sub(`Add the {p} and turn to coat. Marinate in the fridge for ${fishy ? '15 minutes (no more than 30, or the acid turns it mushy)' : 'at least 20 minutes, or up to 8 hours'}.`), `${fishy ? 15 : 20}m #Marinate`));
    if (method === 'sear' || method === 'grill') steps.push(st(sub('Lift the {p} out and let the extra marinade drip off. Throw away the leftover marinade; it touched raw meat.')));
    else steps.push(st(sub('Lift the {p} out of the marinade and throw the rest away; it touched raw meat.')));
  } else steps.push(st(sub(pre.text), '', '', pre.tip || ''));
  if (f.post && f.post.make && f.post.kind !== 'pan') steps.push(st(`${f.post.kind === 'sauce' ? '' : 'Make the ' + (f.post.what || 'sauce') + ': '}${f.post.make.replace(/^Make the [^:]+: /, '')}`.replace(/^./, (c) => c.toUpperCase()), '', '', f.post.tip || ''));
  if (f.post && f.post.kind === 'pan' && method !== 'sear') steps.push(st(f.post.notSear));
  steps.push(...cookSteps(p, method, f, word));
  if (f.post?.kind === 'pan' && method === 'sear') {
    steps.push(st(sub('Move the {p} to a plate.')));
    steps.push(st(f.post.make, `med ${f.post.heatMin || 3}m #Sauce`));
    steps.push(st(sub(f.post.use)));
  }
  if (p.rest) steps.push(st(sub(`Move the {p} to a cutting board and let ${them(word)} rest for ${p.rest} minutes.`), `${p.rest}m #Rest`));
  if (side.when === 'after') steps.push(...side.after);
  if (f.post?.kind === 'toss') steps.push(st(sub(`Toss the hot {p} in the ${f.post.what} until coated.`)));
  if (p.slice) steps.push(st(p.grain ? sub('Look for the lines (the grain) running along the {p}. Slice it thin across those lines, not along them.') : sub('Slice the {p} into thick slices.'), '', '', p.grain ? 'Cutting across the grain makes chewy cuts tender.' : ''));
  const serve = [];
  if (f.post?.kind === 'pan' && method !== 'sear') serve.push(sub('Spoon the sauce over the {p}.'));
  if (f.post?.kind === 'sauce' && f.post.use) serve.push(sub(f.post.use));
  else if (f.post?.kind === 'sauce') serve.push(sub(`Spoon the ${f.post.name} over the {p}.`));
  if (f.post?.kind === 'squeeze') serve.push(sub(f.post.use));
  if (f.garnish) serve.push(f.garnish);
  serve.push(`Serve with the ${side.title}.`);
  steps.push(st(serve.join(' ')));

  const ingList = [...p.ing, ...(pre.ing || []), ...(f.post?.ing || []), ...(f.post?.garnish ? [f.post.garnish] : []), ...(f.extra || [])];
  if ((method === 'sear' && f.key !== 'blackened') || (method === 'grill')) ingList.push(method === 'grill' ? '1 tbsp vegetable-oil, for the grates' : '1 tbsp vegetable-oil');
  if (method === 'air' && !p.wings && !p.plant) ingList.push('cooking-spray, or a little oil');
  if (p.filet && method === 'sear') ingList.push('1 tbsp butter');
  ingList.push(...side.ing);

  const eq = new Set();
  if (method === 'sear') eq.add('Large skillet (cast iron is best)').add('Tongs');
  if (method === 'bake') eq.add('Sheet pan').add('Foil');
  if (method === 'air') eq.add('Air fryer').add('Tongs');
  if (method === 'grill') eq.add('Grill or grill pan').add('Tongs').add('Paper towels');
  if (p.skewer && method === 'grill') eq.add('Skewers');
  if (marinate) eq.add('Bowl or zip-top bag');
  if (p.temp) eq.add('Instant-read thermometer');
  eq.add('Cutting board and knife');
  side.eq.forEach((e) => eq.add(e));

  const pre_ = 10 + (marinate ? (p.fish ? 15 : 20) : 0) + (p.plant ? 15 : 0) + (p.steak && !p.grain ? 0 : 0);
  const active = pre_ + mainMinutes(p, method) + (p.rest || 0) + (side.when === 'after' ? side.minutes : 0);
  const minutes = Math.ceil(Math.max(active, side.when === 'first' ? side.minutes + 10 : 0) / 5) * 5;

  const m = METHOD_WORD[method];
  const pn = pName(p, pk);
  const name = f.pos === 'post' ? `${cap(m)} ${pn} with ${f.title}${side.title.includes(' and ') ? ', ' : ' and '}${side.title}` : `${f.title} ${m} ${pn} with ${side.title}`;
  const serves = 2;
  return make({
    id: `m-${pk}-${f.key}`,
    name: cap(name),
    blurb: blurbFor(f, p, method, side),
    cuisine: f.cuisine,
    cats: [method === 'air' ? 'air-fryer' : method === 'grill' ? 'grill' : null, side.oven && method === 'bake' ? 'one-pan' : null, p.wings ? 'snacks' : null].filter(Boolean),
    servings: serves,
    minutes,
    ing: ingList,
    steps,
    equipment: [...eq],
    keeps: `Keeps 3 days in a sealed container in the fridge. Reheat gently${p.fish ? ', or eat cold over greens' : ''}.`,
  });
}

function blurbFor(f, p, method, side) {
  const how = { sear: 'seared in a hot pan', bake: 'baked on a sheet pan', air: 'cooked in the air fryer', grill: 'grilled' }[method];
  const flavor = f.pos === 'post' ? `topped with ${f.title}` : `${f.title.toLowerCase().replace('bbq', 'BBQ')} flavor`;
  return `${cap(p.label)} ${how}, ${flavor}, with ${side.title}.`.replace(/korean|thai|greek|cajun|jamaican|cuban|peruvian|ethiopian|hawaiian|montreal|dijon|parmesan|memphis|tuscan|za’atar/gi, (w) => w[0].toUpperCase() + w.slice(1).toLowerCase());
}

// Plain rice for any number of servings: cups of dry rice, with water to match.
const FR = { 0.75: '¾', 1: '1', 1.5: '1½', 2: '2' };
const fq = (x) => ({ 1.25: '1¼', 1.67: '1⅔', 2.5: '2½', 3.33: '3⅓', 1: '1', 2: '2' }[x] || String(x));
export function riceFor(cups, key = 'jasmine-rice') {
  const water = Math.round(cups * (5 / 3) * 100) / 100;
  const w = fq(water);
  return {
    ing: [`${FR[cups] || cups} cup ${key}`, `${w} cup water=water, for the rice`, '¼ tsp salt'],
    eq: ['Medium pot with a lid', 'Fine strainer'],
    first: [
      st('Rinse the rice in a fine strainer under cold water, swishing it with your hand, until the water runs mostly clear. About 30 seconds.', '', '', 'Rinsing washes off extra starch so the rice isn’t gummy.'),
      st(`Put the rice, ${w} cups water and the salt in a pot. Bring to a boil over high heat, then turn the heat to low, cover, and cook without lifting the lid.`, `low ${cups > 1 ? 17 : 15}m #Rice`),
      st('Turn off the heat and leave the rice covered for 10 minutes, then fluff it with a fork.', '10m #Rice rest', 'The water is gone and the grains are tender.'),
    ],
  };
}

export function buildMains() {
  const out = [];
  let n = 0;
  for (const [pk, p] of Object.entries(P)) {
    const methods = PREFER.filter((m) => p[m]);
    for (const f of F) {
      if (!f.groups.split(' ').includes(p.g)) continue;
      const allowed = methods.filter((m) => !f.methods || f.methods.split(' ').includes(m));
      if (!allowed.length) continue;
      // Spread methods and sides evenly across the combinations.
      const method = allowed[n % allowed.length];
      const sideKey = f.sides[Math.floor(n / allowed.length) % f.sides.length];
      n++;
      out.push(compose(pk, f, method, sideKey));
    }
  }
  return out;
}
