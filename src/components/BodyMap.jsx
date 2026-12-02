import React from 'react';
import { DETAIL } from '../lib/muscles.js';

// Front/back anatomy map with 19 muscle regions (Fitbod-style). Each shape is
// drawn once for the figure's right half and mirrored for the left.
// `values[m].pct` (0-100) colors each region through `color`.
export const recoveryColor = (pct) => `hsl(${Math.round((Math.max(0, Math.min(100, pct)) / 100) * 135)}, 74%, 50%)`;
// This-week map: grey (nothing yet) -> blue -> green (target hit) -> gold (over).
export const weekColor = (pct) => {
  const p = Math.max(0, pct);
  if (p < 0.05) return 'hsl(230, 8%, 34%)';
  if (p < 1) return `hsl(${Math.round(215 - p * 80)}, ${Math.round(55 + p * 20)}%, ${Math.round(42 + p * 6)}%)`;
  return p >= 1.3 ? 'hsl(44, 92%, 54%)' : 'hsl(135, 70%, 47%)';
};

// ---------- body outline (right half, x >= 50) ----------
const BODY_FRONT = [
  // neck + torso
  'M50 24.5h4.2c.4 2.6 1.2 4.4 3.2 5.4 3.6 1.4 7.6 1.6 10.4 3 3 1.6 4.4 4.4 4.6 8.2l.3 6.2c-.8 4.6-2.4 8.6-3.5 12.6-.6 5.4-1.6 10.4-2.4 15.4.4 4.2 2 8.2 3.2 12.6 1 3.8.8 7.6-.4 10.8L50 102z',
  // arm
  'M66.6 33.4c4.8.4 9 2.8 10.4 8 .9 3.6.8 7.2 1 10.4 1 2.6 1.8 6.4 2 10.4.2 2.8 0 5.6.5 7.4 2.2 3.6 3.6 9 4 14.6.3 5 .1 10.4-.3 15l.9 3.2c.6 2.6.5 5.4-.6 7.6-1.2 2-3.4 2-4.3.4-.8-1.6-1-4.6-.8-7.4l-.2-3.4c-1.6-4.8-3.6-10.2-4.6-15.2-.5-2.8-.6-5.4-.9-7.6-1.6-2.6-2.6-6.2-3.2-10.2l-.6-6.4c-1-4.4-1.6-10.6-2.4-14.2z',
  // leg
  'M50 101.5c5.4.2 12.6-.6 18.6-4.2 2.2 4.6 2.6 10.6 2 16.8-.6 6.4-1.6 13.4-2.8 19.8-.6 3.2-.8 6.4-1.6 9.2.4 2.4 1 4.8 1.4 7.4.8 6 .4 12-.6 17.8-.8 4.8-1.6 10-1.8 15.2l.4 2.4c1.4 1.6 2.4 3.6 2.2 4.8-.2 1-1.4 1.2-3.2 1.2h-7.4c-1.4 0-2-1-1.8-2.4l.4-3.6c-.4-5.4-1-11-1.4-16.4-.4-5.4-.2-11 .4-16.2-.6-3-1.4-6-1.6-9.2-1.4-9-2.4-18.6-2.8-27.6z',
];
const BODY_BACK = BODY_FRONT;

// ---------- muscle regions (right half) ----------
const FRONT = [
  { m: 'traps', d: 'M54.4 27.8c.8 1.4 2 2.4 4 3.2l7.6 2.2c-3.4.6-7.2.4-10-.4-1.4-.6-2-2.4-1.6-5z' },
  { m: 'chest', d: 'M50.6 35.4c3-.8 6.2-1.4 9.2-.8 2.6.6 4.8 2.8 6.6 5.4 1.8 2.6 3 5.8 3.4 9.4-1 2.4-2.8 4.2-5.2 5.2-3.6 1.4-7.8 1.6-11.6.8-1.2-.4-2.2-1-2.4-1.8z' },
  { m: 'frontDelts', d: 'M60.4 33.6c3.4-.6 6.8-.4 9 .8 1.6 1.8 2.2 5 2.2 8.4-.2 3.8-.6 7.2-1.4 10.2-1.2-3.8-3-7.6-5.4-10.6-1.4-1.8-3-3.4-4.4-4.6-.8-1.8-.8-3.2 0-4.2z' },
  { m: 'sideDelts', d: 'M70.2 34.8c3.8 1 6.4 3.6 7.2 7.6.6 3 .4 6.4-.4 9.4-1.2 1.8-3 3-5.4 3.6.6-3.6 1-7.4.8-11-.2-3.4-.8-6.8-2.2-9.6z' },
  { m: 'biceps', d: 'M71.4 56.2c2.6-.8 5-.4 6.4 1.2 1.4 2.6 2.2 6 2.2 9.4 0 2.4-.6 4.4-1.8 5.6-1.6.6-3.4.2-4.4-1-1.6-2.8-2.6-6.4-2.8-10.2-.2-2 0-3.8.4-5z' },
  { m: 'forearms', d: 'M75.8 74.4c2.4-.2 4.4.8 5.4 2.6 1.6 3.6 2.6 8.2 3 12.8.2 3.4 0 6.8-.4 10l-2.6.4c-1.4-4-3-8.2-4.2-12.6-.8-3.2-1.6-6.6-1.8-9.4-.2-1.6.2-3 .6-3.8z' },
  { m: 'abs', d: 'M50.6 57.2c2.8 0 5.6-.4 7.8-1.2.8 4 1 8.6 1 13.2s-.2 9.4-.8 14c-.8 4.4-2.6 8.4-4.8 11.4-1.2 1.4-2.2 2.2-3.2 2.6z' },
  { m: 'obliques', d: 'M60.2 56.6c2.8-.8 5.2-1.8 7.2-3.4.4 3.6-.2 7.6-1.2 11.4-1 3.8-1.6 7.8-1.6 11.6.2 3.6 1 7.2 1.6 10.6-2.2.6-4.4 0-6.2-1.4.4-4.6.8-9.6.8-14.6 0-4.8-.2-9.6-.6-14.2z' },
  { m: 'abductors', d: 'M65.6 89.6c1.6.8 2.8 2.6 3.4 5.2.4 2.2.2 4.6-.4 6.6-1.4 1-3 1.4-4.6 1.2-.6-2.6-.4-5.4.2-8 .4-1.8.8-3.6 1.4-5z' },
  { m: 'quads', d: 'M57 102.6c3.8-.6 7.6-2 10.8-4 1.8 4 2.2 9 1.8 14.2-.4 6.6-1.4 13.4-2.8 19.6-.6 2.8-1.2 5.6-2.4 7.6-1.8 1.2-4 1.4-6 .8-1.4-.6-2.2-2-2.6-3.6-.8-5.4-1.2-11-1.2-16.6 0-6.2.8-12.4 2.4-18z' },
  { m: 'adductors', d: 'M51 102.2c1.6.2 3.4.4 5 .6-1.4 4.6-2.2 9.6-2.4 14.6-.2 4 0 8 .4 11.8-1.4-2.4-2.4-6-2.8-10-.4-5.6-.4-11.4-.2-17z' },
  { m: 'calves', d: 'M63.4 146.4c2.4 2 3.8 5.4 4 9.2.2 4.6-.6 9-2 12.8-.6 1.6-1.4 2.8-2.4 3.6-1-3-1.4-6.4-1.2-9.8.2-5.6.6-10.6 1.6-15.8z M57.2 147c2 1.6 3.2 4.4 3.6 7.8.4 5 .2 10-.8 14.6-1.6-1.2-2.6-3.4-3-6-.6-4.4-.4-9.8.2-16.4z' },
];

const BACK = [
  { m: 'traps', d: 'M50.6 24.6h3.6c.6 2.2 1.8 4 3.8 5 3 1.4 6.6 2.2 9.6 3.6-2.6 1.2-5.4 2.4-7.6 4.2-2.6 2.2-4.8 5-6.4 8.2-1.2 2.6-2.2 5.6-3 8.6z' },
  { m: 'rearDelts', d: 'M66.6 33.6c3.8-.2 7.4 1.2 9.4 3.8 1.2 1.8 1.6 3.8 1.6 5.8-2.8.4-5.6-.2-8-1.4-2-1.2-3.6-2.8-4.6-4.8-.4-1.4.2-2.8 1.6-3.4z' },
  { m: 'sideDelts', d: 'M77.6 44.2c.2 2.6-.2 5.4-1.4 7.8-1.2 1.6-2.8 2.6-4.6 3.2-.4-3.2-1.2-6.4-2.6-9.2 2.6 1 5.6 1.4 8.6-1.8z' },
  { m: 'upperBack', d: 'M54 45.4c1.8-3.2 4.4-5.8 7.4-7.6 1.6-.8 3.4-1.4 5-1.6 1.2 2.4 2 5.2 2 8 0 2.4-.4 4.6-1.2 6.6-3.6 1.4-7.6 2-11.6 1.6-1-.2-1.6-.8-1.8-1.6-.2-1.8 0-3.6.2-5.4z' },
  { m: 'lats', d: 'M53.4 55.2c4.6.2 9.4-.6 13.8-2.4 1.2 3 1.4 6.4.8 10-.8 4.4-2.6 8.6-5 12.4-2.4 3.6-5.2 6.6-8.4 9-.6-3.2-.8-6.8-.8-10.4 0-6.2-.2-12.4-.4-18.6z' },
  { m: 'lowerBack', d: 'M50.6 60.4c.8.6 1.6 1 2.4 1.2.2 6.4.2 12.8.6 19 .2 3.6.8 7 1.8 10.2-1.4.8-3.2 1.2-4.8 1.2z' },
  { m: 'triceps', d: 'M70 45.6c2.8.4 5.4 1.6 7 3.8 1.4 2.4 2 5.4 2.2 8.6.2 3.6 0 7.4-.8 10.6-.6 2-1.6 3.8-3 4.6-1.4-1.4-2.6-3.6-3.4-6-1.2-3.8-2-8-2.2-12.2-.2-3.4 0-6.6.2-9.4z' },
  { m: 'forearms', d: 'M75.6 74.8c2.6-.4 4.8.6 6 2.4 1.6 3.6 2.4 8.2 2.6 12.8.2 3.4 0 6.8-.4 10l-2.6.4c-1.6-4-3.2-8.2-4.4-12.6-.8-3.2-1.6-6.6-1.8-9.4 0-1.6.2-2.8.6-3.6z' },
  { m: 'abductors', d: 'M58.6 88.6c2.8-1.6 6-2 8.6-1.2 1.2 1.6 1.8 3.6 1.8 5.8-2.6-1.4-5.4-2.2-8.4-2.4-1.4-.2-2.2-.8-2-2.2z' },
  { m: 'glutes', d: 'M50.6 93.4c3.8-1.8 8.2-2.4 12.4-1.6 2.6.6 4.6 2 5.8 4 .8 2.4.8 5.2 0 7.8-.8 2.8-2.6 5.2-5 6.6-2.8 1.4-6 1.8-9.2 1.4-1.4-.2-2.8-.6-4-1.2z' },
  { m: 'adductors', d: 'M51 113.2c1 .6 2.2 1 3.4 1.2-.4 4.6-.4 9.2.4 13.6.4 2 1 3.8 1.6 5.4-2-1.8-3.6-4.6-4.4-8-1-4-1.2-8.2-1-12.2z' },
  { m: 'hamstrings', d: 'M55.6 114.6c4 .2 8.2-.6 11.8-2.4.6 5.6.4 11.4-.6 17-.6 3.4-1.4 6.8-2.6 9.6-1.4.8-3 1.2-4.6 1-1-.2-1.8-1-2.2-2-1.4-4-2.2-8.4-2.4-12.8-.2-3.6.2-7 .6-10.4z' },
  { m: 'calves', d: 'M57.4 146.8c2-1.2 4.2-1.8 6.4-1.2 2.4 1.4 3.6 4.4 4 7.8.4 4.4-.4 8.8-2 12.6-1 2.2-2.4 4-4 5.2-1.4-.4-2.4-1.6-3-3.2-1.4-3.6-2-7.6-2-11.6 0-3.4.2-6.6.6-9.6z' },
];

// Faint fiber lines that make the shapes read as muscles, not blobs.
const DETAIL_FRONT = 'M52 41c4-1 9 0 14 4M52 46c4 0 9 1 13 3M51 63.5h7.4M51 70.5h7.8M51 77.5h7.6M59 104c-.6 10 0 22 2 33M64 102c1 9 1.2 20-.4 31M70.6 42.6c-1.6 3-3 6-3.6 9.4';
const DETAIL_BACK = 'M58 40c2 3 3.2 6.4 3.6 10M54.6 60c3 6 5 13 5.6 20M60 98c-1 4-1 8 0 11M60 116c.4 7 1.4 14 3 21M61 150c.4 6 .2 12-1 18';

function Half({ parts, values, color, onPick, selected, mirror, label }) {
  return (
    <g transform={mirror ? 'translate(100 0) scale(-1 1)' : undefined}>
      {parts.map((p) => {
        const v = values[p.m]?.pct ?? 100;
        const sel = selected === p.m;
        return (
          <path
            key={p.m + p.d.length}
            d={p.d}
            fill={color(v)}
            fillOpacity={selected && !sel ? 0.4 : 0.92}
            stroke={sel ? '#fff' : 'rgba(0,0,0,0.45)'}
            strokeWidth={sel ? 1 : 0.35}
            strokeLinejoin="round"
            onClick={onPick ? () => onPick(p.m) : undefined}
            style={{ cursor: onPick ? 'pointer' : 'default', transition: 'fill .4s, fill-opacity .2s' }}
          >
            <title>{`${DETAIL[p.m]?.label || p.m}: ${label(v)}`}</title>
          </path>
        );
      })}
    </g>
  );
}

function Figure({ view, values, color, onPick, selected, h, label }) {
  const front = view === 'front';
  const parts = front ? FRONT : BACK;
  const outline = front ? BODY_FRONT : BODY_BACK;
  return (
    <svg viewBox="13 0 74 202" style={{ height: h, width: 'auto', maxWidth: '100%' }} role="img" aria-label={front ? 'Front muscles' : 'Back muscles'}>
      <defs>
        <linearGradient id={`bm-skin-${view}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="rgba(255,255,255,0.13)" />
          <stop offset="1" stopColor="rgba(255,255,255,0.06)" />
        </linearGradient>
      </defs>
      {[false, true].map((mir) => (
        <g key={String(mir)} transform={mir ? 'translate(100 0) scale(-1 1)' : undefined} fill={`url(#bm-skin-${view})`}>
          {outline.map((d) => (
            <path key={d.length} d={d} />
          ))}
        </g>
      ))}
      <ellipse cx="50" cy="14.6" rx="8.4" ry="10.2" fill={`url(#bm-skin-${view})`} />
      {!front && <path d="M50 26v66" stroke="rgba(0,0,0,0.35)" strokeWidth="0.6" />}
      <Half parts={parts} values={values} color={color} onPick={onPick} selected={selected} label={label} />
      <Half parts={parts} values={values} color={color} onPick={onPick} selected={selected} label={label} mirror />
      {[false, true].map((mir) => (
        <path key={String(mir)} d={front ? DETAIL_FRONT : DETAIL_BACK} transform={mir ? 'translate(100 0) scale(-1 1)' : undefined} fill="none" stroke="rgba(0,0,0,0.28)" strokeWidth="0.45" strokeLinecap="round" pointerEvents="none" />
      ))}
    </svg>
  );
}

export function BodyMap({ rec, values, color = recoveryColor, onPick, selected, height = 230, label = (v) => `${v}% recovered` }) {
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
export function TargetMap({ work, height = 150 }) {
  const values = {};
  for (const { m, w } of work) values[m] = { pct: w };
  const color = (w) => (w >= 1 ? 'rgb(255,159,10)' : w > 0.3 ? 'rgb(10,132,255)' : w > 0 ? 'rgba(10,132,255,0.55)' : 'rgba(255,255,255,0.07)');
  for (const m of Object.keys(DETAIL)) values[m] ||= { pct: 0 };
  return <BodyMap values={values} color={color} height={height} label={(v) => (v >= 1 ? 'main muscle' : v > 0 ? 'helper' : 'not worked')} />;
}
