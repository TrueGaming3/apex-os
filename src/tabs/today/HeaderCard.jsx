import React, { useMemo, useState } from 'react';
import { Flame, Trophy } from 'lucide-react';
import { useStore } from '../../state/store.jsx';
import { Card, ProgressBar, Sheet, toast } from '../../components/ui.jsx';
import { buildCSV, dayXP, levelInfo, readyToSave, streak, totalXP } from '../../state/derive.js';
import { gameOn, simulate } from '../../lib/game.js';
import { greeting, shareOrDownload, todayKey } from '../../lib/util.js';

export function HeaderCard() {
  const { state } = useStore();
  const mods = state.settings.enabledModules;
  const today = todayKey();
  // With Game mode on, its level and streak are the ones shown everywhere.
  const game = useMemo(() => (gameOn(state) ? simulate(state, today) : null), [state, today]);
  const s = useMemo(() => (game ? { ...streak(state), current: game.streak } : streak(state)), [state, game]);
  const xp = useMemo(() => (game ? game.xp : totalXP(state)), [state, game]);
  const todayXp = useMemo(() => dayXP(state, today), [state, today]);
  const lv = levelInfo(xp);
  const ready = useMemo(() => readyToSave(state, today), [state, today]);
  const [sheet, setSheet] = useState(null);

  const save = async () => {
    const csv = buildCSV(state);
    const r = await shareOrDownload(`apex-os-${today}.csv`, csv, 'text/csv');
    if (r === 'shared') toast('Saved. Pick iCloud Drive in the share sheet to keep it there.');
    if (r === 'downloaded') toast('CSV downloaded. Move it to iCloud Drive from Files.');
  };

  return (
    <Card>
      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="truncate text-headline">
            {greeting()}
            {state.profile.name ? `, ${state.profile.name}` : ''}
          </p>
          <p className="text-foot text-label2">{s.todayActive ? 'Today already counts toward your streak.' : 'Finish half your habits or train to keep the streak.'}</p>
        </div>
        <button type="button" onClick={() => setSheet('streak')} className="flex min-h-[56px] items-center gap-1.5 rounded-2xl bg-pill px-3 active:scale-[0.97]" aria-label={`${s.current} day streak`}>
          <Flame size={22} className={s.current ? 'text-ember' : 'text-label3'} fill={s.current ? '#FF9F0A' : 'none'} aria-hidden />
          <span className="font-round text-[28px] font-bold leading-none tabular-nums">{s.current}</span>
          <span className="text-cap leading-tight text-label2">
            day
            <br />
            streak
          </span>
        </button>
      </div>

      {mods.existAndGamification && (
        <button type="button" onClick={() => setSheet('xp')} className="mt-4 block w-full rounded-2xl bg-pill p-3 text-left active:scale-[0.98]">
          <div className="mb-2 flex items-baseline justify-between">
            <span className="flex items-center gap-1.5 text-sub font-semibold">
              <Trophy size={16} className="text-ember" aria-hidden /> Level {lv.level}
            </span>
            <span className="font-round text-foot tabular-nums text-label2">
              {lv.into} / {lv.need} XP{todayXp.total ? `  +${todayXp.total} today` : ''}
            </span>
          </div>
          <ProgressBar value={lv.into} max={lv.need} color="#FF9F0A" label="Progress to next level" />
        </button>
      )}

      {ready && (
        <button type="button" onClick={save} className="mt-3 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-white/15 bg-white/10 text-sub font-semibold active:scale-[0.97]">
          {'💾'} Save Today to iCloud (.csv)
        </button>
      )}

      <Sheet open={sheet === 'streak'} onClose={() => setSheet(null)} title="How your streak works">
        <div className="space-y-3 text-sub text-label2">
          <p>A day counts when you finish at least half of your habits, or log a workout{game ? ', or finish a quest' : ''}.</p>
          <p>
            Your current streak is <span className="font-semibold text-white">{s.current} days</span>. Today {s.todayActive ? 'already counts.' : 'doesn’t count yet, but your streak stays alive until midnight.'}
          </p>
        </div>
      </Sheet>

      <Sheet open={sheet === 'xp'} onClose={() => setSheet(null)} title="XP and levels">
        <div className="space-y-4">
          <div className="rounded-2xl bg-pill p-4">
            <p className="text-foot text-label2">Total</p>
            <p className="font-round text-[34px] font-bold tabular-nums">{xp.toLocaleString()} XP</p>
            <p className="text-foot text-label2">
              {lv.need - lv.into} XP to level {lv.level + 1}
            </p>
          </div>
          <div>
            <p className="mb-2 text-sub font-semibold">Today</p>
            {todayXp.parts.length ? (
              <ul className="space-y-1.5">
                {todayXp.parts.map(([k, v]) => (
                  <li key={k} className="flex justify-between rounded-xl bg-pill px-3 py-2 text-sub">
                    <span>{k}</span>
                    <span className="font-round tabular-nums text-ember">+{v}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-foot text-label2">Nothing yet. Check off a habit to earn your first XP today.</p>
            )}
          </div>
          <div className="text-foot text-label2">
            <p className="mb-1 font-semibold text-white">Points</p>
            <p>Habit 10, task 15, top-3 task 25, workout 50, PR 20, routine 15, urge resisted 10, check-in 5, reflection 5, food log 2 (up to 20), focus 1 per 5 min.</p>
          </div>
        </div>
      </Sheet>
    </Card>
  );
}
