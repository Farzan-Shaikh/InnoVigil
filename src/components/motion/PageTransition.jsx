import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useNavigationType } from 'react-router';
import { gsap } from '../../lib/motion.js';
import { appStore } from '../../lib/store.js';
import { prefersReducedMotion } from '../../hooks/useReducedMotion.js';
import { primaryNav } from '../../content/navigation.js';
import { scrollToElement, scrollToTop, scrollToY } from './SmoothScroll.jsx';
import BinaryReveal from './BinaryReveal.jsx';

/*
 * Route transitions: a charcoal panel wipes up over the page, the destination
 * name decodes from binary, the route changes underneath, and the panel wipes
 * away once the new page reports ready. Browser back/forward swaps instantly.
 */

const TransitionContext = createContext({ go: () => {}, prefetch: () => {} });

// Page readiness handshake (pages call usePageReady on mount).
let readyResolvers = [];
let lastReadyPath = null;
let resolveFirst;
const firstReady = new Promise((resolve) => {
  resolveFirst = resolve;
});
/** Resolves once the first routed page has rendered (used by the startup sequence). */
// eslint-disable-next-line react-refresh/only-export-components
export function firstPageReady() {
  return firstReady;
}
// eslint-disable-next-line react-refresh/only-export-components
export function signalPageReady(pathname) {
  lastReadyPath = pathname;
  resolveFirst();
  const pending = readyResolvers;
  readyResolvers = [];
  pending.forEach((fn) => fn(pathname));
}
function waitPageReady(pathname, timeout = 2500) {
  return new Promise((resolve) => {
    if (lastReadyPath === pathname) {
      resolve();
      return;
    }
    const timer = setTimeout(resolve, timeout);
    readyResolvers.push((p) => {
      if (p === pathname) {
        clearTimeout(timer);
        resolve();
      }
    });
  });
}

const ROUTE_LABELS = { '/': ['00', 'Home'], ...Object.fromEntries(primaryNav.map((n) => [n.to, [n.index, n.label]])) };

const prefetchers = {
  '/about': () => import('../../pages/About.jsx'),
  '/solutions': () => import('../../pages/Solutions.jsx'),
  '/industries': () => import('../../pages/Industries.jsx'),
  '/leadership': () => import('../../pages/Leadership.jsx'),
  '/contact': () => import('../../pages/Contact.jsx'),
};

const tween = (target, vars) => new Promise((resolve) => gsap.to(target, { ...vars, onComplete: resolve }));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const scrollPositions = new Map();

export function TransitionProvider({ children }) {
  const navigate = useNavigate();
  const location = useLocation();
  const navigationType = useNavigationType();
  const panel = useRef(null);
  const busy = useRef(false);
  const leaving = useRef(null); // history key whose scroll position is frozen during a route change
  const [label, setLabel] = useState(null);

  // After a route change focus the new page's heading, so screen readers
  // announce the page title rather than just "main".
  const focusMain = () => {
    const h1 = document.querySelector('#main h1');
    if (h1) {
      if (!h1.hasAttribute('tabindex')) h1.setAttribute('tabindex', '-1');
      h1.focus({ preventScroll: true });
      return;
    }
    document.getElementById('main')?.focus({ preventScroll: true });
  };

  const prefetch = useCallback((to) => {
    const path = String(to).split('#')[0];
    prefetchers[path]?.().catch(() => {});
  }, []);

  const go = useCallback(
    async (to) => {
      const [path, hash] = String(to).split('#');
      if (busy.current) return;
      if (path === location.pathname) {
        if (hash) {
          navigate(to, { replace: true });
          scrollToElement(document.getElementById(hash));
        } else scrollToTop({ immediate: false });
        return;
      }
      // Remember where this page was left, and stop recording it: the jump to
      // the top for the next page must not overwrite the saved position.
      scrollPositions.set(location.key, window.scrollY);
      leaving.current = location.key;
      const el = panel.current;
      if (!el || prefersReducedMotion()) {
        navigate(to);
        scrollToTop();
        requestAnimationFrame(() => {
          if (hash) scrollToElement(document.getElementById(hash), { immediate: true });
          focusMain();
        });
        return;
      }
      busy.current = true;
      prefetch(path);
      setLabel(ROUTE_LABELS[path] || ['--', path.replace('/', '')]);
      appStore.set({ transition: 'cover' });
      gsap.set(el, { clipPath: 'inset(100% 0% 0% 0%)', visibility: 'visible' });
      await tween(el, { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.62, ease: 'power4.inOut' });

      navigate(to);
      scrollToTop({ immediate: true });
      await Promise.all([waitPageReady(path), wait(420)]);
      if (hash) scrollToElement(document.getElementById(hash), { immediate: true });

      appStore.set({ transition: 'reveal' });
      await tween(el, { clipPath: 'inset(0% 0% 100% 0%)', duration: 0.75, ease: 'power4.inOut' });
      gsap.set(el, { visibility: 'hidden', clipPath: 'inset(100% 0% 0% 0%)' });
      appStore.set({ transition: 'idle' });
      setLabel(null);
      busy.current = false;
      focusMain();
    },
    [location.pathname, location.key, navigate, prefetch],
  );

  // Keep the store's pathname in sync for the WebGL stage.
  useEffect(() => {
    appStore.set({ pathname: location.pathname, menuOpen: false });
  }, [location.pathname]);

  // Scroll restoration for back/forward: the browser's own restoration runs
  // before a lazily loaded page exists, so positions are kept per history
  // entry and restored once the page reports ready.
  useEffect(() => {
    if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual';
  }, []);
  useEffect(() => {
    const key = location.key;
    leaving.current = null;
    let raf = 0;
    const save = () => {
      raf = 0;
      if (leaving.current === key) return;
      scrollPositions.set(key, window.scrollY);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(save);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [location.key]);
  const firstLocation = useRef(true);
  useEffect(() => {
    if (firstLocation.current) {
      firstLocation.current = false;
      return undefined;
    }
    if (navigationType !== 'POP' || busy.current) return undefined;
    let cancelled = false;
    const y = scrollPositions.get(location.key) ?? 0;
    waitPageReady(location.pathname, 1500).then(() => {
      if (!cancelled) requestAnimationFrame(() => requestAnimationFrame(() => scrollToY(y)));
    });
    return () => {
      cancelled = true;
    };
  }, [location.key, location.pathname, navigationType]);

  const value = useMemo(() => ({ go, prefetch }), [go, prefetch]);

  return (
    <TransitionContext.Provider value={value}>
      {children}
      <div
        ref={panel}
        aria-hidden="true"
        className="fixed inset-0 z-[80] flex items-center justify-center bg-ink-900"
        style={{ visibility: 'hidden', clipPath: 'inset(100% 0% 0% 0%)' }}
      >
        {label ? (
          <div className="shell flex flex-col items-center gap-5 text-center">
            <span className="type-label text-fog">[ {label[0]} ] Loading</span>
            <BinaryReveal
              key={label[1]}
              as="span"
              text={label[1]}
              trigger="mount"
              delay={0.18}
              stagger={34}
              scramble={260}
              className="type-display text-display-lg text-paper"
            />
          </div>
        ) : null}
      </div>
    </TransitionContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useTransition() {
  return useContext(TransitionContext);
}

/** Router link that plays the route transition. Modifier clicks behave natively. */
export function TransitionLink({ to, onClick, onMouseEnter, onFocus, children, ...rest }) {
  const { go, prefetch } = useTransition();
  const handleClick = (e) => {
    onClick?.(e);
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    go(to);
  };
  return (
    <Link
      to={to}
      onClick={handleClick}
      onMouseEnter={(e) => {
        prefetch(to);
        onMouseEnter?.(e);
      }}
      onFocus={(e) => {
        prefetch(to);
        onFocus?.(e);
      }}
      {...rest}
    >
      {children}
    </Link>
  );
}
