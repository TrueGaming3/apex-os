// Movement-pattern coaching shared by every exercise that uses the pattern.
// Each exercise adds its own setup line and a specific tip on top.

const H = (steps, cues, mistakes) => ({ steps, cues, mistakes });

export const HOWTO = {
  bench: H(
    ['Brace your core and pull your shoulder blades back and down.', 'Lower the weight under control to your chest.', 'Press up powerfully until your arms are straight.'],
    ['Feet stay planted the whole set.', 'Wrists stacked over elbows.'],
    ['Bouncing the weight off your chest.', 'Flaring your elbows straight out to 90 degrees.'],
  ),
  incline: H(
    ['Set your shoulder blades back and down on the bench.', 'Lower to your upper chest under control.', 'Press up until your arms are straight over your shoulders.'],
    ['Keep the bench angle around 30 degrees.', 'Elbows at roughly 45–60 degrees from your body.'],
    ['Setting the bench too steep, which turns it into a shoulder press.', 'Lifting your hips off the bench.'],
  ),
  fly: H(
    ['Start with the weights over your chest and a soft bend in your elbows.', 'Open your arms in a wide arc until you feel a stretch across your chest.', 'Hug the weights back together using your chest.'],
    ['The elbow bend stays fixed: it’s a hug, not a press.', 'Go only as low as your shoulders feel good.'],
    ['Using weights so heavy the fly turns into a press.', 'Dropping too deep and straining the front of the shoulder.'],
  ),
  cablefly: H(
    ['Take a stable stance with a slight forward lean.', 'Sweep your hands together in an arc in front of you.', 'Squeeze for a second, then let your arms open under control.'],
    ['Lead with your hands, not your shoulders.', 'Keep a soft bend in your elbows.'],
    ['Rocking your body to move the weight.', 'Shrugging your shoulders up toward your ears.'],
  ),
  cablepress: H(
    ['Brace your core and set your shoulders down.', 'Press the handles straight out in front of you.', 'Return slowly until your hands are back by your chest.'],
    ['Exhale as you press.', 'Keep your ribs down; don’t lean back.'],
    ['Letting the weight pull you out of position.', 'Rushing the return.'],
  ),
  pullover: H(
    ['Hold the weight over your chest with slightly bent arms.', 'Lower it back behind your head in an arc.', 'Pull it back over your chest using your lats and chest.'],
    ['Keep your hips low and core tight.', 'Elbow bend stays the same throughout.'],
    ['Bending the elbows more to turn it into a triceps extension.', 'Arching your lower back at the bottom.'],
  ),
  pushup: H(
    ['Set your hands under your shoulders and brace your whole body.', 'Lower your chest toward the floor as one solid plank.', 'Push the floor away until your arms are straight.'],
    ['Squeeze your glutes to keep your hips from sagging.', 'Elbows about 45 degrees from your body.'],
    ['Letting your hips sag or pike up.', 'Doing half reps without getting your chest low.'],
  ),
  dip: H(
    ['Support yourself with straight arms, shoulders down.', 'Lower by bending your elbows until your shoulders dip just below them.', 'Press back up to straight arms.'],
    ['Keep your shoulders away from your ears.', 'Control the bottom; no bouncing.'],
    ['Dropping too deep with rounded shoulders.', 'Kicking your legs to get up.'],
  ),
  benchdip: H(
    ['Straighten your arms with your hands on the bench edge.', 'Lower your body by bending your elbows to 90 degrees.', 'Press back up through your palms.'],
    ['Keep your back close to the bench.', 'Bend your knees to make it easier.'],
    ['Letting your shoulders roll forward.', 'Going deeper than your shoulders allow.'],
  ),
  hinge: H(
    ['Brace your core and pull the slack out of the bar.', 'Push the floor away with your legs while your hips and shoulders rise together.', 'Stand tall and squeeze your glutes; lower by pushing your hips back.'],
    ['Keep the weight close to your body the whole time.', 'Neutral neck: look a few feet ahead.'],
    ['Rounding your lower back.', 'Jerking the weight off the floor.'],
  ),
  rdl: H(
    ['Stand tall with soft knees and the weight close to your legs.', 'Push your hips straight back as the weight slides down your legs.', 'When you feel a strong hamstring stretch, drive your hips forward to stand.'],
    ['Your knees barely bend; this is a hip movement.', 'Keep your back flat and chest proud.'],
    ['Squatting the weight down instead of hinging.', 'Rounding your back to reach lower.'],
  ),
  swing: H(
    ['Hike the kettlebell back between your legs like a football snap.', 'Snap your hips forward hard so the bell floats up.', 'Let it fall back and hinge to receive it.'],
    ['The power comes from your hips, not your arms.', 'Plank at the top: glutes and abs tight.'],
    ['Squatting the swing.', 'Lifting the bell with your shoulders.'],
  ),
  backext: H(
    ['Cross your arms over your chest with your back flat.', 'Lower your torso by hinging at the hips.', 'Rise until your body forms a straight line; stop there.'],
    ['Squeeze your glutes to finish.', 'Move slowly.'],
    ['Over-arching past straight at the top.', 'Swinging up with momentum.'],
  ),
  row: H(
    ['Hinge to your set position with a flat back and brace.', 'Pull the weight toward your lower ribs, driving your elbows back.', 'Squeeze your shoulder blades, then lower under control.'],
    ['Your torso angle stays the same every rep.', 'Think elbows to back pockets.'],
    ['Standing up as you pull.', 'Shrugging the weight up with your traps.'],
  ),
  seatedrow: H(
    ['Sit or stand tall with arms extended and shoulders forward slightly.', 'Pull the handle toward your stomach, leading with your elbows.', 'Squeeze your shoulder blades and return slowly.'],
    ['Chest up, ribs down.', 'Let your shoulder blades move; your torso stays still.'],
    ['Leaning way back to move the weight.', 'Rounding forward at the start.'],
  ),
  invrow: H(
    ['Hang under the bar with your body straight and heels down.', 'Pull your chest up to the bar.', 'Lower until your arms are straight.'],
    ['Keep your body rigid like a plank.', 'Bend your knees to make it easier.'],
    ['Letting your hips sag.', 'Craning your neck to reach the bar.'],
  ),
  pullup: H(
    ['Start from a dead hang with your shoulders engaged.', 'Pull your elbows down toward your ribs until your chin clears the bar.', 'Lower all the way down with control.'],
    ['Lead with your chest, not your chin.', 'Squeeze your legs together to stop swinging.'],
    ['Kipping or swinging for reps.', 'Stopping short of a full hang.'],
  ),
  pulldown: H(
    ['Grip the bar, sit tall, and lean back only slightly.', 'Pull the bar to your upper chest, driving your elbows down.', 'Let the bar rise slowly until your arms are straight.'],
    ['Imagine putting your elbows in your back pockets.', 'Keep your chest up.'],
    ['Leaning back so far it becomes a row.', 'Pulling the bar behind your neck.'],
  ),
  straightarm: H(
    ['Hinge slightly with arms straight and the handle overhead.', 'Sweep the handle down in an arc to your thighs.', 'Return slowly until you feel the lats stretch.'],
    ['Arms stay straight with a soft elbow.', 'Squeeze your lats at the bottom.'],
    ['Bending your elbows into a pushdown.', 'Using your body weight to yank the handle.'],
  ),
  shrug: H(
    ['Stand tall with the weight hanging at arm’s length.', 'Lift your shoulders straight up toward your ears.', 'Pause, then lower all the way down.'],
    ['Arms stay straight like ropes.', 'Hold the top for a second.'],
    ['Rolling the shoulders in circles.', 'Bending the elbows to help.'],
  ),
  ohp: H(
    ['Brace your core and squeeze your glutes.', 'Press the weight straight up over the middle of your head.', 'Lower under control back to shoulder height.'],
    ['Keep your ribs down; don’t lean back.', 'Finish with your biceps by your ears.'],
    ['Arching your lower back to push.', 'Pressing forward instead of straight up.'],
  ),
  pike: H(
    ['Start with your hips high in an upside-down V.', 'Bend your elbows to lower your head toward the floor.', 'Press back up to straight arms.'],
    ['Weight shifts over your hands.', 'Elevate your feet to make it harder.'],
    ['Dropping your hips into a push-up.', 'Flaring elbows straight out.'],
  ),
  lateral: H(
    ['Stand tall with a slight forward lean and soft elbows.', 'Raise your arms out to the sides until they’re level with your shoulders.', 'Lower slowly over 2–3 seconds.'],
    ['Lead with your elbows, not your hands.', 'Light weight, strict form.'],
    ['Swinging the weight up with your body.', 'Shrugging as you lift.'],
  ),
  frontraise: H(
    ['Stand tall with the weight in front of your thighs.', 'Raise it straight in front of you to shoulder height.', 'Lower slowly.'],
    ['Keep a slight bend in your elbows.', 'Brace so your torso doesn’t rock.'],
    ['Leaning back to lift.', 'Going far above shoulder height.'],
  ),
  reardelt: H(
    ['Set your torso position with the weights hanging under your shoulders.', 'Open your arms out wide, squeezing the backs of your shoulders.', 'Lower under control.'],
    ['Soft elbows; think about pushing the weights out, not back.', 'Keep your neck neutral.'],
    ['Pinching your shoulder blades so your back does the work.', 'Using momentum.'],
  ),
  facepull: H(
    ['Start with arms straight toward the anchor.', 'Pull toward your face, elbows high and wide.', 'Rotate your hands back at the end, then return slowly.'],
    ['Finish like a double-biceps pose.', 'Keep your ribs down.'],
    ['Pulling to your chest with low elbows.', 'Leaning back to move heavy weight.'],
  ),
  upright: H(
    ['Hold the weight in front of your thighs.', 'Lift your elbows up and out until they reach shoulder height.', 'Lower slowly.'],
    ['Elbows always stay higher than your hands.', 'Stop at shoulder height if your shoulders pinch.'],
    ['Using a very narrow grip that strains the wrists.', 'Pulling higher than is comfortable.'],
  ),
  curl: H(
    ['Stand or sit tall with arms straight and elbows at your sides.', 'Curl the weight up by bending only at the elbow.', 'Squeeze at the top, then lower over 2–3 seconds.'],
    ['Your upper arms stay still.', 'Full range: straight arm at the bottom.'],
    ['Swinging the weight up with your hips.', 'Letting your elbows drift forward.'],
  ),
  pushdown: H(
    ['Pin your elbows to your sides with your forearms parallel to the floor.', 'Push the handle down until your arms are straight.', 'Let it rise back to the start under control.'],
    ['Only your forearms move.', 'Squeeze your triceps at the bottom.'],
    ['Leaning over the handle to push with body weight.', 'Letting your elbows flare out.'],
  ),
  ohext: H(
    ['Hold the weight overhead with your elbows pointed forward.', 'Lower it behind your head by bending your elbows.', 'Extend back up until your arms are straight.'],
    ['Keep your elbows close together.', 'Brace so your back doesn’t arch.'],
    ['Flaring the elbows out wide.', 'Cutting the range short at the bottom.'],
  ),
  skull: H(
    ['Lie on the bench with the weight over your chest, arms straight.', 'Bend at the elbows to lower the weight toward your forehead.', 'Extend your arms back to the start.'],
    ['Upper arms stay fixed, angled slightly back.', 'Move slowly near your head.'],
    ['Letting your elbows flare.', 'Turning it into a press.'],
  ),
  kickback: H(
    ['Hinge forward and lift your upper arm parallel to the floor.', 'Straighten your arm behind you.', 'Squeeze, then bend back to 90 degrees.'],
    ['Your upper arm stays still.', 'Light weight, hard squeeze.'],
    ['Swinging the weight.', 'Dropping the elbow as you tire.'],
  ),
  squat: H(
    ['Brace your core and take a breath.', 'Sit down between your heels, pushing your knees out over your toes.', 'Drive up through your whole foot until you’re standing tall.'],
    ['Chest up, weight balanced over midfoot.', 'Go as deep as you can with a flat back.'],
    ['Knees caving in.', 'Heels lifting off the floor.'],
  ),
  legpress: H(
    ['Set your feet on the platform and release the safeties.', 'Lower the platform by bending your knees toward your chest.', 'Press back up without locking your knees.'],
    ['Keep your lower back and hips on the seat.', 'Push through your whole foot.'],
    ['Going so deep your hips curl off the pad.', 'Locking your knees hard at the top.'],
  ),
  legext: H(
    ['Sit back with the pad resting on your lower legs.', 'Move the pad through the full range of the machine.', 'Return slowly to the start.'],
    ['Hold the handles to keep your hips down.', 'Pause and squeeze at the hardest point.'],
    ['Swinging the weight.', 'Lifting your hips off the seat.'],
  ),
  legcurl: H(
    ['Lie face down with your knees just off the bench edge.', 'Curl your heels toward your glutes.', 'Lower slowly until your legs are straight.'],
    ['Press your hips into the pad.', 'Point your toes up toward your shins.'],
    ['Lifting your hips to cheat the weight up.', 'Dropping the weight on the way down.'],
  ),
  splitsquat: H(
    ['Take a long split stance and brace.', 'Lower straight down until your back knee nearly touches the floor.', 'Drive up through your front heel.'],
    ['Most of your weight is on the front leg.', 'Torso stays tall or leans slightly forward.'],
    ['Front knee caving inward.', 'Pushing off the back foot.'],
  ),
  lunge: H(
    ['Stand tall and brace your core.', 'Step and lower until both knees are near 90 degrees.', 'Push through your front heel to return or step through.'],
    ['Keep your front knee over your foot.', 'Control the lowering.'],
    ['Taking too short a step.', 'Slamming your back knee into the floor.'],
  ),
  stepup: H(
    ['Place your whole foot on the box.', 'Drive through that foot to stand up on the box.', 'Step down slowly, leading with the same leg.'],
    ['Lean slightly forward over the working leg.', 'Stand all the way up at the top.'],
    ['Pushing off the trailing leg.', 'Letting the knee cave in.'],
  ),
  nordic: H(
    ['Kneel tall with your ankles secured.', 'Lean your body forward as one straight line, resisting with your hamstrings.', 'Catch yourself with your hands and push back to the start.'],
    ['Go as slowly as you can.', 'Hips stay extended; don’t bend at the waist.'],
    ['Breaking at the hips.', 'Dropping fast at the start.'],
  ),
  bridge: H(
    ['Lie on your back with your feet flat and knees bent.', 'Drive through your heels to lift your hips.', 'Squeeze your glutes at the top, then lower slowly.'],
    ['Ribs down; don’t arch your lower back.', 'Push your knees slightly out.'],
    ['Pushing from your toes.', 'Overarching at the top.'],
  ),
  hipthrust: H(
    ['Set your upper back on the bench edge with feet flat.', 'Drive your hips up until your torso and thighs are in a line.', 'Squeeze your glutes, then lower until your hips nearly touch the floor.'],
    ['Chin tucked, eyes forward at the top.', 'Shins vertical at the top.'],
    ['Arching your lower back instead of extending your hips.', 'Feet too far forward, shifting work to the hamstrings.'],
  ),
  glutekick: H(
    ['Brace your core and hold the support.', 'Push your leg straight back by squeezing your glute.', 'Return under control.'],
    ['Keep your hips square to the machine.', 'Small range, big squeeze.'],
    ['Arching your lower back to kick higher.', 'Swinging the leg.'],
  ),
  abduct: H(
    ['Sit back with your back against the pad.', 'Move your legs through the full range of the machine.', 'Return slowly without letting the weights touch.'],
    ['Pause at the end of each rep.', 'Keep your hips planted.'],
    ['Bouncing out of the bottom.', 'Rushing the return.'],
  ),
  calf: H(
    ['Start with your heels low for a full stretch.', 'Rise onto the balls of your feet as high as you can.', 'Pause, then lower slowly.'],
    ['Keep your knees straight but not locked (unless seated).', 'Pause one second in the stretch.'],
    ['Bouncing at the bottom.', 'Doing tiny half reps.'],
  ),
  plank: H(
    ['Set your elbows or hands under your shoulders.', 'Squeeze your glutes and brace your abs.', 'Hold a straight line from head to heels and breathe.'],
    ['Push the floor away.', 'Tuck your pelvis slightly.'],
    ['Hips sagging toward the floor.', 'Holding your breath.'],
  ),
  sideplank: H(
    ['Stack your elbow under your shoulder.', 'Lift your hips until your body is straight.', 'Hold and breathe.'],
    ['Push your top hip forward slightly.', 'Keep your head in line.'],
    ['Letting your hips drop.', 'Rolling your chest toward the floor.'],
  ),
  crunch: H(
    ['Lie on your back with your lower back gently pressed down.', 'Curl your ribs toward your hips, lifting your shoulder blades.', 'Lower slowly.'],
    ['Exhale as you curl up.', 'Look at the ceiling, not your knees.'],
    ['Yanking on your neck.', 'Using momentum.'],
  ),
  cablecrunch: H(
    ['Kneel and hold the rope beside your head.', 'Crunch your ribs down toward your hips.', 'Return slowly until your abs stretch.'],
    ['Hips stay still.', 'Round your spine, don’t just bow forward.'],
    ['Sitting back on your heels to pull the weight.', 'Pulling with your arms.'],
  ),
  legraise: H(
    ['Lie flat with your lower back pressed into the floor.', 'Raise your legs with control.', 'Lower slowly without letting your back arch.'],
    ['Bend your knees to make it easier.', 'Exhale on the way up.'],
    ['Lower back lifting off the floor.', 'Dropping your legs fast.'],
  ),
  hangraise: H(
    ['Hang still with your shoulders engaged.', 'Lift your legs by curling your pelvis up.', 'Lower slowly without swinging.'],
    ['Think about tilting your hips, not just lifting legs.', 'Pause at the top.'],
    ['Swinging for momentum.', 'Only lifting with your hip flexors.'],
  ),
  rollout: H(
    ['Kneel with your hands on the wheel under your shoulders.', 'Roll forward slowly, keeping your body straight.', 'Pull back with your abs to the start.'],
    ['Tuck your pelvis and squeeze your glutes.', 'Only go as far as you can keep your back flat.'],
    ['Lower back sagging at full extension.', 'Leading with your hips on the way back.'],
  ),
  deadbug: H(
    ['Lie on your back, arms up and knees at 90 degrees.', 'Slowly lower one arm and the opposite leg toward the floor.', 'Return and switch sides.'],
    ['Lower back stays pressed into the floor.', 'Exhale as you extend.'],
    ['Arching your back.', 'Moving too fast.'],
  ),
  birddog: H(
    ['Start on hands and knees with a flat back.', 'Reach one arm forward and the opposite leg back.', 'Pause, return, and switch sides.'],
    ['Keep your hips level.', 'Move slowly.'],
    ['Rotating your hips open.', 'Arching your lower back.'],
  ),
  twist: H(
    ['Sit and lean back slightly with a tall spine.', 'Rotate your shoulders to one side.', 'Rotate to the other side under control.'],
    ['Move from your ribs, not your arms.', 'Feet down to make it easier.'],
    ['Rounding your back.', 'Just swinging your arms.'],
  ),
  woodchop: H(
    ['Stand side-on to the cable in an athletic stance.', 'Pull diagonally across your body, rotating through your torso and hips.', 'Return slowly.'],
    ['Arms stay long.', 'Pivot your back foot.'],
    ['Pulling with your arms only.', 'Twisting from your lower back.'],
  ),
  climber: H(
    ['Start in a high plank.', 'Drive one knee toward your chest, then switch quickly.', 'Keep alternating.'],
    ['Hips stay level with your shoulders.', 'Hands under shoulders.'],
    ['Hips bouncing up.', 'Losing the plank shape.'],
  ),
  carry: H(
    ['Pick up the weights with a flat back.', 'Stand tall and walk with short, controlled steps.', 'Set them down carefully.'],
    ['Shoulders down and back.', 'Brace like you’re about to be poked in the stomach.'],
    ['Leaning or shrugging.', 'Rushing and letting the weights swing.'],
  ),
  thruster: H(
    ['Hold the weights at your shoulders.', 'Squat down, then drive up hard.', 'Use that drive to press the weights overhead in one motion.'],
    ['Elbows up in the squat.', 'Breathe at the top.'],
    ['Pausing between the squat and the press.', 'Arching back on the press.'],
  ),
  burpee: H(
    ['Squat down and put your hands on the floor.', 'Jump your feet back to a plank, then jump them forward.', 'Stand and jump with your arms overhead.'],
    ['Land softly.', 'Step instead of jump to scale it.'],
    ['Letting your hips sag in the plank.', 'Landing stiff-legged.'],
  ),
  jacks: H(
    ['Stand tall with feet together.', 'Jump your feet out as your arms sweep overhead.', 'Jump back to the start.'],
    ['Stay on the balls of your feet.', 'Keep a steady rhythm.'],
    ['Landing flat-footed.', 'Half arm swings.'],
  ),
  run: H(
    ['Warm up with a few minutes of easy movement.', 'Run tall with a slight forward lean and relaxed arms.', 'Cool down by walking for a few minutes.'],
    ['Land under your hips, not out in front.', 'Easy days should feel easy.'],
    ['Overstriding.', 'Starting too fast.'],
  ),
  walk: H(
    ['Start at an easy pace.', 'Build to a brisk pace you can hold.', 'Slow down for the last few minutes.'],
    ['Swing your arms naturally.', 'Stand tall.'],
    ['Holding the rails.', 'Hunching forward.'],
  ),
  bike: H(
    ['Set the seat height and resistance.', 'Pedal in smooth circles.', 'Ease the resistance down to finish.'],
    ['Keep your upper body relaxed.', 'Push and pull through the whole pedal stroke.'],
    ['Seat too low, which strains the knees.', 'Bouncing in the saddle.'],
  ),
  rowerg: H(
    ['Start at the catch: shins vertical, arms long.', 'Push with your legs, swing your hips back, then pull the handle to your ribs.', 'Return arms, hips, then legs.'],
    ['About 60% legs, 20% hips, 20% arms.', 'Smooth, not jerky.'],
    ['Pulling with the arms first.', 'Bending your knees before your hands pass them on the return.'],
  ),
  jumprope: H(
    ['Hold the handles at hip height.', 'Turn the rope with your wrists.', 'Hop just high enough to clear it.'],
    ['Stay on the balls of your feet.', 'Elbows close to your sides.'],
    ['Jumping too high.', 'Turning the rope with your whole arms.'],
  ),
  boxing: H(
    ['Get in your stance with hands up.', 'Throw combinations: jab, cross, hooks.', 'Keep moving between combinations.'],
    ['Exhale with every punch.', 'Turn your hips into power punches.'],
    ['Dropping your hands.', 'Standing flat-footed.'],
  ),
  custom: H(['Set up in a stable position.', 'Move through your full comfortable range.', 'Control the return.'], ['Brace your core.'], ['Rushing the reps.']),
};

export function howTo(ex) {
  const base = HOWTO[ex.pattern] || HOWTO.custom;
  return {
    setup: ex.setup,
    steps: base.steps,
    cues: [ex.tip, ...base.cues].filter(Boolean),
    mistakes: base.mistakes,
  };
}
