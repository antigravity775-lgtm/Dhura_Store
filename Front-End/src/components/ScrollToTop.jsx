import { useEffect, useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';
import { canRestore, getSavedScroll, registerBootKey, saveScroll } from '../utils/navState';

const jump = (top) => window.scrollTo({ top, left: 0, behavior: 'instant' });

/**
 * Navigation-aware scroll manager.
 *  - Back / Forward (POP): restore the exact scroll position of that history entry,
 *    waiting for async content / infinite-list pages to render tall enough.
 *  - New page (PUSH/REPLACE to another path): jump to top instantly (no animated scroll).
 *  - Same path (query/hash only): leave the scroll alone.
 */
const ScrollToTop = () => {
  const { pathname, key, hash } = useLocation();
  const navType = useNavigationType();
  const keyRef = useRef(key);
  const prevPath = useRef(null);
  const restoringRef = useRef(false);
  const cancelRef = useRef(() => {});

  registerBootKey(key);

  useEffect(() => {
    if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual';
  }, []);

  // Continuously remember where the user is on the current history entry.
  useEffect(() => {
    let raf = 0;
    const persist = () => {
      if (!restoringRef.current) saveScroll(keyRef.current, Math.round(window.scrollY));
    };
    const onScroll = () => {
      if (raf) return;
      raf = window.requestAnimationFrame(() => { raf = 0; persist(); });
    };
    const onHide = () => persist();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('pagehide', onHide);
    document.addEventListener('visibilitychange', onHide);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('pagehide', onHide);
      document.removeEventListener('visibilitychange', onHide);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, []);

  useLayoutEffect(() => {
    cancelRef.current();
    keyRef.current = key;
    const firstRender = prevPath.current === null;
    const pathChanged = prevPath.current !== pathname;
    prevPath.current = pathname;

    const saved = getSavedScroll(key);
    const wantsRestore = (navType === 'POP' || firstRender) && saved != null && saved > 0 && canRestore(key);

    if (wantsRestore) {
      restoringRef.current = true;
      let frame = 0;
      let cancelled = false;
      const started = performance.now();
      let stableFrames = 0;

      const finish = () => {
        cancelled = true;
        restoringRef.current = false;
        window.removeEventListener('wheel', finish);
        window.removeEventListener('touchstart', finish);
        window.removeEventListener('keydown', finish);
        window.cancelAnimationFrame(frame);
      };
      cancelRef.current = finish;
      // The user taking over (wheel / touch / keys) always wins.
      window.addEventListener('wheel', finish, { passive: true });
      window.addEventListener('touchstart', finish, { passive: true });
      window.addEventListener('keydown', finish);

      const step = () => {
        if (cancelled) return;
        const max = document.documentElement.scrollHeight - window.innerHeight;
        jump(Math.min(saved, Math.max(max, 0)));
        const reached = Math.abs(window.scrollY - saved) <= 2;
        stableFrames = reached ? stableFrames + 1 : 0;
        // Done once we sit on target for a few frames (images/lists settled), or give up after 3s.
        if (stableFrames >= 8 || performance.now() - started > 3000) {
          finish();
          return;
        }
        frame = window.requestAnimationFrame(step);
      };
      step();
      return undefined;
    }

    restoringRef.current = false;
    if (hash) {
      const target = document.getElementById(decodeURIComponent(hash.slice(1)));
      if (target) { target.scrollIntoView({ behavior: 'instant', block: 'start' }); return undefined; }
    }
    if (pathChanged && !firstRender) jump(0);
    return undefined;
  }, [key, pathname, hash, navType]);

  // Unused effect import kept minimal: ensure cancel on unmount.
  useEffect(() => () => cancelRef.current(), []);

  return null;
};

export default ScrollToTop;
