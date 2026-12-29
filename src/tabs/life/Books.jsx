import React, { useState } from 'react';
import { BookOpen, Plus, Star, Trash2 } from 'lucide-react';
import { useOpenItem } from '../../lib/openItem.js';
import { useStore } from '../../state/store.jsx';
import { Card, CardHeader, Button, IconBtn, Segmented, ProgressBar, Sheet, Field, TextInput, TextArea, NumInput, Empty, confirmAsk, toast } from '../../components/ui.jsx';
import { SwipeRow, withUndo } from '../../components/gestures.jsx';
import { addDays, daysBetween, fmtDay, todayKey, uid } from '../../lib/util.js';

// Pages per day since the first log in the last 3 weeks.
export function bookPace(b) {
  const log = (b.log || []).filter((x) => x.date >= addDays(todayKey(), -21));
  if (!log.length) return null;
  const first = log.reduce((a, x) => (x.date < a ? x.date : a), log[0].date);
  const perDay = log.reduce((a, x) => a + x.pages, 0) / (daysBetween(first, todayKey()) + 1);
  const left = b.pages ? b.pages - (b.page || 0) : null;
  return { perDay, finish: left > 0 && perDay > 0 ? addDays(todayKey(), Math.ceil(left / perDay)) : null };
}

const EMPTY = { reading: 'Not reading anything', want: 'Nothing on your list', done: 'No finished books yet' };

export function BooksCard() {
  const { state, updateMasterState } = useStore();
  const [tab, setTab] = useState('reading');
  const [edit, setEdit] = useState(null);
  useOpenItem('book', (id) => setEdit(state.books.find((x) => x.id === id) || null));
  const [log, setLog] = useState(null);
  const year = todayKey().slice(0, 4);
  const finished = state.books.filter((b) => b.status === 'done' && b.doneAt?.startsWith(year)).length;
  const goal = state.profile.readingGoal || 12;
  const shown = state.books.filter((b) => b.status === tab);
  const start = (id) =>
    updateMasterState((d) => {
      const x = d.books.find((y) => y.id === id);
      if (x) x.status = 'reading';
    });
  return (
    <Card>
      <CardHeader icon={BookOpen} tone="text-ember" title="Books" sub={`${finished} of ${goal} finished in ${year}`} action={<IconBtn icon={Plus} label="Add a book" onClick={() => setEdit({ new: true, status: tab })} />} />
      <div className="mb-3">
        <ProgressBar value={finished} max={goal} color="#FF9F0A" label="Reading goal" />
      </div>
      <Segmented
        label="Shelf"
        value={tab}
        onChange={setTab}
        options={[
          { value: 'reading', label: 'Reading' },
          { value: 'want', label: 'Want to read' },
          { value: 'done', label: 'Finished' },
        ]}
      />
      <div className="mt-3 space-y-1.5">
        {shown.map((b) => {
          const pace = b.status === 'reading' ? bookPace(b) : null;
          const sub = [b.author, b.status === 'done' && b.rating ? `${b.rating}/5` : '', b.status === 'done' && b.doneAt ? `Finished ${fmtDay(b.doneAt, { short: true })}` : ''].filter(Boolean).join('. ');
          return (
            <SwipeRow key={b.id} title={b.title} innerClassName="rounded-2xl bg-pill p-3" onDelete={() => withUndo(updateMasterState, `Deleted “${b.title}”`, (d) => { d.books = d.books.filter((x) => x.id !== b.id); })} as="div" onEdit={() => setEdit(b)}>
              <button type="button" onClick={() => setEdit(b)} className="block min-h-[44px] w-full text-left">
                <span className="block text-body font-semibold">{b.title}</span>
                {sub && <span className="block text-cap text-label2">{sub}</span>}
              </button>
              {b.status === 'reading' && (
                <>
                  {b.pages > 0 && <ProgressBar value={b.page || 0} max={b.pages} color="#FF9F0A" height={6} label={`${b.title} progress`} />}
                  <div className="mt-2 flex items-center gap-2">
                    <p className="min-w-0 flex-1 text-cap tabular-nums text-label2">
                      Page {b.page || 0}
                      {b.pages ? ` of ${b.pages}` : ''}
                      {pace ? `. ${pace.perDay.toFixed(pace.perDay < 10 ? 1 : 0)} a day` : ''}
                      {pace?.finish ? `, done about ${fmtDay(pace.finish, { short: true })}` : ''}
                    </p>
                    <Button size="sm" onClick={() => setLog(b)}>
                      Log pages
                    </Button>
                  </div>
                </>
              )}
              {b.status === 'want' && (
                <Button size="sm" onClick={() => start(b.id)}>
                  Start reading
                </Button>
              )}
            </SwipeRow>
          );
        })}
        {!shown.length && <Empty icon={BookOpen} title={EMPTY[tab]} text="Add a book with the plus button." />}
      </div>
      <BookSheet book={edit} onClose={() => setEdit(null)} />
      <LogSheet book={log} onClose={() => setLog(null)} />
    </Card>
  );
}

function LogSheet({ book, onClose }) {
  const { updateMasterState } = useStore();
  const [page, setPage] = useState(null);
  React.useEffect(() => setPage(book?.page || 0), [book]);
  if (!book) return <Sheet open={false} onClose={onClose} title="" />;
  const save = (finish) => {
    updateMasterState((d) => {
      const b = d.books.find((x) => x.id === book.id);
      if (!b) return;
      const to = finish && b.pages ? b.pages : Math.max(0, Math.round(page || 0));
      const diff = to - (b.page || 0);
      if (diff > 0) b.log = [...(b.log || []), { date: todayKey(), pages: diff }];
      b.page = to;
      if (finish) {
        b.status = 'done';
        b.doneAt = todayKey();
      }
    });
    toast(finish ? `Finished ${book.title}` : 'Pages logged');
    onClose();
  };
  return (
    <Sheet
      open
      onClose={onClose}
      title={book.title}
      footer={
        <div className="grid grid-cols-2 gap-2">
          <Button onClick={() => save(true)}>Finished it</Button>
          <Button variant="primary" disabled={page == null} onClick={() => save(false)}>
            Save page
          </Button>
        </div>
      }
    >
      <Field label="What page are you on?">
        <NumInput value={page} onChange={setPage} suffix={book.pages ? `/ ${book.pages}` : undefined} />
      </Field>
    </Sheet>
  );
}

function BookSheet({ book, onClose }) {
  const { state, updateMasterState } = useStore();
  const [f, setF] = useState(null);
  const [quote, setQuote] = useState('');
  React.useEffect(() => {
    setF(book ? { title: book.title || '', author: book.author || '', pages: book.pages ?? null, status: book.status || 'want', rating: book.rating || 0, notes: book.notes || '', quotes: book.quotes || [] } : null);
    setQuote('');
  }, [book]);
  if (!book || !f) return <Sheet open={false} onClose={onClose} title="" />;
  const save = () => {
    updateMasterState((d) => {
      const data = { ...f, title: f.title.trim() };
      if (data.status === 'done' && (book.new || book.status !== 'done')) data.doneAt = todayKey();
      if (book.new) d.books.unshift({ id: uid(), page: 0, log: [], ...data });
      else Object.assign(d.books.find((x) => x.id === book.id) || {}, data);
    });
    onClose();
  };
  const remove = async () => {
    if (!(await confirmAsk({ title: `Delete “${book.title}”?`, message: 'Its pages, notes and quotes are deleted too.', confirm: 'Delete', danger: true }))) return;
    updateMasterState((d) => {
      d.books = d.books.filter((x) => x.id !== book.id);
    });
    onClose();
  };
  return (
    <Sheet
      open
      onClose={onClose}
      title={book.new ? 'Add a book' : 'Edit book'}
      footer={
        <div className="flex gap-3">
          {!book.new && <IconBtn icon={Trash2} label="Delete book" tone="text-flare" onClick={remove} />}
          <Button variant="primary" full disabled={!f.title.trim()} onClick={save}>
            Save
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <Field label="Title">
          <TextInput value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} />
        </Field>
        <div className="grid grid-cols-[1fr_110px] gap-2">
          <Field label="Author (optional)">
            <TextInput value={f.author} onChange={(e) => setF({ ...f, author: e.target.value })} />
          </Field>
          <Field label="Pages">
            <NumInput value={f.pages} onChange={(v) => setF({ ...f, pages: v })} />
          </Field>
        </div>
        <Segmented
          label="Shelf"
          size="sm"
          value={f.status}
          onChange={(v) => setF({ ...f, status: v })}
          options={[
            { value: 'want', label: 'Want' },
            { value: 'reading', label: 'Reading' },
            { value: 'done', label: 'Finished' },
          ]}
        />
        {f.status === 'done' && (
          <div className="flex justify-center" role="radiogroup" aria-label="Rating">
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} type="button" role="radio" aria-checked={f.rating === n} aria-label={`${n} stars`} onClick={() => setF({ ...f, rating: f.rating === n ? 0 : n })} className="grid h-11 w-11 place-items-center">
                <Star size={24} className="text-ember" fill={n <= f.rating ? '#FF9F0A' : 'none'} aria-hidden />
              </button>
            ))}
          </div>
        )}
        <Field label="Notes">
          <TextArea value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} rows={3} />
        </Field>
        <div>
          <p className="mb-1.5 text-foot font-medium text-label2">Quotes</p>
          <div className="flex gap-2">
            <TextInput value={quote} onChange={(e) => setQuote(e.target.value)} placeholder="Add a line you liked" />
            <IconBtn
              icon={Plus}
              label="Add quote"
              onClick={() => {
                if (!quote.trim()) return;
                setF({ ...f, quotes: [...f.quotes, quote.trim()] });
                setQuote('');
              }}
            />
          </div>
          <ul className="mt-2 space-y-1.5">
            {f.quotes.map((x, i) => (
              <li key={i} className="flex items-center rounded-2xl bg-pill pl-3.5">
                <span className="min-w-0 flex-1 py-2 text-sub">{x}</span>
                <IconBtn icon={Trash2} label="Remove quote" size={15} filled={false} tone="text-label3" onClick={() => setF({ ...f, quotes: f.quotes.filter((_, j) => j !== i) })} />
              </li>
            ))}
          </ul>
        </div>
        {book.new && (
          <Field label={`Books to finish in ${todayKey().slice(0, 4)}`}>
            <NumInput
              value={state.profile.readingGoal}
              onChange={(v) =>
                updateMasterState((d) => {
                  d.profile.readingGoal = Math.max(1, Math.round(v || 1));
                })
              }
            />
          </Field>
        )}
      </div>
    </Sheet>
  );
}
