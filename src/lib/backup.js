// Full JSON backups. Secrets stay on this phone: the Anthropic and USDA keys
// the PIN and the Google calendar link are removed from every backup file. Importing a backup keeps the
// keys already saved on this phone.
import { shareOrDownload, todayKey } from './util.js';

export function backupData(state) {
  const copy = structuredClone(state);
  if (copy.settings) {
    copy.settings.apiKey = '';
    copy.settings.usdaKey = '';
    copy.settings.geminiKey = '';
    copy.settings.pin = '';
    copy.settings.pinEnabled = false;
  }
  // The Google calendar script link lets anyone who has it read your calendar.
  if (copy.calendar) copy.calendar.googleUrl = '';
  return copy;
}

export const backupJSON = (state) => JSON.stringify(backupData(state), null, 2);

// Opens the share sheet (Save to Files › iCloud Drive) or downloads the file.
// Records meta.lastBackup unless the person cancelled. Returns 'shared',
// 'downloaded' or 'cancelled'.
export async function shareBackup(state, updateMasterState) {
  const r = await shareOrDownload(`apex-os-backup-${todayKey()}.json`, backupJSON(state), 'application/json');
  if (r !== 'cancelled' && updateMasterState) {
    updateMasterState((d) => {
      d.meta.lastBackup = new Date().toISOString();
    });
  }
  return r;
}

// For an import: the phone's own keys and PIN win over a backup that has none.
export function keepLocalSecrets(imported, current) {
  const s = imported.settings || (imported.settings = {});
  const c = current.settings || {};
  if (!s.apiKey && c.apiKey) s.apiKey = c.apiKey;
  if (!s.usdaKey && c.usdaKey) s.usdaKey = c.usdaKey;
  if (!s.geminiKey && c.geminiKey) s.geminiKey = c.geminiKey;
  if (!s.pin && c.pin) {
    s.pin = c.pin;
    s.pinEnabled = !!c.pinEnabled;
  }
  if (current.calendar?.googleUrl && !imported.calendar?.googleUrl) imported.calendar = { ...(imported.calendar || {}), googleUrl: current.calendar.googleUrl };
  return imported;
}

const isObject = (v) => !!v && typeof v === 'object' && !Array.isArray(v);

// Is this really an APEX backup? Other JSON files can also have a "days" or
// "profile" in them, and importing one of those would replace everything.
export function looksLikeBackup(data) {
  if (!isObject(data) || !isObject(data.days)) return false;
  if (!Object.entries(data.days).every(([k, v]) => /^\d{4}-\d{2}-\d{2}$/.test(k) && isObject(v))) return false;
  return Object.keys(data.days).length > 0 || (isObject(data.settings) && isObject(data.profile));
}
