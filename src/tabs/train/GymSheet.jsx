import React, { useEffect, useState } from 'react';
import { Building2, Check, Pencil, Plus, Trash2, MapPin, LocateFixed } from 'lucide-react';
import { useStore } from '../../state/store.jsx';
import { Sheet, Button, IconBtn, Field, TextInput, NumInput, Toggle, Chip, Row, confirmAsk, toast, cx } from '../../components/ui.jsx';
import { EQUIPMENT, GYM_PRESETS, makeGym, distanceM } from '../../data/gyms.js';

const PLATE_CHOICES = [55, 45, 35, 25, 10, 5, 2.5, 1.25];

export function GymSheet({ open, onClose }) {
  const { state, updateMasterState } = useStore();
  const [edit, setEdit] = useState(null);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState('');

  const add = (presetKey) => {
    const g = makeGym(name.trim() || GYM_PRESETS[presetKey].label, GYM_PRESETS[presetKey]);
    updateMasterState((d) => {
      d.gyms.push(g);
      d.activeGymId = g.id;
    });
    setAdding(false);
    setName('');
    onClose();
    toast(`Switched to ${g.name}. Workouts now use its equipment.`);
  };

  return (
    <>
      <Sheet open={open && !edit} onClose={onClose} title="Your gyms">
        <div className="space-y-2">
          {state.gyms.map((g) => {
            const on = g.id === state.activeGymId;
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
                  className="flex min-h-[60px] flex-1 items-center gap-3 px-3 text-left"
                >
                  <span className={cx('grid h-9 w-9 place-items-center rounded-full', on ? 'bg-signal text-white' : 'bg-white/10 text-label2')}>{on ? <Check size={18} aria-hidden /> : <Building2 size={17} aria-hidden />}</span>
                  <span className="min-w-0">
                    <span className="block truncate text-body font-semibold">{g.name}</span>
                    <span className="block text-cap text-label2">
                      {g.equipment.length} pieces of equipment{g.location ? ', location saved' : ''}
                    </span>
                  </span>
                </button>
                <IconBtn icon={Pencil} label={`Edit ${g.name}`} filled={false} onClick={() => setEdit(g)} />
              </div>
            );
          })}
        </div>

        {adding ? (
          <div className="mt-4 space-y-3 rounded-[20px] bg-pill p-3">
            <Field label="Gym name">
              <TextInput value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Work gym" />
            </Field>
            <p className="text-foot text-label2">Start from a preset, then fine-tune the equipment.</p>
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
            <p className="text-cap text-label2">Uses your location when you open Train. Save a location on each gym first.</p>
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
      <GymEditor gym={edit} onClose={() => setEdit(null)} />
    </>
  );
}

function GymEditor({ gym, onClose }) {
  const { state, updateMasterState } = useStore();
  const [g, setG] = useState(null);
  const [locating, setLocating] = useState(false);
  useEffect(() => setG(gym ? structuredClone(gym) : null), [gym]);
  if (!gym || !g) return <Sheet open={false} onClose={onClose} title="" />;

  const toggleEq = (id) => setG({ ...g, equipment: g.equipment.includes(id) ? g.equipment.filter((x) => x !== id) : [...g.equipment, id] });
  const groups = [...new Set(EQUIPMENT.map((e) => e.group))];

  const save = () => {
    updateMasterState((d) => {
      const i = d.gyms.findIndex((x) => x.id === g.id);
      if (i >= 0) d.gyms[i] = { ...g, name: g.name.trim() || 'Gym' };
    });
    toast('Gym saved');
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
  const saveLocation = () => {
    if (!navigator.geolocation) {
      toast('Location isn’t available in this browser.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        setG((x) => ({ ...x, location: { lat: pos.coords.latitude, lng: pos.coords.longitude } }));
        toast('Location saved for this gym. Tap Save.');
      },
      () => {
        setLocating(false);
        toast('Couldn’t get your location. Allow location for APEX OS in iPhone settings.');
      },
      { enableHighAccuracy: true, timeout: 12000 },
    );
  };

  return (
    <Sheet
      open
      onClose={onClose}
      title="Edit gym"
      footer={
        <div className="flex gap-3">
          <IconBtn icon={Trash2} label="Delete gym" tone="text-flare" onClick={remove} />
          <Button variant="primary" full onClick={save}>
            Save gym
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <Field label="Name">
          <TextInput value={g.name} onChange={(e) => setG({ ...g, name: e.target.value })} />
        </Field>
        <div className="flex flex-wrap gap-1.5">
          {Object.values(GYM_PRESETS).map((p) => (
            <Chip key={p.key} onClick={() => setG({ ...g, preset: p.key, equipment: [...p.equipment], dbMax: p.dbMax, dbStep: p.dbStep })} active={g.preset === p.key}>
              {p.label}
            </Chip>
          ))}
        </div>
        {groups.map((grp) => (
          <div key={grp}>
            <p className="mb-1.5 text-foot font-semibold text-label2">{grp}</p>
            <div className="flex flex-wrap gap-1.5">
              {EQUIPMENT.filter((e) => e.group === grp).map((e) => (
                <Chip key={e.id} tone="vital" active={g.equipment.includes(e.id)} onClick={() => toggleEq(e.id)}>
                  {e.label}
                </Chip>
              ))}
            </div>
          </div>
        ))}
        <div className="grid grid-cols-3 gap-2">
          <Field label="Heaviest DB">
            <NumInput value={g.dbMax} onChange={(v) => setG({ ...g, dbMax: v || 0 })} suffix="lb" />
          </Field>
          <Field label="DB jumps">
            <NumInput value={g.dbStep} onChange={(v) => setG({ ...g, dbStep: v || 5 })} suffix="lb" />
          </Field>
          <Field label="Bar">
            <NumInput value={g.barWeight} onChange={(v) => setG({ ...g, barWeight: v || 45 })} suffix="lb" />
          </Field>
        </div>
        <div>
          <p className="mb-1.5 text-foot font-semibold text-label2">Plates available</p>
          <div className="flex flex-wrap gap-1.5">
            {PLATE_CHOICES.map((p) => (
              <Chip key={p} tone="vital" active={g.plates.includes(p)} onClick={() => setG({ ...g, plates: g.plates.includes(p) ? g.plates.filter((x) => x !== p) : [...g.plates, p].sort((a, b) => b - a) })}>
                {p}
              </Chip>
            ))}
          </div>
        </div>
        <Field label="Machine weight jumps">
          <NumInput value={g.machineStep} onChange={(v) => setG({ ...g, machineStep: v || 5 })} suffix="lb" />
        </Field>
        <Row>
          <MapPin size={18} className="text-label2" aria-hidden />
          <span className="flex-1 text-sub">{g.location ? 'Location saved' : 'No location saved'}</span>
          <Button size="sm" icon={LocateFixed} onClick={saveLocation} disabled={locating}>
            {locating ? 'Locating…' : 'Use current location'}
          </Button>
        </Row>
      </div>
    </Sheet>
  );
}

// Called when Train opens: switch to the nearest saved gym within 400 m.
export function autoPickGym(state, updateMasterState) {
  if (!state.settings.autoGym || !navigator.geolocation) return;
  const withLoc = state.gyms.filter((g) => g.location);
  if (!withLoc.length) return;
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      const here = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      const best = withLoc.map((g) => ({ g, d: distanceM(here, g.location) })).sort((a, b) => a.d - b.d)[0];
      if (best && best.d < 400 && best.g.id !== state.activeGymId) {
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
