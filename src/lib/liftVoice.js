// What the lifting voice coach says when rest is over: the next open set,
// starting from the exercise you just worked on.
import { getExercise } from '../data/exercises.js';

export function nextSet(w) {
  const items = w?.exercises || [];
  let cur = -1;
  let latest = '';
  items.forEach((it, i) => it.sets.forEach((s) => s.done && (s.doneAt || '') >= latest && ((latest = s.doneAt || ''), (cur = i))));
  const open = (it) => it && it.sets.some((s) => !s.done);
  const doneN = (it) => it.sets.filter((s) => s.done && s.type !== 'warmup').length;
  const here = items[cur];
  // Superset partners take turns: the one with the fewest sets done goes next.
  const group = here?.group ? items.filter((it) => it.group === here.group && open(it)).sort((a, b) => doneN(a) - doneN(b)) : [];
  const item = group[0] || (open(here) ? here : [...items.slice(cur + 1), ...items.slice(0, Math.max(0, cur))].find(open));
  if (!item) return null;
  const set = item.sets.find((s) => !s.done);
  return { item, set, changed: item !== here, nth: item.sets.filter((s) => s.type !== 'warmup').indexOf(set) + 1, of: item.sets.filter((s) => s.type !== 'warmup').length };
}

export function nextSetLine(state) {
  const n = nextSet(state.activeWorkout);
  if (!n) return 'Rest over. That was your last set. Finish strong.';
  const ex = getExercise(n.item.exId, state.customExercises);
  const wt = n.set.weight ?? n.set.target?.weight;
  const reps = n.set.reps ?? n.set.target?.reps;
  const sec = n.set.seconds ?? n.set.target?.seconds;
  const what = ex?.mode === 'cardio' ? '' : sec ? `${sec} seconds` : wt ? `${wt} pounds for ${reps}` : reps ? `${reps} reps` : '';
  const which = n.set.type === 'warmup' ? 'Warm-up set' : n.nth === n.of && n.of > 1 ? 'Last set' : `Set ${n.nth} of ${n.of}`;
  return `Rest over. ${n.changed ? `Next: ${ex?.name}. ` : ''}${which}${what ? `, ${what}` : ''}.`;
}
