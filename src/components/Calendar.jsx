import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CalendarDays, ChevronRight, RefreshCw, ClipboardPaste, Copy, Check, EyeOff, Eye, MapPin, Unplug, ExternalLink, Smartphone } from 'lucide-react';
import { useStore } from '../state/store.jsx';
import { Card, CardHeader, Button, Sheet, Toggle, TextInput, Field, toast, confirmAsk, cx } from './ui.jsx';
import { CopyChip, T } from '../tabs/insights/Settings.jsx';
import { CAL_PREFIX, CAL_SHORTCUT_NAME, GOOGLE_SCRIPT, SOURCES, SYNC_EVERY_MIN, calendarEvents, checkGoogleUrl, eventsOn, fetchGoogle, googleDue, parseAppleClip, storeEvents, syncAge } from '../lib/calendar.js';
import { addDays, daysBetween, fmtDay, fmtTime, todayKey } from '../lib/util.js';
import { googleProblem, birthdayScanDue, fetchGoogleBirthdays } from '../lib/calendar.js';
import { setAwait, takeAwait } from '../lib/health.js';
import { importBirthdays } from '../lib/birthdays.js';

const AWAIT_KEY = 'apex_await_calendar'; // see setAwait in lib/health.js
const dayLabel = (k, today = todayKey()) => {
  const n = daysBetween(today, k);
  return n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : fmtDay(k, { short: true });
};
const KIND = { birthday: 'birthday', date: 'date', task: 'task', upkeep: 'chore', event: 'event' };

// ---------- syncing ----------

let running = null;
// Fetches Google and saves the result. Shared so Settings, Home and the host don't overlap.
export function syncGoogle(getState, updateMasterState, { quiet = true } = {}) {
  if (running) {
    if (!quiet) toast('Already syncing with Google…');
    return running;
  }
  const url = getState().calendar?.googleUrl;
  if (!url) return Promise.resolve(false);
  // iPhone pauses a Home Screen app in the background, which can stall the request.
  // A try that overlaps time in the background doesn't count as a failure.
  let wasHidden = typeof document !== 'undefined' && document.visibilityState === 'hidden';
  const onVis = () => {
    if (document.visibilityState === 'hidden') wasHidden = true;
  };
  document.addEventListener('visibilitychange', onVis);
  running = (async () => {
    try {
      const events = await fetchGoogle(url);
      let n = 0;
      updateMasterState((d) => {
        n = storeEvents(d, 'google', events);
        d.calendar.sources.google.version = events.version;
      });
      if (!quiet) toast(`✅ Google Calendar: ${n} ${n === 1 ? 'event' : 'events'} synced`);
      await scanBirthdays(getState, updateMasterState, { quiet });
      return true;
    } catch (e) {
      const msg = e?.message || 'Couldn’t sync Google Calendar.';
      const paused = wasHidden && e?.slow;
      updateMasterState((d) => {
        const g = d.calendar.sources.google || (d.calendar.sources.google = {});
        // Paused in the background: try again as soon as APEX is back on screen.
        g.lastTry = paused ? null : new Date().toISOString();
        if (!paused) {
          g.fails = (g.fails || 0) + 1;
          g.error = msg;
        }
      });
      if (!quiet) toast(msg);
      return false;
    } finally {
      document.removeEventListener('visibilitychange', onVis);
      running = null;
    }
  })();
  return running;
}

// Once a week (script v5 and up): every birthday in the next 12 months goes to People.
async function scanBirthdays(getState, updateMasterState, { quiet = true, force = false } = {}) {
  const st = getState();
  if (!force && !birthdayScanDue(st)) return;
  try {
    const events = await fetchGoogleBirthdays(st.calendar.googleUrl);
    let added = [];
    updateMasterState((d) => {
      added = importBirthdays(d, events);
      d.calendar.bdayScanAt = new Date().toISOString();
    });
    if (added.length && !quiet) toast(`🎂 Added ${added.length} ${added.length === 1 ? 'birthday' : 'birthdays'} from your calendar`);
  } catch {
    // Not important enough to bother you: the normal sync still brings birthdays in 6 weeks ahead.
  }
}

// Mounted in App.jsx: syncs Google on open, on return after 15 minutes, and every 15 minutes.
export function CalendarHost() {
  const { state, updateMasterState } = useStore();
  const latest = useRef(state);
  latest.current = state;
  const on = !!state.settings.enabledModules.calendarSync && !!state.calendar?.googleUrl;
  const tick = useCallback(() => {
    if (document.visibilityState !== 'visible') return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    if (googleDue(latest.current)) syncGoogle(() => latest.current, updateMasterState);
  }, [updateMasterState]);
  useEffect(() => {
    if (!on) return undefined;
    tick();
    const id = setInterval(tick, 60 * 1000);
    document.addEventListener('visibilitychange', tick);
    window.addEventListener('online', tick);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', tick);
      window.removeEventListener('online', tick);
    };
  }, [on, tick]);

  // Back from the iPhone Calendar shortcut: offer to paste what it copied.
  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState !== 'visible') return;
      if (!takeAwait(AWAIT_KEY)) return;
      toast('Back from iPhone Calendar. Paste the events it copied?', { sticky: true, action: { label: 'Paste', onClick: () => pasteApple(updateMasterState) } });
    };
    const first = setTimeout(onVis, 800); // iPhone may have closed APEX meanwhile
    document.addEventListener('visibilitychange', onVis);
    return () => {
      clearTimeout(first);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [updateMasterState]);
  return null;
}

export async function pasteApple(updateMasterState) {
  let text = '';
  try {
    text = await navigator.clipboard.readText();
  } catch {
    toast('iPhone blocked the paste. Tap Paste again and choose Allow Paste.');
    return false;
  }
  const events = parseAppleClip(text);
  if (!events) {
    toast(`Nothing to paste: run the “${CAL_SHORTCUT_NAME}” shortcut first.`);
    return false;
  }
  let n = 0;
  updateMasterState((d) => {
    n = storeEvents(d, 'apple', events);
    d.calendar.apple = true;
  });
  toast(`✅ iPhone Calendar: ${n} ${n === 1 ? 'event' : 'events'} added`);
  return true;
}

export function runCalendarShortcut() {
  setAwait(AWAIT_KEY);
  window.location.href = `shortcuts://run-shortcut?name=${encodeURIComponent(CAL_SHORTCUT_NAME)}`;
}

// ---------- Home ----------

function EventRow({ e, onKeep }) {
  return (
    <li className="flex items-center gap-3 rounded-2xl bg-pill px-3.5 py-2.5">
      <span className="w-[74px] shrink-0 font-round text-cap font-semibold tabular-nums text-label2">{e.time ? fmtTime(e.time) : 'All day'}</span>
      <span className="min-w-0 flex-1">
        <span className={cx('block truncate text-body', e.dup && 'text-label2')}>{e.title}</span>
        <span className="block truncate text-cap text-label3">
          {e.dup ? `Already in APEX as ${KIND[e.dup.kind] === 'event' ? 'an event' : `a ${KIND[e.dup.kind]}`}: ${e.dup.title}${e.dup.where ? ` (${e.dup.where})` : ''}` : [e.endTime && !e.endDate && `until ${fmtTime(e.endTime)}`, e.endDate && `until ${dayLabel(e.endDate)}`, e.where, `${SOURCES[e.source]}${e.cal ? ` · ${e.cal}` : ''}`].filter(Boolean).join(' · ')}
        </span>
      </span>
      {e.dup && onKeep && (
        <button type="button" onClick={() => onKeep(e)} className="min-h-[44px] shrink-0 px-1 text-cap font-semibold text-signal">
          Show it
        </button>
      )}
    </li>
  );
}

export function CalendarCard() {
  const { state, updateMasterState } = useStore();
  const [open, setOpen] = useState(false);
  const today = todayKey();
  const cal = state.calendar || {};
  const list = useMemo(() => calendarEvents(state, today, addDays(today, 1)), [state, today]);
  const todays = eventsOn(list, today);
  const hour = new Date().getHours();
  const tomorrow = hour >= 18 ? eventsOn(list, addDays(today, 1)).filter((e) => !todays.includes(e)) : [];
  const hidden = list.filter((e) => e.dup && e.date <= today && (e.endDate || e.date) >= today).length;
  const err = googleProblem(state);
  if (!cal.googleUrl && !cal.apple && !(cal.events || []).length) return null;
  const shown = todays.slice(0, 4);
  return (
    <Card>
      <button type="button" onClick={() => setOpen(true)} className="mb-2 flex min-h-[44px] w-full items-center px-1 text-left">
        <span className="flex-1 text-headline">Calendar</span>
        <span className="text-foot text-label2">{hidden ? `${hidden} duplicate${hidden === 1 ? '' : 's'} hidden` : ''}</span>
        <ChevronRight size={18} className="text-label3" aria-hidden />
      </button>
      {shown.length ? (
        <ul className="space-y-1.5">
          {shown.map((e) => (
            <EventRow key={e.key} e={e} />
          ))}
        </ul>
      ) : (
        <p className="flex min-h-[52px] items-center rounded-2xl bg-pill px-3.5 text-foot text-label2">Nothing on your calendar today.</p>
      )}
      {todays.length > 4 && <p className="mt-2 px-1 text-foot text-label2">{todays.length - 4} more today</p>}
      {tomorrow.length > 0 && (
        <p className="mt-2 px-1 text-foot text-label2">
          Tomorrow: {tomorrow[0].time ? `${fmtTime(tomorrow[0].time)} ` : ''}
          {tomorrow[0].title}
          {tomorrow.length > 1 ? ` and ${tomorrow.length - 1} more` : ''}
        </p>
      )}
      {err && <p className="mt-2 px-1 text-cap text-ember">Google: {err}</p>}
      <CalendarSheet open={open} onClose={() => setOpen(false)} />
    </Card>
  );
}

// Next 14 days, with duplicates folded away and a "Show it" for each.
export function CalendarSheet({ open, onClose }) {
  const { state, updateMasterState } = useStore();
  const [showDups, setShowDups] = useState(false);
  const today = todayKey();
  const list = useMemo(() => (open ? calendarEvents(state, today, addDays(today, 14)) : []), [open, state, today]);
  const dups = list.filter((e) => e.dup);
  const latest = useRef(state);
  latest.current = state;
  const days = [];
  for (let i = 0; i <= 14; i++) {
    const k = addDays(today, i);
    const xs = eventsOn(list, k);
    if (xs.length) days.push([k, xs]);
  }
  const keep = (e) =>
    updateMasterState((d) => {
      d.calendar.keep[e.key] = e.date;
    });
  const unkeep = (e) =>
    updateMasterState((d) => {
      delete d.calendar.keep[e.key];
    });
  const keptList = list.filter((e) => !e.dup && state.calendar?.keep?.[e.key]);
  const g = state.calendar?.sources?.google;
  const a = state.calendar?.sources?.apple;
  return (
    <Sheet open={open} onClose={onClose} title="Calendar">
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {state.calendar?.googleUrl && (
            <Button size="sm" icon={RefreshCw} onClick={() => syncGoogle(() => latest.current, updateMasterState, { quiet: false })}>
              Sync Google
            </Button>
          )}
          {state.calendar?.apple && (
            <Button size="sm" icon={ClipboardPaste} onClick={() => pasteApple(updateMasterState)}>
              Paste iPhone Calendar
            </Button>
          )}
        </div>
        <p className="text-cap text-label3">
          {[state.calendar?.googleUrl && `Google synced ${syncAge(g?.lastSync)}`, state.calendar?.apple && `iPhone pasted ${syncAge(a?.lastSync)}`].filter(Boolean).join(' · ')}
        </p>
        {days.length ? (
          days.map(([k, xs]) => (
            <section key={k}>
              <h4 className="mb-1.5 px-1 text-foot font-semibold text-label2">{dayLabel(k, today)}</h4>
              <ul className="space-y-1.5">
                {xs.map((e) => (
                  <EventRow key={e.key} e={e} />
                ))}
              </ul>
            </section>
          ))
        ) : (
          <p className="text-foot text-label2">Nothing in the next two weeks.</p>
        )}
        {dups.length > 0 && (
          <section>
            <button type="button" onClick={() => setShowDups((x) => !x)} className="flex min-h-[44px] w-full items-center gap-2 px-1 text-left text-foot font-semibold text-signal">
              {showDups ? <EyeOff size={16} aria-hidden /> : <Eye size={16} aria-hidden />}
              {showDups ? 'Hide duplicates' : `${dups.length} duplicate${dups.length === 1 ? '' : 's'} hidden`}
            </button>
            {showDups && (
              <ul className="space-y-1.5">
                {dups.map((e) => (
                  <EventRow key={e.key} e={{ ...e, title: `${dayLabel(e.date, today)}: ${e.title}` }} onKeep={keep} />
                ))}
              </ul>
            )}
          </section>
        )}
        {keptList.length > 0 && showDups && (
          <section>
            <h4 className="mb-1.5 px-1 text-foot font-semibold text-label2">You chose to show these</h4>
            <ul className="space-y-1.5">
              {keptList.map((e) => (
                <li key={e.key} className="flex items-center gap-2 rounded-2xl bg-pill px-3.5 py-1.5">
                  <span className="min-w-0 flex-1 truncate text-sub">{e.title}</span>
                  <button type="button" onClick={() => unkeep(e)} className="min-h-[44px] px-1 text-cap font-semibold text-signal">
                    Hide again
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </Sheet>
  );
}

// ---------- Settings › Calendar ----------

export function Steps({ items }) {
  return (
    <ol className="space-y-3">
      {items.map(({ text, copy }, i) => (
        <li key={i} className="flex gap-3">
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-signal/15 font-round text-foot font-bold tabular-nums text-signal">{i + 1}</span>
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
      ))}
    </ol>
  );
}

export function CopyScript() {
  const [done, setDone] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(GOOGLE_SCRIPT);
      setDone(true);
      setTimeout(() => setDone(false), 1800);
    } catch {
      toast('Copy was blocked. Press and hold the script text to copy it.');
    }
  };
  return (
    <div className="space-y-2">
      <Button full variant="primary" icon={done ? Check : Copy} onClick={copy}>
        {done ? 'Script copied' : 'Copy the APEX script'}
      </Button>
      <details className="rounded-2xl bg-pill px-3 py-2">
        <summary className="min-h-[36px] cursor-pointer text-foot font-semibold text-label2">See the script</summary>
        <pre className="mt-2 max-h-56 overflow-auto whitespace-pre-wrap break-words font-mono text-[11px] leading-snug text-label2">{GOOGLE_SCRIPT}</pre>
      </details>
    </div>
  );
}

// Older scripts only read the calendar. Version 2 also reads the caption of an
// Instagram, TikTok, YouTube or Facebook post for recipe imports. Same URL after updating.
export function UpdateScript({ title = 'Update your Google script', body = 'The new version adds Strava (your runs with pace, heart rate and map) and recipe imports from Instagram. About 2 minutes, once, on your computer. Your link stays the same.', after = 'Sync now' }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mb-3 rounded-2xl bg-signal/10 p-3">
      <p className="text-foot font-semibold">{title}</p>
      <p className="mt-0.5 text-foot text-label2">{body}</p>
      {open ? (
        <div className="mt-3 space-y-3">
          <Steps
            items={[
              { text: <>Open <T>script.google.com</T> and click your APEX project.</>, copy: ['script.google.com'] },
              { text: <>Select everything in the editor and delete it. Paste the new script (copy it below) and click the save icon.</> },
              { text: <>Click <T>Deploy</T> › <T>Manage deployments</T>. Click the pencil, set <T>Version</T> to <T>New version</T>, and click <T>Deploy</T>.</> },
              { text: <>If Google asks to allow access again, click <T>Authorize access</T>, then <T>Advanced</T> › <T>Go to project</T> › <T>Allow</T>.</> },
              { text: <>Come back here and tap <T>{after}</T>. This note goes away when the new script answers.</> },
            ]}
          />
          <CopyScript />
        </div>
      ) : (
        <Button size="sm" variant="primary" className="mt-2" onClick={() => setOpen(true)}>
          Show me how
        </Button>
      )}
    </div>
  );
}

export function CalendarSettings() {
  const { state, updateMasterState } = useStore();
  const cal = state.calendar || {};
  const [url, setUrl] = useState(cal.googleUrl || '');
  const [busy, setBusy] = useState(false);
  const [steps, setSteps] = useState(!cal.googleUrl);
  const [appleSteps, setAppleSteps] = useState(false);
  const latest = useRef(state);
  latest.current = state;
  const g = cal.sources?.google;
  const a = cal.sources?.apple;
  const on = !!state.settings.enabledModules.calendarSync;

  const connect = async () => {
    const bad = checkGoogleUrl(url);
    if (bad) {
      toast(bad);
      return;
    }
    setBusy(true);
    try {
      const events = await fetchGoogle(url);
      let n = 0;
      updateMasterState((d) => {
        d.calendar.googleUrl = url.trim();
        n = storeEvents(d, 'google', events);
        d.calendar.sources.google.version = events.version;
      });
      setSteps(false);
      if (events.version >= 5) scanBirthdays(() => ({ ...latest.current, calendar: { ...latest.current.calendar, googleUrl: url.trim() } }), updateMasterState, { quiet: false, force: true });
      toast(`✅ Connected. ${n} ${n === 1 ? 'event' : 'events'} from Google Calendar.`);
    } catch (e) {
      toast(e?.message || 'Couldn’t reach the script.');
    } finally {
      setBusy(false);
    }
  };
  const disconnect = async (source) => {
    const ok = await confirmAsk({
      title: source === 'google' ? 'Disconnect Google Calendar?' : 'Stop using iPhone Calendar?',
      message: 'APEX removes its copy of these events. Your calendar itself isn’t touched, and you can connect again any time.',
      confirm: 'Disconnect',
      danger: true,
    });
    if (!ok) return;
    updateMasterState((d) => {
      d.calendar.events = d.calendar.events.filter((e) => e.source !== source);
      delete d.calendar.sources[source];
      if (source === 'google') d.calendar.googleUrl = '';
      else d.calendar.apple = false;
    });
    if (source === 'google') setUrl('');
  };

  return (
    <div className="space-y-4">
      {!on && (
        <Card flat>
          <div className="flex items-center gap-3">
            <p className="flex-1 text-foot text-label2">Calendar is switched off, so Home won&rsquo;t show events and Google won&rsquo;t sync.</p>
            <Toggle checked={false} label="Turn Calendar on" onChange={() => updateMasterState((d) => void (d.settings.enabledModules.calendarSync = true))} />
          </div>
        </Card>
      )}

      <Card>
        <CardHeader icon={CalendarDays} tone="text-signal" title="Google Calendar" sub={cal.googleUrl ? `Synced ${syncAge(g?.lastSync)} · every ${SYNC_EVERY_MIN} min while APEX is open` : 'Automatic, once it’s set up'} />
        {cal.googleUrl ? (
          <>
            {g?.error && <p className="mb-3 rounded-2xl bg-ember/15 px-3 py-2 text-foot text-ember">{g.error}</p>}
            <p className="text-foot text-label2">
              {g?.count ?? 0} events from today to the next 6 weeks. New and changed events come in on their own each time you open APEX.
            </p>
            {(g?.version || 1) >= 5 && (g?.version || 1) < 7 && !!state.settings.geminiKey && <UpdateScript title="Update your Google script for Instagram reels" body="Version 7 has a second way to find a reel’s video when Instagram hides it, and tries another Gemini model when the first is busy. About 2 minutes on your computer. Your link stays the same." />}
            {(g?.version || 1) < 5 && ((g?.version || 1) >= 4 ? <UpdateScript title="Optional: update your Google script" body="Version 5 brings in every birthday for the next 12 months at once. Without it, birthdays still come in on their own, about 6 weeks before each one. About 2 minutes on your computer. Your link stays the same." /> : <UpdateScript />)}
            <div className="mt-3 flex flex-wrap gap-2">
              <Button size="sm" icon={RefreshCw} disabled={busy} onClick={() => syncGoogle(() => latest.current, updateMasterState, { quiet: false })}>
                Sync now
              </Button>
              <Button size="sm" variant="danger" icon={Unplug} onClick={() => disconnect('google')}>
                Disconnect
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setSteps((x) => !x)}>
                {steps ? 'Hide steps' : 'Setup steps'}
              </Button>
            </div>
          </>
        ) : (
          <p className="text-foot text-label2">APEX has no server, and Google doesn&rsquo;t let websites read its calendar links. So you give APEX its own small, read-only link from your Google account. It takes about 5 minutes, once, and is easiest on your computer.</p>
        )}
        {steps && (
          <div className="mt-4 space-y-4">
            <Steps
              items={[
                { text: <>On your computer, open this address and sign in with the Google account that has your calendar. Click <T>New project</T>.</>, copy: ['script.google.com'] },
                { text: <>Delete the few lines already in the editor. Copy the APEX script below (or open this page on your computer) and paste it in. Click the save icon.</> },
                { text: <>Click <T>Deploy</T> › <T>New deployment</T>. Click the gear next to &ldquo;Select type&rdquo; and choose <T>Web app</T>.</> },
                { text: <>Set <T>Execute as</T> to <T>Me</T> and <T>Who has access</T> to <T>Anyone</T>. Click <T>Deploy</T>.</> },
                { text: <>Google asks you to allow access. Click <T>Authorize access</T> and pick your account. If it says &ldquo;Google hasn&rsquo;t verified this app&rdquo;, that&rsquo;s because you wrote it yourself: click <T>Advanced</T>, then <T>Go to Untitled project</T>, then <T>Allow</T>.</> },
                { text: <>Copy the <T>Web app URL</T> (it ends in <T>/exec</T>). Send it to your phone (Notes or iMessage to yourself works), copy it, and paste it below.</> },
              ]}
            />
            <CopyScript />
            <Field label="Web app URL" hint="Only you should have this link: anyone with it can see your calendar. It’s kept on this phone and left out of backups.">
              <TextInput value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://script.google.com/macros/s/…/exec" autoCapitalize="off" autoCorrect="off" spellCheck={false} inputMode="url" />
            </Field>
            <Button full variant="primary" disabled={busy || !url.trim()} onClick={connect}>
              {busy ? 'Checking…' : cal.googleUrl ? 'Save and sync' : 'Connect'}
            </Button>
            <p className="text-cap text-label3">The script only reads. It can&rsquo;t change or delete anything in your calendar. To stop it, delete the project at script.google.com.</p>
          </div>
        )}
      </Card>

      <Card>
        <CardHeader icon={Smartphone} tone="text-vital" title="iPhone Calendar" sub={cal.apple ? `Pasted ${syncAge(a?.lastSync)} · ${a?.count ?? 0} events` : 'Optional: iCloud and other calendars on your phone'} />
        <p className="text-foot text-label2">Websites can&rsquo;t read iPhone Calendar, so a shortcut copies the next two weeks and APEX pastes them, like Apple Health. Events that are already in Google are hidden as duplicates.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button size="sm" icon={ExternalLink} onClick={runCalendarShortcut}>
            Run the shortcut
          </Button>
          <Button size="sm" icon={ClipboardPaste} onClick={() => pasteApple(updateMasterState)}>
            Paste
          </Button>
          {cal.apple && (
            <Button size="sm" variant="danger" icon={Unplug} onClick={() => disconnect('apple')}>
              Stop
            </Button>
          )}
          <Button size="sm" variant="ghost" onClick={() => setAppleSteps((x) => !x)}>
            {appleSteps ? 'Hide steps' : 'Setup steps'}
          </Button>
        </div>
        {appleSteps && (
          <div className="mt-4">
            <Steps
              items={[
                { text: <>Open <T>Shortcuts</T>, tap <T>+</T>, tap the name at the top, choose <T>Rename</T> and paste:</>, copy: [CAL_SHORTCUT_NAME] },
                { text: <>Add this action. Tap <T>Add Filter</T> and make it <T>Start Date is in the next 14 days</T>. Turn <T>Limit</T> off.</>, copy: ['Find Calendar Events'] },
                { text: <>Add <T>Repeat with Each</T>. Inside the repeat, add a <T>Text</T> action.</>, copy: ['Repeat with Each', 'Text'] },
                {
                  text: (
                    <>
                      In the Text box, build this line using <T>Repeat Item</T> (tap it, then pick the detail): <T>Title</T> | <T>Start Date</T> | <T>End Date</T> | <T>Is All Day</T> | <T>Calendar</T>. Type a <T>|</T> between each. Tap each date, choose <T>Date Format</T> › <T>ISO 8601</T>, and turn on <T>Include ISO 8601 Time</T>.
                    </>
                  ),
                  copy: ['|'],
                },
                { text: <>After <T>End Repeat</T>, add a <T>Text</T> action. Paste this, press return, then insert <T>Repeat Results</T>:</>, copy: [CAL_PREFIX] },
                { text: <>Add <T>Copy to Clipboard</T> as the last action and tap <T>Done</T>.</>, copy: ['Copy to Clipboard'] },
                { text: <>Optional, to keep it fresh: in Shortcuts › <T>Automation</T>, add a <T>Time of Day</T> automation (for example 7 AM daily) that runs it, set to <T>Run Immediately</T>. Then just tap <T>Paste iPhone Calendar</T> on Home&rsquo;s calendar.</> },
              ]}
            />
            <p className="mt-3 text-cap text-label3">Tip: if your Google account is also added to iPhone Calendar, the same events come in twice. APEX spots those and keeps one.</p>
          </div>
        )}
      </Card>

      <Card>
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-body">Add birthdays to People</p>
            <p className="text-cap text-label2">
              Birthdays in your calendars show up in Life › People › Birthdays on their own. Ones you already have are skipped, a birthday you typed is never changed, and one you delete stays deleted.
              {cal.bdayLast ? ` Last added: ${cal.bdayLast.names.slice(0, 3).join(', ')}${cal.bdayLast.count > 3 ? ` and ${cal.bdayLast.count - 3} more` : ''}.` : ''}
            </p>
          </div>
          <Toggle checked={cal.birthdays !== false} label="Add birthdays to People" onChange={(v) => updateMasterState((d) => void (d.calendar.birthdays = v))} />
        </div>
      </Card>

      <Card>
        <CardHeader icon={EyeOff} tone="text-ember" title="Duplicates" sub="Worked out fresh every time, nothing is deleted" />
        <p className="text-foot text-label2">An event is hidden from Home when APEX already has it:</p>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-foot text-label2">
          <li>the same event in Google and iPhone Calendar, or in two calendars (same day, same time, same name);</li>
          <li>a birthday you have under People (Google&rsquo;s &ldquo;Sam&rsquo;s birthday&rdquo; matches Sam&rsquo;s birthday in APEX);</li>
          <li>a countdown, anniversary or renewal under People › Dates on the same day;</li>
          <li>a task in your Agenda on the same day with the same name (and time, if both have one);</li>
          <li>a chore in Upkeep that&rsquo;s due that day.</li>
        </ul>
        <p className="mt-2 text-foot text-label2">
          Hidden events are listed at the bottom of the calendar sheet (tap <T>Calendar</T> on Home). Tap <T>Show it</T> if APEX got one wrong.
        </p>
      </Card>
      <p className="px-1 text-cap text-label3">
        <MapPin size={12} className="mr-1 inline" aria-hidden />
        Events stay on this phone. APEX keeps yesterday through the next 6 weeks and refreshes them on each sync.
      </p>
    </div>
  );
}
