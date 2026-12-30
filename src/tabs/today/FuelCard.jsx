import React, { useEffect, useMemo, useState } from 'react';
import { Utensils, Camera, Plus, GlassWater, Info, Star, Trash2, Settings2, ScanBarcode, Copy, ListChecks, ChevronLeft, ChevronRight } from 'lucide-react';
import { EatNowButton } from '../../components/Meals.jsx';
import { useStore, getDay, ensureDay } from '../../state/store.jsx';
import { Card, CardHeader, Button, IconBtn, ProgressBar, Segmented, Sheet, Empty, Toggle, toast } from '../../components/ui.jsx';
import { SwipeRow, withUndo } from '../../components/gestures.jsx';
import { ScannerSheet, FoodEntrySheet, FavoriteChips, FavoritesManager, GradeBadge } from '../../components/food.jsx';
import { DAY_KINDS, LEARN, dayTotals, learnedBurn, targets } from '../../state/derive.js';
import { CopyMealsSheet, PickFoodsSheet, dayName } from './FoodSheets.jsx';
import { ScannerOverlay } from '../horizons/Pantry.jsx';
import { AlcoholSection } from '../../components/drinks.jsx';
import { alcoholOn, isDrink } from '../../lib/alcohol.js';
import { PHASES, ACTIVITY_LEVELS } from '../../state/defaults.js';
import { addDays, fmt, fmtDay, todayKey, uid } from '../../lib/util.js';

const MACROS = [
  { key: 'p', target: 'protein', label: 'Protein', color: '#30D158' },
  { key: 'c', target: 'carbs', label: 'Carbs', color: '#0A84FF' },
  { key: 'f', target: 'fat', label: 'Fat', color: '#FF9F0A' },
];

// Open Fuel on another day from anywhere (Look back). Used once, then today again.
let openOn = null;
export const openFuelOn = (key) => {
  openOn = key;
};

export function FuelCard() {
  const { state, updateMasterState } = useStore();
  const now = todayKey();
  // Which day's food is on screen. Empty means today, so it follows midnight.
  const [picked, setPicked] = useState(() => (openOn && openOn !== now ? openOn : null));
  useEffect(() => {
    openOn = null;
  }, []);
  const today = picked || now;
  const isToday = today === now;
  const toDay = (k) => setPicked(k === now ? null : k);
  const day = getDay(state, today);
  const t = useMemo(() => targets(state, today), [state, today]);
  const tot = dayTotals(day);
  const [sheet, setSheet] = useState(null);
  const [editItem, setEditItem] = useState(null);
  const scanner = state.settings.enabledModules.aiVisionScanner;
  const left = t.kcal - tot.kcal;
  const alcoholOnOff = state.settings.enabledModules.alcoholTracker !== false;
  const drinks = alcoholOn(day);
  // With the Alcohol section on, drinks show there instead of the food list.
  // Turned off, they fall back into the food list so nothing is hidden.
  const foods = alcoholOnOff ? day.food.filter((it) => !isDrink(it)) : day.food;

  // Nothing logged here yet: offer the day before, copied onto this one.
  const before = addDays(today, -1);
  const prevFood = getDay(state, before).food.length;
  const copyFrom = day.food.length ? { from: today, to: null } : { from: before, to: today };

  const setPhase = (ph) =>
    updateMasterState((d) => {
      if (isToday) d.profile.phase = ph;
      ensureDay(d, today).phase = ph;
    });

  const water = () => {
    updateMasterState((d) => {
      const x = ensureDay(d, today);
      x.waterOz = (x.waterOz || 0) + 8;
    });
  };

  return (
    <Card>
      <CardHeader icon={Utensils} tone="text-vital" title="Fuel" sub={`${PHASES[t.phase]?.label}: ${PHASES[t.phase]?.note}`} action={<IconBtn icon={Info} label="How your targets are calculated" onClick={() => setSheet('why')} />} />
      <DayPager day={today} now={now} onChange={toDay} />
      <Segmented
        label="Goal phase"
        size="sm"
        value={t.phase}
        onChange={setPhase}
        options={Object.entries(PHASES).map(([k, v]) => ({ value: k, label: k === 'maintain' ? 'Maintain' : v.label }))}
      />

      <div className="mt-4 flex items-end justify-between">
        <div>
          <p className="font-round text-[40px] font-bold leading-none tabular-nums" style={{ color: left < 0 ? '#FF453A' : '#fff' }}>
            {fmt(Math.abs(left))}
          </p>
          <p className="mt-1 text-foot text-label2">{left < 0 ? 'kcal over target' : 'kcal left'}</p>
        </div>
        <p className="text-right font-round text-foot tabular-nums text-label2">
          {fmt(tot.kcal)} eaten
          {alcoholOnOff && drinks.kcal > 0 && (
            <>
              <br />
              <span className="text-ember">incl. {fmt(drinks.kcal)} from drinks</span>
            </>
          )}
          <br />
          {fmt(t.kcal)} target
        </p>
      </div>
      <div className="mt-2">
        <ProgressBar value={tot.kcal} max={t.kcal} color="#FFFFFF" height={10} over label="Calories eaten" />
      </div>
      {t.day && today <= now && <DayTarget t={t} isToday={isToday} onInfo={() => setSheet('why')} />}
      <div className="mt-4 grid grid-cols-3 gap-3">
        {MACROS.map((m) => (
          <div key={m.key}>
            <div className="mb-1 flex items-baseline justify-between">
              <span className="text-cap text-label2">{m.label}</span>
            </div>
            <ProgressBar value={tot[m.key]} max={t[m.target]} color={m.color} height={6} label={m.label} />
            <p className="mt-1 font-round text-foot tabular-nums">
              {tot[m.key]}
              <span className="text-label2">/{t[m.target]}g</span>
            </p>
          </div>
        ))}
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2">
        {scanner && (
          <Button variant="primary" icon={Camera} onClick={() => setSheet('scan')}>
            AI scan
          </Button>
        )}
        <Button variant={scanner ? 'glass' : 'primary'} icon={ScanBarcode} onClick={() => setSheet('barcode')}>
          Barcode
        </Button>
        <Button icon={Plus} onClick={() => { setEditItem(null); setSheet('log'); }}>
          Log food
        </Button>
        <Button icon={GlassWater} onClick={water} aria-label={`Add 8 ounces of water. ${day.waterOz || 0} ounces so far.`}>
          +8oz water
        </Button>
      </div>
      {isToday && <EatNowButton className="mt-2" />}
      <p className="mt-1.5 text-center font-round text-cap tabular-nums text-label2">{day.waterOz || 0} oz water{isToday ? ' today' : ''}</p>

      <div className="mt-4">
        <div className="mb-2 flex items-center justify-between px-1">
          <p className="text-foot font-semibold text-label2">Favorites</p>
          <button type="button" onClick={() => setSheet('several')} className="-my-2 ml-auto flex min-h-[44px] items-center gap-1.5 px-2 text-foot font-semibold text-signal">
            <ListChecks size={16} aria-hidden /> Log several
          </button>
          {(state.favorites.length > 0 || state.favRecipes?.length > 0) && <IconBtn icon={Settings2} label="Manage favorites" filled={false} size={16} onClick={() => setSheet('favs')} />}
        </div>
        <FavoriteChips dayKey={today} />
      </div>

      <div className="mt-4">
        <div className="mb-2 flex items-center justify-between px-1">
          <p className="text-foot font-semibold text-label2">{isToday ? 'Today’s food log' : `Food log, ${dayName(today)}`}</p>
          {(day.food.length > 0 || prevFood > 0) && (
            <button type="button" onClick={() => setSheet('copy')} className="-my-2 flex min-h-[44px] items-center gap-1.5 px-2 text-foot font-semibold text-signal">
              <Copy size={15} aria-hidden /> {day.food.length ? 'Copy to other days' : 'Copy the day before'}
            </button>
          )}
        </div>
        {foods.length ? (
          <ul className="space-y-1.5">
            {foods.map((it) => (
              <SwipeRow key={it.id} title={it.name} innerClassName="flex items-center gap-1 rounded-2xl bg-pill pl-3.5" onDelete={() => withUndo(updateMasterState, `Removed ${it.name}`, (d) => { const x = ensureDay(d, today); x.food = x.food.filter((f) => f.id !== it.id); })} onEdit={() => { setEditItem({ ...it, dayKey: today }); setSheet('log'); }} menu={[{ label: 'Save as favorite', icon: Star, onClick: () => { updateMasterState((d) => { if (!d.favorites.some((f) => f.name === it.name)) d.favorites.push({ id: uid(), name: it.name, portion: it.portion, kcal: it.kcal, p: it.p, c: it.c, f: it.f, grade: it.grade || null, ...(it.alcohol ? { alcohol: { ...it.alcohol } } : {}) }); }); toast(`${it.name} is now a favorite`); } }]}>
                <button type="button" className="min-h-[52px] min-w-0 flex-1 py-2 text-left" onClick={() => { setEditItem({ ...it, dayKey: today }); setSheet('log'); }}>
                  <span className="flex items-center gap-2">
                    <span className="truncate text-sub font-semibold">{it.name}</span>
                    <GradeBadge grade={it.grade} />
                  </span>
                  <span className="block font-round text-cap tabular-nums text-label2">
                    {it.qty !== 1 && `${fmt(it.qty, 2)}x  `}
                    {fmt(it.kcal * it.qty)} kcal  P {fmt(it.p * it.qty)}  C {fmt(it.c * it.qty)}  F {fmt(it.f * it.qty)}
                  </span>
                </button>
                <IconBtn
                  icon={Star}
                  label={`Save ${it.name} as favorite`}
                  filled={false}
                  size={16}
                  tone="text-label3"
                  onClick={() => {
                    updateMasterState((d) => {
                      if (!d.favorites.some((f) => f.name === it.name)) d.favorites.push({ id: uid(), name: it.name, portion: it.portion, kcal: it.kcal, p: it.p, c: it.c, f: it.f, grade: it.grade || null, ...(it.alcohol ? { alcohol: { ...it.alcohol } } : {}) });
                    });
                    toast(`${it.name} is now a favorite`);
                  }}
                />
                <IconBtn
                  icon={Trash2}
                  label={`Remove ${it.name}`}
                  filled={false}
                  size={16}
                  tone="text-label3"
                  onClick={() => {
                    const removed = it;
                    updateMasterState((d) => {
                      const x = ensureDay(d, today);
                      x.food = x.food.filter((f) => f.id !== it.id);
                    });
                    toast(`Removed ${it.name}`, { action: { label: 'Undo', onClick: () => updateMasterState((d) => { ensureDay(d, today).food.push(removed); }) } });
                  }}
                />
              </SwipeRow>
            ))}
          </ul>
        ) : (
          <Empty icon={Utensils} title={!isToday ? `Nothing logged ${today > now ? 'yet' : 'this day'}` : drinks.drinks.length && alcoholOnOff ? 'No food logged yet' : 'Nothing logged yet'} text={scanner ? 'Scan a meal, tap a favorite, or log it by hand.' : 'Tap a favorite or log it by hand.'} />
        )}
      </div>

      {alcoholOnOff && <AlcoholSection dayKey={today} onScan={scanner ? () => setSheet('scanDrink') : null} onBarcode={() => setSheet('barcode')} />}

      {scanner && <ScannerSheet dayKey={today} open={sheet === 'scan' || sheet === 'scanDrink'} initialMode={sheet === 'scanDrink' ? 'drink' : null} onClose={() => setSheet(null)} />}
      {sheet === 'barcode' && <ScannerOverlay purpose="log" dayKey={today} onClose={() => setSheet(null)} />}
      <FoodEntrySheet dayKey={today} open={sheet === 'log'} item={editItem} onClose={() => setSheet(null)} />
      <PickFoodsSheet open={sheet === 'several'} dayKey={today} onClose={() => setSheet(null)} />
      <CopyMealsSheet open={sheet === 'copy'} from={copyFrom.from} to={copyFrom.to} onClose={() => setSheet(null)} />
      <FavoritesManager open={sheet === 'favs'} onClose={() => setSheet(null)} />
      <Sheet open={sheet === 'why'} onClose={() => setSheet(null)} title="How your targets are set">
        <div className="space-y-2 text-sub">
          <Line k="Resting burn (Mifflin-St Jeor)" v={`${fmt(t.bmr)} kcal`} />
          {t.learned ? (
            <Line k="Maintenance, learned from your food and weight" v={`${fmt(t.tdee)} kcal`} />
          ) : (
            <>
              <Line k={`Activity: ${ACTIVITY_LEVELS[state.profile.activity]?.label}`} v={`x ${t.mult}`} />
              <Line k="Maintenance" v={`${fmt(t.tdee)} kcal`} />
            </>
          )}
          <Line k={`Phase: ${PHASES[t.phase]?.label}`} v={`${t.adj >= 0 ? '+' : ''}${Math.round(t.adj * 100)}%`} />
          {t.day ? (
            <>
              <Line k="Plain daily target" v={`${fmt(t.baseKcal)} kcal`} />
              <Line k={`${dayName(today)}: ${DAY_KINDS[t.day.kind].label.toLowerCase()}${t.day.burn ? `, about ${fmt(t.day.burn)} kcal burned` : ''}`} v={`${t.day.delta >= 0 ? '+' : '−'}${fmt(Math.abs(t.day.delta))} kcal`} />
              <Line k="The day's target" v={`${fmt(t.kcal)} kcal`} strong />
            </>
          ) : (
            <Line k="Daily target" v={`${fmt(t.kcal)} kcal`} strong />
          )}
          <Line k={`Protein: ${state.profile.proteinPerLb} g per lb of ${fmt(t.weight, 1)} lbs`} v={`${t.protein} g`} />
          <Line k="Fat: 27% of calories (at least 0.3 g/lb), steady every day" v={`${t.fat} g`} />
          <Line k="Carbs: the rest" v={`${t.carbs} g`} />
          <p className="pt-2 text-foot text-label2">Weight comes from your latest weigh-in. Change age, height, activity and protein in Settings (gear on Home).</p>
          <LearnedSection />
          <AdaptiveSection t={t} />
        </div>
      </Sheet>
    </Card>
  );
}

// Moves the whole Fuel screen to another day: log what you forgot, or plan ahead.
function DayPager({ day, now, onChange }) {
  const isToday = day === now;
  const ahead = addDays(now, 14);
  return (
    <div className={`mb-3 flex items-center rounded-full ${isToday ? 'bg-pill' : 'bg-ember/15 ring-1 ring-inset ring-ember/40'}`}>
      <IconBtn icon={ChevronLeft} label="Day before" filled={false} onClick={() => onChange(addDays(day, -1))} />
      <label className="relative flex min-h-[44px] flex-1 items-center justify-center text-sub font-semibold">
        {dayName(day)}
        <input type="date" aria-label="Pick a day to log food on" value={day} max={ahead} onChange={(e) => e.target.value && onChange(e.target.value > ahead ? ahead : e.target.value)} onClick={(e) => e.currentTarget.showPicker?.()} className="absolute inset-0 h-full w-full cursor-pointer opacity-0" />
      </label>
      {!isToday && (
        <button type="button" onClick={() => onChange(now)} className="min-h-[44px] px-2 text-foot font-semibold text-signal">
          Back to today
        </button>
      )}
      <IconBtn icon={ChevronRight} label="Day after" filled={false} disabled={day >= ahead} className="disabled:opacity-30" onClick={() => onChange(addDays(day, 1))} />
    </div>
  );
}

// "Rest day: 2,330 target" under the calorie bar, with what changes it.
function DayTarget({ t, onInfo, isToday }) {
  const d = t.day;
  const kind = DAY_KINDS[d.kind];
  let note;
  if (d.kind === 'rest') note = !isToday ? 'No workout was logged, so the target sat a little lower.' : d.ifTrain > t.kcal ? `Work out today and it goes up to about ${fmt(d.ifTrain)}.` : 'No workout logged yet today.';
  else if (d.kind === 'active') note = `Your Watch shows an active day, so you get ${fmt(Math.max(0, d.delta))} more than a rest day would.`;
  else note = `Your training earned you ${fmt(Math.max(0, d.delta))} kcal more than your plain target. Fuel it.`;
  if (d.floored) note = `${note} Kept at your safe minimum.`;
  return (
    <button type="button" onClick={onInfo} className="mt-3 flex w-full items-start gap-2.5 rounded-2xl bg-pill px-3.5 py-2.5 text-left" aria-label={`${kind.label}: ${fmt(t.kcal)} calorie target. ${note}`}>
      <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: kind.color }} />
      <span className="min-w-0 flex-1">
        <span className="block font-round text-sub font-semibold tabular-nums">
          {kind.label}: {fmt(t.kcal)} target
          {d.delta !== 0 && <span className="ml-1.5 text-foot font-normal text-label2">({d.delta > 0 ? '+' : '−'}{fmt(Math.abs(d.delta))})</span>}
        </span>
        <span className="block text-foot text-label2">{note}</span>
      </span>
    </button>
  );
}

// Inside "How your targets are set": the on/off switch and the last 7 days.
function AdaptiveSection({ t }) {
  const { state, updateMasterState } = useStore();
  const on = state.settings.adaptiveCalories !== false;
  const today = todayKey();
  const week = useMemo(() => (on ? Array.from({ length: 7 }, (_, i) => addDays(today, i - 6)).map((k) => ({ k, t: targets(state, k) })) : []), [state, on, today]);
  return (
    <div className="pt-3">
      <div className="flex items-center justify-between gap-3 rounded-2xl bg-pill pl-3.5">
        <span className="py-2">
          <span className="block text-sub font-semibold">Match calories to my day</span>
          <span className="block text-foot text-label2">Less on rest days, more on training days</span>
        </span>
        <Toggle checked={on} label="Match calories to my day" onChange={(v) => updateMasterState((d) => { d.settings.adaptiveCalories = v; })} />
      </div>
      {on && (
        <>
          <div className="mt-2 space-y-1">
            {week.map(({ k, t: x }) => (
              <div key={k} className="flex items-center gap-2.5 rounded-xl px-3 py-1.5">
                <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: DAY_KINDS[x.day.kind].color }} />
                <span className="w-24 shrink-0 text-foot text-label2">{k === today ? 'Today' : fmtDay(k)}</span>
                <span className="flex-1 text-foot">{DAY_KINDS[x.day.kind].label}</span>
                <span className="font-round text-foot tabular-nums">{fmt(x.kcal)}</span>
              </div>
            ))}
          </div>
          <p className="pt-2 text-foot text-label2">
            {t.learned ? 'Your learned number includes' : 'Your activity level assumes'} about {fmt(t.day.typical)} kcal of exercise a day. APEX takes that out and adds back what you really did: logged workouts and runs, or your Watch&rsquo;s active calories above a normal rest day (whichever is bigger). Protein and fat stay the same; carbs move. A rest day never drops more than 15%, and the target never goes under {fmt(t.day.floor)} kcal.
          </p>
        </>
      )}
    </div>
  );
}

// What you really burn, learned from your own food log and weigh-ins, next to
// what the formula guesses. Off until you switch it on.
function LearnedSection() {
  const { state, updateMasterState } = useStore();
  const L = useMemo(() => learnedBurn(state), [state]);
  const on = !!state.settings.learnedFrom;
  const set = (v) => {
    updateMasterState((d) => {
      d.settings.learnedFrom = v ? todayKey() : null;
    });
    toast(v ? (L.ready ? `Targets now use ${fmt(L.tdee)}, what you really burn` : 'On. It takes over as soon as there’s enough to go on') : 'Back to the formula');
  };
  const diff = L.ready ? Math.round((L.tdee - L.formula) / 10) * 10 : 0;
  const trend = !L.ready ? '' : Math.abs(L.perWeek) < 0.15 ? 'your weight held steady' : `you ${L.perWeek < 0 ? 'lost' : 'gained'} about ${Math.abs(L.perWeek)} lb a week`;
  return (
    <div className="pt-3">
      <div className="rounded-2xl bg-pill">
        <div className="flex items-center justify-between gap-3 pl-3.5">
          <span className="py-2">
            <span className="block text-sub font-semibold">Learn what I really burn</span>
            <span className="block text-foot text-label2">From your food log and weigh-ins</span>
          </span>
          <Toggle checked={on} label="Learn what I really burn" onChange={set} />
        </div>
        {L.ready ? (
          <div className="px-3.5 pb-3">
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-xl bg-vital/10 p-2.5">
                <p className="text-cap text-label2">You really burn</p>
                <p className="font-round text-[24px] font-bold tabular-nums text-vital">{fmt(L.tdee)}</p>
              </div>
              <div className="rounded-xl bg-white/[0.05] p-2.5">
                <p className="text-cap text-label2">The formula says</p>
                <p className="font-round text-[24px] font-bold tabular-nums">{fmt(L.formula)}</p>
              </div>
            </div>
            <p className="mt-2 text-foot text-label2">
              You averaged {fmt(L.eaten)} kcal over {L.foodDays} logged days and {trend}. {Math.abs(diff) < 60 ? 'The formula has you about right.' : `So you burn about ${fmt(Math.abs(diff))} ${diff > 0 ? 'more' : 'less'} than the formula thinks.`} {on ? 'It updates every Monday.' : 'Switch it on to use it for your targets.'}
            </p>
          </div>
        ) : (
          <div className="px-3.5 pb-3">
            <ProgressBar value={Math.min(L.foodDays / LEARN.foodDays, 1) + Math.min(L.weighIns / LEARN.weighIns, 1)} max={2} color="#30D158" height={6} label="How close it is to knowing" />
            <p className="mt-2 text-foot text-label2">
              Over the last four full weeks: {Math.min(L.foodDays, LEARN.foodDays)} of {LEARN.foodDays} well-logged days and {Math.min(L.weighIns, LEARN.weighIns)} of {LEARN.weighIns} weigh-ins{L.weighIns >= LEARN.weighIns && L.span < LEARN.span ? ', but the weigh-ins need to cover two weeks' : ''}. Until then the formula stays in charge.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function Line({ k, v, strong }) {
  return (
    <div className={`flex justify-between gap-3 rounded-xl bg-pill px-3 py-2 ${strong ? 'font-semibold' : ''}`}>
      <span className="text-label2">{k}</span>
      <span className="shrink-0 font-round tabular-nums">{v}</span>
    </div>
  );
}
