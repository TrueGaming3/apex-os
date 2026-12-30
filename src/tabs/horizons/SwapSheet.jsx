// What to use when you don't have an ingredient: amount, macros and what changes.
import React, { useEffect, useRef, useState } from 'react';
import { LoaderCircle, RotateCcw, Sparkles } from 'lucide-react';
import { useStore } from '../../state/store.jsx';
import { Button, Sheet, TextInput, cx } from '../../components/ui.jsx';
import { withUndo } from '../../components/gestures.jsx';
import { fmtAmount, pluralize } from '../../lib/kitchen.js';
import { basicsOf, findInPantry, isBasic, usablePantry } from '../../lib/pantry.js';
import { smartSwaps } from '../../lib/claude.js';
import { plainName, saveSwap, swapOnList, swapsFor } from '../../lib/swaps.js';

const sign = (n) => `${n > 0 ? '+' : '−'}${Math.abs(Math.round(n))}`;
function macroText(d) {
  if (!d) return 'Calories not worked out for this amount';
  const bits = [Math.abs(d.kcal) >= 3 && `${sign(d.kcal)} kcal`, Math.abs(d.p) >= 1 && `${sign(d.p)} g protein`, Math.abs(d.c) >= 1 && `${sign(d.c)} g carbs`, Math.abs(d.f) >= 1 && `${sign(d.f)} g fat`].filter(Boolean);
  return bits.length ? `${bits.join(', ')} a serving` : 'Same calories and macros';
}

const Spin = (props) => <LoaderCircle {...props} className="animate-spin" />;
// Answers already paid for, by recipe and ingredient, until APEX closes.
const asked = new Map();

// ing: the ingredient as the recipe has it now. recipe: the recipe on screen.
export function SwapSheet({ recipe, ing, factor, onClose }) {
  const { state, updateMasterState } = useStore();
  const id = ing ? `${recipe.id}|${(ing.swapFrom || ing).item}` : '';
  const [wish, setWish] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [, redraw] = useState(0);
  const abort = useRef(null);
  useEffect(() => {
    setWish('');
    setErr('');
    setBusy(false);
    return () => abort.current?.abort();
  }, [id]);
  if (!ing) return <Sheet open={false} onClose={onClose} title="" />;
  const base = ing.swapFrom || ing;
  const pantry = usablePantry(state.pantry || []);
  const basics = basicsOf(state);
  const have = (name) => !!findInPantry(pantry, name) || isBasic(basics, name);
  const options = swapsFor(base, recipe.servings || 1)
    .map((o) => ({ ...o, have: have(o.item) }))
    .sort((a, b) => b.have - a.have);
  const smart = (asked.get(id) || []).map((o) => ({ ...o, have: have(o.item) }));
  const ask = async () => {
    const ctrl = new AbortController();
    abort.current = ctrl;
    setBusy(true);
    setErr('');
    try {
      // The recipe with the original back in, so Claude replaces the right thing.
      const plain = { ...recipe, ingredients: recipe.ingredients.map((i) => (i === ing ? base : i)) };
      const out = await smartSwaps({ apiKey: state.settings.apiKey, recipe: plain, ing: base, pantry: [...pantry.filter((p) => !p.leftover), ...basics.map((item) => ({ item }))], wish: wish.trim(), signal: ctrl.signal });
      if (out.length) asked.set(id, out);
      else setErr('Claude didn’t find a swap that works here.');
      redraw((n) => n + 1);
    } catch (e) {
      if (e.kind !== 'aborted') setErr(e.message);
    }
    if (!ctrl.signal.aborted) setBusy(false);
  };
  const name = plainName(base.item).toLowerCase();
  const put = (swap, msg, have) =>
    withUndo(updateMasterState, msg, (d) => {
      saveSwap(d, recipe.id, base.item, swap);
      swapOnList(d, recipe.name, ing, swap || base, have);
    });
  const use = (o) => {
    const { have, ...swap } = o;
    put(swap, `Using ${o.item} instead of ${name}`, have);
    onClose();
  };
  const row = (o) => {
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
  };
  return (
    <Sheet
      open
      onClose={onClose}
      title={`Instead of ${name}`}
      footer={
        ing.swapFrom && (
          <Button full icon={RotateCcw} onClick={() => { put(null, `Back to ${name}`); onClose(); }}>
            Go back to {name}
          </Button>
        )
      }
    >
      <p className="mb-3 px-1 text-foot text-label2">The recipe, its calories, and your grocery list use your pick.</p>
      <ul className="space-y-2">
        {options.map(row)}
      </ul>
      {state.settings.apiKey && (
        <section className="mt-5">
          <h3 className="mb-1 flex items-center gap-1.5 px-1 text-headline">
            <Sparkles size={16} className="text-[#BF5AF2]" aria-hidden />
            Ask Claude
          </h3>
          <p className="mb-2 px-1 text-foot text-label2">Swaps picked for this exact dish and what’s in your pantry.</p>
          {smart.length > 0 && <ul className="mb-3 space-y-2">{smart.map(row)}</ul>}
          <TextInput value={wish} onChange={(e) => setWish(e.target.value)} placeholder="Anything that matters? e.g. dairy-free" />
          <Button full variant={smart.length ? 'glass' : 'primary'} className="mt-2" icon={busy ? Spin : Sparkles} disabled={busy} onClick={ask}>
            {busy ? 'Thinking…' : smart.length ? 'Ask again' : 'Find smarter swaps'}
          </Button>
          <p className="mt-1.5 text-center text-cap text-label3">Uses Claude Haiku on your API key, usually under a cent.</p>
          {err && <p className="mt-2 rounded-2xl bg-flare/10 p-3 text-foot text-flare">{err}</p>}
        </section>
      )}
    </Sheet>
  );
}
