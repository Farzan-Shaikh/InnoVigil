import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router';
import Logo from '../brand/Logo.jsx';
import BinaryReveal from '../motion/BinaryReveal.jsx';
import { TransitionLink } from '../motion/PageTransition.jsx';
import { primaryNav } from '../../content/navigation.js';
import { appStore, useAppStore } from '../../lib/store.js';

function NavItem({ item, active }) {
  const reveal = useRef(null);
  return (
    <li>
      <TransitionLink
        to={item.to}
        aria-current={active ? 'page' : undefined}
        onMouseEnter={() => reveal.current?.play()}
        onFocus={() => reveal.current?.play()}
        className={`group relative flex min-h-11 items-center gap-2 px-1 transition-colors duration-300 ${
          active ? 'text-signal-ui' : 'hover:text-signal-ui'
        }`}
      >
        <span aria-hidden="true" className="type-label translate-y-[-0.35em] text-[0.58rem] tracking-[0.1em] opacity-75">
          {item.index}
        </span>
        <BinaryReveal
          ref={reveal}
          as="span"
          text={item.label}
          trigger="mount"
          delay={0.1}
          stagger={22}
          scramble={140}
          tick={45}
          className="type-nav"
        />
        <span
          aria-hidden="true"
          className={`absolute -bottom-0.5 left-1 right-1 h-px origin-left bg-signal transition-transform duration-500 ease-[var(--ease-out-expo)] ${
            active ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100'
          }`}
        />
      </TransitionLink>
    </li>
  );
}

/**
 * Fixed minimal header. Colour follows the section underneath (data-theme),
 * hides while scrolling down mid-page and returns on scroll up.
 */
export default function Header() {
  const { pathname } = useLocation();
  const theme = useAppStore((s) => s.headerTheme);
  const menuOpen = useAppStore((s) => s.menuOpen);
  const intro = useAppStore((s) => s.intro);
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    let lastY = window.scrollY;
    let raf = 0;
    const update = () => {
      raf = 0;
      const y = window.scrollY;
      const probe = 30;
      let next = 'dark';
      for (const section of document.querySelectorAll('main [data-theme], footer[data-theme]')) {
        const r = section.getBoundingClientRect();
        if (r.top <= probe && r.bottom > probe) {
          next = section.dataset.theme;
          break;
        }
      }
      if (appStore.get().headerTheme !== next) appStore.set({ headerTheme: next });
      const down = y > lastY + 2;
      const up = y < lastY - 2;
      if (y < 120 || up) el.dataset.hidden = 'false';
      else if (down && !appStore.get().menuOpen && !el.contains(document.activeElement)) el.dataset.hidden = 'true';
      el.dataset.scrolled = y > 24 ? 'true' : 'false';
      lastY = y;
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    const t = setTimeout(update, 900); // after route transition swaps the page
    // Keyboard users must always see the control that has focus.
    const reveal = () => {
      el.dataset.hidden = 'false';
    };
    el.addEventListener('focusin', reveal);
    return () => {
      el.removeEventListener('focusin', reveal);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      clearTimeout(t);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [pathname]);

  const light = theme === 'light' && !menuOpen;

  return (
    <header
      ref={ref}
      data-theme={light ? 'light' : 'dark'}
      data-hidden="false"
      data-scrolled="false"
      className={`group/header fixed inset-x-0 top-0 z-40 transition-[transform,color,background-color] duration-500 ease-[var(--ease-out-expo)] data-[hidden=true]:-translate-y-full ${
        light ? 'text-ink-950' : 'text-paper'
      } ${intro === 'done' ? '' : 'pointer-events-none opacity-0'}`}
    >
      <div
        aria-hidden="true"
        className={`absolute inset-0 -z-10 opacity-0 backdrop-blur-xl transition-opacity duration-500 group-data-[scrolled=true]/header:opacity-100 ${
          light ? 'bg-paper/70' : 'bg-charcoal/72'
        } ${menuOpen ? '!opacity-0' : ''}`}
      />
      <div className="shell flex h-16 items-center justify-between gap-6 md:h-[var(--header-h)]">
        <TransitionLink to="/" aria-label="InnoVigil Technologies, home" className="flex min-h-11 items-center">
          <Logo variant="monogram" className="h-9 w-auto md:hidden" title="InnoVigil Technologies" />
          <Logo variant="flat" className="hidden h-[1.6rem] w-auto md:block" />
        </TransitionLink>

        <nav aria-label="Primary" className="hidden md:block">
          <ul className="flex items-center gap-5 lg:gap-9">
            {primaryNav.map((item) => (
              <NavItem key={item.to} item={item} active={pathname === item.to} />
            ))}
          </ul>
        </nav>

        <button
          type="button"
          className="type-nav -mr-2 flex min-h-11 min-w-11 items-center gap-3 px-2 md:hidden"
          aria-expanded={menuOpen}
          aria-controls="mobile-menu"
          onClick={() => appStore.set({ menuOpen: !menuOpen })}
        >
          <span>{menuOpen ? 'Close' : 'Menu'}</span>
          <span aria-hidden="true" className="relative block h-2.5 w-6">
            <span
              className={`absolute left-0 top-0 h-px w-full bg-current transition-transform duration-500 ${
                menuOpen ? 'translate-y-[5px] rotate-45' : ''
              }`}
            />
            <span
              className={`absolute bottom-0 left-0 h-px w-full bg-current transition-transform duration-500 ${
                menuOpen ? '-translate-y-[4px] -rotate-45' : ''
              }`}
            />
          </span>
        </button>
      </div>
      <div
        aria-hidden="true"
        className={`shell pointer-events-none absolute inset-x-0 bottom-0 transition-opacity duration-500 group-data-[scrolled=true]/header:opacity-0`}
      >
        <div className={`h-px w-full ${light ? 'bg-line-ink' : 'bg-line'}`} />
      </div>
    </header>
  );
}
