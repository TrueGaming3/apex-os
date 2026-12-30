// The phone's built-in voice, used by the run coach, the lifting coach and the
// guided timer. Free and works offline. iPhone only lets a web page talk after
// a tap, so the first line of a session should be spoken from a tap.
export function speak(text) {
  try {
    if (!text || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 1.02;
    window.speechSynthesis.speak(u);
  } catch {
    /* no voice on this phone */
  }
}

export function hush() {
  try {
    window.speechSynthesis?.cancel();
  } catch {
    /* ignore */
  }
}

// "90 seconds", "2 minutes", "1 minute 30 seconds"
export const secText = (s) => {
  const t = Math.max(0, Math.round(s));
  if (t < 60) return `${t} second${t === 1 ? '' : 's'}`;
  const m = Math.floor(t / 60);
  const r = t % 60;
  if (t >= 180 && r) return `${Math.round(t / 60)} minutes`;
  return `${m} minute${m === 1 ? '' : 's'}${r ? ` ${r} seconds` : ''}`;
};
