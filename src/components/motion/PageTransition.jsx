import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useNavigationType } from 'react-router';
import { gsap } from '../../lib/motion.js';
import { appStore } from '../../lib/store.js';
import { prefersReducedMotion } from '../../hooks/useReducedMotion.js';
import { primaryNav } from '../../content/navigation.js';
import { hashTarget } from '../../lib/hashTarget.js';
import { scrollToElement, scrollToTop, scrollToY } from './SmoothScroll.jsx';
import BinaryReveal from './BinaryReveal.jsx';

/*
 * Route transitions: a navy panel wipes up over the page, the destination name
 * decodes from gold binary digits above a thin gold rule, the route changes
 * underneath, and the panel wipes away once the page that is now current
 * reports ready.
 *
 * Interruptible state machine (one GSAP tween at a time, killed on every change):
 *   idle ──go──▶ cover ──covered──▶ hold ──ready + min hold──▶ reveal ──▶ idle
 *   go during cover      retarget: the latest destination wins (one history entry)
 *   go during hold       retarget: navigate with `replace` (the unseen page leaves no entry)
 *   go during reveal     cover again from the current position
 *   Back/Forward (POP) during cover or hold
 *                        the destination is dropped; the page the browser moved to
 *                        is uncovered quickly once ready, at its saved scroll position
 *   watchdog             1.2 s after the route last changed, a held panel reveals anyway
 *   reduced motion       no panel: the route switches instantly
 *
 * Phase 1 bug (Back while the panel covered the page left it up for ~2.5 s):
 * go() awaited the page-ready signal for its own destination path with a
 * 2.5 s timeout. A POP changed the route underneath, the page that mounted
 * signalled a different path, the waiter was discarded without resolving, and
 * only the timeout released the panel (followed by a 0.75 s reveal). A `busy`
 * flag also ignored every click until then and skipped POP scroll restoration.
 */

const TransitionContext = createContext({ go: () => {}, prefetch: () => {} });

const COVER_S = 0.36;
const HOLD_MIN_MS = 200; // the destination name decodes within this
const REVEAL_S = 0.45;
const POP_REVEAL_S = 0.32;
const WATCHDOG_MS = 1200;
const HIDDEN = 'inset(100% 0% 0% 0%)';
const COVERED = 'inset(0% 0% 0% 0%)';
const GONE = 'inset(0% 0% 100% 0%)';

// Page readiness handshake (Page.jsx calls signalPageReady on mount).
let readyPath = null;
let readySeq = 0;
const readyListeners = new Set();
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
  readyPath = pathname;
  readySeq += 1;
  resolveFirst();
  for (const fn of [...readyListeners]) fn(pathname);
}
/** Resolves once the page for the route that is current *at that moment* reports ready (or after `timeout`). */
function waitCurrentPage(getPath, timeout) {
  return new Promise((resolve) => {
    if (readyPath === getPath()) {
      resolve(true);
      return;
    }
    const listener = () => {
      if (readyPath === getPath()) done(true);
    };
    const timer = setTimeout(() => done(false), timeout);
    function done(ok) {
      readyListeners.delete(listener);
      clearTimeout(timer);
      resolve(ok);
    }
    readyListeners.add(listener);
  });
}

const ROUTE_LABELS = { '/': 'Home', ...Object.fromEntries(primaryNav.map((n) => [n.to, n.label])) };
const routeLabel = (path) => ROUTE_LABELS[path] || path.replace(/^\//, '').replace(/[-_]+/g, ' ') || 'Home';

const prefetchers = {
  '/about': () => import('../../pages/About.jsx'),
  '/solutions': () => import('../../pages/Solutions.jsx'),
  '/industries': () => import('../../pages/Industries.jsx'),
  '/leadership': () => import('../../pages/Leadership.jsx'),
  '/contact': () => import('../../pages/Contact.jsx'),
};
function prefetch(to) {
  const path = String(to).split('#')[0];
  prefetchers[path]?.().catch(() => {});
}

const scrollPositions = new Map();

/** After a route change focus the new page's heading, so screen readers announce the page title. */
function focusMain() {
  const h1 = document.querySelector('#main h1');
  if (h1) {
    if (!h1.hasAttribute('tabindex')) h1.setAttribute('tabindex', '-1');
    h1.focus({ preventScroll: true });
    return;
  }
  document.getElementById('main')?.focus({ preventScroll: true });
}

/**
 * The transition state machine. The provider binds the panel elements and the
 * latest router values after every render (the machine outlives renders).
 */
function createTransitionMachine() {
  const bound = { panel: null, rule: null, location: { pathname: '/', key: 'default' }, navigate: () => {}, setLabel: () => {} };
  const io = {
    panel: () => bound.panel,
    rule: () => bound.rule,
    location: () => bound.location,
    navigate: (to, options) => bound.navigate(to, options),
    setLabel: (value) => bound.setLabel(value),
  };
  let phase = 'idle'; // idle | cover | hold | reveal
  let target = null; // { to, path, hash } or null after a POP
  let navigated = false; // the router has been asked to go to `target`
  let replace = false; // the next navigate replaces the entry (retarget before the reveal)
  let expectSeq = null; // readySeq at our own navigate; null = any ready signal for the path counts
  let full = false; // the panel fully covers the page
  let popped = false; // the browser moved (Back/Forward) during this transition
  let coveredAt = 0;
  let tween = null;
  let holdTimer = 0;
  let watchdog = 0;
  let token = 0;

  const kill = () => {
    tween?.kill();
    tween = null;
  };
  const clearTimers = () => {
    clearTimeout(holdTimer);
    clearTimeout(watchdog);
    holdTimer = 0;
    watchdog = 0;
  };
  const armWatchdog = () => {
    clearTimeout(watchdog);
    watchdog = setTimeout(() => {
      if (phase === 'hold') reveal();
    }, WATCHDOG_MS);
  };
  const resetTarget = (next) => {
    target = next;
    navigated = false;
    replace = false;
    expectSeq = null;
    popped = false;
  };

  function finish() {
    const el = io.panel();
    kill();
    clearTimers();
    token += 1;
    phase = 'idle';
    if (el) gsap.set(el, { visibility: 'hidden', clipPath: HIDDEN, pointerEvents: 'none' });
    resetTarget(null);
    full = false;
    appStore.set({ transition: 'idle' });
    io.setLabel(null);
    focusMain();
  }

  function reveal() {
    const el = io.panel();
    if (!el) {
      finish();
      return;
    }
    clearTimers();
    kill();
    const mine = ++token;
    phase = 'reveal';
    const fromPop = popped;
    const hash = target?.hash;
    appStore.set({ transition: 'reveal' });
    // Never block the page while it is being uncovered.
    el.style.pointerEvents = 'none';
    const animate = () => {
      if (mine !== token) return;
      tween = full
        ? gsap.to(el, { clipPath: GONE, duration: fromPop ? POP_REVEAL_S : REVEAL_S, ease: 'power3.inOut', onComplete: finish })
        : // Interrupted while still covering: retreat the way it came.
          gsap.to(el, { clipPath: HIDDEN, duration: POP_REVEAL_S, ease: 'power3.out', onComplete: finish });
    };
    if (fromPop) {
      // The browser moved: restore that entry's scroll position once its layout exists.
      const key = io.location().key;
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          if (mine !== token) return;
          scrollToY(scrollPositions.get(key) ?? 0);
          animate();
        }),
      );
      return;
    }
    if (hash) scrollToElement(hashTarget(hash), { immediate: true });
    animate();
  }

  function check() {
    if (phase !== 'hold') return;
    const path = io.location().pathname;
    if (target && navigated && path !== target.path) return; // the router has not committed yet
    const ready = readyPath === path && (expectSeq === null || readySeq > expectSeq);
    if (!ready) return; // the watchdog covers pages that never report
    const wait = popped ? 0 : HOLD_MIN_MS - (performance.now() - coveredAt);
    if (wait > 0) {
      clearTimeout(holdTimer);
      holdTimer = setTimeout(check, wait);
      return;
    }
    reveal();
  }

  function navigateToTarget() {
    if (!target) return;
    navigated = true;
    if (target.path === io.location().pathname) {
      // Retargeted back to the page underneath: nothing to load.
      expectSeq = null;
      if (target.hash) io.navigate(`${target.path}#${target.hash}`, { replace: true });
      return;
    }
    expectSeq = readySeq;
    io.navigate(target.to, { replace });
    replace = true; // a later retarget before the reveal replaces this entry
    scrollToTop({ immediate: true });
  }

  function covered() {
    tween = null;
    phase = 'hold';
    full = true;
    coveredAt = performance.now();
    // The page is fully hidden from here until the reveal: route-specific
    // graphics (the home camera) are taken down now, unseen.
    appStore.set({ transition: 'hold' });
    navigateToTarget();
    armWatchdog();
    check();
  }

  function cover() {
    const el = io.panel();
    kill();
    clearTimers();
    token += 1;
    const fresh = phase === 'idle';
    phase = 'cover';
    full = false;
    appStore.set({ transition: 'cover' });
    gsap.set(el, fresh ? { visibility: 'visible', pointerEvents: 'auto', clipPath: HIDDEN } : { visibility: 'visible', pointerEvents: 'auto' });
    tween = gsap.to(el, { clipPath: COVERED, duration: fresh ? COVER_S : COVER_S * 0.6, ease: 'power3.inOut', onComplete: covered });
    const rule = io.rule();
    if (rule && fresh) gsap.fromTo(rule, { scaleX: 0 }, { scaleX: 1, duration: 0.5, delay: 0.12, ease: 'expo.out' });
  }

  return {
    get phase() {
      return phase;
    },
    /** Latest panel elements and router values (called by the provider after each render). */
    bind(values) {
      Object.assign(bound, values);
    },
    /** A link asked for `next` ({ to, path, hash }). */
    go(next) {
      prefetch(next.path);
      io.setLabel(routeLabel(next.path));
      if (phase === 'cover') {
        // Retarget: the navigation happens once the panel has closed.
        target = next;
        navigated = false;
        popped = false;
      } else if (phase === 'hold' && full) {
        if (popped) replace = false; // the entry the browser moved to is real: push
        target = next;
        navigated = false;
        popped = false;
        coveredAt = performance.now();
        navigateToTarget();
        armWatchdog();
        check();
      } else {
        // idle, revealing, or half-covered after a POP: (re)cover first.
        resetTarget(next);
        cover();
      }
    },
    /** The browser changed the route (Back/Forward). Returns true when the transition handles it. */
    pop() {
      if (phase !== 'cover' && phase !== 'hold') return false;
      kill();
      resetTarget(null);
      popped = true;
      phase = 'hold';
      armWatchdog();
      check();
      return true;
    },
    /** The route committed (`changed`) or a page reported ready. */
    settle(changed) {
      if (phase !== 'hold') return;
      if (changed) armWatchdog();
      check();
    },
    dispose() {
      kill();
      clearTimers();
      token += 1;
    },
  };
}

export function TransitionProvider({ children }) {
  const navigate = useNavigate();
  const location = useLocation();
  const navigationType = useNavigationType();
  const panel = useRef(null);
  const rule = useRef(null);
  const leaving = useRef(null); // history key whose scroll position is frozen during a route change
  const [label, setLabel] = useState(null);

  // Latest router values for callbacks that outlive a render (tweens, timers).
  const loc = useRef(location);
  const nav = useRef(navigate);
  const [machine] = useState(createTransitionMachine);
  useLayoutEffect(() => {
    loc.current = location;
    nav.current = navigate;
    machine.bind({ panel: panel.current, rule: rule.current, location, navigate, setLabel });
  }, [location, navigate, machine]);
  useEffect(() => () => machine.dispose(), [machine]);

  // Page-ready signals release a held panel as soon as the current page has rendered.
  useEffect(() => {
    const onReady = () => machine.settle(false);
    readyListeners.add(onReady);
    return () => readyListeners.delete(onReady);
  }, [machine]);

  const go = useCallback(
    (to) => {
      const [path, hash] = String(to).split('#');
      const here = loc.current;
      const idle = machine.phase === 'idle';
      if (idle && path === here.pathname) {
        if (hash) {
          nav.current(to, { replace: true });
          scrollToElement(hashTarget(hash));
        } else scrollToTop({ immediate: false });
        return;
      }
      if (idle) {
        // Remember where this page was left, and stop recording it: the jump to
        // the top for the next page must not overwrite the saved position.
        scrollPositions.set(here.key, window.scrollY);
        leaving.current = here.key;
      }
      if (idle && (!panel.current || prefersReducedMotion())) {
        nav.current(to);
        scrollToTop();
        requestAnimationFrame(() => {
          if (hash) scrollToElement(hashTarget(hash), { immediate: true });
          focusMain();
        });
        return;
      }
      machine.go({ to, path, hash });
    },
    [machine],
  );

  // Keep the store's pathname in sync for the WebGL stage, in the same commit as
  // the page swap (a passive effect could run after the new page has painted).
  useLayoutEffect(() => {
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
    if (navigationType !== 'POP') {
      machine.settle(true);
      return undefined;
    }
    // Back/Forward in the middle of a transition: the machine uncovers the new page.
    if (machine.pop()) return undefined;
    let cancelled = false;
    const y = scrollPositions.get(location.key) ?? 0;
    waitCurrentPage(() => loc.current.pathname, 1500).then(() => {
      if (!cancelled) requestAnimationFrame(() => requestAnimationFrame(() => scrollToY(y)));
    });
    return () => {
      cancelled = true;
    };
  }, [location.key, navigationType, machine]);

  const value = useMemo(() => ({ go, prefetch }), [go]);

  return (
    <TransitionContext.Provider value={value}>
      {children}
      <div
        ref={panel}
        aria-hidden="true"
        data-transition-panel=""
        className="fixed inset-0 z-[80] flex items-center justify-center bg-navy-950"
        style={{ visibility: 'hidden', clipPath: HIDDEN, pointerEvents: 'none' }}
      >
        <div className="shell flex flex-col items-center gap-6 text-center">
          {label ? (
            <BinaryReveal
              key={label}
              as="span"
              text={label}
              trigger="mount"
              delay={0.04}
              stagger={24}
              scramble={160}
              digitClassName="text-gold-500"
              className="type-heading text-heading-xl text-paper"
            />
          ) : null}
          <span ref={rule} className="block h-px w-16 origin-center bg-gold-500" />
        </div>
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
  const { go, prefetch: warm } = useTransition();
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
        warm(to);
        onMouseEnter?.(e);
      }}
      onFocus={(e) => {
        warm(to);
        onFocus?.(e);
      }}
      {...rest}
    >
      {children}
    </Link>
  );
}
