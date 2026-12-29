import React, { useMemo, useState } from 'react';
import { Inbox, CloudMoon, Trash2, ClipboardCheck, ArrowRight, Check } from 'lucide-react';
import { useStore, getDay } from '../../state/store.jsx';
import { Card, CardHeader, Button, IconBtn, Chip, TextArea, Field, toast } from '../../components/ui.jsx';
import { TaskSheet } from '../today/PlanCard.jsx';
import { MOVES, makeTask } from '../../lib/tasks.js';
import { parseQuick, splitDump } from '../../lib/quickadd.js';
import { dayTotals, focusMinutesOn, habitsDone, streak, workoutsOn } from '../../state/derive.js';
import { addDays, avg, fmtDay, fmtMinutes, sum, todayKey, uid, weekStartKey } from '../../lib/util.js';

// "Coming up" (was Plan › Next) moved into Life › Agenda: see tabs/life/Agenda.jsx.

export function InboxCard() {
  const { state, updateMasterState } = useStore();
  const [dump, setDump] = useState('');
  const [edit, setEdit] = useState(null);
  const items = state.inbox;
  const saveDump = () => {
    const lines = splitDump(dump);
    if (!lines.length) return;
    updateMasterState((d) => {
      d.inbox.unshift(...lines.map((text) => ({ id: uid(), text, at: new Date().toISOString() })));
    });
    setDump('');
    toast(`Saved ${lines.length} ${lines.length === 1 ? 'thought' : 'thoughts'}`);
  };
  const drop = (id) => {
    const gone = items.find((x) => x.id === id);
    updateMasterState((d) => {
      d.inbox = d.inbox.filter((x) => x.id !== id);
    });
    toast('Removed', { action: { label: 'Undo', onClick: () => updateMasterState((d) => { d.inbox.unshift(gone); }) } });
  };
  const place = (item, date) =>
    updateMasterState((d) => {
      const q = parseQuick(item.text);
      d.tasks.push(makeTask({ title: q.title || item.text, date, time: q.time, minutes: q.minutes, repeat: date ? q.repeat : null, area: q.area }));
      d.inbox = d.inbox.filter((x) => x.id !== item.id);
    });
  return (
    <Card>
      <CardHeader icon={Inbox} tone="text-[#BF5AF2]" title="Inbox" sub={items.length ? `${items.length} to sort` : 'Get it out of your head'} />
      <Field label="Brain dump, one thought per line">
        <TextArea value={dump} onChange={(e) => setDump(e.target.value)} placeholder={'call the vet\nbuy a gift for Sam\nidea for the garage'} rows={4} />
      </Field>
      <Button variant="primary" full icon={CloudMoon} className="mt-2" disabled={!dump.trim()} onClick={saveDump}>
        Clear my head
      </Button>
      {items.length > 0 && (
        <ul className="mt-4 space-y-2">
          {items.map((x) => (
            <li key={x.id} className="rounded-[20px] bg-pill p-2">
              <div className="flex items-center">
                <button type="button" onClick={() => { const q = parseQuick(x.text); setEdit({ new: true, title: q.title || x.text, date: q.date || todayKey(), time: q.time, minutes: q.minutes, repeat: q.repeat, area: q.area, fromInbox: x.id }); }} className="min-h-[44px] min-w-0 flex-1 px-2 text-left text-body">
                  {x.text}
                </button>
                <IconBtn icon={Trash2} label={`Remove ${x.text}`} filled={false} size={16} tone="text-label3" onClick={() => drop(x.id)} />
              </div>
              <div className="no-scrollbar -mx-2 flex gap-1.5 overflow-x-auto px-2">
                {MOVES().map((m) => (
                  <Chip key={m.label} className="shrink-0" onClick={() => place(x, m.date)}>
                    {m.label}
                  </Chip>
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}
      <TaskSheet task={edit} onClose={() => setEdit(null)} />
    </Card>
  );
}

const QS = [
  ['win', 'What went well?'],
  ['hard', 'What got in the way?'],
  ['next', 'What’s the one thing for next week?'],
];

const reviewDrafts = {};

export function ReviewCard() {
  const { state, updateMasterState } = useStore();
  const today = todayKey();
  // On Monday and Tuesday you are usually reviewing the week that just ended.
  const dow = (new Date().getDay() + 6) % 7;
  const ws = weekStartKey(dow <= 1 ? addDays(today, -7) : today);
  const days = Array.from({ length: 7 }, (_, i) => addDays(ws, i)).filter((k) => k <= today);
  const saved = state.reviews[ws] || {};
  // Kept while APEX is open, so switching screens doesn't lose half an answer.
  const [f, setLocal] = useState(reviewDrafts[ws] || saved);
  const setF = (v) => setLocal((reviewDrafts[ws] = v));
  const stats = useMemo(() => {
    const tasks = state.tasks.filter((t) => t.done && t.date >= ws && t.date <= addDays(ws, 6)).length;
    const hs = days.map((k) => habitsDone(state, k)).filter((x) => x.total);
    const sleep = avg(days.map((k) => state.days[k]?.sleep));
    const mood = avg(days.map((k) => state.days[k]?.mood));
    const p = avg(days.filter((k) => getDay(state, k).food.length).map((k) => dayTotals(getDay(state, k)).p));
    return [
      ['Tasks done', tasks],
      ['Habits', hs.length ? `${Math.round((sum(hs.map((x) => x.done)) / sum(hs.map((x) => x.total))) * 100)}%` : '–'],
      ['Workouts', sum(days.map((k) => workoutsOn(state, k).length))],
      ['Focus', fmtMinutes(sum(days.map((k) => focusMinutesOn(state, k))))],
      ['Sleep', sleep == null ? '–' : `${sleep.toFixed(1)}h`],
      ['Mood', mood == null ? '–' : `${mood.toFixed(1)}/5`],
      ['Protein', p == null ? '–' : `${Math.round(p)}g`],
      ['Streak', streak(state).current],
    ];
  }, [state, ws]); // eslint-disable-line react-hooks/exhaustive-deps
  const loose = state.tasks.filter((t) => !t.done && t.date && t.date < today);
  const save = () => {
    updateMasterState((d) => {
      d.reviews[ws] = { ...f, at: new Date().toISOString() };
    });
    delete reviewDrafts[ws];
    toast('Weekly review saved');
  };
  const past = Object.entries(state.reviews).filter(([k]) => k !== ws).sort((a, b) => (a[0] < b[0] ? 1 : -1)).slice(0, 8);
  return (
    <Card>
      <CardHeader icon={ClipboardCheck} tone="text-vital" title="Weekly review" sub={`${fmtDay(ws, { short: true })} to ${fmtDay(addDays(ws, 6), { short: true })}`} />
      <div className="grid grid-cols-4 gap-1.5">
        {stats.map(([k, v]) => (
          <div key={k} className="rounded-2xl bg-pill px-1 py-2 text-center">
            <p className="font-round text-[18px] font-bold tabular-nums">{v}</p>
            <p className="text-cap text-label2">{k}</p>
          </div>
        ))}
      </div>
      {(loose.length > 0 || state.inbox.length > 0) && (
        <div className="mt-3 space-y-2">
          {loose.length > 0 && (
            <Button full icon={ArrowRight} onClick={() => { updateMasterState((d) => { d.tasks.forEach((t) => { if (!t.done && t.date && t.date < today) {
          if (t.repeat) t.due = t.due || t.date;
          t.date = today;
        } }); }); toast(`Moved ${loose.length} to today`); }}>
              Move {loose.length} unfinished to today
            </Button>
          )}
          {state.inbox.length > 0 && <p className="px-1 text-foot text-label2">{state.inbox.length} still in your inbox.</p>}
        </div>
      )}
      <div className="mt-3 space-y-3">
        {QS.map(([k, q]) => (
          <Field key={k} label={q}>
            <TextArea value={f[k] || ''} onChange={(e) => setF({ ...f, [k]: e.target.value })} rows={2} className="!min-h-[64px]" />
          </Field>
        ))}
      </div>
      <Button variant="primary" full icon={Check} className="mt-3" onClick={save}>
        {saved.at ? 'Save changes' : 'Finish my review'}
      </Button>
      {past.length > 0 && (
        <section className="mt-5">
          <h4 className="mb-1.5 px-1 text-foot font-semibold text-label2">Past reviews</h4>
          <ul className="space-y-1.5">
            {past.map(([k, r]) => (
              <li key={k} className="rounded-2xl bg-pill p-3 text-foot">
                <p className="text-cap text-label2">Week of {fmtDay(k, { short: true })}</p>
                {QS.map(([q]) => r[q] && <p key={q} className="mt-1 whitespace-pre-wrap">{r[q]}</p>)}
              </li>
            ))}
          </ul>
        </section>
      )}
    </Card>
  );
}
