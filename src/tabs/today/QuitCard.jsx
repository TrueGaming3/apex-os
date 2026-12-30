import React, { useState } from 'react';
import { ShieldCheck, Plus, RotateCcw, Trash2, Sparkles } from 'lucide-react';
import { useOpenItem } from '../../lib/openItem.js';
import { useStore, ensureDay } from '../../state/store.jsx';
import { useNow } from '../../state/ui.jsx';
import { Card, CardHeader, IconBtn, Button, Sheet, Field, TextInput, Empty, confirmAsk, toast, cx } from '../../components/ui.jsx';
import { SwipeRow, withUndo } from '../../components/gestures.jsx';
import { iconFor, QUIT_ICON_CHOICES } from '../../components/icons.js';
import { todayKey, dateKey, uid } from '../../lib/util.js';

function cleanFor(ms) {
  const m = Math.max(0, Math.floor(ms / 60000));
  const d = Math.floor(m / 1440);
  const h = Math.floor((m % 1440) / 60);
  const mm = m % 60;
  if (d) return { big: d, unit: d === 1 ? 'day' : 'days', small: `${h}h ${mm}m` };
  if (h) return { big: h, unit: h === 1 ? 'hour' : 'hours', small: `${mm}m` };
  return { big: mm, unit: 'min', small: '' };
}

export function QuitCard() {
  const { state, updateMasterState } = useStore();
  const now = useNow(state.badHabits.length > 0, 30000);
  const [edit, setEdit] = useState(null);
  useOpenItem('quit', (id) => setEdit(state.badHabits.find((x) => x.id === id) || null));
  const [urge, setUrge] = useState(null);

  const reset = async (b) => {
    const ok = await confirmAsk({ title: `Reset ${b.name}?`, message: 'Your clean streak starts over. Your best streak and history are kept. A reset is information, not failure.', confirm: 'Reset streak', danger: true });
    if (!ok) return;
    updateMasterState((d) => {
      const x = d.badHabits.find((y) => y.id === b.id);
      if (!x) return;
      const ran = Date.now() - new Date(x.startedAt).getTime();
      x.bestMs = Math.max(x.bestMs || 0, ran);
      x.resets = [...(x.resets || []), { at: new Date().toISOString(), lastedMs: ran }];
      x.startedAt = new Date().toISOString();
    });
  };

  return (
    <Card>
      <CardHeader icon={ShieldCheck} tone="text-vital" title="Quit tracker" sub="Clean streaks for habits you are replacing" action={<IconBtn icon={Plus} label="Track a habit to quit" onClick={() => setEdit({ new: true })} />} />
      {state.badHabits.length ? (
        <ul className="space-y-2">
          {state.badHabits.map((b) => {
            const Icon = iconFor(b.icon || 'Ban');
            const ms = now - new Date(b.startedAt).getTime();
            const c = cleanFor(ms);
            const best = cleanFor(Math.max(b.bestMs || 0, ms));
            return (
              <SwipeRow key={b.id} title={b.name} innerClassName="rounded-[20px] bg-pill p-3" onDelete={async () => (await confirmAsk({ title: `Stop tracking ${b.name}?`, message: 'This removes the tracker and its streak history.', confirm: 'Remove', danger: true })) && withUndo(updateMasterState, `Stopped tracking ${b.name}`, (d) => { d.badHabits = d.badHabits.filter((y) => y.id !== b.id); })} onEdit={() => setEdit(b)} menu={[{ label: 'I have an urge', icon: Sparkles, onClick: () => setUrge(b) }, { label: 'Reset streak', icon: RotateCcw, onClick: () => reset(b) }]}>
                <div className="flex items-center gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-vital/15 text-vital">
                    <Icon size={18} aria-hidden />
                  </span>
                  <button type="button" onClick={() => setEdit(b)} className="min-w-0 flex-1 text-left">
                    <p className="truncate text-sub font-semibold">{b.name}</p>
                    <p className="text-cap text-label2">
                      Best: {best.big} {best.unit}
                    </p>
                  </button>
                  <div className="text-right">
                    <p className="font-round text-[28px] font-bold leading-none tabular-nums text-vital">{c.big}</p>
                    <p className="text-cap text-label2">
                      {c.unit} {c.small && <span className="text-label3">{c.small}</span>}
                    </p>
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <Button size="sm" variant="glass" icon={Sparkles} onClick={() => setUrge(b)}>
                    I have an urge
                  </Button>
                  <Button size="sm" variant="danger" icon={RotateCcw} onClick={() => reset(b)}>
                    Reset
                  </Button>
                </div>
              </SwipeRow>
            );
          })}
        </ul>
      ) : (
        <Empty icon={ShieldCheck} title="Nothing to quit yet" text="Add a habit you want to stop and a healthy swap for when the urge hits." action={<Button variant="primary" icon={Plus} onClick={() => setEdit({ new: true })}>Add one</Button>} />
      )}
      <QuitEditor item={edit} onClose={() => setEdit(null)} />
      <UrgeSheet item={urge} onClose={() => setUrge(null)} />
    </Card>
  );
}

function UrgeSheet({ item, onClose }) {
  const { updateMasterState } = useStore();
  if (!item) return <Sheet open={false} onClose={onClose} title="" />;
  return (
    <Sheet open onClose={onClose} title="Ride the urge">
      <div className="space-y-4 text-center">
        <p className="text-sub text-label2">Urges peak and pass in about 10 minutes. Swap it for:</p>
        <p className="rounded-[20px] bg-vital/10 px-4 py-5 text-title text-vital">{item.replacement || 'A glass of water and a 5-minute walk'}</p>
        <p className="text-foot text-label2">Breathe in for 4, hold for 4, out for 6. Three times.</p>
        <Button
          variant="vital"
          full
          size="lg"
          onClick={() => {
            updateMasterState((d) => {
              const day = ensureDay(d, todayKey());
              day.urges = (day.urges || 0) + 1;
            });
            toast('Urge resisted. +10 XP');
            onClose();
          }}
        >
          I rode it out
        </Button>
      </div>
    </Sheet>
  );
}

function QuitEditor({ item, onClose }) {
  const { updateMasterState } = useStore();
  const [f, setF] = useState(null);
  React.useEffect(() => {
    if (item) setF({ name: item.name || '', replacement: item.replacement || '', icon: item.icon || 'Ban', since: item.startedAt ? dateKey(new Date(item.startedAt)) : todayKey() });
    else setF(null);
  }, [item]);
  if (!item || !f) return <Sheet open={false} onClose={onClose} title="" />;
  const save = () => {
    if (!f.name.trim()) return;
    updateMasterState((d) => {
      if (item.new) {
        const start = f.since === todayKey() ? new Date().toISOString() : new Date(`${f.since}T00:00:00`).toISOString();
        d.badHabits.push({ id: uid(), name: f.name.trim(), replacement: f.replacement.trim(), icon: f.icon, startedAt: start, bestMs: 0, resets: [] });
      } else {
        const x = d.badHabits.find((y) => y.id === item.id);
        Object.assign(x, { name: f.name.trim(), replacement: f.replacement.trim(), icon: f.icon });
      }
    });
    onClose();
  };
  const remove = async () => {
    const ok = await confirmAsk({ title: `Stop tracking ${item.name}?`, message: 'This removes the tracker and its streak history.', confirm: 'Remove', danger: true });
    if (!ok) return;
    updateMasterState((d) => {
      d.badHabits = d.badHabits.filter((y) => y.id !== item.id);
    });
    onClose();
  };
  return (
    <Sheet
      open
      onClose={onClose}
      title={item.new ? 'Quit something' : 'Edit tracker'}
      footer={
        <div className="flex gap-3">
          {!item.new && <IconBtn icon={Trash2} label="Remove tracker" tone="text-flare" onClick={remove} />}
          <Button variant="primary" full onClick={save} disabled={!f.name.trim()}>
            Save
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <Field label="Habit to quit">
          <TextInput value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="e.g. Late-night scrolling" />
        </Field>
        <Field label="Healthy swap" hint="Shown whenever you tap “I have an urge”.">
          <TextInput value={f.replacement} onChange={(e) => setF({ ...f, replacement: e.target.value })} placeholder="e.g. Read 5 pages in bed" />
        </Field>
        {item.new && (
          <Field label="Clean since">
            <TextInput type="date" value={f.since} max={todayKey()} onChange={(e) => setF({ ...f, since: e.target.value || todayKey() })} />
          </Field>
        )}
        <div className="grid grid-cols-7 gap-2">
          {QUIT_ICON_CHOICES.map((n) => {
            const I = iconFor(n);
            return (
              <button key={n} type="button" aria-label={n} aria-pressed={f.icon === n} onClick={() => setF({ ...f, icon: n })} className={cx('grid h-11 place-items-center rounded-xl', f.icon === n ? 'bg-vital/25 text-vital' : 'bg-pill text-label2')}>
                <I size={18} aria-hidden />
              </button>
            );
          })}
        </div>
      </div>
    </Sheet>
  );
}
