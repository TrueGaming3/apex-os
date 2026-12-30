import React, { useMemo, useState } from 'react';
import { ListTodo, Plus, Star, Wand2, Clock3, Flag, Trash2, ArrowRight, Play, Check, Repeat, CalendarPlus, ChevronDown, CalendarDays, ChevronRight, Dumbbell, Footprints } from 'lucide-react';
import { WeatherLine } from '../../components/Weather.jsx';
import { useStore } from '../../state/store.jsx';
import { Card, CardHeader, Button, IconBtn, Sheet, Field, TextInput, Select, Toggle, Chip, CheckCircle, Empty, Segmented, DateInput, NumInput, toast, cx } from '../../components/ui.jsx';
import { tasksOn, goalProgress } from '../../state/derive.js';
import { addDays, fmtDay, fmtMinutes, fmtTime, todayKey, uid } from '../../lib/util.js';
import { SwipeRow, withUndo } from '../../components/gestures.jsx';
import { RepeatPicker } from '../../components/RepeatPicker.jsx';
import { QuickAdd } from '../../components/QuickAdd.jsx';
import { MOVES, finishTime, loadMinutes, makeTask, toggleTask } from '../../lib/tasks.js';
import { describeRepeat } from '../../lib/recur.js';
import { addToCalendar } from '../../lib/ics.js';
import { breakDownTask } from '../../lib/claude.js';
import { unlockAudio } from '../../lib/sound.js';
import { eventsOn } from '../../lib/calendar.js';
import { trainingToday } from '../../lib/schedule.js';
import { useUI } from '../../state/ui.jsx';
import { CalendarSheet } from '../../components/Calendar.jsx';
import { ReplanButton } from './Replan.jsx';
import { ConnectCalendarRow, DateLine, EventLine, useAgendaExtras } from '../life/agendaParts.jsx';

const HOURS = Array.from({ length: 18 }, (_, i) => i + 6); // 6 AM .. 11 PM

export function sortTasks(a, b) {
  if (a.time && b.time) return a.time < b.time ? -1 : 1;
  if (a.time) return -1;
  if (b.time) return 1;
  return (a.createdAt || '') < (b.createdAt || '') ? -1 : 1;
}

// The workout or run planned for today (lib/schedule.js), beside your tasks.
function TrainingToday() {
  const { state } = useStore();
  const { go } = useUI();
  const m = state.settings.enabledModules;
  const list = trainingToday(state).filter((x) => (x.kind === 'run' ? m.runCoach : m.fitbodWorkouts));
  if (!list.length) return null;
  return (
    <ul className="mb-3 space-y-1.5">
      {list.map((x) => (
        <li key={`${x.kind}-${x.id}`}>
          <button type="button" onClick={() => (x.kind === 'run' ? go('train', 'run', 'plan') : go('train', 'workout'))} className="flex min-h-[48px] w-full items-center gap-2.5 rounded-2xl bg-pill px-3.5 text-left active:scale-[0.99]">
            {x.kind === 'run' ? <Footprints size={18} className="shrink-0 text-vital" aria-hidden /> : <Dumbbell size={18} className="shrink-0 text-[#4DA8FF]" aria-hidden />}
            <span className="min-w-0 flex-1 truncate text-sub">{x.title}</span>
            <span className="shrink-0 text-cap text-label2">Training today</span>
            <ChevronRight size={16} className="shrink-0 text-label3" aria-hidden />
          </button>
        </li>
      ))}
    </ul>
  );
}

export function PlanCard() {
  const { state, updateMasterState } = useStore();
  const m = state.settings.enabledModules;
  const today = todayKey();
  const tasks = useMemo(() => tasksOn(state, today).sort(sortTasks), [state, today]);
  const top3 = tasks.filter((t) => t.priority);
  const rest = tasks.filter((t) => !t.priority);
  const leftovers = useMemo(() => state.tasks.filter((t) => !t.done && t.date && t.date < today), [state.tasks, today]);
  const [view, setView] = useState('list');
  const [edit, setEdit] = useState(null);
  const [guide, setGuide] = useState(null);
  const [calOpen, setCalOpen] = useState(false);
  // Your calendar and birthdays for today sit with your tasks (Life › Agenda).
  const { events, dates } = useAgendaExtras();
  const cal = state.calendar || {};
  const calLinked = !!(cal.googleUrl || cal.apple || (cal.events || []).length);
  const todayEvents = eventsOn(events, today);
  const todayDates = dates.filter((x) => x.date === today);
  const timeline = m.tickTickTimeline && view === 'timeline';
  const listEvents = timeline ? todayEvents.filter((e) => !e.time) : todayEvents;

  const toggle = (id) => updateMasterState((d) => toggleTask(d, id));
  const planned = loadMinutes(tasks);
  const limit = state.profile.dayMinutes || 360;

  const carryOver = () => {
    updateMasterState((d) => {
      d.tasks.forEach((t) => {
        if (!t.done && t.date && t.date < today) {
          if (t.repeat) t.due = t.due || t.date;
          t.date = today;
        }
      });
    });
    toast(`Moved ${leftovers.length} unfinished ${leftovers.length === 1 ? 'task' : 'tasks'} to today`);
  };

  const row = (t) => <TaskRow key={t.id} t={t} onToggle={toggle} onOpen={setEdit} onGuide={setGuide} />;

  return (
    <Card>
      <CardHeader
        icon={ListTodo}
        tone="text-signal"
        title="Today"
        sub={[tasks.length ? `${tasks.filter((t) => t.done).length} of ${tasks.length} done` : 'No tasks yet', todayEvents.length && `${todayEvents.length} on your calendar`].filter(Boolean).join(' · ')}
        action={
          <div className="flex gap-1">
            {m.calendarSync && calLinked && <IconBtn icon={CalendarDays} label="Calendar: sync and duplicates" onClick={() => setCalOpen(true)} />}
            <IconBtn icon={Plus} label="Add task" onClick={() => setEdit({ new: true, date: today, priority: top3.length < 3 && m.tickTickTimeline })} />
          </div>
        }
      />

      <div className="mb-3">
        <QuickAdd plain="today" placeholder="Add a task. Try “dentist Friday 2pm”" />
      </div>
      <WeatherLine ask className="mb-3" />
      <TrainingToday />
      {m.calendarSync && !calLinked && <ConnectCalendarRow />}
      {(todayDates.length > 0 || listEvents.length > 0) && (
        <div className="mb-3">
          <p className="mb-1.5 flex items-center gap-1.5 px-1 text-foot font-semibold text-signal">
            <CalendarDays size={14} aria-hidden /> On your calendar
          </p>
          <ul className="space-y-1.5">
            {todayDates.map((x) => (
              <DateLine key={x.id} x={x} />
            ))}
            {listEvents.map((e) => (
              <EventLine key={e.key} e={e} />
            ))}
          </ul>
        </div>
      )}
      {tasks.some((t) => !t.done) && (
        <p className={cx('mb-3 px-1 text-foot', planned > limit ? 'text-ember' : 'text-label2')}>
          <span className="font-round font-semibold tabular-nums">{fmtMinutes(planned)}</span> left, done by <span className="font-round tabular-nums">{finishTime(planned)}</span> if you start now.{planned > limit ? ` That’s more than your ${fmtMinutes(limit)} a day. Move something to tomorrow.` : ''}
        </p>
      )}

      <ReplanButton className="mb-3" />

      {m.tickTickTimeline && (
        <div className="mb-3">
          <Segmented
            label="Plan view"
            value={view}
            onChange={setView}
            options={[
              { value: 'list', label: 'Top 3 + list' },
              { value: 'timeline', label: 'Timeline' },
            ]}
          />
        </div>
      )}

      {leftovers.length > 0 && (
        <div className="mb-3">
          <button type="button" onClick={carryOver} className="flex min-h-[44px] w-full items-center justify-between rounded-2xl bg-ember/10 px-3 text-left text-foot text-ember active:scale-[0.98]">
            <span>
              {leftovers.length} unfinished from before
            </span>
            <span className="flex items-center gap-1 font-semibold">
              Move all to today <ArrowRight size={15} aria-hidden />
            </span>
          </button>
          <ul className="mt-1.5 space-y-1.5">
            {[...leftovers].sort((a, b) => (a.date < b.date ? -1 : 1)).slice(0, 5).map((t) => (
              <TaskRow key={t.id} t={t} onToggle={toggle} onOpen={setEdit} showDate={fmtDay(t.date, { short: true })} />
            ))}
          </ul>
          {leftovers.length > 5 && <p className="mt-1 px-1 text-cap text-label2">{leftovers.length - 5} more from before</p>}
        </div>
      )}

      {view === 'list' || !m.tickTickTimeline ? (
        <>
          {m.tickTickTimeline && (
            <div className="mb-3">
              <p className="mb-1.5 flex items-center gap-1.5 px-1 text-foot font-semibold text-ember">
                <Star size={14} fill="#FF9F0A" aria-hidden /> Top 3 non-negotiables
              </p>
              {top3.length ? (
                <ul className="space-y-1.5">{top3.map(row)}</ul>
              ) : (
                <button type="button" onClick={() => setEdit({ new: true, date: today, priority: true })} className="min-h-[52px] w-full rounded-2xl border border-dashed border-white/15 text-foot text-label2 active:scale-[0.98]">
                  Pick the one thing that would make today a win
                </button>
              )}
            </div>
          )}
          {rest.length > 0 && <ul className="space-y-1.5">{rest.map(row)}</ul>}
          {!tasks.length && !m.tickTickTimeline && !todayEvents.length && <Empty icon={ListTodo} title="No tasks today" text="Add what you want to get done. Link tasks to goals so progress counts automatically." />}
        </>
      ) : (
        <Timeline tasks={tasks} events={todayEvents.filter((e) => e.time)} onPick={setEdit} onToggle={toggle} onAddAt={(time) => setEdit({ new: true, date: today, time })} />
      )}

      {m.lumasGentleGuide && (
        <button type="button" onClick={() => setGuide({ free: true })} className="mt-3 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-[#BF5AF2]/15 text-sub font-semibold text-[#E3B5FF] active:scale-[0.97]">
          <Wand2 size={17} aria-hidden /> Feeling stuck? Break something down
        </button>
      )}

      <TaskSheet task={edit} onClose={() => setEdit(null)} />
      <GuideSheet task={guide} onClose={() => setGuide(null)} />
      {m.calendarSync && calLinked && <CalendarSheet open={calOpen} onClose={() => setCalOpen(false)} />}
    </Card>
  );
}

export function TaskRow({ t, onToggle, onOpen, onGuide, showDate }) {
  const { state, updateMasterState } = useStore();
  const m = state.settings.enabledModules;
  const goal = t.goalId && state.goals.find((g) => g.id === t.goalId);
  const steps = t.steps || [];
  const tomorrow = addDays(todayKey(), 1);
  const del = () => withUndo(updateMasterState, `Deleted “${t.title}”`, (d) => {
    d.tasks = d.tasks.filter((x) => x.id !== t.id);
  });
  const later = () => withUndo(updateMasterState, `Moved “${t.title}” to tomorrow`, (d) => {
    const x = d.tasks.find((y) => y.id === t.id);
    if (x) x.date = tomorrow;
  });
  const actions = !t.done && t.date !== tomorrow ? [{ label: 'Tomorrow', icon: ArrowRight, color: '#FF9F0A', onClick: later }] : [];
  const menu = [
    { label: t.done ? 'Mark not done' : 'Mark done', icon: Check, onClick: () => onToggle(t.id) },
    ...actions.map((a) => ({ ...a, label: 'Move to tomorrow' })),
    ...(onGuide && m.lumasGentleGuide && !t.done ? [{ label: 'Break it down', icon: Wand2, onClick: () => onGuide(t) }] : []),
  ];
  return (
    <SwipeRow title={t.title} onEdit={() => onOpen(t)} onDelete={del} actions={actions} menu={menu} innerClassName="flex items-center gap-1 rounded-2xl bg-pill pr-1">
      <CheckCircle done={t.done} onClick={() => onToggle(t.id)} label={`Mark ${t.title} ${t.done ? 'not done' : 'done'}`} color={t.priority ? '#FF9F0A' : '#30D158'} />
      <button type="button" onClick={() => onOpen(t)} className="min-h-[52px] min-w-0 flex-1 py-2 text-left">
        <span className={cx('block truncate text-body', t.done && 'text-label3 line-through')}>{t.title}</span>
        <span className="flex flex-wrap gap-x-2 text-cap text-label2">
          {showDate && <span>{showDate}</span>}
          {t.time && <span className="tabular-nums">{fmtTime(t.time)}</span>}
          {t.minutes > 0 && <span className="tabular-nums">{fmtMinutes(t.minutes)}</span>}
          {t.repeat && (
            <span className="inline-flex items-center gap-1">
              <Repeat size={11} aria-hidden />
              {describeRepeat(t.repeat)}
            </span>
          )}
          {t.area && <span>#{t.area}</span>}
          {goal && m.horizonGoals && <span className="text-signal">{goal.title}</span>}
          {steps.length > 0 && (
            <span>
              {steps.filter((s) => s.done).length}/{steps.length} steps
            </span>
          )}
        </span>
      </button>
      {onGuide && m.lumasGentleGuide && !t.done && <IconBtn icon={Wand2} label={`Break down ${t.title}`} tone="text-[#BF5AF2]" onClick={() => onGuide(t)} />}
    </SwipeRow>
  );
}

function Timeline({ tasks, events = [], onPick, onToggle, onAddAt }) {
  const nowH = new Date().getHours();
  const unscheduled = tasks.filter((t) => !t.time);
  return (
    <div>
      <ol className="relative">
        {HOURS.map((h) => {
          const at = tasks.filter((t) => t.time && Number(t.time.slice(0, 2)) === h);
          // Calendar events before 6 AM show in the first row.
          const evs = events.filter((e) => Math.max(HOURS[0], Number(e.time.slice(0, 2))) === h);
          const label = `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`;
          return (
            <li key={h} className="flex min-h-[44px] gap-3 border-t border-white/[0.06]">
              <span className={cx('w-12 shrink-0 pt-2 text-right text-cap tabular-nums', h === nowH ? 'font-bold text-signal' : 'text-label3')}>{label}</span>
              <div className="flex-1 space-y-1 py-1">
                {at.map((t) => (
                  <div key={t.id} className={cx('flex items-center rounded-xl pr-2', t.priority ? 'bg-ember/15' : 'bg-signal/15')}>
                    <CheckCircle done={t.done} onClick={() => onToggle(t.id)} label={`Mark ${t.title} done`} />
                    <button type="button" className="min-h-[44px] flex-1 text-left text-sub" onClick={() => onPick(t)}>
                      <span className={cx(t.done && 'text-label3 line-through')}>{t.title}</span>
                      <span className="ml-2 text-cap tabular-nums text-label2">{fmtTime(t.time)}</span>
                    </button>
                  </div>
                ))}
                {evs.map((e) => (
                  <div key={e.key} className="flex min-h-[44px] items-center gap-2 rounded-xl border border-signal/25 bg-signal/[0.08] px-3">
                    <CalendarDays size={14} className="shrink-0 text-signal" aria-hidden />
                    <span className="min-w-0 flex-1 truncate text-sub">{e.title}</span>
                    <span className="shrink-0 text-cap tabular-nums text-label2">
                      {fmtTime(e.time)}
                      {e.endTime && !e.endDate ? `–${fmtTime(e.endTime)}` : ''}
                    </span>
                  </div>
                ))}
                {!at.length && !evs.length && (
                  <button type="button" aria-label={`Add task at ${label}`} onClick={() => onAddAt(`${String(h).padStart(2, '0')}:00`)} className="h-9 w-full rounded-xl text-left text-cap text-transparent transition hover:text-label3 focus:text-label3">
                    + Add at {label}
                  </button>
                )}
              </div>
            </li>
          );
        })}
      </ol>
      {unscheduled.length > 0 && (
        <div className="mt-3">
          <p className="mb-1.5 px-1 text-foot font-semibold text-label2">Anytime</p>
          <ul className="space-y-1.5">
            {unscheduled.map((t) => (
              <li key={t.id} className="flex items-center rounded-2xl bg-pill pr-2">
                <CheckCircle done={t.done} onClick={() => onToggle(t.id)} label={`Mark ${t.title} done`} />
                <button type="button" className={cx('min-h-[48px] flex-1 text-left text-body', t.done && 'text-label3 line-through')} onClick={() => onPick(t)}>
                  {t.title}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export function TaskSheet({ task, onClose }) {
  const { state, updateMasterState } = useStore();
  const m = state.settings.enabledModules;
  const [f, setF] = useState(null);
  const [more, setMore] = useState(false);
  const open = !!task;
  if (open && (!f || f._for !== (task.id || 'new'))) {
    setF({ _for: task.id || 'new', title: task.title || '', time: task.time || '', priority: !!task.priority, goalId: task.goalId || '', milestoneId: task.milestoneId || '', date: task.date === undefined ? todayKey() : task.date, steps: task.steps || [], repeat: task.repeat || null, minutes: task.minutes ?? null, area: task.area || '' });
    setMore(!!(task.repeat || task.goalId || task.area));
  }
  if (!open && f) setF(null);
  if (!open || !f) return <Sheet open={false} onClose={onClose} title="" />;

  const today = todayKey();
  const top3Count = state.tasks.filter((t) => t.date === f.date && t.priority && t.id !== task.id).length;
  const goals = state.goals.filter((g) => !g.archived);
  const goal = goals.find((g) => g.id === f.goalId);

  const save = () => {
    if (!f.title.trim()) return;
    updateMasterState((d) => {
      const data = { title: f.title.trim(), time: f.time || null, priority: f.priority, goalId: f.goalId || null, milestoneId: f.milestoneId || null, date: f.repeat && !f.date ? todayKey() : f.date, steps: f.steps, repeat: f.repeat, minutes: f.minutes || null, area: f.area.trim().replace(/^#/, '') };
      if (task.new) d.tasks.push(makeTask(data));
      else {
        const t = d.tasks.find((x) => x.id === task.id) || {};
        // A new repeat, or a new date you picked, restarts the schedule from there.
        if (t.date !== data.date || JSON.stringify(t.repeat) !== JSON.stringify(data.repeat)) delete t.due;
        if (data.time) delete t.missedTime;
        Object.assign(t, data);
      }
      if (task.fromInbox) d.inbox = d.inbox.filter((x) => x.id !== task.fromInbox);
    });
    onClose();
  };
  const toCalendar = async () => {
    const r = await addToCalendar([{ title: f.title.trim() || 'Task', date: f.date || today, time: f.time || null, minutes: f.minutes, repeat: f.repeat }], f.title);
    if (r !== 'cancelled') toast('Open the file and tap Add. iPhone Calendar will remind you.');
  };
  const del = () => {
    withUndo(updateMasterState, `Deleted “${task.title}”`, (d) => {
      d.tasks = d.tasks.filter((t) => t.id !== task.id);
    });
    onClose();
  };

  return (
    <Sheet
      open
      onClose={onClose}
      title={task.new ? 'New task' : 'Edit task'}
      footer={
        <div className="flex gap-3">
          {!task.new && <IconBtn icon={Trash2} label="Delete task" tone="text-flare" onClick={del} />}
          <Button variant="primary" full onClick={save} disabled={!f.title.trim()}>
            {task.new ? 'Add task' : 'Save'}
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <Field label="Task">
          <TextInput autoFocus value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="What needs doing?" onKeyDown={(e) => e.key === 'Enter' && save()} />
        </Field>
        <div className="no-scrollbar -mx-5 flex gap-1.5 overflow-x-auto px-5">
          {MOVES().map((x) => (
            <Chip key={x.label} active={f.date === x.date} onClick={() => setF({ ...f, date: x.date })} className="shrink-0">
              {x.label}
            </Chip>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Day">
            <DateInput value={f.date} onChange={(v) => setF({ ...f, date: v })} />
          </Field>
          <Field label="Time (optional)">
            <DateInput type="time" value={f.time} onChange={(v) => setF({ ...f, time: v || '' })} />
          </Field>
        </div>
        <Field label="How long will it take? (optional)">
          <NumInput value={f.minutes} onChange={(v) => setF({ ...f, minutes: v ? Math.round(v) : null })} suffix="min" placeholder="15" />
        </Field>
        {m.tickTickTimeline && (
          <div className="flex items-center justify-between rounded-2xl bg-pill pl-4">
            <div>
              <p className="text-body">Top 3 non-negotiable</p>
              {top3Count >= 3 && !f.priority && <p className="text-cap text-ember">You already have 3 for this day</p>}
            </div>
            <Toggle checked={f.priority} onChange={(v) => setF({ ...f, priority: v && (top3Count < 3 || f.priority) })} label="Top 3 non-negotiable" disabled={top3Count >= 3 && !f.priority} />
          </div>
        )}
        <Button full icon={ChevronDown} onClick={() => setMore((x) => !x)} aria-expanded={more}>
          {more ? 'Fewer options' : 'Repeat, goal and more'}
        </Button>
        {more && (
          <>
            <RepeatPicker value={f.repeat} date={f.date} onChange={(repeat) => setF({ ...f, repeat })} />
            <Field label="Label (optional)">
              <TextInput value={f.area} onChange={(e) => setF({ ...f, area: e.target.value })} placeholder="e.g. work, family" />
            </Field>
            <Button full icon={CalendarPlus} onClick={toCalendar}>
              Add an alert in iPhone Calendar
            </Button>
          </>
        )}
        {more && m.horizonGoals && (
          <Field label="Counts toward goal" hint={goals.length ? 'Finishing this task adds progress to the goal automatically.' : 'Create goals in Life › Goals to link tasks to them.'}>
            <Select value={f.goalId} onChange={(v) => setF({ ...f, goalId: v, milestoneId: '' })} options={[{ value: '', label: 'No goal' }, ...goals.map((g) => ({ value: g.id, label: g.title }))]} />
          </Field>
        )}
        {more && goal?.kind === 'milestone' && (
          <Field label="Completes milestone">
            <Select value={f.milestoneId} onChange={(v) => setF({ ...f, milestoneId: v })} options={[{ value: '', label: 'None' }, ...(goal.milestones || []).map((ms) => ({ value: ms.id, label: ms.text }))]} />
          </Field>
        )}
        {f.steps.length > 0 && (
          <div>
            <p className="mb-1.5 text-foot font-medium text-label2">Tiny steps</p>
            <ul className="space-y-1.5">
              {f.steps.map((s, i) => (
                <li key={s.id} className="flex items-center rounded-2xl bg-pill pr-3">
                  <CheckCircle done={s.done} label={`Step ${i + 1}`} color="#BF5AF2" onClick={() => setF({ ...f, steps: f.steps.map((x) => (x.id === s.id ? { ...x, done: !x.done } : x)) })} />
                  <span className="flex-1 text-sub">{s.text}</span>
                  <span className="text-cap tabular-nums text-label3">{s.minutes}m</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </Sheet>
  );
}

// ---------- gentle guide ----------

const QUICK_STEPS = (title) => [
  { text: `Open or gather only what you need for “${title}”`, minutes: 2 },
  { text: 'Do the smallest possible first piece, badly is fine', minutes: 5 },
  { text: 'Write down the very next action, then stop or keep going', minutes: 3 },
];

export function GuideSheet({ task, onClose }) {
  const { state, updateMasterState } = useStore();
  const [text, setText] = useState('');
  const [steps, setSteps] = useState(null);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [taskId, setTaskId] = useState(null);
  const open = !!task;

  React.useEffect(() => {
    if (!open) return;
    setSteps(task.steps?.length ? task.steps : null);
    setText(task.title || '');
    setTaskId(task.id || null);
    setErr('');
    setNote('');
  }, [open, task]);

  const hasKey = !!state.settings.apiKey;
  const run = async (useAI) => {
    const title = text.trim();
    if (!title) return;
    setErr('');
    let result;
    if (useAI) {
      setBusy(true);
      try {
        const r = await breakDownTask({ apiKey: state.settings.apiKey, task: title });
        result = (r.steps || []).slice(0, 3).map((s) => ({ id: uid(), text: s.text, minutes: Math.max(1, Math.round(s.minutes || 5)), done: false }));
        setNote(r.encouragement || '');
      } catch (e) {
        setErr(e.message);
        setBusy(false);
        return;
      }
      setBusy(false);
    } else {
      result = QUICK_STEPS(title).map((s) => ({ id: uid(), ...s, done: false }));
      setNote('Starting is the hard part. Ten minutes, then decide.');
    }
    setSteps(result);
    const id = taskId || uid();
    const createdAt = new Date().toISOString();
    setTaskId(id);
    updateMasterState((d) => {
      let t = d.tasks.find((x) => x.id === id);
      if (!t) {
        t = { id, title, date: todayKey(), done: false, doneAt: null, createdAt, priority: false, time: null, goalId: null };
        d.tasks.push(t);
      }
      t.steps = result;
    });
  };

  const toggleStep = (sid) => {
    const next = steps.map((s) => (s.id === sid ? { ...s, done: !s.done } : s));
    setSteps(next);
    updateMasterState((d) => {
      const t = d.tasks.find((x) => x.id === taskId);
      if (t) t.steps = next;
    });
  };

  const startTimer = () => {
    unlockAudio();
    const minutes = steps.reduce((a, s) => a + (s.done ? 0 : s.minutes), 0) || 10;
    updateMasterState((d) => {
      d.activeFocus = { category: 'deep', minutes, startedAt: Date.now(), pausedAt: null, pausedTotal: 0, label: text.trim().slice(0, 40), taskId };
    });
    toast(`Calm timer started: ${minutes} minutes. One step at a time.`);
    onClose();
  };

  return (
    <Sheet open={open} onClose={onClose} title="Gentle guide">
      <div className="space-y-4">
        <p className="text-sub text-label2">Big tasks feel heavy. Shrink this one into 3 tiny steps and start a calm timer.</p>
        <Field label="What feels heavy?">
          <TextInput value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. Finish the project report" />
        </Field>
        {!steps && (
          <div className="grid gap-2">
            <Button variant="primary" icon={Wand2} full disabled={!text.trim() || busy || !hasKey} onClick={() => run(true)}>
              {busy ? 'Thinking…' : 'Break it down with AI'}
            </Button>
            {!hasKey && <p className="text-center text-cap text-label3">AI needs your API key (gear on Home). The quick version works offline.</p>}
            <Button full disabled={!text.trim()} onClick={() => run(false)}>
              Use the quick 3-step start
            </Button>
          </div>
        )}
        {err && <p className="rounded-2xl bg-flare/10 p-3 text-foot text-flare">{err}</p>}
        {steps && (
          <>
            <ol className="space-y-2">
              {steps.map((s, i) => (
                <li key={s.id} className="flex items-center gap-1 rounded-2xl bg-pill pr-3">
                  <CheckCircle done={s.done} color="#BF5AF2" onClick={() => toggleStep(s.id)} label={`Step ${i + 1} done`} />
                  <span className="flex-1 py-2 text-sub">{s.text}</span>
                  <span className="flex items-center gap-1 text-cap tabular-nums text-label2">
                    <Clock3 size={12} aria-hidden />
                    {s.minutes}m
                  </span>
                </li>
              ))}
            </ol>
            {note && <p className="text-center text-foot text-label2">{note}</p>}
            <div className="grid grid-cols-2 gap-2">
              <Button onClick={() => setSteps(null)}>Try again</Button>
              <Button variant="vital" icon={steps.every((s) => s.done) ? Check : Play} onClick={startTimer} disabled={steps.every((s) => s.done)}>
                {steps.every((s) => s.done) ? 'All done' : 'Start calm timer'}
              </Button>
            </div>
          </>
        )}
      </div>
    </Sheet>
  );
}
