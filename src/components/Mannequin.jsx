import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Play, Pause, RotateCcw } from 'lucide-react';
import { poseFor, handProp, STAND } from '../data/poses.js';
import { cx } from './ui.jsx';

// ---------- vector math ----------
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a) => Math.hypot(a[0], a[1], a[2]);
const norm = (a) => {
  const l = len(a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
const lerp = (a, b, t) => a + (b - a) * t;
const lerpV = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const mid = (a, b) => lerpV(a, b, 0.5);
const R = (d) => (d * Math.PI) / 180;
const rotX = (v, d) => {
  const c = Math.cos(R(d));
  const s = Math.sin(R(d));
  return [v[0], v[1] * c - v[2] * s, v[1] * s + v[2] * c];
};
const rotY = (v, d) => {
  const c = Math.cos(R(d));
  const s = Math.sin(R(d));
  return [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c];
};
const rotZ = (v, d) => {
  const c = Math.cos(R(d));
  const s = Math.sin(R(d));
  return [v[0] * c - v[1] * s, v[0] * s + v[1] * c, v[2]];
};
const rotAxis = (v, k, d) => {
  const c = Math.cos(R(d));
  const s = Math.sin(R(d));
  return add(add(mul(v, c), mul(cross(k, v), s)), mul(k, dot(k, v) * (1 - c)));
};
const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

const orientP = (p, o) => add(add(rotZ(rotX(sub(p, o.pivot), o.pitch), o.roll), o.pivot), o.t);
const orientD = (d, o) => rotZ(rotX(d, o.pitch), o.roll);
const unorientP = (w, o) => add(rotX(rotZ(sub(sub(w, o.t), o.pivot), -o.roll), -o.pitch), o.pivot);

// ---------- skeleton ----------
const LEN = { spine: 0.5, shW: 0.19, shDrop: 0.03, hipW: 0.1, upper: 0.3, fore: 0.28, thigh: 0.44, shin: 0.43, foot: 0.15 };

function torso(p) {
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
    head: add(add(neck, mul(rotAxis(up, right, p.head || 0), 0.15)), mul(fwd, 0.02)),
  };
}

function ik(a, target, l1, l2, pole) {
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
  return { mid: add(a, add(mul(dir, l1 * cosA), mul(p, l1 * sinA))), end: t };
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
  return {
    pelvis: f.pelvis,
    lean: f.lean,
    twist: f.twist || 0,
    shrug: f.shrug || 0,
    head: f.head || 0,
    handR: target(f.hand, 1, false),
    handL: f.handL ? target(f.handL, -1, false) : target(f.hand, -1, true),
    elR: f.elbow,
    elL: f.elbowL || mirror(f.elbow),
    footR: target(f.foot, 1, false),
    footL: f.footL ? target(f.footL, -1, false) : target(f.foot, -1, true),
    knR: f.knee,
    knL: f.kneeL || mirror(f.knee),
    toeR: f.toe,
    toeL: f.toeL || f.toe,
    orient: f.orient,
  };
}

function blend(a, b, t) {
  const out = {};
  for (const k of Object.keys(a)) {
    if (k === 'orient') {
      out.orient = { pitch: lerp(a.orient.pitch, b.orient.pitch, t), roll: lerp(a.orient.roll, b.orient.roll, t), pivot: lerpV(a.orient.pivot, b.orient.pivot, t), t: lerpV(a.orient.t, b.orient.t, t) };
    } else if (Array.isArray(a[k])) out[k] = lerpV(a[k], b[k], t);
    else out[k] = lerp(a[k], b[k], t);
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
      pelvis: [0, (run ? 0.92 : 0.95) + (run ? 0.03 : 0.012) * Math.abs(c), 0],
      lean: base.lean ?? (run ? 8 : 3),
      foot: [0.11, 0.09 + lift * Math.max(0, s), stride * c],
      footL: [-0.11, 0.09 + lift * Math.max(0, -s), -stride * c],
      knee: [0, 0, 1],
      hand: run ? [0.2, 1.05, 0.1 - 0.22 * c] : [0.21, 0.88, 0.04 - 0.14 * c],
      handL: run ? [-0.2, 1.05, 0.1 + 0.22 * c] : [-0.21, 0.88, 0.04 + 0.14 * c],
      elbow: run ? [0.1, -0.5, -1] : [0.2, 0, -1],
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
      pelvis: [0, 0.98, -0.12],
      lean: 32,
      foot: [0.13, cr[1] + 0.17 * s, cr[2] + 0.17 * c],
      footL: [-0.13, cr[1] - 0.17 * s, cr[2] - 0.17 * c],
      knee: [0, 0.3, 1],
      hand: [0.22, 1.12, 0.56],
      elbow: [0.3, -1, -0.2],
    };
  }
  if (kind === 'rope') {
    const hop = 0.07 * Math.abs(Math.sin(ph * 2));
    return { pelvis: [0, 0.95 + hop, 0], foot: [0.08, 0.08 + hop, 0.02], hand: [0.3, 0.98, 0.08], elbow: [0.2, 0, -1], toe: [0, -0.6, 0.8] };
  }
  if (kind === 'boxing') {
    const r = Math.max(0, s);
    const l = Math.max(0, -s);
    return {
      foot: [0.13, 0.08, 0.2],
      footL: [-0.13, 0.08, -0.2],
      twist: -16 * s,
      hand: lerpV([0.13, 1.45, 0.16], [0.08, 1.47, 0.68], r),
      handL: lerpV([-0.13, 1.45, 0.16], [-0.08, 1.47, 0.68], l),
      elbow: [0.6, -1, 0],
    };
  }
  return {};
}

function framesAt(spec, t) {
  if (spec.gait) return resolve(gaitFrame(spec.gait, t, spec), {});
  const frames = spec.frames.map((f) => resolve(f, spec.lean != null ? { lean: spec.lean } : {}));
  if (frames.length === 1) return frames[0];
  if (spec.loop === 'wave') return blend(frames[0], frames[1], (1 - Math.cos(t * Math.PI * 2)) / 2);
  if (spec.loop === 'cycle') {
    const n = frames.length;
    const x = t * n;
    const i = Math.floor(x) % n;
    return blend(frames[i], frames[(i + 1) % n], ease(x - Math.floor(x)));
  }
  // Ping-pong with holds at each end.
  if (t < 0.12) return frames[0];
  if (t < 0.48) return blend(frames[0], frames[1], ease((t - 0.12) / 0.36));
  if (t < 0.6) return frames[1];
  return blend(frames[1], frames[0], ease((t - 0.6) / 0.4));
}

function skeleton(p) {
  const tor = torso(p);
  const armR = ik(tor.shR, p.handR, LEN.upper, LEN.fore, p.elR);
  const armL = ik(tor.shL, p.handL, LEN.upper, LEN.fore, p.elL);
  const hipR = add(p.pelvis, [LEN.hipW, -0.02, 0]);
  const hipL = add(p.pelvis, [-LEN.hipW, -0.02, 0]);
  const legR = ik(hipR, p.footR, LEN.thigh, LEN.shin, p.knR);
  const legL = ik(hipL, p.footL, LEN.thigh, LEN.shin, p.knL);
  const o = p.orient;
  const W = (v) => orientP(v, o);
  const midTorso = add(p.pelvis, mul(tor.dir, LEN.spine * 0.48));
  return {
    pelvis: W(p.pelvis),
    midTorso: W(midTorso),
    neck: W(tor.neck),
    head: W(tor.head),
    shR: W(tor.shR),
    shL: W(tor.shL),
    elR: W(armR.mid),
    elL: W(armL.mid),
    wrR: W(armR.end),
    wrL: W(armL.end),
    hipR: W(hipR),
    hipL: W(hipL),
    knR: W(legR.mid),
    knL: W(legL.mid),
    anR: W(legR.end),
    anL: W(legL.end),
    toeR: W(add(legR.end, mul(norm(p.toeR), LEN.foot))),
    toeL: W(add(legL.end, mul(norm(p.toeL), LEN.foot))),
    xAxis: orientD([1, 0, 0], o),
    orient: o,
  };
}

// ---------- props ----------
function boxCorners(min, max) {
  const out = [];
  for (const x of [min[0], max[0]]) for (const y of [min[1], max[1]]) for (const z of [min[2], max[2]]) out.push([x, y, z]);
  return out;
}

function disc(center, axis, r, n = 14) {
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

function hull(points) {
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

function buildProps(spec, ex, j, t) {
  const out = [];
  const line = (a, b, w, color) => out.push({ kind: 'seg', a, b, w, color });
  const poly = (pts, fill, stroke) => out.push({ kind: 'poly', pts, fill, stroke });
  const hp = handProp(ex);
  const handsMid = mid(j.wrR, j.wrL);

  for (const p of spec.props || []) {
    if (p.type === 'box') {
      const corners = boxCorners(p.min, p.max).map((c) => (p.space === 'body' ? orientP(c, j.orient) : c));
      poly(corners, p.pad ? PAD : 'rgba(255,255,255,0.035)', PAD_STROKE);
    } else if (p.type === 'line') line(p.a, p.b, p.w || 0.03, STEEL);
    else if (p.type === 'cable') {
      const anchors = p.to === 'both' ? [[p.anchor, j.wrR], [[-p.anchor[0], p.anchor[1], p.anchor[2]], j.wrL]] : [[p.anchor, p.to === 'mid' ? handsMid : p.to === 'footR' ? j.anR : j.wrR]];
      for (const [a, b] of anchors) {
        line(a, b, 0.008, ex.prop === 'band' ? 'rgba(255,69,58,0.75)' : CABLE);
        out.push({ kind: 'dot', c: a, r: 0.035, color: 'rgba(255,255,255,0.5)' });
      }
    } else if (p.type === 'wheel') {
      poly(disc(add(handsMid, [0, -0.02, 0]), [1, 0, 0], 0.09), PLATE, 'rgba(255,255,255,0.35)');
      line(add(handsMid, [-0.14, 0, 0]), add(handsMid, [0.14, 0, 0]), 0.025, STEEL);
    } else if (p.type === 'footplate') {
      const c = mid(j.toeR, j.toeL);
      const n = norm(sub(mid(j.anR, j.anL), mid(j.hipR, j.hipL)));
      const u = norm(cross(n, [1, 0, 0]));
      poly([add(add(c, [0.3, 0, 0]), mul(u, 0.26)), add(add(c, [-0.3, 0, 0]), mul(u, 0.26)), add(add(c, [-0.3, 0, 0]), mul(u, -0.26)), add(add(c, [0.3, 0, 0]), mul(u, -0.26))].map((q) => add(q, mul(n, 0.03))), PAD, PAD_STROKE);
    }
  }

  if (spec.gait === 'bike') {
    const cr = orientP([0, 0.36, 0.3], j.orient);
    line([0, 0.92, -0.14], cr, 0.03, STEEL);
    line([0, 0.92, -0.1], [0, 1.12, 0.5], 0.03, STEEL);
    line([-0.26, 1.12, 0.56], [0.26, 1.12, 0.56], 0.03, STEEL);
    line(cr, [0, 0.05, 0.2], 0.04, STEEL);
    poly(disc(cr, [1, 0, 0], 0.17), 'rgba(255,255,255,0.03)', 'rgba(255,255,255,0.3)');
    poly(boxCorners([-0.1, 0.9, -0.3], [0.1, 0.95, 0.0]), PAD, PAD_STROKE);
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
  if (hp === 'bar' || hp === 'ezbar') {
    const half = hp === 'ezbar' ? 0.62 : 1.05;
    const plateAt = hp === 'ezbar' ? 0.45 : 0.82;
    const r = hp === 'ezbar' ? 0.13 : ['hinge', 'rdl', 'row', 'squat', 'bench', 'incline', 'hipthrust', 'shrug'].includes(ex.pattern) ? 0.225 : 0.18;
    let axis = sub(j.wrL, j.wrR);
    axis = len(axis) < 0.08 ? ax : norm(axis);
    const c = handsMid;
    line(add(c, mul(axis, -half)), add(c, mul(axis, half)), 0.028, STEEL);
    if (!['pulldown', 'seatedrow', 'pushdown', 'straightarm', 'facepull'].includes(ex.pattern) && ex.load === 'bar') {
      for (const s of [-1, 1]) {
        poly(disc(add(c, mul(axis, s * plateAt)), axis, r), PLATE, 'rgba(255,255,255,0.28)');
        poly(disc(add(c, mul(axis, s * (plateAt + 0.05))), axis, r * 0.92), PLATE, 'rgba(255,255,255,0.18)');
      }
    }
  } else if (hp === 'db') {
    for (const w of [j.wrR, j.wrL]) {
      line(add(w, mul(ax, -0.12)), add(w, mul(ax, 0.12)), 0.03, STEEL);
      for (const s of [-1, 1]) poly(disc(add(w, mul(ax, s * 0.12)), ax, 0.075, 10), PLATE, 'rgba(255,255,255,0.3)');
    }
  } else if (hp === 'kb') {
    for (const w of [j.wrR, j.wrL]) out.push({ kind: 'dot', c: add(w, [0, -0.12, 0]), r: 0.09, color: PLATE, stroke: 'rgba(255,255,255,0.3)' });
  } else if (hp === 'kbmid') {
    out.push({ kind: 'dot', c: add(handsMid, [0, -0.13, 0]), r: 0.1, color: PLATE, stroke: 'rgba(255,255,255,0.3)' });
  } else if (hp === 'goblet' || hp === 'dbmid') {
    const up = norm(sub(j.neck, j.pelvis));
    const c = add(handsMid, mul(up, hp === 'goblet' ? -0.04 : -0.1));
    line(add(c, mul(up, -0.13)), add(c, mul(up, 0.13)), 0.035, STEEL);
    for (const s of [-1, 1]) poly(disc(add(c, mul(up, s * 0.13)), up, 0.085, 10), PLATE, 'rgba(255,255,255,0.3)');
  } else if (hp === 'trap') {
    const c = handsMid;
    const pts = [];
    for (let i = 0; i < 6; i++) pts.push(add(c, [Math.cos((i / 6) * Math.PI * 2 + Math.PI / 6) * 0.42, 0, Math.sin((i / 6) * Math.PI * 2 + Math.PI / 6) * 0.36]));
    for (let i = 0; i < 6; i++) line(pts[i], pts[(i + 1) % 6], 0.026, STEEL);
    for (const s of [-1, 1]) {
      line(add(c, [s * 0.42, 0, 0]), add(c, [s * 0.95, 0, 0]), 0.028, STEEL);
      poly(disc(add(c, [s * 0.78, 0, 0]), [1, 0, 0], 0.225), PLATE, 'rgba(255,255,255,0.28)');
    }
  } else if (hp === 'cable' || hp === 'band' || hp === 'machine') {
    for (const w of [j.wrR, j.wrL]) line(add(w, mul(ax, -0.06)), add(w, mul(ax, 0.06)), 0.025, hp === 'band' ? 'rgba(255,69,58,0.85)' : STEEL);
  }
  return out;
}

// ---------- rendering ----------
const PRIMARY = [255, 159, 10];
const SECONDARY = [10, 132, 255];
const BASE = [228, 230, 240];

const SEG_MUSCLES = {
  upperTorso: ['chest', 'back'],
  lowerTorso: ['core'],
  upperArm: ['biceps', 'triceps'],
  thigh: ['quads', 'hamstrings'],
  shin: ['calves'],
  shoulder: ['shoulders'],
  hip: ['glutes'],
};

function tone(part, ex) {
  const ms = SEG_MUSCLES[part] || [];
  if (ms.some((m) => ex.primary.includes(m))) return PRIMARY;
  if (ms.some((m) => ex.secondary.includes(m))) return SECONDARY;
  return null;
}

function figurePrims(j, ex) {
  const out = [];
  const seg = (a, b, w, part) => out.push({ kind: 'seg', a, b, w, part, body: true, tone: tone(part, ex) });
  const ball = (c, r, part) => out.push({ kind: 'dot', c, r, part, body: true, tone: tone(part, ex) });
  seg(j.pelvis, j.midTorso, 0.25, 'lowerTorso');
  seg(j.midTorso, j.neck, 0.31, 'upperTorso');
  seg(j.neck, j.head, 0.09, 'neck');
  ball(j.head, 0.115, 'head');
  for (const s of ['R', 'L']) {
    ball(j[`sh${s}`], 0.078, 'shoulder');
    seg(j[`sh${s}`], j[`el${s}`], 0.088, 'upperArm');
    seg(j[`el${s}`], j[`wr${s}`], 0.07, 'forearm');
    ball(j[`wr${s}`], 0.045, 'hand');
    ball(j[`hip${s}`], 0.095, 'hip');
    seg(j[`hip${s}`], j[`kn${s}`], 0.135, 'thigh');
    seg(j[`kn${s}`], j[`an${s}`], 0.095, 'shin');
    seg(j[`an${s}`], j[`toe${s}`], 0.06, 'foot');
  }
  return out;
}

function sampleBounds(spec, ex) {
  const pts = [];
  for (const t of [0, 0.2, 0.4, 0.55, 0.7, 0.85]) {
    const j = skeleton(framesAt(spec, t));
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
  return { c: [c[0], (Math.max(...ys) + Math.min(0, Math.min(...ys))) / 2, c[2]], rH, h };
}

const VIEWS = [
  { label: '3/4', yaw: -35 },
  { label: 'Front', yaw: 0 },
  { label: 'Side', yaw: -90 },
  { label: 'Back', yaw: 180 },
];

export function Mannequin({ ex, height = 300 }) {
  const spec = useMemo(() => poseFor(ex), [ex]);
  const bounds = useMemo(() => sampleBounds(spec, ex), [spec, ex]);
  const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const [playing, setPlaying] = useState(!reduced);
  const [yaw, setYaw] = useState(-35);
  const [t, setT] = useState(0.5);
  const drag = useRef(null);
  const period = spec.gait === 'run' ? 0.75 : spec.gait === 'walk' || spec.gait === 'rope' ? 1.1 : spec.gait ? 1.3 : spec.loop === 'cycle' ? 2.2 * (spec.frames?.length || 3) / 2 : spec.loop === 'wave' ? 1.8 : 2.8;

  useEffect(() => {
    if (!playing) return undefined;
    let raf;
    const start = performance.now() - t * period * 1000;
    const tick = (now) => {
      setT((((now - start) / 1000) % period) / period);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, period]); // eslint-disable-line react-hooks/exhaustive-deps

  const W = 320;
  const H = height;
  const camPitch = 12;
  const S = Math.min((W * 0.86) / (2 * bounds.rH), (H * 0.84) / (bounds.h + bounds.rH * Math.sin(R(camPitch)) * 1.2));
  const project = (p) => {
    const q = rotX(rotY(sub(p, bounds.c), yaw), camPitch);
    return { x: W / 2 + q[0] * S, y: H / 2 + 6 - q[1] * S, z: q[2] };
  };

  const j = skeleton(framesAt(spec, t));
  const prims = [...buildProps(spec, ex, j, t), ...figurePrims(j, ex)];

  // Floor
  const floorR = Math.max(0.9, bounds.rH * 0.95);
  const floorPts = [];
  for (let i = 0; i < 40; i++) {
    const th = (i / 40) * Math.PI * 2;
    floorPts.push(project([bounds.c[0] + Math.cos(th) * floorR, 0, bounds.c[2] + Math.sin(th) * floorR]));
  }
  const shadow = project([j.pelvis[0], 0, j.pelvis[2]]);

  const drawn = prims
    .map((p) => {
      if (p.kind === 'seg') {
        const a = project(p.a);
        const b = project(p.b);
        return { ...p, a2: a, b2: b, z: (a.z + b.z) / 2 };
      }
      if (p.kind === 'dot') {
        const c = project(p.c);
        return { ...p, c2: c, z: c.z };
      }
      const pts = p.pts.map(project);
      return { ...p, pts2: hull(pts.map((q) => [q.x, q.y])), z: pts.reduce((a, q) => a + q.z, 0) / pts.length - 0.3 };
    })
    .sort((a, b) => a.z - b.z);

  const zs = drawn.filter((d) => d.body).map((d) => d.z);
  const zMin = Math.min(...zs);
  const zMax = Math.max(...zs);
  const shade = (z, rgb) => {
    const k = zMax - zMin > 1e-3 ? (z - zMin) / (zMax - zMin) : 1;
    const a = 0.5 + 0.48 * k;
    const c = rgb || BASE;
    const m = rgb ? 1 : 0.78 + 0.22 * k;
    return `rgba(${Math.round(c[0] * m)},${Math.round(c[1] * m)},${Math.round(c[2] * m)},${a.toFixed(3)})`;
  };

  const onDown = (e) => {
    drag.current = { x: e.clientX, yaw };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const onMove = (e) => {
    if (!drag.current) return;
    setYaw(drag.current.yaw - (e.clientX - drag.current.x) * 0.7);
  };
  const onUp = () => (drag.current = null);

  return (
    <div className="select-none">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full touch-none cursor-grab active:cursor-grabbing"
        role="img"
        aria-label={`Animated figure showing ${ex.name}. Drag to rotate.`}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        <defs>
          <radialGradient id="mq-floor" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="rgba(255,255,255,0.09)" />
            <stop offset="100%" stopColor="rgba(255,255,255,0)" />
          </radialGradient>
          <filter id="mq-glow" filterUnits="userSpaceOnUse" x="0" y="0" width={W} height={H}>
            <feGaussianBlur stdDeviation="3.5" result="b" />
            <feMerge>
              <feMergeNode in="b" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        <polygon points={floorPts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')} fill="url(#mq-floor)" stroke="rgba(255,255,255,0.08)" />
        <ellipse cx={shadow.x} cy={shadow.y} rx={S * 0.32} ry={S * 0.07} fill="rgba(0,0,0,0.45)" />
        {drawn.map((d, i) => {
          if (d.kind === 'poly') return <polygon key={i} points={d.pts2.map((q) => `${q[0].toFixed(1)},${q[1].toFixed(1)}`).join(' ')} fill={d.fill} stroke={d.stroke} strokeWidth="1" strokeLinejoin="round" />;
          if (d.kind === 'seg') {
            const color = d.body ? shade(d.z, d.tone) : d.color;
            return <line key={i} x1={d.a2.x} y1={d.a2.y} x2={d.b2.x} y2={d.b2.y} stroke={color} strokeWidth={Math.max(1, d.w * S)} strokeLinecap="round" filter={d.tone === PRIMARY ? 'url(#mq-glow)' : undefined} />;
          }
          const color = d.body ? shade(d.z, d.tone) : d.color;
          return <circle key={i} cx={d.c2.x} cy={d.c2.y} r={Math.max(1, d.r * S)} fill={color} stroke={d.stroke} filter={d.tone === PRIMARY ? 'url(#mq-glow)' : undefined} />;
        })}
      </svg>
      <div className="mt-2 flex items-center gap-2">
        <div className="flex flex-1 gap-1 rounded-full bg-pill p-1">
          {VIEWS.map((v) => (
            <button key={v.label} type="button" onClick={() => setYaw(v.yaw)} className={cx('min-h-[40px] flex-1 rounded-full text-cap font-semibold', Math.abs(((yaw - v.yaw) % 360 + 360) % 360) < 1 ? 'bg-white/[0.16] text-white' : 'text-label2')}>
              {v.label}
            </button>
          ))}
        </div>
        <button type="button" aria-label={playing ? 'Pause animation' : 'Play animation'} onClick={() => setPlaying((p) => !p)} className="grid h-11 w-11 place-items-center rounded-full bg-pill active:scale-[0.94]">
          {playing ? <Pause size={18} aria-hidden /> : <Play size={18} aria-hidden />}
        </button>
      </div>
      <div className="mt-2 flex items-center justify-center gap-4 text-cap text-label2">
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-ember" aria-hidden /> Main muscles
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2 w-2 rounded-full bg-signal" aria-hidden /> Helpers
        </span>
        <span className="flex items-center gap-1">
          <RotateCcw size={12} aria-hidden /> Drag to spin
        </span>
      </div>
    </div>
  );
}
