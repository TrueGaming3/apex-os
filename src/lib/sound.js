// Timer alerts. iPhone web apps can't vibrate, so alerts are a chime plus a
// screen flash; vibration is attempted where the browser supports it.
import { vibrate } from './util.js';

let ctx = null;

// Must be called from a tap once so iOS allows sound later.
export function unlockAudio() {
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
  } catch {
    /* audio not available */
  }
}

export function chime(times = 3) {
  try {
    unlockAudio();
    if (!ctx) return;
    const now = ctx.currentTime;
    for (let i = 0; i < times; i++) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine';
      o.frequency.value = i % 2 ? 1318.5 : 987.8;
      const t = now + i * 0.26;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.28, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
      o.connect(g).connect(ctx.destination);
      o.start(t);
      o.stop(t + 0.28);
    }
  } catch {
    /* ignore */
  }
}

export function alertDone(color = '#30D158') {
  chime(3);
  vibrate([200, 100, 200, 100, 300]);
  window.dispatchEvent(new CustomEvent('apex-flash', { detail: { color } }));
}
