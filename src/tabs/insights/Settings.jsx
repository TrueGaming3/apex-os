import React, { useEffect, useMemo, useRef, useState } from 'react';
import { User, Bot, HeartPulse, Lock, Database, Info, Eye, EyeOff, Copy, Download, Upload, FlaskConical, History, Trash2, FileSpreadsheet, FileJson, Check, Delete, Wheat, Clapperboard } from 'lucide-react';
import { useStore, normalize, readSnapshots, eraseAllData } from '../../state/store.jsx';
import { putSnapshot, storageInfo, SNAPSHOT_DAYS } from '../../state/persist.js';
import { shareBackup, keepLocalSecrets, looksLikeBackup } from '../../lib/backup.js';
import { Card, CardHeader, Button, IconBtn, Field, TextInput, NumInput, Select, Segmented, Toggle, Sheet, confirmAsk, toast, cx } from '../../components/ui.jsx';
import { ACTIVITY_LEVELS, PHASES } from '../../state/defaults.js';
import { testUsda } from '../../lib/pantry.js';
import { isGeminiKey, testGemini } from '../../lib/social.js';
import { MODELS, testConnection } from '../../lib/claude.js';
import { healthShortcutURL, SHORTCUT_NAME, healthInstallLink, cleanShortcutLink, installShortcut, runHealthShortcut, openHealthShortcut } from '../../lib/health.js';
import { pasteHealth } from '../../lib/healthPaste.js';
import { ShortcutInstall } from '../../components/ShortcutInstall.jsx';
import { buildCSV } from '../../state/derive.js';
import { loadDemo, removeDemo } from '../../data/demo.js';
import { shareOrDownload, todayKey, isStandalone } from '../../lib/util.js';

export function ProfileCard() {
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
        <div className="flex items-center justify-between gap-3 rounded-2xl bg-pill pl-4">
          <span className="py-2">
            <span className="block text-body">Match calories to my day</span>
            <span className="block text-foot text-label2">Less on rest days, more on training days. Protein stays the same.</span>
          </span>
          <Toggle checked={state.settings.adaptiveCalories !== false} label="Match calories to my day" onChange={(v) => updateMasterState((d) => { d.settings.adaptiveCalories = v; })} />
        </div>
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

export function AICard() {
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

export function UsdaCard() {
  const { state, updateMasterState } = useStore();
  const [test, setTest] = useState(null);
  const key = state.settings.usdaKey;
  const run = async () => {
    setTest({ busy: true });
    try {
      await testUsda(key);
      setTest({ ok: true, msg: 'Connected to USDA FoodData Central' });
    } catch (e) {
      setTest({ ok: false, msg: e.message });
    }
  };
  return (
    <Card>
      <CardHeader icon={Wheat} tone="text-vital" title="USDA food database" sub="Optional and free" />
      <p className="mb-3 text-foot text-label2">Used when Open Food Facts doesn&rsquo;t know a barcode or its ingredients. Good for US brands. Only the barcode and your key are sent.</p>
      <Field label="USDA key" hint="Get a free key at api.data.gov/signup. Stored only on this phone.">
        <TextInput
          type="password"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          value={key}
          onChange={(e) => {
            const v = e.target.value.trim();
            updateMasterState((d) => {
              d.settings.usdaKey = v;
            });
            setTest(null);
          }}
          className="font-mono"
        />
      </Field>
      <Button full className="mt-3" onClick={run} disabled={!key || test?.busy}>
        {test?.busy ? 'Testing…' : 'Test USDA key'}
      </Button>
      {test && !test.busy && <p className={cx('mt-3 rounded-2xl p-3 text-foot', test.ok ? 'bg-vital/10 text-vital' : 'bg-flare/10 text-flare')}>{test.msg}</p>}
    </Card>
  );
}

// Free Google AI Studio key: lets your Google script watch recipe videos
// (Instagram reels and the like) and write the recipe down.
export function GeminiCard() {
  const { state, updateMasterState } = useStore();
  const [test, setTest] = useState(null);
  const key = state.settings.geminiKey || '';
  const v4 = (state.calendar?.sources?.google?.version || 0) >= 4;
  const hasScript = !!state.calendar?.googleUrl;
  const run = async () => {
    setTest({ busy: true });
    try {
      await testGemini(key);
      setTest({ ok: true, msg: 'Gemini key works. Recipe videos can be watched now.' });
    } catch (e) {
      setTest({ ok: false, msg: e.message });
    }
  };
  return (
    <Card>
      <CardHeader icon={Clapperboard} tone="text-ember" title="Watch recipe videos" sub="Free Google Gemini key" />
      <p className="mb-3 text-foot text-label2">Most Instagram reels only show or say the recipe. With this key, your Google helper script sends the video to Google&rsquo;s Gemini AI, which watches and listens and writes the recipe down. Then Claude turns it into APEX steps. Free for personal use.</p>
      <ol className="mb-3 list-decimal space-y-1 pl-5 text-foot text-label2">
        <li>
          Open{' '}
          <a href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer" className="font-semibold text-[#64B5FF]">
            aistudio.google.com/apikey
          </a>{' '}
          and sign in with Google.
        </li>
        <li>Tap Create API key, then copy it.</li>
        <li>Paste it below and tap Test.</li>
      </ol>
      <Field label="Gemini key" hint="Copy the whole key from AI Studio. Stored only on this phone, and sent only to your own Google script and Google.">
        <TextInput
          type="password"
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          value={key}
          onChange={(e) => {
            const v = e.target.value.trim();
            updateMasterState((d) => {
              d.settings.geminiKey = v;
            });
            setTest(null);
          }}
          className="font-mono"
        />
      </Field>
      {key && !isGeminiKey(key) && <p className="mt-2 text-cap text-ember">That doesn&rsquo;t look like a whole key. Copy it again from AI Studio, with no spaces.</p>}
      <Button full className="mt-3" onClick={run} disabled={!key || test?.busy}>
        {test?.busy ? 'Testing…' : 'Test Gemini key'}
      </Button>
      {test && !test.busy && <p className={cx('mt-3 rounded-2xl p-3 text-foot', test.ok ? 'bg-vital/10 text-vital' : 'bg-flare/10 text-flare')}>{test.msg}</p>}
      {key && (!hasScript || !v4) && (
        <p className="mt-3 rounded-2xl bg-ember/10 p-3 text-foot text-label2">
          {hasScript ? 'One more step: update your Google script to version 4 in Settings › Calendar (copy, paste, deploy).' : 'One more step: set up the free Google helper script in Settings › Calendar. It opens the video for Gemini.'}
        </p>
      )}
    </Card>
  );
}

export function CopyChip({ text }) {
  const [done, setDone] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setDone(true);
      setTimeout(() => setDone(false), 1500);
    } catch {
      toast('Copy was blocked. Press and hold the text to copy it.');
    }
  };
  return (
    <button type="button" onClick={copy} aria-label={`Copy ${text}`} className="inline-flex min-h-[44px] max-w-full items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3.5 text-left font-round text-foot font-semibold active:scale-[0.97]">
      <span className="break-all">{text}</span>
      {done ? <Check size={15} className="shrink-0 text-vital" aria-hidden /> : <Copy size={15} className="shrink-0 text-label2" aria-hidden />}
    </button>
  );
}

export const T = ({ children }) => <b className="font-semibold text-white">{children}</b>;

// Each number is saved to the clipboard as soon as it's read. iPhone can stop a
// whole shortcut when Health has nothing for one type (no sleep, no weight), and
// this way everything before that point still reaches APEX.
const saveStep = (piece, first) => ({
  text: first ? (
    <>Add a <T>Text</T> action. Paste this in its box, then tap the result just above (<T>Statistics</T>) in the bar over the keyboard. Then add <T>Copy to Clipboard</T>.</>
  ) : (
    <>Add <T>Text</T>. In its box tap <T>Clipboard</T> in the bar over the keyboard, paste this, then tap the newest result. Then add <T>Copy to Clipboard</T>.</>
  ),
  copy: ['Text', piece, 'Copy to Clipboard'],
});
const healthBlocks = [
  {
    title: 'Steps',
    steps: [
      { text: <>Tap <T>Search Actions</T> at the bottom, paste this, and tap the result:</>, copy: ['Find Health Samples'] },
      { text: <>In the new action, tap <T>Type</T> and choose <T>Steps</T>.</> },
      { text: <>Tap <T>Add Filter</T>. Make the new line read <T>Start Date is today</T> by tapping each blue word.</> },
      { text: <>Tap <T>Show More</T> and set <T>Group By</T> to <T>Day</T>. This matters: without it, steps counted by both your iPhone and your Apple Watch are added twice.</> },
      { text: <>Search for this action and tap it, then tap <T>Average</T> and change it to <T>Sum</T>:</>, copy: ['Calculate Statistics'] },
      saveStep('steps=', true),
    ],
  },
  {
    title: 'Yesterday’s steps',
    note: 'Readiness looks at yesterday’s whole day. Without this, a morning sync only knows yesterday’s steps up to the last time you synced.',
    steps: [
      { text: <>Add <T>Find Health Samples</T>, type <T>Steps</T>, filter <T>Start Date is yesterday</T>, and under <T>Show More</T> set <T>Group By</T> to <T>Day</T>.</>, copy: ['Find Health Samples'] },
      { text: <>Add <T>Calculate Statistics</T> set to <T>Sum</T>.</>, copy: ['Calculate Statistics'] },
      saveStep('&steps_y='),
    ],
  },
  {
    title: 'Active calories',
    steps: [
      { text: <>Add <T>Find Health Samples</T> again. Tap <T>Type</T> and choose <T>Active Calories</T> (some iPhones say Active Energy).</>, copy: ['Find Health Samples'] },
      { text: <>Tap <T>Add Filter</T> and make it <T>Start Date is today</T>. Under <T>Show More</T>, set <T>Group By</T> to <T>Day</T>.</> },
      { text: <>Add <T>Calculate Statistics</T> and change <T>Average</T> to <T>Sum</T>.</>, copy: ['Calculate Statistics'] },
      saveStep('&active_cal='),
    ],
  },
  {
    title: 'Weight',
    note: 'Skip this if your Health app has no weight in it. You can type weight in APEX.',
    steps: [
      { text: <>Add <T>Find Health Samples</T>. Tap <T>Type</T> and choose <T>Weight</T>.</>, copy: ['Find Health Samples'] },
      { text: <>Set <T>Sort by</T> to <T>Start Date</T>, <T>Order</T> to <T>Latest First</T>, turn on <T>Limit</T>, and set it to <T>1</T>.</> },
      saveStep('&weight='),
    ],
  },
  {
    title: 'Sleep',
    note: 'Skip this if you don’t wear a Watch to bed. On a night with no sleep data iPhone may show an error here; everything above is still copied.',
    steps: [
      { text: <>Add <T>Find Health Samples</T>. Tap <T>Type</T> and choose <T>Sleep</T> (some iPhones say Sleep Analysis).</>, copy: ['Find Health Samples'] },
      { text: <>Tap <T>Add Filter</T> and make it <T>Start Date is in the last 1 days</T>.</> },
      { text: <>Tap <T>Add Filter</T> twice more and make them <T>Value is not In Bed</T> and <T>Value is not Awake</T>.</> },
      { text: <>Add this action, then tap the blue detail word in it and choose <T>Duration</T>:</>, copy: ['Get Details of Health Sample'] },
      { text: <>Add <T>Calculate Statistics</T> and change it to <T>Sum</T>.</>, copy: ['Calculate Statistics'] },
      saveStep('&sleep='),
    ],
  },
  {
    title: 'Apple Watch workout (optional)',
    note: 'Only used when “Add Watch exercise as a workout” is on. Adds the Watch exercise from the last day that isn’t already in APEX, as one workout per day. Skip this part if you log runs yourself.',
    steps: [
      { text: <>Add <T>Find Health Samples</T>. Tap <T>Type</T> and choose <T>Exercise Minutes</T>.</>, copy: ['Find Health Samples'] },
      { text: <>Tap <T>Add Filter</T> and make it <T>Start Date is in the last 1 day</T>.</> },
      { text: <>Add <T>Calculate Statistics</T> and change it to <T>Sum</T>.</>, copy: ['Calculate Statistics'] },
      saveStep('&wmin='),
      { text: <>Do the same with type <T>Walking + Running Distance</T> (same filter, Sum), saved with <T>&amp;wmi=</T>.</>, copy: ['&wmi='] },
      { text: <>And once more with type <T>Active Calories</T> (same filter, Sum), saved with <T>&amp;wkcal=</T>.</>, copy: ['&wkcal='] },
    ],
  },
];

// The usual reasons a Health sync stops, most likely first.
function HealthFixes() {
  const [open, setOpen] = useState(false);
  const fixes = [
    ['Nothing gets copied', <>If you built it by hand, delete it and use <T>Install</T> above: the ready-made one copies as it goes. To see what stops it, tap <T>Open the shortcut</T>, then the play button. iPhone stops at the step that fails. If it says no samples were found (usually Sleep or Weight), your Health app has nothing for it. Type that one in APEX instead.</>],
    ['It copies, but the numbers are empty', <>On your iPhone: <T>Settings › Privacy &amp; Security › Health › Shortcuts</T>, and turn everything on.</>],
    ['“Shortcut not found”', <>Its name must be exactly the one below. Press and hold it in Shortcuts, tap <T>Rename</T>, and paste.</>, SHORTCUT_NAME],
    ['A timed automation doesn’t copy', <>Health is locked while your iPhone is locked. Change the automation to <T>App › Is Opened</T> with an app you open every morning, set to <T>Run Immediately</T>.</>],
    ['It worked, but APEX never asked', <>Tap <T>Paste</T> here or on Readiness any time after the shortcut runs.</>],
  ];
  return (
    <div className="mt-3 rounded-2xl bg-pill p-3">
      <button type="button" className="flex min-h-[44px] w-full items-center justify-between text-left text-sub font-semibold" onClick={() => setOpen((x) => !x)} aria-expanded={open}>
        Not working?
        <span className="text-foot text-signal">{open ? 'Hide' : 'Show fixes'}</span>
      </button>
      {open && (
        <>
          <ul className="space-y-3">
            {fixes.map(([title, body, copy]) => (
              <li key={title}>
                <p className="text-sub font-semibold">{title}</p>
                <p className="mt-0.5 text-foot text-label2">{body}</p>
                {copy && <div className="mt-1.5"><CopyChip text={copy} /></div>}
              </li>
            ))}
          </ul>
          <Button full className="mt-3" onClick={openHealthShortcut}>
            Open the shortcut
          </Button>
        </>
      )}
    </div>
  );
}

// One-tap install link for the Health shortcut. Shows an Install button once a
// link exists; otherwise lets J save the iCloud link of the one they built.
function HealthInstall() {
  const { state, updateMasterState } = useStore();
  const link = healthInstallLink(state);
  const saved = cleanShortcutLink(state.settings.shortcutLinks?.health);
  const [draft, setDraft] = useState('');
  const [adding, setAdding] = useState(false);
  const save = (text) => {
    const clean = cleanShortcutLink(text);
    if (!clean) {
      toast('That isn’t a shortcut link. It should start with icloud.com/shortcuts/');
      return;
    }
    updateMasterState((d) => {
      d.settings.shortcutLinks = { ...(d.settings.shortcutLinks || {}), health: clean };
    });
    setDraft('');
    setAdding(false);
    toast('Saved. Installing it again is now one tap.');
  };
  const paste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (cleanShortcutLink(text)) save(text);
      else {
        setDraft(text || '');
        toast('No shortcut link on the clipboard yet. Copy it from Shortcuts first.');
      }
    } catch {
      toast('Paste was blocked. Press and hold the box below and tap Paste.');
    }
  };
  const remove = () =>
    updateMasterState((d) => {
      d.settings.shortcutLinks = { ...(d.settings.shortcutLinks || {}), health: '' };
    });
  if (link)
    return (
      <div className="mt-3 rounded-2xl bg-pill p-3">
        <p className="text-sub font-semibold">Install in one tap</p>
        <p className="mt-0.5 text-foot text-label2">
          Opens Shortcuts. Tap <T>Add Shortcut</T>, and the first time it runs tap <T>Allow</T> so it can read Health.
        </p>
        <Button variant="vital" full className="mt-2.5" onClick={() => installShortcut(link)}>
          Install {SHORTCUT_NAME}
        </Button>
        {saved && (
          <div className="mt-2 flex flex-wrap gap-2">
            <CopyChip text={saved} />
            <Button variant="ghost" size="sm" onClick={remove}>
              Remove link
            </Button>
          </div>
        )}
      </div>
    );
  return (
    <div className="mt-3 rounded-2xl bg-pill p-3">
      <p className="text-sub font-semibold">Already built it? Make it one tap</p>
      <p className="mt-0.5 text-foot text-label2">
        Save its install link so a new phone, or a deleted shortcut, is one tap away. Changed the shortcut? Copy the link again. In <T>Shortcuts</T>, press and hold <T>{SHORTCUT_NAME}</T>, tap <T>Share</T>, then <T>Copy iCloud Link</T>. Come back and tap Paste.
      </p>
      <Button full className="mt-2.5" onClick={paste}>
        Paste the link
      </Button>
      {!adding ? (
        <button type="button" className="mt-1 min-h-[44px] text-foot text-label3" onClick={() => setAdding(true)}>
          Or type it in
        </button>
      ) : (
        <div className="mt-2 flex gap-2">
          <TextInput value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="https://www.icloud.com/shortcuts/…" inputMode="url" />
          <Button variant="primary" onClick={() => save(draft)} disabled={!draft.trim()}>
            Save
          </Button>
        </div>
      )}
    </div>
  );
}

export function HealthCard() {
  const { state, updateMasterState } = useStore();
  const hasLink = !!healthInstallLink(state);
  const [open, setOpen] = useState(false);
  const standalone = isStandalone();
  const url = healthShortcutURL();
  // Plain function (not a component) so the running number is assigned in order.
  let n = 0;
  const step = ({ text, copy }, key) => {
    n += 1;
    return (
      <li key={key} className="flex gap-3">
        <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-flare/15 font-round text-foot font-bold tabular-nums text-flare">{n}</span>
        <div className="min-w-0 flex-1 pt-0.5">
          <p className="text-sub text-label2">{text}</p>
          {copy && (
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {copy.map((c) => (
                <CopyChip key={c} text={c} />
              ))}
            </div>
          )}
        </div>
      </li>
    );
  };
  return (
    <Card>
      <CardHeader icon={HeartPulse} tone="text-flare" title="Apple Health" sub="Steps, sleep, weight, calories and Watch workouts" />
      <p className="text-foot text-label2">Websites can&rsquo;t read Apple Health, so one shortcut copies all your numbers, workouts included, and APEX OS pastes them in. Install it once with the button below, then it&rsquo;s 2 taps a day.</p>
      <ShortcutInstall after={<>Tap <T>Sync now</T> below. The first time, <T>Allow</T> everything it asks for, then come back and tap <T>Paste</T>.</>} />
      {hasLink && <HealthInstall />}
      <div className="mt-3 rounded-2xl bg-pill p-3">
        <p className="text-sub font-semibold">Every day</p>
        <p className="mt-0.5 text-foot text-label2">
          Under Train &rsaquo; Body &rsaquo; Readiness, tap <T>Sync from Health</T>. The shortcut runs and copies your numbers. Come back to APEX OS and tap <T>Paste</T> on the message at the top. Missed it? Paste is also right next to the sync button.
        </p>
      </div>
      <div className="mt-3 flex gap-2">
        <Button full variant="primary" onClick={runHealthShortcut}>
          Sync now
        </Button>
        <Button full onClick={() => pasteHealth(() => state, updateMasterState)}>
          Paste
        </Button>
      </div>
      <HealthFixes />
      <div className="mt-3 flex items-start gap-3 rounded-2xl bg-pill p-3">
        <div className="min-w-0 flex-1">
          <p className="text-sub font-semibold">Add Watch exercise as a workout</p>
          <p className="mt-0.5 text-foot text-label2">
            {state.settings.watchWorkouts
              ? 'On. Each day’s leftover Watch exercise becomes one workout. Shortcuts only sees day totals, so distance and type are guesses.'
              : 'Off. For each run with pace, heart rate and map, use the free Health import below, or log runs under Train. Shortcuts can only see a day’s total, not each workout.'}
          </p>
        </div>
        <Toggle checked={!!state.settings.watchWorkouts} onChange={(v) => updateMasterState((d) => void (d.settings.watchWorkouts = v))} label="Add Watch exercise as a workout" />
      </div>
      <Button full className="mt-3" onClick={() => setOpen((x) => !x)} aria-expanded={open}>
        {open ? 'Hide the setup steps' : 'Build it by hand instead'}
      </Button>
      {open && (
        <div className="mt-4 space-y-5">
          {!hasLink && <HealthInstall />}
          <section>
            <h4 className="mb-2 text-headline">Start the shortcut</h4>
            <ol className="space-y-3">
              {step({ text: <>Open the <T>Shortcuts</T> app and tap <T>+</T> in the top right.</> }, 'open')}
              {step({ text: <>Tap <T>New Shortcut</T> at the top, tap <T>Rename</T>, and paste this name exactly:</>, copy: [SHORTCUT_NAME] }, 'name')}
            </ol>
          </section>
          {healthBlocks.map((b) => (
            <section key={b.title}>
              <h4 className="mb-2 text-headline">{b.title}</h4>
              {b.note && <p className="-mt-1 mb-2 text-cap text-label3">{b.note}</p>}
              <ol className="space-y-3">
                {b.steps.map((st, i) => step(st, i))}
              </ol>
            </section>
          ))}
          <section>
            <h4 className="mb-2 text-headline">Finish</h4>
            <ol className="space-y-3">
              {standalone
                ? step({ text: <>Tap <T>Done</T>. Everything is already on the clipboard.</> }, 'copy')
                : step({ text: <>Add <T>Open URLs</T> as the last action. In its box, paste this link, then tap <T>Clipboard</T> right after it. Tap <T>Done</T>.</>, copy: ['Open URLs', url.split('?')[0] + '?'] }, 'open-url')}
              {step({ text: <>The first time it runs, iPhone asks to let Shortcuts read Health{standalone ? ' and lets APEX OS paste' : ''}. Tap <T>Allow</T>.</> }, 'allow')}
            </ol>
          </section>
          <section>
            <h4 className="mb-2 text-headline">Optional: run it after every Watch workout</h4>
            <ol className="space-y-3">
              {step({ text: <>In <T>Shortcuts</T>, tap <T>Automation</T>, then <T>+</T>. Pick <T>Apple Watch Workout</T>, choose <T>Ends</T>, and set it to <T>Run Immediately</T>.</> }, 'auto')}
              {step({ text: <>Tap <T>New Blank Automation</T>, add <T>Run Shortcut</T>, and pick <T>{SHORTCUT_NAME}</T>. Tap <T>Done</T>.</>, copy: ['Run Shortcut'] }, 'auto-run')}
              {step({ text: <>After a workout, open APEX and tap <T>Paste</T>, or under Train tap <T>Log run or ride</T> › <T>Paste from Apple Watch</T>. APEX asks how hard it was.</> }, 'auto-paste')}
            </ol>
          </section>
          {!standalone && <p className="text-cap text-label2">Using APEX OS from the Home Screen? End the shortcut with Copy to Clipboard instead: shortcuts open Safari, not the Home Screen app.</p>}
          <p className="text-cap text-label3">Action names can differ slightly between iOS versions; if one doesn&rsquo;t match, search its first word. Health data stays on your phone.</p>
        </div>
      )}
    </Card>
  );
}

export function PrivacyCard() {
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

const fmtBytes = (b) =>
  b >= 1024 ** 3 ? `${(b / 1024 ** 3).toFixed(1)} GB` : b >= 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round((b || 0) / 1024))} KB`;

function StorageMeter({ info, mode, lastBackup }) {
  if (!info) return null;
  const share = info.quota ? Math.min(1, (info.usage || 0) / info.quota) : null;
  const days = lastBackup ? Math.floor((Date.now() - new Date(lastBackup).getTime()) / 864e5) : null;
  return (
    <div className="mb-3 rounded-2xl bg-pill p-3">
      {share != null && (
        <>
          <div className="h-2 overflow-hidden rounded-full bg-white/10" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(share * 100)} aria-label="Storage used">
            <div className={cx('h-full rounded-full', share > 0.8 ? 'bg-flare' : 'bg-signal')} style={{ width: `${Math.max(2, share * 100)}%` }} />
          </div>
          <p className="mt-1.5 text-cap text-label2">
            {fmtBytes(info.usage || 0)} used of {fmtBytes(info.quota)} this phone allows APEX OS
          </p>
        </>
      )}
      <p className="mt-1 text-cap text-label2">
        {mode === 'idb' ? 'Saved in the phone’s app database, with a backup copy.' : 'Saved in basic browser storage (about 5 MB). The larger database isn’t available here.'}
        {info.persisted === false ? ' iPhone may clear it if storage runs very low.' : ''}
      </p>
      <p className={cx('mt-1 text-cap', days == null || days > 7 ? 'text-ember' : 'text-label2')}>
        {days == null ? 'No backup made yet.' : days === 0 ? 'Last backup: today.' : `Last backup: ${days} day${days === 1 ? '' : 's'} ago.`}
      </p>
    </div>
  );
}

const fmtWhen = (iso) => (iso ? new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : 'earlier');

export function VaultCard() {
  const { state, updateMasterState, storageMode } = useStore();
  const fileRef = useRef(null);
  const [snaps, setSnaps] = useState(null);
  const [info, setInfo] = useState(null);
  // Storage meter, refreshed a moment after changes settle.
  useEffect(() => {
    let live = true;
    const t = setTimeout(() => storageInfo(state).then((i) => live && setInfo(i)), 600);
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [state]);
  const openSnaps = () => readSnapshots().then(setSnaps);

  const exportCSV = async () => {
    const r = await shareOrDownload(`apex-os-${todayKey()}.csv`, buildCSV(state), 'text/csv');
    if (r !== 'cancelled') toast('Spreadsheet ready. Opens in Excel, Google Sheets or Numbers.');
  };
  const exportJSON = async () => {
    const r = await shareBackup(state, updateMasterState);
    if (r !== 'cancelled') toast('Full backup ready. Keep it in iCloud Drive. Your API keys and PIN aren’t in it.');
  };
  const onImport = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    let data;
    try {
      data = JSON.parse(await file.text());
      if (!looksLikeBackup(data)) throw new Error('bad');
    } catch {
      toast('That file isn’t an APEX OS backup.');
      return;
    }
    const days = Object.keys(data.days || {}).length;
    const ok = await confirmAsk({ title: 'Restore this backup?', message: `It has ${days} days of logs and replaces what’s on this phone now. A snapshot of your current data is kept in Restore points.`, confirm: 'Restore backup' });
    if (!ok) return;
    try {
      await putSnapshot(`before-import-${new Date().toISOString()}`, state);
    } catch {
      /* snapshot is best effort */
    }
    updateMasterState(() => {
      const next = normalize(keepLocalSecrets(structuredClone(data), state));
      next.meta.lastSnapshot = todayKey();
      return next;
    });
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
    eraseAllData();
  };

  return (
    <Card>
      <CardHeader icon={Database} tone="text-ember" title="Data vault" sub={info ? `${fmtBytes(info.dataBytes)} of data on this phone` : 'Checking storage…'} />
      <StorageMeter info={info} mode={storageMode} lastBackup={state.meta.lastBackup} />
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
        <Button icon={History} onClick={openSnaps}>
          Restore points
        </Button>
      </div>
      <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={onImport} />
      <Button full className="mt-2" icon={FlaskConical} onClick={demo}>
        {state.meta.demo ? 'Remove demo data' : 'Load Demo Day'}
      </Button>
      <p className="mt-2 text-cap text-label3">APEX OS keeps a restore point of your data each day (last {SNAPSHOT_DAYS} days) as a safety net. Back up weekly to iCloud Drive for real peace of mind: if this phone is lost, or the app is removed from the Home Screen, data that only lives here is gone.</p>
      <button type="button" onClick={erase} className="mt-2 min-h-[44px] w-full text-foot font-semibold text-flare">
        Erase all data on this phone
      </button>
      <Sheet open={!!snaps} onClose={() => setSnaps(null)} title="Restore points">
        {snaps?.length ? (
          <ul className="space-y-1.5">
            {snaps.map((s) => (
              <li key={s.day} className="flex items-center gap-2 rounded-2xl bg-pill pl-3.5">
                <div className="min-w-0 flex-1 py-2">
                  <p className="text-sub font-semibold">{s.day.startsWith('before-') ? `Before ${s.day.startsWith('before-import') ? 'an import' : 'a restore'}, ${fmtWhen(s.at)}` : s.day === todayKey() ? 'Today' : s.day}</p>
                  <p className="text-cap text-label2">{Object.keys(s.data?.days || {}).length} days of logs</p>
                </div>
                <Button
                  size="sm"
                  onClick={async () => {
                    if (!(await confirmAsk({ title: 'Restore this point?', message: 'What’s on this phone now is replaced. A copy of it is kept here in Restore points, so you can go back.', confirm: 'Restore' }))) return;
                    const before = state;
                    try {
                      await putSnapshot(`before-restore-${new Date().toISOString()}`, before);
                    } catch {
                      /* Undo below still works */
                    }
                    updateMasterState(() => {
                      const next = normalize(keepLocalSecrets(structuredClone(s.data), before));
                      // Keep today's restore point as it is instead of saving the older data over it.
                      next.meta.lastSnapshot = todayKey();
                      return next;
                    });
                    setSnaps(null);
                    toast('Restored', { duration: 10000, action: { label: 'Undo', onClick: () => updateMasterState(() => normalize(structuredClone(before))) } });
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

export function AboutCard() {
  return (
    <Card>
      <CardHeader icon={Info} title="About APEX OS" sub="Version 1.0" />
      <p className="text-foot text-label2">Everything you log stays on this phone. Only photos you scan and tasks you ask the AI to break down are sent to Anthropic, with your own key.</p>
      <p className="mt-2 text-foot text-label2">APEX OS is for information and motivation. It isn&rsquo;t medical advice; check with a professional before big changes to diet or training.</p>
      <p className="mt-2 text-cap text-label3">
        Body artwork: 3D figure from MakeHuman (CC0), with muscle areas by{' '}
        <a className="underline" href="https://www.npmjs.com/package/ecorche-body" target="_blank" rel="noreferrer">ecorche-body</a>. Muscle map by{' '}
        <a className="underline" href="https://humanome.co/muscle-map" target="_blank" rel="noreferrer">Humanome</a>. Both draw on Z-Anatomy and BodyParts3D,{' '}
        <a className="underline" href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer">CC BY-SA 4.0</a>, adapted for APEX.
      </p>
    </Card>
  );
}
