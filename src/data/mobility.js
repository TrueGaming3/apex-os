// Stretches and warm-up moves, and the short guided sessions made from them.
// Each move: how to do it in one or two plain lines, the muscles it works
// (keys from lib/muscles.js, for the body map), and `side: true` when it is
// done once per side. Warm-ups are moving drills; stretches are slow holds.
const M = (id, name, how, muscles, side = false) => ({ id, name, how, muscles: muscles.split(' '), side });

export const MOVES = Object.fromEntries(
  [
    // moving drills
    M('march', 'March in place', 'Lift your knees to hip height and swing your arms. Build up to a light jog.', 'quads calves'),
    M('arm-circles', 'Arm circles', 'Arms out to your sides. Small circles forward, then bigger, then backward.', 'frontDelts sideDelts rearDelts'),
    M('band-apart', 'Pull-aparts', 'Hold your arms straight out in front, then open them wide and squeeze your shoulder blades. A band is nice, empty hands work.', 'rearDelts upperBack'),
    M('scap-pushup', 'Shoulder blade push-ups', 'Hold a plank with locked elbows. Let your chest sink between your shoulders, then push the floor away.', 'chest upperBack frontDelts'),
    M('easy-pushup', 'Slow push-ups', 'On your knees or against a bench is fine. Three seconds down, one second up.', 'chest triceps frontDelts'),
    M('cat-cow', 'Cat and cow', 'On hands and knees. Breathe out and round your back up, breathe in and let your belly drop.', 'lowerBack upperBack abs'),
    M('thoracic', 'Open book', 'Lie on your side, knees bent and arms together. Open the top arm all the way over and follow it with your eyes.', 'upperBack chest obliques', true),
    M('thread', 'Thread the needle', 'On hands and knees, slide one arm under your chest until your shoulder touches down, then reach it to the ceiling.', 'upperBack rearDelts', true),
    M('dead-hang', 'Hang or reach', 'Hang from a bar with loose shoulders. No bar? Reach both arms as high as you can and sway.', 'lats forearms'),
    M('hip-circles', 'Hip circles', 'Hands on hips, feet wide. Draw big slow circles, then switch direction.', 'glutes abductors lowerBack'),
    M('leg-swings', 'Leg swings', 'Hold a wall. Swing one leg forward and back, loose and easy, a little higher each time.', 'hamstrings glutes quads', true),
    M('side-swings', 'Side leg swings', 'Face a wall. Swing one leg across your body and out to the side.', 'adductors abductors', true),
    M('bridge', 'Glute bridges', 'On your back, feet flat. Drive your hips up, squeeze for a second, lower slowly.', 'glutes hamstrings'),
    M('air-squat', 'Bodyweight squats', 'Sit down between your knees, chest tall, and stand back up. Go a little deeper every rep.', 'quads glutes'),
    M('worlds', 'Lunge and reach', 'Step into a long lunge, put both hands down, then turn and reach the inside arm to the ceiling.', 'quads glutes upperBack', true),
    M('inchworm', 'Inchworms', 'Fold down, walk your hands out to a plank, then walk your feet back up to your hands.', 'hamstrings abs frontDelts'),
    M('ankle-rock', 'Ankle rocks', 'One foot in front, knee bent. Push the knee past your toes with the heel down, then ease back.', 'calves', true),
    M('high-knees', 'High knees', 'Quick, light steps with your knees up. Land on the balls of your feet.', 'quads calves abs'),
    M('butt-kicks', 'Heel kicks', 'Jog in place and flick your heels up behind you.', 'hamstrings calves'),
    // slow holds
    M('neck', 'Neck tilt', 'Drop your ear toward your shoulder and let the other shoulder hang heavy.', 'traps', true),
    M('chin-tuck', 'Chin tucks', 'Sit tall and slide your chin straight back, like making a double chin. Hold two seconds, relax, repeat.', 'traps upperBack'),
    M('doorway', 'Doorway chest stretch', 'Forearms on a door frame, elbows at shoulder height. Step through until your chest opens.', 'chest frontDelts'),
    M('cross-arm', 'Cross-body shoulder stretch', 'Pull one straight arm across your chest with the other. Keep that shoulder down.', 'rearDelts sideDelts', true),
    M('triceps-reach', 'Overhead triceps stretch', 'One hand down your back, elbow to the ceiling. Press the elbow back gently.', 'triceps lats', true),
    M('wrist', 'Wrist and forearm stretch', 'Arm straight, palm out. Pull your fingers back, then flip your hand and press it down.', 'forearms', true),
    M('childs', 'Child’s pose', 'Knees wide, sit back on your heels and walk your hands far forward. Breathe into your back.', 'lats lowerBack'),
    M('lat-lean', 'Side reach', 'Reach one arm up and over and lean away from it. Feel it from hip to elbow.', 'lats obliques', true),
    M('cobra', 'Cobra', 'Lie face down, hands by your ribs. Press your chest up and keep your hips on the floor.', 'abs chest'),
    M('hip-flexor', 'Half-kneeling hip stretch', 'One knee down. Tuck your tailbone and shift forward until the front of the back hip opens.', 'quads', true),
    M('quad', 'Standing quad stretch', 'Hold a wall, pull one heel to your seat and keep your knees together.', 'quads', true),
    M('ham', 'Lying hamstring stretch', 'On your back, hold behind one thigh and straighten that leg up. A soft knee is fine.', 'hamstrings calves', true),
    M('fold', 'Forward fold', 'Feet hip width, soft knees. Fold over and let your head hang.', 'hamstrings lowerBack calves'),
    M('pigeon', 'Figure four', 'On your back, ankle over the opposite knee. Pull that thigh toward you.', 'glutes abductors', true),
    M('butterfly', 'Butterfly', 'Sit tall with the soles of your feet together. Lean forward a little from your hips.', 'adductors'),
    M('calf', 'Wall calf stretch', 'Hands on a wall, one leg back, heel down and knee straight. Lean in.', 'calves', true),
    M('twist', 'Lying twist', 'On your back, drop both knees to one side and look the other way.', 'lowerBack obliques', true),
    M('knees-hug', 'Knees to chest', 'On your back, hug both knees in and rock gently.', 'lowerBack glutes'),
    M('legs-up', 'Legs up the wall', 'Lie with your legs resting up a wall. Slow breaths, longer out than in.', 'hamstrings calves'),
  ].map((m) => [m.id, m]),
);

// kind: 'warmup' (before) or 'stretch' (after, or any time). sec: seconds per
// move, or per side. days: the lifting days a warm-up is for.
export const MOBILITY = [
  { id: 'warm-push', kind: 'warmup', name: 'Push day warm-up', desc: 'Shoulders and chest, ready to press', sec: 30, days: ['push', 'upper'], moves: ['march', 'arm-circles', 'band-apart', 'cat-cow', 'scap-pushup', 'easy-pushup'] },
  { id: 'warm-pull', kind: 'warmup', name: 'Pull day warm-up', desc: 'Upper back and lats, ready to row', sec: 30, days: ['pull'], moves: ['march', 'cat-cow', 'thread', 'band-apart', 'dead-hang'] },
  { id: 'warm-legs', kind: 'warmup', name: 'Leg day warm-up', desc: 'Hips, knees and ankles, ready to squat', sec: 30, days: ['legs', 'lower'], moves: ['march', 'hip-circles', 'leg-swings', 'ankle-rock', 'bridge', 'air-squat'] },
  { id: 'warm-full', kind: 'warmup', name: 'Full body warm-up', desc: 'A bit of everything before you lift', sec: 30, days: ['full', 'auto', 'custom'], moves: ['march', 'arm-circles', 'inchworm', 'worlds', 'bridge', 'air-squat'] },
  { id: 'warm-run', kind: 'warmup', name: 'Before a run', desc: 'Loose hips and springy calves', sec: 25, days: ['cardio'], moves: ['march', 'leg-swings', 'side-swings', 'ankle-rock', 'butt-kicks', 'high-knees'] },
  { id: 'cool-upper', kind: 'stretch', name: 'After upper body', desc: 'Chest, shoulders and arms', sec: 30, days: ['push', 'pull', 'upper'], moves: ['doorway', 'cross-arm', 'triceps-reach', 'lat-lean', 'childs'] },
  { id: 'cool-legs', kind: 'stretch', name: 'After legs', desc: 'Quads, hamstrings and glutes', sec: 30, days: ['legs', 'lower'], moves: ['quad', 'hip-flexor', 'ham', 'pigeon', 'calf'] },
  { id: 'cool-run', kind: 'stretch', name: 'After a run', desc: 'Calves, hips and hamstrings', sec: 30, days: ['cardio'], moves: ['calf', 'quad', 'ham', 'hip-flexor', 'fold'] },
  { id: 'full', kind: 'stretch', name: 'Head to toe', desc: 'The long one, for a rest day', sec: 40, days: ['full'], moves: ['neck', 'doorway', 'lat-lean', 'childs', 'cobra', 'hip-flexor', 'ham', 'pigeon', 'butterfly'] },
  { id: 'morning', kind: 'stretch', name: 'Morning wake-up', desc: 'Get the stiffness out of bed', sec: 30, days: [], moves: ['cat-cow', 'childs', 'cobra', 'hip-flexor', 'fold', 'lat-lean'] },
  { id: 'desk', kind: 'stretch', name: 'Desk reset', desc: 'Undo an hour of sitting, no floor needed', sec: 25, days: [], moves: ['chin-tuck', 'neck', 'doorway', 'cross-arm', 'wrist', 'quad'] },
  { id: 'back', kind: 'stretch', name: 'Lower back and hips', desc: 'Slow and gentle, on the floor', sec: 40, days: [], moves: ['cat-cow', 'knees-hug', 'pigeon', 'twist', 'hip-flexor', 'childs'] },
  { id: 'bed', kind: 'stretch', name: 'Before bed', desc: 'Slow breathing, lights low', sec: 45, days: [], moves: ['childs', 'butterfly', 'twist', 'knees-hug', 'legs-up'] },
];

export const PACES = { short: { label: 'Quick', mult: 0.7 }, normal: { label: 'Normal', mult: 1 }, long: { label: 'Long', mult: 1.5 } };

const round5 = (n) => Math.max(15, Math.round(n / 5) * 5);

// The steps the guided timer plays: a few seconds to get into position, then
// the move, once per side where it has sides.
export function mobilitySteps(routine, pace = 'normal') {
  const sec = round5(routine.sec * (PACES[pace]?.mult || 1));
  const out = [];
  routine.moves.forEach((id, i) => {
    const m = MOVES[id];
    if (!m) return;
    const base = { name: m.name, tip: m.how, muscles: m.muscles };
    out.push({ ...base, id: `${i}r`, kind: 'ready', sec: i ? 6 : 8 });
    if (m.side) {
      out.push({ ...base, id: `${i}a`, kind: 'work', sec, note: 'First side' });
      out.push({ ...base, id: `${i}b`, kind: 'work', sec, note: 'Other side' });
    } else out.push({ ...base, id: `${i}w`, kind: 'work', sec });
  });
  return out;
}

export const stepsMinutes = (steps) => Math.max(1, Math.round(steps.reduce((a, s) => a + s.sec, 0) / 60));
