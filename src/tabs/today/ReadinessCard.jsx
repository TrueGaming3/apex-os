import React, { useMemo, useState } from 'react';
import { HeartPulse, RefreshCw, ClipboardPaste, Pencil, Footprints, Check } from 'lucide-react';
import { useStore, getDay, ensureDay } from '../../state/store.jsx';
import { Card, CardHeader, Ring, Stat, Sheet, Field, NumInput, Button, IconBtn, ProgressBar, toast } from '../../components/ui.jsx';
import { readiness, stepsIssue } from '../../state/derive.js';
import { fmt, todayKey } from '../../lib/util.js';
import { runHealthShortcut, openHealthShortcut } from '../../lib/health.js';
import { pasteHealth } from '../../lib/healthPaste.js';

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
    // Typing a real total that's well under the synced one means the Health
    // shortcut counts steps wrong. Remember it so APEX can show the fix.
    const synced = day.stepsAt && !day.stepsManual ? day.steps : null;
    const typed = draft.steps;
    const ratio = synced && typed > 0 && typed < synced ? Math.round((synced / typed) * 100) / 100 : null;
    const at = new Date().toISOString();
    updateMasterState((d) => {
      const x = ensureDay(d, today);
      if (draft.steps !== x.steps) {
        x.stepsFinal = true;
        x.stepsManual = true;
      }
      Object.assign(x, draft);
      if (ratio >= 1.25) d.settings.stepsCheck = { ...(d.settings.stepsCheck || {}), synced, real: typed, ratio, at };
    });
    setSheet(null);
    toast(ratio >= 1.25 ? 'Saved. Your Health shortcut is counting steps too high: the fix is on this card.' : 'Saved for today');
  };
  const issue = useMemo(() => stepsIssue(state), [state]);
  const markFixed = () => {
    updateMasterState((d) => {
      d.settings.stepsCheck = { ...(d.settings.stepsCheck || {}), fixedAt: new Date().toISOString() };
    });
    toast('Nice. Steps count toward readiness again from your next sync.');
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
          <div className="mt-2 flex flex-wrap gap-2">
            <Button size="sm" variant="glass" icon={RefreshCw} onClick={runHealthShortcut}>
              Sync from Health
            </Button>
            <Button size="sm" variant="glass" icon={ClipboardPaste} onClick={() => pasteHealth(() => state, updateMasterState)}>
              Paste
            </Button>
          </div>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2">
        <Stat label="Morning weight" value={day.weight != null ? fmt(day.weight, 1) : '–'} unit={day.weight != null ? 'lbs' : ''} onClick={openEdit} />
        <Stat label="Sleep" value={day.sleep != null ? fmt(day.sleep, 1) : '–'} unit={day.sleep != null ? 'hrs' : ''} onClick={openEdit} />
        <Stat label="Steps" value={day.steps != null ? fmt(day.steps) : '–'} sub={day.steps != null ? (issue && !day.stepsManual ? 'Coming in too high' : `${Math.round((day.steps / (state.profile.stepGoal || 10000)) * 100)}% of ${fmt(state.profile.stepGoal || 10000)}`) : null} onClick={openEdit} />
        <Stat label="Active calories" value={day.activeCal != null ? fmt(day.activeCal) : '–'} unit={day.activeCal != null ? 'kcal' : ''} onClick={openEdit} />
      </div>

      {issue && <StepsFix issue={issue} onFixed={markFixed} />}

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
        <p className="mt-4 text-foot text-label2">Steps look wrong? Type the number your Health app shows and APEX will check your shortcut.</p>
        <p className="mt-2 text-foot text-label2">These fill in automatically when your Health shortcut runs. Set it up in Settings (gear on Home) &rsaquo; Apple Health.</p>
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

// Shown when synced steps look wrong (derive.js stepsIssue): what happened and
// the one change in the shortcut that fixes it for good.
function StepsFix({ issue, onFixed }) {
  const double = issue.kind === 'double';
  return (
    <div className="mt-4 rounded-2xl border border-[#FF9F0A]/40 bg-[#FF9F0A]/10 p-3.5" role="status">
      <p className="flex items-center gap-2 text-headline">
        <Footprints size={17} className="shrink-0 text-ember" aria-hidden />
        Your steps are coming in too high
      </p>
      <p className="mt-1 text-foot text-label2">
        {double
          ? `Your Health shortcut adds up steps from your iPhone and your Apple Watch, so one walk counts twice (about ${issue.ratio}× too high).`
          : 'Your Health shortcut grabs the last 24 hours, so a morning sync still counts yesterday’s steps.'}{' '}
        Readiness leaves synced steps out until it&rsquo;s fixed, so your score stays honest. One change fixes it for good:
      </p>
      <ol className="mt-2 list-decimal space-y-1 pl-5 text-foot">
        <li>Tap <b>Open the shortcut</b> below.</li>
        {double ? (
          <>
            <li>In the <b>Find Health Samples</b> action for <b>Steps</b>, tap <b>Show More</b>.</li>
            <li>Set <b>Group By</b> to <b>Day</b>. If there&rsquo;s a second Steps action (yesterday&rsquo;s steps), do the same there.</li>
          </>
        ) : (
          <li>In the <b>Find Health Samples</b> action for <b>Steps</b>, tap the date filter and pick <b>Start Date is today</b>.</li>
        )}
        <li>Come back and tap <b>I fixed it</b>.</li>
      </ol>
      <div className="mt-3 flex gap-2">
        <Button size="sm" variant="glass" onClick={openHealthShortcut}>
          Open the shortcut
        </Button>
        <Button size="sm" variant="primary" icon={Check} onClick={onFixed}>
          I fixed it
        </Button>
      </div>
    </div>
  );
}
