// The 3D body: a real human mesh with 19 marked muscle regions, posed by the
// exercise figure's skeleton (lib/figure.js) and lit with WebGL. No libraries.
// One hidden WebGL canvas is shared by every figure on screen, because iPhones
// only allow a few at a time; each figure copies its picture into a 2D canvas.
//
// Mesh: assets/body.bin (gzip), made by scripts/body/bake.py. Credits are in
// Settings > About and scripts/body/README.md.
import bodyUrl from '../assets/body.bin?url';
import { add, sub, mul, dot, cross, len, norm, lerpV, mid, rotX, rotY, rotAxis, orientP, orientD, torso, ik, girdle, buildProps } from './figure.js';

export const REGIONS = ['chest', 'frontDelts', 'sideDelts', 'rearDelts', 'traps', 'lats', 'upperBack', 'lowerBack', 'biceps', 'triceps', 'forearms', 'abs', 'obliques', 'glutes', 'abductors', 'adductors', 'quads', 'hamstrings', 'calves'];

// ---------- the bones ----------
// Joints as numbered in the mesh file. Its left side is the app's +x side.
const MESH = { pelvis: 0, lower: 1, upper: 2, neck: 3, head: 4 };
const SIDE = { R: { clav: 15, thigh: 16, shin: 17, foot: 18, uarm: 19, farm: 20, hand: 21, fprox: 22, fdist: 23, thumb: 24 }, L: { clav: 5, thigh: 6, shin: 7, foot: 8, uarm: 9, farm: 10, hand: 11, fprox: 12, fdist: 13, thumb: 14 } };
// Extra bones that keep joints full when they bend: *Half sit halfway between
// two bones; uTop swings with the arm without twisting; fEnd turns with the hand;
// uMid and fMid sit between, so a twist is spread along the whole limb.
const NB = 45;
const X = { R: { shHalf: 25, uTop: 26, elHalf: 27, fEnd: 28, hipHalf: 29, knHalf: 30, anHalf: 31, wrHalf: 32, uMid: 41, fMid: 42 }, L: { shHalf: 33, uTop: 34, elHalf: 35, fEnd: 36, hipHalf: 37, knHalf: 38, anHalf: 39, wrHalf: 40, uMid: 43, fMid: 44 } };

const frame = (y, z) => {
  const b = norm(y);
  let c = sub(z, mul(b, dot(z, b)));
  if (len(c) < 1e-4) c = Math.abs(b[1]) < 0.9 ? cross(b, [1, 0, 0]) : [0, 0, 1];
  c = norm(sub(c, mul(b, dot(c, b))));
  return [cross(b, c), b, c];
};
// A bone along y that bends around `hinge`.
const hinged = (y, hinge) => {
  const b = norm(y);
  const a = norm(sub(hinge, mul(b, dot(hinge, b))));
  return [a, b, cross(a, b)];
};
// Signed angle from a to b around axis k, in degrees.
const angleAbout = (a, b, k) => (Math.atan2(dot(cross(a, b), k), dot(a, b)) * 180) / Math.PI;
// 3x3 matrices are three column vectors.
const mv = (m, v) => add(add(mul(m[0], v[0]), mul(m[1], v[1])), mul(m[2], v[2]));
const tr = (m) => [0, 1, 2].map((i) => [m[0][i], m[1][i], m[2][i]]);
const mm = (a, b) => b.map((c) => mv(a, c));
// Smallest turn that takes direction a to direction b, applied to a frame.
const swing = (f, a, b) => {
  const k = cross(a, b);
  const s = len(k);
  if (s < 1e-6) return f;
  const ang = (Math.atan2(s, dot(a, b)) * 180) / Math.PI;
  return f.map((v) => rotAxis(v, mul(k, 1 / s), ang));
};
const toQ = (m) => {
  const [[a, b, c], [d, e, f], [g, h, i]] = m;
  const t = a + e + i;
  let q;
  if (t > 0) {
    const s = Math.sqrt(t + 1) * 2;
    q = [(f - h) / s, (g - c) / s, (b - d) / s, s / 4];
  } else if (a > e && a > i) {
    const s = Math.sqrt(1 + a - e - i) * 2;
    q = [s / 4, (d + b) / s, (g + c) / s, (f - h) / s];
  } else if (e > i) {
    const s = Math.sqrt(1 + e - a - i) * 2;
    q = [(d + b) / s, s / 4, (h + f) / s, (g - c) / s];
  } else {
    const s = Math.sqrt(1 + i - a - e) * 2;
    q = [(g + c) / s, (h + f) / s, s / 4, (b - d) / s];
  }
  return q;
};
const fromQ = ([x, y, z, w]) => [
  [1 - 2 * (y * y + z * z), 2 * (x * y + w * z), 2 * (x * z - w * y)],
  [2 * (x * y - w * z), 1 - 2 * (x * x + z * z), 2 * (y * z + w * x)],
  [2 * (x * z + w * y), 2 * (y * z - w * x), 1 - 2 * (x * x + y * y)],
];
const halfway = (a, b, k = 0.5) => {
  const p = toQ(a);
  let q = toQ(b);
  if (p[0] * q[0] + p[1] * q[1] + p[2] * q[2] + p[3] * q[3] < 0) q = q.map((v) => -v);
  const r = p.map((v, i) => v * (1 - k) + q[i] * k);
  const l = Math.hypot(...r) || 1;
  return fromQ(r.map((v) => v / l));
};

let B = null; // the loaded body
let loading = null;

function bindPose(rest) {
  const J = rest;
  const up = [0, 1, 0];
  const f = {};
  const torsoF = frame(up, [0, 0, 1]);
  for (const k of Object.values(MESH)) f[k] = torsoF;
  const info = {};
  for (const s of ['R', 'L']) {
    const S = SIDE[s];
    const sgn = s === 'R' ? 1 : -1;
    const sh = J[S.uarm];
    const el = J[S.farm];
    const wr = J[S.hand];
    const bendOf = (a, m, b) => {
      const d = norm(sub(b, a));
      const v = sub(m, a);
      return norm(sub(v, mul(d, dot(v, d))));
    };
    const armPole = bendOf(sh, el, wr);
    f[S.clav] = torsoF;
    f[S.uarm] = frame(sub(el, sh), armPole);
    f[S.farm] = frame(sub(wr, el), armPole);
    const hd = norm(sub(J[S.fprox], wr));
    const thumb = sub(J[S.thumb], wr);
    f[S.hand] = frame(hd, thumb); // z = thumb side, x or -x = palm
    f[S.fprox] = f[S.fdist] = f[S.thumb] = f[S.hand];
    const hip = J[S.thigh];
    const kn = J[S.shin];
    const an = J[S.foot];
    const legPole = bendOf(hip, kn, an);
    f[S.thigh] = frame(sub(kn, hip), legPole);
    f[S.shin] = frame(sub(an, kn), legPole);
    f[S.foot] = frame([0, -0.25, 1], up);
    info[s] = { sgn, uL: len(sub(el, sh)), fL: len(sub(wr, el)), tL: len(sub(kn, hip)), sL: len(sub(an, kn)), grip: 0.083 };
  }
  return { J, f, info };
}

// Skin weights: bring in the extra bones.
function reskin(n, pos, jin, win, rest) {
  const J = new Uint8Array(n * 4);
  const W = new Uint8Array(n * 4);
  const acc = new Float32Array(NB);
  const mini = (a, b, half) => {
    // Vertices shared by two neighbours lean on the bone halfway between them.
    const s = acc[a] + acc[b];
    if (s < 0.02 || !acc[a] || !acc[b]) return;
    const t = acc[b] / s;
    const h = t < 0.5 ? 2 * t : 2 - 2 * t;
    acc[half] += s * h;
    if (t < 0.5) {
      acc[a] = s * (1 - h);
      acc[b] = 0;
    } else {
      acc[b] = s * (1 - h);
      acc[a] = 0;
    }
  };
  for (let v = 0; v < n; v++) {
    acc.fill(0);
    for (let k = 0; k < 3; k++) acc[jin[k][v]] += win[k][v] / 255;
    const s = pos[v * 3] >= 0 ? 'R' : 'L';
    const S = SIDE[s];
    const E = X[s];
    const along = (a, b) => {
      const A = rest[a];
      const d = sub(rest[b], A);
      return ((pos[v * 3] - A[0]) * d[0] + (pos[v * 3 + 1] - A[1]) * d[1] + (pos[v * 3 + 2] - A[2]) * d[2]) / dot(d, d);
    };
    acc[MESH.upper] += acc[S.clav] * 0.35;
    acc[S.clav] *= 0.65;
    mini(MESH.pelvis, S.thigh, E.hipHalf);
    mini(S.uarm, S.farm, E.elHalf);
    mini(S.thigh, S.shin, E.knHalf);
    mini(S.shin, S.foot, E.anHalf);
    mini(S.farm, S.hand, E.wrHalf);
    const ua = acc[S.uarm];
    if (ua > 0) {
      const m = Math.max(0, Math.min(1, (along(S.uarm, S.farm) - 0.1) / 0.75));
      acc[S.uarm] = ua * Math.max(0, 2 * m - 1);
      acc[E.uMid] += ua * (1 - Math.abs(2 * m - 1));
      acc[E.uTop] += ua * Math.max(0, 1 - 2 * m);
      // Shoulder: whatever is shared with the torso leans on the half bone.
      const tors = acc[S.clav] + acc[MESH.upper];
      if (tors > 0.02 && acc[E.uTop] > 0) {
        const tt = acc[E.uTop] / (tors + acc[E.uTop]);
        const h = Math.min(1, 1.6 * Math.min(tt, 1 - tt));
        const take = h * (tors + acc[E.uTop]);
        acc[E.shHalf] += take;
        const keep = 1 - h;
        acc[S.clav] *= keep;
        acc[MESH.upper] *= keep;
        acc[E.uTop] *= keep;
      }
    }
    const fa = acc[S.farm];
    if (fa > 0) {
      const m = Math.max(0, Math.min(1, (along(S.farm, S.hand) - 0.15) / 0.8));
      acc[S.farm] = fa * Math.max(0, 1 - 2 * m);
      acc[E.fMid] += fa * (1 - Math.abs(2 * m - 1));
      acc[E.fEnd] += fa * Math.max(0, 2 * m - 1);
    }
    let left = 255;
    let sum = 0;
    const best = [];
    for (let k = 0; k < 4; k++) {
      let bi = 0;
      for (let q = 1; q < NB; q++) if (acc[q] > acc[bi]) bi = q;
      best.push([bi, acc[bi]]);
      sum += acc[bi];
      acc[bi] = 0;
    }
    best.forEach(([bi, w], k) => {
      const q = k === 3 ? 0 : Math.round((w / sum) * 255);
      J[v * 4 + k] = bi;
      W[v * 4 + k] = Math.min(left, q);
      left -= W[v * 4 + k];
    });
    W[v * 4] += left;
  }
  return { J, W };
}

function parse(buf) {
  const dv = new DataView(buf);
  const hl = dv.getUint32(0, true);
  const h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl)));
  let at = 4 + hl;
  const u8 = new Uint8Array(buf);
  const bytes = (n) => u8.subarray(at, (at += n));
  const delta = (n) => {
    const lo = bytes(n);
    const hi = bytes(n);
    const out = new Uint16Array(n);
    let p = 0;
    for (let i = 0; i < n; i++) {
      const z = lo[i] | (hi[i] << 8);
      p = (p + ((z >>> 1) ^ -(z & 1))) & 0xffff;
      out[i] = p;
    }
    return out;
  };
  const n = h.n;
  const pos = new Float32Array(n * 3);
  for (let k = 0; k < 3; k++) {
    const q = delta(n);
    const s = (h.hi[k] - h.lo[k]) / 65535;
    for (let i = 0; i < n; i++) pos[i * 3 + k] = h.lo[k] + q[i] * s;
  }
  const nor = new Int8Array(n * 4);
  for (let k = 0; k < 3; k++) {
    const q = bytes(n);
    for (let i = 0; i < n; i++) nor[i * 4 + k] = (q[i] << 24) >> 24;
  }
  const ao = bytes(n);
  const reg = [bytes(n), bytes(n), bytes(n)];
  const regW = [bytes(n), bytes(n), bytes(n)];
  const jin = [bytes(n), bytes(n), bytes(n)];
  const win = [bytes(n), bytes(n), bytes(n)];
  const idx = delta(h.i);
  const bind = bindPose(h.rest);
  const { J, W } = reskin(n, pos, jin, win, h.rest);
  return { n, pos, nor, ao, reg, regW, idx, J, W, bind };
}

export function supported() {
  return typeof DecompressionStream !== 'undefined' && typeof WebGL2RenderingContext !== 'undefined';
}

// Fetch once; the service worker keeps it for offline use.
export function loadBody() {
  if (dead) return Promise.reject(new Error('3D not supported'));
  if (B) return Promise.resolve(B);
  if (!supported()) return Promise.reject(new Error('3D not supported'));
  loading ||= fetch(bodyUrl)
    .then((r) => {
      if (!r.ok) throw new Error('body mesh missing');
      return r.arrayBuffer();
    })
    .then(async (z) => {
      // Some hosts unzip on the way; only unzip if it is still zipped.
      const u = new Uint8Array(z, 0, 2);
      if (u[0] !== 0x1f || u[1] !== 0x8b) return z;
      return new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    })
    .then((raw) => {
      B = parse(raw);
      return B;
    })
    .catch((e) => {
      loading = null; // try again next time (it may just have been offline)
      throw e;
    });
  return loading;
}
export const body = () => B; // for scripts/body/check.mjs
export const bodyReady = () => !!B && !dead;

// ---------- posing ----------
const GRIPPING = new Set(['bar', 'ezbar', 'db', 'kb', 'kbmid', 'goblet', 'dbmid', 'trap', 'cable', 'band', 'machine']);
const UNDERHAND = /curl|chin|underhand|supinated|reverse-grip/;
const NEUTRAL = /dip|hammer|neutral|rope|farmer|carry/;

// Every bone's place for one frame `p` (from framesAt), plus the points props hang on.
export function solve(p, ex, holding, spec = {}) {
  const { J, f: rf, info } = B.bind;
  const o = p.orient;
  const curl = p.curl || 0;
  const tor = torso(p);
  const pose = {}; // bone -> [frame, origin]
  const base = frame(tor.dir, tor.fwd);
  const right = tor.right;
  const turn = (fr, axis, deg) => fr.map((v) => rotAxis(v, axis, deg));
  const tw = p.twist || 0;
  // The torso frame already holds the whole twist; the hips take back most of it.
  const untwist = turn(base, tor.dir, -tw * 0.65);
  // Past about 70 degrees of hip bend the pelvis tucks under, which is what
  // makes room for the thighs in a deep squat.
  const bend = ['R', 'L'].map((s) => {
    const hip = add(p.pelvis, mul(untwist[0], s === 'R' ? 0.108 : -0.108));
    const knee = ik(hip, p[`foot${s}`], info[s].tL, info[s].sL, p[`kn${s}`]).mid;
    return angleAbout(mul(tor.dir, -1), sub(knee, hip), mul(right, -1));
  });
  const tuck = Math.max(0, Math.min(24, ((bend[0] + bend[1]) / 2 - 70) * 0.5));
  const fp = turn(untwist, right, -curl * 26 - tuck);
  const fl = turn(turn(base, tor.dir, -tw * 0.3), right, curl * 6 - tuck * 0.5);
  const fu = turn(base, right, curl * 34);
  const off = (a, b) => sub(J[b], J[a]);
  const at = (fr, v) => mv(fr, v); // torso rest frames are the identity
  const o0 = p.pelvis;
  const o1 = add(o0, at(fp, off(0, 1)));
  const o2 = add(o1, at(fl, off(1, 2)));
  const o3 = add(o2, at(fu, off(2, 3)));
  pose[0] = [fp, o0];
  pose[1] = [fl, o1];
  pose[2] = [fu, o2];
  const headTurn = Math.max(-40, Math.min(40, (p.head || 0) - (p.lean || 0) * 0.3)) - curl * 6;
  const fn = turn(fu, right, headTurn * 0.5);
  const fh = turn(fu, right, headTurn);
  pose[3] = [fn, o3];
  pose[4] = [fh, add(o3, at(fn, off(3, 4)))];
  const tU = { dir: fu[1], fwd: fu[2], right: fu[0] };
  const out = {};
  const grips = {};
  const shared = !spec.oneHand && ['cable', 'band', 'machine'].includes(holding) && (spec.props || []).some((q) => q.type === 'cable' && q.to === 'mid');
  const joints = []; // [name, degrees, least, most] for scripts/body/check.mjs
  for (const s of ['R', 'L']) {
    const S = SIDE[s];
    const I = info[s];
    const hand = p[`hand${s}`];
    const clavO = add(o2, at(fu, off(2, S.clav)));
    const sh0 = add(add(o2, at(fu, off(2, S.uarm))), mul(fu[1], p.shrug || 0));
    const sh = girdle(sh0, hand, tU);
    pose[S.clav] = [swing(fu, norm(sub(sh0, clavO)), norm(sub(sh, clavO))), clavO];
    const planted = p[`plant${s}`] || 0;
    const hold = planted || (spec.oneHand && s === 'L') ? null : holding;
    const reach = hold ? I.grip : 0.02 * (1 - planted);
    const arm = ik(sh, hand, I.uL, I.fL + reach, p[`el${s}`]);
    const ud = norm(sub(arm.mid, sh));
    const fd = norm(sub(arm.end, arm.mid));
    const wr = add(arm.mid, mul(fd, I.fL));
    const top = swing(rf[S.uarm].map((v) => at(fu, v)), at(fu, rf[S.uarm][1]), ud);
    const uF = hinged(ud, arm.hinge);
    const fF = hinged(fd, arm.hinge);
    pose[X[s].uTop] = [top, sh];
    pose[S.uarm] = [uF, sh];
    pose[S.farm] = [fF, arm.mid];
    // Which way the thumb points, as a turn of the forearm: 0 = palms facing each
    // other, 90 = palm down (thumb in), -90 = palm up. Nobody can turn it further.
    const neutral = mul(fF[2], -1);
    const inward = mul(cross(neutral, fd), I.sgn);
    let roll = 25 + (p.grip || 0) * 0.7;
    let thumb = null;
    if (hold) {
      const name = `${ex.id} ${ex.pattern}`;
      const under = UNDERHAND.test(name) && !/hammer|reverse-curl/.test(name);
      if (NEUTRAL.test(name) || hold === 'trap') roll = 0;
      else {
        const bar = hold === 'bar' || hold === 'ezbar' || shared;
        // Along the bar, or up a dumbbell held on end; a free handle turns as the pose says.
        const across = hold === 'goblet' || hold === 'dbmid' ? mul(tor.dir, dot(tor.dir, neutral) < 0 ? -1 : 1) : mul(fu[0], under ? I.sgn : -I.sgn);
        const flat = sub(across, mul(fd, dot(across, fd)));
        const want = bar || hold === 'goblet' || hold === 'dbmid' ? Math.atan2(dot(flat, inward), dot(flat, neutral)) * (180 / Math.PI) : (p.grip || 0);
        if (bar) thumb = flat;
        else roll = Math.max(-85, Math.min(85, want));
        joints.push([`grip${s}`, want, -100, 100]);
      }
    }
    thumb ||= add(mul(neutral, Math.cos((roll * Math.PI) / 180)), mul(inward, Math.sin((roll * Math.PI) / 180)));
    let fhd = frame(fd, thumb);
    if (planted) {
      // Flat on the floor, fingers toward the head.
      const flat = frame(norm(add(mul(orientLocal([0, 1, 0], o), -0.12), spec.fingers ? orientLocal(spec.fingers, o) : headward(tor, o))), mul(right, -I.sgn));
      fhd = halfway(fhd, flat, planted);
      thumb = fhd[2];
    }
    pose[S.hand] = [fhd, wr];
    // The far end of the forearm follows the hand (as a twist about its own length).
    const twisted = swing(fhd, fhd[1], fd);
    const restTwist = mm(tr(rf[S.farm]), frame(rf[S.farm][1], rf[S.hand][2]));
    pose[X[s].fEnd] = [mm(twisted, tr(restTwist)), arm.mid];
    joints.push([`upper arm twist${s}`, angleAbout(top[0], uF[0], ud) * I.sgn, -100, 100], [`forearm twist${s}`, Math.atan2(dot(twisted[2], inward), dot(twisted[2], neutral)) * (180 / Math.PI), -100, 100], [`elbow${s}`, (Math.acos(Math.max(-1, Math.min(1, dot(ud, fd)))) * 180) / Math.PI, 0, 150], [`wrist${s}`, (Math.acos(Math.max(-1, Math.min(1, dot(fd, fhd[1])))) * 180) / Math.PI, 0, 95], [`hand gap${s}`, arm.miss * 100, 0, 2]);
    // Fingers: closed around a handle, loose otherwise.
    const palm = mul(cross(fhd[1], fhd[2]), I.sgn);
    const bend = (fr, deg) => swing(fr, fr[1], norm(add(mul(fr[1], Math.cos((deg * Math.PI) / 180)), mul(palmOf(fr, I.sgn), Math.sin((deg * Math.PI) / 180)))));
    const [c1, c2, c3] = hold ? [78, 88, 42] : [24, 30, 10].map((v, i) => v + ([4, 4, 0][i] - v) * planted);
    const f1 = bend(fhd, c1);
    const f2 = bend(f1, c2);
    const local = (a, b) => mv(tr(rf[S.hand]), off(a, b));
    const p1 = add(wr, mv(fhd, local(S.hand, S.fprox)));
    pose[S.fprox] = [f1, p1];
    pose[S.fdist] = [f2, add(p1, mv(f1, local(S.fprox, S.fdist)))];
    const tp = add(wr, mv(fhd, local(S.hand, S.thumb)));
    pose[S.thumb] = [c3 ? swing(fhd, fhd[1], norm(add(fhd[1], mul(palm, c3 / 60)))) : fhd, tp];

    const hip = add(o0, at(fp, off(0, S.thigh)));
    const leg = ik(hip, p[`foot${s}`], I.tL, I.sL, p[`kn${s}`]);
    const td = norm(sub(leg.mid, hip));
    const sd = norm(sub(leg.end, leg.mid));
    const tF = hinged(td, leg.hinge);
    const sF = hinged(sd, leg.hinge);
    pose[S.thigh] = [tF, hip];
    pose[S.shin] = [sF, leg.mid];
    const deg = (v) => (v * 180) / Math.PI;
    // The ankle only goes so far each way: 90 is a flat foot under an upright shin.
    let toe = norm(p[`toe${s}`]);
    const ankle = angleAbout(toe, mul(sd, -1), sF[0]);
    const fits = Math.max(55, Math.min(150, ankle < -90 ? ankle + 360 : ankle));
    if (Math.abs(fits - ankle) > 0.01) toe = rotAxis(toe, sF[0], ankle - fits);
    pose[S.foot] = [hinged(toe, sF[0]), leg.end];
    joints.push([`hip${s}`, deg(Math.atan2(dot(td, fp[2]), -dot(td, fp[1]))), -35, 132], [`hip out${s}`, deg(Math.asin(dot(td, fp[0]) * I.sgn)), -25, 65], [`knee${s}`, deg(Math.acos(Math.max(-1, Math.min(1, dot(td, sd))))), 0, 150], [`ankle${s}`, ankle < -90 ? ankle + 360 : ankle, 50, 158], [`foot turn${s}`, deg(Math.asin(dot(toe, sF[0]))), -40, 40], [`foot gap${s}`, leg.miss * 100, 0, 2]);
    out[`wr${s}`] = hold ? arm.end : wr;
    grips[`grip${s}`] = orientD(norm(thumb), o);
    out[`el${s}`] = arm.mid;
    out[`sh${s}`] = sh;
    out[`kn${s}`] = leg.mid;
    out[`an${s}`] = leg.end;
    out[`hip${s}`] = hip;
    out[`toe${s}`] = add(leg.end, mul(toe, 0.15));
  }
  // Skin matrices: posed frame x rest frame undone.
  const skin = new Array(NB);
  for (const k of Object.keys(rf)) {
    const [fr, or] = pose[k];
    skin[k] = [mm(fr, tr(rf[k])), or, J[k]];
  }
  for (const s of ['R', 'L']) {
    const S = SIDE[s];
    const E = X[s];
    skin[E.uTop] = [mm(pose[E.uTop][0], tr(rf[S.uarm])), pose[E.uTop][1], J[S.uarm]];
    skin[E.fEnd] = [mm(pose[E.fEnd][0], tr(rf[S.farm])), pose[E.fEnd][1], J[S.farm]];
    const half = (h, a, b, at0) => (skin[h] = [halfway(skin[a][0], skin[b][0]), pose[at0][1], J[at0]]);
    half(E.shHalf, S.clav, E.uTop, S.uarm);
    half(E.elHalf, S.uarm, S.farm, S.farm);
    half(E.hipHalf, 0, S.thigh, S.thigh);
    half(E.knHalf, S.thigh, S.shin, S.shin);
    half(E.anHalf, S.shin, S.foot, S.foot);
    half(E.wrHalf, E.fEnd, S.hand, S.hand);
    half(E.uMid, E.uTop, S.uarm, S.uarm);
    half(E.fMid, S.farm, E.fEnd, S.farm);
  }
  const mats = new Float32Array(NB * 16);
  skin.forEach(([m, or, jr], k) => {
    const w = m.map((c) => orientD(c, o));
    const t = sub(orientP(or, o), mv(w, jr));
    mats.set([...w[0], 0, ...w[1], 0, ...w[2], 0, ...t, 1], k * 16);
  });
  const j = { orient: o, xAxis: orientD([1, 0, 0], o), pelvis: orientP(o0, o), neck: orientP(o3, o), head: orientP(add(pose[4][1], mul(fh[1], 0.09)), o), chest: orientP(add(o2, mul(fu[1], 0.12)), o) };
  for (const k of Object.keys(out)) j[k] = orientP(out[k], o);
  Object.assign(j, grips);
  return { mats, j, joints };
}
const palmOf = (fr, sgn) => mul(cross(fr[1], fr[2]), sgn);
const orientLocal = (v, o) => rotX(rotZneg(v, o.roll), -o.pitch);
const rotZneg = (v, d) => {
  const c = Math.cos((-d * Math.PI) / 180);
  const s = Math.sin((-d * Math.PI) / 180);
  return [v[0] * c - v[1] * s, v[0] * s + v[1] * c, v[2]];
};
// "Toward the head" along the floor, for hands planted on it.
const headward = (tor, o) => {
  const up = orientLocal([0, 1, 0], o);
  const v = sub(tor.dir, mul(up, dot(tor.dir, up)));
  return len(v) > 0.2 ? norm(v) : norm(sub(tor.fwd, mul(up, dot(tor.fwd, up))));
};

// ---------- WebGL ----------
const COMMON = `#version 300 es
precision highp float;
`;
const LIGHT = `
uniform vec3 uEye;
uniform float uRim;
vec3 studio(vec3 n, vec3 v, vec3 base, float gloss, float occ) {
  // Warm key from the upper left, cool fill from the right, bright rim behind.
  vec3 key = normalize(vec3(-0.55, 0.75, 0.75));
  vec3 fill = normalize(vec3(0.9, 0.15, 0.5));
  vec3 rim = normalize(vec3(0.45, 0.5, -0.9));
  float kd = pow(max(0.0, dot(n, key) * 0.8 + 0.2), 1.35);
  float fd = max(0.0, dot(n, fill) * 0.7 + 0.3);
  float sky = n.y * 0.5 + 0.5;
  vec3 c = base * (vec3(1.0, 0.95, 0.9) * kd * 0.92 + vec3(0.42, 0.55, 0.85) * fd * 0.17 + mix(vec3(0.025), vec3(0.10, 0.115, 0.15), sky));
  c *= mix(0.25, 1.0, occ);
  vec3 h = normalize(key + v);
  c += vec3(1.0, 0.96, 0.9) * pow(max(0.0, dot(n, h)), mix(14.0, 60.0, gloss)) * mix(0.10, 0.55, gloss) * occ;
  float fres = pow(1.0 - max(0.0, dot(n, v)), 3.0);
  c += vec3(0.55, 0.75, 1.0) * fres * (0.25 + 0.75 * max(0.0, dot(n, rim) + 0.35)) * 0.6 * occ * uRim;
  return c;
}
vec3 tone(vec3 c) {
  // Filmic curve on brightness only, so orange stays orange when it is lit.
  float l = max(c.r, max(c.g, c.b));
  float t = (l * (2.2 * l + 0.05)) / (l * (1.9 * l + 0.62) + 0.10);
  return pow(clamp(c * (t / max(l, 1e-4)), 0.0, 1.0), vec3(1.0 / 2.2));
}
`;
const BODY_VS = `${COMMON}
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNor;
layout(location=2) in float aAo;
layout(location=3) in uvec4 aJ;
layout(location=4) in vec4 aW;
layout(location=5) in vec2 aHot;
uniform mat4 uBones[${NB}];
uniform mat4 uView, uProj;
uniform float uFlex;
out vec3 vN, vP, vR; out float vAo; out vec2 vHot;
void main() {
  mat4 m = uBones[aJ.x] * aW.x + uBones[aJ.y] * aW.y + uBones[aJ.z] * aW.z + uBones[aJ.w] * aW.w;
  vec3 r = aPos;
  // Shorts sit a little off the skin and smooth it over.
  float waist = 1.035 - 0.035 * smoothstep(-0.09, 0.09, r.z);
  float cloth = smoothstep(0.735, 0.75, r.y) * (1.0 - smoothstep(waist - 0.01, waist + 0.005, r.y)) * step(abs(r.x), 0.34);
  vec3 p = r + aNor * (cloth * 0.007 + aHot.x * uFlex * 0.007);
  vec4 w = uView * (m * vec4(p, 1.0));
  vP = w.xyz; vR = r; vAo = aAo; vHot = aHot;
  vN = mat3(uView) * (mat3(m) * aNor);
  gl_Position = uProj * w;
}`;
const BODY_FS = `${COMMON}
in vec3 vN, vP, vR; in float vAo; in vec2 vHot;
uniform float uPulse;
uniform vec3 uSkin;
out vec4 o;
${LIGHT}
void main() {
  vec3 n = normalize(vN);
  vec3 v = normalize(uEye - vP);
  float hem = 0.742 + 0.006 * sin(vR.x * 60.0);
  float waist = 1.03 - 0.035 * smoothstep(-0.09, 0.09, vR.z);
  float cloth = smoothstep(hem, hem + 0.004, vR.y) * (1.0 - smoothstep(waist - 0.002, waist, vR.y)) * step(abs(vR.x), 0.34);
  float band = cloth * smoothstep(waist - 0.024, waist - 0.022, vR.y);
  float seam = cloth * (1.0 - smoothstep(0.0, 0.004, abs(vR.y - hem - 0.014)));
  float hair = smoothstep(1.655, 1.665, vR.y + (0.09 - vR.z) * 0.62) * step(1.56, vR.y) * step(abs(vR.x), 0.0735);
  vec3 base = uSkin;
  base = mix(base, vec3(0.035, 0.04, 0.052), cloth);
  base = mix(base, vec3(0.012, 0.09, 0.32), max(band, seam * 0.6));
  base = mix(base, vec3(0.028, 0.027, 0.03), hair);
  float a = smoothstep(0.40, 0.52, vHot.x);
  float b = smoothstep(0.10, 0.20, vHot.y) * (1.0 - a);
  float occ = smoothstep(0.05, 0.62, vAo);
  float crease = 1.0 - smoothstep(0.25, 0.55, vAo);
  vec3 orange = vec3(1.0, 0.30, 0.012);
  vec3 blue = vec3(0.02, 0.23, 1.0);
  float heat = a * (0.72 + 0.28 * uPulse);
  base = mix(base, orange, heat);
  base = mix(base, blue, b * (0.45 + 0.4 * clamp(vHot.y, 0.0, 1.0)));
  // Darken the line around a lit muscle so it reads as a shape.
  float edge = smoothstep(0.30, 0.44, vHot.x) * (1.0 - smoothstep(0.47, 0.60, vHot.x));
  base *= 1.0 - 0.45 * edge - 0.35 * crease * max(a, b);
  vec3 c = studio(n, v, base, mix(0.12, 0.35, max(a, b)), occ);
  c += orange * a * (0.05 + 0.30 * uPulse) * (1.0 - 0.7 * crease);
  c += blue * b * 0.10;
  o = vec4(tone(c), 1.0);
}`;
const PROP_VS = `${COMMON}
layout(location=0) in vec3 aPos;
layout(location=1) in vec3 aNor;
uniform mat4 uView, uProj;
uniform mat3 uRot; uniform vec3 uAt, uSize; uniform float uRound;
out vec3 vN, vP, vL;
void main() {
  vec3 p, n = aNor;
  if (uRound > 0.0) { p = sign(aPos) * (uSize - uRound) + aNor * uRound; }
  else { p = aPos * uSize; n = normalize(aNor / uSize); }
  vL = aPos;
  vec4 w = uView * vec4(uRot * p + uAt, 1.0);
  vP = w.xyz; vN = mat3(uView) * (uRot * n);
  gl_Position = uProj * w;
}`;
const PROP_FS = `${COMMON}
in vec3 vN, vP, vL;
uniform vec4 uColor; uniform float uGloss, uPlate, uGlow;
out vec4 o;
${LIGHT}
void main() {
  vec3 n = normalize(vN);
  vec3 base = uColor.rgb;
  float r = length(vL.xz);
  if (uPlate > 0.5) base = mix(base, vec3(0.02, 0.20, 0.85), smoothstep(0.80, 0.82, r) * (1.0 - smoothstep(0.88, 0.90, r)));
  if (uPlate > 0.5) base = mix(base, vec3(0.5), 1.0 - smoothstep(0.17, 0.19, r));
  vec3 c = studio(n, normalize(uEye - vP), base, uGloss, 1.0) + base * uGlow;
  o = vec4(tone(c) * uColor.a, uColor.a);
}`;
const FLOOR_VS = `${COMMON}
layout(location=0) in vec2 aPos;
uniform mat4 uView, uProj; uniform vec3 uC; uniform float uR;
out vec2 vXZ; out vec2 vU;
void main() { vU = aPos; vXZ = uC.xz + aPos * uR; gl_Position = uProj * (uView * vec4(vXZ.x, 0.0, vXZ.y, 1.0)); }`;
const FLOOR_FS = `${COMMON}
in vec2 vXZ, vU; out vec4 o;
uniform vec4 uBlob[24]; uniform int uBlobs;
void main() {
  float d = length(vU);
  float open = 1.0;
  for (int i = 0; i < uBlobs; i++) {
    vec4 b = uBlob[i];
    float h = max(0.0, b.y);
    float s = b.w + h * 0.42;
    vec2 q = vXZ - (b.xz + vec2(0.16, -0.12) * h);
    open *= 1.0 - 0.72 * (b.w * b.w) / (s * s) * exp(-dot(q, q) / (1.7 * s * s));
  }
  float pool = (1.0 - smoothstep(0.0, 1.0, d));
  float light = 0.16 * pool * pool + 0.035 * pool;
  float ring = (1.0 - smoothstep(0.0, 0.006, abs(d - 0.93))) * 0.16 + (1.0 - smoothstep(0.0, 0.004, abs(d - 0.62))) * 0.05;
  vec3 c = vec3(0.75, 0.85, 1.0) * (light + ring);
  float dark = (1.0 - open) * 0.62 * (1.0 - smoothstep(0.75, 1.0, d));
  float a = clamp(max(light + ring, 0.0) + dark, 0.0, 1.0);
  o = vec4(c * open, a);
}`;

let G = null;
let dead = false;

function program(gl, vs, fs) {
  const p = gl.createProgram();
  for (const [t, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const s = gl.createShader(t);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p));
  const u = {};
  const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS) || 0;
  for (let i = 0; i < n; i++) {
    const name = gl.getActiveUniform(p, i).name.replace('[0]', '');
    u[name] = gl.getUniformLocation(p, name);
  }
  return { p, u };
}

// A profile spun around the y axis, flat-shaded per band. Points are [radius, y].
function lathe(profile, seg = 32) {
  const pos = [];
  const nor = [];
  const idx = [];
  for (let k = 0; k < profile.length - 1; k++) {
    const [r0, y0] = profile[k];
    const [r1, y1] = profile[k + 1];
    const nl = Math.hypot(y0 - y1, r1 - r0) || 1;
    const nr = (y0 - y1) / nl;
    const ny = (r1 - r0) / nl;
    const start = pos.length / 3;
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * Math.PI * 2;
      const c = Math.cos(a);
      const s = Math.sin(a);
      pos.push(c * r0, y0, s * r0, c * r1, y1, s * r1);
      nor.push(c * nr, ny, s * nr, c * nr, ny, s * nr);
      if (i < seg) idx.push(start + i * 2, start + i * 2 + 1, start + i * 2 + 2, start + i * 2 + 1, start + i * 2 + 3, start + i * 2 + 2);
    }
  }
  return { pos, nor, idx };
}
// A ball cut into 8 corners. Pulled apart by the shader it becomes a rounded box.
function corners(k = 5) {
  const pos = [];
  const nor = [];
  const idx = [];
  const N = 4 * k + 4;
  const M = 2 * k + 2;
  const angle = (i, half) => {
    const q = Math.floor(i / (k + 1));
    return ((q + (i % (k + 1)) / k) * Math.PI) / 2 + (half ? -Math.PI / 2 : 0);
  };
  for (let a = 0; a < M; a++) {
    const th = angle(a, true);
    for (let b = 0; b <= N; b++) {
      const ph = angle(b % N, false);
      const quad = Math.floor((b % N) / (k + 1));
      const v = [Math.cos(th) * Math.cos(ph), Math.sin(th), Math.cos(th) * Math.sin(ph)];
      nor.push(...v);
      const e = 1e-3;
      const sx = quad === 0 || quad === 3 ? e : -e;
      const sz = quad < 2 ? e : -e;
      pos.push(sx, a <= k ? -e : e, sz);
      if (a < M - 1 && b < N) {
        const w = N + 1;
        const i = a * w + b;
        idx.push(i, i + w, i + 1, i + 1, i + w, i + w + 1);
      }
    }
  }
  // The two flat ends: join the four corner points at each pole.
  for (const a of [0, M - 1]) {
    const q = [0, 1, 2, 3].map((i) => a * (N + 1) + i * (k + 1));
    idx.push(q[0], q[1], q[2], q[0], q[2], q[3]);
  }
  return { pos, nor, idx };
}

function setup() {
  if (G || dead) return G;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: 'low-power' });
    if (!gl) throw new Error('no webgl2');
    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      G = null; // built again on the next draw
    });
    const g = { canvas, gl, body: program(gl, BODY_VS, BODY_FS), prop: program(gl, PROP_VS, PROP_FS), floor: program(gl, FLOOR_VS, FLOOR_FS) };
    const buf = (data, target = gl.ARRAY_BUFFER, use = gl.STATIC_DRAW) => {
      const b = gl.createBuffer();
      gl.bindBuffer(target, b);
      gl.bufferData(target, data, use);
      return b;
    };
    // body
    g.vao = gl.createVertexArray();
    gl.bindVertexArray(g.vao);
    const attr = (loc, size, type, normalized, int) => {
      gl.enableVertexAttribArray(loc);
      if (int) gl.vertexAttribIPointer(loc, size, type, 0, 0);
      else gl.vertexAttribPointer(loc, size, type, normalized, 0, 0);
    };
    buf(B.pos);
    attr(0, 3, gl.FLOAT, false);
    buf(B.nor);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.BYTE, true, 4, 0);
    buf(B.ao);
    attr(2, 1, gl.UNSIGNED_BYTE, true);
    buf(B.J);
    attr(3, 4, gl.UNSIGNED_BYTE, false, true);
    buf(B.W);
    attr(4, 4, gl.UNSIGNED_BYTE, true);
    g.hot = buf(new Uint8Array(B.n * 2), gl.ARRAY_BUFFER, gl.DYNAMIC_DRAW);
    attr(5, 2, gl.UNSIGNED_BYTE, true);
    buf(B.idx, gl.ELEMENT_ARRAY_BUFFER);
    // props
    const mesh = ({ pos, nor, idx }) => {
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      buf(new Float32Array(pos));
      attr(0, 3, gl.FLOAT, false);
      buf(new Float32Array(nor));
      attr(1, 3, gl.FLOAT, false);
      buf(new Uint16Array(idx), gl.ELEMENT_ARRAY_BUFFER);
      return { vao, n: idx.length };
    };
    g.rod = mesh(lathe([[0, 1], [0.8, 1], [1, 0.995], [1, -0.995], [0.8, -1], [0, -1]], 20));
    g.plate = mesh(lathe([[0, 1.5], [0.16, 1.5], [0.18, 0.45], [0.3, 0.4], [0.72, 0.4], [0.78, 0.9], [0.94, 1], [1, 0.7], [1, -0.7], [0.94, -1], [0.78, -0.9], [0.72, -0.4], [0.3, -0.4], [0.18, -0.45], [0.16, -1.5], [0, -1.5]], 40));
    g.ball = mesh(corners(7));
    g.quad = gl.createVertexArray();
    gl.bindVertexArray(g.quad);
    buf(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]));
    attr(0, 2, gl.FLOAT, false);
    gl.bindVertexArray(null);
    G = g;
  } catch (e) {
    console.warn('3D figure off:', e);
    dead = true;
  }
  return G;
}

const rgb = (r, g, b) => [r, g, b, 1];
const LOOK = {
  steel: { color: rgb(0.42, 0.45, 0.5), gloss: 1 },
  plate: { color: rgb(0.03, 0.033, 0.04), gloss: 0.5, plate: 1 },
  pad: { color: rgb(0.022, 0.025, 0.034), gloss: 0.12 },
  frame: { color: rgb(0.045, 0.05, 0.065), gloss: 0.3 },
  cable: { color: rgb(0.3, 0.32, 0.36), gloss: 0.6 },
  band: { color: rgb(0.85, 0.05, 0.035), gloss: 0.4, glow: 0.15 },
  rope: { color: rgb(1, 0.32, 0.01), gloss: 0.3, glow: 0.2 },
};

// Turn the shared prop list into solids.
export function solids(props) {
  const out = [];
  const rod = (a, b, r, look) => {
    const d = sub(b, a);
    const l = len(d);
    if (l > 1e-4) out.push({ mesh: 'rod', rot: frame(d, Math.abs(d[2] / l) < 0.9 ? [0, 0, 1] : [1, 0, 0]), at: mid(a, b), size: [r, l / 2, r], look });
  };
  for (const p of props) {
    if (p.kind === 'seg') {
      const c = p.color;
      const look = c.startsWith('rgba(255,69,58') ? LOOK.band : c.startsWith('rgba(255,159,10') ? LOOK.rope : p.w < 0.01 ? LOOK.cable : LOOK.steel;
      rod(p.a, p.b, Math.max(0.0035, p.w * 0.5), look);
    } else if (p.kind === 'dot') {
      const heavy = !!p.stroke;
      out.push({ mesh: 'ball', rot: [[1, 0, 0], [0, 1, 0], [0, 0, 1]], at: p.c, size: [p.r, p.r, p.r], round: p.r, look: heavy ? LOOK.pad : LOOK.steel });
      if (heavy) {
        // Kettlebell handle, up to the hand.
        const t = [0, p.r * 1.35, 0];
        for (const s of [-1, 1]) rod(add(p.c, [s * p.r * 0.55, p.r * 0.7, 0]), add(add(p.c, t), [s * p.r * 0.42, 0, 0]), 0.013, LOOK.steel);
        rod(add(add(p.c, t), [-p.r * 0.45, 0, 0]), add(add(p.c, t), [p.r * 0.45, 0, 0]), 0.014, LOOK.steel);
      }
    } else if (p.shape?.type === 'plate') {
      const { c, axis, r, thick } = p.shape;
      out.push({ mesh: 'plate', rot: frame(axis, Math.abs(axis[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]), at: c, size: [r, thick, r], look: LOOK.plate });
    } else if (p.shape?.type === 'box') {
      const k = p.shape.corners; // x, then y, then z: 0=min, 1=+z, 2=+y, 4=+x
      const ax = sub(k[4], k[0]);
      const ay = sub(k[2], k[0]);
      const az = sub(k[1], k[0]);
      const half = [len(ax) / 2, len(ay) / 2, len(az) / 2];
      const x = norm(ax);
      const y = norm(ay);
      const r = Math.min(p.shape.pad ? 0.028 : 0.012, ...half.map((h) => h * 0.95));
      out.push({ mesh: 'ball', rot: [x, y, cross(x, y)], at: mid(k[0], add(add(k[4], ay), az)), size: half, round: Math.max(0.002, r), look: p.shape.pad ? LOOK.pad : LOOK.frame });
    }
  }
  return out;
}

// Per-vertex heat: x = main muscles, y = helpers.
let hotFor = null;
function heat(g, work) {
  const key = work && REGIONS.map((m) => work[m] || 0).join();
  if (g.hotKey === key) return;
  const main = new Float32Array(20);
  const help = new Float32Array(20);
  REGIONS.forEach((m, i) => {
    const w = work?.[m] || 0;
    if (w >= 1) main[i] = 1;
    else help[i] = w > 0 ? 0.35 + 0.65 * w : 0;
  });
  const out = (hotFor ||= new Uint8Array(B.n * 2));
  for (let v = 0; v < B.n; v++) {
    let a = 0;
    let b = 0;
    for (let k = 0; k < 3; k++) {
      const r = B.reg[k][v];
      const w = B.regW[k][v];
      a += main[r] * w;
      b += help[r] * w;
    }
    out[v * 2] = Math.min(255, a);
    out[v * 2 + 1] = Math.min(255, b);
  }
  g.gl.bindBuffer(g.gl.ARRAY_BUFFER, g.hot);
  g.gl.bufferSubData(g.gl.ARRAY_BUFFER, 0, out);
  g.hotKey = key;
}

// Pull-up bars, dip bars and racks are held too, though nothing is "in" the hands.
export const HOLD = (hp, spec) => (GRIPPING.has(hp) ? hp : (spec.props || []).some((q) => q.type === 'line' || q.to === 'mid') || spec.gait === 'bike' ? 'bar' : null);

// Draw one frame into a 2D canvas (its width and height are the pixel size).
// `p` comes from framesAt(); `bounds` from sampleBounds(). Returns false when
// 3D isn't available so the caller can fall back to the flat figure.
export function drawFigure(target, { p, spec, ex, t, hold, work, bounds, yaw = -35, pitch = 12, scale, floor = true }) {
  if (!B) return false;
  const g = setup();
  if (!g) return false;
  if (g.gl.isContextLost()) return true; // iOS took it back; it is rebuilt on a later frame
  const { gl, canvas } = g;
  const W = target.width;
  const H = target.height;
  if (canvas.width !== W || canvas.height !== H) {
    canvas.width = W;
    canvas.height = H;
  }
  const { mats, j } = solve(p, ex, HOLD(hold, spec), spec);
  const props = solids(buildProps(spec, ex, j, t));

  // Camera: a long lens at the distance where 1 m covers `scale` of the width.
  const fov = 0.16; // half height / distance
  const S = scale; // pixels per meter
  const dist = H / 2 / S / fov;
  const cols = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((a) => rotX(rotY(a, yaw), pitch));
  const c = rotX(rotY(bounds.c, yaw), pitch);
  const view = new Float32Array([...cols[0], 0, ...cols[1], 0, ...cols[2], 0, -c[0], -c[1], -c[2] - dist, 1]);
  const near = Math.max(0.1, dist - 5);
  const far = dist + 5;
  const f = 1 / fov;
  const proj = new Float32Array([(f * H) / W, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, (2 * far * near) / (near - far), 0]);

  gl.viewport(0, 0, W, H);
  gl.clearColor(0, 0, 0, 0);
  gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  heat(g, work);
  const use = (pr) => {
    gl.useProgram(pr.p);
    gl.uniformMatrix4fv(pr.u.uView, false, view);
    gl.uniformMatrix4fv(pr.u.uProj, false, proj);
    if (pr.u.uEye) gl.uniform3f(pr.u.uEye, 0, 0, 0);
    if (pr.u.uRim) gl.uniform1f(pr.u.uRim, pr === g.body ? 1 : 0.22);
  };
  if (floor) {
    gl.disable(gl.DEPTH_TEST);
    use(g.floor);
    const R0 = Math.max(0.9, bounds.rH * 0.95);
    gl.uniform3f(g.floor.u.uC, bounds.c[0], 0, bounds.c[2]);
    gl.uniform1f(g.floor.u.uR, R0);
    const blobs = [[j.pelvis, 0.15], [j.chest, 0.15], [j.head, 0.09]];
    for (const s of ['R', 'L']) {
      blobs.push([j[`an${s}`], 0.055], [lerpV(j[`an${s}`], j[`toe${s}`], 0.8), 0.05], [j[`kn${s}`], 0.065], [mid(j[`kn${s}`], j[`hip${s}`]), 0.08], [mid(j[`kn${s}`], j[`an${s}`]), 0.055], [j[`el${s}`], 0.045], [j[`wr${s}`], 0.04]);
    }
    for (const q of props) if (blobs.length < 24 && (q.mesh === 'plate' || (q.mesh === 'ball' && q.look === LOOK.pad))) blobs.push([q.at, q.mesh === 'plate' ? q.size[0] * 0.5 : Math.min(0.22, Math.max(...q.size) * 0.6)]);
    gl.uniform4fv(g.floor.u.uBlob, new Float32Array(blobs.flatMap(([v, r]) => [v[0], v[1] - r, v[2], r])));
    gl.uniform1i(g.floor.u.uBlobs, blobs.length);
    gl.bindVertexArray(g.quad);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
  gl.enable(gl.DEPTH_TEST);
  use(g.body);
  const pulse = p.phase ?? 0.5;
  gl.uniformMatrix4fv(g.body.u.uBones, false, mats);
  gl.uniform1f(g.body.u.uFlex, pulse);
  gl.uniform1f(g.body.u.uPulse, pulse);
  gl.uniform3f(g.body.u.uSkin, 0.20, 0.212, 0.245);
  gl.bindVertexArray(g.vao);
  gl.drawElements(gl.TRIANGLES, B.idx.length, gl.UNSIGNED_SHORT, 0);
  use(g.prop);
  for (const q of props) {
    const u = g.prop.u;
    gl.uniformMatrix3fv(u.uRot, false, q.rot.flat());
    gl.uniform3fv(u.uAt, q.at);
    gl.uniform3fv(u.uSize, q.size);
    gl.uniform1f(u.uRound, q.round || 0);
    gl.uniform4fv(u.uColor, q.look.color);
    gl.uniform1f(u.uGloss, q.look.gloss);
    gl.uniform1f(u.uPlate, q.look.plate || 0);
    gl.uniform1f(u.uGlow, q.look.glow || 0);
    gl.bindVertexArray(g[q.mesh].vao);
    gl.drawElements(gl.TRIANGLES, g[q.mesh].n, gl.UNSIGNED_SHORT, 0);
  }
  gl.bindVertexArray(null);
  const ctx = target.getContext('2d');
  ctx.clearRect(0, 0, W, H);
  ctx.drawImage(canvas, 0, 0);
  return true;
}
