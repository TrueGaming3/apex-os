import React, { useRef, useState } from 'react';
import { Delete, Lock } from 'lucide-react';
import { STORAGE_KEY } from '../state/defaults.js';
import { suspendPersistence } from '../state/store.jsx';

// Privacy screen shown at launch when a PIN is set. It hides the app; it does
// not encrypt the data on the device.
export function PinGate({ pin, onUnlock }) {
  const [entry, setEntry] = useState('');
  const [fails, setFails] = useState(0);
  const [shake, setShake] = useState(false);
  const [forgot, setForgot] = useState(false);
  const [armed, setArmed] = useState(false);

  const entryRef = useRef('');
  const setBoth = (v) => {
    entryRef.current = v;
    setEntry(v);
  };
  const press = (d) => {
    const cur = entryRef.current;
    if (cur.length >= 4) return;
    const next = cur + d;
    setBoth(next);
    if (next.length === 4) {
      if (next === pin) {
        setTimeout(onUnlock, 120);
      } else {
        setFails((f) => f + 1);
        setShake(true);
        setTimeout(() => {
          setShake(false);
          setBoth('');
        }, 420);
      }
    }
  };

  const erase = () => {
    suspendPersistence();
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
    window.location.reload();
  };

  const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'];

  return (
    <div className="fixed inset-0 z-[80] flex flex-col items-center justify-center bg-obsidian px-6" style={{ paddingTop: 'env(safe-area-inset-top)', paddingBottom: 'env(safe-area-inset-bottom)' }}>
      <div className="ambient-orb" style={{ top: '-50vmax', left: '-50vmax', background: 'radial-gradient(circle, rgba(10,132,255,0.14) 0%, rgba(10,132,255,0) 60%)' }} />
      <div className="relative z-10 flex w-full max-w-[320px] flex-col items-center">
        <span className="mb-4 grid h-14 w-14 place-items-center rounded-full bg-pill">
          <Lock size={24} aria-hidden />
        </span>
        <h1 className="text-title">Enter your PIN</h1>
        <div className={`mt-6 flex gap-4 ${shake ? 'animate-[pop_.4s_ease-out]' : ''}`} aria-live="polite" aria-label={`${entry.length} of 4 digits entered`}>
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className={`h-3.5 w-3.5 rounded-full border-2 ${shake ? 'border-flare bg-flare' : i < entry.length ? 'border-white bg-white' : 'border-white/40'}`} />
          ))}
        </div>
        <div className="mt-10 grid w-full grid-cols-3 gap-4">
          {keys.map((k, i) =>
            k === '' ? (
              <span key={i} />
            ) : (
              <button
                key={i}
                type="button"
                aria-label={k === 'del' ? 'Delete' : k}
                onClick={() => (k === 'del' ? setBoth(entryRef.current.slice(0, -1)) : press(k))}
                className="liquid-glass mx-auto grid h-[76px] w-[76px] place-items-center rounded-full font-round text-[30px] tabular-nums transition active:scale-[0.94]"
              >
                {k === 'del' ? <Delete size={24} aria-hidden /> : k}
              </button>
            ),
          )}
        </div>
        {fails >= 3 && !forgot && (
          <button type="button" className="mt-8 min-h-[44px] text-sub text-signal" onClick={() => setForgot(true)}>
            Forgot your PIN?
          </button>
        )}
        {forgot && (
          <div className="mt-6 rounded-[20px] bg-pill p-4 text-center">
            <p className="text-foot text-label2">The PIN can&rsquo;t be recovered. You can erase APEX OS on this device and restore your last JSON backup in Settings.</p>
            <button
              type="button"
              onClick={() => (armed ? erase() : setArmed(true))}
              className="mt-3 min-h-[44px] w-full rounded-full bg-flare/15 font-semibold text-flare active:scale-[0.97]"
            >
              {armed ? 'Tap again to erase everything' : 'Erase this device’s data'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
