import React, { useEffect, useMemo, useState } from 'react';
import { Check, ChefHat, Copy, History, Minus, Plus, Star, Search } from 'lucide-react';
import { useStore, getDay } from '../../state/store.jsx';
import { Sheet, Button, Chip, TextInput, DateInput, Empty, cx } from '../../components/ui.jsx';
import { withUndo, haptic } from '../../components/gestures.jsx';
import { addFoodItems } from '../../components/food.jsx';
import { isDrink } from '../../lib/alcohol.js';
import { favRecipes } from '../../lib/saved.js';
import { myRecipes, useLibrary } from '../../lib/recipes.js';
import { addDays, fmt, fmtDay, lastNDays, todayKey } from '../../lib/util.js';

export const dayName = (k) => {
  const t = todayKey();
  if (k === t) return 'Today';
  if (k === addDays(t, -1)) return 'Yesterday';
  if (k === addDays(t, 1)) return 'Tomorrow';
  return fmtDay(k);
};
const onDay = (k) => (['Today', 'Yesterday', 'Tomorrow'].includes(dayName(k)) ? dayName(k).toLowerCase() : dayName(k));

const fromFood = (f, src) => ({ name: f.name, portion: f.portion || '', kcal: f.kcal || 0, p: f.p || 0, c: f.c || 0, f: f.f || 0, grade: f.grade || null, source: src, ...(f.recipeId ? { recipeId: f.recipeId } : {}), ...(f.alcohol ? { alcohol: { ...f.alcohol } } : {}) });
const fromRecipe = (r) => ({ name: r.name, portion: '1 serving', kcal: r.kcal || 0, p: r.p || 0, c: r.c || 0, f: r.f || 0, grade: r.builtIn ? { score: 90, color: 'green' } : null, source: 'recipe', recipeId: r.id });

// Everything you could want to log again: starred foods and meals, what you
// ate in the last 30 days, and your recipes (when you search).
function useFoodChoices(open, q) {
  const { state } = useStore();
  const lib = useLibrary();
  return useMemo(() => {
    if (!open) return [];
    const out = new Map();
    const add = (item, kind) => {
      const k = item.name.trim().toLowerCase();
      if (k && !out.has(k)) out.set(k, { key: k, item, kind });
    };
    state.favorites.forEach((f) => add(fromFood(f, 'favorite'), 'fav'));
    favRecipes(state).forEach((r) => add(fromRecipe(r), 'recipe'));
    for (const k of lastNDays(30).reverse()) for (const f of [...(state.days[k]?.food || [])].reverse()) add(fromFood(f, 'again'), 'recent');
    const words = q.trim().toLowerCase();
    if (!words) return [...out.values()].slice(0, 40);
    myRecipes(state).forEach((r) => add(fromRecipe(r), 'recipe'));
    return [...out.values()].filter((x) => x.key.includes(words)).slice(0, 40);
  }, [open, q, state.favorites, state.favRecipes, state.days, state.recipes, state.savedLibrary, lib]); // eslint-disable-line react-hooks/exhaustive-deps
}

const KIND_ICON = { fav: Star, recipe: ChefHat, recent: History };

// Tick several foods, set how many of each, and log them all in one go.
export function PickFoodsSheet({ open, onClose, dayKey }) {
  const { updateMasterState } = useStore();
  const [q, setQ] = useState('');
  const [picked, setPicked] = useState({}); // key -> { item, qty }
  useEffect(() => {
    if (!open) return;
    setQ('');
    setPicked({});
  }, [open]);
  const list = useFoodChoices(open, q);
  const chosen = Object.values(picked);
  const kcal = chosen.reduce((a, x) => a + x.item.kcal * x.qty, 0);
  const setQty = (key, item, qty) =>
    setPicked((p) => {
      const n = { ...p };
      if (qty <= 0) delete n[key];
      else n[key] = { item, qty };
      return n;
    });
  const log = () => {
    const items = chosen.map((x) => ({ ...x.item, qty: x.qty }));
    withUndo(updateMasterState, `Logged ${items.length} ${items.length === 1 ? 'food' : 'foods'}, ${fmt(kcal)} kcal`, (d) => addFoodItems(d, items, dayKey));
    onClose();
  };
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={`Log several foods, ${onDay(dayKey)}`}
      footer={
        <Button variant="primary" size="lg" full disabled={!chosen.length} onClick={log}>
          {chosen.length ? `Log ${chosen.length} ${chosen.length === 1 ? 'food' : 'foods'}, ${fmt(kcal)} kcal` : 'Tap the foods you ate'}
        </Button>
      }
    >
      <div className="relative mb-3">
        <Search size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-label3" aria-hidden />
        <TextInput value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search favorites, recent foods, recipes" aria-label="Search foods" className="!pl-11" />
      </div>
      <ul className="space-y-1.5">
        {list.map(({ key, item, kind }) => {
          const n = picked[key]?.qty || 0;
          const Icon = KIND_ICON[kind];
          return (
            <li key={key} className={cx('flex items-center rounded-2xl pr-1', n ? 'bg-vital/15' : 'bg-pill')}>
              <button
                type="button"
                aria-pressed={n > 0}
                onClick={() => {
                  haptic();
                  setQty(key, item, n ? 0 : 1);
                }}
                className="flex min-h-[56px] min-w-0 flex-1 items-center gap-3 py-2 pl-3.5 text-left"
              >
                <span className={cx('grid h-6 w-6 shrink-0 place-items-center rounded-full', n ? 'bg-vital text-black' : 'bg-white/10 text-label2')} aria-hidden>
                  {n ? <Check size={15} strokeWidth={3} /> : <Icon size={12} />}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-sub font-semibold">{item.name}</span>
                  <span className="block truncate font-round text-cap tabular-nums text-label2">
                    {fmt(item.kcal * (n || 1))} kcal, {fmt(item.p * (n || 1))} g protein{item.portion ? ` · ${item.portion}` : ''}
                  </span>
                </span>
              </button>
              {n > 0 && (
                <span className="flex shrink-0 items-center">
                  <button type="button" aria-label={`Less ${item.name}`} onClick={() => setQty(key, item, n - 0.5)} className="grid h-11 w-10 place-items-center active:scale-[0.92]">
                    <Minus size={16} aria-hidden />
                  </button>
                  <span className="w-8 text-center font-round text-sub font-bold tabular-nums" aria-live="polite">
                    {fmt(n, 1)}
                  </span>
                  <button type="button" aria-label={`More ${item.name}`} onClick={() => setQty(key, item, n + 0.5)} className="grid h-11 w-10 place-items-center active:scale-[0.92]">
                    <Plus size={16} aria-hidden />
                  </button>
                </span>
              )}
            </li>
          );
        })}
      </ul>
      {!list.length && <Empty icon={Search} title={q ? 'No match' : 'Nothing to pick yet'} text={q ? 'Try fewer letters, or log it by hand.' : 'Foods you star or log show up here, ready to tick.'} />}
    </Sheet>
  );
}

// Copies foods from one day onto one or more other days, for the same lunch
// all week or yesterday’s dinner again.
export function CopyMealsSheet({ open, onClose, from, to = null }) {
  const { state, updateMasterState } = useStore();
  const foods = getDay(state, from).food;
  const [skip, setSkip] = useState({});
  const [days, setDays] = useState([]);
  useEffect(() => {
    if (!open) return;
    setSkip(Object.fromEntries(foods.filter(isDrink).map((f) => [f.id, true])));
    setDays(to ? [to] : []);
  }, [open, from, to]); // eslint-disable-line react-hooks/exhaustive-deps
  const today = todayKey();
  const near = Array.from({ length: 8 }, (_, i) => addDays(today, i - 1)).filter((k) => k !== from);
  const shown = [...new Set([...near, ...days])].sort();
  const chosen = foods.filter((f) => !skip[f.id]);
  const kcal = chosen.reduce((a, f) => a + f.kcal * f.qty, 0);
  const toggle = (k) => setDays((xs) => (xs.includes(k) ? xs.filter((x) => x !== k) : [...xs, k].sort()));
  const copy = () => {
    const where = days.length === 1 ? onDay(days[0]) : `${days.length} days`;
    withUndo(updateMasterState, `Copied ${chosen.length} ${chosen.length === 1 ? 'food' : 'foods'} to ${where}`, (d) => {
      for (const k of days) addFoodItems(d, chosen.map(({ id, ...f }) => ({ ...structuredClone(f) })), k);
    });
    onClose();
  };
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={`Copy food from ${onDay(from)}`}
      footer={
        <Button variant="primary" size="lg" full icon={Copy} disabled={!chosen.length || !days.length} onClick={copy}>
          {!days.length ? 'Pick a day' : !chosen.length ? 'Pick a food' : `Copy ${chosen.length} to ${days.length === 1 ? onDay(days[0]) : `${days.length} days`}`}
        </Button>
      }
    >
      <p className="mb-2 text-foot font-semibold text-label2">Copy to</p>
      <div className="flex flex-wrap gap-1.5">
        {shown.map((k) => (
          <Chip key={k} active={days.includes(k)} onClick={() => toggle(k)}>
            {dayName(k)}
          </Chip>
        ))}
      </div>
      <label className="mt-2 block">
        <span className="mb-1 block text-cap text-label2">Or another day</span>
        <DateInput value="" onChange={(k) => k && k !== from && !days.includes(k) && toggle(k)} />
      </label>
      <p className="mb-2 mt-4 flex justify-between text-foot font-semibold text-label2">
        <span>Foods</span>
        <span className="font-round tabular-nums">{fmt(kcal)} kcal a day</span>
      </p>
      <ul className="space-y-1.5">
        {foods.map((f) => {
          const on = !skip[f.id];
          return (
            <li key={f.id}>
              <button type="button" role="checkbox" aria-checked={on} onClick={() => setSkip((s) => ({ ...s, [f.id]: on }))} className={cx('flex min-h-[52px] w-full items-center gap-3 rounded-2xl px-3.5 py-2 text-left', on ? 'bg-vital/15' : 'bg-pill')}>
                <span className={cx('grid h-6 w-6 shrink-0 place-items-center rounded-full', on ? 'bg-vital text-black' : 'bg-white/10')} aria-hidden>
                  {on && <Check size={15} strokeWidth={3} />}
                </span>
                <span className="min-w-0 flex-1 truncate text-sub font-semibold">{f.name}</span>
                <span className="shrink-0 font-round text-cap tabular-nums text-label2">{fmt(f.kcal * f.qty)} kcal</span>
              </button>
            </li>
          );
        })}
      </ul>
    </Sheet>
  );
}
