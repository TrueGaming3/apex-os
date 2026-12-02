import React, { useState } from 'react';
import { Users, Plus, Cake, CalendarHeart, Trash2, CalendarPlus, RotateCw, Phone } from 'lucide-react';
import { useStore } from '../../state/store.jsx';
import { Card, CardHeader, Button, IconBtn, Sheet, Field, TextInput, TextArea, Select, DateInput, Toggle, Segmented, Empty, confirmAsk, toast, cx } from '../../components/ui.jsx';
import { SwipeRow, withUndo } from '../../components/gestures.jsx';
import { daysText, nextYearly, reachOut, upcomingDates } from '../../lib/life.js';
import { addToCalendar } from '../../lib/ics.js';
import { fmtDay, relDay, todayKey, uid } from '../../lib/util.js';

const RHYTHM = [['', 'No reminder'], ['7', 'Every week'], ['14', 'Every 2 weeks'], ['30', 'Every month'], ['90', 'Every 3 months'], ['180', 'Twice a year'], ['365', 'Once a year']].map(([value, label]) => ({ value, label }));

export const talkedTo = (draft, id) => {
  const p = draft.people.find((x) => x.id === id);
  if (p) p.lastContact = todayKey();
};

export function PeopleCard() {
  const { state, updateMasterState } = useStore();
  const [edit, setEdit] = useState(null);
  const rows = state.people.map((p) => ({ p, r: reachOut(p) })).sort((a, b) => (a.r?.days ?? 9999) - (b.r?.days ?? 9999) || a.p.name.localeCompare(b.p.name));
  return (
    <Card>
      <CardHeader icon={Users} tone="text-[#BF5AF2]" title="People" sub="Who to reach out to next" action={<IconBtn icon={Plus} label="Add a person" onClick={() => setEdit({ new: true })} />} />
      {rows.length ? (
        <ul className="space-y-1.5">
          {rows.map(({ p, r }) => (
            <SwipeRow key={p.id} title={p.name} innerClassName="flex items-center gap-2 rounded-2xl bg-pill py-1 pl-3.5 pr-1.5" onDelete={() => withUndo(updateMasterState, `Removed ${p.name}`, (d) => { d.people = d.people.filter((x) => x.id !== p.id); })} onEdit={() => setEdit(p)}>
              <button type="button" onClick={() => setEdit(p)} className="min-h-[52px] min-w-0 flex-1 text-left">
                <span className="block truncate text-body">{p.name}</span>
                <span className={cx('block truncate text-cap', r && r.days <= 0 ? 'text-ember' : 'text-label2')}>
                  {r ? (r.days < 0 ? `${-r.days} days past your plan` : r.days === 0 ? 'Reach out today' : `Reach out in ${r.days} days`) : 'No reminder set'}
                  {p.lastContact ? `. Last: ${relDay(p.lastContact).toLowerCase()}` : ''}
                </span>
              </button>
              <Button
                size="sm"
                icon={Phone}
                onClick={() => {
                  updateMasterState((d) => talkedTo(d, p.id));
                  toast(`Noted. You talked to ${p.name} today.`);
                }}
              >
                Talked
              </Button>
            </SwipeRow>
          ))}
        </ul>
      ) : (
        <Empty icon={Users} title="No one added yet" text="Add the people you don’t want to lose touch with, their birthdays and gift ideas." />
      )}
      <PersonSheet person={edit} onClose={() => setEdit(null)} />
    </Card>
  );
}

export function DatesCard() {
  const { state, updateMasterState } = useStore();
  const [edit, setEdit] = useState(null);
  const list = upcomingDates(state, 3650);
  return (
    <Card>
      <CardHeader icon={CalendarHeart} tone="text-flare" title="Dates" sub="Birthdays, countdowns and renewals" action={<IconBtn icon={Plus} label="Add a date" onClick={() => setEdit({ new: true })} />} />
      {list.length ? (
        <ul className="space-y-1.5">
          {list.map((x) => {
            const I = x.kind === 'birthday' ? Cake : x.kind === 'renewal' ? RotateCw : CalendarHeart;
            const Tag = x.item ? 'button' : 'div';
            return (
              <SwipeRow key={x.id} title={x.title} onDelete={x.item && (() => withUndo(updateMasterState, `Deleted “${x.title}”`, (d) => { d.dates = d.dates.filter((y) => y.id !== x.item.id); }))} disabled={!x.item} onEdit={x.item ? () => setEdit(x.item) : undefined}>
                <Tag type={x.item ? 'button' : undefined} onClick={x.item ? () => setEdit(x.item) : undefined} className="flex min-h-[56px] w-full items-center gap-3 rounded-2xl bg-pill px-3.5 text-left">
                  <I size={18} className="shrink-0 text-label2" aria-hidden />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-body">{x.title}</span>
                    <span className="block text-cap text-label2">{[fmtDay(x.date), x.sub].filter(Boolean).join('. ')}</span>
                  </span>
                  <span className={cx('shrink-0 font-round text-sub font-bold tabular-nums', x.days <= 7 ? 'text-ember' : 'text-white')}>{daysText(x.days)}</span>
                </Tag>
              </SwipeRow>
            );
          })}
        </ul>
      ) : (
        <Empty icon={CalendarHeart} title="No dates yet" text="Add a trip, an anniversary, or when your passport or a subscription renews." />
      )}
      <DateSheet item={edit} onClose={() => setEdit(null)} />
    </Card>
  );
}

function PersonSheet({ person, onClose }) {
  const { updateMasterState } = useStore();
  const [f, setF] = useState(null);
  React.useEffect(() => {
    setF(person ? { name: person.name || '', everyDays: String(person.everyDays || ''), birthday: person.birthday || null, birthYearKnown: !!person.birthYearKnown, notes: person.notes || '', gifts: person.gifts || '', lastContact: person.lastContact || null } : null);
  }, [person]);
  if (!person || !f) return <Sheet open={false} onClose={onClose} title="" />;
  const save = () => {
    updateMasterState((d) => {
      const data = { ...f, name: f.name.trim(), everyDays: Number(f.everyDays) || null };
      if (person.new) d.people.push({ id: uid(), createdAt: new Date().toISOString(), ...data });
      else Object.assign(d.people.find((x) => x.id === person.id) || {}, data);
    });
    onClose();
  };
  const remove = async () => {
    if (!(await confirmAsk({ title: `Remove ${person.name}?`, message: 'Their notes and gift ideas are deleted too.', confirm: 'Remove', danger: true }))) return;
    updateMasterState((d) => {
      d.people = d.people.filter((x) => x.id !== person.id);
    });
    onClose();
  };
  return (
    <Sheet
      open
      onClose={onClose}
      title={person.new ? 'Add a person' : person.name}
      footer={
        <div className="flex gap-3">
          {!person.new && <IconBtn icon={Trash2} label="Remove person" tone="text-flare" onClick={remove} />}
          <Button variant="primary" full disabled={!f.name.trim()} onClick={save}>
            Save
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <Field label="Name">
          <TextInput value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        </Field>
        <Field label="Keep in touch">
          <Select value={f.everyDays} onChange={(v) => setF({ ...f, everyDays: v })} options={RHYTHM} />
        </Field>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Last talked">
            <DateInput value={f.lastContact} max={todayKey()} onChange={(v) => setF({ ...f, lastContact: v })} />
          </Field>
          <Field label="Birthday">
            <DateInput value={f.birthday} onChange={(v) => setF({ ...f, birthday: v })} />
          </Field>
        </div>
        {f.birthday && (
          <div className="flex items-center justify-between rounded-2xl bg-pill pl-4">
            <span className="text-body">Birth year is right</span>
            <Toggle checked={f.birthYearKnown} onChange={(v) => setF({ ...f, birthYearKnown: v })} label="Birth year is right" />
          </div>
        )}
        <Field label="Gift ideas">
          <TextArea value={f.gifts} onChange={(e) => setF({ ...f, gifts: e.target.value })} rows={2} className="!min-h-[64px]" />
        </Field>
        <Field label="Notes to remember">
          <TextArea value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} rows={3} placeholder="Kids’ names, new job, favorite food" />
        </Field>
        {f.birthday && f.name.trim() && (
          <Button full icon={CalendarPlus} onClick={() => addToCalendar([{ title: `${f.name.trim()}’s birthday`, date: nextYearly(f.birthday).date, repeat: { unit: 'year', every: 1 }, notes: f.gifts }], f.name)}>
            Birthday alert in iPhone Calendar
          </Button>
        )}
      </div>
    </Sheet>
  );
}

function DateSheet({ item, onClose }) {
  const { updateMasterState } = useStore();
  const [f, setF] = useState(null);
  React.useEffect(() => {
    setF(item ? { title: item.title || '', date: item.date || todayKey(), kind: item.kind || 'countdown', yearly: !!item.yearly, notes: item.notes || '' } : null);
  }, [item]);
  if (!item || !f) return <Sheet open={false} onClose={onClose} title="" />;
  const valid = f.title.trim() && f.date;
  const save = () => {
    updateMasterState((d) => {
      const data = { ...f, title: f.title.trim() };
      if (item.new) d.dates.push({ id: uid(), ...data });
      else Object.assign(d.dates.find((x) => x.id === item.id) || {}, data);
    });
    onClose();
  };
  const remove = async () => {
    if (!(await confirmAsk({ title: `Delete “${item.title}”?`, confirm: 'Delete', danger: true }))) return;
    updateMasterState((d) => {
      d.dates = d.dates.filter((x) => x.id !== item.id);
    });
    onClose();
  };
  return (
    <Sheet
      open
      onClose={onClose}
      title={item.new ? 'New date' : 'Edit date'}
      footer={
        <div className="flex gap-3">
          {!item.new && <IconBtn icon={Trash2} label="Delete date" tone="text-flare" onClick={remove} />}
          <Button variant="primary" full disabled={!valid} onClick={save}>
            Save
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <Segmented
          label="Kind"
          value={f.kind}
          onChange={(kind) => setF({ ...f, kind, yearly: kind === 'renewal' ? true : f.yearly })}
          options={[
            { value: 'countdown', label: 'Event' },
            { value: 'renewal', label: 'Renewal' },
          ]}
        />
        <Field label="What is it?">
          <TextInput value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder={f.kind === 'renewal' ? 'e.g. Car registration' : 'e.g. Trip to Denver'} />
        </Field>
        <Field label="Date">
          <DateInput value={f.date} onChange={(v) => setF({ ...f, date: v })} />
        </Field>
        <div className="flex items-center justify-between rounded-2xl bg-pill pl-4">
          <span className="text-body">Comes back every year</span>
          <Toggle checked={f.yearly} onChange={(v) => setF({ ...f, yearly: v })} label="Comes back every year" />
        </div>
        <Field label="Notes (optional)">
          <TextInput value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} />
        </Field>
        <Button full icon={CalendarPlus} disabled={!valid} onClick={() => addToCalendar([{ title: f.title.trim(), date: f.yearly ? nextYearly(f.date).date : f.date, repeat: f.yearly ? { unit: 'year', every: 1 } : null, notes: f.notes }], f.title)}>
          Alert in iPhone Calendar
        </Button>
      </div>
    </Sheet>
  );
}
