// Plain-language capture: "Pay rent every month on the 1st", "call mom tomorrow
// 5pm !", "buy eggs, milk and rice". Works offline, no AI.
import { addDays, dateKey, parseKey, todayKey, weekStartKey } from './util.js';
import { addMonths, dowOf, firstDate } from './recur.js';

const DAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
const DAY_RE = 'sun(?:day)?s?|mon(?:day)?s?|tue(?:s|sday|sdays)?|wed(?:nesday|nesdays|s)?|thu(?:r|rs|rsday|rsdays)?|fri(?:day)?s?|sat(?:urday)?s?';
const FULL_DAY_RE = 'sundays?|mondays?|tuesdays?|wednesdays?|thursdays?|fridays?|saturdays?';
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const MONTH_RE = 'jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?';

const dayNum = (w) => DAYS.findIndex((d) => d.startsWith(w.toLowerCase().slice(0, 3)));
const monthNum = (w) => MONTHS.indexOf(w.toLowerCase().slice(0, 3));
const pad = (n) => String(n).padStart(2, '0');
const hhmm = (h, m = 0) => `${pad(h)}:${pad(m)}`;

// The next date with this weekday, counting today.
const upcoming = (dow, from) => addDays(from, (dow - dowOf(from) + 7) % 7);

export function parseQuick(input, { today = todayKey(), now = new Date() } = {}) {
  let s = ` ${String(input || '').replace(/\s+/g, ' ').trim()} `;
  // Morning or evening, from the words around the time ("breakfast at 7", "tomorrow night at 9").
  const half = /\bmorning\b/i.test(s)
    ? 'am'
    : /\b(?:tonight|night|evening|afternoon)\b/i.test(s)
      ? 'pm'
      : /\b(?:breakfast|wake ?up|sunrise)\b/i.test(s)
        ? 'am'
        : /\b(?:dinner|supper|movies?|party|drinks|concert|date night)\b/i.test(s)
          ? 'pm'
          : null;
  // "Ran 3 miles in 28 min" already happened: "in 28 min" is how long it took.
  const past = /^\s*(?:i\s+)?(?:just\s+)?(?:ran|jogged|walked|biked|cycled|rode|swam|hiked|rowed|did|finished)\b/i.test(s);
  const out = { title: '', date: null, time: null, repeat: null, minutes: null, priority: false, area: '', dest: 'task', items: [] };
  const take = (re, fn) => {
    const m = s.match(re);
    if (!m) return false;
    if (fn(m) === false) return false;
    s = `${s.slice(0, m.index)} ${s.slice(m.index + m[0].length)}`;
    return true;
  };

  // Where it goes.
  const dest = s.match(/^\s*(?:grocer(?:y|ies)|shopping(?: list)?)\s*[:\-]\s*(.+)$/i) || s.match(/^\s*buy\s+(.+)$/i);
  const explicit = /^\s*(?:grocer|shopping)/i.test(s);
  const note = s.match(/^\s*(?:note|idea|remember)\s*[:\-]\s*(.+)$/i);
  if (note) {
    out.dest = 'note';
    out.title = note[1].trim();
    return out;
  }
  if (dest) out.dest = 'grocery';

  take(/\s#([\p{L}\d][\p{L}\d_-]*)/u, (m) => (out.area = m[1].replace(/_/g, ' ')));
  take(/\s!{1,3}(?=\s)/, () => (out.priority = true));
  take(/!{2,3}(?=s*$)/, () => (out.priority = true));

  // "friday night", "tomorrow morning".
  const PART = '(?:\\s+(morning|afternoon|evening|night))?';
  const part = (w) => {
    if (w && !out.time) out.time = { morning: '09:00', afternoon: '14:00', evening: '18:00', night: '20:00' }[w.toLowerCase()];
    return true;
  };

  // Repeats.
  const rep = (r) => (out.repeat = { every: 1, unit: 'day', days: null, dom: null, from: 'due', ...r });
  take(new RegExp(`\\s(?:every|each)\\s+other\\s+(${DAY_RE})\\b${PART}`, 'i'), (m) => part(m[2]) && rep({ every: 2, unit: 'week', days: [dayNum(m[1])] })) ||
    take(/\s(?:on\s+)?(?:the\s+)?last day of (?:every|each|the)\s+month\b/i, () => rep({ unit: 'month', dom: 31 })) ||
    take(/\s(?:every|each)\s+other\s+(day|week|month|year)\b/i, (m) => rep({ every: 2, unit: m[1].toLowerCase() })) ||
    take(/\s(?:every|each)\s+(\d{1,3})\s+(day|week|month|year)s?\b/i, (m) => rep({ every: Number(m[1]), unit: m[2].toLowerCase() })) ||
    take(/\s(?:every|each)\s+week ?days?\b|\son weekdays\b/i, () => rep({ unit: 'week', days: [1, 2, 3, 4, 5] })) ||
    take(/\s(?:every|each)\s+weekends?\b/i, () => rep({ unit: 'week', days: [6, 0] })) ||
    take(new RegExp(`\\s(?:every|each)\\s+((?:${DAY_RE})(?:(?:\\s*,\\s*(?:and\\s+)?|\\s+and\\s+|\\s*&\\s*|\\s*/\\s*)(?:${DAY_RE}))*)\\b${PART}`, 'i'), (m) => {
      const days = [...new Set((m[1].match(new RegExp(DAY_RE, 'gi')) || []).map(dayNum))];
      if (!days.length) return false;
      part(m[2]);
      return rep({ unit: 'week', days });
    }) ||
    take(/\s(?:every|each)\s+(?:month\s+)?(?:on\s+)?(?:the\s+)?(\d{1,2})(?:st|nd|rd|th)(?:\s+of\s+(?:the|each|every)\s+month)?\b/i, (m) => (Number(m[1]) >= 1 && Number(m[1]) <= 31 ? rep({ unit: 'month', dom: Number(m[1]) }) : false)) ||
    take(/\s(?:every|each)\s+morning\b/i, () => { rep({ unit: 'day' }); out.time = '08:00'; return true; }) ||
    take(/\s(?:every|each)\s+(?:evening|night)\b/i, () => { rep({ unit: 'day' }); out.time = '20:00'; return true; }) ||
    take(/\s(?:every|each)\s+(day|week|month|year)\b/i, (m) => rep({ unit: m[1].toLowerCase() })) ||
    take(/\s(daily|weekly|monthly|yearly|annually)\b/i, (m) => rep({ unit: { daily: 'day', weekly: 'week', monthly: 'month', yearly: 'year', annually: 'year' }[m[1].toLowerCase()] }));
  if (out.repeat?.unit === 'month' && !out.repeat.dom) take(/\s(?:on\s+)?the\s+(\d{1,2})(?:st|nd|rd|th)?\b/i, (m) => (Number(m[1]) >= 1 && Number(m[1]) <= 31 ? (out.repeat.dom = Number(m[1])) : false));

  // Relative: "in 20 minutes", "in 3 days".
  if (!past) take(/\sin\s+(\d{1,3}|an?|one|two|three)\s+(min(?:ute)?s?|hours?|hrs?|days?|weeks?|months?)\b/i, (m) => {
    const n = { a: 1, an: 1, one: 1, two: 2, three: 3 }[m[1].toLowerCase()] || Number(m[1]);
    const u = m[2].toLowerCase();
    if (u.startsWith('min') || u.startsWith('h')) {
      const t = new Date(now.getTime() + n * (u.startsWith('h') ? 3600e3 : 60e3));
      out.date = dateKey(t);
      out.time = hhmm(t.getHours(), t.getMinutes());
    } else if (u.startsWith('day')) out.date = addDays(today, n);
    else if (u.startsWith('week')) out.date = addDays(today, n * 7);
    else out.date = addMonths(today, n);
    return true;
  });

  // Length: "30m", "for 1.5 hours".
  take(/\s(?:for\s+)?(\d+(?:\.\d+)?)\s?(minutes?|mins?|m|hours?|hrs?|h)\b(?!\w)/i, (m) => {
    const n = Number(m[1]) * (/^h/i.test(m[2]) ? 60 : 1);
    if (n < 1 || n > 720) return false;
    out.minutes = Math.round(n);
    return true;
  });

  // Dates.
  const fromMD = (mo, d, y = null) => {
    if (mo < 0 || mo > 11 || d < 1 || d > 31) return false;
    const year = y ? (y < 100 ? 2000 + y : y) : parseKey(today).getFullYear();
    let k = dateKey(new Date(year, mo, d));
    if (parseKey(k).getMonth() !== mo) return false;
    if (!y && k < today) k = dateKey(new Date(year + 1, mo, d));
    out.date = k;
    return true;
  };
  if (!out.date) {
    const lead = '\\s(?:(?:on|by|due|this|for)\\s+)?';
    take(/\s(?:on\s+|by\s+)?(\d{4})-(\d{2})-(\d{2})\b/, (m) => fromMD(Number(m[2]) - 1, Number(m[3]), Number(m[1]))) ||
      take(/\s(?:the )?day after tomorrow\b/i, () => (out.date = addDays(today, 2))) ||
      take(new RegExp(`\\s(?:by\\s+|for\\s+)?(?:tomorrow|tmrw|tmr|tomorow)\\b${PART}`, 'i'), (m) => (out.date = addDays(today, 1)) && part(m[1])) ||
      take(/\stonight\b/i, () => { out.date = today; if (!out.time) out.time = '20:00'; return true; }) ||
      take(/\s(?:by\s+|for\s+)?today\b/i, () => (out.date = today)) ||
      take(/\s(?:this|on the) weekend\b/i, () => (out.date = dowOf(today) === 0 ? today : upcoming(6, today))) ||
      take(/\snext weekend\b/i, () => (out.date = addDays(weekStartKey(today), 12))) ||
      take(/\snext week\b/i, () => (out.date = addDays(weekStartKey(today), 7))) ||
      take(/\snext month\b/i, () => (out.date = addMonths(today, 1, 1))) ||
      take(/\snext year\b/i, () => (out.date = `${Number(today.slice(0, 4)) + 1}-01-01`)) ||
      take(new RegExp(`\\s(?:on\\s+|by\\s+)?next\\s+(${DAY_RE})\\b${PART}`, 'i'), (m) => (out.date = addDays(weekStartKey(today), 7 + ((dayNum(m[1]) + 6) % 7))) && part(m[2])) ||
      take(new RegExp(`${lead}(${MONTH_RE})\\.?\\s+(\\d{1,2})(?:st|nd|rd|th)?(?:,?\\s+(\\d{4}))?\\b`, 'i'), (m) => fromMD(monthNum(m[1]), Number(m[2]), m[3] ? Number(m[3]) : null)) ||
      take(new RegExp(`${lead}(?:the\\s+)?(\\d{1,2})(?:st|nd|rd|th)?\\s+(?:of\\s+)?(${MONTH_RE})\\b`, 'i'), (m) => fromMD(monthNum(m[2]), Number(m[1]))) ||
      take(/\s(?:on\s+|by\s+)?(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/, (m) => fromMD(Number(m[1]) - 1, Number(m[2]), m[3] ? Number(m[3]) : null)) ||
      take(new RegExp(`\\s(?:(?:on|by|this|due)\\s+)?(${FULL_DAY_RE})\\b${PART}`, 'i'), (m) => (out.date = upcoming(dayNum(m[1]), today)) && part(m[2])) ||
      // Short names ("sat", "sun") only count where a date makes sense.
      take(new RegExp(`\\s(?:(?:on|by|this|due)\\s+)?(${DAY_RE})\\b${PART}(?=\\s*$|\\s*[,.!#]|\\s+(?:at\\s+|@\\s*)?\\d|\\s+at\\s)`, 'i'), (m) => (out.date = upcoming(dayNum(m[1]), today)) && part(m[2])) ||
      (!out.repeat && take(/\s(?:on|by)\s+the\s+(\d{1,2})(?:st|nd|rd|th)\b/i, (m) => {
        const d = Number(m[1]);
        if (d < 1 || d > 31) return false;
        return (out.date = firstDate({ unit: 'month', dom: d }, today));
      }));
  }

  // Times.
  const clock = (h, m, ap) => {
    let hour = Number(h);
    const min = Number(m || 0);
    if (hour > 23 || min > 59) return false;
    if (ap) {
      if (hour < 1 || hour > 12) return false;
      hour = (hour % 12) + (/^p/i.test(ap) ? 12 : 0);
    }
    out.time = hhmm(hour, min);
    return true;
  };
  // No am/pm: use the words around it, else 8 to 11 is morning and the rest is afternoon or evening.
  const guess = (h, m) => {
    const n = Number(h);
    if (n < 1 || n > 12 || /^0/.test(h)) return clock(h, m);
    if (n === 12) return clock(12, m);
    return clock(h, m, half || (n >= 8 && n < 12 ? 'am' : 'pm'));
  };
  take(/\s(?:at\s+|by\s+|@\s?)?(\d{1,2})(?::(\d{2}))?\s?(am|pm|a\.m\.|p\.m\.)(?=[\s,.])/i, (m) => clock(m[1], m[2], m[3])) ||
    take(/\s(?:at\s+|by\s+|@\s?)?(\d{1,2}):(\d{2})\b/, (m) => guess(m[1], m[2])) ||
    take(/\s(?:at|@)\s?(\d{1,2})(?=[\s,.])/i, (m) => guess(m[1], 0)) ||
    take(/\s(?:at\s+)?noon\b/i, () => clock(12, 0)) ||
    take(/\s(?:in the|this)\s+morning\b/i, () => clock(9, 0)) ||
    take(/\s(?:in the|this)\s+afternoon\b/i, () => clock(14, 0)) ||
    take(/\s(?:in the|this)\s+evening\b/i, () => clock(18, 0));

  if (out.time && !out.date && !out.repeat) {
    const passed = out.time <= hhmm(now.getHours(), now.getMinutes()) && dateKey(now) === today;
    out.date = passed ? addDays(today, 1) : today;
  }
  if (out.repeat && !out.date) out.date = firstDate(out.repeat, today);
  // Remember the weekday, so finishing late never moves the schedule.
  if (out.repeat?.unit === 'week' && !out.repeat.days?.length && out.date) out.repeat.days = [dowOf(out.date)];
  if (out.repeat?.unit === 'month' && !out.repeat.dom && out.date) out.repeat.dom = parseKey(out.date).getDate();

  s = s.replace(/\s+/g, ' ').replace(/\s+([,.;])/g, '$1').trim();
  s = s.replace(/^(?:remind me to|remember to|i need to|i have to|need to|don'?t forget to)\s+/i, '');
  s = s.replace(/[\s,;-]+(?:on|at|by|for|every|due|in)?\s*[,.;-]*$/i, '').trim();
  out.title = s ? s[0].toUpperCase() + s.slice(1) : '';

  // "Buy concert tickets friday" is a task; "buy eggs and milk" is groceries.
  if (out.dest === 'grocery' && !explicit && (out.date || out.time || out.repeat)) out.dest = 'task';
  if (out.dest === 'grocery') {
    const list = out.title.replace(/^\s*(?:grocer(?:y|ies)|shopping(?: list)?)\s*[:\-]\s*/i, '').replace(/^(?:buy|pick up|grab)\s+(?:some\s+)?/i, '');
    out.items = list.split(/\s*,\s*(?:and\s+)?|\s+and\s+|\s*&\s*/i).map((x) => x.trim()).filter(Boolean);
  }
  return out;
}

// Splits a brain dump into separate thoughts (one per line, or per sentence).
export function splitDump(text) {
  return String(text || '')
    .split(/\n+/)
    .map((x) => x.replace(/^\s*(?:[-*•]|\d{1,2}[.)])\s+/, ''))
    .flatMap((x) => x.split(/[.;]\s+(?=\S)/))
    .map((x) => x.replace(/[.;]+$/, '').trim())
    .filter(Boolean);
}
