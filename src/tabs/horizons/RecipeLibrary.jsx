import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search, X, Clock3, ChevronRight, Bookmark, BookmarkCheck, Boxes, Egg, Beef, Flame, Leaf, Drumstick, Globe, Fish, Ham, Wind, Zap, CookingPot, Hourglass, Soup, Sun, Wheat, Salad,
  Sandwich, Coffee, Heart, Carrot, Cookie, CakeSlice, CupSoda, LayoutGrid, Plus, Minus, Check, ShoppingBasket, Refrigerator, Snowflake, Microwave, Trash2, LoaderCircle, Thermometer, ListOrdered, Wand2, CircleCheck, CircleDollarSign,
} from 'lucide-react';
import { useStore } from '../../state/store.jsx';
import { Button, IconBtn, Segmented, Sheet, TextInput, Chip, Empty, confirmAsk, toast, cx } from '../../components/ui.jsx';
import { addIngredientsToGrocery, ovenTemp } from '../../lib/kitchen.js';
import { basicsOf, shopSkipShared, usablePantry } from '../../lib/pantry.js';
import { LIB_CATS, LIB_DIETS, LIB_SORTS, fmtMinutes, findRecipe, isSaved, prepOrder, saveLibraryRecipe, searchLibrary, storageLabel, unsaveLibraryRecipe, useLibrary } from '../../lib/recipes.js';
import { recipeCost, money } from '../../lib/prices.js';
import { PlanPrepSheet } from './PlanPrep.jsx';
import { addDays, fmtDay, todayKey, uid } from '../../lib/util.js';

const ICON = { Boxes, Egg, Beef, Flame, Leaf, Drumstick, Globe, Fish, Ham, Wind, Zap, CookingPot, Hourglass, Soup, Sun, Wheat, Salad, Sandwich, Coffee, Heart, Carrot, Cookie, CakeSlice, CupSoda };
const CAT = Object.fromEntries(LIB_CATS.map((c) => [c.key, c]));
const PAGE = 30;

export const showRecipe = (id, servings) => window.dispatchEvent(new CustomEvent('apex-open-recipe', { detail: { id, servings } }));
export const openLibrary = (opts = {}) => window.dispatchEvent(new CustomEvent('apex-open-library', { detail: opts }));
// openPrep({ plan: true }) goes straight to Plan my prep.
export const openPrep = (opts) => window.dispatchEvent(new CustomEvent('apex-open-prep', { detail: opts?.plan ? { plan: true } : {} }));

// ---------- save ----------

export function toggleSaved(updateMasterState, state, r) {
  if (isSaved(state, r.id)) {
    updateMasterState((d) => unsaveLibraryRecipe(d, r.id));
    toast(`Removed ${r.name} from your recipes`, { action: { label: 'Undo', onClick: () => updateMasterState((d) => saveLibraryRecipe(d, r.id)) } });
  } else {
    updateMasterState((d) => saveLibraryRecipe(d, r.id));
    toast(`Saved ${r.name} to your recipes`);
  }
}

// ---------- meal prep session ----------

// What's already on the grocery list, per recipe. Sessions from before this was
// tracked only knew "shopped" or not.
const keepShopped = (ps) => {
  if (!ps.shoppedFor) ps.shoppedFor = ps.shopped ? Object.fromEntries(ps.items.map((i) => [i.id, i.servings])) : {};
  return ps.shoppedFor;
};
const toShop = (ps) => {
  const have = keepShopped({ ...ps });
  return (ps?.items || []).map((i) => ({ id: i.id, servings: i.servings - (have[i.id] || 0) })).filter((i) => i.servings > 0);
};

const newSession = () => ({ id: uid(), items: [], createdAt: new Date().toISOString(), shopped: false });

export function addToPrep(d, r, servings) {
  d.prepSession = d.prepSession || newSession();
  keepShopped(d.prepSession);
  const x = d.prepSession.items.find((i) => i.id === r.id);
  if (d.prepSession.done?.[r.id]) delete d.prepSession.done[r.id];
  if (x) x.servings = servings || x.servings;
  else d.prepSession.items.push({ id: r.id, servings: servings || Math.max(4, r.servings || 1) });
  d.prepSession.shopped = false;
}
// Puts what the session still needs on the grocery list: one combined list that
// skips basics and what's in the pantry. again = add everything a second time.
function shopPrep(d, again = false) {
  const ps = d.prepSession;
  if (!ps) return 0;
  const items = ps.items.map((i) => ({ ...i, r: findRecipe(d, i.id) })).filter((i) => i.r);
  const buy = (again ? items : toShop(ps)).map((i) => ({ ...i, r: findRecipe(d, i.id) })).filter((i) => i.r);
  const skip = shopSkipShared(usablePantry(d.pantry || []), basicsOf(d));
  // What you already shopped for has first claim on the pantry.
  const had = { ...keepShopped(ps) };
  for (const i of items) if (had[i.id]) for (const ing of i.r.ingredients || []) if (!ing.have) skip(ing, ing.qty == null ? null : (ing.qty * had[i.id]) / (i.r.servings || 1));
  for (const i of buy) addIngredientsToGrocery(d, i.r.ingredients || [], i.r.name, i.servings / (i.r.servings || 1), skip);
  ps.shopped = true;
  ps.shoppedFor = Object.fromEntries(ps.items.map((i) => [i.id, Math.max(i.servings, had[i.id] || 0)]));
  return buy.reduce((n, i) => n + i.servings, 0);
}

// "Plan my prep": a fresh session with these picks, already on the grocery list.
// Lines that were only there for the plan it replaces come off, so planning
// twice doesn't leave two shopping lists.
export function usePlan(d, picks) {
  const old = d.prepSession;
  if (old) {
    const names = new Set(old.items.filter((i) => !old.done?.[i.id]).map((i) => findRecipe(d, i.id)?.name).filter(Boolean));
    d.grocery = d.grocery.filter((g) => g.checked || !g.sources?.length || !g.sources.every((x) => names.has(x)));
  }
  d.prepSession = newSession();
  for (const x of picks) addToPrep(d, x.r, x.servings);
  shopPrep(d);
}
export const inPrep = (state, id) => !!state.prepSession?.items?.some((i) => i.id === id);

// ---------- the Kitchen card section ----------

export function LibrarySection() {
  const lib = useLibrary();
  const tiles = LIB_CATS.slice(0, 7);
  return (
    <section className="mt-5">
      <div className="mb-2 flex items-baseline justify-between px-1">
        <h4 className="text-headline">Recipe library</h4>
        <span className="font-round text-cap tabular-nums text-label2">{lib ? `${lib.length.toLocaleString()} recipes` : 'Loading'}</span>
      </div>
      <button type="button" onClick={() => openLibrary({ focus: true })} className="flex min-h-[48px] w-full items-center gap-2.5 rounded-full bg-pill px-4 text-left text-sub text-label3 active:opacity-80">
        <Search size={17} aria-hidden />
        Search steak, keto, salmon, curry
      </button>
      <div className="mt-3 grid grid-cols-4 gap-2">
        {tiles.map((c) => (
          <CatTile key={c.key} c={c} onClick={() => openLibrary({ cat: c.key })} />
        ))}
        <CatTile c={{ key: 'all', label: 'All categories', icon: null, tone: '#8E8E93' }} onClick={() => openLibrary({})} />
      </div>
    </section>
  );
}

function CatTile({ c, onClick, active }) {
  const Icon = c.icon ? ICON[c.icon] : LayoutGrid;
  return (
    <button type="button" onClick={onClick} aria-pressed={active} className={cx('flex min-h-[78px] flex-col items-center justify-center gap-1.5 rounded-[18px] px-1 py-2 text-center active:scale-[0.96]', active ? 'bg-white/[0.16]' : 'bg-pill')}>
      <span className="grid h-9 w-9 place-items-center rounded-full" style={{ background: `${c.tone}26`, color: c.tone }}>
        <Icon size={19} strokeWidth={2.2} aria-hidden />
      </span>
      <span className="line-clamp-2 text-[11px] font-semibold leading-[13px] text-label2">{c.label}</span>
    </button>
  );
}

// ---------- browse ----------

function LibRow({ r, onOpen, picking, picked, onPick }) {
  const { state, updateMasterState } = useStore();
  const saved = isSaved(state, r.id);
  return (
    <li className="flex items-center rounded-[20px] bg-pill pr-1">
      <button type="button" onClick={() => onOpen(r)} className="flex min-h-[72px] min-w-0 flex-1 items-center gap-2 py-2.5 pl-3.5 text-left active:opacity-70">
        <div className="min-w-0 flex-1">
          <p className="text-sub font-semibold leading-[20px]">{r.name}</p>
          <p className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 font-round text-cap tabular-nums text-label2">
            <span className="inline-flex items-center gap-1">
              <Clock3 size={12} aria-hidden />
              {fmtMinutes(r.minutes)}
            </span>
            <span>
              {Math.round(r.kcal)} kcal <span className="text-vital">P {Math.round(r.p)}</span>
            </span>
            {r.store?.prep === 'great' && <span className="inline-flex items-center gap-1 text-[#64D2FF]"><Boxes size={12} aria-hidden />Preps well</span>}
            {r.cuisine && r.cuisine !== 'American' && r.cuisine !== 'Classic' && <span className="text-label3">{r.cuisine}</span>}
          </p>
        </div>
        {!picking && <ChevronRight size={16} className="shrink-0 text-label3" aria-hidden />}
      </button>
      {picking ? (
        <button type="button" aria-pressed={picked} aria-label={picked ? `Take ${r.name} out of the prep session` : `Add ${r.name} to the prep session`} onClick={() => onPick(r)} className="grid h-11 w-11 shrink-0 place-items-center">
          <span className={cx('grid h-7 w-7 place-items-center rounded-full border-2 transition-colors', picked ? 'border-vital bg-vital text-black' : 'border-white/30 text-label2')}>{picked ? <Check size={15} strokeWidth={3} aria-hidden /> : <Plus size={15} strokeWidth={2.6} aria-hidden />}</span>
        </button>
      ) : (
        <IconBtn icon={saved ? BookmarkCheck : Bookmark} label={saved ? `Remove ${r.name} from your recipes` : `Save ${r.name} to your recipes`} filled={false} tone={saved ? 'text-vital' : 'text-label2'} onClick={() => toggleSaved(updateMasterState, state, r)} />
      )}
    </li>
  );
}

// Opened from the Kitchen (browse) or the prep sheet (pick recipes to batch-cook).
export function LibraryHost() {
  const { state, updateMasterState } = useStore();
  const lib = useLibrary();
  const [req, setReq] = useState(null); // { cat, focus, pick, prepOnly }
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('');
  const [diets, setDiets] = useState([]);
  const [prepOnly, setPrepOnly] = useState(false);
  const [sort, setSort] = useState('best');
  const [shown, setShown] = useState(PAGE);
  const inputRef = useRef(null);

  useEffect(() => {
    const on = (e) => {
      const o = e.detail || {};
      setReq({ ...o, key: Math.random() });
      setCat(o.cat || '');
      setQ('');
      setDiets([]);
      setPrepOnly(!!o.prepOnly);
      setSort('best');
      setShown(PAGE);
      if (o.focus) setTimeout(() => inputRef.current?.focus(), 350);
    };
    const off = () => setReq(null);
    window.addEventListener('apex-open-library', on);
    window.addEventListener('apex-cook-start', off);
    return () => {
      window.removeEventListener('apex-open-library', on);
      window.removeEventListener('apex-cook-start', off);
    };
  }, []);
  useEffect(() => setShown(PAGE), [q, cat, diets, prepOnly, sort]);

  const results = useMemo(() => (lib ? searchLibrary(lib, { q, cat, diets, prepOnly, sort }) : []), [lib, q, cat, diets, prepOnly, sort]);
  const picking = !!req?.pick;
  const picked = new Set((state.prepSession?.items || []).map((i) => i.id));
  const browsingAll = !cat && !q.trim() && !diets.length && !prepOnly;
  const close = () => setReq(null);
  const pick = (r) =>
    updateMasterState((d) => {
      if (picked.has(r.id)) d.prepSession.items = d.prepSession.items.filter((i) => i.id !== r.id);
      else addToPrep(d, r);
    });
  const title = picking ? 'Pick recipes to prep' : cat ? CAT[cat]?.label || 'Recipes' : 'Recipe library';

  return (
    <Sheet
      open={!!req}
      onClose={close}
      title={title}
      footer={
        picking && (
          <Button variant="primary" full icon={Check} onClick={close}>
            {picked.size ? `Done, ${picked.size} ${picked.size === 1 ? 'recipe' : 'recipes'} picked` : 'Done'}
          </Button>
        )
      }
    >
      <div className="relative">
        <Search size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-label3" aria-hidden />
        <TextInput ref={inputRef} type="text" enterKeyHint="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Dish, ingredient or cuisine" className="pl-10 pr-11" aria-label="Search the recipe library" />
        {q && <IconBtn icon={X} label="Clear search" filled={false} size={16} className="absolute right-0 top-1/2 -translate-y-1/2" tone="text-label3" onClick={() => setQ('')} />}
      </div>

      {browsingAll && !picking ? (
        <div className="mt-3 grid grid-cols-4 gap-2">
          {LIB_CATS.map((c) => (
            <CatTile key={c.key} c={c} onClick={() => setCat(c.key)} />
          ))}
        </div>
      ) : (
        <div className="no-scrollbar -mx-5 mt-3 flex gap-1.5 overflow-x-auto px-5" data-no-sheet-drag>
          <Chip tone="ember" active={!cat} onClick={() => setCat('')} className="shrink-0">
            All
          </Chip>
          {/* The picked category sits first so it's always in view. */}
          {[...LIB_CATS].sort((x, y) => (y.key === cat) - (x.key === cat)).map((c) => (
            <Chip key={c.key} tone="ember" active={cat === c.key} onClick={() => setCat(cat === c.key ? '' : c.key)} className="shrink-0">
              {c.label}
            </Chip>
          ))}
        </div>
      )}

      <div className="no-scrollbar -mx-5 mt-2 flex gap-1.5 overflow-x-auto px-5" data-no-sheet-drag>
        <Chip tone="signal" active={prepOnly} onClick={() => setPrepOnly((x) => !x)} className="shrink-0">
          <span className="inline-flex items-center gap-1.5"><Boxes size={14} aria-hidden />Preps well</span>
        </Chip>
        {LIB_DIETS.map((d) => (
          <Chip key={d.key} tone="vital" active={diets.includes(d.key)} onClick={() => setDiets((xs) => (xs.includes(d.key) ? xs.filter((x) => x !== d.key) : [...xs, d.key]))} className="shrink-0">
            {d.label}
          </Chip>
        ))}
      </div>

      <div className="mt-3">
        <Segmented label="Sort" size="sm" value={sort} onChange={setSort} options={LIB_SORTS.map((s) => ({ value: s.key, label: s.label }))} />
      </div>

      {!lib ? (
        <p className="mt-6 flex items-center justify-center gap-2 text-foot text-label2">
          <LoaderCircle size={16} className="animate-spin" aria-hidden /> Loading recipes
        </p>
      ) : (
        <>
          <p className="mb-2 mt-4 px-1 font-round text-cap tabular-nums text-label2">
            {results.length.toLocaleString()} {results.length === 1 ? 'recipe' : 'recipes'}
            {picking && ' · tap + to add one to your prep session'}
          </p>
          <ul className="space-y-2">
            {results.slice(0, shown).map((r) => (
              <LibRow key={r.id} r={r} picking={picking} picked={picked.has(r.id)} onPick={pick} onOpen={(x) => showRecipe(x.id)} />
            ))}
          </ul>
          {results.length > shown && (
            <Button full className="mt-2" onClick={() => setShown((n) => n + PAGE)}>
              Show {Math.min(PAGE, results.length - shown)} more
            </Button>
          )}
          {!results.length && <Empty icon={Search} title="No recipes match" text="Try fewer filters or a different word." />}
        </>
      )}
    </Sheet>
  );
}

// ---------- recipe sheet extras ----------

// How it keeps, in plain words. Shown on every library recipe.
export function StorageCard({ r }) {
  const s = r.store;
  if (!s) return null;
  const tone = s.prep === 'great' ? 'text-vital' : s.prep === 'fresh' ? 'text-ember' : 'text-[#64D2FF]';
  return (
    <section className="rounded-[20px] bg-pill p-3.5">
      <p className={cx('flex items-center gap-1.5 text-foot font-semibold', tone)}>
        <Boxes size={15} aria-hidden />
        {storageLabel(r)} for meal prep
      </p>
      <div className="mt-2.5 grid grid-cols-2 gap-2">
        <div className="rounded-2xl bg-white/[0.06] px-3 py-2">
          <p className="flex items-center gap-1.5 text-cap text-label2"><Refrigerator size={13} aria-hidden />Fridge</p>
          <p className="font-round text-sub font-semibold tabular-nums">{s.fridge} {s.fridge === 1 ? 'day' : 'days'}</p>
        </div>
        <div className="rounded-2xl bg-white/[0.06] px-3 py-2">
          <p className="flex items-center gap-1.5 text-cap text-label2"><Snowflake size={13} aria-hidden />Freezer</p>
          <p className="font-round text-sub font-semibold tabular-nums">{s.freeze ? `${s.freeze} ${s.freeze === 1 ? 'month' : 'months'}` : 'Don’t freeze'}</p>
        </div>
      </div>
      <p className="mt-2.5 flex gap-2 text-foot text-label2">
        <Microwave size={15} className="mt-0.5 shrink-0" aria-hidden />
        <span>{s.reheat}</span>
      </p>
    </section>
  );
}

// Quick batch sizes under the servings stepper.
export function BatchChips({ value, onChange }) {
  return (
    <div className="mt-2 flex items-center gap-1.5 px-1">
      <span className="mr-1 text-cap text-label2">Batch for the week</span>
      {[4, 6, 8, 10].map((n) => (
        <button key={n} type="button" onClick={() => onChange(n)} aria-pressed={value === n} className={cx('min-h-[36px] min-w-[44px] rounded-full px-2.5 font-round text-foot font-semibold tabular-nums active:scale-[0.95]', value === n ? 'bg-vital text-black' : 'bg-pill text-label2')}>
          {n}
        </button>
      ))}
    </div>
  );
}

// ---------- meal prep ----------

const eatBy = (days) => {
  const k = addDays(todayKey(), Math.max(0, days - 1));
  return days <= 1 ? 'today' : fmtDay(k);
};

export function PrepSection() {
  const { state } = useStore();
  useLibrary();
  const items = (state.prepSession?.items || []).map((i) => ({ ...i, r: findRecipe(state, i.id) })).filter((i) => i.r);
  const portions = items.reduce((n, i) => n + i.servings, 0);
  return (
    <section className="mt-5">
      <div className="mb-1 flex items-center justify-between px-1">
        <h4 className="text-headline">Meal prep</h4>
        <button type="button" onClick={() => openPrep({ plan: true })} className="-my-1 flex min-h-[44px] items-center gap-1.5 px-1 text-foot font-semibold text-signal">
          <Wand2 size={15} aria-hidden /> Plan my prep
        </button>
      </div>
      <button type="button" onClick={() => openPrep()} className="flex min-h-[64px] w-full items-center gap-3 rounded-[20px] bg-vital/10 px-3.5 py-2.5 text-left active:opacity-80">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-vital/20 text-vital">
          <Boxes size={20} aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          {items.length ? (
            <>
              <span className="block text-sub font-semibold">
                {items.length} {items.length === 1 ? 'recipe' : 'recipes'}, {portions} portions
              </span>
              <span className="block truncate text-cap text-label2">{items.map((i) => i.r.name).join(', ')}</span>
            </>
          ) : (
            <>
              <span className="block text-sub font-semibold">Plan a prep session</span>
              <span className="block text-cap text-label2">Cook a few meals at once, shop once, eat all week</span>
            </>
          )}
        </span>
        <ChevronRight size={16} className="shrink-0 text-label3" aria-hidden />
      </button>
    </section>
  );
}

export function PrepHost() {
  const { state, updateMasterState } = useStore();
  const lib = useLibrary();
  const [open, setOpen] = useState(false);
  const [planning, setPlanning] = useState(false);
  useEffect(() => {
    const on = (e) => {
      if (e.detail?.plan) setPlanning(true);
      else setOpen(true);
    };
    const off = () => {
      setOpen(false);
      setPlanning(false);
    };
    window.addEventListener('apex-open-prep', on);
    window.addEventListener('apex-cook-start', off);
    return () => {
      window.removeEventListener('apex-open-prep', on);
      window.removeEventListener('apex-cook-start', off);
    };
  }, []);
  const session = state.prepSession;
  const items = (session?.items || []).map((i) => ({ ...i, r: findRecipe(state, i.id) })).filter((i) => i.r);
  const missing = (session?.items || []).length - items.length;
  const portions = items.reduce((n, i) => n + i.servings, 0);
  const avg = (k) => (portions ? Math.round(items.reduce((n, i) => n + i.r[k] * i.servings, 0) / portions) : 0);
  const order = prepOrder(items.map((i) => i.r));
  const anyOven = order.some((r) => ovenTemp(r));
  const servingsOf = (id) => items.find((i) => i.id === id)?.servings || 1;

  const setServings = (id, n) =>
    updateMasterState((d) => {
      if (d.prepSession) keepShopped(d.prepSession);
      const x = d.prepSession?.items.find((i) => i.id === id);
      if (x) x.servings = Math.max(1, Math.min(24, n));
      if (d.prepSession) d.prepSession.shopped = false;
      if (d.prepSession?.done?.[id]) delete d.prepSession.done[id];
    });
  const remove = (id) =>
    updateMasterState((d) => {
      d.prepSession.items = d.prepSession.items.filter((i) => i.id !== id);
    });
  const due = session ? toShop(session) : [];
  const shop = async () => {
    // Only what isn't on the list yet: changing 4 portions to 6 adds 2 portions' worth.
    const again = !due.length;
    if (again && !(await confirmAsk({ title: 'Add everything again?', message: 'This session is already on your grocery list. Adding it again doubles the amounts.', confirm: 'Add again' }))) return;
    const n = (again ? items : due).reduce((x, i) => x + i.servings, 0);
    updateMasterState((d) => {
      shopPrep(d, again);
    });
    toast(`Added everything for ${n} portions to your grocery list, combined and skipping basics and what's in your pantry`);
  };
  const costs = items.map((i) => ({ i, c: recipeCost(state, i.r) }));
  const cost = costs.length && costs.every((x) => x.c.priced > 0 && !x.c.missing.length) ? costs.reduce((n, x) => n + x.c.perServing * x.i.servings, 0) : null;
  const finish = () => {
    const before = structuredClone(state.prepSession);
    updateMasterState((d) => {
      d.prepSession = null;
    });
    toast('Prep session cleared', { action: { label: 'Undo', onClick: () => updateMasterState((d) => { d.prepSession = before; }) } });
    setOpen(false);
  };

  return (
    <>
    <Sheet
      open={open && !planning}
      onClose={() => setOpen(false)}
      title="Meal prep session"
      footer={
        items.length > 0 && (
          <div className="space-y-2">
            <Button variant={due.length ? 'primary' : 'secondary'} size="lg" full icon={ShoppingBasket} onClick={shop}>
              {!due.length ? 'On your grocery list ✓' : session?.shoppedFor && Object.keys(session.shoppedFor).length ? 'Add the new portions' : 'Shop for everything'}
            </Button>
            <div className="grid grid-cols-3 gap-2">
              <Button size="sm" className="px-1" icon={Plus} onClick={() => openLibrary({ pick: true, prepOnly: true })} aria-label="Add recipes">
                Add
              </Button>
              <Button size="sm" className="px-1" icon={Wand2} onClick={() => setPlanning(true)} aria-label="Plan a new prep">
                Plan new
              </Button>
              <Button size="sm" className="px-1" icon={Trash2} onClick={finish} aria-label="Clear session">
                Clear
              </Button>
            </div>
          </div>
        )
      }
    >
      {!items.length ? (
        <div className="space-y-3">
          <Empty
            icon={Boxes}
            title={missing ? 'Loading your prep session' : 'Cook once, eat all week'}
            text={missing ? 'One moment.' : 'Say how many meals you want. APEX picks recipes that fit your targets, writes the grocery list and puts the cooking in order.'}
            action={
              !missing && (
                <div className="mx-auto grid max-w-[260px] gap-2">
                  <Button variant="primary" full icon={Wand2} onClick={() => setPlanning(true)}>
                    Plan my prep
                  </Button>
                  <Button full icon={Plus} onClick={() => openLibrary({ pick: true, prepOnly: true })}>
                    Pick recipes myself
                  </Button>
                </div>
              )
            }
          />
          {!lib && <p className="text-center text-cap text-label3">The recipe library is loading.</p>}
        </div>
      ) : (
        <div className="space-y-5">
          <div className="grid grid-cols-3 gap-1.5">
            {[
              ['Portions', portions, ''],
              ['Avg kcal', avg('kcal'), ''],
              ['Avg protein', avg('p'), 'g'],
            ].map(([label, v, u]) => (
              <div key={label} className="rounded-2xl bg-pill px-1 py-2 text-center">
                <div className={cx('font-round text-[20px] font-bold leading-6 tabular-nums', label === 'Avg protein' && 'text-vital')}>
                  {v}
                  {u && <span className="text-cap font-semibold text-label2">{u}</span>}
                </div>
                <div className="text-cap text-label2">{label}</div>
              </div>
            ))}
          </div>

          {cost != null && (
            <p className="flex items-center gap-2 px-1 text-foot text-label2">
              <CircleDollarSign size={16} className="shrink-0 text-vital" aria-hidden />
              About {money(cost)} for all of it, {money(cost / portions)} a meal.
            </p>
          )}

          <section>
            <h3 className="mb-2 px-1 text-headline">What you’re making</h3>
            <ul className="space-y-2">
              {items.map((i) => (
                <li key={i.id} className="rounded-[20px] bg-pill p-1.5 pl-3.5">
                  <div className="flex items-center gap-1">
                    <button type="button" onClick={() => showRecipe(i.id, i.servings)} className="min-h-[44px] min-w-0 flex-1 text-left">
                      <span className="block text-sub font-semibold">{i.r.name}</span>
                      <span className="block font-round text-cap tabular-nums text-label2">
                        {Math.round(i.r.kcal)} kcal, <span className="text-vital">P {Math.round(i.r.p)}</span> a portion
                      </span>
                    </button>
                    <IconBtn icon={X} label={`Take ${i.r.name} out of the session`} filled={false} size={16} tone="text-label3" onClick={() => remove(i.id)} />
                  </div>
                  <div className="mt-1 flex items-center justify-between pr-1">
                    <span className="text-cap text-label2">{i.r.store ? `Eat by ${eatBy(i.r.store.fridge)}${i.r.store.freeze ? ', or freeze' : ''}` : 'Portions'}</span>
                    <div className="flex items-center">
                      <IconBtn icon={Minus} label="Fewer portions" filled={false} size={16} onClick={() => setServings(i.id, i.servings - 1)} disabled={i.servings <= 1} className="disabled:opacity-30" />
                      <span className="w-8 text-center font-round text-body font-bold tabular-nums">{i.servings}</span>
                      <IconBtn icon={Plus} label="More portions" filled={false} size={16} onClick={() => setServings(i.id, i.servings + 1)} />
                    </div>
                  </div>
                  {session.done?.[i.id] ? (
                    <p className="flex min-h-[44px] items-center gap-1.5 text-foot font-semibold text-vital">
                      <CircleCheck size={16} aria-hidden /> Cooked. The portions are on Home
                    </p>
                  ) : (
                    <button type="button" onClick={() => window.dispatchEvent(new CustomEvent('apex-cooked', { detail: { id: i.id, servings: i.servings } }))} className="flex min-h-[44px] items-center gap-1.5 text-foot font-semibold text-signal active:opacity-70">
                      <Check size={16} aria-hidden /> I cooked this
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h3 className="mb-2 flex items-center gap-1.5 px-1 text-headline">
              <ListOrdered size={18} className="text-ember" aria-hidden />
              Cooking order
            </h3>
            <ol className="space-y-2">
              {order.map((r, n) => {
                const temp = ovenTemp(r);
                const stove = (r.steps || []).some((s) => s.heat);
                const what = temp ? `${n === 0 ? 'Start this first' : 'Next'}, it uses the oven at ${temp}.` : stove ? (anyOven ? 'Cook on the stove while the oven works.' : n === 0 ? 'Start the longest stovetop dish first.' : 'Start it on another burner while the first one simmers.') : 'No cooking. Put it together while things cool.';
                return (
                  <li key={r.id} className="flex gap-3 rounded-2xl bg-pill p-3">
                    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white/10 font-round text-foot font-bold tabular-nums">{n + 1}</span>
                    <button type="button" onClick={() => showRecipe(r.id, servingsOf(r.id))} className="min-w-0 flex-1 pt-0.5 text-left">
                      <span className="block text-sub font-semibold">{r.name}</span>
                      <span className="mt-0.5 flex items-start gap-1.5 text-foot text-label2">
                        {temp && <Thermometer size={14} className="mt-0.5 shrink-0 text-[#FF7A70]" aria-hidden />}
                        {what} About {fmtMinutes(r.minutes)}.
                      </span>
                    </button>
                  </li>
                );
              })}
              <li className="flex gap-3 rounded-2xl bg-pill p-3">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-vital/20 text-vital">
                  <Check size={15} strokeWidth={3} aria-hidden />
                </span>
                <p className="min-w-0 flex-1 pt-0.5 text-foot text-label2">
                  Let everything cool for up to 30 minutes, then split into {portions} containers and refrigerate. Freeze anything you won’t eat in the next 3 days.
                </p>
              </li>
            </ol>
            {order.filter((r) => ovenTemp(r)).length > 1 && (
              <p className="mt-2 px-1 text-cap text-label3">Two oven dishes? If the temperatures are within 25°F, cook them together at the higher one and check a few minutes early.</p>
            )}
          </section>
        </div>
      )}
    </Sheet>
    <PlanPrepSheet
      open={planning}
      onClose={() => setPlanning(false)}
      onDone={() => {
        setPlanning(false);
        setOpen(true);
      }}
      onUse={usePlan}
    />
    </>
  );
}
