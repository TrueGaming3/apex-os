import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowDown, ChevronLeft, LoaderCircle } from 'lucide-react';
import { haptic, anySheetOpen } from './gestures.jsx';

// Whole-screen iPhone gestures:
//  - Swipe in from the left edge to go back (to Home), like iPhone apps.
//  - Pull down at the top of a screen to refresh (reloads APEX, which also
//    picks up the newest version).

const EDGE = 28;

export function useEdgeSwipeBack({ enabled, onBack, mainRef }) {
  const [hint, setHint] = useState(0);
  useEffect(() => {
    if (!enabled) return undefined;
    let s = null;
    const main = () => mainRef.current;
    const set = (x, anim) => {
      const el = main();
      if (!el) return;
      el.style.transition = anim ? 'transform .3s cubic-bezier(.2,.9,.25,1)' : 'none';
      el.style.transform = x ? `translate3d(${x}px,0,0)` : '';
    };
    const ts = (e) => {
      if (e.touches.length !== 1 || anySheetOpen()) return;
      const t = e.touches[0];
      if (t.clientX > EDGE) return;
      s = { x0: t.clientX, y0: t.clientY, lock: null, x: 0, v: 0, lx: t.clientX, lt: e.timeStamp };
    };
    const tm = (e) => {
      if (!s) return;
      const t = e.touches[0];
      const dx = t.clientX - s.x0;
      const dy = t.clientY - s.y0;
      if (!s.lock) {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        if (Math.abs(dy) > Math.abs(dx) || dx < 0) {
          s = null;
          return;
        }
        s.lock = 'x';
      }
      if (e.cancelable) e.preventDefault();
      s.v = (t.clientX - s.lx) / Math.max(1, e.timeStamp - s.lt);
      s.lx = t.clientX;
      s.lt = e.timeStamp;
      s.x = Math.max(0, dx);
      const w = window.innerWidth;
      const armed = s.x > w * 0.33;
      if (armed !== s.armed) {
        s.armed = armed;
        if (armed) haptic();
      }
      set(s.x * 0.9, false);
      setHint(Math.min(1, s.x / (w * 0.33)));
    };
    const te = () => {
      if (!s) return;
      const was = s;
      s = null;
      setHint(0);
      if (was.lock !== 'x') return;
      if (was.x > window.innerWidth * 0.33 || (was.v > 0.5 && was.x > 40)) {
        set(window.innerWidth, true);
        setTimeout(() => {
          onBack();
          const el = main();
          if (el) {
            el.style.transition = 'none';
            el.style.transform = '';
            el.animate?.([{ opacity: 0, transform: 'translate3d(-24px,0,0)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.9,.25,1)' });
          }
        }, 180);
      } else set(0, true);
    };
    window.addEventListener('touchstart', ts, { passive: true });
    window.addEventListener('touchmove', tm, { passive: false });
    window.addEventListener('touchend', te);
    window.addEventListener('touchcancel', te);
    return () => {
      window.removeEventListener('touchstart', ts);
      window.removeEventListener('touchmove', tm);
      window.removeEventListener('touchend', te);
      window.removeEventListener('touchcancel', te);
      set(0, false);
    };
  }, [enabled, onBack, mainRef]);

  if (!hint) return null;
  return createPortal(
    <div className="pointer-events-none fixed left-2 top-1/2 z-[45] grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white/15 text-white backdrop-blur" style={{ opacity: hint, transform: `translate3d(${hint * 10}px,-50%,0) scale(${0.7 + hint * 0.3})` }} aria-hidden>
      <ChevronLeft size={22} strokeWidth={2.6} />
    </div>,
    document.body,
  );
}

const PULL = 78;

export function usePullToRefresh({ enabled, canRefresh, onBlocked }) {
  const [pull, setPull] = useState(0);
  const [busy, setBusy] = useState(false);
  const canRef = useRef(canRefresh);
  canRef.current = canRefresh;
  const blockedRef = useRef(onBlocked);
  blockedRef.current = onBlocked;
  useEffect(() => {
    if (!enabled) return undefined;
    let s = null;
    const ts = (e) => {
      if (e.touches.length !== 1 || anySheetOpen() || window.scrollY > 0) return;
      const t = e.touches[0];
      if (t.clientX <= EDGE) return;
      if (e.target.closest?.('input, textarea, select, [data-no-pull]')) return;
      s = { y0: t.clientY, x0: t.clientX, on: false, d: 0 };
    };
    const tm = (e) => {
      if (!s) return;
      const t = e.touches[0];
      const dy = t.clientY - s.y0;
      const dx = t.clientX - s.x0;
      if (!s.on) {
        if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) {
          s = null;
          return;
        }
        if (dy > 8 && window.scrollY <= 0) {
          s.on = true;
          s.y0 = t.clientY;
        } else if (dy < -8) {
          s = null;
          return;
        } else return;
      }
      const raw = Math.max(0, t.clientY - s.y0);
      const d = raw < PULL ? raw : PULL + (raw - PULL) * 0.35;
      if (e.cancelable) e.preventDefault();
      const armed = d >= PULL;
      if (armed !== s.armed) {
        s.armed = armed;
        if (armed) haptic();
      }
      s.d = d;
      setPull(d);
    };
    const te = () => {
      if (!s) return;
      const was = s;
      s = null;
      if (!was.on) return;
      if (was.d >= PULL) {
        if (!canRef.current()) {
          setPull(0);
          blockedRef.current?.();
          return;
        }
        setBusy(true);
        setPull(PULL);
        haptic('success');
        Promise.race([navigator.serviceWorker?.getRegistration?.().then((r) => r?.update()).catch(() => {}), new Promise((r) => setTimeout(r, 900))]).finally(() => {
          setTimeout(() => window.location.reload(), 250);
        });
      } else setPull(0);
    };
    window.addEventListener('touchstart', ts, { passive: true });
    window.addEventListener('touchmove', tm, { passive: false });
    window.addEventListener('touchend', te);
    window.addEventListener('touchcancel', te);
    return () => {
      window.removeEventListener('touchstart', ts);
      window.removeEventListener('touchmove', tm);
      window.removeEventListener('touchend', te);
      window.removeEventListener('touchcancel', te);
    };
  }, [enabled]);

  const indicator =
    pull > 0 || busy
      ? createPortal(
          <div className="pointer-events-none fixed inset-x-0 top-0 z-[45] mx-auto flex max-w-[430px] justify-center" style={{ paddingTop: 'calc(env(safe-area-inset-top) + 6px)' }} aria-live="polite">
            <div
              className="grid h-9 w-9 place-items-center rounded-full bg-white/15 text-white backdrop-blur"
              style={{ transform: `translate3d(0,${Math.min(pull, PULL) * 0.5}px,0)`, opacity: Math.min(1, pull / PULL + (busy ? 1 : 0)), transition: busy ? 'transform .2s' : 'none' }}
            >
              {busy ? (
                <LoaderCircle size={20} className="animate-[spin_0.8s_linear_infinite]" aria-label="Refreshing" />
              ) : (
                <ArrowDown size={19} strokeWidth={2.6} style={{ transform: `rotate(${pull >= PULL ? 180 : 0}deg)`, transition: 'transform .2s' }} aria-hidden />
              )}
            </div>
          </div>,
          document.body,
        )
      : null;
  return { pull: busy ? PULL : pull, busy, indicator };
}
