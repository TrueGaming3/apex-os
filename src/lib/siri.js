// "Hey Siri, Tell APEX": an iOS Shortcut takes dictation and copies it to the
// clipboard with a marker. Shortcuts can't open the Home Screen app or write to
// its storage, so APEX picks it up with one Paste tap the next time it opens.
export const SIRI_SHORTCUT_NAME = 'Tell APEX';
export const SIRI_PREFIX = 'APEX-TELL:';
export const SIRI_NOTICE = 'Got it. Open APEX and tap Paste to file it.';
const SEEN_KEY = 'apex_siri_last';

// Returns what was said, or null when the clipboard isn't from the shortcut.
export function parseSiri(text) {
  const s = String(text || '').trim();
  const i = s.toUpperCase().indexOf(SIRI_PREFIX);
  if (i < 0) return null;
  const said = s.slice(i + SIRI_PREFIX.length).trim();
  return said || null;
}

// Skip a capture that was already filed, if the clipboard couldn't be cleared.
export function alreadyFiled(said) {
  try {
    return localStorage.getItem(SEEN_KEY) === said;
  } catch {
    return false;
  }
}
export function markFiled(said) {
  try {
    localStorage.setItem(SEEN_KEY, said);
  } catch {
    /* ignore */
  }
}
