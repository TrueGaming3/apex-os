import React, { useEffect, useRef, useState } from 'react';
import { Sunrise, MoonStar, History } from 'lucide-react';
import { useStore, getDay, ensureDay } from '../../state/store.jsx';
import { Card, CardHeader, Field, Segmented, TextArea, Empty } from '../../components/ui.jsx';
import { fmtDay, todayKey } from '../../lib/util.js';

const SETS = {
  morning: [
    ['grateful', 'Three things I’m grateful for'],
    ['great', 'What would make today great?'],
    ['ahead', 'What could get in the way, and what will I do?'],
  ],
  evening: [
    ['highlight', 'The best part of today'],
    ['learned', 'Something I learned'],
    ['better', 'What I’d do differently'],
  ],
};

export function PromptsCard() {
  const { state, updateMasterState } = useStore();
  const today = todayKey();
  const [which, setWhich] = useState(new Date().getHours() < 15 ? 'morning' : 'evening');
  const saved = getDay(state, today).prompts || {};
  const [draft, setDraft] = useState({});
  const val = (k) => draft[k] ?? saved[k] ?? '';
  const save = (k) => {
    if (draft[k] == null || draft[k] === (saved[k] || '')) return;
    updateMasterState((d) => {
      const day = ensureDay(d, today);
      day.prompts = { ...(day.prompts || {}), [k]: draft[k].trim() };
    });
  };
  // Really saved as you type, a moment after you stop.
  const saveAll = useRef(null);
  saveAll.current = () => Object.keys(draft).forEach(save);
  useEffect(() => {
    const t = setTimeout(() => saveAll.current(), 700);
    return () => clearTimeout(t);
  }, [draft]);
  useEffect(() => () => saveAll.current(), []);
  const done = SETS[which].filter(([k]) => val(k).trim()).length;
  return (
    <Card>
      <CardHeader icon={which === 'morning' ? Sunrise : MoonStar} tone="text-ember" title="Daily prompts" sub={done ? `${done} of 3 answered` : 'Two minutes, saved as you type'} />
      <Segmented
        label="Prompts"
        value={which}
        onChange={setWhich}
        options={[
          { value: 'morning', label: 'Morning' },
          { value: 'evening', label: 'Evening' },
        ]}
      />
      <div className="mt-3 space-y-3">
        {SETS[which].map(([k, q]) => (
          <Field key={k} label={q}>
            <TextArea rows={2} value={val(k)} onChange={(e) => setDraft({ ...draft, [k]: e.target.value })} onBlur={() => save(k)} className="!min-h-[64px]" />
          </Field>
        ))}
      </div>
    </Card>
  );
}

// Everything written on this date in earlier months and years.
export function OnThisDayCard() {
  const { state } = useStore();
  const today = todayKey();
  const keys = new Set([...Object.keys(state.days), ...state.journal.map((j) => j.date)]);
  const rows = [...keys]
    .filter((k) => k < today && k.slice(8) === today.slice(8))
    .sort((a, b) => (a < b ? 1 : -1))
    .map((k) => {
      const d = state.days[k];
      const text = [d?.note, d?.prompts?.highlight, ...state.journal.filter((j) => j.date === k).map((j) => j.text)].filter(Boolean);
      return { k, text, yearly: k.slice(5) === today.slice(5) };
    })
    .filter((r) => r.text.length)
    .slice(0, 4);
  if (!rows.length)
    return (
      <Card>
        <Empty icon={History} title="Nothing from this date yet" text="What you write today comes back here next month and next year." />
      </Card>
    );
  return (
    <Card>
      <CardHeader icon={History} tone="text-[#FFD60A]" title="On this day" />
      <ul className="space-y-1.5">
        {rows.map((r) => (
          <li key={r.k} className="rounded-2xl bg-pill p-3">
            <p className="text-cap text-label2">
              {fmtDay(r.k, { short: true })}, {r.k.slice(0, 4)}
            </p>
            {r.text.slice(0, 3).map((t, i) => (
              <p key={i} className="mt-1 line-clamp-4 whitespace-pre-wrap text-sub">
                {t}
              </p>
            ))}
          </li>
        ))}
      </ul>
    </Card>
  );
}
