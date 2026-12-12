import { useEffect, useRef } from 'react';
import BinaryReveal from '../motion/BinaryReveal.jsx';
import { TransitionLink } from '../motion/PageTransition.jsx';
import { startScroll, stopScroll } from '../motion/SmoothScroll.jsx';
import { primaryNav } from '../../content/navigation.js';
import { company } from '../../content/company.js';
import { appStore, useAppStore } from '../../lib/store.js';

/** Full-screen mobile navigation: numbered links that decode in on open. */
export default function MobileMenu() {
  const open = useAppStore((s) => s.menuOpen);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    stopScroll('menu');
    // The page behind the modal leaves the accessibility tree and tab order.
    const behind = [document.getElementById('main'), document.querySelector('footer')].filter(Boolean);
    behind.forEach((el) => {
      el.inert = true;
    });
    const el = ref.current;
    const toggle = document.querySelector('[aria-controls="mobile-menu"]');
    requestAnimationFrame(() => el?.querySelector('a')?.focus({ preventScroll: true }));

    const onKey = (e) => {
      if (e.key === 'Escape') {
        appStore.set({ menuOpen: false });
        return;
      }
      if (e.key !== 'Tab' || !el) return;
      // Trap focus inside the menu and its toggle button.
      const focusables = [toggle, ...el.querySelectorAll('a, button')].filter(Boolean);
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    const onResize = () => {
      if (window.innerWidth >= 768) appStore.set({ menuOpen: false });
    };
    document.addEventListener('keydown', onKey);
    window.addEventListener('resize', onResize);
    return () => {
      document.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', onResize);
      behind.forEach((el) => {
        el.inert = false;
      });
      startScroll('menu');
      toggle?.focus({ preventScroll: true });
    };
  }, [open]);

  return (
    <div
      id="mobile-menu"
      ref={ref}
      role="dialog"
      aria-modal="true"
      aria-label="Site navigation"
      hidden={!open}
      className="fixed inset-0 z-[39] flex flex-col bg-ink-950 pt-16 text-paper md:hidden"
    >
      {open ? (
        <>
          <nav aria-label="Mobile" className="shell flex flex-1 flex-col justify-center">
            <ul className="border-t border-line">
              {[{ to: '/', label: 'Home', index: '00' }, ...primaryNav].map((item, i) => (
                <li key={item.to} className="border-b border-line">
                  <TransitionLink
                    to={item.to}
                    onClick={() => appStore.set({ menuOpen: false })}
                    className="flex min-h-[4.25rem] items-baseline gap-4 py-3"
                  >
                    <span className="type-label w-8 text-fog">{item.index}</span>
                    <BinaryReveal
                      as="span"
                      text={item.label}
                      trigger="mount"
                      delay={0.05 + i * 0.05}
                      stagger={26}
                      scramble={180}
                      className="type-display text-[clamp(2rem,10vw,3.2rem)] leading-none"
                    />
                  </TransitionLink>
                </li>
              ))}
            </ul>
          </nav>
          <div className="shell flex items-end justify-between gap-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-8">
            <p className="type-label text-fog">
              {company.tagline}
              <br />
              {company.registeredOffice.city}, {company.registeredOffice.region}
            </p>
            {/* Inside the dialog so screen-reader and switch users can always close it. */}
            <button
              type="button"
              onClick={() => appStore.set({ menuOpen: false })}
              className="type-nav -mr-2 inline-flex min-h-11 items-center gap-3 px-2 text-paper"
            >
              Close menu
              <span aria-hidden="true" className="text-lg leading-none">
                ×
              </span>
            </button>
          </div>
        </>
      ) : null}
    </div>
  );
}
