import React, { useMemo, useState } from 'react';
import { Mountain, Plus, Minus, Target, Flag, Trash2, Pencil, ChefHat, Clock3, ShoppingBasket, Check, ChevronDown, Utensils, Link2, Eraser } from 'lucide-react';
import { useStore } from '../../state/store.jsx';
import { Card, CardHeader, Button, IconBtn, Segmented, Sheet, Field, TextInput, NumInput, Select, Chip, Empty, CheckCircle, confirmAsk, toast, cx } from '../../components/ui.jsx';
import { addFoodItems } from '../../components/food.jsx';
import { goalProgress, periodLeft } from '../../state/derive.js';
import { MEALS, PREP_FILTERS, DIET_FILTERS } from '../../data/meals.js';
import { daysBetween, fmt, fmtDay, periodRange, todayKey, uid } from '../../lib/util.js';

const HORIZONS = [
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
  { value: 'year', label: 'Year' },
];

export default function HorizonsTab() {
  const { state } = useStore();
  const m = state.settings.enabledModules;
  return (
    <div className="space-y-4">
      <header className="px-1 pt-2">
        <p className="text-foot font-semibold text-label2">Goals and meals</p>
        <h1 className="text-large">Horizons</h1>
      </header>
      {m.horizonGoals && <GoalBoard />}
      {m.macrosAndMFP && <MealsCard />}
      {m.macrosAndMFP && <GroceryCard />}
    </div>
  );
}

// ---------- goals ----------

function GoalBoard() {
  const { state, updateMasterState } = useStore();
  const [horizon, setHorizon] = useState('week');
  const [edit, setEdit] = useState(null);
  const goals = state.goals.filter((g) => !g.archived && g.horizon === horizon);
  const [start, end] = periodRange(horizon);
  const total = daysBetween(start, end) + 1;
  const elapsed = Math.min(total, daysBetween(start, todayKey()) + 1);
  const timePct = elapsed / total;

  const quickTask = (g) => {
    updateMasterState((d) => {
      d.tasks.push({ id: uid(), title: `Work on: ${g.title}`, date: todayKey(), time: null, priority: false, goalId: g.id, milestoneId: null, done: false, doneAt: null, createdAt: new Date().toISOString(), steps: [] });
    });
    toast('Linked task added to today');
  };

  return (
    <Card>
      <CardHeader icon={Mountain} tone="text-signal" title="Horizon board" sub={`${fmtDay(start, { short: true })} to ${fmtDay(end, { short: true })}, ${total - elapsed} days left`} action={<IconBtn icon={Plus} label="Add goal" onClick={() => setEdit({ new: true, horizon })} />} />
      <Segmented label="Horizon" value={horizon} onChange={setHorizon} options={HORIZONS} />
      <div className="mt-3 flex items-center gap-2 px-1">
        <span className="text-cap text-label2">Time gone</span>
        <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/10">
          <div className="h-full rounded-full bg-white/50" style={{ width: `${timePct * 100}%` }} />
        </div>
        <span className="font-round text-cap tabular-nums text-label2">{Math.round(timePct * 100)}%</span>
      </div>
      <div className="mt-3 space-y-2">
        {goals.length ? (
          goals.map((g) => {
            const p = goalProgress(state, g);
            const ahead = p.pct >= timePct - 0.05;
            return (
              <div key={g.id} className="rounded-[20px] bg-pill p-3">
                <div className="flex items-start gap-2">
                  <button type="button" onClick={() => setEdit(g)} className="min-h-[44px] min-w-0 flex-1 text-left">
                    <p className="text-sub font-semibold">{g.title}</p>
                    <p className="font-round text-cap tabular-nums text-label2">
                      {g.kind === 'milestone' ? `${p.value} of ${p.target} milestones` : `${fmt(p.value, 1)} of ${fmt(p.target, 1)} ${g.unit || ''}`}
                      {p.linked ? `, ${p.linked} from tasks` : ''}
                    </p>
                  </button>
                  <span className={cx('rounded-full px-2 py-0.5 text-cap font-semibold', p.pct >= 1 ? 'bg-vital/20 text-vital' : ahead ? 'bg-signal/20 text-[#64B5FF]' : 'bg-ember/20 text-ember')}>{p.pct >= 1 ? 'Done' : ahead ? 'On track' : 'Behind'}</span>
                </div>
                <div className="relative mt-2 h-3 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-valuenow={Math.round(p.pct * 100)} aria-label={`${g.title} progress`}>
                  <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${p.pct * 100}%`, background: p.pct >= 1 ? '#30D158' : 'linear-gradient(90deg,#0A84FF,#64D2FF)' }} />
                  <span className="absolute inset-y-0 w-0.5 bg-white/70" style={{ left: `${timePct * 100}%` }} aria-hidden />
                </div>
                {g.kind === 'milestone' && (
                  <ul className="mt-2 space-y-1">
                    {(g.milestones || []).map((ms) => (
                      <li key={ms.id} className="flex items-center">
                        <CheckCircle
                          done={ms.done}
                          label={ms.text}
                          onClick={() =>
                            updateMasterState((d) => {
                              const x = d.goals.find((y) => y.id === g.id)?.milestones.find((y) => y.id === ms.id);
                              if (x) x.done = !x.done;
                            })
                          }
                        />
                        <span className={cx('text-sub', ms.done && 'text-label3 line-through')}>{ms.text}</span>
                      </li>
                    ))}
                  </ul>
                )}
                <div className="mt-2 flex gap-2">
                  {g.kind !== 'milestone' && (
                    <>
                      <IconBtn icon={Minus} label="Subtract one" onClick={() => updateMasterState((d) => { const x = d.goals.find((y) => y.id === g.id); x.manual = (Number(x.manual) || 0) - (Number(x.perTask) || 1); })} />
                      <IconBtn icon={Plus} label="Add one" tone="text-vital" onClick={() => updateMasterState((d) => { const x = d.goals.find((y) => y.id === g.id); x.manual = (Number(x.manual) || 0) + (Number(x.perTask) || 1); })} />
                    </>
                  )}
                  <Button size="sm" icon={Link2} className="flex-1" onClick={() => quickTask(g)}>
                    Add linked task today
                  </Button>
                </div>
              </div>
            );
          })
        ) : (
          <Empty icon={Target} title={`No ${horizon}ly goals yet`} text="Set a number to hit or milestones to finish. Link tasks on Today and progress fills in when you check them off." action={<Button variant="primary" icon={Plus} onClick={() => setEdit({ new: true, horizon })}>Add a goal</Button>} />
        )}
      </div>
      <GoalEditor goal={edit} onClose={() => setEdit(null)} />
    </Card>
  );
}

function GoalEditor({ goal, onClose }) {
  const { updateMasterState } = useStore();
  const [f, setF] = useState(null);
  const [ms, setMs] = useState('');
  React.useEffect(() => {
    if (!goal) return setF(null);
    setF({ title: goal.title || '', horizon: goal.horizon || 'week', kind: goal.kind || 'numeric', target: goal.target ?? 5, unit: goal.unit || 'sessions', perTask: goal.perTask ?? 1, manual: goal.manual ?? 0, milestones: goal.milestones ? goal.milestones.map((x) => ({ ...x })) : [] });
    return undefined;
  }, [goal]);
  if (!goal || !f) return <Sheet open={false} onClose={onClose} title="" />;
  const valid = f.title.trim() && (f.kind === 'numeric' ? Number(f.target) > 0 : f.milestones.length > 0);
  const save = () => {
    if (!valid) return;
    updateMasterState((d) => {
      const data = { title: f.title.trim(), horizon: f.horizon, kind: f.kind, target: Number(f.target), unit: f.unit, perTask: Number(f.perTask) || 1, manual: Number(f.manual) || 0, milestones: f.milestones };
      if (goal.new) d.goals.push({ id: uid(), createdAt: new Date().toISOString(), archived: false, anchor: todayKey(), ...data });
      else Object.assign(d.goals.find((g) => g.id === goal.id), data);
    });
    onClose();
  };
  const remove = async () => {
    const ok = await confirmAsk({ title: `Delete “${goal.title}”?`, message: 'Linked tasks stay; they just stop counting toward it.', confirm: 'Delete goal', danger: true });
    if (!ok) return;
    updateMasterState((d) => {
      d.goals = d.goals.filter((g) => g.id !== goal.id);
    });
    onClose();
  };
  return (
    <Sheet
      open
      onClose={onClose}
      title={goal.new ? 'New goal' : 'Edit goal'}
      footer={
        <div className="flex gap-3">
          {!goal.new && <IconBtn icon={Trash2} label="Delete goal" tone="text-flare" onClick={remove} />}
          <Button variant="primary" full onClick={save} disabled={!valid}>
            Save goal
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <Field label="Goal">
          <TextInput value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="e.g. Train 4 times, Read 2 books" />
        </Field>
        <Segmented label="Horizon" value={f.horizon} onChange={(v) => setF({ ...f, horizon: v })} options={HORIZONS} />
        <Segmented
          label="Goal type"
          value={f.kind}
          onChange={(v) => setF({ ...f, kind: v })}
          options={[
            { value: 'numeric', label: 'Number to hit' },
            { value: 'milestone', label: 'Milestones' },
          ]}
        />
        {f.kind === 'numeric' ? (
          <>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Target">
                <NumInput value={f.target} onChange={(v) => setF({ ...f, target: v })} />
              </Field>
              <Field label="Unit">
                <TextInput value={f.unit} onChange={(e) => setF({ ...f, unit: e.target.value })} placeholder="sessions, pages, lbs" />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Each linked task adds">
                <NumInput value={f.perTask} onChange={(v) => setF({ ...f, perTask: v })} />
              </Field>
              <Field label="Already done">
                <NumInput value={f.manual} onChange={(v) => setF({ ...f, manual: v })} />
              </Field>
            </div>
          </>
        ) : (
          <div>
            <ul className="space-y-1.5">
              {f.milestones.map((x) => (
                <li key={x.id} className="flex items-center gap-2 rounded-2xl bg-pill pl-3.5">
                  <span className="flex-1 py-2 text-sub">{x.text}</span>
                  <IconBtn icon={Trash2} label="Remove milestone" filled={false} tone="text-label3" onClick={() => setF({ ...f, milestones: f.milestones.filter((y) => y.id !== x.id) })} />
                </li>
              ))}
            </ul>
            <div className="mt-2 flex gap-2">
              <TextInput value={ms} onChange={(e) => setMs(e.target.value)} placeholder="Add a milestone" onKeyDown={(e) => { if (e.key === 'Enter' && ms.trim()) { setF({ ...f, milestones: [...f.milestones, { id: uid(), text: ms.trim(), done: false }] }); setMs(''); } }} />
              <Button onClick={() => { if (ms.trim()) { setF({ ...f, milestones: [...f.milestones, { id: uid(), text: ms.trim(), done: false }] }); setMs(''); } }}>Add</Button>
            </div>
          </div>
        )}
      </div>
    </Sheet>
  );
}

// ---------- meals ----------

function MealsCard() {
  const { state, updateMasterState } = useStore();
  const [prep, setPrep] = useState('all');
  const [diet, setDiet] = useState([]);
  const [open, setOpen] = useState(null);
  const list = MEALS.filter((m) => (prep === 'all' || m.prep === prep) && diet.every((d) => m.tags.includes(d)));

  const log = (m) => {
    updateMasterState((d) => addFoodItems(d, [{ name: m.name, portion: '1 serving', kcal: m.kcal, p: m.p, c: m.c, f: m.f, grade: { score: 90, color: 'green' }, source: 'meal' }]));
    toast(`Logged ${m.name} to today`);
  };
  const toGrocery = (m) => {
    updateMasterState((d) => {
      for (const ing of m.ingredients) if (!d.grocery.some((g) => g.name.toLowerCase() === ing.toLowerCase() && !g.checked)) d.grocery.push({ id: uid(), name: ing, checked: false, source: m.name });
    });
    toast('Ingredients added to your grocery list');
  };

  return (
    <Card>
      <CardHeader icon={ChefHat} tone="text-vital" title="Clean meals" sub="High protein, whole-food ingredients, no seed oils" />
      <Segmented label="Prep time" size="sm" value={prep} onChange={setPrep} options={PREP_FILTERS.map((p) => ({ value: p.key, label: p.label }))} />
      <div className="no-scrollbar -mx-4 mt-2 flex gap-1.5 overflow-x-auto px-4">
        {DIET_FILTERS.map((d) => (
          <Chip key={d.key} tone="vital" active={diet.includes(d.key)} onClick={() => setDiet((xs) => (xs.includes(d.key) ? xs.filter((x) => x !== d.key) : [...xs, d.key]))} className="shrink-0">
            {d.label}
          </Chip>
        ))}
      </div>
      <ul className="mt-3 space-y-2">
        {list.map((m) => {
          const isOpen = open === m.id;
          return (
            <li key={m.id} className="rounded-[20px] bg-pill p-3">
              <button type="button" onClick={() => setOpen(isOpen ? null : m.id)} className="flex min-h-[44px] w-full items-start gap-2 text-left" aria-expanded={isOpen}>
                <div className="min-w-0 flex-1">
                  <p className="text-sub font-semibold">{m.name}</p>
                  <p className="font-round text-cap tabular-nums text-label2">
                    {m.kcal} kcal <span className="text-vital">P {m.p}</span> C {m.c} F {m.f}
                  </p>
                </div>
                <span className="flex shrink-0 items-center gap-1 text-cap text-label2">
                  <Clock3 size={12} aria-hidden />
                  {m.prep === 'out' ? 'Out' : `${m.minutes}m`}
                </span>
                <ChevronDown size={16} className={cx('mt-0.5 shrink-0 text-label3 transition-transform', isOpen && 'rotate-180')} aria-hidden />
              </button>
              {isOpen && (
                <div className="mt-2 space-y-2">
                  <ul className="space-y-0.5 text-foot text-label2">
                    {m.ingredients.map((i) => (
                      <li key={i}>{i}</li>
                    ))}
                  </ul>
                  <p className="text-foot">{m.how}</p>
                </div>
              )}
              <div className="mt-2 grid grid-cols-2 gap-2">
                <Button size="sm" variant="primary" icon={Utensils} onClick={() => log(m)}>
                  Log meal
                </Button>
                <Button size="sm" icon={ShoppingBasket} onClick={() => toGrocery(m)}>
                  {m.prep === 'out' ? 'Save list' : 'Groceries'}
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
      {!list.length && <Empty icon={ChefHat} title="No meals match" text="Remove a filter to see more options." />}
    </Card>
  );
}

function GroceryCard() {
  const { state, updateMasterState } = useStore();
  const [text, setText] = useState('');
  const items = state.grocery;
  const left = items.filter((i) => !i.checked).length;
  const add = () => {
    if (!text.trim()) return;
    updateMasterState((d) => {
      d.grocery.push({ id: uid(), name: text.trim(), checked: false, source: 'manual' });
    });
    setText('');
  };
  return (
    <Card>
      <CardHeader
        icon={ShoppingBasket}
        tone="text-ember"
        title="Grocery list"
        sub={items.length ? `${left} to buy` : 'Fills from meals and ingredient swaps'}
        action={
          items.some((i) => i.checked) ? (
            <IconBtn
              icon={Eraser}
              label="Clear checked items"
              onClick={() =>
                updateMasterState((d) => {
                  d.grocery = d.grocery.filter((i) => !i.checked);
                })
              }
            />
          ) : null
        }
      />
      <div className="flex gap-2">
        <TextInput value={text} onChange={(e) => setText(e.target.value)} placeholder="Add an item" onKeyDown={(e) => e.key === 'Enter' && add()} />
        <IconBtn icon={Plus} label="Add item" tone="text-vital" onClick={add} />
      </div>
      {items.length > 0 && (
        <ul className="mt-3 space-y-1">
          {[...items].sort((a, b) => Number(a.checked) - Number(b.checked)).map((i) => (
            <li key={i.id} className="flex items-center rounded-2xl bg-pill pr-1">
              <CheckCircle
                done={i.checked}
                label={`${i.name} ${i.checked ? 'bought' : 'not bought'}`}
                onClick={() =>
                  updateMasterState((d) => {
                    const x = d.grocery.find((y) => y.id === i.id);
                    x.checked = !x.checked;
                  })
                }
              />
              <span className={cx('min-w-0 flex-1 py-2 text-sub', i.checked && 'text-label3 line-through')}>
                {i.name}
                {i.source && i.source !== 'manual' && <span className="block truncate text-cap text-label3">{i.source === 'swap' ? 'Cleaner swap' : i.source}</span>}
              </span>
              <IconBtn
                icon={Trash2}
                label={`Remove ${i.name}`}
                filled={false}
                size={16}
                tone="text-label3"
                onClick={() =>
                  updateMasterState((d) => {
                    d.grocery = d.grocery.filter((y) => y.id !== i.id);
                  })
                }
              />
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
