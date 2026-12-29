import React, { useId } from 'react';
import { DETAIL } from '../lib/muscles.js';
import { FRONT, BACK } from '../data/bodyArt.js';

// Front/back anatomy map with 19 muscle regions, from real anatomy (data/bodyArt.js).
// `values[m].pct` (0-100) colors each region through `color`.
// Red (tired) -> orange -> yellow -> the app's green (ready).
const STOPS = [[0, [255, 59, 48]], [35, [255, 138, 10]], [60, [255, 204, 20]], [82, [150, 214, 62]], [100, [48, 209, 88]]];
export const recoveryColor = (pct) => {
  const p = Math.max(0, Math.min(100, Number(pct) || 0));
  const i = Math.max(1, STOPS.findIndex(([at]) => p <= at));
  const [a, from] = STOPS[i - 1];
  const [b, to] = STOPS[i];
  return `rgb(${from.map((c, k) => Math.round(c + ((to[k] - c) * (p - a)) / (b - a))).join(',')})`;
};
// This-week map: grey (nothing yet) -> blue -> green (target hit) -> gold (over).
export const weekColor = (pct) => {
  const p = Math.max(0, pct);
  if (p < 0.05) return 'hsl(230, 8%, 34%)';
  if (p < 1) return `hsl(${Math.round(215 - p * 80)}, ${Math.round(55 + p * 20)}%, ${Math.round(42 + p * 6)}%)`;
  return p >= 1.3 ? 'hsl(44, 92%, 54%)' : 'hsl(135, 70%, 47%)';
};

// One muscle can be several shapes (the calf is four), so group them: a tap,
// the highlight and the label belong to the whole muscle.
const group = ({ parts }) => {
  const by = {};
  for (const [m, d] of parts) by[m] = (by[m] || '') + d;
  return Object.entries(by);
};
const ART = { front: { ...FRONT, muscles: group(FRONT) }, back: { ...BACK, muscles: group(BACK) } };
const W = 400.3;
const FLIP = `translate(${W} 0) scale(-1 1)`;

const Figure = React.memo(function Figure({ view, values, color, onPick, selected, h, label }) {
  const art = ART[view];
  const id = useId().replace(/:/g, '');
  return (
    <svg viewBox={`0 0 ${W} 1000`} style={{ height: h, width: 'auto', maxWidth: '100%', overflow: 'visible' }} role="img" aria-label={view === 'front' ? 'Front muscles' : 'Back muscles'}>
      <defs>
        <linearGradient id={`${id}s`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#4a4e5a" />
          <stop offset="1" stopColor="#2a2d36" />
        </linearGradient>
        {/* Light from above, laid over every muscle so it looks rounded. */}
        <linearGradient id={`${id}l`} x1="0.2" x2="0.65" y1="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.34" />
          <stop offset="0.42" stopColor="#fff" stopOpacity="0.04" />
          <stop offset="1" stopColor="#000" stopOpacity="0.42" />
        </linearGradient>
      </defs>
      <path d={art.outline} fill="#1d2028" stroke="rgba(150,175,220,0.35)" strokeWidth="3" />
      {[false, true].map((mir) => (
        <g key={String(mir)} transform={mir ? FLIP : undefined}>
          {art.rest.map((d, i) => (
            <path key={i} d={d} fill={`url(#${id}s)`} />
          ))}
          {art.muscles.map(([m, d]) => {
            const v = values[m]?.pct ?? 100;
            const sel = selected === m;
            return (
              <g key={m} opacity={selected && !sel ? 0.38 : 1} onClick={onPick ? () => onPick(m) : undefined} style={{ cursor: onPick ? 'pointer' : 'default', transition: 'opacity .2s' }}>
                <title>{`${DETAIL[m]?.label || m}: ${label(v)}`}</title>
                {/* An unseen wide edge makes thin muscles easier to tap. */}
                {onPick && <path d={d} fill="none" stroke="transparent" strokeWidth="16" pointerEvents="stroke" />}
                <path d={d} fill={color(v)} stroke={sel ? '#fff' : '#12141a'} strokeWidth={sel ? 5 : 1.6} strokeLinejoin="round" style={{ transition: 'fill .4s' }} />
              </g>
            );
          })}
          <g pointerEvents="none">
            {art.parts.map(([m, d], i) => (
              <path key={i} d={d} fill={`url(#${id}l)`} opacity={selected && selected !== m ? 0.4 : 1} />
            ))}
          </g>
        </g>
      ))}
    </svg>
  );
});

export function BodyMap({ rec, values, color = recoveryColor, onPick, selected, height = 300, label = (v) => `${v}% recovered` }) {
  const vals = values || rec || {};
  return (
    <div className="grid grid-cols-2 gap-2">
      {['front', 'back'].map((v) => (
        <div key={v} className="flex flex-col items-center">
          <Figure view={v} values={vals} color={color} onPick={onPick} selected={selected} h={height} label={label} />
          <span className="text-cap text-label3">{v === 'front' ? 'Front' : 'Back'}</span>
        </div>
      ))}
    </div>
  );
}

// Small static map that lights up the muscles an exercise works.
export function TargetMap({ work, height = 210 }) {
  const values = {};
  for (const { m, w } of work) values[m] = { pct: w };
  const color = (w) => (w >= 1 ? 'rgb(255,159,10)' : w > 0.3 ? 'rgb(10,132,255)' : w > 0 ? 'rgba(10,132,255,0.55)' : '#3b3f4a');
  for (const m of Object.keys(DETAIL)) values[m] ||= { pct: 0 };
  return <BodyMap values={values} color={color} height={height} label={(v) => (v >= 1 ? 'main muscle' : v > 0 ? 'helper' : 'not worked')} />;
}
