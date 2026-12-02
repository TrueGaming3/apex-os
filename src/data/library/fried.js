// Fried foods. One safe frying method, explained every time, plus an
// air-fryer version for the breaded ones.
import { make, st } from './build.js';

const OIL = (cups = 4) => `${cups} cup vegetable-oil, for frying (peanut or canola)`;
const FRY_EQ = ['Heavy pot or Dutch oven, at least 5 quarts', 'Deep-fry or candy thermometer', 'Slotted spoon or spider strainer', 'Wire rack set over a sheet pan', 'Tongs'];

const heatOil = (temp = 350, depth = '2 inches') =>
  st(`Pour oil into a heavy pot to a depth of ${depth}, no more than halfway up the sides. Heat over medium-high until a thermometer clipped to the side reads ${temp}°F.`, 'medhigh 10m #Heat oil', `${temp}°F. No thermometer? A wooden spoon handle dipped in the oil gets a steady stream of bubbles.`, 'Never leave hot oil alone, keep a lid nearby, and never pour water on an oil fire: slide the lid on and turn off the heat.');
const drain = (what) => st(`Lift the ${what} out with a slotted spoon onto the wire rack and sprinkle with a pinch of salt right away. Let the oil come back to temperature before the next batch.`, '', '', 'A rack keeps the bottom crisp. Paper towels make it soggy.');
const cool = st('When you’re done, turn off the heat and let the oil cool completely in the pot (a few hours). Strain it into a jar to reuse once or twice, or seal it in its bottle and throw it in the trash. Never pour oil down the drain.');

const DREDGE3 = (what, crumbs) => st(`Set up 3 shallow bowls: flour mixed with the seasonings in the first, beaten eggs in the second, ${crumbs} in the third. Coat each piece of ${what} in flour, then egg (let the extra drip off), then press it into the ${crumbs}. Set on a plate.`, '', '', 'Use one hand for dry bowls and the other for the egg so your fingers don’t get clumpy.');

// Breaded items that also get an air-fryer version.
const ITEMS = [
  {
    id: 'southern-fried-chicken', name: 'Southern buttermilk fried chicken', cuisine: 'Southern', serves: 4, min: 75, cats: ['comfort'],
    ing: ['3 lb chicken-thigh-bone=bone-in chicken thighs and drumsticks', '2 cup buttermilk', '1 tbsp hot-sauce', '2 cup flour', '1 tbsp paprika', '2 tsp garlic-powder', '1 tsp onion-powder', '½ tsp cayenne', '2 tsp salt', '1 tsp pepper', OIL(6)],
    prep: [
      st('Mix the buttermilk, hot sauce and 1 teaspoon of the salt in a big bowl. Add the chicken and turn to coat. Cover and refrigerate.', '60m #Soak', '', 'Overnight is even better. Buttermilk makes fried chicken juicy and tender.'),
      st('In a large bowl or paper bag, mix the flour, paprika, garlic powder, onion powder, cayenne, pepper and the rest of the salt.'),
      st('Lift each piece out of the buttermilk, let it drip, then press it into the flour all over. Dip it back in the buttermilk and into the flour a second time for a craggy crust. Rest the pieces on a rack for 10 minutes so the coating sticks.', '10m #Rest coating'),
    ],
    fry: [heatOil(325, '2 inches'), st('Fry 3 or 4 pieces at a time, turning every few minutes with tongs. Keep the oil between 300 and 325°F by adjusting the heat.', 'med 14m #Fry chicken', 'Deep golden brown and a thermometer in the meat reads 175°F (165°F at the very least).')],
    what: 'chicken', air: { temp: 380, min: 25, note: 'Spray the coated chicken well with oil all over so the flour doesn’t stay powdery.' },
  },
  {
    id: 'chicken-tenders', name: 'Crispy chicken tenders', cuisine: 'American', serves: 3, min: 35, cats: ['comfort'],
    ing: ['1½ lb chicken-tenders', '1 cup buttermilk', '1½ cup flour', '1 tsp paprika', '1 tsp garlic-powder', '1 tsp salt', '½ tsp pepper', OIL(4), '⅓ cup bbq-sauce=barbecue sauce or honey mustard, for dipping'],
    prep: [
      st('Soak the tenders in the buttermilk for at least 15 minutes (or overnight in the fridge).', '15m #Soak'),
      st('Mix the flour, paprika, garlic powder, salt and pepper. Lift each tender from the buttermilk and press it firmly into the flour, then dip back in the buttermilk and into the flour again.'),
    ],
    fry: [heatOil(350), st('Fry 4 or 5 tenders at a time, turning once.', 'medhigh 5m #Fry tenders', 'Golden brown and 165°F inside.')],
    what: 'tenders', air: { temp: 400, min: 12 },
  },
  {
    id: 'nashville-hot', name: 'Nashville hot chicken tenders', cuisine: 'Southern', serves: 3, min: 40,
    ing: ['1½ lb chicken-tenders', '1 cup buttermilk', '2 tbsp hot-sauce', '1½ cup flour', '1 tsp garlic-powder', '1 tsp salt', '½ tsp pepper', OIL(4), '2 tbsp nashville-hot', '1 tbsp brown-sugar', '1 tsp paprika', '½ tsp garlic-powder=more garlic powder', '4 pickles, sliced', '4 slice bread=white bread'],
    prep: [
      st('Soak the tenders in the buttermilk and hot sauce for at least 15 minutes.', '15m #Soak'),
      st('Mix the flour, garlic powder, salt and pepper. Press each tender into the flour, dip back in the buttermilk, and into the flour again.'),
      st('Put the cayenne, brown sugar, paprika and garlic powder in a heatproof bowl for the hot oil.', '', '', 'Want it less fiery? Use 1 tablespoon cayenne.'),
    ],
    fry: [heatOil(350), st('Fry 4 or 5 tenders at a time, turning once.', 'medhigh 5m #Fry tenders', 'Golden brown and 165°F inside.'), st('Carefully ladle ½ cup of the hot frying oil into the spice bowl and stir. Brush it all over the fried chicken.', '', 'Glossy red all over.')],
    what: 'tenders', serve: 'Serve on white bread with pickles, the Nashville way.',
  },
  {
    id: 'popcorn-chicken', name: 'Popcorn chicken', cuisine: 'American', serves: 3, min: 35, cats: ['snacks'],
    ing: ['1¼ lb chicken-breast, cut into 1-inch pieces', '1 cup buttermilk', '1 cup flour', '¼ cup cornstarch', '1 tsp garlic-powder', '1 tsp paprika', '1 tsp salt', '½ tsp pepper', OIL(4)],
    prep: [st('Soak the chicken pieces in buttermilk for 15 minutes.', '15m #Soak'), st('Mix the flour, cornstarch and seasonings. Toss the chicken pieces in it, a handful at a time, until well coated. Shake off the extra in a strainer.')],
    fry: [heatOil(350), st('Fry in small batches, stirring gently so they don’t stick together.', 'medhigh 4m #Fry', 'Golden and crunchy, 165°F inside.')],
    what: 'chicken', air: { temp: 400, min: 10 },
  },
  {
    id: 'katsu', name: 'Chicken katsu with tonkatsu sauce', cuisine: 'Japanese', serves: 2, min: 35,
    ing: ['2 chicken-breast', '½ cup flour', '½ tsp salt', '¼ tsp pepper', '2 eggs', '1½ cup panko', OIL(3), '3 tbsp ketchup', '2 tbsp worcestershire', '1 tsp soy-sauce', '1 tsp sugar', '2 cup cabbage, very thinly shredded', '¾ cup jasmine-rice', '1¼ cup water'],
    prep: [
      st('Cook the rice: rinse it, then boil with 1¼ cups water, cover on low for 15 minutes, and rest 10.', 'low 15m #Rice'),
      st('Slice each chicken breast in half horizontally (like opening a book) to make 4 thin cutlets, then pound them to an even ½ inch.'),
      st('Stir the ketchup, Worcestershire, soy sauce and sugar together for the sauce.'),
      DREDGE3('chicken', 'panko'),
    ],
    fry: [heatOil(340, '1 inch'), st('Fry 2 cutlets at a time, turning once.', 'medhigh 5m #Fry katsu', 'Golden on both sides and 165°F inside.')],
    what: 'katsu', serve: 'Slice into strips and serve with the shredded cabbage, rice and sauce.', air: { temp: 400, min: 12 },
  },
  {
    id: 'tonkatsu', name: 'Tonkatsu (crispy pork cutlet)', cuisine: 'Japanese', serves: 2, min: 30,
    ing: ['2 pork-chops-boneless', '½ cup flour', '½ tsp salt', '¼ tsp pepper', '2 eggs', '1½ cup panko', OIL(3), '3 tbsp ketchup', '2 tbsp worcestershire', '1 tsp sugar', '2 cup cabbage, very thinly shredded'],
    prep: [st('Pound the pork chops to about ½ inch thick and season with salt and pepper.'), st('Stir the ketchup, Worcestershire and sugar together for the sauce.'), DREDGE3('pork', 'panko')],
    fry: [heatOil(340, '1 inch'), st('Fry the cutlets one or two at a time, turning once.', 'medhigh 6m #Fry pork', 'Golden brown and 145°F inside.')],
    what: 'pork', serve: 'Rest 2 minutes, slice into strips, and serve with the cabbage and sauce.', air: { temp: 400, min: 12 },
  },
  {
    id: 'schnitzel', name: 'Pork schnitzel with lemon', cuisine: 'German', serves: 2, min: 30,
    ing: ['2 pork-chops-boneless', '½ cup flour', '1 tsp salt', '½ tsp pepper', '2 eggs', '1 cup breadcrumbs', OIL(2), '1 lemon, cut into wedges', '1 tbsp parsley, chopped'],
    prep: [st('Put each pork chop between plastic wrap and pound it very thin, about ¼ inch.', '', '', 'Thin is the whole point of schnitzel: it cooks in minutes and stays tender.'), DREDGE3('pork', 'breadcrumbs')],
    fry: [heatOil(350, '½ inch'), st('Fry one cutlet at a time, gently swirling the pan so oil washes over the top.', 'medhigh 3m #Fry schnitzel', 'Golden and puffy on both sides.')],
    what: 'schnitzel', serve: 'Serve right away with lemon wedges and parsley.', air: { temp: 400, min: 9 },
  },
  {
    id: 'chicken-fried-steak', name: 'Chicken-fried steak with country gravy', cuisine: 'Southern', serves: 2, min: 40, cats: ['comfort'],
    ing: ['1 lb sirloin=cube steak (or sirloin pounded thin)', '1 cup flour', '1 tsp salt', '½ tsp pepper', '½ tsp garlic-powder', '2 eggs', '½ cup milk', OIL(2), '2 tbsp butter', '2 tbsp flour=more flour, for the gravy', '1¼ cup milk=more milk, for the gravy'],
    prep: [st('Cut the steak into 2 pieces and pound them to ¼ inch thick.'), st('Mix the flour, salt, pepper and garlic powder in one dish. Whisk the eggs and ½ cup milk in another. Coat each steak in flour, then egg, then flour again, pressing hard.')],
    fry: [heatOil(350, '½ inch'), st('Fry one steak at a time, turning once.', 'medhigh 5m #Fry steak', 'Deep golden on both sides.')],
    what: 'steaks', serve: 'For the gravy: pour off all but 2 tablespoons oil from a skillet, add the butter and 2 tablespoons flour and whisk 1 minute over medium heat. Slowly whisk in 1¼ cups milk and simmer 3 minutes until thick, with plenty of pepper. Pour over the steaks.', noSteak: true,
  },
  {
    id: 'fish-and-chips', name: 'Beer-battered fish and chips', cuisine: 'British', serves: 2, min: 50,
    ing: ['1 lb cod', '2 potato, large', '1 cup flour', '1 tsp baking-powder', '1 tsp salt', '1 tsp paprika', '1 cup beer=cold beer or club soda', OIL(6), '¼ cup flour=more flour, for dusting', '1 lemon, cut into wedges', '3 tbsp mayo', '1 tbsp pickles, chopped'],
    prep: [
      st('Cut the potatoes into ½-inch-thick fries and soak them in cold water for 15 minutes. Drain and dry very well on a towel.', '15m #Soak fries'),
      st('Cut the cod into 4 pieces and pat dry. Mix the mayo and chopped pickles for a quick tartar sauce.'),
    ],
    fry: [
      heatOil(325, '2 inches'),
      st('Fry the fries in 2 batches until soft and pale, then lift out onto the rack.', 'medhigh 5m #First fry'),
      st('Raise the oil to 375°F. Whisk the flour, baking powder, salt, paprika and cold beer into a batter about as thick as pancake batter.', 'high'),
      st('Fry the fries again until golden and crisp. Salt them and keep warm in a 200°F oven.', 'high 3m #Second fry', '', 'Frying twice is the secret to fries that stay crisp.'),
      st('Lower the oil to 350°F. Dust each piece of fish in flour, dip it in the batter, let the extra drip off, and lower it gently into the oil, away from you. Fry 2 pieces at a time, turning once.', 'medhigh 5m #Fry fish', 'Puffed and deep golden; the fish flakes inside.'),
    ],
    what: 'fish', serve: 'Serve with lemon wedges and the tartar sauce.',
  },
  {
    id: 'fried-catfish', name: 'Southern fried catfish', cuisine: 'Southern', serves: 2, min: 30,
    ing: ['1 lb catfish', '1 cup buttermilk', '1 tbsp hot-sauce', '1 cup cornmeal', '¼ cup flour', '1 tsp cajun-seasoning', '½ tsp garlic-powder', OIL(3), '1 lemon, cut into wedges'],
    prep: [st('Soak the catfish in the buttermilk and hot sauce for 10 minutes.', '10m #Soak'), st('Mix the cornmeal, flour, Cajun seasoning and garlic powder. Lift each fillet out, let it drip, and press into the cornmeal on both sides.')],
    fry: [heatOil(350, '1 inch'), st('Fry 2 fillets at a time, turning once.', 'medhigh 6m #Fry fish', 'Golden and crunchy; the fish flakes easily.')],
    what: 'catfish', serve: 'Serve with lemon wedges.', air: { temp: 400, min: 12 },
  },
  {
    id: 'coconut-shrimp', name: 'Coconut shrimp with sweet chili sauce', cuisine: 'Caribbean', serves: 3, min: 30, cats: ['snacks'],
    ing: ['1 lb shrimp, tails on', '½ cup flour', '½ tsp salt', '2 eggs', '1 cup shredded-coconut', '¾ cup panko', OIL(3), '⅓ cup sweet-chili'],
    prep: [st('Pat the shrimp dry. Mix the coconut and panko in one bowl.'), DREDGE3('shrimp', 'coconut mix')],
    fry: [heatOil(350, '1½ inches'), st('Fry 6 to 8 shrimp at a time, turning once.', 'medhigh 2.5m #Fry shrimp', 'Golden brown; coconut burns fast, so watch closely.')],
    what: 'shrimp', serve: 'Serve with sweet chili sauce for dipping.', air: { temp: 390, min: 8 },
  },
  {
    id: 'panko-shrimp', name: 'Crispy panko shrimp', cuisine: 'American', serves: 3, min: 25, cats: ['snacks'],
    ing: ['1 lb shrimp, tails on', '½ cup flour', '½ tsp salt', '½ tsp garlic-powder', '2 eggs', '1½ cup panko', OIL(3), '3 tbsp mayo', '1 tsp sriracha'],
    prep: [st('Pat the shrimp dry. Stir the mayo and sriracha together for dipping.'), DREDGE3('shrimp', 'panko')],
    fry: [heatOil(350, '1½ inches'), st('Fry 6 to 8 shrimp at a time.', 'medhigh 2.5m #Fry shrimp', 'Golden and crisp.')],
    what: 'shrimp', serve: 'Serve with the spicy mayo.', air: { temp: 400, min: 8 },
  },
  {
    id: 'mozzarella-sticks', name: 'Mozzarella sticks', cuisine: 'Italian-American', serves: 4, min: 90, cats: ['snacks'], veg: true,
    ing: ['8 oz fresh-mozzarella=mozzarella string cheese (8 sticks)', '½ cup flour', '2 eggs', '1 cup breadcrumbs', '1 tsp italian-seasoning', OIL(3), '1 cup marinara'],
    prep: [st('Cut each string cheese in half. Mix the breadcrumbs with the Italian seasoning.'), DREDGE3('cheese', 'breadcrumbs'), st('Dip each stick in egg and breadcrumbs a second time, then freeze them on a plate.', '60m #Freeze', '', 'Freezing is what stops the cheese from bursting out before the crust browns.')],
    fry: [heatOil(350, '1½ inches'), st('Fry straight from the freezer, 6 at a time.', 'medhigh 1.5m #Fry', 'Golden. Pull them before the cheese leaks.')],
    what: 'sticks', serve: 'Serve with warm marinara.', air: { temp: 390, min: 6 },
  },
  {
    id: 'onion-rings', name: 'Beer-battered onion rings', cuisine: 'American', serves: 4, min: 30, cats: ['snacks'], veg: true,
    ing: ['2 sweet-onion', '1 cup flour', '1 tsp baking-powder', '1 tsp salt', '½ tsp paprika', '1 cup beer=cold beer or club soda', OIL(4)],
    prep: [st('Slice the onions into ½-inch rounds and separate them into rings.'), st('Whisk the flour, baking powder, salt, paprika and beer into a smooth batter.')],
    fry: [heatOil(375, '1½ inches'), st('Dip rings in the batter, let the extra drip off, and fry a few at a time, turning once.', 'high 3m #Fry rings', 'Puffed and golden.')],
    what: 'onion rings',
  },
  {
    id: 'fried-pickles', name: 'Fried pickles with ranch', cuisine: 'Southern', serves: 4, min: 25, cats: ['snacks'], veg: true,
    ing: ['2 cup pickles=dill pickle chips', '1 cup flour', '½ cup cornmeal', '1 tsp cajun-seasoning', '1 cup buttermilk', OIL(3), '½ cup ranch-dressing'],
    prep: [st('Drain the pickle chips and pat them very dry with paper towels.'), st('Mix the flour, cornmeal and Cajun seasoning. Dip pickles in buttermilk, then toss in the flour mix.')],
    fry: [heatOil(375, '1½ inches'), st('Fry a handful at a time.', 'high 2m #Fry pickles', 'Golden and crisp.')],
    what: 'pickles', serve: 'Serve with ranch.', air: { temp: 400, min: 8 },
  },
  {
    id: 'jalapeno-poppers', name: 'Breaded jalapeño poppers', cuisine: 'Tex-Mex', serves: 4, min: 40, cats: ['snacks'], veg: true,
    ing: ['8 jalapeno', '4 oz cream-cheese, softened', '½ cup cheddar', '½ cup flour', '2 eggs', '1 cup panko', OIL(3)],
    prep: [st('Cut the jalapeños in half lengthwise and scrape out the seeds and ribs with a spoon.', '', '', 'Wear gloves or wash your hands well after, and don’t touch your eyes.'), st('Mix the cream cheese and cheddar and fill each half.'), DREDGE3('popper', 'panko')],
    fry: [heatOil(350, '1½ inches'), st('Fry 6 at a time.', 'medhigh 3m #Fry poppers', 'Golden brown.')],
    what: 'poppers', air: { temp: 375, min: 9 },
  },
  {
    id: 'chicken-parm', name: 'Chicken Parmesan with spaghetti', cuisine: 'Italian-American', serves: 4, min: 50, cats: ['pasta', 'comfort'],
    ing: ['2 chicken-breast', '½ cup flour', '2 eggs', '1 cup breadcrumbs', '½ cup parmesan', '1 tsp salt', OIL(1), '2 cup marinara', '1½ cup mozzarella', '12 oz pasta=spaghetti', '2 tbsp basil, torn'],
    prep: [st('Slice each chicken breast in half horizontally to make 4 thin cutlets and pound to ½ inch. Season with salt.'), st('Mix the breadcrumbs with half the Parmesan.'), DREDGE3('chicken', 'breadcrumb mix'), st('Preheat the oven to 425°F and put a big pot of salted water on to boil for the spaghetti.', 'o425')],
    fry: [st('Heat ½ inch of oil in a large skillet over medium-high heat until it shimmers. Fry 2 cutlets at a time, turning once.', 'medhigh 6m #Fry chicken', 'Golden on both sides.'), st('Put the cutlets in a baking dish, spoon marinara over each, and top with mozzarella and the rest of the Parmesan. Bake.', 'o425 12m #Bake', 'Bubbly cheese and 165°F inside.'), st('Meanwhile cook the spaghetti according to the package, drain, and toss with the remaining marinara.', 'high 10m #Pasta')],
    what: 'chicken', serve: 'Serve the chicken on the spaghetti with torn basil.', pan: true,
  },
  {
    id: 'eggplant-parm', name: 'Eggplant Parmesan', cuisine: 'Italian-American', serves: 4, min: 60, cats: ['comfort'], veg: true,
    ing: ['1 eggplant, large', '1 tsp salt', '½ cup flour', '2 eggs', '1½ cup breadcrumbs', '½ cup parmesan', OIL(1), '2 cup marinara', '2 cup mozzarella', '2 tbsp basil, torn'],
    prep: [st('Slice the eggplant into ½-inch rounds, sprinkle with salt, and let it sit in a colander for 20 minutes. Pat dry.', '20m #Salt eggplant', '', 'Salting pulls out bitter water so it fries crisp instead of soggy.'), DREDGE3('eggplant', 'breadcrumbs'), st('Preheat the oven to 400°F.', 'o400')],
    fry: [st('Heat ½ inch oil in a large skillet over medium-high heat. Fry the slices in batches, turning once.', 'medhigh 5m #Fry eggplant', 'Golden on both sides.'), st('Layer in a baking dish: marinara, eggplant, mozzarella and Parmesan. Repeat, ending with cheese. Bake.', 'o400 25m #Bake', 'Bubbling and browned on top.')],
    what: 'eggplant', serve: 'Rest 10 minutes, then scatter with basil.', pan: true,
  },
  {
    id: 'korean-fried-chicken', name: 'Korean fried chicken (double-fried)', cuisine: 'Korean', serves: 3, min: 50,
    ing: ['2 lb chicken-wings', '1 tsp salt', '½ tsp pepper', '1 tsp ginger, grated', '⅔ cup potato-starch', OIL(5), '3 tbsp gochujang', '2 tbsp honey', '2 tbsp ketchup', '1 tbsp soy-sauce', '2 clove garlic, minced', '1 tsp sesame-seeds'],
    prep: [st('Pat the wings very dry and toss with the salt, pepper and ginger. Toss with the potato starch until every wing is dusty white.')],
    fry: [heatOil(325, '2 inches'), st('Fry the wings in batches until pale golden, then move to the rack.', 'medhigh 8m #First fry'), st('Raise the oil to 375°F and fry them all again until very crisp.', 'high 4m #Second fry', 'Deep golden and shatteringly crisp. 175°F inside.', 'The second fry is what gives Korean fried chicken its famous crunch.'), st('In a big bowl, stir the gochujang, honey, ketchup, soy sauce and garlic; microwave 30 seconds. Toss the wings in it.')],
    what: 'wings', serve: 'Sprinkle with sesame seeds and serve right away.',
  },
  {
    id: 'karaage', name: 'Japanese karaage fried chicken', cuisine: 'Japanese', serves: 3, min: 45, cats: ['snacks'],
    ing: ['1½ lb chicken-thigh, cut into 1½-inch pieces', '2 tbsp soy-sauce', '1 tbsp mirin', '1 tsp ginger, grated', '1 clove garlic, grated', '⅔ cup potato-starch', OIL(4), '1 lemon, cut into wedges', '3 tbsp mayo'],
    prep: [st('Toss the chicken with the soy sauce, mirin, ginger and garlic and marinate in the fridge.', '20m #Marinate'), st('Drain off the liquid and toss the chicken in the potato starch until coated.')],
    fry: [heatOil(330, '1½ inches'), st('Fry in batches until pale golden, then rest on the rack for 3 minutes.', 'medhigh 4m #First fry'), st('Heat the oil to 360°F and fry again briefly.', 'high 1.5m #Second fry', 'Crisp and deep golden, 175°F inside.')],
    what: 'chicken', serve: 'Serve with lemon wedges and mayo.', air: { temp: 400, min: 14 },
  },
  {
    id: 'general-tso', name: 'General Tso’s chicken', cuisine: 'Chinese', serves: 3, min: 40,
    ing: ['1½ lb chicken-thigh, cut into 1-inch pieces', '1 egg', '½ tsp salt', '¾ cup cornstarch', OIL(4), '3 tbsp soy-sauce', '2 tbsp rice-vinegar', '3 tbsp sugar', '1 tbsp hoisin', '1 tsp cornstarch=more cornstarch, for the sauce', '⅓ cup water', '3 clove garlic, minced', '1 tsp ginger, grated', '½ tsp red-pepper-flakes', '1 cup jasmine-rice', '1⅔ cup water=water, for the rice', '2 scallions, sliced'],
    prep: [st('Cook the rice: rinse, boil with 1⅔ cups water, then cover on low for 15 minutes and rest 10.', 'low 15m #Rice'), st('Toss the chicken with the egg and salt, then with the cornstarch until coated.'), st('Whisk the soy sauce, vinegar, sugar, hoisin, 1 teaspoon cornstarch and water for the sauce.')],
    fry: [heatOil(350, '1½ inches'), st('Fry the chicken in batches until golden and crisp.', 'medhigh 5m #Fry chicken', 'Golden, 165°F inside.'), st('In a large skillet over medium heat, cook the garlic, ginger and pepper flakes in 1 tablespoon of oil for 30 seconds. Add the sauce and stir until thick and glossy, about 1 minute. Toss in the chicken.', 'med 2m #Sauce')],
    what: 'chicken', serve: 'Serve over rice with scallions.',
  },
  {
    id: 'orange-chicken', name: 'Crispy orange chicken', cuisine: 'Chinese', serves: 3, min: 40,
    ing: ['1½ lb chicken-thigh, cut into 1-inch pieces', '1 egg', '½ tsp salt', '¾ cup cornstarch', OIL(4), '½ cup orange-juice', '1 orange=orange zest, from 1 orange', '3 tbsp sugar', '2 tbsp soy-sauce', '1 tbsp rice-vinegar', '2 tsp cornstarch=more cornstarch, for the sauce', '2 clove garlic, minced', '1 tsp ginger, grated', '1 cup jasmine-rice', '1⅔ cup water'],
    prep: [st('Cook the rice: rinse, boil with 1⅔ cups water, then cover on low for 15 minutes and rest 10.', 'low 15m #Rice'), st('Toss the chicken with the egg and salt, then with the cornstarch until coated.'), st('Whisk the orange juice and zest, sugar, soy sauce, vinegar and 2 teaspoons cornstarch for the sauce.')],
    fry: [heatOil(350, '1½ inches'), st('Fry the chicken in batches until golden and crisp.', 'medhigh 5m #Fry chicken', 'Golden, 165°F inside.'), st('In a large skillet over medium heat, cook the garlic and ginger in 1 tablespoon of oil for 30 seconds. Add the sauce and stir until thick, about 2 minutes. Toss in the chicken.', 'med 2m #Sauce')],
    what: 'chicken', serve: 'Serve over the rice.',
  },
  {
    id: 'sesame-chicken', name: 'Sesame chicken', cuisine: 'Chinese', serves: 3, min: 40,
    ing: ['1½ lb chicken-thigh, cut into 1-inch pieces', '1 egg', '½ tsp salt', '¾ cup cornstarch', OIL(4), '3 tbsp soy-sauce', '3 tbsp honey', '1 tbsp rice-vinegar', '1 tsp sesame-oil', '1 tsp cornstarch=more cornstarch, for the sauce', '¼ cup water', '2 clove garlic, minced', '1 tbsp sesame-seeds', '1 cup jasmine-rice', '1⅔ cup water=water, for the rice'],
    prep: [st('Cook the rice: rinse, boil with 1⅔ cups water, then cover on low for 15 minutes and rest 10.', 'low 15m #Rice'), st('Toss the chicken with the egg and salt, then the cornstarch.'), st('Whisk the soy sauce, honey, vinegar, sesame oil, cornstarch and water.')],
    fry: [heatOil(350, '1½ inches'), st('Fry the chicken in batches until golden.', 'medhigh 5m #Fry chicken', '165°F inside.'), st('In a skillet over medium heat, cook the garlic for 30 seconds, add the sauce and stir until thick. Toss in the chicken and sesame seeds.', 'med 2m #Sauce')],
    what: 'chicken', serve: 'Serve over the rice.',
  },
  {
    id: 'honey-walnut-shrimp', name: 'Honey walnut shrimp', cuisine: 'Chinese', serves: 2, min: 30,
    ing: ['1 lb shrimp', '1 egg=egg white', '½ cup cornstarch', OIL(3), '½ cup walnuts', '2 tbsp honey=more honey, for the walnuts', '3 tbsp mayo', '1 tbsp honey', '1 tbsp sweetened-condensed-milk', '1 tsp lemon=lemon juice', '¾ cup jasmine-rice', '1¼ cup water'],
    prep: [st('Cook the rice: rinse, boil with 1¼ cups water, then cover on low for 15 minutes and rest 10.', 'low 15m #Rice'), st('Candy the walnuts: simmer them with 2 tablespoons honey and 2 tablespoons water in a small pan for 2 minutes, then spread on parchment to cool.', 'med 2m #Walnuts'), st('Mix the mayo, honey, condensed milk and lemon juice in a big bowl. Toss the shrimp in egg white, then cornstarch.')],
    fry: [heatOil(350, '1½ inches'), st('Fry the shrimp in batches.', 'medhigh 2m #Fry shrimp', 'Crisp and pink.')],
    what: 'shrimp', serve: 'Toss the hot shrimp in the sauce, scatter the walnuts on top, and serve over rice.',
  },
  {
    id: 'tempura', name: 'Shrimp and vegetable tempura', cuisine: 'Japanese', serves: 2, min: 35,
    ing: ['½ lb shrimp, tails on', '1 sweet-potato, sliced ¼ inch thick', '1 zucchini, sliced', '1 cup flour', '1 egg', '1 cup club-soda=ice-cold club soda', OIL(4), '3 tbsp soy-sauce', '1 tbsp mirin', '3 tbsp water'],
    prep: [st('Stir the soy sauce, mirin and water for dipping sauce. Pat the shrimp and vegetables dry.'), st('Right before frying, beat the egg into the ice-cold club soda, then stir in the flour with chopsticks just until combined. Lumps are good.', '', '', 'Cold batter and barely mixing keep tempura light and lacy.')],
    fry: [heatOil(350, '1½ inches'), st('Dip vegetables in the batter and fry a few at a time.', 'medhigh 3m #Vegetables', 'Pale golden and crisp.'), st('Fry the shrimp the same way.', 'medhigh 2m #Shrimp', 'Puffed and pale golden.')],
    what: 'tempura', serve: 'Serve right away with the dipping sauce.',
  },
  {
    id: 'calamari', name: 'Fried calamari with marinara', cuisine: 'Italian-American', serves: 3, min: 25, cats: ['snacks'],
    ing: ['1 lb squid, tubes cut into ½-inch rings', '1 cup buttermilk', '1 cup flour', '¼ cup cornstarch', '1 tsp salt', '½ tsp paprika', OIL(4), '1 cup marinara', '1 lemon, cut into wedges'],
    prep: [st('Soak the squid in the buttermilk for 15 minutes.', '15m #Soak'), st('Mix the flour, cornstarch, salt and paprika. Drain the squid and toss it in the flour, then shake off the extra in a strainer.')],
    fry: [heatOil(375, '1½ inches'), st('Fry a handful at a time.', 'high 1.5m #Fry calamari', 'Light golden. Any longer and squid turns rubbery.')],
    what: 'calamari', serve: 'Serve with marinara and lemon.',
  },
  {
    id: 'crab-cakes', name: 'Pan-fried crab cakes', cuisine: 'American', serves: 3, min: 45,
    ing: ['1 lb crab-meat', '⅓ cup mayo', '1 egg', '1 tsp dijon', '1 tsp old-bay', '1 tsp worcestershire', '½ cup panko', '2 tbsp parsley, chopped', '3 tbsp vegetable-oil', '1 lemon, cut into wedges'],
    prep: [st('Gently pick through the crab with your fingers for bits of shell, keeping the lumps big.'), st('Mix the mayo, egg, Dijon, Old Bay and Worcestershire. Gently fold in the crab, panko and parsley.'), st('Shape into 6 patties about 1 inch thick. Chill them on a plate.', '30m #Chill', '', 'Chilling firms them up so they don’t fall apart.')],
    fry: [st('Heat the oil in a large nonstick skillet over medium-high heat until it shimmers. Cook the crab cakes without moving them, then flip gently.', 'medhigh 8m #Crab cakes', 'Golden brown on both sides and hot in the middle.')],
    what: 'crab cakes', serve: 'Serve with lemon wedges.', pan: true,
  },
  {
    id: 'salmon-patties', name: 'Crispy salmon patties', cuisine: 'Southern', serves: 3, min: 25,
    ing: ['2 can canned-salmon, drained', '1 egg', '⅓ cup panko', '2 tbsp mayo', '1 tsp dijon', '2 scallions, sliced', '½ tsp old-bay', '2 tbsp vegetable-oil', '1 lemon, cut into wedges'],
    prep: [st('Flake the salmon with a fork, mashing any soft bones (they’re edible and full of calcium) and pulling off big pieces of skin.'), st('Mix in the egg, panko, mayo, Dijon, scallions and Old Bay. Shape into 6 patties.')],
    fry: [st('Heat the oil in a large skillet over medium heat. Cook the patties, flipping once.', 'med 8m #Patties', 'Crisp and golden on both sides.')],
    what: 'patties', serve: 'Serve with lemon wedges.', pan: true, air: { temp: 390, min: 10 },
  },
];

// Simpler fried sides and snacks, no air-fryer twin.
const SIMPLE = [
  {
    id: 'french-fries', name: 'Classic double-fried french fries', cuisine: 'American', serves: 3, min: 50, cats: ['snacks'], veg: true,
    ing: ['3 potato', OIL(6), '1 tsp salt'],
    prep: [st('Cut the potatoes into ⅓-inch sticks. Soak in cold water for at least 30 minutes, then drain and dry very well on towels.', '30m #Soak')],
    fry: [heatOil(325, '2 inches'), st('Fry in batches until soft and pale, not browned. Lift onto the rack.', 'medhigh 5m #First fry'), st('Raise the oil to 375°F and fry again in batches.', 'high 3m #Second fry', 'Deep golden and crisp.')],
    what: 'fries',
  },
  {
    id: 'hush-puppies', name: 'Hush puppies', cuisine: 'Southern', serves: 4, min: 30, cats: ['snacks'], veg: true,
    ing: ['1 cup cornmeal', '½ cup flour', '2 tsp baking-powder', '1 tsp sugar', '½ tsp salt', '¾ cup buttermilk', '1 egg', '¼ cup onion, grated', OIL(4)],
    prep: [st('Mix the cornmeal, flour, baking powder, sugar and salt. Stir in the buttermilk, egg and grated onion until just combined. Rest 10 minutes.', '10m #Rest batter')],
    fry: [heatOil(350, '2 inches'), st('Drop rounded tablespoons of batter into the oil, 6 at a time. They flip themselves; help them if not.', 'medhigh 3m #Fry', 'Deep golden; a toothpick comes out clean.')],
    what: 'hush puppies',
  },
  {
    id: 'falafel', name: 'Crispy falafel pitas', cuisine: 'Middle Eastern', serves: 3, min: 40, veg: true,
    ing: ['2 can chickpeas, drained and patted very dry', '½ onion, chopped', '3 clove garlic', '½ cup parsley', '½ cup cilantro', '1 tsp cumin', '1 tsp coriander', '1 tsp salt', '3 tbsp flour', '1 tsp baking-powder', OIL(3), '3 pita', '¼ cup tahini', '1 lemon, juiced', '1 tomato, diced', '½ cucumber, diced'],
    prep: [st('Pulse the chickpeas, onion, garlic, parsley, cilantro, cumin, coriander and salt in a food processor until it looks like coarse sand. Stir in the flour and baking powder.', '', '', 'Don’t blend it smooth like hummus or the falafel fall apart.'), st('Shape into 16 small patties and chill.', '15m #Chill'), st('Whisk the tahini, lemon juice and 3 tablespoons water into a sauce.')],
    fry: [heatOil(350, '1½ inches'), st('Fry 6 at a time, turning once.', 'medhigh 4m #Fry falafel', 'Deep brown and crisp.')],
    what: 'falafel', serve: 'Stuff warm pitas with falafel, tomato, cucumber and tahini sauce.', eq: ['Food processor'],
  },
  {
    id: 'egg-rolls', name: 'Pork and cabbage egg rolls', cuisine: 'Chinese', serves: 6, min: 45, cats: ['snacks'],
    ing: ['½ lb ground-pork', '4 cup coleslaw-mix', '2 clove garlic, minced', '1 tsp ginger, grated', '2 tbsp soy-sauce', '1 tsp sesame-oil', '12 eggroll-wrappers', '1 egg, beaten', OIL(4), '⅓ cup sweet-chili'],
    prep: [st('Brown the pork in a skillet over medium-high heat, breaking it up.', 'medhigh 5m #Pork'), st('Add the coleslaw mix, garlic, ginger, soy sauce and sesame oil and cook until wilted. Spread on a plate to cool.', 'medhigh 4m #Filling'), st('Lay a wrapper like a diamond. Put 3 tablespoons filling near the bottom corner, fold the bottom up, fold in the sides, and roll up tight, sealing the last corner with beaten egg.')],
    fry: [heatOil(350, '1½ inches'), st('Fry 4 at a time, turning.', 'medhigh 4m #Fry', 'Golden and blistered.')],
    what: 'egg rolls', serve: 'Serve with sweet chili sauce.', air: { temp: 390, min: 10 },
  },
  {
    id: 'crab-rangoon', name: 'Crispy cream cheese wontons', cuisine: 'Chinese', serves: 4, min: 35, cats: ['snacks'],
    ing: ['8 oz cream-cheese, softened', '2 scallions, sliced', '½ tsp garlic-powder', '1 tsp worcestershire', '4 oz crab-meat=crab or imitation crab (optional)', '24 wonton-wrappers', OIL(3), '⅓ cup sweet-chili'],
    prep: [st('Mix the cream cheese, scallions, garlic powder, Worcestershire and crab.'), st('Put 1 teaspoon filling in the center of a wrapper, wet the edges with water, and pinch the 4 corners together at the top. Press out the air.')],
    fry: [heatOil(350, '1½ inches'), st('Fry 6 at a time.', 'medhigh 2m #Fry', 'Golden and bubbly.')],
    what: 'wontons', serve: 'Serve with sweet chili sauce.',
  },
  {
    id: 'tostones', name: 'Tostones (twice-fried plantains)', cuisine: 'Puerto Rican', serves: 3, min: 25, cats: ['snacks'], veg: true,
    ing: ['2 green-plantain', OIL(2), '1 tsp salt', '2 clove garlic, minced', '1 lime, juiced'],
    prep: [st('Cut the ends off the plantains, slit the peel lengthwise, and peel it off. Cut into 1-inch rounds.')],
    fry: [heatOil(325, '1 inch'), st('Fry the rounds until pale gold, then lift out.', 'medhigh 4m #First fry'), st('Smash each round flat with the bottom of a glass.'), st('Fry again until golden and crisp.', 'medhigh 3m #Second fry')],
    what: 'tostones', serve: 'Salt right away and serve with garlic mixed into lime juice for dipping.',
  },
  {
    id: 'sweet-plantains', name: 'Sweet fried plantains (maduros)', cuisine: 'Cuban', serves: 3, min: 15, cats: ['snacks'], veg: true, sweet: true,
    ing: ['2 plantain', '3 tbsp vegetable-oil', '1 pinch salt'],
    prep: [st('Peel the ripe plantains and slice them on an angle about ½ inch thick.', '', '', 'They should be mostly black. That means sweet and soft.')],
    fry: [st('Heat the oil in a large skillet over medium heat. Fry the slices in one layer, turning once.', 'med 6m #Plantains', 'Caramelized, dark golden and soft.')],
    what: 'plantains', pan: true,
  },
  {
    id: 'churros', name: 'Churros with chocolate sauce', cuisine: 'Spanish', serves: 4, min: 35, cats: ['desserts'], veg: true, sweet: true,
    ing: ['1 cup water', '2 tbsp butter', '1 tbsp sugar', '¼ tsp salt', '1 cup flour', '1 egg', '1 tsp vanilla', OIL(4), '⅓ cup sugar=more sugar, for coating', '1 tsp cinnamon', '½ cup chocolate-chips', '⅓ cup heavy-cream'],
    prep: [st('Bring the water, butter, sugar and salt to a boil in a pot. Dump in the flour and stir hard with a wooden spoon until it forms a ball, about 1 minute.', 'med 1m'), st('Cool 5 minutes, then beat in the egg and vanilla until smooth. Spoon into a zip-top bag with a corner cut off (or a piping bag with a star tip).'), st('Microwave the chocolate chips and cream for 45 seconds and stir smooth. Mix the sugar and cinnamon on a plate.')],
    fry: [heatOil(350, '1½ inches'), st('Squeeze 4-inch lengths of dough into the oil, snipping with scissors. Fry 4 at a time, turning.', 'medhigh 3m #Fry churros', 'Deep golden all over.')],
    what: 'churros', serve: 'Roll the warm churros in cinnamon sugar and dip in the chocolate.',
  },
  {
    id: 'biscuit-donuts', name: 'Easy biscuit donuts', cuisine: 'American', serves: 4, min: 20, cats: ['desserts', 'breakfast'], veg: true, sweet: true,
    ing: ['1 can biscuit-dough, 8 biscuits', OIL(3), '1 cup powdered-sugar', '2 tbsp milk', '½ tsp vanilla'],
    prep: [st('Pop the can and separate the biscuits. Cut a hole in the middle of each with a bottle cap.'), st('Whisk the powdered sugar, milk and vanilla into a glaze.')],
    fry: [heatOil(350, '1½ inches'), st('Fry 3 or 4 donuts (and the holes) at a time, flipping once.', 'medhigh 2m #Fry donuts', 'Puffed and golden on both sides.')],
    what: 'donuts', serve: 'Dip the warm donuts in the glaze and let it set for 5 minutes.',
  },
  {
    id: 'beignets', name: 'Biscuit beignets', cuisine: 'Cajun', serves: 4, min: 20, cats: ['desserts', 'breakfast'], veg: true, sweet: true,
    ing: ['1 can biscuit-dough, 8 biscuits', OIL(3), '½ cup powdered-sugar'],
    prep: [st('Cut each biscuit into 4 squares.')],
    fry: [heatOil(350, '1½ inches'), st('Fry a handful at a time, turning.', 'medhigh 2m #Fry', 'Puffed and golden.')],
    what: 'beignets', serve: 'Bury them in powdered sugar while hot, New Orleans style.',
  },
  {
    id: 'corn-dogs', name: 'Homemade corn dogs', cuisine: 'American', serves: 4, min: 30, cats: ['snacks'],
    ing: ['8 hot-dogs', '1 cup cornmeal', '1 cup flour', '1 tbsp sugar', '2 tsp baking-powder', '½ tsp salt', '1 cup milk', '1 egg', OIL(6), '¼ cup flour=more flour, for dusting', '¼ cup mustard'],
    prep: [st('Pat the hot dogs dry and push a skewer or chopstick into each. Dust them in flour.'), st('Whisk the cornmeal, flour, sugar, baking powder and salt, then the milk and egg. Pour into a tall glass.')],
    fry: [heatOil(350, '3 inches'), st('Dip each hot dog into the glass of batter, twirl, and fry 2 at a time, turning.', 'medhigh 4m #Fry', 'Deep golden brown.')],
    what: 'corn dogs', serve: 'Serve with mustard.',
  },
  {
    id: 'chimichanga', name: 'Beef and bean chimichangas', cuisine: 'Tex-Mex', serves: 4, min: 40,
    ing: ['1 lb ground-beef-lean', '1 tbsp taco-seasoning', '1 cup refried-beans', '1 cup mexican-cheese', '4 large-tortilla', OIL(2), '½ cup salsa', '¼ cup sour-cream'],
    prep: [st('Brown the beef in a skillet over medium-high heat, breaking it up, then stir in the taco seasoning and ¼ cup water and simmer 2 minutes.', 'medhigh 8m #Beef'), st('Spread beans down the middle of each warm tortilla, add beef and cheese, fold the bottom up, fold in the sides and roll tight. Secure with a toothpick.')],
    fry: [heatOil(350, '1 inch'), st('Fry seam side down first, then turn.', 'medhigh 4m #Fry', 'Golden and crisp all over.')],
    what: 'chimichangas', serve: 'Remove toothpicks and serve with salsa and sour cream.', air: { temp: 390, min: 8 },
  },
  {
    id: 'taquitos', name: 'Chicken taquitos', cuisine: 'Mexican', serves: 4, min: 30, cats: ['snacks'],
    ing: ['2 cup rotisserie-chicken', '½ cup salsa-verde', '1 cup monterey-jack', '1 tsp cumin', '12 corn-tortilla', OIL(2), '½ cup guacamole'],
    prep: [st('Mix the chicken, salsa verde, cheese and cumin.'), st('Wrap the tortillas in a damp paper towel and microwave 45 seconds so they roll without cracking. Roll 2 tablespoons filling tightly in each and secure with a toothpick.')],
    fry: [heatOil(350, '1 inch'), st('Fry 4 at a time, seam side down first, turning.', 'medhigh 3m #Fry', 'Crisp and golden.')],
    what: 'taquitos', serve: 'Serve with guacamole.', air: { temp: 400, min: 8 },
  },
  {
    id: 'baja-fish-tacos', name: 'Baja fish tacos with lime crema', cuisine: 'Mexican', serves: 3, min: 35, cats: ['mexican'],
    ing: ['1 lb cod', '1 cup flour', '1 tsp baking-powder', '1 tsp chili-powder', '1 tsp salt', '1 cup beer=cold beer or club soda', OIL(4), '9 corn-tortilla', '2 cup cabbage, finely shredded', '⅓ cup sour-cream', '2 tbsp mayo', '1 lime, juiced', '¼ cup cilantro', '½ cup salsa'],
    prep: [st('Cut the cod into 1 by 3-inch strips and pat dry. Stir the sour cream, mayo and half the lime juice into a crema.'), st('Whisk the flour, baking powder, chili powder, salt and cold beer into a batter.')],
    fry: [heatOil(375, '1½ inches'), st('Dip the fish in batter and fry a few pieces at a time.', 'high 4m #Fry fish', 'Puffed, golden and flaky inside.')],
    what: 'fish', serve: 'Warm the tortillas, then fill with fish, cabbage, crema, cilantro, salsa and a squeeze of lime.',
  },
  {
    id: 'fried-okra', name: 'Southern fried okra', cuisine: 'Southern', serves: 4, min: 25, cats: ['snacks'], veg: true,
    ing: ['1 lb okra, sliced ½ inch thick', '½ cup buttermilk', '¾ cup cornmeal', '¼ cup flour', '1 tsp salt', '½ tsp cayenne', OIL(3)],
    prep: [st('Toss the okra in buttermilk, then in the mixed cornmeal, flour, salt and cayenne.')],
    fry: [heatOil(375, '1 inch'), st('Fry in batches, stirring once.', 'high 3m #Fry', 'Golden and crunchy.')],
    what: 'okra', air: { temp: 400, min: 12 },
  },
  {
    id: 'fried-green-tomatoes', name: 'Fried green tomatoes', cuisine: 'Southern', serves: 3, min: 25, cats: ['snacks'], veg: true,
    ing: ['3 green-tomato, sliced ⅓ inch thick', '½ cup flour', '2 eggs', '¾ cup cornmeal', '½ cup panko', '1 tsp salt', '½ tsp pepper', OIL(1), '⅓ cup ranch-dressing'],
    prep: [st('Salt the tomato slices and let them sit 10 minutes, then pat dry.', '10m #Salt'), DREDGE3('tomato', 'cornmeal and panko')],
    fry: [st('Heat ½ inch of oil in a large skillet over medium-high heat. Fry the slices in one layer, turning once.', 'medhigh 5m #Fry', 'Golden on both sides.')],
    what: 'tomatoes', serve: 'Serve with ranch.', pan: true,
  },
  {
    id: 'latkes', name: 'Crispy potato latkes', cuisine: 'Jewish', serves: 4, min: 40, cats: ['snacks', 'breakfast'], veg: true,
    ing: ['2 potato', '½ onion', '1 egg', '3 tbsp flour', '1 tsp salt', '½ cup vegetable-oil', '½ cup sour-cream', '½ cup jam=applesauce or jam'],
    prep: [st('Grate the potatoes and onion on the large holes of a box grater. Wrap in a clean towel and squeeze out as much liquid as you can.', '', '', 'Squeezing hard is the secret to crispy latkes.'), st('Mix in the egg, flour and salt.')],
    fry: [st('Heat the oil in a large skillet over medium-high heat. Drop in ¼-cup mounds and flatten them. Fry, turning once.', 'medhigh 8m #Latkes', 'Deep golden and crisp at the edges.')],
    what: 'latkes', serve: 'Serve with sour cream and applesauce.', pan: true,
  },
  {
    id: 'scotch-eggs', name: 'Scotch eggs', cuisine: 'British', serves: 4, min: 45, cats: ['snacks', 'breakfast'],
    ing: ['5 eggs', '1 lb breakfast-sausage', '½ cup flour', '1 cup panko', OIL(4), '3 tbsp whole-grain-mustard'],
    prep: [st('Boil 4 eggs for 7 minutes, then cool in ice water and peel.', 'high 7m #Eggs'), st('Divide the sausage into 4, flatten each into a patty, and wrap it around a peeled egg, sealing the seams.'), st('Roll in flour, then the 5th egg (beaten), then panko.')],
    fry: [heatOil(350, '2 inches'), st('Fry 2 at a time, turning.', 'medhigh 7m #Fry', 'Deep golden and the sausage reads 160°F.')],
    what: 'scotch eggs', serve: 'Halve and serve with grainy mustard.', air: { temp: 380, min: 14 },
  },
];

const AIR_NAME = (n) => `Air-fryer ${n.charAt(0).toLowerCase()}${n.slice(1)}`;

function build(x, air) {
  const steps = [...x.prep];
  let ing = [...x.ing];
  const eq = new Set(['Cutting board and knife', ...(x.eq || [])]);
  if (air) {
    ing = ing.filter((i) => !/for frying/.test(i));
    ing.push('cooking-spray=cooking spray or oil spray');
    steps.push(st(`Preheat the air fryer to ${air.temp}°F for 3 minutes.`));
    steps.push(st(`Spray the basket, add the ${x.what} in one layer with space around each piece, and spray the tops well with oil. ${air.note || ''}Cook in batches.`));
    const half = Math.round(air.min / 2);
    steps.push(st('Air fry, then flip and spray the other side.', `${half}m #Air fry`));
    steps.push(st('Air fry the second side.', `${air.min - half}m #Air fry`, 'Golden and crisp all over. Meat reads 165°F (pork 145°F).'));
    for (const s of x.fry.slice(1)) if (/sauce|toss|ladle|bake|spaghetti/i.test(s.text)) steps.push(s);
    eq.add('Air fryer').add('Tongs');
  } else {
    steps.push(...x.fry);
    if (!x.pan) {
      steps.push(drain(x.what));
      FRY_EQ.forEach((e) => eq.add(e));
    } else eq.add('Large skillet').add('Tongs');
  }
  if (x.serve) steps.push(st(x.serve));
  if (!air && !x.pan) steps.push(cool);
  return make({
    id: `fry-${x.id}${air ? '-air' : ''}`,
    name: air ? AIR_NAME(x.name) : x.name,
    blurb: air ? `All the crunch of ${x.name.toLowerCase()} with a spray of oil instead of a pot of it.` : x.blurb || `${x.name}, made step by step with a safe, simple frying setup.`,
    cuisine: x.cuisine,
    cats: [...(x.cats || []), ...(air ? ['air-fryer'] : [])],
    servings: x.serves,
    minutes: x.min - (air ? 5 : 0),
    ing,
    steps,
    equipment: [...eq],
    fried: !air,
    coated: true,
    sweet: x.sweet,
    noSteak: x.noSteak,
    store: air ? { prep: 'good', fridge: 3, freeze: 1, reheat: 'Reheat in the air fryer at 400°F for 4 minutes to re-crisp.' } : undefined,
  });
}

export function buildFried() {
  const out = [];
  for (const x of [...ITEMS, ...SIMPLE]) {
    out.push(build(x, null));
    if (x.air) out.push(build(x, x.air));
  }
  return out;
}
