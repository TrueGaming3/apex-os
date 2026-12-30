// Small, dependency-free helpers shared across the app.

export const uid = () => Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-5);

const pad = (n) => String(n).padStart(2, '0');

export const dateKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const todayKey = () => dateKey(new Date());

export const parseKey = (k) => {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(y, m - 1, d);
};

// Every date as a day number, remembered both ways: Game mode replays the whole
// history and asks for the same dates over and over. Counted in UTC, so clock
// changes can't shift a day.
const dayNums = new Map();
const numKeys = new Map();
const dayNum = (k) => {
  let n = dayNums.get(k);
  if (n === undefined) {
    const [y, m, d] = k.split('-').map(Number);
    n = Date.UTC(y, m - 1, d) / 864e5;
    dayNums.set(k, n);
  }
  return n;
};
const numKey = (n) => {
  if (!Number.isFinite(n)) return 'NaN-NaN-NaN'; // a broken date never crashes a screen
  let k = numKeys.get(n);
  if (k === undefined) numKeys.set(n, (k = new Date(n * 864e5).toISOString().slice(0, 10)));
  return k;
};

export const addDays = (k, n) => numKey(dayNum(k) + Math.trunc(Number(n) || 0));

export const daysBetween = (a, b) => dayNum(b) - dayNum(a);

export const lastNDays = (n, endKey = todayKey()) => {
  const out = [];
  for (let i = n - 1; i >= 0; i--) out.push(addDays(endKey, -i));
  return out;
};

export const weekStartKey = (k = todayKey()) => {
  const n = dayNum(k);
  return numKey(n - ((((n + 3) % 7) + 7) % 7)); // Monday first; day 0 was a Thursday
};

export const monthStartKey = (k = todayKey()) => k.slice(0, 8) + '01';
export const yearStartKey = (k = todayKey()) => k.slice(0, 5) + '01-01';

export const periodRange = (horizon, anchorKey = todayKey()) => {
  if (horizon === 'week') {
    const s = weekStartKey(anchorKey);
    return [s, addDays(s, 6)];
  }
  if (horizon === 'month') {
    const s = monthStartKey(anchorKey);
    const d = parseKey(s);
    d.setMonth(d.getMonth() + 1);
    d.setDate(0);
    return [s, dateKey(d)];
  }
  const s = yearStartKey(anchorKey);
  return [s, s.slice(0, 4) + '-12-31'];
};

export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const roundTo = (v, step = 1) => Math.round(v / step) * step;
export const sum = (arr) => arr.reduce((a, b) => a + (Number(b) || 0), 0);
export const avg = (arr) => {
  const xs = arr.filter((x) => x != null && !Number.isNaN(Number(x)));
  return xs.length ? sum(xs) / xs.length : null;
};

export const num = (v) => {
  if (v === '' || v == null) return null;
  const n = Number(String(v).replace(',', '.'));
  return Number.isFinite(n) ? n : null;
};

export const fmt = (n, digits = 0) =>
  n == null || Number.isNaN(Number(n))
    ? '–'
    : Number(n).toLocaleString('en-US', { maximumFractionDigits: digits, minimumFractionDigits: 0 });

export const fmtClock = (totalSec) => {
  const s = Math.max(0, Math.round(totalSec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  return h ? `${h}:${pad(m)}:${pad(r)}` : `${m}:${pad(r)}`;
};

export const fmtMinutes = (min) => {
  const m = Math.round(min || 0);
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r ? `${h}h ${r}m` : `${h}h`;
};

const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const fmtDay = (k, opts = {}) => {
  const d = parseKey(k);
  const base = `${MON[d.getMonth()]} ${d.getDate()}`;
  if (opts.short) return base;
  return `${DOW[d.getDay()]}, ${base}`;
};

export const relDay = (k) => {
  const diff = daysBetween(k, todayKey());
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Yesterday';
  if (diff < 7 && diff > 0) return DOW[parseKey(k).getDay()];
  return fmtDay(k, { short: true });
};

const DOW_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
// A day the way you'd say it mid-sentence, forward or back: "today",
// "tomorrow", "Friday" (next six days), "Jan 4".
export const dayWord = (k) => {
  const ahead = daysBetween(todayKey(), k);
  if (ahead === 0) return 'today';
  if (ahead === 1) return 'tomorrow';
  if (ahead === -1) return 'yesterday';
  if (ahead > 1 && ahead < 7) return DOW_LONG[parseKey(k).getDay()];
  return fmtDay(k, { short: true });
};
export const cap1 = (s) => s.charAt(0).toUpperCase() + s.slice(1);

export const greeting = () => {
  const h = new Date().getHours();
  if (h < 5) return 'Up late';
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
};

export const timeNow = () => {
  const d = new Date();
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export const fmtTime = (hhmm) => {
  if (!hhmm) return '';
  const [h, m] = hhmm.split(':').map(Number);
  const ap = h >= 12 ? 'PM' : 'AM';
  const hh = h % 12 || 12;
  return `${hh}:${pad(m)} ${ap}`;
};

export function download(filename, text, mime = 'text/plain') {
  const blob = new Blob([text], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export async function shareOrDownload(filename, text, mime = 'text/plain') {
  try {
    const file = new File([text], filename, { type: mime });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title: filename });
      return 'shared';
    }
  } catch (e) {
    if (e && e.name === 'AbortError') return 'cancelled';
  }
  download(filename, text, mime);
  return 'downloaded';
}

export function vibrate(pattern = 12) {
  try {
    if (navigator.vibrate) navigator.vibrate(pattern);
  } catch {
    /* not supported on iPhone web */
  }
}

export const isStandalone = () =>
  (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
  (typeof navigator !== 'undefined' && navigator.standalone === true);

export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
