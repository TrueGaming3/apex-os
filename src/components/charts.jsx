import React, { useId } from 'react';
import { addDays, parseKey, todayKey, weekStartKey, fmt } from '../lib/util.js';

// ---------- contribution grid (weeks as columns, Mon..Sun as rows) ----------

export function ContributionGrid({ valueFor, weeks = 12, color = '48,209,88', endKey = todayKey(), label = 'Activity grid', cell = 'auto', onPick }) {
  const lastWeek = weekStartKey(endKey);
  const firstWeek = addDays(lastWeek, -7 * (weeks - 1));
  const cols = [];
  for (let w = 0; w < weeks; w++) {
    const col = [];
    for (let d = 0; d < 7; d++) {
      const k = addDays(firstWeek, w * 7 + d);
      col.push(k);
    }
    cols.push(col);
  }
  const months = cols.map((col, i) => {
    const m = parseKey(col[0]).getMonth();
    const prev = i ? parseKey(cols[i - 1][0]).getMonth() : -1;
    return m !== prev ? parseKey(col[0]).toLocaleString('en-US', { month: 'short' }) : '';
  });
  return (
    <div role="img" aria-label={label} className="w-full">
      <div className="grid gap-[3px]" style={{ gridTemplateColumns: `repeat(${weeks}, minmax(0, 1fr))` }}>
        {months.map((m, i) => (
          <span key={i} className="h-4 overflow-visible whitespace-nowrap text-[10px] leading-4 text-label3">
            {m}
          </span>
        ))}
        {Array.from({ length: 7 }).map((_, row) =>
          cols.map((col, ci) => {
            const k = col[row];
            const future = k > endKey;
            const v = future ? null : valueFor(k);
            const a = v == null ? 0 : Math.max(0, Math.min(1, v));
            const bg = future ? 'transparent' : a === 0 ? 'rgba(255,255,255,0.07)' : `rgba(${color},${0.22 + a * 0.78})`;
            const Tag = onPick && !future ? 'button' : 'span';
            return (
              <Tag
                key={`${row}-${ci}`}
                type={Tag === 'button' ? 'button' : undefined}
                onClick={Tag === 'button' ? () => onPick(k) : undefined}
                aria-label={Tag === 'button' ? `${k}: ${Math.round(a * 100)}%` : undefined}
                className="aspect-square w-full rounded-[3px]"
                style={{ background: bg, outline: k === endKey ? '1.5px solid rgba(255,255,255,0.7)' : 'none', outlineOffset: '1px', gridRow: row + 2, gridColumn: ci + 1, maxWidth: cell === 'auto' ? undefined : cell }}
              />
            );
          }),
        )}
      </div>
    </div>
  );
}

// ---------- line chart ----------

export function LineChart({ data, avgData, color = '#0A84FF', avgColor = '#FFFFFF', height = 150, yFmt = (v) => fmt(v, 1), label = 'Line chart', goal }) {
  const id = useId().replace(/:/g, '');
  const W = 340;
  const H = height;
  const pad = { l: 34, r: 10, t: 12, b: 22 };
  const pts = data.filter((d) => d.y != null);
  if (pts.length < 2) return <p className="py-6 text-center text-foot text-label2">Log at least 2 days to see a trend.</p>;
  const all = [...pts.map((p) => p.y), ...(avgData || []).filter((d) => d.y != null).map((d) => d.y), ...(goal != null ? [goal] : [])];
  let min = Math.min(...all);
  let max = Math.max(...all);
  if (max - min < 1e-9) {
    max += 1;
    min -= 1;
  }
  const span = max - min;
  min -= span * 0.12;
  max += span * 0.12;
  const n = data.length;
  const x = (i) => pad.l + (i / Math.max(1, n - 1)) * (W - pad.l - pad.r);
  const y = (v) => pad.t + (1 - (v - min) / (max - min)) * (H - pad.t - pad.b);
  const path = (arr) => {
    let d = '';
    arr.forEach((p, i) => {
      if (p.y == null) return;
      d += `${d ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.y).toFixed(1)}`;
    });
    return d;
  };
  const line = path(data);
  const firstIdx = data.findIndex((d) => d.y != null);
  const lastIdx = data.length - 1 - [...data].reverse().findIndex((d) => d.y != null);
  const area = `${line}L${x(lastIdx).toFixed(1)},${H - pad.b}L${x(firstIdx).toFixed(1)},${H - pad.b}Z`;
  const ticks = [max - (max - min) * 0.12, (max + min) / 2, min + (max - min) * 0.12];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={label}>
      <defs>
        <linearGradient id={`g${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.28" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      {ticks.map((t, i) => (
        <g key={i}>
          <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke="rgba(255,255,255,0.07)" />
          <text x={pad.l - 6} y={y(t) + 4} textAnchor="end" fontSize="10" fill="rgba(235,235,245,0.45)" className="tabular-nums">
            {yFmt(t)}
          </text>
        </g>
      ))}
      {goal != null && <line x1={pad.l} x2={W - pad.r} y1={y(goal)} y2={y(goal)} stroke="#30D158" strokeDasharray="4 4" strokeOpacity="0.7" />}
      <path d={area} fill={`url(#g${id})`} />
      <path d={line} fill="none" stroke={color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" opacity={avgData ? 0.55 : 1} />
      {avgData && <path d={path(avgData)} fill="none" stroke={avgColor} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />}
      <circle cx={x(lastIdx)} cy={y(data[lastIdx].y)} r="4" fill={color} stroke="#050507" strokeWidth="2" />
      <text x={pad.l} y={H - 6} fontSize="10" fill="rgba(235,235,245,0.45)">
        {data[0].label}
      </text>
      <text x={W - pad.r} y={H - 6} fontSize="10" textAnchor="end" fill="rgba(235,235,245,0.45)">
        {data[n - 1].label}
      </text>
    </svg>
  );
}

// ---------- bar chart ----------

export function BarChart({ data, color = '#30D158', height = 140, goal, yFmt = (v) => fmt(v), label = 'Bar chart', highlightLast = true }) {
  const W = 340;
  const H = height;
  const pad = { l: 34, r: 6, t: 10, b: 20 };
  const max = Math.max(1, goal || 0, ...data.map((d) => d.value || 0)) * 1.1;
  const bw = (W - pad.l - pad.r) / data.length;
  const y = (v) => pad.t + (1 - v / max) * (H - pad.t - pad.b);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={label}>
      {[max * 0.5, max * 0.95].map((t, i) => (
        <g key={i}>
          <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke="rgba(255,255,255,0.07)" />
          <text x={pad.l - 6} y={y(t) + 4} textAnchor="end" fontSize="10" fill="rgba(235,235,245,0.45)">
            {yFmt(t)}
          </text>
        </g>
      ))}
      {goal != null && <line x1={pad.l} x2={W - pad.r} y1={y(goal)} y2={y(goal)} stroke="#FFFFFF" strokeOpacity="0.5" strokeDasharray="4 4" />}
      {data.map((d, i) => {
        const v = d.value || 0;
        const h = H - pad.b - y(v);
        const last = highlightLast && i === data.length - 1;
        return (
          <g key={i}>
            <rect x={pad.l + i * bw + bw * 0.18} y={y(v)} width={bw * 0.64} height={Math.max(0, h)} rx={Math.min(4, bw * 0.3)} fill={color} opacity={last ? 1 : goal != null && v >= goal ? 0.9 : 0.55} />
            {(data.length <= 14 || i % Math.ceil(data.length / 10) === 0) && (
              <text x={pad.l + i * bw + bw / 2} y={H - 6} fontSize="9.5" textAnchor="middle" fill="rgba(235,235,245,0.45)">
                {d.label}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );
}

export function movingAverage(values, window = 7) {
  return values.map((_, i) => {
    const slice = values.slice(Math.max(0, i - window + 1), i + 1).filter((v) => v != null);
    return slice.length ? slice.reduce((a, b) => a + b, 0) / slice.length : null;
  });
}
