// Autopilot: the small things APEX takes care of without being asked.
//
// Two kinds of rules:
// - "auto" rules change saved data on their own when the app opens (and every
//   so often while it's open). Each change is logged with a small undo recipe.
// - "tip" rules never change anything by themselves. They become cards on Home
//   ("APEX noticed") with one-tap actions.
// Every rule can be switched off in Settings › Autopilot (autopilot.off[key]).
// Rules must be idempotent: running them twice in a row changes nothing more.
import { addDays, avg, daysBetween, lastNDays, parseKey, sum, timeNow, todayKey, uid, weekStartKey } from './util.js';
import { nextDate } from './recur.js';
import { makeTask, loadMinutes } from './tasks.js';
import { addIngredientsToGrocery, groceryKey, guessAisle, isOut } from './kitchen.js';
import { basicsOf, findInPantry, makePantryItem, missingStaples, restock, shopSkipShared, usablePantry, isStaple, isStapleItem } from './pantry.js';
import { dosesOn, refill, upcomingDates, nextYearly, sleepDebt, bedtimePlan, upkeepStatus, SLOTS } from './life.js';
import { findRecipe, isLibraryId, myRecipes } from './recipes.js';
import { nudge as gameNudge } from './game.js';
import { easeOn } from './ease.js';
import { emptyDay } from '../state/defaults.js';
import { alcoholOn, alcoholWeek, drinkLimit, isDrink } from './alcohol.js';
import { activeHabits, dayTotals, goalProgress, habitDue, habitStatus, habitStreak, readiness, streak, targets, tasksOn, workoutsOn, finishedWorkouts } from '../state/derive.js';

export const APKEY = 'autopilot';

// The full list, in the order shown in Settings. kind: auto | tip.
export const RULES = [
  // ---------- plan ----------
  ['rollover', 'plan', 'auto', 'Unfinished tasks move to today', 'Anything left from earlier days moves to today. Tasks with no date stay in Someday.'],
  ['repeatSkip', 'plan', 'auto', 'Missed repeats don’t pile up', 'If you missed a repeating task more than once, you get one copy today, not a backlog.'],
  ['staleTask', 'plan', 'tip', 'Flag tasks you keep pushing', 'After a task moves 3 times, APEX asks: Someday, break it down, or let it go.'],
  ['gameNudge', 'plan', 'tip', 'Evening quest nudge', 'In Game mode, after 6 PM: which quests are left and what you lose if you skip them.'],
  ['top3', 'plan', 'tip', 'Pick my top 3', 'In the morning with nothing starred, one tap stars the 3 that matter most.'],
  ['weeklyReview', 'plan', 'auto', 'Weekly review task', 'Adds “Weekly review” to Sunday’s plan.'],
  ['oldInbox', 'plan', 'tip', 'Old inbox nudge', 'Reminds you when inbox items are more than 3 days old.'],
  ['overbooked', 'plan', 'tip', 'Overbooked day', 'When today holds more than your planned hours, one tap moves the extras to tomorrow.'],
  ['wrapUp', 'plan', 'tip', 'Evening wrap-up', 'After 7 PM, one tap moves what’s left to tomorrow.'],
  ['goalBehind', 'plan', 'tip', 'Goal running behind', 'Warns you 3 days before a goal ends if it’s under 70%.'],
  ['summary', 'plan', 'tip', 'Today in one line', 'A short summary of your day under the greeting.'],
  // ---------- food ----------
  ['staples', 'food', 'auto', 'Restock staples', 'Always-in-stock items you run out of go on the grocery list.'],
  ['planShop', 'food', 'auto', 'Shop for planned meals', 'Meals you plan for the next week add their missing ingredients to groceries, skipping what’s in the pantry.'],
  ['groceryMerge', 'food', 'auto', 'Merge duplicate groceries', 'Two lines for the same thing become one.'],
  ['boughtToPantry', 'food', 'auto', 'Bought items go to the pantry', 'Groceries you check off move into the pantry after 3 hours (time to undo a mis-tap).'],
  ['oftenBought', 'food', 'tip', 'Suggest new staples', 'Things you’ve bought 3 times get offered as always in stock.'],
  ['autoFavorite', 'food', 'auto', 'Save foods you eat often', 'A food logged 3 times in two weeks becomes a one-tap favorite.'],
  ['usual', 'food', 'tip', 'Log your usual', 'Offers the food you usually log at this time of day.'],
  ['protein', 'food', 'tip', 'Protein catch-up', 'After 5 PM, if you’re 30 g+ short, shows your high-protein favorites.'],
  ['fastEnd', 'food', 'auto', 'Logging food ends a fast', 'If a fast is running for at least an hour, logging food ends it.'],
  ['fastGoal', 'food', 'tip', 'Fasting goal reached', 'Tells you when you’ve hit your fasting goal.'],
  ['useSoon', 'food', 'tip', 'Use it soon', 'Food that expires within 2 days, with a recipe idea.'],
  ['expired', 'food', 'tip', 'Clear expired food', 'One tap removes expired pantry items.'],
  ['tonight', 'food', 'tip', 'Tonight’s dinner', 'Shows what you planned to cook today.'],
  ['thaw', 'food', 'tip', 'Thaw reminder', 'The day before, reminds you to move frozen meat for a planned meal to the fridge.'],
  ['drinkLimit', 'food', 'tip', 'Weekly drink limit', 'Lets you know at 80% of your weekly drink limit and when you go over it.'],
  ['drinkWater', 'food', 'tip', 'Water between drinks', 'After 2 drinks in a day, one tap adds 16 oz of water.'],
  ['planDinners', 'food', 'tip', 'Plan dinners for me', 'When the next 3 days have no meals planned, one tap fills them from what’s in your pantry.'],
  // ---------- body ----------
  ['weighIn', 'body', 'tip', 'Weigh-in reminder', 'In the morning, if you haven’t logged weight in a week.'],
  ['healthSync', 'body', 'tip', 'Sync Apple Health', 'After noon, if no steps or sleep are logged today.'],
  ['workout', 'body', 'tip', 'Time to train', 'After 3 days off when you’re recovered.'],
  ['lowReady', 'body', 'tip', 'Take it easy', 'Recovery ideas when readiness is low.'],
  ['drinkMorning', 'body', 'tip', 'Morning after drinks', 'After 3 or more drinks yesterday: water first, and an easier workout if readiness is low.'],
  ['stall', 'body', 'tip', 'Weight stall', 'On a cut, flags 3 weeks with no change in your average weight.'],
  // ---------- mind ----------
  ['routineNow', 'mind', 'tip', 'Routine at the right time', 'Offers your morning routine before noon and your evening one after 7 PM.'],
  ['streakGuard', 'mind', 'tip', 'Streak guard', 'After 6 PM, says what’s left to keep your streak.'],
  ['struggling', 'mind', 'tip', 'Habit too hard', 'If you’ve missed a habit most of the last two weeks, offers 3 times a week or a pause.'],
  ['crushing', 'mind', 'tip', 'Raise the bar', 'After a 30-day streak on a count habit, offers a 10% higher target.'],
  ['lowMood', 'mind', 'tip', 'Low days', 'After 3 low-mood check-ins in a row, brings up calm tools and someone to talk to.'],
  ['stressed', 'mind', 'tip', 'Stressed today', 'Tagging “Stressed” brings up a 2-minute breathing exercise.'],
  ['sleepDebt', 'mind', 'tip', 'Sleep debt', 'Suggests an earlier bedtime when you’re 4+ hours behind over two weeks.'],
  ['windDown', 'mind', 'tip', 'Wind-down time', 'At your wind-down time, a shortcut to calm sounds and your bedtime plan.'],
  ['backfillMood', 'mind', 'tip', 'Fill in yesterday', 'Missed yesterday’s check-in? Rate it with one tap.'],
  // ---------- life ----------
  ['refillTask', 'life', 'auto', 'Refill task', 'When a medicine runs low, “Refill …” goes on today’s plan once.'],
  ['missedDose', 'life', 'tip', 'Missed a dose?', 'Asks about doses not marked yesterday, and logs them with one tap.'],
  ['giftTask', 'life', 'auto', 'Birthday gift task', 'A week before a birthday, adds “Get something for …”.'],
  ['bdayWish', 'life', 'tip', 'Did you wish them?', 'The day after a birthday, one tap marks that you reached out.'],
  ['renewalTask', 'life', 'auto', 'Renewal task', 'Two weeks before a renewal date, adds “Renew …” to your plan.'],
  ['choreBundle', 'life', 'auto', 'Weekend chores', 'On Thursday and Friday, 2+ overdue chores become one Saturday task with a checklist.'],
  ['bookFinish', 'life', 'auto', 'Finish books', 'A book at its last page is marked finished. The next one on your list is offered.'],
  ['readingSlip', 'life', 'tip', 'Reading nudge', 'When a book hasn’t moved in a week.'],
  ['listReset', 'life', 'auto', 'Reset finished checklists', 'A checklist you finished resets itself the next day.'],
  // ---------- safety ----------
  ['backup', 'safety', 'tip', 'Weekly backup', 'Once a week, one tap saves a backup file (without your API keys).'],
].map(([key, group, kind, label, desc]) => ({ key, group, kind, label, desc }));

export const GROUPS = [
  ['plan', 'Plan'],
  ['food', 'Food'],
  ['body', 'Body'],
  ['mind', 'Mind'],
  ['life', 'Life'],
  ['safety', 'Safety'],
];

export const defaultAutopilot = () => ({ off: {}, dismissed: {}, once: {}, log: [], lastRun: null, bought: {} });

const ap = (s) => s.autopilot || defaultAutopilot();
export const ruleOn = (s, key) => !ap(s).off?.[key];
const modOn = (s, k) => s.settings.enabledModules?.[k] !== false;
const hour = (now) => now.getHours() + now.getMinutes() / 60;
// Library recipes resolve once the library file has loaded (a second after launch).
const recipeById = (s, id) => findRecipe(s, id) || null;
const planned = (s, k) => (s.mealPlan?.[k] || []).map((e) => ({ e, r: recipeById(s, e.recipeId) })).filter((x) => x.r);
const MEAT = /chicken|beef|pork|turkey|steak|salmon|fish|shrimp|tuna|cod|tilapia|sausage|bacon|lamb|ground|mince|thigh|breast/i;

// ---------- the auto rules ----------

// Each returns a list of { text, undo } and changes `d` in place.
const AUTO = {
  repeatSkip(d, { today }) {
    const out = [];
    for (const t of d.tasks) {
      if (t.done || !t.repeat || !t.date || t.date >= today) continue;
      // Count the occurrences you missed; they collapse into one, due today.
      let next = nextDate(t.repeat, t.date);
      let missed = 0;
      while (next && next <= today && missed < 400) {
        missed++;
        next = nextDate(t.repeat, next);
      }
      if (!missed) continue;
      const old = t.date;
      t.due = t.due || old; // the schedule keeps counting from here
      t.date = today;
      out.push({ text: `“${t.title}” had ${missed + 1} missed repeats. Kept just one, due today`, undo: [['taskDate', t.id, old, t.rolled ?? null]] });
    }
    return out;
  },

  rollover(d, { today }) {
    const stale = (t) => t.expires && t.expires < today; // a gift task after the birthday
    const moved = d.tasks.filter((t) => !t.done && t.date && t.date < today && !stale(t));
    if (!moved.length) return [];
    const undo = moved.map((t) => ['taskDate', t.id, t.date, t.rolled ?? null, t.time || null]);
    for (const t of moved) {
      if (t.repeat) t.due = t.due || t.date;
      // A 2 PM appointment from another day isn't at 2 PM today.
      if (t.time) {
        t.missedTime = t.time;
        t.time = null;
      }
      // Days you were easing off don't count as pushing it.
      if (!easeOn(d, t.date)) t.rolled = (t.rolled || 0) + 1;
      t.date = today;
    }
    return [{ text: `Moved ${moved.length} unfinished ${moved.length === 1 ? 'task' : 'tasks'} to today`, undo }];
  },

  weeklyReview(d, { today }) {
    if (!modOn(d, 'existAndGamification')) return [];
    if (parseKey(today).getDay() !== 0) return [];
    const ws = weekStartKey(today);
    const k = `review:${ws}`;
    if (d.autopilot.once[k] || d.reviews?.[ws]?.at) return [];
    d.autopilot.once[k] = today;
    const t = makeTask({ title: 'Weekly review', date: today, minutes: 15, source: 'autopilot', area: '' });
    d.tasks.push(t);
    return [{ text: 'Added “Weekly review” to today', undo: [['remove', 'tasks', t.id], ['once', k]] }];
  },

  staples(d) {
    if (!modOn(d, 'macrosAndMFP')) return [];
    const miss = missingStaples(d);
    const added = [];
    for (const st of miss) if (restock(d, st.name, st.aisle)) added.push(d.grocery[d.grocery.length - 1]);
    if (!added.length) return [];
    return [{ text: `Put ${added.map((g) => g.name).join(', ')} on the grocery list (always in stock)`, undo: added.map((g) => ['remove', 'grocery', g.id]) }];
  },

  planShop(d, { today }) {
    if (!modOn(d, 'macrosAndMFP')) return [];
    const pantry = usablePantry(d.pantry || []);
    // Your basics (salt, butter, oil...) are assumed to be at home, unless you
    // also track one as always in stock, which restocks it separately.
    const skip = shopSkipShared(pantry, basicsOf(d), (ing) => isStaple(ing, basicsOf(d)) && !isStapleItem(d.staples || [], ing.item));
    // Meals already shopped for have first claim on what's in the pantry.
    for (let i = 0; i < 7; i++) for (const { e, r } of planned(d, addDays(today, i))) if (e.shopped && !isOut(r)) for (const ing of r.ingredients || []) if (!ing.have) skip(ing, ing.qty == null ? null : (ing.qty * (e.servings || 1)) / (r.servings || 1));
    const out = [];
    for (let i = 0; i < 7; i++) {
      const k = addDays(today, i);
      for (const { e, r } of planned(d, k)) {
        if (e.shopped || isOut(r)) continue;
        const before = new Map(d.grocery.map((g) => [g.id, { amounts: structuredClone(g.amounts || []), sources: g.sources ? [...g.sources] : null }]));
        addIngredientsToGrocery(d, r.ingredients || [], r.name, (e.servings || 1) / (r.servings || 1), skip);
        e.shopped = true;
        const undo = [['planShopped', k, e.id]];
        for (const g of d.grocery) {
          const b = before.get(g.id);
          if (!b) undo.push(['remove', 'grocery', g.id]);
          else if (JSON.stringify(b.amounts) !== JSON.stringify(g.amounts || [])) undo.push(['groceryBack', g.id, b.amounts, b.sources]);
        }
        out.push({ text: `Added what you need for ${r.name} to groceries`, undo });
      }
    }
    return out;
  },

  groceryMerge(d) {
    const out = [];
    const seen = new Map();
    for (const g of [...d.grocery]) {
      if (g.checked) continue;
      const key = g.key || groceryKey(g.name);
      const first = seen.get(key);
      if (!first) {
        seen.set(key, g);
        continue;
      }
      const prev = { amounts: structuredClone(first.amounts || []), sources: first.sources ? [...first.sources] : null };
      first.amounts = [...(first.amounts || []), ...(g.amounts || [])];
      first.sources = Array.from(new Set([...(first.sources || []), ...(g.sources || (g.source && g.source !== 'manual' ? [g.source] : []))]));
      d.grocery = d.grocery.filter((x) => x.id !== g.id);
      out.push({ text: `Merged two “${first.name}” lines`, undo: [['groceryBack', first.id, prev.amounts, prev.sources], ['restore', 'grocery', g]] });
    }
    return out;
  },

  boughtToPantry(d, { now }) {
    const ready = d.grocery.filter((g) => g.checked && g.checkedAt && now - new Date(g.checkedAt).getTime() > 3 * 36e5);
    if (!ready.length) return [];
    const undo = [];
    for (const g of ready) {
      // Scanned while shopping: already in the pantry, so only the line goes.
      if (g.inPantry) {
        undo.push(['restore', 'grocery', g]);
        continue;
      }
      const a = (g.amounts || []).length === 1 ? g.amounts[0] : null;
      const p = makePantryItem({ name: g.name, item: g.name, qty: a ? Math.round(a.qty * 100) / 100 : null, unit: a ? a.unit : '', aisle: g.aisle || guessAisle(g.name) });
      d.pantry = d.pantry || [];
      d.pantry.unshift(p);
      undo.push(['remove', 'pantry', p.id], ['restore', 'grocery', g]);
    }
    d.grocery = d.grocery.filter((g) => !ready.includes(g));
    const moved = ready.filter((g) => !g.inPantry).length;
    return [{ text: moved ? `Moved ${moved} bought ${moved === 1 ? 'item' : 'items'} into the pantry` : `Cleared ${ready.length} scanned ${ready.length === 1 ? 'item' : 'items'} off the grocery list`, undo }];
  },

  autoFavorite(d, { today }) {
    if (!modOn(d, 'macrosAndMFP')) return [];
    const counts = new Map();
    for (const k of lastNDays(14, today)) {
      for (const f of d.days[k]?.food || []) {
        if (!f.name || !f.kcal || isDrink(f)) continue;
        const key = f.name.trim().toLowerCase();
        const c = counts.get(key) || { n: 0, f };
        c.n++;
        c.f = f;
        counts.set(key, c);
      }
    }
    const out = [];
    for (const [key, { n, f }] of counts) {
      if (n < 3 || d.favorites.some((x) => x.name.trim().toLowerCase() === key) || d.autopilot.once[`fav:${key}`]) continue;
      const fav = { id: uid(), name: f.name, portion: f.portion || '', kcal: f.kcal, p: f.p, c: f.c, f: f.f, grade: f.grade || null, auto: true };
      d.favorites.push(fav);
      d.autopilot.once[`fav:${key}`] = today;
      out.push({ text: `Saved ${f.name} as a favorite (you’ve logged it ${n} times)`, undo: [['remove', 'favorites', fav.id]] });
    }
    return out;
  },

  refillTask(d, { today }) {
    if (!modOn(d, 'medsTracker')) return [];
    const out = [];
    for (const m of d.meds || []) {
      if (m.archived || !refill(m)?.low) continue;
      // Once per refill cycle: the key carries the count it went low at, rounded.
      const k = `refill:${m.id}`;
      if (d.autopilot.once[k] && d.autopilot.once[k] >= addDays(today, -10)) continue;
      if (d.tasks.some((t) => !t.done && t.title === `Refill ${m.name}`)) continue;
      d.autopilot.once[k] = today;
      const t = makeTask({ title: `Refill ${m.name}`, date: today, minutes: 10, area: 'Health', source: 'autopilot' });
      d.tasks.push(t);
      out.push({ text: `Added “Refill ${m.name}” (${m.left} left)`, undo: [['remove', 'tasks', t.id], ['once', k]] });
    }
    return out;
  },

  giftTask(d, { today }) {
    if (!modOn(d, 'peopleDates')) return [];
    const out = [];
    for (const p of d.people || []) {
      if (!p.birthday) continue;
      const n = nextYearly(p.birthday, today);
      if (n.days > 7 || n.days < 2) continue;
      const k = `gift:${p.id}:${n.date.slice(0, 4)}`;
      if (d.autopilot.once[k]) continue;
      d.autopilot.once[k] = today;
      const date = n.days > 4 ? addDays(n.date, -4) : today;
      const t = makeTask({ title: `Get something for ${p.name}’s birthday`, date, minutes: 20, source: 'autopilot', expires: n.date });
      d.tasks.push(t);
      out.push({ text: `${p.name}’s birthday is in ${n.days} days. Added a gift task`, undo: [['remove', 'tasks', t.id], ['once', k]] });
    }
    return out;
  },

  renewalTask(d, { today }) {
    if (!modOn(d, 'peopleDates')) return [];
    const out = [];
    for (const x of d.dates || []) {
      if (x.kind !== 'renewal') continue;
      const n = x.yearly ? nextYearly(x.date, today) : { date: x.date, days: daysBetween(today, x.date) };
      if (n.days < 0 || n.days > 14) continue;
      const k = `renew:${x.id}:${n.date}`;
      if (d.autopilot.once[k]) continue;
      d.autopilot.once[k] = today;
      const t = makeTask({ title: `Renew ${x.title}`, date: today, minutes: 15, source: 'autopilot' });
      d.tasks.push(t);
      out.push({ text: `${x.title} renews in ${n.days} days. Added a task`, undo: [['remove', 'tasks', t.id], ['once', k]] });
    }
    return out;
  },

  choreBundle(d, { today }) {
    if (!modOn(d, 'homeUpkeep')) return [];
    const dow = parseKey(today).getDay();
    if (dow !== 4 && dow !== 5) return [];
    const due = (d.upkeep || []).filter((u) => !u.paused && upkeepStatus(u, today).left < 0);
    if (due.length < 2) return [];
    const sat = addDays(today, 6 - dow);
    const k = `chores:${sat}`;
    if (d.autopilot.once[k]) return [];
    d.autopilot.once[k] = today;
    const t = makeTask({ title: `Catch up on ${due.length} chores`, date: sat, minutes: Math.min(120, due.length * 20), area: 'Home', source: 'autopilot', steps: due.map((u) => ({ id: uid(), text: u.title, done: false })) });
    d.tasks.push(t);
    return [{ text: `Bundled ${due.length} overdue chores into one Saturday task`, undo: [['remove', 'tasks', t.id], ['once', k]] }];
  },

  bookFinish(d, { today }) {
    if (!modOn(d, 'readingLog')) return [];
    const out = [];
    for (const b of d.books || []) {
      if (b.status !== 'reading' || !b.pages || (b.page || 0) < b.pages) continue;
      const was = b.doneAt || null;
      b.status = 'done';
      b.doneAt = today;
      out.push({ text: `Marked “${b.title}” as finished`, undo: [['book', b.id, 'reading', was]] });
    }
    return out;
  },

  listReset(d, { today }) {
    if (!modOn(d, 'listsNotes')) return [];
    const out = [];
    for (const l of d.lists || []) {
      const all = l.items?.length && l.items.every((i) => i.done);
      if (!all) {
        if (l.finishedOn) delete l.finishedOn;
        continue;
      }
      if (!l.finishedOn) {
        l.finishedOn = today;
        continue;
      }
      if (l.finishedOn >= today) continue;
      const ids = l.items.map((i) => i.id);
      for (const i of l.items) i.done = false;
      const was = l.finishedOn;
      delete l.finishedOn;
      out.push({ text: `Reset “${l.name}” for next time`, undo: [['listDone', l.id, ids, was]] });
    }
    return out;
  },
};

// Order matters: skip repeats ahead before rolling the rest over.
const AUTO_ORDER = ['repeatSkip', 'rollover', 'weeklyReview', 'planShop', 'staples', 'groceryMerge', 'boughtToPantry', 'autoFavorite', 'refillTask', 'giftTask', 'renewalTask', 'choreBundle', 'bookFinish', 'listReset'];

// Runs every auto rule that's on. Returns the new log entries (newest first).
export function runAutopilot(d, now = new Date()) {
  d.autopilot = { ...defaultAutopilot(), ...(d.autopilot || {}) };
  const today = todayKey();
  const ctx = { today, now: now.getTime() };
  const entries = [];
  for (const key of AUTO_ORDER) {
    if (!ruleOn(d, key) || d.autopilot.once[`rest:${key}`] === today) continue;
    let res = [];
    try {
      res = AUTO[key](d, ctx) || [];
    } catch (e) {
      console.warn('autopilot rule failed', key, e); // eslint-disable-line no-console
    }
    for (const r of res) entries.push({ id: uid(), at: new Date(ctx.now).toISOString(), rule: key, text: r.text, undo: r.undo || [] });
  }
  d.autopilot.lastRun = new Date(ctx.now).toISOString();
  if (entries.length) logEntries(d, entries);
  return entries;
}

// The log stays small: 40 entries, 14 days.
export function logEntries(d, entries) {
  const cutoff = Date.now() - 14 * 864e5;
  d.autopilot.log = [...entries.slice().reverse(), ...(d.autopilot.log || [])].filter((e) => new Date(e.at).getTime() > cutoff).slice(0, 40);
}

// Dry run on a copy: what would the auto rules do right now? `quiet` is true
// when they'd change only bookkeeping (like stamping a finished checklist).
export function previewAutopilot(state, now = new Date()) {
  const copy = structuredClone({ ...state, autopilot: { ...defaultAutopilot(), ...(state.autopilot || {}), log: [] } });
  const entries = runAutopilot(copy, now);
  const quiet = !entries.length && (copy.lists || []).some((l, i) => l.finishedOn !== state.lists?.[i]?.finishedOn);
  return { entries, quiet };
}

// Puts back exactly what one log entry changed, by id. Anything added since stays.
export function undoEntry(d, entry) {
  for (const op of [...(entry.undo || [])].reverse()) {
    const [kind, a, b, c, e] = op;
    if (kind === 'taskDate') {
      const t = d.tasks.find((x) => x.id === a);
      if (t && !t.done) {
        t.date = b;
        if (e) t.time = e;
        delete t.missedTime;
        if (c == null) delete t.rolled;
        else t.rolled = c;
      }
    } else if (kind === 'remove') d[a] = (d[a] || []).filter((x) => x.id !== b);
    else if (kind === 'restore') {
      if (!(d[a] || []).some((x) => x.id === b.id)) d[a].push(structuredClone(b));
    } else if (kind === 'once') delete d.autopilot.once[a];
    else if (kind === 'planShopped') {
      const x = (d.mealPlan?.[a] || []).find((y) => y.id === b);
      if (x) delete x.shopped;
    } else if (kind === 'groceryBack') {
      const g = d.grocery.find((x) => x.id === a);
      if (g) {
        g.amounts = structuredClone(b);
        if (c) g.sources = [...c];
      }
    } else if (kind === 'book') {
      const x = d.books.find((y) => y.id === a);
      if (x) {
        x.status = b;
        x.doneAt = c || undefined;
      }
    } else if (kind === 'listDone') {
      const l = d.lists.find((x) => x.id === a);
      if (l) {
        for (const i of l.items) if (b.includes(i.id)) i.done = true;
        l.finishedOn = c;
      }
    } else if (kind === 'fast') {
      d.fasting.active = a;
      d.fasting.log = d.fasting.log.filter((x) => x.id !== b);
    } else if (kind === 'pantryBack') {
      const p = d.pantry.find((x) => x.id === a);
      if (p) p.expires = b;
    } else if (kind === 'set') {
      // generic: ['set', collection, id, field, value]
      const x = (d[a] || []).find((y) => y.id === b);
      if (x) {
        if (e === undefined) delete x[c];
        else x[c] = e;
      }
    }
  }
  d.autopilot.log = (d.autopilot.log || []).filter((x) => x.id !== entry.id);
  // Undo means "not now": that rule rests until tomorrow so it doesn't redo it.
  d.autopilot.once[`rest:${entry.rule}`] = todayKey();
}

// Called wherever food is logged. Ends a running fast (1h+) and logs it.
export function endFastOnFood(d) {
  if (!d.fasting?.active || !ruleOn(d, 'fastEnd')) return null;
  const h = (Date.now() - new Date(d.fasting.active).getTime()) / 36e5;
  if (h < 1) return null;
  const was = d.fasting.active;
  const entry = { id: String(Date.now()), start: was, end: new Date().toISOString(), goal: d.fasting.goalHours, auto: true };
  d.fasting.log = [entry, ...d.fasting.log].slice(0, 400);
  d.fasting.active = null;
  d.autopilot = { ...defaultAutopilot(), ...(d.autopilot || {}) };
  const text = `Ended your fast at ${h.toFixed(1)} hours when you logged food`;
  logEntries(d, [{ id: uid(), at: entry.end, rule: 'fastEnd', text, undo: [['fast', was, entry.id]] }]);
  return text;
}

// Called when a grocery line is checked or unchecked. Counts purchases for
// "often bought" and stamps the time for the move to the pantry.
export function markBought(d, g) {
  d.autopilot = { ...defaultAutopilot(), ...(d.autopilot || {}) };
  if (g.checked) {
    g.checkedAt = new Date().toISOString();
    const k = g.key || groceryKey(g.name);
    d.autopilot.bought[k] = { n: (d.autopilot.bought[k]?.n || 0) + 1, name: g.name, aisle: g.aisle || '' };
  } else {
    delete g.checkedAt;
    // Scanned while shopping: it went straight to the pantry, so take it back out.
    if (g.inPantry) d.pantry = (d.pantry || []).filter((p) => p.id !== g.inPantry);
    delete g.inPantry;
    const k = g.key || groceryKey(g.name);
    if (d.autopilot.bought[k]) d.autopilot.bought[k].n = Math.max(0, d.autopilot.bought[k].n - 1);
  }
}

// ---------- tips (Home cards) ----------

// A tip: { id, rule, tone, icon, title, sub, weight, actions: [{ label, apply?(d), go?: [cat, sub], fn?: name, primary? }] }
// `apply` changes data (and is undoable from the card). `fn` names a UI action
// the card host knows how to run (open Health, save a backup, open Tell...).
export function tips(state, now = new Date()) {
  const s = state;
  const m = s.settings.enabledModules || {};
  const today = todayKey();
  const h = hour(now);
  const day = s.days[today];
  const out = [];
  const add = (rule, tip) => ruleOn(s, rule) && out.push({ rule, ...tip, id: tip.id || `${rule}:${today}` });
  const planOn = m.tickTickTimeline || m.inboxCapture || m.horizonGoals || m.lumasGentleGuide;

  // ----- game -----
  const gn = gameNudge(s, now);
  if (gn) add('gameNudge', { tone: 'ember', icon: 'Swords', title: gn.title, sub: gn.sub, weight: 55, actions: [{ label: 'See quests', primary: true, fn: 'game' }] });

  // ----- plan -----
  if (planOn) {
    const open = tasksOn(s, today).filter((t) => !t.done);
    for (const t of open.filter((x) => (x.rolled || 0) >= 3).slice(0, 2)) {
      add('staleTask', {
        id: `staleTask:${t.id}:${t.rolled}`,
        tone: 'ember',
        icon: 'Hourglass',
        title: `“${t.title}” has moved ${t.rolled} times`,
        sub: 'Keep it, park it, or let it go.',
        weight: 40,
        actions: [
          { label: 'Someday', apply: (d) => setTask(d, t.id, { date: null, rolled: 0 }), done: 'Moved to Someday' },
          { label: 'Break it down', go: ['life', 'agenda'] },
          { label: 'Let it go', apply: (d) => { d.tasks = d.tasks.filter((x) => x.id !== t.id); }, done: 'Removed' },
        ],
      });
    }
    if (m.tickTickTimeline && h >= 5 && h < 13 && open.length > 3 && !open.some((t) => t.priority)) {
      const pick = [...open].sort((a, b) => Number(!!b.goalId) - Number(!!a.goalId) || (b.rolled || 0) - (a.rolled || 0) || (a.time || '99').localeCompare(b.time || '99')).slice(0, 3);
      add('top3', {
        tone: 'signal',
        icon: 'Star',
        title: 'Pick today’s top 3?',
        sub: pick.map((t) => t.title).join(', '),
        weight: 50,
        actions: [{ label: 'Star these 3', primary: true, apply: (d) => pick.forEach((t) => setTask(d, t.id, { priority: true })), done: 'Starred your top 3' }],
      });
    }
    const oldInbox = (s.inbox || []).filter((x) => x.at && daysBetween(x.at.slice(0, 10), today) >= 3);
    if (m.inboxCapture && oldInbox.length) {
      add('oldInbox', {
        id: `oldInbox:${today}`,
        tone: 'ember',
        icon: 'Inbox',
        title: `${oldInbox.length} inbox ${oldInbox.length === 1 ? 'item is' : 'items are'} 3+ days old`,
        sub: 'A minute to sort them keeps the inbox useful.',
        weight: 20,
        actions: [{ label: 'Sort now', go: ['life', 'agenda', 'inbox'] }],
      });
    }
    const budget = s.profile.dayMinutes || 360;
    const load = loadMinutes(open);
    if (load > budget && h < 19) {
      // Move untimed, unstarred tasks (longest first) until the day fits.
      const movable = open.filter((t) => !t.priority && !t.time).sort((a, b) => (b.minutes || 15) - (a.minutes || 15));
      const move = [];
      let left = load;
      for (const t of movable) {
        if (left <= budget) break;
        move.push(t);
        left -= t.minutes || 15;
      }
      if (move.length)
        add('overbooked', {
          tone: 'flare',
          icon: 'CalendarClock',
          title: `Today is ${Math.round(((load - budget) / 60) * 10) / 10} h overbooked`,
          sub: `Move ${move.length} ${move.length === 1 ? 'task' : 'tasks'} without a star or time to tomorrow?`,
          weight: 45,
          actions: [{ label: `Move ${move.length} to tomorrow`, primary: true, apply: (d) => move.forEach((t) => setTask(d, t.id, { date: addDays(today, 1) })), done: 'Moved to tomorrow' }],
        });
    }
    if (h >= 19 && open.length) {
      add('wrapUp', {
        tone: 'signal',
        icon: 'MoonStar',
        title: 'Wrap up today',
        sub: `${open.length} ${open.length === 1 ? 'task is' : 'tasks are'} still open. Move ${open.length === 1 ? 'it' : 'them'} to tomorrow and call it a day.`,
        weight: 55,
        actions: [
          { label: 'Move to tomorrow', primary: true, apply: (d) => open.forEach((t) => setTask(d, t.id, { date: addDays(today, 1) })), done: 'Tomorrow is set' },
          ...(m.daylioAndBearable && !day?.mood ? [{ label: 'Check in', go: ['mind', 'journal'] }] : []),
        ],
      });
    }
  }
  if (m.horizonGoals) {
    for (const g of s.goals || []) {
      const p = goalProgress(s, g);
      const left = daysBetween(today, p.end);
      if (left < 0 || left > 3 || p.pct >= 0.7) continue;
      add('goalBehind', {
        id: `goalBehind:${g.id}:${p.end}`,
        tone: 'ember',
        icon: 'Mountain',
        title: `“${g.title}” is at ${Math.round(p.pct * 100)}%`,
        sub: `${left === 0 ? 'Ends today' : `${left} ${left === 1 ? 'day' : 'days'} left`}. Add one step to today?`,
        weight: 35,
        actions: [{ label: 'Add a step today', apply: (d) => d.tasks.push(makeTask({ title: `Work on: ${g.title}`, goalId: g.id, source: 'autopilot' })), done: 'Added to today' }],
      });
    }
  }

  // ----- food -----
  if (m.macrosAndMFP) {
    const bought = Object.entries(ap(s).bought || {}).filter(([k, v]) => v.n >= 3 && !isStapleItem(s.staples || [], v.name)).slice(0, 1);
    for (const [k, v] of bought)
      add('oftenBought', {
        id: `oftenBought:${k}`,
        tone: 'vital',
        icon: 'ShoppingBasket',
        title: `You’ve bought ${v.name} ${v.n} times`,
        sub: 'Keep it always in stock? It’ll go back on the list when you run out.',
        weight: 15,
        actions: [{ label: 'Always in stock', primary: true, apply: (d) => { d.staples = d.staples || []; d.staples.push({ id: uid(), name: v.name, aisle: v.aisle || guessAisle(v.name) }); }, done: `${v.name} is always in stock` }],
      });

    const usual = usualFood(s, now);
    if (usual)
      add('usual', {
        id: `usual:${today}:${usual.slot}`,
        tone: 'vital',
        icon: 'Utensils',
        title: `Your usual ${usual.slot}?`,
        sub: `${usual.f.name}, ${Math.round(usual.f.kcal || 0)} kcal. You’ve had it ${usual.n} times lately.`,
        weight: 30,
        actions: [{ label: 'Log it', primary: true, logFood: usual.f, done: `Logged ${usual.f.name}` }],
      });

    if (h >= 17 && day?.food?.length) {
      const short = targets(s, today).protein - dayTotals(day).p;
      if (short >= 30) {
        const favs = [...(s.favorites || [])].filter((f) => f.p >= 15).sort((a, b) => b.p / Math.max(1, b.kcal) - a.p / Math.max(1, a.kcal)).slice(0, 2);
        add('protein', {
          tone: 'signal',
          icon: 'Beef',
          title: `${Math.round(short)} g protein to go`,
          sub: favs.length ? 'Quick ways to close the gap:' : 'A shake, Greek yogurt or a can of tuna gets you most of the way.',
          weight: 30,
          actions: favs.map((f) => ({ label: `${f.name} (${Math.round(f.p)} g)`, logFood: f, done: `Logged ${f.name}` })),
        });
      }
    }
  }
  if (m.alcoholTracker !== false) {
    const limit = drinkLimit(s);
    const week = alcoholWeek(s, today);
    if (limit > 0 && week.std >= limit * 0.8) {
      const over = week.std > limit;
      add('drinkLimit', {
        // A new card when you cross from "close" to "over"; dismissing holds for the week.
        id: `drinkLimit:${weekStartKey(today)}:${over ? 'over' : 'near'}`,
        tone: over ? 'flare' : 'ember',
        icon: 'Wine',
        title: over ? `${fmtN(week.std)} drinks in 7 days, over your ${fmtN(limit)}` : `${fmtN(week.std)} of ${fmtN(limit)} drinks in the last 7 days`,
        sub: over ? `${week.dry} alcohol-free ${week.dry === 1 ? 'day' : 'days'} this week. A couple more gets you back under.` : `${fmtN(limit - week.std)} left before your weekly limit.`,
        weight: over ? 34 : 20,
        actions: [{ label: 'See drinks', go: ['food', 'fuel'] }],
      });
    }
    const a = alcoholOn(day);
    if (a.std >= 2 && h >= 12)
      add('drinkWater', {
        id: `drinkWater:${today}:${Math.floor(a.std / 2)}`,
        tone: 'signal',
        icon: 'GlassWater',
        title: `${fmtN(a.std)} drinks today`,
        sub: 'A glass of water between drinks helps tomorrow’s sleep and energy.',
        weight: 44,
        actions: [{ label: '+16 oz water', primary: true, apply: (d) => { const x = d.days[today] || (d.days[today] = emptyDay()); x.waterOz = (x.waterOz || 0) + 16; }, done: 'Added 16 oz water' }],
      });
    const y = alcoholOn(s.days[addDays(today, -1)]);
    if (y.std >= 3 && h >= 5 && h < 12) {
      const r = readiness(s, today);
      add('drinkMorning', {
        tone: 'ember',
        icon: 'Sunrise',
        title: `${fmtN(y.std)} drinks last night`,
        sub: m.fitbodWorkouts && r.score < 50 ? `Readiness is ${r.score}. Water and electrolytes first, and keep training light today.` : 'Alcohol cuts deep sleep. Start with water and electrolytes before coffee.',
        weight: 46,
        actions: [{ label: '+16 oz water', primary: true, apply: (d) => { const x = d.days[today] || (d.days[today] = emptyDay()); x.waterOz = (x.waterOz || 0) + 16; }, done: 'Added 16 oz water' }],
      });
    }
  }
  if (m.fastingTimer && s.fasting?.active) {
    const hrs = (now.getTime() - new Date(s.fasting.active).getTime()) / 36e5;
    if (hrs >= s.fasting.goalHours)
      add('fastGoal', {
        id: `fastGoal:${s.fasting.active}`,
        tone: 'vital',
        icon: 'Hourglass',
        title: `You hit your ${s.fasting.goalHours}-hour fast`,
        sub: 'End it now, or keep going. Logging food ends it for you.',
        weight: 60,
        actions: [{ label: 'End fast', primary: true, apply: (d) => endFast(d), done: 'Fast ended' }],
      });
  }
  if (m.macrosAndMFP) {
    const pantry = s.pantry || [];
    const soon = pantry.filter((p) => p.expires && daysBetween(today, p.expires) >= 0 && daysBetween(today, p.expires) <= 2);
    if (soon.length) {
      const pool = myRecipes(s).filter((r) => !isOut(r));
      const r = pool.find((x) => (x.ingredients || []).some((i) => soon.some((p) => findInPantry([p], i.item))));
      add('useSoon', {
        tone: 'ember',
        icon: 'Clock3',
        title: `Use soon: ${soon.slice(0, 3).map((p) => p.name || p.item).join(', ')}${soon.length > 3 ? ` +${soon.length - 3}` : ''}`,
        sub: r ? `${r.name} uses it.` : 'Cook it, freeze it, or eat it today.',
        weight: 48,
        actions: [r ? { label: 'Open recipe', primary: true, recipe: r.id } : { label: 'Open pantry', go: ['food', 'pantry'] }],
      });
    }
    const expired = pantry.filter((p) => p.expires && daysBetween(today, p.expires) < 0);
    if (expired.length)
      add('expired', {
        tone: 'flare',
        icon: 'Trash2',
        title: `${expired.length} pantry ${expired.length === 1 ? 'item has' : 'items have'} expired`,
        sub: expired.slice(0, 4).map((p) => p.name || p.item).join(', '),
        weight: 25,
        actions: [
          { label: 'Clear them', primary: true, apply: (d) => { const ids = new Set(expired.map((p) => p.id)); d.pantry = d.pantry.filter((p) => !ids.has(p.id)); for (const p of expired) restock(d, p.item || p.name, p.aisle); }, done: `Cleared ${expired.length}` },
          { label: 'Check pantry', go: ['food', 'pantry'] },
        ],
      });
    const tonight = planned(s, today);
    if (tonight.length && h >= 12 && h < 21 && !tonight.every(({ e }) => e.cooked))
      add('tonight', {
        tone: 'vital',
        icon: 'ChefHat',
        title: `Tonight: ${tonight.map((x) => x.r.name).join(' and ')}`,
        sub: tonight[0].r.minutes ? `About ${tonight[0].r.minutes} minutes.` : 'Planned for today.',
        weight: 42,
        actions: [{ label: 'Open recipe', primary: true, recipe: tonight[0].r.id }],
      });
    const frozen = pantry.filter((p) => p.location === 'freezer' && MEAT.test(p.item || p.name || ''));
    if (frozen.length && h >= 12) {
      for (const { r } of planned(s, addDays(today, 1))) {
        const hit = frozen.find((p) => (r.ingredients || []).some((i) => findInPantry([p], i.item)));
        if (!hit) continue;
        add('thaw', {
          id: `thaw:${today}:${hit.id}`,
          tone: 'signal',
          icon: 'Snowflake',
          title: `Move ${hit.name || hit.item} to the fridge`,
          sub: `For tomorrow’s ${r.name}. It needs about a day to thaw safely.`,
          weight: 58,
          actions: [{ label: 'Done, it’s in the fridge', primary: true, apply: (d) => { const p = d.pantry.find((x) => x.id === hit.id); if (p) { p.location = 'fridge'; p.expires = addDays(today, 2); } }, done: 'Moved to the fridge' }],
        });
        break;
      }
    }
    const next3 = [0, 1, 2].map((i) => addDays(today, i));
    // A library recipe still loading counts as planned, so this never fires by mistake.
    if (next3.every((k) => !(s.mealPlan?.[k] || []).some((e) => recipeById(s, e.recipeId) || isLibraryId(e.recipeId)))) {
      add('planDinners', {
        id: `planDinners:${weekStartKey(today)}`,
        tone: 'signal',
        icon: 'CalendarDays',
        title: 'No meals planned for the next 3 days',
        sub: 'APEX can pick 3 dinners, leaning on what’s already in your pantry, and shop for them.',
        weight: 12,
        actions: [{ label: 'Plan 3 dinners', primary: true, apply: (d) => planDinners(d, next3), done: 'Planned 3 dinners and added groceries' }],
      });
    }
  }

  // ----- body -----
  if (m.appleHealthSync || m.macrosAndMFP) {
    const lastW = Object.keys(s.days).filter((k) => s.days[k].weight).sort().pop();
    if (h >= 5 && h < 11 && !day?.weight && (!lastW || daysBetween(lastW, today) >= 7))
      add('weighIn', {
        tone: 'signal',
        icon: 'Scale',
        title: lastW ? `Last weigh-in was ${daysBetween(lastW, today)} days ago` : 'No weigh-ins yet',
        sub: 'Morning, after the bathroom, before food is the most consistent time.',
        weight: 22,
        actions: [{ label: 'Log weight', fn: 'tell', text: 'I weigh ' }],
      });
  }
  if (m.appleHealthSync && h >= 12 && day?.steps == null && day?.sleep == null)
    add('healthSync', {
      tone: 'flare',
      icon: 'HeartPulse',
      title: 'No Health data today yet',
      sub: 'One tap runs your Apple Health shortcut.',
      weight: 28,
      actions: [{ label: 'Sync Health', primary: true, fn: 'health' }],
    });
  if (m.fitbodWorkouts && !s.activeWorkout && !easeOn(s, today)) {
    const last = finishedWorkouts(s).map((w) => w.date).sort().pop();
    const gap = last ? daysBetween(last, today) : null;
    const r = readiness(s, today);
    if (gap != null && gap >= 3 && r.score >= 60 && !workoutsOn(s, today).length && h >= 6 && h < 21)
      add('workout', {
        tone: 'signal',
        icon: 'Dumbbell',
        title: `${gap} days since your last workout`,
        sub: `Readiness is ${r.score}. Your muscles are recovered.`,
        weight: 32,
        actions: [{ label: 'Start a workout', primary: true, go: ['train', 'workout'] }],
      });
    if (m.appleHealthSync && r.score < 40 && day?.sleep != null)
      add('lowReady', {
        tone: 'ember',
        icon: 'BatteryLow',
        title: `Readiness ${r.score}: take it easy`,
        sub: 'A walk, mobility, or a calm session will do more today than a hard lift.',
        weight: 26,
        actions: [{ label: 'Calm session', go: ['mind', 'calm'] }],
      });
  }
  if (s.profile.phase === 'cut') {
    const avgW = (end) => avg(lastNDays(7, end).map((k) => s.days[k]?.weight));
    const now7 = avgW(today);
    const then7 = avgW(addDays(today, -21));
    if (now7 != null && then7 != null && Math.abs(now7 - then7) < 0.3)
      add('stall', {
        id: `stall:${weekStartKey(today)}`,
        tone: 'ember',
        icon: 'TrendingDown',
        title: 'Your weight has held steady for 3 weeks',
        sub: `Average ${now7.toFixed(1)} now vs ${then7.toFixed(1)}. Try 150 fewer calories a day or 2,000 more steps.`,
        weight: 18,
        actions: [{ label: 'Check targets', go: ['more', 'profile'] }],
      });
  }

  // ----- mind -----
  if (m.routineryAndTimers) {
    const done = day?.routines || {};
    const r = h >= 5 && h < 12 ? s.routines.find((x) => /morning/i.test(x.name)) : h >= 19 && h < 24 ? s.routines.find((x) => /evening|night/i.test(x.name)) : null;
    if (r && !done[r.id])
      add('routineNow', {
        id: `routineNow:${today}:${r.id}`,
        tone: 'signal',
        icon: h < 12 ? 'Sunrise' : 'MoonStar',
        title: `${r.name} routine`,
        sub: `${r.steps.length} steps, about ${Math.round(sum(r.steps.map((x) => x.seconds)) / 60)} minutes.`,
        weight: 38,
        actions: [{ label: 'Start', primary: true, go: ['mind', 'focus'] }],
      });
  }
  if (m.habitHeatmaps) {
    const st = streak(s);
    if (h >= 18 && st.current >= 2 && !st.todayActive && !easeOn(s, today)) {
      const left = activeHabits(s).filter((x) => habitDue(s, today, x) && !habitStatus(s, today, x).done);
      add('streakGuard', {
        tone: 'ember',
        icon: 'Flame',
        title: `Keep your ${st.current}-day streak`,
        sub: left.length ? `Still open: ${left.slice(0, 3).map((x) => x.name).join(', ')}.` : 'Finish half your habits or train today.',
        weight: 52,
        actions: [{ label: 'Open habits', primary: true, go: ['mind', 'habits'] }],
      });
    }
    for (const x of activeHabits(s)) {
      if (x.paused || x.perWeek || x.link) continue;
      const keys = lastNDays(14, addDays(today, -1));
      const first = Object.keys(s.days).sort()[0];
      if (!first || daysBetween(first, today) < 14) break;
      const due = keys.filter((k) => habitDue(s, k, x));
      const hit = due.filter((k) => habitStatus(s, k, x).done).length;
      if (due.length >= 7 && hit / due.length < 0.3) {
        add('struggling', {
          id: `struggling:${x.id}:${weekStartKey(today)}`,
          tone: 'ember',
          icon: 'Repeat',
          title: `“${x.name}” has been tough lately`,
          sub: `${hit} of the last ${due.length} days. A lighter goal often sticks better.`,
          weight: 16,
          actions: [
            { label: '3 times a week', primary: true, apply: (d) => setHabit(d, x.id, { perWeek: 3, days: null }), done: 'Now 3 times a week' },
            { label: 'Pause it', apply: (d) => setHabit(d, x.id, { paused: today }), done: 'Paused' },
          ],
        });
        break;
      }
    }
    for (const x of activeHabits(s)) {
      if (x.kind !== 'count' || !x.target) continue;
      const n = habitStreak(s, x);
      if (n < 30) continue;
      const nextT = Math.ceil((x.target * 1.1) / (x.step || 1)) * (x.step || 1);
      add('crushing', {
        id: `crushing:${x.id}:${x.target}`,
        tone: 'vital',
        icon: 'Trophy',
        title: `${n} days of “${x.name}”`,
        sub: `Ready for ${nextT} ${x.unit || ''} instead of ${x.target}?`.replace(/\s+\?/, '?'),
        weight: 14,
        actions: [{ label: `Raise to ${nextT}`, primary: true, apply: (d) => setHabit(d, x.id, { target: nextT }), done: 'Target raised' }],
      });
      break;
    }
  }
  if (m.daylioAndBearable) {
    const moods = lastNDays(3, today).map((k) => s.days[k]?.mood);
    if (moods.every((v) => v != null && v <= 2)) {
      const p = [...(s.people || [])].sort((a, b) => (b.lastContact || '').localeCompare(a.lastContact || ''))[0];
      add('lowMood', {
        tone: 'signal',
        icon: 'HeartHandshake',
        title: 'A few heavy days in a row',
        sub: p ? `A short breathing session helps, and so does talking to someone. Maybe ${p.name}?` : 'A short breathing session helps, and so does talking to someone you trust.',
        weight: 65,
        actions: [{ label: 'Breathe', primary: true, go: ['mind', 'calm'] }, ...(p ? [{ label: `Talked to ${p.name}`, apply: (d) => setIn(d, 'people', p.id, { lastContact: today }), done: 'Noted' }] : [])],
      });
    } else if ((day?.factors || []).includes('Stressed') && m.calmTools)
      add('stressed', {
        tone: 'signal',
        icon: 'Wind',
        title: 'Stressed today',
        sub: 'Two minutes of slow breathing lowers your heart rate.',
        weight: 44,
        actions: [{ label: 'Breathe for 2 min', primary: true, go: ['mind', 'calm'] }],
      });
    const y = addDays(today, -1);
    if (!s.days[y]?.mood && h >= 5 && Object.keys(s.days).length > 2)
      add('backfillMood', {
        id: `backfillMood:${y}`,
        tone: 'signal',
        icon: 'Smile',
        title: 'How was yesterday?',
        sub: 'One tap fills in yesterday’s mood, so your patterns stay accurate.',
        weight: 10,
        actions: [1, 2, 3, 4, 5].map((v) => ({ label: ['😞', '🙁', '😐', '🙂', '😄'][v - 1], aria: `Mood ${v} of 5`, apply: (d) => { d.days[y] = d.days[y] || emptyDay(); d.days[y].mood = v; }, done: 'Saved yesterday’s mood' })),
      });
  }
  if (m.calmTools) {
    const debt = sleepDebt(s);
    const plan = bedtimePlan(s.profile);
    const nowT = timeNow();
    if (debt.debt != null && debt.debt >= 4 && h >= 17) {
      const earlier = shiftTime(plan.bed, -30);
      add('sleepDebt', {
        tone: 'signal',
        icon: 'Moon',
        title: `${debt.debt} hours of sleep debt`,
        sub: `Try lights out at ${fmt12(earlier)} tonight, 30 minutes earlier than usual.`,
        weight: 34,
        actions: [{ label: 'Bedtime plan', go: ['mind', 'sleep'] }],
      });
    }
    if (nowT >= plan.windDown && nowT < plan.bed && h >= 18)
      add('windDown', {
        tone: 'signal',
        icon: 'MoonStar',
        title: 'Time to wind down',
        sub: `Bed at ${fmt12(plan.bed)}. Screens down, lights low.`,
        weight: 62,
        actions: [{ label: 'Sleep sounds', primary: true, go: ['mind', 'calm'] }],
      });
  }

  // ----- life -----
  if (m.medsTracker) {
    const y = addDays(today, -1);
    const missed = dosesOn(s, y).filter((x) => !x.at);
    if (missed.length && h >= 5)
      add('missedDose', {
        id: `missedDose:${y}`,
        tone: 'ember',
        icon: 'Pill',
        title: `Yesterday: ${missed.slice(0, 2).map((x) => x.m.name).join(', ')}${missed.length > 2 ? ` +${missed.length - 2}` : ''} not marked`,
        sub: 'Did you take them and forget to tap?',
        weight: 36,
        actions: [{ label: 'Yes, log them', primary: true, apply: (d) => logMissed(d, y, missed.map((x) => x.id)), done: 'Logged for yesterday' }, { label: 'No, I missed them', dismiss: true }],
      });
  }
  if (m.peopleDates) {
    for (const p of s.people || []) {
      if (!p.birthday) continue;
      const lastYear = nextYearly(p.birthday, addDays(today, -1));
      if (lastYear.days !== 0) continue;
      if (p.lastContact && p.lastContact >= addDays(today, -1)) continue;
      add('bdayWish', {
        id: `bdayWish:${p.id}:${today}`,
        tone: 'signal',
        icon: 'Cake',
        title: `Yesterday was ${p.name}’s birthday`,
        sub: 'Did you get to wish them?',
        weight: 46,
        actions: [{ label: 'Yes', primary: true, apply: (d) => setIn(d, 'people', p.id, { lastContact: addDays(today, -1) }), done: 'Noted' }, ...(p.phone ? [{ label: 'Text them', href: `sms:${p.phone}` }] : [])],
      });
    }
  }
  if (m.readingLog) {
    for (const b of s.books || []) {
      if (b.status !== 'reading') continue;
      const last = (b.log || []).map((x) => x.date).sort().pop() || (b.startedAt || '').slice(0, 10);
      if (!last || daysBetween(last, today) < 7) continue;
      add('readingSlip', {
        id: `readingSlip:${b.id}:${weekStartKey(today)}`,
        tone: 'signal',
        icon: 'BookOpen',
        title: `“${b.title}” hasn’t moved in ${daysBetween(last, today)} days`,
        sub: 'Ten pages before bed is enough to keep it going.',
        weight: 8,
        actions: [{ label: 'Log pages', go: ['life', 'lists', 'books'] }],
      });
      break;
    }
    const justDone = (s.books || []).find((b) => b.status === 'done' && b.doneAt && daysBetween(b.doneAt, today) <= 3);
    const nextBook = (s.books || []).find((b) => b.status === 'want');
    if (justDone && nextBook && !(s.books || []).some((b) => b.status === 'reading'))
      add('bookFinish', {
        id: `bookNext:${justDone.id}`,
        tone: 'vital',
        icon: 'BookOpen',
        title: `Finished “${justDone.title}”`,
        sub: `Start “${nextBook.title}” next?`,
        weight: 24,
        actions: [{ label: 'Start it', primary: true, apply: (d) => setIn(d, 'books', nextBook.id, { status: 'reading', startedAt: new Date().toISOString() }), done: `Started ${nextBook.title}` }],
      });
  }

  // ----- safety -----
  const lastB = s.meta?.lastBackup || s.meta?.lastExport;
  const age = lastB ? daysBetween(lastB.slice(0, 10), today) : null;
  const firstDay = Object.keys(s.days).sort()[0];
  if ((age == null || age >= 7) && firstDay && daysBetween(firstDay, today) >= 3)
    add('backup', {
      id: `backup:${weekStartKey(today)}`,
      tone: 'ember',
      icon: 'ShieldCheck',
      title: age == null ? 'You haven’t saved a backup yet' : `Last backup was ${age} days ago`,
      sub: 'Save one to iCloud Drive or Files. Your API keys aren’t included.',
      weight: age == null || age > 14 ? 40 : 20,
      actions: [{ label: 'Save backup', primary: true, fn: 'backup' }],
    });

  const dis = ap(s).dismissed || {};
  return out.filter((t) => !dis[t.id]).sort((a, b) => b.weight - a.weight);
}

// One line for under the greeting: "3 tasks, 2 doses, Sam’s birthday Friday".
export function daySummary(state, now = new Date()) {
  if (!ruleOn(state, 'summary')) return '';
  const m = state.settings.enabledModules || {};
  const today = todayKey();
  const bits = [];
  const open = tasksOn(state, today).filter((t) => !t.done);
  if (open.length) bits.push(`${open.length} ${open.length === 1 ? 'task' : 'tasks'}${open.some((t) => t.time) ? `, first at ${fmt12(open.filter((t) => t.time).sort((a, b) => a.time.localeCompare(b.time))[0].time)}` : ''}`);
  if (m.medsTracker) {
    const left = dosesOn(state, today).filter((d) => !d.at).length;
    if (left) bits.push(`${left} ${left === 1 ? 'dose' : 'doses'} to take`);
  }
  if (m.macrosAndMFP) {
    const dinner = planned(state, today)[0];
    if (dinner) bits.push(`${dinner.r.name} for dinner`);
  }
  if (m.peopleDates) {
    const d = upcomingDates(state, 3, today)[0];
    if (d) bits.push(`${d.title} ${d.days === 0 ? 'today' : d.days === 1 ? 'tomorrow' : `in ${d.days} days`}`);
  }
  if (m.homeUpkeep) {
    const due = (state.upkeep || []).filter((u) => !u.paused && upkeepStatus(u, today).left <= 0).length;
    if (due) bits.push(`${due} ${due === 1 ? 'chore' : 'chores'} due`);
  }
  if (!bits.length) return now.getHours() >= 17 ? 'Nothing left on your plate today.' : 'A clear day so far.';
  const s = bits.join(', ');
  return s.charAt(0).toUpperCase() + s.slice(1) + '.';
}

// ---------- helpers used by tip actions ----------

const fmtN = (n) => String(Math.round(n * 10) / 10);

function setIn(d, coll, id, fields) {
  const x = (d[coll] || []).find((y) => y.id === id);
  if (x) Object.assign(x, fields);
}
const setTask = (d, id, f) => setIn(d, 'tasks', id, f);
const setHabit = (d, id, f) => setIn(d, 'habits', id, f);

export function endFast(d) {
  if (!d.fasting?.active) return;
  d.fasting.log = [{ id: String(Date.now()), start: d.fasting.active, end: new Date().toISOString(), goal: d.fasting.goalHours }, ...d.fasting.log].slice(0, 400);
  d.fasting.active = null;
}

function logMissed(d, key, ids) {
  d.days[key] = d.days[key] || emptyDay();
  for (const id of ids) {
    const [medId, slot] = id.split(':');
    const med = d.meds.find((x) => x.id === medId);
    if (!med || d.days[key].meds[id]) continue;
    d.days[key].meds[id] = SLOTS.find((x) => x.value === slot)?.time || '12:00';
    if (med.left != null) med.left = Math.max(0, med.left - (med.pillsPerDose || 1));
  }
}

// Fills empty days with dinners that lean on the pantry, then shops for them.
export function planDinners(d, days) {
  const pantry = usablePantry(d.pantry || []);
  const recent = new Set(Object.values(d.mealPlan || {}).flat().map((e) => e.recipeId));
  const pool = myRecipes(d).filter((r) => !isOut(r) && r.prep !== 'quick' && !(r.cats || []).some((c) => c === 'desserts' || c === 'snacks' || c === 'drinks' || c === 'breakfast') && (r.ingredients || []).length);
  const scored = pool
    .map((r) => {
      const ings = (r.ingredients || []).filter((i) => !i.have);
      const have = ings.filter((i) => findInPantry(pantry, i.item)).length;
      return { r, score: (ings.length ? have / ings.length : 0) - (recent.has(r.id) ? 0.5 : 0) + Math.random() * 0.25 };
    })
    .sort((a, b) => b.score - a.score);
  const used = new Set();
  d.mealPlan = d.mealPlan || {};
  for (const k of days) {
    if ((d.mealPlan[k] || []).length) continue;
    const pick = scored.find((x) => !used.has(x.r.id));
    if (!pick) break;
    used.add(pick.r.id);
    d.mealPlan[k] = [{ id: uid(), recipeId: pick.r.id, servings: pick.r.servings || 1 }];
  }
  if (ruleOn(d, 'planShop')) AUTO.planShop(d, { today: todayKey(), now: Date.now() });
}

// The food you most often log in this part of the day, if not logged yet.
function usualFood(s, now) {
  const h = now.getHours();
  const slot = h >= 5 && h < 11 ? 'breakfast' : h >= 11 && h < 15 ? 'lunch' : h >= 17 && h < 21 ? 'dinner' : null;
  if (!slot) return null;
  const inSlot = (t) => {
    const x = Number((t || '').slice(0, 2));
    return slot === 'breakfast' ? x >= 5 && x < 11 : slot === 'lunch' ? x >= 11 && x < 15 : x >= 17 && x < 21;
  };
  const today = todayKey();
  if ((s.days[today]?.food || []).some((f) => inSlot(f.time) && !isDrink(f))) return null;
  const counts = new Map();
  for (const k of lastNDays(14, addDays(today, -1))) {
    for (const f of s.days[k]?.food || []) {
      if (!inSlot(f.time) || !f.name || !f.kcal || isDrink(f)) continue;
      const key = f.name.trim().toLowerCase();
      const c = counts.get(key) || { n: 0, f };
      c.n++;
      counts.set(key, c);
    }
  }
  const best = [...counts.values()].sort((a, b) => b.n - a.n)[0];
  return best && best.n >= 4 ? { slot, ...best } : null;
}

const shiftTime = (hhmm, mins) => {
  const t = (Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3)) + mins + 1440) % 1440;
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
};
const fmt12 = (hhmm) => {
  const [hh, mm] = hhmm.split(':').map(Number);
  return `${hh % 12 || 12}:${String(mm).padStart(2, '0')} ${hh >= 12 ? 'PM' : 'AM'}`;
};

