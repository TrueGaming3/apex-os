import React, { useMemo, useState } from 'react';
import { HeartPulse, RefreshCw, Pencil } from 'lucide-react';
import { useStore, getDay, ensureDay } from '../../state/store.jsx';
import { Card, CardHeader, Ring, Stat, Sheet, Field, NumInput, Button, IconBtn, ProgressBar, toast } from '../../components/ui.jsx';
import { readiness } from '../../state/derive.js';
import { fmt, todayKey } from '../../lib/util.js';
import { runHealthShortcut } from '../../lib/health.js';

const ringColor = (s) => (s >= 80 ? '#30D158' : s >= 60 ? '#0A84FF' : s >= 40 ? '#FF9F0A' : '#FF453A');

export function ReadinessCard() {
  const { state, updateMasterState } = useStore();
  const today = todayKey();
  const day = getDay(state, today);
  const r = useMemo(() => readiness(state, today), [state, today]);
  const [sheet, setSheet] = useState(null);
  const [draft, setDraft] = useState({});

  const openEdit = () => {
    setDraft({ weight: day.weight, sleep: day.sleep, steps: day.steps, activeCal: day.activeCal });
    setSheet('edit');
  };
  const saveEdit = () => {
    updateMasterState((d) => {
      const x = ensureDay(d, today);
      if (draft.steps !== x.steps) x.stepsFinal = true;
      Object.assign(x, draft);
    });
    setSheet(null);
    toast('Saved for today');
  };

  const synced = day.synced?.source;

  return (
    <Card>
      <CardHeader
        icon={HeartPulse}
        tone="text-flare"
        title="Readiness"
        sub={synced ? `Synced from ${synced}` : 'Synced or typed in'}
        action={<IconBtn icon={Pencil} label="Edit today’s body stats" onClick={openEdit} />}
      />
      <div className="flex items-center gap-4">
        <button type="button" onClick={() => setSheet('why')} className="rounded-full active:scale-[0.97]" aria-label={`Readiness ${r.score} percent. Show how it is calculated.`}>
          <Ring value={r.score / 100} size={124} stroke={13} color={ringColor(r.score)}>
            <div>
              <div className="font-round text-[38px] font-bold leading-none tabular-nums">{r.score}</div>
              <div className="mt-0.5 text-cap text-label2">of 100</div>
            </div>
          </Ring>
        </button>
        <div className="min-w-0 flex-1">
          <p className="text-headline" style={{ color: ringColor(r.score) }}>
            {r.label}
          </p>
          <p className="mt-1 text-foot text-label2">{r.parts.some((p) => p.missing) ? `Based on ${r.parts.filter((p) => !p.missing).map((p) => p.label.toLowerCase()).join(', ')}. Missing numbers are left out, not guessed.` : 'Based on sleep, recovery, how you feel and yesterday’s load.'}</p>
          <Button size="sm" variant="glass" icon={RefreshCw} className="mt-2" onClick={runHealthShortcut}>
            Sync from Health
          </Button>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <Stat label="Morning weight" value={day.weight != null ? fmt(day.weight, 1) : '–'} unit={day.weight != null ? 'lbs' : ''} onClick={openEdit} />
        <Stat label="Sleep" value={day.sleep != null ? fmt(day.sleep, 1) : '–'} unit={day.sleep != null ? 'hrs' : ''} onClick={openEdit} />
        <Stat label="Steps" value={day.steps != null ? fmt(day.steps) : '–'} sub={day.steps != null ? `${Math.round((day.steps / (state.profile.stepGoal || 10000)) * 100)}% of ${fmt(state.profile.stepGoal || 10000)}` : null} onClick={openEdit} />
        <Stat label="Active calories" value={day.activeCal != null ? fmt(day.activeCal) : '–'} unit={day.activeCal != null ? 'kcal' : ''} onClick={openEdit} />
      </div>

      <Sheet open={sheet === 'edit'} onClose={() => setSheet(null)} title="Today’s body stats" footer={<Button variant="primary" full onClick={saveEdit}>Save</Button>}>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Morning weight">
            <NumInput value={draft.weight} onChange={(v) => setDraft((x) => ({ ...x, weight: v }))} suffix="lbs" placeholder="0" />
          </Field>
          <Field label="Sleep">
            <NumInput value={draft.sleep} onChange={(v) => setDraft((x) => ({ ...x, sleep: v }))} suffix="hrs" placeholder="0" />
          </Field>
          <Field label="Steps">
            <NumInput value={draft.steps} onChange={(v) => setDraft((x) => ({ ...x, steps: v == null ? null : Math.round(v) }))} placeholder="0" />
          </Field>
          <Field label="Active calories">
            <NumInput value={draft.activeCal} onChange={(v) => setDraft((x) => ({ ...x, activeCal: v == null ? null : Math.round(v) }))} suffix="kcal" placeholder="0" />
          </Field>
        </div>
        <p className="mt-4 text-foot text-label2">These fill in automatically when your Health shortcut runs. Set it up in Settings (gear on Home) &rsaquo; Apple Health.</p>
      </Sheet>

      <Sheet open={sheet === 'why'} onClose={() => setSheet(null)} title="How readiness is calculated">
        <div className="space-y-2">
          {r.parts.map((p) => (
            <div key={p.label} className="rounded-2xl bg-pill p-3">
              <div className="mb-1.5 flex justify-between text-sub">
                <span className="font-semibold">{p.label}</span>
                <span className="font-round tabular-nums">{p.missing ? 'Not counted' : `${p.pts} / ${p.max}`}</span>
              </div>
              <ProgressBar value={p.pts} max={p.max} color={p.missing ? 'rgba(235,235,245,0.4)' : '#0A84FF'} height={6} label={p.label} />
              <p className="mt-1.5 text-foot text-label2">{p.note}</p>
            </div>
          ))}
          <p className="pt-2 text-foot text-label3">Parts you haven&rsquo;t logged are left out and the rest is scaled to 100. 80+ ready to push, 60–79 good to train, 40–59 go moderate, under 40 prioritize recovery. This is a training guide, not medical advice.</p>
        </div>
      </Sheet>
    </Card>
  );
}
