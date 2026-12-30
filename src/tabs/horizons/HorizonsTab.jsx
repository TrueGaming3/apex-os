import React, { useState } from 'react';
import { Mountain, Plus, Minus, Target, Trash2, Link2, Pencil } from 'lucide-react';
import { useOpenItem } from '../../lib/openItem.js';
import { useStore } from '../../state/store.jsx';
import { Card, CardHeader, Button, IconBtn, Segmented, Sheet, Field, TextInput, NumInput, Empty, CheckCircle, confirmAsk, toast, cx } from '../../components/ui.jsx';
import { Holdable, withUndo } from '../../components/gestures.jsx';
import { goalManual, goalPeriod, goalProgress, periodLeft } from '../../state/derive.js';
import { daysBetween, fmt, fmtDay, periodRange, todayKey, uid } from '../../lib/util.js';

const HORIZONS = [
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
  { value: 'year', label: 'Year' },
];

// ---------- goals ----------

export function GoalBoard() {
  const { state, updateMasterState } = useStore();
  const [horizon, setHorizon] = useState('week');
  const [edit, setEdit] = useState(null);
  useOpenItem('goal', (id) => {
    const g = state.goals.find((x) => x.id === id);
    if (g) setHorizon(g.horizon);
    setEdit(g || null);
  });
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
              <Holdable
                key={g.id}
                className="rounded-[20px] bg-pill p-3"
                title={g.title}
                items={[
                  { label: 'Edit goal', icon: Pencil, onClick: () => setEdit(g) },
                  { label: 'Add linked task today', icon: Link2, onClick: () => quickTask(g) },
                  { label: 'Delete', icon: Trash2, destructive: true, onClick: () => withUndo(updateMasterState, `Deleted “${g.title}”`, (d) => { d.goals = d.goals.filter((x) => x.id !== g.id); }) },
                ]}
              >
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
                      <IconBtn icon={Minus} label="Subtract one" onClick={() => updateMasterState((d) => { const x = d.goals.find((y) => y.id === g.id); x.manual = goalManual(x) - (Number(x.perTask) || 1); x.manualFor = goalPeriod(x)[0]; })} />
                      <IconBtn icon={Plus} label="Add one" tone="text-vital" onClick={() => updateMasterState((d) => { const x = d.goals.find((y) => y.id === g.id); x.manual = goalManual(x) + (Number(x.perTask) || 1); x.manualFor = goalPeriod(x)[0]; })} />
                    </>
                  )}
                  <Button size="sm" icon={Link2} className="flex-1" onClick={() => quickTask(g)}>
                    Add linked task today
                  </Button>
                </div>
              </Holdable>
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
    setF({ title: goal.title || '', horizon: goal.horizon || 'week', kind: goal.kind || 'numeric', target: goal.target ?? 5, unit: goal.unit || 'sessions', perTask: goal.perTask ?? 1, manual: goal.new ? 0 : goalManual(goal), milestones: goal.milestones ? goal.milestones.map((x) => ({ ...x })) : [] });
    return undefined;
  }, [goal]);
  if (!goal || !f) return <Sheet open={false} onClose={onClose} title="" />;
  const valid = f.title.trim() && (f.kind === 'numeric' ? Number(f.target) > 0 : f.milestones.length > 0);
  const save = () => {
    if (!valid) return;
    updateMasterState((d) => {
      const data = { title: f.title.trim(), horizon: f.horizon, kind: f.kind, target: Number(f.target), unit: f.unit, perTask: Number(f.perTask) || 1, manual: Number(f.manual) || 0, manualFor: goalPeriod({ horizon: f.horizon })[0] || null, milestones: f.milestones };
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
