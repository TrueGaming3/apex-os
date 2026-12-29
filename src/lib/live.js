// Things in progress right now (a voice-coach run, a guided stretch or interval session, cook mode, kitchen timers).
// iPhone can close a web app in the background at any moment, so these are
// written down as they change and picked up on the next open. They are not part
// of your saved data and expire by themselves.
const KEY = (name) => `apex_live_${name}`;
const NAMES = ['run', 'cook', 'timers', 'guided'];

export function saveLive(name, value) {
  try {
    if (value == null) localStorage.removeItem(KEY(name));
    else localStorage.setItem(KEY(name), JSON.stringify({ at: Date.now(), value }));
  } catch {
    /* storage is full or off: it just won't resume */
  }
}

export function readLive(name, maxHours = 6) {
  try {
    const x = JSON.parse(localStorage.getItem(KEY(name)) || 'null');
    return x && Date.now() - x.at < maxHours * 3600e3 ? x.value : null;
  } catch {
    return null;
  }
}

export const clearLive = () => NAMES.forEach((n) => saveLive(n, null));
