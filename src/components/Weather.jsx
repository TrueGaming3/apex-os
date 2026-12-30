// The forecast beside your day (lib/weather.js): a line for today, a small mark
// for the days ahead, the best time to run, and the sheet behind them.
import React, { useState } from 'react';
import { ChevronRight, Cloud, CloudDrizzle, CloudFog, CloudLightning, CloudRain, CloudSnow, CloudSun, LocateFixed, MapPin, RefreshCw, Search, Sun, Umbrella, Moon, CloudMoon } from 'lucide-react';
import { useStore } from '../state/store.jsx';
import { useNow } from '../state/ui.jsx';
import { Button, Sheet, TextInput, toast, cx } from './ui.jsx';
import { withUndo } from './gestures.jsx';
import { addressFor, searchPlaces } from '../lib/geo.js';
import { bestRunTime, forgetWeather, hourWord, loadWeather, roundPlace, runTip, runWords, sky, useWeather, wetLine } from '../lib/weather.js';
import { addDays, fmtDay, todayKey } from '../lib/util.js';

const ICON = { clear: Sun, partly: CloudSun, cloud: Cloud, fog: CloudFog, drizzle: CloudDrizzle, rain: CloudRain, snow: CloudSnow, storm: CloudLightning };
const TONE = { clear: '#FFD60A', partly: '#FFD60A', cloud: '#A9B2C3', fog: '#A9B2C3', drizzle: '#64B5FF', rain: '#64B5FF', snow: '#DDF3FF', storm: '#BF9BFF' };

export function SkyIcon({ code, size = 18, night = false, className = '' }) {
  const s = sky(code);
  const I = night && s.key === 'clear' ? Moon : night && s.key === 'partly' ? CloudMoon : ICON[s.key];
  return <I size={size} className={cx('shrink-0', className)} style={{ color: night && ['clear', 'partly'].includes(s.key) ? '#C9D1DE' : TONE[s.key] }} aria-label={s.label} />;
}
const isNight = (d, h) => d.sunrise != null && (h < Math.floor(d.sunrise) || h > d.sunset);

// Today's line. With no place chosen yet it is a one-tap offer that can be
// turned down for good (`ask`).
export function WeatherLine({ ask = false, className = '' }) {
  const { state, updateMasterState } = useStore();
  const [open, setOpen] = useState(false);
  const w = useWeather(state);
  const hour = new Date(useNow(w.on, 60000)).getHours();
  const sheet = <WeatherSheet open={open} onClose={() => setOpen(false)} w={w} />;
  if (!w.on) {
    if (!ask || state.settings.weather === false) return null;
    return (
      <div className={cx('flex items-center gap-1 rounded-2xl bg-pill pr-1.5', className)}>
        <button type="button" onClick={() => setOpen(true)} className="flex min-h-[48px] min-w-0 flex-1 items-center gap-2.5 pl-3.5 text-left text-sub">
          <CloudSun size={18} className="shrink-0 text-[#FFD60A]" aria-hidden /> Add the forecast to your day
        </button>
        <button type="button" onClick={() => withUndo(updateMasterState, 'No forecast. You can add it in Settings › Profile and targets.', (d) => void (d.settings.weather = false))} className="min-h-[44px] px-2.5 text-foot text-label2">
          No thanks
        </button>
        {sheet}
      </div>
    );
  }
  const d = w.today;
  const now = d?.hours.find((x) => x.h === hour);
  const wet = wetLine(d, hour);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={cx('flex min-h-[48px] w-full items-center gap-2.5 rounded-2xl bg-pill px-3.5 text-left active:scale-[0.99]', className)}>
        {d ? <SkyIcon code={(now || d).code} night={isNight(d, hour)} /> : <CloudSun size={18} className="shrink-0 text-label2" aria-hidden />}
        <span className="min-w-0 flex-1 truncate text-sub">
          {d ? (
            <>
              <span className="font-round font-semibold tabular-nums">{now ? `${now.t}°` : `${d.hi}°`}</span> {wet.replace(/ (likely|possible)/, '') || sky((now || d).code).label}
            </>
          ) : w.failed ? (
            'Forecast not reachable right now'
          ) : (
            'Getting the forecast'
          )}
        </span>
        {d && (
          <span className="shrink-0 font-round text-foot tabular-nums text-label2">
            {d.hi}° / {d.lo}°
          </span>
        )}
        <ChevronRight size={16} className="shrink-0 text-label3" aria-hidden />
      </button>
      {sheet}
    </>
  );
}

// Beside a day's name in the agenda.
export function DayWeather({ date }) {
  const { state } = useStore();
  const d = useWeather(state).days[date];
  if (!d) return null;
  return (
    <span className="ml-2 inline-flex items-center gap-1 align-[-2px] font-round text-cap font-normal tabular-nums text-label2">
      <SkyIcon code={d.code} size={14} /> {d.hi}°
      {d.rain >= 40 && <span className="text-[#64B5FF]">{d.rain}%</span>}
    </span>
  );
}

// On the run plan: when to go, and what to know before you do.
export function RunWeather({ date }) {
  const { state } = useStore();
  const w = useWeather(state);
  const today = todayKey();
  const day = date < today ? today : date;
  const d = w.days[day];
  const hour = new Date(useNow(w.on, 60000)).getHours();
  if (!w.on) return <WeatherLine ask className="mt-3 !bg-white/[0.05]" />;
  // Late in the day there may be no good hour left: show tomorrow's instead.
  const now = d && bestRunTime(d, day === today ? hour : 0);
  const b = now || bestRunTime(w.days[addDays(day, 1)]);
  if (!b) return null;
  const when = now ? (day === today && b.h === hour ? 'Go now' : `Best time ${hourWord(b.h)}`) : `Tomorrow ${hourWord(b.h)}`;
  const tip = runTip(b);
  return (
    <div className="mt-3 flex items-start gap-2.5 rounded-xl bg-white/[0.05] px-3 py-2.5">
      <SkyIcon code={b.code} className="mt-0.5" />
      <p className="min-w-0 flex-1 text-foot">
        <span className="font-semibold">{when}</span>
        <span className="text-label2">
          : {runWords(b)}.{tip && ` ${tip}`}
        </span>
      </p>
    </div>
  );
}

function PlacePicker({ onDone }) {
  const { updateMasterState } = useStore();
  const [q, setQ] = useState('');
  const [hits, setHits] = useState(null);
  const [busy, setBusy] = useState('');
  const [err, setErr] = useState('');
  const save = (name, p) => {
    updateMasterState((d) => {
      d.settings.weather = { name, ...roundPlace(p) };
    });
    toast(`Forecast on for ${name}`);
    onDone();
  };
  const here = () => {
    setErr('');
    if (!navigator.geolocation) return setErr('This browser can’t share its location. Type your town instead.');
    setBusy('here');
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const p = { lat: pos.coords.latitude, lon: pos.coords.longitude };
        // Ask for the town's name with the rounded position too.
        const r = roundPlace(p);
        const a = await addressFor({ lat: r.lat, lng: r.lon });
        const parts = a.split(', ');
        setBusy('');
        save(parts.length > 1 ? parts[parts.length - 2] : parts[0] || 'Your area', p);
      },
      (e) => {
        setBusy('');
        setErr(e.code === 1 ? 'Location is turned off for APEX. Type your town instead.' : 'Couldn’t find where you are. Type your town instead.');
      },
      { timeout: 12000, maximumAge: 6e5 },
    );
    return undefined;
  };
  const find = async () => {
    if (q.trim().length < 3) return setErr('Type at least 3 letters.');
    setErr('');
    setBusy('find');
    try {
      const r = await searchPlaces(q);
      setHits(r);
      if (!r.length) setErr('No place by that name. Try adding the state.');
    } catch {
      setErr('Couldn’t search right now. Check your connection.');
    }
    setBusy('');
    return undefined;
  };
  return (
    <div className="space-y-3">
      <p className="text-sub text-label2">Pick a place and the forecast shows up beside your day and your runs.</p>
      <Button variant="primary" full icon={LocateFixed} onClick={here} disabled={!!busy}>
        {busy === 'here' ? 'Finding you' : 'Use where I am'}
      </Button>
      <form className="flex gap-2" onSubmit={(e) => (e.preventDefault(), find())}>
        <TextInput value={q} onChange={(e) => setQ(e.target.value)} placeholder="Or type a town or zip code" aria-label="Town or zip code" enterKeyHint="search" />
        <Button type="submit" icon={Search} disabled={!!busy} aria-label="Search">
          {busy === 'find' ? 'Looking' : 'Find'}
        </Button>
      </form>
      {err && <p className="px-1 text-foot text-ember" role="alert">{err}</p>}
      {hits?.length > 0 && (
        <ul className="space-y-1.5">
          {hits.map((h, i) => (
            <li key={i}>
              <button type="button" onClick={() => save(h.name || h.address, h)} className="flex min-h-[52px] w-full items-center gap-3 rounded-2xl bg-pill px-3.5 text-left active:scale-[0.98]">
                <MapPin size={17} className="shrink-0 text-signal" aria-hidden />
                <span className="min-w-0">
                  <span className="block truncate text-body">{h.name}</span>
                  <span className="block truncate text-cap text-label2">{h.address}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="px-1 text-cap text-label2">Free, with no account. APEX only sends the position rounded to about a kilometre, never your name or anything you log. Weather by Open-Meteo, place names by OpenStreetMap.</p>
    </div>
  );
}

export function WeatherSheet({ open, onClose, w }) {
  const { state, updateMasterState } = useStore();
  const [moving, setMoving] = useState(false);
  const [busy, setBusy] = useState(false);
  const hour = new Date().getHours();
  const close = () => {
    setMoving(false);
    onClose();
  };
  if (!w.on || moving)
    return (
      <Sheet open={open} onClose={close} title={moving ? 'Change place' : 'Forecast'}>
        <PlacePicker onDone={() => (moving ? setMoving(false) : close())} />
      </Sheet>
    );
  const today = todayKey();
  const d = w.today;
  const next = d ? [...d.hours.filter((x) => x.h >= hour), ...(w.days[addDays(today, 1)]?.hours || []).map((x) => ({ ...x, tomorrow: true }))].slice(0, 16) : [];
  const keys = Object.keys(w.days).filter((k) => k >= today).sort();
  const lows = keys.map((k) => w.days[k].lo);
  const highs = keys.map((k) => w.days[k].hi);
  const lo = Math.min(...lows);
  const span = Math.max(1, Math.max(...highs) - lo);
  const refresh = async () => {
    setBusy(true);
    try {
      await loadWeather(state.settings.weather, true);
      toast('Forecast updated');
    } catch {
      toast('Couldn’t reach the forecast. Showing the last one.');
    }
    setBusy(false);
  };
  const run = d && bestRunTime(d, hour);
  return (
    <Sheet open={open} onClose={close} title={w.name}>
      <div className="space-y-5">
        {d ? (
          <>
            <div className="flex items-center gap-4">
              <SkyIcon code={(next[0] || d).code} size={52} night={isNight(d, hour)} />
              <div>
                <p className="font-round text-[44px] font-bold leading-none tabular-nums">{(next[0] || { t: d.hi }).t}°</p>
                <p className="mt-1 text-sub text-label2">
                  {sky((next[0] || d).code).label}. High {d.hi}°, low {d.lo}°.
                </p>
              </div>
            </div>
            {wetLine(d, hour) && (
              <p className="flex items-center gap-2 rounded-2xl bg-[#64B5FF]/15 px-3.5 py-3 text-sub text-[#9ed0ff]">
                <Umbrella size={17} className="shrink-0" aria-hidden /> {wetLine(d, hour)}
              </p>
            )}
            <ul className="no-scrollbar -mx-4 flex gap-1 overflow-x-auto px-4" aria-label="Hour by hour">
              {next.map((x, i) => (
                <li key={i} className="flex w-[54px] shrink-0 flex-col items-center gap-1.5 rounded-2xl bg-pill py-2.5">
                  <span className="text-[11px] text-label2">{i ? hourWord(x.h) : 'Now'}</span>
                  <SkyIcon code={x.code} night={isNight(x.tomorrow ? w.days[addDays(today, 1)] : d, x.h)} />
                  <span className="font-round text-sub font-semibold tabular-nums">{x.t}°</span>
                  <span className={cx('font-round text-[11px] tabular-nums', x.rain >= 30 ? 'text-[#64B5FF]' : 'text-label3')}>{x.rain}%</span>
                </li>
              ))}
            </ul>
            {run && (
              <p className="px-1 text-foot text-label2">
                Best time left today to be outside: <span className="font-semibold text-white">{run.h === hour ? 'now' : hourWord(run.h)}</span>, {runWords(run)}.
              </p>
            )}
            <ul className="divide-y divide-white/[0.07] rounded-2xl bg-pill px-3.5">
              {keys.map((k) => {
                const x = w.days[k];
                return (
                  <li key={k} className="flex min-h-[46px] items-center gap-3 text-sub">
                    <span className="w-[74px] shrink-0">{k === today ? 'Today' : fmtDay(k).split(',')[0]}</span>
                    <SkyIcon code={x.code} />
                    <span className={cx('w-9 shrink-0 font-round text-cap tabular-nums', x.rain >= 30 ? 'text-[#64B5FF]' : 'text-label3')}>{x.rain}%</span>
                    <span className="w-8 shrink-0 text-right font-round tabular-nums text-label2">{x.lo}°</span>
                    <span className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-white/10" aria-hidden>
                      <span className="absolute h-full rounded-full bg-gradient-to-r from-[#64B5FF] to-[#FFB340]" style={{ left: `${((x.lo - lo) / span) * 100}%`, right: `${100 - ((x.hi - lo) / span) * 100}%` }} />
                    </span>
                    <span className="w-8 shrink-0 text-right font-round font-semibold tabular-nums">{x.hi}°</span>
                  </li>
                );
              })}
            </ul>
          </>
        ) : (
          <p className="text-sub text-label2">{w.failed ? 'The forecast isn’t reachable right now. It loads by itself when you’re back online.' : 'Getting the forecast.'}</p>
        )}
        <div className="grid grid-cols-2 gap-2">
          <Button icon={RefreshCw} onClick={refresh} disabled={busy || w.demo}>
            {busy ? 'Updating' : 'Update'}
          </Button>
          <Button icon={MapPin} onClick={() => setMoving(true)}>
            Change place
          </Button>
        </div>
        <button
          type="button"
          onClick={() => {
            close();
            withUndo(updateMasterState, 'Forecast off', (x) => void (x.settings.weather = false));
            if (!w.demo) forgetWeather();
          }}
          className="min-h-[44px] w-full text-foot font-semibold text-flare"
        >
          Turn the forecast off
        </button>
        <p className="text-center text-cap text-label2">
          {w.demo ? 'Sample weather, made up for the sample data.' : `Weather by Open-Meteo.com${w.at ? `. Updated ${new Date(w.at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}` : ''}`}
        </p>
      </div>
    </Sheet>
  );
}

// Settings › Profile and targets: turn it on, or change it, any time.
export function WeatherSetting() {
  const { state } = useStore();
  const w = useWeather(state);
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="liquid-glass flex min-h-[60px] w-full items-center gap-3 px-4 text-left active:scale-[0.99]">
        <CloudSun size={20} className="shrink-0 text-[#FFD60A]" aria-hidden />
        <span className="min-w-0 flex-1">
          <span className="block text-body">Forecast</span>
          <span className="block truncate text-cap text-label2">{w.on ? `On for ${w.name}` : 'Off. Tap to show it beside your day and your runs'}</span>
        </span>
        <ChevronRight size={18} className="text-label3" aria-hidden />
      </button>
      <WeatherSheet open={open} onClose={() => setOpen(false)} w={w} />
    </>
  );
}
