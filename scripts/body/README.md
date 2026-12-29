# The 3D body

`src/assets/body.bin` is the figure in the exercise demos: 15,000 points, 30,000 triangles, 25 bones and 19 muscle areas in 277 KB.

- Source: `models/male_anatomy_mobile.glb` in the npm package `ecorche-body` 0.3.2. Body and bone weights are MakeHuman (CC0). The muscle areas come from Z-Anatomy / BodyParts3D (CC BY-SA 4.0).
- Changes: muscles grouped into the 19 in `lib/muscles.js`, gaps filled, both sides made to match, surface simplified. `body.bin` is therefore also CC BY-SA 4.0. The app's code is not affected.
- The credit is shown in Settings > About. Keep it there.
- `bake.py` rebuilds the file. `lib/body3d.js` reads it.

## Checking the movements

`node scripts/body/check.mjs` plays every exercise on the real mesh and lists body parts or equipment passing through each other (cm), joints past their limits, sudden jumps, and hands or feet that miss their target. Add ids or patterns to check a few (`squat,curl`), or `0/4` to `3/4` to run it in four parts at once. A few cm of belly against thigh in a deep fold is normal.
