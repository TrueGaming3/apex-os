// Prices: type what things cost, see what a serving costs.
import React, { useEffect, useState } from 'react';
import { ChevronRight, CircleDollarSign } from 'lucide-react';
import { useStore } from '../../state/store.jsx';
import { Button, NumInput, Select, Sheet, confirmAsk, toast, cx } from '../../components/ui.jsx';
import { UNITS } from '../../lib/kitchen.js';
import { findPrice, money, recipeCost, savePrice } from '../../lib/prices.js';
import { plainName } from '../../lib/swaps.js';

const PRICE_UNITS = UNITS.filter((u) => !['pinch', 'inch', 'handful', 'serving'].includes(u)).map((u) => ({ value: u, label: u || 'count' }));
// Amounts you'd buy by. A recipe's "2 tbsp" isn't what the jar holds, so the size is left for you.
const BUYABLE = new Set(['', 'lb', 'oz', 'g', 'can', 'bunch', 'head', 'package', 'pouch']);

// items: [{ name, qty, unit }]. Saves only the rows you filled in.
export function PricesSheet({ open, items, onClose, title = 'Prices' }) {
  const { state, updateMasterState } = useStore();
  const [rows, setRows] = useState([]);
  useEffect(() => {
    if (!open) return;
    setRows(
      items.map((i) => {
        const e = findPrice(state, i.name);
        const ok = BUYABLE.has(i.unit || '') && i.qty != null;
        const qty = ok ? Math.max(0.01, Math.round(i.qty * 100) / 100) : null;
        return e
          ? { name: i.name, key: e.name, price: e.price, qty: e.qty, unit: e.unit, pack: e.pack, had: true }
          : { name: i.name, key: i.name, price: null, qty, unit: ok ? i.unit || '' : 'oz', pack: null, had: false };
      }),
    );
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const set = (i, patch) => setRows((xs) => xs.map((x, j) => (j === i ? { ...x, ...patch, dirty: true } : x)));
  const lacksSize = (x) => x.dirty && x.price > 0 && !(x.qty > 0);
  const noSize = rows.find(lacksSize);
  const close = async () => {
    if (rows.some((x) => x.dirty) && !(await confirmAsk({ title: 'Close without saving?', message: 'The prices you just typed won’t be kept.', confirm: 'Close', danger: true }))) return;
    onClose();
  };
  const save = () => {
    const changed = rows.filter((x) => x.dirty && (x.price > 0 || x.had));
    updateMasterState((d) => {
      for (const x of changed) savePrice(d, x.key, x);
    });
    if (changed.length) toast(`Saved ${changed.length} ${changed.length === 1 ? 'price' : 'prices'}`);
    onClose();
  };
  return (
    <Sheet
      open={open}
      onClose={close}
      title={title}
      footer={
        <Button variant="primary" full onClick={save} disabled={!!noSize}>
          <span className="truncate">{noSize ? `Add a size for ${plainName(noSize.name)}` : 'Save prices'}</span>
        </Button>
      }
    >
      <p className="mb-3 px-1 text-foot text-label2">Type what you paid and how much you got. Fill in what you know and skip the rest.</p>
      <ul className="space-y-2">
        {rows.map((x, i) => (
          <li key={`${x.name}${i}`} className={cx('rounded-2xl bg-pill p-3', lacksSize(x) && 'ring-1 ring-ember')}>
            <p className="mb-2 truncate text-sub font-semibold">{plainName(x.name)}</p>
            <div className="grid grid-cols-[1fr_auto_0.8fr_1fr] items-center gap-2">
              <div className="flex items-center gap-1">
                <span className="text-body text-label2" aria-hidden>
                  $
                </span>
                <NumInput compact value={x.price} onChange={(v) => set(i, { price: v })} placeholder="0.00" aria-label={`Price of ${x.name} in dollars`} />
              </div>
              <span className="text-foot text-label2">for</span>
              <NumInput compact value={x.qty} onChange={(v) => set(i, { qty: v, pack: null })} placeholder="size" aria-label={`Amount of ${x.name} for that price`} />
              <Select value={x.unit} onChange={(v) => set(i, { unit: v, pack: v === 'package' ? x.pack : null })} options={PRICE_UNITS} aria-label={`Unit for ${x.name}`} className="!px-3" />
            </div>
          </li>
        ))}
      </ul>
    </Sheet>
  );
}

// The cost line in a recipe. Tapping it opens the prices of its ingredients.
export function CostRow({ r, factor = 1 }) {
  const { state } = useStore();
  const [open, setOpen] = useState(false);
  const c = recipeCost(state, r);
  const done = c.priced > 0 && !c.missing.length;
  const need = [...c.missing, ...r.ingredients.filter((i) => !c.missing.includes(i) && findPrice(state, i.item))];
  if (!c.total) return null;
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="flex min-h-[52px] w-full items-center gap-3 rounded-2xl bg-pill px-3.5 text-left active:opacity-80">
        <CircleDollarSign size={20} className={cx('shrink-0', done ? 'text-vital' : 'text-label2')} aria-hidden />
        <span className="min-w-0 flex-1 py-1.5">
          <span className="block text-sub font-semibold">{c.priced ? `${done ? 'About ' : ''}${money(c.perServing)} a serving${done ? '' : ' so far'}` : 'What does this cost?'}</span>
          <span className="block text-cap text-label2">{!c.priced ? 'Add what you paid to see the cost per serving' : done ? 'From the prices you saved, without basics' : `${c.priced} of ${c.total} ingredients have a price. Add the rest`}</span>
        </span>
        <ChevronRight size={16} className="shrink-0 text-label3" aria-hidden />
      </button>
      <PricesSheet open={open} items={need.map((i) => ({ name: i.item, qty: i.qty == null ? null : i.qty * factor, unit: i.unit }))} onClose={() => setOpen(false)} title="Ingredient prices" />
    </>
  );
}
