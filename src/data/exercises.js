// APEX OS exercise library.
// E(id, name, primary, secondary, equipment, pattern[:prop[:mod]], flags, setup, tip)
//   equipment: '+' joins items that are all required, '|' offers alternatives, '' = none
//   flags: C/I = compound/isolation, digit = priority (3 = main lift), B = bodyweight reps,
//          T = timed hold, K = cardio, U = one side at a time

import { gymEquipmentSet } from './gyms.js';

export const MUSCLES = {
  chest: { label: 'Chest', group: 'Chest', window: 72 },
  back: { label: 'Back', group: 'Back', window: 72 },
  shoulders: { label: 'Shoulders', group: 'Shoulders', window: 48 },
  biceps: { label: 'Biceps', group: 'Arms', window: 48 },
  triceps: { label: 'Triceps', group: 'Arms', window: 48 },
  core: { label: 'Core', group: 'Core', window: 48 },
  glutes: { label: 'Glutes', group: 'Glutes', window: 72 },
  quads: { label: 'Quads', group: 'Quads', window: 72 },
  hamstrings: { label: 'Hamstrings', group: 'Hamstrings', window: 72 },
  calves: { label: 'Calves', group: 'Calves', window: 48 },
};

export const MUSCLE_GROUPS = ['Chest', 'Back', 'Shoulders', 'Arms', 'Core', 'Glutes', 'Quads', 'Hamstrings', 'Calves'];

const LOAD_BY_EQUIP = {
  barbell: 'bar', ezbar: 'bar', trapbar: 'bar', smith: 'bar', safetybar: 'bar', swissbar: 'bar',
  dumbbells: 'db', kettlebells: 'kb', bands: 'band',
};

function E(id, name, primary, secondary, equip, anim, flags, setup, tip) {
  const [pattern, prop = '', mod = ''] = anim.split(':');
  const equipGroups = equip ? equip.split('+').map((g) => g.split('|')) : [];
  const first = equipGroups[0]?.[0];
  const B = flags.includes('B');
  const T = flags.includes('T');
  const K = flags.includes('K');
  return {
    id,
    name,
    primary: primary.split(',').filter(Boolean),
    secondary: secondary ? secondary.split(',').filter(Boolean) : [],
    equip: equipGroups,
    pattern,
    prop,
    mod,
    compound: flags.includes('C'),
    rank: Number((flags.match(/\d/) || ['1'])[0]),
    mode: K ? 'cardio' : T ? 'time' : B ? 'reps' : 'weight',
    unilateral: flags.includes('U'),
    load: B || !first ? 'bw' : LOAD_BY_EQUIP[first] || 'stack',
    setup,
    tip,
  };
}

export const EXERCISES = [
  // ---------------- Chest ----------------
  E('bb-bench', 'Barbell bench press', 'chest', 'triceps,shoulders', 'barbell+bench+rack', 'bench:bar', 'C3', 'Lie with your eyes under the bar, feet flat, shoulder blades squeezed together.', 'Lower to mid-chest, then press up and slightly back over your shoulders.'),
  E('bb-incline', 'Incline barbell bench press', 'chest', 'shoulders,triceps', 'barbell+bench+rack', 'incline:bar', 'C3', 'Set the bench to about 30 degrees and lie with your eyes under the bar.', 'Touch just below the collarbone; keep your wrists stacked over your elbows.'),
  E('bb-decline', 'Decline barbell press', 'chest', 'triceps', 'barbell+bench+rack', 'bench:bar', 'C2', 'Set the bench to a slight decline and hook your legs under the pads.', 'Lower to the lower chest with control.'),
  E('cg-bench', 'Close-grip bench press', 'triceps', 'chest,shoulders', 'barbell+bench+rack', 'bench:bar', 'C2', 'Grip just inside shoulder width.', 'Keep your elbows tucked close to your sides the whole rep.'),
  E('db-bench', 'Dumbbell bench press', 'chest', 'triceps,shoulders', 'dumbbells+bench', 'bench:db', 'C3', 'Sit with the dumbbells on your knees, then kick them up as you lie back.', 'Lower until you feel a stretch across the chest; press and bring them slightly together.'),
  E('db-incline', 'Incline dumbbell press', 'chest', 'shoulders,triceps', 'dumbbells+bench', 'incline:db', 'C3', 'Set the bench to 30 degrees and kick the dumbbells up from your knees.', 'Press up in a slight arc so the dumbbells finish over your upper chest.'),
  E('db-floor-press', 'Dumbbell floor press', 'chest', 'triceps', 'dumbbells', 'bench:db:floor', 'C2', 'Lie on the floor with knees bent and dumbbells over your chest.', 'Pause when your upper arms touch the floor, then press.'),
  E('db-squeeze', 'Dumbbell squeeze press', 'chest', 'triceps', 'dumbbells+bench', 'bench:db', 'C1', 'Lie flat and press the dumbbells hard into each other over your chest.', 'Keep squeezing them together the entire rep.'),
  E('db-fly', 'Dumbbell fly', 'chest', 'shoulders', 'dumbbells+bench', 'fly:db', 'I1', 'Lie flat with dumbbells over your chest, palms facing each other.', 'Keep a soft bend in the elbows and open wide until you feel a stretch.'),
  E('db-incline-fly', 'Incline dumbbell fly', 'chest', 'shoulders', 'dumbbells+bench', 'fly:db:incline', 'I1', 'Set the bench to 30 degrees with the dumbbells over your upper chest.', 'Lower in a wide arc; stop when your elbows reach bench level.'),
  E('cable-fly', 'Cable crossover', 'chest', 'shoulders', 'cable', 'cablefly:cable', 'I2', 'Set both pulleys high, step forward into a split stance.', 'Bring your hands together in front of your lower chest and squeeze.'),
  E('low-cable-fly', 'Low-to-high cable fly', 'chest', 'shoulders', 'cable', 'cablefly:cable:low', 'I1', 'Set both pulleys low and stand in the middle.', 'Sweep your hands up and together to shoulder height.'),
  E('single-cable-fly', 'Single-arm cable fly', 'chest', 'shoulders', 'cable', 'cablefly:cable', 'I1U', 'Set one pulley at chest height and stand side-on to it.', 'Sweep across your body without twisting your torso.'),
  E('band-fly', 'Band chest fly', 'chest', 'shoulders', 'bands', 'cablefly:band', 'I1', 'Anchor a band behind you at chest height and hold each end.', 'Bring your hands together in front of your chest and pause.'),
  E('pec-deck', 'Pec deck fly', 'chest', 'shoulders', 'pecdeck', 'fly:machine:seated', 'I2', 'Adjust the seat so the handles line up with your mid-chest.', 'Bring the handles together slowly, squeeze for a second, return with control.'),
  E('machine-press', 'Machine chest press', 'chest', 'triceps,shoulders', 'chestpress', 'cablepress:machine:seated', 'C2', 'Set the seat so the handles line up with your mid-chest.', 'Press without locking your elbows hard; keep your back on the pad.'),
  E('machine-incline', 'Incline machine press', 'chest', 'shoulders,triceps', 'chestpress', 'cablepress:machine:seated', 'C2', 'Lower the seat so the handles line up with your upper chest.', 'Drive through your palms and keep your shoulders down.'),
  E('smith-bench', 'Smith machine bench press', 'chest', 'triceps,shoulders', 'smith+bench', 'bench:bar', 'C2', 'Position the bench so the bar lowers to your mid-chest.', 'Unhook with a twist of the wrists; lower under control.'),
  E('smith-incline', 'Smith machine incline press', 'chest', 'shoulders,triceps', 'smith+bench', 'incline:bar', 'C2', 'Set the bench at 30 degrees under the bar so it lowers to your upper chest.', 'Keep your shoulder blades pinned back.'),
  E('cable-press', 'Standing cable chest press', 'chest', 'triceps,shoulders', 'cable', 'cablepress:cable', 'C1', 'Set the pulleys at chest height and stand in a split stance facing away.', 'Press forward and slightly together, keeping your core braced.'),
  E('band-press', 'Band chest press', 'chest', 'triceps', 'bands', 'cablepress:band', 'C1', 'Anchor a band behind you at chest height.', 'Press straight out and control the band back.'),
  E('db-pullover', 'Dumbbell pullover', 'chest', 'back,triceps', 'dumbbells+bench', 'pullover:db', 'I1', 'Lie across or along the bench holding one dumbbell over your chest with both hands.', 'Lower behind your head with slightly bent arms until you feel a stretch.'),
  E('pushup', 'Push-up', 'chest', 'triceps,shoulders,core', '', 'pushup', 'C2B', 'Hands just wider than shoulders, body in a straight line from head to heels.', 'Lower until your chest is a fist from the floor; keep elbows at about 45 degrees.'),
  E('incline-pushup', 'Incline push-up', 'chest', 'triceps', '', 'pushup:none:incline', 'C1B', 'Place your hands on a bench, counter or wall.', 'The higher your hands, the easier it gets.'),
  E('decline-pushup', 'Decline push-up', 'chest', 'shoulders,triceps', '', 'pushup:none:decline', 'C2B', 'Put your feet on a bench or step, hands on the floor.', 'Keep your hips in line; don’t let them sag.'),
  E('diamond-pushup', 'Diamond push-up', 'triceps', 'chest', '', 'pushup', 'C1B', 'Make a diamond with your thumbs and index fingers under your chest.', 'Keep your elbows close to your ribs.'),
  E('plyo-pushup', 'Plyometric push-up', 'chest', 'triceps,shoulders', '', 'pushup', 'C1B', 'Start in a push-up position.', 'Push hard enough for your hands to leave the floor; land softly.'),
  E('weighted-pushup', 'Weighted push-up', 'chest', 'triceps,shoulders', 'dumbbells', 'pushup', 'C2', 'Have a partner place a plate on your upper back, or wear a vest.', 'Same form as a push-up: straight line, full range.'),
  E('chest-dip', 'Chest dip', 'chest', 'triceps,shoulders', 'dipbars', 'dip::lean', 'C2B', 'Grip the bars, lean your torso forward slightly.', 'Lower until your shoulders are just below your elbows.'),
  E('kb-floor-press', 'Kettlebell floor press', 'chest', 'triceps', 'kettlebells', 'bench:kb:floor', 'C1U', 'Lie on the floor with one kettlebell resting on your forearm.', 'Press straight up and keep the wrist stacked.'),

  // ---------------- Back ----------------
  E('deadlift', 'Barbell deadlift', 'back,hamstrings,glutes', 'core,quads', 'barbell', 'hinge:bar', 'C3', 'Stand with mid-foot under the bar, grip just outside your legs.', 'Push the floor away and keep the bar dragging up your legs.'),
  E('sumo-deadlift', 'Sumo deadlift', 'glutes,quads,back', 'hamstrings', 'barbell', 'hinge:bar:sumo', 'C3', 'Take a wide stance with toes turned out, grip inside your knees.', 'Spread the floor with your feet and keep your chest tall.'),
  E('trapbar-dl', 'Trap bar deadlift', 'glutes,quads', 'back,hamstrings', 'trapbar', 'hinge:trap', 'C3', 'Stand in the center of the trap bar and grip the handles.', 'Drive up through your whole foot; stand tall at the top.'),
  E('snatch-grip-dl', 'Snatch-grip deadlift', 'back,hamstrings', 'glutes', 'barbell', 'hinge:bar', 'C2', 'Take a very wide grip with the bar over mid-foot.', 'Keep your hips low and your chest up off the floor.'),
  E('rack-pull', 'Rack pull', 'back', 'glutes,hamstrings', 'barbell+rack', 'hinge:bar:rack', 'C2', 'Set the bar on the pins just below your knees.', 'Lock out by squeezing your glutes, not leaning back.'),
  E('db-deadlift', 'Dumbbell deadlift', 'glutes,hamstrings', 'back', 'dumbbells', 'hinge:db', 'C2', 'Stand with dumbbells at your sides.', 'Sit your hips back and down; stand tall at the top.'),
  E('kb-deadlift', 'Kettlebell deadlift', 'glutes,hamstrings', 'back', 'kettlebells', 'hinge:kb', 'C1', 'Stand over a kettlebell with it between your feet.', 'Hinge, grip, and stand up by driving your hips forward.'),
  E('bb-row', 'Barbell bent-over row', 'back', 'biceps,shoulders', 'barbell', 'row:bar', 'C3', 'Hinge until your torso is about 45 degrees, bar hanging at arm’s length.', 'Pull the bar to your lower ribs and squeeze your shoulder blades.'),
  E('pendlay-row', 'Pendlay row', 'back', 'biceps', 'barbell', 'row:bar:flat', 'C2', 'Torso parallel to the floor, bar resting on the floor.', 'Explode the bar to your chest, then return it to the floor each rep.'),
  E('seal-row', 'Seal row', 'back', 'biceps', 'barbell+bench', 'row:bar:chest', 'C2', 'Lie face down on a raised bench with the bar below you.', 'Pull to the bench without lifting your chest.'),
  E('tbar-row', 'T-bar row', 'back', 'biceps', 'barbell|tbar|landmine', 'row:bar', 'C2', 'Wedge one end of a barbell into a corner and straddle the other end.', 'Pull the handle to your chest, keeping your back flat.'),
  E('meadows-row', 'Meadows row', 'back', 'biceps', 'barbell', 'row:bar:one', 'C1U', 'Stand side-on to a landmine bar and grip the sleeve overhand.', 'Drive your elbow up and back toward your hip.'),
  E('db-row', 'One-arm dumbbell row', 'back', 'biceps', 'dumbbells+bench', 'row:db:one', 'C2U', 'Brace one hand and knee on a bench, dumbbell hanging below your shoulder.', 'Pull the dumbbell toward your hip, not your armpit.'),
  E('db-row-2', 'Two-dumbbell bent-over row', 'back', 'biceps', 'dumbbells', 'row:db', 'C2', 'Hinge to about 45 degrees with a dumbbell in each hand.', 'Row both to your lower ribs and pause.'),
  E('chest-supported-row', 'Chest-supported dumbbell row', 'back', 'biceps,shoulders', 'dumbbells+bench', 'row:db:chest', 'C2', 'Lie face down on an incline bench with dumbbells hanging.', 'Row without lifting your chest off the pad.'),
  E('kb-row', 'Kettlebell row', 'back', 'biceps', 'kettlebells', 'row:kb:one', 'C1U', 'Split stance, one hand on your knee, kettlebell hanging.', 'Row to your hip and keep your shoulders square.'),
  E('smith-row', 'Smith machine row', 'back', 'biceps', 'smith', 'row:bar', 'C1', 'Set the bar at knee height and hinge to 45 degrees.', 'Pull to your lower ribs and squeeze.'),
  E('seated-cable-row', 'Seated cable row', 'back', 'biceps', 'cable|cablerow', 'seatedrow:cable', 'C2', 'Sit with feet on the platform and a slight knee bend.', 'Pull the handle to your stomach; keep your torso still.'),
  E('single-cable-row', 'Single-arm cable row', 'back', 'biceps', 'cable', 'seatedrow:cable:one', 'C1U', 'Set the pulley at chest height and take a split stance.', 'Pull your elbow past your ribs; allow a slight rotation at the end.'),
  E('band-row', 'Band row', 'back', 'biceps', 'bands', 'seatedrow:band', 'C1', 'Anchor a band at chest height and step back until it is taut.', 'Pull your hands to your ribs and squeeze your shoulder blades.'),
  E('inverted-row', 'Inverted row', 'back', 'biceps,core', 'barbell+rack|smith', 'invrow', 'C2B', 'Set a bar at hip height and hang underneath with straight legs.', 'Pull your chest to the bar with a rigid body.'),
  E('pullup', 'Pull-up', 'back', 'biceps', 'pullupbar', 'pullup', 'C3B', 'Hang with an overhand grip a bit wider than your shoulders.', 'Pull your chest toward the bar; lower all the way to a dead hang.'),
  E('chinup', 'Chin-up', 'back', 'biceps', 'pullupbar', 'pullup:none:under', 'C3B', 'Hang with an underhand grip at shoulder width.', 'Drive your elbows down to your ribs until your chin clears the bar.'),
  E('neutral-pullup', 'Neutral-grip pull-up', 'back', 'biceps', 'pullupbar', 'pullup', 'C2B', 'Grip the parallel handles with palms facing each other.', 'Pull until your chin passes the handles.'),
  E('weighted-pullup', 'Weighted pull-up', 'back', 'biceps', 'pullupbar+dumbbells|dipbelt|weightvest', 'pullup', 'C3', 'Hold a dumbbell between your feet or wear a dip belt.', 'Same full range as a regular pull-up.'),
  E('lat-pulldown', 'Lat pulldown', 'back', 'biceps', 'pulldown', 'pulldown:machine', 'C3', 'Lock your thighs under the pads, grip a bit wider than your shoulders.', 'Pull the bar to your upper chest, leaning back only slightly.'),
  E('wide-pulldown', 'Wide-grip pulldown', 'back', 'biceps', 'pulldown', 'pulldown:machine', 'C2', 'Take a wide overhand grip near the ends of the bar.', 'Lead with your elbows driving down and out.'),
  E('cg-pulldown', 'Close-grip pulldown', 'back', 'biceps', 'pulldown', 'pulldown:machine', 'C2', 'Use a V-handle or close neutral grip.', 'Pull to your upper chest and keep your elbows close.'),
  E('single-pulldown', 'Single-arm lat pulldown', 'back', 'biceps', 'cable', 'pulldown:cable:one', 'I1U', 'Set a single handle high and kneel or sit under it.', 'Pull your elbow down to your hip.'),
  E('band-pulldown', 'Band lat pulldown', 'back', 'biceps', 'bands', 'pulldown:band', 'C1', 'Anchor a band high and kneel facing it.', 'Pull your hands to your shoulders, elbows to your ribs.'),
  E('straight-arm-pulldown', 'Straight-arm pulldown', 'back', 'core', 'cable', 'straightarm:cable', 'I1', 'Set a bar or rope high, step back and hinge slightly.', 'Keep your arms straight and sweep the handle to your thighs.'),
  E('bb-shrug', 'Barbell shrug', 'back', '', 'barbell', 'shrug:bar', 'I1', 'Hold the bar at arm’s length in front of your thighs.', 'Lift your shoulders straight up toward your ears and pause.'),
  E('db-shrug', 'Dumbbell shrug', 'back', '', 'dumbbells', 'shrug:db', 'I1', 'Hold dumbbells at your sides.', 'Shrug straight up, not in circles.'),
  E('trapbar-shrug', 'Trap bar shrug', 'back', '', 'trapbar', 'shrug:trap', 'I1', 'Stand inside the trap bar holding the handles.', 'Shrug up and hold for a second at the top.'),
  E('cable-shrug', 'Cable shrug', 'back', '', 'cable', 'shrug:cable', 'I1', 'Stand between low pulleys or hold a bar attached low.', 'Pause at the top for a full squeeze.'),
  E('back-ext', 'Back extension', 'back', 'glutes,hamstrings', 'hyperext|backextmachine', 'backext', 'I1B', 'Set the pad just below your hip bones and hook your heels.', 'Lower with a flat back, rise until your body forms a straight line.'),
  E('good-morning', 'Good morning', 'hamstrings', 'back,glutes', 'barbell+rack', 'rdl:barback', 'C2', 'Rest the bar on your upper back as for a squat.', 'Push your hips back with soft knees until your torso is near parallel.'),

  // ---------------- Shoulders ----------------
  E('ohp', 'Standing overhead press', 'shoulders', 'triceps,core', 'barbell+rack', 'ohp:bar', 'C3', 'Take the bar from the rack at collarbone height, grip just outside your shoulders.', 'Press straight up and move your head through once the bar passes your forehead.'),
  E('push-press', 'Push press', 'shoulders', 'triceps,quads', 'barbell+rack', 'ohp:bar:dip', 'C2', 'Start like an overhead press, feet hip-width.', 'Dip a few inches at the knees, then drive the bar up with your legs and arms.'),
  E('seated-db-press', 'Seated dumbbell shoulder press', 'shoulders', 'triceps', 'dumbbells+bench', 'ohp:db:seated', 'C3', 'Set the bench upright and start with dumbbells at ear height.', 'Press up until your arms are straight; don’t let your back arch.'),
  E('db-ohp', 'Standing dumbbell press', 'shoulders', 'triceps,core', 'dumbbells', 'ohp:db', 'C2', 'Stand tall with dumbbells at shoulder height.', 'Squeeze your glutes so your lower back doesn’t arch.'),
  E('arnold-press', 'Arnold press', 'shoulders', 'triceps', 'dumbbells+bench', 'ohp:db:seated', 'C2', 'Start with dumbbells in front of your face, palms toward you.', 'Rotate your palms forward as you press up.'),
  E('machine-shoulder', 'Machine shoulder press', 'shoulders', 'triceps', 'shoulderpress', 'ohp:machine:seated', 'C2', 'Set the seat so the handles start at shoulder height.', 'Press up smoothly; stop just short of locking out.'),
  E('smith-ohp', 'Smith machine shoulder press', 'shoulders', 'triceps', 'smith+bench', 'ohp:bar:seated', 'C2', 'Place an upright bench under the bar so it lowers to your chin.', 'Keep your back against the pad.'),
  E('landmine-press', 'Landmine press', 'shoulders', 'chest,triceps', 'barbell|landmine', 'ohp:bar:one', 'C2U', 'Wedge one end of the bar in a corner; hold the other end at your shoulder.', 'Press up and forward in an arc.'),
  E('kb-press', 'Kettlebell overhead press', 'shoulders', 'triceps,core', 'kettlebells', 'ohp:kb:one', 'C1U', 'Clean the kettlebell to the rack position at your shoulder.', 'Press straight up with your wrist stacked over your elbow.'),
  E('pike-pushup', 'Pike push-up', 'shoulders', 'triceps', '', 'pike', 'C2B', 'Start in a downward-dog shape, hips high.', 'Lower the top of your head toward the floor between your hands.'),
  E('lateral-raise', 'Dumbbell lateral raise', 'shoulders', '', 'dumbbells', 'lateral:db', 'I2', 'Stand with dumbbells at your sides, slight bend in the elbows.', 'Raise out to the sides to shoulder height, leading with your elbows.'),
  E('seated-lateral', 'Seated lateral raise', 'shoulders', '', 'dumbbells+bench', 'lateral:db:seated', 'I1', 'Sit at the end of a bench with dumbbells at your sides.', 'Raise to shoulder height without swinging.'),
  E('cable-lateral', 'Cable lateral raise', 'shoulders', '', 'cable', 'lateral:cable:one', 'I2U', 'Set the pulley low and stand side-on, handle in the far hand.', 'Raise across and out to shoulder height.'),
  E('band-lateral', 'Band lateral raise', 'shoulders', '', 'bands', 'lateral:band', 'I1', 'Stand on the middle of a band, holding the ends.', 'Raise to shoulder height and lower slowly.'),
  E('front-raise', 'Dumbbell front raise', 'shoulders', '', 'dumbbells', 'frontraise:db', 'I1', 'Stand with dumbbells in front of your thighs.', 'Raise to eye level with straight arms; lower slowly.'),
  E('cable-front-raise', 'Cable front raise', 'shoulders', '', 'cable', 'frontraise:cable', 'I1', 'Face away from a low pulley with the handle between your legs.', 'Raise to shoulder height in front of you.'),
  E('rear-delt-fly', 'Bent-over rear delt fly', 'shoulders', 'back', 'dumbbells', 'reardelt:db', 'I1', 'Hinge forward until your torso is nearly parallel, dumbbells hanging.', 'Open your arms out to the sides, leading with your pinkies.'),
  E('reverse-pec-deck', 'Reverse pec deck', 'shoulders', 'back', 'pecdeck', 'reardelt:machine:seated', 'I2', 'Sit facing the pad with handles at shoulder height.', 'Sweep your arms back and pause when they line up with your body.'),
  E('cable-rear-delt', 'Cable rear delt fly', 'shoulders', 'back', 'cable', 'facepull:cable:fly', 'I1', 'Cross the cables at shoulder height, holding the opposite handles.', 'Pull your arms out wide in a reverse hug.'),
  E('prone-y-raise', 'Prone Y raise', 'shoulders', 'back', 'dumbbells+bench', 'reardelt:db:incline', 'I1', 'Lie chest-down on an incline bench with light dumbbells.', 'Raise your arms into a Y shape, thumbs up.'),
  E('upright-row', 'Barbell upright row', 'shoulders', 'back', 'barbell', 'upright:bar', 'C1', 'Hold the bar at shoulder width in front of your thighs.', 'Pull up to chest height, elbows leading above your hands.'),
  E('db-upright-row', 'Dumbbell upright row', 'shoulders', 'back', 'dumbbells', 'upright:db', 'C1', 'Hold dumbbells in front of your thighs.', 'Lift your elbows out and up to shoulder height.'),
  E('face-pull', 'Face pull', 'shoulders', 'back', 'cable', 'facepull:cable', 'I2', 'Set a rope at upper-chest height and grip with thumbs toward you.', 'Pull toward your forehead and spread the rope apart.'),
  E('band-face-pull', 'Band face pull', 'shoulders', 'back', 'bands', 'facepull:band', 'I1', 'Anchor a band at face height.', 'Pull to your forehead with your elbows high.'),
  E('band-pull-apart', 'Band pull-apart', 'shoulders', 'back', 'bands', 'facepull:band:apart', 'I1', 'Hold a band in front of you at shoulder height, arms straight.', 'Pull it apart until it touches your chest.'),

  // ---------------- Biceps ----------------
  E('bb-curl', 'Barbell curl', 'biceps', '', 'barbell', 'curl:bar', 'I2', 'Stand tall with an underhand grip at shoulder width.', 'Keep your elbows pinned at your sides; don’t swing.'),
  E('ez-curl', 'EZ-bar curl', 'biceps', '', 'ezbar', 'curl:bar', 'I2', 'Grip the angled part of the EZ bar.', 'Curl up, squeeze, and lower over 2–3 seconds.'),
  E('db-curl', 'Dumbbell curl', 'biceps', '', 'dumbbells', 'curl:db', 'I2', 'Stand with dumbbells at your sides, palms forward.', 'Turn your pinky up slightly at the top.'),
  E('hammer-curl', 'Hammer curl', 'biceps', '', 'dumbbells', 'curl:db', 'I2', 'Hold dumbbells with palms facing your body.', 'Keep the neutral grip all the way up.'),
  E('incline-curl', 'Incline dumbbell curl', 'biceps', '', 'dumbbells+bench', 'curl:db:incline', 'I1', 'Set the bench to about 50 degrees and let your arms hang straight down.', 'Curl without moving your upper arms forward.'),
  E('preacher-curl', 'Preacher curl', 'biceps', '', 'ezbar|dumbbells+preacher|bench', 'curl:bar:preacher', 'I1', 'Rest the backs of your arms on a preacher pad or incline bench back.', 'Lower until your arms are almost straight; don’t bounce.'),
  E('spider-curl', 'Spider curl', 'biceps', '', 'dumbbells+bench', 'curl:db:spider', 'I1', 'Lie chest-down on an incline bench, arms hanging straight.', 'Curl up and squeeze hard at the top.'),
  E('concentration-curl', 'Concentration curl', 'biceps', '', 'dumbbells+bench', 'curl:db:seated', 'I1U', 'Sit and brace your elbow against the inside of your thigh.', 'Curl slowly and keep your upper arm still.'),
  E('cable-curl', 'Cable curl', 'biceps', '', 'cable', 'curl:cable', 'I1', 'Attach a bar to a low pulley and stand facing it.', 'Keep tension on through the whole range.'),
  E('cable-hammer', 'Rope hammer curl', 'biceps', '', 'cable', 'curl:cable', 'I1', 'Attach a rope to a low pulley.', 'Curl with palms facing each other.'),
  E('bayesian-curl', 'Behind-the-body cable curl', 'biceps', '', 'cable', 'curl:cable:one', 'I1U', 'Face away from a low pulley so your arm starts slightly behind you.', 'Curl forward while keeping your elbow back.'),
  E('zottman-curl', 'Zottman curl', 'biceps', '', 'dumbbells', 'curl:db', 'I1', 'Curl up with palms facing up.', 'Rotate to palms down at the top and lower slowly.'),
  E('drag-curl', 'Drag curl', 'biceps', '', 'barbell', 'curl:bar:drag', 'I1', 'Hold the bar at your thighs with an underhand grip.', 'Drag the bar up your body, pulling your elbows back.'),
  E('reverse-curl', 'Reverse-grip curl', 'biceps', '', 'ezbar|barbell', 'curl:bar', 'I1', 'Grip the bar overhand at shoulder width.', 'Curl up without letting your wrists bend back.'),
  E('band-curl', 'Band curl', 'biceps', '', 'bands', 'curl:band', 'I1', 'Stand on the band holding the ends with palms up.', 'Curl and squeeze; lower slowly.'),
  E('kb-curl', 'Kettlebell curl', 'biceps', '', 'kettlebells', 'curl:kb', 'I1', 'Hold a kettlebell by the horns or handle.', 'Keep your elbows by your sides.'),

  // ---------------- Triceps ----------------
  E('rope-pushdown', 'Rope pushdown', 'triceps', '', 'cable', 'pushdown:cable', 'I2', 'Attach a rope high, elbows at your sides.', 'Push down and spread the rope apart at the bottom.'),
  E('bar-pushdown', 'Straight-bar pushdown', 'triceps', '', 'cable', 'pushdown:cable', 'I2', 'Attach a straight bar high and grip overhand.', 'Keep your elbows still; only your forearms move.'),
  E('single-pushdown', 'Single-arm pushdown', 'triceps', '', 'cable', 'pushdown:cable:one', 'I1U', 'Use a single handle set high.', 'Extend fully and pause at the bottom.'),
  E('band-pushdown', 'Band pushdown', 'triceps', '', 'bands', 'pushdown:band', 'I1', 'Anchor a band high.', 'Push down until your arms are straight.'),
  E('oh-cable-ext', 'Overhead cable extension', 'triceps', '', 'cable', 'ohext:cable', 'I2', 'Face away from a high pulley with a rope behind your head.', 'Extend forward and up until your arms are straight.'),
  E('db-oh-ext', 'Overhead dumbbell extension', 'triceps', '', 'dumbbells', 'ohext:db', 'I2', 'Hold one dumbbell overhead with both hands.', 'Lower behind your head, keeping your elbows pointed up.'),
  E('band-oh-ext', 'Band overhead extension', 'triceps', '', 'bands', 'ohext:band', 'I1', 'Stand on the band and hold it behind your head.', 'Extend straight overhead.'),
  E('skull-crusher', 'EZ-bar skull crusher', 'triceps', '', 'ezbar+bench', 'skull:bar', 'I2', 'Lie on a bench holding the bar over your chest.', 'Lower to just above your forehead by bending only at the elbows.'),
  E('db-skull', 'Dumbbell skull crusher', 'triceps', '', 'dumbbells+bench', 'skull:db', 'I1', 'Lie flat with dumbbells over your chest, palms facing each other.', 'Lower beside your head and extend back up.'),
  E('cg-db-press', 'Close-grip dumbbell press', 'triceps', 'chest', 'dumbbells+bench', 'bench:db', 'C1', 'Lie flat holding dumbbells pressed together.', 'Keep elbows tucked as you press.'),
  E('tricep-dip', 'Triceps dip', 'triceps', 'chest,shoulders', 'dipbars', 'dip', 'C2B', 'Support yourself on the bars with your torso upright.', 'Lower until your elbows reach 90 degrees.'),
  E('bench-dip', 'Bench dip', 'triceps', 'shoulders', 'bench|flatbench|box', 'benchdip', 'C1B', 'Hands on the edge of a bench behind you, legs out front.', 'Lower until your elbows are at 90 degrees.'),
  E('kickback', 'Dumbbell kickback', 'triceps', '', 'dumbbells', 'kickback:db', 'I1', 'Hinge forward with your upper arm parallel to the floor.', 'Extend your arm straight back and squeeze.'),
  E('cable-kickback', 'Cable triceps kickback', 'triceps', '', 'cable', 'kickback:cable:one', 'I1U', 'Set the pulley low and hinge forward.', 'Extend your arm straight back and hold briefly.'),

  // ---------------- Quads ----------------
  E('back-squat', 'Barbell back squat', 'quads', 'glutes,hamstrings,core', 'barbell+rack', 'squat:barback', 'C3', 'Bar on your upper back, feet shoulder-width, toes slightly out.', 'Sit down between your heels and keep your knees tracking over your toes.'),
  E('front-squat', 'Front squat', 'quads', 'glutes,core', 'barbell+rack', 'squat:barfront', 'C3', 'Rest the bar on the front of your shoulders, elbows high.', 'Stay upright and keep your elbows up the whole rep.'),
  E('pause-squat', 'Pause squat', 'quads', 'glutes,core', 'barbell+rack', 'squat:barback', 'C2', 'Set up like a back squat.', 'Hold 2 seconds at the bottom without relaxing.'),
  E('box-squat', 'Box squat', 'quads', 'glutes,hamstrings', 'barbell+rack+box', 'squat:barback', 'C2', 'Place a box behind you at about knee height.', 'Sit back onto the box under control, then stand.'),
  E('goblet-squat', 'Goblet squat', 'quads', 'glutes,core', 'dumbbells|kettlebells', 'squat:goblet', 'C2', 'Hold a dumbbell or kettlebell against your chest.', 'Push your knees out with your elbows at the bottom.'),
  E('heel-elevated-squat', 'Heels-elevated goblet squat', 'quads', 'glutes', 'dumbbells', 'squat:goblet', 'C2', 'Stand with your heels on a small plate or wedge.', 'Let your knees travel forward to load your quads.'),
  E('kb-front-squat', 'Kettlebell front squat', 'quads', 'glutes,core', 'kettlebells', 'squat:goblet', 'C1', 'Hold one or two kettlebells in the rack position.', 'Stay tall through your chest.'),
  E('db-squat', 'Dumbbell squat', 'quads', 'glutes', 'dumbbells', 'squat:db', 'C2', 'Hold dumbbells at your sides.', 'Keep your chest up and sit straight down.'),
  E('smith-squat', 'Smith machine squat', 'quads', 'glutes', 'smith', 'squat:barback', 'C2', 'Feet slightly in front of the bar line.', 'Control the descent; drive up through your midfoot.'),
  E('hack-squat', 'Hack squat', 'quads', 'glutes', 'hacksquat', 'squat:machine', 'C3', 'Shoulders under the pads, feet mid-platform.', 'Go as deep as you can while keeping your hips on the pad.'),
  E('leg-press', 'Leg press', 'quads', 'glutes,hamstrings', 'legpress', 'legpress:machine', 'C3', 'Feet shoulder-width in the middle of the platform.', 'Lower until your knees are near your chest without your lower back lifting.'),
  E('single-leg-press', 'Single-leg press', 'quads', 'glutes', 'legpress', 'legpress:machine:one', 'C1U', 'One foot centered on the platform.', 'Keep your knee in line with your toes.'),
  E('leg-ext', 'Leg extension', 'quads', '', 'legext', 'legext:machine', 'I2', 'Line your knee up with the machine’s pivot, pad on your lower shins.', 'Extend fully, squeeze, and lower slowly.'),
  E('bulgarian', 'Bulgarian split squat', 'quads', 'glutes', 'dumbbells+bench', 'splitsquat:db:rear', 'C3U', 'Rear foot on a bench, front foot far enough forward to sink straight down.', 'Drop your back knee toward the floor; keep your front heel down.'),
  E('split-squat', 'Split squat', 'quads', 'glutes', '', 'splitsquat', 'C2BU', 'Take a long stride stance with your back heel up.', 'Lower straight down until your back knee nearly touches.'),
  E('smith-split', 'Smith machine split squat', 'quads', 'glutes', 'smith', 'splitsquat:barback', 'C1U', 'Bar on your back, split stance under the bar.', 'Lower straight down and drive through the front heel.'),
  E('walking-lunge', 'Walking lunge', 'quads', 'glutes,hamstrings', 'dumbbells', 'lunge:db', 'C2U', 'Hold dumbbells at your sides with room to walk.', 'Step long and lower your back knee close to the floor.'),
  E('reverse-lunge', 'Reverse lunge', 'quads', 'glutes', 'dumbbells', 'lunge:db', 'C2U', 'Stand tall with dumbbells at your sides.', 'Step back and lower; push through the front heel to return.'),
  E('bw-lunge', 'Bodyweight lunge', 'quads', 'glutes', '', 'lunge', 'C1BU', 'Stand tall, hands on hips.', 'Step forward and lower both knees to 90 degrees.'),
  E('curtsy-lunge', 'Curtsy lunge', 'glutes', 'quads', 'dumbbells', 'lunge:db', 'C1U', 'Hold dumbbells at your sides.', 'Step back and across behind your front leg.'),
  E('lateral-lunge', 'Lateral lunge', 'quads', 'glutes', 'dumbbells', 'lunge:db:side', 'C1U', 'Stand with feet together holding a dumbbell at your chest.', 'Step wide to one side and sit into that hip, other leg straight.'),
  E('step-up', 'Step-up', 'quads', 'glutes', 'dumbbells+box', 'stepup:db', 'C2U', 'Stand facing a knee-height box with dumbbells at your sides.', 'Drive through the top foot; don’t push off the back leg.'),
  E('bw-squat', 'Air squat', 'quads', 'glutes', '', 'squat', 'C1B', 'Feet shoulder-width, arms forward for balance.', 'Squat until your hips are just below your knees.'),
  E('jump-squat', 'Jump squat', 'quads', 'glutes,calves', '', 'squat::jump', 'C1B', 'Feet shoulder-width.', 'Squat down, explode up, and land softly into the next rep.'),
  E('pistol-squat', 'Pistol squat', 'quads', 'glutes,core', '', 'squat::pistol', 'C1BU', 'Stand on one leg with the other leg held out in front.', 'Lower slowly onto one leg; hold a post if you need balance.'),
  E('cossack-squat', 'Cossack squat', 'quads', 'glutes', '', 'lunge::side', 'C1BU', 'Take a very wide stance.', 'Shift onto one leg and squat deep, other leg straight with toes up.'),
  E('wall-sit', 'Wall sit', 'quads', '', '', 'squat::hold', 'I1T', 'Back flat against a wall, slide down until your thighs are parallel.', 'Keep your weight in your heels and breathe.'),
  E('box-jump', 'Box jump', 'quads', 'glutes,calves', 'box', 'stepup::jump', 'C1B', 'Stand an arm’s length from a sturdy box.', 'Swing your arms, jump, and land softly with both feet; step down.'),

  // ---------------- Hamstrings & glutes ----------------
  E('rdl', 'Romanian deadlift', 'hamstrings', 'glutes,back', 'barbell', 'rdl:bar', 'C3', 'Stand holding the bar at your hips with an overhand grip.', 'Push your hips back with soft knees; lower until you feel a deep hamstring stretch.'),
  E('stiff-leg-dl', 'Stiff-leg deadlift', 'hamstrings', 'glutes,back', 'barbell', 'rdl:bar', 'C2', 'Stand with legs nearly straight, bar in front of your thighs.', 'Hinge as far as your hamstrings allow with a flat back.'),
  E('db-rdl', 'Dumbbell Romanian deadlift', 'hamstrings', 'glutes,back', 'dumbbells', 'rdl:db', 'C2', 'Hold dumbbells in front of your thighs.', 'Slide them down your legs as your hips go back.'),
  E('sl-rdl', 'Single-leg Romanian deadlift', 'hamstrings', 'glutes,core', 'dumbbells|kettlebells', 'rdl:db:one', 'C1U', 'Hold a weight in the hand opposite your standing leg.', 'Reach the free leg back as your torso lowers; keep your hips square.'),
  E('cable-pull-through', 'Cable pull-through', 'glutes', 'hamstrings', 'cable', 'rdl:cable:through', 'C1', 'Face away from a low pulley with a rope between your legs.', 'Hinge back, then snap your hips forward and squeeze.'),
  E('lying-leg-curl', 'Lying leg curl', 'hamstrings', 'calves', 'legcurl', 'legcurl:machine', 'I2', 'Lie face down with the pad just above your heels.', 'Curl up fully and keep your hips pressed into the bench.'),
  E('seated-leg-curl', 'Seated leg curl', 'hamstrings', '', 'legcurl', 'legext:machine:curl', 'I2', 'Line your knees up with the pivot and lock the thigh pad down.', 'Curl your heels under you and pause.'),
  E('nordic-curl', 'Nordic curl', 'hamstrings', '', '', 'nordic', 'I1B', 'Kneel with your ankles anchored under something sturdy.', 'Lower your body forward as slowly as you can; push back up with your hands.'),
  E('slider-curl', 'Slider leg curl', 'hamstrings', 'glutes', '', 'bridge::curl', 'I1B', 'Lie on your back with heels on sliders or a towel on a smooth floor.', 'Lift your hips and pull your heels toward you.'),
  E('hip-thrust', 'Barbell hip thrust', 'glutes', 'hamstrings', 'barbell+bench', 'hipthrust:bar', 'C3', 'Upper back on the bench edge, bar over your hips (use a pad).', 'Drive up until your torso is flat and squeeze your glutes; keep your chin tucked.'),
  E('db-hip-thrust', 'Dumbbell hip thrust', 'glutes', 'hamstrings', 'dumbbells+bench', 'hipthrust:db', 'C2', 'Upper back on the bench, a dumbbell held on your hips.', 'Pause one second at the top.'),
  E('smith-hip-thrust', 'Smith machine hip thrust', 'glutes', 'hamstrings', 'smith+bench', 'hipthrust:bar', 'C2', 'Set the bench under the Smith bar so it sits over your hips.', 'Drive through your heels until your hips are level.'),
  E('machine-hip-thrust', 'Hip thrust machine', 'glutes', 'hamstrings', 'hipthrust', 'hipthrust:machine', 'C2', 'Set the belt or pad across your hips.', 'Lock out by squeezing your glutes, not arching your back.'),
  E('sl-hip-thrust', 'Single-leg hip thrust', 'glutes', 'hamstrings', 'bench|flatbench|box', 'hipthrust::one', 'I1BU', 'Upper back on the bench, one foot planted, other leg lifted.', 'Keep your hips level as you drive up.'),
  E('glute-bridge', 'Glute bridge', 'glutes', 'hamstrings', '', 'bridge', 'I1B', 'Lie on your back, knees bent, feet flat near your hips.', 'Drive your hips up and squeeze for a second.'),
  E('sl-glute-bridge', 'Single-leg glute bridge', 'glutes', 'hamstrings', '', 'bridge::one', 'I1BU', 'Lie on your back with one foot planted and the other leg extended.', 'Lift with the planted leg; keep your pelvis level.'),
  E('band-bridge', 'Banded glute bridge', 'glutes', 'hamstrings', 'bands', 'bridge:band', 'I1', 'Loop a band just above your knees.', 'Push your knees out against the band as you bridge.'),
  E('kb-swing', 'Kettlebell swing', 'glutes', 'hamstrings,back,core', 'kettlebells', 'swing:kb', 'C2', 'Kettlebell a foot in front of you, hinge and grip it with both hands.', 'Hike it back, then snap your hips forward so it floats to chest height.'),
  E('cable-glute-kickback', 'Cable glute kickback', 'glutes', '', 'cable', 'glutekick:cable', 'I1U', 'Attach an ankle strap to a low pulley and hold the frame.', 'Kick your leg straight back without arching your lower back.'),
  E('hip-abduction', 'Hip abduction machine', 'glutes', '', 'abductor', 'abduct:machine', 'I1', 'Sit with the pads on the outside of your knees.', 'Push out, pause, and return slowly.'),
  E('hip-adduction', 'Hip adduction machine', 'quads', 'glutes', 'abductor', 'abduct:machine:in', 'I1', 'Sit with the pads on the inside of your knees.', 'Squeeze your legs together and control the return.'),
  E('kb-sl-dl', 'Kettlebell single-leg deadlift', 'hamstrings', 'glutes,core', 'kettlebells', 'rdl:kb:one', 'C1U', 'Hold a kettlebell in one hand, standing on the opposite leg.', 'Hinge until your torso is near parallel, then stand up.'),

  // ---------------- Calves ----------------
  E('standing-calf', 'Standing calf raise', 'calves', '', 'calfmachine', 'calf:machine', 'I2', 'Shoulders under the pads, balls of your feet on the edge.', 'Lower your heels for a full stretch, then rise as high as you can.'),
  E('seated-calf', 'Seated calf raise', 'calves', '', 'calfmachine|seatedcalf', 'calf:machine:seated', 'I1', 'Pads on your lower thighs, balls of your feet on the platform.', 'Pause at the top and bottom.'),
  E('db-calf', 'Dumbbell calf raise', 'calves', '', 'dumbbells', 'calf:db', 'I1', 'Hold dumbbells at your sides, balls of your feet on a step.', 'Rise up high and lower slowly.'),
  E('seated-db-calf', 'Seated dumbbell calf raise', 'calves', '', 'dumbbells+bench', 'calf:db:seated', 'I1', 'Sit with dumbbells resting on your knees.', 'Rise onto the balls of your feet and hold.'),
  E('sl-calf', 'Single-leg calf raise', 'calves', '', '', 'calf::one', 'I1BU', 'Stand on one foot on a step, holding a wall.', 'Go from a full stretch to a full rise.'),
  E('smith-calf', 'Smith machine calf raise', 'calves', '', 'smith', 'calf:barback', 'I1', 'Bar on your upper back, balls of your feet on a plate.', 'Rise straight up and lower slowly.'),
  E('leg-press-calf', 'Leg press calf raise', 'calves', '', 'legpress', 'legpress:machine:calf', 'I1', 'Balls of your feet on the bottom edge of the platform.', 'Push through your toes; keep your knees straight but not locked.'),

  // ---------------- Core ----------------
  E('plank', 'Plank', 'core', 'shoulders', '', 'plank', 'I1T', 'Forearms on the floor, elbows under your shoulders.', 'Squeeze your glutes and keep a straight line from head to heels.'),
  E('side-plank', 'Side plank', 'core', '', '', 'sideplank', 'I1TU', 'Lie on your side, elbow under your shoulder, feet stacked.', 'Lift your hips until your body is straight.'),
  E('plank-taps', 'Plank shoulder taps', 'core', 'shoulders', '', 'plank::high', 'I1T', 'Start in a high plank, feet a bit wider than hips.', 'Tap each shoulder without letting your hips rock.'),
  E('crunch', 'Crunch', 'core', '', '', 'crunch', 'I1B', 'Lie on your back, knees bent, hands lightly behind your head.', 'Curl your ribs toward your hips; don’t pull on your neck.'),
  E('bicycle-crunch', 'Bicycle crunch', 'core', '', '', 'crunch::bicycle', 'I1B', 'Lie on your back with hands behind your head, legs raised.', 'Bring each elbow toward the opposite knee as the other leg extends.'),
  E('reverse-crunch', 'Reverse crunch', 'core', '', '', 'legraise::reverse', 'I1B', 'Lie on your back with knees bent and lifted.', 'Curl your hips off the floor toward your ribs.'),
  E('situp', 'Sit-up', 'core', '', '', 'crunch::situp', 'I1B', 'Lie on your back with knees bent and feet anchored.', 'Roll up one vertebra at a time.'),
  E('decline-situp', 'Decline sit-up', 'core', '', 'bench|declinebench', 'crunch::situp', 'I1B', 'Hook your feet on a decline bench.', 'Come up under control and lower slowly.'),
  E('cable-crunch', 'Cable crunch', 'core', '', 'cable', 'cablecrunch:cable', 'I2', 'Kneel facing a high pulley, rope held beside your head.', 'Crunch your ribs toward your hips; keep your hips still.'),
  E('hanging-leg-raise', 'Hanging leg raise', 'core', '', 'pullupbar', 'hangraise', 'I2B', 'Hang from the bar with straight arms.', 'Raise your legs to hip height without swinging.'),
  E('hanging-knee-raise', 'Hanging knee raise', 'core', '', 'pullupbar|dipbars|powertower', 'hangraise::knee', 'I1B', 'Hang from a bar or support yourself on dip bars.', 'Bring your knees to your chest and lower slowly.'),
  E('toes-to-bar', 'Toes to bar', 'core', 'back', 'pullupbar', 'hangraise::toes', 'I1B', 'Hang with a shoulder-width grip.', 'Lift your toes all the way to the bar.'),
  E('lying-leg-raise', 'Lying leg raise', 'core', '', '', 'legraise', 'I1B', 'Lie flat with hands under your hips.', 'Raise straight legs to vertical; lower without arching.'),
  E('ab-wheel', 'Ab wheel rollout', 'core', 'shoulders', 'abwheel', 'rollout', 'I2B', 'Kneel holding the wheel under your shoulders.', 'Roll out as far as you can without your hips sagging.'),
  E('dead-bug', 'Dead bug', 'core', '', '', 'deadbug', 'I1B', 'Lie on your back, arms up, knees bent at 90 degrees.', 'Lower opposite arm and leg while pressing your lower back down.'),
  E('hollow-hold', 'Hollow body hold', 'core', '', '', 'legraise::hollow', 'I1T', 'Lie on your back with arms overhead.', 'Lift your shoulders and legs a few inches; press your lower back down.'),
  E('bird-dog', 'Bird dog', 'core', 'glutes', '', 'birddog', 'I1B', 'Start on hands and knees.', 'Reach one arm forward and the opposite leg back, pause, switch.'),
  E('russian-twist', 'Russian twist', 'core', '', '', 'twist', 'I1B', 'Sit leaning back slightly with feet lifted or on the floor.', 'Rotate your shoulders side to side, not just your arms.'),
  E('pallof-press', 'Pallof press', 'core', '', 'cable', 'cablepress:cable:pallof', 'I1', 'Stand side-on to a chest-height pulley, handle at your chest.', 'Press straight out and resist the pull to rotate.'),
  E('band-pallof', 'Band Pallof press', 'core', '', 'bands', 'cablepress:band:pallof', 'I1', 'Anchor a band at chest height and stand side-on.', 'Press out, hold 2 seconds, return.'),
  E('woodchop', 'Cable woodchop', 'core', 'shoulders', 'cable', 'woodchop:cable', 'I1', 'Set the pulley high and stand side-on.', 'Pull diagonally down across your body, rotating through your torso.'),
  E('mountain-climber', 'Mountain climber', 'core', 'shoulders', '', 'climber', 'I1T', 'Start in a high plank.', 'Drive your knees toward your chest one at a time, quickly.'),
  E('copenhagen-plank', 'Copenhagen plank', 'core', 'quads', 'bench|flatbench|box', 'sideplank::copen', 'I1TU', 'Side plank with your top leg resting on a bench.', 'Lift your hips and hold.'),
  E('farmer-carry', 'Farmer’s carry', 'core', 'back,shoulders', 'dumbbells|kettlebells', 'carry:db', 'C1T', 'Pick up heavy weights in each hand.', 'Walk tall with short, quick steps and your shoulders down.'),
  E('suitcase-carry', 'Suitcase carry', 'core', '', 'dumbbells|kettlebells', 'carry:db:one', 'C1TU', 'Hold a heavy weight in one hand only.', 'Walk without leaning toward the weight.'),

  // ---------------- Full body ----------------
  E('db-thruster', 'Dumbbell thruster', 'quads', 'shoulders,glutes', 'dumbbells', 'thruster:db', 'C2', 'Hold dumbbells at your shoulders, feet shoulder-width.', 'Squat, then use the drive up to press the weights overhead.'),
  E('clean-press', 'Dumbbell clean and press', 'shoulders', 'glutes,hamstrings,quads', 'dumbbells', 'thruster:db:clean', 'C1', 'Dumbbells at your sides, slight hinge.', 'Pull them to your shoulders in one motion, then press overhead.'),
  E('burpee', 'Burpee', 'quads', 'chest,core', '', 'burpee', 'C1B', 'Stand with feet shoulder-width.', 'Squat, jump your feet back to a plank, return, and jump up.'),
  E('jumping-jacks', 'Jumping jacks', 'calves', 'shoulders', '', 'jacks', 'I1K', 'Stand with feet together, arms at your sides.', 'Jump your feet out as your arms go overhead, then back.'),

  // ---------------- Added with the bigger gym editor (2026-12-02) ----------------
  E('iso-chest-press', 'Plate-loaded chest press', 'chest', 'triceps,shoulders', 'isochest', 'cablepress:machine:seated', 'C2', 'Set the seat so the handles line up with mid-chest.', 'Press one arm or both; control the way back for a full stretch.'),
  E('iso-incline-press', 'Plate-loaded incline press', 'chest', 'shoulders,triceps', 'isoincline', 'cablepress:machine:seated', 'C2', 'Seat low enough that the handles start at your upper chest.', 'Drive up and slightly in; don’t let the shoulders roll forward.'),
  E('swiss-bench', 'Multi-grip bar bench press', 'chest', 'triceps,shoulders', 'swissbar+bench+rack|benchstation', 'bench:bar', 'C2', 'Use the neutral handles about shoulder width.', 'Elbows stay a little tucked; touch the lower chest.'),
  E('machine-row', 'Seated row machine', 'back', 'biceps', 'seatedrow', 'seatedrow:cable', 'C2', 'Chest against the pad, arms long.', 'Pull your elbows back and squeeze the shoulder blades together.'),
  E('iso-row', 'Plate-loaded row', 'back', 'biceps', 'isorow', 'row:db:chest', 'C2', 'Chest on the pad, feet braced.', 'Lead with the elbows; pause a beat at the top.'),
  E('tbar-machine-row', 'Chest-supported T-bar row', 'back', 'biceps', 'tbar', 'row:db:chest', 'C3', 'Lie on the pad and grab the wide or close handles.', 'Pull to your lower ribs without lifting your chest off the pad.'),
  E('landmine-row', 'Landmine row', 'back', 'biceps', 'landmine', 'row:bar', 'C2', 'Straddle the bar and hinge forward with a flat back.', 'Row the bar end to your belly button.'),
  E('iso-pulldown', 'Plate-loaded pulldown', 'back', 'biceps', 'isopulldown', 'pulldown:machine', 'C2', 'Lock your thighs under the pads.', 'Drive your elbows down to your sides.'),
  E('assisted-pullup', 'Assisted pull-up', 'back', 'biceps', 'assistpullup', 'pullup', 'C2B', 'Kneel on the pad. More weight on the stack means more help.', 'Use the least help you can for clean reps; drop the help over time.'),
  E('assisted-dip', 'Assisted dip', 'triceps', 'chest,shoulders', 'assistpullup', 'dip', 'C1B', 'Kneel on the pad and hold the dip handles.', 'Lower until your upper arms are level, then press up.'),
  E('ssb-squat', 'Safety bar squat', 'quads', 'glutes,back', 'safetybar+rack', 'squat:barback', 'C3', 'Set the pads on your traps and hold the handles in front.', 'Stay tall; the bar wants to tip you forward.'),
  E('pendulum-squat', 'Pendulum squat', 'quads', 'glutes', 'pendulum', 'squat:machine', 'C3', 'Shoulders under the pads, feet mid-platform.', 'Sink deep with control; drive through the whole foot.'),
  E('belt-squat', 'Belt squat', 'quads', 'glutes', 'beltsquat', 'squat:machine', 'C2', 'Clip the belt to your hips and stand tall.', 'Squat straight down. Your back stays unloaded.'),
  E('v-squat', 'V-squat', 'quads', 'glutes', 'vsquat', 'squat:machine', 'C2', 'Shoulders under the pads, feet shoulder width.', 'Go deep and keep your heels down.'),
  E('glute-ham-raise', 'Glute-ham raise', 'hamstrings', 'glutes', 'ghd', 'nordic', 'I2B', 'Feet locked, knees just behind the pad.', 'Lower slowly and pull yourself up with your hamstrings.'),
  E('reverse-hyper', 'Reverse hyper', 'glutes', 'hamstrings,back', 'reversehyper', 'backext', 'I1', 'Lie face down with hips at the pad edge.', 'Swing your legs up with your glutes, not momentum.'),
  E('machine-lateral', 'Machine lateral raise', 'shoulders', '', 'lateralmachine', 'lateral:db:seated', 'I2', 'Pads on the outside of your upper arms.', 'Raise to shoulder height and lower for 2–3 seconds.'),
  E('iso-shoulder-press', 'Plate-loaded shoulder press', 'shoulders', 'triceps', 'isoshoulder', 'ohp:machine:seated', 'C2', 'Seat so the handles start at shoulder height.', 'Press up without arching your back off the pad.'),
  E('machine-curl', 'Machine biceps curl', 'biceps', '', 'bicepsmachine', 'curl:bar:preacher', 'I2', 'Armpits snug on the pad, elbows lined up with the pivot.', 'Squeeze at the top and lower slowly.'),
  E('machine-dip', 'Seated dip machine', 'triceps', 'chest', 'tricepsmachine', 'dip', 'C2', 'Sit tall and grab the handles beside you.', 'Press down until your arms lock out.'),
  E('machine-crunch', 'Ab crunch machine', 'core', '', 'abmachine', 'crunch', 'I2', 'Feet hooked, hands on the handles or pads on your chest.', 'Curl your ribs toward your hips; don’t pull with your arms.'),
  E('rotary-torso', 'Rotary torso', 'core', '', 'rotary', 'twist', 'I1', 'Sit with your chest against the pad.', 'Turn from your ribs and come back slowly. Both sides.'),
  E('machine-back-ext', 'Back extension machine', 'back', 'glutes', 'backextmachine', 'backext', 'I1', 'Pad across your upper back.', 'Extend smoothly; stop at upright.'),
  E('glute-kick-machine', 'Glute kickback machine', 'glutes', 'hamstrings', 'glutekick', 'glutekick:cable', 'I2U', 'Chest on the pad, one foot on the plate.', 'Drive back with your heel and squeeze at the top.'),
  E('machine-shrug', 'Machine shrug', 'back', '', 'shrugmachine', 'shrug:trap', 'I1', 'Stand between the handles.', 'Shrug straight up and pause.'),
  E('weighted-dip', 'Weighted dip', 'triceps', 'chest,shoulders', 'dipbars+dipbelt|dumbbells', 'dip::lean', 'C3', 'Hang a plate from a dip belt or hold a dumbbell between your feet.', 'Lower until your shoulders are just below your elbows.'),
  E('ring-dip', 'Ring dip', 'triceps', 'chest', 'rings', 'dip', 'C2B', 'Hold the rings at your sides, arms locked.', 'Keep the rings close to your body on the way down.'),
  E('ring-row', 'Ring or TRX row', 'back', 'biceps', 'rings|trx', 'invrow', 'C1B', 'Lean back with straight arms; walk your feet forward to make it harder.', 'Pull your chest to your hands and keep your body straight.'),
  E('trx-pushup', 'Suspension push-up', 'chest', 'triceps,core', 'trx|rings', 'pushup', 'C1B', 'Hands in the straps, body in a plank.', 'Control the wobble; lower until your hands reach your chest.'),
  E('ball-leg-curl', 'Stability ball leg curl', 'hamstrings', 'glutes', 'stabilityball', 'bridge::curl', 'I1B', 'Lie on your back, heels on the ball, hips up.', 'Roll the ball in with your heels while keeping your hips high.'),
  E('band-walk', 'Banded lateral walk', 'glutes', '', 'minibands|bands', 'abduct:band', 'I1B', 'Loop a band above your knees and get into a half squat.', 'Step sideways without letting your knees cave in.'),
  E('landmine-squat', 'Landmine squat', 'quads', 'glutes', 'landmine', 'squat:goblet', 'C2', 'Hold the bar end at your chest.', 'Sit between your heels and stand up tall.'),
  E('med-ball-slam', 'Medicine ball slam', 'core', 'shoulders,back', 'slamball|medball', 'thruster::clean', 'C1B', 'Hold the ball overhead on your toes.', 'Slam it down hard with your whole body; catch and repeat.'),
  E('parallette-pushup', 'Parallette push-up', 'chest', 'triceps,shoulders', 'parallettes', 'pushup', 'C1B', 'Hands on the parallettes, body in a plank.', 'Lower below your hands for a deeper stretch.'),
  E('sandbag-carry', 'Sandbag bear-hug carry', 'core', 'back,quads', 'sandbag', 'carry:db', 'C1T', 'Hug the bag high on your chest.', 'Walk tall with short, steady steps.'),
  E('tire-flip', 'Tire flip', 'glutes', 'hamstrings,quads,back', 'tire', 'hinge', 'C1B', 'Fingers under the tire, chest against it, hips low.', 'Drive with your legs, then push it over.'),
  E('rope-climb', 'Rope climb', 'back', 'biceps,core', 'climbrope', 'pullup', 'C1B', 'Grip high and lock the rope between your feet.', 'Stand up on your feet, then reach; climb down hand over hand.'),
  E('sled-push', 'Sled push', 'quads', 'glutes,calves', 'sled', 'run', 'C2T', 'Load the sled, hands on the tall poles.', 'Lean in and drive with short, powerful steps.'),
  E('battle-ropes', 'Battle ropes', 'shoulders', 'core', 'battleropes', 'boxing', 'I1K', 'Athletic stance, one rope end in each hand.', 'Make fast waves; 20–30 seconds on, rest, repeat.'),
  E('air-bike', 'Air bike intervals', 'quads', 'shoulders', 'airbike', 'bike::sprint', 'C1K', 'Set the seat so your knee is slightly bent at the bottom.', 'Push and pull the handles; 20 seconds hard, 40 easy.'),
  E('ski-erg', 'Ski erg', 'back', 'core,triceps', 'skierg', 'straightarm', 'C1K', 'Stand tall, handles overhead.', 'Hinge and pull down with your lats, not just your arms.'),
  E('vertical-climber', 'Vertical climber', 'shoulders', 'quads', 'vclimber', 'climber', 'C1K', 'Hands and feet on the handles and pedals.', 'Long, smooth climbing strokes.'),

  // ---------------- Cardio ----------------
  E('treadmill-run', 'Treadmill run', 'quads,calves', 'hamstrings', 'treadmill|curvedtread', 'run', 'C1K', 'Start at a walk and build to your target pace.', 'Run tall with relaxed shoulders and short, quick steps.'),
  E('incline-walk', 'Incline treadmill walk', 'glutes,calves', 'hamstrings', 'treadmill', 'walk::incline', 'C1K', 'Set an incline of 8–15% and a brisk walking speed.', 'Don’t hold the rails; let your arms swing.'),
  E('outdoor-run', 'Outdoor run', 'quads,calves', 'hamstrings', '', 'run', 'C1K', 'Warm up with 5 minutes of easy jogging.', 'Most runs should feel conversational.'),
  E('walk', 'Walk', 'calves', '', '', 'walk', 'I1K', 'Comfortable shoes, brisk pace.', 'Count it toward your steps too.'),
  E('bike', 'Stationary bike', 'quads', 'calves', 'bike|recumbent|airbike', 'bike', 'C1K', 'Set the seat so your knee is slightly bent at the bottom.', 'Keep a smooth cadence around 80–90 rpm.'),
  E('bike-sprints', 'Bike sprints', 'quads', 'glutes', 'bike|airbike', 'bike::sprint', 'C1K', 'Warm up for 5 minutes.', 'Sprint 20–30 seconds hard, recover 60–90 seconds easy; repeat.'),
  E('rower', 'Rowing machine', 'back', 'quads,hamstrings', 'rower', 'rowerg', 'C1K', 'Strap your feet in, damper around 4–5.', 'Legs, then hips, then arms on the drive; reverse on the return.'),
  E('row-sprints', 'Rowing intervals', 'back', 'quads', 'rower', 'rowerg::sprint', 'C1K', 'Warm up for 5 minutes.', 'Row 250m hard, rest 1 minute; repeat.'),
  E('elliptical', 'Elliptical', 'quads', 'glutes', 'elliptical', 'walk::elliptical', 'C1K', 'Stand tall and hold the moving handles lightly.', 'Push through your heels.'),
  E('stair-climber', 'Stair climber', 'glutes', 'quads,calves', 'stairs', 'stepup::stairs', 'C1K', 'Stand upright and set a steady pace.', 'Don’t lean on the rails; full steps through your heel.'),
  E('jump-rope', 'Jump rope', 'calves', 'shoulders', 'jumprope', 'jumprope', 'I1K', 'Rope length: handles reach your armpits when you stand on the middle.', 'Small hops on the balls of your feet; turn the rope with your wrists.'),
  E('shadow-boxing', 'Shadow boxing', 'shoulders', 'core', '', 'boxing', 'I1K', 'Stand in a staggered stance, hands up by your chin.', 'Throw crisp punches and keep moving your feet.'),
];

const BY_ID = Object.fromEntries(EXERCISES.map((e) => [e.id, e]));

// Custom exercises are stored in a simpler shape; normalize them here.
export function customToExercise(c) {
  return {
    id: c.id,
    name: c.name,
    primary: c.primary?.length ? c.primary : ['core'],
    secondary: c.secondary || [],
    equip: (c.equip || []).map((x) => [x]),
    pattern: c.pattern || 'custom',
    prop: '',
    mod: '',
    compound: !!c.compound,
    rank: c.compound ? 2 : 1,
    mode: c.mode || 'weight',
    unilateral: false,
    load: c.load || 'stack',
    setup: c.setup || '',
    tip: c.tip || '',
    custom: true,
  };
}

export function getExercise(id, customList = []) {
  if (BY_ID[id]) return BY_ID[id];
  const c = customList.find((x) => x.id === id);
  return c ? customToExercise(c) : null;
}

export function allExercises(customList = []) {
  return [...EXERCISES, ...customList.map(customToExercise)];
}

// Can this exercise be done with this gym's equipment?
// Uses gymEquipmentSet, so a power rack counts as a pull-up bar and anything
// marked out of order is skipped.
const setCache = new WeakMap();
export function isAvailable(ex, gym) {
  if (!gym) return true;
  let has = setCache.get(gym);
  if (!has) {
    has = gymEquipmentSet(gym);
    setCache.set(gym, has);
  }
  return ex.equip.every((group) => group.some((item) => has.has(item)));
}

export const isCardio = (ex) => ex.mode === 'cardio';
