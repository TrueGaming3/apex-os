import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, Check, ChevronRight } from 'lucide-react';

const cx = (...c) => c.filter(Boolean).join(' ');
export { cx };

// ---------- surfaces ----------

// Top-level cards are real glass. Anything inside a card or sheet uses `flat`
// (a .06 white pill) so blur is never nested.
export function Card({ children, className = '', flat = false, as: Tag = 'section', ...rest }) {
  return (
    <Tag className={cx(flat ? 'rounded-[20px] bg-pill' : 'liquid-glass', 'p-4', className)} {...rest}>
      {children}
    </Tag>
  );
}

export function CardHeader({ icon: Icon, title, sub, action, tone = 'text-white' }) {
  return (
    <div className="mb-3 flex min-h-[44px] items-center gap-3">
      {Icon && (
        <span className={cx('grid h-8 w-8 shrink-0 place-items-center rounded-full bg-pill', tone)}>
          <Icon size={17} strokeWidth={2.2} aria-hidden />
        </span>
      )}
      <div className="min-w-0 flex-1">
        <h3 className="truncate text-headline">{title}</h3>
        {sub && <p className="truncate text-foot text-label2">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

// ---------- buttons ----------

const VARIANTS = {
  primary: 'bg-signal text-white',
  vital: 'bg-vital text-black',
  glass: 'bg-white/10 text-white border border-white/15',
  ghost: 'text-signal',
  danger: 'bg-flare/15 text-flare',
  ember: 'bg-ember text-black',
};

export function Button({ variant = 'glass', size = 'md', icon: Icon, children, className = '', full, ...rest }) {
  const sz = size === 'lg' ? 'min-h-[52px] px-5 text-body font-semibold' : size === 'sm' ? 'min-h-[44px] px-3 text-foot font-semibold' : 'min-h-[44px] px-4 text-sub font-semibold';
  return (
    <button
      type="button"
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-full transition-transform duration-150 active:scale-[0.97] disabled:opacity-40 disabled:active:scale-100',
        VARIANTS[variant],
        sz,
        full && 'w-full',
        className,
      )}
      {...rest}
    >
      {Icon && <Icon size={size === 'sm' ? 16 : 18} strokeWidth={2.2} aria-hidden />}
      {children}
    </button>
  );
}

export function IconBtn({ icon: Icon, label, onClick, className = '', tone = 'text-white', filled = true, size = 18, ...rest }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className={cx('grid h-11 w-11 shrink-0 place-items-center rounded-full transition-transform active:scale-[0.94]', filled && 'bg-pill', tone, className)}
      {...rest}
    >
      <Icon size={size} strokeWidth={2.2} aria-hidden />
    </button>
  );
}

// ---------- controls ----------

export function Toggle({ checked, onChange, label, disabled }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={!!checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="relative inline-flex h-11 w-[60px] shrink-0 items-center justify-center disabled:opacity-40"
    >
      <span className={cx('relative h-[31px] w-[51px] rounded-full transition-colors duration-200', checked ? 'bg-vital' : 'bg-white/[0.16]')}>
        <span className={cx('absolute left-[2px] top-[2px] h-[27px] w-[27px] rounded-full bg-white shadow-[0_3px_8px_rgba(0,0,0,0.3)] transition-transform duration-200', checked && 'translate-x-5')} />
      </span>
    </button>
  );
}

export function Segmented({ options, value, onChange, label, size = 'md' }) {
  const idx = Math.max(0, options.findIndex((o) => o.value === value));
  const n = options.length;
  return (
    <div role="radiogroup" aria-label={label} className="relative grid rounded-full bg-pill p-1" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>
      <span
        aria-hidden
        className="absolute bottom-1 left-1 top-1 rounded-full bg-white/[0.16] shadow-[inset_0_1px_0_rgba(255,255,255,0.25)] transition-transform duration-300 ease-[cubic-bezier(.3,1.3,.5,1)]"
        style={{ width: `calc((100% - 8px) / ${n})`, transform: `translateX(${idx * 100}%)` }}
      />
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          onClick={() => onChange(o.value)}
          className={cx('relative z-10 min-h-[40px] truncate rounded-full px-2 font-semibold transition-colors', size === 'sm' ? 'text-cap' : 'text-foot', o.value === value ? 'text-white' : 'text-label2')}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Chip({ active, onClick, children, tone = 'signal', className = '' }) {
  const on = { signal: 'bg-signal/25 text-white border-signal/60', vital: 'bg-vital/20 text-white border-vital/60', ember: 'bg-ember/20 text-white border-ember/60' }[tone];
  return (
    <button
      type="button"
      aria-pressed={!!active}
      onClick={onClick}
      className={cx('min-h-[44px] rounded-full border px-3.5 text-foot font-semibold transition active:scale-[0.97]', active ? on : 'border-white/10 bg-pill text-label2', className)}
    >
      {children}
    </button>
  );
}

export function Field({ label, hint, children, className = '' }) {
  return (
    <label className={cx('block', className)}>
      {label && <span className="mb-1.5 block text-foot font-medium text-label2">{label}</span>}
      {children}
      {hint && <span className="mt-1 block text-cap text-label3">{hint}</span>}
    </label>
  );
}

const inputCls = 'w-full min-h-[48px] rounded-2xl border border-white/10 bg-pill px-4 text-[16px] text-white placeholder:text-label3 outline-none focus:border-signal/70';

export const TextInput = React.forwardRef(function TextInput({ className = '', ...rest }, ref) {
  return <input ref={ref} type="text" className={cx(inputCls, className)} {...rest} />;
});

export function TextArea({ className = '', ...rest }) {
  return <textarea className={cx(inputCls, 'min-h-[96px] py-3 leading-snug', className)} {...rest} />;
}

// Numeric field that keeps what you type until it parses, so "7." doesn't jump.
export function NumInput({ value, onChange, className = '', suffix, ...rest }) {
  const [text, setText] = useState(value == null ? '' : String(value));
  const focused = useRef(false);
  useEffect(() => {
    if (!focused.current) setText(value == null ? '' : String(value));
  }, [value]);
  return (
    <div className="relative">
      <input
        type="text"
        inputMode="decimal"
        className={cx(inputCls, 'font-round tabular-nums', suffix && 'pr-14', className)}
        value={text}
        onFocus={() => (focused.current = true)}
        onBlur={() => {
          focused.current = false;
          setText(value == null ? '' : String(value));
        }}
        onChange={(e) => {
          const t = e.target.value.replace(',', '.');
          if (!/^-?\d*\.?\d*$/.test(t)) return;
          setText(t);
          onChange(t === '' || t === '-' || t === '.' ? null : Number(t));
        }}
        {...rest}
      />
      {suffix && <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-foot text-label3">{suffix}</span>}
    </div>
  );
}

export function Select({ value, onChange, options, className = '', ...rest }) {
  return (
    <select className={cx(inputCls, 'appearance-none pr-10', className)} value={value} onChange={(e) => onChange(e.target.value)} {...rest}>
      {options.map((o) => (
        <option key={o.value} value={o.value} className="bg-[#1c1c22]">
          {o.label}
        </option>
      ))}
    </select>
  );
}

export function DateInput({ value, onChange, type = 'date', className = '', ...rest }) {
  return <input type={type} value={value || ''} onChange={(e) => onChange(e.target.value || null)} className={cx(inputCls, 'min-w-0 appearance-none [color-scheme:dark]', className)} {...rest} />;
}

// ---------- data display ----------

export function ProgressBar({ value, max = 100, color = '#0A84FF', height = 8, label, over }) {
  const pct = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0;
  const isOver = over && value > max;
  return (
    <div className="w-full overflow-hidden rounded-full bg-white/10" style={{ height }} role="progressbar" aria-label={label} aria-valuenow={Math.round(value || 0)} aria-valuemax={max}>
      <div className="h-full rounded-full transition-[width] duration-500 ease-out" style={{ width: `${pct * 100}%`, background: isOver ? '#FF453A' : color }} />
    </div>
  );
}

export function Ring({ value = 0, size = 120, stroke = 12, color = '#30D158', track = 'rgba(255,255,255,0.10)', children, label }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.min(1, Math.max(0, value));
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={label}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct)}
          style={{ transition: 'stroke-dashoffset .8s cubic-bezier(.2,.9,.25,1)' }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
    </div>
  );
}

export function Stat({ label, value, unit, onClick, tone = 'text-white', sub }) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag type={onClick ? 'button' : undefined} onClick={onClick} className={cx('min-h-[64px] rounded-2xl bg-pill px-3 py-2.5 text-left', onClick && 'transition active:scale-[0.97]')}>
      <div className="text-cap text-label2">{label}</div>
      <div className={cx('font-round text-[22px] font-bold leading-7 tabular-nums', tone)}>
        {value}
        {unit && <span className="ml-1 text-foot font-semibold text-label2">{unit}</span>}
      </div>
      {sub && <div className="text-cap text-label3">{sub}</div>}
    </Tag>
  );
}

export function Empty({ icon: Icon, title, text, action }) {
  return (
    <div className="flex flex-col items-center rounded-[20px] bg-pill px-5 py-6 text-center">
      {Icon && <Icon size={26} className="mb-2 text-label2" aria-hidden />}
      <p className="text-sub font-semibold">{title}</p>
      {text && <p className="mt-1 max-w-[30ch] text-foot text-label2">{text}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

export function Row({ children, onClick, className = '', chevron }) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag type={onClick ? 'button' : undefined} onClick={onClick} className={cx('flex min-h-[52px] w-full items-center gap-3 rounded-2xl bg-pill px-3.5 py-2 text-left', onClick && 'transition active:scale-[0.98]', className)}>
      {children}
      {chevron && <ChevronRight size={18} className="shrink-0 text-label3" aria-hidden />}
    </Tag>
  );
}

export function CheckCircle({ done, onClick, label, color = '#30D158' }) {
  return (
    <button type="button" aria-label={label} aria-pressed={done} onClick={onClick} className="grid h-11 w-11 shrink-0 place-items-center">
      <span className="grid h-7 w-7 place-items-center rounded-full border-2 transition-colors" style={{ borderColor: done ? color : 'rgba(255,255,255,0.3)', background: done ? color : 'transparent' }}>
        {done && <Check size={16} strokeWidth={3} className="animate-[pop_.3s_ease-out] text-black" aria-hidden />}
      </span>
    </button>
  );
}

// ---------- sheet ----------

export function Sheet({ open, onClose, title, children, footer }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && onClose?.();
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);
  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 animate-[fade-in_.2s_ease-out] bg-black/60" onClick={onClose} aria-hidden />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="liquid-glass absolute inset-x-0 bottom-0 mx-auto flex max-w-[430px] animate-[sheet-up_.34s_cubic-bezier(.2,.9,.25,1)] flex-col rounded-b-none rounded-t-[28px] bg-[rgba(20,20,26,0.82)]"
        style={{ maxHeight: '92dvh', paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="flex justify-center pt-2" aria-hidden>
          <div className="h-[5px] w-9 rounded-full bg-white/25" />
        </div>
        <header className="flex items-center justify-between gap-3 px-5 pb-2 pt-1">
          <h2 className="line-clamp-2 text-headline">{title}</h2>
          <IconBtn icon={X} label="Close" onClick={onClose} />
        </header>
        <div className="no-scrollbar flex-1 overflow-y-auto overscroll-contain px-5 pb-5">{children}</div>
        {footer && <div className="border-t border-white/10 px-5 pb-3 pt-3">{footer}</div>}
      </div>
    </div>,
    document.body,
  );
}

// ---------- toasts & confirm (event based, no prop drilling) ----------

export function toast(message, opts = {}) {
  window.dispatchEvent(new CustomEvent('apex-toast', { detail: { message, ...opts, id: Math.random() } }));
}

export function ToastHost() {
  const [items, setItems] = useState([]);
  useEffect(() => {
    const on = (e) => {
      const t = e.detail;
      setItems((xs) => [...xs.slice(-2), t]);
      if (!t.sticky) setTimeout(() => setItems((xs) => xs.filter((x) => x.id !== t.id)), t.duration || 3200);
    };
    window.addEventListener('apex-toast', on);
    return () => window.removeEventListener('apex-toast', on);
  }, []);
  if (!items.length) return null;
  return createPortal(
    <div className="pointer-events-none fixed inset-x-0 top-0 z-[70] mx-auto flex max-w-[430px] flex-col gap-2 px-4" style={{ paddingTop: 'calc(env(safe-area-inset-top) + 10px)' }} aria-live="polite">
      {items.map((t) => (
        <div key={t.id} className="liquid-glass pointer-events-auto flex animate-[toast-in_.3s_ease-out] items-center gap-3 bg-[rgba(24,24,30,0.7)] px-4 py-3">
          <p className="flex-1 text-sub">{t.message}</p>
          {t.action && (
            <Button size="sm" variant="primary" onClick={() => { t.action.onClick(); setItems((xs) => xs.filter((x) => x.id !== t.id)); }}>
              {t.action.label}
            </Button>
          )}
          {t.sticky && <IconBtn icon={X} label="Dismiss" onClick={() => setItems((xs) => xs.filter((x) => x.id !== t.id))} />}
        </div>
      ))}
    </div>,
    document.body,
  );
}

export function confirmAsk({ title, message, confirm = 'Confirm', danger = false }) {
  return new Promise((resolve) => {
    window.dispatchEvent(new CustomEvent('apex-confirm', { detail: { title, message, confirm, danger, resolve } }));
  });
}

export function ConfirmHost() {
  const [req, setReq] = useState(null);
  useEffect(() => {
    const on = (e) => setReq(e.detail);
    window.addEventListener('apex-confirm', on);
    return () => window.removeEventListener('apex-confirm', on);
  }, []);
  const close = (v) => {
    req?.resolve(v);
    setReq(null);
  };
  return (
    <Sheet open={!!req} onClose={() => close(false)} title={req?.title || ''}>
      {req && (
        <div className="space-y-4">
          {req.message && <p className="text-sub text-label2">{req.message}</p>}
          <div className="grid grid-cols-2 gap-3">
            <Button onClick={() => close(false)}>Cancel</Button>
            <Button variant={req.danger ? 'danger' : 'primary'} onClick={() => close(true)}>
              {req.confirm}
            </Button>
          </div>
        </div>
      )}
    </Sheet>
  );
}

export function SectionTitle({ children, action }) {
  return (
    <div className="mb-2 mt-6 flex min-h-[32px] items-end justify-between px-1">
      <h2 className="text-title">{children}</h2>
      {action}
    </div>
  );
}
