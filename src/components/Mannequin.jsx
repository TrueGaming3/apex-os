import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Play, Pause, RotateCcw } from 'lucide-react';
import { poseFor, handProp } from '../data/poses.js';
import { cx } from './ui.jsx';
import { detailFor } from '../lib/muscles.js';
import { bodyReady, drawFigure, loadBody } from '../lib/body3d.js';
import { R, add, buildProps, cross, framesAt, hull, mid, mul, norm, rotX, rotY, sampleBounds, sideOf, skeleton, sub } from '../lib/figure.js';

// ---------- rendering ----------
const PRIMARY = [255, 159, 10];
const SECONDARY = [10, 132, 255];
const SKIN = [198, 202, 216];
const OUTLINE = 'rgba(8,8,12,0.55)';

// The figure is built from tapered, bellied limb capsules, a four-ring torso
// and muscle patches on the torso surface (pecs, abs, obliques, lats, traps,
// upper and lower back, glutes). Each piece knows its muscles, so it can glow
// by how hard that muscle works in this exercise (lib/muscles.js detailFor).
function figurePrims(j) {
  const out = [];
  const cap = (a, b, ra, rb, m = [], belly = 0, at = 0.45) => out.push({ kind: 'cap', a, b, ra, rb, m, belly, at, body: true });
  const dot = (c, r, m = []) => out.push({ kind: 'dot', c, r, m, body: true });
  const patch = (c, n, u, ru, rv, m) => out.push({ kind: 'patch', c, n: norm(n), u: norm(u), ru, rv, m, body: true });
  const { up, fwd, right } = j;
  const pr = j.pelvisRight;
  const pf = norm(cross(pr, up));
  const breath = j.breath * 0.006;
  // Torso: hips, waist, chest, shoulders.
  const shoulderLvl = add(j.neck, mul(up, -0.035));
  const levels = [
    { c: j.pelvis, w: 0.155, d: 0.1, r: pr, f: pf },
    { c: j.lumbar, w: 0.128, d: 0.09, r: right, f: fwd },
    { c: j.chest, w: 0.165 + breath, d: 0.108 + breath, r: right, f: fwd },
    { c: shoulderLvl, w: 0.17, d: 0.082, r: right, f: fwd },
  ];
  const ring = (L) => Array.from({ length: 12 }, (_, i) => {
    const th = (i / 12) * Math.PI * 2;
    return add(L.c, add(mul(L.r, Math.cos(th) * L.w), mul(L.f, Math.sin(th) * L.d)));
  });
  const rings = levels.map(ring);
  for (let i = 0; i < 3; i++) out.push({ kind: 'slab', pts: [...rings[i], ...rings[i + 1]], m: [], body: true, center: mid(levels[i].c, levels[i + 1].c) });
  // Torso muscles.
  for (const s of [1, -1]) {
    patch(add(add(add(j.chest, mul(up, 0.025)), mul(fwd, 0.1)), mul(right, s * 0.072)), add(fwd, mul(right, s * 0.25)), mul(right, s), 0.076, 0.056, ['chest']);
    patch(add(add(add(j.lumbar, mul(up, 0.02)), mul(right, s * 0.112)), mul(fwd, 0.045)), add(mul(right, s * 0.8), mul(fwd, 0.6)), up, 0.075, 0.034, ['obliques']);
    patch(add(add(add(j.chest, mul(up, -0.07)), mul(right, s * 0.118)), mul(fwd, -0.055)), add(mul(right, s * 0.6), mul(fwd, -0.8)), up, 0.125, 0.06, ['lats']);
    patch(add(add(add(j.pelvis, mul(up, -0.035)), mul(pr, s * 0.075)), mul(pf, -0.092)), add(mul(pf, -1), mul(pr, s * 0.25)), up, 0.082, 0.074, ['glutes']);
    patch(add(add(j.pelvis, mul(pr, s * 0.15)), mul(up, -0.01)), mul(pr, s), up, 0.06, 0.035, ['abductors']);
  }
  patch(add(add(j.lumbar, mul(up, 0.035)), mul(fwd, 0.09)), fwd, up, 0.1, 0.056, ['abs']);
  patch(add(add(shoulderLvl, mul(fwd, -0.062)), mul(up, 0.012)), add(mul(fwd, -0.8), mul(up, 0.6)), right, 0.11, 0.05, ['traps']);
  patch(add(add(j.chest, mul(up, 0.03)), mul(fwd, -0.106)), mul(fwd, -1), right, 0.1, 0.056, ['upperBack']);
  patch(add(j.lumbar, mul(fwd, -0.088)), mul(fwd, -1), up, 0.075, 0.04, ['lowerBack']);
  // Neck and head (with a nose so you can tell which way it faces).
  cap(j.neck, add(j.head, mul(up, -0.07)), 0.045, 0.042, ['traps']);
  dot(j.head, 0.1);
  out.push({ kind: 'dot', c: add(add(j.head, mul(fwd, 0.095)), mul(up, -0.01)), r: 0.018, m: [], body: true, nose: true });
  for (const s of ['R', 'L']) {
    dot(j[`sh${s}`], 0.074, ['frontDelts', 'sideDelts', 'rearDelts']);
    cap(j[`sh${s}`], j[`el${s}`], 0.056, 0.043, ['biceps', 'triceps'], 0.014, 0.5);
    cap(j[`el${s}`], j[`wr${s}`], 0.046, 0.029, ['forearms'], 0.009, 0.28);
    cap(j[`wr${s}`], j[`hand${s}`], 0.03, 0.026);
    cap(j[`hip${s}`], j[`kn${s}`], 0.084, 0.055, ['quads', 'hamstrings', 'adductors'], 0.016, 0.42);
    dot(j[`kn${s}`], 0.05);
    cap(j[`kn${s}`], j[`an${s}`], 0.054, 0.031, ['calves'], 0.014, 0.28);
    cap(j[`heel${s}`], j[`ball${s}`], 0.034, 0.031);
    cap(j[`ball${s}`], j[`toe${s}`], 0.029, 0.022);
  }
  return out;
}

const bump = (s, at) => Math.exp(-(((s - at) / 0.28) ** 2));
function capPoly(a, b, ra, rb, belly, at) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const L = Math.hypot(dx, dy) || 1e-6;
  const ux = dx / L;
  const uy = dy / L;
  const nx = -uy;
  const ny = ux;
  const N = 8;
  const left = [];
  const rightSide = [];
  for (let i = 0; i <= N; i++) {
    const s = i / N;
    const r = ra + (rb - ra) * s + belly * bump(s, at);
    const cx0 = a.x + dx * s;
    const cy0 = a.y + dy * s;
    left.push([cx0 + nx * r, cy0 + ny * r]);
    rightSide.push([cx0 - nx * r, cy0 - ny * r]);
  }
  const arc = (c, r, from) => {
    const pts = [];
    for (let k = 1; k < 6; k++) {
      const th = from + (k / 6) * Math.PI;
      pts.push([c.x + (nx * Math.cos(th) + ux * Math.sin(th)) * r, c.y + (ny * Math.cos(th) + uy * Math.sin(th)) * r]);
    }
    return pts;
  };
  return [...left, ...arc(b, rb, 0), ...rightSide.reverse(), ...arc(a, ra, Math.PI)];
}

const VIEWS = [
  { label: '3/4', yaw: -35 },
  { label: 'Front', yaw: 0 },
  { label: 'Side', yaw: -90 },
  { label: 'Back', yaw: 180 },
];

// The flat figure: the backup for phones without WebGL, and what shows for the
// moment before the 3D body has loaded the first time.
function FlatFigure({ ex, spec, work, bounds, t, yaw, height }) {
  const W = 320;
  const H = height;
  const camPitch = 12;
  const S = Math.min((W * 0.86) / (2 * bounds.rH), (H * 0.84) / (bounds.h + bounds.rH * Math.sin(R(camPitch)) * 1.2));
  const project = (p) => {
    const q = rotX(rotY(sub(p, bounds.c), yaw), camPitch);
    return { x: W / 2 + q[0] * S, y: H / 2 + 6 - q[1] * S, z: q[2] };
  };

  const j = skeleton(framesAt(spec, t, ex));
  const prims = [...buildProps(spec, ex, j, t), ...figurePrims(j)];

  // Floor
  const floorR = Math.max(0.9, bounds.rH * 0.95);
  const floorPts = [];
  for (let i = 0; i < 40; i++) {
    const th = (i / 40) * Math.PI * 2;
    floorPts.push(project([bounds.c[0] + Math.cos(th) * floorR, 0, bounds.c[2] + Math.sin(th) * floorR]));
  }
  const shadow = project([j.pelvis[0], 0, j.pelvis[2]]);

  const camDir = (n) => rotX(rotY(n, yaw), camPitch);
  const drawn = prims
    .map((p) => {
      if (p.kind === 'seg') {
        const a = project(p.a);
        const b = project(p.b);
        return { ...p, a2: a, b2: b, z: (a.z + b.z) / 2 };
      }
      if (p.kind === 'cap') {
        const a = project(p.a);
        const b = project(p.b);
        return { ...p, a2: a, b2: b, z: (a.z + b.z) / 2 };
      }
      if (p.kind === 'dot') {
        const c = project(p.c);
        return { ...p, c2: c, z: c.z + (p.nose ? 0.05 : 0) };
      }
      if (p.kind === 'patch') {
        const facing = camDir(p.n)[2];
        if (facing < 0.12) return null;
        const v = norm(cross(p.n, p.u));
        const pts = Array.from({ length: 14 }, (_, i) => {
          const th = (i / 14) * Math.PI * 2;
          return project(add(p.c, add(mul(p.u, Math.cos(th) * p.ru), mul(v, Math.sin(th) * p.rv))));
        });
        return { ...p, pts2: pts.map((q) => [q.x, q.y]), z: project(p.c).z + 0.14, facing };
      }
      if (p.kind === 'slab') {
        const pts = p.pts.map(project);
        return { ...p, pts2: hull(pts.map((q) => [q.x, q.y])), z: project(p.center).z };
      }
      const pts = p.pts.map(project);
      return { ...p, pts2: hull(pts.map((q) => [q.x, q.y])), z: pts.reduce((a, q) => a + q.z, 0) / pts.length - 0.3 };
    })
    .filter(Boolean)
    .sort((a, b) => a.z - b.z);

  const zs = drawn.filter((d) => d.body).map((d) => d.z);
  const zMin = Math.min(...zs);
  const zMax = Math.max(...zs);
  // How hard a piece is working right now: its strongest muscle in this
  // exercise, pulsing with the rep.
  const pulse = 0.55 + 0.45 * (j.phase ?? 0.5);
  const workOf = (ms) => (ms?.length ? Math.max(0, ...ms.map((m) => work[m] || 0)) : 0);
  const paint = (z, ms, lift = 0) => {
    const k = zMax - zMin > 1e-3 ? (z - zMin) / (zMax - zMin) : 1;
    const light = 0.6 + 0.4 * k + lift;
    const base = SKIN.map((c) => c * light);
    const w = workOf(ms);
    if (!w) return { fill: `rgb(${base.map((c) => Math.round(Math.min(255, c))).join(',')})`, w: 0 };
    const target = (w >= 1 ? PRIMARY : SECONDARY).map((c) => c * (0.72 + 0.28 * k + lift));
    const mix = w >= 1 ? 0.45 + 0.55 * pulse : 0.3 + 0.45 * w * pulse;
    const c = base.map((b0, i) => Math.round(Math.min(255, b0 + (target[i] - b0) * mix)));
    return { fill: `rgb(${c.join(',')})`, w, glow: w >= 1 && pulse > 0.75 };
  };
  const flex = 1 + 0.7 * pulse;

  return (
      <svg viewBox={`0 0 ${W} ${H}`} className="block w-full" aria-hidden>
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
          if (d.kind === 'slab' || d.kind === 'patch') {
            const pt = paint(d.z, d.m, d.kind === 'patch' ? 0.06 : -0.04);
            if (d.kind === 'patch' && !pt.w) return null;
            return <polygon key={i} points={d.pts2.map((q) => `${q[0].toFixed(1)},${q[1].toFixed(1)}`).join(' ')} fill={pt.fill} fillOpacity={d.kind === 'patch' ? Math.min(1, 0.35 + d.facing) : 1} stroke={OUTLINE} strokeWidth={d.kind === 'patch' ? 0.6 : 0.9} strokeLinejoin="round" filter={pt.glow ? 'url(#mq-glow)' : undefined} />;
          }
          if (d.kind === 'cap') {
            const pt = paint(d.z, d.m);
            const poly = capPoly(d.a2, d.b2, d.ra * S, d.rb * S, d.belly * S * (pt.w ? flex : 1), d.at);
            return <polygon key={i} points={poly.map((q) => `${q[0].toFixed(1)},${q[1].toFixed(1)}`).join(' ')} fill={pt.fill} stroke={OUTLINE} strokeWidth="0.9" strokeLinejoin="round" filter={pt.glow ? 'url(#mq-glow)' : undefined} />;
          }
          if (d.kind === 'seg') return <line key={i} x1={d.a2.x} y1={d.a2.y} x2={d.b2.x} y2={d.b2.y} stroke={d.color} strokeWidth={Math.max(1, d.w * S)} strokeLinecap="round" />;
          if (d.body) {
            const pt = paint(d.z, d.m, d.nose ? -0.15 : 0);
            return <circle key={i} cx={d.c2.x} cy={d.c2.y} r={Math.max(1, d.r * S)} fill={pt.fill} stroke={OUTLINE} strokeWidth="0.9" filter={pt.glow ? 'url(#mq-glow)' : undefined} />;
          }
          return <circle key={i} cx={d.c2.x} cy={d.c2.y} r={Math.max(1, d.r * S)} fill={d.color} stroke={d.stroke} />;
        })}
      </svg>
  );
}

export function Mannequin({ ex, height = 330 }) {
  const spec = useMemo(() => poseFor(ex), [ex]);
  const work = useMemo(() => Object.fromEntries(detailFor(ex).map(({ m, w }) => [m, w])), [ex]);
  const bounds = useMemo(() => sampleBounds(spec, ex), [spec, ex]);
  const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const [playing, setPlaying] = useState(!reduced);
  // Start from the side the main muscles are on (back 3/4 for pulls, hinges...).
  const startYaw = sideOf(ex) === 'back' ? 145 : -35;
  const [yaw, setYaw] = useState(startYaw);
  useEffect(() => {
    view.current = { yaw: startYaw, pitch: 10 };
    setYaw(startYaw);
  }, [ex]); // eslint-disable-line react-hooks/exhaustive-deps
  const [solid, setSolid] = useState(() => bodyReady());
  const [flatT, setFlatT] = useState(0.5);
  const canvas = useRef(null);
  const time = useRef(0.5);
  const view = useRef({ yaw: startYaw, pitch: 10 });
  const drag = useRef(null);
  const paint = useRef(() => {});
  const period = spec.gait === 'run' ? 0.75 : spec.gait === 'walk' || spec.gait === 'rope' ? 1.1 : spec.gait ? 1.3 : spec.loop === 'cycle' ? (2.2 * (spec.frames?.length || 3)) / 2 : spec.loop === 'wave' ? 1.8 : 2.8;

  useEffect(() => {
    if (solid) return undefined;
    let live = true;
    loadBody().then(() => live && setSolid(true)).catch(() => {});
    return () => {
      live = false;
    };
  }, [solid]);

  // Draws straight to the canvas, so an animated figure never re-renders React.
  paint.current = () => {
    const el = canvas.current;
    if (!solid || !el) {
      setFlatT(time.current);
      return;
    }
    const dpr = Math.min(2.5, window.devicePixelRatio || 1);
    const w = Math.round((el.clientWidth || 320) * dpr);
    const h = Math.round(((el.clientWidth || 320) * height * dpr) / 320);
    if (el.width !== w || el.height !== h) {
      el.width = w;
      el.height = h;
    }
    const scale = Math.min((w * 0.88) / (2 * bounds.fitR), (h * 0.86) / (bounds.fitH + bounds.fitR * 0.36));
    const ok = drawFigure(el, { p: framesAt(spec, time.current, ex), spec, ex, t: time.current, hold: handProp(ex), work, bounds: { ...bounds, c: bounds.fitC }, yaw: view.current.yaw, pitch: view.current.pitch, scale });
    if (!ok) setSolid(false);
  };

  useEffect(() => {
    paint.current();
    if (!playing) return undefined;
    let raf;
    const start = performance.now() - time.current * period * 1000;
    const tick = (now) => {
      time.current = ((((now - start) / 1000) % period) + period) % period / period;
      paint.current();
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, period, solid, ex]);

  // Glide to a picked view the short way round.
  const glide = useRef(0);
  useEffect(() => () => cancelAnimationFrame(glide.current), []);
  const turnTo = (to) => {
    cancelAnimationFrame(glide.current);
    setYaw(to);
    const from = view.current.yaw;
    const by = ((((to - from) % 360) + 540) % 360) - 180;
    const began = performance.now();
    const step = (now) => {
      const k = reduced ? 1 : Math.min(1, (now - began) / 380);
      view.current = { yaw: from + by * (1 - (1 - k) ** 3), pitch: view.current.pitch + (10 - view.current.pitch) * k };
      if (!playing) paint.current();
      if (k < 1) glide.current = requestAnimationFrame(step);
    };
    glide.current = requestAnimationFrame(step);
  };

  const onDown = (e) => {
    cancelAnimationFrame(glide.current);
    drag.current = { x: e.clientX, y: e.clientY, ...view.current };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };
  const onMove = (e) => {
    const d = drag.current;
    if (!d) return;
    view.current = { yaw: d.yaw + (e.clientX - d.x) * 0.7, pitch: Math.max(-4, Math.min(50, d.pitch + (e.clientY - d.y) * 0.25)) };
    setYaw(view.current.yaw);
    if (!playing) paint.current();
  };
  const onUp = () => (drag.current = null);

  return (
    <div className="select-none">
      <div
        className="touch-none cursor-grab active:cursor-grabbing"
        data-no-sheet-drag
        role="img"
        aria-label={`Animated figure showing ${ex.name}. Drag to rotate.`}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        {solid ? <canvas ref={canvas} className="block w-full" style={{ aspectRatio: `320 / ${height}` }} /> : <FlatFigure ex={ex} spec={spec} work={work} bounds={bounds} t={flatT} yaw={yaw} height={height} />}
      </div>
      <div className="mt-2 flex items-center gap-2">
        <div className="flex flex-1 gap-1 rounded-full bg-pill p-1">
          {VIEWS.map((v) => (
            <button key={v.label} type="button" onClick={() => turnTo(v.yaw)} className={cx('min-h-[40px] flex-1 rounded-full text-cap font-semibold', Math.abs(((yaw - v.yaw) % 360 + 360) % 360) < 1 ? 'bg-white/[0.16] text-white' : 'text-label2')}>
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
