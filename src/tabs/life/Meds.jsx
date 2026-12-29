import React, { useState } from 'react';
import { Pill, Plus, Trash2, CalendarPlus, Clock3, PackageCheck } from 'lucide-react';
import { useOpenItem } from '../../lib/openItem.js';
import { useStore, ensureDay } from '../../state/store.jsx';
import { Card, CardHeader, Button, IconBtn, Chip, CheckCircle, Sheet, Field, TextInput, NumInput, Toggle, Empty, confirmAsk, toast, cx } from '../../components/ui.jsx';
import { SwipeRow, withUndo } from '../../components/gestures.jsx';
import { DayDots } from '../../components/RepeatPicker.jsx';
import { SLOTS, adherence, dosesOn, refill, toggleDose } from '../../lib/life.js';
import { addToCalendar } from '../../lib/ics.js';
import { fmtTime, todayKey, uid } from '../../lib/util.js';

const agoText = (iso) => {
  const m = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  return m < 60 ? `${m} min ago` : m < 2880 ? `${Math.floor(m / 60)}h ${m % 60}m ago` : `${Math.floor(m / 1440)} days ago`;
};

export function MedsCard() {
  const { state, updateMasterState } = useStore();
  const [edit, setEdit] = useState(null);
  useOpenItem('med', (id) => setEdit(state.meds.find((x) => x.id === id) || null));
  const today = todayKey();
  const doses = dosesOn(state, today);
  const meds = state.meds.filter((m) => !m.archived);
  const prn = meds.filter((m) => m.asNeeded);
  const taken = doses.filter((d) => d.at).length;
  const toggle = (x) =>
    updateMasterState((d) => {
      const m = d.meds.find((y) => y.id === x.m.id);
      if (m) toggleDose(ensureDay(d, today), m, x.id);
    });
  const takeNow = (m) => {
    updateMasterState((d) => {
      d.medLog = [{ id: uid(), medId: m.id, at: new Date().toISOString() }, ...d.medLog].slice(0, 500);
      const x = d.meds.find((y) => y.id === m.id);
      if (x.left != null) x.left = Math.max(0, x.left - (x.pillsPerDose || 1));
    });
    toast(`Logged ${m.name}`);
  };
  return (
    <Card>
      <CardHeader icon={Pill} tone="text-[#64D2FF]" title="Meds and supplements" sub={doses.length ? `${taken} of ${doses.length} taken today` : 'Check off each dose'} action={<IconBtn icon={Plus} label="Add a medicine" onClick={() => setEdit({ new: true })} />} />
      {SLOTS.map((s) => {
        const list = doses.filter((d) => d.slot === s.value);
        if (!list.length) return null;
        return (
          <section key={s.value} className="mb-3">
            <h4 className="mb-1.5 px-1 text-foot font-semibold text-label2">{s.label}</h4>
            <ul className="space-y-1.5">
              {list.map((dm) => (
                <SwipeRow key={dm.id} title={dm.m.name} innerClassName="flex items-center rounded-2xl bg-pill pr-3" onDelete={() => withUndo(updateMasterState, `Stopped tracking ${dm.m.name}`, (d) => { const x = d.meds.find((y) => y.id === dm.m.id); if (x) x.archived = true; })} onEdit={() => setEdit(dm.m)}>
                  <CheckCircle done={!!dm.at} label={`${dm.m.name}, ${s.label}`} color="#64D2FF" onClick={() => toggle(dm)} />
                  <button type="button" onClick={() => setEdit(dm.m)} className="min-h-[52px] min-w-0 flex-1 text-left">
                    <span className="block truncate text-body">{dm.m.name}</span>
                    <span className="block text-cap text-label2">{[dm.m.dose, dm.m.note].filter(Boolean).join(', ') || 'Tap to edit'}</span>
                  </button>
                  {dm.at && <span className="font-round text-cap tabular-nums text-label2">{fmtTime(dm.at)}</span>}
                </SwipeRow>
              ))}
            </ul>
          </section>
        );
      })}
      {prn.length > 0 && (
        <section className="mb-3">
          <h4 className="mb-1.5 px-1 text-foot font-semibold text-label2">As needed</h4>
          <ul className="space-y-1.5">
            {prn.map((m) => {
              const log = state.medLog.filter((x) => x.medId === m.id);
              const in24 = log.filter((x) => Date.now() - new Date(x.at).getTime() < 864e5).length;
              return (
                <SwipeRow key={m.id} title={m.name} innerClassName="flex items-center gap-2 rounded-2xl bg-pill py-1 pl-3.5 pr-1.5" onDelete={() => withUndo(updateMasterState, `Stopped tracking ${m.name}`, (d) => { const x = d.meds.find((y) => y.id === m.id); if (x) x.archived = true; })} onEdit={() => setEdit(m)}>
                  <button type="button" onClick={() => setEdit(m)} className="min-h-[52px] min-w-0 flex-1 text-left">
                    <span className="block truncate text-body">{m.name}</span>
                    <span className="flex items-center gap-1 text-cap tabular-nums text-label2">
                      <Clock3 size={12} aria-hidden />
                      {log[0] ? `${agoText(log[0].at)}, ${in24} in 24h` : 'Not taken yet'}
                    </span>
                  </button>
                  <Button size="sm" onClick={() => takeNow(m)}>
                    Took it
                  </Button>
                </SwipeRow>
              );
            })}
          </ul>
        </section>
      )}
      {!meds.length && <Empty icon={Pill} title="No medicines yet" text="Add a vitamin, supplement or prescription and when you take it." />}
      {meds.some((m) => refill(m)) && (
        <section>
          <h4 className="mb-1.5 px-1 text-foot font-semibold text-label2">Supply</h4>
          <ul className="space-y-1.5">
            {meds.filter((m) => refill(m)).map((m) => {
              const r = refill(m);
              return (
                <li key={m.id} className={cx('flex min-h-[48px] items-center justify-between gap-3 rounded-2xl px-3.5 text-foot', r.low ? 'bg-ember/10 text-ember' : 'bg-pill text-label2')}>
                  <span className="truncate">{m.name}</span>
                  <span className="shrink-0 font-round tabular-nums">
                    {r.left} left{r.days != null ? `, about ${r.days} days` : ''}
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}
      <p className="mt-3 px-1 text-cap text-label3">APEX OS doesn&rsquo;t check drug interactions or give dosing advice. Follow your label, doctor or pharmacist.</p>
      <MedSheet med={edit} onClose={() => setEdit(null)} />
    </Card>
  );
}

function MedSheet({ med, onClose }) {
  const { state, updateMasterState } = useStore();
  const [f, setF] = useState(null);
  React.useEffect(() => {
    setF(med ? { name: med.name || '', dose: med.dose || '', note: med.note || '', asNeeded: !!med.asNeeded, slots: med.slots || ['morning'], days: med.days || [], pillsPerDose: med.pillsPerDose || 1, left: med.left ?? null } : null);
  }, [med]);
  if (!med || !f) return <Sheet open={false} onClose={onClose} title="" />;
  const valid = f.name.trim() && (f.asNeeded || f.slots.length);
  const save = () => {
    updateMasterState((d) => {
      const data = { ...f, name: f.name.trim(), pillsPerDose: f.pillsPerDose || 1 };
      if (med.new) d.meds.push({ id: uid(), start: todayKey(), archived: false, ...data });
      else Object.assign(d.meds.find((x) => x.id === med.id) || {}, data);
    });
    onClose();
  };
  const remove = async () => {
    if (!(await confirmAsk({ title: `Stop tracking ${med.name}?`, message: 'It leaves your list. Past doses stay in your data.', confirm: 'Remove', danger: true }))) return;
    updateMasterState((d) => {
      const x = d.meds.find((y) => y.id === med.id);
      if (x) x.archived = true;
    });
    onClose();
  };
  const alerts = async () => {
    const repeat = f.days.length ? { unit: 'week', every: 1, days: f.days } : { unit: 'day', every: 1 };
    const r = await addToCalendar(f.slots.map((s) => ({ title: `Take ${f.name.trim()}`, date: todayKey(), time: SLOTS.find((x) => x.value === s).time, repeat, notes: f.dose })), f.name);
    if (r !== 'cancelled') toast('Open the file and tap Add. iPhone Calendar will remind you.');
  };
  const ad = !med.new && !f.asNeeded ? adherence(state, med) : null;
  return (
    <Sheet
      open
      onClose={onClose}
      title={med.new ? 'Add a medicine' : med.name}
      footer={
        <div className="flex gap-3">
          {!med.new && <IconBtn icon={Trash2} label="Remove medicine" tone="text-flare" onClick={remove} />}
          <Button variant="primary" full disabled={!valid} onClick={save}>
            Save
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        {ad && (
          <p className="rounded-2xl bg-pill p-3 text-foot text-label2">
            Taken {ad.took} of {ad.due} doses in the last 2 weeks. {ad.due - ad.took} missed or not checked off.
          </p>
        )}
        <Field label="Name">
          <TextInput value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="e.g. Vitamin D" />
        </Field>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Dose (optional)">
            <TextInput value={f.dose} onChange={(e) => setF({ ...f, dose: e.target.value })} placeholder="e.g. 1 tablet" />
          </Field>
          <Field label="Note (optional)">
            <TextInput value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} placeholder="e.g. with food" />
          </Field>
        </div>
        <div className="flex items-center justify-between rounded-2xl bg-pill pl-4">
          <span className="text-body">Only when needed</span>
          <Toggle checked={f.asNeeded} onChange={(v) => setF({ ...f, asNeeded: v })} label="Only when needed" />
        </div>
        {!f.asNeeded && (
          <>
            <div className="grid grid-cols-2 gap-1.5">
              {SLOTS.map((s) => (
                <Chip key={s.value} active={f.slots.includes(s.value)} onClick={() => setF({ ...f, slots: f.slots.includes(s.value) ? f.slots.filter((x) => x !== s.value) : [...f.slots, s.value] })}>
                  {s.label}, {fmtTime(s.time)}
                </Chip>
              ))}
            </div>
            <div>
              <p className="mb-1.5 text-foot font-medium text-label2">Days (none picked means every day)</p>
              <DayDots value={f.days} onChange={(days) => setF({ ...f, days })} />
            </div>
          </>
        )}
        <div className="grid grid-cols-2 gap-2">
          <Field label="How many are left?" hint="Leave empty to skip refills">
            <NumInput value={f.left} onChange={(v) => setF({ ...f, left: v })} placeholder="e.g. 30" />
          </Field>
          <Field label="Pills per dose">
            <NumInput value={f.pillsPerDose} onChange={(v) => setF({ ...f, pillsPerDose: v })} />
          </Field>
        </div>
        {!med.new && f.left != null && (
          <Button full icon={PackageCheck} onClick={() => setF({ ...f, left: (f.left || 0) + 30 })}>
            Picked up 30 more
          </Button>
        )}
        {!f.asNeeded && valid && (
          <Button full icon={CalendarPlus} onClick={alerts}>
            Add alerts in iPhone Calendar
          </Button>
        )}
      </div>
    </Sheet>
  );
}
