// Opens one saved thing (a note, a list, a person...) on its own screen.
// Search asks for it with requestOpen(kind, id) and goes to the screen; the
// card there picks it up with useOpenItem, whether it was already on screen or
// is only just appearing.
import { useEffect, useRef } from 'react';

let pending = null;
const EVENT = 'apex-open-item';

export function requestOpen(kind, id) {
  pending = { kind, id, at: Date.now() };
  window.dispatchEvent(new CustomEvent(EVENT));
}

export function useOpenItem(kind, open) {
  const cb = useRef(open);
  cb.current = open;
  useEffect(() => {
    const take = () => {
      if (pending?.kind !== kind || Date.now() - pending.at > 4000) return;
      const { id } = pending;
      pending = null;
      cb.current(id);
    };
    take();
    window.addEventListener(EVENT, take);
    return () => window.removeEventListener(EVENT, take);
  }, [kind]);
}
