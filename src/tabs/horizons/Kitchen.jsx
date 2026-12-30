import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ChefHat, Clock3, Plus, Minus, ChevronRight, ChevronLeft, ClipboardPaste, Images, Type, Link2, ShoppingBasket, Utensils, Flame, Thermometer, Timer,
  CircleCheck, Lightbulb, ListChecks, X, Trash2, ExternalLink, Refrigerator, LoaderCircle, ImagePlus, KeyRound, Eraser, Store, Check, PackagePlus, CalendarPlus, RotateCcw, BookmarkCheck, Bookmark, Boxes, Gauge, Globe, Star, ArrowLeftRight, ScanBarcode, CircleDollarSign,
} from 'lucide-react';
import { useStore } from '../../state/store.jsx';
import { useNow, useUI } from '../../state/ui.jsx';
import { Card, CardHeader, Button, IconBtn, Segmented, Sheet, Field, TextInput, TextArea, Chip, Empty, CheckCircle, confirmAsk, toast, cx } from '../../components/ui.jsx';
import { SwipeRow, withUndo } from '../../components/gestures.jsx';
import { markBought } from '../../lib/autopilot.js';
import { favRecipes, isFavRecipe, setFavRecipe } from '../../lib/saved.js';
import { MEALS, PREP_FILTERS, DIET_FILTERS, visibleMeals } from '../../data/meals.js';
import { LIB_DIETS, TAG_LABELS, fmtMinutes, findRecipe, isSaved, savedLibrary, unsaveLibraryRecipe, useLibrary } from '../../lib/recipes.js';
import { BatchChips, LibrarySection, PrepSection, StorageCard, addToPrep, inPrep, openPrep, toggleSaved } from './RecipeLibrary.jsx';
import { AISLES, addIngredientsToGrocery, fmtAmount, frac, groceryAmount, groceryKey, guessAisle, isOut, keepAwake, ovenTemp, pluralize, scaleIngredient } from '../../lib/kitchen.js';
import { compressImage } from '../../lib/image.js';
import { fmtHave, niceWeight, pieceOf, portionNote } from '../../lib/portions.js';
import { AfterCookSheet } from './AfterCook.jsx';
import { SwapSheet } from './SwapSheet.jsx';
import { CostRow, PricesSheet } from './Prices.jsx';
import { ShopScanner } from './ShopScanner.jsx';
import { hasSwaps, plainName, swapsInStep } from '../../lib/swaps.js';
import { findPrice } from '../../lib/prices.js';
import { RecipeLogSheet, openRecipeLog } from '../../components/RecipeLog.jsx';
import { readLive, saveLive } from '../../lib/live.js';
import { basicsOf, findInPantry, isBasic, makePantryItem, shopSkip, stretch, missingStaples, restock, usablePantry } from '../../lib/pantry.js';
import { findRecipeText, rewriteRecipe } from '../../lib/claude.js';
import { SITE_NAME, WATCH_ERRORS, postMaterial, readPost, socialSite, watchPost } from '../../lib/social.js';
import { fmtClock, uid } from '../../lib/util.js';

const DIET_LABEL = { ...TAG_LABELS, ...Object.fromEntries([...DIET_FILTERS, ...LIB_DIETS].map((d) => [d.key, d.label])) };
const timerText = (min) => (min < 1 ? `${Math.round(min * 60)}-sec` : min >= 60 ? fmtMinutes(Math.round(min)) : `${frac(min)}-min`);
// A step mentions an ingredient amount ("2 cups of water", "½ tsp salt").
const AMOUNT_RE = /[\d½¼¾⅓⅔⅛]\s*(cups?|tbsp|tsp|tablespoons?|teaspoons?|oz|ounces?|lbs?|pounds?|g|grams?|ml|cloves?|cans?|scoops?)\b/i;
const extractUrl = (text = '') => (text.match(/https?:\/\/[^\s<>"']+/i) || [])[0] || '';

// Log opens the portion sheet, where calories and macros follow the servings.
function logServing(_update, r) {
  openRecipeLog(r);
}

// Star a recipe: it shows under Favorite meals here and as a 1-tap chip in Fuel.
export function toggleFavRecipe(updateMasterState, state, r) {
  const on = !isFavRecipe(state, r.id);
  updateMasterState((d) => setFavRecipe(d, r, on));
  toast(on ? `⭐ ${r.name} is a favorite meal` : `${r.name} removed from favorites`, on ? {} : { action: { label: 'Undo', onClick: () => updateMasterState((d) => setFavRecipe(d, r, true)) } });
}

// ---------- kitchen card ----------

export function KitchenCard() {
  const { state, updateMasterState } = useStore();
  const [prep, setPrep] = useState('all');
  const [diet, setDiet] = useState([]);
  const [more, setMore] = useState(false);
  const [importReq, setImportReq] = useState(null);
  const [removedOpen, setRemovedOpen] = useState(false);
  useLibrary();
  // Your imports plus library recipes you saved.
  const mine = [...(state.recipes || []), ...savedLibrary(state)];
  const removed = MEALS.filter((m) => m.prep !== 'out' && (state.hiddenMeals || []).includes(m.id));
  const prepMatch = (r) => prep === 'all' || r.prep === prep || (prep === 'batch' && r.store?.prep === 'great');
  const match = (r) => prepMatch(r) && diet.every((d) => (r.tags || []).includes(d));
  const mineShown = mine.filter(match);
  const builtShown = visibleMeals(state).filter(match);
  const pasteLink = async () => {
    let text = '';
    let blocked = false;
    try {
      text = (await navigator.clipboard.readText()) || '';
    } catch {
      blocked = true;
    }
    const url = extractUrl(text);
    if (url) setImportReq({ mode: 'link', url, auto: true, key: Math.random() });
    else if (text.trim().length > 40) setImportReq({ mode: 'text', text: text.trim(), key: Math.random() });
    else setImportReq({ mode: 'link', url: '', note: blocked ? 'iPhone didn’t allow the paste. Tap the box below and choose Paste.' : 'The clipboard didn’t have a link. Copy one first, or paste it below.', key: Math.random() });
  };

  return (
    <Card>
      <CardHeader icon={ChefHat} tone="text-ember" title="Kitchen" sub="Recipes with every step spelled out" />
      <div className="grid grid-cols-2 gap-2">
        <Button variant="primary" icon={ClipboardPaste} onClick={pasteLink}>
          Paste link
        </Button>
        <Button icon={Images} onClick={() => setImportReq({ mode: 'choose', key: Math.random() })}>
          More ways
        </Button>
      </div>
      <p className="mt-2 px-1 text-cap text-label3">In Instagram, TikTok or Safari, tap Share › Copy link, then come back and tap Paste link.</p>

      <FavMealsSection />
      <LibrarySection />
      <PrepSection />

      <h4 className="mb-2 mt-5 px-1 text-headline">My recipes</h4>
      <div>
        <Segmented label="Prep time" size="sm" value={prep} onChange={setPrep} options={PREP_FILTERS.map((p) => ({ value: p.key, label: p.label }))} />
      </div>
      <div className="no-scrollbar -mx-4 mt-2 flex gap-1.5 overflow-x-auto px-4">
        {DIET_FILTERS.map((d) => (
          <Chip key={d.key} tone="vital" active={diet.includes(d.key)} onClick={() => setDiet((xs) => (xs.includes(d.key) ? xs.filter((x) => x !== d.key) : [...xs, d.key]))} className="shrink-0">
            {d.label}
          </Chip>
        ))}
      </div>

      {mineShown.length > 0 && (
        <>
          <h4 className="mb-2 mt-4 px-1 text-foot font-semibold text-label2">Saved and imported</h4>
          <RecipeList list={mineShown} onOpen={showRecipe} onLog={(r) => logServing(updateMasterState, r)} />
          <h4 className="mb-2 mt-4 px-1 text-foot font-semibold text-label2">Starter recipes</h4>
        </>
      )}
      <div className={mineShown.length ? '' : 'mt-3'}>
        <RecipeList list={more ? builtShown : builtShown.slice(0, 6)} onOpen={showRecipe} onLog={(r) => logServing(updateMasterState, r)} />
      </div>
      {builtShown.length > 6 && (
        <Button full className="mt-2" onClick={() => setMore((x) => !x)}>
          {more ? 'Show fewer' : `Show all ${builtShown.length} starter recipes`}
        </Button>
      )}
      {!mineShown.length && !builtShown.length && <Empty icon={ChefHat} title="No recipes match" text="Remove a filter to see more." />}
      {removed.length > 0 && (
        <button type="button" onClick={() => setRemovedOpen(true)} className="mt-2 flex min-h-[44px] w-full items-center justify-center gap-1.5 text-foot font-semibold text-label2">
          <RotateCcw size={14} aria-hidden />
          {removed.length} removed starter {removed.length === 1 ? 'recipe' : 'recipes'}
        </button>
      )}
      <RemovedSheet open={removedOpen} list={removed} onClose={() => setRemovedOpen(false)} />

      <ImportSheet
        req={importReq}
        onClose={() => setImportReq(null)}
        onSaved={(id) => {
          setImportReq(null);
          setPrep('all');
          setDiet([]);
          setTimeout(() => showRecipe(id), 50);
        }}
      />
    </Card>
  );
}

// Favorite meals sit at the top of the Kitchen. Hidden until you star one.
function FavMealsSection() {
  const { state, updateMasterState } = useStore();
  const [all, setAll] = useState(false);
  const list = favRecipes(state);
  if (!list.length) return <p className="mt-4 flex items-center gap-1.5 px-1 text-cap text-label3"><Star size={12} aria-hidden /> Star any recipe to pin it here as a favorite meal.</p>;
  return (
    <section className="mt-5">
      <div className="mb-2 flex items-baseline justify-between px-1">
        <h4 className="flex items-center gap-1.5 text-headline">
          <Star size={17} className="text-ember" fill="#FF9F0A" aria-hidden /> Favorite meals
        </h4>
        <span className="font-round text-cap tabular-nums text-label2">{list.length}</span>
      </div>
      <RecipeList list={all ? list : list.slice(0, 4)} onOpen={showRecipe} onLog={(r) => logServing(updateMasterState, r)} />
      {list.length > 4 && (
        <button type="button" onClick={() => setAll((x) => !x)} className="mt-1 min-h-[44px] w-full text-foot font-semibold text-signal">
          {all ? 'Show fewer' : `Show all ${list.length}`}
        </button>
      )}
    </section>
  );
}

// Starter recipes can be taken off your list and put back any time.
export const hideMeal = (d, id) => {
  d.hiddenMeals = [...new Set([...(d.hiddenMeals || []), id])];
};
export const restoreMeal = (d, id) => {
  d.hiddenMeals = (d.hiddenMeals || []).filter((x) => x !== id);
};

function RemovedSheet({ open, list, onClose }) {
  const { updateMasterState } = useStore();
  const restore = (r) => {
    updateMasterState((d) => restoreMeal(d, r.id));
    toast(`${r.name} is back in your recipes`);
    if (list.length <= 1) onClose();
  };
  return (
    <Sheet
      open={open && list.length > 0}
      onClose={onClose}
      title="Removed starter recipes"
      footer={
        list.length > 1 && (
          <Button full icon={RotateCcw} onClick={() => { updateMasterState((d) => { d.hiddenMeals = []; }); toast('All starter recipes are back'); onClose(); }}>
            Put them all back
          </Button>
        )
      }
    >
      <ul className="space-y-2">
        {list.map((r) => (
          <li key={r.id} className="flex items-center gap-2 rounded-[20px] bg-pill py-1.5 pl-3.5 pr-1.5">
            <button type="button" onClick={() => showRecipe(r.id)} className="min-h-[48px] min-w-0 flex-1 text-left">
              <span className="block truncate text-sub font-semibold">{r.name}</span>
              <span className="block font-round text-cap tabular-nums text-label2">{Math.round(r.kcal)} kcal, P {Math.round(r.p)}</span>
            </button>
            <Button size="sm" icon={RotateCcw} onClick={() => restore(r)}>
              Add back
            </Button>
          </li>
        ))}
      </ul>
    </Sheet>
  );
}

const showRecipe = (id) => window.dispatchEvent(new CustomEvent('apex-open-recipe', { detail: { id } }));

// The open recipe, cook mode and the after-cooking sheet. Always mounted, so any
// screen can open a recipe and cooking survives switching screens.
export function RecipeHost() {
  const { state } = useStore();
  const [openId, setOpenId] = useState(null);
  const [cooking, setCooking] = useState(null);
  const [done, setDone] = useState(null);
  const [openReq, setOpenReq] = useState({ n: 0, servings: null });
  const lib = useLibrary();
  const open = useMemo(() => findRecipe(state, openId), [state.recipes, state.recipeSwaps, openId, lib]); // eslint-disable-line react-hooks/exhaustive-deps
  const startCooking = (c) => {
    // Close the library or prep session it was opened from, so cooking is on top.
    window.dispatchEvent(new Event('apex-cook-start'));
    setCooking(c);
  };
  // Picking up after iPhone closed APEX in the middle of a recipe.
  const resumed = useRef(false);
  useEffect(() => {
    if (resumed.current || !lib) return;
    resumed.current = true;
    const x = readLive('cook', 4);
    const recipe = x && findRecipe(state, x.id);
    if (recipe) setCooking({ recipe, servings: x.servings, startStep: Math.min(x.step || 0, recipe.steps.length - 1), checked: new Set(x.checked || []), setChecked: () => {} });
  }, [lib]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const on = (e) => {
      setOpenId(e.detail.id);
      setOpenReq((x) => ({ n: x.n + 1, servings: e.detail.servings || null }));
    };
    window.addEventListener('apex-open-recipe', on);
    return () => window.removeEventListener('apex-open-recipe', on);
  }, []);
  // "I cooked this" in a prep session: straight to saving the portions.
  useEffect(() => {
    const on = (e) => {
      const recipe = findRecipe(state, e.detail.id);
      if (recipe) setDone({ recipe, servings: e.detail.servings, prepped: true });
    };
    window.addEventListener('apex-cooked', on);
    return () => window.removeEventListener('apex-cooked', on);
  }, [state]);
  return (
    <>
      <RecipeLogSheet />
      <RecipeSheet recipe={!cooking ? open : null} startServings={openReq.servings} openKey={openReq.n} onClose={() => setOpenId(null)} onCook={startCooking} />
      {cooking && (
        <CookMode
          {...cooking}
          onClose={(finished) => {
            const c = cooking;
            setCooking(null);
            saveLive('cook', null);
            if (finished) {
              setOpenId(null);
              setDone({ recipe: c.recipe, servings: c.servings });
            }
          }}
        />
      )}
      <AfterCookSheet recipe={done?.recipe} servings={done?.servings || 1} prepped={!!done?.prepped} onClose={() => setDone(null)} />
    </>
  );
}

function RecipeList({ list, onOpen, onLog }) {
  const { state, updateMasterState } = useStore();
  return (
    <ul className="space-y-2">
      {list.map((r) => (
        <SwipeRow key={r.id} title={r.name} innerClassName="flex items-center rounded-[20px] bg-pill pr-1" onDelete={() => withUndo(updateMasterState, r.builtIn ? `Removed ${r.name}` : `Deleted “${r.name}”`, (d) => { if (r.library) unsaveLibraryRecipe(d, r.id); else if (r.builtIn) hideMeal(d, r.id); else d.recipes = (d.recipes || []).filter((x) => x.id !== r.id); d.favRecipes = (d.favRecipes || []).filter((x) => x !== r.id); })} deleteLabel={r.builtIn ? 'Remove' : 'Delete'} onEdit={() => onOpen(r.id)} editLabel="Open recipe" actions={[{ label: 'Log it', icon: Plus, color: '#30D158', onClick: () => onLog(r) }]}>
          <button type="button" onClick={() => onOpen(r.id)} className="flex min-h-[64px] min-w-0 flex-1 items-center gap-2 py-2.5 pl-3.5 text-left active:opacity-70">
            <div className="min-w-0 flex-1">
              <p className="text-sub font-semibold">{r.name}</p>
              <p className="mt-0.5 flex flex-wrap items-center gap-x-2.5 font-round text-cap tabular-nums text-label2">
                <span className="inline-flex items-center gap-1">
                  {isOut(r) ? <Store size={12} aria-hidden /> : <Clock3 size={12} aria-hidden />}
                  {isOut(r) ? 'Order guide' : fmtMinutes(r.minutes)}
                </span>
                {!isOut(r) && r.servings > 1 && <span>Makes {r.servings}</span>}
                <span>
                  {Math.round(r.kcal)} kcal <span className="text-vital">P {Math.round(r.p)}</span>
                </span>
              </p>
            </div>
            <ChevronRight size={16} className="shrink-0 text-label3" aria-hidden />
          </button>
          <FavStar r={r} />
          <IconBtn icon={Plus} label={`Log ${r.name}`} tone="text-vital" filled={false} onClick={() => onLog(r)} />
        </SwipeRow>
      ))}
    </ul>
  );
}

function FavStar({ r }) {
  const { state, updateMasterState } = useStore();
  const on = isFavRecipe(state, r.id);
  return (
    <button type="button" aria-pressed={on} aria-label={on ? `Unfavorite ${r.name}` : `Favorite ${r.name}`} onClick={() => toggleFavRecipe(updateMasterState, state, r)} className="grid h-11 w-9 shrink-0 place-items-center">
      <Star size={18} className={on ? 'text-ember' : 'text-label3'} fill={on ? '#FF9F0A' : 'none'} aria-hidden />
    </button>
  );
}

// ---------- recipe view ----------

function MacroStrip({ r }) {
  const cells = [
    ['Calories', Math.round(r.kcal), ''],
    ['Protein', Math.round(r.p), 'g'],
    ['Carbs', Math.round(r.c), 'g'],
    ['Fat', Math.round(r.f), 'g'],
  ];
  return (
    <div>
      <div className="grid grid-cols-4 gap-1.5">
        {cells.map(([label, v, unit]) => (
          <div key={label} className="rounded-2xl bg-pill px-1 py-2 text-center">
            <div className={cx('font-round text-[20px] font-bold leading-6 tabular-nums', label === 'Protein' && 'text-vital')}>
              {v}
              {unit && <span className="text-cap font-semibold text-label2">{unit}</span>}
            </div>
            <div className="text-cap text-label2">{label}</div>
          </div>
        ))}
      </div>
      <p className="mt-1 px-1 text-cap text-label3">Per serving{r.builtIn ? '' : ', estimated by Claude'}</p>
    </div>
  );
}

function ServingsStepper({ value, onChange, base }) {
  return (
    <div className="flex items-center justify-between rounded-2xl bg-pill pl-4">
      <div>
        <span className="block text-body">Servings</span>
        {value !== base && <span className="block text-cap text-label2">Amounts scaled from {base}</span>}
      </div>
      <div className="flex items-center">
        <IconBtn icon={Minus} label="Fewer servings" filled={false} onClick={() => onChange(Math.max(1, value - 1))} disabled={value <= 1} className="disabled:opacity-30" />
        <span className="w-10 text-center font-round text-[22px] font-bold tabular-nums" aria-live="polite">
          {value}
        </span>
        <IconBtn icon={Plus} label="More servings" filled={false} onClick={() => onChange(Math.min(24, value + 1))} />
      </div>
    </div>
  );
}

function IngredientRows({ items, checked, onToggle, onSwap }) {
  return (
    <ul className="space-y-1">
      {items.map((ing, i) => {
        const on = checked.has(i);
        return (
          <li key={i} className="flex items-center rounded-2xl bg-pill">
            <button type="button" aria-pressed={on} onClick={() => onToggle(i)} className="flex min-h-[48px] min-w-0 flex-1 items-center gap-1 pr-3 text-left active:opacity-80">
              <span className="grid h-11 w-11 shrink-0 place-items-center">
                <span className="grid h-6 w-6 place-items-center rounded-full border-2 transition-colors" style={{ borderColor: on ? '#30D158' : 'rgba(255,255,255,0.3)', background: on ? '#30D158' : 'transparent' }}>
                  {on && <Check size={14} strokeWidth={3} className="text-black" aria-hidden />}
                </span>
              </span>
              <span className={cx('min-w-0 flex-1 py-2', on && 'opacity-45')}>
                <span className="text-sub">
                  {ing.amount && <span className="mr-1.5 font-round font-bold tabular-nums">{ing.amount}</span>}
                  <span className={cx(on && 'line-through')}>{ing.name}</span>
                </span>
                {ing.swapFrom && <span className="block text-cap font-semibold text-vital">Instead of {plainName(ing.swapFrom.item).toLowerCase()}</span>}
                {ing.note && <span className="block text-cap text-label2">{ing.note}</span>}
                {ing.pieces && <span className="block text-cap text-label2">{ing.pieces.charAt(0).toUpperCase() + ing.pieces.slice(1)}</span>}
                {ing.inPantry && <span className={cx('block text-cap font-semibold', ing.short ? 'text-ember' : 'text-[#64D2FF]')}>In your pantry{ing.pantryText ? `: ${ing.pantryText}` : ''}</span>}
                {ing.basic && <span className="block text-cap text-label2">Basic, you always have this</span>}
              </span>
            </button>
            {onSwap && ing.canSwap && (
              <button type="button" onClick={() => onSwap(i)} aria-label={`Swap ${ing.name} for something else`} className="flex min-h-[44px] shrink-0 items-center gap-1 px-3 text-foot font-semibold text-signal active:opacity-70">
                <ArrowLeftRight size={15} aria-hidden />
                Swap
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function StepChips({ s, large = false }) {
  if (!s.heat && !s.temp && !s.min) return null;
  const cls = cx('inline-flex items-center gap-1 rounded-full font-semibold', large ? 'px-3 py-1.5 text-foot' : 'px-2 py-0.5 text-cap');
  return (
    <div className="mt-1.5 flex flex-wrap gap-1.5">
      {s.heat && (
        <span className={cx(cls, 'bg-ember/15 text-ember')}>
          <Flame size={large ? 14 : 12} aria-hidden />
          {s.heat} heat
        </span>
      )}
      {s.temp && (
        <span className={cx(cls, 'bg-flare/15 text-[#FF7A70]')}>
          <Thermometer size={large ? 14 : 12} aria-hidden />
          Oven {s.temp}
        </span>
      )}
      {s.min > 0 && !large && (
        <span className={cx(cls, 'bg-signal/15 text-[#64B5FF]')}>
          <Timer size={12} aria-hidden />
          <span className="font-round tabular-nums">{timerText(s.min).replace('-', ' ')}</span>
        </span>
      )}
    </div>
  );
}

function RecipeSheet({ recipe: r, startServings, openKey, onClose, onCook }) {
  const { state, updateMasterState } = useStore();
  const pantry = usablePantry(state.pantry || []);
  const [servings, setServings] = useState(1);
  const [checked, setChecked] = useState(() => new Set());
  const [swap, setSwap] = useState(null); // index of the ingredient being swapped
  const lastId = useRef(null);
  useEffect(() => {
    // Fresh servings and checkmarks each time a recipe is opened (not when
    // coming back from cook mode).
    const key = `${openKey}:${r?.id}`;
    if (r && key !== lastId.current) {
      lastId.current = key;
      setServings(startServings || r.servings || 1);
      setChecked(new Set());
    }
  }, [r, openKey, startServings]);
  if (!r) return <Sheet open={false} onClose={onClose} title="" />;

  const out = isOut(r);
  const basics = basicsOf(state);
  // Basics (salt, butter, oil...) are assumed; everything else checks the pantry.
  const factor = servings / (r.servings || 1);
  // For pantry items with an amount: what you have, in pieces too, and how
  // many servings it covers ("1.67 lb, about 4 to 5 fillets. Enough for 4").
  const pantryState = (ing) => {
    if (ing.have) return {};
    if (isBasic(basics, ing.item)) return { basic: true };
    const p = findInPantry(pantry, ing.item);
    if (!p) return {};
    const st = stretch(p, ing, r.servings || 1);
    const hasText = fmtHave(p.qty, p.unit);
    const pcs = portionNote(p.qty, p.unit, p.item || p.name, { each: false });
    let fit = '';
    let short = false;
    if (st) {
      const n = Math.floor(st.servings + 0.05);
      if (st.servings >= servings - 0.05) fit = `Enough for ${n >= 24 ? 'all' : n} ${n === 1 ? 'serving' : 'servings'}`;
      else {
        short = true;
        const need = ing.qty * factor - st.have;
        const pc = pieceOf(ing.item);
        if (pc && !ing.unit) {
          // Pieces: round up, you can't buy half a fillet.
          const k = Math.ceil(need - 0.05);
          fit = `Enough for ${n} of ${servings}. Buy ${k} more ${k === 1 ? pc.piece : pluralize(pc.piece, 2)} (about ${niceWeight(k * pc.oz)})`;
        } else {
          const morePcs = portionNote(need, ing.unit, ing.item, { each: false });
          fit = `Enough for ${n} of ${servings}. Buy ${fmtAmount(need, ing.unit, { tidyUp: true }) || 'some'} more${morePcs ? ` (${morePcs})` : ''}`;
        }
      }
    }
    return { inPantry: true, pantryText: [hasText && `You have ${hasText}${pcs ? `, ${pcs}` : ''}`, fit].filter(Boolean).join('. '), short, fit: st ? st.servings : null, pantryName: (p.name || p.item || '').toLowerCase() };
  };
  const items = r.ingredients.map((ing) => {
    if (out) return { ...ing, amount: '', name: ing.item };
    const sc = scaleIngredient(ing, factor);
    // "2 lb chicken thighs" also says "about 8 thighs".
    // (Skipped when the recipe already gives a size, like "about 8 oz each".)
    const pieces = /\d\s*(oz|lb|g)\b/i.test(ing.note || '') ? '' : portionNote(sc.qty, ing.unit, ing.item);
    const note = pieces ? (sc.note || '').split(/;\s*|,\s*/).filter((c) => c && !/\babout\b/i.test(c)).join(', ') : sc.note;
    const inPantry = pantryState(ing);
    // Offered for what you don't have, and always on something you swapped.
    const canSwap = !!ing.swapFrom || (!inPantry.inPantry && !inPantry.basic && (hasSwaps(ing) || !!state.settings.apiKey));
    return { ...sc, note, pieces, ...inPantry, canSwap };
  });
  // The most servings your pantry covers for the ingredients it has amounts for.
  const fits = items.filter((i) => i.fit != null && i.fit < 100);
  const pantryServings = fits.length ? Math.min(24, Math.floor(Math.min(...fits.map((i) => i.fit)) + 0.05)) : 0;
  const limiting = fits.length ? fits.reduce((a, b) => (b.fit < a.fit ? b : a)) : null;
  const toggle = (i) =>
    setChecked((s) => {
      const n = new Set(s);
      if (n.has(i)) n.delete(i);
      else n.add(i);
      return n;
    });
  const oven = ovenTemp(r);
  const toGrocery = () => {
    const skip = shopSkip(pantry, basics);
    const skipped = r.ingredients.filter((i) => !i.have && skip(i, i.qty == null ? null : i.qty * factor) === true).length;
    updateMasterState((d) => {
      addIngredientsToGrocery(d, r.ingredients, r.name, factor, skip);
    });
    toast(`Added the ingredients for ${servings} ${servings === 1 ? 'serving' : 'servings'} to your grocery list${skipped ? `, skipping ${skipped} you already have` : ''}`);
  };
  const prepping = inPrep(state, r.id);
  const addPrep = () => {
    if (prepping) {
      openPrep();
      return;
    }
    const n = servings > (r.servings || 1) ? servings : Math.max(4, r.servings || 1);
    updateMasterState((d) => addToPrep(d, r, n));
    toast(`Added ${n} portions of ${r.name} to your prep session`, { action: { label: 'Open', onClick: openPrep } });
  };
  const saved = r.library && isSaved(state, r.id);
  const fav = isFavRecipe(state, r.id);
  const remove = async () => {
    const ok = await confirmAsk({ title: `Delete “${r.name}”?`, message: 'It comes off your recipes. Meals you already logged stay in your history.', confirm: 'Delete recipe', danger: true });
    if (!ok) return;
    updateMasterState((d) => {
      d.recipes = (d.recipes || []).filter((x) => x.id !== r.id);
      d.favRecipes = (d.favRecipes || []).filter((x) => x !== r.id);
    });
    onClose();
  };

  return (
    <Sheet
      open
      onClose={onClose}
      title={r.name}
      footer={
        out ? (
          <Button variant="vital" full icon={Utensils} onClick={() => logServing(updateMasterState, r)}>
            Log this meal
          </Button>
        ) : (
          <div className="space-y-2">
            <Button variant="primary" size="lg" full icon={ChefHat} onClick={() => onCook({ recipe: r, servings, checked, setChecked })}>
              Start cooking
            </Button>
            <div className="grid grid-cols-4 gap-1.5">
              <Button size="sm" icon={Utensils} className="px-1" onClick={() => openRecipeLog(r, servings)} aria-label="Log a portion to today">
                Log
              </Button>
              <Button size="sm" icon={ShoppingBasket} className="px-1" onClick={toGrocery} aria-label="Add ingredients to grocery list">
                Shop
              </Button>
              <Button size="sm" icon={CalendarPlus} className="px-1" onClick={() => window.dispatchEvent(new CustomEvent('apex-plan-recipe', { detail: { id: r.id, servings } }))} aria-label="Plan this for a day this week">
                Plan
              </Button>
              <Button size="sm" icon={Boxes} className={cx('px-1', prepping && 'text-vital')} onClick={addPrep} aria-label={prepping ? 'In your meal prep session' : 'Add to meal prep session'}>
                Prep
              </Button>
            </div>
          </div>
        )
      }
    >
      <div className="space-y-5">
        <div className="flex flex-wrap gap-1.5">
          <span className="inline-flex min-h-[32px] items-center gap-1.5 rounded-full bg-pill px-3 text-foot">
            {out ? <Store size={14} className="text-label2" aria-hidden /> : <Clock3 size={14} className="text-label2" aria-hidden />}
            <span className="font-round tabular-nums">{out ? 'Eating out' : fmtMinutes(r.minutes)}</span>
          </span>
          {oven && (
            <span className="inline-flex min-h-[32px] items-center gap-1.5 rounded-full bg-flare/15 px-3 text-foot text-[#FF7A70]">
              <Thermometer size={14} aria-hidden />
              <span className="font-round tabular-nums">Oven {oven}</span>
            </span>
          )}
          {r.level && (
            <span className="inline-flex min-h-[32px] items-center gap-1.5 rounded-full bg-pill px-3 text-foot">
              <Gauge size={14} className="text-label2" aria-hidden />
              {r.level}
            </span>
          )}
          {r.cuisine && r.cuisine !== 'American' && r.cuisine !== 'Classic' && (
            <span className="inline-flex min-h-[32px] items-center gap-1.5 rounded-full bg-pill px-3 text-foot">
              <Globe size={14} className="text-label2" aria-hidden />
              {r.cuisine}
            </span>
          )}
          {(r.tags || []).map((t) => (
            <span key={t} className="inline-flex min-h-[32px] items-center rounded-full bg-vital/10 px-3 text-foot text-vital">
              {DIET_LABEL[t] || t}
            </span>
          ))}
        </div>

        {r.blurb && <p className="-mt-1 px-1 text-sub text-label2">{r.blurb}</p>}

        <MacroStrip r={r} />

        <div className={cx('grid gap-2', r.library && 'grid-cols-2')}>
          {r.library && (
            <Button full icon={saved ? BookmarkCheck : Bookmark} className={saved ? 'text-vital' : ''} onClick={() => toggleSaved(updateMasterState, state, r)}>
              {saved ? 'Saved' : 'Save'}
            </Button>
          )}
          <Button full className={fav ? '!border-ember/40 !bg-ember/15' : ''} aria-pressed={fav} onClick={() => toggleFavRecipe(updateMasterState, state, r)}>
            <Star size={18} className={fav ? 'text-ember' : ''} fill={fav ? '#FF9F0A' : 'none'} aria-hidden />
            {fav ? 'Favorite meal' : 'Add to favorites'}
          </Button>
        </div>

        {!out && (
          <div>
            <ServingsStepper value={servings} onChange={setServings} base={r.servings || 1} />
            <BatchChips value={servings} onChange={setServings} />
            {pantryServings >= 1 && pantryServings !== servings && (
              <button type="button" onClick={() => setServings(pantryServings)} className="mt-2 flex min-h-[48px] w-full items-center gap-3 rounded-2xl border border-[#64D2FF]/30 bg-[#64D2FF]/10 px-3.5 text-left active:opacity-80">
                <span className="min-w-0 flex-1">
                  <span className="block text-sub font-semibold">Cook what I have: {pantryServings} {pantryServings === 1 ? 'serving' : 'servings'}</span>
                  <span className="block truncate text-cap text-label2">Your {limiting.pantryName} covers {pantryServings === 1 ? '1 serving' : `${pantryServings} servings`}</span>
                </span>
                <span className="shrink-0 text-foot font-semibold text-[#64D2FF]">Use</span>
              </button>
            )}
          </div>
        )}

        <section>
          <h3 className="mb-2 flex items-baseline justify-between px-1">
            <span className="text-headline">{out ? 'What to order' : 'Ingredients'}</span>
            {!out && (
              <span className="font-round text-cap tabular-nums text-label2">
                {checked.size} of {items.length} ready
              </span>
            )}
          </h3>
          {out ? (
            <ul className="space-y-1">
              {items.map((ing, i) => (
                <li key={i} className="rounded-2xl bg-pill px-3.5 py-2.5 text-sub">
                  {ing.qty ? `${ing.qty} ${ing.unit ? ing.unit + ' ' : ''}` : ''}
                  {ing.name}
                </li>
              ))}
            </ul>
          ) : (
            <IngredientRows items={items} checked={checked} onToggle={toggle} onSwap={setSwap} />
          )}
          {!out && <div className="mt-2"><CostRow r={r} factor={factor} /></div>}
        </section>

        {!out && r.equipment?.length > 0 && (
          <section>
            <h3 className="mb-2 px-1 text-headline">Equipment</h3>
            <div className="flex flex-wrap gap-1.5">
              {r.equipment.map((e) => (
                <span key={e} className="rounded-full border border-white/10 px-3 py-1.5 text-foot text-label2">
                  {e}
                </span>
              ))}
            </div>
          </section>
        )}

        <section>
          <h3 className="mb-2 px-1 text-headline">{out ? 'How to order' : 'Steps'}</h3>
          <ol className="space-y-2">
            {(out ? r.order.map((text) => ({ text })) : r.steps).map((s, i) => (
              <li key={i} className="flex gap-3 rounded-2xl bg-pill p-3">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white/10 font-round text-foot font-bold tabular-nums">{i + 1}</span>
                <div className="min-w-0 flex-1 pt-0.5">
                  <p className="text-sub">{s.text}</p>
                  <SwapNote r={r} text={s.text} />
                  <StepChips s={s} />
                  {s.done && (
                    <p className="mt-1.5 flex gap-1.5 text-foot text-vital">
                      <CircleCheck size={14} className="mt-0.5 shrink-0" aria-hidden />
                      <span>{s.done}</span>
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ol>
          {!out && factor !== 1 && <p className="mt-2 px-1 text-cap text-label3">Amounts written in the steps are for {r.servings}. Use the ingredient list above for {servings}.</p>}
        </section>

        {r.store ? (
          <StorageCard r={r} />
        ) : r.keeps && (
          <p className="flex gap-2 rounded-2xl bg-pill p-3 text-foot text-label2">
            <Refrigerator size={16} className="mt-0.5 shrink-0" aria-hidden />
            <span>{r.keeps}</span>
          </p>
        )}

        {r.builtIn && !r.library && (
          (state.hiddenMeals || []).includes(r.id) ? (
            <Button full icon={RotateCcw} onClick={() => { updateMasterState((d) => restoreMeal(d, r.id)); toast(`${r.name} is back in your recipes`); }}>
              Add back to my recipes
            </Button>
          ) : (
            <Button full icon={Trash2} className="text-[#FF7A70]" onClick={() => { updateMasterState((d) => hideMeal(d, r.id)); toast(`Removed ${r.name}`, { action: { label: 'Undo', onClick: () => updateMasterState((d) => restoreMeal(d, r.id)) } }); onClose(); }}>
              Remove from my recipes
            </Button>
          )
        )}

        {!r.builtIn && (state.recipes || []).some((x) => x.id === r.id) && (
          <p className="flex items-center gap-1.5 px-1 text-foot text-vital">
            <BookmarkCheck size={15} aria-hidden /> Saved in your recipes
          </p>
        )}

        {!r.builtIn && (
          <div className="flex items-center gap-2">
            {r.source?.url ? (
              <a href={r.source.url} target="_blank" rel="noreferrer" className="flex min-h-[44px] min-w-0 flex-1 items-center gap-2 rounded-full bg-pill px-4 text-foot text-[#64B5FF]">
                <ExternalLink size={16} className="shrink-0" aria-hidden />
                <span className="truncate">Original{r.source.author ? ` by ${r.source.author}` : ''}</span>
              </a>
            ) : (
              <p className="flex-1 px-1 text-foot text-label2">
                {r.source?.kind === 'pantry' ? 'Written by Claude from your pantry' : `Imported from ${r.source?.kind === 'photos' ? 'screenshots' : 'pasted text'}`}
                {r.source?.author ? `, by ${r.source.author}` : ''}
              </p>
            )}
            <IconBtn icon={Trash2} label="Delete recipe" tone="text-flare" onClick={remove} />
          </div>
        )}
        <SwapSheet recipe={r} ing={swap == null ? null : r.ingredients[swap]} factor={factor} onClose={() => setSwap(null)} />
        {r.source?.kind === 'video' && <p className="-mt-2 px-1 text-cap text-label3">Written from the video by Google Gemini. Amounts the creator didn&rsquo;t say are estimates, so check them.</p>}
      </div>
    </Sheet>
  );
}

// A step still names the original ingredient, so say what you're using.
function SwapNote({ r, text, large = false }) {
  const hits = swapsInStep(r, text);
  if (!hits.length) return null;
  return <p className={cx('mt-1.5 font-semibold text-vital', large ? 'text-body' : 'text-foot')}>{hits.map((i) => `Use ${i.item} instead of ${plainName(i.swapFrom.item).toLowerCase()}`).join('. ')}.</p>;
}

// ---------- cook mode ----------

function TimerPill({ t, now, onAdd, onStop }) {
  const left = (t.endsAt - now) / 1000;
  const done = left <= 0;
  return (
    <div className={cx('flex items-center gap-2 rounded-full py-1 pl-4 pr-1', done ? 'bg-vital/15' : 'bg-pill')}>
      <Timer size={16} className={done ? 'text-vital' : 'text-ember'} aria-hidden />
      <span className="min-w-0 flex-1 truncate text-foot text-label2">{t.label}</span>
      <span className={cx('font-round text-[20px] font-bold tabular-nums', done && 'text-vital')}>{done ? 'Done' : fmtClock(Math.ceil(left))}</span>
      <button type="button" onClick={onAdd} aria-label={`Add 1 minute to ${t.label}`} className="h-11 rounded-full px-3 font-round text-foot font-semibold tabular-nums active:scale-[0.94]">
        +1 min
      </button>
      <IconBtn icon={X} label={done ? `Dismiss ${t.label}` : `Stop ${t.label}`} onClick={onStop} />
    </div>
  );
}

function CookMode({ recipe: r, servings, checked: startChecked, setChecked: syncChecked, startStep = 0, onClose }) {
  const { timers, startTimer, stopTimer, addTimer } = useUI();
  const [checked, setCheckedLocal] = useState(startChecked);
  const setChecked = (fn) => {
    setCheckedLocal(fn);
    syncChecked(fn);
  };
  const [i, setI] = useState(startStep);
  useEffect(() => saveLive('cook', { id: r.id, servings, step: i, checked: [...checked] }), [r.id, servings, i, checked]);
  const [dir, setDir] = useState(1);
  const [peek, setPeek] = useState(false);
  const now = useNow(timers.length > 0, 250);
  const n = r.steps.length;
  const s = r.steps[i];
  const factor = servings / (r.servings || 1);
  const items = r.ingredients.map((ing) => scaleIngredient(ing, factor));
  const label = s.label || 'Timer';
  const running = timers.find((t) => t.label === label);

  const go = (d) => {
    setDir(d);
    setI((x) => Math.min(n - 1, Math.max(0, x + d)));
  };

  useEffect(() => keepAwake(), []);
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);
  useEffect(() => {
    const onKey = (e) => {
      if (peek) return;
      if (e.key === 'ArrowRight') go(1);
      if (e.key === 'ArrowLeft') go(-1);
      if (e.key === 'Escape') onClose(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [peek]); // eslint-disable-line react-hooks/exhaustive-deps

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label={`Cooking ${r.name}`} className="fixed inset-0 z-[45] animate-[fade-in_.2s_ease-out] bg-obsidian">
      <div className="mx-auto flex h-full max-w-[430px] flex-col px-4" style={{ paddingTop: 'calc(env(safe-area-inset-top) + 8px)', paddingBottom: 'calc(env(safe-area-inset-bottom) + 12px)' }}>
        <header className="flex items-center gap-2">
          <IconBtn icon={X} label="Leave cook mode" onClick={() => onClose(false)} />
          <p className="min-w-0 flex-1 truncate text-center text-foot font-semibold text-label2">{r.name}</p>
          <IconBtn icon={ListChecks} label="Show ingredients" onClick={() => setPeek(true)} />
        </header>

        <div className="mt-3 flex gap-1" role="progressbar" aria-label="Recipe progress" aria-valuenow={i + 1} aria-valuemin={1} aria-valuemax={n}>
          {r.steps.map((_, k) => (
            <span key={k} className={cx('h-1.5 flex-1 rounded-full transition-colors duration-300', k < i ? 'bg-vital' : k === i ? 'bg-white' : 'bg-white/15')} />
          ))}
        </div>

        <div className="no-scrollbar mt-4 flex-1 overflow-y-auto overscroll-contain pb-3">
          <div key={i} className={dir > 0 ? 'animate-[step-next_.28s_cubic-bezier(.2,.9,.25,1)]' : 'animate-[step-back_.28s_cubic-bezier(.2,.9,.25,1)]'}>
            <p className="flex items-baseline gap-2 font-round tabular-nums">
              <span className="text-[56px] font-bold leading-[56px] text-ember">{i + 1}</span>
              <span className="text-sub text-label2">of {n}</span>
            </p>
            <p className="mt-3 text-[26px] font-semibold leading-[33px]">{s.text}</p>
            <SwapNote r={r} text={s.text} large />
            <StepChips s={s} large />
            {s.done && (
              <div className="mt-4 flex gap-3 rounded-[20px] bg-vital/10 p-4">
                <CircleCheck size={20} className="mt-0.5 shrink-0 text-vital" aria-hidden />
                <div>
                  <p className="text-foot font-semibold text-vital">Done when</p>
                  <p className="mt-0.5 text-body">{s.done}</p>
                </div>
              </div>
            )}
            {s.learn && (
              <div className="mt-3 flex gap-3 rounded-[20px] bg-pill p-4">
                <Lightbulb size={20} className="mt-0.5 shrink-0 text-ember" aria-hidden />
                <div>
                  <p className="text-foot font-semibold text-ember">{s.learn[0]}</p>
                  <p className="mt-0.5 text-sub text-label2">{s.learn[1]}</p>
                </div>
              </div>
            )}
            {s.tip && <p className="mt-3 px-1 text-sub text-label2">{s.tip}</p>}
            {factor !== 1 && AMOUNT_RE.test(s.text) && <p className="mt-3 px-1 text-cap text-label3">Amounts in this step are for {r.servings}. Your {servings}-serving amounts are under the ingredients button.</p>}
          </div>
        </div>

        {timers.length > 0 && (
          <div className="mb-2 space-y-1.5">
            {timers.map((t) => (
              <TimerPill key={t.id} t={t} now={now} onAdd={() => addTimer(t.id, 60)} onStop={() => stopTimer(t.id)} />
            ))}
          </div>
        )}
        {s.min > 0 && !running && (
          <Button variant="ember" size="lg" full icon={Timer} className="mb-2" onClick={() => startTimer(Math.round(s.min * 60), label)}>
            Start {timerText(s.min)} timer
          </Button>
        )}
        <div className="grid grid-cols-[auto_1fr] gap-2">
          <Button size="lg" icon={ChevronLeft} onClick={() => go(-1)} disabled={i === 0} aria-label="Previous step" className="w-[60px] px-0" />
          {i < n - 1 ? (
            <Button variant="primary" size="lg" onClick={() => go(1)}>
              Next step
              <ChevronRight size={18} aria-hidden />
            </Button>
          ) : (
            <Button variant="vital" size="lg" icon={Check} onClick={() => onClose(true)}>
              Finish
            </Button>
          )}
        </div>
      </div>

      <Sheet open={peek} onClose={() => setPeek(false)} title={`Ingredients for ${servings}`}>
        <IngredientRows
          items={items}
          checked={checked}
          onToggle={(k) =>
            setChecked((x) => {
              const m = new Set(x);
              if (m.has(k)) m.delete(k);
              else m.add(k);
              return m;
            })
          }
        />
      </Sheet>
    </div>,
    document.body,
  );
}

// ---------- import ----------

export const toRecipe = (x, source) => ({
  id: uid(),
  builtIn: false,
  name: x.name || 'Imported recipe',
  prep: x.prep === 'quick' ? 'quick' : 'batch',
  minutes: Math.max(1, Math.round(x.minutes || 0)),
  servings: Math.max(1, Math.round(x.servings || 1)),
  kcal: Math.round(x.kcal || 0),
  p: Math.round(x.p || 0),
  c: Math.round(x.c || 0),
  f: Math.round(x.f || 0),
  tags: x.tags || [],
  equipment: x.equipment || [],
  ingredients: (x.ingredients || []).map((i) => ({ qty: i.qty > 0 ? i.qty : null, unit: i.unit || '', item: i.item, note: i.note || '', aisle: i.aisle || guessAisle(i.item) })),
  steps: (x.steps || []).map((s) => ({
    text: s.text,
    min: s.minutes > 0 ? s.minutes : 0,
    label: s.timerLabel || 'Timer',
    heat: s.heat || '',
    temp: s.temp || '',
    done: s.done || '',
    tip: s.tip || '',
    learn: s.learnTerm && s.learnMeaning ? [s.learnTerm, s.learnMeaning] : null,
  })),
  order: [],
  keeps: x.keeps || '',
  source: { ...source, author: x.author || '' },
  importedAt: new Date().toISOString(),
});

// Shown when a social post couldn't be read. Plain words, the two ways that
// always work, and (for Instagram) how to make links work every time.
function SocialHelp({ err, hasGemini, onMode, onSetup, onGemini }) {
  const name = SITE_NAME[err.site] || 'That site';
  const read = !!err.post?.caption;
  const we = err.post?.watchError;
  const needUpdate = we === 'update' || err.post?.needsUpdate;
  const needScript = we === 'noscript' || err.post?.needsScript;
  let title = read ? 'The recipe isn’t in the caption' : `${name} didn’t let APEX open this post`;
  // When Gemini was ready, the title says which step stopped it.
  if (hasGemini && we === 'novideo') title = `${name} hid the video from APEX`;
  else if (hasGemini && we === 'notrecipe') title = 'No recipe in that video';
  else if (hasGemini && we && !needUpdate && !needScript && we !== 'nokey') title = 'APEX couldn’t watch this video';
  let body = read ? 'APEX read the caption, but it doesn’t list the ingredients and steps.' : `${name} blocks apps from reading posts.`;
  if (!hasGemini) body += ' APEX can watch the video and write the recipe down instead, with a free Google AI key.';
  else if (we === 'notrecipe') body = 'Gemini watched the video and says it doesn’t show a recipe.';
  else if (we === 'novideo') body = `Gemini is ready, but ${name} didn’t let Google’s servers open the video. Try again in a few minutes, or try the same recipe from another link.`;
  else if (we && WATCH_ERRORS[we] && !needUpdate && !needScript) body = WATCH_ERRORS[we];
  return (
    <div className="rounded-2xl bg-ember/10 p-3 text-foot">
      <p className="font-semibold text-ember">{title}</p>
      <p className="mt-0.5 text-label2">{body}</p>
      {!!err.post?.watchDetail && <p className="mt-1 text-cap text-label3">What happened: {err.post.watchDetail}</p>}
      {!hasGemini && (
        <Button variant="primary" size="sm" full className="mt-2" onClick={onGemini}>
          Let APEX watch videos (free, 2 minutes once)
        </Button>
      )}
      {(needUpdate || needScript || (hasGemini && we === 'noscript')) && (
        <button type="button" onClick={onSetup} className="mt-2 flex min-h-[44px] w-full items-center gap-2 text-left text-foot font-semibold text-[#64B5FF]">
          <span className="flex-1">{needUpdate ? 'Update your Google script so APEX can watch videos (2 minutes, once)' : 'Set up your free Google helper so APEX can open these links (5 minutes, once)'}</span>
          <ChevronRight size={16} className="shrink-0" aria-hidden />
        </button>
      )}
      <p className="mt-2 text-cap text-label3">Other ways in:</p>
      <div className="mt-1 grid grid-cols-2 gap-2">
        <Button size="sm" icon={Type} onClick={() => onMode('text')}>
          Paste caption
        </Button>
        <Button size="sm" icon={ImagePlus} onClick={() => onMode('photos')}>
          Screenshots
        </Button>
      </div>
    </div>
  );
}

function ImportSheet({ req, onClose, onSaved }) {
  const { state, updateMasterState } = useStore();
  const { go } = useUI();
  const [mode, setMode] = useState('choose');
  const [url, setUrl] = useState('');
  const [text, setText] = useState('');
  const [images, setImages] = useState([]);
  const [note, setNote] = useState('');
  const [phase, setPhase] = useState(null); // 'finding' | 'writing'
  const [startedAt, setStartedAt] = useState(0);
  const [err, setErr] = useState(null);
  const abort = useRef(null);
  const fileRef = useRef(null);
  const now = useNow(!!phase, 1000);
  const hasKey = !!state.settings.apiKey;

  useEffect(() => {
    if (!req) {
      abort.current?.abort();
      setPhase(null);
      return;
    }
    setMode(req.mode || 'choose');
    setUrl(req.url || '');
    setText(req.text || '');
    setImages([]);
    setNote(req.note || '');
    setErr(null);
    setPhase(null);
    if (req.auto && req.url && hasKey) run('link', { url: req.url });
  }, [req]); // eslint-disable-line react-hooks/exhaustive-deps

  const run = async (kind, input) => {
    const ctrl = new AbortController();
    abort.current = ctrl;
    setErr(null);
    setStartedAt(Date.now());
    const key = state.settings.apiKey;
    const site = kind === 'link' ? socialSite(input.url) : null;
    let post = null;
    let viaVideo = false;
    try {
      let material = input.text || '';
      let x = null;
      if (kind === 'link') {
        setPhase('finding');
        // Social posts: read the caption first (TikTok/YouTube directly, Instagram
        // through the Google helper script). Often the whole recipe is in it.
        if (site) post = await readPost(input.url, { googleUrl: state.calendar?.googleUrl || '', signal: ctrl.signal });
        if (post?.caption && post.caption.length >= 60) {
          setPhase('writing');
          const fromCaption = await rewriteRecipe({ apiKey: key, text: postMaterial(post, input.url), images: [], sourceUrl: input.url, signal: ctrl.signal });
          if (fromCaption.found && fromCaption.steps?.length && fromCaption.ingredients?.length) x = fromCaption;
          else setPhase('finding');
        }
        // Most reels only show or say the recipe: Gemini watches and listens
        // to the video (through the Google script) and writes it down.
        if (!x && site && state.settings.geminiKey) {
          setPhase('watching');
          const w = await watchPost(input.url, { googleUrl: state.calendar?.googleUrl || '', geminiKey: state.settings.geminiKey, signal: ctrl.signal });
          const notRecipe = /^\s*NOT A RECIPE/i.test(w.transcript || '');
          if (w.transcript && !notRecipe) {
            setPhase('writing');
            const p2 = { ...(post || {}), caption: post?.caption || w.caption, author: post?.author || w.author };
            const fromVideo = await rewriteRecipe({ apiKey: key, text: `${postMaterial(p2, input.url)}\n\nWhat the video shows and says (watched by Gemini):\n${w.transcript}`, images: [], sourceUrl: input.url, signal: ctrl.signal });
            if (fromVideo.found && fromVideo.steps?.length && fromVideo.ingredients?.length) {
              x = fromVideo;
              viaVideo = true;
            }
          }
          if (!x) post = { ...(post || {}), watchError: notRecipe ? 'notrecipe' : w.error || 'gemini', watchDetail: w.detail || '' };
          if (!x) setPhase('finding');
        }
        if (!x) {
          try {
            material = await findRecipeText({ apiKey: key, url: input.url, post: post && (post.caption || post.title) ? postMaterial(post, input.url) : '', signal: ctrl.signal });
          } catch (e) {
            // A blocked social post: explain it plainly and offer the other ways in.
            // When Gemini already tried the video, say why that failed instead.
            if (site && (post?.watchError ? !['aborted', 'nokey', 'auth'].includes(e.kind) : !['aborted', 'nokey', 'auth', 'rate', 'network', 'server'].includes(e.kind))) throw Object.assign(new Error(e.message), { kind: 'social', site, post });
            throw e;
          }
        }
      }
      if (!x) {
        setPhase('writing');
        x = await rewriteRecipe({ apiKey: key, text: material, images: input.images || [], sourceUrl: input.url || '', signal: ctrl.signal });
      }
      if (!x.found || !x.steps?.length || !x.ingredients?.length) {
        if (site) {
          setErr({ kind: 'social', site, post, message: x.problem || '' });
          setPhase(null);
          return;
        }
        setErr({ kind: 'notfound', message: x.problem || 'That didn’t include a full recipe with ingredients and steps.' });
        setPhase(null);
        return;
      }
      const recipe = toRecipe(x, { url: input.url || '', kind: viaVideo ? 'video' : kind });
      updateMasterState((d) => {
        d.recipes = [recipe, ...(d.recipes || [])];
      });
      setPhase(null);
      toast(`Saved ${recipe.name} to your recipes`);
      onSaved(recipe.id);
    } catch (e) {
      setPhase(null);
      if (e.kind === 'aborted') return;
      setErr({ kind: e.kind || 'error', site: e.site, post: e.post, message: e.message || 'Import failed. Try again.' });
    }
  };

  const addFiles = async (e) => {
    const files = Array.from(e.target.files || []).slice(0, 4 - images.length);
    e.target.value = '';
    try {
      const out = [];
      for (const f of files) out.push(await compressImage(f, 1200, 0.8, 1568));
      setImages((xs) => [...xs, ...out].slice(0, 4));
    } catch {
      setErr({ kind: 'error', message: 'One of those images couldn’t be opened. Try a PNG or JPEG screenshot.' });
    }
  };

  const pasteInto = async (setter) => {
    try {
      setter((await navigator.clipboard.readText()) || '');
    } catch {
      toast('iPhone didn’t allow the paste. Press and hold in the box, then tap Paste.');
    }
  };

  const busy = !!phase;
  const cost = <p className="text-center text-cap text-label3">Uses Claude Haiku on your API key, usually a few cents or less per import.</p>;
  const titles = { choose: 'Import a recipe', link: 'Import from a link', photos: 'Import from screenshots', text: 'Import from text' };

  return (
    <Sheet open={!!req} onClose={() => { abort.current?.abort(); onClose(); }} title={titles[mode]}>
      {!hasKey ? (
        <div className="space-y-3 text-center">
          <KeyRound size={28} className="mx-auto text-label2" aria-hidden />
          <p className="text-sub">Importing uses your own Anthropic API key, stored only on this phone.</p>
          <Button
            variant="primary"
            full
            onClick={() => {
              onClose();
              go('more', 'ai');
            }}
          >
            Add API key in Settings
          </Button>
        </div>
      ) : busy ? (
        <div className="space-y-4 py-2">
          <ol className="space-y-2">
            {[
              mode === 'link' && ['finding', 'Reading the link', 'Checking the caption for the recipe.'],
              mode === 'link' && socialSite(url) && state.settings.geminiKey && ['watching', 'Watching the video', 'Gemini watches and listens to the video. Usually 30 to 90 seconds.'],
              ['writing', 'Writing beginner steps', 'Exact heat, times and what done looks like.'],
            ]
              .filter(Boolean)
              .map(([k, title, sub]) => {
                const active = phase === k;
                const order = ['finding', 'watching', 'writing'];
                const doneStep = order.indexOf(k) < order.indexOf(phase);
                return (
                  <li key={k} className={cx('flex gap-3 rounded-2xl p-3', active ? 'bg-pill' : 'opacity-50')}>
                    <span className="grid h-7 w-7 shrink-0 place-items-center">
                      {doneStep ? <CircleCheck size={22} className="text-vital" aria-hidden /> : active ? <LoaderCircle size={22} className="animate-spin text-signal" aria-hidden /> : <span className="h-2.5 w-2.5 rounded-full bg-white/30" />}
                    </span>
                    <div>
                      <p className="text-sub font-semibold">{title}</p>
                      <p className="text-foot text-label2">{sub}</p>
                    </div>
                  </li>
                );
              })}
          </ol>
          <p className="text-center font-round text-[28px] font-bold tabular-nums" aria-live="off">
            {fmtClock((now - startedAt) / 1000)}
          </p>
          <p className="text-center text-foot text-label2">Keep APEX OS open until it finishes. Usually under a minute.</p>
          <Button full onClick={() => { abort.current?.abort(); setPhase(null); }}>
            Stop
          </Button>
        </div>
      ) : (
        <div className="space-y-4">
          {err?.kind === 'social' && <SocialHelp err={err} hasGemini={!!state.settings.geminiKey} onMode={(m) => { setMode(m); setErr(null); }} onSetup={() => { onClose(); go('more', 'calendar'); }} onGemini={() => { onClose(); go('more', 'ai'); }} />}
          {err && err.kind !== 'social' && (
            <div className={cx('rounded-2xl p-3 text-foot', err.kind === 'notfound' ? 'bg-ember/10' : 'bg-flare/10 text-flare')}>
              {err.kind === 'notfound' ? (
                <>
                  <p className="font-semibold text-ember">No full recipe found</p>
                  <p className="mt-0.5 text-label2">{err.message}</p>
                  <p className="mt-1.5 text-white">Send screenshots of the post or paste the caption, and Claude will write it up from those.</p>
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <Button size="sm" icon={ImagePlus} onClick={() => { setMode('photos'); setErr(null); }}>
                      Screenshots
                    </Button>
                    <Button size="sm" icon={Type} onClick={() => { setMode('text'); setErr(null); }}>
                      Caption text
                    </Button>
                  </div>
                </>
              ) : (
                err.message
              )}
            </div>
          )}

          {mode === 'choose' && (
            <div className="space-y-2">
              {[
                ['link', Link2, 'Paste a link', 'Recipe sites, Instagram, TikTok, YouTube'],
                ['photos', Images, 'Screenshots', 'Up to 4 screenshots of a post or recipe'],
                ['text', Type, 'Caption or text', 'Paste a caption or any written recipe'],
              ].map(([k, Icon, title, sub]) => (
                <button key={k} type="button" onClick={() => setMode(k)} className="flex min-h-[64px] w-full items-center gap-3 rounded-[20px] bg-pill px-4 text-left active:scale-[0.98]">
                  <Icon size={22} className="shrink-0 text-signal" aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sub font-semibold">{title}</span>
                    <span className="block text-cap text-label2">{sub}</span>
                  </span>
                  <ChevronRight size={18} className="text-label3" aria-hidden />
                </button>
              ))}
              <p className="px-1 pt-1 text-cap text-label3">Claude rewrites every import in the same beginner style as the starter recipes.</p>
            </div>
          )}

          {mode === 'link' && (
            <>
              {note && <p className="text-foot text-label2">{note}</p>}
              <Field label="Recipe link">
                <div className="flex gap-2">
                  <TextInput type="url" inputMode="url" autoCapitalize="off" autoCorrect="off" spellCheck={false} value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://" />
                  <IconBtn icon={ClipboardPaste} label="Paste" onClick={() => pasteInto((t) => setUrl(extractUrl(t) || t))} />
                </div>
              </Field>
              <Button variant="primary" size="lg" full disabled={!extractUrl(url)} onClick={() => run('link', { url: extractUrl(url) })}>
                Import recipe
              </Button>
              {cost}
            </>
          )}

          {mode === 'photos' && (
            <>
              <input ref={fileRef} type="file" accept="image/*" multiple className="hidden" onChange={addFiles} />
              {images.length > 0 && (
                <div className="grid grid-cols-4 gap-2">
                  {images.map((im, k) => (
                    <div key={k} className="relative aspect-[9/16] overflow-hidden rounded-xl bg-pill">
                      <img src={im.dataUrl} alt={`Screenshot ${k + 1}`} className="h-full w-full object-cover" />
                      <button type="button" aria-label={`Remove screenshot ${k + 1}`} onClick={() => setImages((xs) => xs.filter((_, j) => j !== k))} className="absolute right-0 top-0 grid h-11 w-11 place-items-center">
                        <span className="grid h-6 w-6 place-items-center rounded-full bg-black/70">
                          <X size={14} aria-hidden />
                        </span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
              {images.length < 4 && (
                <Button full icon={ImagePlus} onClick={() => fileRef.current?.click()}>
                  {images.length ? `Add more (${4 - images.length} left)` : 'Choose screenshots'}
                </Button>
              )}
              <p className="text-cap text-label2">Include the ingredient list and the steps. For a video, screenshot the caption or the part of the description with the recipe.</p>
              <Button variant="primary" size="lg" full disabled={!images.length} onClick={() => run('photos', { images, url: extractUrl(url) })}>
                Import recipe
              </Button>
              {cost}
            </>
          )}

          {mode === 'text' && (
            <>
              <Field label="Caption or recipe text">
                <TextArea value={text} onChange={(e) => setText(e.target.value)} placeholder="Paste the caption or the written recipe" className="min-h-[180px]" />
              </Field>
              <Button full icon={ClipboardPaste} onClick={() => pasteInto(setText)}>
                Paste from clipboard
              </Button>
              <Button variant="primary" size="lg" full disabled={text.trim().length < 20} onClick={() => run('text', { text: text.trim(), url: extractUrl(url) || extractUrl(text) })}>
                Import recipe
              </Button>
              {cost}
            </>
          )}

          {mode !== 'choose' && (
            <button type="button" onClick={() => { setMode('choose'); setErr(null); }} className="mx-auto flex min-h-[44px] items-center gap-1 px-3 text-foot font-semibold text-signal">
              <ChevronLeft size={16} aria-hidden />
              Other ways to import
            </button>
          )}
        </div>
      )}
    </Sheet>
  );
}

// ---------- grocery list ----------

function groceryLabel(g) {
  const amount = groceryAmount(g);
  const single = (g.amounts || []).length === 1 ? g.amounts[0] : null;
  const name = single && !single.unit ? pluralize(g.name, single.qty) : g.name;
  return { amount, name };
}

export function GroceryCard() {
  const { state, updateMasterState } = useStore();
  const [text, setText] = useState('');
  const items = state.grocery;
  const left = items.filter((i) => !i.checked).length;
  const add = () => {
    const name = text.trim();
    if (!name) return;
    updateMasterState((d) => {
      d.grocery.push({ id: uid(), name, key: groceryKey(name), amounts: [], aisle: guessAisle(name), checked: false, source: 'manual' });
    });
    setText('');
  };
  const bought = items.filter((i) => i.checked);
  const toMove = bought.filter((i) => !i.inPantry); // scanned items are in the pantry already
  const [scan, setScan] = useState(false);
  const [prices, setPrices] = useState(false);
  // Things to price: what's in your cart, or the whole list before you shop.
  const toPrice = (bought.length ? bought : items).map((i) => ({ name: i.name, ...((i.amounts || []).length === 1 ? i.amounts[0] : {}) }));
  const unpriced = toPrice.filter((i) => !findPrice(state, i.name)).length;
  const outOf = missingStaples(state);
  const addStaples = () => {
    updateMasterState((d) => {
      for (const st of outOf) restock(d, st.name, st.aisle);
    });
    toast(`Added ${outOf.length} always-in-stock ${outOf.length === 1 ? 'item' : 'items'}`);
  };
  const moveToPantry = () => {
    updateMasterState((d) => {
      d.pantry = d.pantry || [];
      for (const g of d.grocery.filter((i) => i.checked && !i.inPantry)) {
        const a = (g.amounts || []).length === 1 ? g.amounts[0] : null;
        d.pantry.unshift(makePantryItem({ name: g.name, item: g.name, qty: a ? Math.round(a.qty * 100) / 100 : null, unit: a ? a.unit : '', aisle: g.aisle || guessAisle(g.name) }));
      }
      d.grocery = d.grocery.filter((i) => !i.checked);
    });
    toast(`Moved ${toMove.length} ${toMove.length === 1 ? 'item' : 'items'} to your pantry, with use-by dates you can change`);
  };
  const groups = AISLES.map((a) => ({ ...a, items: items.filter((i) => (i.aisle || guessAisle(i.name)) === a.key).sort((x, y) => Number(x.checked) - Number(y.checked)) })).filter((g) => g.items.length);

  return (
    <Card>
      <CardHeader
        icon={ShoppingBasket}
        tone="text-vital"
        title="Grocery list"
        sub={items.length ? `${left} to buy, sorted by aisle` : 'Fills from recipes and ingredient swaps'}
        action={
          items.some((i) => i.checked) ? (
            <IconBtn
              icon={Eraser}
              label="Clear checked items"
              onClick={() =>
                updateMasterState((d) => {
                  d.grocery = d.grocery.filter((i) => !i.checked);
                })
              }
            />
          ) : null
        }
      />
      <div className="flex gap-2">
        <TextInput value={text} onChange={(e) => setText(e.target.value)} placeholder="Add an item" enterKeyHint="done" onKeyDown={(e) => e.key === 'Enter' && add()} />
        <IconBtn icon={Plus} label="Add item" tone="text-vital" onClick={add} />
      </div>
      {left > 0 && (
        <Button full variant="primary" icon={ScanBarcode} className="mt-2" onClick={() => setScan(true)}>
          Scan while I shop
        </Button>
      )}
      {outOf.length > 0 && (
        <Button full icon={Plus} className="mt-2" onClick={addStaples}>
          Add {outOf.length} staple{outOf.length === 1 ? '' : 's'} you&rsquo;re out of
        </Button>
      )}
      {toMove.length > 0 && (
        <Button full icon={PackagePlus} className="mt-2" onClick={moveToPantry}>
          Move {toMove.length} bought {toMove.length === 1 ? 'item' : 'items'} to pantry
        </Button>
      )}
      {items.length > 0 && (
        <button type="button" onClick={() => setPrices(true)} className="mt-1 flex min-h-[44px] w-full items-center justify-center gap-1.5 text-foot font-semibold text-signal">
          <CircleDollarSign size={16} aria-hidden />
          {unpriced ? `Add prices${bought.length ? ` for what you got` : ''}` : 'Update prices'}
        </button>
      )}
      <PricesSheet open={prices} items={toPrice} onClose={() => setPrices(false)} />
      {scan && <ShopScanner onClose={() => setScan(false)} />}
      {groups.map((g) => (
        <section key={g.key} className="mt-4">
          <h4 className="mb-1.5 flex items-baseline justify-between px-1">
            <span className="text-foot font-semibold text-label2">{g.label}</span>
            <span className="font-round text-cap tabular-nums text-label3">{g.items.filter((i) => !i.checked).length || 'All set'}</span>
          </h4>
          <ul className="space-y-1">
            {g.items.map((i) => {
              const { amount, name } = groceryLabel(i);
              const from = i.sources?.length ? i.sources.join(', ') : i.source && i.source !== 'manual' ? (i.source === 'swap' ? 'Cleaner swap' : i.source) : '';
              return (
                <SwipeRow key={i.id} title={name} innerClassName="flex items-center rounded-2xl bg-pill pr-1" onDelete={() => withUndo(updateMasterState, `Removed ${name}`, (d) => { d.grocery = d.grocery.filter((y) => y.id !== i.id); })} actions={[{ label: i.checked ? 'Need it' : 'Got it', icon: Check, color: '#30D158', onClick: () => updateMasterState((d) => { const x = d.grocery.find((y) => y.id === i.id); if (x) x.checked = !x.checked; }) }]}>
                  <CheckCircle
                    done={i.checked}
                    label={`${name} ${i.checked ? 'bought' : 'not bought'}`}
                    onClick={() =>
                      updateMasterState((d) => {
                        const x = d.grocery.find((y) => y.id === i.id);
                        x.checked = !x.checked;
                        markBought(d, x);
                      })
                    }
                  />
                  <span className={cx('min-w-0 flex-1 py-2 text-sub', i.checked && 'text-label3')}>
                    <span className={cx(i.checked && 'line-through')}>
                      {amount && <span className="mr-1.5 font-round font-semibold tabular-nums">{amount}</span>}
                      {name}
                    </span>
                    {from && <span className="block truncate text-cap text-label3">{from}</span>}
                  </span>
                  <IconBtn
                    icon={Trash2}
                    label={`Remove ${name}`}
                    filled={false}
                    size={16}
                    tone="text-label3"
                    onClick={() =>
                      withUndo(updateMasterState, `Removed ${name}`, (d) => {
                        d.grocery = d.grocery.filter((y) => y.id !== i.id);
                      })
                    }
                  />
                </SwipeRow>
              );
            })}
          </ul>
        </section>
      ))}
    </Card>
  );
}
