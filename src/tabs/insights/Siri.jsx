import React, { useState } from 'react';
import { Mic } from 'lucide-react';
import { useStore } from '../../state/store.jsx';
import { Card, CardHeader, Button, Toggle } from '../../components/ui.jsx';
import { CopyChip, T } from './Settings.jsx';
import { ShortcutInstall } from '../../components/ShortcutInstall.jsx';
import { SIRI_NOTICE, SIRI_PREFIX, SIRI_SHORTCUT_NAME } from '../../lib/siri.js';

const STEPS = [
  { text: <>Open the <T>Shortcuts</T> app and tap <T>+</T> in the top right.</> },
  { text: <>Tap the name at the top, tap <T>Rename</T>, and paste this name. It&rsquo;s what you&rsquo;ll say to Siri.</>, copy: [SIRI_SHORTCUT_NAME] },
  { text: <>Tap <T>Add Action</T>, search for this and tap it:</>, copy: ['Dictate Text'] },
  { text: <>Add a <T>Text</T> action. In its box, paste this, then tap <T>Dictated Text</T> in the bar above the keyboard so it comes right after.</>, copy: ['Text', `${SIRI_PREFIX} `] },
  { text: <>Add <T>Copy to Clipboard</T>.</>, copy: ['Copy to Clipboard'] },
  { text: <>Add <T>Show Notification</T> and replace its text with this:</>, copy: ['Show Notification', SIRI_NOTICE] },
  { text: <>Tap <T>Done</T>. The first time it runs, iPhone asks to let Siri use dictation. Tap <T>Allow</T>.</> },
];

export function SiriCard() {
  const { state, updateMasterState } = useStore();
  const [open, setOpen] = useState(false);
  const on = !!state.settings.siriShortcut;
  return (
    <Card>
      <CardHeader icon={Mic} tone="text-[#BF5AF2]" title="Hey Siri, Tell APEX" sub="Log anything without opening the app" />
      <p className="text-foot text-label2">
        Say <T>&ldquo;Hey Siri, Tell APEX&rdquo;</T>, then anything: &ldquo;feeling anxious, had a protein shake, call mom tomorrow.&rdquo; Siri saves it. Next time you open APEX, tap <T>Paste</T> on the purple bar at the top of Home and it&rsquo;s sorted like the Home box.
      </p>
      <p className="mt-2 text-cap text-label3">iPhone doesn&rsquo;t let Siri write into a Home Screen app directly, so that one Paste tap is needed. Siri keeps only your latest message, so paste it before saying the next one.</p>
      <ShortcutInstall
        name={SIRI_SHORTCUT_NAME}
        onInstall={() => updateMasterState((d) => { d.settings.siriShortcut = true; })}
        after={<>Say <T>&ldquo;Hey Siri, Tell APEX&rdquo;</T>. The first time, tap <T>Allow</T>.</>}
      />
      <div className="mt-3 flex min-h-[52px] items-center justify-between gap-3 rounded-2xl bg-pill px-3.5">
        <span className="text-sub">I&rsquo;ve added the shortcut</span>
        <Toggle checked={on} onChange={(v) => updateMasterState((d) => { d.settings.siriShortcut = v; })} label="I've added the Tell APEX shortcut" />
      </div>
      <Button full className="mt-3" onClick={() => setOpen((x) => !x)} aria-expanded={open}>
        {open ? 'Hide the setup steps' : 'Build it by hand instead'}
      </Button>
      {open && (
        <div className="mt-4 space-y-4">
          <ol className="space-y-3">
            {STEPS.map((s, i) => (
              <li key={i} className="flex gap-3">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#BF5AF2]/15 font-round text-foot font-bold tabular-nums text-[#BF5AF2]">{i + 1}</span>
                <div className="min-w-0 flex-1 pt-0.5">
                  <p className="text-sub text-label2">{s.text}</p>
                  {s.copy && (
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {s.copy.map((c) => (
                        <CopyChip key={c} text={c} />
                      ))}
                    </div>
                  )}
                </div>
              </li>
            ))}
          </ol>
          <section className="rounded-2xl bg-pill p-3">
            <p className="text-sub font-semibold">Even faster, no talking to Siri</p>
            <p className="mt-0.5 text-foot text-label2">
              Settings &rsaquo; Accessibility &rsaquo; Touch &rsaquo; <T>Back Tap</T> &rsaquo; Double Tap &rsaquo; pick <T>{SIRI_SHORTCUT_NAME}</T>. Then double-tap the back of your iPhone to start talking. On iPhone 15 Pro and newer you can also put it on the <T>Action button</T>.
            </p>
          </section>
          <p className="text-cap text-label3">Action names can differ slightly between iOS versions. If one doesn&rsquo;t match, search its first word. What you say goes to Anthropic with your API key only when APEX sorts it.</p>
        </div>
      )}
    </Card>
  );
}
