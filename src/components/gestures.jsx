import React, { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Pencil, Trash2 } from 'lucide-react';
import { toast } from './ui.jsx';

// Touch behaviour that makes APEX feel like an iPhone app: haptic ticks,
// swipe-to-delete rows, hold-for-menu, and undo after a delete.

const cx = (...c) => c.filter(Boolean).join(' ');

// ---------- haptics ----------

// Android has navigator.vibrate. iPhone Safari doesn't, but toggling a hidden
// iOS "switch" checkbox plays the system's light tap (iOS 18+). If neither
// exists this does nothing.
let hapticLabel = null;
export function haptic(kind = 'light') {
  try {
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      navigator.vibrate(kind === 'heavy' ? 18 : kind === 'success' ? [8, 50, 8] : 8);
      return;
    }
    if (typeof document === 'undefined') return;
    if (!hapticLabel || !hapticLabel.isConnected) {
      const label = document.createElement('label');
      label.setAttribute('aria-hidden', 'true');
      label.style.cssText = 'position:fixed;left:-200px;top:0;width:1px;height:1px;overflow:hidden;opacity:0;pointer-events:none';
      const input = document.createElement('input');
      input.type = 'checkbox';
      input.tabIndex = -1;
      input.setAttribute('switch', '');
      label.appendChild(input);
      document.body.appendChild(label);
      hapticLabel = label;
    }
    hapticLabel.click();
    if (kind === 'success' || kind === 'heavy') setTimeout(() => hapticLabel?.click(), 90);
  } catch {
    /* haptics are a nice-to-have */
  }
}

// ---------- undo ----------

// Runs `fn` inside a store update and offers Undo, which puts back exactly the
// parts of saved data that `fn` changed. Lists of items with ids (tasks, food,
// habits…) are undone item by item, so anything added or edited elsewhere in
// the meantime survives an Undo.
const plainObj = (v) => v && typeof v === 'object' && !Array.isArray(v);
const same = (a, b) => a === b || JSON.stringify(a) === JSON.stringify(b);
const idList = (v) => Array.isArray(v) && v.every((x) => plainObj(x) && x.id != null);

export function diffForUndo(old, cur, path = [], ops = []) {
  if (same(old, cur)) return ops;
  if (idList(old) && idList(cur)) {
    const now = new Map(cur.map((x) => [x.id, x]));
    const was = new Set(old.map((x) => x.id));
    ops.push({
      path,
      kind: 'list',
      removed: old.map((item, index) => ({ item, index })).filter(({ item }) => !now.has(item.id)),
      changed: old.map((item, index) => ({ item, index })).filter(({ item }) => now.has(item.id) && !same(item, now.get(item.id))),
      added: cur.filter((x) => !was.has(x.id)).map((x) => x.id),
      old,
    });
  } else if (plainObj(old) && plainObj(cur)) {
    for (const k of new Set([...Object.keys(old), ...Object.keys(cur)])) diffForUndo(old[k], cur[k], [...path, k], ops);
  } else ops.push({ path, kind: 'set', value: old });
  return ops;
}

export function applyUndo(d, ops) {
  for (const op of ops) {
    let parent = d;
    for (const k of op.path.slice(0, -1)) {
      if (!plainObj(parent[k])) parent[k] = {};
      parent = parent[k];
    }
    const last = op.path[op.path.length - 1];
    if (op.kind === 'set') {
      if (op.value === undefined) delete parent[last];
      else parent[last] = structuredClone(op.value);
      continue;
    }
    if (!Array.isArray(parent[last])) {
      parent[last] = structuredClone(op.old);
      continue;
    }
    const added = new Set(op.added);
    const list = parent[last].filter((x) => !added.has(x?.id));
    for (const { item, index } of op.changed) {
      const at = list.findIndex((x) => x?.id === item.id);
      if (at >= 0) list[at] = structuredClone(item);
      else list.splice(Math.min(index, list.length), 0, structuredClone(item));
    }
    for (const { item, index } of op.removed) {
      if (!list.some((x) => x?.id === item.id)) list.splice(Math.min(index, list.length), 0, structuredClone(item));
    }
    parent[last] = list;
  }
}

export function withUndo(update, message, fn) {
  let saved = null;
  update((d) => {
    const before = {};
    for (const k of Object.keys(d)) if (k !== 'meta') before[k] = structuredClone(d[k]);
    fn(d);
    saved = [];
    for (const k of new Set([...Object.keys(before), ...Object.keys(d)])) if (k !== 'meta') diffForUndo(before[k], d[k], [k], saved);
  });
  haptic('success');
  toast(message, {
    duration: 5000,
    action: {
      label: 'Undo',
      onClick: () => {
        if (!saved) return;
        const back = saved;
        saved = null;
        update((d) => applyUndo(d, back));
        haptic();
      },
    },
  });
}

// ---------- shared: is a sheet open? ----------

let openSheets = 0;
export const sheetOpened = () => {
  openSheets += 1;
  return () => {
    openSheets = Math.max(0, openSheets - 1);
  };
};
export const anySheetOpen = () => openSheets > 0 || !!document.querySelector('[data-apex-menu]');

// ---------- context menu (hold) ----------

export function openMenu(detail) {
  window.dispatchEvent(new CustomEvent('apex-menu', { detail }));
}

// The iPhone-style menu that appears when you hold a row: the row lifts, the
// rest of the screen dims and blurs, and the actions appear below it.
export function MenuHost() {
  const [req, setReq] = useState(null);
  const [leaving, setLeaving] = useState(false);
  const downOnBackdrop = useRef(false);
  useEffect(() => {
    const on = (e) => {
      downOnBackdrop.current = false;
      setLeaving(false);
      setReq(e.detail);
    };
    window.addEventListener('apex-menu', on);
    return () => window.removeEventListener('apex-menu', on);
  }, []);
  useEffect(() => {
    if (!req) return undefined;
    const onKey = (e) => e.key === 'Escape' && close();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });
  const close = (after) => {
    setLeaving(true);
    setTimeout(() => {
      setReq(null);
      setLeaving(false);
      after?.();
    }, 160);
  };
  if (!req) return null;
  const { rect, items, title } = req;
  const vh = window.innerHeight;
  const menuH = items.length * 50 + (title ? 34 : 0);
  const below = rect.bottom + 12 + menuH < vh - 24;
  const top = below ? Math.max(rect.bottom + 10, 0) : Math.max(16, rect.top - menuH - 10);
  const left = Math.min(Math.max(16, rect.left), window.innerWidth - 16 - 250);
  return createPortal(
    <div data-apex-menu className="fixed inset-0 z-[65]" onContextMenu={(e) => e.preventDefault()}>
      <div
        className={cx('absolute inset-0 bg-black/40 backdrop-blur-[6px] transition-opacity duration-150', leaving ? 'opacity-0' : 'animate-[fade-in_.18s_ease-out]')}
        onPointerDown={() => (downOnBackdrop.current = true)}
        onClick={() => {
          // The finger that held the row lifting off here isn't a tap.
          if (downOnBackdrop.current) close();
          downOnBackdrop.current = false;
        }}
        aria-hidden
      />
      {req.preview && (
        <div
          aria-hidden
          className={cx('pointer-events-none absolute overflow-hidden rounded-2xl bg-[rgba(44,44,52,0.96)] shadow-[0_10px_40px_rgba(0,0,0,0.55)] transition-transform duration-150', leaving ? 'scale-100' : 'animate-[lift_.22s_cubic-bezier(.2,.9,.25,1.2)_both]')}
          style={{ top: rect.top, left: rect.left, width: rect.width, height: rect.height }}
          dangerouslySetInnerHTML={{ __html: req.preview }}
        />
      )}
      <div
        role="menu"
        aria-label={title || 'Actions'}
        className={cx(
          'absolute w-[250px] overflow-hidden rounded-[14px] bg-[rgba(40,40,48,0.94)] shadow-[0_12px_40px_rgba(0,0,0,0.5)] backdrop-blur-xl transition-[opacity,transform] duration-150',
          leaving ? 'scale-95 opacity-0' : 'animate-[menu-in_.22s_cubic-bezier(.2,.9,.25,1.15)_both]',
        )}
        style={{ top, left, transformOrigin: below ? 'top left' : 'bottom left' }}
      >
        {title && <p className="truncate border-b border-white/10 px-4 py-2 text-cap text-label2">{title}</p>}
        {items.map((it, i) => {
          const Icon = it.icon;
          return (
            <button
              key={it.label}
              type="button"
              role="menuitem"
              autoFocus={i === 0}
              onClick={() => {
                haptic();
                close(it.onClick);
              }}
              className={cx('flex min-h-[50px] w-full items-center justify-between gap-3 px-4 text-left text-body active:bg-white/10', i > 0 && 'border-t border-white/10', it.destructive ? 'text-flare' : 'text-white')}
            >
              <span className="truncate">{it.label}</span>
              {Icon && <Icon size={19} strokeWidth={2} aria-hidden />}
            </button>
          );
        })}
      </div>
    </div>,
    document.body,
  );
}

// ---------- long press ----------

// Hold a finger still for half a second to call `onHold`. The tap that
// follows is swallowed so the row doesn't also open.
export function useLongPress(onHold, { delay = 480 } = {}) {
  const t = useRef(null);
  const start = useRef(null);
  const fired = useRef(false);
  const clear = () => {
    clearTimeout(t.current);
    t.current = null;
  };
  useEffect(() => clear, []);
  const handlers = {
    onPointerDown: (e) => {
      if (!onHold || (e.pointerType === 'mouse' && e.button !== 0)) return;
      fired.current = false;
      start.current = { x: e.clientX, y: e.clientY };
      const el = e.currentTarget;
      clear();
      t.current = setTimeout(() => {
        fired.current = true;
        haptic('heavy');
        onHold(el);
      }, delay);
    },
    onPointerMove: (e) => {
      if (!t.current || !start.current) return;
      if (Math.abs(e.clientX - start.current.x) > 8 || Math.abs(e.clientY - start.current.y) > 8) clear();
    },
    onPointerUp: clear,
    onPointerCancel: clear,
    onPointerLeave: clear,
    onContextMenu: (e) => {
      if (!onHold) return;
      e.preventDefault();
      if (!fired.current) {
        clear();
        fired.current = true;
        onHold(e.currentTarget);
      }
    },
    onClickCapture: (e) => {
      if (fired.current) {
        fired.current = false;
        e.preventDefault();
        e.stopPropagation();
      }
    },
  };
  return handlers;
}

// ---------- swipe row ----------

const ACTION_W = 78;
let rowSeq = 0;

// Wrap a list row. Swipe left to show Delete (and any other actions); swipe
// all the way to delete straight away. Hold for a menu with Edit and the same
// actions. Taps still reach the row as before.
export function SwipeRow({ as: Tag = 'li', className = '', innerClassName = '', children, onDelete, deleteLabel = 'Delete', onEdit, editLabel = 'Edit', actions = [], menu, title, disabled = false }) {
  const trailing = [...actions, onDelete && { label: deleteLabel, icon: Trash2, color: '#FF453A', destructive: true, onClick: onDelete }].filter(Boolean);
  const menuItems = [onEdit && { label: editLabel, icon: Pencil, onClick: onEdit }, ...(menu || actions), onDelete && { label: deleteLabel, icon: Trash2, destructive: true, onClick: onDelete }].filter(Boolean);
  const actsW = trailing.length * ACTION_W;
  const id = useRef(0);
  if (!id.current) id.current = ++rowSeq;
  const outer = useRef(null);
  const [x, setX] = useState(0);
  const [anim, setAnim] = useState(false);
  const g = useRef({});
  const xRef = useRef(0);
  xRef.current = x;
  const swallow = useRef(false);
  const hold = useRef(null);

  const settle = useCallback((to) => {
    setAnim(true);
    setX(to);
    if (to !== 0) window.dispatchEvent(new CustomEvent('apex-row-open', { detail: id.current }));
  }, []);

  // Only one row open at a time; tapping anywhere else closes it.
  useEffect(() => {
    const on = (e) => e.detail !== id.current && xRef.current !== 0 && settle(0);
    window.addEventListener('apex-row-open', on);
    return () => window.removeEventListener('apex-row-open', on);
  }, [settle]);
  useEffect(() => {
    if (x === 0) return undefined;
    const on = (e) => {
      if (outer.current && !outer.current.contains(e.target)) settle(0);
    };
    document.addEventListener('pointerdown', on, true);
    return () => document.removeEventListener('pointerdown', on, true);
  }, [x, settle]);

  const showMenu = () => {
    const el = outer.current;
    if (!el || !menuItems.length) return;
    const r = el.getBoundingClientRect();
    openMenu({ rect: { top: r.top, left: r.left, width: r.width, height: r.height, bottom: r.bottom }, items: menuItems, title, preview: el.firstElementChild?.outerHTML || '' });
  };

  const fullAt = () => (outer.current ? outer.current.offsetWidth * 0.62 : 260);

  const onPointerDown = (e) => {
    if (disabled || (e.pointerType === 'mouse' && e.button !== 0)) return;
    swallow.current = false;
    g.current = { sx: e.clientX, sy: e.clientY, from: xRef.current, lock: null, pid: e.pointerId, armed: false, t: e.timeStamp, lx: e.clientX, lt: e.timeStamp, v: 0 };
    clearTimeout(hold.current);
    if (menuItems.length && xRef.current === 0) {
      hold.current = setTimeout(() => {
        if (g.current.lock) return;
        g.current.lock = 'hold';
        swallow.current = true;
        haptic('heavy');
        showMenu();
      }, 480);
    }
  };
  const onPointerMove = (e) => {
    const s = g.current;
    if (!s.sx && s.sx !== 0) return;
    if (s.pid !== e.pointerId || s.lock === 'hold' || s.lock === 'y') return;
    const dx = e.clientX - s.sx;
    const dy = e.clientY - s.sy;
    if (!s.lock) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      clearTimeout(hold.current);
      if (Math.abs(dy) >= Math.abs(dx) || !trailing.length) {
        s.lock = 'y';
        return;
      }
      s.lock = 'x';
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
    }
    const dt = Math.max(1, e.timeStamp - s.lt);
    s.v = (e.clientX - s.lx) / dt;
    s.lx = e.clientX;
    s.lt = e.timeStamp;
    let nx = s.from + dx;
    if (nx > 0) nx = nx * 0.25; // rubber band on the wrong side
    const full = fullAt();
    if (onDelete) {
      const armed = -nx > full;
      if (armed !== s.armed) {
        s.armed = armed;
        haptic();
      }
    } else if (nx < -actsW) nx = -actsW + (nx + actsW) * 0.3;
    setAnim(false);
    setX(nx);
  };
  const onPointerUp = () => {
    clearTimeout(hold.current);
    const s = g.current;
    g.current = {};
    if (s.lock !== 'x') return;
    swallow.current = true;
    const w = outer.current?.offsetWidth || 360;
    if (onDelete && s.armed) {
      setAnim(true);
      setX(-w);
      setTimeout(() => {
        onDelete();
        setTimeout(() => settle(0), 350); // still here (e.g. a cancelled confirm): slide back
      }, 200);
      return;
    }
    const open = xRef.current < -actsW / 2 || (s.v < -0.45 && xRef.current < -16);
    settle(open && s.v < 0.45 ? -actsW : 0);
  };
  const onPointerCancel = () => {
    clearTimeout(hold.current);
    const s = g.current;
    g.current = {};
    if (s.lock === 'x') settle(xRef.current < -actsW / 2 ? -actsW : 0);
  };

  const shown = -Math.min(0, x);
  return (
    <Tag
      ref={outer}
      className={cx('relative select-none overflow-hidden rounded-2xl [-webkit-touch-callout:none]', className)}
      style={{ touchAction: 'pan-y' }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerCancel}
      onContextMenu={(e) => {
        if (!menuItems.length) return;
        e.preventDefault();
        if (g.current.lock === 'hold' || swallow.current) return;
        clearTimeout(hold.current);
        swallow.current = true;
        setTimeout(() => (swallow.current = false), 400);
        showMenu();
      }}
      onClickCapture={(e) => {
        if (swallow.current) {
          swallow.current = false;
          e.preventDefault();
          e.stopPropagation();
        } else if (xRef.current !== 0 && !e.target.closest('[data-swipe-action]')) {
          e.preventDefault();
          e.stopPropagation();
          settle(0);
        }
      }}
    >
      <div className={cx('relative', innerClassName)} style={{ transform: x ? `translate3d(${x}px,0,0)` : undefined, transition: anim ? 'transform .32s cubic-bezier(.2,.9,.25,1)' : 'none' }}>
        {children}
      </div>
      {shown > 0 && (
        <div className="absolute inset-y-0 right-0 flex overflow-hidden rounded-2xl" style={{ width: shown, transition: anim ? 'width .32s cubic-bezier(.2,.9,.25,1)' : 'none' }}>
          {trailing.map((a, i) => {
            const Icon = a.icon;
            const last = i === trailing.length - 1;
            const grow = last && onDelete && shown > actsW ? shown - (trailing.length - 1) * ACTION_W : null;
            return (
              <button
                key={a.label}
                type="button"
                data-swipe-action
                onClick={() => {
                  haptic();
                  if (a.destructive) {
                    setAnim(true);
                    setX(-(outer.current?.offsetWidth || 360));
                    setTimeout(() => {
                      a.onClick();
                      setTimeout(() => settle(0), 350);
                    }, 180);
                  } else {
                    settle(0);
                    a.onClick();
                  }
                }}
                className="flex shrink-0 flex-col items-center justify-center gap-0.5 text-[12px] font-semibold text-white"
                style={{ background: a.color || '#636366', width: grow || (shown >= actsW ? ACTION_W : shown / trailing.length), transition: anim ? 'width .32s cubic-bezier(.2,.9,.25,1)' : 'none' }}
              >
                {Icon && <Icon size={19} strokeWidth={2.2} aria-hidden />}
                <span className="max-w-full truncate px-1">{a.label}</span>
              </button>
            );
          })}
        </div>
      )}
    </Tag>
  );
}

// For tiles and cards (not list rows): hold for a menu, no swipe.
export function Holdable({ as: Tag = 'div', items, title, className = '', children, ...rest }) {
  const ref = useRef(null);
  const list = (items || []).filter(Boolean);
  const lp = useLongPress(
    list.length
      ? () => {
          const el = ref.current;
          if (!el) return;
          const r = el.getBoundingClientRect();
          openMenu({ rect: { top: r.top, left: r.left, width: r.width, height: r.height, bottom: r.bottom }, items: list, title, preview: el.innerHTML ? el.outerHTML : '' });
        }
      : null,
  );
  return (
    <Tag ref={ref} className={cx('select-none [-webkit-touch-callout:none]', className)} {...lp} {...rest}>
      {children}
    </Tag>
  );
}
