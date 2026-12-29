import React, { useEffect, useRef, useState } from 'react';
import { Camera, ImageUp, ScanLine, Utensils, Store, FlaskConical, Minus, Plus, ShoppingBasket, Check, Star, Trash2, KeyRound, Wine, ChefHat } from 'lucide-react';
import { useStore, ensureDay } from '../state/store.jsx';
import { useUI } from '../state/ui.jsx';
import { Sheet, Button, Field, TextInput, NumInput, Toggle, IconBtn, Ring, confirmAsk, toast, cx } from './ui.jsx';
import { compressImage } from '../lib/image.js';
import { scanImage, SCAN_MODES } from '../lib/claude.js';
import { fmt, timeNow, todayKey, uid } from '../lib/util.js';
import { endFastOnFood } from '../lib/autopilot.js';
import { makeDrink, stdDrinks, estimateKcal, fmtDrinks } from '../lib/alcohol.js';
import { favRecipes, setFavRecipe } from '../lib/saved.js';
import { useLibrary } from '../lib/recipes.js';
import { servingText } from '../lib/kitchen.js';

// React may run an update twice; only announce an ended fast once.
let fastToastFor = null;

export const GRADE_COLORS = { green: '#30D158', yellow: '#FFD60A', red: '#FF453A' };

export function GradeBadge({ grade, size = 'sm' }) {
  if (!grade) return null;
  const c = GRADE_COLORS[grade.color] || '#8E8E93';
  return (
    <span className={cx('inline-flex items-center gap-1 rounded-full font-round font-bold tabular-nums', size === 'sm' ? 'px-2 py-0.5 text-cap' : 'px-3 py-1 text-sub')} style={{ background: `${c}26`, color: c }} title="Ingredient quality grade">
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: c }} aria-hidden />
      {Math.round(grade.score)}
    </span>
  );
}

export function addFoodItems(draft, items, key = todayKey()) {
  if (key === todayKey() && items.length) {
    const started = draft.fasting?.active;
    const ended = endFastOnFood(draft);
    if (ended && fastToastFor !== started) {
      fastToastFor = started;
      queueMicrotask(() => toast(ended));
    }
  }
  const day = ensureDay(draft, key);
  for (const it of items) {
    day.food.push({ time: key === todayKey() ? timeNow() : '12:00', qty: 1, grade: null, source: 'manual', portion: '', ...it, id: it.id || uid() });
  }
}

// ---------- manual log / edit ----------

export function FoodEntrySheet({ open, onClose, item, dayKey }) {
  const { updateMasterState } = useStore();
  const blank = { name: '', portion: '', kcal: null, p: null, c: null, f: null, qty: 1 };
  const [f, setF] = useState(blank);
  const [fav, setFav] = useState(false);
  useEffect(() => {
    if (open) {
      setF(item ? { ...blank, ...item } : blank);
      setFav(false);
    }
  }, [open, item]); // eslint-disable-line react-hooks/exhaustive-deps

  const valid = f.name.trim() && f.kcal != null;
  const tryClose = async () => {
    const start = item ? { ...blank, ...item } : blank;
    const changed = ['name', 'portion', 'kcal', 'p', 'c', 'f'].some((k) => (f[k] ?? '') !== (start[k] ?? ''));
    if (changed && !(await confirmAsk({ title: 'Leave without saving?', message: 'What you typed here will be lost.', confirm: 'Don’t save', danger: true }))) return;
    onClose();
  };
  const save = () => {
    if (!valid) return;
    const data = { name: f.name.trim(), portion: f.portion, kcal: f.kcal || 0, p: f.p || 0, c: f.c || 0, f: f.f || 0, qty: f.qty || 1 };
    updateMasterState((d) => {
      if (item?.id) {
        const day = ensureDay(d, item.dayKey || todayKey());
        const x = day.food.find((i) => i.id === item.id);
        if (x) Object.assign(x, data);
      } else addFoodItems(d, [{ ...data, source: 'manual' }], dayKey);
      if (fav) d.favorites.push({ id: uid(), name: data.name, portion: data.portion, kcal: data.kcal, p: data.p, c: data.c, f: data.f });
    });
    toast(item?.id ? 'Updated' : `Logged ${data.name}`);
    onClose();
  };

  return (
    <Sheet open={open} onClose={tryClose} title={item?.id ? 'Edit food' : 'Log food'} footer={<Button variant="primary" full disabled={!valid} onClick={save}>{item?.id ? 'Save' : 'Add to log'}</Button>}>
      <div className="space-y-3">
        <Field label="Food">
          <TextInput value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="e.g. Greek yogurt bowl" />
        </Field>
        <Field label="Portion (optional)">
          <TextInput value={f.portion} onChange={(e) => setF({ ...f, portion: e.target.value })} placeholder="e.g. 1 cup, 200 g" />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Calories">
            <NumInput value={f.kcal} onChange={(v) => setF({ ...f, kcal: v })} suffix="kcal" placeholder="0" />
          </Field>
          <Field label="Protein">
            <NumInput value={f.p} onChange={(v) => setF({ ...f, p: v })} suffix="g" placeholder="0" />
          </Field>
          <Field label="Carbs">
            <NumInput value={f.c} onChange={(v) => setF({ ...f, c: v })} suffix="g" placeholder="0" />
          </Field>
          <Field label="Fat">
            <NumInput value={f.f} onChange={(v) => setF({ ...f, f: v })} suffix="g" placeholder="0" />
          </Field>
        </div>
        <QtyStepper
          value={f.qty}
          onChange={(q) =>
            // A recipe's portion text follows the servings ("1½ servings").
            setF({ ...f, qty: q, portion: isServingPortion(f) ? `${servingText(q)}${((f.portion || '').match(/,.*$/) || [''])[0]}` : f.portion })
          }
        />
        {(f.qty || 1) !== 1 && (
          <p className="rounded-2xl bg-pill px-4 py-2.5 font-round text-foot tabular-nums text-label2" aria-live="polite">
            <span className="font-semibold text-white">Total for {fmt(f.qty, 2)}: </span>
            {fmt((f.kcal || 0) * f.qty)} kcal  P {fmt((f.p || 0) * f.qty)}  C {fmt((f.c || 0) * f.qty)}  F {fmt((f.f || 0) * f.qty)}
            <span className="block text-cap text-label3">The numbers above are for 1 serving.</span>
          </p>
        )}
        {!item?.id && (
          <div className="flex items-center justify-between rounded-2xl bg-pill pl-4">
            <span className="text-body">Save as a 1-tap favorite</span>
            <Toggle checked={fav} onChange={setFav} label="Save as favorite" />
          </div>
        )}
      </div>
    </Sheet>
  );
}

// Portions written as servings ("1 serving", "1½ servings") or recipe logs.
const isServingPortion = (f) => f.source === 'recipe' || /^[\d.¼½¾]+\s*servings?(,.*)?$/.test((f.portion || '').trim());

export function QtyStepper({ value = 1, onChange, label = 'Servings', by = 0.25 }) {
  const step = (d) => onChange(Math.max(by, Math.round(((value || 1) + d) * 4) / 4));
  return (
    <div className="flex items-center justify-between rounded-2xl bg-pill pl-4">
      <span className="text-body">{label}</span>
      <div className="flex items-center">
        <IconBtn icon={Minus} label="Less" filled={false} onClick={() => step(-by)} />
        <span className="w-12 text-center font-round text-[20px] font-bold tabular-nums">{fmt(value, 2)}</span>
        <IconBtn icon={Plus} label="More" filled={false} onClick={() => step(by)} />
      </div>
    </div>
  );
}

// ---------- AI scanner ----------

const MODE_ICONS = { meal: Utensils, label: ScanLine, drink: Wine, ingredients: FlaskConical, menu: Store };
const LIST_MODES = ['meal', 'label', 'drink'];

// A scanned item becomes a drink when Claude gave it an alcohol %. The scan's
// own calories win; the estimate only fills in when the label had none.
function scannedToLog(i, mode) {
  const drink = mode === 'drink' || Number(i.abv) > 0;
  if (!drink) return { name: i.name, portion: i.portion, kcal: i.kcal, p: i.p, c: i.c, f: i.f, qty: i.qty, source: 'scan' };
  const { id, time, ...d } = makeDrink({ name: i.name, type: i.type, oz: i.oz, abv: i.abv, kcal: i.kcal, c: i.c, qty: i.qty, source: 'scan' });
  if (mode !== 'drink') Object.assign(d, { p: Math.round(i.p || 0), f: Math.round(i.f || 0) });
  return d;
}

export function ScannerSheet({ open, onClose, initialMode = null, dayKey }) {
  const { state, updateMasterState } = useStore();
  const { go } = useUI();
  const [mode, setMode] = useState(null);
  const [img, setImg] = useState(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [result, setResult] = useState(null);
  const [context, setContext] = useState('');
  const camRef = useRef(null);
  const libRef = useRef(null);
  const run = useRef(0); // only the newest scan may show its answer

  useEffect(() => {
    run.current++;
    if (open && initialMode) setMode(initialMode);
    if (!open) {
      setMode(null);
      setImg(null);
      setResult(null);
      setErr('');
      setContext('');
      setBusy(false);
    }
  }, [open]);

  const hasKey = !!state.settings.apiKey;

  const analyze = async (image, m = mode, ctx = context) => {
    const mine = ++run.current;
    setBusy(true);
    setErr('');
    setResult(null);
    try {
      const r = await scanImage({ apiKey: state.settings.apiKey, mode: m, image, context: ctx });
      if (mine !== run.current) return;
      if (LIST_MODES.includes(m)) r.items = (r.items || []).map((it) => ({ ...it, id: uid(), qty: 1, keep: true }));
      if (m === 'drink') r.items = r.items.map((it) => ({ ...it, kcal: it.kcal > 0 ? it.kcal : estimateKcal(it), portion: `${it.oz} oz, ${it.abv}%`, p: 0, f: 0 }));
      setResult(r);
    } catch (e) {
      if (mine === run.current) setErr(e.message || 'Scan failed. Try again.');
    } finally {
      if (mine === run.current) setBusy(false);
    }
  };

  const onFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const image = await compressImage(file, 1024);
      setImg(image);
      analyze(image);
    } catch {
      setErr('That image couldn’t be opened. Try a JPEG or PNG.');
    }
  };

  const addItems = () => {
    const items = result.items.filter((i) => i.keep && i.qty > 0).map((i) => scannedToLog(i, mode));
    if (!items.length) return;
    updateMasterState((d) => addFoodItems(d, items, dayKey));
    const drinks = items.filter((i) => i.alcohol).length;
    toast(drinks === items.length ? `Added ${drinks} ${drinks === 1 ? 'drink' : 'drinks'} to Alcohol` : `Added ${items.length} ${items.length === 1 ? 'item' : 'items'}${!dayKey || dayKey === todayKey() ? ' to today' : ''}${drinks ? `, ${drinks} under Alcohol` : ''}`);
    onClose();
  };

  const totals = result?.items ? result.items.filter((i) => i.keep).reduce((a, i) => ({ kcal: a.kcal + i.kcal * i.qty, p: a.p + i.p * i.qty, c: a.c + i.c * i.qty, f: a.f + i.f * i.qty }), { kcal: 0, p: 0, c: 0, f: 0 }) : null;

  return (
    <Sheet open={open} onClose={onClose} title={mode ? SCAN_MODES[mode].label : 'AI food scanner'}>
      <input ref={camRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={onFile} />
      <input ref={libRef} type="file" accept="image/*" className="hidden" onChange={onFile} />

      {!hasKey ? (
        <div className="space-y-3 text-center">
          <KeyRound size={28} className="mx-auto text-label2" aria-hidden />
          <p className="text-sub">The scanner uses your own Anthropic API key, stored only on this phone.</p>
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
      ) : !mode ? (
        <div className="grid grid-cols-2 gap-2">
          {Object.entries(SCAN_MODES).filter(([k]) => k !== 'drink' || state.settings.enabledModules.alcoholTracker !== false).map(([k, m]) => {
            const I = MODE_ICONS[k];
            return (
              <button key={k} type="button" onClick={() => setMode(k)} className="flex min-h-[132px] flex-col justify-between rounded-[20px] bg-pill p-3 text-left active:scale-[0.97]">
                <I size={22} className="text-signal" aria-hidden />
                <span>
                  <span className="block text-sub font-semibold">{m.label}</span>
                  <span className="mt-0.5 block text-cap text-label2">{m.desc}</span>
                </span>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="space-y-4">
          {!img && (
            <div className="grid grid-cols-2 gap-2">
              <Button variant="primary" size="lg" icon={Camera} onClick={() => camRef.current?.click()}>
                Take photo
              </Button>
              <Button size="lg" icon={ImageUp} onClick={() => libRef.current?.click()}>
                From library
              </Button>
            </div>
          )}
          {img && (
            <div className="relative overflow-hidden rounded-[20px]">
              <img src={img.dataUrl} alt="Your photo" className={cx('max-h-56 w-full object-cover', busy && 'opacity-60')} />
              {busy && (
                <div className="absolute inset-0 grid place-items-center">
                  <span className="rounded-full bg-black/60 px-4 py-2 text-sub font-semibold">Analyzing…</span>
                </div>
              )}
            </div>
          )}
          {err && (
            <div className="rounded-2xl bg-flare/10 p-3 text-foot text-flare">
              {err}
              {img && (
                <button type="button" className="ml-2 font-semibold underline" onClick={() => analyze(img)}>
                  Retry
                </button>
              )}
            </div>
          )}

          {result && LIST_MODES.includes(mode) && (
            <>
              {result.notes && <p className="text-foot text-label2">{result.notes}</p>}
              {!result.items.length && <p className="rounded-2xl bg-pill p-3 text-center text-foot text-label2">Nothing found to log. Try a closer photo of the label or glass.</p>}
              <ul className="space-y-2">
                {result.items.map((it) => (
                  <li key={it.id} className={cx('rounded-2xl bg-pill p-3', !it.keep && 'opacity-50')}>
                    <div className="flex items-start gap-2">
                      <button type="button" aria-pressed={it.keep} aria-label={`Include ${it.name}`} onClick={() => setResult({ ...result, items: result.items.map((x) => (x.id === it.id ? { ...x, keep: !x.keep } : x)) })} className="grid h-11 w-11 shrink-0 place-items-center">
                        <span className={cx('grid h-6 w-6 place-items-center rounded-md border-2', it.keep ? 'border-vital bg-vital' : 'border-white/30')}>{it.keep && <Check size={14} className="text-black" aria-hidden />}</span>
                      </button>
                      <div className="min-w-0 flex-1 pt-1.5">
                        <p className="flex items-center gap-1.5 text-sub font-semibold">
                          {(mode === 'drink' || it.abv > 0) && <Wine size={14} className="shrink-0 text-ember" aria-label="Drink" />}
                          {it.name}
                        </p>
                        <p className="text-cap text-label2">
                          {it.portion}
                          {(mode === 'drink' || it.abv > 0) && it.oz > 0 && `, ${fmtDrinks(stdDrinks(it.oz, it.abv) * it.qty)}`}
                        </p>
                        <p className="mt-1 font-round text-foot tabular-nums">
                          {fmt(it.kcal * it.qty)} kcal <span className="text-label2">{mode === 'drink' ? `C ${fmt(it.c * it.qty)}` : `P ${fmt(it.p * it.qty)} C ${fmt(it.c * it.qty)} F ${fmt(it.f * it.qty)}`}</span>
                        </p>
                      </div>
                    </div>
                    <div className="mt-2">
                      <QtyStepper label={mode === 'drink' ? 'How many' : 'Portion'} by={mode === 'drink' ? 0.5 : 0.25} value={it.qty} onChange={(q) => setResult({ ...result, items: result.items.map((x) => (x.id === it.id ? { ...x, qty: q } : x)) })} />
                    </div>
                  </li>
                ))}
              </ul>
              {totals && (
                <p className="text-center font-round text-sub tabular-nums">
                  Total {fmt(totals.kcal)} kcal{mode === 'drink' ? '' : `, ${fmt(totals.p)} g protein`}
                </p>
              )}
              <div className="grid grid-cols-2 gap-2">
                <Button onClick={() => { setImg(null); setResult(null); }}>New photo</Button>
                <Button variant="vital" onClick={addItems} disabled={!result.items.some((i) => i.keep)}>
                  {mode === 'drink' ? 'Add to Alcohol' : 'Add to Log'}
                </Button>
              </div>
            </>
          )}

          {result && mode === 'ingredients' && <IngredientResult dayKey={dayKey} result={result} onClose={onClose} onAgain={() => { setImg(null); setResult(null); }} />}

          {result && mode === 'menu' && (
            <>
              <p className="text-sub font-semibold">{result.restaurant}</p>
              <ul className="space-y-2">
                {(result.picks || []).slice(0, 3).map((pk, i) => (
                  <li key={i} className="rounded-2xl bg-pill p-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sub font-semibold">
                          {i + 1}. {pk.name}
                        </p>
                        <p className="mt-0.5 text-foot text-label2">{pk.why}</p>
                        <p className="mt-1 font-round text-foot tabular-nums">
                          {fmt(pk.kcal)} kcal <span className="text-vital">P {fmt(pk.p)} g</span> <span className="text-label2">C {fmt(pk.c)} F {fmt(pk.f)}</span>
                        </p>
                      </div>
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() => {
                          updateMasterState((d) => addFoodItems(d, [{ name: pk.name, portion: 'Restaurant portion (estimate)', kcal: pk.kcal, p: pk.p, c: pk.c, f: pk.f, source: 'menu' }], dayKey));
                          toast(`Logged ${pk.name}`);
                        }}
                      >
                        Log
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
              {result.tip && <p className="text-foot text-label2">{result.tip}</p>}
            </>
          )}

          {!busy && !result && img && !err && <p className="text-center text-foot text-label2">Waiting for results…</p>}
          {result && (
            <Field label="Add context and re-scan (optional)">
              <div className="flex gap-2">
                <TextInput value={context} onChange={(e) => setContext(e.target.value)} placeholder="e.g. cooked in butter, large bowl" />
                <Button onClick={() => analyze(img)} disabled={busy}>
                  Re-scan
                </Button>
              </div>
            </Field>
          )}
          <p className="text-center text-cap text-label3">AI estimates can be off. Adjust portions before adding.</p>
        </div>
      )}
    </Sheet>
  );
}

function IngredientResult({ dayKey, result, onClose, onAgain }) {
  const { updateMasterState } = useStore();
  const c = GRADE_COLORS[result.color] || '#8E8E93';
  const grade = { score: result.score, color: result.color };
  const s = result.serving || {};
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4">
        <Ring value={(result.score || 0) / 100} size={96} stroke={10} color={c} label={`Ingredient score ${result.score}`}>
          <span className="font-round text-[28px] font-bold tabular-nums" style={{ color: c }}>
            {Math.round(result.score)}
          </span>
        </Ring>
        <div className="min-w-0 flex-1">
          <p className="text-headline">{result.product}</p>
          <p className="mt-1 text-foot text-label2">{result.summary}</p>
        </div>
      </div>
      {result.flags?.length > 0 && (
        <div>
          <p className="mb-1.5 text-foot font-semibold text-label2">Flagged ingredients</p>
          <ul className="space-y-1.5">
            {result.flags.map((fl, i) => (
              <li key={i} className="rounded-2xl bg-pill px-3 py-2">
                <p className="text-sub font-semibold">
                  {fl.name} <span className="text-cap font-normal text-label2">{fl.kind.replace('_', ' ')}</span>
                </p>
                <p className="text-foot text-label2">{fl.why}</p>
              </li>
            ))}
          </ul>
        </div>
      )}
      {result.swaps?.length > 0 && (
        <div>
          <p className="mb-1.5 text-foot font-semibold text-label2">Cleaner swaps</p>
          <ul className="space-y-1.5">
            {result.swaps.slice(0, 2).map((sw, i) => (
              <li key={i} className="rounded-2xl bg-vital/10 px-3 py-2">
                <p className="text-sub font-semibold text-vital">{sw.name}</p>
                <p className="text-foot text-label2">{sw.why}</p>
              </li>
            ))}
          </ul>
          <Button
            full
            className="mt-2"
            icon={ShoppingBasket}
            onClick={() => {
              updateMasterState((d) => {
                for (const sw of result.swaps.slice(0, 2)) if (!d.grocery.some((g) => g.name === sw.name)) d.grocery.push({ id: uid(), name: sw.name, checked: false, source: 'swap' });
              });
              toast('Swaps added to your grocery list');
            }}
          >
            Add swaps to grocery list
          </Button>
        </div>
      )}
      <div className="grid grid-cols-2 gap-2">
        <Button onClick={onAgain}>Scan another</Button>
        <Button
          variant="vital"
          disabled={!s.kcal}
          onClick={() => {
            updateMasterState((d) => addFoodItems(d, [{ name: result.product, portion: s.portion, kcal: s.kcal, p: s.p, c: s.c, f: s.f, grade, source: 'scan' }], dayKey));
            toast(`Logged ${result.product}`);
            onClose();
          }}
        >
          {s.kcal ? 'Add serving to Log' : 'No macros found'}
        </Button>
      </div>
    </div>
  );
}

// One serving of a recipe into today's log (Kitchen, favorites, recipe sheet).
export function logRecipeServing(updateMasterState, r, dayKey) {
  updateMasterState((d) => addFoodItems(d, [{ name: r.name, portion: '1 serving', kcal: r.kcal, p: r.p, c: r.c, f: r.f, grade: r.builtIn ? { score: 90, color: 'green' } : null, source: 'recipe', recipeId: r.id }], dayKey));
  toast(`Logged a serving of ${r.name}`, { action: { label: 'Recipe', onClick: () => window.dispatchEvent(new CustomEvent('apex-open-recipe', { detail: { id: r.id } })) } });
}

// Favorite meals (recipes) first, then favorite foods. One tap logs a serving.
export function FavoriteChips({ onAdded, dayKey }) {
  const { state, updateMasterState } = useStore();
  useLibrary();
  const favs = state.favorites;
  const meals = favRecipes(state);
  if (!favs.length && !meals.length) return <p className="px-1 text-cap text-label3">Star a recipe or a food you log often and it shows up here, one tap to log.</p>;
  return (
    <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
      {meals.map((r) => (
        <button
          key={r.id}
          type="button"
          onClick={() => {
            logRecipeServing(updateMasterState, r, dayKey);
            onAdded?.();
          }}
          className="flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full border border-ember/30 bg-ember/10 px-3.5 text-foot font-semibold active:scale-[0.96]"
        >
          <ChefHat size={14} className="text-ember" aria-hidden />
          <span className="max-w-[180px] truncate">{r.name}</span>
          <span className="font-round tabular-nums text-label2">{fmt(r.kcal)}</span>
        </button>
      ))}
      {favs.map((fv) => (
        <button
          key={fv.id}
          type="button"
          onClick={() => {
            updateMasterState((d) => addFoodItems(d, [{ name: fv.name, portion: fv.portion, kcal: fv.kcal, p: fv.p, c: fv.c, f: fv.f, grade: fv.grade || null, source: 'favorite', ...(fv.alcohol ? { alcohol: { ...fv.alcohol } } : {}) }], dayKey));
            toast(`Logged ${fv.name}`);
            onAdded?.();
          }}
          className="flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full border border-white/10 bg-pill px-3.5 text-foot font-semibold active:scale-[0.96]"
        >
          <Star size={13} className="text-ember" fill="#FF9F0A" aria-hidden />
          {fv.name}
          <span className="font-round tabular-nums text-label2">{fmt(fv.kcal)}</span>
        </button>
      ))}
    </div>
  );
}

export function FavoritesManager({ open, onClose }) {
  const { state, updateMasterState } = useStore();
  return (
    <Sheet open={open} onClose={onClose} title="Favorites">
      <FavMealsManage />
      <p className="mb-2 mt-4 px-1 text-foot font-semibold text-label2">Foods</p>
      {state.favorites.length ? (
        <ul className="space-y-1.5">
          {state.favorites.map((fv) => (
            <li key={fv.id} className="flex items-center gap-2 rounded-2xl bg-pill pl-3.5">
              <div className="min-w-0 flex-1 py-2">
                <p className="truncate text-sub font-semibold">{fv.name}</p>
                <p className="font-round text-cap tabular-nums text-label2">
                  {fmt(fv.kcal)} kcal P {fmt(fv.p)} C {fmt(fv.c)} F {fmt(fv.f)}
                </p>
              </div>
              <IconBtn icon={Trash2} label={`Remove ${fv.name}`} tone="text-flare" filled={false} onClick={() => updateMasterState((d) => { d.favorites = d.favorites.filter((x) => x.id !== fv.id); })} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-foot text-label2">No favorite foods yet. Turn on &ldquo;Save as a 1-tap favorite&rdquo; when you log a food, or star an item in today&rsquo;s log.</p>
      )}
    </Sheet>
  );
}

function FavMealsManage() {
  const { state, updateMasterState } = useStore();
  useLibrary();
  const meals = favRecipes(state);
  return (
    <>
      <p className="mb-2 px-1 text-foot font-semibold text-label2">Meals</p>
      {meals.length ? (
        <ul className="space-y-1.5">
          {meals.map((r) => (
            <li key={r.id} className="flex items-center gap-2 rounded-2xl bg-pill pl-3.5">
              <button type="button" className="min-w-0 flex-1 py-2 text-left" onClick={() => window.dispatchEvent(new CustomEvent('apex-open-recipe', { detail: { id: r.id } }))}>
                <p className="truncate text-sub font-semibold">{r.name}</p>
                <p className="font-round text-cap tabular-nums text-label2">
                  {fmt(r.kcal)} kcal P {fmt(r.p)} C {fmt(r.c)} F {fmt(r.f)} per serving
                </p>
              </button>
              <button type="button" aria-label={`Unfavorite ${r.name}`} className="grid h-11 w-11 shrink-0 place-items-center" onClick={() => { updateMasterState((d) => setFavRecipe(d, r, false)); toast(`${r.name} removed from favorites`, { action: { label: 'Undo', onClick: () => updateMasterState((d) => setFavRecipe(d, r, true)) } }); }}>
                <Star size={19} className="text-ember" fill="#FF9F0A" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="px-1 text-foot text-label2">Tap the star on any recipe in the Kitchen to make it a favorite meal.</p>
      )}
    </>
  );
}
