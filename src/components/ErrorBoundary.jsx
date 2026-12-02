import React from 'react';
import { idbGetMaster, lsGetMaster } from '../state/persist.js';
import { backupJSON } from '../lib/backup.js';

// Catches any crash so the app never shows a blank screen. Saved data is never
// touched here: "Reset UI" only reloads, and the export hands over the raw data.
export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('APEX OS crashed', error, info);
  }

  // Hands over the newest saved copy (IndexedDB or the localStorage fallback),
  // without the API keys or PIN.
  exportJSON = async () => {
    let data = null;
    try {
      data = await idbGetMaster();
    } catch {
      /* fall back below */
    }
    const ls = lsGetMaster();
    if (ls && (!data || String(ls.data?.meta?.savedAt || '') > String(data?.meta?.savedAt || ''))) data = ls.data;
    let raw = '{}';
    try {
      raw = data ? backupJSON(data) : ls?.raw || '{}';
    } catch {
      raw = ls?.raw || '{}';
    }
    const blob = new Blob([raw], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `apex-os-emergency-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  resetUI = () => {
    try {
      sessionStorage.clear();
    } catch {
      /* ignore */
    }
    window.location.replace(window.location.pathname);
  };

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="grid min-h-[100dvh] place-items-center bg-obsidian px-4">
        <div className="liquid-glass w-full max-w-[400px] p-6 text-center">
          <p className="text-title">Something went wrong</p>
          <p className="mt-2 text-sub text-label2">Your data is safe. Reload the screen, or save a copy of your data first.</p>
          <p className="mt-3 break-words rounded-2xl bg-pill p-3 text-left text-cap text-label3">{String(this.state.error?.message || this.state.error)}</p>
          <div className="mt-5 grid gap-3">
            <button type="button" onClick={this.resetUI} className="min-h-[52px] rounded-full bg-signal font-semibold active:scale-[0.97]">
              Reset UI
            </button>
            <button type="button" onClick={this.exportJSON} className="min-h-[52px] rounded-full border border-white/15 bg-white/10 font-semibold active:scale-[0.97]">
              Export emergency JSON
            </button>
          </div>
        </div>
      </div>
    );
  }
}
