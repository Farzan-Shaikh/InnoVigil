import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router';
import Logo from '../brand/Logo.jsx';
import NavIcon from '../ui/Icon.jsx';
import { TransitionLink } from '../motion/PageTransition.jsx';
import { menuNav } from '../../content/navigation.js';
import { appStore, useAppStore } from '../../lib/store.js';

/**
 * Primary link: a 16 px outline icon and the label. The icon takes the gold
 * accent on hover, keyboard focus and for the current page, where a gold
 * underline also runs under the label.
 */
function NavItem({ item, active }) {
  return (
    <li>
      <TransitionLink
        to={item.to}
        aria-current={active ? 'page' : undefined}
        className="type-nav group relative flex min-h-11 items-center gap-1.5 px-1.5 lg:gap-2"
      >
        {/* The underline comes first: tests and styles read the link's first aria-hidden span. */}
        <span
          aria-hidden="true"
          className={`absolute inset-x-1.5 bottom-1.5 h-0.5 origin-left bg-gold-500 transition-transform duration-500 ease-[var(--ease-out-expo)] light:bg-gold-700 ${
            active ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-100 group-focus-visible:scale-x-100'
          }`}
        />
        <NavIcon
          name={item.icon}
          className={`size-[0.9375rem] transition-colors duration-300 lg:size-4 ${
            active ? 'text-gold-500 light:text-gold-700' : 'text-current group-hover:text-gold-500 group-focus-visible:text-gold-500 light:group-hover:text-gold-700 light:group-focus-visible:text-gold-700'
          }`}
        />
        {item.label}
      </TransitionLink>
    </li>
  );
}

/**
 * Fixed header. Colour follows the section underneath (data-theme), hides
 * while scrolling down mid-page and returns on scroll up or keyboard focus.
 * Phones show the crest; larger screens the horizontal logo for the theme.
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
      // Probe just below the bar so the theme switches as a section reaches it.
      const probe = el.getBoundingClientRect().height * 0.5;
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
      className={`group/header fixed inset-x-0 top-0 z-40 pt-[env(safe-area-inset-top)] transition-[transform,color] duration-500 ease-[var(--ease-out-expo)] data-[hidden=true]:-translate-y-full ${
        light ? 'text-ink' : 'text-paper'
      } ${intro === 'done' ? '' : 'pointer-events-none opacity-0'}`}
    >
      {/* Solid bar once the page scrolls: no blur, no glow, a single hairline. */}
      <div
        aria-hidden="true"
        className={`absolute inset-0 -z-10 border-b opacity-0 transition-opacity duration-500 group-data-[scrolled=true]/header:opacity-100 ${
          light ? 'border-line-ink bg-paper' : 'border-line bg-navy-950'
        } ${menuOpen ? '!opacity-0' : ''}`}
      />
      <div className="shell flex h-[var(--header-h)] items-center justify-between gap-6">
        {/* Crest up to 1023 px (phones and tablets, where six labelled links share the bar), the horizontal logo from 1024 px. */}
        <TransitionLink to="/" aria-label="InnoVigil Technologies, home" className="-ml-1 flex min-h-11 min-w-11 shrink-0 items-center px-1">
          <Logo variant="crest" className="h-10 w-auto lg:hidden" title="InnoVigil Technologies" />
          <Logo variant={light ? 'on-light' : 'on-dark'} className="hidden h-10 w-auto lg:block" title="InnoVigil Technologies" />
        </TransitionLink>

        <nav aria-label="Primary" className="hidden md:block">
          <ul className="flex items-center gap-0.5 lg:gap-3 xl:gap-5">
            {menuNav.map((item) => (
              <NavItem key={item.to} item={item} active={pathname === item.to} />
            ))}
          </ul>
        </nav>

        <button
          type="button"
          className="-mr-2.5 flex size-11 items-center justify-center md:hidden"
          aria-expanded={menuOpen}
          aria-controls="mobile-menu"
          onClick={() => appStore.set({ menuOpen: !menuOpen })}
        >
          <span className="sr-only">Menu</span>
          <span aria-hidden="true" className="relative block h-3 w-6">
            <span
              className={`absolute left-0 top-0 h-0.5 w-full bg-current transition-transform duration-500 ease-[var(--ease-out-expo)] ${
                menuOpen ? 'translate-y-[5px] rotate-45' : ''
              }`}
            />
            <span
              className={`absolute bottom-0 left-0 h-0.5 w-full bg-current transition-transform duration-500 ease-[var(--ease-out-expo)] ${
                menuOpen ? '-translate-y-[5px] -rotate-45' : ''
              }`}
            />
          </span>
        </button>
      </div>
      <div
        aria-hidden="true"
        className="shell pointer-events-none absolute inset-x-0 bottom-0 transition-opacity duration-500 group-data-[scrolled=true]/header:opacity-0"
      >
        <div className={`h-px w-full ${light ? 'bg-line-ink' : 'bg-line'}`} />
      </div>
    </header>
  );
}
