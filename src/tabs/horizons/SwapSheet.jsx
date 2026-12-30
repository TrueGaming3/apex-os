// What to use when you don't have an ingredient: amount, macros and what changes.
import React from 'react';
import { RotateCcw } from 'lucide-react';
import { useStore } from '../../state/store.jsx';
import { Button, Sheet, toast, cx } from '../../components/ui.jsx';
import { fmtAmount, pluralize } from '../../lib/kitchen.js';
import { basicsOf, findInPantry, isBasic, usablePantry } from '../../lib/pantry.js';
import { plainName, saveSwap, swapsFor } from '../../lib/swaps.js';

const sign = (n) => `${n > 0 ? '+' : '−'}${Math.abs(Math.round(n))}`;
function macroText(d) {
  if (!d) return 'Calories not worked out for this amount';
  const bits = [Math.abs(d.kcal) >= 3 && `${sign(d.kcal)} kcal`, Math.abs(d.p) >= 1 && `${sign(d.p)} g protein`, Math.abs(d.c) >= 1 && `${sign(d.c)} g carbs`, Math.abs(d.f) >= 1 && `${sign(d.f)} g fat`].filter(Boolean);
  return bits.length ? `${bits.join(', ')} a serving` : 'Same calories and macros';
}

// ing: the ingredient as the recipe has it now. recipe: the recipe on screen.
export function SwapSheet({ recipe, ing, factor, onClose }) {
  const { state, updateMasterState } = useStore();
  if (!ing) return <Sheet open={false} onClose={onClose} title="" />;
  const base = ing.swapFrom || ing;
  const pantry = usablePantry(state.pantry || []);
  const basics = basicsOf(state);
  const have = (name) => !!findInPantry(pantry, name) || isBasic(basics, name);
  const options = swapsFor(base, recipe.servings || 1)
    .map((o) => ({ ...o, have: have(o.item) }))
    .sort((a, b) => b.have - a.have);
  const name = plainName(base.item).toLowerCase();
  const put = (swap) => updateMasterState((d) => saveSwap(d, recipe.id, base.item, swap));
  const use = (o) => {
    const { have: _, ...swap } = o;
    const before = state.recipeSwaps?.[recipe.id]?.[base.item] || null;
    put(swap);
    toast(`Using ${o.item} instead of ${name}`, { action: { label: 'Undo', onClick: () => put(before) } });
    onClose();
  };
  return (
    <Sheet
      open
      onClose={onClose}
      title={`Instead of ${name}`}
      footer={
        ing.swapFrom && (
          <Button full icon={RotateCcw} onClick={() => { put(null); toast(`Back to ${name}`); onClose(); }}>
            Go back to {name}
          </Button>
        )
      }
    >
      <p className="mb-3 px-1 text-foot text-label2">The recipe, its calories, and your grocery list from here on use your pick.</p>
      <ul className="space-y-2">
        {options.map((o) => {
          const on = ing.swapFrom && ing.item === o.item;
          const qty = o.qty == null ? null : o.qty * factor;
          return (
            <li key={o.item}>
              <button type="button" aria-pressed={!!on} onClick={() => (on ? onClose() : use(o))} className={cx('w-full rounded-[20px] border bg-pill p-3.5 text-left active:scale-[0.98]', on ? 'border-vital/60' : 'border-transparent')}>
                <span className="flex items-baseline justify-between gap-2">
                  <span className="text-sub font-semibold">
                    {qty != null && <span className="mr-1.5 font-round tabular-nums">{fmtAmount(qty, o.unit, { tidyUp: true })}</span>}
                    {pluralize(o.item, o.unit ? 1 : qty || 1)}
                  </span>
                  <span className={cx('shrink-0 text-foot font-semibold', on ? 'text-vital' : o.have ? 'text-[#64D2FF]' : 'text-signal')}>{on ? 'Using it' : o.have ? 'You have it' : 'Use'}</span>
                </span>
                <span className="mt-0.5 block text-foot text-label2">{o.note}</span>
                <span className="mt-0.5 block font-round text-cap tabular-nums text-label3">{macroText(o.d)}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </Sheet>
  );
}
