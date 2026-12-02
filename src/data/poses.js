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
  hand: [0.22, 0.86, 0.03],
  elbow: [0.2, 0, -1],
  foot: [0.12, 0.08, 0.02],
  knee: [0, 0, 1],
  toe: [0, -0.25, 1],
  orient: { pitch: 0, roll: 0, pivot: [0, 0.95, 0], t: [0, 0, 0] },
};

const SUPINE_BENCH = { pitch: -90, roll: 0, pivot: [0, 0.95, 0], t: [0, -0.4, 0] };
const SUPINE_FLOOR = { pitch: -90, roll: 0, pivot: [0, 0.95, 0], t: [0, -0.83, 0] };
const PRONE_BENCH = { pitch: 90, roll: 0, pivot: [0, 0.95, 0], t: [0, -0.28, 0] };
const INCLINE = { pitch: -60, roll: 0, pivot: [0, 0.95, 0], t: [0, -0.45, 0] };
const LEGPRESS = { pitch: -50, roll: 0, pivot: [0, 0.95, 0], t: [0, -0.4, 0] };
const FEET = (pitch, roll = 0, t = [0, 0, 0]) => ({ pitch, roll, pivot: [0, 0.08, 0.02], t });

const BENCH_FLAT = [
  { type: 'box', space: 'world', min: [-0.17, 0.3, -1.0], max: [0.17, 0.42, 0.35], pad: true },
  { type: 'box', space: 'world', min: [-0.07, 0, -0.75], max: [0.07, 0.3, 0.15] },
];
const BENCH_FLOOR_FEET = [{ type: 'floorpad' }];
const BENCH_INCLINE = [
  { type: 'box', space: 'body', min: [-0.16, 0.75, -0.2], max: [0.16, 1.7, -0.13], pad: true },
  { type: 'box', space: 'world', min: [-0.17, 0.38, -0.2], max: [0.17, 0.45, 0.28], pad: true },
  { type: 'box', space: 'world', min: [-0.07, 0, -0.35], max: [0.07, 0.38, 0.15] },
];
const SEAT = [
  { type: 'box', space: 'world', min: [-0.2, 0.38, -0.2], max: [0.2, 0.44, 0.28], pad: true },
  { type: 'box', space: 'body', min: [-0.17, 0.55, -0.21], max: [0.17, 1.3, -0.14], pad: true },
  { type: 'box', space: 'world', min: [-0.06, 0, -0.15], max: [0.06, 0.38, 0.15] },
];
const BOX = (z = 0.38, h = 0.45) => ({ type: 'box', space: 'world', min: [-0.3, 0, z - 0.2], max: [0.3, h, z + 0.25], pad: true });

// Standing poses reused by many patterns.
const HANG_DB = S(0.03, -0.55, 0.03);
const SPLIT = { foot: [0.12, 0.08, 0.36], footL: [-0.12, 0.1, -0.46], toeL: [0, -0.9, 0.4] };

export const POSES = {
  // ---------------- legs ----------------
  squat: {
    frames: [
      { hand: T(0.42, 0, -0.07), elbow: [0.3, -1, -0.5], foot: [0.16, 0.08, 0.02] },
      { pelvis: [0, 0.55, -0.22], lean: 38, hand: T(0.42, 0, -0.07), elbow: [0.3, -1, -0.5], foot: [0.17, 0.08, 0.02], knee: [0.35, 0, 1] },
    ],
  },
  splitsquat: {
    frames: [
      { ...SPLIT, pelvis: [0, 0.9, -0.04], hand: HANG_DB },
      { ...SPLIT, pelvis: [0, 0.55, -0.05], lean: 6, hand: HANG_DB },
    ],
  },
  lunge: {
    frames: [
      { pelvis: [0, 0.95, -0.06], hand: HANG_DB },
      { ...SPLIT, pelvis: [0, 0.55, -0.02], lean: 6, hand: HANG_DB },
    ],
  },
  stepup: {
    frames: [
      { pelvis: [0, 0.92, 0.02], lean: 14, foot: [0.12, 0.5, 0.38], footL: [-0.12, 0.08, -0.08], hand: HANG_DB },
      { pelvis: [0, 1.38, 0.3], lean: 4, foot: [0.12, 0.5, 0.38], footL: [-0.12, 0.62, 0.3], kneeL: [0, 0, 1], hand: HANG_DB },
    ],
    props: [BOX(0.36, 0.45)],
  },
  legpress: {
    frames: [
      { orient: LEGPRESS, pelvis: [0, 0.95, 0], foot: [0.15, 1.15, 0.82], toe: [0, 1, 0.1], hand: [0.3, 0.9, 0.06], knee: [0, 1, 0.3] },
      { orient: LEGPRESS, pelvis: [0, 0.95, 0], foot: [0.15, 1.3, 0.42], toe: [0, 1, 0.1], hand: [0.3, 0.9, 0.06], knee: [0, 1, 0.3] },
    ],
    props: [{ type: 'box', space: 'body', min: [-0.18, 0.55, -0.22], max: [0.18, 1.6, -0.14], pad: true }, { type: 'box', space: 'world', min: [-0.08, 0, -0.6], max: [0.08, 0.35, 0.4] }, { type: 'footplate' }],
  },
  legext: {
    frames: [
      { pelvis: [0, 0.5, 0], lean: -6, foot: [0.12, 0.1, 0.44], knee: [0, 1, 1], hand: [0.3, 0.46, 0.05] },
      { pelvis: [0, 0.5, 0], lean: -6, foot: [0.12, 0.52, 0.86], knee: [0, 1, 0.2], hand: [0.3, 0.46, 0.05] },
    ],
    props: SEAT,
  },
  legcurl: {
    frames: [
      { orient: PRONE_BENCH, hand: [0.24, 1.55, 0.22], elbow: [0.3, 0, 1], foot: [0.12, 0.08, 0.02], toe: [0, -0.2, 1] },
      { orient: PRONE_BENCH, hand: [0.24, 1.55, 0.22], elbow: [0.3, 0, 1], foot: [0.12, 0.6, -0.36], knee: [0, -0.3, 1], toe: [0, -0.2, 1] },
    ],
    props: [
      { type: 'box', space: 'world', min: [-0.18, 0.42, -0.85], max: [0.18, 0.54, 0.4], pad: true },
      { type: 'box', space: 'world', min: [-0.07, 0, -0.6], max: [0.07, 0.42, 0.2] },
    ],
  },
  calf: {
    frames: [{ hand: HANG_DB }, { pelvis: [0, 1.04, 0], foot: [0.12, 0.17, 0.02], toe: [0, -0.85, 0.5], hand: HANG_DB }],
    props: [{ type: 'box', space: 'world', min: [-0.3, 0, -0.05], max: [0.3, 0.06, 0.25], pad: true }],
  },
  nordic: {
    frames: [
      { pelvis: [0, 0.62, 0], hand: T(0.08, -0.16, 0.16), foot: [0.12, 0.08, -0.42], knee: [0, -0.4, 1] },
      { pelvis: [0, 0.45, 0.34], lean: 52, hand: [0.24, 0.35, 0.95], elbow: [0.3, -1, 0], foot: [0.12, 0.08, -0.42], knee: [0, -0.4, 1] },
    ],
  },
  abduct: {
    frames: [
      { pelvis: [0, 0.5, 0], foot: [0.12, 0.1, 0.44], knee: [0, 1, 1], hand: [0.32, 0.46, 0.05] },
      { pelvis: [0, 0.5, 0], foot: [0.34, 0.1, 0.4], knee: [0.8, 0.6, 1], hand: [0.32, 0.46, 0.05] },
    ],
    props: SEAT,
  },
  glutekick: {
    frames: [
      { lean: 14, hand: W(0.22, 1.15, 0.45), elbow: [0.3, -1, 0], foot: [0.12, 0.08, 0.02], footL: [-0.12, 0.08, 0.02] },
      { lean: 18, hand: W(0.22, 1.15, 0.45), elbow: [0.3, -1, 0], foot: [0.12, 0.45, -0.6], knee: [0, -1, 0.2], footL: [-0.12, 0.08, 0.02] },
    ],
    props: [{ type: 'cable', anchor: [0.12, 0.1, 0.75], to: 'footR' }],
  },

  // ---------------- hinges ----------------
  hinge: {
    frames: [
      { pelvis: [0, 0.62, -0.26], lean: 55, hand: [0.22, 0.24, 0.12], elbow: [0.2, 0, -1], foot: [0.13, 0.08, 0.02], knee: [0.15, 0, 1] },
      { hand: [0.22, 0.8, 0.08], foot: [0.13, 0.08, 0.02] },
    ],
  },
  rdl: {
    frames: [
      { hand: [0.2, 0.8, 0.08] },
      { pelvis: [0, 0.9, -0.2], lean: 74, hand: [0.2, 0.44, 0.24], knee: [0, 0, 1] },
    ],
  },
  swing: {
    frames: [
      { pelvis: [0, 0.82, -0.2], lean: 62, hand: [0.03, 0.55, -0.1], elbow: [0.3, 0, -1], foot: [0.18, 0.08, 0.02], knee: [0.2, 0, 1] },
      { hand: [0.03, 1.3, 0.56], foot: [0.18, 0.08, 0.02] },
    ],
  },
  backext: {
    frames: [
      { orient: { pitch: 58, roll: 0, pivot: [0, 0.93, 0], t: [0, 0, 0] }, lean: 85, hand: T(0.08, -0.16, 0.16), foot: [0.12, 0.08, 0.02] },
      { orient: { pitch: 58, roll: 0, pivot: [0, 0.93, 0], t: [0, 0, 0] }, lean: 0, hand: T(0.08, -0.16, 0.16), foot: [0.12, 0.08, 0.02] },
    ],
    props: [{ type: 'box', space: 'world', min: [-0.2, 0.75, 0.05], max: [0.2, 0.85, 0.35], pad: true }, { type: 'box', space: 'world', min: [-0.06, 0, -0.3], max: [0.06, 0.75, 0.15] }],
  },

  // ---------------- glute bridges ----------------
  hipthrust: {
    frames: [
      { orient: SUPINE_FLOOR_T(-0.45), pelvis: [0, 0.95, -0.35], lean: 44, hand: P(0.3, 0, 0.18), elbow: [1, 0, -1], foot: [0.15, 0.45, -0.42], knee: [0, 0, 1] },
      { orient: SUPINE_FLOOR_T(-0.45), pelvis: [0, 0.95, 0], lean: 0, hand: P(0.3, 0, 0.18), elbow: [1, 0, -1], foot: [0.15, 0.45, -0.42], knee: [0, 0, 1] },
    ],
    props: [{ type: 'box', space: 'world', min: [-0.25, 0, -0.9], max: [0.25, 0.42, -0.45], pad: true }],
  },
  bridge: {
    frames: [
      { orient: SUPINE_FLOOR, hand: [0.32, 0.98, -0.08], elbow: [1, 0, 0], foot: [0.15, 0.5, -0.07], knee: [0, 0, 1] },
      { orient: SUPINE_FLOOR, pelvis: [0, 0.95, 0.3], lean: -34, hand: [0.32, 0.98, -0.08], elbow: [1, 0, 0], foot: [0.15, 0.5, -0.07], knee: [0, 0, 1] },
    ],
  },

  // ---------------- chest ----------------
  bench: {
    frames: [
      { orient: SUPINE_BENCH, hand: [0.27, 1.32, 0.14], elbow: [1, -0.4, -0.5], foot: [0.22, 0.38, -0.5], knee: [0, 0, 1] },
      { orient: SUPINE_BENCH, hand: [0.24, 1.42, 0.6], elbow: [1, -0.2, -0.3], foot: [0.22, 0.38, -0.5], knee: [0, 0, 1] },
    ],
    props: BENCH_FLAT,
  },
  incline: {
    frames: [
      { orient: INCLINE, hand: [0.27, 1.34, 0.14], elbow: [1, -0.4, -0.5], foot: [0.2, 0.25, -0.12], knee: [0, 0, 1] },
      { orient: INCLINE, hand: [0.22, 1.44, 0.6], elbow: [1, -0.2, -0.3], foot: [0.2, 0.25, -0.12], knee: [0, 0, 1] },
    ],
    props: BENCH_INCLINE,
  },
  fly: {
    frames: [
      { orient: SUPINE_BENCH, hand: [0.1, 1.42, 0.58], elbow: [0.6, 0, -1], foot: [0.22, 0.38, -0.5], knee: [0, 0, 1] },
      { orient: SUPINE_BENCH, hand: [0.7, 1.36, 0.08], elbow: [0.2, 0, -1], foot: [0.22, 0.38, -0.5], knee: [0, 0, 1] },
    ],
    props: BENCH_FLAT,
  },
  cablefly: {
    frames: [
      { ...SPLIT, lean: 12, hand: [0.75, 1.55, 0.08], elbow: [0.2, -0.4, -1] },
      { ...SPLIT, lean: 12, hand: [0.07, 1.15, 0.5], elbow: [0.6, -0.4, -1] },
    ],
    props: [{ type: 'cable', anchor: [1.1, 2.0, -0.15], to: 'both' }],
  },
  cablepress: {
    frames: [
      { ...SPLIT, lean: 8, hand: [0.23, 1.3, 0.12], elbow: [1, -0.4, -0.6] },
      { ...SPLIT, lean: 8, hand: [0.13, 1.33, 0.62], elbow: [1, -0.4, -0.3] },
    ],
    props: [{ type: 'cable', anchor: [0.8, 1.3, -0.6], to: 'both' }],
  },
  pushup: {
    frames: [
      { orient: FEET(75), hand: W(0.25, 0.03, 1.28), elbow: [1, -0.3, -0.4], toe: [0, -0.26, 0.97] },
      { orient: FEET(85), hand: W(0.25, 0.03, 1.28), elbow: [1, 0.2, -0.6], toe: [0, -0.26, 0.97] },
    ],
  },
  pike: {
    frames: [
      { orient: FEET(32), lean: 92, hand: W(0.25, 0.03, 1.02), elbow: [1, 0, 0.3], toe: [0, -0.5, 0.86] },
      { orient: FEET(36), lean: 108, hand: W(0.25, 0.03, 1.02), elbow: [1, 0.3, 0.6], toe: [0, -0.5, 0.86] },
    ],
  },
  dip: {
    frames: [
      { pelvis: [0, 1.3, 0], lean: 10, hand: W(0.26, 1.2, 0.03), elbow: [0.3, 0, -1], foot: [0.08, 0.72, -0.28], knee: [0, 0, 1] },
      { pelvis: [0, 1.0, 0.05], lean: 22, hand: W(0.26, 1.2, 0.03), elbow: [0.3, 0, -1], foot: [0.08, 0.44, -0.24], knee: [0, 0, 1] },
    ],
    props: [{ type: 'line', a: [0.27, 1.2, -0.3], b: [0.27, 1.2, 0.4], w: 0.035 }, { type: 'line', a: [-0.27, 1.2, -0.3], b: [-0.27, 1.2, 0.4], w: 0.035 }],
  },
  benchdip: {
    frames: [
      { pelvis: [0, 0.58, -0.16], hand: W(0.22, 0.45, -0.3), elbow: [0.2, 0, -1], foot: [0.12, 0.08, 0.78], knee: [0, 1, 0] },
      { pelvis: [0, 0.3, -0.14], hand: W(0.22, 0.45, -0.3), elbow: [0.2, 0, -1], foot: [0.12, 0.08, 0.78], knee: [0, 1, 0] },
    ],
    props: [{ type: 'box', space: 'world', min: [-0.4, 0, -0.65], max: [0.4, 0.43, -0.3], pad: true }],
  },
  pullover: {
    frames: [
      { orient: SUPINE_BENCH, hand: [0.04, 1.44, 0.57], elbow: [1, 0, 0], foot: [0.22, 0.38, -0.5], knee: [0, 0, 1] },
      { orient: SUPINE_BENCH, hand: [0.04, 2.02, 0.02], elbow: [1, 0, 0.5], foot: [0.22, 0.38, -0.5], knee: [0, 0, 1] },
    ],
    props: BENCH_FLAT,
  },

  // ---------------- shoulders ----------------
  ohp: {
    frames: [
      { hand: T(0.21, -0.02, 0.15), elbow: [0.3, -0.6, 0.7] },
      { hand: [0.21, 2.03, 0.02], elbow: [1, 0, 0] },
    ],
  },
  lateral: {
    frames: [
      { hand: [0.2, 0.86, 0.1], elbow: [0.2, 0, -1] },
      { hand: [0.74, 1.38, 0.06], elbow: [0.1, 0.2, -1] },
    ],
  },
  frontraise: {
    frames: [{ hand: [0.18, 0.86, 0.12] }, { hand: [0.18, 1.42, 0.58], elbow: [0.3, -1, 0] }],
  },
  reardelt: {
    frames: [
      { pelvis: [0, 0.9, -0.14], lean: 70, hand: S(0.0, -0.52, 0.04), elbow: [1, 0, 0] },
      { pelvis: [0, 0.9, -0.14], lean: 70, hand: S(0.52, -0.1, 0.0), elbow: [0, -0.3, -1] },
    ],
  },
  upright: {
    frames: [{ hand: [0.12, 0.86, 0.1], elbow: [1, 0, 0] }, { hand: [0.12, 1.3, 0.13], elbow: [1, 0.7, -0.2] }],
  },
  facepull: {
    frames: [
      { ...SPLIT, hand: [0.12, 1.55, 0.55], elbow: [1, -0.3, 0] },
      { ...SPLIT, hand: [0.27, 1.62, 0.04], elbow: [1, 0.3, -0.3] },
    ],
    props: [{ type: 'cable', anchor: [0, 1.6, 1.4], to: 'mid' }],
  },
  shrug: {
    frames: [{ hand: HANG_DB }, { shrug: 0.07, hand: HANG_DB }],
  },

  // ---------------- back ----------------
  row: {
    frames: [
      { pelvis: [0, 0.86, -0.16], lean: 52, hand: S(0.02, -0.56, 0.04), elbow: [0.3, 0, -1], knee: [0, 0, 1] },
      { pelvis: [0, 0.86, -0.16], lean: 52, hand: T(0.22, -0.36, 0.14), elbow: [0.4, 0, -1], knee: [0, 0, 1] },
    ],
  },
  seatedrow: {
    frames: [
      { pelvis: [0, 0.45, 0], lean: 22, hand: [0.12, 0.83, 0.78], elbow: [0.3, -0.4, -1], foot: [0.15, 0.36, 0.8], knee: [0, 1, 0.3] },
      { pelvis: [0, 0.45, 0], lean: -6, hand: [0.18, 0.78, 0.16], elbow: [0.3, -0.2, -1], foot: [0.15, 0.36, 0.8], knee: [0, 1, 0.3] },
    ],
    props: [{ type: 'box', space: 'world', min: [-0.2, 0, -0.4], max: [0.2, 0.36, 0.3], pad: true }, { type: 'cable', anchor: [0, 0.55, 1.25], to: 'mid' }, { type: 'box', space: 'world', min: [-0.25, 0, 0.88], max: [0.25, 0.55, 0.95] }],
  },
  invrow: {
    frames: [
      { orient: FEET(-70), hand: W(0.26, 1.1, -1.26), elbow: [1, 0, 0.3], toe: [0, 1, 0.2] },
      { orient: FEET(-56), hand: W(0.26, 1.1, -1.26), elbow: [1, 0, -0.6], toe: [0, 1, 0.2] },
    ],
    props: [{ type: 'line', a: [-0.6, 1.1, -1.26], b: [0.6, 1.1, -1.26], w: 0.03 }],
  },
  pullup: {
    frames: [
      { pelvis: [0, 1.22, 0], hand: W(0.32, 2.25, 0.02), elbow: [1, 0, -0.2], foot: [0.08, 0.42, -0.12], knee: [0, 0, 1] },
      { pelvis: [0, 1.66, -0.02], lean: -8, hand: W(0.32, 2.25, 0.02), elbow: [1, -0.6, -0.3], foot: [0.08, 0.86, -0.14], knee: [0, 0, 1] },
    ],
    props: [{ type: 'line', a: [-0.75, 2.25, 0.02], b: [0.75, 2.25, 0.02], w: 0.035 }],
  },
  pulldown: {
    frames: [
      { pelvis: [0, 0.5, 0], lean: -10, hand: [0.4, 1.52, 0.06], elbow: [1, 0, 0], foot: [0.14, 0.08, 0.4], knee: [0, 1, 1] },
      { pelvis: [0, 0.5, 0], lean: -14, hand: [0.3, 1.02, 0.2], elbow: [1, -0.6, -0.4], foot: [0.14, 0.08, 0.4], knee: [0, 1, 1] },
    ],
    props: [...SEAT.slice(0, 1), { type: 'cable', anchor: [0, 2.35, 0.1], to: 'mid' }, { type: 'box', space: 'world', min: [-0.25, 0.6, 0.18], max: [0.25, 0.66, 0.34], pad: true }],
  },
  straightarm: {
    frames: [
      { ...SPLIT, lean: 22, hand: [0.18, 1.78, 0.5], elbow: [0, 0, -1] },
      { ...SPLIT, lean: 22, hand: [0.18, 0.88, 0.24], elbow: [0, 0, -1] },
    ],
    props: [{ type: 'cable', anchor: [0, 2.15, 1.0], to: 'mid' }],
  },

  // ---------------- arms ----------------
  curl: {
    frames: [{ hand: [0.2, 0.86, 0.08], elbow: [0.1, -0.3, -1] }, { hand: [0.2, 1.3, 0.2], elbow: [0.1, -1, -0.6] }],
  },
  pushdown: {
    frames: [
      { lean: 8, hand: [0.17, 1.18, 0.27], elbow: [0.1, -0.6, -1] },
      { lean: 8, hand: [0.17, 0.8, 0.14], elbow: [0.1, 0, -1] },
    ],
    props: [{ type: 'cable', anchor: [0, 2.15, 0.45], to: 'mid' }],
  },
  ohext: {
    frames: [
      { hand: [0.05, 1.56, -0.12], elbow: [0.2, 1, 0.4] },
      { hand: [0.05, 2.02, 0.04], elbow: [0.2, 0, 1] },
    ],
  },
  skull: {
    frames: [
      { orient: SUPINE_BENCH, hand: [0.12, 1.44, 0.57], elbow: [0, -0.2, 1], foot: [0.22, 0.38, -0.5], knee: [0, 0, 1] },
      { orient: SUPINE_BENCH, hand: [0.12, 1.66, 0.28], elbow: [0, -0.6, 1], foot: [0.22, 0.38, -0.5], knee: [0, 0, 1] },
    ],
    props: BENCH_FLAT,
  },
  kickback: {
    frames: [
      { pelvis: [0, 0.88, -0.12], lean: 62, hand: S(0.04, -0.46, -0.06), elbow: [0, 1, -0.3] },
      { pelvis: [0, 0.88, -0.12], lean: 62, hand: S(0.04, -0.22, -0.52), elbow: [0, 1, 0] },
    ],
  },

  // ---------------- core ----------------
  plank: {
    frames: [
      { orient: FEET(80), hand: W(0.14, 0.03, 1.56), elbow: [0.2, -1, 0], toe: [0, -0.26, 0.97] },
      { orient: FEET(79), hand: W(0.14, 0.03, 1.56), elbow: [0.2, -1, 0], toe: [0, -0.26, 0.97] },
    ],
  },
  sideplank: {
    frames: [
      { orient: { pitch: 0, roll: -74, pivot: [0, 0.08, 0.02], t: [0, 0, 0] }, hand: W(1.32, 0.03, 0.28), handL: P(-0.17, 0.05, 0.04), elbow: [0, -1, 0], foot: [0.06, 0.08, 0.02], footL: [-0.04, 0.12, 0.02] },
      { orient: { pitch: 0, roll: -72, pivot: [0, 0.08, 0.02], t: [0, 0, 0] }, hand: W(1.32, 0.03, 0.28), handL: P(-0.17, 0.05, 0.04), elbow: [0, -1, 0], foot: [0.06, 0.08, 0.02], footL: [-0.04, 0.12, 0.02] },
    ],
  },
  crunch: {
    frames: [
      { orient: SUPINE_FLOOR, hand: T(0.12, 0.16, -0.04), elbow: [1, 0, 0.3], foot: [0.15, 0.5, -0.07], knee: [0, 0, 1] },
      { orient: SUPINE_FLOOR, lean: 34, hand: T(0.12, 0.16, -0.04), elbow: [1, 0, 0.3], foot: [0.15, 0.5, -0.07], knee: [0, 0, 1] },
    ],
  },
  cablecrunch: {
    frames: [
      { pelvis: [0, 0.62, 0], lean: 12, hand: T(0.1, 0.16, 0.08), elbow: [0.4, 0, 1], foot: [0.12, 0.08, -0.42], knee: [0, -0.4, 1] },
      { pelvis: [0, 0.6, -0.05], lean: 64, hand: T(0.1, 0.16, 0.08), elbow: [0.4, 0, 1], foot: [0.12, 0.08, -0.42], knee: [0, -0.4, 1] },
    ],
    props: [{ type: 'cable', anchor: [0, 2.2, 0.45], to: 'mid' }],
  },
  legraise: {
    frames: [
      { orient: SUPINE_FLOOR, hand: [0.3, 0.98, -0.08], elbow: [1, 0, 0], foot: [0.12, 0.1, 0.06] },
      { orient: SUPINE_FLOOR, hand: [0.3, 0.98, -0.08], elbow: [1, 0, 0], foot: [0.12, 0.92, 0.86], toe: [0, 1, 0.3] },
    ],
  },
  hangraise: {
    frames: [
      { pelvis: [0, 1.22, 0], hand: W(0.3, 2.25, 0.02), elbow: [1, 0, -0.2], foot: [0.1, 0.36, 0.04] },
      { pelvis: [0, 1.26, -0.06], lean: -10, hand: W(0.3, 2.25, 0.02), elbow: [1, 0, -0.2], foot: [0.1, 1.15, 0.84], toe: [0, 1, 0.3] },
    ],
    props: [{ type: 'line', a: [-0.75, 2.25, 0.02], b: [0.75, 2.25, 0.02], w: 0.035 }],
  },
  rollout: {
    frames: [
      { pelvis: [0, 0.6, 0], lean: 50, hand: W(0.13, 0.1, 0.55), elbow: [0, 0, -1], foot: [0.12, 0.08, -0.42], knee: [0, -0.5, 1] },
      { pelvis: [0, 0.38, 0.32], lean: 80, hand: W(0.13, 0.1, 1.28), elbow: [0, 0, -1], foot: [0.12, 0.08, -0.42], knee: [0, -0.5, 1] },
    ],
    props: [{ type: 'wheel' }],
  },
  deadbug: {
    frames: [
      { orient: SUPINE_FLOOR, hand: [0.2, 1.42, 0.58], elbow: [1, 0, 0], foot: [0.12, 0.5, 0.44], knee: [0, 0.3, 1], toe: [0, 1, 0.3] },
      { orient: SUPINE_FLOOR, hand: [0.2, 2.0, 0.15], handL: [-0.2, 1.42, 0.58], elbow: [1, 0, 0], foot: [0.12, 0.5, 0.44], footL: [-0.12, 0.12, 0.24], knee: [0, 0.3, 1], toe: [0, 1, 0.3] },
    ],
  },
  birddog: {
    frames: [
      { pelvis: [0, 0.6, 0], lean: 90, hand: W(0.2, 0.03, 0.5), elbow: [0, 0, -1], foot: [0.12, 0.08, -0.42], knee: [0, -0.4, 1] },
      { pelvis: [0, 0.6, 0], lean: 90, hand: W(0.2, 0.62, 1.1), handL: W(-0.2, 0.03, 0.5), elbow: [0, 0, -1], foot: [0.12, 0.08, -0.42], footL: [-0.12, 0.62, -0.86], knee: [0, -0.4, 1] },
    ],
  },
  twist: {
    loop: 'wave',
    frames: [
      { pelvis: [0, 0.15, 0], lean: -38, twist: 34, hand: T(0.0, -0.26, 0.34), elbow: [1, -0.5, 0.2], foot: [0.12, 0.26, 0.55], knee: [0, 1, 0.4] },
      { pelvis: [0, 0.15, 0], lean: -38, twist: -34, hand: T(0.0, -0.26, 0.34), elbow: [1, -0.5, 0.2], foot: [0.12, 0.26, 0.55], knee: [0, 1, 0.4] },
    ],
  },
  woodchop: {
    frames: [
      { foot: [0.22, 0.08, 0.02], twist: 40, hand: [0.58, 1.72, 0.2], elbow: [0.5, -1, 0] },
      { foot: [0.22, 0.08, 0.02], twist: -40, hand: [-0.42, 0.86, 0.38], elbow: [0.5, -1, 0] },
    ],
    props: [{ type: 'cable', anchor: [1.05, 2.05, 0], to: 'mid' }],
  },
  climber: {
    loop: 'wave',
    frames: [
      { orient: FEET(74), hand: W(0.25, 0.03, 1.28), elbow: [1, 0, -0.3], toe: [0, -0.26, 0.97], foot: [0.12, 0.58, 0.45], footL: [-0.12, 0.08, 0.02] },
      { orient: FEET(74), hand: W(0.25, 0.03, 1.28), elbow: [1, 0, -0.3], toe: [0, -0.26, 0.97], foot: [0.12, 0.08, 0.02], footL: [-0.12, 0.58, 0.45] },
    ],
  },

  // ---------------- full body ----------------
  thruster: {
    frames: [
      { pelvis: [0, 0.55, -0.22], lean: 34, hand: T(0.21, -0.02, 0.15), elbow: [0.3, -0.6, 0.8], foot: [0.17, 0.08, 0.02], knee: [0.35, 0, 1] },
      { hand: [0.21, 2.03, 0.02], elbow: [1, 0, 0], foot: [0.17, 0.08, 0.02] },
    ],
  },
  burpee: {
    loop: 'cycle',
    frames: [
      { hand: [0.22, 0.86, 0.03] },
      { pelvis: [0, 0.5, -0.12], lean: 50, hand: W(0.24, 0.03, 0.42), elbow: [1, 0, -0.3], knee: [0.3, 0, 1] },
      { orient: FEET(74), hand: W(0.25, 0.03, 1.28), elbow: [1, 0, -0.3], toe: [0, -0.26, 0.97] },
      { pelvis: [0, 0.5, -0.12], lean: 50, hand: W(0.24, 0.03, 0.42), elbow: [1, 0, -0.3], knee: [0.3, 0, 1] },
      { pelvis: [0, 1.15, 0], orient: { pitch: 0, roll: 0, pivot: [0, 0.95, 0], t: [0, 0.2, 0] }, hand: [0.25, 2.05, 0.05], elbow: [1, 0, 0], foot: [0.12, 0.28, 0.0] },
    ],
  },
  jacks: {
    loop: 'wave',
    frames: [
      { hand: [0.22, 0.86, 0.03], foot: [0.1, 0.08, 0.02] },
      { pelvis: [0, 0.97, 0], hand: [0.4, 2.0, 0.04], elbow: [0, -0.3, -1], foot: [0.42, 0.1, 0.02], knee: [0.5, 0, 1] },
    ],
  },
  carry: { gait: 'walk', hand: S(0.04, -0.56, 0.02) },

  // ---------------- cardio ----------------
  run: { gait: 'run' },
  walk: { gait: 'walk' },
  bike: { gait: 'bike' },
  rowerg: {
    frames: [
      { pelvis: [0, 0.36, 0.26], lean: 24, hand: [0.15, 0.6, 0.78], elbow: [0.3, 0, -1], foot: [0.13, 0.3, 0.78], knee: [0, 1, 0.3] },
      { pelvis: [0, 0.36, -0.32], lean: -16, hand: [0.18, 0.82, 0.1], elbow: [0.6, -0.3, -1], foot: [0.13, 0.3, 0.78], knee: [0, 1, 0.3] },
    ],
    props: [{ type: 'box', space: 'world', min: [-0.12, 0, -0.9], max: [0.12, 0.26, 1.0] }, { type: 'cable', anchor: [0, 0.6, 1.05], to: 'mid' }],
  },
  jumprope: { gait: 'rope' },
  boxing: { gait: 'boxing' },
  custom: {
    frames: [{ hand: [0.22, 0.86, 0.03] }, { hand: [0.24, 1.3, 0.3], elbow: [0.3, -1, 0] }],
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

  // What the hands hold changes where they sit during squats and split squats.
  if (frames && ['squat', 'splitsquat'].includes(ex.pattern)) {
    const h = SQUAT_HANDS[prop] || (ex.load === 'bw' ? SQUAT_HANDS.none : SQUAT_HANDS.db);
    frames.forEach((f) => Object.assign(f, h));
  }
  if (frames && ex.pattern === 'calf' && SQUAT_HANDS[prop] && (prop === 'barback' || prop === 'machine')) frames.forEach((f) => Object.assign(f, SQUAT_HANDS[prop]));
  if (frames && ['lunge', 'calf', 'stepup', 'shrug'].includes(ex.pattern) && ex.load === 'bw' && !prop) frames.forEach((f) => Object.assign(f, { hand: P(0.2, 0.06, 0.02), elbow: [1, 0, -0.4] }));

  // Seated variations of standing presses/raises/curls.
  if (mod === 'seated' && frames && !['fly', 'reardelt', 'calf'].includes(ex.pattern)) {
    for (const f of frames) {
      const lift = (v) => (Array.isArray(v) ? [v[0], v[1] - 0.45, v[2]] : v);
      f.pelvis = [0, 0.5, 0];
      f.foot = [0.15, 0.08, 0.42];
      f.knee = [0, 1, 1];
      if (Array.isArray(f.hand)) f.hand = lift(f.hand);
    }
    out.props.push(...SEAT);
  }
  if (ex.pattern === 'fly' && mod === 'seated') {
    out.frames = [
      { pelvis: [0, 0.5, 0], foot: [0.15, 0.08, 0.42], knee: [0, 1, 1], hand: [0.1, 0.97, 0.45], elbow: [0.6, -0.4, -1] },
      { pelvis: [0, 0.5, 0], foot: [0.15, 0.08, 0.42], knee: [0, 1, 1], hand: [0.62, 0.97, 0.02], elbow: [0.3, -0.4, -1] },
    ];
    out.props = [...SEAT];
  }
  if (ex.pattern === 'fly' && mod === 'incline') {
    out.frames = frames.map((f) => ({ ...f, orient: INCLINE, foot: [0.2, 0.25, -0.12] }));
    out.props = BENCH_INCLINE;
  }
  if (ex.pattern === 'calf' && mod === 'seated') {
    out.frames = [
      { pelvis: [0, 0.5, 0], foot: [0.13, 0.12, 0.42], knee: [0, 1, 1], hand: [0.18, 0.62, 0.42], toe: [0, -0.2, 1] },
      { pelvis: [0, 0.56, 0], foot: [0.13, 0.2, 0.42], knee: [0, 1, 1], hand: [0.18, 0.68, 0.42], toe: [0, -0.8, 0.6] },
    ];
    out.props = [...SEAT];
  }
  if (ex.pattern === 'bench' && mod === 'floor') {
    const FLOOR = SUPINE_FLOOR;
    out.frames = [
      { orient: FLOOR, hand: [0.27, 1.32, 0.12], elbow: [1, 0, -1], foot: [0.15, 0.5, -0.1], knee: [0, 0, 1] },
      { orient: FLOOR, hand: [0.24, 1.42, 0.6], elbow: [1, -0.2, -0.3], foot: [0.15, 0.5, -0.1], knee: [0, 0, 1] },
    ];
    out.props = [];
  }
  if (ex.pattern === 'pushup' && mod === 'incline') {
    out.frames = [
      { orient: FEET(58), hand: W(0.25, 0.45, 1.05), elbow: [1, -0.3, -0.4], toe: [0, -0.5, 0.86] },
      { orient: FEET(68), hand: W(0.25, 0.45, 1.05), elbow: [1, 0.2, -0.6], toe: [0, -0.5, 0.86] },
    ];
    out.props = [{ type: 'box', space: 'world', min: [-0.4, 0, 1.0], max: [0.4, 0.45, 1.3], pad: true }];
  }
  if (ex.pattern === 'dip' && mod === 'lean') frames.forEach((f) => (f.lean = (f.lean || 0) + 14));
  if (ex.pattern === 'squat' && mod === 'jump') {
    out.loop = 'cycle';
    out.frames = [frames[1], { ...frames[0], pelvis: [0, 1.18, 0], foot: [0.16, 0.3, 0.02], toe: [0, -0.9, 0.4] }, frames[0]];
  }
  if (ex.pattern === 'squat' && mod === 'hold') {
    out.frames = [{ ...frames[1], pelvis: [0, 0.5, -0.4], lean: 0, foot: [0.16, 0.08, 0.06] }, { ...frames[1], pelvis: [0, 0.5, -0.4], lean: 0, foot: [0.16, 0.08, 0.06], shrug: 0.01 }];
    out.props = [{ type: 'box', space: 'world', min: [-0.5, 0, -0.68], max: [0.5, 1.9, -0.62] }];
  }
  if (ex.pattern === 'squat' && mod === 'pistol') {
    out.frames = [
      { ...frames[0], footL: [-0.1, 0.55, 0.5], toeL: [0, 0.3, 1] },
      { ...frames[1], pelvis: [0, 0.48, -0.2], footL: [-0.1, 0.3, 0.75], toeL: [0, 0.3, 1], foot: [0.06, 0.08, 0.02] },
    ];
  }
  if (ex.pattern === 'lunge' && mod === 'side') {
    out.frames = [
      { foot: [0.45, 0.08, 0.02], footL: [-0.45, 0.08, 0.02], hand: T(0.06, -0.22, 0.24), elbow: [0.3, -1, 0.3] },
      { pelvis: [0.28, 0.6, -0.14], lean: 28, foot: [0.45, 0.08, 0.02], footL: [-0.45, 0.08, 0.02], knee: [0.4, 0, 1], hand: T(0.06, -0.22, 0.24), elbow: [0.3, -1, 0.3] },
    ];
  }
  if (ex.pattern === 'splitsquat' && mod === 'rear') {
    out.frames = frames.map((f) => ({ ...f, foot: [0.12, 0.08, 0.42], footL: [-0.12, 0.47, -0.58], toeL: [0, -0.3, -1] }));
    out.props.push({ type: 'box', space: 'world', min: [-0.25, 0, -0.85], max: [0.25, 0.42, -0.55], pad: true });
  }
  if (ex.pattern === 'stepup' && mod === 'jump') {
    out.frames = [{ ...frames[0], pelvis: [0, 0.62, -0.25], lean: 40, foot: [0.14, 0.08, 0.0], footL: [-0.14, 0.08, 0.0], hand: [0.22, 0.55, -0.2] }, { pelvis: [0, 1.32, 0.38], foot: [0.14, 0.53, 0.4], footL: [-0.14, 0.53, 0.4], hand: [0.25, 1.3, 0.5] }];
  }
  if (ex.pattern === 'stepup' && mod === 'stairs') out.loop = 'wave';
  if (ex.pattern === 'hinge' && mod === 'sumo') frames.forEach((f) => Object.assign(f, { foot: [0.36, 0.08, 0.02], knee: [0.8, 0, 1], hand: Array.isArray(f.hand) ? [0.15, f.hand[1], f.hand[2]] : f.hand }));
  if (ex.pattern === 'hinge' && prop === 'trap') frames.forEach((f) => (f.hand = Array.isArray(f.hand) ? [0.3, f.hand[1], 0.0] : f.hand));
  if (ex.pattern === 'hinge' && mod === 'rack') frames[0] = { ...frames[0], pelvis: [0, 0.82, -0.2], lean: 40, hand: [0.22, 0.52, 0.12] };
  if (ex.pattern === 'hinge' && prop === 'kb') frames.forEach((f) => (f.hand = Array.isArray(f.hand) ? [0.04, f.hand[1] + 0.05, f.hand[2]] : f.hand));
  if (ex.pattern === 'rdl' && mod === 'one') frames[1] = { ...frames[1], footL: [-0.1, 0.62, -0.72], toeL: [0, -0.2, -1] };
  if (ex.pattern === 'rdl' && prop === 'barback') frames.forEach((f) => Object.assign(f, { hand: T(0.42, 0, -0.07), elbow: [0.3, -1, -0.5] }));
  if (ex.pattern === 'rdl' && mod === 'through') frames.forEach((f, i) => (f.hand = i ? [0.04, 0.5, -0.12] : [0.04, 0.8, 0.12]));
  if (ex.pattern === 'row' && mod === 'flat') frames.forEach((f) => (f.lean = 84));
  if (ex.pattern === 'row' && mod === 'one') {
    out.frames = frames.map((f) => ({ ...f, lean: 78, pelvis: [0, 0.86, -0.12], handL: W(-0.2, 0.5, 0.46), footL: [-0.14, 0.52, -0.38], kneeL: [0, -1, 0.3] }));
    out.props.push({ type: 'box', space: 'world', min: [-0.4, 0.32, -0.45], max: [0.0, 0.44, 0.6], pad: true });
  }
  if (ex.pattern === 'ohp' && mod === 'dip') {
    out.loop = 'cycle';
    out.frames = [frames[0], { ...frames[0], pelvis: [0, 0.88, -0.03], knee: [0, 0, 1] }, frames[1], frames[0]];
  }
  if (mod === 'one' && out.frames && ['ohp', 'lateral', 'curl', 'pushdown', 'kickback', 'seatedrow', 'pulldown', 'carry'].includes(ex.pattern)) {
    out.frames = out.frames.map((f) => ({ ...f, handL: S(-0.03, -0.55, 0.03) }));
  }
  if (ex.pattern === 'curl' && mod === 'incline') {
    out.frames = [
      { orient: { pitch: -40, roll: 0, pivot: [0, 0.95, 0], t: [0, -0.45, 0] }, hand: S(0, -0.56, -0.05), elbow: [0, 0, -1], foot: [0.18, 0.24, 0.3] },
      { orient: { pitch: -40, roll: 0, pivot: [0, 0.95, 0], t: [0, -0.45, 0] }, hand: S(0, -0.25, 0.18), elbow: [0, -1, -1], foot: [0.18, 0.24, 0.3] },
    ];
    out.props = BENCH_INCLINE;
  }
  if (ex.pattern === 'reardelt' && (mod === 'seated' || mod === 'incline')) {
    out.frames = frames.map((f) => ({ ...f, lean: 50 }));
  }
  if (ex.pattern === 'facepull' && (mod === 'apart' || mod === 'fly')) {
    out.frames = [{ ...frames[0], hand: [0.1, 1.38, 0.56], elbow: [0, 0, -1] }, { ...frames[0], hand: [0.74, 1.4, 0.16], elbow: [0, 0, -1] }];
    if (mod === 'apart') out.props = [];
  }
  if (ex.pattern === 'cablepress' && mod === 'pallof') {
    out.frames = [{ ...frames[0], hand: [0.04, 1.24, 0.16], handL: [-0.04, 1.24, 0.16], elbow: [1, -0.6, -0.4] }, { ...frames[1], hand: [0.04, 1.27, 0.62], handL: [-0.04, 1.27, 0.62] }];
    out.props = [{ type: 'cable', anchor: [1.25, 1.25, 0.2], to: 'mid' }];
  }
  if (ex.pattern === 'cablefly' && mod === 'low') {
    out.frames = [{ ...frames[0], hand: [0.7, 0.75, 0.1] }, { ...frames[1], hand: [0.07, 1.45, 0.45] }];
    out.props = [{ type: 'cable', anchor: [1.1, 0.25, -0.15], to: 'both' }];
  }
  if (ex.pattern === 'cablepress' && mod === 'seated') out.props = [...SEAT];
  if (ex.pattern === 'pullup' && mod === 'under') frames.forEach((f) => Object.assign(f, { hand: W(0.2, 2.25, 0.02), elbow: [0.3, -0.5, 0.8] }));
  if (ex.pattern === 'hangraise' && mod === 'knee') frames[1] = { ...frames[1], foot: [0.1, 0.95, 0.38], toe: [0, -0.2, 1] };
  if (ex.pattern === 'legraise' && mod === 'hollow') {
    out.frames = [{ ...frames[0], lean: 14, hand: [0.16, 2.02, 0.16], foot: [0.12, 0.14, 0.24] }, { ...frames[0], lean: 15, hand: [0.16, 2.02, 0.18], foot: [0.12, 0.14, 0.26] }];
  }
  if (ex.pattern === 'legraise' && mod === 'reverse') {
    out.frames = [{ ...frames[0], foot: [0.12, 0.5, 0.44], knee: [0, 0.3, 1], toe: [0, 1, 0.3] }, { ...frames[0], pelvis: [0, 1.0, 0.14], foot: [0.12, 1.05, 0.5], knee: [0, 0.3, 1], toe: [0, 1, 0.3] }];
  }
  if (ex.pattern === 'crunch' && mod === 'situp') frames[1] = { ...frames[1], lean: 72 };
  if (ex.pattern === 'crunch' && mod === 'bicycle') {
    out.loop = 'wave';
    out.frames = [
      { ...frames[1], twist: 28, foot: [0.12, 0.55, 0.44], footL: [-0.12, 0.3, 0.2], toe: [0, 1, 0.3], knee: [0, 0.3, 1] },
      { ...frames[1], twist: -28, foot: [0.12, 0.3, 0.2], footL: [-0.12, 0.55, 0.44], toe: [0, 1, 0.3], knee: [0, 0.3, 1] },
    ];
  }
  if (ex.pattern === 'bridge' && mod === 'one') frames.forEach((f) => (f.footL = [-0.1, 0.25, f.pelvis ? 0.55 : 0.2]));
  if (ex.pattern === 'hipthrust' && mod === 'one') frames.forEach((f) => (f.footL = [-0.12, 0.5, 0.2]));
  if (ex.pattern === 'abduct' && mod === 'in') out.frames = [frames[1], frames[0]];
  if (ex.pattern === 'legext' && mod === 'curl') out.frames = [frames[1], { ...frames[0], foot: [0.12, 0.2, 0.26] }];
  if (ex.pattern === 'legpress' && mod === 'calf') {
    out.frames = [
      { ...frames[0], toe: [0, 1, 0.3] },
      { ...frames[0], foot: [0.15, 1.18, 0.86], toe: [0, 1, -0.4] },
    ];
  }
  if (ex.pattern === 'walk' && mod === 'incline') out.lean = 10;
  return out;
}

// The prop drawn in the hands, decided by the exercise's equipment.
export function handProp(ex) {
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

export const SQUAT_HANDS = {
  barback: { hand: T(0.42, 0, -0.07), elbow: [0.3, -1, -0.5] },
  barfront: { hand: T(0.2, -0.02, 0.16), elbow: [0.2, 0.2, 1] },
  goblet: { hand: T(0.06, -0.22, 0.24), elbow: [0.3, -1, 0.3] },
  db: { hand: HANG_DB, elbow: [0.2, 0, -1] },
  none: { hand: S(0.0, -0.02, 0.56), elbow: [0.3, -1, 0] },
  machine: { hand: T(0.25, 0.02, -0.02), elbow: [0.3, -1, 0] },
};
