import React from 'react';

// Front/back muscle map colored by recovery (red = fatigued, green = fresh).
export const recoveryColor = (pct) => `hsl(${Math.round((Math.max(0, Math.min(100, pct)) / 100) * 135)}, 72%, 52%)`;

const FRONT = [
  { m: 'shoulders', d: 'M27 37c-5 1-8 5-8 10 3-1 7-2 10-4zM73 37c5 1 8 5 8 10-3-1-7-2-10-4z' },
  { m: 'chest', d: 'M31 41c5-3 14-3 18-1v13c-6 2-13 1-18-3-2-3-2-6 0-9zM69 41c-5-3-14-3-18-1v13c6 2 13 1 18-3 2-3 2-6 0-9z' },
  { m: 'biceps', d: 'M19 50c-2 6-3 12-2 18 3 1 6 0 7-2 1-6 1-11-1-16zM81 50c2 6 3 12 2 18-3 1-6 0-7-2-1-6-1-11 1-16z' },
  { m: 'core', d: 'M38 56c4 2 20 2 24 0l-1 30c-6 4-16 4-22 0z' },
  { m: 'quads', d: 'M36 94c4-2 9-1 12 2l-1 30c-3 3-7 3-10 0-2-11-3-21-1-32zM64 94c-4-2-9-1-12 2l1 30c3 3 7 3 10 0 2-11 3-21 1-32z' },
  { m: 'calves', d: 'M38 136c3-2 6-2 8 0l-1 24c-2 2-4 2-6 0-1-8-2-16-1-24zM62 136c-3-2-6-2-8 0l1 24c2 2 4 2 6 0 1-8 2-16 1-24z' },
];
const BACK = [
  { m: 'shoulders', d: 'M27 37c-5 1-8 5-8 10 3-1 7-2 10-4zM73 37c5 1 8 5 8 10-3-1-7-2-10-4z' },
  { m: 'back', d: 'M33 39c6-4 28-4 34 0 1 9-1 20-5 28-4 6-20 6-24 0-4-8-6-19-5-28zM40 70c4 3 16 3 20 0l-1 14c-5 3-13 3-18 0z' },
  { m: 'triceps', d: 'M19 50c-2 6-3 12-2 18 3 1 6 0 7-2 1-6 1-11-1-16zM81 50c2 6 3 12 2 18-3 1-6 0-7-2-1-6-1-11 1-16z' },
  { m: 'glutes', d: 'M37 86c5-2 11-1 13 2v12c-4 3-10 3-13 0-2-4-2-10 0-14zM63 86c-5-2-11-1-13 2v12c4 3 10 3 13 0 2-4 2-10 0-14z' },
  { m: 'hamstrings', d: 'M37 104c4-1 8 0 10 2l-1 22c-3 3-6 3-8 0-2-8-2-16-1-24zM63 104c-4-1-8 0-10 2l1 22c3 3 6 3 8 0 2-8 2-16 1-24z' },
  { m: 'calves', d: 'M38 134c3-2 6-2 8 0 1 9 0 17-2 26-2 1-3 1-4 0-2-9-3-17-2-26zM62 134c-3-2-6-2-8 0-1 9 0 17 2 26 2 1 3 1 4 0 2-9 3-17 2-26z' },
];
const SILHOUETTE =
  'M50 6c6 0 10 5 10 11s-4 11-10 11-10-5-10-11 4-11 10-11zM44 29h12l2 6c8 1 17 3 21 8 4 9 6 20 6 30l-2 22-5 1-2-21-4-14-1 30c3 12 4 26 2 40l-1 30-3 4h-7l-1-34-2-30h-2l-2 30-1 34h-7l-3-4-1-30c-2-14-1-28 2-40l-1-30-4 14-2 21-5-1-2-22c0-10 2-21 6-30 4-5 13-7 21-8z';

function Figure({ parts, rec, label, onPick, selected, h }) {
  return (
    <svg viewBox="0 0 100 172" style={{ height: h, width: 'auto', maxWidth: '100%' }} role="img" aria-label={label}>
      <path d={SILHOUETTE} fill="rgba(255,255,255,0.07)" stroke="rgba(255,255,255,0.12)" strokeWidth="0.6" />
      {parts.map((p) => {
        const pct = rec[p.m]?.pct ?? 100;
        return (
          <path
            key={p.m}
            d={p.d}
            fill={recoveryColor(pct)}
            fillOpacity={selected && selected !== p.m ? 0.35 : 0.85}
            stroke={selected === p.m ? '#fff' : 'rgba(0,0,0,0.25)'}
            strokeWidth={selected === p.m ? 1.2 : 0.5}
            onClick={onPick ? () => onPick(p.m) : undefined}
            style={{ cursor: onPick ? 'pointer' : 'default' }}
          >
            <title>{`${p.m}: ${pct}% recovered`}</title>
          </path>
        );
      })}
    </svg>
  );
}

export function BodyMap({ rec, onPick, selected, height = 210 }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      <div className="flex flex-col items-center">
        <Figure parts={FRONT} rec={rec} label="Front muscles recovery" onPick={onPick} selected={selected} h={height} />
        <span className="text-cap text-label3">Front</span>
      </div>
      <div className="flex flex-col items-center">
        <Figure parts={BACK} rec={rec} label="Back muscles recovery" onPick={onPick} selected={selected} h={height} />
        <span className="text-cap text-label3">Back</span>
      </div>
    </div>
  );
}
