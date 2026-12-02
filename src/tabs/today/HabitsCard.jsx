import React, { useMemo, useState } from 'react';
import { Repeat, Plus, Minus, Pencil, Trash2, Flame, Zap } from 'lucide-react';
import { useStore, ensureDay } from '../../state/store.jsx';
import { Card, CardHeader, IconBtn, Sheet, Field, TextInput, NumInput, Button, Segmented, CheckCircle, Empty, Select, confirmAsk, cx } from '../../components/ui.jsx';
import { ContributionGrid } from '../../components/charts.jsx';
import { iconFor, HABIT_ICON_CHOICES } from '../../components/icons.js';
import { activeHabits, habitStatus, habitsDone, habitStreak } from '../../state/derive.js';
import { fmt, todayKey, uid } from '../../lib/util.js';

const LINK_LABEL = {
  protein: 'Auto: from your food log',
  steps: 'Auto: from your steps',
  workout: 'Auto: from logged workouts, or check it for a recovery day',
  water: 'Auto: from the water button',
  sleep: 'Auto: from your sleep',
  focus: 'Auto: from the focus timer',
};

export function HabitsCard() {
  const { state, updateMasterState } = useStore();
  const today = todayKey();
  const habits = activeHabits(state);
  const summary = habitsDone(state, today);
  const [editing, setEditing] = useState(null);
  const [detail, setDetail] = useState(null);

  const gridValue = useMemo(() => {
    const cache = {};
    return (k) => {
      if (!(k in cache)) {
        const { done, total } = habitsDone(state, k);
        cache[k] = total ? done / total : 0;
      }
      return cache[k];
    };
  }, [state]);

  const toggle = (h) =>
    updateMasterState((d) => {
      const day = ensureDay(d, today);
      if (day.habits[h.id] === true) delete day.habits[h.id];
      else day.habits[h.id] = true;
    });

  const bump = (h, delta) =>
    updateMasterState((d) => {
      const day = ensureDay(d, today);
      if (h.link === 'water') day.waterOz = Math.max(0, (day.waterOz || 0) + delta);
      else day.habits[h.id] = Math.max(0, (Number(day.habits[h.id]) || 0) + delta);
    });

  return (
    <Card>
      <CardHeader
        icon={Repeat}
        tone="text-vital"
        title="Habits"
        sub={`${summary.done} of ${summary.total} done today`}
        action={<IconBtn icon={Plus} label="Add habit" onClick={() => setEditing({ new: true })} />}
      />
      {habits.length ? (
        <ul className="space-y-1.5">
          {habits.map((h) => {
            const st = habitStatus(state, today, h);
            const Icon = iconFor(h.icon);
            const isCount = h.kind === 'count' && (h.link === 'water' || !h.link);
            const progress = st.target ? Math.min(1, (st.value || 0) / st.target) : st.done ? 1 : 0;
            return (
              <li key={h.id} className="relative overflow-hidden rounded-2xl bg-pill">
                {st.target != null && st.value != null && <span aria-hidden className="absolute inset-y-0 left-0 bg-vital/[0.12] transition-[width] duration-500" style={{ width: `${progress * 100}%` }} />}
                <div className="relative flex items-center gap-1 pr-1">
                  {isCount ? (
                    <IconBtn icon={Minus} label={`Less ${h.name}`} filled={false} onClick={() => bump(h, -(h.step || 1))} />
                  ) : (
                    <CheckCircle done={st.done} onClick={() => toggle(h)} label={`${h.name} ${st.done ? 'done' : 'not done'}`} />
                  )}
                  <button type="button" onClick={() => setDetail(h)} className="flex min-h-[52px] min-w-0 flex-1 items-center gap-2.5 text-left">
                    <Icon size={18} className={st.done ? 'text-vital' : 'text-label2'} aria-hidden />
                    <span className="min-w-0 flex-1">
                      <span className={cx('block truncate text-body', st.done && 'text-white')}>{h.name}</span>
                      {st.value != null && st.target != null && (
                        <span className="font-round text-cap tabular-nums text-label2">
                          {fmt(st.value, 1)} / {fmt(st.target)} {h.unit}
                        </span>
                      )}
                    </span>
                    {habitStreak(state, h) > 1 && (
                      <span className="flex items-center gap-0.5 font-round text-cap tabular-nums text-ember">
                        <Flame size={12} aria-hidden />
                        {habitStreak(state, h)}
                      </span>
                    )}
                  </button>
                  {isCount && <IconBtn icon={Plus} label={`Add ${h.step || 1} ${h.unit}`} tone="text-vital" onClick={() => bump(h, h.step || 1)} />}
                </div>
              </li>
            );
          })}
        </ul>
      ) : (
        <Empty icon={Repeat} title="No habits yet" text="Add the few things you want to do every day." />
      )}

      <div className="mt-4">
        <p className="mb-2 px-1 text-foot font-semibold text-label2">Last 12 weeks</p>
        <ContributionGrid valueFor={gridValue} weeks={12} label="Habit completion over the last 12 weeks" />
      </div>

      <HabitEditor habit={editing} onClose={() => setEditing(null)} />
      <HabitDetail habit={detail} onClose={() => setDetail(null)} onEdit={(h) => { setDetail(null); setEditing(h); }} />
    </Card>
  );
}

function HabitDetail({ habit, onClose, onEdit }) {
  const { state } = useStore();
  if (!habit) return <Sheet open={false} onClose={onClose} title="" />;
  const Icon = iconFor(habit.icon);
  const valueFor = (k) => (habitStatus(state, k, habit).done ? 1 : 0);
  let done30 = 0;
  for (let i = 0; i < 30; i++) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    if (habitStatus(state, k, habit).done) done30++;
  }
  return (
    <Sheet open onClose={onClose} title={habit.name}>
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <span className="grid h-12 w-12 place-items-center rounded-full bg-vital/15 text-vital">
            <Icon size={22} aria-hidden />
          </span>
          <p className="flex-1 text-foot text-label2">{LINK_LABEL[habit.link] || (habit.kind === 'count' ? `Count goal: ${habit.target} ${habit.unit}` : 'Check it off each day')}</p>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-2xl bg-pill p-3">
            <p className="text-cap text-label2">Current streak</p>
            <p className="font-round text-[26px] font-bold tabular-nums">{habitStreak(state, habit)} days</p>
          </div>
          <div className="rounded-2xl bg-pill p-3">
            <p className="text-cap text-label2">Last 30 days</p>
            <p className="font-round text-[26px] font-bold tabular-nums">{Math.round((done30 / 30) * 100)}%</p>
          </div>
        </div>
        <ContributionGrid valueFor={valueFor} weeks={16} label={`${habit.name} over the last 16 weeks`} />
        <Button full icon={Pencil} onClick={() => onEdit(habit)}>
          Edit habit
        </Button>
      </div>
    </Sheet>
  );
}

function HabitEditor({ habit, onClose }) {
  const { updateMasterState } = useStore();
  const [f, setF] = useState(null);
  const key = habit ? habit.id || 'new' : null;
  React.useEffect(() => {
    if (!habit) return setF(null);
    setF({ name: habit.name || '', icon: habit.icon || 'Check', kind: habit.kind || 'check', target: habit.target ?? 8, unit: habit.unit || '', step: habit.step || 1 });
    return undefined;
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!habit || !f) return <Sheet open={false} onClose={onClose} title="" />;
  const linked = !!habit.link;

  const save = () => {
    if (!f.name.trim()) return;
    updateMasterState((d) => {
      const data = { name: f.name.trim(), icon: f.icon };
      if (!linked) Object.assign(data, { kind: f.kind, target: f.kind === 'count' ? Number(f.target) || 1 : null, unit: f.kind === 'count' ? f.unit : '', step: Number(f.step) || 1 });
      else if (habit.kind === 'count' || habit.link === 'sleep') Object.assign(data, { target: Number(f.target) || habit.target });
      if (habit.new) d.habits.push({ id: uid(), link: null, archived: false, ...data });
      else Object.assign(d.habits.find((h) => h.id === habit.id), data);
    });
    onClose();
  };

  const remove = async () => {
    const ok = await confirmAsk({ title: `Delete “${habit.name}”?`, message: 'It disappears from your list. Past check-ins stay in your saved data and exports.', confirm: 'Delete', danger: true });
    if (!ok) return;
    updateMasterState((d) => {
      const h = d.habits.find((x) => x.id === habit.id);
      if (h) h.archived = true;
    });
    onClose();
  };

  return (
    <Sheet
      open
      onClose={onClose}
      title={habit.new ? 'New habit' : 'Edit habit'}
      footer={
        <div className="flex gap-3">
          {!habit.new && <IconBtn icon={Trash2} label="Delete habit" tone="text-flare" onClick={remove} />}
          <Button variant="primary" full onClick={save} disabled={!f.name.trim()}>
            Save
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <Field label="Name">
          <TextInput value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="e.g. Read 10 pages" />
        </Field>
        <div>
          <p className="mb-1.5 text-foot font-medium text-label2">Icon</p>
          <div className="grid grid-cols-6 gap-2">
            {HABIT_ICON_CHOICES.map((n) => {
              const I = iconFor(n);
              return (
                <button key={n} type="button" aria-label={n} aria-pressed={f.icon === n} onClick={() => setF({ ...f, icon: n })} className={cx('grid h-11 place-items-center rounded-xl', f.icon === n ? 'bg-vital/25 text-vital' : 'bg-pill text-label2')}>
                  <I size={18} aria-hidden />
                </button>
              );
            })}
          </div>
        </div>
        {linked ? (
          <>
            <p className="rounded-2xl bg-pill p-3 text-foot text-label2">{LINK_LABEL[habit.link]}</p>
            {(habit.kind === 'count' || habit.link === 'sleep') && (
              <Field label={`Daily target (${habit.unit})`}>
                <NumInput value={f.target} onChange={(v) => setF({ ...f, target: v })} />
              </Field>
            )}
          </>
        ) : (
          <>
            <Segmented
              label="Habit type"
              value={f.kind}
              onChange={(v) => setF({ ...f, kind: v })}
              options={[
                { value: 'check', label: 'Yes / no' },
                { value: 'count', label: 'Count goal' },
              ]}
            />
            {f.kind === 'count' && (
              <div className="grid grid-cols-3 gap-2">
                <Field label="Target">
                  <NumInput value={f.target} onChange={(v) => setF({ ...f, target: v })} />
                </Field>
                <Field label="Unit">
                  <TextInput value={f.unit} onChange={(e) => setF({ ...f, unit: e.target.value })} placeholder="pages" />
                </Field>
                <Field label="+ per tap">
                  <NumInput value={f.step} onChange={(v) => setF({ ...f, step: v })} />
                </Field>
              </div>
            )}
          </>
        )}
      </div>
    </Sheet>
  );
}
