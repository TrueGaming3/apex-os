import React, { useState } from 'react';
import { Smartphone, Mic, HeartPulse, CalendarPlus, HardDriveDownload, Camera, MapPin, Hand, ClipboardPaste, PhoneForwarded, Vibrate, ChevronDown, ChevronRight } from 'lucide-react';
import { useUI } from '../../state/ui.jsx';
import { Card, cx } from '../../components/ui.jsx';
import { T } from './Settings.jsx';
import { isStandalone } from '../../lib/util.js';

// One place that explains every step APEX needs from iPhone itself (outside the app).
const GUIDES = [
  {
    key: 'install',
    icon: Smartphone,
    color: '#0A84FF',
    title: 'Keep APEX on your Home Screen',
    when: 'Once',
    steps: [
      <>Open your APEX link in <T>Safari</T>, tap <T>Share</T>, then <T>Add to Home Screen</T>. Always open APEX from that icon: Safari and the Home Screen icon keep separate data.</>,
      <>Updates install themselves. Close and reopen APEX to get the newest version.</>,
      <>Removing the icon from your Home Screen deletes its data. Save a backup first (see Backups below).</>,
    ],
  },
  {
    key: 'siri',
    icon: Mic,
    color: '#BF5AF2',
    title: 'Hey Siri, Tell APEX',
    when: 'Once, about 3 minutes',
    steps: [
      <>A Shortcut takes what you say and copies it. When you open APEX, tap <T>Paste it</T> on the purple bar at the top of Home.</>,
      <>For no-talking-to-Siri speed, put the shortcut on <T>Back Tap</T> (Settings › Accessibility › Touch › Back Tap) or the <T>Action button</T>.</>,
    ],
    open: ['siri', 'Open the Siri setup steps'],
  },
  {
    key: 'health',
    icon: HeartPulse,
    color: '#FF453A',
    title: 'Apple Health sync',
    when: 'Once, about 10 minutes, then 2 taps a day',
    steps: [
      <>A Shortcut reads steps, sleep, weight and active calories from Health and copies them. Back in APEX, tap <T>Paste</T> on the message at the top.</>,
      <>Run it from Train › Body › Readiness, <T>Sync from Health</T>. You can also add a Shortcuts automation that runs it when you open an app you use every morning. A set time often fails, because Health is locked while your iPhone is locked.</>,
    ],
    open: ['health', 'Open the Health setup steps'],
  },
  {
    key: 'calendar',
    icon: CalendarPlus,
    color: '#0A84FF',
    title: 'Google and iPhone Calendar on Home',
    when: 'Once (Google), or daily with a tap (iPhone)',
    steps: [
      <>Google Calendar comes in on its own after a one-time, 5-minute setup on your computer: you paste a small read-only script at script.google.com and give APEX its link.</>,
      <>iPhone Calendar (iCloud) needs a shortcut that copies the next two weeks; back in APEX tap <T>Paste</T>. Events that are already in Google, People, your Agenda or Upkeep are hidden as duplicates.</>,
    ],
    open: ['calendar', 'Open Calendar setup'],
  },
  {
    key: 'alerts',
    icon: CalendarPlus,
    color: '#FF9F0A',
    title: 'Reminders on your lock screen',
    when: 'Each time you want an alert',
    steps: [
      <>APEX has no server, so it can&rsquo;t send its own notifications. It uses your Calendar instead. On a task, med, chore, birthday or bedtime, tap the <T>Alert</T> or <T>… in iPhone Calendar</T> button.</>,
      <>iPhone opens the event. Tap <T>Add All</T> (or <T>Add to Calendar</T>). The alert then comes from the Calendar app, repeats included.</>,
      <>To change or stop one, edit or delete it in the <T>Calendar</T> app. Changing it in APEX doesn&rsquo;t update the calendar copy.</>,
    ],
  },
  {
    key: 'backup',
    icon: HardDriveDownload,
    color: '#30D158',
    title: 'Backups to iCloud Drive',
    when: 'Weekly (Autopilot reminds you)',
    steps: [
      <>Tap <T>Backup (.json)</T> in Data vault, or the weekly backup reminder on Home. In the share sheet tap <T>Save to Files</T> › <T>iCloud Drive</T> › <T>Save</T>. Your API keys and PIN are never in the file.</>,
      <>The <T>💾 Save Today to iCloud</T> button on Home saves a spreadsheet (.csv) of the day the same way.</>,
      <>APEX also keeps a restore point for each of the last 7 days on the phone, under Data vault › <T>Restore points</T>. These don&rsquo;t survive losing the phone.</>,
    ],
    open: ['vault', 'Open Data vault'],
  },
  {
    key: 'newphone',
    icon: PhoneForwarded,
    color: '#64D2FF',
    title: 'Moving to a new iPhone',
    when: 'When you switch phones',
    steps: [
      <>On the old phone, save a backup to iCloud Drive (above).</>,
      <>On the new phone, add APEX to the Home Screen, open Data vault, tap <T>Import (.json)</T> and pick the backup from Files.</>,
      <>Re-enter your API key and PIN (they&rsquo;re never in backups), and set up the Siri and Health shortcuts again if iCloud didn&rsquo;t bring them over.</>,
    ],
  },
  {
    key: 'paste',
    icon: ClipboardPaste,
    color: '#FFD60A',
    title: 'The “Paste” bubble',
    when: 'When pasting from Siri, Health or a recipe link',
    steps: [<>iPhone shows a small <T>Paste</T> bubble before any app can read what you copied. Tap it. That&rsquo;s iPhone protecting your clipboard, and it can&rsquo;t be turned off for web apps.</>],
  },
  {
    key: 'camera',
    icon: Camera,
    color: '#0A84FF',
    title: 'Camera and microphone',
    when: 'First use, sometimes again',
    steps: [
      <>The food scanner, barcode reader and pantry photos use the camera. The mic in the Home box uses the microphone. Tap <T>Allow</T> when iPhone asks.</>,
      <>Blocked by mistake? iPhone Settings › Apps › <T>Safari</T> › <T>Camera</T> (or <T>Microphone</T>) › <T>Ask</T> or <T>Allow</T>. On older iOS it&rsquo;s Settings › Safari.</>,
      <>If the mic still won&rsquo;t start, tap the text box and use the mic on your keyboard instead.</>,
    ],
  },
  {
    key: 'location',
    icon: MapPin,
    color: '#30D158',
    title: 'Location for auto gym pick',
    when: 'Only if you turn on auto gym',
    steps: [<>When iPhone asks, tap <T>Allow While Using</T>. To change it: Settings › Privacy &amp; Security › Location Services › <T>Safari Websites</T> › <T>While Using the App</T>.</>],
  },
  {
    key: 'haptics',
    icon: Vibrate,
    color: '#8E8E93',
    title: 'Taps you can feel',
    when: 'Optional',
    steps: [<>APEX gives a light tap on swipes and checkmarks. If you feel nothing, turn on Settings › Sounds &amp; Haptics › <T>System Haptics</T>.</>],
  },
  {
    key: 'gestures',
    icon: Hand,
    color: '#BF5AF2',
    title: 'Gestures inside APEX',
    when: 'No setup',
    steps: [<>Swipe a row left to delete (with Undo), press and hold for more options, drag a sheet down to close it, swipe from the left edge to go back, and pull down on a list to refresh.</>],
  },
];

export function IphoneGuideCard() {
  const { go } = useUI();
  const [openKey, setOpenKey] = useState(null);
  return (
    <div className="space-y-3">
      <Card>
        <p className="text-sub text-label2">
          APEX lives on your iPhone without an App Store app, so a few things go through iPhone itself: Shortcuts, Calendar, Files and permissions. Each one is below with exactly what to tap.
        </p>
        {!isStandalone() && <p className="mt-2 rounded-2xl bg-ember/10 p-3 text-foot text-ember">You&rsquo;re in Safari right now. Add APEX to your Home Screen first (the first item below).</p>}
      </Card>
      <ul className="liquid-glass divide-y divide-white/[0.07] overflow-hidden">
        {GUIDES.map((g) => {
          const I = g.icon;
          const open = openKey === g.key;
          return (
            <li key={g.key}>
              <button type="button" onClick={() => setOpenKey(open ? null : g.key)} aria-expanded={open} className="flex min-h-[60px] w-full items-center gap-3 px-4 text-left active:bg-white/5">
                <I size={20} className="shrink-0" style={{ color: g.color }} aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className="block text-body">{g.title}</span>
                  <span className="block truncate text-cap text-label2">{g.when}</span>
                </span>
                <ChevronDown size={18} className={cx('text-label3 transition-transform', open && 'rotate-180')} aria-hidden />
              </button>
              {open && (
                <div className="space-y-2 px-4 pb-4">
                  <ol className="space-y-2">
                    {g.steps.map((s, i) => (
                      <li key={i} className="flex gap-3">
                        <span className="grid h-6 w-6 shrink-0 place-items-center rounded-full font-round text-cap font-bold tabular-nums" style={{ background: `${g.color}26`, color: g.color }}>
                          {i + 1}
                        </span>
                        <p className="min-w-0 flex-1 text-sub text-label2">{s}</p>
                      </li>
                    ))}
                  </ol>
                  {g.open && (
                    <button type="button" onClick={() => go('more', g.open[0])} className="flex min-h-[44px] w-full items-center justify-between rounded-full bg-pill px-4 text-foot font-semibold text-signal">
                      {g.open[1]} <ChevronRight size={16} aria-hidden />
                    </button>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      <p className="px-1 text-cap text-label3">Menu names can differ slightly between iOS versions. If one doesn&rsquo;t match, search for it in iPhone Settings.</p>
    </div>
  );
}
