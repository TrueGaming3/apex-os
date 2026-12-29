import React, { useRef } from 'react';
import { ChevronLeft } from 'lucide-react';
import { HOME_ITEM } from '../lib/nav.js';
import { haptic } from './gestures.jsx';

// One bar with two states. Closed: Home and the categories. Open: the category
// you tapped glides into the left slot and its screens fill the rest.
export function Dock({ cats, nav, go, badges = {} }) {
  const open = cats.find((c) => c.key === nav.cat) || null;
  const main = [HOME_ITEM, ...cats];
  const items = open ? [open, ...open.subs] : main;
  const n = items.length;
  const active = open ? Math.max(1, 1 + open.subs.findIndex((x) => x.key === nav.sub)) : 0;

  // Remember which category moved, and from where, for the glide.
  const prev = useRef(open?.key || null);
  const glide = useRef(null);
  const openKey = open?.key || null;
  if (prev.current !== openKey) {
    const key = openKey || prev.current;
    glide.current = { key, at: main.findIndex((c) => c.key === key), count: main.length };
    prev.current = openKey;
  }
  const g = glide.current;

  const anim = (t, i) => {
    if (!g) return undefined;
    if (t.key === g.key && (open ? i === 0 : true)) return { '--dx': `${(open ? (g.at * n) / g.count : -i) * 100}%`, animation: 'dock-move .42s cubic-bezier(.2,.9,.25,1)' };
    return { animation: `dock-in .3s cubic-bezier(.2,.9,.25,1) ${open ? 60 + i * 30 : 0}ms both` };
  };

  return (
    <nav className="pointer-events-none fixed inset-x-0 bottom-0 z-40 mx-auto max-w-[430px]" aria-label="Main">
      <div key={openKey || 'main'} className="liquid-dock pointer-events-auto relative grid overflow-hidden p-1.5" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
        <span
          aria-hidden
          className="absolute bottom-1.5 left-1.5 top-1.5 rounded-full bg-white/[0.16] shadow-[inset_0_1px_0_rgba(255,255,255,0.32)] transition-transform duration-[420ms] ease-[cubic-bezier(.3,1.25,.45,1)]"
          style={{ width: `calc((100% - 12px) / ${n})`, transform: `translateX(${active * 100}%) translateZ(0)` }}
        />
        {items.map((t, i) => {
          const back = !!open && i === 0;
          const on = i === active;
          const Icon = t.icon;
          const tint = back ? { color: t.color } : undefined;
          const badge = !back && badges[open ? `${open.key}.${t.key}` : t.key];
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => {
                // Tapping the tab you're already on scrolls back to the top, like iPhone apps.
                if (on && !back && nav.cat !== 'more') return window.scrollTo({ top: 0, behavior: 'smooth' });
                haptic();
                return back || t.key === 'home' ? go('home') : open ? go(open.key, t.key) : go(t.key);
              }}
              aria-current={on && nav.cat !== 'more' ? 'page' : undefined}
              aria-label={back ? `${t.label}. Back to Home and all categories` : badge ? `${t.label}, needs attention` : undefined}
              style={anim(t, i)}
              className={`relative z-10 flex min-h-[54px] min-w-0 flex-col items-center justify-center gap-1 rounded-full transition-colors active:scale-[0.96] ${on ? 'text-white' : 'text-label2'}`}
            >
              <span className="relative grid place-items-center" style={tint}>
                <Icon size={21} strokeWidth={on || back ? 2.4 : 2} aria-hidden />
                {back && <ChevronLeft size={13} strokeWidth={3} className="absolute -left-3.5" aria-hidden />}
                {badge && <span className="absolute -right-1.5 -top-1 h-2 w-2 rounded-full bg-ember" aria-hidden />}
              </span>
              <span className="max-w-full truncate text-[11px] font-semibold leading-none" style={tint}>
                {t.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
