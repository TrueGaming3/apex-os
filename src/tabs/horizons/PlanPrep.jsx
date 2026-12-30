// "Plan my prep": meals a day and days in, recipes, groceries and cooking order out.
import React, { useEffect, useState } from 'react';
import { RefreshCw, Snowflake, Wand2 } from 'lucide-react';
import { useStore } from '../../state/store.jsx';
import { Button, Chip, Segmented, Sheet, cx } from '../../components/ui.jsx';
import { withUndo } from '../../components/gestures.jsx';
import { fmtMinutes, useLibrary } from '../../lib/recipes.js';
import { PREP_DIETS, planPerDay, planPrep } from '../../lib/prepPlan.js';
import { fmt } from '../../lib/util.js';

const DAYS = [2, 3, 4, 5, 7];

// onUse(draft, picks) puts the plan in the session and on the grocery list.
export function PlanPrepSheet({ open, onClose, onUse, onDone }) {
  const { state, updateMasterState } = useStore();
  const lib = useLibrary();
  const saved = state.prepPrefs || {};
  const [perDay, setPerDay] = useState(saved.perDay || 2);
  const [days, setDays] = useState(saved.days || 4);
  const [diet, setDiet] = useState(saved.diet || '');
  const [picks, setPicks] = useState([]);
  const [avoid, setAvoid] = useState(() => new Set());
  useEffect(() => {
    if (!open || !lib) return;
    setAvoid(new Set());
    setPicks(planPrep(state, lib, { perDay, days, diet }));
  }, [open, lib, perDay, days, diet]); // eslint-disable-line react-hooks/exhaustive-deps

  const another = (i) => {
    const no = new Set([...avoid, picks[i].id]);
    setAvoid(no);
    setPicks(planPrep(state, lib, { perDay, days, diet }, { keep: picks.map((x, j) => (j === i ? null : x.id)), avoid: no }));
  };
  const use = () => {
    withUndo(updateMasterState, 'Your prep is planned and on your grocery list', (d) => {
      d.prepPrefs = { perDay, days, diet };
      onUse(d, picks);
    });
    onDone();
  };
  const day = picks.length ? planPerDay(picks, days) : null;
  const portions = picks.reduce((n, x) => n + x.servings, 0);
  // Cooked food keeps about 4 days in the fridge, less for some dishes.
  const freeze = picks.some((x) => (x.r.store?.fridge || 4) < days);
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Plan my prep"
      footer={
        <Button variant="primary" size="lg" full icon={Wand2} disabled={!picks.length} onClick={use}>
          Use this plan
        </Button>
      }
    >
      <div className="space-y-4">
        <div>
          <p className="mb-1.5 px-1 text-foot font-semibold text-label2">Meals a day</p>
          <Segmented label="Meals a day" value={perDay} onChange={setPerDay} options={[1, 2, 3].map((n) => ({ value: n, label: String(n) }))} />
        </div>
        <div>
          <p className="mb-1.5 px-1 text-foot font-semibold text-label2">For how many days</p>
          <Segmented label="For how many days" value={days} onChange={setDays} options={DAYS.map((n) => ({ value: n, label: String(n) }))} />
        </div>
        <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5">
          {PREP_DIETS.map((x) => (
            <Chip key={x.key} active={diet === x.key} onClick={() => setDiet(x.key)} className="shrink-0">
              {x.label}
            </Chip>
          ))}
        </div>
        {!lib && <p className="px-1 text-foot text-label2">The recipe library is loading.</p>}
        {lib && !picks.length && <p className="px-1 text-foot text-label2">No recipes keep that long with this diet. Try fewer days or Anything.</p>}
        {picks.length > 0 && (
          <section>
            <h3 className="mb-1 px-1 text-headline">
              {portions} portions, {picks.length} {picks.length === 1 ? 'recipe' : 'recipes'}
            </h3>
            <p className="mb-2 px-1 text-foot text-label2">
              About <span className="font-round tabular-nums">{fmt(day.kcal)}</span> kcal and <span className="font-round tabular-nums text-vital">{fmt(day.p)} g</span> protein a day from these.
            </p>
            <ul className="space-y-2">
              {picks.map((x, i) => (
                <li key={x.id} className="flex items-center gap-2 rounded-[20px] bg-pill p-3 pr-1.5">
                  <button type="button" onClick={() => window.dispatchEvent(new CustomEvent('apex-open-recipe', { detail: { id: x.id, servings: x.servings } }))} className="min-w-0 flex-1 text-left">
                    <span className="block text-sub font-semibold">{x.r.name}</span>
                    <span className="block font-round text-cap tabular-nums text-label2">
                      {x.servings} portions{x.breakfast ? ' for breakfast' : ''}, {fmt(x.r.kcal)} kcal, <span className="text-vital">P {fmt(x.r.p)}</span>, {fmtMinutes(x.r.minutes)}
                    </span>
                    {x.have > 0 && <span className={cx('block text-cap text-[#64D2FF]')}>You have {x.have} of {x.total} ingredients</span>}
                  </button>
                  <button type="button" onClick={() => another(i)} aria-label={`Pick something else instead of ${x.r.name}`} className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-signal active:scale-[0.94]">
                    <RefreshCw size={18} aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
            {freeze && (
              <p className="mt-2 flex gap-2 px-1 text-cap text-label2">
                <Snowflake size={14} className="mt-0.5 shrink-0" aria-hidden />
                That’s longer than cooked food keeps in the fridge. Freeze the portions for the last days.
              </p>
            )}
            {state.prepSession?.items?.length > 0 && <p className="mt-2 px-1 text-cap text-label2">This replaces the prep session you have now. You can undo it.</p>}
          </section>
        )}
      </div>
    </Sheet>
  );
}
