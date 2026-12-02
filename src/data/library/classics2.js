// Hand-written classics, part 2: breakfast, carnivore, keto, sandwiches and
// bowls, snacks and sides, and desserts.
import { make, st } from './build.js';

const S = (x) => (Array.isArray(x) ? st(...x) : st(x));
const C = (name, m, ing, steps) => make({ name, cuisine: m.c || 'American', cats: m.cats || [], servings: m.s || 4, minutes: m.m, blurb: m.b, equipment: m.eq || [], ing, steps: steps.map(S), store: m.store, sweet: m.sweet, fried: m.fried });
const PREP = (fridge, freeze, reheat) => ({ prep: 'great', fridge, freeze, reheat });
const SWEET = (fridge, freeze, reheat = 'Serve at room temperature.') => ({ prep: 'good', fridge, freeze, reheat });

export const buildClassics2 = () => [
  // ---------- breakfast ----------
  C('Meal-prep breakfast burritos', { c: 'Tex-Mex', cats: ['breakfast'], s: 8, m: 40, b: 'Make 8 on Sunday, freeze them, and microwave one each morning.', eq: ['Large skillet', 'Foil or plastic wrap'], store: PREP(4, 3, 'From frozen: unwrap, wrap in a damp paper towel, and microwave 2 to 2½ minutes, turning halfway.') }, ['1 lb breakfast-sausage', '1 lb yukon-potatoes, diced small', '12 eggs', '½ tsp salt', '2 cup cheddar', '8 large-tortilla', '½ cup salsa', '1 tbsp vegetable-oil'], [
    ['Microwave the diced potatoes in a covered bowl with 2 tablespoons water until just tender.', '5m #Potatoes'],
    ['Brown the sausage in a large skillet over medium-high heat, breaking it up. Add the oil and drained potatoes and cook until crisp.', 'medhigh 10m #Sausage'],
    ['Beat the eggs with the salt, pour them in, and scramble over medium-low heat until just set. Let cool 10 minutes.', 'medlow 4m #Eggs', '', 'Cooling first stops steam from making the tortillas soggy in the freezer.'],
    'Fill each tortilla with egg mixture, cheese and a spoon of salsa, fold in the sides and roll tight.',
    'Wrap each burrito in foil or plastic wrap and freeze in a zip-top bag.',
  ]),
  C('Sausage and veggie egg muffins', { cats: ['breakfast', 'keto'], s: 6, m: 30, b: '12 grab-and-go egg bites. Two make a high-protein breakfast.', eq: ['12-cup muffin tin', 'Bowl and whisk'], store: PREP(5, 2, 'Microwave 2 muffins for 45 to 60 seconds.') }, ['½ lb breakfast-sausage', '10 eggs', '¼ cup milk', '1 bell-pepper, diced', '1 cup spinach, chopped', '¾ cup cheddar', '½ tsp salt', 'cooking-spray'], [
    ['Preheat the oven to 350°F and spray the muffin tin well.', 'o350'],
    ['Brown the sausage in a skillet, breaking it up, then add the pepper for 2 minutes.', 'medhigh 7m'],
    'Whisk the eggs, milk and salt. Divide the sausage, spinach and cheese among the cups, then pour in the egg to ¾ full.',
    ['Bake.', 'o350 20m #Bake', 'Puffed and set in the center.'],
    'Cool 5 minutes, then run a knife around each to pop them out.',
  ]),
  C('Protein pancakes', { cats: ['breakfast'], s: 2, m: 20, b: 'Fluffy pancakes with about 30 g of protein per serving.', eq: ['Blender or bowl', 'Nonstick skillet', 'Spatula'], store: PREP(4, 2, 'Toast or microwave 30 seconds. Freeze between parchment.') }, ['1 cup oats', '1 scoop whey-protein', '1 banana', '2 eggs', '½ cup cottage-cheese', '1 tsp baking-powder', '1 pinch salt', '1 tsp butter', '2 tbsp maple-syrup', '½ cup berries'], [
    'Blend the oats, protein, banana, eggs, cottage cheese, baking powder and salt until smooth. Let it sit 5 minutes to thicken.',
    ['Heat a nonstick skillet over medium-low heat with a little butter. Pour ¼-cup circles of batter.', 'medlow'],
    ['Cook until bubbles pop on top, then flip.', 'medlow 3m #First side', 'The edges look dry and the bottom is golden.'],
    ['Cook the second side.', 'medlow 1.5m #Second side'],
    'Serve with syrup and berries.',
  ]),
  C('Fluffy buttermilk pancakes', { cats: ['breakfast', 'comfort'], s: 4, m: 25, b: 'Diner-style pancakes from scratch.', eq: ['2 bowls', 'Whisk', 'Nonstick skillet or griddle'] }, ['2 cup flour', '2 tbsp sugar', '2 tsp baking-powder', '½ tsp baking-soda', '½ tsp salt', '2 cup buttermilk', '2 eggs', '3 tbsp butter, melted', '¼ cup maple-syrup'], [
    'Whisk the dry ingredients in one bowl. Whisk the buttermilk, eggs and melted butter in another.',
    ['Pour wet into dry and stir just until no dry flour is left. Lumps are good.', '', '', 'Overmixing makes tough, flat pancakes.'],
    ['Heat a lightly buttered skillet over medium heat. Pour ⅓-cup circles.', 'med'],
    ['Flip when bubbles form and pop on top.', 'med 2.5m #First side'],
    ['Cook the second side until golden.', 'med 1.5m #Second side'],
  ]),
  C('Classic French toast', { cats: ['breakfast', 'comfort'], s: 2, m: 15, b: 'Custardy inside, golden outside.', eq: ['Shallow dish', 'Nonstick skillet'] }, ['4 slice texas-toast', '3 eggs', '½ cup milk', '1 tsp vanilla', '½ tsp cinnamon', '1 tbsp butter', '2 tbsp maple-syrup'], [
    'Whisk the eggs, milk, vanilla and cinnamon in a shallow dish.',
    'Soak each slice 10 seconds per side.',
    ['Cook in the butter over medium heat, flipping once.', 'med 6m #French toast', 'Golden brown, and the middle springs back when pressed.'],
    'Serve with syrup.',
  ]),
  C('Shakshuka', { c: 'Middle Eastern', cats: ['breakfast', 'vegetarian'], s: 3, m: 30, b: 'Eggs poached in a spiced tomato and pepper sauce. Dip with bread.', eq: ['Large skillet with a lid'] }, ['2 tbsp olive-oil', '1 onion, diced', '1 bell-pepper, diced', '3 clove garlic', '1 tsp cumin', '1 tsp smoked-paprika', '¼ tsp cayenne', '1 can crushed-tomatoes', '½ tsp salt', '6 eggs', '¼ cup feta', '2 tbsp cilantro', '3 pita=pita or crusty bread'], [
    ['Cook the onion and pepper in the oil over medium heat until soft.', 'med 7m'],
    'Add the garlic and spices for 1 minute, then the tomatoes and salt.',
    ['Simmer until slightly thick.', 'medlow 10m #Sauce'],
    ['Make 6 wells with a spoon and crack an egg into each. Cover and cook.', 'low 6m #Eggs', 'Whites set, yolks still soft.'],
    'Top with feta and cilantro and serve with bread.',
  ]),
  C('Huevos rancheros', { c: 'Mexican', cats: ['breakfast'], s: 2, m: 20, b: 'Crispy tortillas, beans, fried eggs and salsa.', eq: ['Skillet', 'Small pot'] }, ['4 corn-tortilla', '1 cup refried-beans', '4 eggs', '½ cup salsa', '¼ cup cotija', '½ avocado', '2 tbsp vegetable-oil'], [
    ['Crisp the tortillas in the oil over medium-high heat, 1 minute per side. Drain.', 'medhigh 4m'],
    ['Warm the beans in a small pot.', 'med 3m'],
    ['Fry the eggs in the same skillet.', 'medlow 3m #Eggs', 'Whites set, yolks runny.'],
    'Spread beans on tortillas, top with an egg, salsa, cotija and avocado.',
  ]),
  C('Chilaquiles rojos', { c: 'Mexican', cats: ['breakfast'], s: 2, m: 20, b: 'Tortilla chips simmered in red salsa, topped with eggs and crema.', eq: ['Large skillet'] }, ['5 oz tortilla-chips', '1½ cup enchilada-sauce', '2 eggs', '¼ cup cotija', '2 tbsp sour-cream', '¼ red-onion, sliced', '2 tbsp cilantro', '1 tbsp vegetable-oil'], [
    ['Fry the eggs in the oil and set aside.', 'medlow 3m'],
    ['Simmer the sauce in the skillet, add the chips and toss to coat.', 'med 2m', 'Coated but still a little crunchy.'],
    'Top with eggs, cotija, sour cream, onion and cilantro. Eat right away.',
  ]),
  C('Avocado toast with eggs', { cats: ['breakfast', 'quick'], s: 1, m: 10, b: 'Smashed avocado, chili flakes and a jammy egg.', eq: ['Toaster', 'Small pot'] }, ['2 slice bread=sourdough', '1 avocado', '2 eggs', '½ lemon', '1 pinch flaky-salt', '1 pinch red-pepper-flakes', '1 pinch everything-bagel'], [
    ['Boil the eggs for 7 minutes, then cool in cold water and peel.', 'high 7m #Eggs', 'Jammy, set yolks.'],
    'Toast the bread. Mash the avocado with lemon and salt.',
    'Spread on the toast, top with halved eggs, chili flakes and everything seasoning.',
  ]),
  C('Sausage, egg and cheese English muffins', { cats: ['breakfast'], s: 6, m: 30, b: 'Better-than-drive-through breakfast sandwiches you can freeze.', eq: ['Sheet pan', 'Skillet'], store: PREP(4, 2, 'Wrap in a paper towel and microwave 1 minute (90 seconds from frozen).') }, ['6 english-muffin', '1 lb breakfast-sausage', '6 eggs', '6 slice american', '1 pinch salt', 'cooking-spray'], [
    ['Preheat the oven to 375°F and spray a 9x13 dish. Whisk the eggs with salt, pour into the dish, and bake.', 'o375 12m #Eggs', 'Set in the middle.'],
    ['Shape the sausage into 6 thin patties and cook in a skillet over medium heat, flipping once.', 'med 8m #Sausage', '160°F.'],
    'Toast the muffins. Cut the egg into 6 squares. Stack muffin, sausage, cheese, egg, muffin.',
  ]),
  C('Biscuits and sausage gravy', { c: 'Southern', cats: ['breakfast', 'comfort'], s: 4, m: 25, b: 'Southern comfort breakfast with peppery cream gravy.', eq: ['Sheet pan', 'Large skillet', 'Whisk'] }, ['1 can biscuit-dough', '1 lb breakfast-sausage', '¼ cup flour', '2½ cup milk', '½ tsp salt', '1 tsp pepper'], [
    ['Bake the biscuits according to the can.', 'o350 15m #Biscuits'],
    ['Brown the sausage in a skillet over medium heat, breaking it up. Don’t drain.', 'med 8m'],
    'Sprinkle in the flour and stir 1 minute. Slowly pour in the milk, stirring.',
    ['Simmer until thick.', 'medlow 5m #Gravy', 'Coats a spoon.'],
    'Season with salt and lots of pepper and spoon over split biscuits.',
  ]),
  C('Sweet potato breakfast hash', { cats: ['breakfast'], s: 3, m: 30, b: 'Crispy sweet potatoes, sausage, peppers and eggs in one pan.', eq: ['Large skillet with a lid'] }, ['2 sweet-potato, diced small', '½ lb breakfast-sausage', '1 bell-pepper, diced', '½ onion, diced', '1 tsp smoked-paprika', '½ tsp salt', '3 eggs', '1 tbsp olive-oil'], [
    ['Cook the sausage in a large skillet over medium-high heat. Remove.', 'medhigh 6m'],
    ['Add the oil and sweet potatoes, cover and cook, stirring now and then.', 'med 10m #Potatoes', 'Tender.'],
    ['Uncover, add the pepper, onion, paprika and salt, and cook until crisp.', 'medhigh 6m'],
    ['Return the sausage, make wells, crack in the eggs, cover and cook.', 'medlow 5m #Eggs', 'Whites set.'],
  ]),
  C('Bagel with lox and cream cheese', { c: 'Jewish', cats: ['breakfast', 'quick'], s: 2, m: 5, b: 'The New York classic.', eq: ['Toaster', 'Knife'] }, ['2 bagel', '4 tbsp cream-cheese', '4 oz smoked-salmon', '¼ red-onion, thinly sliced', '1 tbsp capers', '1 tomato, sliced', '1 tsp dill'], [
    'Toast the bagels.',
    'Spread with cream cheese and top with salmon, tomato, onion, capers and dill.',
  ]),
  C('Chicken congee (rice porridge)', { c: 'Chinese', cats: ['breakfast', 'soups'], s: 4, m: 75, b: 'Silky, gingery rice porridge. Gentle and comforting.', eq: ['Large pot'] }, ['¾ cup jasmine-rice', '8 cup chicken-broth', '1 lb chicken-thigh', '2 inch ginger, sliced', '1 tsp salt', '2 scallions', '1 tsp sesame-oil', '1 tsp soy-sauce'], [
    'Rinse the rice and put it in a pot with the broth, ginger, salt and whole chicken thighs.',
    ['Bring to a boil, then simmer partly covered, stirring every 10 minutes so it doesn’t stick.', 'low 60m #Congee', 'Thick and creamy, rice broken down.'],
    'Shred the chicken back in. Serve with scallions, sesame oil and soy sauce.',
  ]),
  C('Baked oatmeal cups', { cats: ['breakfast'], s: 6, m: 35, b: '12 portable oatmeal cups for the week.', eq: ['12-cup muffin tin'], store: PREP(5, 3, 'Eat cold or microwave 20 seconds.') }, ['3 cup oats', '2 banana, mashed', '2 eggs', '1½ cup milk', '¼ cup maple-syrup', '1 tsp baking-powder', '1 tsp cinnamon', '½ tsp salt', '1 cup blueberries', 'cooking-spray'], [
    ['Preheat the oven to 350°F and spray a muffin tin.', 'o350'],
    'Mix everything except the berries, then fold them in.',
    'Divide among the cups.',
    ['Bake.', 'o350 25m #Bake', 'Golden and firm on top.'],
  ]),
  C('Vanilla chia pudding', { cats: ['breakfast', 'vegetarian'], s: 2, m: 5, b: 'Five minutes tonight, creamy pudding tomorrow.', eq: ['Jar with a lid'], store: PREP(5, 0, 'Eat cold. Stir before eating.') }, ['¼ cup chia-seeds', '1 cup almond-milk', '½ cup greek-yogurt', '1 tbsp maple-syrup', '½ tsp vanilla', '½ cup berries'], [
    'Stir the chia, milk, yogurt, maple syrup and vanilla in a jar.',
    'Wait 5 minutes and stir again (stops clumps).',
    ['Cover and refrigerate overnight.', '', 'Thick and pudding-like.'],
    'Top with berries.',
  ]),
  C('Greek yogurt parfait', { cats: ['breakfast', 'quick'], s: 1, m: 5, b: 'Layers of yogurt, granola and fruit.', eq: ['Glass or jar'] }, ['1 cup greek-yogurt', '¼ cup granola', '½ cup berries', '1 tsp honey'], [
    'Layer half the yogurt, berries and granola in a glass, then repeat.',
    'Drizzle with honey. For meal prep, keep the granola separate so it stays crunchy.',
  ]),
  C('Turkish eggs (çılbır)', { c: 'Turkish', cats: ['breakfast'], s: 2, m: 15, b: 'Poached eggs on garlicky yogurt with chili butter.', eq: ['Small pot', 'Small pan'] }, ['4 eggs', '1 cup greek-yogurt', '1 clove garlic, grated', '1 pinch salt', '2 tbsp butter', '1 tsp paprika', '½ tsp red-pepper-flakes', '2 pita', '1 tbsp dill'], [
    'Stir the yogurt, garlic and salt and spread on 2 plates.',
    ['Poach the eggs: bring water to a bare simmer, add a splash of vinegar, swirl, and slide each egg in.', 'medlow 3m #Eggs', 'Whites set, yolks runny.'],
    'Melt the butter with paprika and pepper flakes until it sizzles.',
    'Set the eggs on the yogurt, drizzle with chili butter, add dill, and serve with warm pita.',
  ]),
  C('Fluffy waffles', { cats: ['breakfast', 'comfort'], s: 4, m: 25, b: 'Crisp outside, light inside. They freeze for toaster mornings.', eq: ['Waffle iron', '2 bowls', 'Whisk'], store: PREP(3, 3, 'Toast from frozen until crisp.') }, ['2 cup flour', '2 tbsp sugar', '1 tbsp baking-powder', '½ tsp salt', '1¾ cup milk', '2 eggs', '⅓ cup butter, melted', '1 tsp vanilla', '¼ cup maple-syrup'], [
    'Heat the waffle iron.',
    'Whisk the dry ingredients. Whisk the milk, eggs, butter and vanilla, then stir into the dry just until combined.',
    ['Pour batter into the greased iron (about ½ cup) and close.', '4m #Waffle', 'Golden and the steam has mostly stopped.'],
  ]),
  C('Carnivore breakfast plate', { cats: ['breakfast', 'carnivore', 'keto'], s: 1, m: 15, b: 'Bacon, sausage and eggs cooked in the same pan. Zero carbs.', eq: ['Large skillet'] }, ['4 slice bacon', '3 breakfast-sausage=breakfast sausage links (meat and salt only)', '3 eggs', '1 tbsp butter', '1 pinch salt'], [
    ['Cook the bacon and sausage in a skillet over medium heat, turning, until crisp.', 'med 10m #Bacon and sausage', 'Sausage reads 160°F.'],
    ['Pour off most of the fat, add the butter, and fry the eggs.', 'medlow 3m #Eggs'],
    'Salt and serve.',
  ]),

  // ---------- carnivore ----------
  C('Carnivore ground beef and egg bowl', { cats: ['carnivore', 'keto', 'quick'], s: 1, m: 15, b: 'The carnivore staple: seasoned beef, runny eggs and butter.', eq: ['Skillet'], store: PREP(4, 3, 'Reheat the beef; cook eggs fresh.') }, ['½ lb ground-beef', '½ tsp salt', '2 eggs', '1 tbsp butter'], [
    ['Brown the beef with the salt over medium-high heat, breaking it up. Keep the fat.', 'medhigh 7m', 'No pink.'],
    ['Push aside, melt the butter, and fry the eggs.', 'medlow 3m'],
    'Serve the eggs on the beef and let the yolks run in.',
  ]),
  C('Carnivore smash patties with butter', { cats: ['carnivore', 'keto'], s: 2, m: 15, b: 'Crusty smashed beef patties topped with melting butter.', eq: ['Cast-iron skillet', 'Sturdy spatula'], store: PREP(4, 3, 'Microwave 45 seconds or reheat in a skillet.') }, ['1 lb ground-beef=80% lean ground beef', '1 tsp salt', '2 tbsp butter'], [
    'Divide into 6 balls.',
    ['Heat a cast-iron skillet over high heat. Smash each ball thin and salt it.', 'high 2m #First side', 'Deep brown crust.'],
    ['Flip and cook.', 'high 1m #Second side'],
    'Top each patty with a pat of butter.',
  ]),
  C('Crispy salt-only chicken thighs', { cats: ['carnivore', 'keto'], s: 4, m: 45, b: 'Bone-in thighs with shatter-crisp skin. Just chicken and salt.', eq: ['Sheet pan with rack'], store: PREP(4, 2, 'Reheat in the air fryer at 400°F for 5 minutes to re-crisp.') }, ['3 lb chicken-thigh-bone', '1½ tsp salt'], [
    ['Preheat the oven to 425°F. Pat the thighs very dry and salt all over.', 'o425'],
    'Arrange skin side up on a rack over a sheet pan.',
    ['Roast.', 'o425 40m #Roast', 'Skin is crisp and the meat reads 175°F.'],
  ]),
  C('Carnivore chicken wings', { cats: ['carnivore', 'keto', 'snacks', 'air-fryer'], s: 2, m: 30, b: 'Crispy wings with salt and butter.', eq: ['Air fryer'] }, ['2 lb chicken-wings', '1 tsp salt', '2 tbsp butter, melted'], [
    'Pat the wings very dry and salt them.',
    ['Air fry at 400°F, shaking every 8 minutes.', '25m #Wings', 'Golden and 175°F.'],
    'Toss with the melted butter.',
  ]),
  C('Pan-seared salmon in butter', { cats: ['carnivore', 'keto'], s: 2, m: 15, b: 'Crispy-skin salmon basted in butter.', eq: ['Skillet'] }, ['2 salmon', '½ tsp salt', '2 tbsp butter'], [
    'Pat dry and salt.',
    ['Cook skin side down in 1 tablespoon butter over medium-high heat without moving.', 'medhigh 6m #Skin side', 'Skin is crisp and the fish is opaque most of the way up.'],
    ['Flip, add the rest of the butter, and baste.', 'med 2m', 'Flakes easily.'],
  ]),
  C('Crispy pork belly bites', { cats: ['carnivore', 'keto', 'snacks', 'air-fryer'], s: 4, m: 40, b: 'Crunchy outside, melting inside. Salt is all it needs.', eq: ['Air fryer'] }, ['1½ lb pork-belly, cut into 1-inch cubes', '1 tsp salt'], [
    'Pat the cubes dry and salt them.',
    ['Air fry at 400°F, shaking every 5 minutes.', '22m #Pork belly', 'Deep golden and crisp.'],
  ]),
  C('Slow-roasted carnivore pork ribs', { cats: ['carnivore', 'keto'], s: 3, m: 170, b: 'Tender baby back ribs with salt only, finished crisp.', eq: ['Sheet pan', 'Foil'] }, ['1 baby-back-ribs', '2 tsp salt'], [
    ['Preheat the oven to 300°F. Pull the thin membrane off the back of the ribs with a paper towel for grip.', 'o300'],
    'Salt all over and wrap tightly in foil on a sheet pan.',
    ['Bake.', 'o300 150m #Ribs', 'Bones wiggle loose.'],
    ['Unwrap and broil meat side up.', '4m #Broil', 'Sizzling and browned.'],
  ]),
  C('Braised short ribs in bone broth', { cats: ['carnivore', 'keto', 'comfort'], s: 4, m: 200, b: 'Fall-apart beef short ribs in rich broth.', eq: ['Dutch oven with lid'], store: PREP(4, 3, 'Warm gently in the broth on the stove.') }, ['3 lb short-ribs', '2 tsp salt', '1 tbsp tallow=beef tallow or butter', '3 cup bone-broth'], [
    ['Preheat the oven to 325°F. Salt the ribs.', 'o325'],
    ['Brown them in the tallow in a Dutch oven over medium-high heat, all sides.', 'medhigh 10m #Brown'],
    ['Add the broth, cover, and braise in the oven.', 'o325 180m #Braise', 'Fork-tender.'],
  ]),
  C('Beef liver with butter (beginner-friendly)', { cats: ['carnivore', 'keto', 'quick'], s: 2, m: 15, b: 'Thin, quickly seared liver. Mild when not overcooked.', eq: ['Skillet'] }, ['½ lb beef-liver', '½ tsp salt', '2 tbsp butter'], [
    'Pat the liver dry and salt it.',
    ['Sear in the butter over medium-high heat, 90 seconds per side.', 'medhigh 3m #Liver', 'Browned outside, slightly pink inside.', 'Overcooked liver tastes bitter and gets grainy. Pink is good.'],
  ]),
  C('Sipping bone broth', { cats: ['carnivore', 'keto', 'soups'], s: 6, m: 720, b: 'Homemade gelatin-rich beef broth from roasted bones, slow-cooked.', eq: ['Slow cooker', 'Fine strainer'], store: PREP(5, 6, 'Heat a mug in the microwave. It sets like jelly when cold; that’s the good stuff.') }, ['3 lb soup-bones', '1 tbsp cider-vinegar', '1 tsp salt', '12 cup water'], [
    ['Roast the bones on a sheet pan at 425°F.', 'o425 30m #Roast bones'],
    'Put them in a slow cooker with the vinegar, salt and water to cover.',
    ['Cook on low.', '720m #Broth'],
    'Strain and chill. Lift off the fat cap (save it for cooking).',
  ]),
  C('Carnivore chaffles', { cats: ['carnivore', 'keto', 'breakfast'], s: 1, m: 10, b: 'Egg-and-cheese waffles. Use as bread for burgers or breakfast.', eq: ['Mini waffle maker'] }, ['2 eggs', '1 cup mozzarella'], [
    'Heat the mini waffle maker.',
    'Mix the eggs and cheese.',
    ['Pour in a quarter of the mix and close.', '4m #Chaffle', 'Crisp and golden.'],
  ]),
  C('Pork rind crusted chicken tenders', { cats: ['carnivore', 'keto', 'air-fryer'], s: 3, m: 25, b: 'Crunchy, breadcrumb-free tenders.', eq: ['Air fryer'] }, ['1½ lb chicken-tenders', '2 eggs', '2 cup pork-rinds, crushed', '½ tsp salt'], [
    'Crush the pork rinds into crumbs in a zip-top bag. Beat the eggs.',
    'Salt the tenders, dip in egg, then press into the crumbs.',
    ['Air fry at 390°F, flipping halfway.', '12m #Tenders', '165°F inside.'],
  ]),
  C('Carnivore meatballs', { cats: ['carnivore', 'keto'], s: 4, m: 30, b: 'Beef, pork, egg and Parmesan. Great cold too.', eq: ['Sheet pan'], store: PREP(4, 3, 'Microwave 1 minute or eat cold.') }, ['1 lb ground-beef', '½ lb ground-pork', '1 egg', '½ cup parmesan', '1 tsp salt'], [
    ['Preheat the oven to 400°F.', 'o400'],
    'Mix gently and roll into 1½-inch balls onto a lined pan.',
    ['Bake.', 'o400 18m #Meatballs', '160°F inside.'],
  ]),
  C('Butter-poached shrimp', { cats: ['carnivore', 'keto', 'quick'], s: 2, m: 10, b: 'Tender, sweet shrimp gently cooked in butter.', eq: ['Skillet'] }, ['1 lb shrimp', '4 tbsp butter', '½ tsp salt'], [
    ['Melt the butter over medium-low heat. Add the shrimp and salt.', 'medlow 4m #Shrimp', 'Pink and just opaque.'],
  ]),
  C('Seared scallops in brown butter', { cats: ['carnivore', 'keto', 'quick'], s: 2, m: 12, b: 'Restaurant-quality scallops in 10 minutes.', eq: ['Stainless or cast-iron skillet'] }, ['1 lb scallops', '½ tsp salt', '1 tbsp tallow=tallow or ghee', '2 tbsp butter'], [
    'Pull off the small side muscle, then pat the scallops very dry and salt them.',
    ['Sear in the hot fat over high heat without moving.', 'high 2m #First side', 'Deep golden crust.'],
    ['Flip, add the butter, and baste as it browns.', 'med 1.5m', 'Opaque on the sides, slightly soft in the middle.'],
  ]),
  C('Carnivore lamb chops', { cats: ['carnivore', 'keto'], s: 2, m: 15, b: 'Salted lamb chops seared in their own fat.', eq: ['Cast-iron skillet'] }, ['1¼ lb lamb-chops', '1 tsp salt', '1 tbsp ghee'], [
    'Pat dry and salt.',
    ['Sear in the ghee over medium-high heat, 3 to 4 minutes per side, then hold the fatty edge to the pan for 1 minute.', 'medhigh 8m #Lamb', '140°F.'],
    ['Rest.', '3m #Rest'],
  ]),
  C('Carnivore steak and bacon platter', { cats: ['carnivore', 'keto', 'steak'], s: 2, m: 25, b: 'Ribeye cooked in bacon fat, served with the bacon.', eq: ['Cast-iron skillet'] }, ['1¼ lb ribeye', '6 slice bacon', '1 tsp salt'], [
    ['Cook the bacon over medium heat until crisp. Remove; keep the fat.', 'med 8m'],
    'Salt the steak.',
    ['Sear it in the hot bacon fat over high heat, 4 minutes per side.', 'high 8m #Steak', '135°F.'],
    ['Rest, slice, and serve with the bacon.', '5m #Rest'],
  ]),
  C('Chicken liver pâté', { c: 'French', cats: ['carnivore', 'keto', 'snacks'], s: 6, m: 25, b: 'Silky, rich spread. Eat with pork rinds or cheese crisps.', eq: ['Skillet', 'Blender or food processor'], store: PREP(5, 2, 'Serve cold.') }, ['1 lb chicken-liver', '½ cup butter', '½ tsp salt', '2 tbsp heavy-cream'], [
    'Trim any green spots or stringy bits from the livers.',
    ['Cook in 2 tablespoons butter over medium heat until browned outside and just pink inside.', 'med 6m'],
    'Blend with the rest of the butter (soft), salt and cream until silky.',
    ['Pack into a jar, press plastic wrap onto the surface, and chill.', '120m #Chill'],
  ]),
  C('Parmesan cheese crisps', { cats: ['carnivore', 'keto', 'snacks'], s: 2, m: 12, b: 'One-ingredient crunchy snack.', eq: ['Sheet pan', 'Parchment paper'] }, ['1 cup parmesan=freshly grated Parmesan'], [
    ['Preheat the oven to 400°F. Drop tablespoon mounds onto parchment, 2 inches apart, and flatten.', 'o400'],
    ['Bake.', 'o400 6m #Crisps', 'Golden and lacy.'],
    'Cool 5 minutes to crisp.',
  ]),
  C('Smoked brisket-style oven brisket', { cats: ['carnivore', 'keto', 'slow-cooker'], s: 8, m: 330, b: 'Low-and-slow oven brisket with a salt and pepper crust.', eq: ['Roasting pan', 'Foil', 'Instant-read thermometer'], store: PREP(5, 3, 'Reheat slices covered with a splash of broth at 300°F for 15 minutes.') }, ['4 lb brisket', '1 tbsp salt', '1 tbsp pepper=coarse black pepper (skip for strict carnivore)'], [
    ['Preheat the oven to 275°F. Rub the brisket all over with salt and pepper.', 'o275'],
    ['Roast fat side up, uncovered.', 'o275 180m #Uncovered'],
    ['Wrap tightly in foil and keep roasting.', 'o275 120m #Wrapped', 'A thermometer slides in like butter at about 200°F.'],
    ['Rest wrapped, then slice against the grain.', '30m #Rest'],
  ]),

  // ---------- keto ----------
  C('Keto egg roll in a bowl', { c: 'Asian', cats: ['keto', 'one-pan', 'quick'], s: 4, m: 20, b: 'All the egg roll flavor without the wrapper.', eq: ['Large skillet'] }, ['1 lb ground-pork', '1 package coleslaw-mix', '3 clove garlic', '1 tbsp ginger', '3 tbsp soy-sauce', '1 tsp sesame-oil', '2 scallions', '1 tbsp sriracha', '2 tbsp mayo'], [
    ['Brown the pork over medium-high heat.', 'medhigh 7m'],
    'Add the garlic and ginger for 1 minute.',
    ['Add the slaw and soy sauce and cook until wilted.', 'medhigh 4m'],
    'Stir in the sesame oil and scallions. Drizzle with sriracha mixed into the mayo.',
  ]),
  C('Fathead pepperoni pizza', { c: 'Italian-American', cats: ['keto'], s: 3, m: 35, b: 'A chewy low-carb crust made from mozzarella and almond flour.', eq: ['Microwave-safe bowl', 'Parchment paper', 'Sheet pan'] }, ['1¾ cup mozzarella', '2 tbsp cream-cheese', '¾ cup almond-flour', '1 egg', '¼ cup pizza-sauce', '1 cup mozzarella=more mozzarella, for topping', '20 slice pepperoni'], [
    ['Preheat the oven to 425°F.', 'o425'],
    'Microwave the mozzarella and cream cheese 1 minute, stir, then 30 seconds more until melted.',
    'Stir in the almond flour and egg and knead into a dough (wet hands help).',
    'Press it into a 10-inch circle on parchment and poke all over with a fork.',
    ['Bake the crust.', 'o425 10m #Crust', 'Golden.'],
    ['Top with sauce, cheese and pepperoni and bake again.', 'o425 7m #Pizza', 'Bubbling.'],
  ]),
  C('Keto chili (no beans)', { c: 'Tex-Mex', cats: ['keto', 'soups'], s: 6, m: 50, b: 'Meaty, thick chili without beans.', eq: ['Large pot'] }, ['2 lb ground-beef', '½ onion, diced', '1 bell-pepper, diced', '3 clove garlic', '3 tbsp chili-powder', '2 tsp cumin', '1 tsp salt', '1 can diced-tomatoes', '1 cup beef-broth', '1 cup cheddar', '½ cup sour-cream'], [
    ['Brown the beef in a large pot.', 'medhigh 8m'],
    ['Add the onion, pepper and garlic and cook until soft.', 'med 5m'],
    'Stir in the spices for 1 minute.',
    ['Add the tomatoes, broth and salt and simmer.', 'low 30m #Chili'],
    'Top with cheese and sour cream.',
  ]),
  C('Cauliflower mac and cheese', { cats: ['keto', 'comfort'], s: 4, m: 35, b: 'Creamy, cheesy and low carb.', eq: ['Pot', 'Baking dish'] }, ['1 head cauliflower, florets', '4 oz cream-cheese', '½ cup heavy-cream', '1½ cup cheddar', '½ tsp mustard-powder', '½ tsp salt', '¼ cup parmesan'], [
    ['Preheat the oven to 375°F. Boil the cauliflower until just tender, then drain very well.', 'high 6m #Cauliflower'],
    'Melt the cream cheese and cream in the pot, stir in the cheddar, mustard and salt, then the cauliflower.',
    ['Pour into a dish, top with Parmesan, and bake.', 'o375 15m #Bake', 'Bubbly and golden.'],
  ]),
  C('Zucchini lasagna', { c: 'Italian', cats: ['keto', 'comfort'], s: 6, m: 75, b: 'Thin zucchini planks stand in for noodles.', eq: ['9x13 dish', 'Skillet'] }, ['4 zucchini, sliced lengthwise ¼ inch', '1 tsp salt', '1 lb ground-beef', '1½ cup marinara=no-sugar-added marinara', '1 cup ricotta', '1 egg', '2 cup mozzarella', '½ cup parmesan'], [
    ['Salt the zucchini planks and let them drain 20 minutes, then pat very dry.', '20m #Drain', '', 'This keeps the lasagna from turning watery.'],
    ['Preheat the oven to 375°F. Brown the beef and stir in the marinara.', 'medhigh 8m'],
    'Mix the ricotta and egg. Layer zucchini, ricotta, meat sauce and mozzarella three times, ending with mozzarella and Parmesan.',
    ['Bake.', 'o375 40m #Bake', 'Bubbling and browned.'],
    ['Rest before cutting.', '10m #Rest'],
  ]),
  C('Bacon cheeseburger casserole', { cats: ['keto', 'comfort'], s: 6, m: 40, b: 'Cheeseburger flavor in a no-bun bake.', eq: ['Skillet', '9x13 dish'], store: PREP(4, 2, 'Microwave covered 2 minutes.') }, ['2 lb ground-beef', '6 slice bacon, cooked and chopped', '½ onion, diced', '4 eggs', '½ cup heavy-cream', '2 tbsp ketchup=sugar-free ketchup', '1 tbsp mustard', '2 cup cheddar', '1 tsp salt', '¼ cup pickles, chopped'], [
    ['Preheat the oven to 350°F. Brown the beef and onion and drain.', 'medhigh 10m'],
    'Spread in the dish with the bacon. Whisk the eggs, cream, ketchup, mustard and salt and pour over. Top with cheese.',
    ['Bake.', 'o350 25m #Bake', 'Set and golden.'],
    'Top with pickles.',
  ]),
  C('Chicken bacon ranch casserole', { cats: ['keto'], s: 6, m: 35, b: 'Creamy ranch chicken with broccoli and bacon.', eq: ['9x13 dish'], store: PREP(4, 2, 'Microwave covered 2 minutes.') }, ['3 cup rotisserie-chicken', '1 head broccoli, small florets', '6 slice bacon, cooked and crumbled', '4 oz cream-cheese', '½ cup ranch-dressing', '1½ cup cheddar'], [
    ['Preheat the oven to 375°F. Steam the broccoli in the microwave with a splash of water.', '4m'],
    'Mix the chicken, broccoli, bacon, softened cream cheese and ranch. Spread in the dish and top with cheese.',
    ['Bake.', 'o375 20m #Bake', 'Bubbly.'],
  ]),
  C('Stuffed peppers (keto)', { cats: ['keto'], s: 4, m: 50, b: 'Bell peppers stuffed with beef, cauliflower rice and cheese.', eq: ['Baking dish', 'Skillet'] }, ['4 bell-pepper', '1 lb ground-beef', '1 cup riced-cauliflower', '1 cup marinara', '1 tsp italian-seasoning', '½ tsp salt', '1 cup mozzarella'], [
    ['Preheat the oven to 375°F. Cut the tops off the peppers and remove the seeds.', 'o375'],
    ['Brown the beef, add the cauliflower rice, half the marinara, seasoning and salt.', 'medhigh 10m'],
    'Stuff the peppers, top with the rest of the sauce and cheese.',
    ['Bake covered 20 minutes, then uncovered.', 'o375 30m #Bake', 'Peppers are tender.'],
  ]),
  C('Lettuce wrap chicken (PF-style)', { c: 'Chinese', cats: ['keto', 'quick'], s: 3, m: 20, b: 'Savory ground chicken in crisp lettuce cups.', eq: ['Skillet'] }, ['1 lb ground-chicken', '1 can water-chestnuts, diced', '2 clove garlic', '1 tsp ginger', '2 tbsp soy-sauce', '1 tbsp hoisin', '1 tsp sesame-oil', '2 scallions', '1 head butter-lettuce'], [
    ['Brown the chicken over medium-high heat.', 'medhigh 6m', 'No pink.'],
    'Add the garlic, ginger and water chestnuts for 2 minutes, then the soy, hoisin and sesame oil.',
    'Spoon into lettuce cups and top with scallions.',
  ]),
  C('Keto Tuscan butter salmon', { c: 'Italian', cats: ['keto'], s: 2, m: 20, b: 'Salmon in a sun-dried tomato garlic cream.', eq: ['Skillet'] }, ['2 salmon', '½ tsp salt', '2 tbsp butter', '3 clove garlic', '¼ cup sun-dried-tomatoes', '½ cup heavy-cream', '2 cup spinach', '¼ cup parmesan'], [
    ['Salt the salmon and sear in 1 tablespoon butter, 4 minutes per side. Set aside.', 'medhigh 8m', 'Flakes easily.'],
    ['Melt the rest of the butter, add the garlic and tomatoes, then the cream. Simmer 3 minutes.', 'med 4m'],
    'Stir in the spinach and Parmesan and return the salmon.',
  ]),
  C('Keto cream cheese pancakes', { cats: ['keto', 'breakfast'], s: 1, m: 10, b: 'Four-ingredient thin, crepe-like pancakes.', eq: ['Blender', 'Nonstick skillet'] }, ['2 oz cream-cheese', '2 eggs', '1 tsp sweetener', '½ tsp cinnamon', '1 tsp butter'], [
    'Blend everything except the butter until smooth. Rest 2 minutes.',
    ['Cook small pancakes in butter over medium-low heat, flipping carefully.', 'medlow 3m #Pancakes', 'Golden on both sides.'],
  ]),
  C('Keto chocolate mug cake', { cats: ['keto', 'desserts', 'quick'], s: 1, m: 5, b: 'A warm chocolate cake in 90 seconds.', eq: ['Large mug', 'Microwave'], sweet: true }, ['3 tbsp almond-flour', '1 tbsp cocoa-powder', '1 tbsp sweetener', '½ tsp baking-powder', '1 egg', '1 tbsp butter, melted', '1 tbsp heavy-cream'], [
    'Mix everything in a mug with a fork until smooth.',
    ['Microwave.', '1.5m #Microwave', 'Risen and springy on top.'],
  ]),
  C('Avocado egg salad', { cats: ['keto', 'quick'], s: 2, m: 15, b: 'Creamy egg salad with avocado instead of most of the mayo.', eq: ['Small pot', 'Bowl'] }, ['6 eggs', '1 avocado', '1 tbsp mayo', '1 tsp dijon', '½ lemon', '½ tsp salt', '1 tbsp dill', '1 head butter-lettuce'], [
    ['Boil the eggs 10 minutes, cool in ice water, and peel.', 'high 10m #Eggs'],
    'Mash the avocado with mayo, Dijon, lemon and salt. Chop and fold in the eggs and dill.',
    'Serve in lettuce cups.',
  ]),
  C('Bacon-wrapped asparagus', { cats: ['keto', 'snacks'], s: 4, m: 25, b: 'Easy, crowd-pleasing side.', eq: ['Sheet pan'] }, ['1 bunch asparagus', '8 slice bacon', '¼ tsp pepper'], [
    ['Preheat the oven to 400°F.', 'o400'],
    'Wrap bundles of 3 spears in a slice of bacon, sprinkle with pepper.',
    ['Bake.', 'o400 18m #Bake', 'Bacon is crisp.'],
  ]),
  C('Philly cheesesteak bowl (keto)', { cats: ['keto', 'steak', 'quick'], s: 2, m: 20, b: 'Cheesesteak without the roll.', eq: ['Skillet'] }, ['¾ lb shaved-steak', '1 bell-pepper', '½ onion', '4 oz mushrooms', '4 slice provolone', '½ tsp salt', '1 tbsp butter'], [
    ['Cook the sliced vegetables in the butter until soft and browned.', 'medhigh 7m'],
    ['Add the steak and salt and cook, chopping.', 'high 3m'],
    'Lay the provolone on top, cover 1 minute to melt.',
  ]),

  // ---------- sandwiches, wraps and bowls ----------
  C('Grilled cheese and tomato', { cats: ['sandwiches', 'quick', 'comfort'], s: 1, m: 10, b: 'Golden, melty and done in 10 minutes.', eq: ['Skillet'] }, ['2 slice bread', '2 slice cheddar', '1 slice american', '1 tbsp butter, softened', '2 slice tomato=tomato slices'], [
    'Butter the outside of each slice. Fill with cheese and tomato.',
    ['Cook over medium-low heat, pressing gently, flipping once.', 'medlow 6m #Grilled cheese', 'Deep golden and fully melted.', 'Low heat melts the middle before the outside burns.'],
  ]),
  C('Turkey club sandwich', { cats: ['sandwiches', 'quick'], s: 1, m: 10, b: 'Triple-decker club with bacon, turkey, lettuce and tomato.', eq: ['Toaster'] }, ['3 slice bread', '4 slice turkey-deli', '3 slice bacon, cooked', '2 romaine', '2 slice tomato=tomato slices', '1 tbsp mayo'], [
    'Toast the bread and spread with mayo.',
    'Layer bread, turkey, lettuce, bread, bacon, tomato, bread. Pin with toothpicks and cut into 4 triangles.',
  ]),
  C('Chicken shawarma wraps', { c: 'Middle Eastern', cats: ['sandwiches'], s: 4, m: 40, b: 'Spiced chicken, garlic sauce and pickles rolled in warm pita.', eq: ['Skillet or grill pan'] }, ['1½ lb chicken-thigh', '2 tbsp olive-oil', '1 lemon', '2 tsp cumin', '2 tsp paprika', '1 tsp turmeric', '½ tsp cinnamon', '1 tsp salt', '½ cup greek-yogurt', '1 clove garlic', '4 pita', '1 tomato', '½ cucumber', '¼ cup pickles'], [
    ['Marinate the chicken in the oil, half the lemon juice, spices and salt.', '20m #Marinate'],
    ['Cook in a skillet over medium-high heat, flipping once.', 'medhigh 12m #Chicken', '175°F.'],
    'Mix the yogurt, garlic and remaining lemon.',
    'Slice the chicken and wrap in warm pita with sauce, tomato, cucumber and pickles.',
  ]),
  C('Chicken gyro with tzatziki', { c: 'Greek', cats: ['sandwiches'], s: 4, m: 35, b: 'Lemony oregano chicken in pita with tzatziki.', eq: ['Skillet'] }, ['1½ lb chicken-breast, sliced', '2 tbsp olive-oil', '1 lemon', '2 tsp oregano', '3 clove garlic', '1 tsp salt', '4 pita', '½ cup tzatziki', '1 tomato', '¼ red-onion'], [
    ['Toss the chicken with the oil, lemon, oregano, garlic and salt.', '15m #Marinate'],
    ['Cook over medium-high heat until done.', 'medhigh 8m', '165°F.'],
    'Fill warm pitas with chicken, tzatziki, tomato and onion.',
  ]),
  C('Vietnamese banh mi with lemongrass pork', { c: 'Vietnamese', cats: ['sandwiches'], s: 4, m: 40, b: 'Crusty baguette, savory pork, quick-pickled carrots, cilantro and jalapeño.', eq: ['Skillet', 'Bowl'] }, ['1 lb pork-tenderloin, sliced thin', '1 lemongrass, minced', '2 tbsp fish-sauce', '1 tbsp brown-sugar', '2 clove garlic', '2 carrot, cut into matchsticks', '½ cup rice-vinegar', '1 tbsp sugar', '1 baguette, cut into 4', '¼ cup mayo', '1 tsp sriracha', '½ cucumber', '1 jalapeno', '½ cup cilantro'], [
    'Toss the pork with the lemongrass, fish sauce, brown sugar and garlic.',
    'Quick pickle: mix the carrots with the vinegar, sugar and a pinch of salt. Let sit 15 minutes.',
    ['Sear the pork in a hot skillet in batches.', 'high 5m', 'Caramelized and cooked through.'],
    'Split the bread, spread with sriracha mayo, and fill with pork, drained pickles, cucumber, jalapeño and cilantro.',
  ]),
  C('Cuban sandwich', { c: 'Cuban', cats: ['sandwiches'], s: 2, m: 20, b: 'Pressed ham, roast pork, Swiss, pickles and mustard.', eq: ['Skillet', 'Heavy pan for pressing'] }, ['2 hoagie', '6 slice ham', '1 cup pork-shoulder=leftover roast or pulled pork', '4 slice swiss', '8 slice pickles', '2 tbsp mustard', '1 tbsp butter'], [
    'Spread mustard inside the rolls and layer the pork, ham, cheese and pickles.',
    ['Butter the outsides. Cook over medium heat with a heavy pan pressing on top, flipping once.', 'med 8m #Press', 'Flat, crisp and the cheese is melted.'],
  ]),
  C('Buffalo chicken wraps', { cats: ['sandwiches', 'quick'], s: 2, m: 15, b: 'Spicy chicken, ranch and crunchy lettuce.', eq: ['Bowl'] }, ['2 cup rotisserie-chicken', '3 tbsp hot-sauce', '1 tbsp butter, melted', '2 large-tortilla', '2 cup romaine', '¼ cup ranch-dressing', '¼ cup blue-cheese', '1 celery, diced'], [
    'Toss the chicken with the hot sauce and butter.',
    'Fill tortillas with lettuce, chicken, celery, blue cheese and ranch. Roll tightly.',
  ]),
  C('Tuna melt', { cats: ['sandwiches', 'quick', 'comfort'], s: 2, m: 15, b: 'Classic diner tuna salad on toasted bread with melted cheese.', eq: ['Skillet'] }, ['2 can canned-tuna', '3 tbsp mayo', '1 celery, diced', '1 tsp dijon', '4 slice bread', '4 slice cheddar', '1 tbsp butter'], [
    'Mix the tuna, mayo, celery and Dijon.',
    ['Build sandwiches with cheese on both sides of the tuna. Butter the outsides and cook over medium-low heat.', 'medlow 6m #Tuna melt', 'Golden and melty.'],
  ]),
  C('Salmon poke bowl', { c: 'Hawaiian', cats: ['salads'], s: 2, m: 30, b: 'Sushi-grade salmon, rice, avocado and crunchy toppings.', eq: ['Small pot', 'Bowl'] }, ['¾ lb sushi-salmon, cubed', '2 tbsp soy-sauce', '1 tsp sesame-oil', '1 tsp rice-vinegar', '1 scallions', '¾ cup sushi-rice', '1 cup water', '1 avocado', '½ cucumber', '½ cup edamame', '1 tbsp sriracha', '2 tbsp mayo', '1 tsp sesame-seeds', '1 nori, cut into strips'], [
    ['Rinse and cook the rice: boil with the water, cover on low 15 minutes, rest 10.', 'low 15m #Rice'],
    'Toss the salmon with the soy sauce, sesame oil, vinegar and scallion. Chill until serving.',
    'Mix sriracha and mayo.',
    'Build bowls: rice, salmon, avocado, cucumber, edamame. Drizzle spicy mayo and top with sesame and nori.',
  ]),
  C('Ahi tuna poke bowl', { c: 'Hawaiian', cats: ['salads'], s: 2, m: 30, b: 'Classic shoyu ahi poke over rice.', eq: ['Small pot'] }, ['¾ lb sushi-tuna, cubed', '2 tbsp soy-sauce', '1 tsp sesame-oil', '¼ sweet-onion, thinly sliced', '1 scallions', '¾ cup sushi-rice', '1 cup water', '1 avocado', '1 cup mango', '1 tsp sesame-seeds'], [
    ['Cook the rice: boil, cover on low 15 minutes, rest 10.', 'low 15m #Rice'],
    'Toss the tuna with the soy sauce, sesame oil, onion and scallion.',
    'Serve over rice with avocado and mango; sprinkle with sesame.',
  ]),
  C('Korean bibimbap', { c: 'Korean', cats: ['salads'], s: 2, m: 40, b: 'Rice bowl with seasoned beef, vegetables, a fried egg and gochujang sauce.', eq: ['Skillet', 'Small pot'] }, ['½ lb ground-beef', '2 tbsp soy-sauce', '1 tsp brown-sugar', '1 tsp sesame-oil', '¾ cup jasmine-rice', '1¼ cup water', '2 cup spinach', '1 carrot, matchsticks', '1 zucchini, matchsticks', '1 cup bean-sprouts', '2 eggs', '2 tbsp gochujang', '1 tbsp honey', '1 tsp rice-vinegar', '1 tbsp vegetable-oil', '1 tsp sesame-seeds'], [
    ['Cook the rice.', 'low 15m #Rice'],
    'Mix the gochujang, honey, vinegar and 1 teaspoon water into a sauce.',
    ['Quickly cook each vegetable separately in a little oil with a pinch of salt, 1 to 2 minutes each.', 'medhigh 6m #Vegetables'],
    ['Brown the beef with the soy sauce, sugar and sesame oil.', 'medhigh 5m'],
    ['Fry the eggs.', 'medlow 3m'],
    'Arrange rice, vegetables and beef in bowls, top with an egg, sauce and sesame. Mix everything before eating.',
  ]),
  C('Mediterranean chicken quinoa bowls', { c: 'Mediterranean', cats: ['salads'], s: 4, m: 35, b: 'Meal-prep bowls with hummus, feta and lemon chicken.', eq: ['Skillet', 'Small pot'], store: PREP(4, 0, 'Eat cold, or microwave the chicken and quinoa 1 minute before adding the cold toppings.') }, ['1½ lb chicken-breast', '2 tbsp olive-oil', '1 lemon', '1 tsp oregano', '1 tsp salt', '1 cup quinoa', '2 cup water', '1 cucumber', '1 cup cherry-tomatoes', '½ cup feta', '½ cup hummus', '¼ cup olives'], [
    ['Cook the quinoa with the water: boil, cover on low 15 minutes.', 'low 15m #Quinoa'],
    'Season the chicken with oil, lemon, oregano and salt.',
    ['Cook over medium-high heat, flipping once.', 'medhigh 12m #Chicken', '165°F.'],
    'Slice. Divide quinoa, chicken, vegetables, feta, olives and a scoop of hummus into 4 containers.',
  ]),
  C('Chipotle-style chicken burrito bowl meal prep', { c: 'Mexican', cats: ['salads', 'mexican'], s: 5, m: 45, b: 'Five lunches: chipotle chicken, cilantro-lime rice, beans and corn salsa.', eq: ['Skillet', 'Pot'], store: PREP(4, 2, 'Keep salsa and sour cream separate. Microwave the rest 2 minutes.') }, ['2 lb chicken-thigh', '2 chipotle-adobo', '1 tbsp olive-oil', '1 tsp cumin', '1 tsp salt', '1½ cup rice', '2½ cup water', '1 lime', '¼ cup cilantro', '2 can black-beans', '1½ cup corn', '1 cup salsa', '5 tbsp sour-cream'], [
    ['Cook the rice with the water and a pinch of salt: boil, cover on low 15 minutes, rest 10. Stir in lime juice and cilantro.', 'low 15m #Rice'],
    'Blend or mince the chipotles with the oil, cumin and salt and rub on the chicken.',
    ['Cook in a skillet over medium-high heat, flipping once.', 'medhigh 12m #Chicken', '175°F.'],
    'Warm the beans and corn. Chop the chicken.',
    'Divide everything among 5 containers; put salsa and sour cream in small cups.',
  ]),
  C('Teriyaki chicken meal prep bowls', { c: 'Japanese', cats: ['salads'], s: 4, m: 35, b: 'Sticky teriyaki chicken, broccoli and rice for 4 lunches.', eq: ['Skillet', 'Pot'], store: PREP(4, 2, 'Microwave 2 minutes.') }, ['2 lb chicken-thigh, bite-size', '½ cup soy-sauce', '3 tbsp brown-sugar', '2 tbsp mirin', '2 clove garlic', '1 tsp ginger', '1 tbsp cornstarch', '2 head broccoli', '1½ cup rice', '2½ cup water', '1 tbsp vegetable-oil', '1 tsp sesame-seeds'], [
    ['Cook the rice: boil, cover on low 15 minutes, rest 10.', 'low 15m #Rice'],
    'Whisk the soy sauce, sugar, mirin, garlic, ginger, cornstarch and ¼ cup water.',
    ['Cook the chicken in the oil over high heat until browned and done.', 'high 8m', 'No pink.'],
    ['Pour in the sauce and simmer until sticky.', 'med 2m'],
    ['Steam the broccoli in the microwave with a splash of water.', '4m'],
    'Portion into 4 containers and sprinkle with sesame.',
  ]),

  // ---------- snacks and sides ----------
  C('Classic guacamole', { c: 'Mexican', cats: ['snacks'], s: 4, m: 10, b: 'Chunky, limey guacamole.', eq: ['Bowl', 'Fork'] }, ['3 avocado', '1 lime', '¼ red-onion, finely diced', '1 jalapeno, minced', '¼ cup cilantro', '1 roma-tomato, diced', '¾ tsp salt', '4 oz tortilla-chips'], [
    'Halve the avocados, remove the pits, and scoop into a bowl. Mash with lime and salt, leaving chunks.',
    'Stir in the onion, jalapeño, cilantro and tomato. Taste for salt and lime.',
  ]),
  C('Smooth homemade hummus', { c: 'Middle Eastern', cats: ['snacks'], s: 6, m: 10, b: 'Creamier than store-bought.', eq: ['Food processor or blender'] }, ['1 can chickpeas', '¼ cup tahini', '1 lemon', '1 clove garlic', '½ tsp salt', '3 tbsp water=ice water', '2 tbsp olive-oil', '½ tsp paprika'], [
    'Blend the tahini and lemon juice for 1 minute until fluffy.',
    'Add the drained chickpeas, garlic and salt and blend, drizzling in the ice water, until silky, about 3 minutes.',
    'Top with olive oil and paprika.',
  ]),
  C('Classic deviled eggs', { cats: ['snacks', 'keto'], s: 6, m: 25, b: 'Party favorite and a great keto snack.', eq: ['Pot', 'Bowl'] }, ['6 eggs', '3 tbsp mayo', '1 tsp dijon', '1 tsp cider-vinegar', '1 pinch salt', '1 pinch paprika'], [
    ['Boil the eggs 11 minutes, then cool in ice water and peel.', 'high 11m #Eggs'],
    'Halve them, pop the yolks into a bowl, and mash with mayo, mustard, vinegar and salt.',
    'Spoon back into the whites and sprinkle with paprika.',
  ]),
  C('Buffalo cauliflower bites', { cats: ['snacks', 'vegetarian', 'air-fryer'], s: 3, m: 25, b: 'Crispy, saucy cauliflower with ranch.', eq: ['Air fryer'] }, ['1 head cauliflower', '1 tbsp olive-oil', '½ tsp garlic-powder', '⅓ cup hot-sauce', '1 tbsp butter, melted', '¼ cup ranch-dressing'], [
    'Cut the cauliflower into bite-size florets and toss with oil and garlic powder.',
    ['Air fry at 400°F, shaking halfway.', '15m #Cauliflower', 'Browned and tender.'],
    'Toss with hot sauce and butter, then air fry 2 minutes more. Serve with ranch.',
  ]),
  C('Mexican street corn (elote)', { c: 'Mexican', cats: ['snacks'], s: 4, m: 20, b: 'Charred corn with creamy, cheesy, limey topping.', eq: ['Grill pan or grill'] }, ['4 corn-cob', '3 tbsp mayo', '½ cup cotija', '1 tsp chili-powder', '1 lime'], [
    ['Grill the corn over high heat, turning.', 'high 10m #Corn', 'Charred in spots.'],
    'Brush with mayo, roll in cotija, sprinkle chili powder and squeeze lime over.',
  ]),
  C('Garlic Parmesan roasted potatoes', { cats: ['snacks'], s: 4, m: 40, b: 'Crispy, cheesy side that goes with anything.', eq: ['Sheet pan'] }, ['2 lb baby-potatoes', '2 tbsp olive-oil', '1 tsp garlic-powder', '1 tsp salt', '⅓ cup parmesan', '1 tbsp parsley'], [
    ['Preheat the oven to 425°F. Halve the potatoes and toss with oil, garlic and salt.', 'o425'],
    ['Roast cut side down.', 'o425 25m #Potatoes'],
    ['Sprinkle with Parmesan and roast more.', 'o425 5m', 'Golden and crispy.'],
    'Top with parsley.',
  ]),
  C('Creamy coleslaw', { cats: ['snacks'], s: 6, m: 10, b: 'BBQ side dish that improves overnight.', eq: ['Bowl'] }, ['1 package coleslaw-mix', '½ cup mayo', '2 tbsp cider-vinegar', '1 tbsp sugar', '½ tsp celery-salt', '¼ tsp pepper'], [
    'Whisk everything except the slaw, then toss the slaw in. Chill 30 minutes.',
  ]),
  C('Southern potato salad', { c: 'Southern', cats: ['snacks'], s: 6, m: 40, b: 'Creamy, mustardy and studded with egg.', eq: ['Pot'] }, ['2 lb yukon-potatoes, cubed', '3 eggs', '½ cup mayo', '1 tbsp mustard', '¼ cup pickles, chopped', '2 celery', '1 tsp salt', '½ tsp paprika'], [
    ['Boil the potatoes in salted water until tender. Boil the eggs alongside for 10 minutes.', 'high 12m #Potatoes'],
    'Drain and cool the potatoes. Peel and chop the eggs.',
    'Mix the mayo, mustard, pickles, celery and salt, then fold in potatoes and eggs. Dust with paprika and chill.',
  ]),
  C('Cheesy garlic bread', { c: 'Italian-American', cats: ['snacks', 'comfort'], s: 4, m: 15, b: 'Crispy, buttery, gooey.', eq: ['Sheet pan'] }, ['1 baguette', '4 tbsp butter, softened', '3 clove garlic, minced', '1 cup mozzarella', '2 tbsp parsley'], [
    ['Preheat the oven to 425°F. Split the baguette lengthwise.', 'o425'],
    'Mash the butter with garlic and parsley and spread on the bread. Top with mozzarella.',
    ['Bake.', 'o425 10m #Bake', 'Bubbly and golden at the edges.'],
  ]),
  C('Shrimp cocktail', { cats: ['snacks', 'keto'], s: 4, m: 20, b: 'Chilled poached shrimp with zippy cocktail sauce.', eq: ['Pot', 'Bowl of ice water'] }, ['1 lb shrimp, tails on', '1 lemon', '½ cup ketchup', '1 tbsp worcestershire=prepared horseradish or Worcestershire', '1 tsp hot-sauce'], [
    ['Bring a pot of salted water with half the lemon to a boil. Turn off the heat, add the shrimp, and let them sit.', '3m #Shrimp', 'Pink and curled.'],
    'Move to ice water, then drain.',
    'Mix ketchup, horseradish or Worcestershire, hot sauce and the rest of the lemon juice.',
  ]),
  C('Shrimp ceviche', { c: 'Mexican', cats: ['snacks'], s: 4, m: 25, b: 'Bright, citrusy shrimp with tomato, cucumber and cilantro.', eq: ['Pot', 'Bowl'] }, ['1 lb shrimp', '4 lime', '1 cucumber, diced', '2 roma-tomato, diced', '¼ red-onion, diced', '1 jalapeno', '¼ cup cilantro', '1 avocado', '½ tsp salt', '4 oz tortilla-chips'], [
    ['Cook the shrimp in boiling water until pink, then chill in ice water and chop.', 'high 2m', '', 'Cooking first makes it safe; the lime adds the classic ceviche flavor.'],
    'Toss with the lime juice, vegetables, cilantro and salt. Chill 15 minutes.',
    'Fold in avocado and serve with chips.',
  ]),
  C('Pan-fried pork dumplings (potstickers)', { c: 'Chinese', cats: ['snacks'], s: 4, m: 50, b: 'Crispy bottoms, juicy filling. Freeze extras uncooked.', eq: ['Nonstick skillet with lid'], store: PREP(2, 3, 'Cook straight from frozen; add 2 minutes to the steaming.') }, ['½ lb ground-pork', '1 cup cabbage, finely chopped', '2 scallions', '1 tsp ginger', '1 tbsp soy-sauce', '1 tsp sesame-oil', '24 dumpling-wrappers', '2 tbsp vegetable-oil', '2 tbsp soy-sauce=more soy sauce, for dipping', '1 tbsp rice-vinegar'], [
    'Mix the pork, cabbage, scallions, ginger, soy sauce and sesame oil.',
    'Put 1 teaspoon filling in each wrapper, wet the edge, fold in half and pinch closed.',
    ['Heat the oil in a nonstick skillet over medium heat. Set the dumplings flat side down.', 'med 2m #Brown', 'Golden bottoms.'],
    ['Add ⅓ cup water, cover immediately, and steam.', 'med 6m #Steam', 'Water gone, wrappers translucent, filling 160°F.'],
    'Serve with soy sauce mixed with vinegar.',
  ]),
  C('Fresh shrimp spring rolls with peanut sauce', { c: 'Vietnamese', cats: ['snacks'], s: 4, m: 35, b: 'Light, no-cook rice paper rolls.', eq: ['Shallow dish of warm water'] }, ['½ lb shrimp, cooked and halved lengthwise', '2 oz vermicelli', '8 rice-paper', '1 cup romaine', '½ cucumber', '1 carrot', '½ cup mint', '3 tbsp peanut-butter', '1 tbsp soy-sauce', '1 tbsp hoisin', '1 lime'], [
    'Soak the noodles in hot water 5 minutes and drain. Cut the vegetables into thin sticks.',
    'Dip a rice paper in warm water for 10 seconds and lay it flat. Lay 3 shrimp halves, then lettuce, noodles, vegetables and mint. Fold in the sides and roll up tight.',
    'Whisk the peanut butter, soy, hoisin, lime and warm water for dipping.',
  ]),
  C('Protein peanut butter energy bites', { cats: ['snacks', 'vegetarian'], s: 12, m: 15, b: 'No-bake snack balls with oats and chocolate.', eq: ['Bowl'], sweet: true, store: SWEET(7, 3, 'Eat cold from the fridge.') }, ['1 cup oats', '½ cup peanut-butter', '⅓ cup honey', '1 scoop whey-protein', '¼ cup chocolate-chips', '2 tbsp flax-seeds'], [
    'Stir everything together.',
    ['Chill 20 minutes, then roll into 24 balls.', '20m #Chill'],
  ]),

  // ---------- desserts ----------
  C('Chewy chocolate chip cookies', { cats: ['desserts'], s: 12, m: 30, b: 'Golden edges, soft centers.', eq: ['2 sheet pans', 'Parchment', 'Bowl', 'Whisk'], sweet: true, store: SWEET(5, 3, 'Keep at room temperature in a sealed container. Freeze dough balls to bake fresh.') }, ['½ cup butter, melted', '½ cup brown-sugar', '¼ cup sugar', '1 egg', '1 tsp vanilla', '1¼ cup flour', '½ tsp baking-soda', '½ tsp salt', '1 cup chocolate-chips'], [
    ['Preheat the oven to 350°F.', 'o350'],
    'Whisk the melted butter and sugars, then the egg and vanilla.',
    'Stir in the flour, baking soda and salt, then the chips.',
    'Scoop 2-tablespoon balls onto lined pans, 2 inches apart.',
    ['Bake.', 'o350 10m #Cookies', 'Golden edges, centers look slightly underdone. They firm up as they cool.'],
  ]),
  C('Fudgy brownies', { cats: ['desserts'], s: 12, m: 40, b: 'Dense, chocolatey, crackly top.', eq: ['8x8 pan', 'Parchment'], sweet: true, store: SWEET(5, 3) }, ['½ cup butter', '1 cup sugar', '2 eggs', '1 tsp vanilla', '⅓ cup cocoa-powder', '½ cup flour', '¼ tsp salt', '½ cup chocolate-chips'], [
    ['Preheat the oven to 350°F and line the pan with parchment.', 'o350'],
    'Melt the butter, then whisk in the sugar, eggs and vanilla until glossy.',
    'Stir in the cocoa, flour and salt, then the chips. Spread in the pan.',
    ['Bake.', 'o350 22m #Brownies', 'A toothpick in the center has moist crumbs, not wet batter.'],
    'Cool completely before cutting.',
  ]),
  C('No-bake cheesecake cups', { cats: ['desserts'], s: 6, m: 20, b: 'Creamy cheesecake in cups, no oven.', eq: ['Mixer or whisk', '6 small jars'], sweet: true, store: SWEET(4, 0, 'Serve cold.') }, ['1 cup graham-crackers, crushed', '3 tbsp butter, melted', '8 oz cream-cheese', '⅓ cup powdered-sugar', '1 tsp vanilla', '¾ cup heavy-cream', '1 cup strawberries'], [
    'Mix the crumbs and butter and press into the jars.',
    'Beat the cream cheese, sugar and vanilla. Whip the cream until it holds its shape and fold it in.',
    ['Spoon over the crust, top with berries, and chill.', '120m #Chill'],
  ]),
  C('Apple crisp', { cats: ['desserts', 'comfort'], s: 6, m: 55, b: 'Warm cinnamon apples under a buttery oat crumble.', eq: ['8x8 baking dish'], sweet: true, store: SWEET(4, 2, 'Reheat 30 seconds in the microwave.') }, ['5 apple, sliced', '2 tbsp sugar', '1 tsp cinnamon', '1 tbsp lemon=lemon juice', '¾ cup oats', '½ cup flour', '½ cup brown-sugar', '6 tbsp butter, cold, cubed', '1 cup ice-cream'], [
    ['Preheat the oven to 350°F. Toss the apples with sugar, cinnamon and lemon in the dish.', 'o350'],
    'Rub the oats, flour, brown sugar and butter together with your fingers into crumbs. Scatter over the apples.',
    ['Bake.', 'o350 40m #Bake', 'Bubbling and golden.'],
    'Serve warm with ice cream.',
  ]),
  C('Easy tiramisu', { c: 'Italian', cats: ['desserts'], s: 8, m: 30, b: 'Coffee-soaked ladyfingers and mascarpone cream. No baking.', eq: ['8x8 dish', 'Mixer or whisk'], sweet: true, store: SWEET(3, 0, 'Serve cold.') }, ['24 ladyfingers', '1½ cup coffee', '8 oz mascarpone', '1 cup heavy-cream', '½ cup powdered-sugar', '1 tsp vanilla', '2 tbsp cocoa-powder'], [
    'Whip the cream, sugar and vanilla until thick, then fold in the mascarpone.',
    'Dip each ladyfinger in coffee for 1 second and lay half in the dish. Spread half the cream. Repeat.',
    ['Dust with cocoa and chill.', '240m #Chill', '', 'Overnight is best.'],
  ]),
  C('Thai mango sticky rice', { c: 'Thai', cats: ['desserts'], s: 4, m: 45, b: 'Sweet coconut rice with ripe mango.', eq: ['Pot with lid'], sweet: true }, ['1 cup sushi-rice=glutinous (sticky) or sushi rice', '1 can coconut-milk', '¼ cup sugar', '½ tsp salt', '2 mango'], [
    ['Rinse the rice and cook it with 1¼ cups water: boil, then cover on low.', 'low 18m #Rice'],
    'Warm the coconut milk, sugar and salt until dissolved. Stir ¾ of it into the hot rice and let it soak 15 minutes.',
    'Serve with sliced mango and the rest of the sauce poured on top.',
  ]),
  C('Chocolate protein mousse', { cats: ['desserts', 'quick'], s: 2, m: 5, b: 'Thick, chocolatey and 25 g protein per serving.', eq: ['Bowl', 'Whisk'], sweet: true }, ['1 cup greek-yogurt', '1 scoop whey-protein=chocolate whey protein', '1 tbsp cocoa-powder', '1 tbsp maple-syrup', '2 tbsp raspberries'], [
    'Whisk the yogurt, protein, cocoa and syrup until smooth and thick.',
    'Top with raspberries. Chill 10 minutes for a firmer set.',
  ]),
  C('Banana bread', { cats: ['desserts', 'breakfast'], s: 10, m: 70, b: 'Moist, classic banana bread. Use your spottiest bananas.', eq: ['Loaf pan', 'Bowl'], sweet: true, store: SWEET(5, 3, 'Toast a slice and butter it.') }, ['3 banana, very ripe', '⅓ cup butter, melted', '¾ cup brown-sugar', '1 egg', '1 tsp vanilla', '1 tsp baking-soda', '¼ tsp salt', '1½ cup flour', '½ cup walnuts'], [
    ['Preheat the oven to 350°F and grease the pan.', 'o350'],
    'Mash the bananas, then stir in the butter, sugar, egg and vanilla.',
    'Stir in the baking soda, salt and flour just until combined. Fold in the nuts.',
    ['Bake.', 'o350 55m #Bake', 'A toothpick comes out clean.'],
    'Cool 15 minutes in the pan.',
  ]),
  C('Peach cobbler', { c: 'Southern', cats: ['desserts', 'comfort'], s: 8, m: 55, b: 'Juicy peaches baked under a golden, buttery batter.', eq: ['9x13 dish'], sweet: true }, ['4 cup peach, sliced (fresh, frozen or canned and drained)', '½ cup sugar', '1 tsp cinnamon', '½ cup butter', '1 cup flour', '1 cup sugar=more sugar, for the batter', '2 tsp baking-powder', '1 cup milk'], [
    ['Preheat the oven to 350°F. Melt the butter in the dish in the oven.', 'o350'],
    'Whisk the flour, sugar, baking powder and milk and pour over the butter. Don’t stir.',
    'Toss the peaches with sugar and cinnamon and spoon over the batter.',
    ['Bake.', 'o350 45m #Bake', 'Golden and bubbling; the batter rises around the fruit.'],
  ]),
  C('Creamy rice pudding', { cats: ['desserts', 'comfort'], s: 4, m: 40, b: 'Stovetop vanilla rice pudding with cinnamon.', eq: ['Pot'], sweet: true }, ['½ cup rice', '4 cup milk', '⅓ cup sugar', '¼ tsp salt', '1 tsp vanilla', '½ tsp cinnamon', '2 tbsp raisins'], [
    ['Simmer the rice, milk, sugar and salt, stirring often.', 'low 35m #Pudding', 'Thick and creamy; the rice is soft.'],
    'Stir in vanilla and raisins. Dust with cinnamon. Serve warm or cold.',
  ]),
  C('S’mores bars', { cats: ['desserts'], s: 9, m: 30, b: 'Campfire flavor from your oven.', eq: ['8x8 pan'], sweet: true }, ['1½ cup graham-crackers, crushed', '6 tbsp butter, melted', '1 cup chocolate-chips', '2 cup marshmallows'], [
    ['Preheat the oven to 350°F. Press the crumbs and butter into the pan.', 'o350'],
    ['Bake the crust.', 'o350 8m'],
    ['Scatter the chocolate and marshmallows and bake again.', 'o350 6m', 'Marshmallows are puffed.'],
    ['For toasted tops, broil 1 minute, watching closely. Cool before cutting.', '1m #Broil'],
  ]),
  C('Fruit salad with honey lime', { cats: ['desserts', 'snacks', 'quick'], s: 6, m: 15, b: 'Fresh and bright.', eq: ['Bowl'], sweet: true }, ['2 cup strawberries', '1 cup blueberries', '2 cup pineapple', '1 cup grapes', '2 tbsp honey', '1 lime', '1 tbsp mint'], [
    'Cut the fruit into bite-size pieces.',
    'Whisk honey and lime and toss with the fruit and mint.',
  ]),
];
