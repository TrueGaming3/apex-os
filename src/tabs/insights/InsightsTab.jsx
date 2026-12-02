import React, { useMemo, useState } from 'react';
import { SlidersHorizontal, Lightbulb, ChartLine, CalendarDays, NotebookPen, Search, TrendingUp, TrendingDown } from 'lucide-react';
import { useStore } from '../../state/store.jsx';
import { Card, CardHeader, Toggle, Segmented, TextInput, Empty, cx } from '../../components/ui.jsx';
import { LineChart, BarChart, ContributionGrid, movingAverage } from '../../components/charts.jsx';
import { MODULES } from '../../state/defaults.js';
import { correlations, habitsDone, finishedWorkouts, workoutVolume } from '../../state/derive.js';
import { addDays, fmt, fmtDay, lastNDays, todayKey, weekStartKey } from '../../lib/util.js';
import { SettingsSection } from './Settings.jsx';

export default function InsightsTab() {
  const { state } = useStore();
  const m = state.settings.enabledModules;
  return (
    <div className="space-y-4">
      <header className="px-1 pt-2">
        <p className="text-foot font-semibold text-label2">Your data, your rules</p>
        <h1 className="text-large">Insights</h1>
      </header>
      <Switchboard />
      {m.existAndGamification && <PatternsCard />}
      <TrendsCard />
      {m.habitHeatmaps && <YearCard />}
      {m.daylioAndBearable && <JournalCard />}
      <SettingsSection />
    </div>
  );
}

function Switchboard() {
  const { state, updateMasterState } = useStore();
  const on = state.settings.enabledModules;
  const count = Object.values(on).filter(Boolean).length;
  return (
    <Card>
      <CardHeader icon={SlidersHorizontal} tone="text-signal" title="App switchboard" sub={`${count} of ${MODULES.length} modules on. Turning one off hides it; your data stays.`} />
      <ul className="divide-y divide-white/[0.06] overflow-hidden rounded-[20px] bg-pill">
        {MODULES.map((mod) => (
          <li key={mod.key} className="flex items-center gap-2 pl-3.5">
            <div className="min-w-0 flex-1 py-2.5">
              <p className="text-sub font-semibold">{mod.label}</p>
              <p className="text-cap text-label2">{mod.desc}</p>
            </div>
            <Toggle
              checked={!!on[mod.key]}
              label={mod.label}
              onChange={(v) =>
                updateMasterState((d) => {
                  d.settings.enabledModules[mod.key] = v;
                })
              }
            />
          </li>
        ))}
      </ul>
    </Card>
  );
}

function PatternsCard() {
  const { state } = useStore();
  const items = useMemo(() => correlations(state), [state]);
  return (
    <Card>
      <CardHeader icon={Lightbulb} tone="text-[#FFD60A]" title="Patterns" sub="Found automatically in your logs" />
      <ul className="space-y-2">
        {items.map((x) => (
          <li key={x.title} className="rounded-[20px] bg-pill p-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sub font-semibold">{x.title}</p>
              {x.delta != null && (Math.abs(x.delta) < 0.05 ? null : x.delta > 0 ? <TrendingUp size={16} className="text-vital" aria-label="Positive" /> : <TrendingDown size={16} className="text-ember" aria-label="Negative" />)}
            </div>
            <p className={cx('mt-0.5 text-foot', x.pending ? 'text-label3' : 'text-label2')}>{x.text || x.pending}</p>
            {x.n && <p className="mt-1 text-cap text-label3">Based on {x.n} days</p>}
          </li>
        ))}
      </ul>
      <p className="mt-2 px-1 text-cap text-label3">Patterns show what tends to go together, not what causes what.</p>
    </Card>
  );
}

function TrendsCard() {
  const { state } = useStore();
  const [chart, setChart] = useState('weight');
  const [range, setRange] = useState(30);
  const m = state.settings.enabledModules;
  const keys = lastNDays(range);
  const label = (k) => fmtDay(k, { short: true });

  const weights = keys.map((k) => state.days[k]?.weight ?? null);
  const filled = (() => {
    let last = null;
    return weights.map((w) => (w != null ? (last = w) : last));
  })();
  const avg7 = movingAverage(filled, 7);

  const options = [
    { value: 'weight', label: 'Weight', show: m.appleHealthSync },
    { value: 'steps', label: 'Steps', show: m.appleHealthSync },
    { value: 'mood', label: 'Mood', show: m.daylioAndBearable },
    { value: 'volume', label: 'Volume', show: m.fitbodWorkouts },
  ].filter((o) => o.show);
  const active = options.some((o) => o.value === chart) ? chart : options[0]?.value;
  if (!options.length) return null;

  const weeks = Array.from({ length: 12 }, (_, i) => weekStartKey(addDays(todayKey(), -7 * (11 - i))));
  const vol = weeks.map((ws) => {
    const we = addDays(ws, 6);
    return { label: fmtDay(ws, { short: true }).replace(' ', ' '), value: finishedWorkouts(state).filter((w) => w.date >= ws && w.date <= we).reduce((a, w) => a + (w.volume || workoutVolume(w)), 0) };
  });

  return (
    <Card>
      <CardHeader icon={ChartLine} tone="text-signal" title="Trends" />
      <Segmented label="Chart" size="sm" value={active} onChange={setChart} options={options} />
      {active !== 'volume' && (
        <div className="mt-2">
          <Segmented
            label="Range"
            size="sm"
            value={String(range)}
            onChange={(v) => setRange(Number(v))}
            options={[
              { value: '14', label: '2 weeks' },
              { value: '30', label: '30 days' },
              { value: '90', label: '90 days' },
            ]}
          />
        </div>
      )}
      <div className="mt-3 rounded-[20px] bg-pill p-3">
        {active === 'weight' && (
          <>
            <LineChart data={keys.map((k, i) => ({ label: label(k), y: weights[i] }))} avgData={keys.map((k, i) => ({ y: weights.slice(0, i + 1).some((w) => w != null) ? avg7[i] : null }))} color="#0A84FF" goal={state.profile.goalWeightLbs || null} label="Weight with 7-day average" yFmt={(v) => fmt(v, 1)} />
            <p className="mt-1 text-cap text-label2">Blue: daily weigh-ins. White: 7-day average. Green dashes: goal weight.</p>
          </>
        )}
        {active === 'steps' && <BarChart data={keys.slice(-14).map((k) => ({ label: fmtDay(k, { short: true }).split(' ')[1], value: state.days[k]?.steps || 0 }))} goal={state.profile.stepGoal} color="#30D158" label="Daily steps" yFmt={(v) => `${Math.round(v / 1000)}k`} />}
        {active === 'mood' && (
          <>
            <LineChart data={keys.map((k) => ({ label: label(k), y: state.days[k]?.mood ?? null }))} avgData={keys.map((k) => ({ y: state.days[k]?.energy ?? null }))} color="#FFD60A" avgColor="#0A84FF" label="Mood and energy" yFmt={(v) => fmt(v, 1)} />
            <p className="mt-1 text-cap text-label2">Yellow: mood. Blue: energy. Both on a 1–5 scale.</p>
          </>
        )}
        {active === 'volume' && (
          <>
            <BarChart data={vol} color="#FF9F0A" label="Weekly workout volume" yFmt={(v) => (v >= 1000 ? `${Math.round(v / 1000)}k` : fmt(v))} />
            <p className="mt-1 text-cap text-label2">Total pounds lifted per week (weight × reps, warm-ups excluded).</p>
          </>
        )}
      </div>
    </Card>
  );
}

function YearCard() {
  const { state } = useStore();
  const valueFor = useMemo(() => {
    const cache = {};
    return (k) => {
      if (!(k in cache)) {
        const { done, total } = habitsDone(state, k);
        cache[k] = total ? done / total : 0;
      }
      return cache[k];
    };
  }, [state]);
  const perfect = useMemo(() => lastNDays(365).filter((k) => valueFor(k) >= 1).length, [valueFor]);
  return (
    <Card>
      <CardHeader icon={CalendarDays} tone="text-vital" title="Your year" sub={`${perfect} perfect habit days in the last 365`} />
      <div className="no-scrollbar -mx-1 overflow-x-auto px-1">
        <div style={{ width: 760 }}>
          <ContributionGrid valueFor={valueFor} weeks={53} label="Habit completion for the last year" />
        </div>
      </div>
      <p className="mt-2 text-cap text-label3">Scroll sideways to see the whole year. Brighter means more habits done.</p>
    </Card>
  );
}

function JournalCard() {
  const { state } = useStore();
  const [q, setQ] = useState('');
  const entries = useMemo(() => {
    const fromNotes = Object.entries(state.days)
      .filter(([, d]) => d.note)
      .map(([k, d]) => ({ id: `note-${k}`, date: k, at: `${k}T23:59:00`, text: d.note, kind: 'Daily win', mood: d.mood }));
    const all = [...state.journal.map((j) => ({ ...j, kind: 'Journal' })), ...fromNotes].sort((a, b) => (a.at < b.at ? 1 : -1));
    const needle = q.trim().toLowerCase();
    return needle ? all.filter((e) => e.text.toLowerCase().includes(needle)) : all;
  }, [state.journal, state.days, q]);
  return (
    <Card>
      <CardHeader icon={NotebookPen} tone="text-[#FFD60A]" title="Journal archive" sub={`${state.journal.length} entries`} />
      <div className="relative">
        <Search size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-label3" aria-hidden />
        <TextInput value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search your entries" className="pl-11" />
      </div>
      {entries.length ? (
        <ul className="mt-3 max-h-[420px] space-y-2 overflow-y-auto">
          {entries.slice(0, 100).map((e) => (
            <li key={e.id} className="rounded-[20px] bg-pill p-3">
              <p className="text-cap text-label2">
                {fmtDay(e.date)}
                {e.kind === 'Daily win' ? '. Daily win' : ''}
                {e.mood ? `. Mood ${e.mood}/5` : ''}
              </p>
              <p className="mt-1 whitespace-pre-wrap text-sub">{e.text}</p>
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-3">
          <Empty icon={NotebookPen} title={q ? 'No matches' : 'Nothing written yet'} text={q ? 'Try a different word.' : 'Daily wins and journal entries from Today collect here.'} />
        </div>
      )}
    </Card>
  );
}
