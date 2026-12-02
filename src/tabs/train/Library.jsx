import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Search, Star, Ban, Plus, Video, ExternalLink, SkipForward, Trophy, Check } from 'lucide-react';
import { useStore } from '../../state/store.jsx';
import { Sheet, Button, IconBtn, Field, TextInput, TextArea, Toggle, Chip, Segmented, Empty, Select, toast, cx } from '../../components/ui.jsx';
import { Mannequin } from '../../components/Mannequin.jsx';
import { TargetMap } from '../../components/BodyMap.jsx';
import { DETAIL, detailFor } from '../../lib/muscles.js';
import { LineChart } from '../../components/charts.jsx';
import { MUSCLES, allExercises, getExercise, isAvailable } from '../../data/exercises.js';
import { EQUIPMENT, EQUIPMENT_GROUPS } from '../../data/gyms.js';
import { howTo } from '../../data/howto.js';
import { bestStats, e1rm, exerciseHistory } from '../../state/derive.js';
import { activeGym } from '../../lib/workout.js';
import { findExerciseVideo } from '../../lib/claude.js';
import { fmt, fmtDay, uid } from '../../lib/util.js';

const MUSCLE_KEYS = Object.keys(MUSCLES);

export function equipLabel(ex) {
  if (!ex.equip.length) return 'No equipment';
  return ex.equip.map((g) => g.map((id) => EQUIPMENT.find((e) => e.id === id)?.label || id).join(' or ')).join(' + ');
}

// ---------- library / picker ----------

export function LibrarySheet({ open, onClose, onPick, title = 'Exercise library' }) {
  const { state } = useStore();
  const [q, setQ] = useState('');
  const [muscle, setMuscle] = useState('all');
  const [onlyGym, setOnlyGym] = useState(true);
  const [detail, setDetail] = useState(null);
  const [custom, setCustom] = useState(false);
  const gym = activeGym(state);
  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return allExercises(state.customExercises)
      .filter((e) => (muscle === 'all' ? true : muscle === 'cardio' ? e.mode === 'cardio' : e.primary.includes(muscle)))
      .filter((e) => !onlyGym || isAvailable(e, gym))
      .filter((e) => !needle || e.name.toLowerCase().includes(needle) || e.primary.some((m) => m.includes(needle)))
      .sort((a, b) => Number(!!state.exPrefs[b.id]?.fav) - Number(!!state.exPrefs[a.id]?.fav) || b.rank - a.rank || a.name.localeCompare(b.name));
  }, [state.customExercises, state.exPrefs, muscle, onlyGym, q, gym]);

  return (
    <>
      <Sheet open={open && !detail && !custom} onClose={onClose} title={title}>
        <div className="sticky top-0 z-10 -mx-5 space-y-2 bg-[rgba(20,20,26,0.92)] px-5 pb-2">
          <div className="relative">
            <Search size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-label3" aria-hidden />
            <TextInput value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search 220+ exercises" className="pl-11" />
          </div>
          <div className="no-scrollbar -mx-5 flex gap-1.5 overflow-x-auto px-5">
            {['all', ...MUSCLE_KEYS, 'cardio'].map((m) => (
              <Chip key={m} active={muscle === m} onClick={() => setMuscle(m)} className="shrink-0">
                {m === 'all' ? 'All' : m === 'cardio' ? 'Cardio' : MUSCLES[m].label}
              </Chip>
            ))}
          </div>
          <div className="flex items-center justify-between">
            <span className="text-foot text-label2">
              {list.length} exercises {onlyGym ? `at ${gym.name}` : 'total'}
            </span>
            <label className="flex items-center gap-1 text-foot text-label2">
              Only my gym
              <Toggle checked={onlyGym} onChange={setOnlyGym} label="Only show exercises my gym can do" />
            </label>
          </div>
        </div>
        <ul className="space-y-1.5">
          {list.map((e) => (
            <li key={e.id} className="flex items-center gap-1 rounded-2xl bg-pill pr-1">
              <button type="button" className="min-h-[56px] min-w-0 flex-1 py-2 pl-3.5 text-left" onClick={() => (onPick ? onPick(e) : setDetail(e))}>
                <span className="flex items-center gap-1.5 text-sub font-semibold">
                  {state.exPrefs[e.id]?.fav && <Star size={13} className="shrink-0 text-ember" fill="#FF9F0A" aria-label="Favorite" />}
                  <span className="truncate">{e.name}</span>
                </span>
                <span className="block truncate text-cap text-label2">
                  {e.primary.map((m) => MUSCLES[m]?.label).join(', ')} {e.custom ? '(custom)' : ''}
                </span>
              </button>
              {onPick && <IconBtn icon={Video} label={`About ${e.name}`} filled={false} size={16} tone="text-label2" onClick={() => setDetail(e)} />}
            </li>
          ))}
        </ul>
        {!list.length && <Empty icon={Search} title="No matches" text="Try another muscle or turn off “Only my gym”." />}
        <Button full icon={Plus} className="mt-3" onClick={() => setCustom(true)}>
          Create a custom exercise
        </Button>
      </Sheet>
      <ExerciseSheet ex={detail} onClose={() => setDetail(null)} onPick={onPick ? (e) => { setDetail(null); onPick(e); } : null} />
      <CustomExerciseSheet open={custom} onClose={() => setCustom(false)} />
    </>
  );
}

// ---------- detail ----------

export function ExerciseSheet({ ex, onClose, onPick }) {
  const { state, updateMasterState } = useStore();
  const [tab, setTab] = useState('how');
  useEffect(() => setTab('how'), [ex]);
  if (!ex) return <Sheet open={false} onClose={onClose} title="" />;
  const prefs = state.exPrefs[ex.id] || {};
  const setPref = (patch) =>
    updateMasterState((d) => {
      d.exPrefs[ex.id] = { ...(d.exPrefs[ex.id] || {}), ...patch };
    });
  const h = howTo(ex);
  const hist = exerciseHistory(state, ex.id);
  const best = bestStats(hist);
  const trend = [...hist].reverse().map((s) => ({ label: fmtDay(s.date, { short: true }), y: Math.round(Math.max(...s.sets.map((x) => e1rm(Number(x.weight), Number(x.reps))))) }));

  return (
    <Sheet open onClose={onClose} title={ex.name} footer={onPick ? <Button variant="primary" full onClick={() => onPick(ex)}>Add to workout</Button> : null}>
      <div className="space-y-4">
        <div className="flex flex-wrap gap-1.5">
          {ex.primary.map((m) => (
            <span key={m} className="rounded-full bg-ember/20 px-2.5 py-1 text-cap font-semibold text-ember">
              {MUSCLES[m]?.label}
            </span>
          ))}
          {ex.secondary.map((m) => (
            <span key={m} className="rounded-full bg-signal/20 px-2.5 py-1 text-cap font-semibold text-[#64B5FF]">
              {MUSCLES[m]?.label}
            </span>
          ))}
          <span className="rounded-full bg-pill px-2.5 py-1 text-cap text-label2">{equipLabel(ex)}</span>
        </div>

        <div className="rounded-[20px] bg-pill p-2">
          <Mannequin ex={ex} />
        </div>

        <div className="rounded-[20px] bg-pill p-3">
          <p className="mb-2 text-foot font-semibold text-label2">Muscles it works</p>
          <TargetMap work={detailFor(ex)} height={150} />
          <p className="mt-2 text-cap text-label2">
            {detailFor(ex)
              .sort((a, b) => b.w - a.w)
              .map(({ m, w }) => `${DETAIL[m].label}${w >= 1 ? '' : ' (helper)'}`)
              .join(', ')}
          </p>
        </div>

        <Segmented
          label="Exercise details"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'how', label: 'How to' },
            { value: 'video', label: 'Video' },
            { value: 'stats', label: 'Progress' },
            { value: 'prefs', label: 'Settings' },
          ]}
        />

        {tab === 'how' && (
          <div className="space-y-3">
            {h.setup && (
              <div>
                <p className="mb-1 text-foot font-semibold text-label2">Setup</p>
                <p className="text-sub">{h.setup}</p>
              </div>
            )}
            <div>
              <p className="mb-1 text-foot font-semibold text-label2">Steps</p>
              <ol className="space-y-1.5">
                {h.steps.map((s, i) => (
                  <li key={i} className="flex gap-2.5 text-sub">
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-signal/20 font-round text-cap font-bold text-signal">{i + 1}</span>
                    <span>{s}</span>
                  </li>
                ))}
              </ol>
            </div>
            <div>
              <p className="mb-1 text-foot font-semibold text-label2">Cues</p>
              <ul className="space-y-1">
                {h.cues.map((c, i) => (
                  <li key={i} className="flex gap-2 text-sub">
                    <Check size={16} className="mt-0.5 shrink-0 text-vital" aria-hidden />
                    {c}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="mb-1 text-foot font-semibold text-label2">Avoid</p>
              <ul className="space-y-1">
                {h.mistakes.map((c, i) => (
                  <li key={i} className="flex gap-2 text-sub">
                    <Ban size={15} className="mt-0.5 shrink-0 text-flare" aria-hidden />
                    {c}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {tab === 'video' && <VideoPanel ex={ex} />}

        {tab === 'stats' &&
          (hist.length ? (
            <div className="space-y-3">
              <div className="grid grid-cols-3 gap-2">
                <MiniStat label="Heaviest" value={fmt(best.maxW)} unit="lb" />
                <MiniStat label="Best est. max" value={fmt(best.bestE)} unit="lb" />
                <MiniStat label="Best set" value={fmt(best.bestVol)} unit="lb" />
              </div>
              {trend.length > 1 && (
                <div className="rounded-[20px] bg-pill p-3">
                  <p className="mb-1 text-foot font-semibold text-label2">Estimated 1-rep max</p>
                  <LineChart data={trend} color="#FF9F0A" label={`Estimated max trend for ${ex.name}`} yFmt={(v) => fmt(v)} />
                </div>
              )}
              <ul className="space-y-1.5">
                {hist.slice(0, 8).map((s) => (
                  <li key={s.workoutId} className="rounded-2xl bg-pill px-3 py-2">
                    <p className="text-cap text-label2">{fmtDay(s.date)}</p>
                    <p className="font-round text-sub tabular-nums">{s.sets.map((x) => (x.seconds ? `${x.seconds}s` : Number(x.weight) ? `${x.weight}×${x.reps}` : `${x.reps} reps`)).join('   ')}</p>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <Empty icon={Trophy} title="No history yet" text="Log this exercise once and your records and trend show up here." />
          ))}

        {tab === 'prefs' && (
          <div className="space-y-2">
            <div className="flex items-center justify-between rounded-2xl bg-pill pl-4">
              <span className="text-body">Favorite</span>
              <Toggle checked={!!prefs.fav} onChange={(v) => setPref({ fav: v, excluded: v ? false : prefs.excluded })} label="Favorite" />
            </div>
            <div className="flex items-center justify-between rounded-2xl bg-pill pl-4">
              <div className="py-2">
                <p className="text-body">Never suggest</p>
                <p className="text-cap text-label2">For injuries, dislikes or missing equipment</p>
              </div>
              <Toggle checked={!!prefs.excluded} onChange={(v) => setPref({ excluded: v, fav: v ? false : prefs.fav })} label="Never suggest" />
            </div>
            <div className="rounded-2xl bg-pill p-3">
              <p className="mb-2 text-foot text-label2">How often to suggest it</p>
              <Segmented
                label="Suggestion frequency"
                value={String(prefs.freq || 0)}
                onChange={(v) => setPref({ freq: Number(v) })}
                options={[
                  { value: '-1', label: 'Less' },
                  { value: '0', label: 'Normal' },
                  { value: '1', label: 'More' },
                ]}
              />
            </div>
            <Field label="Rest between sets">
              <Select
                value={String(prefs.restSec || '')}
                onChange={(v) => setPref({ restSec: v ? Number(v) : null })}
                options={[
                  { value: '', label: 'Based on my goal' },
                  { value: '60', label: '60 seconds' },
                  { value: '90', label: '90 seconds' },
                  { value: '120', label: '2 minutes' },
                  { value: '180', label: '3 minutes' },
                ]}
              />
            </Field>
            <Field label="Notes">
              <TextArea value={prefs.notes || ''} onChange={(e) => setPref({ notes: e.target.value })} placeholder="Seat height, grip, cues that work for you" />
            </Field>
          </div>
        )}
      </div>
    </Sheet>
  );
}

function MiniStat({ label, value, unit }) {
  return (
    <div className="rounded-2xl bg-pill px-3 py-2">
      <p className="text-cap text-label2">{label}</p>
      <p className="font-round text-[20px] font-bold tabular-nums">
        {value}
        <span className="ml-0.5 text-cap text-label2">{unit}</span>
      </p>
    </div>
  );
}

// ---------- video ----------

let ytReady = null;
function loadYT() {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (ytReady) return ytReady;
  ytReady = new Promise((resolve, reject) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prev?.();
      resolve(window.YT);
    };
    const s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    s.async = true;
    s.onerror = () => {
      ytReady = null;
      reject(new Error('YouTube could not load'));
    };
    document.head.appendChild(s);
  });
  return ytReady;
}

function YouTube({ videoId, onError }) {
  const host = useRef(null);
  useEffect(() => {
    let player;
    let cancelled = false;
    loadYT()
      .then((YT) => {
        if (cancelled || !host.current) return;
        const el = document.createElement('div');
        host.current.innerHTML = '';
        host.current.appendChild(el);
        player = new YT.Player(el, {
          host: 'https://www.youtube-nocookie.com',
          videoId,
          width: '100%',
          height: '100%',
          playerVars: { playsinline: 1, rel: 0, modestbranding: 1 },
          events: { onError: () => onError?.() },
        });
      })
      .catch(() => onError?.('load'));
    return () => {
      cancelled = true;
      try {
        player?.destroy();
      } catch {
        /* ignore */
      }
    };
  }, [videoId]); // eslint-disable-line react-hooks/exhaustive-deps
  return <div ref={host} className="aspect-video w-full overflow-hidden rounded-2xl bg-black [&>iframe]:h-full [&>iframe]:w-full" />;
}

function VideoPanel({ ex }) {
  const { state, updateMasterState } = useStore();
  const cache = state.videoCache[ex.id] || { videos: [], idx: 0, bad: [] };
  const current = cache.videos.filter((v) => !cache.bad.includes(v.videoId))[0];
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const searchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(`${ex.name} proper form`)}`;

  const find = async () => {
    setBusy(true);
    setErr('');
    try {
      const r = await findExerciseVideo({ apiKey: state.settings.apiKey, model: state.settings.model, exerciseName: ex.name, avoid: cache.bad });
      if (!r.videos.length) throw new Error('No playable videos found. Try again or search YouTube.');
      updateMasterState((d) => {
        const c = d.videoCache[ex.id] || { videos: [], idx: 0, bad: [] };
        const known = new Set(c.videos.map((v) => v.videoId));
        c.videos = [...c.videos, ...r.videos.filter((v) => !known.has(v.videoId))];
        d.videoCache[ex.id] = c;
      });
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };

  const markBad = (id) =>
    updateMasterState((d) => {
      const c = d.videoCache[ex.id];
      if (c && !c.bad.includes(id)) c.bad.push(id);
    });

  return (
    <div className="space-y-3">
      {current ? (
        <>
          <YouTube key={current.videoId} videoId={current.videoId} onError={() => markBad(current.videoId)} />
          <div className="flex items-center gap-2">
            <p className="min-w-0 flex-1 truncate text-foot text-label2">
              {current.title} {current.channel && `by ${current.channel}`}
            </p>
            <Button size="sm" icon={SkipForward} onClick={() => markBad(current.videoId)}>
              Another
            </Button>
          </div>
        </>
      ) : (
        <div className="rounded-[20px] bg-pill p-4 text-center">
          <Video size={26} className="mx-auto mb-2 text-label2" aria-hidden />
          <p className="text-sub">{state.settings.apiKey ? 'Find a short form video and play it right here.' : 'Add your API key in Settings and APEX OS will find a form video for each exercise.'}</p>
          {state.settings.apiKey && (
            <Button variant="primary" className="mt-3" onClick={find} disabled={busy}>
              {busy ? 'Searching…' : 'Find a form video'}
            </Button>
          )}
        </div>
      )}
      {current && cache.videos.filter((v) => !cache.bad.includes(v.videoId)).length <= 1 && state.settings.apiKey && (
        <Button full size="sm" onClick={find} disabled={busy}>
          {busy ? 'Searching…' : 'Find more videos'}
        </Button>
      )}
      {err && <p className="rounded-2xl bg-flare/10 p-3 text-foot text-flare">{err}</p>}
      <a href={searchUrl} target="_blank" rel="noreferrer" className="flex min-h-[44px] items-center justify-center gap-1.5 text-foot font-semibold text-signal">
        Search YouTube instead <ExternalLink size={14} aria-hidden />
      </a>
      <p className="text-center text-cap text-label3">Videos play from YouTube, which may set its own cookies.</p>
    </div>
  );
}

// ---------- custom exercise ----------

function CustomExerciseSheet({ open, onClose }) {
  const { updateMasterState } = useStore();
  const [f, setF] = useState({ name: '', primary: [], mode: 'weight', compound: false, equip: [] });
  useEffect(() => {
    if (open) setF({ name: '', primary: [], mode: 'weight', compound: false, equip: [] });
  }, [open]);
  const save = () => {
    if (!f.name.trim() || !f.primary.length) return;
    updateMasterState((d) => {
      d.customExercises.push({ id: `custom-${uid()}`, name: f.name.trim(), primary: f.primary, secondary: [], mode: f.mode, compound: f.compound, equip: f.equip, load: f.mode === 'weight' ? (f.equip.includes('dumbbells') ? 'db' : f.equip.includes('barbell') ? 'bar' : 'stack') : 'bw' });
    });
    toast(`${f.name.trim()} added to your library`);
    onClose();
  };
  return (
    <Sheet open={open} onClose={onClose} title="Custom exercise" footer={<Button variant="primary" full onClick={save} disabled={!f.name.trim() || !f.primary.length}>Save exercise</Button>}>
      <div className="space-y-4">
        <Field label="Name">
          <TextInput value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="e.g. Belt squat" />
        </Field>
        <div>
          <p className="mb-1.5 text-foot font-semibold text-label2">Main muscles</p>
          <div className="flex flex-wrap gap-1.5">
            {MUSCLE_KEYS.map((m) => (
              <Chip key={m} active={f.primary.includes(m)} onClick={() => setF({ ...f, primary: f.primary.includes(m) ? f.primary.filter((x) => x !== m) : [...f.primary, m] })}>
                {MUSCLES[m].label}
              </Chip>
            ))}
          </div>
        </div>
        <Segmented
          label="How you log it"
          value={f.mode}
          onChange={(v) => setF({ ...f, mode: v })}
          options={[
            { value: 'weight', label: 'Weight + reps' },
            { value: 'reps', label: 'Reps only' },
            { value: 'time', label: 'Time' },
            { value: 'cardio', label: 'Cardio' },
          ]}
        />
        <div className="flex items-center justify-between rounded-2xl bg-pill pl-4">
          <span className="text-body">Compound lift (multi-joint)</span>
          <Toggle checked={f.compound} onChange={(v) => setF({ ...f, compound: v })} label="Compound lift" />
        </div>
        <div>
          <p className="mb-1.5 text-foot font-semibold text-label2">Equipment needed</p>
          {EQUIPMENT_GROUPS.map((grp) => (
            <div key={grp} className="mb-2">
              <p className="mb-1 text-cap text-label3">{grp}</p>
              <div className="flex flex-wrap gap-1.5">
                {EQUIPMENT.filter((e) => e.group === grp).map((e) => (
                  <Chip key={e.id} tone="vital" active={f.equip.includes(e.id)} onClick={() => setF({ ...f, equip: f.equip.includes(e.id) ? f.equip.filter((x) => x !== e.id) : [...f.equip, e.id] })}>
                    {e.label}
                  </Chip>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </Sheet>
  );
}

export { getExercise };
