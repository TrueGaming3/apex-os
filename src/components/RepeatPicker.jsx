import React from 'react';
import { Field, NumInput, Select, cx } from './ui.jsx';
import { describeRepeat } from '../lib/recur.js';

const DAYS = [[1, 'M', 'Monday'], [2, 'T', 'Tuesday'], [3, 'W', 'Wednesday'], [4, 'T', 'Thursday'], [5, 'F', 'Friday'], [6, 'S', 'Saturday'], [0, 'S', 'Sunday']];

export function DayDots({ value = [], onChange }) {
  return (
    <div className="grid grid-cols-7 gap-1">
      {DAYS.map(([v, l, name]) => {
        const on = value.includes(v);
        return (
          <button key={v} type="button" aria-label={name} aria-pressed={on} onClick={() => onChange(on ? value.filter((x) => x !== v) : [...value, v])} className={cx('h-11 rounded-full text-sub font-semibold transition active:scale-[0.94]', on ? 'bg-signal text-white' : 'bg-pill text-label2')}>
            {l}
          </button>
        );
      })}
    </div>
  );
}

const UNITS = [
  { value: '', label: 'Doesn’t repeat' },
  { value: 'day', label: 'Days' },
  { value: 'week', label: 'Weeks' },
  { value: 'month', label: 'Months' },
  { value: 'year', label: 'Years' },
];

export function RepeatPicker({ value, onChange, date }) {
  const set = (patch) => onChange({ every: 1, unit: 'week', days: null, dom: null, from: 'due', ...value, ...patch });
  const dom = date ? Number(date.slice(8)) : null;
  return (
    <div className="space-y-2">
      <Field label="Repeat">
        <div className={cx('grid gap-2', value && 'grid-cols-[96px_1fr]')}>
          {value && <NumInput value={value.every} aria-label="Repeat every" onChange={(v) => set({ every: Math.max(1, Math.round(v || 1)) })} />}
          <Select value={value?.unit || ''} onChange={(u) => (u ? set({ unit: u, days: u === 'week' ? value?.days || null : null, dom: u === 'month' ? dom : null }) : onChange(null))} options={UNITS} aria-label="Repeat unit" />
        </div>
      </Field>
      {value?.unit === 'week' && <DayDots value={value.days || []} onChange={(days) => set({ days: days.length ? days : null })} />}
      {value && (
        <>
          <Select value={value.from || 'due'} onChange={(from) => set({ from })} aria-label="Count the next one from" options={[{ value: 'due', label: 'Next one counts from the due date' }, { value: 'done', label: 'Next one counts from when I finish' }]} />
          <p className="px-1 text-cap text-label2">{describeRepeat(value)}</p>
        </>
      )}
    </div>
  );
}
