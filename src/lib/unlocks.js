// Things to unlock in Game mode: background looks (by level) and titles (any
// badge you've earned, worn on your Game card). Only the choice is stored
// (state.game.look, state.game.title); what's unlocked comes from simulate().
import { BADGES } from './game.js';

// a and b are the two soft lights behind every screen, as r,g,b.
export const LOOKS = [
  { id: 'midnight', name: 'Midnight', level: 1, a: '10,132,255', b: '48,209,88' },
  { id: 'ember', name: 'Ember', level: 5, a: '255,120,40', b: '255,55,95' },
  { id: 'violet', name: 'Violet hour', level: 10, a: '191,90,242', b: '94,92,230' },
  { id: 'lagoon', name: 'Lagoon', level: 15, a: '64,210,220', b: '10,132,255' },
  { id: 'rose', name: 'Rose', level: 20, a: '255,105,160', b: '191,90,242' },
  { id: 'forest', name: 'Deep forest', level: 25, a: '48,209,88', b: '150,190,60' },
  { id: 'dawn', name: 'First light', level: 30, a: '255,190,90', b: '255,110,140' },
  { id: 'steel', name: 'Steel', level: 35, a: '170,185,215', b: '110,130,170' },
  { id: 'aurora', name: 'Aurora', level: 40, a: '60,230,170', b: '170,90,255' },
  { id: 'crimson', name: 'Crimson', level: 45, a: '255,69,58', b: '150,20,60' },
  { id: 'apex', name: 'Apex gold', level: 50, a: '255,214,10', b: '255,69,58' },
  { id: 'nebula', name: 'Nebula', level: 60, a: '120,80,255', b: '255,80,180' },
  { id: 'solar', name: 'Solar flare', level: 75, a: '255,230,120', b: '255,110,20' },
  { id: 'void', name: 'The void', level: 100, a: '235,235,255', b: '90,60,200' },
];
export const lookOf = (state) => LOOKS.find((l) => l.id === state.game?.look) || LOOKS[0];
export const nextLook = (level) => LOOKS.find((l) => l.level > level) || null;

// The title on your Game card: a badge's name, or null for your rank.
export function titleOf(state, sim) {
  const id = state.game?.title;
  return id && sim.badges[id] ? BADGES.find((b) => b.id === id)?.name || null : null;
}

// The badges you're closest to, so there is always something just ahead.
export function closestBadges(sim, n = 3) {
  return BADGES.filter((b) => !sim.badges[b.id])
    .map((b) => ({ ...b, have: Math.min(b.at, sim.counts[b.count] || 0), pct: Math.min(0.99, (sim.counts[b.count] || 0) / b.at) }))
    .filter((b) => b.pct > 0)
    .sort((x, y) => y.pct - x.pct)
    .slice(0, n);
}
