import React, { useMemo, useRef, useState } from 'react';
import { User, Bot, HeartPulse, Lock, Database, Info, Eye, EyeOff, Copy, Download, Upload, FlaskConical, History, Trash2, FileSpreadsheet, FileJson, Check, Delete } from 'lucide-react';
import { useStore, normalize, readSnapshots, suspendPersistence } from '../../state/store.jsx';
import { Card, CardHeader, Button, IconBtn, Field, TextInput, NumInput, Select, Segmented, Toggle, Sheet, confirmAsk, toast, cx } from '../../components/ui.jsx';
import { ACTIVITY_LEVELS, PHASES, STORAGE_KEY } from '../../state/defaults.js';
import { MODELS, testConnection } from '../../lib/claude.js';
import { healthShortcutURL, SHORTCUT_NAME } from '../../lib/health.js';
import { buildCSV } from '../../state/derive.js';
import { loadDemo, removeDemo } from '../../data/demo.js';
import { shareOrDownload, todayKey, isStandalone } from '../../lib/util.js';

export function SettingsSection() {
  return (
    <>
      <h2 className="px-1 pt-4 text-title">Settings</h2>
      <ProfileCard />
      <AICard />
      <HealthCard />
      <PrivacyCard />
      <VaultCard />
      <AboutCard />
    </>
  );
}

function ProfileCard() {
  const { state, updateMasterState } = useStore();
  const p = state.profile;
  const set = (patch) =>
    updateMasterState((d) => {
      Object.assign(d.profile, patch);
    });
  const ft = Math.floor((p.heightIn || 0) / 12);
  const inch = Math.round((p.heightIn || 0) - ft * 12);
  return (
    <Card>
      <CardHeader icon={User} tone="text-signal" title="Profile" sub="Used for calorie, macro and strength targets" />
      <div className="space-y-3">
        <Field label="First name (optional)">
          <TextInput value={p.name} onChange={(e) => set({ name: e.target.value })} placeholder="For the greeting" />
        </Field>
        <Segmented
          label="Sex for the calorie formula"
          value={p.sex}
          onChange={(v) => set({ sex: v })}
          options={[
            { value: 'male', label: 'Male' },
            { value: 'female', label: 'Female' },
          ]}
        />
        <div className="grid grid-cols-3 gap-2">
          <Field label="Age">
            <NumInput value={p.age} onChange={(v) => set({ age: v })} />
          </Field>
          <Field label="Height ft">
            <NumInput value={ft} onChange={(v) => set({ heightIn: (v || 0) * 12 + inch })} />
          </Field>
          <Field label="in">
            <NumInput value={inch} onChange={(v) => set({ heightIn: ft * 12 + (v || 0) })} />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Field label="Weight" hint="Your latest weigh-in overrides this">
            <NumInput value={p.weightLbs} onChange={(v) => set({ weightLbs: v })} suffix="lbs" />
          </Field>
          <Field label="Goal weight">
            <NumInput value={p.goalWeightLbs} onChange={(v) => set({ goalWeightLbs: v })} suffix="lbs" />
          </Field>
        </div>
        <Field label="Activity level">
          <Select value={p.activity} onChange={(v) => set({ activity: v })} options={Object.entries(ACTIVITY_LEVELS).map(([k, v]) => ({ value: k, label: v.label }))} />
        </Field>
        <Field label="Goal phase">
          <Select value={p.phase} onChange={(v) => set({ phase: v })} options={Object.entries(PHASES).map(([k, v]) => ({ value: k, label: `${v.label} (${v.note})` }))} />
        </Field>
        <div className="grid grid-cols-3 gap-2">
          <Field label="Step goal">
            <NumInput value={p.stepGoal} onChange={(v) => set({ stepGoal: v })} />
          </Field>
          <Field label="Protein/lb">
            <NumInput value={p.proteinPerLb} onChange={(v) => set({ proteinPerLb: v })} suffix="g" />
          </Field>
          <Field label="Sleep goal">
            <NumInput value={p.sleepGoal} onChange={(v) => set({ sleepGoal: v })} suffix="h" />
          </Field>
        </div>
      </div>
    </Card>
  );
}

function AICard() {
  const { state, updateMasterState } = useStore();
  const [show, setShow] = useState(false);
  const [test, setTest] = useState(null);
  const s = state.settings;
  const run = async () => {
    setTest({ busy: true });
    try {
      const r = await testConnection(s.apiKey, s.model);
      setTest({ ok: r.ok, msg: r.ok ? `Connected to ${MODELS.find((m) => m.id === s.model)?.label} in ${(r.ms / 1000).toFixed(1)}s` : 'Connected, but the reply looked off. Try again.' });
    } catch (e) {
      setTest({ ok: false, msg: e.message });
    }
  };
  return (
    <Card id="settings-ai">
      <CardHeader icon={Bot} tone="text-[#BF5AF2]" title="AI (Claude)" sub="Powers the food scanner, task breakdowns and video finder" />
      <div className="space-y-3">
        <Field label="Anthropic API key" hint="Stored only on this phone. Get one at console.anthropic.com and set a monthly spend limit there.">
          <div className="relative">
            <TextInput
              type={show ? 'text' : 'password'}
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              value={s.apiKey}
              onChange={(e) => {
                const v = e.target.value.trim();
                updateMasterState((d) => {
                  d.settings.apiKey = v;
                });
                setTest(null);
              }}
              placeholder="sk-ant-..."
              className="pr-12 font-mono"
            />
            <button type="button" aria-label={show ? 'Hide key' : 'Show key'} onClick={() => setShow((x) => !x)} className="absolute right-1 top-1/2 grid h-11 w-11 -translate-y-1/2 place-items-center text-label2">
              {show ? <EyeOff size={18} aria-hidden /> : <Eye size={18} aria-hidden />}
            </button>
          </div>
        </Field>
        <Segmented
          label="Model"
          value={s.model}
          onChange={(v) =>
            updateMasterState((d) => {
              d.settings.model = v;
            })
          }
          options={MODELS.map((m) => ({ value: m.id, label: m.label }))}
        />
        <p className="text-cap text-label2">{MODELS.find((m) => m.id === s.model)?.note}. Haiku costs a fraction of a cent per scan.</p>
        <Button full onClick={run} disabled={!s.apiKey || test?.busy}>
          {test?.busy ? 'Testing…' : 'Test connection'}
        </Button>
        {test && !test.busy && <p className={cx('rounded-2xl p-3 text-foot', test.ok ? 'bg-vital/10 text-vital' : 'bg-flare/10 text-flare')}>{test.msg}</p>}
      </div>
    </Card>
  );
}

function HealthCard() {
  const url = healthShortcutURL();
  const copy = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      toast('Copied');
    } catch {
      toast('Copy was blocked. Press and hold the text to copy it.');
    }
  };
  const standalone = isStandalone();
  return (
    <Card>
      <CardHeader icon={HeartPulse} tone="text-flare" title="Apple Health" sub="Pull steps, sleep, weight and active calories in automatically" />
      <p className="text-foot text-label2">Websites can&rsquo;t read Apple Health directly, so an iOS Shortcut hands the numbers to APEX OS. Set it up once.</p>
      <div className="mt-3 rounded-2xl bg-pill p-3">
        <p className="mb-1 text-cap text-label2">Your app link with every hook</p>
        <p className="break-all font-mono text-cap text-white">{url}</p>
        <Button size="sm" icon={Copy} className="mt-2" onClick={() => copy(url)}>
          Copy link
        </Button>
      </div>
      <ol className="mt-3 space-y-2 text-foot">
        {[
          `In the Shortcuts app, create a shortcut named “${SHORTCUT_NAME}”.`,
          'Add “Find Health Samples” for Steps (today), then “Calculate Statistics”: Sum.',
          'Repeat for Weight (latest 1 sample), Sleep (last night, asleep, total hours) and Active Energy (today, sum).',
          'Add a Text action: steps=[Steps]&weight=[Weight]&sleep=[Sleep]&active_cal=[Active Energy]',
          standalone
            ? 'You use APEX OS from the Home Screen, so end with “Copy to Clipboard”. Then tap Sync from Health on Today and tap Paste when you come back.'
            : 'End with “Open URLs”: your app link, then ? and the text. Add &autosave=1 to also copy your CSV backup.',
          'Optional: Automation › Time of Day › Daily, Run Immediately, so it runs on its own.',
        ].map((t, i) => (
          <li key={i} className="flex gap-2.5">
            <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-flare/15 font-round text-cap font-bold text-flare">{i + 1}</span>
            <span className="text-label2">{t}</span>
          </li>
        ))}
      </ol>
      <p className="mt-2 text-cap text-label3">Action names can differ slightly between iOS versions. Health data never leaves your phone.</p>
    </Card>
  );
}

function PrivacyCard() {
  const { state, updateMasterState } = useStore();
  const [setup, setSetup] = useState(false);
  const on = state.settings.pinEnabled && !!state.settings.pin;
  return (
    <Card>
      <CardHeader icon={Lock} tone="text-vital" title="Privacy PIN" sub="Ask for a 4-digit PIN when the app opens" />
      <div className="flex items-center justify-between rounded-2xl bg-pill pl-4">
        <span className="text-body">{on ? 'PIN is on' : 'PIN is off'}</span>
        <Toggle
          checked={on}
          label="Privacy PIN"
          onChange={async (v) => {
            if (v) setSetup(true);
            else if (await confirmAsk({ title: 'Turn off the PIN?', message: 'Anyone with your unlocked phone will be able to open APEX OS.', confirm: 'Turn off' }))
              updateMasterState((d) => {
                d.settings.pinEnabled = false;
                d.settings.pin = '';
              });
          }}
        />
      </div>
      <p className="mt-2 text-cap text-label3">The PIN hides your screens. It doesn&rsquo;t encrypt the data stored on the phone, and it can&rsquo;t be recovered if forgotten.</p>
      <PinSetup
        open={setup}
        onClose={() => setSetup(false)}
        onSave={(pin) => {
          updateMasterState((d) => {
            d.settings.pin = pin;
            d.settings.pinEnabled = true;
          });
          toast('PIN set. You’ll be asked for it next time APEX OS opens.');
          setSetup(false);
        }}
      />
    </Card>
  );
}

function PinSetup({ open, onClose, onSave }) {
  const [first, setFirst] = useState('');
  const [entry, setEntry] = useState('');
  const [err, setErr] = useState('');
  const entryRef = useRef('');
  const firstRef = useRef('');
  React.useEffect(() => {
    if (open) {
      setFirst('');
      setEntry('');
      setErr('');
      entryRef.current = '';
      firstRef.current = '';
    }
  }, [open]);
  const setBoth = (v) => {
    entryRef.current = v;
    setEntry(v);
  };
  const press = (k) => {
    const cur = entryRef.current;
    if (k === 'del') return setBoth(cur.slice(0, -1));
    if (cur.length >= 4) return undefined;
    const next = cur + k;
    setBoth(next);
    if (next.length === 4) {
      if (!firstRef.current) {
        firstRef.current = next;
        setFirst(next);
        setErr('');
        setTimeout(() => setBoth(''), 150);
      } else if (next === firstRef.current) onSave(next);
      else {
        setErr('PINs didn’t match. Start again.');
        firstRef.current = '';
        setFirst('');
        setTimeout(() => setBoth(''), 150);
      }
    }
    return undefined;
  };
  return (
    <Sheet open={open} onClose={onClose} title={first ? 'Confirm your PIN' : 'Choose a 4-digit PIN'}>
      <div className="flex flex-col items-center">
        <div className="my-4 flex gap-4" aria-live="polite">
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className={cx('h-3.5 w-3.5 rounded-full border-2', i < entry.length ? 'border-white bg-white' : 'border-white/40')} />
          ))}
        </div>
        {err && <p className="mb-2 text-foot text-flare">{err}</p>}
        <div className="grid w-full max-w-[280px] grid-cols-3 gap-3">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'].map((k, i) =>
            k === '' ? (
              <span key={i} />
            ) : (
              <button key={i} type="button" aria-label={k === 'del' ? 'Delete' : k} onClick={() => press(k)} className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-pill font-round text-[26px] tabular-nums active:scale-[0.94]">
                {k === 'del' ? <Delete size={22} aria-hidden /> : k}
              </button>
            ),
          )}
        </div>
      </div>
    </Sheet>
  );
}

function VaultCard() {
  const { state, updateMasterState } = useStore();
  const fileRef = useRef(null);
  const [snaps, setSnaps] = useState(null);
  const bytes = useMemo(() => {
    try {
      return (localStorage.getItem(STORAGE_KEY) || '').length * 2;
    } catch {
      return 0;
    }
  }, [state]);

  const exportCSV = async () => {
    const r = await shareOrDownload(`apex-os-${todayKey()}.csv`, buildCSV(state), 'text/csv');
    if (r !== 'cancelled') toast('Spreadsheet ready. Opens in Excel, Google Sheets or Numbers.');
  };
  const exportJSON = async () => {
    const r = await shareOrDownload(`apex-os-backup-${todayKey()}.json`, JSON.stringify(state, null, 2), 'application/json');
    if (r !== 'cancelled') toast('Full backup ready. Keep it in iCloud Drive.');
  };
  const onImport = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    let data;
    try {
      data = JSON.parse(await file.text());
      if (!data || typeof data !== 'object' || (!data.days && !data.profile)) throw new Error('bad');
    } catch {
      toast('That file isn’t an APEX OS backup.');
      return;
    }
    const days = Object.keys(data.days || {}).length;
    const ok = await confirmAsk({ title: 'Restore this backup?', message: `It has ${days} days of logs and replaces what’s on this phone now. A snapshot of your current data is kept in Restore points.`, confirm: 'Restore backup' });
    if (!ok) return;
    try {
      const list = readSnapshots();
      list.unshift({ day: `before-import-${new Date().toISOString().slice(0, 16)}`, data: state });
      localStorage.setItem('apex_os_v1_snapshots', JSON.stringify(list.slice(0, 4)));
    } catch {
      /* snapshot is best effort */
    }
    updateMasterState(() => normalize(data));
    toast(`Restored ${days} days of data`);
  };
  const demo = async () => {
    if (state.meta.demo) {
      if (await confirmAsk({ title: 'Remove demo data?', message: 'Only the sample data is removed. Anything you logged yourself stays.', confirm: 'Remove demo data' })) {
        updateMasterState((d) => removeDemo(d));
        toast('Demo data removed');
      }
      return;
    }
    if (await confirmAsk({ title: 'Load Demo Day?', message: 'Adds sample data for today and the 13 days before so you can try every chart and insight. Days you already logged are left alone, and you can remove it all later.', confirm: 'Load demo' })) {
      updateMasterState((d) => loadDemo(d));
      toast('Demo data loaded. Explore every tab.');
    }
  };
  const erase = async () => {
    if (!(await confirmAsk({ title: 'Erase everything?', message: 'This deletes all APEX OS data on this phone. Export a JSON backup first if you might want it back. This can’t be undone.', confirm: 'Continue', danger: true }))) return;
    if (!(await confirmAsk({ title: 'Last check', message: 'All logs, workouts, habits and settings will be deleted.', confirm: 'Erase everything', danger: true }))) return;
    suspendPersistence();
    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem('apex_os_v1_snapshots');
    } catch {
      /* ignore */
    }
    window.location.reload();
  };

  return (
    <Card>
      <CardHeader icon={Database} tone="text-ember" title="Data vault" sub={`${(bytes / 1024).toFixed(0)} KB stored on this phone`} />
      <div className="grid grid-cols-2 gap-2">
        <Button icon={FileSpreadsheet} onClick={exportCSV}>
          Export (.csv)
        </Button>
        <Button icon={FileJson} onClick={exportJSON}>
          Backup (.json)
        </Button>
        <Button icon={Upload} onClick={() => fileRef.current?.click()}>
          Import (.json)
        </Button>
        <Button icon={History} onClick={() => setSnaps(readSnapshots())}>
          Restore points
        </Button>
      </div>
      <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={onImport} />
      <Button full className="mt-2" icon={FlaskConical} onClick={demo}>
        {state.meta.demo ? 'Remove demo data' : 'Load Demo Day'}
      </Button>
      <p className="mt-2 text-cap text-label3">APEX OS keeps a snapshot of your data each day (last 3 days) as a safety net. Export a backup weekly for real peace of mind.</p>
      <button type="button" onClick={erase} className="mt-2 min-h-[44px] w-full text-foot font-semibold text-flare">
        Erase all data on this phone
      </button>
      <Sheet open={!!snaps} onClose={() => setSnaps(null)} title="Restore points">
        {snaps?.length ? (
          <ul className="space-y-1.5">
            {snaps.map((s) => (
              <li key={s.day} className="flex items-center gap-2 rounded-2xl bg-pill pl-3.5">
                <div className="min-w-0 flex-1 py-2">
                  <p className="text-sub font-semibold">{s.day.startsWith('before-import') ? 'Before last import' : s.day}</p>
                  <p className="text-cap text-label2">{Object.keys(s.data?.days || {}).length} days of logs</p>
                </div>
                <Button
                  size="sm"
                  onClick={async () => {
                    if (!(await confirmAsk({ title: 'Restore this point?', message: 'Your current data is replaced with this snapshot.', confirm: 'Restore' }))) return;
                    updateMasterState(() => normalize(s.data));
                    setSnaps(null);
                    toast('Restored');
                  }}
                >
                  Restore
                </Button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-foot text-label2">No restore points yet. One is saved automatically each day you open the app.</p>
        )}
      </Sheet>
    </Card>
  );
}

function AboutCard() {
  return (
    <Card>
      <CardHeader icon={Info} title="About APEX OS" sub="Version 1.0" />
      <p className="text-foot text-label2">Everything you log stays on this phone. Only photos you scan and tasks you ask the AI to break down are sent to Anthropic, with your own key.</p>
      <p className="mt-2 text-foot text-label2">APEX OS is for information and motivation. It isn&rsquo;t medical advice; check with a professional before big changes to diet or training.</p>
    </Card>
  );
}
