// Settings › Strava, the background sync, and the little route map.
// Logic and the data shape live in lib/strava.js; the Google script side is in
// lib/calendar.js (GOOGLE_SCRIPT, version 3).
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Activity, RefreshCw, Unplug, ExternalLink, Check } from 'lucide-react';
import { useStore } from '../state/store.jsx';
import { useUI } from '../state/ui.jsx';
import { Card, CardHeader, Button, Field, TextInput, toast, confirmAsk } from './ui.jsx';
import { Steps, UpdateScript } from './Calendar.jsx';
import { T } from '../tabs/insights/Settings.jsx';
import { STRAVA_EVERY_MIN, callScript, decodePolyline, importStrava, stravaAuthUrl, stravaData, stravaDue, syncAfter } from '../lib/strava.js';
import { syncAge } from '../lib/calendar.js';

const AWAIT_KEY = 'apex_await_strava';
const ensure = (d) => (d.strava = { ...stravaData(d), ...(d.strava || {}) });

let running = null;
// Pulls new activities and saves them. Shared so Settings and the host don't overlap.
export function syncStrava(getState, updateMasterState, { quiet = true } = {}) {
  if (running) return running;
  const state = getState();
  const url = state.calendar?.googleUrl;
  if (!url || !stravaData(state).connected) return Promise.resolve(false);
  running = (async () => {
    try {
      const data = await callScript(url, { strava: 'activities', after: syncAfter(state) });
      // Count on a copy first: the real change is applied by React later.
      const latestState = getState();
      const preview = importStrava(structuredClone({ workouts: latestState.workouts || [], customExercises: latestState.customExercises || [], settings: latestState.settings || {} }), data.activities || []);
      updateMasterState((d) => {
        const s = ensure(d);
        s.lastTry = new Date().toISOString();
        s.connected = !!data.strava.connected;
        s.athlete = data.strava.athlete || s.athlete;
        s.error = data.error || null;
        if (!data.error) s.lastSync = s.lastTry;
        const r = importStrava(d, data.activities || []);
        s.count = (s.count || 0) + r.added;
      });
      const n = preview.added;
      if (n) toast(`🏃 ${n} new ${n === 1 ? 'activity' : 'activities'} from Strava. Rate how hard ${n === 1 ? 'it was' : 'they were'} for your recovery map.`, { duration: 5000 });
      else if (!quiet) toast(data.error || 'Strava is up to date.');
      return true;
    } catch (e) {
      updateMasterState((d) => {
        const s = ensure(d);
        s.lastTry = new Date().toISOString();
        s.error = e?.message || 'Couldn’t reach Strava.';
      });
      if (!quiet) toast(e?.message || 'Couldn’t reach Strava.');
      return false;
    } finally {
      running = null;
    }
  })();
  return running;
}

// Mounted in App.jsx: syncs on open, on return, and every 15 minutes while open.
export function StravaHost() {
  const { state, updateMasterState } = useStore();
  const latest = useRef(state);
  latest.current = state;
  const on = stravaData(state).connected && !!state.calendar?.googleUrl;
  const tick = useCallback(() => {
    if (document.visibilityState !== 'visible') return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    if (stravaDue(latest.current)) syncStrava(() => latest.current, updateMasterState);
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
  return null;
}

// A small drawing of the route from Strava's summary map.
export function RouteMap({ polyline, size = 44, className = '', stroke = '#FC4C02' }) {
  const path = useMemo(() => {
    const pts = decodePolyline(polyline);
    if (pts.length < 2) return '';
    const lat0 = (pts.reduce((a, p) => a + p[0], 0) / pts.length) * (Math.PI / 180);
    const xy = pts.map(([la, ln]) => [ln * Math.cos(lat0), -la]);
    const xs = xy.map((p) => p[0]);
    const ys = xy.map((p) => p[1]);
    const minX = Math.min(...xs);
    const minY = Math.min(...ys);
    const span = Math.max(Math.max(...xs) - minX, Math.max(...ys) - minY) || 1;
    const pad = 4;
    const k = (100 - pad * 2) / span;
    const offX = (100 - (Math.max(...xs) - minX) * k) / 2;
    const offY = (100 - (Math.max(...ys) - minY) * k) / 2;
    return xy.map(([x, y], i) => `${i ? 'L' : 'M'}${((x - minX) * k + offX).toFixed(1)} ${((y - minY) * k + offY).toFixed(1)}`).join('');
  }, [polyline]);
  if (!path) return null;
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} className={className} role="img" aria-label="Route map">
      <path d={path} fill="none" stroke={stroke} strokeWidth={size > 80 ? 3 : 6} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const appUrl = () => (typeof window !== 'undefined' ? window.location.origin + window.location.pathname : 'https://truegaming3.github.io/apex-os/');

export function StravaSettings() {
  const { state, updateMasterState } = useStore();
  const { go } = useUI();
  const s = stravaData(state);
  const url = state.calendar?.googleUrl;
  const latest = useRef(state);
  latest.current = state;
  const [script, setScript] = useState({ checked: false, old: false, app: false, error: '' });
  const [id, setId] = useState(s.clientId || '');
  const [secret, setSecret] = useState('');
  const [busy, setBusy] = useState(false);

  const check = useCallback(async (quiet = true) => {
    if (!url) return;
    try {
      const data = await callScript(url, { strava: 'status' });
      setScript({ checked: true, old: false, app: !!data.strava.app, error: '' });
      updateMasterState((d) => {
        const x = ensure(d);
        const was = x.connected;
        x.connected = !!data.strava.connected;
        x.athlete = data.strava.athlete || '';
        if (data.strava.id && !x.clientId) x.clientId = data.strava.id;
        if (!was && x.connected) x.lastTry = null; // sync straight away
      });
      if (data.strava.connected) syncStrava(() => latest.current, updateMasterState);
      if (!quiet) toast(data.strava.connected ? '✅ Strava is connected.' : 'The script is up to date.');
    } catch (e) {
      setScript({ checked: true, old: !!e?.old, app: false, error: e?.old ? '' : e?.message || '' });
      if (!quiet) toast(e?.message || 'Couldn’t reach your Google script.');
    }
  }, [url, updateMasterState]);

  useEffect(() => {
    check();
    // Back from Strava's Authorize page: see if it worked.
    const onVis = () => {
      if (document.visibilityState !== 'visible') return;
      let since = 0;
      try {
        since = Number(sessionStorage.getItem(AWAIT_KEY) || 0);
        sessionStorage.removeItem(AWAIT_KEY);
      } catch {
        /* ignore */
      }
      if (since && Date.now() - since < 15 * 60000) check(false);
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [check]);

  const saveKeys = async () => {
    setBusy(true);
    try {
      const data = await callScript(url, { strava: 'setup', id: id.trim(), secret: secret.trim() });
      if (data.error) throw new Error(data.error);
      updateMasterState((d) => void (ensure(d).clientId = id.trim()));
      setScript((x) => ({ ...x, app: true }));
      setSecret('');
      toast('Saved. Now tap Connect Strava.');
    } catch (e) {
      toast(e?.message || 'Couldn’t save the keys.');
    } finally {
      setBusy(false);
    }
  };

  const connect = () => {
    try {
      sessionStorage.setItem(AWAIT_KEY, String(Date.now()));
    } catch {
      /* ignore */
    }
    window.location.href = stravaAuthUrl(s.clientId || id.trim(), url);
  };

  const disconnect = async () => {
    const ok = await confirmAsk({ title: 'Disconnect Strava?', message: 'New activities stop coming in. Runs already in APEX stay, and Strava itself isn’t touched.', confirm: 'Disconnect', danger: true });
    if (!ok) return;
    try {
      await callScript(url, { strava: 'disconnect' });
    } catch {
      /* the script may be unreachable; forget the connection here anyway */
    }
    updateMasterState((d) => {
      const x = ensure(d);
      x.connected = false;
      x.athlete = '';
      x.error = null;
    });
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader icon={Activity} tone="text-ember" title="Strava" sub={s.connected ? `Connected${s.athlete ? ` as ${s.athlete}` : ''} · synced ${syncAge(s.lastSync)}` : 'Needs a paid Strava subscription'} />
        {!s.connected && (
          <div className="mb-3 rounded-2xl bg-ember/15 p-3 text-foot">
            <p className="font-semibold text-ember">Strava now needs a paid Strava subscription for this</p>
            <p className="mt-0.5 text-label2">
              Since 2026, Strava only lets subscribers make the key below. For free, import your Watch workouts from the Health app instead: same detail, heart rate and routes included.
            </p>
            <Button size="sm" variant="primary" className="mt-2" onClick={() => go('more', 'health')}>
              Use the free Health import
            </Button>
          </div>
        )}
        {s.connected ? (
          <>
            {s.error && <p className="mb-3 rounded-2xl bg-ember/15 px-3 py-2 text-foot text-ember">{s.error}</p>}
            <p className="text-foot text-label2">
              Your Apple Watch sends each run, walk and ride to Strava, and APEX picks them up every {STRAVA_EVERY_MIN} minutes while it&rsquo;s open. {s.count ? `${s.count} so far.` : ''} A run you also logged by hand isn&rsquo;t doubled: it just gains the heart rate and map.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Button size="sm" icon={RefreshCw} onClick={() => syncStrava(() => latest.current, updateMasterState, { quiet: false })}>
                Sync now
              </Button>
              <Button size="sm" variant="danger" icon={Unplug} onClick={disconnect}>
                Disconnect
              </Button>
            </div>
          </>
        ) : !url ? (
          <>
            <p className="text-foot text-label2">APEX talks to Strava through the small Google script that also brings in your calendar. Set that up first (about 5 minutes, once), then come back here.</p>
            <Button full variant="primary" className="mt-3" onClick={() => go('more', 'calendar')}>
              Set up the Google script
            </Button>
          </>
        ) : script.old ? (
          <>
            <UpdateScript title="Update your Google script for Strava" body="Your script is from before Strava. Paste the new version and redeploy it: about 2 minutes on your computer. Your link stays the same." after="Check again" />
            <Button full onClick={() => check(false)}>
              Check again
            </Button>
          </>
        ) : (
          <div className="space-y-4">
            <p className="text-foot text-label2">
              Strava gives APEX each workout on its own: distance, time, pace, heart rate, climb and the route. Make sure the <T>Strava</T> app on your iPhone is set to sync your Apple Watch workouts (Strava › You › Settings › Applications › Health).
            </p>
            {script.error && <p className="rounded-2xl bg-ember/15 px-3 py-2 text-foot text-ember">{script.error}</p>}
            <section>
              <h4 className="mb-2 text-headline">1. Make your Strava key (once)</h4>
              <Steps
                items={[
                  { text: <>Open Strava&rsquo;s API page and sign in. On iPhone it opens the full website, which is fine.</>, copy: ['strava.com/settings/api'] },
                  { text: <>Fill in <T>Application Name</T>, <T>Category</T> (Training) and <T>Website</T> with these:</>, copy: ['APEX', 'Training', appUrl()] },
                  { text: <>Set <T>Authorization Callback Domain</T> to this exactly. It&rsquo;s where Strava sends you after you say yes.</>, copy: ['script.google.com'] },
                  { text: <>Tick the agreement and tap <T>Create</T>. If it asks for an app icon, upload any picture.</> },
                  { text: <>Copy the <T>Client ID</T> and the <T>Client Secret</T> (tap <T>Show</T> first) into the boxes below.</> },
                ]}
              />
              <Button full variant="glass" icon={ExternalLink} className="mt-3" onClick={() => window.open('https://www.strava.com/settings/api', '_blank', 'noopener')}>
                Open strava.com/settings/api
              </Button>
              <div className="mt-3 grid gap-2">
                <Field label="Client ID">
                  <TextInput value={id} onChange={(e) => setId(e.target.value.replace(/\D/g, ''))} placeholder="123456" inputMode="numeric" />
                </Field>
                <Field label="Client Secret" hint="Stays in your Google script. APEX doesn’t keep it.">
                  <TextInput value={secret} onChange={(e) => setSecret(e.target.value.trim())} placeholder="40 letters and numbers" autoCapitalize="off" autoCorrect="off" spellCheck={false} />
                </Field>
                <Button full variant="primary" disabled={busy || !id || secret.length < 20} onClick={saveKeys} icon={script.app ? Check : undefined}>
                  {busy ? 'Saving…' : script.app ? 'Saved. Save again' : 'Save keys'}
                </Button>
              </div>
            </section>
            <section>
              <h4 className="mb-2 text-headline">2. Connect</h4>
              <p className="mb-2 text-foot text-label2">Strava asks if APEX can see your activities. Tap <T>Authorize</T>, then come back to APEX. Your last 30 days come in right away.</p>
              <Button full variant="vital" size="lg" disabled={!script.app || !(s.clientId || id)} onClick={connect}>
                Connect Strava
              </Button>
            </section>
          </div>
        )}
      </Card>
    </div>
  );
}
