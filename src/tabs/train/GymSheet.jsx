import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Building2, Check, Pencil, Plus, Trash2, MapPin, LocateFixed, Search, Info, Wrench, Sparkles, Link2, ExternalLink, Minus, X, Dumbbell } from 'lucide-react';
import { useStore } from '../../state/store.jsx';
import { Sheet, Button, IconBtn, Field, TextInput, NumInput, Toggle, Chip, Segmented, ProgressBar, confirmAsk, toast, cx } from '../../components/ui.jsx';
import { haptic } from '../../components/gestures.jsx';
import { EquipmentArt } from '../../components/EquipmentArt.jsx';
import { EQUIPMENT, EQUIPMENT_BY_ID, EQUIPMENT_GROUPS, EQUIPMENT_VERSION, GYM_PRESETS, KB_STANDARD, makeGym, normalizeGym, newSinceGym, distanceM } from '../../data/gyms.js';
import { allExercises, isAvailable } from '../../data/exercises.js';
import { parseLatLng, isShortMapsLink, searchPlaces, addressFor, appleMapsUrl, worldPx, fromWorldPx, metersPerPx, tileUrl, TILE } from '../../lib/geo.js';

const PLATE_CHOICES = [100, 55, 45, 35, 25, 15, 10, 5, 2.5, 1.25];
const RADII = [150, 250, 400, 800];

const fmtDist = (m) => (m < 1000 ? `${Math.round(m)} m` : `${(m / 1609.34).toFixed(1)} mi`);

// ---------- gym list ----------

export function GymSheet({ open, onClose }) {
  const { state, updateMasterState } = useStore();
  const [editId, setEditId] = useState(null);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');
  const total = allExercises(state.customExercises).length;

  const add = (presetKey) => {
    const g = makeGym(name.trim() || GYM_PRESETS[presetKey].label, GYM_PRESETS[presetKey]);
    updateMasterState((d) => {
      d.gyms.push(g);
      d.activeGymId = g.id;
    });
    setAdding(false);
    setName('');
    setEditId(g.id);
    toast(`${g.name} added. Fine-tune its equipment and location.`);
  };
  const editing = editId ? state.gyms.find((g) => g.id === editId) : null;

  return (
    <>
      <Sheet open={open && !editing} onClose={onClose} title="Your gyms">
        <div className="space-y-2">
          {state.gyms.map((g0) => {
            const g = normalizeGym(g0);
            const on = g.id === state.activeGymId;
            const unlocked = allExercises(state.customExercises).filter((e) => isAvailable(e, g)).length;
            const out = Object.entries(g.details).filter(([id, x]) => x?.out && g.equipment.includes(id)).length;
            const fresh = newSinceGym(g).length;
            return (
              <div key={g.id} className={cx('flex items-center gap-1 rounded-2xl pr-1', on ? 'bg-signal/15' : 'bg-pill')}>
                <button
                  type="button"
                  onClick={() => {
                    updateMasterState((d) => {
                      d.activeGymId = g.id;
                    });
                    onClose();
                  }}
                  className="flex min-h-[64px] min-w-0 flex-1 items-center gap-3 px-3 py-2 text-left"
                >
                  <span className={cx('grid h-9 w-9 shrink-0 place-items-center rounded-full', on ? 'bg-signal text-white' : 'bg-white/10 text-label2')}>{on ? <Check size={18} aria-hidden /> : <Building2 size={17} aria-hidden />}</span>
                  <span className="min-w-0">
                    <span className="block truncate text-body font-semibold">{g.name}</span>
                    <span className="block text-cap text-label2">
                      {g.equipment.length} pieces · {unlocked} of {total} exercises
                      {out ? <span className="text-ember"> · {out} out of order</span> : null}
                    </span>
                    <span className="block truncate text-cap text-label3">
                      {g.location ? g.location.address || 'Location set' : 'No location yet'}
                      {fresh > 0 && <span className="text-signal"> · {fresh} new to check</span>}
                    </span>
                  </span>
                </button>
                <IconBtn icon={Pencil} label={`Edit ${g.name}`} filled={false} onClick={() => setEditId(g.id)} />
              </div>
            );
          })}
        </div>

        {adding ? (
          <div className="mt-4 space-y-3 rounded-[20px] bg-pill p-3">
            <Field label="Gym name">
              <TextInput value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Work gym" />
            </Field>
            <p className="text-foot text-label2">Pick the closest match. You can add or remove anything next.</p>
            <div className="grid grid-cols-2 gap-2">
              {Object.values(GYM_PRESETS).map((p) => (
                <Button key={p.key} onClick={() => add(p.key)}>
                  {p.label}
                </Button>
              ))}
            </div>
          </div>
        ) : (
          <Button full icon={Plus} className="mt-4" onClick={() => setAdding(true)}>
            Add a gym
          </Button>
        )}

        <div className="mt-4 flex items-center justify-between rounded-2xl bg-pill pl-4">
          <div className="py-2 pr-2">
            <p className="text-body">Pick my gym by location</p>
            <p className="text-cap text-label2">When you open Train near a gym with a location, APEX switches to it.</p>
          </div>
          <Toggle
            checked={state.settings.autoGym}
            label="Pick gym by location"
            onChange={(v) =>
              updateMasterState((d) => {
                d.settings.autoGym = v;
              })
            }
          />
        </div>
      </Sheet>
      <GymEditor gym={editing} onClose={() => setEditId(null)} />
    </>
  );
}

// ---------- editor ----------

function GymEditor({ gym, onClose }) {
  const { state, updateMasterState } = useStore();
  const [g, setG] = useState(null);
  const [orig, setOrig] = useState('');
  const [tab, setTab] = useState('equipment');
  const [detail, setDetail] = useState(null);
  const gymId = gym?.id;
  useEffect(() => {
    if (!gym) {
      setG(null);
      return;
    }
    const n = normalizeGym(structuredClone(gym));
    setG(n);
    setOrig(JSON.stringify(n));
    setTab('equipment');
    // Only when a different gym opens; later saves shouldn't reset the draft.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gymId]);
  if (!gym || !g) return <Sheet open={false} onClose={onClose} title="" />;

  const dirty = JSON.stringify(g) !== orig;
  const close = async () => {
    if (dirty) {
      const ok = await confirmAsk({ title: 'Discard changes?', message: `Your edits to ${g.name || 'this gym'} haven’t been saved.`, confirm: 'Discard', danger: true });
      if (!ok) return;
    }
    onClose();
  };
  const save = () => {
    const clean = { ...g, name: g.name.trim() || 'Gym', eqVersion: EQUIPMENT_VERSION };
    // Drop empty detail entries so saves stay small.
    for (const [id, x] of Object.entries(clean.details)) if (!x || !Object.values(x).some((v) => v !== null && v !== '' && v !== false && v !== undefined)) delete clean.details[id];
    updateMasterState((d) => {
      const i = d.gyms.findIndex((x) => x.id === g.id);
      if (i >= 0) d.gyms[i] = clean;
    });
    haptic('success');
    toast(`${clean.name} saved`);
    onClose();
  };
  const remove = async () => {
    if (state.gyms.length <= 1) {
      toast('Keep at least one gym.');
      return;
    }
    const ok = await confirmAsk({ title: `Delete ${g.name}?`, message: 'Past workouts stay in your history.', confirm: 'Delete gym', danger: true });
    if (!ok) return;
    updateMasterState((d) => {
      d.gyms = d.gyms.filter((x) => x.id !== g.id);
      if (d.activeGymId === g.id) d.activeGymId = d.gyms[0].id;
    });
    onClose();
  };

  return (
    <>
      <Sheet
        open
        onClose={close}
        title={g.name ? `Edit ${g.name}` : 'Edit gym'}
        footer={
          <div className="flex gap-3">
            <IconBtn icon={Trash2} label="Delete gym" tone="text-flare" onClick={remove} />
            <Button variant="primary" full onClick={save}>
              {dirty ? 'Save gym' : 'Done'}
            </Button>
          </div>
        }
      >
        <div className="space-y-4">
          <Field label="Name">
            <TextInput value={g.name} onChange={(e) => setG({ ...g, name: e.target.value })} />
          </Field>
          <Segmented
            label="Edit section"
            value={tab}
            onChange={setTab}
            options={[
              { value: 'equipment', label: 'Equipment' },
              { value: 'weights', label: 'Weights' },
              { value: 'location', label: 'Location' },
            ]}
          />
          {tab === 'equipment' && <EquipmentTab g={g} setG={setG} onDetail={setDetail} />}
          {tab === 'weights' && <WeightsTab g={g} setG={setG} />}
          {tab === 'location' && <LocationTab g={g} setG={setG} />}
        </div>
      </Sheet>
      <EquipDetail id={detail} g={g} setG={setG} onClose={() => setDetail(null)} />
    </>
  );
}

// ---------- equipment ----------

function EquipmentTab({ g, setG, onDetail }) {
  const { state } = useStore();
  const [q, setQ] = useState('');
  const [show, setShow] = useState('all');
  const fresh = useMemo(() => new Set(newSinceGym(g).map((e) => e.id)), [g.eqVersion]); // eslint-disable-line react-hooks/exhaustive-deps
  const exercises = useMemo(() => allExercises(state.customExercises), [state.customExercises]);
  const unlocked = useMemo(() => exercises.filter((e) => isAvailable(e, g)).length, [exercises, g]);
  const has = new Set(g.equipment);

  const toggle = (id) => {
    haptic();
    setG((x) => ({ ...x, equipment: x.equipment.includes(id) ? x.equipment.filter((y) => y !== id) : [...x.equipment, id] }));
  };
  const setMany = (ids, on) =>
    setG((x) => {
      const s = new Set(x.equipment);
      ids.forEach((id) => (on ? s.add(id) : s.delete(id)));
      return { ...x, equipment: [...s] };
    });
  const applyPreset = async (p) => {
    const ok = await confirmAsk({ title: `Start from “${p.label}”?`, message: 'This replaces the equipment list (and dumbbell range). Notes and machine settings you added stay.', confirm: 'Replace list' });
    if (!ok) return;
    setG((x) => ({ ...x, preset: p.key, equipment: [...p.equipment], dbMax: p.dbMax, dbStep: p.dbStep }));
  };

  const needle = q.trim().toLowerCase();
  const visible = EQUIPMENT.filter((e) => {
    if (needle && !`${e.label} ${e.desc} ${e.group}`.toLowerCase().includes(needle)) return false;
    if (show === 'have') return has.has(e.id);
    if (show === 'missing') return !has.has(e.id);
    if (show === 'new') return fresh.has(e.id);
    return true;
  });
  const outCount = g.equipment.filter((id) => g.details[id]?.out).length;

  return (
    <div className="space-y-4">
      <div className="rounded-[20px] bg-pill p-3">
        <div className="flex items-baseline justify-between gap-2">
          <p className="text-headline">
            <span className="font-round tabular-nums">{unlocked}</span> <span className="text-sub text-label2">of {exercises.length} exercises unlocked</span>
          </p>
          <span className="text-cap text-label2">{g.equipment.length} pieces</span>
        </div>
        <div className="mt-2">
          <ProgressBar value={unlocked} max={exercises.length} color="#30D158" label="Exercises this gym unlocks" />
        </div>
        <p className="mt-2 text-cap text-label2">
          The more you mark, the more variety APEX can program{outCount ? `. ${outCount} marked out of order are skipped for now.` : '.'}
        </p>
      </div>

      {fresh.size > 0 && (
        <button type="button" onClick={() => setShow('new')} className="flex w-full items-center gap-3 rounded-[20px] border border-signal/40 bg-signal/10 p-3 text-left active:scale-[0.99]">
          <Sparkles size={20} className="shrink-0 text-signal" aria-hidden />
          <span className="min-w-0">
            <span className="block text-sub font-semibold">APEX now knows {fresh.size} more machines</span>
            <span className="block text-cap text-label2">Tap to see them, then tap the ones this gym has.</span>
          </span>
        </button>
      )}

      <div>
        <p className="mb-1.5 text-foot font-semibold text-label2">Start from</p>
        <div className="no-scrollbar -mx-5 flex gap-1.5 overflow-x-auto px-5" data-no-sheet-drag>
          {Object.values(GYM_PRESETS).map((p) => (
            <Chip key={p.key} className="shrink-0" onClick={() => applyPreset(p)} active={g.preset === p.key}>
              {p.label}
            </Chip>
          ))}
        </div>
      </div>

      <div className="relative">
        <Search size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-label3" aria-hidden />
        <TextInput value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search equipment" className="pl-11" aria-label="Search equipment" />
      </div>
      <div className="no-scrollbar -mx-5 flex gap-1.5 overflow-x-auto px-5" data-no-sheet-drag>
        {[
          ['all', 'All'],
          ['have', `Have (${g.equipment.length})`],
          ['missing', 'Don’t have'],
          ...(fresh.size ? [['new', `New (${fresh.size})`]] : []),
        ].map(([k, l]) => (
          <Chip key={k} className="shrink-0" active={show === k} onClick={() => setShow(k)}>
            {l}
          </Chip>
        ))}
      </div>

      {EQUIPMENT_GROUPS.map((grp) => {
        const items = visible.filter((e) => e.group === grp);
        if (!items.length) return null;
        const all = EQUIPMENT.filter((e) => e.group === grp);
        const n = all.filter((e) => has.has(e.id)).length;
        const allOn = items.every((e) => has.has(e.id));
        return (
          <section key={grp}>
            <div className="mb-2 flex items-center justify-between">
              <p className="text-foot font-semibold text-label2">
                {grp} <span className="font-normal text-label3">· {n} of {all.length}</span>
              </p>
              <button type="button" className="min-h-[36px] px-2 text-foot font-semibold text-signal" onClick={() => setMany(items.map((e) => e.id), !allOn)}>
                {allOn ? 'Clear' : 'Select all'}
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {items.map((e) => (
                <EquipTile key={e.id} e={e} on={has.has(e.id)} out={has.has(e.id) && !!g.details[e.id]?.out} isNew={fresh.has(e.id)} note={g.details[e.id]?.note} onToggle={() => toggle(e.id)} onInfo={() => onDetail(e.id)} />
              ))}
            </div>
          </section>
        );
      })}
      {!visible.length && <p className="py-6 text-center text-sub text-label2">Nothing matches. Try another word.</p>}
    </div>
  );
}

function EquipTile({ e, on, out, isNew, note, onToggle, onInfo }) {
  return (
    <div className={cx('relative overflow-hidden rounded-2xl border transition', on ? (out ? 'border-ember/60 bg-ember/10' : 'border-vital/60 bg-vital/10') : 'border-white/10 bg-pill')}>
      <button type="button" aria-pressed={on} onClick={onToggle} className="flex w-full flex-col items-center px-1.5 pb-2 pt-2.5 text-center active:scale-[0.97]" aria-label={`${e.label}${on ? ', at this gym' : ''}${out ? ', out of order' : ''}`}>
        <EquipmentArt id={e.id} size={64} className={cx('transition', on ? 'text-white' : 'text-white/45')} />
        <span className={cx('mt-1 line-clamp-2 min-h-[32px] text-cap font-semibold leading-tight', on ? 'text-white' : 'text-label2')}>{e.label}</span>
        {out ? <span className="text-[10px] font-semibold text-ember">Out of order</span> : note ? <span className="line-clamp-1 text-[10px] text-label3">{note}</span> : null}
      </button>
      <span className={cx('pointer-events-none absolute left-1.5 top-1.5 grid h-5 w-5 place-items-center rounded-full', on ? (out ? 'bg-ember text-black' : 'bg-vital text-black') : 'border border-white/25')} aria-hidden>
        {on && (out ? <Wrench size={11} strokeWidth={3} /> : <Check size={12} strokeWidth={3} />)}
      </span>
      {isNew && !on && <span className="pointer-events-none absolute left-7 top-1.5 rounded-full bg-signal px-1.5 text-[9px] font-bold leading-4 text-white">NEW</span>}
      <button type="button" onClick={onInfo} className="absolute right-0 top-0 grid h-9 w-9 place-items-center text-label2 active:text-white" aria-label={`Details for ${e.label}`}>
        <Info size={16} aria-hidden />
      </button>
    </div>
  );
}

// What an item unlocks: exercises that list it (or something it counts as).
function exercisesUsing(id, list) {
  const covers = new Set([id, ...(EQUIPMENT_BY_ID[id]?.provides || [])]);
  return list.filter((ex) => ex.equip.some((grp) => grp.some((x) => covers.has(x))));
}

function EquipDetail({ id, g, setG, onClose }) {
  const { state } = useStore();
  const e = id ? EQUIPMENT_BY_ID[id] : null;
  const last = useRef(e);
  if (e) last.current = e;
  const item = e || last.current;
  const list = useMemo(() => (item ? exercisesUsing(item.id, allExercises(state.customExercises)) : []), [item, state.customExercises]);
  if (!item) return <Sheet open={false} onClose={onClose} title="" />;

  const on = g.equipment.includes(item.id);
  const d = g.details[item.id] || {};
  const setD = (patch) => setG((x) => ({ ...x, details: { ...x.details, [item.id]: { ...(x.details[item.id] || {}), ...patch } } }));
  const toggle = () => setG((x) => ({ ...x, equipment: on ? x.equipment.filter((y) => y !== item.id) : [...x.equipment, item.id] }));
  const provides = (item.provides || []).map((p) => EQUIPMENT_BY_ID[p]?.label).filter(Boolean);
  const weighted = item.kind === 'stack' || item.kind === 'plate';

  return (
    <Sheet
      open={!!e}
      onClose={onClose}
      title={item.label}
      footer={
        <Button variant="primary" full onClick={onClose}>
          Done
        </Button>
      }
    >
      <div className="space-y-4">
        <div className="grid place-items-center rounded-[20px] bg-pill py-4">
          <EquipmentArt id={item.id} size={200} className="text-white" title={item.label} />
        </div>
        <div>
          <p className="text-cap font-semibold uppercase tracking-wide text-label3">{item.group}</p>
          <p className="mt-1 text-sub text-label2">{item.desc}</p>
          {provides.length > 0 && <p className="mt-1 text-cap text-label2">Also counts as: {provides.join(', ')}.</p>}
        </div>
        <div className="flex items-center justify-between rounded-2xl bg-pill pl-4">
          <p className="py-3 text-body">{g.name || 'This gym'} has this</p>
          <Toggle checked={on} onChange={toggle} label={`${g.name} has ${item.label}`} />
        </div>
        {on && (
          <>
            <div className="flex items-center justify-between rounded-2xl bg-pill pl-4">
              <div className="py-2 pr-2">
                <p className="text-body">Out of order for now</p>
                <p className="text-cap text-label2">Workouts skip it until you switch this off.</p>
              </div>
              <Toggle checked={!!d.out} onChange={(v) => setD({ out: v || null })} label="Out of order" />
            </div>
            {weighted && (
              <div className="grid grid-cols-2 gap-2">
                <Field label="Heaviest setting" hint="Blank if you don’t know">
                  <NumInput value={d.max ?? null} onChange={(v) => setD({ max: v && v > 0 ? v : null })} suffix="lb" placeholder="—" />
                </Field>
                <Field label="Weight jumps" hint={`Default ${g.machineStep} lb`}>
                  <NumInput value={d.step ?? null} onChange={(v) => setD({ step: v && v > 0 ? v : null })} suffix="lb" placeholder="—" />
                </Field>
              </div>
            )}
            <Field label="Note" hint="Where it is, seat setting, busy times…">
              <TextInput value={d.note || ''} maxLength={120} onChange={(ev) => setD({ note: ev.target.value || null })} placeholder="e.g. Seat 4, back corner" />
            </Field>
          </>
        )}
        <div>
          <p className="mb-1.5 text-foot font-semibold text-label2">
            {list.length ? `Unlocks ${list.length} exercise${list.length === 1 ? '' : 's'}` : 'Not used by any exercise yet'}
          </p>
          {list.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {list.slice(0, 16).map((x) => (
                <span key={x.id} className="rounded-full bg-pill px-2.5 py-1 text-cap text-label2">
                  {x.name}
                </span>
              ))}
              {list.length > 16 && <span className="px-1 py-1 text-cap text-label3">+{list.length - 16} more</span>}
            </div>
          ) : (
            <p className="text-cap text-label3">Still worth marking: it’s saved with the gym and great for warm-ups and finishers.</p>
          )}
        </div>
      </div>
    </Sheet>
  );
}

// ---------- weights ----------

function WeightsTab({ g, setG }) {
  const has = (id) => g.equipment.includes(id);
  const bars = ['barbell', 'ezbar', 'trapbar', 'safetybar', 'swissbar', 'smith', 'landmine'].some(has) || g.equipment.some((id) => EQUIPMENT_BY_ID[id]?.kind === 'plate');
  const kbs = g.kbWeights?.length ? g.kbWeights : KB_STANDARD;
  return (
    <div className="space-y-5">
      {has('dumbbells') && (
        <section>
          <p className="mb-1.5 flex items-center gap-1.5 text-foot font-semibold text-label2">
            <Dumbbell size={14} aria-hidden /> Dumbbells
          </p>
          <div className="grid grid-cols-3 gap-2">
            <Field label="Lightest">
              <NumInput value={g.dbMin} onChange={(v) => setG({ ...g, dbMin: v || 0 })} suffix="lb" />
            </Field>
            <Field label="Heaviest">
              <NumInput value={g.dbMax} onChange={(v) => setG({ ...g, dbMax: v || 0 })} suffix="lb" />
            </Field>
            <Field label="Jumps">
              <NumInput value={g.dbStep} onChange={(v) => setG({ ...g, dbStep: v || 5 })} suffix="lb" />
            </Field>
          </div>
          {g.dbMin > g.dbMax && g.dbMax > 0 && <p className="mt-1 text-cap text-ember">Lightest is heavier than heaviest. Check those two.</p>}
        </section>
      )}
      {bars && (
        <section>
          <p className="mb-1.5 text-foot font-semibold text-label2">Barbell and plates</p>
          <Field label="Bar weight">
            <NumInput value={g.barWeight} onChange={(v) => setG({ ...g, barWeight: v ?? 45 })} suffix="lb" />
          </Field>
          <p className="mb-1.5 mt-3 text-cap text-label2">Plates on the floor</p>
          <div className="flex flex-wrap gap-1.5">
            {PLATE_CHOICES.map((p) => (
              <Chip key={p} tone="vital" active={g.plates.includes(p)} onClick={() => setG({ ...g, plates: g.plates.includes(p) ? g.plates.filter((x) => x !== p) : [...g.plates, p].sort((a, b) => b - a) })}>
                {p}
              </Chip>
            ))}
          </div>
          {!g.plates.length && <p className="mt-1 text-cap text-ember">Pick at least one plate so APEX can work out loads.</p>}
        </section>
      )}
      {has('kettlebells') && (
        <section>
          <p className="mb-1.5 text-foot font-semibold text-label2">Kettlebells here</p>
          <div className="flex flex-wrap gap-1.5">
            {KB_STANDARD.map((w) => (
              <Chip
                key={w}
                tone="vital"
                active={kbs.includes(w)}
                onClick={() => {
                  const next = kbs.includes(w) ? kbs.filter((x) => x !== w) : [...kbs, w].sort((a, b) => a - b);
                  setG({ ...g, kbWeights: next.length === KB_STANDARD.length || !next.length ? null : next });
                }}
              >
                {w}
              </Chip>
            ))}
          </div>
          <p className="mt-1 text-cap text-label3">In lb (4 kg steps). Workouts only suggest bells you have.</p>
        </section>
      )}
      <section>
        <p className="mb-1.5 text-foot font-semibold text-label2">Machines and cables</p>
        <Field label="Usual weight jumps" hint="Set a different heaviest pin or jump per machine with the ⓘ on its picture.">
          <NumInput value={g.machineStep} onChange={(v) => setG({ ...g, machineStep: v || 5 })} suffix="lb" />
        </Field>
      </section>
    </div>
  );
}

// ---------- location ----------

function LocationTab({ g, setG }) {
  const [q, setQ] = useState('');
  const [results, setResults] = useState(null);
  const [busy, setBusy] = useState('');
  const [here, setHere] = useState(null);
  const loc = g.location;
  const lookupSeq = useRef(0);

  const setLoc = async (p, address, source) => {
    const next = { lat: p.lat, lng: p.lng, address: address || '', source };
    setG((x) => ({ ...x, location: next }));
    if (!address) {
      const seq = ++lookupSeq.current;
      const a = await addressFor(p);
      if (a && seq === lookupSeq.current) setG((x) => (x.location && x.location.lat === p.lat && x.location.lng === p.lng ? { ...x, location: { ...x.location, address: a } } : x));
    }
  };

  const locate = () =>
    new Promise((resolve) => {
      if (!navigator.geolocation) {
        toast('Location isn’t available in this browser.');
        resolve(null);
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const p = { lat: Math.round(pos.coords.latitude * 1e6) / 1e6, lng: Math.round(pos.coords.longitude * 1e6) / 1e6 };
          setHere(p);
          resolve(p);
        },
        () => {
          toast('Couldn’t get your location. Allow Location for APEX OS in iPhone Settings › Privacy › Location Services.');
          resolve(null);
        },
        { enableHighAccuracy: true, timeout: 12000 },
      );
    });

  const useHere = async () => {
    setBusy('here');
    const p = await locate();
    setBusy('');
    if (p) {
      setLoc(p, '', 'gps');
      toast('Pinned where you are. Drag or tap the map to fine-tune.');
    }
  };

  const search = async () => {
    const text = q.trim();
    if (!text) return;
    const coords = parseLatLng(text);
    if (coords) {
      setLoc(coords, '', 'link');
      setResults(null);
      setQ('');
      toast('Pinned from your link.');
      return;
    }
    if (isShortMapsLink(text)) {
      toast('Short share links hide the spot. Type the gym’s name or address instead, or open the link and copy the full one.');
      return;
    }
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      toast('You’re offline. Use “Where I am now”, or paste coordinates like 40.71, -74.00.');
      return;
    }
    setBusy('search');
    try {
      const r = await searchPlaces(text, loc || here);
      setResults(r);
    } catch {
      toast('Search didn’t answer. Check your connection and try again.');
    } finally {
      setBusy('');
    }
  };

  return (
    <div className="space-y-4">
      {loc ? (
        <>
          <MapPicker point={loc} radius={g.radius} onPick={(p) => setLoc(p, '', 'map')} />
          <div className="flex items-start gap-3 rounded-2xl bg-pill p-3">
            <MapPin size={18} className="mt-0.5 shrink-0 text-flare" aria-hidden />
            <div className="min-w-0 flex-1">
              <p className="text-sub font-semibold">{loc.address || 'Pinned spot'}</p>
              <p className="font-round text-cap tabular-nums text-label3">
                {loc.lat.toFixed(5)}, {loc.lng.toFixed(5)}
                {here ? ` · ${fmtDist(distanceM(here, loc))} from you` : ''}
              </p>
            </div>
            <a href={appleMapsUrl(loc, g.name)} target="_blank" rel="noreferrer" className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-white/10" aria-label="Open in Maps">
              <ExternalLink size={16} aria-hidden />
            </a>
          </div>
          <p className="text-cap text-label2">Tap the map to move the pin onto the gym’s door. Use + and − to zoom.</p>
        </>
      ) : (
        <div className="rounded-[20px] bg-pill p-4 text-center">
          <MapPin size={28} className="mx-auto text-label3" aria-hidden />
          <p className="mt-2 text-sub font-semibold">No location yet</p>
          <p className="text-cap text-label2">Search for the gym, paste a Maps link, or pin where you’re standing. You don’t have to be there.</p>
        </div>
      )}

      <div>
        <p className="mb-1.5 text-foot font-semibold text-label2">{loc ? 'Change location' : 'Set location'}</p>
        <form
          className="flex gap-2"
          onSubmit={(ev) => {
            ev.preventDefault();
            search();
          }}
        >
          <TextInput value={q} onChange={(e) => setQ(e.target.value)} placeholder="Gym name, address, Maps link or 40.71, -74.00" aria-label="Search for a place" enterKeyHint="search" />
          <Button type="submit" variant="primary" icon={busy === 'search' ? undefined : Search} disabled={busy === 'search' || !q.trim()} aria-label="Search">
            {busy === 'search' ? '…' : null}
          </Button>
        </form>
        {results && (
          <div className="mt-2 space-y-1.5">
            {results.length ? (
              results.map((r, i) => (
                <button
                  key={`${r.lat},${r.lng},${i}`}
                  type="button"
                  className="flex min-h-[52px] w-full items-center gap-3 rounded-2xl bg-pill px-3 py-2 text-left active:scale-[0.99]"
                  onClick={() => {
                    setLoc(r, r.address || r.name, 'search');
                    setResults(null);
                    setQ('');
                    haptic();
                  }}
                >
                  <MapPin size={16} className="shrink-0 text-signal" aria-hidden />
                  <span className="min-w-0">
                    <span className="block truncate text-sub font-semibold">{r.name}</span>
                    <span className="block truncate text-cap text-label2">
                      {r.address}
                      {(here || loc) ? ` · ${fmtDist(distanceM(here || loc, r))}` : ''}
                    </span>
                  </span>
                </button>
              ))
            ) : (
              <p className="px-1 text-cap text-label2">No places found. Try the street address, or add the city.</p>
            )}
            <button type="button" className="flex min-h-[36px] items-center gap-1 px-1 text-cap text-label2" onClick={() => setResults(null)}>
              <X size={12} aria-hidden /> Hide results
            </button>
          </div>
        )}
        <div className="mt-2 grid grid-cols-2 gap-2">
          <Button icon={LocateFixed} onClick={useHere} disabled={busy === 'here'}>
            {busy === 'here' ? 'Locating…' : 'Where I am'}
          </Button>
          <Button
            icon={Link2}
            onClick={async () => {
              let text = '';
              try {
                text = await navigator.clipboard.readText();
              } catch {
                /* clipboard blocked */
              }
              const p = parseLatLng(text);
              if (p) {
                setLoc(p, '', 'link');
                toast('Pinned from the link you copied.');
              } else {
                setQ(text && text.length < 300 ? text : '');
                toast(isShortMapsLink(text) ? 'That short link hides the spot. Type the gym’s name instead.' : 'Copy a Maps link or coordinates first, or type the address above.');
              }
            }}
          >
            Paste link
          </Button>
        </div>
      </div>

      {loc && (
        <>
          <div>
            <p className="mb-1.5 text-foot font-semibold text-label2">Switch to this gym when I’m within</p>
            <div className="grid grid-cols-4 gap-1.5">
              {RADII.map((r) => (
                <Chip key={r} active={g.radius === r} onClick={() => setG({ ...g, radius: r })}>
                  {r} m
                </Chip>
              ))}
            </div>
            <p className="mt-1 text-cap text-label3">Used when “Pick my gym by location” is on. Bigger helps in malls and big buildings.</p>
          </div>
          <Button
            full
            icon={Trash2}
            className="text-flare"
            onClick={() => {
              setG({ ...g, location: null });
              toast('Location removed. Tap Save to keep it that way.');
            }}
          >
            Remove location
          </Button>
        </>
      )}
    </div>
  );
}

// Small OpenStreetMap view: tap to move the pin, + and − to zoom. The ring
// shows how close you need to be for the gym to be picked automatically.
function MapPicker({ point, radius, onPick }) {
  const box = useRef(null);
  const [w, setW] = useState(340);
  const [z, setZ] = useState(16);
  const [failed, setFailed] = useState(0);
  const H = 200;
  useEffect(() => {
    const el = box.current;
    if (!el) return undefined;
    const set = () => setW(el.clientWidth || 340);
    set();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(set);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const c = worldPx(point, z);
  const x0 = c.x - w / 2;
  const y0 = c.y - H / 2;
  const n = 2 ** z;
  const tiles = [];
  for (let tx = Math.floor(x0 / TILE); tx <= Math.floor((x0 + w) / TILE); tx++) {
    for (let ty = Math.floor(y0 / TILE); ty <= Math.floor((y0 + H) / TILE); ty++) {
      if (ty < 0 || ty >= n) continue;
      tiles.push({ key: `${z}/${tx}/${ty}`, src: tileUrl(((tx % n) + n) % n, ty, z), left: tx * TILE - x0, top: ty * TILE - y0 });
    }
  }
  const rPx = radius / metersPerPx(point.lat, z);

  const tap = (ev) => {
    const r = box.current.getBoundingClientRect();
    const p = fromWorldPx(x0 + (ev.clientX - r.left), y0 + (ev.clientY - r.top), z);
    if (p) {
      haptic();
      onPick(p);
    }
  };

  return (
    <div ref={box} data-no-sheet-drag data-no-pull className="relative w-full overflow-hidden rounded-[20px] border border-white/10 bg-[#24242a]" style={{ height: H, backgroundImage: 'linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px)', backgroundSize: '32px 32px' }}>
      <div className="absolute inset-0" onClick={tap} role="button" tabIndex={-1} aria-label="Map. Tap to move the pin.">
        {tiles.map((t) => (
          <img
            key={t.key}
            src={t.src}
            alt=""
            draggable={false}
            loading="lazy"
            referrerPolicy="strict-origin-when-cross-origin"
            className="pointer-events-none absolute max-w-none select-none"
            style={{ left: t.left, top: t.top, width: TILE, height: TILE, filter: 'grayscale(0.35) brightness(0.8) contrast(1.05)' }}
            onError={(ev) => {
              ev.currentTarget.style.visibility = 'hidden';
              setFailed((f) => f + 1);
            }}
          />
        ))}
        {rPx > 6 && rPx < 2000 && <span className="pointer-events-none absolute rounded-full border-2 border-signal/70 bg-signal/10" style={{ left: w / 2 - rPx, top: H / 2 - rPx, width: rPx * 2, height: rPx * 2 }} aria-hidden />}
        <span className="pointer-events-none absolute" style={{ left: w / 2 - 14, top: H / 2 - 32 }} aria-hidden>
          <svg width="28" height="34" viewBox="0 0 28 34">
            <path d="M14 33 C14 33 2 20 2 12.5 A12 12 0 0 1 26 12.5 C26 20 14 33 14 33 Z" fill="#FF453A" stroke="#fff" strokeWidth="2" />
            <circle cx="14" cy="12.5" r="4.5" fill="#fff" />
          </svg>
        </span>
      </div>
      {failed > 0 && tiles.length && failed >= tiles.length && (
        <p className="pointer-events-none absolute bottom-7 left-3 right-14 text-cap text-label2">Map needs a connection. The pin still works.</p>
      )}
      <div className="absolute right-2 top-2 flex flex-col overflow-hidden rounded-xl bg-black/60 backdrop-blur">
        <button type="button" className="grid h-10 w-10 place-items-center active:bg-white/10" onClick={() => setZ((v) => Math.min(19, v + 1))} aria-label="Zoom in">
          <Plus size={18} aria-hidden />
        </button>
        <button type="button" className="grid h-10 w-10 place-items-center border-t border-white/10 active:bg-white/10" onClick={() => setZ((v) => Math.max(12, v - 1))} aria-label="Zoom out">
          <Minus size={18} aria-hidden />
        </button>
      </div>
      <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" className="absolute bottom-0 right-0 rounded-tl-lg bg-black/60 px-1.5 py-0.5 text-[10px] text-label2">
        © OpenStreetMap
      </a>
    </div>
  );
}

// Called when Train opens: switch to the nearest saved gym within its radius.
export function autoPickGym(state, updateMasterState) {
  if (!state.settings.autoGym || !navigator.geolocation) return;
  const withLoc = state.gyms.filter((g) => g.location && Number.isFinite(g.location.lat));
  if (!withLoc.length) return;
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const here = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      const best = withLoc
        .map((g) => ({ g, d: distanceM(here, g.location) }))
        .filter((x) => x.d < (x.g.radius || 400) + Math.min(pos.coords.accuracy || 0, 150))
        .sort((a, b) => a.d - b.d)[0];
      if (best && best.g.id !== state.activeGymId) {
        updateMasterState((d) => {
          d.activeGymId = best.g.id;
        });
        toast(`You’re at ${best.g.name}. Workouts now use its equipment.`);
      }
    },
    () => {},
    { timeout: 8000, maximumAge: 120000 },
  );
}
