import React, { useState } from 'react';
import { ListChecks, NotebookPen, Plus, Trash2, RotateCcw, Pin, Search, Luggage } from 'lucide-react';
import { useOpenItem } from '../../lib/openItem.js';
import { useStore } from '../../state/store.jsx';
import { Card, CardHeader, Button, IconBtn, CheckCircle, Sheet, TextInput, TextArea, Field, Toggle, Row, Empty, confirmAsk, toast, cx } from '../../components/ui.jsx';
import { SwipeRow, withUndo } from '../../components/gestures.jsx';
import { fmtDay, dateKey, uid } from '../../lib/util.js';

const PRESETS = {
  'Weekend trip': ['Phone charger', 'Toothbrush and toothpaste', 'Deodorant', 'Underwear and socks', 'Outfits', 'Sleepwear', 'Medicines', 'Wallet and ID', 'Keys', 'Water bottle'],
  'Gym bag': ['Shoes', 'Towel', 'Water bottle', 'Headphones', 'Lock', 'Change of clothes', 'Deodorant'],
  'Leaving the house': ['Stove off', 'Windows closed', 'Lights off', 'Pets fed', 'Door locked'],
  'Moving day': ['Change address', 'Transfer utilities', 'Take photos of the old place', 'Pack a first-night box', 'Return keys'],
};

export function ListsCard() {
  const { state, updateMasterState } = useStore();
  const [openId, setOpenId] = useState(null);
  useOpenItem('list', setOpenId);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const create = (n, items = []) => {
    const list = { id: uid(), name: n, items: items.map((text) => ({ id: uid(), text, done: false })) };
    updateMasterState((d) => {
      d.lists.unshift(list);
    });
    setAdding(false);
    setName('');
    setOpenId(list.id);
  };
  return (
    <Card>
      <CardHeader icon={ListChecks} tone="text-vital" title="Checklists" sub="Reset and use them again" action={<IconBtn icon={Plus} label="New checklist" onClick={() => setAdding(true)} />} />
      {state.lists.length ? (
        <ul className="space-y-1.5">
          {state.lists.map((l) => (
            <SwipeRow key={l.id} title={l.name} onDelete={() => withUndo(updateMasterState, `Deleted “${l.name}”`, (d) => { d.lists = d.lists.filter((x) => x.id !== l.id); })} onEdit={() => setOpenId(l.id)} editLabel="Open">
              <Row onClick={() => setOpenId(l.id)} chevron>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-body">{l.name}</span>
                  <span className="block text-cap tabular-nums text-label2">
                    {l.items.filter((i) => i.done).length} of {l.items.length} done
                  </span>
                </span>
              </Row>
            </SwipeRow>
          ))}
        </ul>
      ) : (
        <Empty
          icon={Luggage}
          title="No checklists yet"
          text="Packing, a gym bag, leaving the house. Make it once and reuse it."
          action={
            <Button variant="primary" icon={Plus} onClick={() => setAdding(true)}>
              Make one
            </Button>
          }
        />
      )}
      <Sheet open={adding} onClose={() => setAdding(false)} title="New checklist">
        <div className="space-y-4">
          <Field label="Name">
            <TextInput value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Camping" onKeyDown={(e) => e.key === 'Enter' && name.trim() && create(name.trim())} />
          </Field>
          <Button variant="primary" full disabled={!name.trim()} onClick={() => create(name.trim())}>
            Make empty list
          </Button>
          <p className="px-1 text-foot font-semibold text-label2">Or start from one of these</p>
          <div className="space-y-1.5">
            {Object.entries(PRESETS).map(([n, items]) => (
              <Row key={n} onClick={() => create(n, items)} chevron>
                <span className="flex-1 text-body">{n}</span>
                <span className="text-cap text-label2">{items.length} items</span>
              </Row>
            ))}
          </div>
        </div>
      </Sheet>
      <ListSheet list={state.lists.find((l) => l.id === openId) || null} onClose={() => setOpenId(null)} />
    </Card>
  );
}

function ListSheet({ list, onClose }) {
  const { updateMasterState } = useStore();
  const [text, setText] = useState('');
  if (!list) return <Sheet open={false} onClose={onClose} title="" />;
  const change = (fn) =>
    updateMasterState((d) => {
      const l = d.lists.find((x) => x.id === list.id);
      if (l) fn(l);
    });
  const add = () => {
    const parts = text.split(',').map((x) => x.trim()).filter(Boolean);
    if (!parts.length) return;
    change((l) => l.items.push(...parts.map((t) => ({ id: uid(), text: t, done: false }))));
    setText('');
  };
  const remove = async () => {
    if (!(await confirmAsk({ title: `Delete “${list.name}”?`, confirm: 'Delete', danger: true }))) return;
    updateMasterState((d) => {
      d.lists = d.lists.filter((x) => x.id !== list.id);
    });
    onClose();
  };
  return (
    <Sheet
      open
      onClose={onClose}
      title={list.name}
      footer={
        <div className="flex gap-3">
          <IconBtn icon={Trash2} label="Delete checklist" tone="text-flare" onClick={remove} />
          <Button
            full
            icon={RotateCcw}
            disabled={!list.items.some((i) => i.done)}
            onClick={() => {
              change((l) => l.items.forEach((i) => (i.done = false)));
              toast('Ready to use again');
            }}
          >
            Uncheck all
          </Button>
        </div>
      }
    >
      <div className="mb-3 flex gap-2">
        <TextInput value={text} onChange={(e) => setText(e.target.value)} placeholder="Add items, split by commas" onKeyDown={(e) => e.key === 'Enter' && add()} />
        <IconBtn icon={Plus} label="Add item" tone="text-vital" onClick={add} />
      </div>
      <ul className="space-y-1">
        {list.items.map((i) => (
          <SwipeRow key={i.id} title={i.text} innerClassName="flex items-center rounded-2xl bg-pill pr-1" onDelete={() => withUndo(updateMasterState, `Removed ${i.text}`, (d) => { const l = d.lists.find((x) => x.id === list.id); if (l) l.items = l.items.filter((y) => y.id !== i.id); })}>
            <CheckCircle
              done={i.done}
              label={i.text}
              onClick={() =>
                change((l) => {
                  const x = l.items.find((y) => y.id === i.id);
                  x.done = !x.done;
                })
              }
            />
            <span className={cx('min-w-0 flex-1 py-2 text-body', i.done && 'text-label3 line-through')}>{i.text}</span>
            <IconBtn
              icon={Trash2}
              label={`Remove ${i.text}`}
              filled={false}
              size={16}
              tone="text-label3"
              onClick={() =>
                change((l) => {
                  l.items = l.items.filter((y) => y.id !== i.id);
                })
              }
            />
          </SwipeRow>
        ))}
      </ul>
    </Sheet>
  );
}

export function NotesCard() {
  const { state, updateMasterState } = useStore();
  const [edit, setEdit] = useState(null);
  useOpenItem('note', (id) => setEdit(state.notes.find((x) => x.id === id) || null));
  const [q, setQ] = useState('');
  const needle = q.trim().toLowerCase();
  const notes = state.notes.filter((n) => !needle || `${n.title} ${n.text}`.toLowerCase().includes(needle)).sort((a, b) => Number(b.pinned) - Number(a.pinned) || (a.at < b.at ? 1 : -1));
  return (
    <Card>
      <CardHeader icon={NotebookPen} tone="text-[#FFD60A]" title="Notes" sub={state.notes.length ? `${state.notes.length} saved` : 'Things to remember'} action={<IconBtn icon={Plus} label="New note" onClick={() => setEdit({ new: true })} />} />
      {state.notes.length > 4 && (
        <div className="relative mb-3">
          <Search size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-label3" aria-hidden />
          <TextInput value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search notes" className="pl-11" />
        </div>
      )}
      {notes.length ? (
        <ul className="space-y-1.5">
          {notes.map((n) => (
            <SwipeRow key={n.id} title={n.title || n.text.split('\n')[0]} onDelete={() => withUndo(updateMasterState, 'Note deleted', (d) => { d.notes = d.notes.filter((x) => x.id !== n.id); })} onEdit={() => setEdit(n)} actions={[{ label: n.pinned ? 'Unpin' : 'Pin', icon: Pin, color: '#FF9F0A', onClick: () => updateMasterState((d) => { const x = d.notes.find((y) => y.id === n.id); if (x) x.pinned = !x.pinned; }) }]}>
              <Row onClick={() => setEdit(n)}>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-body">{n.title || n.text.split('\n')[0]}</span>
                  <span className="block truncate text-cap text-label2">
                    {fmtDay(dateKey(new Date(n.at)), { short: true })}
                    {n.title && n.text ? `. ${n.text.split('\n')[0]}` : ''}
                  </span>
                </span>
                {n.pinned && <Pin size={15} className="shrink-0 text-ember" aria-label="Pinned" />}
              </Row>
            </SwipeRow>
          ))}
        </ul>
      ) : (
        <Empty icon={NotebookPen} title={q ? 'No matches' : 'No notes yet'} text={q ? 'Try a different word.' : 'Tip: type “note: ...” in quick add to save one fast.'} />
      )}
      <NoteSheet note={edit} onClose={() => setEdit(null)} />
    </Card>
  );
}

function NoteSheet({ note, onClose }) {
  const { updateMasterState } = useStore();
  const [f, setF] = useState(null);
  React.useEffect(() => setF(note ? { title: note.title || '', text: note.text || '', pinned: !!note.pinned } : null), [note]);
  if (!note || !f) return <Sheet open={false} onClose={onClose} title="" />;
  const save = () => {
    updateMasterState((d) => {
      const data = { ...f, at: new Date().toISOString() };
      if (note.new) d.notes.unshift({ id: uid(), ...data });
      else Object.assign(d.notes.find((x) => x.id === note.id) || {}, data);
    });
    onClose();
  };
  const remove = async () => {
    if (!(await confirmAsk({ title: 'Delete this note?', confirm: 'Delete', danger: true }))) return;
    updateMasterState((d) => {
      d.notes = d.notes.filter((x) => x.id !== note.id);
    });
    onClose();
  };
  return (
    <Sheet
      open
      onClose={() => {
        // Closing keeps what you wrote, like the iPhone Notes app.
        const changed = f.title !== (note.title || '') || f.text !== (note.text || '') || f.pinned !== !!note.pinned;
        if (!changed || (!f.title.trim() && !f.text.trim())) return onClose();
        save();
        toast('Note saved');
      }}
      title={note.new ? 'New note' : 'Edit note'}
      footer={
        <div className="flex gap-3">
          {!note.new && <IconBtn icon={Trash2} label="Delete note" tone="text-flare" onClick={remove} />}
          <Button variant="primary" full disabled={!f.title.trim() && !f.text.trim()} onClick={save}>
            Save note
          </Button>
        </div>
      }
    >
      <div className="space-y-3">
        <TextInput value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="Title (optional)" aria-label="Title" />
        <TextArea value={f.text} onChange={(e) => setF({ ...f, text: e.target.value })} rows={9} placeholder="Write anything" aria-label="Note" />
        <div className="flex items-center justify-between rounded-2xl bg-pill pl-4">
          <span className="text-body">Keep at the top</span>
          <Toggle checked={f.pinned} onChange={(v) => setF({ ...f, pinned: v })} label="Keep at the top" />
        </div>
      </div>
    </Sheet>
  );
}
