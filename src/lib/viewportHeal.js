// iPhone bug workaround (WebKit, seen on iOS 26 Home Screen apps): after the
// keyboard closes, iOS can keep the page's viewport shrunk or shifted as if the
// keyboard were still up. Everything pinned to the screen (bottom bar, glow,
// timers, sheets) then floats about a keyboard's height too high.
// Hiding and re-showing the page for one layout pass makes iOS measure again.
// It happens between frames, and the scroll position is put back.

const SLACK = 4; // px; smaller differences are rounding
const TRIES = 3; // then leave it alone until a field is used again

// How far above the real bottom of the screen pinned things sit right now.
export const viewportShift = ({ full, inner, offsetTop }) => Math.max(0, Math.round(full - (inner - offsetTop)));

const typing = () => {
  const el = document.activeElement;
  return !!el && (el.isContentEditable || el.tagName === 'TEXTAREA' || (el.tagName === 'INPUT' && !/^(checkbox|radio|range|button|submit|file|color)$/.test(el.type)));
};

function remeasure(root) {
  const y = window.scrollY;
  // Hiding also resets sideways rows and inner lists, so remember those too.
  const inner = [...root.querySelectorAll('*')].filter((el) => el.scrollTop || el.scrollLeft).map((el) => [el, el.scrollLeft, el.scrollTop]);
  const was = root.style.display;
  root.style.display = 'none';
  void document.documentElement.offsetHeight;
  window.scrollTo({ top: 0, behavior: 'instant' });
  root.style.display = was;
  void document.documentElement.offsetHeight;
  inner.forEach(([el, l, t]) => el.scrollTo({ left: l, top: t, behavior: 'instant' }));
  window.scrollTo({ top: y, behavior: 'instant' });
  // Entrance animations would replay; jump them to their end.
  root.getAnimations?.({ subtree: true }).forEach((a) => {
    if (a.effect?.getComputedTiming().endTime !== Infinity) a.finish();
  });
}

export function installViewportHeal(root = document.getElementById('root')) {
  const vv = window.visualViewport;
  // Only the iPhone Home Screen app. In a Safari tab the height changes with the address bar.
  if (!root || !vv || window.navigator.standalone !== true) return () => {};
  const fullBy = {}; // tallest height seen, for each screen width (upright, sideways)
  let timer = 0;
  let touching = false;
  let tries = 0;

  const shift = () => {
    const w = window.innerWidth;
    fullBy[w] = Math.max(fullBy[w] || 0, window.innerHeight);
    return viewportShift({ full: fullBy[w], inner: window.innerHeight, offsetTop: vv.offsetTop });
  };
  const check = () => {
    if (touching || typing() || document.visibilityState !== 'visible' || Math.abs(vv.scale - 1) > 0.01) return;
    if (shift() <= SLACK) {
      tries = 0;
      return;
    }
    if (tries >= TRIES) return;
    tries += 1;
    remeasure(root);
    soon();
  };
  // Wait until things are still: the keyboard slides away and scrolling bounces.
  const soon = () => {
    clearTimeout(timer);
    timer = setTimeout(check, 350);
  };
  const on = [
    [document, 'focusin', () => (tries = 0)],
    [document, 'focusout', soon],
    [document, 'visibilitychange', soon],
    [window, 'touchstart', () => (touching = true)],
    [window, 'touchend', (e) => ((touching = e.touches.length > 0), soon())],
    [window, 'touchcancel', () => ((touching = false), soon())],
    [window, 'scroll', soon],
    [window, 'resize', soon],
    [vv, 'resize', soon],
    [vv, 'scroll', soon],
  ];
  on.forEach(([t, e, f]) => t.addEventListener(e, f, { passive: true }));
  shift();
  return () => {
    clearTimeout(timer);
    on.forEach(([t, e, f]) => t.removeEventListener(e, f));
  };
}
