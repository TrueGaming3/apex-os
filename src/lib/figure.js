// The exercise figure's motion, with no drawing in it: vector math, the poses'
// skeleton (inverse kinematics), gait cycles and what the hands hold.
// Drawn by lib/body3d.js (the 3D body) or components/Mannequin.jsx (flat backup).
import { handProp, STAND } from '../data/poses.js';
import { detailFor } from './muscles.js';

// ---------- vector math ----------
export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a) => Math.hypot(a[0], a[1], a[2]);
export const norm = (a) => {
  const l = len(a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
export const lerp = (a, b, t) => a + (b - a) * t;
export const lerpV = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
export const mid = (a, b) => lerpV(a, b, 0.5);
export const R = (d) => (d * Math.PI) / 180;
export const rotX = (v, d) => {
  const c = Math.cos(R(d));
  const s = Math.sin(R(d));
  return [v[0], v[1] * c - v[2] * s, v[1] * s + v[2] * c];
};
export const rotY = (v, d) => {
  const c = Math.cos(R(d));
  const s = Math.sin(R(d));
  return [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c];
};
const rotZ = (v, d) => {
  const c = Math.cos(R(d));
  const s = Math.sin(R(d));
  return [v[0] * c - v[1] * s, v[0] * s + v[1] * c, v[2]];
};
export const rotAxis = (v, k, d) => {
  const c = Math.cos(R(d));
  const s = Math.sin(R(d));
  return add(add(mul(v, c), mul(cross(k, v), s)), mul(k, dot(k, v) * (1 - c)));
};
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

export const orientP = (p, o) => add(add(rotZ(rotX(sub(p, o.pivot), o.pitch), o.roll), o.pivot), o.t);
export const orientD = (d, o) => rotZ(rotX(d, o.pitch), o.roll);
const unorientP = (w, o) => add(rotX(rotZ(sub(sub(w, o.t), o.pivot), -o.roll), -o.pitch), o.pivot);

// ---------- skeleton ----------
export const LEN = { spine: 0.5, shW: 0.19, shDrop: 0.03, hipW: 0.1, upper: 0.3, fore: 0.28, thigh: 0.44, shin: 0.43, foot: 0.15 };

export function torso(p) {
  const dir0 = rotX([0, 1, 0], p.lean);
  const fwd0 = rotX([0, 0, 1], p.lean);
  const right = rotAxis([1, 0, 0], dir0, p.twist || 0);
  const fwd = rotAxis(fwd0, dir0, p.twist || 0);
  const neck = add(p.pelvis, mul(dir0, LEN.spine));
  const up = dir0;
  const sh = -LEN.shDrop + (p.shrug || 0);
  return {
    dir: up,
    fwd,
    right,
    neck,
    shR: add(add(neck, mul(right, LEN.shW)), mul(up, sh)),
    shL: add(add(neck, mul(right, -LEN.shW)), mul(up, sh)),
    head: add(add(neck, mul(rotAxis(up, right, (p.head || 0) - (p.lean || 0) * 0.3), 0.15)), mul(fwd, 0.02)),
  };
}

export function ik(a, target, l1, l2, pole) {
  let d = sub(target, a);
  let dist = len(d);
  const maxD = l1 + l2 - 0.002;
  let t = target;
  if (dist > maxD) {
    t = add(a, mul(norm(d), maxD));
    d = sub(t, a);
    dist = maxD;
  }
  dist = Math.max(dist, 1e-4);
  const dir = mul(d, 1 / dist);
  const cosA = Math.max(-1, Math.min(1, (l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist)));
  const sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
  let p = sub(pole, mul(dir, dot(pole, dir)));
  if (len(p) < 1e-4) p = Math.abs(dir[1]) < 0.9 ? cross(dir, [0, 1, 0]) : cross(dir, [1, 0, 0]);
  p = norm(p);
  // `hinge` is the joint's own axis. It stays put however far the joint folds.
  return { mid: add(a, add(mul(dir, l1 * cosA), mul(p, l1 * sinA))), end: t, pole: p, hinge: cross(dir, p), miss: len(sub(target, t)) };
}

const mirror = (v) => [-v[0], v[1], v[2]];

// Turn an authored frame into absolute body-frame targets.
function resolve(raw, extra = {}) {
  const f = { ...STAND, ...extra, ...raw, orient: { ...STAND.orient, ...(extra.orient || {}), ...(raw.orient || {}) } };
  if (extra.lean && raw.lean == null) f.lean = extra.lean;
  const tor = torso(f);
  const target = (spec, side, doMirror) => {
    if (Array.isArray(spec)) return doMirror ? mirror(spec) : spec;
    const v = doMirror ? mirror(spec.v) : spec.v;
    if (spec.m === 'torso') return add(tor.neck, add(add(mul(tor.right, v[0]), mul(tor.dir, v[1])), mul(tor.fwd, v[2])));
    if (spec.m === 'shoulder') return add(side > 0 ? tor.shR : tor.shL, v);
    if (spec.m === 'pelvis') return add(f.pelvis, v);
    if (spec.m === 'world') return unorientP(v, f.orient);
    return v;
  };
  const aim = (d) => (d?.m === 'world' ? rotX(rotZ(d.v, -f.orient.roll), -f.orient.pitch) : d);
  // 1 when that hand rests on the floor or a bench.
  const plant = (spec) => (spec?.m === 'world' && spec.v[1] < 0.55 ? 1 : 0);
  return {
    pelvis: f.pelvis,
    lean: f.lean,
    twist: f.twist || 0,
    shrug: f.shrug || 0,
    head: f.head || 0,
    handR: target(f.hand, 1, false),
    handL: f.handL ? target(f.handL, -1, false) : target(f.hand, -1, true),
    plantR: plant(f.hand),
    plantL: plant(f.handL || f.hand),
    elR: f.elbow,
    elL: f.elbowL || mirror(f.elbow),
    footR: target(f.foot, 1, false),
    footL: f.footL ? target(f.footL, -1, false) : target(f.foot, -1, true),
    knR: f.knee,
    knL: f.kneeL || mirror(f.knee),
    grip: f.grip,
    toeR: aim(f.toe),
    toeL: aim(f.toeL) || mirror(aim(f.toe)),
    orient: f.orient,
  };
}

// Limbs that swing (curls, raises, leg extensions) move on an arc around their
// own joint: the direction turns and the elbow or knee folds evenly. A straight
// line between two hand positions would drag the elbow around instead.
function swingTo(from, a, b, t, l1, l2) {
  const da = Math.min(len(a), l1 + l2);
  const db = Math.min(len(b), l1 + l2);
  const fold = (d) => Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2))));
  const d = Math.sqrt(l1 * l1 + l2 * l2 - 2 * l1 * l2 * Math.cos(lerp(fold(da), fold(db), t)));
  const u = norm(a);
  const v = norm(b);
  const ang = Math.acos(Math.max(-1, Math.min(1, dot(u, v))));
  const k = cross(u, v);
  const dir = ang < 1e-3 ? u : len(k) < 1e-3 ? norm(lerpV(u, v, t)) : rotAxis(u, norm(k), (ang * t * 180) / Math.PI);
  return add(from, mul(dir, d));
}

function blend(a, b, t, arc) {
  const out = {};
  for (const k of Object.keys(a)) {
    if (k === 'orient') {
      out.orient = { pitch: lerp(a.orient.pitch, b.orient.pitch, t), roll: lerp(a.orient.roll, b.orient.roll, t), pivot: lerpV(a.orient.pivot, b.orient.pivot, t), t: lerpV(a.orient.t, b.orient.t, t) };
    } else if (Array.isArray(a[k])) out[k] = lerpV(a[k], b[k], t);
    else out[k] = lerp(a[k], b[k], t);
  }
  if (arc === 'arm') {
    const [ta, tb, tt] = [a, b, out].map(torso);
    for (const s of ['R', 'L']) out[`hand${s}`] = swingTo(tt[`sh${s}`], sub(a[`hand${s}`], ta[`sh${s}`]), sub(b[`hand${s}`], tb[`sh${s}`]), t, 0.27, 0.36);
  }
  if (arc === 'leg') {
    for (const [s, x] of [['R', 0.108], ['L', -0.108]]) {
      const hip = (f) => add(f.pelvis, [x, 0, 0]);
      out[`foot${s}`] = swingTo(hip(out), sub(a[`foot${s}`], hip(a)), sub(b[`foot${s}`], hip(b)), t, 0.434, 0.447);
    }
  }
  return out;
}

// Gait cycles for cardio and carries.
function gaitFrame(kind, t, base = {}) {
  base = Object.fromEntries(Object.entries(base).filter(([, v]) => v != null));
  const ph = t * Math.PI * 2;
  const s = Math.sin(ph);
  const c = Math.cos(ph);
  if (kind === 'run' || kind === 'walk') {
    const run = kind === 'run';
    const lift = run ? 0.28 : 0.1;
    const stride = run ? 0.32 : 0.24;
    const f = {
      pelvis: [0.014 * s, (run ? 0.89 : 0.915) + (run ? 0.03 : 0.012) * Math.abs(s), 0],
      lean: base.lean ?? (run ? 8 : 3),
      twist: (run ? 9 : 5) * c,
      foot: [0.11, 0.09 + lift * Math.max(0, s), stride * c],
      footL: [-0.11, 0.09 + lift * Math.max(0, -s), -stride * c],
      // Heel first in front, off the toes behind.
      toe: [0, -0.25 + 0.25 * c - 0.5 * Math.max(0, s), 1],
      toeL: [0, -0.25 - 0.25 * c - 0.5 * Math.max(0, -s), 1],
      knee: [0, 0, 1],
      hand: run ? [0.28, 1.1, 0.14 - 0.2 * c] : [0.32, 0.86, 0.05 - 0.14 * c],
      handL: run ? [-0.28, 1.1, 0.14 + 0.2 * c] : [-0.32, 0.86, 0.05 + 0.14 * c],
      elbow: run ? [0.3, -0.6, -1] : [0.2, 0, -1],
    };
    if (base.hand) {
      f.hand = base.hand;
      delete f.handL;
    }
    return f;
  }
  if (kind === 'bike') {
    const cr = [0, 0.36, 0.3];
    return {
      pelvis: [0, 1.0, -0.12],
      lean: 22,
      foot: [0.12, cr[1] + 0.15 * s, cr[2] + 0.15 * c],
      footL: [-0.12, cr[1] - 0.15 * s, cr[2] - 0.15 * c],
      knee: [0.1, 0.3, 1],
      hand: [0.24, 1.14, 0.54],
      elbow: [0.5, -1, -0.2],
      grip: 60,
    };
  }
  if (kind === 'rope') {
    const hop = 0.07 * Math.abs(Math.sin(ph * 2));
    return { pelvis: [0, 0.97 + hop, 0], foot: [0.09, 0.14 + hop, 0], hand: [0.36, 1.0, 0.14], elbow: [0.3, -0.3, -1], toe: [0, -0.6, 0.8] };
  }
  if (kind === 'boxing') {
    const r = Math.max(0, s);
    const l = Math.max(0, -s);
    return {
      foot: [0.13, 0.08, 0.2],
      footL: [-0.13, 0.08, -0.2],
      twist: -16 * s,
      pelvis: [0, 0.91, 0],
      hand: lerpV([0.19, 1.45, 0.29], [0.06, 1.38, 0.6], r),
      handL: lerpV([-0.19, 1.45, 0.29], [-0.06, 1.38, 0.6], l),
      elbow: [0.6, -1, 0],
      grip: 40,
    };
  }
  return {};
}

function framesAtRaw(spec, t) {
  if (spec.gait) return [resolve(gaitFrame(spec.gait, t, spec), {}), 0.5 + 0.5 * Math.sin(t * Math.PI * 2)];
  const frames = spec.frames.map((f) => resolve(f, spec.lean != null ? { lean: spec.lean } : {}));
  if (frames.length === 1) return [frames[0], 0.5 + 0.5 * Math.sin(t * Math.PI * 2)];
  // Through every keyframe in turn, k from 0 to 1.
  const along = (k) => {
    const x = k * (frames.length - 1);
    const i = Math.min(frames.length - 2, Math.floor(x));
    return blend(frames[i], frames[i + 1], x - i, spec.arc);
  };
  if (spec.loop === 'wave') {
    const k = (1 - Math.cos(t * Math.PI * 2)) / 2;
    return [along(k), k];
  }
  if (spec.loop === 'cycle') {
    const n = frames.length;
    const x = t * n;
    const i = Math.floor(x) % n;
    return [blend(frames[i], frames[(i + 1) % n], ease(x - Math.floor(x)), spec.arc), (i + ease(x - Math.floor(x))) / (n - 1 || 1)];
  }
  // Ping-pong with holds at each end.
  if (t < 0.12) return [frames[0], 0];
  if (t < 0.48) {
    const k = ease((t - 0.12) / 0.36);
    return [along(k), k];
  }
  if (t < 0.6) return [frames[frames.length - 1], 1];
  const k = ease((t - 0.6) / 0.4);
  return [along(1 - k), 1 - k];
}

// Patterns where the spine itself flexes (crunching), and how much.
const SPINE_CURL = { crunch: 0.9, cablecrunch: 0.9, legraise: 0.35, hangraise: 0.45, rollout: -0.3, situp: 0.6, deadbug: 0.2 };

export function framesAt(spec, t, ex) {
  const [f, phase] = framesAtRaw(spec, t);
  const curl = (SPINE_CURL[ex?.pattern] || 0) * phase;
  return { ...f, phase, curl, breath: Math.sin(t * Math.PI * 4) };
}

// Shoulder girdle: raise the shoulder when the hand goes overhead, push it
// forward when pressing and pull it back when rowing, so the upper body moves
// like shoulder blades instead of a fixed T.
export function girdle(sh, hand, tor) {
  const rel = sub(hand, sh);
  const up = dot(rel, tor.dir);
  const fw = dot(rel, tor.fwd);
  const elev = Math.max(0, Math.min(1, (up + 0.05) / 0.55)) * 0.045;
  const prot = Math.max(-1, Math.min(1, fw / 0.55)) * 0.028;
  return add(add(sh, mul(tor.dir, elev)), mul(tor.fwd, prot));
}

export function skeleton(p) {
  const tor = torso(p);
  const shR = girdle(tor.shR, p.handR, tor);
  const shL = girdle(tor.shL, p.handL, tor);
  const armR = ik(shR, p.handR, LEN.upper, LEN.fore, p.elR);
  const armL = ik(shL, p.handL, LEN.upper, LEN.fore, p.elL);
  // Pelvis turns a little with the torso twist; hips follow.
  const pelvisRight = rotY([1, 0, 0], (p.twist || 0) * 0.35);
  const hipR = add(add(p.pelvis, mul(pelvisRight, LEN.hipW)), [0, -0.02, 0]);
  const hipL = add(add(p.pelvis, mul(pelvisRight, -LEN.hipW)), [0, -0.02, 0]);
  const legR = ik(hipR, p.footR, LEN.thigh, LEN.shin, p.knR);
  const legL = ik(hipL, p.footL, LEN.thigh, LEN.shin, p.knL);
  // Three-piece spine: lumbar and thoracic points bow off the pelvis-neck line.
  // Neutral has a slight S (low back in, upper back out); crunching rounds it.
  const curl = p.curl || 0;
  const lumbar = add(add(p.pelvis, mul(tor.dir, LEN.spine * 0.34)), mul(tor.fwd, 0.014 - curl * 0.05));
  const chest = add(add(p.pelvis, mul(tor.dir, LEN.spine * 0.7)), mul(tor.fwd, -0.008 - curl * 0.075));
  const o = p.orient;
  const W = (v) => orientP(v, o);
  const D = (v) => orientD(v, o);
  const foot = (an, toe) => {
    const td = norm(toe);
    const flat = norm([td[0], 0, td[2]].some((x) => Math.abs(x) > 1e-3) ? [td[0], 0, td[2]] : [0, 0, 1]);
    return { heel: add(add(an, mul(flat, -0.045)), [0, -0.05, 0]), ball: add(an, mul(td, LEN.foot * 0.72)), toe: add(an, mul(td, LEN.foot)) };
  };
  const fR = foot(legR.end, p.toeR);
  const fL = foot(legL.end, p.toeL);
  const handTip = (el, wr) => add(wr, mul(norm(sub(wr, el)), 0.085));
  return {
    pelvis: W(p.pelvis),
    lumbar: W(lumbar),
    chest: W(chest),
    midTorso: W(add(p.pelvis, mul(tor.dir, LEN.spine * 0.48))),
    neck: W(tor.neck),
    head: W(tor.head),
    shR: W(shR),
    shL: W(shL),
    elR: W(armR.mid),
    elL: W(armL.mid),
    wrR: W(armR.end),
    wrL: W(armL.end),
    handR: W(handTip(armR.mid, armR.end)),
    handL: W(handTip(armL.mid, armL.end)),
    hipR: W(hipR),
    hipL: W(hipL),
    knR: W(legR.mid),
    knL: W(legL.mid),
    anR: W(legR.end),
    anL: W(legL.end),
    heelR: W(fR.heel),
    heelL: W(fL.heel),
    ballR: W(fR.ball),
    ballL: W(fL.ball),
    toeR: W(fR.toe),
    toeL: W(fL.toe),
    up: D(tor.dir),
    fwd: D(tor.fwd),
    right: D(tor.right),
    pelvisRight: D(pelvisRight),
    xAxis: orientD([1, 0, 0], o),
    orient: o,
    phase: p.phase ?? 0.5,
    breath: p.breath || 0,
  };
}

// ---------- props ----------
export function boxCorners(min, max) {
  const out = [];
  for (const x of [min[0], max[0]]) for (const y of [min[1], max[1]]) for (const z of [min[2], max[2]]) out.push([x, y, z]);
  return out;
}

export function disc(center, axis, r, n = 14) {
  const a = norm(axis);
  const u = norm(Math.abs(a[1]) < 0.9 ? cross(a, [0, 1, 0]) : cross(a, [1, 0, 0]));
  const v = cross(a, u);
  const pts = [];
  for (let i = 0; i < n; i++) {
    const th = (i / n) * Math.PI * 2;
    pts.push(add(center, add(mul(u, Math.cos(th) * r), mul(v, Math.sin(th) * r))));
  }
  return pts;
}

export function hull(points) {
  const pts = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (pts.length < 3) return pts;
  const crossZ = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lower = [];
  for (const p of pts) {
    while (lower.length >= 2 && crossZ(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) lower.pop();
    lower.push(p);
  }
  const upper = [];
  for (let i = pts.length - 1; i >= 0; i--) {
    const p = pts[i];
    while (upper.length >= 2 && crossZ(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) upper.pop();
    upper.push(p);
  }
  return [...lower.slice(0, -1), ...upper.slice(0, -1)];
}

const STEEL = 'rgba(205,210,220,0.95)';
const PLATE = 'rgba(46,50,58,0.96)';
const PAD = 'rgba(255,255,255,0.07)';
const PAD_STROKE = 'rgba(255,255,255,0.22)';
const CABLE = 'rgba(255,255,255,0.4)';

export function buildProps(spec, ex, j, t) {
  const out = [];
  const line = (a, b, w, color) => out.push({ kind: 'seg', a, b, w, color });
  const poly = (pts, fill, stroke, shape) => out.push({ kind: 'poly', pts, fill, stroke, shape });
  // Same outline as before, plus the solid it stands for (body3d.js draws that).
  const wheel = (c, axis, r, fill, stroke, n = 14, thick = 0.02) => poly(disc(c, axis, r, n), fill, stroke, { type: 'plate', c, axis, r, thick });
  const hp = handProp(ex);
  const handsMid = mid(j.wrR, j.wrL);

  for (const p of spec.props || []) {
    if (p.type === 'box') {
      const middle = mid(p.min, p.max);
      const corners = boxCorners(p.min, p.max).map((c) => (p.space === 'body' ? orientP(c, j.orient) : p.tilt ? add(rotX(sub(c, middle), p.tilt), middle) : c));
      poly(corners, p.pad ? PAD : 'rgba(255,255,255,0.035)', PAD_STROKE, { type: 'box', corners, pad: !!p.pad });
    } else if (p.type === 'line') line(p.a, p.b, p.w || 0.03, STEEL);
    else if (p.type === 'cable') {
      const anchors = p.to === 'both' ? [[p.anchor, j.wrR], [[-p.anchor[0], p.anchor[1], p.anchor[2]], j.wrL]] : [[p.anchor, p.to === 'mid' && !spec.oneHand ? handsMid : p.to === 'footR' ? j.anR : j.wrR]];
      if (p.to === 'rope') {
        // The cable ends in a rope with a tail for each hand.
        const fork = add(handsMid, mul(norm(sub(p.anchor, handsMid)), Math.min(0.2, len(sub(p.anchor, handsMid)) * 0.4)));
        for (const w of spec.oneHand ? [] : [j.wrR, j.wrL]) line(fork, w, 0.02, ex.prop === 'band' ? 'rgba(255,69,58,0.75)' : CABLE);
        anchors[0][1] = spec.oneHand ? j.wrR : fork;
      }
      for (const [a, b] of anchors) {
        line(a, b, 0.008, ex.prop === 'band' ? 'rgba(255,69,58,0.75)' : CABLE);
        out.push({ kind: 'dot', c: a, r: 0.035, color: 'rgba(255,255,255,0.5)' });
      }
    } else if (p.type === 'loop') {
      // A band around the legs, just above the knees.
      const at = (s) => lerpV(j[`kn${s}`], j[`hip${s}`], 0.22);
      const side = mul(norm(sub(at('R'), at('L'))), 0.07);
      const front = mul(norm(cross(sub(j.knR, j.hipR), side)), 0.075);
      const ring = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([a, b]) => add(add(at(a > 0 ? 'R' : 'L'), mul(side, a)), mul(front, b)));
      ring.forEach((q, i) => line(q, ring[(i + 1) % 4], 0.022, 'rgba(255,69,58,0.85)'));
    } else if (p.type === 'seat') {
      const at = add(j.pelvis, [0, -0.15, -0.02]);
      const corners = boxCorners(add(at, [-0.16, -0.035, -0.13]), add(at, [0.16, 0.025, 0.13]));
      poly(corners, PAD, PAD_STROKE, { type: 'box', corners, pad: true });
    } else if (p.type === 'wheel') {
      wheel(add(handsMid, [0, -0.02, 0]), [1, 0, 0], 0.09, PLATE, 'rgba(255,255,255,0.35)', 14, 0.025);
      line(add(handsMid, [-0.14, 0, 0]), add(handsMid, [0.14, 0, 0]), 0.025, STEEL);
    } else if (p.type === 'footplate') {
      const c = ex.mod === 'one' ? [0, j.toeR[1], j.toeR[2]] : mid(j.toeR, j.toeL);
      const n = norm([0, 0.34, 0.94]);
      const u = norm(cross(n, [1, 0, 0]));
      const plate = [add(add(c, [0.3, 0, 0]), mul(u, 0.26)), add(add(c, [-0.3, 0, 0]), mul(u, 0.26)), add(add(c, [-0.3, 0, 0]), mul(u, -0.26)), add(add(c, [0.3, 0, 0]), mul(u, -0.26))].map((q) => add(q, mul(n, 0.03)));
      const back = plate.map((q) => add(q, mul(n, 0.04)));
      poly(plate, PAD, PAD_STROKE, { type: 'box', corners: [plate[2], back[2], plate[1], back[1], plate[3], back[3], plate[0], back[0]], pad: true });
    }
  }

  if (spec.gait === 'bike') {
    const cr = orientP([0, 0.36, 0.3], j.orient);
    line([0, 0.82, -0.14], cr, 0.03, STEEL);
    line([0, 0.82, -0.1], [0, 1.14, 0.54], 0.03, STEEL);
    line([-0.3, 1.14, 0.54], [0.3, 1.14, 0.54], 0.03, STEEL);
    line(cr, [0, 0.05, 0.2], 0.04, STEEL);
    wheel(cr, [1, 0, 0], 0.13, 'rgba(255,255,255,0.03)', 'rgba(255,255,255,0.3)', 14, 0.015);
    {
      const corners = boxCorners([-0.09, 0.82, -0.28], [0.09, 0.875, 0.0]);
      poly(corners, PAD, PAD_STROKE, { type: 'box', corners, pad: true });
    }
  }
  if (spec.gait === 'rope') {
    const ph = t * Math.PI * 2 * 2;
    const pts = [];
    for (let i = 0; i <= 16; i++) {
      const s = i / 16;
      const base = lerpV(j.wrR, j.wrL, s);
      const bulge = Math.sin(Math.PI * s);
      pts.push(add(base, [0, -bulge * 0.95 * (0.5 + 0.5 * Math.cos(ph)), bulge * 0.95 * Math.sin(ph) * 0.6]));
    }
    for (let i = 0; i < pts.length - 1; i++) line(pts[i], pts[i + 1], 0.01, 'rgba(255,159,10,0.8)');
  }

  // What the hands hold.
  const ax = j.xAxis;
  // Handles and dumbbells lie across the palm, so they turn with the hand.
  const held = [[j.wrR, j.gripR], [j.wrL, j.gripL]].slice(0, spec.oneHand ? 1 : 2);
  if ((hp === 'bar' || hp === 'ezbar') && !spec.props?.some((p) => p.to === 'rope')) {
    const half = hp === 'ezbar' ? 0.62 : 1.05;
    const plateAt = hp === 'ezbar' ? 0.45 : 0.82;
    const r = hp === 'ezbar' ? 0.13 : ['hinge', 'rdl', 'row', 'squat', 'bench', 'incline', 'hipthrust', 'shrug'].includes(ex.pattern) ? 0.225 : 0.18;
    let axis = sub(j.wrL, j.wrR);
    axis = len(axis) < 0.08 ? ax : norm(axis);
    const c = spec.oneHand ? j.wrR : handsMid;
    if (spec.oneHand) axis = ax;
    line(add(c, mul(axis, -half)), add(c, mul(axis, half)), 0.028, STEEL);
    if (!['pulldown', 'seatedrow', 'pushdown', 'straightarm', 'facepull'].includes(ex.pattern) && ex.load === 'bar') {
      for (const s of [-1, 1]) {
        wheel(add(c, mul(axis, s * plateAt)), axis, r, PLATE, 'rgba(255,255,255,0.28)');
        wheel(add(c, mul(axis, s * (plateAt + 0.05))), axis, r * 0.92, PLATE, 'rgba(255,255,255,0.18)');
      }
    }
  } else if (hp === 'db') {
    for (const [w, g] of held) {
      const ax = g || j.xAxis;
      line(add(w, mul(ax, -0.12)), add(w, mul(ax, 0.12)), 0.03, STEEL);
      for (const s of [-1, 1]) wheel(add(w, mul(ax, s * 0.12)), ax, 0.075, PLATE, 'rgba(255,255,255,0.3)', 10, 0.035);
    }
  } else if (hp === 'kb') {
    for (const [w] of held) out.push({ kind: 'dot', c: add(w, [0, -0.12, 0]), r: 0.09, color: PLATE, stroke: 'rgba(255,255,255,0.3)' });
  } else if (hp === 'kbmid') {
    out.push({ kind: 'dot', c: add(handsMid, [0, -0.13, 0]), r: 0.1, color: PLATE, stroke: 'rgba(255,255,255,0.3)' });
  } else if (hp === 'goblet' || hp === 'dbmid') {
    // Overhead it hangs straight down from the hands.
    const up = hp === 'goblet' ? norm(sub(j.neck, j.pelvis)) : [0, 1, 0];
    const c = add(handsMid, mul(up, hp === 'goblet' ? -0.04 : -0.1));
    line(add(c, mul(up, -0.13)), add(c, mul(up, 0.13)), 0.035, STEEL);
    for (const s of [-1, 1]) wheel(add(c, mul(up, s * 0.13)), up, 0.085, PLATE, 'rgba(255,255,255,0.3)', 10, 0.035);
  } else if (hp === 'trap') {
    const c = handsMid;
    const pts = [];
    for (let i = 0; i < 6; i++) pts.push(add(c, [Math.cos((i / 6) * Math.PI * 2 + Math.PI / 6) * 0.42, 0, Math.sin((i / 6) * Math.PI * 2 + Math.PI / 6) * 0.36]));
    for (let i = 0; i < 6; i++) line(pts[i], pts[(i + 1) % 6], 0.026, STEEL);
    for (const s of [-1, 1]) {
      line(add(c, [s * 0.42, 0, 0]), add(c, [s * 0.95, 0, 0]), 0.028, STEEL);
      wheel(add(c, [s * 0.78, 0, 0]), [1, 0, 0], 0.225, PLATE, 'rgba(255,255,255,0.28)', 14, 0.035);
    }
  } else if ((spec.props || []).some((p) => p.type === 'cable' && p.to === 'mid') && !spec.oneHand && len(sub(j.wrR, j.wrL)) > 0.16) {
    // Two hands on one cable: they share a bar.
    const d = mul(norm(sub(j.wrR, j.wrL)), 0.09);
    line(add(j.wrR, d), sub(j.wrL, d), 0.028, STEEL);
  } else if (hp === 'cable' || hp === 'band' || hp === 'machine') {
    for (const [w, g] of held) line(add(w, mul(g || ax, -0.06)), add(w, mul(g || ax, 0.06)), 0.025, hp === 'band' ? 'rgba(255,69,58,0.85)' : STEEL);
  }
  return out;
}

export function sampleBounds(spec, ex) {
  const pts = [];
  const body = [];
  for (const t of [0, 0.2, 0.4, 0.55, 0.7, 0.85]) {
    const j = skeleton(framesAt(spec, t, ex));
    const { up, fwd, right, pelvisRight, xAxis, ...joints } = j; // points only, not directions
    body.push(...Object.values(joints).filter((v) => Array.isArray(v) && v.length === 3));
    pts.push(...Object.values(j).filter((v) => Array.isArray(v) && v.length === 3));
    for (const p of buildProps(spec, ex, j, t)) {
      if (p.kind === 'seg') pts.push(p.a, p.b);
      if (p.kind === 'poly') pts.push(...p.pts);
    }
  }
  pts.push([0, 0, 0]);
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const zs = pts.map((p) => p[2]);
  const c = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2, (Math.min(...zs) + Math.max(...zs)) / 2];
  const rH = Math.max(...pts.map((p) => Math.hypot(p[0] - c[0], p[2] - c[2]))) + 0.12;
  const h = Math.max(...ys) - Math.min(0, Math.min(...ys)) + 0.15;
  // A closer frame for the 3D view: all of the body, but only the near part of
  // long bars and tall cables, so the person is never a speck.
  const q = body.map((p) => [p[0], p[1], p[2]]);
  const ends = pts.map((p) => [Math.min(0.72, Math.max(-0.72, p[0])), Math.min(2.0, p[1]), Math.min(0.9, Math.max(-0.9, p[2]))]);
  const all = [...q, ...ends];
  const lo = [0, 1, 2].map((k) => Math.min(...all.map((p) => p[k])));
  const hi = [0, 1, 2].map((k) => Math.max(...all.map((p) => p[k])));
  const top = hi[1] + 0.08;
  const fitC = [(lo[0] + hi[0]) / 2, top / 2, (lo[2] + hi[2]) / 2];
  const fitR = Math.max(...all.map((p) => Math.hypot(p[0] - fitC[0], p[2] - fitC[2]))) + 0.08;
  return { c: [c[0], (Math.max(...ys) + Math.min(0, Math.min(...ys))) / 2, c[2]], rH, h, fitC, fitR, fitH: top };
}

const BACK_SIDE = new Set(['lats', 'upperBack', 'traps', 'lowerBack', 'glutes', 'hamstrings', 'rearDelts', 'triceps']);
export function sideOf(ex) {
  let back = 0;
  let front = 0;
  for (const { m, w } of detailFor(ex)) {
    if (w < 1) continue;
    if (BACK_SIDE.has(m)) back += 1;
    else front += 1;
  }
  return back > front ? 'back' : 'front';
}
