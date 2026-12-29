import React, { useState } from 'react';
import { Mic, Sparkles, ArrowUp, CalendarDays, Clock3, Repeat, ShoppingBasket, Star, Footprints, NotebookPen, Inbox as InboxIcon } from 'lucide-react';
import { useStore } from '../state/store.jsx';
import { TextInput, toast, cx } from './ui.jsx';
import { parseQuick } from '../lib/quickadd.js';
import { describeRepeat } from '../lib/recur.js';
import { makeTask } from '../lib/tasks.js';
import { groceryKey, guessAisle } from '../lib/kitchen.js';
import { fmtDuration, makeRunWorkout, parseClock } from '../lib/fitness.js';
import { openTell } from './TellApex.jsx';
import { addDays, fmtDay, fmtMinutes, fmtTime, todayKey, uid } from '../lib/util.js';

const dayWord = (k) => (k === todayKey() ? 'Today' : k === addDays(todayKey(), 1) ? 'Tomorrow' : fmtDay(k));

// Turns one typed line into a task, groceries, a note or an inbox item.
export function saveQuick(draft, text, { plain = 'inbox' } = {}) {
  const run = parseRun(text);
  if (run && draft.settings.enabledModules.runCoach !== false) {
    draft.workouts.push(makeRunWorkout(draft, run));
    return `Logged ${run.miles ? `${run.miles} mi` : `${run.minutes} min`}${run.miles ? ` in ${fmtDuration(run.minutes)}` : ''} for today`;
  }
  const q = parseQuick(text);
  if (q.dest === 'note') {
    draft.notes.unshift({ id: uid(), title: '', text: q.title, pinned: false, at: new Date().toISOString() });
    return 'Saved to notes';
  }
  if (q.dest === 'grocery' && q.items.length) {
    for (const name of q.items) if (!draft.grocery.some((g) => !g.checked && groceryKey(g.name) === groceryKey(name))) draft.grocery.push({ id: uid(), name, key: groceryKey(name), amounts: [], aisle: guessAisle(name), checked: false, source: 'manual' });
    return `Added ${q.items.length === 1 ? q.items[0] : `${q.items.length} items`} to groceries`;
  }
  const title = q.title || text.trim();
  const scheduled = q.date || q.repeat;
  if (!scheduled && plain === 'inbox' && draft.settings.enabledModules.inboxCapture) {
    draft.inbox.unshift({ id: uid(), text: text.trim(), at: new Date().toISOString() });
    return 'Saved to your inbox';
  }
  const date = q.date || todayKey();
  const top3 = draft.tasks.filter((t) => t.date === date && t.priority).length;
  draft.tasks.push(makeTask({ title, date, time: q.time, minutes: q.minutes, priority: q.priority && top3 < 3, repeat: q.repeat, area: q.area }));
  return `Added for ${dayWord(date).replace(/^T(oday|omorrow)$/, 't$1')}`;
}

// "Ran 3 miles in 28 min", "walked 20 minutes": already done, so log it.
export function parseRun(text) {
  const t = String(text || '').trim();
  const m = t.match(/^(?:i\s+)?(?:just\s+)?(ran|jogged|walked|biked|cycled)\b(.*)$/i);
  if (!m || /\b(yesterday|last|tomorrow|on (?:mon|tue|wed|thu|fri|sat|sun))/i.test(m[2])) return null;
  const time = m[2].match(/(?:(\d+(?:\.\d+)?)\s*(?:hours?|hrs?|h)\b)?\s*(?:and\s+)?(?:(\d+(?:\.\d+)?)\s*(?:minutes?|mins?|m)\b)/i) || m[2].match(/(\d+(?:\.\d+)?)\s*(?:hours?|hrs?)\b/i);
  const clock = m[2].match(/\b(\d{1,2}(?::\d{2}){1,2})\b/);
  const minutes = clock ? parseClock(clock[1]) : time ? (Number(time[1]) || 0) * 60 + (Number(time[2]) || 0) : 0;
  if (!minutes || minutes > 900) return null;
  const dist = m[2].match(/(\d+(?:\.\d+)?)\s*(miles?|mi|kilometers?|kms?|k)\b/i);
  const miles = dist ? Math.round(Number(dist[1]) * (/^k/i.test(dist[2]) ? 0.621371 : 1) * 100) / 100 : null;
  const exId = /^(ran|jogged)/i.test(m[1]) ? 'outdoor-run' : /^walked/i.test(m[1]) ? 'walk' : 'bike';
  return { exId, minutes: Math.round(minutes * 100) / 100, miles };
}

// smart: with an API key, anything typed here goes to Tell APEX, which sorts it
// into mood, food, workouts, tasks and the rest for you to check.
export function QuickAdd({ plain = 'inbox', placeholder = '“Call mom tomorrow 5pm”', smart = false }) {
  const { state, updateMasterState } = useStore();
  const [text, setText] = useState('');
  const ai = smart && !!state.settings.apiKey;
  const q = text.trim() && !ai ? parseQuick(text) : null;
  const add = () => {
    if (!text.trim()) return;
    if (ai) {
      openTell({ text, run: true });
      setText('');
      return;
    }
    const line = text;
    updateMasterState((d) => {
      saveQuick(d, line, { plain });
    });
    toast(saveQuick(structuredClone(state), line, { plain }));
    setText('');
  };
  const run = q && state.settings.enabledModules.runCoach !== false ? parseRun(text) : null;
  const chips = run
    ? [[Footprints, `Log ${run.miles ? `${run.miles} mi in ` : ''}${fmtDuration(run.minutes)}`]]
    : q
    ? [
        q.dest === 'grocery' && [ShoppingBasket, `Groceries: ${q.items.join(', ')}`],
        q.dest === 'note' && [NotebookPen, 'Note'],
        q.dest === 'task' && q.date && [CalendarDays, dayWord(q.date)],
        q.dest === 'task' && q.time && [Clock3, fmtTime(q.time)],
        q.dest === 'task' && q.minutes && [Clock3, fmtMinutes(q.minutes)],
        q.dest === 'task' && q.repeat && [Repeat, describeRepeat(q.repeat)],
        q.dest === 'task' && q.priority && [Star, 'Top 3'],
        q.dest === 'task' && !q.date && !q.repeat && (plain === 'inbox' ? [InboxIcon, 'Inbox, sort it later'] : [CalendarDays, 'Today']),
      ].filter(Boolean)
    : [];
  return (
    <div>
      <div className="relative">
        {smart && (
          <button type="button" aria-label="Talk to APEX" onClick={() => openTell({ text, listen: true })} className="absolute left-0.5 top-1/2 z-10 grid h-11 w-11 -translate-y-1/2 place-items-center text-signal">
            <Mic size={19} aria-hidden />
          </button>
        )}
        <TextInput value={text} onChange={(e) => setText(e.target.value)} placeholder={ai ? '“Feeling anxious, had eggs, did 3 sets of bench”' : placeholder} aria-label={ai ? 'Tell APEX anything' : 'Quick add'} enterKeyHint={ai ? 'go' : 'done'} className={cx('rounded-full pr-14', smart && 'pl-11')} onKeyDown={(e) => e.key === 'Enter' && add()} />
        <button type="button" aria-label="Add" disabled={!text.trim()} onClick={add} className="absolute right-0.5 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center">
          <span className={cx('grid h-8 w-8 place-items-center rounded-full transition-colors', text.trim() ? 'bg-signal text-white' : 'bg-white/10 text-label3')}>
            {ai ? <Sparkles size={16} strokeWidth={2.4} aria-hidden /> : <ArrowUp size={18} strokeWidth={2.6} aria-hidden />}
          </span>
        </button>
      </div>
      {chips.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-1.5 px-1" aria-label="What this will add">
          {chips.map(([I, label]) => (
            <li key={label} className="inline-flex min-h-[28px] items-center gap-1.5 rounded-full bg-signal/15 px-2.5 text-cap font-semibold text-[#8FC7FF]">
              <I size={13} aria-hidden />
              {label}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
