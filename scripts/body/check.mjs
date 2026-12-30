// Finds bad joints and clipping in the exercise figure, for every exercise,
// through its whole movement. Uses the real mesh.
//
//   node scripts/body/check.mjs            every exercise, worst first
//   node scripts/body/check.mjs squat,curl one or more ids or patterns
import { build } from 'esbuild';
import { mkdtempSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import path from 'path';
import { fileURLToPath, pathToFileURL } from 'url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const dir = mkdtempSync(path.join(tmpdir(), 'figcheck-'));
writeFileSync(path.join(dir, 'in.js'), `export * from '${root}/src/lib/body3d.js';export { framesAt, buildProps } from '${root}/src/lib/figure.js';export { poseFor, handProp } from '${root}/src/data/poses.js';export { EXERCISES } from '${root}/src/data/exercises.js';`);
await build({ entryPoints: [path.join(dir, 'in.js')], bundle: true, format: 'esm', platform: 'node', loader: { '.bin': 'dataurl' }, outfile: path.join(dir, 'out.mjs'), logLevel: 'error' });
globalThis.WebGL2RenderingContext ??= class {};
const M = await import(pathToFileURL(path.join(dir, 'out.mjs')));
const B = await M.loadBody();

// ---------- body parts as radius maps around each bone, in the rest pose ----------
const PARTS = { pelvis: [0], belly: [1], chest: [2, 5, 15], head: [4] };
const mapPart = {};
for (const [s, o, e] of [['R', 16, 25], ['L', 6, 33]]) {
  Object.assign(PARTS, { [`thigh${s}`]: [o], [`shin${s}`]: [o + 1], [`foot${s}`]: [o + 2, o + 2], [`uarm${s}`]: [o + 3, e + 1], [`farm${s}`]: [o + 4, e + 3], [`hand${s}`]: [o + 5, o + 6, o + 7, o + 8] });
}
const names = Object.keys(PARTS);
names.forEach((n, i) => PARTS[n].forEach((b) => (mapPart[b] = i)));
const rest = B.bind.J;
const END = { pelvis: [0, 1], belly: [1, 2], chest: [2, 3], head: [4, null] };
for (const [s, o] of [['R', 16], ['L', 6]]) Object.assign(END, { [`thigh${s}`]: [o, o + 1], [`shin${s}`]: [o + 1, o + 2], [`foot${s}`]: [o + 2, null], [`uarm${s}`]: [o + 3, o + 4], [`farm${s}`]: [o + 4, o + 5], [`hand${s}`]: [o + 5, o + 6] });
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); };
const NA = 20;
const NT = 24;
const verts = names.map(() => []);
for (let v = 0; v < B.n; v++) {
  if (B.W[v * 4] < 150) continue;
  const p = mapPart[B.J[v * 4]];
  if (p != null) verts[p].push(v);
}
const shape = names.map((n, i) => {
  const [a, b] = END[n];
  const y = b == null ? (n === 'head' ? [0, 1, 0] : [0, 0, 1]) : norm(sub(rest[b], rest[a]));
  const u = norm(cross(y, Math.abs(y[2]) < 0.8 ? [0, 0, 1] : [0, 1, 0]));
  const w = cross(u, y);
  let c = rest[a];
  if (n === 'head') c = [0, rest[a][1], rest[a][2] + 0.02];
  const at = (q) => { const d = sub(q, c); const x = dot(d, u); const z = dot(d, w); return [dot(d, y), (Math.atan2(z, x) / (2 * Math.PI) + 1) % 1, Math.hypot(x, z)]; };
  const pts = verts[i].map((v) => at([B.pos[v * 3], B.pos[v * 3 + 1], B.pos[v * 3 + 2]]));
  const lo = Math.min(...pts.map((p) => p[0]));
  const hi = Math.max(...pts.map((p) => p[0]));
  const sum = new Float32Array(NT * NA);
  const cnt = new Uint16Array(NT * NA);
  for (const [t, an, r] of pts) { const k = Math.min(NT - 1, Math.floor(((t - lo) / (hi - lo)) * NT)) * NA + Math.floor(an * NA) % NA; sum[k] += r; cnt[k]++; }
  const R = sum.map((s, k) => (cnt[k] ? s / cnt[k] : 0));
  return { at, lo, hi, R, bone: PARTS[n][0] };
});
const depthIn = (s, q) => {
  const [t, an, r] = s.at(q);
  if (t < s.lo || t > s.hi) return 0;
  return s.R[Math.min(NT - 1, Math.floor(((t - s.lo) / (s.hi - s.lo)) * NT)) * NA + (Math.floor(an * NA) % NA)] - r;
};
// How deep each pair may press before it counts: soft contact is normal.
const limb = (n) => n.replace(/[RL]$/, '');
const OK = (a, b) => {
  const same = a.at(-1) === b.at(-1);
  const k = [limb(a), limb(b)].sort().join();
  if (same && ['farm,uarm', 'farm,hand', 'shin,thigh', 'foot,shin'].includes(k)) return null;
  if (same && k === 'hand,uarm') return 0.03;
  if (['belly,pelvis', 'belly,chest', 'chest,head', 'chest,pelvis'].includes(k)) return null;
  if (k === 'chest,uarm') return 0.045;
  if (k === 'pelvis,thigh') return 0.07;
  if (k === 'thigh,thigh') return 0.03;
  if (k === 'belly,thigh') return 0.07; // the crease of a bent hip
  if (k === 'chest,thigh') return 0.04;
  if (k === 'hand,hand') return 0.085; // two hands on one handle
  return 0.02;
};
const pairs = [];
names.forEach((a, i) => names.forEach((b, k) => { if (i !== k) { const ok = OK(a, b); if (ok != null) pairs.push([i, k, ok]); } }));

const [part, parts] = (process.argv[2]?.match(/^(\d+)\/(\d+)$/) || []).slice(1).map(Number); // 0/4 = first quarter
const want = parts ? null : process.argv[2]?.split(',');
let nth = 0;
const TS = Array.from({ length: 16 }, (_, i) => i / 16);
const deg = (r) => (r * 180) / Math.PI;
const all = [];
const seen = new Map();
for (const ex of M.EXERCISES) {
  if (want && !want.includes(ex.id) && !want.includes(ex.pattern)) continue;
  const key = [ex.pattern, ex.prop, ex.mod, ex.load, M.handProp(ex)].join();
  if (seen.has(key)) { seen.get(key).same++; continue; }
  if (parts && nth++ % parts !== part) { seen.set(key, { same: 0 }); continue; }
  const spec = M.poseFor(ex);
  const hold = M.HOLD(M.handProp(ex), spec);
  const bad = {};
  const note = (k, v, t) => { if (!bad[k] || Math.abs(v) > Math.abs(bad[k][0])) bad[k] = [v, t]; };
  let prev = null;
  const one = (t, full) => {
    const p = M.framesAt(spec, t, ex);
    const { mats, j, joints } = M.solve(p, ex, hold, spec);
    for (const [k, v, lo, hi] of joints || []) if (v < lo || v > hi) note(`joint ${k}`, Math.round(v < lo ? v - lo : v - hi), t);
    if (prev) for (let b = 0; b < mats.length / 16; b++) {
      let tr = 0;
      for (let q = 0; q < 3; q++) for (let r = 0; r < 3; r++) tr += mats[b * 16 + q * 4 + r] * prev[b * 16 + q * 4 + r];
      const a = deg(Math.acos(Math.max(-1, Math.min(1, (tr - 1) / 2))));
      if (a > 24) note('jump', Math.round(a), t);
    }
    prev = mats;
    if (!full) return;
    const out = new Float32Array(B.n * 3);
    for (let v = 0; v < B.n; v++) for (let k = 0; k < 4; k++) {
      const w = B.W[v * 4 + k] / 255;
      if (!w) continue;
      const m = B.J[v * 4 + k] * 16;
      const x = B.pos[v * 3]; const y = B.pos[v * 3 + 1]; const z = B.pos[v * 3 + 2];
      for (let q = 0; q < 3; q++) out[v * 3 + q] += w * (mats[m + q] * x + mats[m + 4 + q] * y + mats[m + 8 + q] * z + mats[m + 12 + q]);
    }
    let low = 9;
    for (let v = 0; v < B.n; v++) low = Math.min(low, out[v * 3 + 1]);
    if (low < -0.02) note('floor', +low.toFixed(3), t);
    if (low > 0.03 && !spec.props?.length && !spec.gait && !['jump'].includes(ex.mod)) note('hover', +low.toFixed(3), t);
    for (const [i, k, ok] of pairs) {
      const s = shape[k];
      const m = s.bone * 16;
      let worst = 0;
      const vs = verts[i];
      for (let q = 0; q < vs.length; q += 3) {
        const v = vs[q];
        const d = [out[v * 3] - mats[m + 12], out[v * 3 + 1] - mats[m + 13], out[v * 3 + 2] - mats[m + 14]];
        const r = [0, 4, 8].map((c) => mats[m + c] * d[0] + mats[m + c + 1] * d[1] + mats[m + c + 2] * d[2]);
        const dd = depthIn(s, r);
        if (dd > worst) worst = dd;
      }
      if (worst > ok) note([names[i], names[k]].sort().join(' x '), +(worst * 100).toFixed(1), t);
    }
    for (const q of M.solids(M.buildProps(spec, ex, j, t))) {
      const kind = q.mesh === 'ball' ? 'box' : q.mesh;
      if (q.mesh === 'ball' && q.look && Math.max(...q.size) < 0.12) continue;
      for (let i = 0; i < names.length; i++) {
        if ((kind !== 'box' || /mid|goblet/.test(M.handProp(ex))) && /hand/.test(names[i])) continue;
        let worst = 0;
        for (let z = 0; z < verts[i].length; z += 3) {
          const v = verts[i][z];
          const d = [out[v * 3] - q.at[0], out[v * 3 + 1] - q.at[1], out[v * 3 + 2] - q.at[2]];
          const l = q.rot.map((c) => dot(c, d));
          const dd = kind === 'box' ? Math.min(...l.map((x, a) => q.size[a] - Math.abs(x))) : Math.min(q.size[0] - Math.hypot(l[0], l[2]), q.size[1] - Math.abs(l[1])) + (kind === 'rod' ? 0 : 0);
          if (dd > worst) worst = dd;
        }
        if (worst > (kind === 'box' ? 0.035 : 0.012)) note(`${kind} x ${names[i]}`, +(worst * 100).toFixed(1), t);
      }
    }
  };
  const steps = want ? 96 : 64;
  for (let i = 0; i < steps; i++) one(i / steps, i % (steps / 16) === 0);
  const e = { id: ex.id, key, same: 0, bad };
  seen.set(key, e);
  all.push(e);
}
const score = (b) => Object.entries(b).reduce((a, [k, [v]]) => a + (/ x /.test(k) ? Math.abs(v) : /floor|hover/.test(k) ? Math.abs(v) * 100 : Math.abs(v) / 5), 0);
all.sort((a, b) => score(b.bad) - score(a.bad));
for (const e of all) {
  const items = Object.entries(e.bad).sort((a, b) => Math.abs(b[1][0]) - Math.abs(a[1][0]));
  if (items.length) console.log(`${e.id} [${e.key}]${e.same ? ` +${e.same}` : ''}: ${items.map(([k, [v, t]]) => `${k} ${v}@${t.toFixed(2)}`).join('; ')}`);
}
console.log(`${all.length} different movements, ${all.filter((e) => !Object.keys(e.bad).length).length} clean, total score ${Math.round(all.reduce((a, e) => a + score(e.bad), 0))}`);
