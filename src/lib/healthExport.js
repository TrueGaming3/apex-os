// Import workouts from the Health app's own export (Health › your picture ›
// Export All Health Data). Free, no subscription, and it has every Apple Watch
// workout with distance, time, heart rate, calories, climb and the GPS route.
//
// The export is a zip that can be hundreds of MB (export.xml holds every heart
// beat sample too), so nothing is loaded whole: the zip's directory is read
// from the end of the file, export.xml is unzipped as a stream, and only the
// <Workout> blocks are kept. Routes are read from workout-routes/*.gpx for the
// last 90 days. Results go through lib/strava.js importDetailed, with idField
// hkId, so a run you logged by hand is linked rather than doubled.
import { encodePolyline } from './strava.js';

// ---------- zip ----------

const u16 = (v, o) => v.getUint16(o, true);
const u32 = (v, o) => v.getUint32(o, true);
const u64 = (v, o) => u32(v, o) + u32(v, o + 4) * 2 ** 32;

async function bytes(file, start, end) {
  return new DataView(await file.slice(start, end).arrayBuffer());
}

// Reads the zip's central directory: [{ name, method, compSize, size, offset }].
export async function zipEntries(file) {
  const tailLen = Math.min(file.size, 65536 + 22);
  const tail = await bytes(file, file.size - tailLen, file.size);
  let eocd = -1;
  for (let i = tailLen - 22; i >= 0; i -= 1) {
    if (u32(tail, i) === 0x06054b50) {
      eocd = i;
      break;
    }
  }
  if (eocd < 0) throw new Error('That isn’t a zip file. Pick the export.zip the Health app made.');
  let count = u16(tail, eocd + 10);
  let cdSize = u32(tail, eocd + 12);
  let cdOffset = u32(tail, eocd + 16);
  // Zip64 (exports over 4 GB, or with lots of route files).
  if (cdOffset === 0xffffffff || count === 0xffff) {
    const loc = eocd - 20;
    if (loc >= 0 && u32(tail, loc) === 0x07064b50) {
      const z64At = u64(tail, loc + 8);
      const z64 = await bytes(file, z64At, z64At + 56);
      count = u64(z64, 32);
      cdSize = u64(z64, 40);
      cdOffset = u64(z64, 48);
    }
  }
  const cd = await bytes(file, cdOffset, cdOffset + cdSize);
  const dec = new TextDecoder();
  const out = [];
  let p = 0;
  for (let n = 0; n < count && p + 46 <= cd.byteLength; n += 1) {
    if (u32(cd, p) !== 0x02014b50) break;
    const method = u16(cd, p + 10);
    let compSize = u32(cd, p + 20);
    let size = u32(cd, p + 24);
    const nameLen = u16(cd, p + 28);
    const extraLen = u16(cd, p + 30);
    const commentLen = u16(cd, p + 32);
    let offset = u32(cd, p + 42);
    const name = dec.decode(new Uint8Array(cd.buffer, cd.byteOffset + p + 46, nameLen));
    // Zip64 extra field: the real sizes and offset, in this order, only for the ones maxed out.
    let e = p + 46 + nameLen;
    const eEnd = e + extraLen;
    while (e + 4 <= eEnd) {
      const id = u16(cd, e);
      const len = u16(cd, e + 2);
      if (id === 0x0001) {
        let q = e + 4;
        if (size === 0xffffffff) {
          size = u64(cd, q);
          q += 8;
        }
        if (compSize === 0xffffffff) {
          compSize = u64(cd, q);
          q += 8;
        }
        if (offset === 0xffffffff) offset = u64(cd, q);
      }
      e += 4 + len;
    }
    out.push({ name, method, compSize, size, offset });
    p += 46 + nameLen + extraLen + commentLen;
  }
  return out;
}

// A stream of one entry's unzipped bytes.
export async function entryStream(file, entry) {
  const head = await bytes(file, entry.offset, entry.offset + 30);
  if (u32(head, 0) !== 0x04034b50) throw new Error('The export file looks damaged. Export it again.');
  const start = entry.offset + 30 + u16(head, 26) + u16(head, 28);
  const raw = file.slice(start, start + entry.compSize).stream();
  if (entry.method === 0) return raw;
  if (entry.method !== 8) throw new Error('The export is packed in a way APEX can’t open.');
  if (typeof DecompressionStream === 'undefined') throw new Error('This browser can’t unzip. Update iOS and try again.');
  return raw.pipeThrough(new DecompressionStream('deflate-raw'));
}

export async function entryText(file, entry) {
  return new Response(await entryStream(file, entry)).text();
}

// ---------- workouts ----------

const KINDS = {
  Running: 'outdoor-run',
  Walking: 'walk',
  Hiking: 'walk',
  Cycling: 'bike',
  HandCycling: 'bike',
  Rowing: 'rower',
  Elliptical: 'elliptical',
  StairClimbing: 'stair-climber',
  Stairs: 'stair-climber',
  JumpRope: 'jump-rope',
  Boxing: 'shadow-boxing',
  Kickboxing: 'shadow-boxing',
};
const NAMES = { 'outdoor-run': 'Run', 'treadmill-run': 'Treadmill run', walk: 'Walk', bike: 'Ride', rower: 'Row', elliptical: 'Elliptical', 'stair-climber': 'Stairs', 'jump-rope': 'Jump rope', 'shadow-boxing': 'Boxing' };

const attrs = (tag) => {
  const o = {};
  for (const m of tag.matchAll(/(\w+)="([^"]*)"/g)) o[m[1]] = m[2];
  return o;
};

// "2026-12-01 07:10:00 -0600" -> a Date.
export function hkDate(s) {
  const m = String(s || '').match(/^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2}:\d{2}) ([+-])(\d{2})(\d{2})$/);
  const d = m ? new Date(`${m[1]}T${m[2]}${m[3]}${m[4]}:${m[5]}`) : new Date(s);
  return Number.isNaN(d.getTime()) ? null : d;
}

const toMiles = (v, unit) => (unit === 'km' ? v * 0.621371 : unit === 'm' ? v / 1609.344 : unit === 'yd' ? v / 1760 : v);
const toKcal = (v, unit) => (unit === 'kJ' ? v / 4.184 : v);
const toFeet = (value) => {
  const m = String(value || '').match(/([\d.]+)\s*(cm|m|ft)?/);
  if (!m) return null;
  const v = Number(m[1]);
  return Math.round(m[2] === 'cm' ? v / 30.48 : m[2] === 'm' ? v * 3.28084 : v);
};

// One <Workout>…</Workout> block -> the shape importDetailed takes, or null
// for kinds APEX doesn't track as cardio (lifting, yoga and so on).
export function parseWorkoutBlock(block) {
  const open = block.match(/^<Workout\b[^>]*>/)?.[0] || '';
  const a = attrs(open);
  const type = String(a.workoutActivityType || '').replace('HKWorkoutActivityType', '');
  let exId = KINDS[type];
  if (!exId) return null;
  const start = hkDate(a.startDate);
  const end = hkDate(a.endDate);
  if (!start || !end) return null;
  const meta = {};
  for (const m of block.matchAll(/<MetadataEntry\b[^>]*>/g)) {
    const x = attrs(m[0]);
    meta[x.key] = x.value;
  }
  if (exId === 'outdoor-run' && meta.HKIndoorWorkout === '1') exId = 'treadmill-run';
  let minutes = Number(a.duration) || (end - start) / 60000;
  if (a.durationUnit === 's') minutes /= 60;
  if (a.durationUnit === 'hr') minutes *= 60;
  let miles = Number(a.totalDistance) > 0 ? toMiles(Number(a.totalDistance), a.totalDistanceUnit) : null;
  let kcal = Number(a.totalEnergyBurned) > 0 ? toKcal(Number(a.totalEnergyBurned), a.totalEnergyBurnedUnit) : null;
  let avgHr = null;
  let maxHr = null;
  for (const m of block.matchAll(/<WorkoutStatistics\b[^>]*>/g)) {
    const x = attrs(m[0]);
    const t = x.type || '';
    if (/Distance(WalkingRunning|Cycling|Rowing|Swimming)?$/.test(t) && Number(x.sum) > 0 && !miles) miles = toMiles(Number(x.sum), x.unit);
    else if (/ActiveEnergyBurned$/.test(t) && Number(x.sum) > 0 && !kcal) kcal = toKcal(Number(x.sum), x.unit);
    else if (/HeartRate$/.test(t)) {
      if (Number(x.average) > 0) avgHr = Math.round(Number(x.average));
      if (Number(x.maximum) > 0) maxHr = Math.round(Number(x.maximum));
    }
  }
  if (minutes < 1) return null;
  const route = block.match(/<FileReference\s+path="([^"]+)"/)?.[1] || null;
  return {
    extId: `hk:${type}:${start.toISOString().slice(0, 16)}`,
    exId,
    name: '',
    startedAt: start.toISOString(),
    endedAt: end.toISOString(),
    minutes: Math.round(minutes * 100) / 100,
    miles: miles ? Math.round(miles * 100) / 100 : null,
    kcal: kcal ? Math.round(kcal) : null,
    avgHr,
    maxHr,
    climbFt: meta.HKElevationAscended ? toFeet(meta.HKElevationAscended) : null,
    polyline: '',
    route,
    kindName: NAMES[exId],
  };
}

// Streams export.xml and calls onWorkout for each cardio workout. onProgress
// gets 0..1 by bytes read.
export async function scanWorkouts(stream, { total = 0, onWorkout, onProgress } = {}) {
  const reader = stream.getReader();
  const dec = new TextDecoder();
  let buf = '';
  let read = 0;
  let last = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (value) {
      read += value.byteLength;
      buf += dec.decode(value, { stream: true });
    }
    for (;;) {
      const i = buf.indexOf('<Workout ');
      if (i < 0) {
        buf = buf.slice(-16); // keep a possible partial "<Workout"
        break;
      }
      const gt = buf.indexOf('>', i);
      if (gt < 0) {
        buf = buf.slice(i);
        break;
      }
      let end;
      if (buf[gt - 1] === '/') end = gt + 1;
      else {
        const close = buf.indexOf('</Workout>', gt);
        if (close < 0) {
          buf = buf.slice(i);
          break;
        }
        end = close + '</Workout>'.length;
      }
      const w = parseWorkoutBlock(buf.slice(i, end));
      if (w) onWorkout(w);
      buf = buf.slice(end);
    }
    if (onProgress && total && read - last > 4e6) {
      last = read;
      onProgress(Math.min(0.99, read / total));
    }
    if (done) break;
  }
}

// GPX text -> a polyline of at most ~200 points.
export function gpxToPolyline(text) {
  const pts = [];
  for (const m of String(text).matchAll(/<trkpt\b[^>]*>/g)) {
    const lat = Number(m[0].match(/lat="([-\d.]+)"/)?.[1]);
    const lon = Number(m[0].match(/lon="([-\d.]+)"/)?.[1]);
    if (Number.isFinite(lat) && Number.isFinite(lon)) pts.push([lat, lon]);
  }
  if (pts.length < 2) return '';
  const step = Math.max(1, Math.ceil(pts.length / 200));
  const keep = pts.filter((_, i) => i % step === 0);
  if (keep[keep.length - 1] !== pts[pts.length - 1]) keep.push(pts[pts.length - 1]);
  return encodePolyline(keep);
}

const ROUTE_DAYS = 90;

// The whole job: zip file in, workouts out (newest last), routes filled in
// for the last 90 days.
export async function readHealthExport(file, { onProgress } = {}) {
  const entries = await zipEntries(file);
  const xml = entries.find((e) => /(^|\/)export\.xml$/.test(e.name));
  if (!xml) throw new Error('No export.xml inside. Pick the export.zip from Health › your picture › Export All Health Data.');
  const list = [];
  await scanWorkouts(await entryStream(file, xml), { total: xml.compSize, onWorkout: (w) => list.push(w), onProgress: (f) => onProgress?.(f * 0.9) });
  const since = Date.now() - ROUTE_DAYS * 864e5;
  const byName = new Map(entries.map((e) => [e.name.replace(/^[^/]*\//, '/'), e]));
  const withRoutes = list.filter((w) => w.route && new Date(w.startedAt).getTime() >= since);
  let n = 0;
  for (const w of withRoutes) {
    const e = byName.get(w.route) || entries.find((x) => x.name.endsWith(w.route));
    if (e) {
      try {
        w.polyline = gpxToPolyline(await entryText(file, e));
      } catch {
        /* a missing route is fine */
      }
    }
    n += 1;
    onProgress?.(0.9 + (0.1 * n) / withRoutes.length);
  }
  return list.sort((a, b) => (a.startedAt < b.startedAt ? -1 : 1));
}
