import React from 'react';

// Floating capsule dock. The luminous pill glides to the active tab.
export function Dock({ tabs, active, onChange }) {
  const idx = Math.max(0, tabs.findIndex((t) => t.key === active));
  const n = tabs.length;
  return (
    <nav className="pointer-events-none fixed inset-x-0 bottom-0 z-40 mx-auto max-w-[430px]" aria-label="Main">
      <div className="liquid-dock pointer-events-auto relative grid p-1.5" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
        <span
          aria-hidden
          className="absolute bottom-1.5 left-1.5 top-1.5 rounded-full bg-white/[0.16] shadow-[inset_0_1px_0_rgba(255,255,255,0.32)] transition-transform duration-[420ms] ease-[cubic-bezier(.3,1.25,.45,1)]"
          style={{ width: `calc((100% - 12px) / ${n})`, transform: `translateX(${idx * 100}%) translateZ(0)` }}
        />
        {tabs.map((t) => {
          const on = t.key === active;
          const Icon = t.icon;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => onChange(t.key)}
              aria-current={on ? 'page' : undefined}
              className={`relative z-10 flex min-h-[54px] flex-col items-center justify-center gap-0.5 rounded-full transition-colors active:scale-[0.96] ${on ? 'text-white' : 'text-label2'}`}
            >
              <Icon size={22} strokeWidth={on ? 2.4 : 2} aria-hidden />
              <span className="text-[11px] font-semibold leading-none">{t.label}</span>
              {t.badge && <span className="absolute right-[22%] top-2 h-2 w-2 rounded-full bg-ember" aria-label={t.badge} />}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
