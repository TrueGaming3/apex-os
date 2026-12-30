// The recipe library: 1000 ready-made recipes, built from the short notes in
// this folder. This file is loaded lazily (see src/lib/recipes.js) so the
// recipes never slow down app start, and they are never copied into the
// user's saved data. Saving one only stores its id.
import { buildMains } from './mains.js';
import { buildWok } from './wok.js';
import { buildMexican } from './mexican.js';
import { buildFried } from './fried.js';
import { buildEveryday } from './everyday.js';
import { buildClassics1 } from './classics1.js';
import { buildClassics2 } from './classics2.js';

export { ING } from './ing.js';

export const LIBRARY_SIZE = 1000;

function build() {
  // Hand-written recipes first; the generated protein + flavor mains fill the
  // rest, leaving out the heaviest combos so the total is exactly 1000.
  const fixed = [...buildClassics1(), ...buildClassics2(), ...buildWok(), ...buildMexican(), ...buildFried(), ...buildEveryday()];
  const room = LIBRARY_SIZE - fixed.length;
  const mains = buildMains();
  const keep = new Set([...mains].sort((a, b) => a.kcal - b.kcal).slice(0, room).map((r) => r.id));
  const all = [...fixed, ...mains.filter((r) => keep.has(r.id))];
  const seen = new Set();
  return all.filter((r) => (seen.has(r.id) ? false : seen.add(r.id)));
}

export const LIBRARY = build();
