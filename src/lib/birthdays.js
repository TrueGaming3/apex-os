// Birthdays from your calendars go into People › Birthdays on their own.
//
// Google (through the APEX script) and iPhone Calendar (through the shortcut)
// both bring in birthday events: "Sam Lee's birthday", "Mom bday", Google's
// contact birthdays, or anything in a calendar called "Birthdays". Each one
// becomes a person with that birthday, unless People already has it.
//
// Rules, so nothing is doubled or overwritten:
// - A person with the same name (or the same first name, when the event only
//   gives one) and the same day already has it: nothing changes.
// - A person with that name and no birthday yet: the birthday is filled in.
//   A birthday you typed is never changed.
// - A yearly date under People › Dates with the same name and day: skipped.
// - Every birthday is remembered once it's seen (calendar.bdaySeen), so one
//   you delete from People doesn't come back on the next sync.
import { tokens } from './calendar.js';
import { todayKey, uid } from './util.js';

const BDAY_WORDS = /\b(happy|birthday|birthdays|bday|b-day|birth\s*day|cumpleaños|cumple|geburtstag|anniversaire|bday's)\b/gi;
const BDAY_TEST = /\b(birthday|bday|b-day|birth\s*day|cumpleaños|cumple|geburtstag|anniversaire)\b/i;
// "Sam's birthday party" is a party, maybe on another day. Skip those.
const NOT_THE_DAY = /\b(party|dinner|drinks|celebration|celebrate|bbq|brunch|lunch|surprise|gift|present|card|shopping|plan|buy|get|call|text)\b/i;
const NOT_A_NAME = new Set(['my', 'your', 'our', 'the', 'a', 'an', 'of', 'for', 'to', 'and', 'day', 's']);

const mmdd = (date) => date.slice(5, 10);

// The name in a birthday event, its day, and the age when the title gives one.
export function birthdayFromEvent(ev) {
  if (!ev || !ev.date || !ev.title) return null;
  const calSaysSo = /birthday|geburtstag|cumple|anniversaire/i.test(ev.cal || '') || String(ev.type || '').toUpperCase() === 'BIRTHDAY';
  const title = String(ev.title);
  if (!calSaysSo && !BDAY_TEST.test(title)) return null;
  // A real birthday is an all-day event. Google contact birthdays always are.
  if (!ev.allDay && !calSaysSo) return null;
  if (NOT_THE_DAY.test(title)) return null;
  const age = title.match(/\b(\d{1,3})\s*(st|nd|rd|th)\b/i);
  const name = title
    .replace(/\p{Extended_Pictographic}|️|‍/gu, ' ')
    .replace(/\b\d{1,3}\s*(st|nd|rd|th)\b/gi, ' ')
    .replace(BDAY_WORDS, ' ')
    .replace(/['’]s\b/g, ' ')
    .replace(/[-–—:|()[\]!.,"“”]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .split(' ')
    .filter((w, i, all) => !(NOT_A_NAME.has(w.toLowerCase()) && (i === 0 || i === all.length - 1)))
    .join(' ')
    .trim();
  if (!name || name.length > 40 || !/\p{L}/u.test(name) || name.split(' ').length > 5) return null;
  if (NOT_A_NAME.has(name.toLowerCase())) return null;
  const year = Number(ev.date.slice(0, 4));
  const years = age ? Number(age[1]) : null;
  return {
    // "mom" → "Mom"; a name typed with capitals stays as it is.
    name: name === name.toLowerCase() ? name.split(' ').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ') : name,
    date: ev.date,
    // With an age ("Sam's 30th birthday") the birth year is known.
    birthday: years && years < 120 ? `${year - years}${ev.date.slice(4)}` : ev.date,
    yearKnown: !!(years && years < 120),
    key: `${tokens(name).join(' ')}|${mmdd(ev.date)}`,
  };
}

const nameToks = (s) => tokens(s).filter((w) => w.length >= 2);

// People who could be this person: the same full name, or the same first name
// when the calendar only gives one word ("Mom", "Sam").
function candidates(people, name) {
  const want = nameToks(name);
  if (!want.length) return [];
  return people.filter((p) => {
    const have = nameToks(p.name);
    if (!have.length) return false;
    const full = want.length === have.length && want.every((w, i) => w === have[i]);
    const first = (want.length === 1 || have.length === 1) && want[0] === have[0];
    return full || first;
  });
}

// Adds birthdays from these events to People. Returns the names added or filled in.
// Safe to run on every sync: it only ever adds or fills in.
export function importBirthdays(draft, events, today = todayKey()) {
  const cal = draft.calendar;
  if (!cal || cal.birthdays === false) return [];
  if (!draft.settings?.enabledModules?.peopleDates) return [];
  cal.bdaySeen = cal.bdaySeen || {};
  draft.people = draft.people || [];
  const changed = [];
  for (const ev of events || []) {
    const b = birthdayFromEvent(ev);
    if (!b || cal.bdaySeen[b.key]) continue;
    cal.bdaySeen[b.key] = today;
    const same = candidates(draft.people, b.name);
    // Already there with this day: nothing to do.
    if (same.some((p) => p.birthday && mmdd(p.birthday) === mmdd(b.date))) continue;
    // A yearly date under People › Dates already covers it.
    if ((draft.dates || []).some((x) => x.yearly && mmdd(x.date) === mmdd(b.date) && nameToks(x.title).some((w) => nameToks(b.name).includes(w)))) continue;
    const blank = same.filter((p) => !p.birthday);
    // Sample data never changes your own people.
    if (ev.demo && same.length) continue;
    if (blank.length === 1) {
      blank[0].birthday = b.birthday;
      blank[0].birthYearKnown = b.yearKnown;
      blank[0].birthdayFrom = ev.source;
      changed.push(blank[0].name);
      continue;
    }
    // Someone with that full name has a different birthday you typed: keep yours.
    if (same.some((p) => nameToks(p.name).join(' ') === nameToks(b.name).join(' '))) continue;
    draft.people.push({
      id: ev.demo ? `demo-p-${uid()}` : uid(),
      createdAt: new Date().toISOString(),
      name: b.name,
      everyDays: null,
      birthday: b.birthday,
      birthYearKnown: b.yearKnown,
      notes: '',
      gifts: '',
      lastContact: null,
      birthdayFrom: ev.source,
    });
    changed.push(b.name);
  }
  if (changed.length) cal.bdayLast = { at: new Date().toISOString(), names: changed.slice(0, 50), count: changed.length };
  return changed;
}
