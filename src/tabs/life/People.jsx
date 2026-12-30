import React, { useState } from 'react';
import { Users, Plus, Cake, CalendarHeart, Trash2, CalendarPlus, RotateCw, Phone, CalendarDays } from 'lucide-react';
import { useUI } from '../../state/ui.jsx';
import { useOpenItem } from '../../lib/openItem.js';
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
  useOpenItem('person', (id) => setEdit(state.people.find((x) => x.id === id) || null));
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

// Everyone's birthday, next one first. Birthdays in your Google or iPhone
// calendar are added here on their own (lib/birthdays.js).
export function BirthdaysCard() {
  const { state } = useStore();
  const { go } = useUI();
  const [edit, setEdit] = useState(null);
  const list = upcomingDates(state, 366).filter((x) => x.kind === 'birthday');
  const cal = state.calendar || {};
  const connected = !!(cal.googleUrl || cal.apple || (cal.events || []).some((e) => e.source === 'demo'));
  const fromCal = state.people.filter((p) => p.birthday && p.birthdayFrom).length;
  const last = cal.bdayLast;
  const fresh = last && Date.now() - new Date(last.at).getTime() < 3 * 864e5;
  return (
    <Card>
      <CardHeader icon={Cake} tone="text-flare" title="Birthdays" sub={list.length ? `${list.length} ${list.length === 1 ? 'birthday' : 'birthdays'}${fromCal ? `, ${fromCal} from your calendar` : ''}` : 'Never miss one'} action={<IconBtn icon={Plus} label="Add a birthday" onClick={() => setEdit({ new: true })} />} />
      {state.settings.enabledModules.calendarSync && cal.birthdays !== false && (
        connected ? (
          <p className="mb-3 flex items-center gap-2 rounded-2xl bg-pill px-3 py-2 text-cap text-label2">
            <CalendarDays size={15} className="shrink-0 text-signal" aria-hidden />
            {fresh ? `Just added from your calendar: ${last.names.slice(0, 3).join(', ')}${last.count > 3 ? ` and ${last.count - 3} more` : ''}.` : 'Birthdays in your calendars are added here on their own, without doubles.'}
          </p>
        ) : (
          <button type="button" onClick={() => go('more', 'calendar')} className="mb-3 flex min-h-[44px] w-full items-center gap-2 rounded-2xl bg-signal/10 px-3 text-left text-foot text-signal active:scale-[0.98]">
            <CalendarDays size={16} aria-hidden /> Connect your calendar to bring birthdays in
          </button>
        )
      )}
      {list.length ? (
        <ul className="space-y-1.5">
          {list.map((x) => (
            <li key={x.id}>
              <button type="button" onClick={() => setEdit(x.person)} className="flex min-h-[56px] w-full items-center gap-3 rounded-2xl bg-pill px-3.5 text-left">
                <Cake size={18} className={cx('shrink-0', x.days <= 7 ? 'text-flare' : 'text-label2')} aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-1.5 text-body">
                    <span className="truncate">{x.person.name}</span>
                    {x.person.birthdayFrom && <CalendarDays size={13} className="shrink-0 text-signal" aria-label="From your calendar" />}
                  </span>
                  <span className="block truncate text-cap text-label2">{[fmtDay(x.date), x.sub].filter(Boolean).join('. ')}</span>
                </span>
                <span className={cx('shrink-0 font-round text-sub font-bold tabular-nums', x.days <= 7 ? 'text-ember' : 'text-white')}>{daysText(x.days)}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <Empty icon={Cake} title="No birthdays yet" text="Add one with +, or connect your calendar and they come in on their own." />
      )}
      <PersonSheet person={edit} onClose={() => setEdit(null)} />
    </Card>
  );
}

// Countdowns, anniversaries and renewals. Birthdays have their own list.
export function DatesCard() {
  const { state, updateMasterState } = useStore();
  const [edit, setEdit] = useState(null);
  useOpenItem('date', (id) => setEdit(state.dates.find((x) => x.id === id) || null));
  const list = upcomingDates(state, 3650).filter((x) => x.kind !== 'birthday');
  return (
    <Card>
      <CardHeader icon={CalendarHeart} tone="text-flare" title="Dates" sub="Countdowns, anniversaries and renewals" action={<IconBtn icon={Plus} label="Add a date" onClick={() => setEdit({ new: true })} />} />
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
          {person.birthdayFrom && <p className="mt-1 px-1 text-cap text-label3">Birthday added from your {person.birthdayFrom === 'apple' ? 'iPhone' : person.birthdayFrom === 'demo' ? 'sample' : 'Google'} calendar.</p>}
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
