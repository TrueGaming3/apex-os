import React, { useEffect, useState } from 'react';
import { BookmarkPlus, CalendarPlus, ClipboardList, Pencil, Trash2 } from 'lucide-react';
import { useStore } from '../../state/store.jsx';
import { Sheet, Button, Chip, Field, TextInput, Empty, toast, cx } from '../../components/ui.jsx';
import { SwipeRow, withUndo } from '../../components/gestures.jsx';
import { findRecipe } from '../../lib/recipes.js';
import { addDays, fmtDay, parseKey, todayKey, uid } from '../../lib/util.js';

const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const label = (k) => (k === todayKey() ? 'Today' : k === addDays(todayKey(), 1) ? 'Tomorrow' : fmtDay(k));

// A saved menu keeps each meal's place in the week (day 0 = the day it starts),
// so it can be laid over any other week.
export function menuFromPlan(plan, start, name) {
  const meals = [];
  for (let i = 0; i < 7; i++) for (const e of plan?.[addDays(start, i)] || []) meals.push({ day: i, recipeId: e.recipeId, servings: e.servings || 1 });
  return { id: uid(), name, weekday: parseKey(start).getDay(), meals, createdAt: new Date().toISOString() };
}

// Puts a menu on the plan starting at `start`. A meal already planned that day
// isn't added twice. Returns how many were added.
export function applyMenu(d, menu, start) {
  d.mealPlan = d.mealPlan || {};
  let n = 0;
  for (const m of menu.meals) {
    const k = addDays(start, m.day);
    const list = d.mealPlan[k] || [];
    if (list.some((e) => e.recipeId === m.recipeId)) continue;
    d.mealPlan[k] = [...list, { id: uid(), recipeId: m.recipeId, servings: m.servings || 1 }];
    n += 1;
  }
  return n;
}

export function WeekMenusSheet({ open, onClose, planned }) {
  const { state, updateMasterState } = useStore();
  const today = todayKey();
  const menus = state.weekMenus || [];
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState('');
  const [use, setUse] = useState(null);
  const [rename, setRename] = useState(null);
  const [start, setStart] = useState(today);
  useEffect(() => {
    if (!open) return;
    setSaving(false);
    setRename(null);
    setUse(null);
  }, [open]);

  const meals = (m) => m.meals.map((x) => ({ ...x, r: findRecipe(state, x.recipeId) })).filter((x) => x.r);
  const pick = (m) => {
    // Same weekday it was made for, on the first of the next days with nothing planned.
    const days = Array.from({ length: 7 }, (_, i) => addDays(today, i));
    setStart(days.find((k) => parseKey(k).getDay() === m.weekday) || today);
    setUse(m);
  };
  const save = () => {
    const n = name.trim();
    if (!n) return;
    updateMasterState((d) => {
      d.weekMenus = d.weekMenus || [];
      if (rename) {
        const x = d.weekMenus.find((y) => y.id === rename);
        if (x) x.name = n;
      } else d.weekMenus.unshift(menuFromPlan(d.mealPlan, today, n));
    });
    toast(rename ? 'Renamed' : `Saved ${n}. Use it again any week.`);
    setSaving(false);
    setRename(null);
  };
  const apply = () => {
    const probe = structuredClone({ mealPlan: state.mealPlan || {} });
    const n = applyMenu(probe, use, start);
    if (!n) toast('Every meal on this menu is already planned that week');
    else withUndo(updateMasterState, `Planned ${plural(n, 'meal')} from ${use.name}`, (d) => applyMenu(d, use, start));
    onClose();
  };

  if (use) {
    const list = meals(use);
    return (
      <Sheet open={open} onClose={onClose} title={use.name} footer={<div className="grid grid-cols-[auto_1fr] gap-2"><Button size="lg" onClick={() => setUse(null)}>Back</Button><Button variant="primary" size="lg" icon={CalendarPlus} onClick={apply} disabled={!list.length}>Plan {plural(list.length, 'meal')}</Button></div>}>
        <p className="mb-2 text-foot font-semibold text-label2">Start on</p>
        <div className="flex flex-wrap gap-1.5">
          {Array.from({ length: 8 }, (_, i) => addDays(today, i)).map((k) => (
            <Chip key={k} active={start === k} onClick={() => setStart(k)}>
              {label(k)}
            </Chip>
          ))}
        </div>
        <ul className="mt-4 space-y-1.5">
          {list.map((x, i) => (
            <li key={i} className="flex min-h-[48px] items-center gap-3 rounded-2xl bg-pill px-3.5 py-2">
              <span className="w-[88px] shrink-0 text-cap font-semibold text-[#BF5AF2]">{label(addDays(start, x.day))}</span>
              <span className="min-w-0 flex-1 truncate text-sub">{x.r.name}</span>
              <span className="shrink-0 font-round text-cap tabular-nums text-label2">makes {x.servings}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 text-cap text-label2">Meals you already planned stay. Then tap Shop for the week to get the groceries.</p>
      </Sheet>
    );
  }

  return (
    <Sheet open={open} onClose={onClose} title="My week menus">
      {saving || rename ? (
        <div className="space-y-3">
          <Field label="Name this menu">
            <TextInput autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. High protein week" maxLength={40} onKeyDown={(e) => e.key === 'Enter' && save()} />
          </Field>
          <Button variant="primary" full disabled={!name.trim()} onClick={save}>
            {rename ? 'Save name' : `Save ${plural(planned, 'meal')}`}
          </Button>
        </div>
      ) : (
        <Button full icon={BookmarkPlus} disabled={!planned} onClick={() => { setName(''); setSaving(true); }}>
          {planned ? `Save this week as a menu (${plural(planned, 'meal')})` : 'Plan some meals first, then save them here'}
        </Button>
      )}
      <ul className={cx('space-y-1.5', menus.length && 'mt-4')}>
        {menus.map((m) => {
          const list = meals(m);
          return (
            <SwipeRow
              key={m.id}
              title={m.name}
              innerClassName="flex items-center rounded-2xl bg-pill pr-1.5"
              onDelete={() => withUndo(updateMasterState, `Deleted ${m.name}`, (d) => { d.weekMenus = d.weekMenus.filter((x) => x.id !== m.id); })}
              menu={[{ label: 'Rename', icon: Pencil, onClick: () => { setName(m.name); setRename(m.id); } }]}
            >
              <button type="button" onClick={() => pick(m)} className="min-h-[60px] min-w-0 flex-1 py-2 pl-3.5 text-left">
                <span className="block truncate text-sub font-semibold">{m.name}</span>
                <span className="block truncate text-cap text-label2">
                  {plural(list.length, 'meal')}: {list.map((x) => x.r.name).join(', ')}
                </span>
              </button>
              <button type="button" aria-label={`Delete ${m.name}`} className="grid h-11 w-10 place-items-center text-label3" onClick={() => withUndo(updateMasterState, `Deleted ${m.name}`, (d) => { d.weekMenus = d.weekMenus.filter((x) => x.id !== m.id); })}>
                <Trash2 size={16} aria-hidden />
              </button>
              <Button size="sm" variant="primary" onClick={() => pick(m)} aria-label={`Use ${m.name}`}>
                Use
              </Button>
            </SwipeRow>
          );
        })}
      </ul>
      {!menus.length && <Empty icon={ClipboardList} title="No saved menus yet" text="Plan one good week, save it, and reuse it in two taps." />}
    </Sheet>
  );
}
