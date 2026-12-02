// Game mode screens: the Home card, the Game sheet (quests, boss, stats,
// badges, shop, rules), celebrations, and Settings › Game mode.
// All numbers come from simulate() in lib/game.js.
import React, { useEffect, useMemo, useState } from 'react';
import { Beef, Check, ChevronRight, Coins, Crown, Dices, Dumbbell, Flame, Footprints, Gift, Heart, HeartCrack, Medal, Mountain, RotateCcw, Shield, Skull, Smile, Snowflake, Swords, Timer, Trophy, Weight, Plus, Gamepad2 } from 'lucide-react';
import { useStore } from '../state/store.jsx';
import { Card, ProgressBar, Segmented, Sheet, Toggle, TextInput, NumInput, Field, toast, confirmAsk, cx } from './ui.jsx';
import { SwipeRow, haptic, withUndo } from './gestures.jsx';
import { chime } from '../lib/sound.js';
import { todayKey, fmtDay, sum } from '../lib/util.js';
import { BADGES, COINS, GAME_EVENT, INTENSITY, RANKS, STAT, STATS, XP, ensureGame, freezeToday, gameOn, openGame, rankFor, rerollQuest, rewardId, simulate } from '../lib/game.js';

const BADGE_ICONS = { Trophy, Dumbbell, Medal, Weight, Mountain, Flame, Footprints, Swords, Crown, Skull, Beef, Smile, Timer, RotateCcw, Shield };
const n = (x) => Math.round(x || 0).toLocaleString();

// ---------- pieces ----------

// A shield with the level number, coloured by rank.
export function RankEmblem({ level, size = 56, glow = false }) {
  const r = rankFor(level);
  const id = `rk-${r.index}-${size}`;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size * 1.12 }} role="img" aria-label={`Level ${level}, ${r.name}`}>
      <svg viewBox="0 0 100 112" width={size} height={size * 1.12} style={glow ? { filter: `drop-shadow(0 0 14px ${r.color}aa)` } : undefined}>
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={r.color} stopOpacity="0.95" />
            <stop offset="1" stopColor={r.color} stopOpacity="0.45" />
          </linearGradient>
        </defs>
        <path d="M50 4 L92 18 V54 C92 80 72 98 50 108 C28 98 8 80 8 54 V18 Z" fill={`url(#${id})`} stroke="rgba(255,255,255,0.55)" strokeWidth="3" />
        <path d="M50 14 L82 25 V54 C82 74 67 88 50 97 C33 88 18 74 18 54 V25 Z" fill="rgba(0,0,0,0.28)" />
        {r.index >= 4 && <path d="M30 6 L38 16 L50 4 L62 16 L70 6 L68 20 H32 Z" fill="#FFD60A" opacity="0.9" />}
      </svg>
      <span className="absolute inset-0 grid place-items-center pt-1 font-round font-bold tabular-nums text-white" style={{ fontSize: size * (level >= 100 ? 0.3 : 0.38) }}>
        {level}
      </span>
    </div>
  );
}

function StatDot({ stat }) {
  return <span className="inline-block h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: STAT[stat]?.color || '#8E8E93' }} aria-hidden />;
}

function HPBar({ hp, ko }) {
  const color = ko ? '#8E8E93' : hp > 60 ? '#30D158' : hp > 30 ? '#FF9F0A' : '#FF453A';
  return (
    <div className="flex min-w-0 flex-1 items-center gap-2">
      {ko ? <HeartCrack size={16} className="shrink-0 text-flare" aria-hidden /> : <Heart size={16} className="shrink-0" style={{ color }} fill={color} aria-hidden />}
      <div className="min-w-0 flex-1">
        <ProgressBar value={hp} max={100} color={color} height={7} label="HP" />
      </div>
      <span className="font-round text-cap tabular-nums text-label2">{ko ? 'KO' : `${hp} HP`}</span>
    </div>
  );
}

function Shields({ have, max }) {
  return (
    <span className="flex items-center gap-0.5" aria-label={`${have} of ${max} streak shields`}>
      {Array.from({ length: max }, (_, i) => (
        <Shield key={i} size={13} className={i < have ? 'text-signal' : 'text-label3'} fill={i < have ? '#0A84FF' : 'none'} aria-hidden />
      ))}
    </span>
  );
}

function QuestRow({ q, onReroll }) {
  const pct = q.target ? Math.min(1, q.value / q.target) : 0;
  const show = q.unit === 'kcal' || q.target > 1;
  return (
    <li className={cx('flex min-h-[52px] items-center gap-3 rounded-2xl px-3 py-2', q.done ? 'bg-vital/10' : 'bg-pill')}>
      <span className={cx('grid h-7 w-7 shrink-0 place-items-center rounded-full border-2', q.done ? 'border-vital bg-vital' : 'border-white/25')}>{q.done ? <Check size={15} strokeWidth={3} className="text-black" aria-hidden /> : <StatDot stat={q.stat} />}</span>
      <span className="min-w-0 flex-1">
        <span className={cx('block truncate text-sub', q.done && 'text-label2 line-through decoration-white/30')}>{q.title}</span>
        {show && !q.done && (
          <span className="mt-1 flex items-center gap-2">
            <span className="h-1 flex-1 overflow-hidden rounded-full bg-white/10">
              <span className="block h-full rounded-full" style={{ width: `${pct * 100}%`, background: STAT[q.stat]?.color }} />
            </span>
            <span className="font-round text-cap tabular-nums text-label2">
              {n(q.value)} / {n(q.target)}
              {q.unit ? ` ${q.unit}` : ''}
            </span>
          </span>
        )}
      </span>
      <span className="shrink-0 text-right font-round text-cap tabular-nums text-ember">+{q.xp} XP</span>
      {onReroll && !q.done && (
        <button type="button" onClick={() => onReroll(q)} aria-label={`Swap “${q.title}” for another quest`} className="-mr-1 grid h-11 w-9 place-items-center text-label2 active:scale-90">
          <Dices size={18} aria-hidden />
        </button>
      )}
    </li>
  );
}

// Boss health in %: each part counts the same, whatever its unit.
function bossHealth(b) {
  if (!b.parts.length) return 0;
  return Math.round((100 * sum(b.parts.map((p) => 1 - Math.min(1, (b.progress[p.key] || 0) / p.target)))) / b.parts.length);
}
const BOSS_LABEL = { workouts: 'Workouts', protein: 'Protein days', steps: 'Step-goal days', quests: 'Quests cleared', habits: 'All-habit days', focus: 'Focus minutes' };

function BossBar({ b, compact }) {
  const health = b.beaten ? 0 : bossHealth(b);
  return (
    <div>
      <div className="flex items-center gap-2">
        <Skull size={17} className={b.beaten ? 'text-vital' : 'text-flare'} aria-hidden />
        <span className="min-w-0 flex-1 truncate text-sub font-semibold">{b.name}</span>
        <span className="shrink-0 text-cap text-label2">{b.beaten ? 'Beaten' : b.daysLeft > 0 ? `${b.daysLeft} day${b.daysLeft > 1 ? 's' : ''} left` : 'Escapes tonight'}</span>
      </div>
      <div className="mt-1.5">
        <ProgressBar value={health} max={100} color="#FF453A" height={7} label={`${b.name} health`} />
      </div>
      {!compact && <p className="mt-1 text-cap text-label2">{b.beaten ? 'Beaten. Nice.' : `${health}% health left. ${b.lore}`}</p>}
    </div>
  );
}

// ---------- Home card ----------

export function GameCard() {
  const { state } = useStore();
  const sim = useMemo(() => simulate(state), [state]);
  const todayXP = sum(sim.gains.map((x) => x[1]));
  const rusting = sim.stats.filter((s) => s.rusting);
  const soon = sim.stats.filter((s) => !s.rusting && s.daysLeft === 1);
  const doneQ = sim.quests.filter((q) => q.done).length;
  return (
    <Card className="!p-0 overflow-hidden">
      <button type="button" onClick={() => openGame('today')} className="block w-full p-4 text-left active:bg-white/[0.03]" aria-label="Open Game mode">
        <div className="flex items-center gap-3">
          <RankEmblem level={sim.level.level} size={50} />
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-2">
              <span className="truncate text-headline">
                Level {sim.level.level} <span className="font-normal" style={{ color: sim.rank.color }}>{sim.rank.name}</span>
              </span>
              <span className="flex shrink-0 items-center gap-1 font-round text-foot font-semibold tabular-nums text-[#FFD60A]">
                <Coins size={15} aria-hidden /> {n(sim.coins)}
              </span>
            </div>
            <div className="mt-1.5">
              <ProgressBar value={sim.level.into} max={sim.level.need} color={sim.rank.color} label="Progress to next level" />
            </div>
            <p className="mt-1 font-round text-cap tabular-nums text-label2">
              {n(sim.level.need - sim.level.into)} XP to level {sim.level.level + 1}
              {todayXP ? `  ·  +${n(todayXP)} bonus today` : ''}
            </p>
          </div>
        </div>
        <div className="mt-3 flex items-center gap-3">
          <HPBar hp={sim.hp} ko={sim.ko} />
          <span className="flex shrink-0 items-center gap-1.5">
            <Flame size={16} className={sim.streak ? 'text-ember' : 'text-label3'} fill={sim.streak ? '#FF9F0A' : 'none'} aria-hidden />
            <span className="font-round text-foot font-bold tabular-nums">{sim.streak}</span>
            <Shields have={sim.shields} max={sim.maxShields} />
          </span>
        </div>
        {sim.ko && <p className="mt-2 rounded-xl bg-flare/15 px-3 py-2 text-cap text-flare">Knocked out. You earn no coins until you clear all of today&rsquo;s quests.</p>}
      </button>
      <div className="px-4 pb-4">
        <div className="mb-1.5 flex items-baseline justify-between">
          <span className="text-foot font-semibold text-label2">Today&rsquo;s quests</span>
          <span className="font-round text-cap tabular-nums text-label2">
            {doneQ}/{sim.quests.length}
            {doneQ === sim.quests.length && sim.quests.length ? ' · chest opened' : ''}
          </span>
        </div>
        <ul className="space-y-1.5">
          {sim.quests.map((q) => (
            <QuestRow key={q.id} q={q} />
          ))}
        </ul>
        {sim.boss && (
          <button type="button" onClick={() => openGame('today')} className="mt-2 block w-full rounded-2xl bg-pill p-3 text-left active:scale-[0.98]">
            <BossBar b={sim.boss} compact />
          </button>
        )}
        {(rusting.length > 0 || soon.length > 0) && (
          <button type="button" onClick={() => openGame('stats')} className="mt-2 flex min-h-[40px] w-full items-center gap-2 rounded-2xl bg-[#3a2a12]/60 px-3 text-left text-cap text-ember">
            <Snowflake size={15} aria-hidden />
            <span className="min-w-0 flex-1 truncate">{rusting.length ? `Rusting: ${rusting.map((s) => s.label).join(', ')}. Feed ${rusting.length > 1 ? 'them' : 'it'} to stop the loss.` : `${soon.map((s) => s.label).join(', ')} start${soon.length > 1 ? '' : 's'} rusting tomorrow.`}</span>
            <ChevronRight size={15} aria-hidden />
          </button>
        )}
      </div>
    </Card>
  );
}

// ---------- the Game sheet ----------

function TodayTab({ sim }) {
  const { state, updateMasterState } = useStore();
  const rerolled = !!state.game?.rerolls?.[todayKey()];
  const reroll = (q) => {
    let title = false;
    updateMasterState((d) => {
      title = rerollQuest(d, state, q.id);
    });
    toast(title ? `Swapped for: ${title}` : 'No other quest to swap in.');
  };
  const c = INTENSITY[state.game?.intensity] || INTENSITY.normal;
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2">
        <div className="rounded-2xl bg-pill p-3">
          <p className="text-cap text-label2">Coins</p>
          <p className="flex items-center gap-1 font-round text-[22px] font-bold tabular-nums text-[#FFD60A]">
            <Coins size={18} aria-hidden />
            {n(sim.coins)}
          </p>
        </div>
        <div className="rounded-2xl bg-pill p-3">
          <p className="text-cap text-label2">Streak</p>
          <p className="font-round text-[22px] font-bold tabular-nums">{sim.streak}d</p>
          <Shields have={sim.shields} max={sim.maxShields} />
        </div>
        <div className="rounded-2xl bg-pill p-3">
          <p className="text-cap text-label2">HP</p>
          <p className={cx('font-round text-[22px] font-bold tabular-nums', sim.ko ? 'text-flare' : sim.hp <= 30 && 'text-ember')}>{sim.ko ? 'KO' : sim.hp}</p>
        </div>
      </div>

      <div>
        <div className="mb-2 flex items-baseline justify-between">
          <h3 className="text-headline">Quests</h3>
          <span className="text-cap text-label2">{rerolled ? 'Swap used today' : '1 swap a day'}</span>
        </div>
        <ul className="space-y-1.5">
          {sim.quests.map((q) => (
            <QuestRow key={q.id} q={q} onReroll={rerolled ? null : reroll} />
          ))}
        </ul>
        <p className="mt-2 text-cap text-label2">
          Each quest: +{XP.quest} XP and {COINS.quest} coins. Clear all 3 for +{XP.clear} XP and a chest of 20 to 40 coins. Each one you miss costs {c.hpMiss} HP tonight.
        </p>
      </div>

      {sim.boss && (
        <div className="rounded-2xl bg-pill p-3.5">
          <p className="mb-2 text-cap font-semibold uppercase tracking-wide text-label2">Weekly boss</p>
          <BossBar b={sim.boss} />
          <ul className="mt-3 space-y-2">
            {sim.boss.parts.map((p) => {
              const v = sim.boss.progress[p.key] || 0;
              return (
                <li key={p.key}>
                  <div className="mb-1 flex justify-between text-foot">
                    <span>{BOSS_LABEL[p.key] || p.key}</span>
                    <span className={cx('font-round tabular-nums', v >= p.target ? 'text-vital' : 'text-label2')}>
                      {n(Math.min(v, p.target))} / {n(p.target)}
                    </span>
                  </div>
                  <ProgressBar value={v} max={p.target} color={v >= p.target ? '#30D158' : '#FF9F0A'} height={5} />
                </li>
              );
            })}
          </ul>
          {!sim.boss.beaten && (
            <p className="mt-3 text-cap text-label2">
              Beat it by Sunday night for +{XP.boss} XP and {COINS.boss} coins. If it escapes, it steals {Math.round(c.steal * 100)}% of your coins and 20 HP.
            </p>
          )}
        </div>
      )}

      {sim.gains.length > 0 && (
        <div>
          <h3 className="mb-2 text-headline">Bonus XP today</h3>
          <ul className="space-y-1">
            {sim.gains.map(([why, v], i) => (
              <li key={i} className="flex justify-between rounded-xl bg-pill px-3 py-2 text-foot">
                <span className="min-w-0 truncate">{why}</span>
                <span className="shrink-0 font-round tabular-nums text-ember">+{n(v)}</span>
              </li>
            ))}
          </ul>
          <p className="mt-1 text-cap text-label3">On top of the usual XP for habits, tasks, workouts and logging.</p>
        </div>
      )}

      {sim.events.length > 0 && (
        <div>
          <h3 className="mb-2 text-headline">What happened</h3>
          <ul className="space-y-1">
            {sim.events.slice(0, 15).map((e, i) => (
              <li key={i} className="flex gap-3 rounded-xl bg-pill px-3 py-2 text-foot">
                <span className="w-14 shrink-0 text-cap text-label2">{fmtDay(e.key, { short: true })}</span>
                <span className={cx('min-w-0 flex-1', ['boss-lost', 'ko', 'streak-lost', 'rust', 'hp'].includes(e.kind) ? 'text-[#FF9F8A]' : ['boss', 'level', 'revive', 'comeback', 'shield'].includes(e.kind) ? 'text-[#9FE8B0]' : '')}>{e.text}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function Radar({ stats, size = 230 }) {
  const cx0 = size / 2;
  const cy0 = size / 2 + 6;
  const R = size / 2 - 34;
  const max = Math.max(5, ...stats.map((s) => s.level));
  const pt = (i, f) => {
    const a = -Math.PI / 2 + (i * 2 * Math.PI) / stats.length;
    return [cx0 + Math.cos(a) * R * f, cy0 + Math.sin(a) * R * f];
  };
  const poly = (f) => stats.map((_, i) => pt(i, typeof f === 'function' ? f(i) : f).join(',')).join(' ');
  return (
    <svg viewBox={`-44 0 ${size + 88} ${size + 8}`} className="mx-auto block w-full max-w-[320px]" role="img" aria-label={stats.map((s) => `${s.label} level ${s.level}`).join(', ')}>
      {[0.25, 0.5, 0.75, 1].map((f) => (
        <polygon key={f} points={poly(f)} fill="none" stroke="rgba(255,255,255,0.10)" />
      ))}
      {stats.map((_, i) => {
        const [x, y] = pt(i, 1);
        return <line key={i} x1={cx0} y1={cy0} x2={x} y2={y} stroke="rgba(255,255,255,0.08)" />;
      })}
      <polygon points={poly((i) => Math.max(0.06, stats[i].level / max))} fill="rgba(10,132,255,0.28)" stroke="#0A84FF" strokeWidth="2" strokeLinejoin="round" />
      {stats.map((s, i) => {
        const [x, y] = pt(i, Math.max(0.06, s.level / max));
        const [lx, ly] = pt(i, 1.24);
        return (
          <g key={s.key}>
            <circle cx={x} cy={y} r="4.5" fill={s.color} />
            <text x={lx} y={ly} textAnchor="middle" dominantBaseline="middle" fill="rgba(235,235,245,0.8)" fontSize="11" fontWeight="600">
              {s.label} {s.level}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

function StatsTab({ sim }) {
  return (
    <div className="space-y-4">
      <Radar stats={sim.stats} />
      <p className="text-cap text-label2">Your level is everything you&rsquo;ve earned and never drops. Stats are your current form: they rust when you skip them, and win back at double speed.</p>
      <ul className="space-y-2">
        {sim.stats.map((s) => (
          <li key={s.key} className="rounded-2xl bg-pill p-3">
            <div className="flex items-center gap-2">
              <StatDot stat={s.key} />
              <span className="flex-1 text-sub font-semibold">{s.label}</span>
              <span className="font-round text-sub font-bold tabular-nums">Lv {s.level}</span>
            </div>
            <div className="mt-1.5">
              <ProgressBar value={s.into} max={s.need} color={s.color} height={6} label={`${s.label} progress`} />
            </div>
            <p className={cx('mt-1.5 text-cap', s.rusting ? 'text-ember' : 'text-label2')}>
              {s.rusting
                ? `Rusting, losing XP every day. ${s.feed} to stop it.`
                : s.since == null
                  ? `${s.feed} to start this stat.`
                  : s.daysLeft <= 1
                    ? `Starts rusting tomorrow. ${s.feed}.`
                    : `Safe for ${s.daysLeft} more days.`}
              {s.debt > 0 && ` ${n(s.debt)} XP to win back at double speed.`}
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}

function BadgesTab({ sim }) {
  const got = BADGES.filter((b) => sim.badges[b.id]).length;
  return (
    <div>
      <p className="mb-3 text-foot text-label2">
        {got} of {BADGES.length} earned
      </p>
      <ul className="grid grid-cols-3 gap-2">
        {BADGES.map((b) => {
          const when = sim.badges[b.id];
          const I = BADGE_ICONS[b.icon] || Trophy;
          return (
            <li key={b.id} className={cx('flex flex-col items-center rounded-2xl p-2.5 text-center', when ? 'bg-[#3a3012]/70' : 'bg-pill opacity-55')}>
              <span className={cx('grid h-11 w-11 place-items-center rounded-full', when ? 'bg-[#FFD60A]/20' : 'bg-white/5')}>
                <I size={22} className={when ? 'text-[#FFD60A]' : 'text-label3'} aria-hidden />
              </span>
              <span className="mt-1.5 text-cap font-semibold leading-tight">{b.name}</span>
              <span className="mt-0.5 text-[11px] leading-tight text-label2">{when ? fmtDay(when, { short: true }) : b.desc}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function ShopTab({ sim }) {
  const { state, updateMasterState } = useStore();
  const g = state.game || {};
  const [name, setName] = useState('');
  const [cost, setCost] = useState(null);
  const add = () => {
    if (!name.trim() || !cost) return toast('Give it a name and a price in coins.');
    updateMasterState((d) => {
      ensureGame(d).rewards.push({ id: rewardId(), name: name.trim(), cost: Math.max(1, Math.round(cost)) });
    });
    setName('');
    setCost(null);
    haptic('success');
  };
  const redeem = async (r) => {
    if (sim.coins < r.cost) return;
    if (!(await confirmAsk({ title: `Cash in ${r.name}?`, message: `This spends ${n(r.cost)} of your ${n(sim.coins)} coins. You earned it.`, confirm: 'Cash it in' }))) return;
    withUndo(updateMasterState, `Cashed in ${r.name}. Enjoy it.`, (d) => {
      ensureGame(d).redeemed.push({ id: rewardId(), rewardId: r.id, name: r.name, cost: r.cost, date: todayKey(), at: new Date().toISOString() });
    });
    haptic('success');
    chime(2);
  };
  return (
    <div className="space-y-4">
      <div className="rounded-2xl bg-[#3a3012]/70 p-4 text-center">
        <p className="text-cap text-label2">Your coins</p>
        <p className="flex items-center justify-center gap-2 font-round text-[36px] font-bold tabular-nums text-[#FFD60A]">
          <Coins size={28} aria-hidden />
          {n(sim.coins)}
        </p>
        <p className="text-cap text-label2">Quests, chests, bosses and level-ups pay coins. Bosses that escape steal them.</p>
      </div>
      <div>
        <h3 className="mb-2 text-headline">Your rewards</h3>
        {(g.rewards || []).length === 0 && <p className="mb-2 text-foot text-label2">Add real things you want, priced in coins. Cash in when you&rsquo;ve earned them.</p>}
        <ul className="space-y-1.5">
          {(g.rewards || []).map((r) => {
            const can = sim.coins >= r.cost;
            return (
              <SwipeRow key={r.id} title={r.name} innerClassName="flex min-h-[56px] items-center gap-3 rounded-2xl bg-pill px-3" onDelete={() => withUndo(updateMasterState, `Removed ${r.name}`, (d) => { ensureGame(d).rewards = d.game.rewards.filter((x) => x.id !== r.id); })}>
                <Gift size={19} className="shrink-0 text-[#FFD60A]" aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-body">{r.name}</span>
                  <span className="block font-round text-cap tabular-nums text-label2">{can ? `${n(r.cost)} coins` : `${n(r.cost)} coins · ${n(r.cost - sim.coins)} to go`}</span>
                </span>
                <button type="button" disabled={!can} onClick={() => redeem(r)} className={cx('min-h-[38px] shrink-0 rounded-full px-3.5 text-foot font-semibold', can ? 'bg-[#FFD60A] text-black active:scale-95' : 'bg-white/5 text-label3')}>
                  Cash in
                </button>
              </SwipeRow>
            );
          })}
        </ul>
      </div>
      <div className="rounded-2xl bg-pill p-3">
        <div className="grid grid-cols-[1fr_110px] gap-2">
          <Field label="Reward">
            <TextInput value={name} onChange={(e) => setName(e.target.value)} placeholder="New headphones" />
          </Field>
          <Field label="Price">
            <NumInput value={cost} onChange={setCost} suffix="coins" placeholder="500" />
          </Field>
        </div>
        <button type="button" onClick={add} className="mt-2 flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-full bg-signal text-sub font-semibold active:scale-[0.98]">
          <Plus size={17} aria-hidden /> Add reward
        </button>
        <p className="mt-2 text-cap text-label3">Roughly 60 to 100 coins on a good day, and 150 for each boss.</p>
      </div>
      {(g.redeemed || []).length > 0 && (
        <div>
          <h3 className="mb-2 text-headline">Cashed in</h3>
          <ul className="space-y-1">
            {[...g.redeemed].reverse().slice(0, 20).map((r) => (
              <li key={r.id} className="flex justify-between rounded-xl bg-pill px-3 py-2 text-foot">
                <span className="min-w-0 truncate">{r.name}</span>
                <span className="shrink-0 text-label2">
                  {fmtDay(r.date, { short: true })} · {n(r.cost)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

// Rules and settings. Used in the sheet and in Settings › Game mode.
export function GameRules({ showSwitch = true }) {
  const { state, updateMasterState } = useStore();
  const g = state.game || {};
  const set = (patch) => updateMasterState((d) => {
    Object.assign(ensureGame(d), patch);
  });
  const c = INTENSITY[g.intensity] || INTENSITY.normal;
  return (
    <div className="space-y-4">
      {showSwitch && (
        <div className="flex items-center gap-3 rounded-2xl bg-pill px-3.5 py-1">
          <Gamepad2 size={20} className="shrink-0 text-signal" aria-hidden />
          <span className="min-w-0 flex-1">
            <span className="block text-body">Game mode</span>
            <span className="block text-cap text-label2">Off hides levels, quests, bosses and coins. Your progress keeps counting.</span>
          </span>
          <Toggle checked={!!g.enabled} onChange={(v) => set({ enabled: v })} label="Game mode" />
        </div>
      )}
      <div>
        <p className="mb-2 text-foot font-semibold">How hard it hits</p>
        <Segmented value={g.intensity || 'normal'} onChange={(v) => set({ intensity: v })} label="Consequences" options={Object.entries(INTENSITY).map(([k, v]) => ({ value: k, label: v.label }))} />
        <p className="mt-2 text-cap text-label2">{c.blurb}</p>
      </div>
      <div className="divide-y divide-white/[0.07] rounded-2xl bg-pill">
        <div className="flex items-center gap-3 px-3.5 py-1">
          <span className="min-w-0 flex-1">
            <span className="block text-body">Evening nudge</span>
            <span className="block text-cap text-label2">After 6 PM, a Home card says which quests are left and what&rsquo;s at stake.</span>
          </span>
          <Toggle checked={g.nudge !== false} onChange={(v) => set({ nudge: v })} label="Evening nudge" />
        </div>
        <div className="flex items-center gap-3 px-3.5 py-1">
          <span className="min-w-0 flex-1">
            <span className="block text-body">Quiet celebrations</span>
            <span className="block text-cap text-label2">No full-screen level-ups or sounds. Everything else stays.</span>
          </span>
          <Toggle checked={!!g.calm} onChange={(v) => set({ calm: v })} label="Quiet celebrations" />
        </div>
      </div>
      <div className="space-y-3 text-foot text-label2">
        <div>
          <p className="mb-1 font-semibold text-white">Earning</p>
          <p>
            Everything you log still earns its usual XP. On top of that: harder sets and runs pay more, beating last time pays {XP.beatLast}, step goal {XP.steps}, protein {XP.protein}, sleep {XP.sleep}, and a rest day after lifting pays {XP.recovery}. Quests pay {XP.quest} each, a full clear {XP.clear}, a boss {XP.boss}. Each full week of streak adds 5% to all your XP, up to 25%.
          </p>
        </div>
        <div>
          <p className="mb-1 font-semibold text-white">Ranks</p>
          <p>{RANKS.map((r) => `${r.name} ${r.min}+`).join(' · ')}</p>
        </div>
        <div>
          <p className="mb-1 font-semibold text-white">Consequences ({c.label})</p>
          <ul className="list-disc space-y-1 pl-4">
            <li>Stats rust: skip a stat past its grace days and it loses {c.rust * 100}% of its XP each day. Win it back at double speed.</li>
            <li>Missed quests cost {c.hpMiss} HP each. Clearing all three heals 15.{c.ko ? ' At 0 HP you’re knocked out: no coins until you clear a full day.' : ''}</li>
            <li>Miss a day and your streak breaks, unless a Streak Shield saves it. You earn one every 7 days (hold {c.shields}).</li>
            <li>A boss that escapes on Sunday steals {Math.round(c.steal * 100)}% of your coins and 20 HP.</li>
            <li>Come back after 3+ days away and that day pays double.</li>
          </ul>
        </div>
        <p className="text-label3">Your level never goes down. Consequences only count from the day Game mode started{g.startedAt ? ` (${fmtDay(g.startedAt, { short: true })})` : ''}.</p>
      </div>
    </div>
  );
}

const TABS = [
  { value: 'today', label: 'Today' },
  { value: 'stats', label: 'Stats' },
  { value: 'badges', label: 'Badges' },
  { value: 'shop', label: 'Shop' },
  { value: 'rules', label: 'Rules' },
];

function GameSheet({ open, tab, setTab, onClose, sim }) {
  return (
    <Sheet open={open} onClose={onClose} title="Game mode">
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <RankEmblem level={sim.level.level} size={60} glow />
          <div className="min-w-0 flex-1">
            <p className="text-title">
              Level {sim.level.level} <span style={{ color: sim.rank.color }}>{sim.rank.name}</span>
            </p>
            <div className="mt-1">
              <ProgressBar value={sim.level.into} max={sim.level.need} color={sim.rank.color} />
            </div>
            <p className="mt-1 font-round text-cap tabular-nums text-label2">
              {n(sim.xp)} XP · {sim.rank.next ? `${sim.rank.next.name} at level ${sim.rank.next.min}` : 'Top rank'}
            </p>
          </div>
        </div>
        <Segmented value={tab} onChange={setTab} label="Game sections" size="sm" options={TABS} />
        {tab === 'today' && <TodayTab sim={sim} />}
        {tab === 'stats' && <StatsTab sim={sim} />}
        {tab === 'badges' && <BadgesTab sim={sim} />}
        {tab === 'shop' && <ShopTab sim={sim} />}
        {tab === 'rules' && <GameRules />}
      </div>
    </Sheet>
  );
}

// ---------- celebrations ----------

function Celebration({ items, onDone }) {
  const it = items[0];
  useEffect(() => {
    haptic('success');
    chime(it.kind === 'level' ? 4 : 2);
  }, [it]);
  return (
    <div className="fixed inset-0 z-[80] grid place-items-center bg-black/80 px-8 backdrop-blur-md" style={{ animation: 'fade-in .25s ease-out' }} onClick={onDone} role="dialog" aria-modal="true" aria-label={it.title}>
      <div className="flex flex-col items-center text-center" style={{ animation: 'pop .5s cubic-bezier(.3,1.4,.5,1)' }}>
        {it.kind === 'level' ? (
          <RankEmblem level={it.level} size={120} glow />
        ) : it.kind === 'boss' ? (
          <span className="grid h-28 w-28 place-items-center rounded-full bg-vital/20">
            <Skull size={64} className="text-vital" aria-hidden />
          </span>
        ) : (
          <span className="grid h-28 w-28 place-items-center rounded-full bg-[#FFD60A]/20">
            <Medal size={60} className="text-[#FFD60A]" aria-hidden />
          </span>
        )}
        <p className="mt-5 text-cap font-bold uppercase tracking-[0.2em] text-[#FFD60A]">{it.eyebrow}</p>
        <p className="mt-1 text-[30px] font-bold leading-9">{it.title}</p>
        {it.sub && <p className="mt-2 max-w-[28ch] text-sub text-label2">{it.sub}</p>}
        <button type="button" onClick={onDone} className="mt-7 min-h-[50px] rounded-full bg-white px-8 text-body font-semibold text-black active:scale-95">
          {items.length > 1 ? 'Next' : 'Let’s go'}
        </button>
      </div>
    </div>
  );
}

// ---------- host ----------

// Mounted once in App. Freezes today's quests and the week's boss, opens the
// sheet on request, and shows level-ups, new badges and boss wins once.
export function GameHost() {
  const { state, updateMasterState } = useStore();
  const on = gameOn(state);
  const sim = useMemo(() => (on ? simulate(state) : null), [state, on]);
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState('today');
  const [queue, setQueue] = useState([]);

  useEffect(() => {
    const h = (e) => {
      setTab(e.detail?.tab || 'today');
      setOpen(true);
    };
    window.addEventListener(GAME_EVENT, h);
    return () => window.removeEventListener(GAME_EVENT, h);
  }, []);

  useEffect(() => {
    if (!sim) return;
    const probe = { game: JSON.parse(JSON.stringify(state.game || {})) };
    if (freezeToday(probe, sim)) updateMasterState((d) => void freezeToday(d, sim));
  }, [sim]); // eslint-disable-line react-hooks/exhaustive-deps

  // Anything new to celebrate?
  useEffect(() => {
    if (!sim) return;
    const seen = state.game?.seen || {};
    const wk = sim.boss?.week;
    const first = !seen.level;
    const items = [];
    const newBadges = Object.keys(sim.badges).filter((id) => !seen.badges?.[id]);
    const bossNew = sim.boss?.beaten && !seen.bosses?.[wk];
    if (!first) {
      if (sim.level.level > seen.level) {
        const prevRank = rankFor(seen.level);
        items.push({ kind: 'level', level: sim.level.level, eyebrow: sim.rank.index > prevRank.index ? 'New rank' : 'Level up', title: sim.rank.index > prevRank.index ? `${sim.rank.name}` : `Level ${sim.level.level}`, sub: sim.rank.index > prevRank.index ? `You reached level ${sim.level.level}. Most people never get here.` : `+${COINS.level} coins. ${sim.level.need} XP to the next one.` });
      }
      if (bossNew) items.push({ kind: 'boss', eyebrow: 'Boss defeated', title: sim.boss.name, sub: `+${XP.boss} XP and ${COINS.boss} coins.` });
      for (const id of newBadges.slice(0, 3)) {
        const b = BADGES.find((x) => x.id === id);
        if (b) items.push({ kind: 'badge', eyebrow: 'Badge earned', title: b.name, sub: b.desc });
      }
    }
    const changed = sim.level.level !== seen.level || newBadges.length || bossNew;
    if (!changed) return;
    const mark = (d) => {
      const g = ensureGame(d);
      g.seen = { ...g.seen, level: sim.level.level, badges: { ...(g.seen.badges || {}), ...Object.fromEntries(Object.keys(sim.badges).map((id) => [id, true])) }, bosses: bossNew ? { ...(g.seen.bosses || {}), [wk]: true } : g.seen.bosses || {} };
    };
    if (items.length && !state.game?.calm) setQueue((q) => [...q, ...items]);
    else if (items.length) toast(items.map((x) => `${x.eyebrow}: ${x.title}`).join(' · '));
    updateMasterState(mark);
  }, [sim]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!on || !sim) return null;
  return (
    <>
      <GameSheet open={open} tab={tab} setTab={setTab} onClose={() => setOpen(false)} sim={sim} />
      {queue.length > 0 && <Celebration items={queue} onDone={() => setQueue((q) => q.slice(1))} />}
    </>
  );
}

// Settings › Game mode.
export function GameSettings() {
  return (
    <Card>
      <GameRules />
    </Card>
  );
}
