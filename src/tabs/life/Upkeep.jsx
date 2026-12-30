import React, { useState } from 'react';
import { House, Car, Sprout, PawPrint, User, Plus, Wrench, Check, Trash2, Sparkles, CalendarPlus } from 'lucide-react';
import { useOpenItem } from '../../lib/openItem.js';
import { useStore } from '../../state/store.jsx';
import { Card, CardHeader, Button, IconBtn, Chip, Sheet, Field, TextInput, NumInput, Select, DateInput, Empty, confirmAsk, toast, cx } from '../../components/ui.jsx';
import { SwipeRow, withUndo } from '../../components/gestures.jsx';
import { UPKEEP_AREAS, UPKEEP_TEMPLATES, upkeepStatus } from '../../lib/life.js';
import { addToCalendar } from '../../lib/ics.js';
import { addDays, fmtDay, todayKey, uid } from '../../lib/util.js';

const ICON = { home: House, car: Car, plant: Sprout, pet: PawPrint, self: User };
const barColor = (p) => (p >= 1 ? '#FF453A' : p >= 0.75 ? '#FF9F0A' : '#30D158');

export function markUpkeep(draft, id) {
  const u = draft.upkeep.find((x) => x.id === id);
  if (!u) return;
  u.history = [todayKey(), ...(u.history || []).filter((k) => k !== todayKey())].slice(0, 40);
  u.snooze = null;
}

export function UpkeepCard() {
  const { state, updateMasterState } = useStore();
  const [area, setArea] = useState('all');
  const [edit, setEdit] = useState(null);
  useOpenItem('upkeep', (id) => setEdit(state.upkeep.find((x) => x.id === id) || null));
  const [pick, setPick] = useState(false);
  const rows = state.upkeep.map((u) => ({ u, s: upkeepStatus(u) })).sort((a, b) => a.s.left - b.s.left);
  const areas = UPKEEP_AREAS.filter((a) => rows.some((r) => r.u.area === a.value));
  const shown = rows.filter((r) => area === 'all' || r.u.area === area || !areas.some((a) => a.value === area));
  const due = rows.filter((r) => r.s.left <= 0).length;
  const done = (u) => {
    const before = structuredClone(u);
    updateMasterState((d) => markUpkeep(d, u.id));
    toast(`${u.title} done`, {
      action: {
        label: 'Undo',
        onClick: () =>
          updateMasterState((d) => {
            const i = d.upkeep.findIndex((x) => x.id === u.id);
            if (i >= 0) d.upkeep[i] = before;
          }),
      },
    });
  };
  return (
    <Card>
      <CardHeader icon={Wrench} tone="text-ember" title="Upkeep" sub={rows.length ? (due ? `${due} due now` : 'All caught up') : 'Things that come around again'} action={<IconBtn icon={Plus} label="Add upkeep" onClick={() => setEdit({ new: true, area: area === 'all' ? 'home' : area })} />} />
      {areas.length > 1 && (
        <div className="no-scrollbar -mx-4 mb-3 flex gap-1.5 overflow-x-auto px-4">
          {[{ value: 'all', label: 'All' }, ...areas].map((a) => (
            <Chip key={a.value} active={area === a.value} onClick={() => setArea(a.value)} className="shrink-0">
              {a.label}
            </Chip>
          ))}
        </div>
      )}
      {shown.length ? (
        <ul className="space-y-1.5">
          {shown.map(({ u, s }) => {
            const I = ICON[u.area] || House;
            return (
              <SwipeRow key={u.id} title={u.title} innerClassName="flex items-center gap-1 rounded-2xl bg-pill pr-1" onDelete={() => withUndo(updateMasterState, `Deleted “${u.title}”`, (d) => { d.upkeep = d.upkeep.filter((x) => x.id !== u.id); })} onEdit={() => setEdit(u)} actions={[{ label: 'Done', icon: Check, color: '#30D158', onClick: () => done(u) }]}>
                <button type="button" onClick={() => setEdit(u)} className="flex min-h-[60px] min-w-0 flex-1 items-center gap-3 py-2 pl-3.5 text-left">
                  <I size={18} className="shrink-0 text-label2" aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-body">{u.title}</span>
                    <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-white/10" role="img" aria-label={`${Math.round(s.pct * 100)}% of the way to due`}>
                      <span className="block h-full rounded-full" style={{ width: `${Math.min(100, Math.max(3, s.pct * 100))}%`, background: barColor(s.pct) }} />
                    </span>
                    <span className={cx('mt-1 block text-cap tabular-nums', s.left < 0 ? 'text-[#FF7A70]' : 'text-label2')}>{s.text}</span>
                  </span>
                </button>
                <IconBtn icon={Check} label={`Did it: ${u.title}`} tone="text-vital" onClick={() => done(u)} />
              </SwipeRow>
            );
          })}
        </ul>
      ) : (
        <Empty icon={Wrench} title="Nothing to keep up yet" text="Pick from ready-made home, car, plant and pet chores. The bar fills as each one comes due." />
      )}
      <Button full icon={Sparkles} className="mt-3" variant={rows.length ? 'glass' : 'primary'} onClick={() => setPick(true)}>
        Ready-made chores
      </Button>
      <UpkeepSheet item={edit} onClose={() => setEdit(null)} />
      <TemplateSheet open={pick} onClose={() => setPick(false)} />
    </Card>
  );
}

function TemplateSheet({ open, onClose }) {
  const { state, updateMasterState } = useStore();
  const [area, setArea] = useState('home');
  const has = (t) => state.upkeep.some((u) => u.title.toLowerCase() === t.toLowerCase());
  const add = ([title, every, unit]) =>
    updateMasterState((d) => {
      d.upkeep.push({ id: uid(), title, area, every, unit, history: [], start: todayKey(), snooze: null, notes: '' });
    });
  return (
    <Sheet open={open} onClose={onClose} title="Ready-made chores">
      <div className="no-scrollbar -mx-5 mb-3 flex gap-1.5 overflow-x-auto px-5">
        {UPKEEP_AREAS.map((a) => (
          <Chip key={a.value} active={area === a.value} onClick={() => setArea(a.value)} className="shrink-0">
            {a.label}
          </Chip>
        ))}
      </div>
      <ul className="space-y-1.5">
        {UPKEEP_TEMPLATES[area].map((t) => (
          <li key={t[0]} className="flex items-center rounded-2xl bg-pill pl-3.5 pr-1">
            <span className="min-w-0 flex-1 py-2">
              <span className="block text-body">{t[0]}</span>
              <span className="block text-cap text-label2">Every {t[1] === 1 ? t[2] : `${t[1]} ${t[2]}s`}</span>
            </span>
            {has(t[0]) ? (
              <span className="grid h-11 w-11 place-items-center text-vital">
                <Check size={18} aria-label="Added" />
              </span>
            ) : (
              <IconBtn icon={Plus} label={`Add ${t[0]}`} tone="text-signal" filled={false} onClick={() => add(t)} />
            )}
          </li>
        ))}
      </ul>
      <p className="mt-3 px-1 text-cap text-label3">These are common starting points. Your car or plant may need something different, so change how often as you like.</p>
    </Sheet>
  );
}

function UpkeepSheet({ item, onClose }) {
  const { updateMasterState } = useStore();
  const [f, setF] = useState(null);
  React.useEffect(() => {
    setF(item ? { title: item.title || '', area: item.area || 'home', every: item.every || 1, unit: item.unit || 'week', last: item.history?.[0] || null, notes: item.notes || '' } : null);
  }, [item]);
  if (!item || !f) return <Sheet open={false} onClose={onClose} title="" />;
  const save = () => {
    updateMasterState((d) => {
      const data = { title: f.title.trim(), area: f.area, every: Math.max(1, Math.round(f.every || 1)), unit: f.unit, notes: f.notes };
      if (item.new) d.upkeep.push({ id: uid(), start: todayKey(), snooze: null, history: f.last ? [f.last] : [], ...data });
      else {
        const u = d.upkeep.find((x) => x.id === item.id);
        if (!u) return;
        Object.assign(u, data);
        u.history = f.last ? [f.last, ...(u.history || []).slice(1).filter((k) => k < f.last)] : [];
      }
    });
    onClose();
  };
  const remove = async () => {
    if (!(await confirmAsk({ title: `Delete “${item.title}”?`, message: 'Its history goes with it.', confirm: 'Delete', danger: true }))) return;
    updateMasterState((d) => {
      d.upkeep = d.upkeep.filter((x) => x.id !== item.id);
    });
    onClose();
  };
  const snooze = () => {
    updateMasterState((d) => {
      const u = d.upkeep.find((x) => x.id === item.id);
      if (u) u.snooze = addDays(todayKey(), 3);
    });
    toast('Pushed back 3 days');
    onClose();
  };
  const alertDate = () => {
    const n = upkeepStatus(item).next;
    return n < todayKey() ? todayKey() : n;
  };
  return (
    <Sheet
      open
      onClose={onClose}
      title={item.new ? 'New upkeep' : 'Edit upkeep'}
      footer={
        <div className="flex gap-3">
          {!item.new && <IconBtn icon={Trash2} label="Delete upkeep" tone="text-flare" onClick={remove} />}
          <Button variant="primary" full disabled={!f.title.trim()} onClick={save}>
            Save
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <Field label="What needs doing?">
          <TextInput value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="e.g. Change the AC filter" />
        </Field>
        <div className="grid grid-cols-3 gap-2">
          <Field label="Every">
            <NumInput value={f.every} onChange={(v) => setF({ ...f, every: v })} />
          </Field>
          <Field label="Unit" className="col-span-2">
            <Select value={f.unit} onChange={(v) => setF({ ...f, unit: v })} options={[['day', 'Days'], ['week', 'Weeks'], ['month', 'Months'], ['year', 'Years']].map(([value, label]) => ({ value, label }))} />
          </Field>
        </div>
        <Field label="Area">
          <Select value={f.area} onChange={(v) => setF({ ...f, area: v })} options={UPKEEP_AREAS} />
        </Field>
        <Field label="Last done (leave empty if never)">
          <DateInput value={f.last} max={todayKey()} onChange={(v) => setF({ ...f, last: v })} />
        </Field>
        <Field label="Notes (optional)">
          <TextInput value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} placeholder="Filter size, plant spot, part number" />
        </Field>
        {!item.new && (
          <div className="grid grid-cols-2 gap-2">
            <Button onClick={snooze}>Not now, 3 days</Button>
            <Button icon={CalendarPlus} onClick={() => addToCalendar([{ title: f.title, date: alertDate(), repeat: { every: f.every, unit: f.unit } }], f.title)}>
              Alert
            </Button>
          </div>
        )}
        {item.history?.length > 1 && <p className="text-foot text-label2">Done before: {item.history.slice(0, 8).map((k) => fmtDay(k, { short: true })).join(', ')}</p>}
      </div>
    </Sheet>
  );
}
