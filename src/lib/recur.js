// Repeating schedules, used by tasks, upkeep and dates. A repeat looks like
// { every: 2, unit: 'week', days: [1, 3], dom: null, from: 'due' }.
// days are 0 (Sunday) to 6 (Saturday). from 'done' counts from the day you
// finish instead of the day it was due.
import { addDays, dateKey, daysBetween, parseKey, weekStartKey } from './util.js';

export const DOW_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const dowOf = (key) => parseKey(key).getDay();

const lastDom = (y, m) => new Date(y, m + 1, 0).getDate();

// Same day n months later, pulled back to the last day of a short month.
export function addMonths(key, n, dom = null) {
  const d = parseKey(key);
  const want = dom || d.getDate();
  const y = d.getFullYear();
  const m = d.getMonth() + n;
  const base = new Date(y, m, 1);
  return dateKey(new Date(base.getFullYear(), base.getMonth(), Math.min(want, lastDom(base.getFullYear(), base.getMonth()))));
}

// The next time a repeat happens, strictly after `fromKey`.
export function nextDate(repeat, fromKey) {
  if (!repeat) return null;
  const every = Math.max(1, Math.round(repeat.every || 1));
  if (repeat.unit === 'day') return addDays(fromKey, every);
  if (repeat.unit === 'week') {
    const days = repeat.days?.length ? repeat.days : [dowOf(fromKey)];
    const ws = weekStartKey(fromKey);
    for (let i = 1; i <= 7 * every + 7; i++) {
      const k = addDays(fromKey, i);
      const weeks = Math.round(daysBetween(ws, weekStartKey(k)) / 7);
      if (weeks % every === 0 && days.includes(dowOf(k))) return k;
    }
    return addDays(fromKey, 7 * every);
  }
  if (repeat.unit === 'month') {
    const dom = repeat.dom || parseKey(fromKey).getDate();
    // Later this month still counts when the day hasn't come yet.
    const sameMonth = addMonths(fromKey, 0, dom);
    if (repeat.dom && sameMonth > fromKey) return sameMonth;
    return addMonths(fromKey, every, dom);
  }
  if (repeat.unit === 'year') return addMonths(fromKey, 12 * every, repeat.dom || null);
  return addDays(fromKey, every);
}

// The first date on or after `fromKey` that fits the repeat.
export function firstDate(repeat, fromKey) {
  if (!repeat) return fromKey;
  if (repeat.unit === 'week' && repeat.days?.length) {
    for (let i = 0; i < 7; i++) {
      const k = addDays(fromKey, i);
      if (repeat.days.includes(dowOf(k))) return k;
    }
  }
  if (repeat.unit === 'month' && repeat.dom) {
    const same = addMonths(fromKey, 0, repeat.dom);
    return same >= fromKey ? same : addMonths(fromKey, 1, repeat.dom);
  }
  return fromKey;
}

const UNIT_WORD = { day: ['day', 'days'], week: ['week', 'weeks'], month: ['month', 'months'], year: ['year', 'years'] };

export const ordinal = (n) => {
  const t = n % 100;
  if (t >= 11 && t <= 13) return `${n}th`;
  return `${n}${{ 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] || 'th'}`;
};

export function describeRepeat(r) {
  if (!r) return 'Doesn’t repeat';
  const every = Math.max(1, r.every || 1);
  if (r.unit === 'week' && r.days?.length) {
    const key = [...r.days].sort().join('');
    const names = key === '12345' ? 'weekday' : key === '06' ? 'weekend day' : [...r.days].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map((d) => DOW_SHORT[d]).join(', ');
    return every === 1 ? `Every ${names}` : `Every ${every} weeks on ${names}`;
  }
  const word = UNIT_WORD[r.unit] || UNIT_WORD.day;
  const base = every === 1 ? `Every ${word[0]}` : `Every ${every} ${word[1]}`;
  const tail = r.unit === 'month' && r.dom ? ` on the ${ordinal(r.dom)}` : '';
  return base + tail + (r.from === 'done' ? ', counted from when you finish' : '');
}

// Turns "every N units" into days, for condition bars.
export const spanDays = (every, unit) => Math.max(1, Math.round((every || 1) * ({ day: 1, week: 7, month: 30.4, year: 365 }[unit] || 1)));
