import { uid } from '../lib/util.js';

// Every piece of equipment the workout builder knows about.
// Bodyweight work needs nothing, so it is always available.
export const EQUIPMENT = [
  { id: 'barbell', label: 'Barbell + plates', group: 'Free weights' },
  { id: 'ezbar', label: 'EZ curl bar', group: 'Free weights' },
  { id: 'trapbar', label: 'Trap bar', group: 'Free weights' },
  { id: 'dumbbells', label: 'Dumbbells', group: 'Free weights' },
  { id: 'kettlebells', label: 'Kettlebells', group: 'Free weights' },
  { id: 'rack', label: 'Squat rack', group: 'Racks & benches' },
  { id: 'bench', label: 'Adjustable bench', group: 'Racks & benches' },
  { id: 'pullupbar', label: 'Pull-up bar', group: 'Racks & benches' },
  { id: 'dipbars', label: 'Dip bars', group: 'Racks & benches' },
  { id: 'box', label: 'Plyo box or step', group: 'Racks & benches' },
  { id: 'hyperext', label: 'Back extension bench', group: 'Racks & benches' },
  { id: 'cable', label: 'Cable station', group: 'Machines' },
  { id: 'smith', label: 'Smith machine', group: 'Machines' },
  { id: 'legpress', label: 'Leg press', group: 'Machines' },
  { id: 'hacksquat', label: 'Hack squat', group: 'Machines' },
  { id: 'legext', label: 'Leg extension', group: 'Machines' },
  { id: 'legcurl', label: 'Leg curl', group: 'Machines' },
  { id: 'pulldown', label: 'Lat pulldown', group: 'Machines' },
  { id: 'chestpress', label: 'Chest press machine', group: 'Machines' },
  { id: 'pecdeck', label: 'Pec deck / rear delt', group: 'Machines' },
  { id: 'shoulderpress', label: 'Shoulder press machine', group: 'Machines' },
  { id: 'calfmachine', label: 'Calf raise machine', group: 'Machines' },
  { id: 'hipthrust', label: 'Hip thrust machine', group: 'Machines' },
  { id: 'abductor', label: 'Hip abductor/adductor', group: 'Machines' },
  { id: 'bands', label: 'Resistance bands', group: 'Small gear' },
  { id: 'abwheel', label: 'Ab wheel', group: 'Small gear' },
  { id: 'jumprope', label: 'Jump rope', group: 'Small gear' },
  { id: 'treadmill', label: 'Treadmill', group: 'Cardio' },
  { id: 'bike', label: 'Bike', group: 'Cardio' },
  { id: 'rower', label: 'Rowing machine', group: 'Cardio' },
  { id: 'elliptical', label: 'Elliptical', group: 'Cardio' },
  { id: 'stairs', label: 'Stair climber', group: 'Cardio' },
];

const ALL = EQUIPMENT.map((e) => e.id);

export const GYM_PRESETS = {
  commercial: {
    key: 'commercial',
    label: 'Commercial gym',
    equipment: ALL,
    dbMax: 120,
    dbStep: 5,
  },
  home: {
    key: 'home',
    label: 'Home gym',
    equipment: ['barbell', 'dumbbells', 'rack', 'bench', 'pullupbar', 'bands', 'kettlebells', 'jumprope'],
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
    equipment: ['bands', 'jumprope'],
    dbMax: 0,
    dbStep: 5,
  },
  hotel: {
    key: 'hotel',
    label: 'Hotel gym',
    equipment: ['dumbbells', 'bench', 'treadmill', 'bike', 'elliptical', 'cable'],
    dbMax: 50,
    dbStep: 5,
  },
};

export const makeGym = (name, preset) => ({
  id: uid(),
  name,
  preset: preset.key,
  equipment: [...preset.equipment],
  dbMax: preset.dbMax,
  dbStep: preset.dbStep,
  barWeight: 45,
  plates: [45, 35, 25, 10, 5, 2.5],
  machineStep: 5,
  location: null,
});

// Distance in meters between two {lat, lng} points.
export const distanceM = (a, b) => {
  const R = 6371000;
  const toRad = (x) => (x * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
};
