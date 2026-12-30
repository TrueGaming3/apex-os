// Routine timing: when you'll be done, and how to fit a routine into less time.
import { sum } from './util.js';

export const routineSeconds = (steps) => sum(steps.map((s) => Number(s.seconds) || 60));

const HALF = 0.5; // no step is squeezed below half its time

// Fits steps into `budget` seconds. Steps get shorter first, down to half.
// If that's not enough, whole steps drop out, longest first, but never one
// marked keep. Returns { steps, cut, total, fits }.
export function trimSteps(steps, budget) {
  let kept = [...steps];
  const floor = (xs) => sum(xs.map((s) => Math.max(5, (Number(s.seconds) || 60) * HALF)));
  while (floor(kept) > budget && kept.length > 1) {
    const free = kept.filter((s) => !s.keep);
    if (!free.length) break;
    const out = free.reduce((a, b) => ((b.seconds || 60) >= (a.seconds || 60) ? b : a));
    kept = kept.filter((s) => s !== out);
  }
  const k = Math.min(1, Math.max(HALF, budget / Math.max(1, routineSeconds(kept))));
  const out = kept.map((s) => ({ ...s, seconds: Math.max(5, Math.floor(((Number(s.seconds) || 60) * k) / 5) * 5) }));
  const ids = new Set(out.map((s) => s.id));
  return { steps: out, cut: steps.filter((s) => !ids.has(s.id)), total: routineSeconds(out), fits: routineSeconds(out) <= budget + 1 };
}

// Shorter times to offer for what's left, in minutes.
export function trimChoices(seconds) {
  const m = seconds / 60;
  const steps = m > 40 ? [10, 20, 30, 45, 60] : m > 15 ? [5, 10, 15, 20, 30] : [2, 3, 5, 8, 10];
  return steps.filter((x) => x < m - 0.4).slice(-4);
}

export const doneBy = (seconds, now = Date.now()) => new Date(now + seconds * 1000).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
