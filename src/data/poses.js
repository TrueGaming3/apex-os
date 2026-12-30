// Keyframes for the rotatable 3D exercise figure.
// Body frame: meters, y up, z forward (the way the figure faces), x to the figure's right.
// Targets: plain [x,y,z] = body frame. T() = relative to the torso (origin at the neck),
// S() = offset from that side's shoulder, P() = offset from the pelvis, W() = world space.
// A frame's `orient` tilts the whole body (pitch about x, roll about z) around `pivot`, then moves it by `t`.

const T = (x, y, z) => ({ m: 'torso', v: [x, y, z] });
const S = (x, y, z) => ({ m: 'shoulder', v: [x, y, z] });
const P = (x, y, z) => ({ m: 'pelvis', v: [x, y, z] });
const W = (x, y, z) => ({ m: 'world', v: [x, y, z] });

export const STAND = {
  pelvis: [0, 0.95, 0],
  lean: 0,
  twist: 0,
  shrug: 0,
  head: 0,
  hand: [0.29, 0.86, 0.04],
  elbow: [0.2, 0, -1],
  grip: 0, // turn of the forearm: 0 = palms face each other, 80 = palms down, -80 = palms up
  foot: [0.12, 0.08, 0.02],
  knee: [0, 0, 1],
  toe: [0, -0.25, 1],
  orient: { pitch: 0, roll: 0, pivot: [0, 0.95, 0], t: [0, 0, 0] },
};

const SUPINE_BENCH = { pitch: -90, roll: 0, pivot: [0, 0.95, 0], t: [0, -0.4, 0] };
const SUPINE_FLOOR = { pitch: -90, roll: 0, pivot: [0, 0.95, 0], t: [0, -0.79, 0] };
const PRONE_BENCH = { pitch: 90, roll: 0, pivot: [0, 0.95, 0], t: [0, -0.24, 0] };
const INCLINE = { pitch: -60, roll: 0, pivot: [0, 0.95, 0], t: [0, -0.42, 0] };
const LEGPRESS = { pitch: -45, roll: 0, pivot: [0, 0.95, 0], t: [0, -0.55, 0] };
const FEET = (pitch, roll = 0, t = [0, 0.125, 0]) => ({ pitch, roll, pivot: [0, 0.08, 0.02], t });
const FLAT = W(0, -0.12, 1); // a foot flat on the floor, whatever the body is doing
const ON_TOES = W(0, -1, 0.35);

const BENCH_FLAT = [
  { type: 'box', space: 'world', min: [-0.15, 0.3, -1.0], max: [0.15, 0.42, 0.12], pad: true },
  { type: 'box', space: 'world', min: [-0.07, 0, -0.8], max: [0.07, 0.3, 0] },
];
const BENCH_INCLINE = [
  { type: 'box', space: 'body', min: [-0.15, 0.98, -0.21], max: [0.15, 1.75, -0.14], pad: true },
  { type: 'box', space: 'world', min: [-0.16, 0.32, -0.16], max: [0.16, 0.39, 0.22], pad: true },
  { type: 'box', space: 'world', min: [-0.07, 0, -0.35], max: [0.07, 0.32, 0.12] },
];
const SEAT_PAD = { type: 'box', space: 'world', min: [-0.19, 0.33, -0.2], max: [0.19, 0.39, 0.24], pad: true };
const SEAT_POST = { type: 'box', space: 'world', min: [-0.06, 0, -0.15], max: [0.06, 0.33, 0.1] };
const SEAT = [SEAT_PAD, { type: 'box', space: 'body', min: [-0.15, 0.6, -0.22], max: [0.15, 1.12, -0.155], pad: true }, SEAT_POST];
const BOX = (z = 0.38, h = 0.45) => ({ type: 'box', space: 'world', min: [-0.3, 0, z - 0.2], max: [0.3, h, z + 0.25], pad: true });

// Standing poses reused by many patterns.
const HANG_DB = S(0.1, -0.59, 0.03);
const SPLIT = { foot: [0.12, 0.08, 0.36], footL: [-0.12, 0.17, -0.44], toeL: [0, -0.85, 0.55] };
const STAGGER = { pelvis: [0, 0.92, 0], foot: [0.12, 0.08, 0.2], footL: [-0.12, 0.12, -0.26], toeL: [0, -0.55, 0.85] };
const BENCH_FEET = { foot: W(0.25, 0.08, 0.46), knee: [0.3, 0, 1], toe: FLAT };
const FLOOR_FEET = { foot: W(0.15, 0.08, 0.46), knee: [0.05, 0, 1], toe: FLAT };
const SEATED = { pelvis: [0, 0.5, 0], foot: [0.15, 0.08, 0.42], knee: [0.1, 1, 1] };
const KNEEL = { pelvis: [0, 0.5, 0], foot: [0.12, 0.08, -0.44], knee: [0, -0.3, 1], toe: [0, -0.35, -1] };
const CHEST_HANDS = { hand: T(0.15, -0.1, 0.21), elbow: [0.7, -1, 0] };
const RACK = { hand: T(0.29, 0.07, 0.21), elbow: [0.3, -1, 0.3], grip: 80 };

export const POSES = {
  // ---------------- legs ----------------
  squat: {
    frames: [
      { foot: [0.18, 0.08, 0.02], toe: [0.2, -0.25, 1] },
      { pelvis: [0, 0.54, -0.25], lean: 32, foot: [0.18, 0.08, 0.02], knee: [0.6, 0, 1], toe: [0.35, -0.25, 1] },
    ],
  },
  splitsquat: {
    frames: [
      { ...SPLIT, pelvis: [0, 0.84, -0.04], hand: HANG_DB },
      { ...SPLIT, pelvis: [0, 0.53, -0.04], lean: 6, hand: HANG_DB },
    ],
  },
  lunge: {
    frames: [
      { pelvis: [0, 0.95, -0.06], hand: HANG_DB },
      { pelvis: [0, 0.76, -0.05], lean: 4, foot: [0.12, 0.15, 0.26], footL: [-0.12, 0.13, -0.2], toeL: [0, -0.6, 0.8], hand: HANG_DB },
      { ...SPLIT, pelvis: [0, 0.53, -0.04], lean: 6, hand: HANG_DB },
    ],
  },
  stepup: {
    frames: [
      { pelvis: [0, 0.93, -0.06], lean: 8, foot: [0.12, 0.53, 0.38], footL: [-0.12, 0.08, -0.14], hand: HANG_DB },
      { pelvis: [0, 1.12, 0.12], lean: 14, foot: [0.12, 0.53, 0.38], footL: [-0.12, 0.42, -0.24], toeL: [0, -0.8, 0.6], hand: HANG_DB },
      { pelvis: [0, 1.32, 0.26], lean: 8, foot: [0.12, 0.53, 0.38], footL: [-0.12, 0.66, 0.02], toeL: [0, -0.6, 0.8], hand: HANG_DB },
      { pelvis: [0, 1.38, 0.34], lean: 2, foot: [0.12, 0.53, 0.38], footL: [-0.12, 0.53, 0.38], hand: HANG_DB },
    ],
    props: [BOX(0.42, 0.45)],
  },
  legpress: {
    frames: [
      { orient: LEGPRESS, foot: W(0.17, 0.66, 0.8), toe: W(0, 1, -0.3), hand: [0.3, 0.93, 0.08], elbow: [1, 0, -0.2], knee: [0.25, 0.7, 0.7] },
      { orient: LEGPRESS, foot: W(0.17, 0.59, 0.58), toe: W(0, 1, -0.1), hand: [0.3, 0.93, 0.08], elbow: [1, 0, -0.2], knee: [0.35, 0.7, 0.7] },
    ],
    props: [
      { type: 'box', space: 'body', min: [-0.18, 1.0, -0.22], max: [0.18, 1.72, -0.15], pad: true },
      { type: 'box', space: 'world', min: [-0.18, 0.21, -0.14], max: [0.18, 0.29, 0.2], pad: true },
      { type: 'box', space: 'world', min: [-0.09, 0, -0.55], max: [0.09, 0.21, 0.4] },
      { type: 'footplate' },
    ],
  },
  legext: {
    arc: 'leg',
    frames: [
      { ...SEATED, lean: -8, foot: [0.12, 0.13, 0.36], knee: [0, 1, 0.8], hand: [0.31, 0.5, -0.02] },
      { ...SEATED, lean: -8, foot: [0.12, 0.47, 0.85], knee: [0, 1, 0.2], toe: [0, 0.9, 0.5], hand: [0.31, 0.5, -0.02] },
    ],
    props: SEAT,
  },
  legcurl: {
    arc: 'leg',
    frames: [
      { orient: PRONE_BENCH, hand: [0.27, 1.62, 0.2], elbow: [1, 0, 0.2], foot: [0.12, 0.08, 0], toe: [0, -0.7, 0.7] },
      { orient: PRONE_BENCH, hand: [0.27, 1.62, 0.2], elbow: [1, 0, 0.2], foot: [0.12, 0.58, -0.42], toe: [0, -0.9, -0.5] },
    ],
    props: [
      { type: 'box', space: 'world', min: [-0.18, 0.45, -0.32], max: [0.18, 0.56, 0.62], pad: true },
      { type: 'box', space: 'world', min: [-0.07, 0, -0.2], max: [0.07, 0.45, 0.5] },
    ],
  },
  calf: {
    frames: [
      { pelvis: [0, 1.0, -0.02], foot: [0.12, 0.13, -0.03], toe: [0, 0.25, 1], hand: HANG_DB },
      { pelvis: [0, 1.1, 0], foot: [0.12, 0.235, 0], toe: [0, -0.75, 0.66], hand: HANG_DB },
    ],
    props: [{ type: 'box', space: 'world', min: [-0.3, 0, 0.03], max: [0.3, 0.1, 0.26], pad: true }],
  },
  nordic: {
    frames: [
      { ...KNEEL, ...CHEST_HANDS },
      { ...KNEEL, ...CHEST_HANDS, pelvis: [0, 0.42, 0.25], lean: 34 },
      { ...KNEEL, pelvis: [0, 0.3, 0.36], lean: 58, hand: T(0.26, -0.02, 0.36), elbow: [1, -0.6, 0] },
    ],
  },
  abduct: {
    frames: [
      { ...SEATED, lean: -8, foot: [0.12, 0.1, 0.42], knee: [0, 1, 1], hand: [0.32, 0.5, -0.02] },
      { ...SEATED, lean: -8, foot: [0.34, 0.1, 0.36], knee: [0.8, 0.8, 1], toe: [0.5, -0.25, 1], hand: [0.32, 0.5, -0.02] },
    ],
    props: SEAT,
  },
  glutekick: {
    arc: 'leg',
    frames: [
      { lean: 14, hand: W(0.24, 1.15, 0.5), elbow: [0.5, -1, 0], grip: 60, foot: [0.12, 0.12, -0.02], footL: [-0.12, 0.08, 0.02], toeL: [0, -0.25, 1] },
      { lean: 20, hand: W(0.24, 1.15, 0.5), elbow: [0.5, -1, 0], grip: 60, foot: [0.12, 0.34, -0.58], toe: [0, -1, 0.1], footL: [-0.12, 0.08, 0.02], toeL: [0, -0.25, 1] },
    ],
    props: [{ type: 'line', a: [-0.4, 1.15, 0.5], b: [0.4, 1.15, 0.5], w: 0.03 }, { type: 'cable', anchor: [0.12, 0.1, 0.85], to: 'footR' }],
  },

  // ---------------- hinges ----------------
  hinge: {
    frames: [
      { pelvis: [0, 0.65, -0.34], lean: 50, hand: [0.34, 0.35, 0.15], elbow: [0.4, 0, -1], foot: [0.14, 0.08, 0.02], knee: [0.45, 0, 1], toe: [0.2, -0.25, 1] },
      { hand: [0.3, 0.82, 0.16], foot: [0.14, 0.08, 0.02], elbow: [0.4, 0, -1] },
    ],
  },
  rdl: {
    frames: [
      { hand: [0.27, 0.82, 0.17] },
      { pelvis: [0, 0.89, -0.24], lean: 68, hand: [0.27, 0.45, 0.2] },
    ],
  },
  swing: {
    arc: 'arm',
    frames: [
      { pelvis: [0, 0.84, -0.26], lean: 58, hand: [0.05, 0.56, 0.02], elbow: [1, 0, -0.4], grip: 60, foot: [0.24, 0.08, 0.02], knee: [0.3, 0, 1] },
      { hand: [0.05, 1.28, 0.6], elbow: [1, -0.4, 0], grip: 60, foot: [0.24, 0.08, 0.02] },
    ],
  },
  backext: {
    frames: [
      { orient: { pitch: 55, roll: 0, pivot: [0, 0.93, 0], t: [0, 0, 0] }, lean: 62, ...CHEST_HANDS },
      { orient: { pitch: 55, roll: 0, pivot: [0, 0.93, 0], t: [0, 0, 0] }, lean: 0, ...CHEST_HANDS },
    ],
    props: [
      { type: 'box', space: 'body', min: [-0.19, 0.58, 0.11], max: [0.19, 0.88, 0.18], pad: true },
      { type: 'box', space: 'world', min: [-0.06, 0, -0.1], max: [0.06, 0.62, 0.02] },
      { type: 'box', space: 'body', min: [-0.24, 0.1, -0.12], max: [0.24, 0.17, -0.06], pad: true },
    ],
  },

  // ---------------- glute bridges ----------------
  hipthrust: {
    frames: [
      { orient: SUPINE_FLOOR_T(-0.45), pelvis: [0, 1.04, -0.28], lean: 36, hand: P(0.3, 0.05, 0.2), elbow: [1, 0, -0.6], foot: W(0.17, 0.08, 0.5), knee: [0.1, 0, 1], toe: FLAT },
      { orient: SUPINE_FLOOR_T(-0.45), pelvis: [0, 0.95, 0], lean: 0, hand: P(0.3, 0.02, 0.18), elbow: [1, 0, -0.6], foot: W(0.17, 0.08, 0.5), knee: [0.1, 0, 1], toe: FLAT },
    ],
    props: [{ type: 'box', space: 'world', min: [-0.45, 0, -0.9], max: [0.45, 0.36, -0.36], pad: true }],
  },
  bridge: {
    fingers: [0, 0, 1],
    frames: [
      { orient: SUPINE_FLOOR, hand: W(0.33, 0.045, 0.06), elbow: [1, 0, -0.2], ...FLOOR_FEET },
      { orient: SUPINE_FLOOR, pelvis: [0, 0.98, 0.26], lean: -30, hand: W(0.33, 0.045, 0.06), elbow: [1, 0, -0.2], ...FLOOR_FEET },
    ],
  },

  // ---------------- chest ----------------
  bench: {
    frames: [
      { orient: SUPINE_BENCH, hand: [0.36, 1.28, 0.2], elbow: [1, -0.4, -1], grip: 80, ...BENCH_FEET },
      { orient: SUPINE_BENCH, hand: [0.29, 1.38, 0.62], elbow: [1, -0.4, -0.5], grip: 80, ...BENCH_FEET },
    ],
    props: BENCH_FLAT,
  },
  incline: {
    frames: [
      { orient: INCLINE, hand: [0.36, 1.33, 0.2], elbow: [1, -0.4, -1], grip: 80, ...BENCH_FEET },
      { orient: INCLINE, hand: [0.29, 1.5, 0.61], elbow: [1, -0.4, -0.5], grip: 80, ...BENCH_FEET },
    ],
    props: BENCH_INCLINE,
  },
  fly: {
    arc: 'arm',
    frames: [
      { orient: SUPINE_BENCH, hand: [0.13, 1.4, 0.6], elbow: [0.5, -1, 0], ...BENCH_FEET },
      { orient: SUPINE_BENCH, hand: [0.76, 1.36, 0.08], elbow: [0, -1, -0.8], ...BENCH_FEET },
    ],
    props: BENCH_FLAT,
  },
  cablefly: {
    arc: 'arm',
    frames: [
      { ...STAGGER, lean: 12, hand: [0.72, 1.48, 0.1], elbow: [0, -1, -0.8], grip: 30 },
      { ...STAGGER, lean: 12, hand: [0.09, 1.08, 0.54], elbow: [1, -0.6, -0.2], grip: 30 },
    ],
    props: [{ type: 'cable', anchor: [1.1, 2.0, -0.15], to: 'both' }],
  },
  cablepress: {
    frames: [
      { ...STAGGER, lean: 8, hand: T(0.35, -0.14, 0.18), elbow: [0.8, -0.6, -1], grip: 80 },
      { ...STAGGER, lean: 8, hand: T(0.2, -0.06, 0.6), elbow: [1, -0.6, -0.3], grip: 80 },
    ],
    props: [{ type: 'cable', anchor: [1.0, 1.25, -0.6], to: 'both' }],
  },
  pushup: {
    frames: [
      { orient: FEET(74), hand: W(0.28, 0.045, 1.3), elbow: [1, -0.6, -0.4], toe: ON_TOES },
      { orient: FEET(83.5), hand: W(0.28, 0.045, 1.3), elbow: [0.8, -0.6, -1], toe: ON_TOES },
    ],
  },
  pike: {
    frames: [
      { orient: FEET(32), lean: 106, hand: W(0.26, 0.045, 0.82), elbow: [1, -0.4, 0], toe: W(0, -1, 0.7) },
      { orient: FEET(43), lean: 104, hand: W(0.26, 0.045, 0.82), elbow: [1, -0.4, 0], toe: W(0, -1, 0.7) },
    ],
  },
  dip: {
    frames: [
      { pelvis: [0, 1.3, 0], lean: 10, hand: W(0.31, 1.2, 0.05), elbow: [0.3, 0, -1], foot: [0.09, 0.74, -0.3], toe: [0, -1, -0.5] },
      { pelvis: [0, 1.02, 0.02], lean: 22, hand: W(0.31, 1.2, 0.05), elbow: [0.3, 0, -1], foot: [0.09, 0.46, -0.28], toe: [0, -1, -0.5] },
    ],
    props: [{ type: 'line', a: [0.31, 1.2, -0.3], b: [0.31, 1.2, 0.4], w: 0.035 }, { type: 'line', a: [-0.31, 1.2, -0.3], b: [-0.31, 1.2, 0.4], w: 0.035 }],
  },
  benchdip: {
    fingers: [0, -0.3, 1],
    frames: [
      { pelvis: [0, 0.54, -0.1], hand: W(0.25, 0.475, -0.24), elbow: [0.2, 0, -1], foot: [0.12, 0.08, 0.6], knee: [0, 1, 0.3], toe: [0, 0.5, 0.9] },
      { pelvis: [0, 0.31, -0.06], hand: W(0.25, 0.475, -0.24), elbow: [0.2, 0, -1], foot: [0.12, 0.08, 0.6], knee: [0, 1, 0.3], toe: [0, 0.5, 0.9] },
    ],
    props: [{ type: 'box', space: 'world', min: [-0.45, 0, -0.65], max: [0.45, 0.43, -0.24], pad: true }],
  },
  pullover: {
    arc: 'arm',
    frames: [
      { orient: SUPINE_BENCH, hand: [0.06, 1.44, 0.58], elbow: [1, 0, 0], ...BENCH_FEET },
      { orient: SUPINE_BENCH, hand: [0.06, 1.96, 0.16], elbow: [1, 0, 0.3], ...BENCH_FEET },
    ],
    props: BENCH_FLAT,
  },

  // ---------------- shoulders ----------------
  ohp: {
    frames: [
      { ...RACK },
      { hand: [0.27, 2.0, 0.04], elbow: [1, -0.3, 0.3], grip: 80 },
    ],
  },
  lateral: {
    arc: 'arm',
    frames: [
      { hand: [0.32, 0.82, 0.05], elbow: [0, 0, -1] },
      { hand: [0.78, 1.38, 0.1], elbow: [0, 0, -1] },
    ],
  },
  frontraise: {
    arc: 'arm',
    frames: [{ hand: [0.26, 0.82, 0.17], grip: 70, elbow: [0.8, 0, -1] }, { hand: [0.21, 1.4, 0.61], grip: 70, elbow: [1, -0.6, 0] }],
  },
  reardelt: {
    arc: 'arm',
    frames: [
      { pelvis: [0, 0.88, -0.22], lean: 66, hand: S(0.04, -0.54, 0.04), elbow: [1, 0.2, -0.8] },
      { pelvis: [0, 0.88, -0.22], lean: 66, hand: S(0.55, -0.04, 0.08), elbow: [0, 0.3, -1] },
    ],
  },
  upright: {
    frames: [{ hand: [0.17, 0.83, 0.21], elbow: [1, 0, 0], grip: 80 }, { hand: [0.18, 1.24, 0.23], elbow: [1, 0.5, 0], grip: 80 }],
  },
  facepull: {
    frames: [
      { ...STAGGER, hand: [0.09, 1.5, 0.56], elbow: [1, -0.4, 0], grip: 60 },
      { ...STAGGER, hand: [0.3, 1.52, 0.22], elbow: [1, 0, -0.6], grip: 30 },
    ],
    props: [{ type: 'cable', anchor: [0, 1.6, 1.4], to: 'rope' }],
  },
  shrug: {
    frames: [{ hand: HANG_DB }, { shrug: 0.07, hand: S(0.1, -0.52, 0.03) }],
  },

  // ---------------- back ----------------
  row: {
    frames: [
      { pelvis: [0, 0.86, -0.24], lean: 50, hand: S(0.08, -0.57, 0.08), elbow: [0.5, 0, -1] },
      { pelvis: [0, 0.86, -0.24], lean: 50, hand: T(0.28, -0.36, 0.18), elbow: [0.5, 0.2, -1] },
    ],
  },
  seatedrow: {
    frames: [
      { pelvis: [0, 0.47, 0], lean: 12, hand: [0.12, 0.88, 0.68], elbow: [0.6, -0.6, -1], foot: [0.15, 0.32, 0.8], knee: [0, 1, 0.3], toe: [0, 1, 0.25] },
      { pelvis: [0, 0.47, 0], lean: -6, hand: [0.2, 0.74, 0.18], elbow: [0.5, -0.3, -1], foot: [0.15, 0.32, 0.8], knee: [0, 1, 0.3], toe: [0, 1, 0.25] },
    ],
    props: [
      { type: 'box', space: 'world', min: [-0.19, 0.28, -0.3], max: [0.19, 0.36, 0.24], pad: true },
      { type: 'box', space: 'world', min: [-0.08, 0, -0.2], max: [0.08, 0.28, 0.15] },
      { type: 'cable', anchor: [0, 0.75, 1.25], to: 'mid' },
      { type: 'box', space: 'world', min: [-0.28, 0.12, 0.88], max: [0.28, 0.58, 0.94] },
    ],
  },
  invrow: {
    frames: [
      { orient: FEET(-72, 0, [0, 0, 0]), hand: W(0.3, 1.08, -1.24), elbow: [1, 0, -0.6] },
      { orient: FEET(-58, 0, [0, 0, 0]), hand: W(0.3, 1.08, -1.24), elbow: [1, -0.6, -1] },
    ],
    props: [{ type: 'line', a: [-0.7, 1.08, -1.24], b: [0.7, 1.08, -1.24], w: 0.03 }],
  },
  pullup: {
    frames: [
      { pelvis: [0, 1.22, -0.04], hand: W(0.36, 2.25, 0.02), elbow: [1, -0.2, 0.2], foot: [0.09, 0.44, -0.2], toe: [0, -1, 0.1] },
      { pelvis: [0, 1.6, -0.1], lean: -12, hand: W(0.36, 2.25, 0.02), elbow: [1, -1, 0], foot: [0.09, 0.84, -0.26], toe: [0, -1, 0.1] },
    ],
    props: [{ type: 'line', a: [-0.75, 2.25, 0.02], b: [0.75, 2.25, 0.02], w: 0.035 }],
  },
  pulldown: {
    frames: [
      { ...SEATED, lean: -8, hand: [0.36, 1.5, 0.12], elbow: [1, -0.2, 0.2] },
      { ...SEATED, lean: -14, hand: [0.34, 1.04, 0.16], elbow: [1, -1, 0] },
    ],
    props: [SEAT_PAD, SEAT_POST, { type: 'cable', anchor: [0, 2.35, 0.14], to: 'mid' }, { type: 'box', space: 'world', min: [-0.25, 0.63, 0.2], max: [0.25, 0.69, 0.32], pad: true }],
  },
  straightarm: {
    arc: 'arm',
    frames: [
      { ...STAGGER, lean: 20, hand: [0.2, 1.68, 0.64], elbow: [1, -0.5, 0] },
      { ...STAGGER, lean: 20, hand: [0.22, 0.84, 0.36], elbow: [1, 0, -0.6] },
    ],
    props: [{ type: 'cable', anchor: [0, 2.15, 1.0], to: 'mid' }],
  },

  // ---------------- arms ----------------
  curl: {
    arc: 'arm',
    frames: [{ hand: [0.3, 0.82, 0.13], elbow: [0, 0, -1], grip: -75 }, { hand: [0.25, 1.36, 0.27], elbow: [0, -1, -0.2], grip: -75 }],
  },
  pushdown: {
    arc: 'arm',
    frames: [
      { lean: 8, hand: [0.2, 1.24, 0.33], elbow: [0.1, -0.8, -1], grip: 30 },
      { lean: 8, hand: [0.24, 0.84, 0.21], elbow: [0.2, 0, -1], grip: 30 },
    ],
    props: [{ type: 'cable', anchor: [0, 2.15, 0.45], to: 'rope' }],
  },
  ohext: {
    frames: [
      { hand: [0.09, 1.64, -0.22], elbow: [0.35, 1, 0.5] },
      { hand: [0.07, 1.99, 0.0], elbow: [0.6, 0, 1] },
    ],
  },
  skull: {
    arc: 'arm',
    frames: [
      { orient: SUPINE_BENCH, hand: [0.18, 1.44, 0.62], elbow: [0.1, -1, 0.1], grip: 80, ...BENCH_FEET },
      { orient: SUPINE_BENCH, hand: [0.18, 1.74, 0.26], elbow: [0.1, 0, 1], grip: 80, ...BENCH_FEET },
    ],
    props: BENCH_FLAT,
  },
  kickback: {
    arc: 'arm',
    frames: [
      { pelvis: [0, 0.86, -0.24], lean: 62, hand: S(0.08, -0.47, -0.1), elbow: [0, 0.4, -1] },
      { pelvis: [0, 0.86, -0.24], lean: 62, hand: S(0.08, -0.16, -0.58), elbow: [0, 1, 0] },
    ],
  },

  // ---------------- core ----------------
  plank: {
    frames: [
      { orient: FEET(84), hand: W(0.2, 0.045, 1.6), elbow: [0.1, -0.2, 1], toe: ON_TOES },
      { orient: FEET(83), hand: W(0.2, 0.045, 1.6), elbow: [0.1, -0.2, 1], toe: ON_TOES },
    ],
  },
  sideplank: {
    fingers: [0, 0, 1],
    frames: [
      { orient: { pitch: 0, roll: -76, pivot: [0, 0.08, 0.02], t: [0, 0.07, 0] }, hand: W(1.33, 0.045, 0.3), handL: P(-0.29, 0.14, 0.03), elbow: [1, 0, 0], elbowL: [-1, 0, -0.5], foot: [0.06, 0.08, -0.02], footL: [-0.06, 0.08, 0.06] },
      { orient: { pitch: 0, roll: -73, pivot: [0, 0.08, 0.02], t: [0, 0.07, 0] }, hand: W(1.33, 0.045, 0.3), handL: P(-0.29, 0.14, 0.03), elbow: [1, 0, 0], elbowL: [-1, 0, -0.5], foot: [0.06, 0.08, -0.02], footL: [-0.06, 0.08, 0.06] },
    ],
  },
  crunch: {
    frames: [
      { orient: SUPINE_FLOOR, hand: T(0.22, 0.09, 0.04), elbow: [1, 0.2, -0.2], ...FLOOR_FEET },
      { orient: SUPINE_FLOOR, lean: 26, hand: T(0.22, 0.09, 0.09), elbow: [1, 0.2, 0], ...FLOOR_FEET },
    ],
  },
  cablecrunch: {
    frames: [
      { ...KNEEL, lean: 10, hand: T(0.17, 0.06, 0.26), elbow: [0.6, -1, 0.4] },
      { ...KNEEL, pelvis: [0, 0.48, -0.1], lean: 58, hand: T(0.17, 0.02, 0.28), elbow: [0.6, -1, 0.4] },
    ],
    props: [{ type: 'cable', anchor: [0, 2.2, 0.6], to: 'rope' }],
  },
  legraise: {
    arc: 'leg',
    fingers: [0, 0, 1],
    frames: [
      { orient: SUPINE_FLOOR, hand: W(0.3, 0.045, 0.06), elbow: [1, 0, -0.2], foot: [0.09, 0.09, -0.02], toe: [0, -0.4, 1] },
      { orient: SUPINE_FLOOR, hand: W(0.3, 0.045, 0.06), elbow: [1, 0, -0.2], foot: [0.09, 0.98, 0.85], knee: [0, 1, 0.1], toe: [0, 1, 0.4] },
    ],
  },
  hangraise: {
    arc: 'leg',
    frames: [
      { pelvis: [0, 1.22, -0.02], hand: W(0.32, 2.25, 0.02), elbow: [1, -0.2, 0.2], foot: [0.09, 0.38, 0], toe: [0, -0.8, 0.6] },
      { pelvis: [0, 1.25, -0.08], lean: -10, hand: W(0.32, 2.25, 0.02), elbow: [1, -0.2, 0.2], foot: [0.09, 1.24, 0.76], knee: [0, 1, 0.1], toe: [0, 0.9, 0.5] },
    ],
    props: [{ type: 'line', a: [-0.75, 2.25, 0.02], b: [0.75, 2.25, 0.02], w: 0.035 }],
  },
  rollout: {
    frames: [
      { ...KNEEL, pelvis: [0, 0.47, 0.02], lean: 60, hand: W(0.13, 0.12, 0.56), elbow: [1, 0, -0.6], grip: 80 },
      { ...KNEEL, pelvis: [0, 0.36, 0.31], lean: 76, hand: W(0.13, 0.12, 1.2), elbow: [1, 0, -0.6], grip: 80 },
    ],
    props: [{ type: 'wheel' }],
  },
  deadbug: {
    arc: 'arm',
    frames: [
      { orient: SUPINE_FLOOR, pelvis: [0, 0.95, -0.06], hand: [0.2, 1.42, 0.5], elbow: [1, -0.3, 0], foot: [0.12, 0.53, 0.42], knee: [0, 0.3, 1], toe: [0, 0.3, 1] },
      { orient: SUPINE_FLOOR, pelvis: [0, 0.95, -0.06], hand: [0.24, 1.94, 0.04], handL: [-0.2, 1.42, 0.5], elbow: [1, -0.3, 0.2], elbowL: [-1, -0.3, 0], foot: [0.12, 0.53, 0.42], footL: [-0.12, 0.13, 0.16], knee: [0, 0.3, 1], toe: [0, 0.3, 1] },
    ],
  },
  birddog: {
    arc: 'arm',
    frames: [
      { ...KNEEL, lean: 84, hand: W(0.2, 0.045, 0.5), elbow: [1, 0, -0.8] },
      { ...KNEEL, lean: 84, hand: W(0.22, 0.6, 1.0), handL: W(-0.2, 0.045, 0.5), elbow: [1, 0, -0.8], elbowL: [-1, 0, -0.8], footL: [-0.12, 0.52, -0.84], kneeL: [0, -1, 0.2], toeL: [0, -0.8, -0.7] },
    ],
  },
  twist: {
    loop: 'wave',
    frames: [
      { pelvis: [0, 0.095, 0], lean: -40, twist: 32, hand: T(0.1, -0.2, 0.36), elbow: [1, -0.6, 0], foot: [0.12, 0.24, 0.66], knee: [0, 1, 0.3], toe: [0, 0.6, 0.8] },
      { pelvis: [0, 0.095, 0], lean: -40, twist: -32, hand: T(0.1, -0.2, 0.36), elbow: [1, -0.6, 0], foot: [0.12, 0.24, 0.66], knee: [0, 1, 0.3], toe: [0, 0.6, 0.8] },
    ],
  },
  woodchop: {
    arc: 'arm',
    frames: [
      { foot: [0.22, 0.08, 0.02], twist: 35, hand: [0.42, 1.62, 0.36], handL: [0.3, 1.62, 0.4], elbow: [1, -1, 0], elbowL: [-0.6, -1, 0.3], grip: 60 },
      { foot: [0.22, 0.08, 0.02], twist: -35, hand: [-0.28, 0.98, 0.42], handL: [-0.4, 0.98, 0.36], elbow: [0.6, -1, 0.3], elbowL: [-1, -1, 0], grip: 60 },
    ],
    props: [{ type: 'cable', anchor: [1.05, 2.05, 0.1], to: 'mid' }],
  },
  climber: {
    loop: 'wave',
    frames: [
      { orient: FEET(74), hand: W(0.28, 0.045, 1.3), elbow: [1, -0.6, -0.4], toe: ON_TOES, foot: [0.12, 0.62, 0.17], footL: [-0.12, 0.08, 0.02], knee: [0.3, 1, 0.5], kneeL: [0, 0, 1] },
      { orient: FEET(74), hand: W(0.28, 0.045, 1.3), elbow: [1, -0.6, -0.4], toe: ON_TOES, foot: [0.12, 0.08, 0.02], footL: [-0.12, 0.62, 0.17], knee: [0, 0, 1], kneeL: [-0.3, 1, 0.5] },
    ],
  },

  // ---------------- full body ----------------
  thruster: {
    frames: [
      { pelvis: [0, 0.54, -0.25], lean: 26, ...RACK, foot: [0.18, 0.08, 0.02], knee: [0.6, 0, 1], toe: [0.35, -0.25, 1] },
      { pelvis: [0, 0.92, 0], ...RACK, foot: [0.18, 0.08, 0.02], toe: [0.2, -0.25, 1] },
      { hand: [0.27, 2.0, 0.04], elbow: [1, -0.3, 0.3], grip: 80, foot: [0.18, 0.08, 0.02], toe: [0.2, -0.25, 1] },
    ],
  },
  burpee: {
    loop: 'cycle',
    arc: 'arm',
    frames: [
      { hand: [0.3, 0.84, 0.08], elbow: [0.6, 0, -1] },
      { pelvis: [0, 0.48, -0.18], lean: 78, hand: W(0.26, 0.045, 0.36), elbow: [1, 0, -0.6], foot: [0.2, 0.1, 0.0], knee: [0.8, 0, 1], toe: [0.4, -0.5, 1] },
      { orient: FEET(74), hand: W(0.28, 0.045, 1.3), elbow: [1, -0.6, -0.4], toe: ON_TOES },
      { pelvis: [0, 0.48, -0.18], lean: 78, hand: W(0.26, 0.045, 0.36), elbow: [1, 0, -0.6], foot: [0.2, 0.1, 0.0], knee: [0.8, 0, 1], toe: [0.4, -0.5, 1] },
      { hand: [0.24, 1.7, 0.5], elbow: [1, -0.4, 0] },
      { pelvis: [0, 0.95, 0], orient: { pitch: 0, roll: 0, pivot: [0, 0.95, 0], t: [0, 0.2, 0] }, hand: [0.27, 1.95, 0.08], elbow: [1, -0.4, 0], foot: [0.12, 0.1, 0], toe: [0, -0.9, 0.5] },
      { hand: [0.5, 1.2, 0.35], elbow: [0.6, 0, -1] },
    ],
  },
  jacks: {
    loop: 'wave',
    arc: 'arm',
    frames: [
      { hand: [0.31, 0.86, 0.06], elbow: [0, 0, -1], foot: [0.1, 0.08, 0.02] },
      { pelvis: [0, 0.88, 0], hand: [0.36, 1.88, 0.1], elbow: [0.3, 0, -1], foot: [0.38, 0.08, 0.02], knee: [0.4, 0, 1], toe: [0.3, -0.25, 1] },
    ],
  },
  carry: { gait: 'walk', hand: HANG_DB },

  // ---------------- cardio ----------------
  run: { gait: 'run' },
  walk: { gait: 'walk' },
  bike: { gait: 'bike' },
  rowerg: {
    frames: [
      { pelvis: [0, 0.4, 0.08], lean: 4, hand: [0.14, 0.72, 0.72], elbow: [0.6, -0.4, -1], foot: [0.13, 0.28, 0.72], knee: [0.15, 1, 0.3], toe: [0, 0.8, 0.6], grip: 80 },
      { pelvis: [0, 0.4, -0.1], lean: 4, hand: [0.14, 0.78, 0.5], elbow: [0.6, -0.4, -1], foot: [0.13, 0.28, 0.72], knee: [0.15, 1, 0.3], toe: [0, 0.8, 0.6], grip: 80 },
      { pelvis: [0, 0.4, -0.12], lean: -16, hand: T(0.2, -0.27, 0.19), elbow: [0.8, -0.3, -1], foot: [0.13, 0.28, 0.72], knee: [0.15, 1, 0.3], toe: [0, 0.8, 0.6], grip: 80 },
    ],
    props: [{ type: 'box', space: 'world', min: [-0.06, 0.12, -0.6], max: [0.06, 0.2, 1.0] }, { type: 'seat' }, { type: 'cable', anchor: [0, 0.62, 1.05], to: 'mid' }],
  },
  jumprope: { gait: 'rope' },
  boxing: { gait: 'boxing' },
  custom: {
    arc: 'arm',
    frames: [{ hand: [0.31, 0.84, 0.05] }, { hand: [0.26, 1.3, 0.34], elbow: [0.2, -1, -0.2] }],
  },
};

// Lightweight helper because the hip thrust needs the floor orientation with its own height.
function SUPINE_FLOOR_T(ty) {
  return { pitch: -90, roll: 0, pivot: [0, 0.95, 0], t: [0, ty, 0] };
}

// Exercise-specific tweaks layered on top of the pattern.
export function poseFor(ex) {
  const base = POSES[ex.pattern] || POSES.custom;
  const out = { ...base, frames: base.frames ? base.frames.map((f) => ({ ...f })) : undefined, props: [...(base.props || [])] };
  const prop = ex.prop;
  const mod = ex.mod;
  const frames = out.frames;

  // A bar needs room in front of the legs; dumbbells hang at the sides.
  const straight = ['bar', 'machine'].includes(prop) && ex.load !== 'db';
  if (frames && ['shrug', 'row'].includes(ex.pattern) && straight) frames.forEach((f, i) => ex.pattern === 'shrug' && Object.assign(f, { hand: [0.27, i ? 0.88 : 0.82, 0.17] }));
  // What the hands hold changes where they sit during squats and split squats.
  if (frames && ['squat', 'splitsquat'].includes(ex.pattern)) {
    const h = SQUAT_HANDS[prop] || (ex.load === 'bw' ? SQUAT_HANDS.none : SQUAT_HANDS.db);
    frames.forEach((f) => Object.assign(f, h));
  }
  if (frames && ex.pattern === 'calf' && SQUAT_HANDS[prop] && (prop === 'barback' || prop === 'machine')) frames.forEach((f) => Object.assign(f, SQUAT_HANDS[prop]));
  if (frames && ['lunge', 'calf', 'stepup', 'shrug'].includes(ex.pattern) && ex.load === 'bw' && !prop) frames.forEach((f) => Object.assign(f, { hand: P(0.28, 0.13, 0.03), elbow: [1, 0, -0.7] }));

  if (ex.pattern === 'squat' && SQUAT_HANDS[prop] === SQUAT_HANDS.db) {
    // Dumbbells hang outside the knees, so the knees stay in.
    frames.forEach((f, i) => Object.assign(f, { hand: S(0.16, i ? -0.55 : -0.58, 0), foot: [0.11, 0.08, 0.02], knee: [0, 0, 1], toe: [0, -0.25, 1] }));
    Object.assign(frames[1], { pelvis: [0, 0.6, -0.26] });
  }
  if (ex.pattern === 'hinge' && ex.load === 'bw') frames.forEach((f, i) => (f.hand = i ? [0.3, 0.86, 0.14] : [0.34, 0.42, 0.16]));
  if (ex.pattern === 'abduct' && prop === 'band') {
    // Side steps in a half squat with a band around the knees.
    out.loop = 'wave';
    out.frames = [0.12, 0.3].map((x) => ({ pelvis: [0, 0.8, -0.14], lean: 24, foot: [x, 0.08, 0.02], knee: [x, 0, 1], ...CHEST_HANDS }));
    out.props = [];
  }
  if (['abduct', 'bridge'].includes(ex.pattern) && prop === 'band') out.props.push({ type: 'loop' });
  // Seated variations of standing presses/raises/curls.
  if (mod === 'seated' && frames && !['fly', 'reardelt', 'calf'].includes(ex.pattern)) {
    for (const f of frames) {
      const lift = (v) => (Array.isArray(v) ? [v[0], v[1] - 0.45, v[2]] : v);
      Object.assign(f, SEATED);
      for (const k of ['footL', 'toeL', 'kneeL', 'lean']) delete f[k];
      if (Array.isArray(f.hand)) f.hand = lift(f.hand);
      if (['curl', 'lateral', 'upright', 'frontraise'].includes(ex.pattern) && Array.isArray(f.hand)) f.hand = [f.hand[0] + 0.06, f.hand[1], f.hand[2] + (ex.pattern === 'curl' || ex.pattern === 'lateral' ? 0 : 0.05)]; // clear of the thighs
    }
    out.props.push(...SEAT);
  }
  if (ex.pattern === 'fly' && mod === 'seated') {
    out.frames = [
      { pelvis: [0, 0.5, 0], foot: [0.15, 0.08, 0.42], knee: [0, 1, 1], hand: [0.1, 0.94, 0.56], elbow: [1, -1, 0] },
      { pelvis: [0, 0.5, 0], foot: [0.15, 0.08, 0.42], knee: [0, 1, 1], hand: [0.74, 0.95, 0.12], elbow: [0, -1, -0.6] },
    ];
    out.props = [...SEAT];
  }
  if (ex.pattern === 'fly' && mod === 'incline') {
    out.frames = frames.map((f) => ({ ...f, orient: INCLINE }));
    out.props = BENCH_INCLINE;
  }
  if (ex.pattern === 'calf' && mod === 'seated') {
    out.frames = [
      { ...SEATED, foot: [0.13, 0.13, 0.4], hand: [0.17, 0.68, 0.36], elbow: [1, -0.4, -0.6], grip: 80, toe: [0, 0.2, 1] },
      { ...SEATED, foot: [0.13, 0.21, 0.42], hand: [0.17, 0.74, 0.36], elbow: [1, -0.4, -0.6], grip: 80, toe: [0, -0.6, 0.8] },
    ];
    out.props = [SEAT_PAD, SEAT_POST, { type: 'box', space: 'world', min: [-0.28, 0, 0.46], max: [0.28, 0.1, 0.68], pad: true }];
  }
  if (ex.pattern === 'bench' && mod === 'floor') {
    out.frames = [
      { orient: SUPINE_FLOOR, hand: [0.4, 1.28, 0.26], elbow: [1, -0.6, -1], grip: 60, ...FLOOR_FEET },
      { orient: SUPINE_FLOOR, hand: [0.28, 1.38, 0.62], elbow: [1, -0.4, -0.5], grip: 60, ...FLOOR_FEET },
    ];
    out.props = [];
  }
  if (ex.pattern === 'pushup' && mod === 'incline') {
    out.frames = [
      { orient: FEET(51), hand: W(0.28, 0.495, 1.06), elbow: [1, -0.6, -0.4], toe: ON_TOES },
      { orient: FEET(61), hand: W(0.28, 0.495, 1.06), elbow: [0.8, -0.6, -1], toe: ON_TOES },
    ];
    out.props = [{ type: 'box', space: 'world', min: [-0.45, 0, 1.0], max: [0.45, 0.45, 1.35], pad: true }];
  }
  if (ex.pattern === 'pushup' && mod === 'decline') {
    out.frames = [
      { orient: FEET(91.5, 0, [0, 0.49, 0]), hand: W(0.28, 0.045, 1.34), elbow: [1, -0.6, -0.4], toe: ON_TOES },
      { orient: FEET(101, 0, [0, 0.49, 0]), hand: W(0.28, 0.045, 1.34), elbow: [0.8, -0.6, -1], toe: ON_TOES },
    ];
    out.props = [{ type: 'box', space: 'world', min: [-0.3, 0, -0.25], max: [0.3, 0.38, 0.25], pad: true }];
  }
  if (ex.pattern === 'plank' && mod === 'high') {
    // Shoulder taps: one hand stays down while the other touches the shoulder.
    const down = (x) => W(x, 0.045, 1.3);
    const tap = { orient: FEET(74), toe: ON_TOES };
    out.loop = 'wave';
    out.frames = [
      { ...tap, hand: T(0.02, -0.14, 0.2), handL: down(-0.24), elbow: [1, -1, 0], elbowL: [-1, -0.6, -0.4] },
      { ...tap, hand: down(0.24), handL: T(-0.02, -0.14, 0.2), elbow: [1, -0.6, -0.4], elbowL: [-1, -1, 0] },
    ];
  }
  if (ex.pattern === 'bridge' && mod === 'curl') {
    out.frames = [
      { ...frames[1], pelvis: [0, 0.98, 0.2], lean: -24 },
      { ...frames[1], pelvis: [0, 0.95, 0.1], lean: -12, foot: W(0.15, 0.08, 0.84) },
    ];
  }
  if (ex.pattern === 'climber' && ex.load === 'stack') {
    // The machine is upright: hands and feet climb a rail.
    const up = { lean: 8, elbow: [1, -1, 0], grip: 60, toe: [0, -0.4, 1] };
    out.frames = [
      { ...up, hand: [0.24, 1.78, 0.5], handL: [-0.24, 1.42, 0.52], elbowL: [-1, -1, 0], foot: [0.13, 0.42, 0.22], footL: [-0.13, 0.12, 0.08] },
      { ...up, hand: [0.24, 1.42, 0.52], handL: [-0.24, 1.78, 0.5], elbowL: [-1, -1, 0], foot: [0.13, 0.12, 0.08], footL: [-0.13, 0.42, 0.22] },
    ];
    out.props = [{ type: 'box', space: 'world', min: [-0.06, 0, 0.6], max: [0.06, 2.0, 0.68] }];
  }
  if (ex.pattern === 'twist' && ex.load === 'stack') {
    out.frames = [32, -32].map((twist) => ({ ...SEATED, twist, hand: T(0.24, -0.16, 0.34), elbow: [1, -1, 0] }));
    out.props = [...SEAT];
  }
  if (ex.pattern === 'curl' && mod === 'preacher') {
    // Upper arms rest on the slanted pad.
    out.frames = [
      { ...SEATED, hand: [0.2, 0.6, 0.5], elbow: [0, -1, -0.4], grip: -75 },
      { ...SEATED, hand: [0.2, 1.05, 0.3], elbow: [0, -1, 0.3], grip: -75 },
    ];
    out.props = [SEAT_PAD, SEAT_POST, { type: 'box', space: 'world', min: [-0.27, 0.42, 0.3], max: [0.27, 0.8, 0.36], tilt: -45, pad: true }];
  }
  if (ex.pattern === 'curl' && mod === 'drag') Object.assign(frames[1], { hand: [0.27, 1.16, 0.19], elbow: [0.1, -0.2, -1] });
  if (ex.pattern === 'curl' && mod === 'spider') {
    out.frames = [
      { pelvis: [0, 0.8, -0.2], lean: 45, hand: S(0.04, -0.6, 0.06), elbow: [0, 0, -1], grip: -75 },
      { pelvis: [0, 0.8, -0.2], lean: 45, hand: S(0.04, -0.1, 0.24), elbow: [0, -1, -0.2], grip: -75 },
    ];
    out.props = [{ type: 'box', space: 'world', min: [-0.13, 0.62, 0.09], max: [0.13, 1.1, 0.15], tilt: 45, pad: true }, { type: 'box', space: 'world', min: [-0.05, 0, 0.15], max: [0.05, 0.72, 0.24] }];
  }
  if (ex.pattern === 'dip' && mod === 'lean') frames.forEach((f) => (f.lean = (f.lean || 0) + 14));
  if (ex.pattern === 'squat' && mod === 'jump') {
    out.loop = 'cycle';
    out.frames = [frames[1], { ...frames[0], pelvis: [0, 1.18, 0], foot: [0.18, 0.33, 0.02], toe: [0.1, -0.9, 0.4] }, frames[0]];
  }
  if (ex.pattern === 'squat' && mod === 'hold') {
    out.frames = [{ ...frames[1], pelvis: [0, 0.52, -0.42], lean: 0, knee: [0, 0, 1], toe: [0, -0.25, 1], foot: [0.14, 0.08, 0.02] }, { ...frames[1], pelvis: [0, 0.52, -0.42], lean: 0, knee: [0, 0, 1], toe: [0, -0.25, 1], foot: [0.14, 0.08, 0.02], shrug: 0.01 }];
    out.props = [{ type: 'box', space: 'world', min: [-0.5, 0, -0.68], max: [0.5, 1.9, -0.6] }];
  }
  if (ex.pattern === 'squat' && mod === 'pistol') {
    out.frames = [
      { ...frames[0], pelvis: [0, 0.93, 0], foot: [0.06, 0.08, 0.02], footL: [-0.13, 0.42, 0.62], kneeL: [0, 1, 0.5], toeL: [0, 0.8, 0.8] },
      { ...frames[1], pelvis: [0, 0.52, -0.26], lean: 32, footL: [-0.15, 0.34, 0.58], kneeL: [0, 1, 0.5], toeL: [0, 0.8, 0.8], foot: [0.06, 0.08, 0.02] },
    ];
  }
  if (ex.pattern === 'lunge' && mod === 'side') {
    out.frames = [
      { pelvis: [0, 0.84, 0], foot: [0.45, 0.08, 0.02], footL: [-0.45, 0.08, 0.02], toe: [0.3, -0.25, 1], toeL: [-0.3, -0.25, 1], ...GOBLET },
      { pelvis: [0.28, 0.6, -0.14], lean: 28, foot: [0.45, 0.08, 0.02], footL: [-0.45, 0.08, 0.02], knee: [0.6, 0, 1], kneeL: [-0.3, 0, 1], toe: [0.4, -0.25, 1], toeL: [-0.3, -0.25, 1], ...GOBLET },
    ];
  }
  if (ex.pattern === 'splitsquat' && mod === 'rear') {
    out.frames = frames.map((f) => ({ ...f, foot: [0.12, 0.08, 0.36], footL: [-0.12, 0.5, -0.58], toeL: [0, -0.3, -1] }));
    out.props.push({ type: 'box', space: 'world', min: [-0.25, 0, -0.85], max: [0.25, 0.42, -0.5], pad: true });
  }
  if (ex.pattern === 'stepup' && mod === 'jump') {
    const both = (x, y, z, toe) => ({ foot: [x, y, z], footL: [-x, y, z], toe, toeL: [-toe[0], toe[1], toe[2]] });
    out.arc = 'arm';
    out.frames = [
      { pelvis: [0, 0.66, -0.32], lean: 38, ...both(0.16, 0.08, -0.12, [0.2, -0.25, 1]), knee: [0.4, 0, 1], hand: S(0.14, -0.4, -0.3), elbow: [0.3, 0, -1] },
      { pelvis: [0, 1.22, -0.08], lean: 10, ...both(0.16, 0.6, -0.06, [0.1, -0.5, 1]), knee: [0.4, 0, 1], hand: [0.27, 1.6, 0.45], elbow: [1, -1, 0] },
      { pelvis: [0, 1.1, 0.24], lean: 26, ...both(0.16, 0.53, 0.44, [0.2, -0.25, 1]), knee: [0.4, 0, 1], hand: S(0.08, -0.22, 0.4), elbow: [1, -1, 0] },
    ];
    out.props = [BOX(0.5, 0.45)];
  }
  if (ex.pattern === 'stepup' && mod === 'stairs') out.loop = 'wave';
  if (ex.pattern === 'hinge' && mod === 'sumo') frames.forEach((f) => Object.assign(f, { pelvis: f.pelvis || [0, 0.89, 0], lean: f.lean ? 40 : 0, foot: [0.38, 0.08, 0.02], knee: [1, 0, 1], toe: [0.7, -0.25, 1], hand: [0.14, Math.max(0.41, f.hand[1]), f.hand[2]] }));
  if (ex.pattern === 'hinge' && prop === 'trap') frames.forEach((f) => (f.hand = Array.isArray(f.hand) ? [0.34, f.hand[1], 0.05] : f.hand));
  if (ex.pattern === 'hinge' && mod === 'rack') frames[0] = { ...frames[0], pelvis: [0, 0.83, -0.22], lean: 40, hand: [0.3, 0.53, 0.18] };
  if (ex.pattern === 'hinge' && prop === 'kb') frames.forEach((f) => Object.assign(f, { hand: [0.05, f.hand[1] + 0.06, f.hand[2]], elbow: [1, 0, -0.4], grip: 60, foot: [0.24, 0.08, 0.02], knee: [0.6, 0, 1], toe: [0.4, -0.25, 1] }));
  if (ex.pattern === 'rdl' && mod === 'one') frames[1] = { ...frames[1], footL: [-0.1, 0.74, -1.0], kneeL: [0, -1, 0.3], toeL: [0, -1, -0.3] };
  if (ex.pattern === 'rdl' && prop === 'barback') frames.forEach((f) => Object.assign(f, SQUAT_HANDS.barback));
  if (ex.pattern === 'rdl' && mod === 'through') frames.forEach((f, i) => Object.assign(f, { hand: i ? [0.05, 0.5, 0.0] : [0.05, 0.82, 0.18], elbow: [1, 0, -0.4], foot: [0.26, 0.08, 0.02] }));
  if (ex.pattern === 'row' && mod === 'flat') frames.forEach((f) => Object.assign(f, { lean: 74, pelvis: [0, 0.86, -0.28] }));
  if (ex.pattern === 'row' && mod === 'one') {
    out.frames = frames.map((f) => ({ ...f, lean: 70, pelvis: [0, 0.88, -0.12], foot: [0.16, 0.08, 0.0], handL: W(-0.2, 0.485, 0.42), elbowL: [-1, 0, -0.6], footL: [-0.15, 0.52, -0.54], kneeL: [0, -0.5, 1], toeL: [0, -0.3, -1] }));
    out.props.push({ type: 'box', space: 'world', min: [-0.34, 0.33, -0.62], max: [-0.06, 0.44, 0.62], pad: true }, { type: 'box', space: 'world', min: [-0.25, 0, -0.45], max: [-0.15, 0.33, 0.45] });
  }
  if (['row', 'reardelt'].includes(ex.pattern) && ['chest', 'incline'].includes(mod)) {
    out.props.push({ type: 'box', space: 'world', min: [-0.12, 0.74, 0.12], max: [0.12, 1.2, 0.18], tilt: 45, pad: true }, { type: 'box', space: 'world', min: [-0.05, 0, 0.16], max: [0.05, 0.86, 0.26] });
    out.frames = frames.map((f) => ({ ...f, lean: 45, pelvis: [0, 0.86, -0.2] }));
  }
  if (ex.pattern === 'reardelt' && mod === 'seated') {
    out.frames = [
      { ...SEATED, hand: [0.14, 0.94, 0.6], elbow: [1, -0.5, 0], grip: 0 },
      { ...SEATED, hand: [0.76, 0.95, 0.06], elbow: [0.2, -0.5, -1], grip: 0 },
    ];
    out.props = [SEAT_PAD, SEAT_POST];
  }
  if (ex.pattern === 'ohp' && mod === 'dip') {
    out.loop = 'cycle';
    out.frames = [frames[0], { ...frames[0], pelvis: [0, 0.87, -0.03] }, frames[1], frames[0]];
  }
  if (mod === 'one' && ['ohp', 'lateral', 'curl', 'pushdown', 'kickback', 'seatedrow', 'pulldown', 'carry', 'row'].includes(ex.pattern)) out.oneHand = true;
  if (mod === 'one' && out.frames && ['ohp', 'lateral', 'curl', 'pushdown', 'kickback', 'seatedrow', 'pulldown', 'carry'].includes(ex.pattern)) {
    out.frames = out.frames.map((f) => ({ ...f, handL: S(-0.1, -0.53, 0.05), elbowL: [-0.2, 0, -1] }));
  }
  if (ex.pattern === 'curl' && mod === 'incline') {
    out.frames = [
      { orient: { ...INCLINE, pitch: -40 }, hand: S(0.1, -0.46, -0.36), elbow: [0, 0, -1], grip: -75, ...BENCH_FEET },
      { orient: { ...INCLINE, pitch: -40 }, hand: S(0.08, -0.14, 0.2), elbow: [0, -1, -0.5], grip: -75, ...BENCH_FEET },
    ];
    out.props = BENCH_INCLINE;
  }
  if (ex.pattern === 'facepull' && (mod === 'apart' || mod === 'fly')) {
    out.frames = [{ ...frames[0], hand: [0.13, 1.38, 0.58], elbow: [1, -0.6, 0], grip: 0 }, { ...frames[0], hand: [0.76, 1.4, 0.16], elbow: [0.2, -0.6, -1], grip: 0 }];
    out.arc = 'arm';
    out.props = [{ type: 'cable', anchor: [-0.7, 1.45, 1.2], to: 'both' }];
    if (mod === 'apart') out.props = [];
  }
  if (ex.pattern === 'cablepress' && mod === 'pallof') {
    out.frames = [{ ...frames[0], hand: [0.07, 1.2, 0.3], elbow: [1, -0.8, -0.4], grip: 0 }, { ...frames[1], hand: [0.07, 1.27, 0.62], elbow: [1, -0.8, -0.2], grip: 0 }];
    out.props = [{ type: 'cable', anchor: [1.25, 1.25, 0.2], to: 'mid' }];
  }
  if (ex.pattern === 'cablefly' && mod === 'low') {
    out.frames = [{ ...frames[0], hand: [0.52, 0.94, 0.08], elbow: [0.2, 0, -1], grip: -60 }, { ...frames[1], hand: [0.1, 1.42, 0.62], grip: -60 }];
    out.props = [{ type: 'cable', anchor: [1.1, 0.25, -0.15], to: 'both' }];
  }
  if (ex.pattern === 'cablepress' && mod === 'seated') out.props = [...SEAT];
  if (ex.pattern === 'pullup' && mod === 'under') frames.forEach((f) => Object.assign(f, { hand: W(0.22, 2.25, 0.02), elbow: [0.2, -1, 0.9] }));
  if (ex.pattern === 'hangraise' && mod === 'knee') frames[1] = { ...frames[1], foot: [0.09, 0.96, 0.36], toe: [0, -0.4, 1] };
  if (ex.pattern === 'legraise' && mod === 'hollow') {
    out.frames = [{ ...frames[0], pelvis: [0, 0.95, -0.06], lean: 14, hand: S(0.03, 0.52, 0.24), elbow: [1, 0, 0.2], foot: [0.09, 0.12, 0.2], toe: [0, -0.8, 0.6] }, { ...frames[0], pelvis: [0, 0.95, -0.06], lean: 16, hand: S(0.03, 0.52, 0.26), elbow: [1, 0, 0.2], foot: [0.09, 0.13, 0.23], toe: [0, -0.8, 0.6] }];
  }
  if (ex.pattern === 'legraise' && mod === 'reverse') {
    out.frames = [{ ...frames[0], foot: [0.09, 0.56, 0.42], knee: [0.1, 0.3, 1], toe: [0, 0.2, 1] }, { ...frames[0], pelvis: [0, 1.0, 0.12], lean: -14, foot: [0.09, 0.98, 0.64], knee: [0.2, 1, 0.6], toe: [0, 0.9, 0.7] }];
  }
  if (ex.pattern === 'crunch' && mod === 'situp') Object.assign(frames[1], { lean: 62, hand: T(0.18, -0.08, 0.27), elbow: [1, -1, 0] }, Object.assign(frames[0], { hand: T(0.18, -0.08, 0.23), elbow: [1, -1, 0] }) && {});
  if (ex.pattern === 'crunch' && mod === 'bicycle') {
    out.loop = 'wave';
    out.frames = [
      { ...frames[1], hand: T(0.18, 0.09, 0.08), pelvis: [0, 0.95, -0.05], twist: 17, lean: 24, foot: [0.11, 0.13, 0.2], footL: [-0.11, 0.5, 0.54], toe: [0, 0, 1], knee: [0, 0.3, 1] },
      { ...frames[1], hand: T(0.18, 0.09, 0.08), pelvis: [0, 0.95, -0.05], twist: -17, lean: 24, foot: [0.11, 0.5, 0.54], footL: [-0.11, 0.13, 0.2], toe: [0, 0, 1], knee: [0, 0.3, 1] },
    ];
  }
  if (ex.pattern === 'bridge' && mod === 'one') frames.forEach((f) => Object.assign(f, { footL: f.pelvis ? [-0.1, 0.24, 0.6] : [-0.1, 0.2, 0.3], toeL: [0, 0.4, 1] }));
  if (ex.pattern === 'hipthrust' && mod === 'one') frames.forEach((f) => Object.assign(f, { footL: f.lean ? [-0.12, 0.46, 0.3] : [-0.12, 0.5, 0.36], kneeL: [0, 0.5, 1], toeL: [0, 0.3, 1] }));
  if (ex.pattern === 'abduct' && mod === 'in') out.frames = [frames[1], frames[0]];
  if (ex.pattern === 'legext' && mod === 'curl') out.frames = [frames[1], { ...frames[0], foot: [0.12, 0.17, 0.18], toe: [0, -0.1, 1] }];
  if (ex.pattern === 'legpress' && mod === 'calf') {
    out.frames = [
      { ...frames[0], toe: W(0, 1, -0.65) },
      { ...frames[0], foot: W(0.17, 0.62, 0.76), toe: W(0, 0.75, 0.6) },
    ];
  }
  if (ex.pattern === 'legpress' && mod === 'one') frames.forEach((f) => Object.assign(f, { footL: W(-0.2, 0.08, 0.5), toeL: FLAT, kneeL: [-0.3, 0.7, 0.7] }));
  if (ex.pattern === 'walk' && mod === 'incline') out.lean = 10;
  return out;
}

// The prop drawn in the hands, decided by the exercise's equipment.
export function handProp(ex) {
  if (ex.prop === 'band' && ['abduct', 'bridge'].includes(ex.pattern)) return 'none'; // it goes around the knees
  if (ex.prop === 'barback' || ex.prop === 'barfront') return 'bar';
  if (ex.prop === 'goblet') return 'goblet';
  if (ex.prop === 'trap') return 'trap';
  if (['bar', 'db', 'kb', 'cable', 'band', 'machine'].includes(ex.prop)) {
    if (ex.prop === 'bar') {
      if (['curl', 'skull', 'upright', 'shrug'].includes(ex.pattern) && ex.load === 'bar') return ex.equip.flat().includes('ezbar') ? 'ezbar' : 'bar';
      return 'bar';
    }
    if (ex.prop === 'kb' && ex.pattern === 'swing') return 'kbmid';
    if (ex.prop === 'kb' && ex.pattern === 'hinge') return 'kbmid';
    if (ex.prop === 'db' && ['ohext', 'pullover'].includes(ex.pattern)) return 'dbmid';
    return ex.prop;
  }
  return 'none';
}

const GOBLET = { hand: T(0.08, -0.17, 0.27), elbow: [0.6, -1, 0] };
export const SQUAT_HANDS = {
  barback: { hand: T(0.45, 0.02, -0.08), elbow: [0.4, -1, -0.5] },
  barfront: { hand: T(0.23, 0.02, 0.19), elbow: [0.3, -0.5, 1] },
  goblet: GOBLET,
  db: { hand: HANG_DB, elbow: [0.2, 0, -1] },
  none: { hand: S(0.0, -0.06, 0.54), elbow: [0.6, -1, 0] },
  machine: { hand: T(0.3, 0.1, 0.16), elbow: [0.5, -1, 0.2] },
};
