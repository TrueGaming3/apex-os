// Calendar files: the one way a website can get a lock-screen alert on iPhone.
// You open the file, tap Add, and iPhone Calendar rings at the right time.
import { shareOrDownload, uid, addDays } from './util.js';

const esc = (s = '') => String(s).replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/([,;])/g, '\\$1');
const day = (k) => k.replace(/-/g, '');
const DOW = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];

export function rrule(r) {
  if (!r) return '';
  const freq = { day: 'DAILY', week: 'WEEKLY', month: 'MONTHLY', year: 'YEARLY' }[r.unit] || 'DAILY';
  const parts = [`FREQ=${freq}`];
  if (r.every > 1) parts.push(`INTERVAL=${r.every}`);
  if (r.unit === 'week' && r.days?.length) parts.push(`BYDAY=${r.days.map((d) => DOW[d]).join(',')}`);
  // The 29th to 31st fall back to the last day in short months, like the app does.
  if (r.unit === 'month' && r.dom) parts.push(r.dom > 28 ? `BYMONTHDAY=${Array.from({ length: r.dom - 27 }, (_, i) => 28 + i).join(',')};BYSETPOS=-1` : `BYMONTHDAY=${r.dom}`);
  return `RRULE:${parts.join(';')}`;
}

// events: [{ title, date, time?, minutes?, repeat?, notes?, alarm? (minutes before) }]
export function buildICS(events) {
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const out = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//APEX OS//EN', 'CALSCALE:GREGORIAN'];
  for (const e of events) {
    out.push('BEGIN:VEVENT', `UID:${uid()}@apex-os`, `DTSTAMP:${stamp}`);
    if (e.time) {
      out.push(`DTSTART:${day(e.date)}T${e.time.replace(':', '')}00`, `DURATION:PT${Math.max(5, e.minutes || 15)}M`);
    } else {
      out.push(`DTSTART;VALUE=DATE:${day(e.date)}`, `DTEND;VALUE=DATE:${day(addDays(e.date, 1))}`);
    }
    out.push(`SUMMARY:${esc(e.title)}`);
    if (e.notes) out.push(`DESCRIPTION:${esc(e.notes)}`);
    const rule = rrule(e.repeat);
    if (rule) out.push(rule);
    out.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(e.title)}`, `TRIGGER:${e.time ? `-PT${e.alarm || 0}M` : 'PT9H'}`, 'END:VALARM', 'END:VEVENT');
  }
  out.push('END:VCALENDAR');
  return out.join('\r\n') + '\r\n';
}

export const addToCalendar = (events, name = 'reminder') => shareOrDownload(`${name.replace(/[^\w-]+/g, '-').slice(0, 40) || 'reminder'}.ics`, buildICS(events), 'text/calendar');
