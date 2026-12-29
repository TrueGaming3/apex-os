import React from 'react';
import { Download } from 'lucide-react';
import { Button, toast } from './ui.jsx';
import { SHORTCUT_NAME, shortcutFileURL } from '../lib/health.js';

const isIOS = () => /iPhone|iPad|iPod/.test(navigator.userAgent);
const standalone = () => window.navigator.standalone === true || window.matchMedia?.('(display-mode: standalone)').matches;

// Installs a ready-made shortcut (public/shortcuts, made by
// scripts/make-shortcuts.py). The Home Screen app can't hand a file to
// Shortcuts, so there the link opens in Safari, which can.
export function ShortcutInstall({ name = SHORTCUT_NAME, after, onInstall }) {
  const url = shortcutFileURL(name);
  const B = ({ children }) => <b className="font-semibold text-white">{children}</b>;
  const install = () => {
    onInstall?.();
    window.location.href = isIOS() && standalone() ? url.replace(/^https:/, 'x-safari-https:') : url;
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      toast('Link copied. Paste it into Safari’s address bar.');
    } catch {
      toast('Copy was blocked. Try Install again.');
    }
  };
  return (
    <div className="mt-3 rounded-2xl bg-pill p-3">
      <p className="text-sub font-semibold">Ready-made, nothing to build</p>
      <Button variant="vital" full icon={Download} className="mt-2.5" onClick={install}>
        Install {name}
      </Button>
      <ol className="mt-3 list-decimal space-y-1 pl-5 text-foot text-label2">
        <li>Safari opens. Tap <B>Download</B>, then the arrow in the address bar, then the file.</li>
        <li>Shortcuts opens. Tap <B>Add Shortcut</B>.</li>
        <li>{after}</li>
      </ol>
      <p className="mt-2 text-cap text-label3">Already have a shortcut called {name}? Delete that one first, or iPhone keeps running the old one.</p>
      <button type="button" className="mt-1 min-h-[44px] text-foot font-semibold text-label2" onClick={copy}>
        Safari didn&rsquo;t open? Copy the link
      </button>
    </div>
  );
}
