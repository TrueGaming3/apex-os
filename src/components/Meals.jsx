// Prepped meals on Home and the "What should I eat now?" sheet.
import React, { useEffect, useMemo, useState } from 'react';
import { ChevronRight, CookingPot, RefreshCw, Snowflake, Sparkles, Utensils, UtensilsCrossed } from 'lucide-react';
import { useStore } from '../state/store.jsx';
import { useUI } from '../state/ui.jsx';
import { Button, Card, Empty, Sheet, cx } from './ui.jsx';
import { withUndo } from './gestures.jsx';
import { ClaudeIdeas } from './ClaudeIdeas.jsx';
import { eatOptions, eatPrepped, preppedMeals } from '../lib/eat.js';
import { useByStatus } from '../lib/pantry.js';
import { fmtMinutes, useLibrary } from '../lib/recipes.js';
import { fmt, fmtDay } from '../lib/util.js';

export const openEatNow = () => window.dispatchEvent(new CustomEvent('apex-eat-now'));

// "4 left, eat by Thu, Jan 1" (or "in the freezer").
export function mealLine(m) {
  const s = useByStatus(m.expires);
  const when = m.frozen ? 'in the freezer' : !s ? '' : s.days === 0 ? 'eat today' : s.days === 1 ? 'eat by tomorrow' : `eat by ${fmtDay(m.expires)}`;
  return [`${fmt(m.left, 2)} left`, when].filter(Boolean).join(', ');
}

export function useEatPrepped() {
  const { updateMasterState } = useStore();
  return (m) => withUndo(updateMasterState, `Logged ${m.name}. ${m.left > 1 ? `${fmt(m.left - 1, 2)} left` : 'That was the last one'}`, (d) => eatPrepped(d, m.id));
}

export function EatNowButton({ className = '', variant = 'glass' }) {
  return (
    <Button full variant={variant} icon={Sparkles} className={className} onClick={openEatNow}>
      What should I eat now?
    </Button>
  );
}

export function MealsCard() {
  const { state } = useStore();
  const { go } = useUI();
  useLibrary();
  const eat = useEatPrepped();
  const [all, setAll] = useState(false);
  const meals = preppedMeals(state);
  if (!meals.length) return <EatNowButton />;
  const shown = all ? meals : meals.slice(0, 3);
  return (
    <Card>
      <button type="button" onClick={() => go('food', 'pantry')} className="mb-2 flex min-h-[44px] w-full items-center px-1 text-left">
        <span className="flex-1 text-headline">Prepped meals</span>
        <span className="text-foot text-label2">{fmt(meals.reduce((n, m) => n + m.left, 0), 2)} ready</span>
        <ChevronRight size={18} className="text-label3" aria-hidden />
      </button>
      <ul className="space-y-1.5">
        {shown.map((m) => {
          const s = useByStatus(m.expires);
          return (
            <li key={m.id} className="flex items-center gap-2 rounded-2xl bg-pill py-1.5 pl-3.5 pr-1.5">
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 text-sub font-semibold leading-snug">{m.name}</span>
                <span className={cx('block text-cap tabular-nums', !m.frozen && s && s.days <= 1 ? 'font-semibold text-ember' : 'text-label2')}>{mealLine(m)}</span>
              </span>
              <Button size="sm" variant="vital" icon={Utensils} onClick={() => eat(m)} aria-label={`Log one serving of ${m.name}`}>
                Eat one
              </Button>
            </li>
          );
        })}
      </ul>
      {meals.length > 3 && (
        <button type="button" onClick={() => setAll((x) => !x)} className="mt-1 min-h-[44px] w-full text-foot font-semibold text-signal">
          {all ? 'Show less' : `Show ${meals.length - 3} more`}
        </button>
      )}
      <EatNowButton className="mt-2" />
    </Card>
  );
}

function Option({ o, left, onPick }) {
  const m = o.meal;
  const after = left.kcal - Math.round(o.n.kcal);
  const Icon = o.kind === 'cook' ? CookingPot : m.frozen ? Snowflake : UtensilsCrossed;
  const why =
    o.kind === 'prepped'
      ? `${mealLine(m)}. ${m.frozen ? 'Heat it from frozen' : 'Ready now'}`
      : o.missing.length
        ? `${fmtMinutes(o.recipe.minutes)}. You’re missing ${o.missing.map((i) => i.item.replace(/\s*\(.*?\)/g, '').replace(/^((?:boneless|skinless|bone-in|skin-on)),\s*/i, '$1 ').split(',')[0]).join(' and ')}`
        : `${fmtMinutes(o.recipe.minutes)}. You have everything`;
  return (
    <li>
      <button type="button" onClick={() => onPick(o)} className="flex w-full items-center gap-3 rounded-[20px] bg-pill p-3.5 text-left active:scale-[0.98]">
        <span className={cx('grid h-11 w-11 shrink-0 place-items-center rounded-full', o.kind === 'prepped' ? 'bg-vital/20 text-vital' : 'bg-ember/15 text-ember')}>
          <Icon size={20} aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sub font-semibold">{o.name}</span>
          <span className="block font-round text-foot tabular-nums">
            {fmt(o.n.kcal)} kcal, <span className="font-semibold text-vital">{fmt(o.n.p)} g protein</span>
          </span>
          <span className="block text-cap text-label2">{why}.</span>
          {left.kcal >= 150 && <span className="block font-round text-cap tabular-nums text-label3">{after >= 0 ? `Leaves ${fmt(after)} kcal for today` : `Puts you ${fmt(-after)} kcal over today`}</span>}
        </span>
        <span className="shrink-0 text-foot font-semibold text-signal">{o.kind === 'prepped' ? 'Eat it' : 'Cook'}</span>
      </button>
    </li>
  );
}

export function EatNowHost() {
  const { state } = useStore();
  const { go } = useUI();
  const lib = useLibrary();
  const eat = useEatPrepped();
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState(0);
  const [ask, setAsk] = useState(false);
  useEffect(() => {
    const on = () => {
      setPage(0);
      setAsk(false);
      setOpen(true);
    };
    const off = () => setOpen(false);
    window.addEventListener('apex-eat-now', on);
    window.addEventListener('apex-cook-start', off);
    return () => {
      window.removeEventListener('apex-eat-now', on);
      window.removeEventListener('apex-cook-start', off);
    };
  }, []);
  const res = useMemo(() => (open ? eatOptions(state, lib) : null), [open, state, lib]);
  const options = res?.options.slice(0, 30) || [];
  const pages = Math.ceil(options.length / 3);
  const shown = options.slice((page % (pages || 1)) * 3, (page % (pages || 1)) * 3 + 3);
  const pick = (o) => {
    if (o.kind === 'prepped') {
      eat(o.meal);
      setOpen(false);
    } else window.dispatchEvent(new CustomEvent('apex-open-recipe', { detail: { id: o.id } }));
  };
  const left = res?.left || { kcal: 0, p: 0 };
  return (
    <Sheet
      open={open}
      onClose={() => setOpen(false)}
      title="What should I eat now?"
      footer={
        pages > 1 && (
          <Button full icon={RefreshCw} onClick={() => setPage((n) => n + 1)}>
            Show me 3 others
          </Button>
        )
      }
    >
      <p className="mb-3 px-1 text-sub text-label2">
        {left.kcal >= 150 ? (
          <>
            You have <span className="font-round font-semibold tabular-nums text-white">{fmt(left.kcal)} kcal</span>
            {left.p > 0 && (
              <>
                {' '}
                and <span className="font-round font-semibold tabular-nums text-vital">{fmt(left.p)} g protein</span>
              </>
            )}{' '}
            left today.
          </>
        ) : (
          'You’ve had about all of today’s calories. If you’re still hungry, eat. One meal won’t undo your progress.'
        )}
      </p>
      {shown.length ? (
        <ul className="space-y-2">
          {shown.map((o) => (
            <Option key={`${o.kind}${o.id}`} o={o} left={left} onPick={pick} />
          ))}
        </ul>
      ) : (
        <Empty
          icon={UtensilsCrossed}
          title="Nothing to go on yet"
          text="Add what’s in your kitchen, or prep a few meals. Then APEX can tell you what fits."
          action={
            <Button
              variant="primary"
              onClick={() => {
                setOpen(false);
                go('food', 'pantry');
              }}
            >
              Fill my pantry
            </Button>
          }
        />
      )}
      <div className="mt-4">
        {ask ? (
          <ClaudeIdeas open={open} onClose={() => setOpen(false)} />
        ) : (
          <button type="button" onClick={() => setAsk(true)} className="flex min-h-[44px] w-full items-center justify-center gap-1.5 text-foot font-semibold text-signal">
            <Sparkles size={15} aria-hidden /> Want something new? Ask Claude
          </button>
        )}
      </div>
    </Sheet>
  );
}
