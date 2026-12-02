// Detailed muscle model (Fitbod-style). The 10 base muscles in data/exercises.js
// stay the source of truth for exercises and the workout builder; this file
// splits them into the finer regions the body map shows, and holds the
// set-feel and cardio-effort scales that recovery and scoring use.

// Region -> parent base muscle, label and how long it takes to refill (hours).
export const DETAIL = {
  chest: { label: 'Chest', parent: 'chest', window: 72 },
  frontDelts: { label: 'Front delts', parent: 'shoulders', window: 48 },
  sideDelts: { label: 'Side delts', parent: 'shoulders', window: 48 },
  rearDelts: { label: 'Rear delts', parent: 'shoulders', window: 48 },
  traps: { label: 'Traps', parent: 'back', window: 48 },
  lats: { label: 'Lats', parent: 'back', window: 72 },
  upperBack: { label: 'Upper back', parent: 'back', window: 60 },
  lowerBack: { label: 'Lower back', parent: 'back', window: 72 },
  biceps: { label: 'Biceps', parent: 'biceps', window: 48 },
  triceps: { label: 'Triceps', parent: 'triceps', window: 48 },
  forearms: { label: 'Forearms', parent: 'biceps', window: 36 },
  abs: { label: 'Abs', parent: 'core', window: 36 },
  obliques: { label: 'Obliques', parent: 'core', window: 36 },
  glutes: { label: 'Glutes', parent: 'glutes', window: 72 },
  abductors: { label: 'Abductors', parent: 'glutes', window: 48 },
  adductors: { label: 'Adductors', parent: 'quads', window: 48 },
  quads: { label: 'Quads', parent: 'quads', window: 72 },
  hamstrings: { label: 'Hamstrings', parent: 'hamstrings', window: 72 },
  calves: { label: 'Calves', parent: 'calves', window: 48 },
};

export const DETAIL_KEYS = Object.keys(DETAIL);

// How a set felt. `load` scales the fatigue it adds and how much it counts as
// an effective set; `xp` is the bonus for pushing.
export const FEELS = {
  easy: { label: 'Easy', emoji: '😌', load: 0.75, effective: 0.5, tone: 'text-signal', hint: 'Could do 4+ more' },
  good: { label: 'Good', emoji: '💪', load: 1, effective: 1, tone: 'text-vital', hint: '2–3 left in the tank' },
  hard: { label: 'Hard', emoji: '🔥', load: 1.2, effective: 1.15, tone: 'text-ember', hint: '1 rep left' },
  max: { label: 'All out', emoji: '💀', load: 1.4, effective: 1.25, tone: 'text-flare', hint: 'Nothing left' },
};
export const FEEL_KEYS = Object.keys(FEELS);

// Cardio effort 1-10 (null = not answered yet, counted as moderate).
export const EFFORT_WORDS = ['', 'Very easy', 'Easy', 'Easy', 'Moderate', 'Moderate', 'Solid', 'Hard', 'Hard', 'Very hard', 'All out'];
export const effortFactor = (effort) => 0.3 + (Number(effort) || 5) * 0.12;

// How hard each cardio type hits the legs per minute, relative to running.
const CARDIO_LOAD = { 'outdoor-run': 1, 'treadmill-run': 0.95, 'jump-rope': 0.9, 'stair-climber': 0.9, 'bike-sprints': 1, bike: 0.7, 'row-sprints': 0.9, rower: 0.7, elliptical: 0.55, 'incline-walk': 0.45, 'jumping-jacks': 0.6, 'shadow-boxing': 0.45, walk: 0.2 };
export const cardioLoad = (exId) => CARDIO_LOAD[exId] ?? 0.6;

// Split one exercise's base muscles into detailed regions: [{ m, w }] where w
// is 1 for main work and smaller for helpers.
export function detailFor(ex) {
  if (!ex) return [];
  const out = {};
  const add = (m, w) => {
    if (DETAIL[m]) out[m] = Math.max(out[m] || 0, w);
  };
  const p = ex.pattern;
  const id = ex.id;
  const split = (m, w) => {
    switch (m) {
      case 'shoulders':
        if (['lateral', 'upright'].includes(p)) {
          add('sideDelts', w);
          add('traps', w * 0.5);
        } else if (['facepull', 'reardelt'].includes(p)) {
          add('rearDelts', w);
          add('upperBack', w * 0.6);
        } else if (p === 'frontraise') add('frontDelts', w);
        else if (['ohp', 'pike', 'thruster'].includes(p)) {
          add('frontDelts', w);
          add('sideDelts', w * 0.6);
          add('traps', w * 0.3);
        } else add('frontDelts', w);
        break;
      case 'back':
        if (['pulldown', 'pullup', 'straightarm', 'pullover', 'hangraise'].includes(p)) {
          add('lats', w);
          add('upperBack', w * 0.5);
        } else if (['row', 'seatedrow', 'invrow', 'rowerg'].includes(p)) {
          add('upperBack', w);
          add('lats', w * 0.75);
          add('rearDelts', w * 0.35);
        } else if (['shrug', 'carry', 'upright', 'facepull', 'reardelt'].includes(p)) add('traps', w);
        else if (['hinge', 'rdl', 'backext', 'swing', 'birddog'].includes(p)) {
          add('lowerBack', w);
          if (p === 'hinge') add('traps', w * 0.5);
        } else {
          add('lats', w * 0.7);
          add('upperBack', w * 0.7);
        }
        break;
      case 'core':
        if (['twist', 'woodchop', 'sideplank'].includes(p) || /pallof|suitcase|bicycle/.test(id)) {
          add('obliques', w);
          add('abs', w * 0.4);
        } else {
          add('abs', w);
          add('obliques', w * 0.4);
        }
        if (p === 'birddog') add('lowerBack', w);
        break;
      case 'glutes':
        if (p === 'abduct' && id !== 'hip-adduction') add('abductors', w);
        else add('glutes', w);
        if (['lunge', 'splitsquat', 'stepup'].includes(p) || /single|sl-|curtsy/.test(id)) add('abductors', w * 0.4);
        break;
      case 'quads':
        if (id === 'hip-adduction') add('adductors', w);
        else add('quads', w);
        break;
      default:
        add(m, w);
    }
  };
  ex.primary.forEach((m) => split(m, 1));
  ex.secondary.forEach((m) => split(m, 0.4));
  // Inner thighs on wide stances, grip on heavy pulls and carries.
  if (/sumo|lateral-lunge|cossack|curtsy|copenhagen/.test(id)) add('adductors', 0.7);
  else if (['squat', 'hinge', 'lunge', 'splitsquat'].includes(p)) add('adductors', 0.3);
  if (p === 'curl') add('forearms', /hammer|reverse|zottman/.test(id) ? 0.8 : 0.35);
  if (['hinge', 'carry', 'pullup', 'row', 'shrug'].includes(p)) add('forearms', p === 'carry' ? 1 : 0.35);
  if (ex.mode === 'cardio' && ['run', 'walk', 'stepup', 'jumprope', 'jacks'].includes(p)) {
    add('glutes', 0.4);
    add('hamstrings', 0.45);
  }
  return Object.entries(out).map(([m, w]) => ({ m, w }));
}
