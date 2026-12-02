import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Sparkles, X, Hourglass, Star, Inbox, CalendarClock, MoonStar, Mountain, ShoppingBasket, Utensils, Beef, Clock3, Trash2, ChefHat, Snowflake, CalendarDays,
  Scale, HeartPulse, Dumbbell, BatteryLow, TrendingDown, Sunrise, Flame, Repeat, Trophy, HeartHandshake, Wind, Moon, Smile, Pill, Cake, BookOpen, ShieldCheck, Undo2, Play, BellOff,
} from 'lucide-react';
import { useStore } from '../state/store.jsx';
import { useUI } from '../state/ui.jsx';
import { Card, CardHeader, Button, IconBtn, Toggle, toast, cx } from './ui.jsx';
import { withUndo, haptic, Holdable } from './gestures.jsx';
import { addFoodItems } from './food.jsx';
import { openTell } from './TellApex.jsx';
import { openRecipe } from '../tabs/horizons/Pantry.jsx';
import { runHealthShortcut } from '../lib/health.js';
import { GROUPS, RULES, previewAutopilot, runAutopilot, tips, undoEntry, ruleOn } from '../lib/autopilot.js';
import { addDays, relDay, shareOrDownload, todayKey } from '../lib/util.js';

const ICONS = { Hourglass, Star, Inbox, CalendarClock, MoonStar, Mountain, ShoppingBasket, Utensils, Beef, Clock3, Trash2, ChefHat, Snowflake, CalendarDays, Scale, HeartPulse, Dumbbell, BatteryLow, TrendingDown, Sunrise, Flame, Repeat, Trophy, HeartHandshake, Wind, Moon, Smile, Pill, Cake, BookOpen, ShieldCheck };
const TONE = { signal: '#0A84FF', vital: '#30D158', ember: '#FF9F0A', flare: '#FF453A' };

// ---------- backup without secrets ----------

export async function saveBackup(state, updateMasterState) {
  const copy = structuredClone(state);
  copy.settings = { ...copy.settings, apiKey: '', usdaKey: '', pin: '', pinEnabled: false };
  const r = await shareOrDownload(`apex-os-backup-${todayKey()}.json`, JSON.stringify(copy), 'application/json');
  if (r === 'cancelled') return;
  updateMasterState((d) => {
    d.meta.lastBackup = new Date().toISOString();
  });
  toast(r === 'shared' ? 'Backup saved. Pick iCloud Drive to keep it safe.' : 'Backup downloaded. Move it to iCloud Drive from Files.');
}

// ---------- runs the auto rules on open, on return, and every 10 minutes ----------

export function AutopilotHost() {
  const { state, updateMasterState } = useStore();
  const { go } = useUI();
  const latest = useRef(state);
  latest.current = state;
  const hiddenAt = useRef(0);

  const run = useCallback(() => {
    const s = latest.current;
    // Check on a copy first, so a quiet run doesn't rewrite saved data.
    let p;
    try {
      p = previewAutopilot(s);
    } catch {
      return;
    }
    const today = todayKey();
    const stale = Object.values(s.autopilot?.dismissed || {}).some((k) => k < addDays(today, -30));
    if (!p.entries.length && !p.quiet && !stale) return;
    updateMasterState((d) => {
      runAutopilot(d);
      // Forget put-away tips after 30 days.
      for (const [id, k] of Object.entries(d.autopilot.dismissed || {})) if (k < addDays(today, -30)) delete d.autopilot.dismissed[id];
    });
    const made = p.entries;
    if (made.length)
      toast(made.length === 1 ? `Autopilot: ${made[0].text}` : `Autopilot handled ${made.length} things for you`, {
        duration: 5000,
        action: { label: 'See', onClick: () => go('more', 'autopilot') },
      });
  }, [updateMasterState, go]);

  useEffect(() => {
    const t = setTimeout(run, 1200);
    const iv = setInterval(() => document.visibilityState === 'visible' && run(), 10 * 60 * 1000);
    const onVis = () => {
      if (document.visibilityState === 'hidden') hiddenAt.current = Date.now();
      else if (Date.now() - hiddenAt.current > 10 * 60 * 1000) run();
    };
    document.addEventListener('visibilitychange', onVis);
    return () => {
      clearTimeout(t);
      clearInterval(iv);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [run]);
  return null;
}

// ---------- Home: "For you" ----------

export function TipsCard() {
  const { state, updateMasterState } = useStore();
  const { go } = useUI();
  const [all, setAll] = useState(false);
  // Re-check the clock every few minutes so time-of-day tips appear on their own.
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const iv = setInterval(() => setTick((x) => x + 1), 5 * 60 * 1000);
    return () => clearInterval(iv);
  }, []);
  const list = useMemo(() => {
    try {
      return tips(state);
    } catch (e) {
      console.warn('tips failed', e); // eslint-disable-line no-console
      return [];
    }
  }, [state, tick]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!list.length) return null;

  const dismiss = (t) =>
    updateMasterState((d) => {
      d.autopilot.dismissed[t.id] = todayKey();
    });
  const turnOff = (t) => {
    withUndo(updateMasterState, `Turned off “${RULES.find((r) => r.key === t.rule)?.label}”`, (d) => {
      d.autopilot.off = { ...d.autopilot.off, [t.rule]: true };
    });
  };
  const act = (t, a) => {
    haptic();
    if (a.dismiss) return dismiss(t);
    if (a.apply) {
      withUndo(updateMasterState, a.done || 'Done', (d) => {
        a.apply(d);
        d.autopilot.dismissed[t.id] = todayKey();
      });
      return;
    }
    if (a.logFood) {
      const f = a.logFood;
      withUndo(updateMasterState, a.done || `Logged ${f.name}`, (d) => {
        addFoodItems(d, [{ name: f.name, portion: f.portion || '', kcal: f.kcal, p: f.p, c: f.c, f: f.f, grade: f.grade || null, source: 'autopilot' }]);
        d.autopilot.dismissed[t.id] = todayKey();
      });
      return;
    }
    if (a.recipe) return openRecipe(a.recipe);
    if (a.go) return go(...a.go);
    if (a.href) return (window.location.href = a.href);
    if (a.fn === 'health') return runHealthShortcut();
    if (a.fn === 'backup') return saveBackup(state, updateMasterState);
    if (a.fn === 'tell') return openTell({ text: a.text || '' });
    return undefined;
  };
  const shown = all ? list : list.slice(0, 3);

  return (
    <Card>
      <div className="mb-2 flex items-center gap-2 px-1">
        <Sparkles size={17} className="text-[#BF5AF2]" aria-hidden />
        <h2 className="flex-1 text-headline">For you</h2>
        <button type="button" onClick={() => go('more', 'autopilot')} className="min-h-[44px] px-1 text-foot font-semibold text-signal">
          Autopilot
        </button>
      </div>
      <ul className="space-y-2">
        {shown.map((t) => {
          const I = ICONS[t.icon] || Sparkles;
          const color = TONE[t.tone] || TONE.signal;
          return (
            <Holdable as="li" key={t.id} className="rounded-2xl bg-pill p-3" title={t.title} items={[{ label: 'Not today', icon: X, onClick: () => dismiss(t) }, { label: 'Turn off this kind of tip', icon: BellOff, destructive: true, onClick: () => turnOff(t) }]}>
              <div className="flex items-start gap-2.5">
                <I size={18} className="mt-0.5 shrink-0" style={{ color }} aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="text-sub font-semibold leading-snug">{t.title}</p>
                  {t.sub && <p className="mt-0.5 text-foot text-label2">{t.sub}</p>}
                </div>
                <IconBtn icon={X} label={`Not today: ${t.title}`} filled={false} size={16} tone="text-label3" className="-mr-1.5 -mt-1.5" onClick={() => dismiss(t)} />
              </div>
              {t.actions?.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1.5 pl-7">
                  {t.actions.map((a) => (
                    <button
                      key={a.label}
                      type="button"
                      aria-label={a.aria || a.label}
                      onClick={() => act(t, a)}
                      className={cx('min-h-[36px] max-w-full truncate rounded-full px-3.5 text-foot font-semibold active:scale-[0.96]', a.primary ? 'text-white' : 'border border-white/10 bg-white/5')}
                      style={a.primary ? { background: color } : undefined}
                    >
                      {a.label}
                    </button>
                  ))}
                </div>
              )}
            </Holdable>
          );
        })}
      </ul>
      {list.length > 3 && (
        <button type="button" onClick={() => setAll((x) => !x)} className="mt-1 min-h-[44px] w-full text-foot font-semibold text-signal">
          {all ? 'Show less' : `Show ${list.length - 3} more`}
        </button>
      )}
    </Card>
  );
}

// ---------- Settings › Autopilot ----------

export function AutopilotSettings() {
  const { state, updateMasterState } = useStore();
  const log = state.autopilot?.log || [];
  const offCount = RULES.filter((r) => !ruleOn(state, r.key)).length;
  const set = (key, on) =>
    updateMasterState((d) => {
      d.autopilot.off = { ...d.autopilot.off };
      if (on) delete d.autopilot.off[key];
      else d.autopilot.off[key] = true;
    });
  const runNow = () => {
    const made = previewAutopilot(state).entries;
    updateMasterState((d) => {
      runAutopilot(d);
    });
    toast(made.length ? `Handled ${made.length} ${made.length === 1 ? 'thing' : 'things'}` : 'All caught up. Nothing to do right now.');
  };
  const undo = (e) => {
    updateMasterState((d) => undoEntry(d, e));
    haptic();
    toast('Undone');
  };
  const putBack = () =>
    updateMasterState((d) => {
      d.autopilot.dismissed = {};
    });

  return (
    <>
      <Card>
        <CardHeader icon={Sparkles} tone="text-[#BF5AF2]" title="What Autopilot did" sub="Last two weeks, with Undo" />
        {log.length ? (
          <ul className="space-y-1.5">
            {log.map((e) => (
              <li key={e.id} className="flex items-center gap-2 rounded-2xl bg-pill py-1.5 pl-3.5 pr-1">
                <span className="min-w-0 flex-1">
                  <span className="block text-sub">{e.text}</span>
                  <span className="block text-cap text-label2">
                    {relDay(e.at.slice(0, 10))}, {new Date(e.at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
                  </span>
                </span>
                {e.undo?.length > 0 && <IconBtn icon={Undo2} label={`Undo: ${e.text}`} filled={false} size={17} tone="text-signal" onClick={() => undo(e)} />}
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-2xl bg-pill p-3.5 text-foot text-label2">Nothing yet. Autopilot checks when you open APEX and every 10 minutes while it’s open.</p>
        )}
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Button icon={Play} onClick={runNow}>
            Run now
          </Button>
          <Button onClick={putBack} disabled={!Object.keys(state.autopilot?.dismissed || {}).length}>
            Bring back tips
          </Button>
        </div>
      </Card>
      {GROUPS.map(([g, label]) => (
        <Card key={g}>
          <h2 className="mb-1 px-1 text-headline">{label}</h2>
          <ul className="divide-y divide-white/[0.07]">
            {RULES.filter((r) => r.group === g).map((r) => (
              <li key={r.key} className="flex items-center gap-3 py-2.5 pl-1">
                <span className="min-w-0 flex-1">
                  <span className="block text-sub font-semibold">{r.label}</span>
                  <span className={cx('mt-0.5 inline-block whitespace-nowrap rounded-full px-1.5 py-0.5 text-[11px] font-semibold', r.kind === 'auto' ? 'bg-[#BF5AF2]/20 text-[#D08BFF]' : 'bg-white/10 text-label2')}>{r.kind === 'auto' ? 'Does it' : 'Suggests'}</span>
                  <span className="mt-0.5 block text-foot text-label2">{r.desc}</span>
                </span>
                <Toggle checked={ruleOn(state, r.key)} onChange={(v) => set(r.key, v)} label={r.label} />
              </li>
            ))}
          </ul>
        </Card>
      ))}
      <p className="px-2 text-cap text-label3">
        {offCount ? `${offCount} of ${RULES.length} switched off. ` : `All ${RULES.length} on. `}“Does it” changes your data on its own and shows up in the list above with Undo. “Suggests” only shows a card on Home. Nothing is ever deleted without a tap.
      </p>
    </>
  );
}
