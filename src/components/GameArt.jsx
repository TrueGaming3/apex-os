// Artwork for Game mode, drawn for APEX as inline SVG (works offline, no
// licenses): rank emblems, the weekly bosses, badge medals, coins and the burst
// behind celebrations.
import React, { useId } from 'react';
import { rankFor } from '../lib/game.js';

const useIds = () => useId().replace(/:/g, '');
const Lin = ({ id, stops, x1 = 0, y1 = 0, x2 = 0, y2 = 1 }) => (
  <linearGradient id={id} x1={x1} y1={y1} x2={x2} y2={y2}>
    {stops.map(([o, c, a]) => (
      <stop key={o} offset={o} stopColor={c} stopOpacity={a ?? 1} />
    ))}
  </linearGradient>
);
const Rad = ({ id, stops, cx = 0.5, cy = 0.5, r = 0.5 }) => (
  <radialGradient id={id} cx={cx} cy={cy} r={r}>
    {stops.map(([o, c, a]) => (
      <stop key={o} offset={o} stopColor={c} stopOpacity={a ?? 1} />
    ))}
  </radialGradient>
);

// ---------- rank emblems ----------
// Each rank keeps its color and gains a richer frame: plain steel, then studs,
// a star, wings, laurels and wings, and a crown at the top.
const METAL = [
  { hi: '#e9edf5', mid: '#9aa1ae', lo: '#4d535f', core: ['#5b616d', '#23262d'] },
  { hi: '#c9ffd6', mid: '#30D158', lo: '#0c5a26', core: ['#1f8a44', '#062a13'] },
  { hi: '#cfe7ff', mid: '#2f97ff', lo: '#073e86', core: ['#1467c8', '#04152f'] },
  { hi: '#f1d6ff', mid: '#BF5AF2', lo: '#4f1673', core: ['#7a2aa6', '#1e0730'] },
  { hi: '#fff0c2', mid: '#FF9F0A', lo: '#7c3f00', core: ['#c26a00', '#2f1500'] },
  { hi: '#ffd9c9', mid: '#FF453A', lo: '#7a0d10', core: ['#c01f22', '#2c0406'] },
];
const SHIELD = 'M50 8 L87 20 V55 C87 80 70 96 50 106 C30 96 13 80 13 55 V20 Z';
const INNER = 'M50 18 L78 27 V55 C78 74 65 87 50 95 C35 87 22 74 22 55 V27 Z';
const WING = 'M14 34 C2 30 -10 20 -16 8 C-17 24 -13 34 -5 41 C-12 41 -17 39 -21 36 C-19 48 -11 55 0 57 C-6 60 -11 60 -15 59 C-10 69 1 73 14 70 Z';
const LAUREL = [[-3, 84, 20], [4, 95, 38], [15, 104, 55], [28, 110, 72]];

export function RankEmblem({ level, size = 56, glow = false }) {
  const r = rankFor(level);
  const id = useIds();
  const m = METAL[r.index] || METAL[0];
  const wide = r.index >= 3;
  const box = wide ? '-24 -8 148 124' : '4 0 92 112';
  return (
    <div className="relative grid shrink-0 place-items-center" style={{ width: size, height: size * 1.12 }} role="img" aria-label={`Level ${level}, ${r.name}`}>
      <svg viewBox={box} className="absolute" style={{ width: wide ? size * 1.26 : size, height: 'auto', maxWidth: 'none', overflow: 'visible', filter: glow ? `drop-shadow(0 0 ${size * 0.12}px ${r.color}99)` : undefined }} aria-hidden>
        <defs>
          <Lin id={`${id}m`} x2={1} stops={[[0, m.hi], [0.35, m.mid], [0.6, m.lo], [0.8, m.mid], [1, m.hi]]} />
          <Rad id={`${id}c`} cy={0.3} r={0.8} stops={[[0, m.core[0]], [1, m.core[1]]]} />
          <Lin id={`${id}w`} stops={[[0, '#ffffff'], [0.45, m.hi], [1, m.mid]]} />
          <Lin id={`${id}g`} stops={[[0, '#fff3b0'], [0.5, '#FFD60A'], [1, '#b36b00']]} />
        </defs>
        {wide && [false, true].map((f) => <path key={String(f)} d={WING} transform={f ? 'translate(100 0) scale(-1 1)' : undefined} fill={`url(#${id}w)`} stroke={m.lo} strokeWidth="1.5" strokeLinejoin="round" />)}
        {r.index >= 4 && [false, true].map((f) => (
          <g key={String(f)} transform={f ? 'translate(100 0) scale(-1 1)' : undefined}>
            {LAUREL.map(([x, y, a]) => (
              <ellipse key={y} cx={x} cy={y} rx="7.5" ry="3.4" transform={`rotate(${a} ${x} ${y})`} fill={`url(#${id}g)`} stroke="#7a4a00" strokeWidth="0.8" />
            ))}
          </g>
        ))}
        <path d={SHIELD} fill={`url(#${id}m)`} stroke={m.lo} strokeWidth="1.5" strokeLinejoin="round" />
        <path d={INNER} fill={`url(#${id}c)`} stroke="rgba(0,0,0,0.45)" strokeWidth="2" strokeLinejoin="round" />
        {/* facets and shine */}
        <path d="M50 18 L78 27 V55 C78 74 65 87 50 95 Z" fill="#000" opacity="0.16" />
        <path d="M22 27 L50 18 L78 27 V40 C60 36 40 41 22 52 Z" fill="#fff" opacity="0.17" />
        {r.index === 0 && [[50, 13.4], [17.6, 24], [82.4, 24]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="1.9" fill="#2c3038" />)}
        {r.index >= 1 && <path d="M36 84 L50 92 L64 84 L64 88.5 L50 97 L36 88.5 Z" fill={m.hi} opacity="0.9" />}
        {r.index >= 2 && r.index < 5 && <path d="M50 -2 L54 7.4 L64 8.2 L56.4 14.8 L58.8 24.6 L50 19.4 L41.2 24.6 L43.6 14.8 L36 8.2 L46 7.4 Z" fill={`url(#${id}g)`} stroke="#7a4a00" strokeWidth="1.2" strokeLinejoin="round" />}
        {r.index >= 5 && (
          <g>
            <path d="M27 17 L22 -5 L37 6 L50 -12 L63 6 L78 -5 L73 17 Q50 9 27 17 Z" fill={`url(#${id}g)`} stroke="#7a4a00" strokeWidth="1.4" strokeLinejoin="round" />
            <circle cx="50" cy="4" r="3.4" fill="#FF453A" stroke="#7a0d10" />
            <circle cx="36" cy="9.5" r="2.2" fill="#0A84FF" stroke="#073e86" />
            <circle cx="64" cy="9.5" r="2.2" fill="#0A84FF" stroke="#073e86" />
          </g>
        )}
      </svg>
      <span className="relative font-round font-bold tabular-nums text-white" style={{ fontSize: size * (level >= 100 ? 0.28 : 0.36) * (wide ? 0.88 : 1), textShadow: '0 1px 3px rgba(0,0,0,.65)', marginTop: size * (r.index >= 2 ? 0.08 : 0.02) }}>
        {level}
      </span>
    </div>
  );
}

// ---------- bosses ----------
const Eye = ({ x, y, r = 3.4, c = '#FFD60A', slit }) => (
  <g>
    <circle cx={x} cy={y} r={r * 2.1} fill={c} opacity="0.22" />
    <circle cx={x} cy={y} r={r} fill={c} />
    {slit ? <ellipse cx={x} cy={y} rx={r * 0.26} ry={r * 0.85} fill="#0a0a0c" /> : <circle cx={x - r * 0.25} cy={y - r * 0.3} r={r * 0.32} fill="#fff" />}
  </g>
);
const HydraHead = ({ t, a }) => (
  <g transform={t}>
    <path d="M-13 3 C-15 -9 -5 -16 5 -13 C15 -11 22 -3 26 2 C22 7 16 8 11 8 L-2 11 C-9 11 -12 8 -13 3 Z" fill={`url(#${a}b)`} stroke="#07331f" strokeWidth="1.6" />
    <path d="M10 8 L25 2.4 L20 11 C16 14 7 14 2 11 Z" fill="#7c1c2b" stroke="#07331f" strokeWidth="1.2" />
    <path d="M22 4 l-1.6 4 l-2 -3 M16 6 l-1.4 4 l-2.2 -3" fill="#fff" />
    <path d="M-9 -8 L-17 -18 L-4 -13 M-2 -13 L-5 -23 L6 -13" fill="#d8c48a" stroke="#07331f" strokeWidth="1.2" strokeLinejoin="round" />
    <Eye x={5} y={-4} r={2.8} slit />
  </g>
);

const BOSSES = {
  'The Couch Hydra': {
    glow: '#30D158',
    defs: (a) => <Lin id={`${a}b`} stops={[[0, '#7be495'], [0.5, '#2a9d57'], [1, '#0d4a2a']]} />,
    art: (a) => (
      <>
        <g fill="none" stroke="#07331f" strokeWidth="15" strokeLinecap="round"><path d="M46 78 C34 66 24 56 27 42" /><path d="M60 76 C60 60 56 44 60 30" /><path d="M74 78 C86 68 96 60 92 46" /></g>
        <g fill="none" stroke={`url(#${a}b)`} strokeWidth="11.5" strokeLinecap="round"><path d="M46 78 C34 66 24 56 27.1 42" /><path d="M60 76 C60 60 56 44 60.1 30" /><path d="M74 78 C86 68 96 60 92.1 46" /></g>
        <HydraHead a={a} t="translate(25 38) scale(-.86 .86)" />
        <HydraHead a={a} t="translate(94 42) scale(.86)" />
        <HydraHead a={a} t="translate(58 27)" />
        <path d="M18 84 C18 72 32 70 34 80 L34 88 H86 V80 C88 70 102 72 102 84 V102 H18 Z" fill="#7a4b2e" stroke="#2b170b" strokeWidth="2" />
        <path d="M34 86 H86 V97 H34 Z" fill="#a0683f" stroke="#2b170b" strokeWidth="1.6" />
        <path d="M60 86 V97 M22 102 v5 h7 v-5 M91 102 v5 h7 v-5" stroke="#2b170b" strokeWidth="2" fill="#2b170b" />
        <path d="M20 82 C22 76 29 75 32 80" stroke="#c98a5a" strokeWidth="2" fill="none" strokeLinecap="round" />
      </>
    ),
  },
  'Snooze Lich': {
    glow: '#5E5CE6',
    defs: (a) => (<><Lin id={`${a}b`} stops={[[0, '#6d6bf0'], [1, '#1b1950']]} /><Lin id={`${a}s`} stops={[[0, '#fbfaf2'], [1, '#a9a7c0']]} /></>),
    art: (a) => (
      <>
        <path d="M60 14 C34 16 26 42 24 66 C22 84 14 96 12 108 C30 102 34 110 46 104 C54 110 66 110 74 104 C86 110 90 102 108 108 C106 96 98 84 96 66 C94 42 86 16 60 14 Z" fill={`url(#${a}b)`} stroke="#0d0c2b" strokeWidth="2" />
        <path d="M60 24 C42 26 36 44 36 58 C36 74 46 84 60 84 C74 84 84 74 84 58 C84 44 78 26 60 24 Z" fill="#0b0a22" />
        <path d="M60 32 C46 32 41 43 42 54 C42 60 46 62 46 67 L48 75 H72 L74 67 C74 62 78 60 78 54 C79 43 74 32 60 32 Z" fill={`url(#${a}s)`} stroke="#23214e" strokeWidth="1.6" />
        <path d="M46 52 C49 48 55 49 56 54 C54 59 48 59 46 52 Z M74 52 C71 48 65 49 64 54 C66 59 72 59 74 52 Z M60 58 l-3 6 h6 Z" fill="#14123a" />
        <Eye x={52} y={54} r={2.1} c="#64D2FF" /><Eye x={68} y={54} r={2.1} c="#64D2FF" />
        <path d="M52 69 v6 M56 69 v6 M60 69 v6 M64 69 v6 M68 69 v6" stroke="#23214e" strokeWidth="1.5" />
        <g transform="translate(60 94)"><circle r="12" fill="#ffcf5a" stroke="#6b3f00" strokeWidth="2" /><circle r="8.6" fill="#fff8e2" /><path d="M0 -6 V0 L4.5 2.5" stroke="#3a2500" strokeWidth="1.8" fill="none" strokeLinecap="round" /><circle cx="-9" cy="-11" r="4.2" fill="#ffcf5a" stroke="#6b3f00" strokeWidth="1.5" /><circle cx="9" cy="-11" r="4.2" fill="#ffcf5a" stroke="#6b3f00" strokeWidth="1.5" /></g>
        <g fill="none" stroke="#b9b7ff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><path d="M90 30 h8 l-8 9 h8" /><path d="M101 15 h6 l-6 7 h6" strokeWidth="2" /></g>
      </>
    ),
  },
  'The Excuse Goblin King': {
    glow: '#A8D84E',
    defs: (a) => (<><Lin id={`${a}b`} stops={[[0, '#b9e65a'], [1, '#3f7a1d']]} /><Lin id={`${a}s`} stops={[[0, '#fff0a8'], [0.5, '#FFD60A'], [1, '#a86400']]} /></>),
    art: (a) => (
      <>
        <path d="M22 108 C24 90 40 84 60 84 C80 84 96 90 98 108 Z" fill="#7b1f3a" stroke="#2c0713" strokeWidth="2" />
        <path d="M34 91 C42 99 78 99 86 91 L90 99 C78 108 42 108 30 99 Z" fill="#f2ead8" stroke="#5e5442" strokeWidth="1.4" />
        <path d="M34 54 C22 46 10 44 3 48 C10 58 20 66 34 68 Z M86 54 C98 46 110 44 117 48 C110 58 100 66 86 68 Z" fill={`url(#${a}b)`} stroke="#1d3a0b" strokeWidth="2" strokeLinejoin="round" />
        <path d="M60 32 C42 32 32 44 32 60 C32 78 46 92 60 92 C74 92 88 78 88 60 C88 44 78 32 60 32 Z" fill={`url(#${a}b)`} stroke="#1d3a0b" strokeWidth="2" />
        <path d="M38 53 L55 58 M82 53 L65 58" stroke="#1d3a0b" strokeWidth="3.6" strokeLinecap="round" />
        <Eye x={48} y={62} r={3.8} c="#FF9F0A" slit /><Eye x={72} y={62} r={3.8} c="#FF9F0A" slit />
        <path d="M60 60 C55 70 54 75 60 76 C66 75 65 70 60 60 Z" fill="#5d9a2a" stroke="#1d3a0b" strokeWidth="1.4" />
        <path d="M44 78 C52 87 68 87 76 78 C70 80 50 80 44 78 Z" fill="#2a0a0a" stroke="#1d3a0b" strokeWidth="1.4" /><path d="M49 79.5 l2.4 5 l2.4 -4.4 M66 80 l2.4 4.4 l2.4 -5" fill="#fff" />
        <path d="M34 38 L28 12 L44 25 L60 6 L76 25 L92 12 L86 38 C70 31 50 31 34 38 Z" fill={`url(#${a}s)`} stroke="#6b3f00" strokeWidth="2" strokeLinejoin="round" />
        <circle cx="60" cy="25" r="4.2" fill="#FF453A" stroke="#6b0d10" strokeWidth="1.2" /><circle cx="43" cy="30" r="2.6" fill="#64D2FF" /><circle cx="77" cy="30" r="2.6" fill="#64D2FF" />
      </>
    ),
  },
  'Sugar Wraith': {
    glow: '#FF6FB5',
    defs: (a) => (<><Lin id={`${a}b`} stops={[[0, '#ffe3f1'], [0.45, '#ff8cc6'], [1, '#a02a74', 0.35]]} /></>),
    art: (a) => (
      <>
        <path d="M60 12 C36 12 28 34 28 54 C28 74 18 84 20 104 C28 96 32 108 40 100 C46 94 50 110 60 102 C70 110 74 94 80 100 C88 108 92 96 100 104 C102 84 92 74 92 54 C92 34 84 12 60 12 Z" fill={`url(#${a}b)`} stroke="#6e1a4d" strokeWidth="2" strokeLinejoin="round" />
        <path d="M34 34 C44 20 76 20 86 34 C80 30 78 40 72 34 C68 30 64 42 58 35 C52 30 50 42 44 35 C40 31 38 40 34 34 Z" fill="#fff" opacity="0.92" />
        {[[42, 28, 20, '#0A84FF'], [54, 22, -30, '#30D158'], [66, 25, 40, '#FF9F0A'], [77, 29, -20, '#BF5AF2']].map(([x, y, r, c]) => <rect key={x} x={x - 3} y={y - 1} width="6" height="2" rx="1" fill={c} transform={`rotate(${r} ${x} ${y})`} />)}
        <path d="M38 50 C44 44 54 48 55 56 C52 64 40 62 38 50 Z M82 50 C76 44 66 48 65 56 C68 64 80 62 82 50 Z" fill="#3d0a2a" />
        <Eye x={48} y={55} r={2.7} c="#fff" /><Eye x={72} y={55} r={2.7} c="#fff" />
        <path d="M44 70 C50 66 70 66 76 70 C78 84 70 92 60 92 C50 92 42 84 44 70 Z" fill="#3d0a2a" /><path d="M46 70.5 l4 6 l4 -7 l6 7 l6 -7 l4 7 l4 -6" fill="#fff" />
        <g transform="translate(98 60) rotate(18)"><path d="M0 8 V38" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" /><circle r="12.5" fill="#fff" stroke="#6e1a4d" strokeWidth="1.8" /><path d="M0 0 C5 -5 10 0 7 6 C2 11 -8 9 -9 0 C-9 -9 2 -13 10 -7" stroke="#FF375F" strokeWidth="3.4" fill="none" strokeLinecap="round" /></g>
      </>
    ),
  },
  'Doubt Golem': {
    glow: '#FF9F0A',
    defs: (a) => (<><Lin id={`${a}b`} stops={[[0, '#9aa3b2'], [1, '#3a404c']]} /></>),
    art: (a) => (
      <>
        <g fill={`url(#${a}b)`} stroke="#14171d" strokeWidth="2" strokeLinejoin="round">
          <path d="M36 82 L56 80 L55 108 H32 Z M64 80 L84 82 L88 108 H65 Z" />
          <path d="M6 52 L22 40 L32 52 L28 70 L32 92 L16 98 L4 88 L10 70 Z M114 52 L98 40 L88 52 L92 70 L88 92 L104 98 L116 88 L110 70 Z" />
          <path d="M24 46 L44 36 H76 L96 46 L92 74 L78 88 H42 L28 74 Z" />
          <path d="M42 36 L40 18 L52 8 L70 9 L80 20 L78 36 L66 43 H54 Z" />
        </g>
        <g fill="#fff" opacity="0.14"><path d="M24 46 L44 36 H60 L40 52 Z" /><path d="M40 18 L52 8 L62 8.5 L46 24 Z" /><path d="M6 52 L22 40 L20 54 Z" /></g>
        <g stroke="#FF9F0A" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round"><path d="M40 56 L48 62 L44 72 M80 52 L74 60 L82 68 M14 62 L20 68 L16 80 M106 60 L100 70 L106 78 M46 90 L50 98 M74 92 L70 100" /></g>
        <path d="M52 56 C52 46 70 46 69 57 C68 64 60 63 60 71" stroke="#ffd48a" strokeWidth="4.6" fill="none" strokeLinecap="round" /><circle cx="60" cy="79" r="2.9" fill="#ffd48a" />
        <path d="M44 20 L56 25 M76 20 L64 25" stroke="#14171d" strokeWidth="3" strokeLinecap="round" />
        <Eye x={52} y={28} r={2.9} c="#FF9F0A" /><Eye x={68} y={28} r={2.9} c="#FF9F0A" />
      </>
    ),
  },
  'The Scroll Serpent': {
    glow: '#64D2FF',
    defs: (a) => (<><Lin id={`${a}b`} stops={[[0, '#7fe3ff'], [0.5, '#1c8fd0'], [1, '#0a3a6b']]} /><Lin id={`${a}s`} stops={[[0, '#dff6ff'], [1, '#58b9ff']]} /></>),
    art: (a) => {
      const back = 'M26 96 C10 88 16 70 38 72';
      const front = 'M38 72 C70 74 104 76 98 60 C94 50 60 58 36 54 C18 50 22 34 40 32';
      return (
        <>
          <path d={back} stroke="#041d38" strokeWidth="15" fill="none" strokeLinecap="round" /><path d={back} stroke={`url(#${a}b)`} strokeWidth="11" fill="none" strokeLinecap="round" />
          <rect x="38" y="14" width="44" height="90" rx="8" fill="#10131a" stroke="#5b6475" strokeWidth="2.4" /><rect x="42" y="20" width="36" height="77" rx="4" fill={`url(#${a}s)`} />
          {[26, 40, 82].map((y) => <g key={y}><rect x="46" y={y} width="28" height="8" rx="2" fill="#0A84FF" opacity="0.5" /><rect x="46" y={y + 10} width="18" height="2" rx="1" fill="#0a3a6b" opacity="0.5" /></g>)}
          <path d={front} stroke="#041d38" strokeWidth="16" fill="none" strokeLinecap="round" /><path d={front} stroke={`url(#${a}b)`} strokeWidth="12" fill="none" strokeLinecap="round" />
          <path d={front} stroke="#c9f3ff" strokeWidth="2.4" strokeDasharray="2 7" fill="none" strokeLinecap="round" opacity="0.8" />
          <path d="M36 23 C48 10 76 10 88 26 C92 32 90 37 84 39 C70 43 48 44 38 41 C30 38 30 29 36 23 Z" fill={`url(#${a}b)`} stroke="#041d38" strokeWidth="2" />
          <path d="M88 33 h9 l6 -4 M97 33 l6 4" stroke="#FF375F" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          <path d="M54 37 C66 40 78 38 87 34" stroke="#041d38" strokeWidth="2" fill="none" strokeLinecap="round" /><path d="M76 37.6 l1.6 6 l2.4 -7" fill="#fff" />
          <path d="M54 21 L70 24" stroke="#041d38" strokeWidth="3" strokeLinecap="round" /><Eye x={63} y={28} r={3.7} c="#FFD60A" slit />
        </>
      );
    },
  },
  'Slump Titan': {
    glow: '#8E7BFF',
    defs: (a) => (<><Lin id={`${a}b`} stops={[[0, '#8ea2c9'], [1, '#2b3557']]} /><Lin id={`${a}s`} stops={[[0, '#7685a8'], [1, '#3a4466']]} /></>),
    art: (a) => (
      <>
        <path d="M6 108 C6 72 20 46 44 42 H76 C100 46 114 72 114 108 Z" fill={`url(#${a}b)`} stroke="#10152a" strokeWidth="2" />
        <path d="M30 108 C28 90 34 78 40 72 M90 108 C92 90 86 78 80 72 M44 76 C54 82 66 82 76 76 M60 80 V104 M46 92 h28" stroke="#10152a" strokeWidth="2.2" fill="none" strokeLinecap="round" opacity="0.55" />
        <path d="M60 30 C44 30 38 42 38 54 C38 70 48 80 60 80 C72 80 82 70 82 54 C82 42 76 30 60 30 Z" fill={`url(#${a}b)`} stroke="#10152a" strokeWidth="2" />
        <path d="M40 38 C28 38 24 28 28 18 C30 26 36 28 44 30 Z M80 38 C92 38 96 28 92 18 C90 26 84 28 76 30 Z" fill="#e9e2cf" stroke="#10152a" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M43 50 L56 54 M77 50 L64 54" stroke="#10152a" strokeWidth="4" strokeLinecap="round" />
        <Eye x={51} y={58} r={2.9} c="#c7b8ff" /><Eye x={69} y={58} r={2.9} c="#c7b8ff" />
        <path d="M50 71 C55 66 65 66 70 71" stroke="#10152a" strokeWidth="2.6" fill="none" strokeLinecap="round" /><path d="M52 70.4 l1.6 -5 l2.4 3.6 M68 70.4 l-1.6 -5 l-2.4 3.6" fill="#fff" />
        <path d="M34 20 C26 20 24 10 33 9 C36 1 50 0 54 6 C62 0 76 3 77 10 C88 9 90 20 80 21 Z" fill={`url(#${a}s)`} stroke="#10152a" strokeWidth="1.8" />
        <path d="M61 18 L55 28 H61 L57 37" stroke="#FFD60A" strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M24 26 l-3 7 M34 26 l-3 7 M92 26 l-3 7 M100 32 l-3 7" stroke="#64D2FF" strokeWidth="2" strokeLinecap="round" />
      </>
    ),
  },
  'The Plateau Warden': {
    glow: '#FF6B4A',
    defs: (a) => (<><Lin id={`${a}b`} x2={1} stops={[[0, '#dfe5f0'], [0.45, '#7c8699'], [1, '#2c323f']]} /><Lin id={`${a}s`} stops={[[0, '#ff7a5c'], [1, '#8a1410']]} /></>),
    art: (a) => (
      <>
        <path d="M60 2 C74 4 88 14 90 30 C80 22 72 20 60 20 C48 20 40 22 30 30 C32 14 46 4 60 2 Z" fill={`url(#${a}s)`} stroke="#3c0705" strokeWidth="1.8" />
        <path d="M14 108 C14 86 26 74 42 72 H78 C94 74 106 86 106 108 Z" fill={`url(#${a}b)`} stroke="#11141b" strokeWidth="2" />
        <path d="M8 84 C10 70 26 64 38 70 L32 90 C22 88 14 90 8 84 Z M112 84 C110 70 94 64 82 70 L88 90 C98 88 106 90 112 84 Z" fill={`url(#${a}b)`} stroke="#11141b" strokeWidth="2" />
        <path d="M60 14 C40 14 32 30 32 48 V66 L46 82 H74 L88 66 V48 C88 30 80 14 60 14 Z" fill={`url(#${a}b)`} stroke="#11141b" strokeWidth="2" strokeLinejoin="round" />
        <path d="M38 46 L57 50 V58 L42 57 Z M82 46 L63 50 V58 L78 57 Z M57 58 h6 V80 h-6 Z" fill="#0b0d12" />
        <Eye x={49} y={53} r={2.8} c="#FF453A" /><Eye x={71} y={53} r={2.8} c="#FF453A" />
        <path d="M60 14 V46" stroke="#11141b" strokeWidth="2" /><path d="M44 66 v8 M50 66 v11 M76 66 v8 M70 66 v11" stroke="#0b0d12" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M36 40 C38 26 46 20 54 19" stroke="#fff" strokeOpacity="0.7" strokeWidth="2.4" fill="none" strokeLinecap="round" />
        <path d="M24 97 H96" stroke="#c9ced8" strokeWidth="4" strokeLinecap="round" />
        {[20, 100].map((x) => <g key={x}><rect x={x - 4} y="82" width="8" height="30" rx="2.5" fill="#0A84FF" stroke="#06264d" strokeWidth="1.6" /><rect x={x < 60 ? x + 5 : x - 11} y="87" width="6" height="20" rx="2" fill="#2f97ff" stroke="#06264d" strokeWidth="1.4" /></g>)}
        <circle cx="60" cy="97" r="7.5" fill="#11141b" stroke="#c9ced8" strokeWidth="1.6" /><path d="M57 96 v-2 a3 3 0 0 1 6 0 v2 M55.6 96 h8.8 v5.6 h-8.8 Z" fill="#FFD60A" stroke="#FFD60A" strokeWidth="0.6" />
      </>
    ),
  },
  'The Frost Colossus': {
    glow: '#8FD8FF',
    defs: (a) => (<><Lin id={`${a}b`} x2={1} stops={[[0, '#f2fcff'], [0.5, '#86c9ee'], [1, '#27608f']]} /><Lin id={`${a}s`} stops={[[0, '#ffffff'], [1, '#9adcff']]} /></>),
    art: (a) => (
      <>
        <g fill={`url(#${a}b)`} stroke="#0d2f4d" strokeWidth="2" strokeLinejoin="round">
          <path d="M34 80 L56 78 L54 108 H28 Z M64 78 L86 80 L92 108 H66 Z" />
          <path d="M22 46 L6 60 L4 82 L12 100 L26 94 L24 78 L32 60 Z M98 46 L114 60 L116 82 L108 100 L94 94 L96 78 L88 60 Z" />
          <path d="M20 44 L40 34 H80 L100 44 L92 76 L74 86 H46 L28 76 Z" />
          <path d="M42 36 L40 20 L50 10 H70 L80 20 L78 36 L68 46 H52 Z" />
        </g>
        <path d="M20 44 L14 22 L30 32 L34 14 L42 34 Z M100 44 L106 22 L90 32 L86 14 L78 34 Z M50 10 L52 -2 L58 8 L62 -4 L66 8 L72 0 L70 12 Z" fill={`url(#${a}s)`} stroke="#0d2f4d" strokeWidth="1.8" strokeLinejoin="round" />
        <g fill="#fff" opacity="0.45"><path d="M20 44 L40 34 H58 L34 54 Z" /><path d="M40 20 L50 10 H60 L46 28 Z" /><path d="M6 60 L18 50 L14 68 Z" /></g>
        <path d="M45 24 L56 29 M75 24 L64 29" stroke="#0d2f4d" strokeWidth="3.4" strokeLinecap="round" />
        <Eye x={52} y={31} r={2.8} c="#2fd0ff" /><Eye x={68} y={31} r={2.8} c="#2fd0ff" />
        <path d="M50 38 L54 42 L58 38 L62 42 L66 38 L70 41" stroke="#0d2f4d" strokeWidth="2.4" fill="none" strokeLinejoin="round" strokeLinecap="round" />
        <g stroke="#e9fbff" strokeWidth="2.6" strokeLinecap="round"><path d="M60 52 V76 M49.6 58 L70.4 70 M70.4 58 L49.6 70" /><path d="M56 54 l4 3.4 l4 -3.4 M56 74 l4 -3.4 l4 3.4" fill="none" strokeWidth="1.8" /></g>
        <path d="M46 86 l3 9 l3 -9 M68 86 l3 11 l3 -11 M10 100 l2 7 l3 -7 M104 98 l3 8 l2 -8" fill="#dff6ff" stroke="#0d2f4d" strokeWidth="1.2" strokeLinejoin="round" />
      </>
    ),
  },
  'Takeout Mimic': {
    glow: '#FF7A45',
    defs: (a) => (<><Lin id={`${a}b`} stops={[[0, '#ffffff'], [1, '#c9c3b6']]} /><Lin id={`${a}s`} stops={[[0, '#ff6b52'], [1, '#a3161a']]} /></>),
    art: (a) => (
      <>
        <path d="M40 34 C38 4 82 4 80 34" fill="none" stroke="#4a4e59" strokeWidth="3.6" strokeLinecap="round" />
        <g fill="none" stroke="#7a4b12" strokeWidth="6.4" strokeLinecap="round"><path d="M34 44 C22 38 24 24 14 22 C8 21 6 28 11 30" /><path d="M88 44 C98 36 94 24 105 20 C112 18 115 26 109 28" /></g>
        <g fill="none" stroke="#ffd37a" strokeWidth="3.8" strokeLinecap="round"><path d="M34 44 C22 38 24 24 14 22 C8 21 6 28 11 30" /><path d="M88 44 C98 36 94 24 105 20 C112 18 115 26 109 28" /></g>
        <path d="M24 38 L36 26 L60 32 L84 26 L96 38 L88 52 H32 Z" fill={`url(#${a}b)`} stroke="#3a2f22" strokeWidth="2" strokeLinejoin="round" />
        <path d="M28 48 H92 L90 66 H30 Z" fill="#3b0a10" stroke="#3a2f22" strokeWidth="2" />
        <path d="M29 48 l5 9 l5 -9 l5 10 l5 -10 l5 9 l6 -9 l6 9 l5 -9 l5 10 l5 -10 l5 9 l5 -9 Z" fill="#fff" stroke="#3a2f22" strokeWidth="1" strokeLinejoin="round" />
        <path d="M31 68 L38 104 H82 L89 68 l-5 -8 l-6 8 l-6 -8 l-6 8 l-6 -8 l-6 8 l-6 -8 l-6 8 l-6 -8 Z" fill={`url(#${a}b)`} stroke="#3a2f22" strokeWidth="2" strokeLinejoin="round" />
        <path d="M52 62 C54 74 50 82 58 92 C64 98 74 92 68 84 C64 78 70 70 68 62 Z" fill="#ff5d73" stroke="#7c1c2b" strokeWidth="1.8" /><path d="M60 64 C60 74 58 80 63 88" stroke="#7c1c2b" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        <path d="M42 78 h5 M41 84 h7 M76 78 h4 M74 84 h7" stroke={`url(#${a}s)`} strokeWidth="3.2" strokeLinecap="round" />
        <path d="M37 33 L52 39 M83 33 L68 39" stroke="#3a2f22" strokeWidth="3.4" strokeLinecap="round" />
        <Eye x={47} y={42} r={3.4} c="#FF9F0A" slit /><Eye x={73} y={42} r={3.4} c="#FF9F0A" slit />
        <path d="M40 104 l-5 7 h13 l2 -7 M80 104 l5 7 H72 l-2 -7" fill="#8e8678" stroke="#3a2f22" strokeWidth="1.8" strokeLinejoin="round" />
      </>
    ),
  },
  'The Clutter Kraken': {
    glow: '#C77DFF',
    defs: (a) => (<><Lin id={`${a}b`} stops={[[0, '#e2a8ff'], [0.5, '#9444cf'], [1, '#3b1163']]} /></>),
    art: (a) => {
      const arms = ['M42 74 C22 70 24 50 10 48 C2 48 2 58 9 58', 'M38 82 C22 84 20 98 6 94', 'M78 74 C98 70 96 50 110 48 C118 48 118 58 111 58', 'M82 82 C98 84 100 98 114 94', 'M50 88 C46 100 36 98 32 110', 'M70 88 C74 100 84 98 88 110'];
      return (
        <>
          <g transform="rotate(-14 10 42)"><rect x="2" y="30" width="19" height="15" rx="2" fill="#fff3d1" stroke="#26093f" strokeWidth="1.6" /><path d="M5 35 h13 M5 39 h9" stroke="#b08b3e" strokeWidth="1.6" strokeLinecap="round" /></g>
          <g transform="rotate(12 110 40)"><rect x="101" y="26" width="17" height="19" rx="2.5" fill="#64D2FF" stroke="#26093f" strokeWidth="1.6" /><path d="M104 32 l3 3 l5 -5 M104 40 h11" stroke="#0a3a6b" strokeWidth="1.8" fill="none" strokeLinecap="round" /></g>
          <g fill="none" strokeLinecap="round"><g stroke="#26093f" strokeWidth="12.5">{arms.map((d) => <path key={d} d={d} />)}</g><g stroke={`url(#${a}b)`} strokeWidth="9">{arms.map((d) => <path key={d} d={d} />)}</g><g stroke="#f6dcff" strokeWidth="2.2" strokeDasharray="0.1 6">{arms.map((d) => <path key={d} d={d} />)}</g></g>
          <path d="M60 6 C38 6 28 26 30 46 C31 58 36 62 36 72 C36 86 46 94 60 94 C74 94 84 86 84 72 C84 62 89 58 90 46 C92 26 82 6 60 6 Z" fill={`url(#${a}b)`} stroke="#26093f" strokeWidth="2" />
          <path d="M42 20 C46 13 52 10 58 10" stroke="#fff" strokeOpacity="0.65" strokeWidth="3" fill="none" strokeLinecap="round" /><circle cx="70" cy="24" r="4" fill="#fff" opacity="0.16" /><circle cx="78" cy="36" r="3" fill="#fff" opacity="0.16" /><circle cx="44" cy="36" r="3.4" fill="#fff" opacity="0.16" />
          <path d="M39 50 L55 57 M81 50 L65 57" stroke="#26093f" strokeWidth="3.8" strokeLinecap="round" />
          <Eye x={49} y={62} r={4.2} c="#FFD60A" slit /><Eye x={71} y={62} r={4.2} c="#FFD60A" slit />
          <path d="M50 78 C56 73 64 73 70 78 L60 88 Z" fill="#ffcf5a" stroke="#26093f" strokeWidth="1.8" strokeLinejoin="round" /><path d="M50 78 C56 80 64 80 70 78" stroke="#26093f" strokeWidth="1.6" fill="none" />
        </>
      );
    },
  },
  'The Midnight Owlbear': {
    glow: '#FFB340',
    defs: (a) => (<><Lin id={`${a}b`} stops={[[0, '#a5795a'], [1, '#3a2219']]} /><Lin id={`${a}s`} stops={[[0, '#f0dcc0'], [1, '#a98560']]} /></>),
    art: (a) => (
      <>
        <path d="M100 8 A15 15 0 1 0 114 28 A12 12 0 0 1 100 8 Z" fill="#ffe9a8" />
        <path d="M14 108 C10 78 26 62 42 58 H78 C94 62 110 78 106 108 Z" fill={`url(#${a}b)`} stroke="#1c0e08" strokeWidth="2" />
        <path d="M38 108 C36 88 46 76 60 76 C74 76 84 88 82 108 Z" fill={`url(#${a}s)`} stroke="#1c0e08" strokeWidth="1.6" />
        <path d="M48 86 l4 4 l4 -4 l4 4 l4 -4 l4 4 l4 -4 M46 95 l4 4 l4 -4 l6 4 l6 -4 l4 4 l4 -4" stroke="#7a5638" strokeWidth="2" fill="none" strokeLinejoin="round" strokeLinecap="round" />
        <path d="M60 22 C36 22 26 38 28 54 C30 72 44 82 60 82 C76 82 90 72 92 54 C94 38 84 22 60 22 Z" fill={`url(#${a}b)`} stroke="#1c0e08" strokeWidth="2" />
        <path d="M32 40 L20 10 L48 25 C54 28 57 34 60 42 C63 34 66 28 72 25 L100 10 L88 40 C78 32 68 36 60 48 C52 36 42 32 32 40 Z" fill={`url(#${a}b)`} stroke="#1c0e08" strokeWidth="2" strokeLinejoin="round" />
        <circle cx="46" cy="52" r="12.5" fill={`url(#${a}s)`} stroke="#1c0e08" strokeWidth="1.8" /><circle cx="74" cy="52" r="12.5" fill={`url(#${a}s)`} stroke="#1c0e08" strokeWidth="1.8" />
        <circle cx="46" cy="52" r="7.6" fill="#FFB340" stroke="#1c0e08" strokeWidth="1.4" /><circle cx="74" cy="52" r="7.6" fill="#FFB340" stroke="#1c0e08" strokeWidth="1.4" /><circle cx="46" cy="52" r="3.8" fill="#0a0a0c" /><circle cx="74" cy="52" r="3.8" fill="#0a0a0c" /><circle cx="44.4" cy="50" r="1.5" fill="#fff" /><circle cx="72.4" cy="50" r="1.5" fill="#fff" />
        <path d="M33 46 C38 42 52 44 58 50 M87 46 C82 42 68 44 62 50" stroke="#1c0e08" strokeWidth="3.2" fill="none" strokeLinecap="round" />
        <path d="M54 58 C58 55 62 55 66 58 L60 72 Z" fill="#ffcf5a" stroke="#1c0e08" strokeWidth="1.8" strokeLinejoin="round" />
        <g fill="#f4ead6" stroke="#1c0e08" strokeWidth="1.3" strokeLinejoin="round"><path d="M12 90 l-5 11 l7 -4 l1 9 l6 -7 l4 7 l3 -10" /><path d="M108 90 l5 11 l-7 -4 l-1 9 l-6 -7 l-4 7 l-3 -10" /></g>
      </>
    ),
  },
};
const PLAIN_BOSS = BOSSES['The Plateau Warden'];

// `beaten` greys the boss out and stamps it.
export function BossArt({ name, size = 64, beaten = false, health = 100, className = '' }) {
  const a = useIds();
  const b = BOSSES[name] || PLAIN_BOSS;
  return (
    <svg viewBox="0 0 120 120" width={size} height={size} className={`shrink-0 ${className}`} role="img" aria-label={beaten ? `${name}, beaten` : name}>
      <defs>
        {b.defs(a)}
        <Rad id={`${a}bg`} cy={0.42} r={0.62} stops={[[0, b.glow, 0.5], [0.6, b.glow, 0.14], [1, '#0b0c12', 1]]} />
        <clipPath id={`${a}cp`}><rect width="120" height="120" rx="26" /></clipPath>
      </defs>
      <g clipPath={`url(#${a}cp)`}>
        <rect width="120" height="120" fill="#0b0c12" />
        <rect width="120" height="120" fill={`url(#${a}bg)`} />
        <g stroke={b.glow} strokeOpacity="0.16" strokeWidth="1.5">{Array.from({ length: 12 }, (_, i) => <path key={i} d={`M60 52 L${60 + 110 * Math.cos((i * Math.PI) / 6)} ${52 + 110 * Math.sin((i * Math.PI) / 6)}`} />)}</g>
        <ellipse cx="60" cy="111" rx="48" ry="7" fill="#000" opacity="0.5" />
        <g transform="translate(6 7) scale(.9)" style={beaten ? { filter: 'grayscale(1) brightness(.55)' } : undefined}>{b.art(a)}</g>
        {!beaten && health <= 50 && <path d="M84 8 L76 22 L84 28 L74 42 M20 78 L30 84 L26 94 L36 100" stroke="#fff" strokeOpacity="0.85" strokeWidth="2.2" fill="none" strokeLinejoin="round" />}
        {beaten && <g transform="rotate(-14 60 62)"><rect x="12" y="48" width="96" height="28" rx="7" fill="#0c2414" stroke="#30D158" strokeWidth="3.4" /><text x="60" y="68" textAnchor="middle" fontSize="18" fontWeight="800" fill="#30D158" letterSpacing="1.5">BEATEN</text></g>}
      </g>
      <rect x="1" y="1" width="118" height="118" rx="25" fill="none" stroke={beaten ? '#30D158' : b.glow} strokeOpacity="0.55" strokeWidth="2" />
    </svg>
  );
}
export const hasBossArt = (name) => !!BOSSES[name];

// ---------- badges ----------
// Medal metal by how hard the badge is to earn.
const TIER = {
  bronze: ['#ffd9b8', '#cd7f45', '#6b3413', '#3d1c08'],
  silver: ['#ffffff', '#b4bccb', '#565e6d', '#272c36'],
  gold: ['#fff6c4', '#ffcf1f', '#a86400', '#4a2a00'],
  apex: ['#ffe0f0', '#ff4f6d', '#7a1fd0', '#24063f'],
};
const TIERS = {
  bronze: 'w1 pr1 mi10 s7 q1 c1 cb1 w10 b1 l10 st10 iv10 h100',
  silver: 'w50 pr25 vol100k hard50 c25 b10 p30 ci100 l20 f1000 s30 gold1 pg12 st50 md3',
  gold: 'w100 mi100 l30 l40 c100 pr100 gold5 pg50 mi250 h1000 s200 p100 ci365 b25 md12 pr250',
  apex: 'w250 vol1m s100 b52 l50 w500 w1000 vol5m mi500 h5000 s365 p365 f10k c250 l75 l100',
};
export const badgeTier = (id) => Object.keys(TIERS).find((k) => TIERS[k].split(' ').includes(id)) || 'bronze';
const HEX = (r, cx = 50, cy = 50) => Array.from({ length: 6 }, (_, i) => `${(cx + r * Math.sin((i * Math.PI) / 3)).toFixed(1)},${(cy - r * Math.cos((i * Math.PI) / 3)).toFixed(1)}`).join(' ');

export function BadgeMedal({ id, icon: Icon, earned = true, size = 60 }) {
  const a = useIds();
  const tier = badgeTier(id);
  const [hi, midC, lo, deep] = earned ? TIER[tier] : ['#4a4e59', '#30333c', '#1f2128', '#17191e'];
  return (
    <span className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }} aria-hidden>
      <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full">
        <defs>
          <Lin id={`${a}r`} x2={1} stops={[[0, hi], [0.4, midC], [0.65, lo], [1, hi]]} />
          <Rad id={`${a}c`} cy={0.25} r={0.85} stops={[[0, earned ? lo : '#2a2d35'], [1, deep]]} />
        </defs>
        {earned && <polygon points={HEX(49)} fill={midC} opacity="0.2" />}
        <polygon points={HEX(45)} fill={`url(#${a}r)`} stroke={deep} strokeWidth="1.5" strokeLinejoin="round" />
        <polygon points={HEX(36.5)} fill={`url(#${a}c)`} stroke="rgba(0,0,0,.45)" strokeWidth="2" strokeLinejoin="round" />
        {earned && <path d="M50 13.5 L81.6 31.7 V44 C66 34 40 34 18.4 48 V31.7 Z" fill="#fff" opacity="0.14" />}
        {earned && tier === 'apex' && [30, 150, 270].map((d) => <circle key={d} cx={50 + 40.5 * Math.cos((d * Math.PI) / 180)} cy={50 + 40.5 * Math.sin((d * Math.PI) / 180)} r="3" fill="#FFD60A" stroke={deep} />)}
      </svg>
      {Icon && <Icon size={size * 0.4} strokeWidth={2.2} style={{ color: earned ? hi : '#6b7080', position: 'relative', filter: earned ? 'drop-shadow(0 1px 1px rgba(0,0,0,.6))' : undefined }} />}
    </span>
  );
}

// ---------- coin ----------
export function Coin({ size = 16 }) {
  const a = useIds();
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} className="shrink-0" aria-hidden>
      <defs><Lin id={`${a}o`} x2={1} stops={[[0, '#fff2a8'], [0.5, '#ffcc14'], [1, '#b56a00']]} /></defs>
      <circle cx="12" cy="12.6" r="10.6" fill="#7a4600" />
      <circle cx="12" cy="11.6" r="10.4" fill={`url(#${a}o)`} />
      <circle cx="12" cy="11.6" r="7.7" fill="#f0a90a" stroke="#a86400" strokeWidth="0.9" />
      <path d="M12 6.4 L16.2 16 H13.7 L12 11.8 L10.3 16 H7.8 Z" fill="#fff3b8" stroke="#a86400" strokeWidth="0.5" strokeLinejoin="round" />
    </svg>
  );
}

// ---------- celebration burst ----------
// Slow light rays and one throw of confetti. Pure CSS; still when motion is reduced.
const BITS = Array.from({ length: 34 }, (_, i) => {
  const a = i * 2.39996;
  const d = 110 + ((i * 53) % 130);
  return { x: Math.cos(a) * d, y: Math.sin(a) * d * 1.15 + 40, r: (i * 137) % 720, w: 5 + (i % 3) * 2, h: 8 + (i % 4) * 2, delay: (i % 6) * 25 };
});
export function Burst({ color = '#FFD60A' }) {
  const colors = [color, '#FFFFFF', '#FFD60A', '#0A84FF', '#30D158'];
  return (
    <span className="pointer-events-none absolute left-1/2 top-1/2 h-0 w-0" aria-hidden>
      <span className="absolute -left-[230px] -top-[230px] h-[460px] w-[460px]" style={{ background: `repeating-conic-gradient(${color}38 0 9deg, transparent 9deg 24deg)`, WebkitMaskImage: 'radial-gradient(circle, #000 12%, transparent 66%)', maskImage: 'radial-gradient(circle, #000 12%, transparent 66%)', animation: 'spin 40s linear infinite' }} />
      <span className="absolute -left-[130px] -top-[130px] h-[260px] w-[260px] rounded-full" style={{ background: `radial-gradient(circle, ${color}66, transparent 68%)` }} />
      {BITS.map((b, i) => (
        <span key={i} className="confetti absolute" style={{ width: b.w, height: b.h, marginLeft: -b.w / 2, borderRadius: i % 4 ? 2 : 99, background: colors[i % colors.length], '--x': `${b.x}px`, '--y': `${b.y}px`, '--r': `${b.r}deg`, animationDelay: `${b.delay}ms` }} />
      ))}
    </span>
  );
}
