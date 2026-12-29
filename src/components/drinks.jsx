import React, { useEffect, useMemo, useState } from 'react';
import { Wine, Camera, Plus, Trash2, Star, SlidersHorizontal, ScanBarcode } from 'lucide-react';
import { useStore, getDay, ensureDay } from '../state/store.jsx';
import { Sheet, Button, Field, TextInput, NumInput, IconBtn, ProgressBar, Chip, toast, cx } from './ui.jsx';
import { SwipeRow, withUndo } from './gestures.jsx';
import { addFoodItems, QtyStepper } from './food.jsx';
import { DRINK_TYPES, DRINK_TYPE_KEYS, DRINK_PRESETS, makeDrink, alcoholOn, alcoholWeek, drinkLimit, drinkLine, estimateKcal, stdDrinks, fmtDrinks } from '../lib/alcohol.js';
import { fmt, fmtTime, todayKey, uid } from '../lib/util.js';

const EMBER = '#FF9F0A';
const FLARE = '#FF453A';

// The Alcohol section inside Calories. Drinks live in the day's food log, so
// their calories are already in the totals above; this section lists them on
// their own with standard drinks and a weekly limit.
export function AlcoholSection({ onScan, onBarcode, dayKey = todayKey() }) {
  const { state, updateMasterState } = useStore();
  const today = dayKey;
  const isToday = today === todayKey();
  const day = getDay(state, today);
  const a = alcoholOn(day);
  const week = useMemo(() => alcoholWeek(state, today), [state, today]);
  const limit = drinkLimit(state);
  const [sheet, setSheet] = useState(null);
  const [edit, setEdit] = useState(null);
  const near = limit > 0 && week.std >= limit * 0.8;
  const over = limit > 0 && week.std > limit;
  const barColor = over ? FLARE : near ? EMBER : '#64D2FF';

  const quickLog = (p) => {
    const item = makeDrink({ ...p, source: 'quick' });
    withUndo(updateMasterState, `Logged ${item.name}, ${fmt(item.kcal)} kcal`, (d) => addFoodItems(d, [item], today));
  };

  return (
    <section className="mt-5 rounded-[22px] border border-white/[0.06] bg-white/[0.03] p-3" aria-label="Alcohol">
      <div className="flex items-center gap-2 px-1">
        <span className="grid h-8 w-8 place-items-center rounded-full" style={{ background: `${EMBER}26` }}>
          <Wine size={16} style={{ color: EMBER }} aria-hidden />
        </span>
        <p className="flex-1 text-sub font-semibold">Alcohol</p>
        <IconBtn icon={SlidersHorizontal} label="Weekly drink limit" filled={false} size={16} onClick={() => setSheet('limit')} />
      </div>

      <div className="mt-3 grid grid-cols-3 gap-2 text-center">
        <Stat value={fmt(a.std, 1)} label={`${a.std === 1 ? 'drink' : 'drinks'}${isToday ? ' today' : ''}`} />
        <Stat value={fmt(a.kcal)} label="kcal from drinks" />
        <Stat value={`${fmt(week.std, 1)}`} sub={limit ? `/${fmt(limit)}` : ''} label="last 7 days" tone={over ? FLARE : near ? EMBER : null} />
      </div>
      {limit > 0 && (
        <div className="mt-2 px-1">
          <ProgressBar value={week.std} max={limit} color={barColor} height={6} label={`${week.std} of ${limit} drinks in the last 7 days`} />
          <p className="mt-1 text-cap text-label2">
            {over ? `${fmt(week.std - limit, 1)} over your weekly limit` : `${fmt(limit - week.std, 1)} left this week`} · {week.dry} of 7 days alcohol-free
          </p>
        </div>
      )}

      <div className="no-scrollbar -mx-3 mt-3 flex gap-2 overflow-x-auto px-3 pb-1">
        {DRINK_PRESETS.map((p) => (
          <button key={p.name} type="button" onClick={() => quickLog(p)} className="flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full border border-white/10 bg-pill px-3.5 text-foot font-semibold active:scale-[0.96]" aria-label={`Log ${p.name}`}>
            <span aria-hidden>{DRINK_TYPES[p.type].emoji}</span>
            {p.name}
            <span className="font-round tabular-nums text-label2">{fmt(estimateKcal({ ...p, c: p.c ?? DRINK_TYPES[p.type].c * (p.oz / DRINK_TYPES[p.type].oz) }))}</span>
          </button>
        ))}
      </div>

      <div className={cx('mt-2 grid gap-2', onScan ? 'grid-cols-3' : 'grid-cols-2')}>
        {onScan && (
          <Button size="sm" icon={Camera} onClick={onScan}>
            Scan
          </Button>
        )}
        <Button size="sm" icon={ScanBarcode} onClick={onBarcode}>
          Barcode
        </Button>
        <Button size="sm" icon={Plus} aria-label="Add a drink" onClick={() => { setEdit(null); setSheet('drink'); }}>
          Add
        </Button>
      </div>

      {a.drinks.length > 0 ? (
        <ul className="mt-3 space-y-1.5">
          {a.drinks.map((it) => (
            <SwipeRow
              key={it.id}
              title={it.name}
              innerClassName="flex items-center gap-1 rounded-2xl bg-pill pl-3.5"
              onDelete={() => withUndo(updateMasterState, `Removed ${it.name}`, (d) => { const x = ensureDay(d, today); x.food = x.food.filter((f) => f.id !== it.id); })}
              onEdit={() => { setEdit(it); setSheet('drink'); }}
              menu={[{ label: 'Save as favorite', icon: Star, onClick: () => saveFav(updateMasterState, it) }]}
            >
              <button type="button" className="min-h-[52px] min-w-0 flex-1 py-2 text-left" onClick={() => { setEdit(it); setSheet('drink'); }}>
                <span className="flex items-center gap-2">
                  <span aria-hidden>{DRINK_TYPES[it.alcohol.type]?.emoji || '🍹'}</span>
                  <span className="truncate text-sub font-semibold">{it.name}</span>
                  {it.qty !== 1 && <span className="font-round text-cap tabular-nums text-label2">×{fmt(it.qty, 2)}</span>}
                </span>
                <span className="block font-round text-cap tabular-nums text-label2">
                  {fmt(it.kcal * it.qty)} kcal · {drinkLine(it)}
                  {it.time ? ` · ${fmtTime(it.time)}` : ''}
                </span>
              </button>
              <IconBtn icon={Trash2} label={`Remove ${it.name}`} filled={false} size={16} tone="text-label3" onClick={() => withUndo(updateMasterState, `Removed ${it.name}`, (d) => { const x = ensureDay(d, today); x.food = x.food.filter((f) => f.id !== it.id); })} />
            </SwipeRow>
          ))}
        </ul>
      ) : (
        <p className="mt-3 px-1 text-cap text-label3">{isToday ? 'No drinks today. Tap one above, scan a can or bottle, or tell APEX “had two beers”.' : 'No drinks logged this day.'}</p>
      )}
      <p className="mt-2 px-1 text-cap text-label3">Drink calories count toward the day’s total. One standard drink is 14 g of alcohol.</p>

      <DrinkSheet dayKey={today} open={sheet === 'drink'} item={edit} onClose={() => setSheet(null)} />
      <LimitSheet open={sheet === 'limit'} onClose={() => setSheet(null)} />
    </section>
  );
}

function Stat({ value, sub, label, tone }) {
  return (
    <div className="rounded-2xl bg-pill px-2 py-2">
      <p className="font-round text-[22px] font-bold leading-tight tabular-nums" style={tone ? { color: tone } : undefined}>
        {value}
        {sub && <span className="text-foot font-semibold text-label2">{sub}</span>}
      </p>
      <p className="text-cap text-label2">{label}</p>
    </div>
  );
}

function saveFav(updateMasterState, it) {
  updateMasterState((d) => {
    if (!d.favorites.some((f) => f.name === it.name)) d.favorites.push({ id: uid(), name: it.name, portion: it.portion, kcal: it.kcal, p: it.p, c: it.c, f: it.f, grade: null, alcohol: { ...it.alcohol } });
  });
  toast(`${it.name} is now a favorite`);
}

// Add or edit one drink. Calories fill themselves in from size, alcohol % and
// carbs until you type your own number.
export function DrinkSheet({ open, onClose, item, dayKey }) {
  const { updateMasterState } = useStore();
  const blank = { name: '', type: 'beer', oz: 12, abv: 5, c: DRINK_TYPES.beer.c, kcal: null, qty: 1 };
  const [f, setF] = useState(blank);
  useEffect(() => {
    if (!open) return;
    if (item?.alcohol) setF({ name: item.name, type: item.alcohol.type, oz: item.alcohol.oz, abv: item.alcohol.abv, c: item.c, kcal: item.kcal, qty: item.qty ?? 1 });
    else setF(blank);
  }, [open, item]); // eslint-disable-line react-hooks/exhaustive-deps

  const est = estimateKcal({ oz: f.oz, abv: f.abv, c: f.c || 0 });
  const std = stdDrinks(f.oz, f.abv);
  const valid = f.oz > 0 && f.abv != null;
  const pickType = (t) => {
    const b = DRINK_TYPES[t];
    const keepName = f.name && !DRINK_TYPE_KEYS.some((k) => DRINK_TYPES[k].label === f.name);
    setF({ ...f, type: t, oz: b.oz, abv: b.abv, c: b.c, kcal: null, name: keepName ? f.name : '' });
  };

  const save = () => {
    if (!valid) return;
    const drink = makeDrink({ name: f.name || DRINK_TYPES[f.type].label, type: f.type, oz: f.oz, abv: f.abv, c: f.c ?? 0, kcal: f.kcal || est, qty: f.qty, source: 'manual' });
    updateMasterState((d) => {
      if (item?.id) {
        for (const k of Object.keys(d.days)) {
          const x = d.days[k].food?.find((i) => i.id === item.id);
          if (x) {
            const { id, time, source, ...rest } = drink;
            Object.assign(x, rest);
            break;
          }
        }
      } else addFoodItems(d, [drink], dayKey);
    });
    toast(item?.id ? 'Updated' : `Logged ${drink.name}`);
    onClose();
  };

  return (
    <Sheet open={open} onClose={onClose} title={item?.id ? 'Edit drink' : 'Add a drink'} footer={<Button variant="primary" full disabled={!valid} onClick={save}>{item?.id ? 'Save' : 'Add to Alcohol'}</Button>}>
      <div className="space-y-3">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Kind of drink">
          {DRINK_TYPE_KEYS.map((t) => (
            <Chip key={t} tone="ember" active={f.type === t} onClick={() => pickType(t)}>
              <span aria-hidden>{DRINK_TYPES[t].emoji}</span> {DRINK_TYPES[t].label}
            </Chip>
          ))}
        </div>
        <Field label="Name (optional)">
          <TextInput value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder={`e.g. ${f.type === 'wine' ? 'Pinot noir' : f.type === 'cocktail' ? 'Margarita' : f.type === 'spirit' ? 'Tequila' : 'Modelo Especial'}`} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Size">
            <NumInput value={f.oz} onChange={(v) => setF({ ...f, oz: v, kcal: null })} suffix="fl oz" placeholder="12" />
          </Field>
          <Field label="Alcohol">
            <NumInput value={f.abv} onChange={(v) => setF({ ...f, abv: v, kcal: null })} suffix="% ABV" placeholder="5" />
          </Field>
          <Field label="Carbs">
            <NumInput value={f.c} onChange={(v) => setF({ ...f, c: v, kcal: null })} suffix="g" placeholder="0" />
          </Field>
          <Field label="Calories" hint={f.kcal == null ? 'Estimated' : 'Your number'}>
            <NumInput value={f.kcal ?? est} onChange={(v) => setF({ ...f, kcal: v })} suffix="kcal" />
          </Field>
        </div>
        <QtyStepper label="How many" by={0.5} value={f.qty} onChange={(q) => setF({ ...f, qty: q })} />
        <p className="rounded-2xl bg-pill px-3 py-2 text-center font-round text-foot tabular-nums">
          {fmtDrinks(std * (f.qty || 1))} · {fmt((f.kcal ?? est) * (f.qty || 1))} kcal
        </p>
      </div>
    </Sheet>
  );
}

function LimitSheet({ open, onClose }) {
  const { state, updateMasterState } = useStore();
  const [v, setV] = useState(null);
  useEffect(() => {
    if (open) setV(drinkLimit(state));
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const guideline = state.profile.sex === 'female' ? 7 : 14;
  const save = (val) => {
    updateMasterState((d) => {
      d.profile.drinkLimit = val;
    });
    toast(val == null ? `Limit set to the guideline, ${guideline} a week` : val === 0 ? 'Limit off' : `Limit set to ${val} a week`);
    onClose();
  };
  return (
    <Sheet open={open} onClose={onClose} title="Weekly drink limit" footer={<Button variant="primary" full disabled={v == null || v < 0} onClick={() => save(Math.round(v * 10) / 10)}>Save</Button>}>
      <div className="space-y-3">
        <Field label="Standard drinks per 7 days" hint="0 turns the limit off. APEX warns you at 80% and when you go over.">
          <NumInput value={v} onChange={setV} suffix="drinks" />
        </Field>
        <p className="text-foot text-label2">The US low-risk guideline (NIAAA) is up to {guideline} a week for {state.profile.sex === 'female' ? 'women' : 'men'}. One standard drink is a 12 oz beer at 5%, 5 oz of wine at 12% or a 1.5 oz shot.</p>
        <Button full onClick={() => save(null)}>
          Use the guideline ({guideline})
        </Button>
      </div>
    </Sheet>
  );
}
