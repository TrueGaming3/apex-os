import React, { useEffect, useState } from 'react';
import { Smile, Angry, Frown, Meh, Laugh, BatteryLow, BatteryMedium, BatteryFull, Zap, NotebookPen, Plus } from 'lucide-react';
import { useStore, getDay, ensureDay } from '../../state/store.jsx';
import { Card, CardHeader, Chip, TextInput, TextArea, Sheet, Button, toast, cx } from '../../components/ui.jsx';
import { FACTORS } from '../../state/defaults.js';
import { todayKey, uid } from '../../lib/util.js';

export const MOODS = [
  { v: 1, icon: Angry, label: 'Awful', color: '#FF453A' },
  { v: 2, icon: Frown, label: 'Low', color: '#FF9F0A' },
  { v: 3, icon: Meh, label: 'Okay', color: '#FFD60A' },
  { v: 4, icon: Smile, label: 'Good', color: '#30D158' },
  { v: 5, icon: Laugh, label: 'Great', color: '#0A84FF' },
];
const ENERGY = [
  { v: 1, icon: BatteryLow, label: 'Drained' },
  { v: 2, icon: BatteryLow, label: 'Low' },
  { v: 3, icon: BatteryMedium, label: 'Steady' },
  { v: 4, icon: BatteryFull, label: 'Charged' },
  { v: 5, icon: Zap, label: 'Wired' },
];

export function CheckinCard() {
  const { state, updateMasterState } = useStore();
  const today = todayKey();
  const day = getDay(state, today);
  const [note, setNote] = useState(day.note || '');
  const [tagsOpen, setTagsOpen] = useState(false);
  const [tag, setTag] = useState('');
  const addTag = () => {
    const t = tag.trim();
    if (t && ![...FACTORS, ...state.customFactors].some((x) => x.toLowerCase() === t.toLowerCase()))
      updateMasterState((d) => {
        d.customFactors.push(t);
      });
    setTag('');
  };
  const [journalOpen, setJournalOpen] = useState(false);
  const todaysEntries = state.journal.filter((j) => j.date === today);

  useEffect(() => setNote(day.note || ''), [day.note]);

  const set = (field, value) =>
    updateMasterState((d) => {
      const x = ensureDay(d, today);
      x[field] = x[field] === value ? null : value;
    });

  const toggleFactor = (f) =>
    updateMasterState((d) => {
      const x = ensureDay(d, today);
      x.factors = x.factors.includes(f) ? x.factors.filter((y) => y !== f) : [...x.factors, f];
    });

  const saveNote = () => {
    if ((day.note || '') === note.trim()) return;
    updateMasterState((d) => {
      ensureDay(d, today).note = note.trim();
    });
  };

  return (
    <Card>
      <CardHeader icon={Smile} tone="text-[#FFD60A]" title="Check-in" sub={day.mood ? 'Logged. You can change it anytime today.' : 'Takes 5 seconds'} />
      <p className="mb-1.5 px-1 text-foot font-semibold text-label2">Mood</p>
      <div className="grid grid-cols-5 gap-1.5" role="radiogroup" aria-label="Mood">
        {MOODS.map((m) => {
          const on = day.mood === m.v;
          return (
            <button key={m.v} type="button" role="radio" aria-checked={on} aria-label={m.label} onClick={() => set('mood', m.v)} className={cx('flex min-h-[64px] flex-col items-center justify-center gap-1 rounded-2xl transition active:scale-[0.94]', on ? 'bg-white/[0.14]' : 'bg-pill')}>
              <m.icon size={26} style={{ color: on ? m.color : 'rgba(235,235,245,0.5)' }} aria-hidden />
              <span className={cx('text-[11px] font-semibold', on ? 'text-white' : 'text-label3')}>{m.label}</span>
            </button>
          );
        })}
      </div>
      <p className="mb-1.5 mt-3 px-1 text-foot font-semibold text-label2">Energy</p>
      <div className="grid grid-cols-5 gap-1.5" role="radiogroup" aria-label="Energy">
        {ENERGY.map((m) => {
          const on = day.energy === m.v;
          return (
            <button key={m.v} type="button" role="radio" aria-checked={on} aria-label={m.label} onClick={() => set('energy', m.v)} className={cx('flex min-h-[56px] flex-col items-center justify-center gap-1 rounded-2xl transition active:scale-[0.94]', on ? 'bg-signal/25' : 'bg-pill')}>
              <span className="font-round text-[18px] font-bold tabular-nums">{m.v}</span>
              <span className={cx('text-[11px] font-semibold', on ? 'text-white' : 'text-label3')}>{m.label}</span>
            </button>
          );
        })}
      </div>
      <p className="mb-1.5 mt-3 px-1 text-foot font-semibold text-label2">What&rsquo;s going on</p>
      <div className="flex flex-wrap gap-1.5">
        {[...FACTORS, ...state.customFactors].map((f) => (
          <Chip key={f} active={day.factors.includes(f)} onClick={() => toggleFactor(f)} tone="vital">
            {f}
          </Chip>
        ))}
        <Chip onClick={() => setTagsOpen(true)}>Edit tags</Chip>
      </div>
      <Sheet open={tagsOpen} onClose={() => setTagsOpen(false)} title="Your own tags">
        <div className="flex gap-2">
          <TextInput value={tag} onChange={(e) => setTag(e.target.value)} placeholder="e.g. Headache, Traveling" maxLength={24} onKeyDown={(e) => e.key === 'Enter' && addTag()} />
          <Button icon={Plus} disabled={!tag.trim()} onClick={addTag}>
            Add
          </Button>
        </div>
        <ul className="mt-3 space-y-1.5">
          {state.customFactors.map((f) => (
            <li key={f} className="flex min-h-[48px] items-center rounded-2xl bg-pill pl-3.5">
              <span className="flex-1 text-body">{f}</span>
              <Button size="sm" variant="danger" onClick={() => updateMasterState((d) => { d.customFactors = d.customFactors.filter((x) => x !== f); })}>
                Remove
              </Button>
            </li>
          ))}
        </ul>
      </Sheet>
      <p className="mb-1.5 mt-3 px-1 text-foot font-semibold text-label2">Daily win or brain dump</p>
      <TextInput value={note} onChange={(e) => setNote(e.target.value)} onBlur={saveNote} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} placeholder="One sentence about today" maxLength={240} />
      <Button full className="mt-3" icon={NotebookPen} onClick={() => setJournalOpen(true)}>
        {todaysEntries.length ? `Journal (${todaysEntries.length} today)` : 'Write in your journal'}
      </Button>
      <JournalSheet open={journalOpen} onClose={() => setJournalOpen(false)} />
    </Card>
  );
}

function JournalSheet({ open, onClose }) {
  const { state, updateMasterState } = useStore();
  const [text, setText] = useState('');
  const today = todayKey();
  const entries = state.journal.filter((j) => j.date === today).sort((a, b) => (a.at < b.at ? 1 : -1));
  const add = () => {
    if (!text.trim()) return;
    const day = getDay(state, today);
    updateMasterState((d) => {
      d.journal.push({ id: uid(), date: today, at: new Date().toISOString(), text: text.trim(), mood: day.mood || null, factors: day.factors || [] });
    });
    setText('');
    toast('Saved to your journal');
  };
  return (
    <Sheet open={open} onClose={onClose} title="Journal">
      <div className="space-y-3">
        <TextArea value={text} onChange={(e) => setText(e.target.value)} placeholder="What happened, what you noticed, what you want to remember" rows={5} />
        <Button variant="primary" full icon={Plus} onClick={add} disabled={!text.trim()}>
          Save entry
        </Button>
        {entries.map((e) => (
          <article key={e.id} className="rounded-2xl bg-pill p-3">
            <p className="text-cap text-label2">{new Date(e.at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}</p>
            <p className="mt-1 whitespace-pre-wrap text-sub">{e.text}</p>
          </article>
        ))}
        <p className="text-center text-cap text-label3">Search every entry under the gear, Insights.</p>
      </div>
    </Sheet>
  );
}
