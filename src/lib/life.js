// Upkeep, medicine, people, dates, fasting and sleep rules.
import { addDays, dateKey, daysBetween, parseKey, timeNow, todayKey, avg, lastNDays } from './util.js';
import { addMonths, spanDays } from './recur.js';

// ---------- upkeep ----------

export const UPKEEP_AREAS = [
  { value: 'home', label: 'Home' },
  { value: 'car', label: 'Car' },
  { value: 'plant', label: 'Plants' },
  { value: 'pet', label: 'Pets' },
  { value: 'self', label: 'Personal' },
];

export const UPKEEP_TEMPLATES = {
  home: [['Vacuum floors', 1, 'week'], ['Clean the bathroom', 1, 'week'], ['Change bed sheets', 2, 'week'], ['Clean out the fridge', 1, 'month'], ['Change the AC filter', 3, 'month'], ['Test smoke alarms', 6, 'month'], ['Clean the dryer vent', 1, 'year'], ['Take out the trash', 1, 'week'], ['Wipe kitchen counters', 1, 'day'], ['Mop floors', 2, 'week']],
  car: [['Check tire pressure', 1, 'month'], ['Oil change', 6, 'month'], ['Rotate tires', 6, 'month'], ['Replace wiper blades', 1, 'year'], ['Wash the car', 1, 'month'], ['Replace cabin air filter', 1, 'year']],
  plant: [['Water houseplants', 1, 'week'], ['Fertilize plants', 1, 'month'], ['Dust the leaves', 1, 'month'], ['Repot plants', 1, 'year']],
  pet: [['Clean the litter box', 1, 'day'], ['Flea and tick treatment', 1, 'month'], ['Trim nails', 1, 'month'], ['Wash the pet bed', 2, 'week'], ['Vet checkup', 1, 'year']],
  self: [['Haircut', 1, 'month'], ['Dentist checkup', 6, 'month'], ['Replace toothbrush', 3, 'month'], ['Eye exam', 1, 'year'], ['Back up the phone', 1, 'month']],
};

// 0 = just done, 1 = due now, above 1 = overdue.
export function upkeepStatus(u, today = todayKey()) {
  const span = spanDays(u.every, u.unit);
  const last = u.history?.[0] || u.start || today;
  const since = Math.max(0, daysBetween(last, today));
  const next = u.snooze && u.snooze > today ? u.snooze : u.unit === 'month' ? addMonths(last, u.every) : u.unit === 'year' ? addMonths(last, 12 * u.every) : addDays(last, span);
  const left = daysBetween(today, next);
  const never = !u.history?.length;
  return { pct: Math.min(1.5, since / span), left, next, never, text: left < 0 ? `${-left} ${left === -1 ? 'day' : 'days'} overdue` : left === 0 ? 'Due today' : left === 1 ? 'Due tomorrow' : `Due in ${left} days` };
}

// ---------- medicine ----------

export const SLOTS = [
  { value: 'morning', label: 'Morning', time: '08:00' },
  { value: 'noon', label: 'Midday', time: '12:00' },
  { value: 'evening', label: 'Evening', time: '18:00' },
  { value: 'bed', label: 'Bedtime', time: '22:00' },
];

export const medDue = (m, key = todayKey()) => !m.archived && !m.asNeeded && (!m.days?.length || m.days.includes(parseKey(key).getDay())) && (!m.start || m.start <= key);

export function dosesOn(state, key = todayKey()) {
  const taken = state.days[key]?.meds || {};
  return (state.meds || []).filter((m) => medDue(m, key)).flatMap((m) => m.slots.map((slot) => ({ m, slot, id: `${m.id}:${slot}`, at: taken[`${m.id}:${slot}`] || null })));
}

export const dosesPerDay = (m) => (m.asNeeded ? 0 : (m.slots.length * (m.days?.length || 7)) / 7) * (m.pillsPerDose || 1);

export function refill(m) {
  if (m.left == null) return null;
  const per = dosesPerDay(m);
  const days = per ? Math.floor(m.left / per) : null;
  return { left: m.left, days, low: days != null ? days <= 7 : m.left <= 5 };
}

// Share of doses taken over the last n days (days before the medicine was added don't count).
export function adherence(state, m, n = 14) {
  let due = 0;
  let took = 0;
  for (const k of lastNDays(n, addDays(todayKey(), -1))) {
    if (!medDue(m, k)) continue;
    for (const s of m.slots) {
      due++;
      if (state.days[k]?.meds?.[`${m.id}:${s}`]) took++;
    }
  }
  return due ? { due, took, pct: took / due } : null;
}

export function toggleDose(day, med, id) {
  const per = med.pillsPerDose || 1;
  if (day.meds[id]) {
    delete day.meds[id];
    if (med.left != null) med.left += per;
  } else {
    day.meds[id] = timeNow();
    if (med.left != null) med.left = Math.max(0, med.left - per);
  }
}

// ---------- people & dates ----------

// Next time a month/day comes around. Feb 29 falls back to Feb 28.
export function nextYearly(key, today = todayKey()) {
  const d = parseKey(key);
  for (let y = Number(today.slice(0, 4)); ; y++) {
    const last = new Date(y, d.getMonth() + 1, 0).getDate();
    const k = dateKey(new Date(y, d.getMonth(), Math.min(d.getDate(), last)));
    if (k >= today) return { date: k, years: y - d.getFullYear(), days: daysBetween(today, k) };
  }
}

export function reachOut(p, today = todayKey()) {
  if (!p.everyDays) return null;
  const due = addDays(p.lastContact || (p.createdAt ? dateKey(new Date(p.createdAt)) : today), p.everyDays);
  return { due, days: daysBetween(today, due) };
}

export function upcomingDates(state, within = 60, today = todayKey()) {
  const out = [];
  for (const p of state.people || []) {
    if (!p.birthday) continue;
    const n = nextYearly(p.birthday, today);
    if (n.days <= within) out.push({ id: `b-${p.id}`, title: `${p.name}’s birthday`, sub: p.birthYearKnown && n.years > 0 ? `Turns ${n.years}` : '', date: n.date, days: n.days, kind: 'birthday', person: p });
  }
  for (const x of state.dates || []) {
    const n = x.yearly ? nextYearly(x.date, today) : { date: x.date, days: daysBetween(today, x.date) };
    if (n.days >= 0 && n.days <= within) out.push({ id: x.id, title: x.title, sub: x.kind === 'renewal' ? 'Renewal' : '', date: n.date, days: n.days, kind: x.kind, item: x });
  }
  return out.sort((a, b) => a.days - b.days);
}

export const daysText = (n) => (n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : n < 0 ? `${-n}d ago` : `${n} days`);

// ---------- sleep ----------

export function sleepDebt(state, n = 14) {
  const goal = state.profile.sleepGoal || 7.5;
  const xs = lastNDays(n).map((k) => state.days[k]?.sleep).filter((v) => v != null);
  if (xs.length < 3) return { nights: xs.length, debt: null };
  return { nights: xs.length, avg: avg(xs), debt: Math.max(0, Math.round(xs.reduce((a, v) => a + (goal - v), 0) * 10) / 10) };
}

const toMin = (t) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
const fromMin = (m) => {
  const x = ((Math.round(m) % 1440) + 1440) % 1440;
  return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`;
};

// Counts back from your wake time, allowing 15 minutes to fall asleep.
export function bedtimePlan(profile) {
  const bed = toMin(profile.wakeTime || '07:00') - (profile.sleepGoal || 7.5) * 60 - 15;
  return { bed: fromMin(bed), windDown: fromMin(bed - 45), screens: fromMin(bed - 60), caffeine: fromMin(bed - 9 * 60), wake: profile.wakeTime || '07:00' };
}

// ---------- what needs you today (Home) ----------

export function todayNeeds(state, today = todayKey()) {
  const m = state.settings.enabledModules;
  const out = [];
  if (m.medsTracker) {
    const now = timeNow();
    for (const d of dosesOn(state, today)) if (!d.at && SLOTS.find((s) => s.value === d.slot).time <= now) out.push({ kind: 'dose', id: d.id, title: d.m.name, sub: `${SLOTS.find((s) => s.value === d.slot).label}${d.m.dose ? `, ${d.m.dose}` : ''}`, dose: d });
    for (const x of state.meds) if (!x.archived && refill(x)?.low) out.push({ kind: 'refill', id: `r-${x.id}`, title: `Refill ${x.name}`, sub: `${x.left} left` });
  }
  if (m.homeUpkeep) for (const u of state.upkeep) if (!u.paused) { const s = upkeepStatus(u, today); if (s.left <= 0) out.push({ kind: 'upkeep', id: u.id, title: u.title, sub: s.text, urgency: s.pct }); }
  if (m.peopleDates) {
    for (const d of upcomingDates(state, 7, today)) out.push({ kind: 'date', id: d.id, title: d.title, sub: daysText(d.days), birthday: d.kind === 'birthday' });
    for (const p of state.people) { const r = reachOut(p, today); if (r && r.days <= 0) out.push({ kind: 'reach', id: p.id, title: `Reach out to ${p.name}`, sub: r.days < 0 ? `${-r.days} days past your plan` : 'Due today' }); }
  }
  return out;
}
