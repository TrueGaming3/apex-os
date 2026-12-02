// Alcohol: drinks are saved as ordinary food log items (so their calories count
// toward the day's total everywhere: Fuel, CSV, insights) with one extra field:
//   alcohol: { type, oz, abv, std }
// oz = volume of one serving in US fluid ounces, abv = % alcohol by volume,
// std = US standard drinks in one serving (14 g of pure alcohol).
// Older food items have no `alcohol` field and are simply food.
import { lastNDays, todayKey, uid, timeNow } from './util.js';

export const ML_PER_OZ = 29.5735;
const ETHANOL_G_PER_ML = 0.789;
const STD_G = 14;

export const DRINK_TYPES = {
  beer: { label: 'Beer', oz: 12, abv: 5, c: 13, emoji: '🍺' },
  light: { label: 'Light beer', oz: 12, abv: 4.2, c: 5, emoji: '🍺' },
  wine: { label: 'Wine', oz: 5, abv: 12.5, c: 4, emoji: '🍷' },
  spirit: { label: 'Spirit', oz: 1.5, abv: 40, c: 0, emoji: '🥃' },
  cocktail: { label: 'Cocktail', oz: 6, abv: 13, c: 15, emoji: '🍸' },
  seltzer: { label: 'Hard seltzer', oz: 12, abv: 5, c: 2, emoji: '🫧' },
  cider: { label: 'Cider', oz: 12, abv: 5, c: 20, emoji: '🍏' },
  other: { label: 'Other', oz: 12, abv: 5, c: 10, emoji: '🍹' },
};
export const DRINK_TYPE_KEYS = Object.keys(DRINK_TYPES);

// One-tap drinks on the Fuel screen.
export const DRINK_PRESETS = [
  { name: 'Beer', type: 'beer', oz: 12, abv: 5 },
  { name: 'Light beer', type: 'light', oz: 12, abv: 4.2 },
  { name: 'Glass of wine', type: 'wine', oz: 5, abv: 12.5 },
  { name: 'Shot', type: 'spirit', oz: 1.5, abv: 40 },
  { name: 'Mixed drink', type: 'cocktail', oz: 8, abv: 7.5, c: 22 },
  { name: 'Hard seltzer', type: 'seltzer', oz: 12, abv: 5 },
];

const r1 = (n) => Math.round(n * 10) / 10;
const pos = (n) => (Number.isFinite(Number(n)) && Number(n) > 0 ? Number(n) : 0);

export const ethanolGrams = (oz, abv) => pos(oz) * ML_PER_OZ * (pos(abv) / 100) * ETHANOL_G_PER_ML;
export const stdDrinks = (oz, abv) => r1(ethanolGrams(oz, abv) / STD_G);

// Calories: 7 per gram of alcohol plus 4 per gram of carbs (sugar in the drink).
export function estimateKcal({ oz, abv, c = 0 }) {
  return Math.round(ethanolGrams(oz, abv) * 7 + pos(c) * 4);
}

export const guessType = (name = '', abv = 0) => {
  const n = name.toLowerCase();
  if (/seltzer|white claw|truly|high noon/.test(n)) return 'seltzer';
  if (/cider/.test(n)) return 'cider';
  if (/light|lite|ultra|\bmich/.test(n) && /beer|lager|lite|light|ultra/.test(n)) return 'light';
  if (/beer|lager|ipa|ale\b|stout|porter|pilsner|bud|coors|corona|modelo|heineken|guinness/.test(n)) return 'beer';
  if (/wine|merlot|cabernet|chardonnay|pinot|rosé|rose|prosecco|champagne|sauvignon|riesling|malbec|zinfandel|sangria/.test(n)) return 'wine';
  if (/vodka|whisk|bourbon|tequila|rum\b|gin\b|scotch|shot|mezcal|brandy|cognac|liqueur/.test(n) && !/and|&|\+|with/.test(n)) return 'spirit';
  if (/margarita|mojito|martini|cocktail|daiquiri|old fashioned|negroni|spritz|mule|paloma|cosmo|long island|and coke|& coke|tonic|soda/.test(n)) return 'cocktail';
  const a = pos(abv);
  if (a >= 25) return 'spirit';
  if (a >= 9 && a < 16) return 'wine';
  return a ? 'beer' : 'other';
};

export const isDrink = (item) => !!item?.alcohol;

// Builds a food-log item for a drink. kcal and c are estimated when missing.
export function makeDrink({ name, type, oz, abv, kcal, c, qty = 1, source = 'manual', portion, time } = {}) {
  const t = DRINK_TYPES[type] ? type : guessType(name, abv);
  const base = DRINK_TYPES[t];
  const vOz = pos(oz) || base.oz;
  const vAbv = abv == null || abv === '' ? base.abv : Math.max(0, Math.min(96, Number(abv) || 0));
  const carbs = c == null || c === '' ? Math.round(base.c * (vOz / base.oz)) : Math.round(pos(c));
  const cal = pos(kcal) ? Math.round(kcal) : estimateKcal({ oz: vOz, abv: vAbv, c: carbs });
  return {
    id: uid(),
    time: time || timeNow(),
    name: (name || base.label).trim(),
    portion: portion || `${r1(vOz)} oz, ${r1(vAbv)}%`,
    kcal: cal,
    p: 0,
    c: carbs,
    f: 0,
    qty: pos(qty) || 1,
    grade: null,
    source,
    alcohol: { type: t, oz: r1(vOz), abv: r1(vAbv), std: stdDrinks(vOz, vAbv) },
  };
}

const itemStd = (it) => (Number(it.alcohol?.std) || 0) * (it.qty ?? 1);

export function alcoholOn(day) {
  const drinks = (day?.food || []).filter(isDrink);
  return {
    drinks,
    std: r1(drinks.reduce((a, it) => a + itemStd(it), 0)),
    kcal: Math.round(drinks.reduce((a, it) => a + (Number(it.kcal) || 0) * (it.qty ?? 1), 0)),
  };
}

// Standard drinks over the last 7 days including today.
export function alcoholWeek(state, end = todayKey()) {
  const days = lastNDays(7, end).map((k) => ({ key: k, ...alcoholOn(state.days?.[k]) }));
  return { days, std: r1(days.reduce((a, d) => a + d.std, 0)), kcal: days.reduce((a, d) => a + d.kcal, 0), dry: days.filter((d) => !d.std).length };
}

// US guideline: up to 14 a week for men, 7 for women, unless set by hand.
export const drinkLimit = (state) => {
  const v = Number(state.profile?.drinkLimit);
  if (state.profile?.drinkLimit != null && Number.isFinite(v) && v >= 0) return v;
  return state.profile?.sex === 'female' ? 7 : 14;
};

export const fmtDrinks = (n) => `${r1(n)} ${r1(n) === 1 ? 'drink' : 'drinks'}`;
export const drinkLine = (it) => {
  const a = it.alcohol || {};
  return `${a.oz} oz, ${a.abv}%, ${fmtDrinks((a.std || 0) * (it.qty ?? 1))}`;
};

// A barcode product (lib/pantry.js toProduct) as a drink. Label calories are
// used when they're per serving; otherwise they're estimated from size and %.
export function drinkFromProduct(pr, qty = 1) {
  const n = pr.nutrition;
  const name = pr.brand && !pr.name.toLowerCase().includes(pr.brand.toLowerCase()) ? `${pr.name} (${pr.brand})` : pr.name;
  const type = guessType(`${pr.name} ${pr.item || ''}`, pr.drink.abv);
  const oz = pr.drink.oz || DRINK_TYPES[type].oz;
  const perServing = n && n.basis === 'serving' && n.kcal > 0 && pr.drink.oz;
  return makeDrink({ name, type, oz, abv: pr.drink.abv, kcal: perServing ? n.kcal : null, c: perServing ? n.c : null, qty, source: 'barcode' });
}
