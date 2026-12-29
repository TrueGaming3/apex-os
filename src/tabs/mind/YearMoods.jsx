// Mind › Journal › Year: a year of moods. One column a month, one square a
// day, in the colors of the check-in faces. Tap a square to see the day and
// fill in a mood you missed.
import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Palette } from 'lucide-react';
import { useStore, ensureDay } from '../../state/store.jsx';
import { useUI } from '../../state/ui.jsx';
import { Card, CardHeader, IconBtn, Stat, cx } from '../../components/ui.jsx';
import { haptic, withUndo } from '../../components/gestures.jsx';
import { MOODS } from '../today/CheckinCard.jsx';
import { requestOpen } from '../../lib/openItem.js';
import { addDays, fmtDay, todayKey } from '../../lib/util.js';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const pad = (n) => String(n).padStart(2, '0');
const COLOR = Object.fromEntries(MOODS.map((m) => [m.v, m.color]));
const LABEL = Object.fromEntries(MOODS.map((m) => [m.v, m.label]));

export function YearMoodsCard() {
  const { state, updateMasterState } = useStore();
  const { go } = useUI();
  const today = todayKey();
  const thisYear = Number(today.slice(0, 4));
  const [year, setYear] = useState(thisYear);
  const [picked, setPicked] = useState(today);

  const firstYear = useMemo(() => {
    const ks = Object.keys(state.days).filter((k) => state.days[k].mood).sort();
    return ks.length ? Math.min(thisYear, Number(ks[0].slice(0, 4))) : thisYear;
  }, [state.days, thisYear]);

  const s = useMemo(() => {
    const counts = {};
    const months = MONTHS.map(() => ({ n: 0, sum: 0 }));
    let n = 0;
    let run = 0;
    let bestRun = 0;
    let prev = null;
    for (const k of Object.keys(state.days).filter((x) => x.startsWith(`${year}-`) && x <= today).sort()) {
      const v = state.days[k].mood;
      if (!v) continue;
      n++;
      counts[v] = (counts[v] || 0) + 1;
      const mo = months[Number(k.slice(5, 7)) - 1];
      mo.n++;
      mo.sum += v;
      run = v >= 4 ? (prev && addDays(prev, 1) === k ? run + 1 : 1) : 0;
      prev = k;
      bestRun = Math.max(bestRun, run);
    }
    // A month needs a few days before it can be called the brightest.
    const best = months.map((x, i) => ({ i, avg: x.n >= 5 ? x.sum / x.n : 0 })).sort((a, b) => b.avg - a.avg)[0];
    return { counts, n, bestRun, best: best.avg ? MONTHS[best.i] : null, good: (counts[4] || 0) + (counts[5] || 0) };
  }, [state.days, year, today]);

  const pick = (k) => {
    if (k > today) return;
    haptic('light');
    setPicked(k);
  };
  const turn = (d) => {
    const y = year + d;
    if (y < firstYear || y > thisYear) return;
    setYear(y);
    setPicked(y === thisYear ? today : `${y}-12-31`);
  };
  const day = state.days[picked];
  const set = (v) => {
    const off = day?.mood === v;
    withUndo(updateMasterState, off ? `Cleared the mood for ${fmtDay(picked, { short: true })}` : `${fmtDay(picked, { short: true })}: ${LABEL[v]}`, (d) => {
      ensureDay(d, picked).mood = off ? null : v;
    });
  };

  return (
    <Card>
      <CardHeader icon={Palette} tone="text-[#D08BFF]" title="A year of moods" sub={s.n ? `${s.n} ${s.n === 1 ? 'day' : 'days'} colored in` : 'One square for each day'} />
      <div className="-mt-1 mb-2 flex items-center justify-between">
        <IconBtn icon={ChevronLeft} label="Previous year" filled={false} disabled={year <= firstYear} className="disabled:opacity-30" onClick={() => turn(-1)} />
        <p className="font-round text-headline tabular-nums" aria-live="polite">{year}</p>
        <IconBtn icon={ChevronRight} label="Next year" filled={false} disabled={year >= thisYear} className="disabled:opacity-30" onClick={() => turn(1)} />
      </div>

      <div className="mb-3 rounded-2xl bg-pill p-3" aria-live="polite">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sub font-semibold">{picked === today ? 'Today' : fmtDay(picked)}</p>
          <button type="button" onClick={() => (go('life', 'agenda', 'back'), requestOpen('day', picked))} className="-my-2 min-h-[44px] text-foot font-semibold text-signal">
            See the day
          </button>
        </div>
        {day?.note && <p className="mb-2 line-clamp-2 text-foot text-label2">{day.note}</p>}
        <div className="mt-1 grid grid-cols-5 gap-1.5" role="radiogroup" aria-label={`Mood for ${fmtDay(picked)}`}>
          {MOODS.map((m) => {
            const on = day?.mood === m.v;
            return (
              <button key={m.v} type="button" role="radio" aria-checked={on} aria-label={m.label} onClick={() => set(m.v)} className={cx('grid min-h-[44px] place-items-center rounded-xl active:scale-95', on ? 'text-black' : 'bg-white/[0.05]')} style={on ? { background: m.color } : undefined}>
                <m.icon size={22} style={{ color: on ? '#0b0c12' : m.color }} aria-hidden />
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid gap-x-[3px]" style={{ gridTemplateColumns: '16px repeat(12, minmax(0, 1fr))' }}>
        <div aria-hidden>
          <span className="block h-[18px]" />
          {Array.from({ length: 31 }, (_, i) => (
            <span key={i} className="flex h-[18px] items-center text-[10px] tabular-nums text-label3">{i === 0 || (i + 1) % 5 === 0 ? i + 1 : ''}</span>
          ))}
        </div>
        {MONTHS.map((name, mi) => {
          const n = new Date(year, mi + 1, 0).getDate();
          return (
            <div key={name}>
              <span className="block h-[18px] text-center text-[11px] font-semibold text-label2" aria-label={name}>{name[0]}</span>
              {Array.from({ length: n }, (_, i) => {
                const k = `${year}-${pad(mi + 1)}-${pad(i + 1)}`;
                const v = k <= today ? state.days[k]?.mood : null;
                return (
                  <button key={k} type="button" disabled={k > today} onClick={() => pick(k)} aria-label={`${fmtDay(k)}: ${v ? LABEL[v] : 'nothing yet'}`} aria-pressed={k === picked} className="block h-[18px] w-full py-[1.5px]">
                    <span className={cx('block h-full w-full rounded-[4px]', k === picked && 'outline outline-2 outline-white')} style={{ background: v ? COLOR[v] : k > today ? 'rgba(255,255,255,0.025)' : 'rgba(255,255,255,0.09)' }} />
                  </button>
                );
              })}
            </div>
          );
        })}
      </div>

      {s.n > 0 && (
        <>
          <div className="mt-4 flex h-3 overflow-hidden rounded-full" role="img" aria-label={MOODS.map((m) => `${m.label}: ${s.counts[m.v] || 0} days`).join(', ')}>
            {[...MOODS].reverse().map((m) => s.counts[m.v] > 0 && <span key={m.v} style={{ flex: s.counts[m.v], background: m.color }} />)}
          </div>
          <ul className="mt-2 flex flex-wrap justify-between gap-x-3 gap-y-1">
            {[...MOODS].reverse().map((m) => (
              <li key={m.v} className="flex items-center gap-1.5 text-cap text-label2">
                <span className="h-2.5 w-2.5 rounded-[3px]" style={{ background: m.color }} aria-hidden />
                {m.label} <span className="font-round tabular-nums text-white">{s.counts[m.v] || 0}</span>
              </li>
            ))}
          </ul>
          <div className="mt-3 grid grid-cols-3 gap-2">
            <Stat label="Good or great" value={`${Math.round((100 * s.good) / s.n)}%`} />
            <Stat label="Good days in a row" value={s.bestRun} />
            {s.best ? <Stat label="Brightest month" value={s.best.slice(0, 3)} /> : <Stat label="Days logged" value={s.n} />}
          </div>
        </>
      )}
      {!s.n && <p className="mt-3 text-center text-foot text-label2">Tap a face above and today gets its color.</p>}
    </Card>
  );
}
