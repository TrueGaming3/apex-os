import { uid } from '../lib/util.js';

// Every piece of equipment the workout builder knows about.
// Bodyweight work needs nothing, so it is always available.
//
//   kind     decides which detail fields the gym editor offers:
//            'stack' (pin-loaded: heaviest pin + jumps), 'plate' (plate-loaded),
//            'free', 'bench', 'rig', 'cardio', 'gear'.
//   provides other equipment ids this item also counts as. A power rack has a
//            pull-up bar, so exercises that need 'pullupbar' work with it.
//   v        the equipment-list version that added it (old saves were v1).
//
// Ids are stored in saved gyms. Never rename or remove one; add new ones only.
export const EQUIPMENT_VERSION = 2;

export const EQUIPMENT_GROUPS = ['Free weights', 'Racks & benches', 'Selectorized machines', 'Plate-loaded machines', 'Cables', 'Cardio', 'Functional & rigs', 'Small gear'];

const Q = (id, label, group, kind, desc, extra = {}) => ({ id, label, group, kind, desc, v: 1, ...extra });
const N = (id, label, group, kind, desc, extra = {}) => ({ id, label, group, kind, desc, v: 2, ...extra });

export const EQUIPMENT = [
  // ---------- Free weights ----------
  Q('barbell', 'Barbell + plates', 'Free weights', 'free', 'Olympic bar with weight plates.'),
  Q('ezbar', 'EZ curl bar', 'Free weights', 'free', 'Short bar with angled grips, easier on the wrists.'),
  Q('trapbar', 'Trap bar', 'Free weights', 'free', 'Hexagon bar you stand inside for deadlifts and shrugs.'),
  N('safetybar', 'Safety squat bar', 'Free weights', 'free', 'Padded squat bar with forward handles. Kind to shoulders.'),
  N('swissbar', 'Multi-grip (Swiss) bar', 'Free weights', 'free', 'Bar with neutral handles for presses and rows.'),
  N('fixedbars', 'Fixed-weight barbells', 'Free weights', 'free', 'Pre-loaded straight and EZ bars on a rack.', { provides: ['ezbar'] }),
  Q('dumbbells', 'Dumbbells', 'Free weights', 'free', 'A rack of dumbbells. Set the range below.'),
  Q('kettlebells', 'Kettlebells', 'Free weights', 'free', 'Bells with a handle for swings, presses and carries.'),
  N('landmine', 'Landmine', 'Free weights', 'free', 'A pivot that holds one end of a barbell for presses and rows.'),
  N('medball', 'Medicine ball', 'Free weights', 'gear', 'Soft weighted ball for throws and core work.'),
  N('slamball', 'Slam ball', 'Free weights', 'gear', 'Dead-bounce ball made for slamming.'),
  N('sandbag', 'Sandbag', 'Free weights', 'gear', 'Awkward, shifting weight for carries and cleans.'),
  N('weightvest', 'Weight vest', 'Free weights', 'gear', 'Adds load to push-ups, pull-ups and walks.'),
  N('dipbelt', 'Dip belt', 'Free weights', 'gear', 'Hang plates from your waist for weighted dips and pull-ups.'),

  // ---------- Racks & benches ----------
  Q('rack', 'Squat rack', 'Racks & benches', 'rig', 'Uprights with J-hooks and safeties.'),
  N('powerrack', 'Power rack / cage', 'Racks & benches', 'rig', 'Four-post cage with safeties and a pull-up bar.', { provides: ['rack', 'pullupbar'] }),
  Q('bench', 'Adjustable bench', 'Racks & benches', 'bench', 'Flat to incline back pad.'),
  N('flatbench', 'Flat bench', 'Racks & benches', 'bench', 'Fixed flat bench. Doesn’t incline.'),
  N('declinebench', 'Decline / sit-up bench', 'Racks & benches', 'bench', 'Angled bench with leg rollers.'),
  N('benchstation', 'Bench press station', 'Racks & benches', 'rig', 'Bench with built-in bar hooks (flat or incline).', { provides: ['rack'] }),
  N('preacher', 'Preacher curl bench', 'Racks & benches', 'bench', 'Angled arm pad that locks your elbows in place.'),
  Q('pullupbar', 'Pull-up bar', 'Racks & benches', 'rig', 'Overhead bar for pull-ups and hanging raises.'),
  Q('dipbars', 'Dip bars', 'Racks & benches', 'rig', 'Parallel bars for dips and knee raises.'),
  N('powertower', 'Power tower / captain’s chair', 'Racks & benches', 'rig', 'Pull-up bar, dip handles and a back pad for leg raises.', { provides: ['pullupbar', 'dipbars'] }),
  Q('box', 'Plyo box or step', 'Racks & benches', 'gear', 'Sturdy box for step-ups, box jumps and box squats.'),
  Q('hyperext', 'Back extension bench', 'Racks & benches', 'bench', '45° or flat Roman chair for back extensions.'),
  N('ghd', 'Glute-ham developer (GHD)', 'Racks & benches', 'bench', 'Foot plate and hip pad for glute-ham raises.', { provides: ['hyperext'] }),
  N('reversehyper', 'Reverse hyper', 'Racks & benches', 'stack', 'Lie face down and swing your legs up behind you.'),
  N('platform', 'Lifting platform', 'Racks & benches', 'rig', 'Rubber-and-wood deck for deadlifts and Olympic lifts.'),

  // ---------- Selectorized (pin) machines ----------
  Q('chestpress', 'Chest press machine', 'Selectorized machines', 'stack', 'Seated, push the handles forward.'),
  Q('pecdeck', 'Pec deck / rear delt', 'Selectorized machines', 'stack', 'Arms swing together for flys, or apart for rear delts.'),
  Q('shoulderpress', 'Shoulder press machine', 'Selectorized machines', 'stack', 'Seated, press the handles overhead.'),
  N('lateralmachine', 'Lateral raise machine', 'Selectorized machines', 'stack', 'Pads on your upper arms; raise them out to the sides.'),
  Q('pulldown', 'Lat pulldown', 'Selectorized machines', 'stack', 'Knee pads and an overhead bar you pull to your chest.'),
  N('seatedrow', 'Seated row machine', 'Selectorized machines', 'stack', 'Chest pad and handles you row toward you.'),
  N('assistpullup', 'Assisted pull-up / dip', 'Selectorized machines', 'stack', 'Knee platform takes off some of your body weight.'),
  N('bicepsmachine', 'Biceps curl machine', 'Selectorized machines', 'stack', 'Preacher-style arm pad with curl handles.'),
  N('tricepsmachine', 'Triceps / seated dip machine', 'Selectorized machines', 'stack', 'Seated, press handles down beside you.'),
  Q('legext', 'Leg extension', 'Selectorized machines', 'stack', 'Seated, straighten your knees against a shin pad.'),
  Q('legcurl', 'Leg curl', 'Selectorized machines', 'stack', 'Seated or lying, bend your knees against a pad.'),
  Q('legpress', 'Leg press', 'Selectorized machines', 'plate', 'Push a sled away with your feet. Often plate-loaded.'),
  Q('calfmachine', 'Calf raise machine', 'Selectorized machines', 'stack', 'Shoulder pads and a toe block for standing raises.'),
  N('seatedcalf', 'Seated calf raise', 'Selectorized machines', 'plate', 'Knee pad and a toe block, seated.'),
  Q('abductor', 'Hip abductor/adductor', 'Selectorized machines', 'stack', 'Seated, push your knees out or squeeze them in.'),
  N('glutekick', 'Glute kickback machine', 'Selectorized machines', 'stack', 'Kneel or stand and drive one leg back.'),
  N('abmachine', 'Ab crunch machine', 'Selectorized machines', 'stack', 'Seated crunch with chest pads or handles.'),
  N('backextmachine', 'Back extension machine', 'Selectorized machines', 'stack', 'Seated, push back against a pad.'),
  N('rotary', 'Rotary torso', 'Selectorized machines', 'stack', 'Seated twist against resistance for obliques.'),
  Q('hipthrust', 'Hip thrust machine', 'Selectorized machines', 'plate', 'Back pad and hip belt or pad for thrusts.'),

  // ---------- Plate-loaded machines ----------
  Q('smith', 'Smith machine', 'Plate-loaded machines', 'plate', 'Barbell fixed on rails with safety catches.'),
  Q('hacksquat', 'Hack squat', 'Plate-loaded machines', 'plate', 'Angled sled with shoulder pads.'),
  N('pendulum', 'Pendulum squat', 'Plate-loaded machines', 'plate', 'Squat on a swinging arm. Deep, knee-friendly quads.'),
  N('beltsquat', 'Belt squat', 'Plate-loaded machines', 'plate', 'Load hangs from a hip belt. No weight on your spine.'),
  N('vsquat', 'V-squat / power squat', 'Plate-loaded machines', 'plate', 'Shoulder-pad lever squat.'),
  N('isochest', 'Plate-loaded chest press', 'Plate-loaded machines', 'plate', 'Each arm moves on its own (Hammer Strength style).'),
  N('isoincline', 'Plate-loaded incline press', 'Plate-loaded machines', 'plate', 'Independent arms on an incline path.'),
  N('isoshoulder', 'Plate-loaded shoulder press', 'Plate-loaded machines', 'plate', 'Independent arms pressing overhead.'),
  N('isorow', 'Plate-loaded row', 'Plate-loaded machines', 'plate', 'Chest pad, independent handles.'),
  N('isopulldown', 'Plate-loaded pulldown', 'Plate-loaded machines', 'plate', 'Independent arms pulling down.'),
  N('tbar', 'T-bar row', 'Plate-loaded machines', 'plate', 'Chest-supported or standing T-handle row.'),
  N('isolegext', 'Plate-loaded leg curl/extension', 'Plate-loaded machines', 'plate', 'Lever-arm leg curl or extension.', { provides: ['legext', 'legcurl'] }),
  N('shrugmachine', 'Shrug / deadlift machine', 'Plate-loaded machines', 'plate', 'Handles at your sides for shrugs and deadlifts.'),

  // ---------- Cables ----------
  Q('cable', 'Cable station', 'Cables', 'stack', 'One adjustable pulley with handles, rope and bar.'),
  N('cablecross', 'Cable crossover', 'Cables', 'stack', 'Two tall towers with adjustable pulleys.', { provides: ['cable'] }),
  N('functrainer', 'Functional trainer', 'Cables', 'stack', 'Compact dual-pulley machine with swivel arms.', { provides: ['cable'] }),
  N('cablerow', 'Low cable row', 'Cables', 'stack', 'Seated pulley at foot height with a footplate.'),

  // ---------- Cardio ----------
  Q('treadmill', 'Treadmill', 'Cardio', 'cardio', 'Motor belt with speed and incline.'),
  N('curvedtread', 'Curved treadmill', 'Cardio', 'cardio', 'Self-powered belt. You set the pace.'),
  Q('bike', 'Bike', 'Cardio', 'cardio', 'Upright or spin bike.'),
  N('recumbent', 'Recumbent bike', 'Cardio', 'cardio', 'Reclined seat with back support.'),
  N('airbike', 'Air bike (fan bike)', 'Cardio', 'cardio', 'Arms and legs drive a fan. Brutal intervals.'),
  Q('rower', 'Rowing machine', 'Cardio', 'cardio', 'Air or water rower.'),
  N('skierg', 'Ski erg', 'Cardio', 'cardio', 'Pull two handles down like ski poles.'),
  Q('elliptical', 'Elliptical', 'Cardio', 'cardio', 'Low-impact gliding stride.'),
  Q('stairs', 'Stair climber', 'Cardio', 'cardio', 'Endless rotating stairs.'),
  N('vclimber', 'Vertical climber', 'Cardio', 'cardio', 'Climbing motion with arms and legs.'),

  // ---------- Functional & rigs ----------
  N('sled', 'Push/pull sled', 'Functional & rigs', 'gear', 'Load with plates and push or drag it on turf.'),
  N('battleropes', 'Battle ropes', 'Functional & rigs', 'gear', 'Heavy anchored ropes you whip in waves.'),
  N('trx', 'Suspension trainer (TRX)', 'Functional & rigs', 'gear', 'Straps that hang from an anchor.'),
  N('rings', 'Gymnastic rings', 'Functional & rigs', 'gear', 'Hanging rings for dips, rows and pull-ups.'),
  N('climbrope', 'Climbing rope', 'Functional & rigs', 'gear', 'Hanging rope for climbs and grip.'),
  N('tire', 'Tire', 'Functional & rigs', 'gear', 'Big tire for flips and hammer hits.'),
  N('turf', 'Turf lane', 'Functional & rigs', 'gear', 'Open strip for sleds, carries and sprints.'),
  N('rig', 'Rig / multi-station', 'Functional & rigs', 'rig', 'Steel frame with racks and pull-up bars.', { provides: ['rack', 'pullupbar'] }),

  // ---------- Small gear ----------
  Q('bands', 'Resistance bands', 'Small gear', 'gear', 'Long loop or tube bands.'),
  N('minibands', 'Mini loop bands', 'Small gear', 'gear', 'Small loops for hips and glute activation.'),
  Q('abwheel', 'Ab wheel', 'Small gear', 'gear', 'Roll out and back from your knees.'),
  Q('jumprope', 'Jump rope', 'Small gear', 'gear', 'Speed or weighted rope.'),
  N('stabilityball', 'Stability ball', 'Small gear', 'gear', 'Big inflatable ball for core and leg curls.'),
  N('bosu', 'BOSU ball', 'Small gear', 'gear', 'Half ball for balance work.'),
  N('parallettes', 'Parallettes', 'Small gear', 'gear', 'Low handles for push-ups, L-sits and dips.'),
  N('foamroller', 'Foam roller', 'Small gear', 'gear', 'For warm-ups and recovery.'),
  N('mat', 'Mat / stretch area', 'Small gear', 'gear', 'Space for floor work and stretching.'),
  N('ankleweights', 'Ankle weights', 'Small gear', 'gear', 'Strap-on weights for leg raises and kickbacks.'),
];

export const EQUIPMENT_BY_ID = Object.fromEntries(EQUIPMENT.map((e) => [e.id, e]));

// ---------- what a gym has ----------

// The equipment ids a gym can use right now: what it has, plus what those
// items also count as (a power rack has a pull-up bar), minus anything marked
// out of order. Works on gyms saved before details existed.
export function gymEquipmentSet(gym) {
  const out = new Set();
  if (!gym) return out;
  const details = gym.details || {};
  for (const id of gym.equipment || []) {
    if (details[id]?.out) continue;
    out.add(id);
    for (const p of EQUIPMENT_BY_ID[id]?.provides || []) out.add(p);
  }
  return out;
}

// ---------- presets ----------

const ALL = EQUIPMENT.map((e) => e.id);
const NICHE = ['tire', 'climbrope', 'reversehyper', 'vsquat', 'curvedtread', 'vclimber', 'rings', 'sandbag', 'weightvest', 'turf', 'sled', 'battleropes', 'rig', 'safetybar', 'swissbar', 'pendulum', 'beltsquat', 'ankleweights', 'shrugmachine', 'isolegext', 'rotary', 'platform', 'ghd'];

export const GYM_PRESETS = {
  commercial: {
    key: 'commercial',
    label: 'Commercial gym',
    equipment: ALL.filter((id) => !NICHE.includes(id)),
    dbMax: 120,
    dbStep: 5,
  },
  home: {
    key: 'home',
    label: 'Home gym',
    equipment: ['barbell', 'dumbbells', 'rack', 'bench', 'pullupbar', 'bands', 'kettlebells', 'jumprope', 'minibands', 'foamroller', 'mat'],
    dbMax: 60,
    dbStep: 5,
  },
  dumbbells: {
    key: 'dumbbells',
    label: 'Dumbbells only',
    equipment: ['dumbbells', 'bench', 'bands'],
    dbMax: 50,
    dbStep: 5,
  },
  bodyweight: {
    key: 'bodyweight',
    label: 'Bodyweight / travel',
    equipment: ['bands', 'jumprope', 'minibands', 'mat'],
    dbMax: 0,
    dbStep: 5,
  },
  hotel: {
    key: 'hotel',
    label: 'Hotel gym',
    equipment: ['dumbbells', 'bench', 'treadmill', 'bike', 'elliptical', 'cable', 'stabilityball', 'mat'],
    dbMax: 50,
    dbStep: 5,
  },
  apartment: {
    key: 'apartment',
    label: 'Apartment / office gym',
    equipment: ['dumbbells', 'bench', 'functrainer', 'smith', 'treadmill', 'bike', 'elliptical', 'stabilityball', 'mat', 'bands', 'foamroller'],
    dbMax: 50,
    dbStep: 5,
  },
  strength: {
    key: 'strength',
    label: 'Strength / powerlifting',
    equipment: ['barbell', 'ezbar', 'trapbar', 'safetybar', 'swissbar', 'dumbbells', 'kettlebells', 'landmine', 'dipbelt', 'powerrack', 'rack', 'bench', 'flatbench', 'benchstation', 'pullupbar', 'dipbars', 'box', 'hyperext', 'ghd', 'reversehyper', 'platform', 'cable', 'legpress', 'beltsquat', 'legcurl', 'sled', 'bands', 'minibands', 'abwheel', 'airbike', 'rower', 'foamroller', 'mat'],
    dbMax: 150,
    dbStep: 5,
  },
  crossfit: {
    key: 'crossfit',
    label: 'CrossFit / functional',
    equipment: ['barbell', 'dumbbells', 'kettlebells', 'medball', 'slamball', 'sandbag', 'weightvest', 'rig', 'rack', 'pullupbar', 'box', 'ghd', 'platform', 'rings', 'climbrope', 'airbike', 'rower', 'skierg', 'jumprope', 'sled', 'battleropes', 'tire', 'turf', 'bands', 'abwheel', 'parallettes', 'mat'],
    dbMax: 70,
    dbStep: 5,
  },
};

export const DEFAULT_PLATES = [45, 35, 25, 10, 5, 2.5];
export const KB_STANDARD = [9, 13, 18, 26, 35, 44, 53, 62, 70, 80, 88, 97, 106];

export const makeGym = (name, preset) => ({
  id: uid(),
  name,
  preset: preset.key,
  equipment: [...preset.equipment],
  dbMin: 5,
  dbMax: preset.dbMax,
  dbStep: preset.dbStep,
  barWeight: 45,
  plates: [...DEFAULT_PLATES],
  machineStep: 5,
  kbWeights: null,
  details: {},
  location: null,
  radius: 400,
  eqVersion: EQUIPMENT_VERSION,
});

// Fills fields added after a gym was saved, without changing any saved value.
// Gyms live in an array, so the load-time deep merge doesn't reach them.
export function normalizeGym(g) {
  const out = { ...g };
  if (!Array.isArray(out.equipment)) out.equipment = [];
  if (out.dbMin == null) out.dbMin = 5;
  if (out.dbMax == null) out.dbMax = 50;
  if (out.dbStep == null) out.dbStep = 5;
  if (out.barWeight == null) out.barWeight = 45;
  if (!Array.isArray(out.plates)) out.plates = [...DEFAULT_PLATES];
  if (out.machineStep == null) out.machineStep = 5;
  if (out.kbWeights === undefined) out.kbWeights = null;
  if (!out.details || typeof out.details !== 'object') out.details = {};
  if (out.location === undefined) out.location = null;
  if (!out.radius) out.radius = 400;
  if (!out.eqVersion) out.eqVersion = 1;
  return out;
}

// Equipment added since this gym was last reviewed in the editor.
export const newSinceGym = (g) => EQUIPMENT.filter((e) => e.v > (g.eqVersion || 1));

// Distance in meters between two {lat, lng} points.
export const distanceM = (a, b) => {
  const R = 6371000;
  const toRad = (x) => (x * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
};
