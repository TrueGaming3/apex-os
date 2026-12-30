// What food costs, from prices you type in while shopping. state.prices maps a
// grocery key to { name, price, qty, unit, pack, at }: "$5.49 for 12 oz". Costs
// use only the part of the package a recipe needs, and say when prices are missing.
import { groceryKey } from './kitchen.js';
import { basicsOf, convertFor, isStaple, pantryMatches } from './pantry.js';
import { ingredientOz } from './portions.js';
import { foodFacts, gramsOf } from './swaps.js';

export const money = (n) => `$${(Math.round(n * 100) / 100).toFixed(2)}`;

export function savePrice(d, name, { price, qty = 1, unit = 'package', pack = null }) {
  const key = groceryKey(name);
  if (!key) return;
  d.prices = d.prices || {};
  if (!(price > 0)) {
    delete d.prices[key];
    return;
  }
  d.prices[key] = { name: name.trim(), price: Math.round(price * 100) / 100, qty: qty > 0 ? qty : 1, unit: unit || '', pack: pack || null, at: new Date().toISOString() };
}

export function findPrice(state, name = '') {
  const all = state.prices || {};
  return all[groceryKey(name)] || Object.values(all).find((x) => pantryMatches({ item: x.name }, name)) || null;
}

// What an amount of an ingredient costs, or null when the price's size and the
// recipe's amount can't be compared.
export function amountCost(entry, ing, qty) {
  if (!entry || qty == null) return null;
  const p = { item: entry.name, pack: entry.pack };
  let n = convertFor(p, qty, ing.unit || '', entry.unit || '');
  if (n == null) {
    const facts = foodFacts(ing.item);
    const packG = entry.unit === 'package' && entry.pack && ['g', 'oz', 'lb'].includes(entry.pack.unit) ? gramsOf(null, entry.pack.qty, entry.pack.unit) : gramsOf(facts, entry.qty, entry.unit || '');
    const need = gramsOf(facts, qty, ing.unit || '');
    if (need && packG) return (need / packG) * entry.price * (entry.unit === 'package' ? 1 / entry.qty : 1);
    const a = ingredientOz(qty, ing.unit || '', ing.item);
    const b = ingredientOz(entry.qty, entry.unit || '', entry.name);
    return a && b ? (a / b) * entry.price : null;
  }
  return (n / entry.qty) * entry.price;
}

// { perServing, priced, total, missing: [ingredient] } for a recipe. Basics
// (salt, oil...) and "to taste" amounts don't count unless they have a price.
export function recipeCost(state, r) {
  const basics = basicsOf(state);
  let sum = 0;
  let priced = 0;
  const missing = [];
  for (const ing of r.ingredients || []) {
    const c = amountCost(findPrice(state, ing.item), ing, ing.qty);
    if (c != null) {
      sum += c;
      priced++;
    } else if (!isStaple(ing, basics) && ing.qty != null) missing.push(ing);
  }
  return { perServing: sum / (r.servings || 1), priced, total: priced + missing.length, missing };
}
