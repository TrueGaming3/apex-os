// Strava: each run, ride and walk with its distance, time, pace, heart rate,
// climb and map. The Apple Watch syncs to Strava on its own; APEX reads Strava
// through J's Google script (lib/calendar.js GOOGLE_SCRIPT, version 3), which
// keeps the Strava keys and does the sign-in and token refresh. No server.
//
// state.strava: { clientId, connected, athlete, lastSync, lastTry, error, count }
// Imported workouts are normal finished cardio workouts with source 'strava'
// and stravaId, so recovery, records, miles, shoes and the score read them.
import { dateKey, uid } from './util.js';
import { getExercise } from '../data/exercises.js';
import { absorbWatchDay } from './health.js';

export const STRAVA_SCRIPT_VERSION = 3;
export const STRAVA_EVERY_MIN = 15;
const FIRST_DAYS = 30; // how far back the first sync looks
const MATCH_MS = 30 * 60000; // a logged session ending this close is the same one

export const stravaData = (state) => ({ clientId: '', connected: false, athlete: '', lastSync: null, lastTry: null, error: null, count: 0, ...(state.strava || {}) });

// Strava sport types -> exercise ids. Anything else (lifting, yoga, swims...) is skipped:
// lifts are logged in APEX itself.
const KINDS = [
  [/^(Run|TrailRun)$/, 'outdoor-run'],
  [/^VirtualRun$/, 'treadmill-run'],
  [/^(Walk|Hike)$/, 'walk'],
  [/Ride$|^Handcycle$|^Velomobile$/, 'bike'],
  [/^Rowing$|^VirtualRow$/, 'rower'],
  [/^Elliptical$/, 'elliptical'],
  [/^StairStepper$/, 'stair-climber'],
];

export function kindFor(type, trainer) {
  const hit = KINDS.find(([re]) => re.test(String(type || '')));
  if (!hit) return null;
  if (hit[1] === 'outdoor-run' && trainer) return 'treadmill-run';
  return hit[1];
}

export const family = (exId) => (['outdoor-run', 'treadmill-run', 'walk'].includes(exId) ? 'foot' : exId);

// One Strava activity -> the fields APEX keeps. Returns null for kinds APEX doesn't track.
export function fromStrava(a) {
  const exId = kindFor(a.type, a.trainer);
  if (!exId) return null;
  const start = new Date(a.start);
  if (Number.isNaN(start.getTime())) return null;
  const secs = Number(a.moving) || Number(a.elapsed) || 0;
  if (secs < 60) return null;
  const end = new Date(start.getTime() + (Number(a.elapsed) || secs) * 1000);
  const miles = Number(a.meters) > 0 ? Math.round((Number(a.meters) / 1609.344) * 100) / 100 : null;
  return {
    stravaId: String(a.id),
    exId,
    name: String(a.name || '').slice(0, 80),
    startedAt: start.toISOString(),
    endedAt: end.toISOString(),
    minutes: Math.round((secs / 60) * 100) / 100,
    miles,
    avgHr: Number(a.hr) > 0 ? Math.round(a.hr) : null,
    maxHr: Number(a.maxHr) > 0 ? Math.round(a.maxHr) : null,
    climbFt: Number(a.climb) > 0 ? Math.round(Number(a.climb) * 3.28084) : null,
    kcal: Number(a.kj) > 0 ? Math.round(Number(a.kj)) : null, // rides: kJ of work is about the calories burned
    polyline: String(a.map || '').slice(0, 4000),
  };
}

// Adds detailed workouts (from Strava or the Health app's export) to
// state.workouts. idField names where the outside id is kept (stravaId, hkId).
// A session already logged (same kind of thing, ending within 30 minutes)
// keeps its numbers and just gains the heart rate, climb and map.
// Returns { added, linked, ids }.
// Typed in later as "This morning", so the clock time is a guess: the same day
// with about the same distance and time is the same session.
function sameEffort(w, a) {
  if (w.source !== 'manual' || w.date !== dateKey(new Date(a.startedAt))) return false;
  const sets = (w.exercises || []).filter((it) => family(it.exId) === family(a.exId)).flatMap((it) => it.sets || []);
  const total = (k) => sets.reduce((n, s) => n + (Number(s[k]) || 0), 0);
  const near = (x, y, pct) => Math.abs(x - y) <= Math.max(x, y) * pct;
  const mins = total('minutes');
  const miles = total('distance');
  if (!mins || !a.minutes || !near(mins, a.minutes, 0.1)) return false;
  return !miles || !a.miles || near(miles, a.miles, 0.1);
}

export function importDetailed(draft, items, { source, idField }) {
  let added = 0;
  let linked = 0;
  const ids = [];
  for (const a of items || []) {
    if (!a?.extId) continue;
    if (draft.workouts.some((w) => w[idField] === a.extId)) continue;
    const endMs = new Date(a.endedAt).getTime();
    const twin = draft.workouts.find(
      (w) =>
        !w[idField] &&
        w.endedAt &&
        !w.healthWindow &&
        (w.exercises || []).some((it) => family(it.exId) === family(a.exId)) &&
        (Math.abs(new Date(w.endedAt).getTime() - endMs) < MATCH_MS || sameEffort(w, a)),
    );
    if (twin) {
      twin[idField] = a.extId;
      twin.avgHr = twin.avgHr || a.avgHr;
      twin.maxHr = twin.maxHr || a.maxHr;
      twin.climbFt = twin.climbFt ?? a.climbFt;
      twin.polyline = twin.polyline || a.polyline;
      const set = twin.exercises?.[0]?.sets?.[0];
      if (set && !set.distance && a.miles) set.distance = a.miles;
      if (set && !set.hr && a.avgHr) set.hr = a.avgHr;
      if (set && !set.kcal && a.kcal) set.kcal = a.kcal;
      linked += 1;
      ids.push(twin.id);
      continue;
    }
    const ex = getExercise(a.exId, draft.customExercises);
    const w = {
      id: uid(),
      date: dateKey(new Date(a.startedAt)),
      startedAt: a.startedAt,
      endedAt: a.endedAt,
      gymId: null,
      splitDay: 'cardio',
      goal: ['outdoor-run', 'treadmill-run'].includes(a.exId) ? 'endurance' : draft.settings.trainingGoal,
      title: a.name || ex?.name || 'Cardio',
      exercises: [{ uid: uid(), exId: a.exId, rest: 0, note: '', group: null, sets: [{ id: uid(), type: 'working', done: true, minutes: a.minutes, distance: a.miles, kcal: a.kcal, hr: a.avgHr }] }],
      notes: '',
      prCount: 0,
      durationMin: Math.round(a.minutes),
      kcal: a.kcal,
      source,
      [idField]: a.extId,
      avgHr: a.avgHr,
      maxHr: a.maxHr,
      climbFt: a.climbFt,
      polyline: a.polyline || '',
      effort: null,
      shoeId: null,
    };
    draft.workouts.push(w);
    absorbWatchDay(draft, w);
    added += 1;
    ids.push(w.id);
  }
  return { added, linked, ids };
}

// Strava activities (raw from the script, or already through fromStrava).
export function importStrava(draft, activities) {
  const items = (activities || []).map((raw) => (raw.stravaId ? raw : fromStrava(raw))).filter(Boolean).map((a) => ({ ...a, extId: a.stravaId }));
  return importDetailed(draft, items, { source: 'strava', idField: 'stravaId' });
}

// Where the next sync starts: a day before the newest Strava activity, so late
// uploads and edits are seen, or 30 days back the first time.
export function syncAfter(state, now = Date.now()) {
  const newest = state.workouts.filter((w) => w.stravaId && w.startedAt).reduce((m, w) => Math.max(m, new Date(w.startedAt).getTime()), 0);
  const from = newest ? newest - 864e5 : now - FIRST_DAYS * 864e5;
  return Math.floor(Math.max(from, now - 90 * 864e5) / 1000);
}

export function stravaDue(state, now = Date.now()) {
  const s = stravaData(state);
  if (!s.connected || !state.calendar?.googleUrl) return false;
  if (!s.lastTry) return true;
  return now - new Date(s.lastTry).getTime() >= STRAVA_EVERY_MIN * 60000;
}

// Where Strava sends J after they tap Authorize: the Google script itself.
export function stravaAuthUrl(clientId, scriptUrl) {
  const u = new URL('https://www.strava.com/oauth/authorize');
  u.searchParams.set('client_id', String(clientId));
  u.searchParams.set('redirect_uri', String(scriptUrl).split('?')[0]);
  u.searchParams.set('response_type', 'code');
  u.searchParams.set('approval_prompt', 'auto');
  u.searchParams.set('scope', 'read,activity:read_all');
  u.searchParams.set('state', 'apex');
  return u.toString();
}

// Calls the Google script. Throws a plain-words error, with .old = true when
// the script is older than version 3 and needs updating.
export async function callScript(scriptUrl, params, { timeout = 60000 } = {}) {
  if (!scriptUrl) throw new Error('Set up your Google script first (Settings › Calendar).');
  const u = new URL(String(scriptUrl).trim());
  for (const [k, v] of Object.entries(params)) u.searchParams.set(k, String(v));
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = ctrl && setTimeout(() => ctrl.abort(), timeout);
  let text = '';
  try {
    const res = await fetch(u.toString(), { method: 'GET', credentials: 'omit', cache: 'no-store', signal: ctrl?.signal });
    text = await res.text();
  } catch (e) {
    if (e?.name === 'AbortError') throw new Error('Google is slow to answer right now. APEX will try again in a few minutes.');
    throw new Error(typeof navigator !== 'undefined' && navigator.onLine === false ? 'You’re offline. APEX will try again when you’re back online.' : 'Couldn’t reach your Google script.');
  } finally {
    if (timer) clearTimeout(timer);
  }
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('Google sent back something APEX can’t read. Redeploy the script with access set to Anyone.');
  }
  if (!data || !data.strava || (Number(data.apex) || 1) < STRAVA_SCRIPT_VERSION) throw Object.assign(new Error('Your Google script needs the update that adds Strava.'), { old: true });
  return data;
}

// Decodes a Google-encoded polyline (what Strava's summary map uses) to [lat, lng] pairs.
export function decodePolyline(str) {
  const out = [];
  let i = 0;
  let lat = 0;
  let lng = 0;
  const s = String(str || '');
  while (i < s.length) {
    for (const which of [0, 1]) {
      let shift = 0;
      let result = 0;
      let b;
      do {
        b = s.charCodeAt(i++) - 63;
        result |= (b & 0x1f) << shift;
        shift += 5;
      } while (b >= 0x20 && i < s.length + 1);
      const d = result & 1 ? ~(result >> 1) : result >> 1;
      if (which === 0) lat += d;
      else lng += d;
    }
    out.push([lat / 1e5, lng / 1e5]);
  }
  return out;
}

// The other way: [lat, lng] pairs to a Google-encoded polyline (for routes from GPX).
export function encodePolyline(points) {
  let out = '';
  let pLat = 0;
  let pLng = 0;
  const enc = (v) => {
    let n = v < 0 ? ~(v << 1) : v << 1;
    let str = '';
    while (n >= 0x20) {
      str += String.fromCharCode((0x20 | (n & 0x1f)) + 63);
      n >>= 5;
    }
    return str + String.fromCharCode(n + 63);
  };
  for (const [lat, lng] of points) {
    const a = Math.round(lat * 1e5);
    const b = Math.round(lng * 1e5);
    out += enc(a - pLat) + enc(b - pLng);
    pLat = a;
    pLng = b;
  }
  return out;
}
