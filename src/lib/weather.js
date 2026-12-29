// The forecast, from Open-Meteo: free, no account, no key. It is off until you
// pick a place. Only the place's position, rounded to about a kilometre, is
// ever sent. The last answer is kept on the phone, so it still shows offline.
import { useEffect, useState } from 'react';
import { fetchWithTimeout } from './net.js';
import { addDays, todayKey } from './util.js';

const KEY = 'apex_weather';
const FRESH = 60 * 60e3;
const DAYS = 8;

// WMO weather codes, grouped.
export function sky(code) {
  if (code === 0 || code === 1) return { key: 'clear', label: code ? 'Mostly clear' : 'Clear' };
  if (code === 2) return { key: 'partly', label: 'Partly cloudy' };
  if (code === 3) return { key: 'cloud', label: 'Cloudy' };
  if (code === 45 || code === 48) return { key: 'fog', label: 'Fog' };
  if (code >= 51 && code <= 57) return { key: 'drizzle', label: 'Drizzle' };
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return { key: 'rain', label: code >= 80 ? 'Showers' : 'Rain' };
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return { key: 'snow', label: 'Snow' };
  if (code >= 95) return { key: 'storm', label: 'Thunderstorms' };
  return { key: 'cloud', label: 'Cloudy' };
}

export const roundPlace = (p) => ({ lat: Math.round(p.lat * 100) / 100, lon: Math.round((p.lon ?? p.lng) * 100) / 100 });
const idOf = (w) => `${w.lat},${w.lon}`;
export const weatherOn = (state) => !!state.settings.weather?.name;

const urlFor = (w) =>
  `https://api.open-meteo.com/v1/forecast?${new URLSearchParams({
    latitude: String(w.lat),
    longitude: String(w.lon),
    hourly: 'temperature_2m,precipitation_probability,weather_code,wind_speed_10m',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset',
    temperature_unit: 'fahrenheit',
    wind_speed_unit: 'mph',
    timezone: 'auto',
    forecast_days: String(DAYS),
  })}`;

// { days: { key: { code, hi, lo, rain, sunrise, sunset, hours: [{ h, t, rain, code, wind }] } } }
export function shape(j) {
  const days = {};
  const D = j?.daily;
  const H = j?.hourly;
  if (!Array.isArray(D?.time) || !Array.isArray(H?.time)) throw new Error('No forecast in the answer');
  const hour = (iso) => (iso ? Number(iso.slice(11, 13)) + Number(iso.slice(14, 16)) / 60 : null);
  D.time.forEach((k, i) => {
    days[k] = { code: D.weather_code[i], hi: Math.round(D.temperature_2m_max[i]), lo: Math.round(D.temperature_2m_min[i]), rain: D.precipitation_probability_max?.[i] ?? 0, sunrise: hour(D.sunrise?.[i]), sunset: hour(D.sunset?.[i]), hours: [] };
  });
  H.time.forEach((t, i) => {
    const d = days[t.slice(0, 10)];
    if (d && H.temperature_2m[i] != null) d.hours.push({ h: Number(t.slice(11, 13)), t: Math.round(H.temperature_2m[i]), rain: H.precipitation_probability?.[i] ?? 0, code: H.weather_code[i], wind: Math.round(H.wind_speed_10m?.[i] ?? 0) });
  });
  return { days };
}

// Made-up weather for the sample data, so it never calls anyone.
function sample(today = todayKey()) {
  const codes = [2, 0, 61, 3, 1, 80, 2, 0];
  const days = {};
  for (let i = 0; i < DAYS; i++) {
    const wet = codes[i] >= 61;
    const lo = 41 + ((i * 5) % 9);
    const hi = lo + 17 + (i % 4);
    days[addDays(today, i)] = {
      code: codes[i], hi, lo, rain: wet ? 70 : i ? 10 : 45, sunrise: 7.2, sunset: 16.9,
      hours: Array.from({ length: 24 }, (_, h) => {
        const rain = i === 0 ? (h >= 15 && h <= 17 ? 45 : 5) : wet && h >= 9 && h <= 18 ? 70 : 8;
        return { h, t: Math.round(lo + (hi - lo) * Math.max(0, Math.sin(((h - 5) / 18) * Math.PI))), rain, code: rain >= 45 ? 61 : codes[i] === 0 ? 0 : 2, wind: 4 + (h % 6) };
      }),
    };
  }
  return { days };
}

// One copy for every card that shows it.
let mem = null; // { id, at, data }
let busy = null;
const subs = new Set();
const tell = () => subs.forEach((f) => f({}));
function remembered(id) {
  if (mem?.id === id) return mem;
  try {
    const c = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (c?.id === id && c.data?.days) return (mem = c);
  } catch {
    /* start fresh */
  }
  return null;
}
export function loadWeather(w, force = false) {
  const id = idOf(w);
  const had = remembered(id);
  if (!force && had && Date.now() - had.at < FRESH && had.data.days[todayKey()]) return Promise.resolve(had);
  if (busy?.id === id) return busy.p;
  const p = fetchWithTimeout(urlFor(w), { timeout: 12000 })
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`HTTP ${r.status}`))))
    .then((j) => {
      mem = { id, at: Date.now(), data: shape(j) };
      try {
        localStorage.setItem(KEY, JSON.stringify(mem));
      } catch {
        /* it still shows until the app closes */
      }
      return mem;
    })
    .finally(() => {
      busy = null;
      tell();
    });
  busy = { id, p };
  return p;
}
export const forgetWeather = () => {
  mem = null;
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* nothing to forget */
  }
};

// { on, name, days, today, at, failed } for whoever shows the weather.
// Refreshes when the app comes back to the front, at most once an hour.
export function useWeather(state) {
  const w = state.settings.weather || null;
  const on = !!w?.name;
  const id = on && !w.demo ? idOf(w) : null;
  const [, redraw] = useState({});
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!id) return undefined;
    subs.add(redraw);
    let last = 0;
    const go = () => {
      if (document.visibilityState === 'hidden' || Date.now() - last < 60e3) return;
      last = Date.now();
      loadWeather(w).then(() => setFailed(false), () => setFailed(true));
    };
    go();
    const t = setInterval(go, 15 * 60e3);
    document.addEventListener('visibilitychange', go);
    window.addEventListener('online', go);
    return () => {
      subs.delete(redraw);
      clearInterval(t);
      document.removeEventListener('visibilitychange', go);
      window.removeEventListener('online', go);
    };
  }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!on) return { on: false, days: {}, today: null };
  const got = w.demo ? { at: Date.now(), data: sample() } : remembered(id);
  const days = got?.data.days || {};
  return { on, name: w.name, demo: !!w.demo, days, today: days[todayKey()] || null, at: got?.at || null, failed };
}

export const hourWord = (h) => `${((Math.floor(h) + 11) % 12) + 1} ${h >= 12 && h < 24 ? 'PM' : 'AM'}`;

// One plain sentence about rain or snow still to come today, or ''.
export function wetLine(day, fromHour = 0) {
  const wet = (day?.hours || []).filter((x) => x.h >= fromHour && x.rain >= 40);
  if (!wet.length) return '';
  const top = wet.reduce((a, b) => (b.rain > a.rain ? b : a));
  const word = sky(top.code).key === 'snow' ? 'Snow' : 'Rain';
  return `${word} ${top.rain >= 70 ? 'likely' : 'possible'} ${wet[0].h <= fromHour ? 'now' : `from ${hourWord(wet[0].h)}`}`;
}

// The best start hour for a run: cool, dry, calm and light, from 6 AM to 8 PM.
export function bestRunTime(day, fromHour = 0) {
  const list = (day?.hours || []).filter((x) => x.h >= Math.max(6, fromHour) && x.h <= 20);
  if (!list.length) return null;
  const cost = (x) => {
    const heat = x.t > 60 ? (x.t - 60) * 1.2 : x.t < 42 ? (42 - x.t) * 0.8 : 0;
    const dark = day.sunrise != null && (x.h + 0.25 < day.sunrise || x.h + 0.5 > day.sunset) ? 12 : 0;
    return heat + x.rain * 0.6 + Math.max(0, x.wind - 8) * 0.8 + dark + (sky(x.code).key === 'storm' ? 60 : 0);
  };
  const best = list.reduce((a, b) => (cost(b) < cost(a) - 0.01 ? b : a));
  const rough = best.rain >= 60 || best.t >= 90 || best.t <= 15 || sky(best.code).key === 'storm';
  return { ...best, rough };
}
export const runWords = (b) => {
  const wet = b.rain >= 50 ? 'likely wet' : b.rain >= 25 ? 'might be wet' : 'dry';
  return `${b.t}°, ${wet}${b.wind >= 15 ? `, windy (${b.wind} mph)` : ''}`;
};
// What to wear or bring, only when it matters.
export function runTip(b) {
  if (b.rough) return 'Rough weather all day. A treadmill counts just the same.';
  if (b.t >= 80) return 'Hot: slow down and bring water.';
  if (b.t <= 32) return 'Freezing: gloves, layers, and watch for ice.';
  if (b.t <= 45) return 'Cool: a long sleeve is enough once you warm up.';
  return '';
}
