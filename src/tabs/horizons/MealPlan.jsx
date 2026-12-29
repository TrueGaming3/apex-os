import React, { useEffect, useMemo, useState } from 'react';
import { CalendarDays, Plus, X, ShoppingBasket, ClipboardList, Clock3, Store, Search } from 'lucide-react';
import { useStore } from '../../state/store.jsx';
import { Card, CardHeader, Button, IconBtn, Sheet, TextInput, Empty, toast, cx } from '../../components/ui.jsx';
import { SwipeRow, withUndo } from '../../components/gestures.jsx';
import { findRecipe, fmtMinutes, myRecipes, searchLibrary, useLibrary } from '../../lib/recipes.js';
import { addIngredientsToGrocery, isOut } from '../../lib/kitchen.js';
import { basicsOf, shopSkip, shopSkipShared, usablePantry } from '../../lib/pantry.js';
import { addDays, fmtDay, todayKey, uid } from '../../lib/util.js';
import { openRecipe } from './Pantry.jsx';
import { WeekMenusSheet } from './WeekMenus.jsx';

export const planRecipe = (id, servings = null) => window.dispatchEvent(new CustomEvent('apex-plan-recipe', { detail: { id, servings } }));

// "today", "tomorrow" or "Wed, Dec 3" for use inside a sentence.
const dayPhrase = (k) => (k === todayKey() ? 'today' : k === addDays(todayKey(), 1) ? 'tomorrow' : fmtDay(k));
const dayLabel = (k) => (k === todayKey() ? 'Today' : k === addDays(todayKey(), 1) ? 'Tomorrow' : fmtDay(k));

function useAddMeal() {
  const { updateMasterState } = useStore();
  return (day, recipe, servings = null) => {
    updateMasterState((d) => {
      d.mealPlan = d.mealPlan || {};
      d.mealPlan[day] = [...(d.mealPlan[day] || []), { id: uid(), recipeId: recipe.id, servings: servings || recipe.servings || 1 }];
    });
    toast(`Planned ${recipe.name} for ${dayPhrase(day)}`);
  };
}

// Always mounted, so "Plan it" works from any screen.
export function PlanRecipeHost() {
  const { state } = useStore();
  const [id, setId] = useState(null);
  const [servings, setServings] = useState(null);
  const add = useAddMeal();
  useLibrary();
  const recipe = id ? findRecipe(state, id) : null;
  useEffect(() => {
    const on = (e) => {
      setId(e.detail.id);
      setServings(e.detail.servings || null);
    };
    window.addEventListener('apex-plan-recipe', on);
    return () => window.removeEventListener('apex-plan-recipe', on);
  }, []);
  return (
    <DayPicker
      recipe={recipe}
      days={Array.from({ length: 7 }, (_, i) => addDays(todayKey(), i))}
      onClose={() => setId(null)}
      onPick={(k) => {
        add(k, recipe, servings);
        setId(null);
      }}
    />
  );
}

// The next 7 days of meals. Planned recipes feed the grocery list in one tap.
export function WeekCard() {
  const { state, updateMasterState } = useStore();
  const [pickDay, setPickDay] = useState(null); // a day to add a recipe to
  const [menus, setMenus] = useState(false);
  const days = Array.from({ length: 7 }, (_, i) => addDays(todayKey(), i));
  const plan = state.mealPlan || {};
  const lib = useLibrary();
  const all = useMemo(() => myRecipes(state), [state.recipes, state.hiddenMeals, state.savedLibrary, lib]); // eslint-disable-line react-hooks/exhaustive-deps
  // Any recipe, including removed starters and library recipes, so nothing planned disappears.
  const byId = (id) => findRecipe(state, id);
  const entries = days.flatMap((k) => (plan[k] || []).map((e) => ({ ...e, day: k, recipe: byId(e.recipeId) }))).filter((e) => e.recipe);
  const emptyDays = days.filter((k) => !(plan[k] || []).some((e) => byId(e.recipeId))).length;

  const add = useAddMeal();
  const remove = (day, id) =>
    updateMasterState((d) => {
      d.mealPlan[day] = (d.mealPlan[day] || []).filter((e) => e.id !== id);
      if (!d.mealPlan[day].length) delete d.mealPlan[day];
    });

  const shop = () => {
    const pantry = usablePantry(state.pantry || []);
    const makeSkip = () => {
      const skip = shopSkipShared(pantry, basicsOf(state));
      // Meals already shopped for have first claim on what's in the pantry.
      for (const e of entries) if (e.shopped && !isOut(e.recipe)) for (const i of e.recipe.ingredients) if (!i.have) skip(i, i.qty == null ? null : (i.qty * (e.servings || 1)) / (e.recipe.servings || 1));
      return skip;
    };
    const check = shopSkip(pantry, basicsOf(state));
    // Meals Autopilot already shopped for are skipped, so nothing is added twice.
    const cooked = entries.filter((e) => !isOut(e.recipe) && !e.shopped);
    if (!cooked.length) {
      toast('Everything planned is already on your grocery list');
      return;
    }
    let skipped = 0;
    for (const e of cooked) skipped += e.recipe.ingredients.filter((i) => !i.have && check(i)).length;
    updateMasterState((d) => {
      const skip = makeSkip();
      for (const e of cooked) {
        addIngredientsToGrocery(d, e.recipe.ingredients, e.recipe.name, (e.servings || 1) / (e.recipe.servings || 1), skip);
        const x = (d.mealPlan[e.day] || []).find((y) => y.id === e.id);
        if (x) x.shopped = true;
      }
    });
    toast(`Added the ingredients for ${cooked.length} planned ${cooked.length === 1 ? 'meal' : 'meals'}${skipped ? `, skipping what's in your pantry` : ''}`);
  };

  return (
    <Card>
      <CardHeader icon={CalendarDays} tone="text-[#BF5AF2]" title="This week" sub={entries.length ? `${entries.length} ${entries.length === 1 ? 'meal' : 'meals'} planned${emptyDays ? `, ${emptyDays} open ${emptyDays === 1 ? 'day' : 'days'}` : ''}` : 'Plan meals, then shop for all of them at once'} action={<Button size="sm" icon={ClipboardList} onClick={() => setMenus(true)}>Menus</Button>} />
      <WeekMenusSheet open={menus} onClose={() => setMenus(false)} planned={entries.length} />
      <ul className="space-y-1.5">
        {days.map((k) => {
          const list = (plan[k] || []).map((e) => ({ ...e, recipe: byId(e.recipeId) })).filter((e) => e.recipe);
          return (
            <li key={k} className={cx('rounded-2xl bg-pill py-1.5 pl-3.5 pr-1.5', k === todayKey() && 'ring-1 ring-inset ring-[#BF5AF2]/40')}>
              <div className="flex min-h-[44px] items-center gap-2">
                <span className={cx('flex-1 text-sub font-semibold', !list.length && 'text-label2')}>{dayLabel(k)}</span>
                <IconBtn icon={Plus} label={`Plan a meal for ${dayLabel(k)}`} filled={false} tone="text-[#BF5AF2]" onClick={() => setPickDay(k)} />
              </div>
              {list.length > 0 && (
                <ul className="space-y-1 pb-1">
                  {list.map((e) => (
                    <SwipeRow key={e.id} title={e.recipe.name} innerClassName="flex items-center" deleteLabel="Remove" onEdit={() => openRecipe(e.recipe.id)} editLabel="Open recipe" onDelete={() => withUndo(updateMasterState, `Removed ${e.recipe.name} from ${dayLabel(k)}`, (d) => { d.mealPlan[k] = (d.mealPlan[k] || []).filter((x) => x.id !== e.id); if (!d.mealPlan[k].length) delete d.mealPlan[k]; })}>
                      <button type="button" onClick={() => openRecipe(e.recipe.id)} className="flex min-h-[44px] min-w-0 flex-1 items-center gap-2 text-left">
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#BF5AF2]" aria-hidden />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-foot">{e.recipe.name}</span>
                          <span className="block font-round text-cap tabular-nums text-label3">{isOut(e.recipe) ? 'Eating out' : `${fmtMinutes(e.recipe.minutes)}, makes ${e.servings}`}</span>
                        </span>
                      </button>
                      <IconBtn icon={X} label={`Remove ${e.recipe.name} from ${dayLabel(k)}`} filled={false} size={16} tone="text-label3" onClick={() => remove(k, e.id)} />
                    </SwipeRow>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
      {entries.some((e) => !isOut(e.recipe)) && (
        <Button variant="primary" full icon={ShoppingBasket} className="mt-3" onClick={shop}>
          Shop for the week
        </Button>
      )}

      <RecipePicker
        day={pickDay}
        recipes={all}
        lib={lib}
        onClose={() => setPickDay(null)}
        onPick={(r) => {
          add(pickDay, r);
          setPickDay(null);
        }}
      />
    </Card>
  );
}

function RecipePicker({ day, recipes, lib, onClose, onPick }) {
  const [q, setQ] = useState('');
  useEffect(() => setQ(''), [day]);
  const query = q.trim().toLowerCase();
  const mine = recipes.filter((r) => r.name.toLowerCase().includes(query));
  // Typing also searches the 1000-recipe library.
  const ids = new Set(mine.map((r) => r.id));
  const more = query && lib ? searchLibrary(lib, { q: query }).filter((r) => !ids.has(r.id)).slice(0, 40) : [];
  const list = [...mine, ...more];
  return (
    <Sheet open={!!day} onClose={onClose} title={day ? `Plan a meal for ${dayPhrase(day)}` : ''}>
      <div className="relative mb-3">
        <Search size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-label3" aria-hidden />
        <TextInput value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search your recipes and the library" className="pl-10" />
      </div>
      <ul className="space-y-1.5">
        {list.map((r) => (
          <li key={r.id}>
            <button type="button" onClick={() => onPick(r)} className="flex min-h-[56px] w-full items-center gap-3 rounded-2xl bg-pill px-3.5 py-2 text-left active:scale-[0.98]">
              <span className="min-w-0 flex-1">
                <span className="block text-sub font-semibold">{r.name}</span>
                <span className="mt-0.5 flex items-center gap-1 font-round text-cap tabular-nums text-label2">
                  {isOut(r) ? <Store size={12} aria-hidden /> : <Clock3 size={12} aria-hidden />}
                  {isOut(r) ? 'Eating out' : `${fmtMinutes(r.minutes)}${r.servings > 1 ? `, makes ${r.servings}` : ''}`}, {Math.round(r.kcal)} kcal, <span className="text-vital">P {Math.round(r.p)}</span>
                </span>
              </span>
              <Plus size={18} className="shrink-0 text-[#BF5AF2]" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
      {!list.length && <Empty icon={Search} title="No recipes match" text="Try a different word." />}
    </Sheet>
  );
}

function DayPicker({ recipe, days, onClose, onPick }) {
  return (
    <Sheet open={!!recipe} onClose={onClose} title={recipe ? `Plan ${recipe.name}` : ''}>
      <div className="grid grid-cols-2 gap-2">
        {days.map((k) => (
          <Button key={k} onClick={() => onPick(k)} className={k === todayKey() ? 'border-[#BF5AF2]/50' : ''}>
            {dayLabel(k)}
          </Button>
        ))}
      </div>
    </Sheet>
  );
}
