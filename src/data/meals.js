// High-protein, whole-food meal templates. Cooking fats are olive oil, avocado oil or butter.
// prep: quick (<10 min), batch (cook once, eat several times), out (ordering at a restaurant).
const M = (id, name, prep, minutes, kcal, p, c, f, tags, ingredients, how) => ({ id, name, prep, minutes, kcal, p, c, f, tags, ingredients, how });

export const MEALS = [
  M('yogurt-bowl', 'Greek yogurt power bowl', 'quick', 5, 420, 35, 40, 13, ['vegetarian', 'gluten-free'], ['250 g plain 2% Greek yogurt', '1 cup mixed berries', '1 tsp honey', '1 tbsp chia seeds', '10 g walnuts'], 'Layer yogurt, berries and seeds; drizzle honey.'),
  M('egg-scramble', 'Egg and veggie scramble with sourdough', 'quick', 10, 440, 34, 30, 19, ['vegetarian'], ['3 eggs', '3 egg whites', '1 handful spinach', '1/2 bell pepper', '1 slice sourdough', '1 tsp butter'], 'Sauté veg in butter, add eggs, scramble softly; toast the bread.'),
  M('cottage-plate', 'Cottage cheese and fruit plate', 'quick', 3, 350, 30, 28, 12, ['vegetarian', 'gluten-free'], ['1 cup low-fat cottage cheese', '1 cup pineapple', '15 g almonds'], 'Plate it and go.'),
  M('tuna-wrap', 'Tuna yogurt wrap', 'quick', 7, 430, 40, 35, 12, [], ['1 can tuna in water', '3 tbsp Greek yogurt', '1 whole wheat wrap', 'Mixed greens', 'Lemon, pepper, dill'], 'Mix tuna with yogurt and lemon, wrap with greens.'),
  M('shake-pb', 'Banana peanut butter protein shake', 'quick', 3, 450, 35, 45, 15, ['vegetarian', 'gluten-free'], ['1 scoop whey protein', '1 banana', '1 tbsp natural peanut butter', '300 ml milk', 'Ice'], 'Blend everything for 30 seconds.'),
  M('rotisserie-plate', 'Rotisserie chicken plate', 'quick', 8, 500, 50, 30, 18, ['dairy-free', 'gluten-free'], ['200 g rotisserie chicken (skin off)', '1 microwave rice cup', 'Bagged salad', '1 tsp olive oil + lemon'], 'Shred chicken, warm rice, toss salad with oil and lemon.'),
  M('chicken-rice', 'Chicken, rice and broccoli bowls', 'batch', 35, 560, 50, 55, 13, ['dairy-free', 'gluten-free'], ['170 g chicken breast per bowl', '1 cup cooked jasmine rice', '1.5 cups broccoli', '1 tsp olive oil', 'Garlic, paprika, salt'], 'Roast seasoned chicken and broccoli at 425°F for 20 min; portion with rice into 4 containers.'),
  M('turkey-chili', 'Lean turkey chili', 'batch', 40, 480, 42, 40, 14, ['dairy-free', 'gluten-free'], ['150 g 93% lean ground turkey per serving', '1/2 cup kidney beans', '1/2 cup crushed tomatoes', 'Onion, peppers', 'Chili spices', '1 tsp olive oil'], 'Brown turkey with onion, add everything else, simmer 25 min. Freezes well.'),
  M('salmon-potato', 'Salmon, potatoes and asparagus', 'batch', 30, 600, 42, 45, 26, ['dairy-free', 'gluten-free'], ['170 g salmon fillet', '200 g baby potatoes', '1 bunch asparagus', '1 tsp olive oil', 'Lemon, dill'], 'Roast potatoes 15 min, add salmon and asparagus for 12 more at 425°F.'),
  M('steak-sweet-potato', 'Sirloin and sweet potato', 'batch', 30, 620, 50, 50, 22, ['dairy-free', 'gluten-free'], ['170 g sirloin', '1 medium sweet potato', 'Green beans', '1 tsp butter'], 'Bake sweet potato, sear steak 3–4 min per side, steam green beans.'),
  M('overnight-oats', 'Overnight protein oats', 'batch', 5, 480, 38, 60, 9, ['vegetarian'], ['50 g rolled oats', '1 scoop whey protein', '200 ml milk', '1/2 banana', 'Cinnamon'], 'Stir together in a jar the night before; make 3 jars at once.'),
  M('egg-muffins', 'Egg muffin cups (3)', 'batch', 25, 300, 24, 6, 20, ['vegetarian', 'gluten-free'], ['3 eggs per serving', 'Spinach, peppers, onion', '20 g feta', 'Butter for the tin'], 'Whisk, pour into a muffin tin, bake 20 min at 375°F. Keeps 4 days.'),
  M('shrimp-stirfry', 'Shrimp stir-fry with rice noodles', 'batch', 20, 520, 40, 60, 12, ['dairy-free', 'gluten-free'], ['200 g shrimp', '60 g rice noodles (dry)', 'Stir-fry vegetables', '1 tbsp tamari', '1 tsp avocado oil', 'Ginger, garlic'], 'Cook noodles; stir-fry shrimp and veg in avocado oil, toss with tamari.'),
  M('fajita-bowl', 'Chicken fajita bowl', 'batch', 25, 540, 48, 45, 18, ['dairy-free', 'gluten-free'], ['170 g chicken thigh (skinless)', 'Peppers and onions', '1/2 cup black beans', '1/2 cup rice', 'Salsa, lime', '1 tsp avocado oil'], 'Sear sliced chicken and veg with fajita spices; build bowls.'),
  M('lentil-quinoa', 'Lentil and quinoa power bowl', 'batch', 30, 520, 28, 75, 12, ['vegan', 'vegetarian', 'dairy-free', 'gluten-free'], ['1/2 cup cooked lentils', '1/2 cup cooked quinoa', 'Roasted vegetables', '1 tbsp tahini', 'Lemon'], 'Cook lentils and quinoa together, roast veg, dress with tahini and lemon.'),
  M('tofu-scramble', 'Tofu scramble', 'quick', 10, 380, 30, 18, 20, ['vegan', 'vegetarian', 'dairy-free', 'gluten-free'], ['300 g firm tofu', 'Spinach, tomatoes', 'Turmeric, nutritional yeast', '1 tsp olive oil'], 'Crumble tofu into a hot pan with oil and spices, fold in veg.'),
  M('out-burrito-bowl', 'Burrito bowl, double chicken', 'out', 10, 720, 75, 70, 18, ['gluten-free'], ['Double chicken', 'Rice (half portion if cutting)', 'Fajita veggies', 'Fresh salsa', 'Lettuce'], 'Skip the chips and sour cream; add hot salsa for flavor.'),
  M('out-chicken-salad', 'Grilled chicken salad, dressing on the side', 'out', 10, 450, 45, 15, 22, ['gluten-free'], ['Grilled chicken', 'Greens and vegetables', 'Vinaigrette on the side'], 'Ask for olive oil and vinegar if the dressings use soybean oil.'),
  M('out-burger-wrap', 'Lettuce-wrap burger and side salad', 'out', 10, 600, 40, 12, 42, ['gluten-free'], ['Beef patty', 'Lettuce wrap', 'Side salad instead of fries'], 'Ask for it cooked in butter or on the grill, not the fryer.'),
  M('out-sushi', 'Sashimi, edamame and one roll', 'out', 10, 550, 45, 60, 12, ['dairy-free'], ['8 pieces sashimi', 'Edamame', '1 simple roll (no tempura)'], 'Skip tempura and creamy sauces; low-sodium soy if available.'),
  M('out-poke', 'Poke bowl, double fish', 'out', 10, 560, 45, 55, 16, ['dairy-free'], ['Double tuna or salmon', 'Half rice, half greens', 'Cucumber, edamame, seaweed', 'Light ponzu'], 'Go easy on spicy mayo; choose ponzu or ginger dressing.'),
  M('out-steakhouse', 'Sirloin, baked potato and vegetables', 'out', 10, 750, 60, 55, 30, ['gluten-free'], ['8 oz sirloin', 'Plain baked potato', 'Steamed vegetables'], 'Butter on the side; double the vegetables.'),
];

export const PREP_FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'quick', label: '<10 min' },
  { key: 'batch', label: 'Batch prep' },
  { key: 'out', label: 'Eating out' },
];

export const DIET_FILTERS = [
  { key: 'vegetarian', label: 'Vegetarian' },
  { key: 'vegan', label: 'Vegan' },
  { key: 'dairy-free', label: 'Dairy-free' },
  { key: 'gluten-free', label: 'Gluten-free' },
];
