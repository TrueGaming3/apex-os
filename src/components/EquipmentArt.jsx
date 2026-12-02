import React from 'react';

// Line drawings of every piece of gym equipment, drawn for APEX OS (no outside
// images, so they work offline and need no license). One 64x48 picture per
// equipment id in data/gyms.js. Lines use the text color; weight (plates,
// stacks, flywheels) uses the accent blue so the loaded part stands out.

const A = '#0A84FF';
const AS = 'rgba(10,132,255,0.28)';

const ln = (x1, y1, x2, y2, w = 2) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke-width="${w}"/>`;
const rc = (x, y, w, h, r = 1.5, fill = 'none') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"${fill === A ? ' stroke="none"' : ''}/>`;
const ci = (cx, cy, r, fill = 'none', w = 2) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" stroke-width="${w}"${fill === A ? ' stroke="none"' : ''}/>`;
const pa = (d, fill = 'none', w = 2) => `<path d="${d}" fill="${fill}" stroke-width="${w}"/>`;
const ground = (x1 = 4, x2 = 60) => `<line x1="${x1}" y1="44" x2="${x2}" y2="44" stroke-width="1.2" opacity="0.35"/>`;
// Vertical plate seen edge-on, centered at y.
const plateV = (x, y, h, w = 3.5) => rc(x, y - h / 2, w, h, 1.2, A);
// Plate seen face-on.
const plate = (cx, cy, r) => ci(cx, cy, r, A) + ci(cx, cy, r * 0.28, 'var(--eq-bg, #1c1c1e)', 0);
// Weight stack tower for pin-loaded machines.
const tower = (x = 46, top = 6) => {
  let s = rc(x, top, 11, 44 - top, 1.5) + ci(x + 5.5, top + 4, 2.2);
  for (let i = 0; i < 6; i++) s += rc(x + 2, 26 + i * 2.9, 7, 2.2, 0.6, A);
  s += ln(x + 5.5, top + 6, x + 5.5, 25, 1.2);
  return s;
};
const dumbbell = (cx, cy, s = 1) => ln(cx - 5 * s, cy, cx + 5 * s, cy, 2) + rc(cx - 8 * s, cy - 3.5 * s, 3 * s, 7 * s, 1, A) + rc(cx + 5 * s, cy - 3.5 * s, 3 * s, 7 * s, 1, A);
const seat = (x, y, w = 14) => rc(x, y, w, 4, 2) + ln(x + w / 2, y + 4, x + w / 2, 44) + ln(x + w / 2 - 5, 44, x + w / 2 + 5, 44, 2.5);
const backPad = (x, y, h = 16) => rc(x, y, 4.5, h, 2);
const kettlebell = (cx, by, s = 1) => pa(`M${cx - 5 * s} ${by - 11 * s} Q${cx} ${by - 19 * s} ${cx + 5 * s} ${by - 11 * s}`) + pa(`M${cx - 7 * s} ${by - 5 * s} a${7 * s} ${7 * s} 0 1 1 ${14 * s} 0 l-1.5 ${5 * s} h-${11 * s} z`, A, 0);
const lever = (px, py, ex, ey) => ci(px, py, 2.2) + ln(px, py, ex, ey, 2.5) + ln(ex - 3, ey, ex + 3, ey, 1.5) + plateV(ex - 1.7, ey, 12, 3.4);

const ART = {
  // ---------- Free weights ----------
  barbell: ln(4, 26, 60, 26, 2.5) + plateV(10, 26, 24) + plateV(14.5, 26, 18) + plateV(50.5, 26, 24) + plateV(46, 26, 18) + ln(19, 23, 19, 29, 2) + ln(45, 23, 45, 29, 2),
  ezbar: pa('M6 26 H20 L23 22 L27 30 L31 22 L33 26 L37 30 L41 22 L44 26 H58', 'none', 2.5) + plateV(9, 26, 16) + plateV(51.5, 26, 16),
  trapbar: pa('M18 14 L32 8 L46 14 L46 34 L32 40 L18 34 Z', 'none', 2.5) + ln(24, 20, 24, 28, 3) + ln(40, 20, 40, 28, 3) + ln(4, 24, 18, 24, 2.5) + ln(46, 24, 60, 24, 2.5) + plateV(7, 24, 16) + plateV(53.5, 24, 16),
  safetybar: pa('M6 30 H20 Q24 30 26 22 L32 18 L38 22 Q40 30 44 30 H58', 'none', 2.5) + rc(26, 15, 12, 6, 3, AS) + ln(28, 21, 26, 34, 2) + ln(36, 21, 38, 34, 2) + plateV(8, 30, 16) + plateV(52.5, 30, 16),
  swissbar: rc(18, 16, 28, 18, 2) + ln(25, 16, 25, 34) + ln(32, 16, 32, 34) + ln(39, 16, 39, 34) + ln(4, 25, 18, 25, 2.5) + ln(46, 25, 60, 25, 2.5) + plateV(7, 25, 16) + plateV(53.5, 25, 16),
  fixedbars: ln(12, 10, 8, 44) + ln(52, 10, 56, 44) + ln(12, 10, 52, 10) + ln(10, 18, 54, 18, 1.5) + ln(9, 30, 55, 30, 1.5) + ln(14, 16, 50, 16, 2) + plateV(15, 16, 7, 3) + plateV(46, 16, 7, 3) + ln(14, 28, 50, 28, 2) + plateV(15, 28, 7, 3) + plateV(46, 28, 7, 3) + ln(14, 40, 50, 40, 2) + plateV(15, 40, 7, 3) + plateV(46, 40, 7, 3),
  dumbbells: ln(8, 22, 56, 22, 1.5) + ln(6, 36, 58, 36, 1.5) + ln(10, 22, 6, 44) + ln(54, 22, 58, 44) + dumbbell(19, 18, 0.85) + dumbbell(45, 18, 0.85) + dumbbell(20, 31, 1.05) + dumbbell(44, 31, 1.05),
  kettlebells: kettlebell(20, 44, 1.15) + kettlebell(44, 44, 0.9),
  landmine: rc(6, 40, 14, 4, 1) + ci(13, 38, 2.5) + ln(13, 38, 52, 12, 2.5) + plateV(48, 15, 16, 4) + ln(52, 12, 56, 9.5, 2.5),
  medball: ci(32, 26, 15, AS) + pa('M17 26 Q32 20 47 26') + pa('M32 11 Q26 26 32 41'),
  slamball: ci(32, 27, 15, A, 0) + pa('M19 20 Q32 26 45 20', 'none', 1.5) + pa('M19 34 Q32 28 45 34', 'none', 1.5) + ln(32, 12, 32, 42, 1.5),
  sandbag: rc(10, 18, 44, 22, 9, AS) + pa('M22 18 Q22 10 28 10 Q34 10 34 18') + pa('M30 18 Q30 10 36 10 Q42 10 42 18') + ln(10, 29, 54, 29, 1.2),
  weightvest: pa('M20 8 L26 8 L32 16 L38 8 L44 8 L48 20 L46 42 H18 L16 20 Z') + rc(20, 22, 7, 6, 1, A) + rc(29, 22, 7, 6, 1, A) + rc(38, 22, 6, 6, 1, A) + rc(20, 31, 7, 6, 1, A) + rc(29, 31, 7, 6, 1, A) + rc(38, 31, 6, 6, 1, A),
  dipbelt: pa('M8 12 Q32 26 56 12', 'none', 3) + pa('M26 18 L28 24 L30 30', 'none', 1.5) + pa('M38 18 L36 24 L34 30', 'none', 1.5) + plate(32, 36, 8),

  // ---------- Racks & benches ----------
  rack: ln(18, 6, 18, 44, 2.5) + ln(46, 6, 46, 44, 2.5) + ln(12, 44, 24, 44, 2.5) + ln(40, 44, 52, 44, 2.5) + pa('M18 16 h3 v-3', 'none', 1.5) + pa('M46 16 h-3 v-3', 'none', 1.5) + ln(4, 15, 60, 15, 2) + plateV(6, 15, 14, 3) + plateV(55, 15, 14, 3) + ln(18, 32, 24, 32, 2) + ln(46, 32, 40, 32, 2),
  powerrack: ln(12, 6, 12, 44, 2.5) + ln(52, 6, 52, 44, 2.5) + ln(20, 4, 20, 40, 1.4) + ln(44, 4, 44, 40, 1.4) + ln(12, 6, 52, 6, 2.5) + ln(20, 4, 44, 4, 1.4) + ln(12, 6, 20, 4, 1.4) + ln(52, 6, 44, 4, 1.4) + ln(12, 30, 52, 30, 1.5) + ln(4, 18, 60, 18, 2) + plateV(5, 18, 12, 3) + plateV(56, 18, 12, 3) + ln(12, 44, 52, 44, 2),
  bench: rc(10, 30, 20, 5, 2.5) + pa('M30 31 L48 13', 'none', 5) + ln(14, 35, 12, 44) + ln(26, 35, 28, 44) + ln(40, 22, 44, 44) + ln(10, 44, 46, 44, 2),
  flatbench: rc(8, 26, 48, 6, 3) + ln(14, 32, 12, 44) + ln(50, 32, 52, 44) + ln(32, 32, 32, 44, 1.5) + ln(8, 44, 18, 44, 2.5) + ln(46, 44, 56, 44, 2.5),
  declinebench: pa('M12 22 L50 32', 'none', 5) + ln(46, 33, 48, 44) + ln(20, 26, 18, 44) + ci(10, 30, 3) + ci(10, 38, 3) + ln(10, 33, 14, 26, 1.5) + ln(10, 44, 52, 44, 2),
  benchstation: rc(10, 30, 40, 5, 2.5) + ln(16, 35, 14, 44) + ln(44, 35, 46, 44) + ln(20, 30, 20, 10, 2.5) + ln(40, 30, 40, 10, 2.5) + pa('M20 14 h3', 'none', 1.5) + pa('M40 14 h-3', 'none', 1.5) + ln(4, 13, 56, 13, 2) + plateV(6, 13, 12, 3) + plateV(51, 13, 12, 3),
  preacher: seat(8, 30, 14) + pa('M24 30 L36 16', 'none', 5) + ln(30, 24, 34, 44) + ln(36, 16, 44, 12, 1.5) + pa('M40 12 h12', 'none', 2.5) + plateV(52, 12, 9, 3) + ln(26, 44, 42, 44, 2.5),
  pullupbar: ln(6, 4, 6, 44, 3) + ln(6, 10, 18, 14, 2) + ln(6, 22, 18, 14, 2) + ln(18, 14, 58, 14, 3) + ln(58, 10, 58, 18, 1.5),
  dipbars: ln(10, 22, 30, 22, 3) + ln(34, 26, 54, 26, 3) + ln(14, 22, 14, 44, 2) + ln(26, 22, 26, 44, 2) + ln(38, 26, 38, 44, 2) + ln(50, 26, 50, 44, 2) + ln(10, 44, 56, 44, 2),
  powertower: ln(18, 6, 18, 44, 2.5) + ln(46, 6, 46, 44, 2.5) + ln(12, 6, 52, 6, 2.5) + rc(28, 14, 8, 16, 2, AS) + ln(18, 26, 8, 26, 2.5) + ln(46, 26, 56, 26, 2.5) + ln(18, 36, 46, 36, 1.5) + ln(12, 44, 52, 44, 2.5),
  box: pa('M12 18 L52 18 L56 44 L8 44 Z', AS) + rc(26, 26, 12, 4, 2) + ln(12, 18, 16, 12, 1.4) + ln(52, 18, 48, 12, 1.4) + ln(16, 12, 48, 12, 1.4),
  hyperext: pa('M10 42 L46 14', 'none', 2.5) + rc(36, 12, 12, 7, 3) + rc(14, 30, 8, 5, 2, AS) + ln(10, 42, 10, 44) + ln(44, 20, 52, 44) + ln(6, 44, 56, 44, 2),
  ghd: ln(8, 34, 56, 34, 2.5) + ci(40, 26, 7, AS) + rc(12, 20, 4, 14, 1) + ci(16, 22, 2.5) + ci(16, 28, 2.5) + ln(14, 34, 12, 44) + ln(52, 34, 54, 44) + ln(8, 44, 58, 44, 2),
  reversehyper: rc(8, 20, 32, 5, 2.5) + ln(14, 25, 12, 44) + ln(34, 25, 36, 44) + ci(46, 22, 2.5) + ln(46, 22, 54, 36, 2) + rc(50, 34, 8, 5, 2, AS) + ln(46, 22, 46, 44, 1.5) + ln(8, 44, 56, 44, 2),
  platform: pa('M4 40 L14 28 H50 L60 40 Z', 'none', 2) + pa('M22 28 L18 40 M42 28 L46 40', 'none', 1.2) + rc(24, 30, 16, 8, 1, AS) + ln(10, 33, 54, 33, 2) + plateV(12, 33, 9, 3) + plateV(49, 33, 9, 3),

  // ---------- Selectorized (pin) machines ----------
  chestpress: tower() + seat(10, 30) + backPad(8, 12, 20) + ln(12, 20, 30, 20, 2) + ln(30, 20, 30, 26, 1.5) + ci(30, 20, 1.8, A) + ln(30, 26, 46, 14, 1.2),
  pecdeck: tower() + seat(12, 30) + backPad(10, 10, 22) + pa('M14 12 L28 8 L30 22', 'none', 2.5) + pa('M14 12 L26 18', 'none', 1.5) + ci(30, 22, 1.8, A),
  shoulderpress: tower() + seat(10, 32) + backPad(8, 12, 22) + pa('M14 18 L24 14 L28 4', 'none', 2) + ci(28, 5, 1.8, A) + ln(24, 14, 46, 10, 1.2),
  lateralmachine: tower() + seat(10, 32) + rc(19, 14, 4, 18, 2) + pa('M22 16 L34 10', 'none', 2.5) + rc(30, 6, 8, 6, 3, AS) + ln(34, 9, 46, 10, 1.2),
  pulldown: tower(46, 2) + seat(18, 34) + rc(20, 26, 10, 4, 2, AS) + ln(10, 8, 38, 8, 2.5) + ln(24, 8, 51.5, 4, 1.2) + ln(24, 8, 24, 6, 1.2),
  seatedrow: tower() + seat(8, 32) + rc(28, 18, 4.5, 14, 2) + ln(34, 22, 40, 22, 2) + ci(34, 22, 1.8, A) + ln(40, 22, 46, 26, 1.2) + ln(30, 32, 30, 44, 2),
  assistpullup: ln(14, 4, 14, 44, 2.5) + ln(34, 4, 34, 44, 2.5) + ln(14, 4, 34, 4, 2.5) + ln(8, 10, 40, 10, 2) + ln(8, 24, 14, 24, 2.5) + ln(34, 24, 40, 24, 2.5) + rc(18, 30, 12, 4, 2, AS) + ln(24, 34, 24, 40, 1.5) + tower(44, 10),
  bicepsmachine: tower() + seat(8, 32) + pa('M20 30 L32 18', 'none', 5) + ci(32, 18, 2.2) + ln(32, 18, 36, 10, 2) + ci(36, 10, 1.8, A) + ln(36, 10, 46, 10, 1.2),
  tricepsmachine: tower() + seat(10, 30) + backPad(8, 10, 22) + ln(12, 26, 34, 26, 2) + ln(34, 26, 34, 32, 2) + ci(34, 32, 1.8, A) + ln(34, 26, 46, 14, 1.2),
  legext: tower() + seat(10, 30) + backPad(8, 12, 20) + ci(24, 30, 2.2) + ln(24, 30, 34, 38, 2.5) + rc(32, 36, 7, 4, 2, AS) + ln(24, 30, 46, 22, 1.2),
  legcurl: tower() + rc(6, 24, 30, 5, 2.5) + ln(12, 29, 10, 44) + ln(30, 29, 32, 44) + ci(38, 22, 2.2) + ln(38, 22, 40, 14, 2.5) + rc(37, 10, 7, 4, 2, AS) + ln(38, 22, 46, 26, 1.2),
  legpress: pa('M6 40 L20 40 L26 26', 'none', 2) + rc(8, 34, 14, 4, 2) + pa('M8 34 L4 24', 'none', 4) + pa('M30 38 L54 14', 'none', 2.5) + pa('M34 30 L42 22', 'none', 4) + plateV(44, 22, 12, 3.5) + ln(6, 44, 56, 44, 2) + ln(54, 14, 56, 44, 1.5),
  calfmachine: tower() + ln(20, 6, 20, 44, 2) + rc(14, 12, 16, 4, 2, AS) + rc(14, 38, 14, 4, 1) + ln(20, 10, 46, 10, 1.2),
  seatedcalf: seat(8, 28, 16) + rc(14, 20, 16, 4, 2, AS) + ln(30, 22, 44, 22, 2) + ln(44, 16, 44, 44, 2) + plateV(46, 22, 12, 3.5) + ln(52, 22, 54, 22, 2) + rc(26, 38, 10, 4, 1),
  abductor: tower() + seat(8, 30, 18) + backPad(6, 12, 20) + rc(26, 22, 4, 10, 2, AS) + rc(31, 20, 4, 10, 2, AS) + ln(28, 32, 46, 26, 1.2),
  glutekick: tower() + rc(8, 28, 20, 5, 2.5) + rc(14, 18, 6, 10, 2) + ln(14, 33, 14, 44) + ln(26, 33, 26, 44) + ci(30, 30, 2.2) + ln(30, 30, 40, 38, 2.5) + rc(38, 36, 6, 4, 1, AS),
  abmachine: tower() + seat(10, 32) + backPad(8, 14, 20) + pa('M12 14 Q22 8 26 18', 'none', 2.5) + rc(22, 16, 6, 8, 3, AS) + ln(26, 18, 46, 12, 1.2),
  backextmachine: tower() + seat(10, 32) + pa('M10 14 L14 30', 'none', 5) + ci(12, 32, 2.2) + ln(12, 32, 46, 24, 1.2) + rc(22, 38, 8, 3, 1),
  rotary: tower() + seat(10, 32) + pa('M10 32 Q8 20 16 16', 'none', 2) + ci(20, 18, 7) + pa('M14 12 a8 8 0 0 1 12 0', 'none', 2.5) + rc(14, 14, 12, 6, 3, AS),
  hipthrust: rc(8, 24, 6, 14, 2) + rc(14, 34, 26, 4, 2) + ci(36, 20, 2.2) + ln(36, 20, 26, 28, 2.5) + rc(22, 26, 9, 4, 2, AS) + ln(36, 20, 52, 20, 2) + plateV(46, 20, 12, 3.5) + ln(36, 20, 40, 44, 2) + ln(8, 44, 56, 44, 2),

  // ---------- Plate-loaded machines ----------
  smith: ln(16, 4, 16, 44, 2.5) + ln(48, 4, 48, 44, 2.5) + ln(12, 4, 52, 4, 2.5) + ln(4, 20, 60, 20, 2.5) + plateV(6, 20, 14, 3) + plateV(55, 20, 14, 3) + rc(14, 18, 4, 4, 1) + rc(46, 18, 4, 4, 1) + ln(10, 44, 54, 44, 2.5),
  hacksquat: pa('M12 44 L44 8', 'none', 2.5) + pa('M20 44 L52 8', 'none', 1.4) + rc(26, 20, 10, 12, 2, AS) + rc(30, 14, 8, 4, 2) + plateV(38, 18, 12, 3.5) + rc(6, 38, 16, 4, 1) + ln(4, 44, 56, 44, 2),
  pendulum: ln(48, 4, 48, 44, 2.5) + ci(48, 8, 2.5) + ln(48, 8, 22, 16, 2.5) + rc(18, 12, 10, 4, 2, AS) + rc(20, 18, 5, 14, 2) + plateV(52, 8, 12, 3.5) + rc(10, 38, 20, 4, 1) + ln(6, 44, 56, 44, 2),
  beltsquat: rc(8, 36, 30, 6, 1) + ln(38, 34, 52, 26, 2.5) + ci(52, 26, 2.2) + plateV(46, 30, 12, 3.5) + pa('M23 36 L23 26', 'none', 1.2) + pa('M17 24 Q23 30 29 24', 'none', 3) + ln(4, 44, 58, 44, 2),
  vsquat: ci(48, 36, 2.5) + ln(48, 36, 20, 16, 2.5) + rc(16, 12, 10, 4, 2, AS) + plateV(36, 26, 12, 3.5) + rc(12, 38, 18, 4, 1) + ln(48, 36, 48, 44, 2) + ln(6, 44, 56, 44, 2),
  isochest: seat(8, 30) + backPad(6, 10, 22) + lever(30, 8, 34, 24) + ln(12, 22, 34, 24, 1.5) + ln(30, 8, 30, 44, 2) + ground(),
  isoincline: seat(8, 32) + pa('M8 32 L14 12', 'none', 5) + lever(34, 6, 36, 20) + ln(16, 16, 36, 20, 1.5) + ln(34, 6, 34, 44, 2) + ground(),
  isoshoulder: seat(8, 32) + backPad(6, 10, 22) + lever(34, 30, 28, 8) + ln(12, 14, 28, 8, 1.5) + ln(34, 30, 34, 44, 2) + ground(),
  isorow: rc(6, 32, 14, 4, 2) + ln(13, 36, 13, 44) + rc(22, 16, 4.5, 16, 2) + lever(40, 40, 34, 18) + ln(34, 18, 28, 20, 1.5) + ground(),
  isopulldown: seat(14, 34) + rc(16, 26, 10, 4, 2, AS) + ln(8, 4, 48, 4, 2.5) + ln(48, 4, 48, 44, 2.5) + lever(48, 4, 26, 12) + ground(),
  tbar: ci(52, 40, 2.5) + ln(52, 40, 18, 18, 2.5) + plateV(26, 23, 16, 4) + ln(16, 17, 12, 22, 2.5) + ln(18, 18, 14, 14, 2.5) + rc(28, 34, 16, 4, 2, AS) + ln(36, 38, 36, 44, 1.5) + ground(),
  isolegext: seat(8, 30) + backPad(6, 12, 20) + ci(22, 30, 2.2) + ln(22, 30, 32, 38, 2.5) + rc(30, 36, 7, 4, 2, AS) + ln(22, 30, 40, 22, 2) + plateV(40, 22, 12, 3.5) + ground(),
  shrugmachine: rc(16, 38, 32, 4, 1) + ln(12, 38, 12, 14, 2) + ln(52, 38, 52, 14, 2) + ci(12, 14, 2.2) + ci(52, 14, 2.2) + ln(12, 14, 24, 26, 2.5) + ln(52, 14, 40, 26, 2.5) + plateV(16, 19, 11, 3) + plateV(44.5, 19, 11, 3) + ground(),

  // ---------- Cables ----------
  cable: rc(26, 4, 12, 40, 1.5) + ci(32, 9, 2.2) + ln(32, 11, 32, 22, 1.2) + Array.from({ length: 6 }, (_, i) => rc(28, 26 + i * 2.9, 8, 2.2, 0.6, A)).join('') + ln(38, 16, 52, 16, 2) + ci(51, 16, 2) + pa('M51 18 L48 30', 'none', 1.2) + pa('M44 30 h8', 'none', 2.5) + ground(),
  cablecross: rc(4, 4, 10, 40, 1.5) + rc(50, 4, 10, 40, 1.5) + ln(4, 4, 60, 4, 2.5) + Array.from({ length: 4 }, (_, i) => rc(6, 32 + i * 2.9, 6, 2.2, 0.6, A) + rc(52, 32 + i * 2.9, 6, 2.2, 0.6, A)).join('') + ci(14, 12, 2) + ci(50, 12, 2) + pa('M14 14 L28 26', 'none', 1.2) + pa('M50 14 L36 26', 'none', 1.2) + ci(28, 27, 1.8, A) + ci(36, 27, 1.8, A) + ground(),
  functrainer: rc(22, 6, 20, 38, 2) + Array.from({ length: 5 }, (_, i) => rc(26, 28 + i * 2.9, 12, 2.2, 0.6, A)).join('') + ln(22, 10, 10, 20, 2.5) + ln(42, 10, 54, 20, 2.5) + ci(10, 20, 2) + ci(54, 20, 2) + pa('M10 22 L12 32', 'none', 1.2) + pa('M54 22 L52 32', 'none', 1.2) + ground(),
  cablerow: rc(4, 34, 34, 4, 2) + ln(10, 38, 10, 44) + ln(32, 38, 32, 44) + rc(14, 30, 10, 4, 2) + pa('M40 28 L42 40', 'none', 3) + tower(48, 14) + ci(53, 40, 2) + ln(51, 40, 34, 32, 1.2) + ln(32, 30, 32, 34, 2.5),

  // ---------- Cardio ----------
  treadmill: pa('M4 40 L46 38', 'none', 4) + ln(8, 42, 8, 44) + ln(42, 40, 42, 44) + ln(44, 38, 50, 12, 2.5) + rc(44, 6, 14, 7, 2, AS) + ln(50, 18, 36, 20, 2) + ln(4, 44, 54, 44, 1.2),
  curvedtread: pa('M6 30 Q26 46 46 30', 'none', 4) + pa('M6 30 L6 44 M46 30 L46 44', 'none', 1.5) + ln(46, 30, 52, 12, 2.5) + rc(48, 6, 10, 6, 2, AS) + ln(52, 16, 38, 20, 2) + ln(4, 44, 54, 44, 1.2),
  bike: ci(16, 32, 9, AS) + ci(16, 32, 2) + ln(16, 32, 36, 32, 2) + ln(36, 32, 38, 16, 2.5) + rc(32, 13, 12, 3.5, 1.5) + ln(16, 23, 16, 14, 2.5) + ln(10, 12, 20, 12, 2.5) + ci(30, 32, 3.5) + ln(30, 32, 26, 38, 2) + ln(8, 44, 46, 44, 2.5),
  recumbent: rc(30, 28, 14, 4, 2) + pa('M44 28 L50 12', 'none', 5) + ln(36, 32, 36, 44, 2) + ln(36, 36, 14, 36, 2) + ci(12, 32, 7, AS) + ci(18, 32, 3) + ln(18, 32, 22, 26, 2) + ln(14, 24, 22, 20, 2) + ln(6, 44, 54, 44, 2.5),
  airbike: ci(16, 30, 10, AS) + ln(16, 20, 16, 40, 1.2) + ln(6, 30, 26, 30, 1.2) + ln(9, 23, 23, 37, 1.2) + ln(23, 23, 9, 37, 1.2) + ln(16, 30, 36, 34, 2) + ln(36, 34, 40, 18, 2.5) + rc(36, 15, 10, 3.5, 1.5) + ln(18, 20, 24, 6, 2.5) + ci(30, 32, 3) + ln(8, 44, 46, 44, 2.5),
  rower: ln(18, 40, 60, 40, 2.5) + ci(12, 32, 9, AS) + ci(12, 32, 2) + rc(40, 34, 10, 4, 2) + rc(22, 30, 4, 10, 1) + ln(18, 30, 28, 26, 1.2) + ln(26, 26, 30, 26, 2.5) + ln(58, 40, 58, 44) + ln(6, 44, 60, 44, 1.2),
  skierg: ln(32, 4, 32, 44, 3) + ci(32, 8, 3, AS) + pa('M30 10 L24 26', 'none', 1.2) + pa('M34 10 L40 26', 'none', 1.2) + ln(22, 26, 22, 31, 3) + ln(42, 26, 42, 31, 3) + rc(14, 40, 36, 4, 1),
  elliptical: ci(48, 30, 8, AS) + rc(8, 40, 46, 3, 1) + pa('M48 30 L24 36', 'none', 2) + rc(18, 34, 10, 3, 1) + ln(26, 36, 20, 8, 2) + ln(14, 10, 22, 6, 2.5) + ln(14, 40, 18, 18, 2) + rc(12, 14, 10, 5, 2) + ln(6, 44, 58, 44, 1.2),
  stairs: pa('M14 44 V36 H22 V28 H30 V20 H38 V12 H46', 'none', 2.5) + ln(10, 44, 50, 44, 2.5) + ln(50, 44, 50, 8, 2) + ln(10, 44, 10, 20, 2) + ln(10, 20, 44, 4, 2) + rc(44, 2, 12, 6, 2, AS),
  vclimber: ln(32, 2, 32, 44, 3) + rc(26, 40, 12, 4, 1) + rc(27, 10, 10, 4, 1, AS) + ln(22, 12, 42, 12, 2.5) + rc(26, 28, 12, 4, 1, AS) + ln(20, 30, 44, 30, 2) + ln(20, 44, 44, 44, 2.5),

  // ---------- Functional & rigs ----------
  sled: pa('M6 42 H50 Q56 42 56 36', 'none', 2.5) + rc(10, 34, 36, 6, 1) + ln(16, 34, 20, 10, 2.5) + ln(28, 34, 32, 10, 2.5) + ln(38, 34, 38, 22, 2) + plateV(36.3, 26, 12, 3.5) + ln(4, 44, 60, 44, 1.2),
  battleropes: rc(52, 26, 8, 14, 1, AS) + pa('M52 30 Q44 22 38 30 T24 30 T10 26', 'none', 3) + pa('M52 36 Q44 42 38 34 T24 36 T10 40', 'none', 3) + ln(6, 26, 10, 26, 4) + ln(6, 40, 10, 40, 4) + ground(),
  trx: ln(18, 3, 46, 3, 3) + ci(32, 6, 2.5) + pa('M32 8 L22 34 M32 8 L42 34', 'none', 2.2) + rc(18, 34, 8, 3, 1.5, A) + rc(38, 34, 8, 3, 1.5, A),
  rings: ln(8, 3, 56, 3, 3) + ln(22, 3, 22, 24, 1.5) + ln(42, 3, 42, 24, 1.5) + ci(22, 30, 6, 'none', 3) + ci(42, 30, 6, 'none', 3),
  climbrope: ln(8, 3, 56, 3, 3) + ci(32, 6, 2) + pa('M32 8 Q36 14 32 20 T32 32 T32 44', 'none', 3) + ln(28, 22, 36, 22, 1.2) + ln(28, 34, 36, 34, 1.2),
  tire: `<ellipse cx="32" cy="34" rx="26" ry="9" fill="${AS}" stroke-width="3"/><ellipse cx="32" cy="34" rx="13" ry="4" stroke-width="2"/>` + pa('M10 30 l3 4 M18 27 l2 5 M27 25.5 l1 5 M37 25.5 l-1 5 M46 27 l-2 5 M54 30 l-3 4', 'none', 1.5),
  turf: pa('M20 8 L4 44 M44 8 L60 44', 'none', 2) + pa('M32 8 L32 44', 'none', 1.2) + pa('M17 16 H47 M13 26 H51 M8 36 H56', 'none', 1.2) + rc(22, 34, 20, 6, 2, AS),
  rig: ln(6, 4, 6, 44, 2.5) + ln(24, 4, 24, 44, 2.5) + ln(40, 4, 40, 44, 2.5) + ln(58, 4, 58, 44, 2.5) + ln(6, 4, 58, 4, 2.5) + ln(6, 12, 58, 12, 1.5) + ln(10, 22, 20, 22, 2) + plateV(9, 22, 8, 2.5) + plateV(18.5, 22, 8, 2.5) + ln(44, 30, 54, 30, 1.5) + ln(4, 44, 60, 44, 2),

  // ---------- Small gear ----------
  bands: `<ellipse cx="32" cy="24" rx="24" ry="13" stroke="${A}" stroke-width="4" fill="none"/><ellipse cx="32" cy="28" rx="18" ry="9" stroke-width="2.5" fill="none" opacity="0.6"/>`,
  minibands: `<ellipse cx="18" cy="22" rx="10" ry="7" stroke="${A}" stroke-width="4" fill="none"/><ellipse cx="44" cy="22" rx="10" ry="7" stroke-width="4" fill="none" opacity="0.7"/><ellipse cx="31" cy="34" rx="10" ry="7" stroke="${A}" stroke-width="4" fill="none" opacity="0.6"/>`,
  abwheel: ci(32, 28, 13, AS) + ci(32, 28, 5) + ln(8, 28, 56, 28, 3) + rc(4, 25, 8, 6, 3, 'currentColor') + rc(52, 25, 8, 6, 3, 'currentColor'),
  jumprope: pa('M12 34 Q32 -6 52 34', 'none', 2) + rc(8, 34, 6, 10, 2, A) + rc(50, 34, 6, 10, 2, A),
  stabilityball: ci(32, 26, 17, AS) + pa('M22 16 Q26 12 32 12', 'none', 2.5) + ground(10, 54),
  bosu: pa('M8 38 Q32 6 56 38 Z', AS) + rc(6, 38, 52, 5, 2) + pa('M20 26 Q32 20 44 26', 'none', 1.2),
  parallettes: pa('M6 42 L10 24 H24 L28 42', 'none', 2.5) + pa('M36 42 L40 24 H54 L58 42', 'none', 2.5) + ln(10, 24, 24, 24, 4) + ln(40, 24, 54, 24, 4) + ground(),
  foamroller: `<ellipse cx="12" cy="28" rx="5" ry="11" fill="${AS}" stroke-width="2"/>` + pa('M12 17 H52 M12 39 H52', 'none', 2) + `<ellipse cx="52" cy="28" rx="5" ry="11" stroke-width="2" fill="none"/>` + pa('M22 18 V38 M32 18 V38 M42 18 V38', 'none', 1.2),
  mat: pa('M4 40 L36 40 L48 32 L16 32 Z', AS) + ci(50, 30, 8) + ci(50, 30, 4) + ln(4, 44, 60, 44, 1.2),
  ankleweights: rc(8, 16, 20, 22, 6, A) + rc(36, 16, 20, 22, 6, A) + ln(8, 27, 28, 27, 1.5) + ln(36, 27, 56, 27, 1.5) + rc(14, 12, 8, 4, 1) + rc(42, 12, 8, 4, 1),
};

// Generic fallback for anything without its own drawing (custom items).
const FALLBACK = dumbbell(32, 26, 1.6);

export function EquipmentArt({ id, size = 64, className = '', title }) {
  const body = ART[id] || FALLBACK;
  return (
    <svg
      viewBox="0 0 64 48"
      width={size}
      height={(size * 48) / 64}
      className={className}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
      // Static markup built from the constants above; nothing user-typed goes in.
      dangerouslySetInnerHTML={{ __html: body }}
    />
  );
}

export const hasArt = (id) => !!ART[id];
export const artMarkup = (id) => ART[id] || FALLBACK;
