// Full JSON backups. Secrets stay on this phone: the Anthropic and USDA keys
// and the PIN are removed from every backup file. Importing a backup keeps the
// keys already saved on this phone.
import { shareOrDownload, todayKey } from './util.js';

export function backupData(state) {
  const copy = structuredClone(state);
  if (copy.settings) {
    copy.settings.apiKey = '';
    copy.settings.usdaKey = '';
    copy.settings.pin = '';
    copy.settings.pinEnabled = false;
  }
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
  if (!s.pin && c.pin) {
    s.pin = c.pin;
    s.pinEnabled = !!c.pinEnabled;
  }
  return imported;
}
