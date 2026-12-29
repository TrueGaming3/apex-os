import { ensureDay } from '../state/store.jsx';
import { dateKey, todayKey, uid } from './util.js';
import { getExercise } from '../data/exercises.js';

// Apple Health values arrive either as URL parameters
// (?steps=&weight=&sleep=&active_cal=&wmin=&wmi=&wkcal=) or as the same text
// copied to the clipboard by the one iOS Shortcut, APEX Health Sync. wmin/wmi/
// wkcal are exercise minutes, walking + running distance and active energy
// summed over the last day (Shortcuts' filter has no hours option). APEX turns
// the part not already logged into one "Watch workout" per day (importWorkouts).
export const SHORTCUT_NAME = 'APEX Health Sync';

// A number as Shortcuts may write it: "8123", "8,123 count", "1.234,5", "82,5 kg".
// whole: steps and calories, where "5,234" and "5.234" are thousands.
function toNumber(raw, whole = false) {
  const m = String(raw ?? '').replace(/[\s\u00a0\u202f](?=\d{3}(?!\d))/g, '').match(/-?\d[\d.,]*/);
  if (!m) return undefined;
  let s = m[0].replace(/[.,]+$/, '');
  const dec = Math.max(s.lastIndexOf('.'), s.lastIndexOf(','));
  const mixed = s.includes('.') && s.includes(',');
  if (!mixed && (whole ? /^-?\d{1,3}([.,]\d{3})+$/ : /^-?\d{1,3}([.,]\d{3}){2,}$/).test(s)) s = s.replace(/[.,]/g, '');
  else if (dec >= 0) s = `${s.slice(0, dec).replace(/[.,]/g, '')}.${s.slice(dec + 1)}`;
  const x = Number(s);
  return Number.isFinite(x) ? x : undefined;
}

// Sleep can come as hours, minutes, seconds or a clock like "7:32:10", or "7 hr 30 min".
function sleepHours(raw) {
  const clock = String(raw ?? '').match(/(\d{1,2}):(\d{2})(?::(\d{2}))?/);
  if (clock) return Number(clock[1]) + Number(clock[2]) / 60 + Number(clock[3] || 0) / 3600;
  const words = String(raw ?? '').match(/(\d{1,2})\s*h[a-z]*\.?\s*(\d{1,2})\s*m/i);
  if (words) return Number(words[1]) + Number(words[2]) / 60;
  const x = toNumber(raw);
  if (x === undefined) return undefined;
  if (x > 1440) return x / 3600; // seconds from Shortcuts -> hours
  return x > 24 ? x / 60 : x; // minutes -> hours
}

// The ready-made shortcut (scripts/make-shortcuts.py) also sends lists, each as
// "[name]" on its own line and one entry per line: whole-day step totals with
// their dates, and every sleep stage with its length.
function splitLists(text) {
  const lists = {};
  const rest = text.replace(/\[(\w+)\]\n([\s\S]*?)(?=\n?\[\w+\])/g, (_, k, body) => {
    lists[k] = body.split('\n').map((l) => l.trim()).filter(Boolean);
    return '';
  });
  return { rest: rest.replace(/\[\w+\]/g, '').replace(/\n{2,}/g, '\n'), lists };
}

// "Dec 28, 2026 at 12:00 AM" or ISO -> 2026-12-28, else null.
function listDay(raw) {
  const d = new Date(String(raw).replace(/[\u00a0\u202f]/g, ' ').replace(/\s+at\s+/i, ' '));
  return Number.isNaN(d.getTime()) ? null : dateKey(d);
}

function yesterdaySteps({ daysteps: v = [], daydates: d = [] }) {
  if (!v.length || v.length !== d.length) return undefined;
  const now = new Date();
  const want = dateKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1));
  const hits = v.filter((_, i) => listDay(d[i]) === want);
  return hits.length === 1 ? toNumber(hits[0], true) : undefined; // more than one: not whole-day totals
}

// Hours in one stage: seconds, "0:30:00", "30:00" (minutes) or "1 hr 5 min".
function stageHours(raw) {
  const s = String(raw);
  const c = s.match(/^\s*(?:(\d+):)?(\d{1,2}):(\d{2})\s*$/);
  if (c) return Number(c[1] || 0) + Number(c[2]) / 60 + Number(c[3]) / 3600;
  const h = s.match(/([\d.]+)\s*h/i);
  const m = s.match(/([\d.]+)\s*m/i);
  const sec = s.match(/([\d.]+)\s*s/i);
  if (h || m || sec) return Number(h?.[1] || 0) + Number(m?.[1] || 0) / 60 + Number(sec?.[1] || 0) / 3600;
  return (toNumber(s, true) || 0) / 3600;
}

function sleepFromStages({ sleepstages: v = [], sleeplengths: d = [] }) {
  if (!v.length || v.length !== d.length) return undefined;
  const rows = v.map((stage, i) => [stage, stageHours(d[i])]).filter(([s]) => !/awake|in ?bed/i.test(s));
  // Core, Deep and REM from the Watch win over another app's plain "Asleep" for the same night.
  const staged = rows.filter(([s]) => /core|deep|rem/i.test(s));
  const sum = (staged.length ? staged : rows).reduce((a, [, h]) => a + h, 0);
  return sum > 0 && sum <= 16 ? sum : undefined;
}

// Field names in any case ("Steps=" typed by hand works too).
const lowerKeys = (params) => {
  const out = new URLSearchParams();
  for (const [k, v] of params) out.append(k.trim().toLowerCase(), v);
  return out;
};

const FIELDS = [
  ['steps', 'steps', 'steps'],
  ['sleep', 'sleep', 'sleep'],
  ['weight', 'weight', 'weight'],
  ['active_cal', 'activeCal', 'active calories'],
];

// The numbers the shortcut tried to send but that came through empty.
export function missingFrom(text, values) {
  return FIELDS.filter(([k, v]) => new RegExp(`(?:^|[?&;\\n])\\s*${k}=`, 'i').test(String(text)) && values[v] == null).map((f) => f[2]);
}

// Why a paste had no Health numbers, in words that say what to do next.
export function healthClipProblem(text) {
  const s = String(text || '').trim();
  if (/(?:^|[?&;\n])\s*(steps|sleep|weight|active_cal)=/i.test(s))
    return 'The shortcut ran, but Health gave it nothing. On your iPhone open Settings › Privacy & Security › Health › Shortcuts and turn everything on, then sync again.';
  return 'No Health numbers were copied, so the shortcut stopped early. In APEX, Settings › Apple Health › “Not working?” shows how to fix it.';
}

export function parseHealth(input) {
  let params;
  let lists = {};
  if (input instanceof URLSearchParams) params = input;
  else {
    let text = String(input || '').replace(/\r/g, '').trim();
    if (/\[\w+\]\n/.test(text)) ({ rest: text, lists } = splitLists(text));
    if (text.startsWith('{')) {
      try {
        const o = JSON.parse(text);
        params = new URLSearchParams(Object.entries(o).map(([k, v]) => [k, String(v)]));
      } catch {
        params = new URLSearchParams();
      }
    } else {
      params = new URLSearchParams(text.replace(/^.*\?/, '').replace(/[;\n]/g, '&'));
    }
  }
  params = lowerKeys(params);
  const n = (k, whole) => {
    const x = toNumber(params.get(k), whole);
    return x >= 0 ? x : undefined;
  };
  const values = {};
  const steps = n('steps', true);
  const stepsY = n('steps_y', true) ?? n('stepsyesterday', true) ?? yesterdaySteps(lists);
  const weight = n('weight');
  const sleep = sleepHours(params.get('sleep')) ?? sleepFromStages(lists);
  const activeCal = n('active_cal', true) ?? n('activecal', true) ?? n('active', true);
  if (steps !== undefined && steps <= 200000) values.steps = Math.round(steps);
  if (stepsY !== undefined && stepsY <= 200000) values.stepsYesterday = Math.round(stepsY);
  if (weight !== undefined && weight > 0) values.weight = Math.round(weight * 10) / 10;
  if (sleep > 0 && sleep <= 24) values.sleep = Math.round(sleep * 10) / 10; // 0 means nothing recorded, not a night without sleep
  if (activeCal !== undefined) values.activeCal = Math.round(activeCal);
  const asked = params.get('date') || '';
  const date = /^\d{4}-\d{2}-\d{2}$/.test(asked) && asked <= todayKey() && !Number.isNaN(new Date(`${asked}T12:00:00`).getTime()) ? asked : todayKey();
  const workouts = parseWorkouts(input instanceof URLSearchParams ? input : String(input || ''));
  return { values, workouts, date, autosave: params.get('autosave') === '1', has: Object.keys(values).length > 0 || workouts.length > 0 };
}

export function applyHealth(draft, values, key = todayKey(), workouts = []) {
  const { stepsYesterday, ...today } = values || {};
  if (Object.keys(today).length) {
    const d = ensureDay(draft, key);
    Object.assign(d, today);
    const at = new Date().toISOString();
    if (today.steps != null) {
      d.stepsAt = at;
      d.stepsFinal = key < todayKey();
      d.stepsManual = false;
      // Every synced value, so APEX can spot a shortcut that counts wrong (derive.js stepsIssue).
      d.stepsLog = [...(d.stepsLog || []), { at, v: today.steps }].slice(-12);
    }
    d.synced = { source: 'Apple Health', at, fields: Object.keys(today) };
  }
  // Yesterday's full-day total, so readiness sees the whole day.
  if (stepsYesterday != null) {
    const [y, m, dd] = key.split('-').map(Number);
    const prev = new Date(y, m - 1, dd - 1);
    const pk = `${prev.getFullYear()}-${String(prev.getMonth() + 1).padStart(2, '0')}-${String(prev.getDate()).padStart(2, '0')}`;
    const p = ensureDay(draft, pk);
    p.steps = stepsYesterday;
    p.stepsFinal = true;
    p.stepsManual = false;
  }
  if (workouts?.length) importWorkouts(draft, workouts);
  return draft;
}

// "A shortcut was just started from APEX." Kept in localStorage, because iPhone
// often closes a Home Screen app while Shortcuts is on top and sessionStorage
// is gone when it reopens. takeAwait answers once, within 15 minutes.
export const HEALTH_AWAIT = 'apex_await_health';
export function setAwait(key) {
  try {
    localStorage.setItem(key, String(Date.now()));
  } catch {
    /* ignore */
  }
}
export function takeAwait(key, now = Date.now()) {
  try {
    const at = Number(localStorage.getItem(key) || 0);
    if (!at) return false;
    localStorage.removeItem(key);
    return now - at < 15 * 60 * 1000;
  } catch {
    return false;
  }
}

export function runHealthShortcut() {
  setAwait(HEALTH_AWAIT);
  window.location.href = `shortcuts://run-shortcut?name=${encodeURIComponent(SHORTCUT_NAME)}`;
}

// Opens the Health shortcut for editing (not running), for one-change fixes.
export function openHealthShortcut() {
  window.location.href = `shortcuts://open-shortcut?name=${encodeURIComponent(SHORTCUT_NAME)}`;
}

// One-tap install. iPhone only installs shortcuts Apple has signed, and the
// only way to get one without a Mac is an iCloud link made on the iPhone
// (Shortcuts › press and hold › Share › Copy iCloud Link). When that link is
// pasted in Settings › Apple Health it's kept in settings.shortcutLinks.health
// (and in backups), so a new phone or a deleted shortcut is one tap away.
// HEALTH_SHORTCUT_LINK is the same link built into the app for everyone.
export const HEALTH_SHORTCUT_LINK = '';
const ICLOUD_SHORTCUT = /https:\/\/(?:www\.)?icloud\.com\/shortcuts\/[0-9a-f]{32}/i;

// Pulls the iCloud shortcut link out of whatever was pasted (Share sheets
// sometimes add the name or extra text). Returns '' when there isn't one.
export function cleanShortcutLink(text) {
  const m = String(text || '').match(ICLOUD_SHORTCUT);
  return m ? m[0].replace(/^https:\/\/icloud/i, 'https://www.icloud') : '';
}

export function healthInstallLink(state) {
  return cleanShortcutLink(state?.settings?.shortcutLinks?.health) || HEALTH_SHORTCUT_LINK;
}

export function installShortcut(link) {
  if (link) window.location.href = link;
}

// The signed, ready-made shortcut files APEX ships (public/shortcuts).
export function shortcutFileURL(name) {
  return new URL(`shortcuts/${encodeURIComponent(name)}.shortcut`, window.location.origin + window.location.pathname).href;
}

export function healthShortcutURL() {
  const base = window.location.origin + window.location.pathname;
  return `${base}?steps=&weight=&sleep=&active_cal=&autosave=1`;
}

// ---------- workouts (Apple Watch runs, rides, walks...) ----------
// Older "APEX Workout" automations copy one line per workout:
//   APEX-WORKOUT: type=Running&min=32&mi=3.1&kcal=410&end=2026-12-02T07:40:00
// Every field but min (or mi) is optional. The Health sync link can carry the
// same thing as workout=Running|32|3.1|410|<end ISO>.
// Since 2026-12-02 the workout comes from the same APEX Health Sync shortcut
// (wmin/wmi/wkcal above); the APEX-WORKOUT line and workout= param still work
// for shortcuts built before that.
export const WORKOUT_PREFIX = 'APEX-WORKOUT';
export const WORKOUT_SHORTCUT_NAME = SHORTCUT_NAME;
// Fewer exercise minutes than this left over isn't a workout (a brisk walk to
// the car still earns a few).
export const WINDOW_MIN_MINUTES = 10;
const WINDOW_MS = 24 * 36e5; // the shortcut's "in the last 1 day"
const t = (iso) => new Date(iso).getTime();
const workoutMinutes = (w) => w.durationMin || (w.startedAt && w.endedAt ? Math.round((t(w.endedAt) - t(w.startedAt)) / 60000) : 0);
const workoutMiles = (w) => (w.exercises || []).reduce((a, it) => a + (it.sets || []).reduce((b, st) => b + (st.done !== false && st.distance > 0 ? st.distance : 0), 0), 0);

// Apple's workout type names -> exercise ids in data/exercises.js.
export const CARDIO_KINDS = [
  { exId: 'outdoor-run', label: 'Run', emoji: '🏃', match: /outdoor run|^run|running/i },
  { exId: 'treadmill-run', label: 'Treadmill', emoji: '🏃', match: /indoor run|treadmill/i },
  { exId: 'walk', label: 'Walk / hike', emoji: '🚶', match: /walk|hik/i },
  { exId: 'bike', label: 'Ride', emoji: '🚴', match: /cycl|bike|ride|spin/i },
  { exId: 'rower', label: 'Row', emoji: '🚣', match: /row/i },
  { exId: 'elliptical', label: 'Elliptical', emoji: '⭕', match: /ellip/i },
  { exId: 'stair-climber', label: 'Stairs', emoji: '🪜', match: /stair|step/i },
  { exId: 'jump-rope', label: 'Jump rope', emoji: '🪢', match: /rope/i },
  { exId: 'shadow-boxing', label: 'Boxing', emoji: '🥊', match: /box/i },
];

// Best guess at what kind of session it was when the type is missing.
export function guessKind(type, minutes, miles) {
  const hit = type && CARDIO_KINDS.find((k) => k.match.test(type));
  if (hit) return hit.exId;
  if (miles > 0 && minutes > 0) {
    const pace = minutes / miles;
    if (pace < 4.5) return 'bike';
    return pace < 13.5 ? 'outdoor-run' : 'walk';
  }
  return 'outdoor-run';
}

const num = (v, whole) => {
  const x = toNumber(v, whole);
  return x >= 0 ? x : null;
};

function oneWorkout(fields) {
  let minutes = num(fields.min ?? fields.minutes ?? fields.duration, true);
  if (minutes != null && minutes > 600) minutes = minutes / 60; // seconds from Shortcuts
  let miles = num(fields.mi ?? fields.miles ?? fields.distance);
  const km = num(fields.km);
  if (miles == null && km != null) miles = km * 0.6214;
  const kcal = num(fields.kcal ?? fields.cal ?? fields.energy, true);
  if (!minutes && !miles) return null;
  if (!minutes) minutes = Math.round(miles * 10);
  const endRaw = fields.end || fields.date;
  const end = endRaw && !Number.isNaN(new Date(endRaw).getTime()) ? new Date(endRaw) : new Date();
  return {
    type: fields.type || '',
    exId: guessKind(fields.type, minutes, miles),
    minutes: Math.round(minutes),
    miles: miles != null ? Math.round(miles * 100) / 100 : null,
    kcal: kcal != null ? Math.round(kcal) : null,
    end: end.toISOString(),
    guessed: !fields.type,
  };
}

export function parseWorkouts(input) {
  const out = [];
  const text = input instanceof URLSearchParams ? '' : String(input || '');
  const params = input instanceof URLSearchParams ? input : null;
  for (const line of text.split(/\n+/)) {
    const i = line.indexOf(WORKOUT_PREFIX);
    if (i < 0) continue;
    const body = line.slice(i + WORKOUT_PREFIX.length).replace(/^[:\s]+/, '');
    const fields = Object.fromEntries(new URLSearchParams(body.replace(/;/g, '&')));
    const w = oneWorkout(fields);
    if (w) out.push(w);
  }
  const fromParam = params ? params.getAll('workout') : (text.match(/(?:^|[?&\n])workout=([^&\n]+)/g) || []).map((m) => decodeURIComponent(m.replace(/^.*?workout=/, '')));
  for (const v of fromParam) {
    const [type, min, mi, kcal, end] = String(v).split('|');
    const w = oneWorkout({ type, min, mi, kcal, end });
    if (w) out.push(w);
  }
  // The single Health shortcut: last day of exercise minutes/distance/energy.
  // Filtered properly (what's already logged, under 10 min) in importWorkouts.
  const q = params || new URLSearchParams(text.replace(/^[^?]*\?/, '').replace(/[;\n]/g, '&'));
  const wmin = num(q.get('wmin'), true);
  if (wmin != null && (wmin > 600 ? wmin / 60 : wmin) >= WINDOW_MIN_MINUTES) {
    const w = oneWorkout({ type: q.get('wtype') || '', min: q.get('wmin'), mi: q.get('wmi'), kcal: q.get('wkcal') });
    if (w) out.push({ ...w, window: true, guessed: true });
  }
  return out;
}

// Add parsed workouts to state.workouts as finished cardio sessions. Skips any
// already imported (same healthId) or already logged by hand (same exercise,
// ending within 20 minutes). Returns the ids added.
export function importWorkouts(draft, list, source = 'health') {
  const added = [];
  for (const x of list || []) {
    const endMs = new Date(x.end).getTime();
    const healthId = `${x.exId}:${x.end.slice(0, 16)}`;
    if (x.window) {
      const id = importWindow(draft, x, endMs);
      if (id) added.push(id);
      continue;
    }
    const dup = draft.workouts.some(
      (w) =>
        w.healthId === healthId ||
        (w.endedAt && Math.abs(new Date(w.endedAt).getTime() - endMs) < 20 * 60000 && (w.exercises || []).some((it) => it.exId === x.exId)),
    );
    if (dup) continue;
    const ex = getExercise(x.exId, draft.customExercises);
    const start = new Date(endMs - x.minutes * 60000);
    const id = x.id || uid();
    draft.workouts.push({
      id,
      date: dateKey(start),
      startedAt: start.toISOString(),
      endedAt: x.end,
      gymId: null,
      splitDay: 'cardio',
      goal: draft.settings.trainingGoal,
      title: ex?.name || 'Cardio',
      exercises: [{ uid: uid(), exId: x.exId, rest: 0, note: '', group: null, sets: [{ id: uid(), type: 'working', done: true, minutes: x.minutes, distance: x.miles, kcal: x.kcal }] }],
      notes: '',
      prCount: 0,
      durationMin: x.minutes,
      kcal: x.kcal,
      source,
      healthId: source === 'health' ? healthId : null,
      effort: x.effort ?? null,
      kindGuessed: !!x.guessed,
    });
    added.push(id);
  }
  return added;
}

// The shortcut's day totals -> at most one "Watch workout" per day. Only the
// exercise minutes that nothing else explains count: every workout that ended
// in the 24 hours before this sync (lifts and runs logged in APEX, yesterday's
// Watch workout, older imports) is subtracted first. Syncing again the same day
// grows that day's entry instead of adding another. Kind is a guess from pace
// (distance includes everyday walking), so the effort card lets J fix it, and
// calories are left out because a day's active energy isn't the workout's.
function importWindow(draft, x, endMs) {
  if (!draft.settings?.watchWorkouts) return null; // off unless turned on in Settings › Apple Health
  if (draft.activeWorkout) return null; // those minutes are the workout in progress
  const day = dateKey(new Date(endMs));
  const mine = draft.workouts.find((w) => w.healthWindow && w.date === day);
  const others = draft.workouts.filter((w) => w !== mine && w.endedAt && endMs - t(w.endedAt) >= -60000 && endMs - t(w.endedAt) < WINDOW_MS);
  const minutes = Math.round(x.minutes - others.reduce((a, w) => a + workoutMinutes(w), 0));
  if (minutes < WINDOW_MIN_MINUTES) return null;
  let miles = x.miles != null ? Math.max(0, x.miles - others.reduce((a, w) => a + workoutMiles(w), 0)) : null;
  if (!(miles > 0) || minutes / miles < 5 || minutes / miles > 25) miles = null; // not a believable pace
  else miles = Math.round(miles * 100) / 100;
  const exId = miles ? guessKind('', minutes, miles) : 'walk';
  if (mine) {
    if (minutes <= (mine.durationMin || 0)) return null;
    const it = mine.exercises?.[0];
    const set = it?.sets?.[0];
    mine.durationMin = minutes;
    mine.startedAt = new Date(t(mine.endedAt) - minutes * 60000).toISOString();
    if (set) {
      set.minutes = minutes;
      set.distance = miles;
    }
    if (it && mine.kindGuessed) {
      it.exId = exId;
      mine.title = getExercise(exId, draft.customExercises)?.name || mine.title;
    }
    return null;
  }
  const id = uid();
  const ex = getExercise(exId, draft.customExercises);
  draft.workouts.push({
    id,
    date: day,
    startedAt: new Date(endMs - minutes * 60000).toISOString(),
    endedAt: new Date(endMs).toISOString(),
    gymId: null,
    splitDay: 'cardio',
    goal: draft.settings.trainingGoal,
    title: ex?.name || 'Cardio',
    exercises: [{ uid: uid(), exId, rest: 0, note: '', group: null, sets: [{ id: uid(), type: 'working', done: true, minutes, distance: miles, kcal: null }] }],
    notes: '',
    prCount: 0,
    durationMin: minutes,
    kcal: null,
    source: 'health',
    healthId: `window:${day}`,
    healthWindow: true,
    effort: null,
    kindGuessed: true,
  });
  return id;
}

// A run, ride or walk logged by hand covers part of that day's Watch total:
// take its minutes off the day's Watch workout, and drop it under 10 minutes.
export function absorbWatchDay(draft, w) {
  const watch = draft.workouts.find((x) => x.healthWindow && x.date === w.date && x.id !== w.id);
  if (!watch) return;
  const left = Math.round((watch.durationMin || 0) - (w.durationMin || 0));
  if (left < WINDOW_MIN_MINUTES) {
    draft.workouts = draft.workouts.filter((x) => x !== watch);
    return;
  }
  watch.durationMin = left;
  watch.startedAt = new Date(t(watch.endedAt) - left * 60000).toISOString();
  const set = watch.exercises?.[0]?.sets?.[0];
  if (set) {
    set.minutes = left;
    set.distance = null;
  }
}

// How many workouts a paste would really add (day totals already logged, or
// under 10 minutes once lifts are taken off, add none). For toasts.
export function countNewWorkouts(state, list) {
  if (!list?.length) return 0;
  const copy = structuredClone({ workouts: state.workouts || [], customExercises: state.customExercises || [], settings: state.settings || {}, activeWorkout: state.activeWorkout || null });
  return importWorkouts(copy, list).length;
}

// Finished cardio sessions from the last two days still waiting for "how hard".
export function needsEffort(state, now = Date.now()) {
  return state.workouts
    .filter((w) => w.endedAt && w.effort == null && !w.effortSkipped && now - new Date(w.endedAt).getTime() < 48 * 36e5)
    .filter((w) => (w.exercises || []).some((it) => getExercise(it.exId, state.customExercises)?.mode === 'cardio') && (w.exercises || []).every((it) => getExercise(it.exId, state.customExercises)?.mode === 'cardio'))
    .sort((a, b) => (a.endedAt < b.endedAt ? 1 : -1));
}
