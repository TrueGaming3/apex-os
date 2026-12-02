import { ensureDay } from '../state/store.jsx';
import { todayKey } from './util.js';

// Apple Health values arrive either as URL parameters (?steps=&weight=&sleep=&active_cal=)
// or as the same text copied to the clipboard by an iOS Shortcut.
export const SHORTCUT_NAME = 'APEX Health Sync';

export function parseHealth(input) {
  let params;
  if (input instanceof URLSearchParams) params = input;
  else {
    const text = String(input || '').trim();
    if (text.startsWith('{')) {
      try {
        const o = JSON.parse(text);
        params = new URLSearchParams(Object.entries(o).map(([k, v]) => [k, String(v)]));
      } catch {
        params = new URLSearchParams();
      }
    } else {
      params = new URLSearchParams(text.replace(/^.*\?/, '').replace(/[;\n]/g, '&'));
    }
  }
  const n = (k) => {
    const v = params.get(k);
    if (v == null || v === '') return undefined;
    const x = Number(String(v).replace(',', '.').replace(/[^\d.-]/g, ''));
    return Number.isFinite(x) ? x : undefined;
  };
  const values = {};
  const steps = n('steps');
  const weight = n('weight');
  let sleep = n('sleep');
  const activeCal = n('active_cal') ?? n('activeCal') ?? n('active');
  if (steps !== undefined) values.steps = Math.round(steps);
  if (weight !== undefined && weight > 0) values.weight = Math.round(weight * 10) / 10;
  if (sleep !== undefined) {
    if (sleep > 1440) sleep = sleep / 3600; // seconds from Shortcuts -> hours
    else if (sleep > 24) sleep = sleep / 60; // minutes -> hours
    values.sleep = Math.round(sleep * 10) / 10;
  }
  if (activeCal !== undefined) values.activeCal = Math.round(activeCal);
  const date = /^\d{4}-\d{2}-\d{2}$/.test(params.get('date') || '') ? params.get('date') : todayKey();
  return { values, date, autosave: params.get('autosave') === '1', has: Object.keys(values).length > 0 };
}

export function applyHealth(draft, values, key = todayKey()) {
  const d = ensureDay(draft, key);
  Object.assign(d, values);
  d.synced = { source: 'Apple Health', at: new Date().toISOString(), fields: Object.keys(values) };
  return draft;
}

export function runHealthShortcut() {
  try {
    sessionStorage.setItem('apex_await_health', String(Date.now()));
  } catch {
    /* ignore */
  }
  window.location.href = `shortcuts://run-shortcut?name=${encodeURIComponent(SHORTCUT_NAME)}`;
}

export function healthShortcutURL() {
  const base = window.location.origin + window.location.pathname;
  return `${base}?steps=&weight=&sleep=&active_cal=&autosave=1`;
}
