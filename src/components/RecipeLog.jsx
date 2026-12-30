// Log a recipe with a portion: the calories and macros update live as you
// change the servings, then it's added to today's food log.
import React, { useEffect, useState } from 'react';
import { Utensils } from 'lucide-react';
import { useStore } from '../state/store.jsx';
import { Sheet, Button, NumInput, toast, cx } from './ui.jsx';
import { addFoodItems, QtyStepper } from './food.jsx';
import { fmt } from '../lib/util.js';
import { fmtAmount, pluralize, servingText } from '../lib/kitchen.js';
import { OZ_PER, amountDelta, ingredientOz, niceWeight, nutritionOf, pieceOf } from '../lib/portions.js';

const EVENT = 'apex-log-recipe';
// Opens the portion sheet for a recipe (needs <RecipeLogSheet /> on screen).
// made = how many servings the batch makes (the recipe sheet's servings).
export const openRecipeLog = (recipe, made) => window.dispatchEvent(new CustomEvent(EVENT, { detail: { recipe, made: made || recipe?.servings || 1 } }));

const QUICK = [0.5, 1, 1.5, 2];
// What a portion of a recipe adds up to.
export const portionMacros = (r, q) => ({ kcal: (r.kcal || 0) * q, p: (r.p || 0) * q, c: (r.c || 0) * q, f: (r.f || 0) * q });

export function logRecipePortion(updateMasterState, r, q = 1, note = '') {
  updateMasterState((d) =>
    addFoodItems(d, [{ name: r.name, portion: `${servingText(q)}${note ? `, ${note}` : ''}`, qty: q, kcal: r.kcal, p: r.p, c: r.c, f: r.f, grade: r.builtIn ? { score: 90, color: 'green' } : null, source: 'recipe', recipeId: r.id || null }]),
  );
  toast(`Logged ${servingText(q)} of ${r.name}, ${fmt((r.kcal || 0) * q)} kcal`);
}

export function MacroTiles({ m, className = '' }) {
  const tiles = [
    ['Calories', fmt(m.kcal), '', 'text-white'],
    ['Protein', fmt(m.p), 'g', 'text-vital'],
    ['Carbs', fmt(m.c), 'g', 'text-white'],
    ['Fat', fmt(m.f), 'g', 'text-white'],
  ];
  return (
    <div className={cx('grid grid-cols-4 gap-2', className)} aria-live="polite">
      {tiles.map(([label, v, unit, tone]) => (
        <div key={label} className="rounded-2xl bg-pill px-2 py-2.5 text-center">
          <p className={cx('font-round text-[20px] font-bold tabular-nums leading-tight', tone)}>
            {v}
            {unit && <span className="text-cap font-semibold text-label2">{unit}</span>}
          </p>
          <p className="text-cap text-label2">{label}</p>
        </div>
      ))}
    </div>
  );
}

// One ingredient you can change: its recipe amount (for the batch you made),
// what you typed, and how that moves the macros.
function AmountRow({ ing, base, value, onChange }) {
  const pc = pieceOf(ing.item);
  const units = [...(pc ? [''] : []), ...(base.unit && !pc && !['oz', 'lb', 'g'].includes(base.unit) ? [base.unit] : []), 'oz', 'lb', 'g'];
  const label = (u) => (u === '' ? pluralize(pc.piece, 2) : u);
  const fromOz = ingredientOz(base.qty, base.unit, ing.item);
  const nowOz = ingredientOz(value.qty, value.unit, ing.item);
  const d = amountDelta(ing.item, fromOz, nowOz);
  const setUnit = (u) => {
    const oz = ingredientOz(value.qty, value.unit, ing.item);
    let q = oz == null ? value.qty : u === '' ? oz / pc.oz : u in OZ_PER ? oz / OZ_PER[u] : null;
    if (q == null) {
      const nu = nutritionOf(ing.item);
      q = oz != null && nu?.cupOz ? oz / nu.cupOz / ({ cup: 1, tbsp: 1 / 16, tsp: 1 / 48 }[u] || 1) : value.qty;
    }
    onChange({ qty: Math.round(q * 100) / 100, unit: u });
  };
  const baseText = `${fmtAmount(base.qty, base.unit) || base.qty} ${base.unit ? '' : pc ? pluralize(pc.piece, base.qty) : ''}`.trim();
  return (
    <li className="rounded-2xl bg-pill p-3">
      <div className="flex items-baseline justify-between gap-2">
        <p className="min-w-0 truncate text-sub font-semibold">{ing.item.replace(/^((?:boneless|skinless|bone-in|skin-on)),\s*/i, '$1 ').split(',')[0].replace(/\s*\(.*?\)/g, '')}</p>
        {Math.abs(d.kcal) >= 1 && (
          <span className={cx('shrink-0 font-round text-cap font-semibold tabular-nums', d.kcal > 0 ? 'text-ember' : 'text-vital')}>
            {d.kcal > 0 ? '+' : ''}
            {fmt(d.kcal)} kcal
          </span>
        )}
      </div>
      <p className="text-cap text-label3">
        Recipe: {baseText}
        {fromOz != null && base.unit !== 'oz' && base.unit !== 'lb' ? `, about ${niceWeight(fromOz)}` : ''}
      </p>
      <div className="mt-2 flex items-center gap-2">
        <div className="w-24 shrink-0">
          <NumInput value={value.qty} onChange={(v) => onChange({ ...value, qty: v })} aria-label={`Amount of ${ing.item}`} className="min-h-[44px] px-3" />
        </div>
        <div className="no-scrollbar flex gap-1 overflow-x-auto" role="group" aria-label={`Unit for ${ing.item}`}>
          {units.map((u) => (
            <button key={u || 'count'} type="button" aria-pressed={value.unit === u} onClick={() => setUnit(u)} className={cx('min-h-[40px] shrink-0 rounded-full border px-3 text-foot font-semibold', value.unit === u ? 'border-signal/60 bg-signal/25 text-white' : 'border-white/10 bg-black/20 text-label2')}>
              {label(u)}
            </button>
          ))}
        </div>
      </div>
      {nowOz != null && value.unit === '' && <p className="mt-1 text-cap text-label3">That's about {niceWeight(nowOz)} at {pc.oz} oz each. Big ones? Switch to oz or lb and type the weight.</p>}
    </li>
  );
}

export function RecipeLogSheet() {
  const { updateMasterState } = useStore();
  const [req, setReq] = useState(null);
  const [q, setQ] = useState(1);
  const [amounts, setAmounts] = useState({});
  useEffect(() => {
    const on = (e) => {
      setReq(e.detail?.recipe ? e.detail : null);
      setQ(1);
      setAmounts({});
    };
    window.addEventListener(EVENT, on);
    return () => window.removeEventListener(EVENT, on);
  }, []);
  const r = req?.recipe;
  if (!r) return <Sheet open={false} onClose={() => setReq(null)} title="" />;
  const baseServings = r.servings || 1;
  const made = req.made || baseServings;
  const factor = made / baseServings;
  // Ingredients whose amount changes the macros (salmon, steak, rice, butter...).
  const rows = (r.ingredients || [])
    .map((ing, i) => ({ ing, i, base: { qty: ing.qty == null ? null : ing.qty * factor, unit: ing.unit || '' } }))
    .filter((x) => x.base.qty != null && nutritionOf(x.ing.item) && ingredientOz(x.base.qty, x.base.unit, x.ing.item) != null)
    .slice(0, 8);
  let delta = { kcal: 0, p: 0, c: 0, f: 0 };
  for (const x of rows) {
    const v = amounts[x.i];
    if (!v) continue;
    const d = amountDelta(x.ing.item, ingredientOz(x.base.qty, x.base.unit, x.ing.item), ingredientOz(v.qty, v.unit, x.ing.item));
    delta = { kcal: delta.kcal + d.kcal, p: delta.p + d.p, c: delta.c + d.c, f: delta.f + d.f };
  }
  const changed = Math.abs(delta.kcal) >= 1;
  // Per serving: the recipe's numbers plus your changes spread over the batch.
  const per = {
    ...r,
    kcal: Math.max(0, Math.round(r.kcal + delta.kcal / made)),
    p: Math.max(0, Math.round((r.p + delta.p / made) * 10) / 10),
    c: Math.max(0, Math.round((r.c + delta.c / made) * 10) / 10),
    f: Math.max(0, Math.round((r.f + delta.f / made) * 10) / 10),
  };
  const m = portionMacros(per, q);
  const add = () => {
    logRecipePortion(updateMasterState, per, q, changed ? 'your amounts' : '');
    setReq(null);
  };
  return (
    <Sheet
      open
      onClose={() => setReq(null)}
      title={`Log ${r.name}`}
      footer={
        <Button variant="vital" full icon={Utensils} onClick={add}>
          Add {servingText(q)}, {fmt(m.kcal)} kcal
        </Button>
      }
    >
      <div className="space-y-3">
        <MacroTiles m={m} />
        <p className="px-1 text-cap text-label2">
          1 serving is {fmt(per.kcal)} kcal{changed ? ` with your amounts (recipe: ${fmt(r.kcal)})` : ''}. The batch makes {made}.
        </p>
        <QtyStepper value={q} onChange={setQ} label="I'm eating (servings)" />
        <div className="flex gap-1.5" role="group" aria-label="Quick portions">
          {QUICK.map((v) => (
            <button key={v} type="button" aria-pressed={q === v} onClick={() => setQ(v)} className={cx('min-h-[44px] flex-1 rounded-full border text-foot font-semibold', q === v ? 'border-vital/60 bg-vital/20 text-white' : 'border-white/10 bg-pill text-label2')}>
              {servingText(v).replace(/ servings?$/, '')}
            </button>
          ))}
        </div>
        {rows.length > 0 && (
          <section className="pt-1">
            <div className="mb-1.5 flex items-baseline justify-between px-1">
              <h3 className="text-headline">What went in</h3>
              {changed && (
                <button type="button" className="min-h-[44px] text-foot font-semibold text-signal" onClick={() => setAmounts({})}>
                  Reset
                </button>
              )}
            </div>
            <p className="mb-2 px-1 text-cap text-label2">Used more or less than the recipe, like big salmon fillets? Put in what you actually used for the whole batch and the numbers above follow.</p>
            <ul className="space-y-1.5">
              {rows.map((x) => (
                <AmountRow key={x.i} ing={x.ing} base={x.base} value={amounts[x.i] || x.base} onChange={(v) => setAmounts((a) => ({ ...a, [x.i]: v }))} />
              ))}
            </ul>
          </section>
        )}
      </div>
    </Sheet>
  );
}
