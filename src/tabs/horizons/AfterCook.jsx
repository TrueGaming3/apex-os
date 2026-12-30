import React, { useEffect, useMemo, useState } from 'react';
import { Utensils, Check, Minus, Plus } from 'lucide-react';
import { useStore } from '../../state/store.jsx';
import { Sheet, Button, IconBtn, Segmented, toast, cx } from '../../components/ui.jsx';
import { addFoodItems } from '../../components/food.jsx';
import { fmtAmount, scaleIngredient } from '../../lib/kitchen.js';
import { basicsOf, convertFor, findInPantry, isStaple, makePantryItem, restock, usablePantry } from '../../lib/pantry.js';
import { addDays, todayKey } from '../../lib/util.js';

// Shown when you tap Finish in cook mode: log it, save leftovers, and take
// what you used out of the pantry.
// prepped: opened from a prep session, so every portion is saved unless you eat one now.
export function AfterCookSheet({ recipe: r, servings, prepped = false, onClose }) {
  const { state, updateMasterState } = useStore();
  const [logged, setLogged] = useState(false);
  const [left, setLeft] = useState(0);
  const [where, setWhere] = useState('fridge');
  const [use, setUse] = useState({});

  // Pantry items this recipe used, and what's left of each.
  const rows = useMemo(() => {
    if (!r) return [];
    const factor = servings / (r.servings || 1);
    const pantry = usablePantry(state.pantry || []);
    const out = [];
    for (const ing of r.ingredients) {
      if (isStaple(ing, basicsOf(state))) continue;
      const p = findInPantry(pantry, ing.item);
      if (!p || out.some((o) => o.p.id === p.id)) continue;
      const used = scaleIngredient(ing, factor);
      const inPantryUnit = p.qty != null && used.qty != null ? convertFor(p, used.qty, ing.unit || '', p.unit || '') : null;
      const remaining = inPantryUnit == null ? null : Math.max(0, Math.round((p.qty - inPantryUnit) * 100) / 100);
      out.push({ p, used: used.amount, remaining });
    }
    return out;
  }, [r, servings]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!r) return;
    setLogged(false);
    setLeft(prepped ? servings : Math.max(0, servings - 1));
    setWhere('fridge');
    // Subtract measured amounts by default; "used it all" stays off unless nothing would be left.
    setUse(Object.fromEntries(rows.map((x) => [x.p.id, x.remaining != null])));
  }, [r]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!r) return <Sheet open={false} onClose={onClose} title="" />;

  const log = () => {
    updateMasterState((d) => addFoodItems(d, [{ name: r.name, portion: '1 serving', kcal: r.kcal, p: r.p, c: r.c, f: r.f, grade: r.builtIn ? { score: 90, color: 'green' } : null, source: 'recipe' }]));
    setLogged(true);
    if (prepped) setLeft((n) => Math.max(0, n - 1));
    toast(`Logged a serving of ${r.name}`);
  };

  const save = () => {
    let restocked = 0;
    updateMasterState((d) => {
      d.pantry = d.pantry || [];
      for (const x of rows) {
        if (!use[x.p.id]) continue;
        const item = d.pantry.find((y) => y.id === x.p.id);
        if (!item) continue;
        if (x.remaining != null && x.remaining > 0) item.qty = x.remaining;
        else {
          d.pantry = d.pantry.filter((y) => y.id !== item.id);
          if (restock(d, item.item || item.name, item.aisle)) restocked++;
        }
      }
      // The prep session knows which dishes are done.
      if (d.prepSession?.items?.some((i) => i.id === r.id)) d.prepSession.done = { ...(d.prepSession.done || {}), [r.id]: todayKey() };
      if (left > 0)
        d.pantry.unshift(
          makePantryItem({
            name: `${r.name} (leftovers)`,
            item: r.name,
            qty: left,
            unit: 'serving',
            aisle: 'other',
            location: where,
            // Same day the recipe and prep session show as "eat by".
            // USDA: cooked leftovers 3 to 4 days in the fridge, 2 to 3 months frozen.
            expires: addDays(todayKey(), where === 'fridge' ? Math.max(0, (r.store?.fridge || 4) - 1) : 90),
            nutrition: { portion: '1 serving', basis: 'serving', kcal: r.kcal, p: r.p, c: r.c, f: r.f },
            leftover: true,
            recipeId: r.id,
          }),
        );
    });
    toast([left > 0 ? `Saved ${left} ${left === 1 ? 'serving' : 'servings'} ${prepped ? 'for later' : 'of leftovers'}` : 'Pantry updated', restocked ? `${restocked} always-in-stock ${restocked === 1 ? 'item' : 'items'} added to groceries` : ''].filter(Boolean).join('. '));
    onClose();
  };

  return (
    <Sheet
      open
      onClose={onClose}
      title="Nice work"
      footer={
        <Button variant="primary" full onClick={save}>
          {rows.length || left ? 'Save and finish' : 'Finish'}
        </Button>
      }
    >
      <div className="space-y-5">
        <Button variant={logged ? 'glass' : 'vital'} full icon={logged ? Check : Utensils} onClick={log} disabled={logged}>
          {logged ? 'Logged to today' : 'Log a serving to today'}
        </Button>

        <section>
          <h3 className="mb-2 px-1 text-headline">{prepped ? 'Portions to save' : 'Leftovers'}</h3>
          <div className="flex items-center justify-between rounded-2xl bg-pill pl-4">
            <span className="text-body">{prepped ? 'Portions made' : 'Servings left over'}</span>
            <div className="flex items-center">
              <IconBtn icon={Minus} label="Fewer leftovers" filled={false} onClick={() => setLeft((n) => Math.max(0, n - 1))} />
              <span className="w-10 text-center font-round text-[22px] font-bold tabular-nums">{left}</span>
              <IconBtn icon={Plus} label="More leftovers" filled={false} onClick={() => setLeft((n) => Math.min(24, n + 1))} />
            </div>
          </div>
          {left > 0 && (
            <div className="mt-2">
              <Segmented
                label="Where the leftovers go"
                value={where}
                onChange={setWhere}
                options={[
                  { value: 'fridge', label: 'Fridge' },
                  { value: 'freezer', label: 'Freezer' },
                ]}
              />
              <p className="mt-1.5 px-1 text-cap text-label2">{where === 'fridge' ? 'Eat within 4 days. Cool it and refrigerate within 2 hours.' : 'Keeps 2 to 3 months. Thaw in the fridge overnight.'} They show on Home, ready to log with one tap.</p>
            </div>
          )}
        </section>

        {rows.length > 0 && (
          <section>
            <h3 className="mb-1 px-1 text-headline">Take out of the pantry</h3>
            <p className="mb-2 px-1 text-foot text-label2">Untick anything you didn&rsquo;t use.</p>
            <ul className="space-y-1">
              {rows.map((x) => {
                const on = !!use[x.p.id];
                const gone = x.remaining == null || x.remaining <= 0;
                return (
                  <li key={x.p.id}>
                    <button type="button" aria-pressed={on} onClick={() => setUse((u) => ({ ...u, [x.p.id]: !u[x.p.id] }))} className="flex min-h-[52px] w-full items-center gap-1 rounded-2xl bg-pill pr-3 text-left">
                      <span className="grid h-11 w-11 shrink-0 place-items-center">
                        <span className={cx('grid h-6 w-6 place-items-center rounded-full border-2', on ? 'border-vital bg-vital' : 'border-white/30')}>{on && <Check size={14} strokeWidth={3} className="text-black" aria-hidden />}</span>
                      </span>
                      <span className="min-w-0 flex-1 py-2">
                        <span className="block text-sub">{x.p.name}</span>
                        <span className="block font-round text-cap tabular-nums text-label2">
                          {gone ? (x.remaining == null ? (on ? 'Used it all' : 'Tick if you used it all') : `Used ${x.used}, none left`) : `Used ${x.used}, ${fmtAmount(x.remaining, x.p.unit, { tidyUp: true })} left`}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </div>
    </Sheet>
  );
}
