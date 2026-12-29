import React, { useEffect, useRef, useState } from 'react';
import { GripVertical } from 'lucide-react';
import { haptic } from './gestures.jsx';

const cx = (...c) => c.filter(Boolean).join(' ');

// Nearest thing that scrolls: a sheet's body, or the page itself.
function scrollerOf(el) {
  for (let p = el?.parentElement; p && p !== document.body; p = p.parentElement) {
    if (/(auto|scroll)/.test(getComputedStyle(p).overflowY) && p.scrollHeight > p.clientHeight) return p;
  }
  return null;
}

// A list you reorder by dragging the grip on each row. Nothing is saved until
// you let go, so a drag costs one save. The grip also works from a keyboard
// (up and down arrows) and is announced to VoiceOver.
// items: array · keyOf(item) · onMove(from, to) · children(item, index, grip)
export function DragList({ items, keyOf, label, onMove, children, className = 'space-y-1.5', rowClassName = '' }) {
  const list = useRef(null);
  const d = useRef(null);
  const [drag, setDrag] = useState(null); // { from, to, dy, tops, size }
  useEffect(() => () => cancelAnimationFrame(d.current?.raf), []);

  const place = () => {
    const s = d.current;
    if (!s) return;
    const scrolled = (s.scroller ? s.scroller.scrollTop : window.scrollY) - s.scroll0;
    const dy = s.y - s.y0 + scrolled;
    const mid = s.boxes[s.from].top + s.boxes[s.from].h / 2 + dy;
    let to = 0;
    s.boxes.forEach((b, i) => {
      if (i !== s.from && mid > b.top + b.h / 2) to += 1;
    });
    if (to !== s.to) haptic();
    s.to = to;
    setDrag({ from: s.from, to, dy, size: s.boxes[s.from].h + s.gap });
  };

  // Keep scrolling while the finger rests near an edge.
  const auto = () => {
    const s = d.current;
    if (!s) return;
    const box = s.scroller ? s.scroller.getBoundingClientRect() : { top: 90, bottom: window.innerHeight - 100 };
    const step = s.y < box.top + 50 ? -7 : s.y > box.bottom - 50 ? 7 : 0;
    if (step) {
      (s.scroller || window).scrollBy(0, step);
      place();
    }
    s.raf = requestAnimationFrame(auto);
  };

  const down = (i) => (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    e.stopPropagation();
    const rows = [...list.current.children];
    const rects = rows.map((r) => r.getBoundingClientRect());
    const scroller = scrollerOf(list.current);
    e.currentTarget.setPointerCapture?.(e.pointerId);
    d.current = {
      from: i,
      to: i,
      y: e.clientY,
      y0: e.clientY,
      scroller,
      scroll0: scroller ? scroller.scrollTop : window.scrollY,
      boxes: rects.map((r) => ({ top: r.top, h: r.height })),
      gap: rects.length > 1 ? Math.max(0, rects[1].top - rects[0].bottom) : 0,
    };
    haptic('heavy');
    place();
    d.current.raf = requestAnimationFrame(auto);
  };
  const move = (e) => {
    if (!d.current) return;
    d.current.y = e.clientY;
    place();
  };
  const drop = (save) => () => {
    const s = d.current;
    if (!s) return;
    cancelAnimationFrame(s.raf);
    d.current = null;
    setDrag(null);
    if (save && s.to !== s.from) onMove(s.from, s.to);
  };

  return (
    <ul ref={list} aria-label={label} className={className} data-no-pull>
      {items.map((item, i) => {
        const key = keyOf(item);
        const on = drag?.from === i;
        let y = 0;
        if (on) y = drag.dy;
        else if (drag && i > drag.from && i <= drag.to) y = -drag.size;
        else if (drag && i < drag.from && i >= drag.to) y = drag.size;
        const grip = (name) => (
          <button
            type="button"
            data-no-sheet-drag
            data-no-pull
            aria-label={`Move ${name}. Position ${i + 1} of ${items.length}. Drag, or use the up and down arrow keys.`}
            className="grid h-11 w-10 shrink-0 cursor-grab touch-none select-none place-items-center text-label3 active:cursor-grabbing"
            onPointerDown={down(i)}
            onPointerMove={move}
            onPointerUp={drop(true)}
            onPointerCancel={drop(false)}
            onContextMenu={(e) => e.preventDefault()}
            onKeyDown={(e) => {
              const to = e.key === 'ArrowUp' ? i - 1 : e.key === 'ArrowDown' ? i + 1 : -1;
              if (to < 0 || to >= items.length) return;
              e.preventDefault();
              onMove(i, to);
            }}
          >
            <GripVertical size={18} aria-hidden />
          </button>
        );
        return (
          <li
            key={key}
            className={cx(rowClassName, on && 'relative z-10 rounded-2xl bg-[rgba(58,58,68,0.98)] shadow-[0_10px_30px_rgba(0,0,0,0.5)]')}
            style={{ transform: y ? `translate3d(0,${y}px,0)` : undefined, transition: drag && !on ? 'transform .18s ease' : 'none' }}
          >
            {children(item, i, grip)}
          </li>
        );
      })}
    </ul>
  );
}

// Moves one entry of an array in place.
export function moveIn(arr, from, to) {
  const [x] = arr.splice(from, 1);
  arr.splice(to, 0, x);
  return arr;
}
