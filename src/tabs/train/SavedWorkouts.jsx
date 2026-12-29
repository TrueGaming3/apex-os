import React, { useEffect, useState } from 'react';
import { Star, Play, Plus, Minus, Pencil, Trash2, ArrowUp, ArrowDown, Copy, LayoutList, ChevronDown } from 'lucide-react';
import { useStore } from '../../state/store.jsx';
import { Card, CardHeader, Button, IconBtn, Sheet, Field, TextInput, Toggle, Empty, confirmAsk, toast, cx } from '../../components/ui.jsx';
import { SwipeRow, withUndo, haptic } from '../../components/gestures.jsx';
import { LibrarySheet } from './Library.jsx';
import { getExercise } from '../../data/exercises.js';
import { missingAtGym, sortedTemplates, templateFrom, templateStats, workoutFromTemplate } from '../../lib/saved.js';
import { relDay, uid } from '../../lib/util.js';

// Opens the saved-workout editor from anywhere (builder, history, finish).
// draft: a template object; if its id isn't saved yet, Save adds it.
export const openSaveWorkout = (draft) => window.dispatchEvent(new CustomEvent('apex-save-workout', { detail: draft }));

// Starts a saved workout. Asks first if one is already running, and says when
// the current gym is missing equipment for some of it.
export async function startSaved(state, updateMasterState, t) {
  if (state.activeWorkout) {
    const ok = await confirmAsk({ title: 'Replace the workout in progress?', message: `${state.activeWorkout.title} is still going. Sets you logged in it will be deleted.`, confirm: `Start ${t.name}`, danger: true });
    if (!ok) return false;
  }
  const w = workoutFromTemplate(state, t);
  if (!w) {
    toast(`${t.name} has no exercises left. Edit it to add some.`);
    return false;
  }
  updateMasterState((d) => {
    d.activeWorkout = w;
  });
  haptic('success');
  const missing = missingAtGym(state, t);
  toast(missing.length ? `${t.name} started. ${missing.length === 1 ? `${missing[0].name} needs` : `${missing.length} exercises need`} equipment this gym doesn't have; tap ⇄ to swap.` : `${t.name} started. Let's go 💪`);
  window.scrollTo({ top: 0 });
  return true;
}

const toggleFav = (updateMasterState, t) => {
  updateMasterState((d) => {
    const x = d.templates.find((y) => y.id === t.id);
    if (x) x.fav = !x.fav;
  });
  haptic('light');
  toast(t.fav ? `${t.name} removed from favorites` : `⭐ ${t.name} is a favorite`);
};

function meta(state, t, st) {
  const names = (t.exercises || []).map((x) => getExercise(x.exId, state.customExercises)?.name).filter(Boolean);
  const parts = [`${names.length} exercise${names.length === 1 ? '' : 's'}`];
  if (st?.count) {
    const r = relDay(st.last);
    parts.push(`done ${st.count}×`, `last ${r === 'Today' || r === 'Yesterday' ? r.toLowerCase() : r}`);
  }
  return { line: parts.join(' · '), names: names.join(', ') };
}

// ---------- favorites, one tap from the top of the screen ----------

export function FavoriteStarts() {
  const { state, updateMasterState } = useStore();
  const favs = sortedTemplates(state).filter((t) => t.fav);
  if (!favs.length) return null;
  return (
    <div className="no-scrollbar -mx-4 flex gap-1.5 overflow-x-auto px-4" role="group" aria-label="Start a favorite workout">
      {favs.map((t) => (
        <button key={t.id} type="button" onClick={() => startSaved(state, updateMasterState, t)} aria-label={`Start ${t.name}`} className="flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-full border border-ember/30 bg-ember/10 px-3.5 text-foot font-semibold active:scale-[0.97]">
          <Play size={13} className="text-ember" fill="currentColor" aria-hidden /> {t.name}
        </button>
      ))}
    </div>
  );
}

// ---------- the Train › Workout card ----------

export function SavedWorkoutsCard() {
  const { state, updateMasterState } = useStore();
  const [all, setAll] = useState(false);
  const list = sortedTemplates(state);
  const st = templateStats(state);
  const favCount = list.filter((t) => t.fav).length;
  const shown = all ? list : list.slice(0, Math.max(3, favCount));
  const newOne = () => openSaveWorkout({ id: uid(), name: '', exercises: [], fav: false, createdAt: new Date().toISOString(), isNew: true });

  if (!list.length)
    return (
      <Card>
        <CardHeader icon={LayoutList} tone="text-[#BF5AF2]" title="My workouts" sub="Save the ones you like and start them in one tap" />
        <p className="mb-3 px-1 text-foot text-label2">Tap the save button on any workout you build, finish or look back on, or make your own from scratch.</p>
        <Button full icon={Plus} onClick={newOne}>
          Create a workout
        </Button>
      </Card>
    );

  return (
    <Card>
      <CardHeader icon={LayoutList} tone="text-[#BF5AF2]" title="My workouts" sub={favCount ? `${favCount} favorite${favCount === 1 ? '' : 's'} up top` : 'Tap the star to keep one up top'} action={<IconBtn icon={Plus} label="Create a workout" onClick={newOne} />} />
      <ul className="space-y-1.5">
        {shown.map((t) => {
          const m = meta(state, t, st[t.id]);
          return (
            <SwipeRow
              key={t.id}
              title={t.name}
              innerClassName="flex items-center gap-0.5 rounded-2xl bg-pill pr-1.5"
              onDelete={() => withUndo(updateMasterState, `Deleted ${t.name}`, (d) => { d.templates = d.templates.filter((x) => x.id !== t.id); })}
              onEdit={() => openSaveWorkout(t)}
              actions={[{ label: 'Start', icon: Play, color: '#0A84FF', onClick: () => startSaved(state, updateMasterState, t) }]}
              menu={[
                { label: 'Start', icon: Play, onClick: () => startSaved(state, updateMasterState, t) },
                { label: t.fav ? 'Unfavorite' : 'Favorite', icon: Star, onClick: () => toggleFav(updateMasterState, t) },
                { label: 'Duplicate', icon: Copy, onClick: () => openSaveWorkout({ ...structuredClone(t), id: uid(), name: `${t.name} copy`, fav: false, createdAt: new Date().toISOString(), isNew: true }) },
              ]}
            >
              <button type="button" aria-pressed={!!t.fav} aria-label={t.fav ? `Unfavorite ${t.name}` : `Favorite ${t.name}`} onClick={() => toggleFav(updateMasterState, t)} className="grid h-11 w-11 shrink-0 place-items-center">
                <Star size={19} className={t.fav ? 'text-ember' : 'text-label3'} fill={t.fav ? '#FF9F0A' : 'none'} aria-hidden />
              </button>
              <button type="button" onClick={() => openSaveWorkout(t)} className="min-h-[60px] min-w-0 flex-1 py-2 text-left">
                <span className="block truncate text-sub font-semibold">{t.name}</span>
                <span className="block truncate font-round text-cap tabular-nums text-label2">{m.line}</span>
                {m.names && <span className="block truncate text-cap text-label3">{m.names}</span>}
              </button>
              <Button size="sm" variant="primary" icon={Play} onClick={() => startSaved(state, updateMasterState, t)} aria-label={`Start ${t.name}`}>
                Start
              </Button>
            </SwipeRow>
          );
        })}
      </ul>
      {list.length > shown.length && (
        <button type="button" onClick={() => setAll(true)} className="mt-1.5 flex min-h-[44px] w-full items-center justify-center gap-1.5 text-foot font-semibold text-signal">
          Show all {list.length} <ChevronDown size={15} aria-hidden />
        </button>
      )}
      {all && list.length > 3 && (
        <button type="button" onClick={() => setAll(false)} className="mt-1.5 min-h-[44px] w-full text-foot font-semibold text-label2">
          Show fewer
        </button>
      )}
    </Card>
  );
}

// ---------- editor (always mounted in App) ----------

function Stepper({ value, onChange, min = 1, max = 10, unit, label }) {
  return (
    <div className="flex items-center rounded-full bg-black/25" aria-label={label}>
      <IconBtn icon={Minus} label={`Less ${label}`} filled={false} size={15} onClick={() => onChange(Math.max(min, value - (unit === 'min' ? 5 : 1)))} disabled={value <= min} className="disabled:opacity-30" />
      <span className="min-w-[44px] text-center font-round text-foot font-bold tabular-nums" aria-live="polite">
        {value}
        <span className="ml-0.5 text-cap font-semibold text-label2">{unit}</span>
      </span>
      <IconBtn icon={Plus} label={`More ${label}`} filled={false} size={15} onClick={() => onChange(Math.min(max, value + (unit === 'min' ? 5 : 1)))} disabled={value >= max} className="disabled:opacity-30" />
    </div>
  );
}

export function SavedWorkoutHost() {
  const { state, updateMasterState } = useStore();
  const [draft, setDraft] = useState(null);
  const [adding, setAdding] = useState(false);
  useEffect(() => {
    const on = (e) => setDraft(structuredClone(e.detail));
    window.addEventListener('apex-save-workout', on);
    return () => window.removeEventListener('apex-save-workout', on);
  }, []);
  const saved = draft && state.templates.some((t) => t.id === draft.id);
  const close = () => {
    setAdding(false);
    setDraft(null);
  };
  const patchEx = (i, p) => setDraft((x) => ({ ...x, exercises: x.exercises.map((e, j) => (j === i ? { ...e, ...p } : e)) }));
  const move = (i, by) =>
    setDraft((x) => {
      const xs = [...x.exercises];
      const j = i + by;
      if (j < 0 || j >= xs.length) return x;
      [xs[i], xs[j]] = [xs[j], xs[i]];
      return { ...x, exercises: xs };
    });

  const save = () => {
    const name = draft.name.trim() || 'My workout';
    const { isNew, ...clean } = draft;
    const t = { ...clean, name };
    updateMasterState((d) => {
      const i = d.templates.findIndex((x) => x.id === t.id);
      if (i >= 0) d.templates[i] = t;
      else d.templates.push(t);
    });
    haptic('success');
    toast(saved ? `${name} updated` : t.fav ? `⭐ ${name} saved to your favorites` : `${name} saved to My workouts`);
    close();
  };
  const start = async () => {
    const t = { ...draft, name: draft.name.trim() || 'My workout' };
    if (await startSaved(state, updateMasterState, t)) close();
  };
  const remove = async () => {
    if (!(await confirmAsk({ title: `Delete ${draft.name || 'this workout'}?`, message: 'Workouts you already finished stay in your history.', confirm: 'Delete', danger: true }))) return;
    withUndo(updateMasterState, `Deleted ${draft.name}`, (d) => {
      d.templates = d.templates.filter((x) => x.id !== draft.id);
    });
    close();
  };

  const ok = draft && draft.exercises.length > 0;
  return (
    <>
      <Sheet
        open={!!draft}
        onClose={close}
        title={!draft ? '' : saved ? 'Edit workout' : 'Save workout'}
        footer={
          draft && (
            <div className="flex gap-2">
              {saved && <IconBtn icon={Trash2} label="Delete this saved workout" tone="text-flare" onClick={remove} />}
              {saved && (
                <Button icon={Play} onClick={start} disabled={!ok}>
                  Start
                </Button>
              )}
              <Button variant="primary" full onClick={save} disabled={!ok}>
                {ok ? (saved ? 'Save changes' : 'Save workout') : 'Add an exercise first'}
              </Button>
            </div>
          )
        }
      >
        {draft && (
          <div className="space-y-4">
            <Field label="Name">
              <TextInput value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="Push day, Leg blast, Hotel gym..." maxLength={40} />
            </Field>
            <div className="flex items-center justify-between rounded-2xl bg-pill pl-4">
              <span className="flex items-center gap-2 text-body">
                <Star size={17} className={draft.fav ? 'text-ember' : 'text-label2'} fill={draft.fav ? '#FF9F0A' : 'none'} aria-hidden /> Favorite
              </span>
              <Toggle checked={!!draft.fav} onChange={(v) => setDraft({ ...draft, fav: v })} label="Favorite" />
            </div>
            <div>
              <p className="mb-1.5 px-1 text-foot font-semibold text-label2">Exercises</p>
              {draft.exercises.length ? (
                <ul className="space-y-1.5">
                  {draft.exercises.map((x, i) => {
                    const ex = getExercise(x.exId, state.customExercises);
                    const cardio = ex?.mode === 'cardio';
                    return (
                      <li key={`${x.exId}-${i}`} className="rounded-2xl bg-pill py-1.5 pl-3 pr-1">
                        <div className="flex items-center gap-1">
                          <span className="w-5 shrink-0 font-round text-foot font-bold tabular-nums text-label3">{i + 1}</span>
                          <span className={cx('min-w-0 flex-1 truncate text-sub font-semibold', !ex && 'text-label3')}>{ex?.name || 'Exercise no longer exists'}</span>
                          <IconBtn icon={ArrowUp} label={`Move ${ex?.name || 'exercise'} up`} filled={false} size={15} onClick={() => move(i, -1)} disabled={i === 0} className="disabled:opacity-25" />
                          <IconBtn icon={ArrowDown} label={`Move ${ex?.name || 'exercise'} down`} filled={false} size={15} onClick={() => move(i, 1)} disabled={i === draft.exercises.length - 1} className="disabled:opacity-25" />
                          <IconBtn icon={Trash2} label={`Remove ${ex?.name || 'exercise'}`} filled={false} size={15} tone="text-label3" onClick={() => setDraft({ ...draft, exercises: draft.exercises.filter((_, j) => j !== i) })} />
                        </div>
                        {ex && (
                          <div className="flex items-center justify-between pb-0.5 pl-6">
                            <span className="text-cap text-label2">{cardio ? 'Time' : 'Working sets'}</span>
                            {cardio ? <Stepper label="minutes" unit="min" value={x.minutes || 20} min={5} max={120} onChange={(v) => patchEx(i, { minutes: v })} /> : <Stepper label="sets" value={x.sets || 3} onChange={(v) => patchEx(i, { sets: v })} />}
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <Empty icon={LayoutList} title="No exercises yet" text="Add the exercises you want, in the order you do them." />
              )}
              <Button full icon={Plus} className="mt-2" onClick={() => setAdding(true)}>
                Add exercise
              </Button>
              <p className="mt-2 px-1 text-cap text-label3">Weights and reps aren&rsquo;t fixed: each time you start it, APEX picks today&rsquo;s targets from your last sessions so you keep progressing.</p>
            </div>
          </div>
        )}
      </Sheet>
      <LibrarySheet
        open={adding}
        onClose={() => setAdding(false)}
        title="Add to saved workout"
        onPick={(ex) => {
          setDraft((x) => ({ ...x, exercises: [...x.exercises, ex.mode === 'cardio' ? { exId: ex.id, sets: 1, minutes: 20 } : { exId: ex.id, sets: 3 }] }));
          setAdding(false);
          toast(`${ex.name} added`);
        }}
      />
    </>
  );
}

// Draft for "Save this workout" from a list of items (builder plan, history).
export const draftFrom = (name, items) => ({ ...templateFrom(name, items), isNew: true });
