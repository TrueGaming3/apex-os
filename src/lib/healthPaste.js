import { toast } from '../components/ui.jsx';
import { applyHealth, countNewWorkouts, healthClipProblem, missingFrom, parseHealth } from './health.js';

// One Paste tap for what APEX Health Sync copied. Used by the message after a
// sync, the Readiness card and Settings › Apple Health, so a missed message
// never leaves the numbers stranded on the clipboard.
export async function pasteHealth(getState, updateMasterState) {
  let text = '';
  try {
    text = await navigator.clipboard.readText();
  } catch {
    toast('iPhone blocked the paste. Tap Paste again and choose Allow Paste.', { duration: 6000 });
    return false;
  }
  const parsed = parseHealth(text);
  if (!parsed.has) {
    toast(healthClipProblem(text), { duration: 9000 });
    return false;
  }
  const added = countNewWorkouts(getState(), parsed.workouts);
  updateMasterState((d) => applyHealth(d, parsed.values, parsed.date, parsed.workouts));
  const gone = missingFrom(text, parsed.values);
  toast(`✅ Synced from Apple Health${added ? `, with ${added} workout${added > 1 ? 's' : ''}` : ''}${gone.length ? `. No ${gone.join(' or ')} came through.` : ''}`, gone.length ? { duration: 6000 } : {});
  return true;
}
