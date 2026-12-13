import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router';
import { TransitionLink } from '../motion/PageTransition.jsx';
import { startScroll, stopScroll } from '../motion/SmoothScroll.jsx';
import { Arrow } from '../ui/ArrowLink.jsx';
import { primaryNav } from '../../content/navigation.js';
import { company } from '../../content/company.js';
import { appStore, useAppStore } from '../../lib/store.js';

const ITEMS = [{ to: '/', label: 'Home' }, ...primaryNav.map(({ to, label }) => ({ to, label }))];

/** Full-screen mobile navigation (modal dialog). */
export default function MobileMenu() {
  const open = useAppStore((s) => s.menuOpen);
  const { pathname } = useLocation();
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

  const close = () => appStore.set({ menuOpen: false });

  return (
    <div
      id="mobile-menu"
      ref={ref}
      role="dialog"
      aria-modal="true"
      aria-label="Site navigation"
      data-theme="dark"
      hidden={!open}
      className="fixed inset-0 z-[39] flex flex-col overflow-y-auto overscroll-contain bg-navy-975 pt-[var(--header-safe)] text-paper md:hidden"
    >
      {open ? (
        <>
          <nav aria-label="Mobile" className="shell flex flex-1 flex-col justify-center py-6">
            <ul className="border-t border-line">
              {ITEMS.map((item, i) => {
                const active = pathname === item.to;
                return (
                  <li key={item.to} className="iv-rise border-b border-line" style={{ animationDelay: `${0.04 + i * 0.04}s` }}>
                    <TransitionLink
                      to={item.to}
                      aria-current={active ? 'page' : undefined}
                      onClick={close}
                      className="group flex min-h-[3.75rem] items-center justify-between gap-4 py-3 short:min-h-12 short:py-2"
                    >
                      <span className="relative pb-1.5 type-heading text-[clamp(1.75rem,8.4vw,2.4rem)] leading-tight short:text-2xl">
                        {item.label}
                        <span
                          aria-hidden="true"
                          className={`absolute inset-x-0 bottom-0 h-0.5 origin-left bg-gold-500 transition-transform duration-500 ease-[var(--ease-out-expo)] ${
                            active ? 'scale-x-100' : 'scale-x-0'
                          }`}
                        />
                      </span>
                      <Arrow className={`h-3 transition-[opacity,transform] duration-300 group-active:translate-x-1 ${active ? 'opacity-0' : 'opacity-60'}`} />
                    </TransitionLink>
                  </li>
                );
              })}
            </ul>
          </nav>
          <div className="shell flex items-end justify-between gap-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-6">
            <p className="text-small text-slate-300">
              {company.tagline}
              <br />
              {company.registeredOffice.city}, {company.registeredOffice.region}
            </p>
            {/* Inside the dialog so screen-reader and switch users can always close it. */}
            <button
              type="button"
              onClick={close}
              className="inline-flex min-h-11 shrink-0 items-center gap-2.5 border border-paper/40 px-4 text-[0.9375rem] font-semibold transition-colors hover:border-paper"
            >
              Close menu
              <span aria-hidden="true" className="relative block size-3">
                <span className="absolute left-0 top-1/2 h-px w-full rotate-45 bg-current" />
                <span className="absolute left-0 top-1/2 h-px w-full -rotate-45 bg-current" />
              </span>
            </button>
          </div>
        </>
      ) : null}
    </div>
  );
}
