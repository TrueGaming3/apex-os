# The 3D body

`src/assets/body.bin` is the figure in the exercise demos: 15,000 points, 30,000 triangles, 25 bones and 19 muscle areas in 277 KB.

- Source: `models/male_anatomy_mobile.glb` in the npm package `ecorche-body` 0.3.2. Body and bone weights are MakeHuman (CC0). The muscle areas come from Z-Anatomy / BodyParts3D (CC BY-SA 4.0).
- Changes: muscles grouped into the 19 in `lib/muscles.js`, gaps filled, both sides made to match, surface simplified. `body.bin` is therefore also CC BY-SA 4.0. The app's code is not affected.
- The credit is shown in Settings > About. Keep it there.
- `bake.py` rebuilds the file. `lib/body3d.js` reads it.
