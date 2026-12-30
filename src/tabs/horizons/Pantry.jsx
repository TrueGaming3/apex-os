import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Package, ScanBarcode, Plus, X, Camera, Keyboard, Refrigerator, Snowflake, Archive, Hourglass, CookingPot, Sparkles, LoaderCircle, Utensils, Trash2, Check, ChevronRight, Salad, RotateCcw, KeyRound, Clock3, CircleCheck } from 'lucide-react';
import { useStore, getDay } from '../../state/store.jsx';
import { useUI } from '../../state/ui.jsx';
import { Card, CardHeader, Button, IconBtn, Segmented, Sheet, Field, TextInput, NumInput, Select, Empty, Toggle, Chip, toast, confirmAsk, cx } from '../../components/ui.jsx';
import { SwipeRow, withUndo } from '../../components/gestures.jsx';
import { addFoodItems, GradeBadge, QtyStepper } from '../../components/food.jsx';
import { myRecipes, useLibrary } from '../../lib/recipes.js';
import { LOCATIONS, DEFAULT_BASICS, basicsOf, convertFor, markIngredients, novaText, packNote, estimateUseBy, isStapleItem, pantryMatches, restock, locationFor, lookupBarcode, makePantryItem, recipeCoverage, usablePantry, useByStatus } from '../../lib/pantry.js';
import { UNITS, fmtAmount, groceryAmount, guessAisle } from '../../lib/kitchen.js';
import { beep, detectIn, detectInFile, getDetector, normalizeCode, openCamera } from '../../lib/barcode.js';
import { pantryFromPhotos, pantryIdeas, pantryRecipe } from '../../lib/claude.js';
import { compressImage } from '../../lib/image.js';
import { dayTotals, targets } from '../../state/derive.js';
import { addDays, todayKey, uid } from '../../lib/util.js';
import { toRecipe } from './Kitchen.jsx';
import { fmtHave, portionNote } from '../../lib/portions.js';
import { eatPrepped, mealNutrition } from '../../lib/eat.js';
import { markBought } from '../../lib/autopilot.js';
import { findPrice, savePrice } from '../../lib/prices.js';
import { plainName } from '../../lib/swaps.js';
import { drinkFromProduct, drinkLine } from '../../lib/alcohol.js';

const Spin = (props) => <LoaderCircle {...props} className="animate-spin" />;
const LOC_ICON = { fridge: Refrigerator, freezer: Snowflake, cupboard: Archive };
const TONE = { flare: 'bg-flare/15 text-[#FF7A70]', ember: 'bg-ember/15 text-ember', label: 'bg-pill text-label2' };

export const openRecipe = (id) => window.dispatchEvent(new CustomEvent('apex-open-recipe', { detail: { id } }));

// ---------- pantry card ----------

export function PantryCard() {
  const { state } = useStore();
  const pantry = state.pantry || [];
  const [edit, setEdit] = useState(null);
  const [scan, setScan] = useState(false);
  const [cook, setCook] = useState(false);
  const [photo, setPhoto] = useState(false);
  const [basics, setBasics] = useState(false);

  const soon = pantry.filter((p) => {
    const s = useByStatus(p.expires);
    return s && s.days <= 3;
  });
  const soonIds = new Set(soon.map((p) => p.id));
  const byDate = (a, b) => (a.expires || '9999').localeCompare(b.expires || '9999') || a.name.localeCompare(b.name);
  const groups = [
    soon.length && { key: 'soon', label: 'Use soon', icon: Hourglass, items: [...soon].sort(byDate) },
    ...LOCATIONS.map((l) => ({ key: l.value, label: l.label, icon: LOC_ICON[l.value], items: pantry.filter((p) => p.location === l.value && !soonIds.has(p.id)).sort(byDate) })),
  ].filter((g) => g && g.items.length);

  return (
    <Card>
      <CardHeader icon={Package} tone="text-[#64D2FF]" title="Pantry" sub={pantry.length ? `${pantry.length} ${pantry.length === 1 ? 'item' : 'items'}${soon.length ? `, ${soon.length} to use soon` : ''}` : 'What you have at home'} />
      <Button variant="primary" full icon={ScanBarcode} onClick={() => setScan(true)}>
        Scan barcodes
      </Button>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <Button icon={Plus} onClick={() => setEdit({ new: true })}>
          Add by name
        </Button>
        <Button icon={Camera} onClick={() => setPhoto(true)}>
          From a photo
        </Button>
      </div>
      {pantry.length > 0 && (
        <Button variant="vital" full icon={CookingPot} className="mt-2" onClick={() => setCook(true)}>
          Cook with what I have
        </Button>
      )}
      <button type="button" onClick={() => setBasics(true)} className="mt-2 flex min-h-[48px] w-full items-center gap-3 rounded-2xl bg-pill px-3 text-left active:opacity-80">
        <Salad size={18} className="shrink-0 text-[#30D158]" aria-hidden />
        <span className="min-w-0 flex-1">
          <span className="block text-sub font-semibold">Basics I always have</span>
          <span className="block truncate text-cap text-label2">{basicsOf(state).slice(0, 5).join(', ') || 'None yet'}{basicsOf(state).length > 5 ? ` and ${basicsOf(state).length - 5} more` : ''}</span>
        </span>
        <ChevronRight size={16} className="shrink-0 text-label3" aria-hidden />
      </button>

      {groups.map((g) => (
        <section key={g.key} className="mt-4">
          <h4 className={cx('mb-1.5 flex items-center gap-1.5 px-1 text-foot font-semibold', g.key === 'soon' ? 'text-ember' : 'text-label2')}>
            <g.icon size={14} aria-hidden />
            {g.label}
            <span className="ml-auto font-round text-cap tabular-nums text-label3">{g.items.length}</span>
          </h4>
          <ul className="space-y-1">
            {g.items.map((p) => (
              <PantryRow key={p.id} p={p} onOpen={() => setEdit(p)} />
            ))}
          </ul>
        </section>
      ))}
      {!pantry.length && (
        <div className="mt-3">
          <Empty icon={Package} title="Your pantry is empty" text="Scan barcodes as you unpack groceries, or add things by name. Then tap Cook with what I have." />
        </div>
      )}

      <PantryItemSheet item={edit} onClose={() => setEdit(null)} />
      {scan && <ScannerOverlay onClose={() => setScan(false)} />}
      <CookFromPantrySheet open={cook} onClose={() => setCook(false)} />
      <PhotoAddSheet open={photo} onClose={() => setPhoto(false)} />
      <BasicsSheet open={basics} onClose={() => setBasics(false)} />
    </Card>
  );
}

// Basics: things every kitchen has (salt, butter, oil). Recipes never list
// them as missing and shopping skips them. Anything not here only counts as
// had when it's in the pantry.
function BasicsSheet({ open, onClose }) {
  const { state, updateMasterState } = useStore();
  const [text, setText] = useState('');
  const list = basicsOf(state);
  const save = (next) =>
    updateMasterState((d) => {
      d.basics = next;
    });
  const add = () => {
    const names = text
      .split(',')
      .map((x) => x.trim().toLowerCase())
      .filter((x) => x && !list.includes(x));
    if (!names.length) return;
    save([...list, ...names]);
    setText('');
  };
  const remove = (name) => {
    const before = list;
    save(list.filter((x) => x !== name));
    toast(`${name} will show as needed unless it's in your pantry`, { action: { label: 'Undo', onClick: () => save(before) } });
  };
  const missing = DEFAULT_BASICS.filter((x) => !list.includes(x));
  return (
    <Sheet open={open} onClose={onClose} title="Basics I always have">
      <p className="px-1 text-foot text-label2">Recipes treat these as already in your kitchen, so they never show as missing and never go on your grocery list. Special seasonings like smoked paprika or garam masala show as needed unless they're in your pantry.</p>
      <div className="mt-3 flex gap-2">
        <TextInput value={text} onChange={(e) => setText(e.target.value)} placeholder="Add a basic, e.g. soy sauce" onKeyDown={(e) => e.key === 'Enter' && add()} />
        <Button variant="primary" icon={Plus} onClick={add} disabled={!text.trim()} aria-label="Add basic">
          Add
        </Button>
      </div>
      <ul className="mt-3 flex flex-wrap gap-2">
        {list.map((name) => (
          <li key={name}>
            <button type="button" onClick={() => remove(name)} aria-label={`Remove ${name}`} className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-white/10 bg-pill pl-3.5 pr-2.5 text-foot font-semibold active:scale-[0.97]">
              {name}
              <X size={14} className="text-label3" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
      {!list.length && <p className="mt-2 px-1 text-foot text-label3">No basics. Every ingredient checks your pantry.</p>}
      {missing.length > 0 && (
        <Button full icon={RotateCcw} className="mt-4" onClick={() => save([...list, ...missing])}>
          Add back the starter basics ({missing.length})
        </Button>
      )}
    </Sheet>
  );
}

function PantryRow({ p, onOpen }) {
  const { updateMasterState } = useStore();
  const s = useByStatus(p.expires);
  const amount = fmtHave(p.qty, p.unit);
  const pieces = portionNote(p.qty, p.unit, p.item || p.name);
  const usedUp = () =>
    withUndo(updateMasterState, `Used up ${p.name}`, (d) => {
      d.pantry = d.pantry.filter((x) => x.id !== p.id);
      restock(d, p.item || p.name, p.aisle);
    });
  return (
    <SwipeRow
      title={p.name}
      onEdit={onOpen}
      onDelete={() => withUndo(updateMasterState, `Removed ${p.name}`, (d) => {
        d.pantry = d.pantry.filter((x) => x.id !== p.id);
      })}
      deleteLabel="Remove"
      actions={[{ label: 'Used up', icon: CircleCheck, color: '#636366', onClick: usedUp }]}
    >
      <button type="button" onClick={onOpen} className="flex min-h-[52px] w-full items-center gap-3 rounded-2xl bg-pill px-3.5 py-2 text-left active:opacity-80">
        {p.image ? <img src={p.image} alt="" className="h-9 w-9 shrink-0 rounded-lg bg-white object-contain" loading="lazy" /> : null}
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sub">
            {amount && <span className="mr-1.5 font-round font-semibold tabular-nums">{amount}</span>}
            {p.name}
          </span>
          {(pieces || p.brand || (p.unit === 'package' && packNote(p)) || (p.item && p.item.toLowerCase() !== p.name.toLowerCase())) && <span className="block truncate text-cap text-label3">{[pieces, p.unit === 'package' ? packNote(p) : '', p.brand, p.item && p.item.toLowerCase() !== p.name.toLowerCase() ? p.item : ''].filter(Boolean).join(', ')}</span>}
        </span>
        {s && s.days <= 7 && <span className={cx('shrink-0 rounded-full px-2 py-0.5 text-cap font-semibold', TONE[s.tone])}>{s.days < 0 ? 'Expired' : s.days === 0 ? 'Today' : `${s.days}d`}</span>}
        <ChevronRight size={16} className="shrink-0 text-label3" aria-hidden />
      </button>
    </SwipeRow>
  );
}

// ---------- add / edit form ----------

const blankForm = { name: '', item: '', qty: 1, unit: 'package', size: '', pack: null, location: 'fridge', expires: null, aisle: '' };

function UseByPicker({ value, onChange }) {
  const chips = [
    ['None', null],
    ['3 days', addDays(todayKey(), 3)],
    ['1 week', addDays(todayKey(), 7)],
    ['1 month', addDays(todayKey(), 30)],
  ];
  const s = useByStatus(value);
  return (
    <Field label="Use by" hint={s ? s.text : 'No date: it keeps a long time'}>
      <input type="date" value={value || ''} onChange={(e) => onChange(e.target.value || null)} className="w-full min-h-[48px] rounded-2xl border border-white/10 bg-pill px-4 text-[16px] text-white outline-none [color-scheme:dark] focus:border-signal/70" />
      <span className="mt-2 flex flex-wrap gap-1.5">
        {chips.map(([label, v]) => (
          <button key={label} type="button" onClick={() => onChange(v)} className={cx('min-h-[44px] rounded-full border px-3.5 text-foot font-semibold', value === v ? 'border-signal/60 bg-signal/25 text-white' : 'border-white/10 bg-pill text-label2')}>
            {label}
          </button>
        ))}
      </span>
    </Field>
  );
}

const QUICK_UNITS = ['package', 'cup', 'count', 'oz', 'lb', 'can'];

function ItemFields({ f, setF, onManual }) {
  const typed = useRef(false);
  // Switching units converts the amount when the label makes that possible.
  const setUnit = (unit) => {
    const v = convertFor(f, f.qty, f.unit, unit);
    // An amount you typed is kept as typed when it can't be converted (12, then "count").
    if (v == null && typed.current && f.qty != null) return setF({ ...f, unit });
    if (typed.current && ['package', ''].includes(f.unit) && ['package', ''].includes(unit)) return setF({ ...f, unit });
    setF({ ...f, unit, qty: v == null ? (['package', 'can', ''].includes(unit) ? 1 : null) : unit === '' ? Math.max(0.5, Math.round(v * 2) / 2) : Math.round(v * 100) / 100 });
  };
  const setLocation = (loc) => {
    onManual?.();
    const aisle = f.aisle || guessAisle(f.item || f.name);
    setF({ ...f, location: loc, expires: estimateUseBy(aisle, loc, f.item || f.name) });
  };
  return (
    <div className="space-y-3">
      <Field label="Name">
        <TextInput value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="e.g. Chicken thighs" />
      </Field>
      <Field label="Plain name for recipes (optional)" hint="Like “penne” or “greek yogurt”, so recipes can find it">
        <TextInput value={f.item} onChange={(e) => setF({ ...f, item: e.target.value })} placeholder={f.name ? f.name.toLowerCase() : 'e.g. chicken thigh'} />
      </Field>
      <div className="grid grid-cols-[1fr_120px] gap-2">
        <Field label="Amount" hint={f.unit === 'package' && packNote(f) ? `Label size: ${packNote(f)}` : portionNote(f.qty, f.unit, f.item || f.name) ? `That's ${portionNote(f.qty, f.unit, f.item || f.name)}` : undefined}>
          <NumInput value={f.qty} onChange={(v) => { typed.current = v != null; setF({ ...f, qty: v }); }} placeholder="e.g. 2" />
        </Field>
        <Field label="Unit">
          <Select value={f.unit} onChange={setUnit} options={UNITS.map((u) => ({ value: u, label: u || 'count' }))} />
        </Field>
      </div>
      <div className="no-scrollbar -mx-5 flex gap-1.5 overflow-x-auto px-5" role="group" aria-label="Switch unit">
        {QUICK_UNITS.map((u) => (
          <Chip key={u} active={(f.unit || 'count') === u} onClick={() => setUnit(u === 'count' ? '' : u)} className="shrink-0">
            {u}
          </Chip>
        ))}
      </div>
      <Segmented label="Where it's kept" value={f.location} onChange={setLocation} options={LOCATIONS} />
      <UseByPicker
        value={f.expires}
        onChange={(v) => {
          onManual?.();
          setF({ ...f, expires: v });
        }}
      />
    </div>
  );
}

function PantryItemSheet({ item, onClose }) {
  const { state, updateMasterState } = useStore();
  const [f, setF] = useState(blankForm);
  useEffect(() => {
    if (!item) return;
    if (item.new) setF({ ...blankForm });
    else setF({ name: item.name, item: item.item === item.name ? '' : item.item, qty: item.qty, unit: item.unit || '', location: item.location, expires: item.expires, aisle: item.aisle, size: item.size || '', pack: item.pack || null });
  }, [item]);
  const [autoDate, setAutoDate] = useState(true);
  useEffect(() => setAutoDate(true), [item]);
  // While adding, guess where it's kept and its use-by date from the name.
  useEffect(() => {
    if (!item?.new || !autoDate || !f.name.trim()) return;
    const aisle = guessAisle(f.item || f.name);
    const location = locationFor(aisle, f.item || f.name);
    const expires = estimateUseBy(aisle, location, f.item || f.name);
    if (location !== f.location || expires !== f.expires || aisle !== f.aisle) setF((x) => ({ ...x, aisle, location, expires }));
  }, [f.name, f.item]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!item) return <Sheet open={false} onClose={onClose} title="" />;
  const valid = f.name.trim().length > 0;
  const save = () => {
    if (!valid) return;
    updateMasterState((d) => {
      d.pantry = d.pantry || [];
      if (item.new) d.pantry.unshift(makePantryItem({ ...f, item: f.item || f.name, aisle: f.aisle || guessAisle(f.item || f.name) }));
      else Object.assign(d.pantry.find((x) => x.id === item.id), { name: f.name.trim(), item: (f.item || f.name).trim(), qty: f.qty, unit: f.unit, location: f.location, expires: f.expires });
    });
    toast(item.new ? `Added ${f.name.trim()} to your pantry` : 'Saved');
    onClose();
  };
  const remove = async (usedUp) => {
    if (!usedUp) {
      const ok = await confirmAsk({ title: `Remove ${item.name}?`, message: 'It comes off your pantry list.', confirm: 'Remove', danger: true });
      if (!ok) return;
    }
    let restocked = false;
    updateMasterState((d) => {
      d.pantry = d.pantry.filter((x) => x.id !== item.id);
      if (usedUp) restocked = restock(d, item.item || item.name, item.aisle);
    });
    toast(usedUp ? `Marked ${item.name} as used up${restocked ? '. It’s always in stock, so it’s on your grocery list' : ''}` : `Removed ${item.name}`);
    onClose();
  };
  const eatServing = () => {
    updateMasterState((d) => eatPrepped(d, item.id));
    toast(`Logged a serving of ${item.item || item.name}`);
    onClose();
  };
  const staple = !item.new && isStapleItem(state.staples, item.item || item.name);
  const toggleStaple = (on) =>
    updateMasterState((d) => {
      d.staples = d.staples || [];
      const name = item.item || item.name;
      if (on) d.staples.push({ id: uid(), name, aisle: item.aisle || guessAisle(name) });
      else d.staples = d.staples.filter((st) => !pantryMatches({ item: st.name }, name));
    });
  return (
    <Sheet
      open
      onClose={onClose}
      title={item.new ? 'Add to pantry' : item.name}
      footer={
        item.new ? (
          <Button variant="primary" full disabled={!valid} onClick={save}>
            Add to pantry
          </Button>
        ) : (
          <div className="flex gap-2">
            <IconBtn icon={Trash2} label="Remove item" tone="text-flare" onClick={() => remove(false)} />
            <Button className="flex-1" icon={Check} onClick={() => remove(true)}>
              Used it up
            </Button>
            <Button variant="primary" className="flex-1" disabled={!valid} onClick={save}>
              Save
            </Button>
          </div>
        )
      }
    >
      {!item.new && item.leftover && item.nutrition ? (
        <Button variant="vital" full icon={Utensils} className="mb-4" onClick={eatServing}>
          Eat a serving ({item.nutrition.kcal} kcal, {item.nutrition.p} g protein)
        </Button>
      ) : (
        !item.new && (item.nutrition || item.grade || item.ingredients) && <ProductFacts p={item} />
      )}
      <ItemFields f={f} setF={setF} onManual={() => setAutoDate(false)} />
      {!item.new && !item.leftover && (
        <div className="mt-3 flex items-center justify-between rounded-2xl bg-pill pl-4">
          <span className="py-2">
            <span className="block text-body">Always keep in stock</span>
            <span className="block text-cap text-label2">Goes on your grocery list when you use it up</span>
          </span>
          <Toggle checked={staple} onChange={toggleStaple} label="Always keep in stock" />
        </div>
      )}
    </Sheet>
  );
}

// Every point taken off, so the score can be checked.
function GradeSteps({ grade }) {
  const total = grade.steps.reduce((a, s) => a + s.points, 0);
  return (
    <div className="mt-2 text-foot">
      <dl className="space-y-1">
        <div className="flex justify-between text-label2">
          <dt>Start</dt>
          <dd className="font-round tabular-nums">100</dd>
        </div>
        {grade.steps.map((s, i) => (
          <div key={i} className="flex justify-between gap-3">
            <dt className="min-w-0">{s.reason[0].toUpperCase() + s.reason.slice(1)}</dt>
            <dd className="shrink-0 font-round font-semibold tabular-nums text-[#FF7A70]">minus {s.points}</dd>
          </div>
        ))}
        <div className="flex justify-between border-t border-white/10 pt-1 font-semibold">
          <dt>Score</dt>
          <dd className="font-round tabular-nums">{grade.score}</dd>
        </div>
      </dl>
      {!grade.steps.length && <p className="mt-1 text-vital">Nothing was taken off.</p>}
      {total > 100 && <p className="mt-1 text-cap text-label3">Scores stop at 0.</p>}
      {!grade.nova && !grade.noList && <p className="mt-1 text-cap text-label3">The processing level isn’t known for this product, so nothing was taken off for it. The score may run high.</p>}
      {grade.noList && <p className="mt-1 text-cap text-label3">No ingredient list was found, so this uses only processing level and additives.</p>}
      <p className="mt-2 text-cap text-label3">APEX OS&rsquo;s own formula, not an official rating.</p>
    </div>
  );
}

function IngredientList({ text }) {
  const parts = markIngredients(text);
  const flagged = parts.some((x) => x.why);
  return (
    <div className="rounded-2xl bg-pill p-3">
      <p className="mb-1 text-foot font-semibold">Ingredients</p>
      <p className="text-foot leading-5 text-label2">
        {parts.map((x, i) =>
          x.why ? (
            <mark key={i} title={x.why} className="rounded bg-ember/25 px-0.5 font-semibold text-[#FFC266]">
              {x.text}
            </mark>
          ) : (
            <span key={i}>{x.text}</span>
          ),
        )}
      </p>
      {flagged && <p className="mt-1.5 text-cap text-label3">Highlighted ingredients lowered the score.</p>}
    </div>
  );
}

function ProductFacts({ p, onLog }) {
  const { updateMasterState } = useStore();
  const n = p.nutrition;
  const log =
    onLog ||
    (() => {
      updateMasterState((d) => addFoodItems(d, [{ name: p.brand ? `${p.name} (${p.brand})` : p.name, portion: n.portion, kcal: n.kcal, p: n.p, c: n.c, f: n.f, grade: p.grade ? { score: p.grade.score, color: p.grade.color } : null, source: 'barcode' }]));
      toast(`Logged ${p.name}`);
    });
  return (
    <div className="mb-4 space-y-3">
      {p.grade && (
        <div className="rounded-2xl bg-pill p-3">
          <div className="flex items-center gap-2">
            <GradeBadge grade={p.grade} size="lg" />
            <span className="text-foot text-label2">Ingredient grade{p.grade.nova ? `. ${novaText(p.grade.nova)}, level ${p.grade.nova} of 4` : ''}</span>
          </div>
          {p.grade.steps ? (
            <GradeSteps grade={p.grade} />
          ) : p.grade.flags?.length > 0 && (
            <ul className="mt-2 space-y-0.5 text-foot">
              {p.grade.flags.map((fl, i) => (
                <li key={i}>
                  <span className="font-semibold">{fl.name}</span> <span className="text-label2">{fl.why.toLowerCase()}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {p.ingredients ? (
        <IngredientList text={p.ingredients} />
      ) : (
        p.barcode && <p className="rounded-2xl bg-pill p-3 text-foot text-label2">No ingredient list saved for this product. Scan it again, use AI scan on the label, or add a USDA key in Settings.</p>
      )}
      {n && (
        <div className="flex items-center gap-3 rounded-2xl bg-pill p-3">
          <div className="min-w-0 flex-1">
            <p className="font-round text-sub font-semibold tabular-nums">
              {n.kcal} kcal <span className="text-vital">P {n.p}</span> <span className="text-label2">C {n.c} F {n.f}</span>
            </p>
            <p className="truncate text-cap text-label2">Per {n.basis === '100g' ? '100 g (no serving size listed)' : n.portion}</p>
          </div>
          <Button size="sm" icon={Utensils} onClick={log}>
            Log it
          </Button>
        </div>
      )}
    </div>
  );
}

// ---------- barcode scanner ----------

// Which line of the grocery list a scanned product is. The match comes first,
// then things from the same aisle.
function LinePicker({ product, grocery, line, onPick }) {
  const [all, setAll] = useState(false);
  const open = grocery.filter((g) => !g.checked);
  if (!open.length) return null;
  const rank = (g) => (g.id === line ? 0 : product && (g.aisle || guessAisle(g.name)) === product.aisle ? 1 : 2);
  const sorted = [...open].sort((a, b) => rank(a) - rank(b));
  const shown = all ? sorted : sorted.slice(0, 5);
  const hit = open.find((g) => g.id === line);
  const need = hit && groceryAmount(hit);
  return (
    <div>
      <p className="mb-2 px-1 text-foot text-label2">{hit ? `On your list${need ? `: you need ${need}` : ''}` : 'Which one on your list is it?'}</p>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Item on your list">
        {shown.map((g) => (
          <Chip key={g.id} tone="vital" active={g.id === line} onClick={() => onPick(g.id === line ? null : g)}>
            {plainName(g.name)}
          </Chip>
        ))}
        {sorted.length > shown.length && <Chip onClick={() => setAll(true)}>{sorted.length - shown.length} more</Chip>}
      </div>
      {!hit && product && <p className="mt-1.5 px-1 text-cap text-label2">Not on the list? Leave these alone and it still goes in your pantry.</p>}
    </div>
  );
}

// purpose 'pantry' adds items to the pantry; 'log' logs a serving to dayKey (today
// unless given); 'shop' also checks the item off the grocery list.
export function ScannerOverlay({ onClose, purpose = 'pantry', dayKey }) {
  const { state, updateMasterState } = useStore();
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const photoRef = useRef(null);
  const busy = useRef(false);
  const lastCode = useRef({ code: '', at: 0 });
  const [camErr, setCamErr] = useState('');
  const [status, setStatus] = useState('starting'); // starting | scanning | looking | result
  const [result, setResult] = useState(null); // { code, product | null, error }
  const [typing, setTyping] = useState(false);
  const [typed, setTyped] = useState('');
  const [f, setF] = useState(blankForm);
  const [added, setAdded] = useState(0);
  const [servings, setServings] = useState(1);
  const shop = purpose === 'shop';
  const [line, setLine] = useState(null); // shop: id of the grocery line this is, or null
  const [packs, setPacks] = useState(1);
  const [price, setPrice] = useState(null);
  const [more, setMore] = useState(false);

  // Shopping: pick which line on the list this product is.
  const chooseLine = (g, product) => {
    setLine(g?.id || null);
    const known = findPrice(state, g ? g.name : product?.item || '');
    setPrice(known?.price ?? null);
    if (g && !product) {
      const a = (g.amounts || []).length === 1 ? g.amounts[0] : null;
      const aisle = g.aisle || guessAisle(g.name);
      const loc = locationFor(aisle, g.name);
      setF({ ...blankForm, name: plainName(g.name), item: g.name, aisle, location: loc, expires: estimateUseBy(aisle, loc, g.name), ...(a ? { qty: Math.round(a.qty * 100) / 100, unit: a.unit || '' } : {}) });
    }
  };

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
  };

  const startCamera = async () => {
    setCamErr('');
    setStatus('starting');
    try {
      getDetector().catch(() => {});
      const stream = await openCamera();
      streamRef.current = stream;
      const v = videoRef.current;
      if (v) {
        v.srcObject = stream;
        await v.play().catch(() => {});
      }
      setStatus('scanning');
    } catch (e) {
      setStatus('scanning');
      setCamErr(e?.name === 'NotAllowedError' ? 'Camera access is off. Allow it when iPhone asks, or use a photo or type the number.' : 'The camera isn’t available here. Use a photo or type the number.');
    }
  };

  useEffect(() => {
    startCamera();
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      stopCamera();
      document.body.style.overflow = prev;
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Look for a barcode in the live video about 5 times a second.
  useEffect(() => {
    if (status !== 'scanning' || camErr) return undefined;
    const id = setInterval(async () => {
      const v = videoRef.current;
      if (busy.current || !v || v.readyState < 2) return;
      busy.current = true;
      try {
        const code = await detectIn(v);
        if (code) handleCode(code);
      } catch {
        /* keep trying */
      } finally {
        busy.current = false;
      }
    }, 200);
    return () => clearInterval(id);
  }, [status, camErr]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleCode = async (raw) => {
    const code = normalizeCode(raw);
    const now = Date.now();
    if (code === lastCode.current.code && now - lastCode.current.at < 2500) return;
    lastCode.current = { code, at: now };
    beep();
    setStatus('looking');
    setTyping(false);
    setServings(1);
    try {
      const product = await lookupBarcode(code, { usdaKey: state.settings.usdaKey });
      setResult({ code, product });
      setF(
        product
          ? { name: product.name, item: product.item, qty: product.qty, unit: product.unit, size: product.size, pack: product.pack, aisle: product.aisle, location: locationFor(product.aisle, product.item), expires: estimateUseBy(product.aisle, locationFor(product.aisle, product.item), product.item) }
          : { ...blankForm },
      );
      if (shop) {
        setPacks(1);
        setMore(false);
        const open = state.grocery.filter((g) => !g.checked);
        chooseLine(product ? open.find((g) => pantryMatches({ item: product.item }, g.name) || pantryMatches({ item: product.name }, g.name)) : null, product);
      }
    } catch (e) {
      setResult({ code, product: null, error: e.message });
      if (shop) {
        setPacks(1);
        setMore(false);
        chooseLine(null, null);
      }
      setF({ ...blankForm });
    }
    setStatus('result');
  };

  const onPhoto = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setStatus('looking');
    try {
      const code = await detectInFile(file);
      if (code) return handleCode(code);
      toast('No barcode found in that photo. Get closer and keep it sharp, or type the number.');
    } catch {
      toast('That photo couldn’t be read. Try again or type the number.');
    }
    setStatus('scanning');
  };

  const addItem = () => {
    if (!f.name.trim()) return;
    const p = result?.product;
    updateMasterState((d) => {
      d.pantry = d.pantry || [];
      d.pantry.unshift(makePantryItem({ ...f, item: f.item || f.name, aisle: f.aisle || guessAisle(f.item || f.name), barcode: result?.code || '', brand: p?.brand || '', image: p?.image || '', nutrition: p?.nutrition || null, grade: p?.grade || null, ingredients: p?.ingredients || '' }));
    });
    setAdded((n) => n + 1);
    toast(`Added ${f.name.trim()}`);
    scanNext();
  };

  // Into the pantry, off the list, and the price kept for cost per serving.
  const gotIt = () => {
    if (!f.name.trim()) return;
    const pr = result?.product;
    const g = state.grocery.find((x) => x.id === line);
    const item = g ? plainName(g.name) : f.item || f.name;
    const aisle = g?.aisle || f.aisle || guessAisle(item);
    updateMasterState((d) => {
      const x = makePantryItem({ ...f, item, aisle, qty: f.qty == null ? null : f.qty * packs, barcode: result?.code || '', brand: pr?.brand || '', image: pr?.image || '', nutrition: pr?.nutrition || null, grade: pr?.grade || null, ingredients: pr?.ingredients || '' });
      d.pantry = d.pantry || [];
      d.pantry.unshift(x);
      const y = d.grocery.find((z) => z.id === line);
      if (y) {
        y.checked = true;
        y.inPantry = x.id;
        markBought(d, y);
      }
      if (price > 0) savePrice(d, g ? g.name : item, { price, qty: f.qty || 1, unit: f.unit, pack: f.unit === 'package' ? f.pack : null });
    });
    setAdded((n) => n + 1);
    const left = state.grocery.filter((x) => !x.checked && x.id !== line).length;
    toast(!g ? `${f.name.trim()} is in your pantry` : left ? `Got ${plainName(g.name).toLowerCase()}. ${left} to go` : 'That’s everything on your list. Nice work');
    if (g && !left) onClose();
    else scanNext();
  };

  const logDrink = () => {
    const pr = result?.product;
    if (!pr?.drink) return;
    const item = drinkFromProduct(pr, servings);
    updateMasterState((d) => addFoodItems(d, [item], dayKey));
    toast(`Logged ${item.name} under Alcohol`);
    onClose();
  };

  const logScanned = () => {
    const pr = result?.product;
    if (pr?.drink && state.settings.enabledModules.alcoholTracker !== false) return logDrink();
    if (!pr?.nutrition) return;
    const n = pr.nutrition;
    updateMasterState((d) => addFoodItems(d, [{ name: pr.brand ? `${pr.name} (${pr.brand})` : pr.name, portion: n.basis === '100g' ? '100 g' : n.portion, qty: servings, kcal: n.kcal, p: n.p, c: n.c, f: n.f, grade: pr.grade ? { score: pr.grade.score, color: pr.grade.color } : null, source: 'barcode' }], dayKey));
    toast(`Logged ${pr.name}`);
    onClose();
  };

  const scanNext = () => {
    setResult(null);
    setF({ ...blankForm });
    lastCode.current = { code: lastCode.current.code, at: Date.now() };
    setStatus('scanning');
  };

  const p = result?.product;
  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="Barcode scanner" className="fixed inset-0 z-[45] bg-black">
      <video ref={videoRef} playsInline muted autoPlay className="absolute inset-0 h-full w-full object-cover" />
      <input ref={photoRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={onPhoto} />

      <div className="pointer-events-none absolute inset-0 grid place-items-center" aria-hidden>
        <div className="relative h-[150px] w-[78%] max-w-[340px] rounded-[24px] shadow-[0_0_0_9999px_rgba(0,0,0,0.5)]">
          {['left-0 top-0 border-l-4 border-t-4 rounded-tl-[24px]', 'right-0 top-0 border-r-4 border-t-4 rounded-tr-[24px]', 'left-0 bottom-0 border-l-4 border-b-4 rounded-bl-[24px]', 'right-0 bottom-0 border-r-4 border-b-4 rounded-br-[24px]'].map((c) => (
            <span key={c} className={cx('absolute h-9 w-9', c, status === 'looking' ? 'border-vital' : 'border-white')} />
          ))}
        </div>
      </div>

      <div className="relative mx-auto flex h-full max-w-[430px] flex-col px-4" style={{ paddingTop: 'calc(env(safe-area-inset-top) + 8px)', paddingBottom: 'calc(env(safe-area-inset-bottom) + 12px)' }}>
        <header className="flex items-center gap-2">
          <IconBtn icon={X} label="Close scanner" onClick={onClose} className="bg-black/50" />
          <p className="flex-1 text-center text-sub font-semibold">{purpose === 'log' ? 'Scan to log food' : shop ? `Shopping, ${state.grocery.filter((g) => !g.checked).length} to go` : 'Scan to pantry'}</p>
          <span className="min-w-[44px] text-right font-round text-foot font-semibold tabular-nums text-vital">{added ? `${added} added` : ''}</span>
        </header>

        <div className="flex-1" />

        {status !== 'result' && (
          <div className="space-y-2">
            <p className="text-center text-sub" aria-live="polite">
              {status === 'looking' ? 'Looking it up…' : camErr || (status === 'starting' ? 'Starting the camera…' : 'Hold the barcode inside the frame')}
            </p>
            {typing ? (
              <div className="flex gap-2 rounded-full bg-black/60 p-1">
                <TextInput autoFocus inputMode="numeric" value={typed} onChange={(e) => setTyped(e.target.value.replace(/\D/g, ''))} placeholder="Numbers under the barcode" className="border-transparent bg-transparent" onKeyDown={(e) => e.key === 'Enter' && typed.length >= 8 && handleCode(typed)} />
                <Button variant="primary" disabled={typed.length < 8} onClick={() => handleCode(typed)}>
                  Look up
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Button icon={Keyboard} onClick={() => setTyping(true)}>
                  Type number
                </Button>
                <Button icon={Camera} onClick={() => photoRef.current?.click()}>
                  Use a photo
                </Button>
              </div>
            )}
          </div>
        )}
      </div>

      {status === 'result' && result && (
        <div className="absolute inset-x-0 bottom-0 mx-auto flex max-h-[86dvh] max-w-[430px] animate-[sheet-up_.3s_cubic-bezier(.2,.9,.25,1)] flex-col rounded-t-[28px] border-t border-white/15 bg-[#16161c]" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
          <div className="no-scrollbar flex-1 overflow-y-auto px-5 pb-3 pt-4">
            <div className="mb-4 flex items-start gap-3">
              {p?.image && <img src={p.image} alt="" className="h-16 w-16 shrink-0 rounded-xl bg-white object-contain" />}
              <div className="min-w-0 flex-1">
                <p className="text-headline">{p ? p.name : 'Not in the product database yet'}</p>
                <p className="text-foot text-label2">{p ? [p.brand, p.size].filter(Boolean).join(', ') : result.error || 'Type what it is below and it’s added just the same.'}</p>
                <p className="font-round text-cap tabular-nums text-label3">{result.code}</p>
              </div>
            </div>
            {purpose === 'log' ? (
              p?.drink && state.settings.enabledModules.alcoholTracker !== false ? (
                (() => {
                  const dr = drinkFromProduct(p, servings);
                  return (
                    <>
                      <div className="mb-3 rounded-2xl bg-ember/10 p-3">
                        <p className="font-round text-headline tabular-nums">
                          {Math.round(dr.kcal * servings)} kcal <span className="text-label2">C {Math.round(dr.c * servings)}</span>
                        </p>
                        <p className="text-cap text-label2">{drinkLine(dr)}{p.nutrition?.basis === 'serving' && p.drink.oz ? '' : '. Calories estimated from size and alcohol %'}</p>
                      </div>
                      <QtyStepper value={servings} onChange={setServings} label="How many" by={0.5} />
                    </>
                  );
                })()
              ) : p?.nutrition ? (
                <>
                  {(p.grade || p.ingredients) && <ProductFacts p={{ ...p, nutrition: null }} />}
                  <div className="mb-3 rounded-2xl bg-pill p-3">
                    <p className="font-round text-headline tabular-nums">
                      {Math.round(p.nutrition.kcal * servings)} kcal <span className="text-vital">P {Math.round(p.nutrition.p * servings)}</span> <span className="text-label2">C {Math.round(p.nutrition.c * servings)} F {Math.round(p.nutrition.f * servings)}</span>
                    </p>
                    <p className="text-cap text-label2">{servings} × {p.nutrition.basis === '100g' ? '100 g (no serving size listed)' : p.nutrition.portion}</p>
                  </div>
                  <QtyStepper value={servings} onChange={setServings} label={p.nutrition.basis === '100g' ? 'Amount (× 100 g)' : 'Servings'} />
                </>
              ) : (
                <p className="rounded-2xl bg-ember/10 p-3 text-foot">{p ? 'This product has no nutrition info listed.' : 'This barcode isn’t in the product database yet.'} Use AI scan on the nutrition label, or Log food to type it in.</p>
              )
            ) : shop ? (
              <div className="space-y-4">
                <LinePicker product={p} grocery={state.grocery} line={line} onPick={(g) => chooseLine(g, p)} />
                {!p && line == null && (
                  <Field label="Or type what it is">
                    <TextInput value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="e.g. Rice crackers" />
                  </Field>
                )}
                <QtyStepper value={packs} onChange={setPacks} label={f.unit === 'package' ? 'How many packages' : 'How many'} by={1} />
                <Field label="Price of one (optional)">
                  <NumInput value={price} onChange={setPrice} placeholder="e.g. 5.49" suffix="$" />
                </Field>
                <button type="button" aria-expanded={more} onClick={() => setMore((x) => !x)} className="min-h-[44px] text-foot font-semibold text-signal">
                  {more ? 'Hide details' : 'Use-by date, size and grade'}
                </button>
                {more && (
                  <>
                    {p && <ProductFacts p={p} />}
                    <ItemFields f={f} setF={setF} />
                  </>
                )}
              </div>
            ) : (
              <>
                {p && <ProductFacts p={p} />}
                <ItemFields f={f} setF={setF} />
              </>
            )}
          </div>
          <div className="grid grid-cols-[auto_1fr] gap-2 border-t border-white/10 px-5 pb-3 pt-3">
            <Button onClick={scanNext}>{purpose === 'log' ? 'Scan another' : 'Skip'}</Button>
            {purpose === 'log' ? (
              <Button variant="vital" icon={Utensils} disabled={!p?.nutrition && !(p?.drink && state.settings.enabledModules.alcoholTracker !== false)} onClick={logScanned}>
                {p?.drink && state.settings.enabledModules.alcoholTracker !== false ? 'Add to Alcohol' : 'Add to today'}
              </Button>
            ) : shop ? (
              <Button variant="primary" icon={Check} disabled={!f.name.trim()} onClick={gotIt}>
                {line ? 'Got it, scan next' : 'Add to pantry'}
              </Button>
            ) : (
              <Button variant="primary" icon={Plus} disabled={!f.name.trim()} onClick={addItem}>
                Add and scan next
              </Button>
            )}
          </div>
        </div>
      )}
    </div>,
    document.body,
  );
}

// ---------- cook with what I have ----------

function CookFromPantrySheet({ open, onClose }) {
  const { state, updateMasterState } = useStore();
  const lib = useLibrary();
  const { go } = useUI();
  const pantry = usablePantry(state.pantry || []);
  const [wish, setWish] = useState('');
  const [ideas, setIdeas] = useState(null);
  const [busy, setBusy] = useState(null); // 'ideas' | idea name
  const [err, setErr] = useState('');
  const abort = useRef(null);

  useEffect(() => {
    if (!open) {
      abort.current?.abort();
      setBusy(null);
      setErr('');
    }
  }, [open]);

  const ready = useMemo(() => {
    if (!open) return [];
    // Your recipes first, then the whole recipe library.
    const mine = myRecipes(state);
    const ids = new Set(mine.map((r) => r.id));
    return [...mine, ...(lib || []).filter((r) => !ids.has(r.id) && !r.cats.includes('drinks'))]
      .map((r) => ({ r, cov: recipeCoverage(r, pantry, basicsOf(state)) }))
      .filter((x) => x.cov.have.length > 0 && x.cov.missing.length <= 3 && x.cov.pct >= 0.4)
      .sort((a, b) => a.cov.missing.length - b.cov.missing.length || b.cov.soon - a.cov.soon || b.cov.pct - a.cov.pct)
      .slice(0, 6);
  }, [open, lib, state.recipes, state.pantry, state.hiddenMeals, state.savedLibrary, state.basics]); // eslint-disable-line react-hooks/exhaustive-deps

  const leftovers = pantry.filter((x) => x.leftover && mealNutrition(state, x)).sort((a, b) => (a.expires || '9').localeCompare(b.expires || '9'));
  const eatLeftover = (x) => {
    updateMasterState((d) => eatPrepped(d, x.id));
    toast(`Logged a serving of ${x.item || x.name}`);
  };
  const soonNames = pantry.filter((p) => (useByStatus(p.expires)?.days ?? 99) <= 3).map((p) => p.item || p.name);
  const hasKey = !!state.settings.apiKey;

  const getIdeas = async () => {
    const ctrl = new AbortController();
    abort.current = ctrl;
    setBusy('ideas');
    setErr('');
    try {
      const t = targets(state);
      const eaten = dayTotals(getDay(state));
      const left = { kcal: Math.max(0, t.kcal - eaten.kcal), p: Math.max(0, t.protein - eaten.p) };
      setIdeas(await pantryIdeas({ apiKey: state.settings.apiKey, pantry, soon: soonNames, wish, macros: left, signal: ctrl.signal }));
    } catch (e) {
      if (e.kind !== 'aborted') setErr(e.message);
    }
    setBusy(null);
  };

  const writeRecipe = async (idea) => {
    const ctrl = new AbortController();
    abort.current = ctrl;
    setBusy(idea.name);
    setErr('');
    try {
      const x = await pantryRecipe({ apiKey: state.settings.apiKey, idea, pantry, signal: ctrl.signal });
      if (!x.steps?.length || !x.ingredients?.length) throw new Error('Claude didn’t return a full recipe. Try again.');
      const recipe = toRecipe({ ...x, author: '' }, { url: '', kind: 'pantry' });
      updateMasterState((d) => {
        d.recipes = [recipe, ...(d.recipes || [])];
      });
      toast(`Saved ${recipe.name} to your recipes`);
      onClose();
      setTimeout(() => openRecipe(recipe.id), 50);
    } catch (e) {
      if (e.kind !== 'aborted') setErr(e.message);
    }
    setBusy(null);
  };

  const missingToGrocery = (names, from) => {
    updateMasterState((d) => {
      for (const n of names) if (!d.grocery.some((g) => !g.checked && g.name.toLowerCase() === n.toLowerCase())) d.grocery.push({ id: uid(), name: n, key: n.toLowerCase(), amounts: [], aisle: guessAisle(n), checked: false, source: from, sources: [from] });
    });
    toast(`Added ${names.length} missing ${names.length === 1 ? 'item' : 'items'} to your grocery list`);
  };

  return (
    <Sheet open={open} onClose={onClose} title="Cook with what I have">
      <div className="space-y-5">
        {leftovers.length > 0 && (
          <section>
            <h3 className="mb-2 px-1 text-headline">Leftovers to eat first</h3>
            <ul className="space-y-1">
              {leftovers.map((x) => {
                const s = useByStatus(x.expires);
                return (
                  <li key={x.id} className="flex items-center gap-2 rounded-2xl bg-pill py-1.5 pl-3.5 pr-1.5">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sub">{x.item || x.name}</span>
                      <span className="block font-round text-cap tabular-nums text-label2">
                        {x.qty} {x.qty === 1 ? 'serving' : 'servings'} in the {x.location}
                        {s ? `, ${s.text.toLowerCase()}` : ''}
                      </span>
                    </span>
                    <Button size="sm" variant="vital" icon={Utensils} onClick={() => eatLeftover(x)}>
                      Eat one
                    </Button>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
        <section>
          <h3 className="mb-1 px-1 text-headline">Ready from your recipes</h3>
          <p className="mb-2 px-1 text-foot text-label2">Matched against your pantry. Your basics (salt, butter, oil and the like) count as on hand.</p>
          {ready.length ? (
            <ul className="space-y-2">
              {ready.map(({ r, cov }) => (
                <li key={r.id} className="rounded-[20px] bg-pill p-3">
                  <button
                    type="button"
                    className="flex min-h-[44px] w-full items-start gap-2 text-left"
                    onClick={() => {
                      onClose();
                      setTimeout(() => openRecipe(r.id), 50);
                    }}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="block text-sub font-semibold">{r.name}</span>
                      <span className="mt-0.5 block font-round text-cap tabular-nums text-label2">
                        {cov.missing.length ? `Have ${cov.have.length} of ${cov.total}` : 'You have everything'}
                        {cov.soon ? `, uses ${cov.soon} expiring soon` : ''}
                      </span>
                      {cov.missing.length > 0 && <span className="mt-0.5 block text-cap text-ember">Missing: {cov.missing.map((i) => i.item).join(', ')}</span>}
                    </span>
                    <ChevronRight size={16} className="mt-1 shrink-0 text-label3" aria-hidden />
                  </button>
                  {cov.missing.length > 0 && (
                    <Button size="sm" className="mt-1" onClick={() => missingToGrocery(cov.missing.map((i) => i.item), r.name)}>
                      Add missing to groceries
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <Empty icon={CookingPot} title="No close matches yet" text="Add more of what you have, or ask Claude for ideas below." />
          )}
        </section>

        <section>
          <h3 className="mb-1 flex items-center gap-1.5 px-1 text-headline">
            <Sparkles size={16} className="text-[#BF5AF2]" aria-hidden />
            New ideas from Claude
          </h3>
          <p className="mb-2 px-1 text-foot text-label2">Built from your pantry{soonNames.length ? ', using what expires first' : ''}, and sized to the calories and protein you have left today.</p>
          {!hasKey ? (
            <Button
              full
              icon={KeyRound}
              onClick={() => {
                onClose();
                go('more', 'ai');
              }}
            >
              Add your API key in Settings
            </Button>
          ) : (
            <>
              <div className="flex gap-2">
                <TextInput value={wish} onChange={(e) => setWish(e.target.value)} placeholder="In the mood for? e.g. something spicy" />
              </div>
              <Button variant="primary" full className="mt-2" icon={busy === 'ideas' ? Spin : Sparkles} disabled={!!busy} onClick={getIdeas}>
                {busy === 'ideas' ? 'Thinking…' : ideas ? 'Get 4 new ideas' : 'Get 4 ideas'}
              </Button>
              <p className="mt-1.5 text-center text-cap text-label3">Uses Claude Haiku on your API key, usually under a cent.</p>
            </>
          )}
          {err && <p className="mt-2 rounded-2xl bg-flare/10 p-3 text-foot text-flare">{err}</p>}
          {ideas && (
            <ul className="mt-3 space-y-2">
              {ideas.map((idea) => (
                <li key={idea.name} className="rounded-[20px] bg-pill p-3">
                  <p className="text-sub font-semibold">{idea.name}</p>
                  <p className="mt-0.5 text-foot text-label2">{idea.why}</p>
                  <p className="mt-1 flex flex-wrap items-center gap-x-2.5 font-round text-cap tabular-nums text-label2">
                    <span className="inline-flex items-center gap-1">
                      <Clock3 size={12} aria-hidden />
                      {Math.round(idea.minutes)} min
                    </span>
                    <span>
                      {Math.round(idea.kcal)} kcal <span className="text-vital">P {Math.round(idea.p)}</span>
                    </span>
                  </p>
                  {idea.uses?.length > 0 && (
                    <p className="mt-1 flex gap-1 text-cap text-label2">
                      <CircleCheck size={12} className="mt-0.5 shrink-0 text-vital" aria-hidden />
                      <span>Uses {idea.uses.join(', ')}</span>
                    </p>
                  )}
                  {idea.missing?.length > 0 && <p className="mt-0.5 text-cap text-ember">You’d need: {idea.missing.join(', ')}</p>}
                  <Button size="sm" variant="vital" full className="mt-2" icon={busy === idea.name ? Spin : CookingPot} disabled={!!busy} onClick={() => writeRecipe(idea)}>
                    {busy === idea.name ? 'Writing the recipe…' : 'Write the full recipe'}
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </Sheet>
  );
}


// ---------- add from a photo of the fridge, shelves or a receipt ----------

// Weights and volumes become 1 package with the size kept; counts stay counts.
function photoAmount(x) {
  const weighed = { g: ['g', 1], oz: ['g', 28.35], lb: ['g', 453.6], ml: ['ml', 1] }[x.unit];
  if (x.qty > 0 && !weighed) return { qty: x.qty, unit: x.unit };
  return { qty: 1, unit: 'package', size: weighed && x.qty > 0 ? `${x.qty} ${x.unit}` : '', pack: weighed && x.qty > 0 ? { qty: Math.round(x.qty * weighed[1]), unit: weighed[0], cupG: null } : null };
}

function PhotoAddSheet({ open, onClose }) {
  const { state, updateMasterState } = useStore();
  const { go } = useUI();
  const fileRef = useRef(null);
  const [images, setImages] = useState([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [found, setFound] = useState(null);
  const abort = useRef(null);
  useEffect(() => {
    if (!open) {
      abort.current?.abort();
      setImages([]);
      setFound(null);
      setErr('');
      setBusy(false);
    }
  }, [open]);

  const addFiles = async (e) => {
    const files = Array.from(e.target.files || []).slice(0, 4 - images.length);
    e.target.value = '';
    try {
      const out = [];
      for (const f of files) out.push(await compressImage(f, 1200, 0.8, 1568));
      setImages((xs) => [...xs, ...out].slice(0, 4));
    } catch {
      setErr('One of those photos couldn’t be opened. Try a JPEG or PNG.');
    }
  };

  const read = async () => {
    const ctrl = new AbortController();
    abort.current = ctrl;
    setBusy(true);
    setErr('');
    try {
      const r = await pantryFromPhotos({ apiKey: state.settings.apiKey, images, signal: ctrl.signal });
      if (!r.items.length) setErr(r.note || 'No food items were recognized. Try a closer, brighter photo.');
      setFound({ ...r, items: r.items.map((x) => ({ ...x, ...photoAmount(x), id: uid(), keep: true })) });
    } catch (e) {
      if (e.kind !== 'aborted') setErr(e.message);
    }
    setBusy(false);
  };

  const add = () => {
    const keep = found.items.filter((x) => x.keep);
    updateMasterState((d) => {
      d.pantry = d.pantry || [];
      for (const x of keep) d.pantry.unshift(makePantryItem({ name: x.name || x.item, item: x.item || x.name, qty: x.qty, unit: x.unit, size: x.size, pack: x.pack, aisle: x.aisle }));
    });
    toast(`Added ${keep.length} ${keep.length === 1 ? 'item' : 'items'} to your pantry, with estimated use-by dates`);
    onClose();
  };

  const kept = found ? found.items.filter((x) => x.keep).length : 0;
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="Add from a photo"
      footer={
        found?.items.length ? (
          <Button variant="primary" full disabled={!kept} onClick={add}>
            Add {kept} to pantry
          </Button>
        ) : null
      }
    >
      {!state.settings.apiKey ? (
        <div className="space-y-3 text-center">
          <KeyRound size={28} className="mx-auto text-label2" aria-hidden />
          <p className="text-sub">Reading photos uses your own Anthropic API key, stored only on this phone.</p>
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
      ) : found?.items.length ? (
        <div className="space-y-3">
          {found.note && <p className="text-foot text-label2">{found.note}</p>}
          <p className="px-1 text-foot text-label2">Untick anything that&rsquo;s wrong. You can edit each item later.</p>
          <ul className="space-y-1">
            {found.items.map((x) => (
              <li key={x.id}>
                <button type="button" aria-pressed={x.keep} onClick={() => setFound({ ...found, items: found.items.map((y) => (y.id === x.id ? { ...y, keep: !y.keep } : y)) })} className={cx('flex min-h-[52px] w-full items-center gap-1 rounded-2xl bg-pill pr-3 text-left', !x.keep && 'opacity-50')}>
                  <span className="grid h-11 w-11 shrink-0 place-items-center">
                    <span className={cx('grid h-6 w-6 place-items-center rounded-full border-2', x.keep ? 'border-vital bg-vital' : 'border-white/30')}>{x.keep && <Check size={14} strokeWidth={3} className="text-black" aria-hidden />}</span>
                  </span>
                  <span className="min-w-0 flex-1 py-2">
                    <span className="block text-sub">
                      {x.qty > 0 && <span className="mr-1.5 font-round font-semibold tabular-nums">{fmtAmount(x.qty, x.unit)}</span>}
                      {x.name}
                    </span>
                    <span className="block text-cap text-label3">{LOCATIONS.find((l) => l.value === locationFor(x.aisle, x.item))?.label}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-foot text-label2">Take a photo of your open fridge, a shelf, your groceries on the counter, or a store receipt. Claude lists what it sees, and you check the list before anything is added.</p>
          <input ref={fileRef} type="file" accept="image/*" multiple className="hidden" onChange={addFiles} />
          {images.length > 0 && (
            <div className="grid grid-cols-4 gap-2">
              {images.map((im, k) => (
                <div key={k} className="relative aspect-[3/4] overflow-hidden rounded-xl bg-pill">
                  <img src={im.dataUrl} alt={`Photo ${k + 1}`} className="h-full w-full object-cover" />
                  <button type="button" aria-label={`Remove photo ${k + 1}`} onClick={() => setImages((xs) => xs.filter((_, j) => j !== k))} className="absolute right-0 top-0 grid h-11 w-11 place-items-center">
                    <span className="grid h-6 w-6 place-items-center rounded-full bg-black/70">
                      <X size={14} aria-hidden />
                    </span>
                  </button>
                </div>
              ))}
            </div>
          )}
          {images.length < 4 && (
            <Button full icon={Camera} onClick={() => fileRef.current?.click()}>
              {images.length ? `Add more (${4 - images.length} left)` : 'Take or choose photos'}
            </Button>
          )}
          {err && <p className="rounded-2xl bg-flare/10 p-3 text-foot text-flare">{err}</p>}
          <Button variant="primary" size="lg" full disabled={!images.length || busy} icon={busy ? Spin : Sparkles} onClick={read}>
            {busy ? 'Reading the photos…' : 'Find the items'}
          </Button>
          <p className="text-center text-cap text-label3">Uses Claude Haiku on your API key, usually under a cent.</p>
        </div>
      )}
    </Sheet>
  );
}
