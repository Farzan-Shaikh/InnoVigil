import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLocation, useNavigationType } from 'react-router';
import Page from '../components/layout/Page.jsx';
import PageHero from '../components/ui/PageHero.jsx';
import Section from '../components/ui/Section.jsx';
import Heading from '../components/ui/Heading.jsx';
import Photo from '../components/ui/Photo.jsx';
import ContactCTA from '../components/ui/ContactCTA.jsx';
import Disclosure from '../components/ui/Disclosure.jsx';
import Icon from '../components/ui/Icon.jsx';
import { sentenceCase } from '../components/ui/sentenceCase.js';
import Reveal from '../components/motion/Reveal.jsx';
import { isSmoothScrolling, scrollByImmediate, useLenis } from '../components/motion/SmoothScroll.jsx';
import { solutionsPage } from '../content/pages.js';
import { solutions } from '../content/solutions.js';
import { lifecycle, services } from '../content/services.js';
import { featurePhotos, solutionPhotos } from '../content/photography.js';

const labels = solutionsPage.labels;
// Phones: photographs span the shell, 100vw less two gutters of 0.8rem + 2.2vw.
const PHONE_WIDTH = 'calc(95.6vw - 1.6rem)';

/*
 * Desktop clicks (≥ 1024 px) keep the clicked header where the visitor clicked it.
 *
 * The bug: the open panel above collapsed with its own 700 ms transition while the
 * clicked one opened, so the clicked header slid up by the whole height of the
 * panel above (~400 px, out of view under the fixed header). Scroll anchoring did
 * not help: its anchor is the collapsing panel itself, which straddles the top of
 * the viewport and keeps its top edge while it shrinks.
 *
 * Now every panel above the clicked header closes without a transition, and the
 * height it gave up is scrolled back before the frame is painted. Whatever native
 * scroll anchoring corrected is already in the measurement, so only the residual
 * is applied. The incoming panel animates beneath a header that stays put. The
 * header moves only as far as needed to clear the fixed site header (its space is
 * kept while it is hidden: any scroll up brings it back) and, when opening, to show
 * the first lines of the summary. Phones and tablets keep both transitions and
 * never scroll on a click. Deep links and Back/Forward are scrolled by Page.jsx and
 * PageTransition.jsx and never take this path.
 */
const DESKTOP = '(min-width: 64rem)';
const HEADER_GAP = 16; // px between the fixed site header and a clicked accordion header
const BOTTOM_GAP = 16; // px left under the opening lines of the summary
const OPENING_LINES = 2;
// Input, a resize or navigation while a clicked header is held: the page is the visitor's again.
const HAND_BACK = ['wheel', 'touchstart', 'keydown', 'pointerdown', 'resize', 'popstate', 'hashchange'];

/** Viewport top for a clicked accordion header: where it was clicked, nudged off the edges. */
function anchorTop(button, panel, clickedTop, opening) {
  const header = document.querySelector('header');
  const minTop = (header ? header.getBoundingClientRect().height : 0) + HEADER_GAP;
  const box = button.getBoundingClientRect();
  let needed = box.height;
  const summary = opening ? panel.querySelector('p') : null;
  if (summary) {
    const line = Number.parseFloat(getComputedStyle(summary).lineHeight);
    if (Number.isFinite(line)) needed = summary.getBoundingClientRect().top - box.top + OPENING_LINES * line;
  }
  const maxTop = document.documentElement.clientHeight - BOTTOM_GAP - needed;
  return Math.max(minTop, Math.min(clickedTop, maxTop));
}

/**
 * Holds a clicked header at `top` while its panel's height transition runs:
 * checks once on the next frame and once when the transition has finished (no
 * timers) and corrects drift from a late layout change. Any input, a resize,
 * navigation, a smooth scroll in progress or a scroll that came from elsewhere
 * releases it at once, so it never fights the visitor. Returns the release.
 */
function holdHeader(button, panel, top) {
  let held = true;
  let frame = 0;
  let scrollY = window.scrollY;
  const release = () => {
    if (!held) return;
    held = false;
    cancelAnimationFrame(frame);
    for (const type of HAND_BACK) window.removeEventListener(type, release, true);
  };
  const check = () => {
    if (!held) return;
    if (!button.isConnected || isSmoothScrolling() || Math.abs(window.scrollY - scrollY) > 1) {
      release();
      return;
    }
    // Whole pixels only: the scroll position is rounded, so sub-pixel drift cannot be corrected.
    const drift = button.getBoundingClientRect().top - top;
    if (Math.abs(drift) >= 1) scrollByImmediate(drift);
    scrollY = window.scrollY;
  };
  for (const type of HAND_BACK) window.addEventListener(type, release, { capture: true, passive: true });
  // Reduced motion runs the transition in ~0 ms; with no transition at all only the frame check runs.
  const heights = (panel.getAnimations?.() ?? []).filter((a) => a.transitionProperty === 'grid-template-rows');
  frame = requestAnimationFrame(() => {
    check();
    if (heights.length === 0) release();
  });
  if (heights.length > 0) {
    Promise.all(heights.map((a) => a.finished)).then(() => {
      check();
      release();
    }, release);
  }
  return release;
}

/** One row. `settle`: the panel closes without a transition (desktop: a row above the clicked one). */
function SolutionRow({ item, open, settle, onToggle }) {
  const panelId = `solution-panel-${item.id}`;
  const buttonId = `solution-button-${item.id}`;
  // The photograph mounts the first time the row opens: a collapsed panel still
  // sits in the layout, so a lazy image in it would download unseen.
  const [opened, setOpened] = useState(open);
  if (open && !opened) setOpened(true);
  return (
    <li id={item.id} className="border-b border-line-ink-strong">
      <h3>
        <button
          id={buttonId}
          type="button"
          data-accordion-button=""
          aria-expanded={open}
          aria-controls={panelId}
          onClick={onToggle}
          className="group grid min-h-16 w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 py-5 text-left md:grid-cols-[minmax(0,1fr)_minmax(0,19rem)_auto] md:py-7"
        >
          <span className="flex items-center gap-4 transition-transform duration-500 ease-[var(--ease-out-expo)] pointer-fine:group-hover:translate-x-1 md:gap-5">
            <Icon name={item.icon} className="size-5 text-[var(--theme-graphic)] md:size-6" />
            <span className="type-heading text-heading-md">{sentenceCase(item.title)}</span>
          </span>
          <span className={`hidden text-small text-muted transition-opacity duration-500 md:block ${open ? 'opacity-0' : ''}`}>
            {item.offerings.slice(0, 3).join(', ')}
          </span>
          <span aria-hidden="true" className="relative block size-4">
            <span className="absolute left-0 top-1/2 h-px w-full bg-current" />
            <span
              className={`absolute left-1/2 top-0 h-full w-px bg-current transition-transform duration-500 ease-[var(--ease-out-expo)] ${
                open ? 'scale-y-0' : 'scale-y-100'
              }`}
            />
          </span>
        </button>
      </h3>
      <div
        id={panelId}
        role="region"
        aria-labelledby={buttonId}
        inert={!open}
        className={`grid ${settle ? '' : 'transition-[grid-template-rows] duration-700 ease-[var(--ease-out-expo)]'} ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}
      >
        <div className="overflow-hidden">
          <div
            className={`grid gap-8 pb-10 lg:grid-cols-12 lg:gap-x-6 lg:pb-14 ${settle ? '' : 'transition-opacity duration-500'} ${open ? 'opacity-100' : 'opacity-0'}`}
          >
            <div className="lg:col-span-7">
              <p className="max-w-[38rem] text-lede text-ink text-pretty">{item.summary}</p>
              <div className="mt-8 grid gap-8 sm:grid-cols-2">
                <div>
                  <p className="type-kicker text-ink">{labels.offerings}</p>
                  <ul className="mt-3 space-y-2">
                    {item.offerings.map((o) => (
                      <li key={o} className="flex gap-3 text-small text-ink">
                        <span aria-hidden="true" className="mt-[0.6em] size-1 shrink-0 bg-[var(--theme-graphic)]" />
                        {o}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="type-kicker text-ink">{labels.applications}</p>
                  <ul className="mt-3 space-y-2">
                    {item.applications.map((a) => (
                      <li key={a} className="text-small text-muted">
                        {a}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
            {/* 3:2 for every row: the AI video analytics photograph must not be cropped to portrait. */}
            <div className="lg:col-span-4 lg:col-start-9">
              {opened && (
                <Photo
                  id={solutionPhotos[item.id]}
                  aspect="3/2"
                  className="md:max-w-[36rem]"
                  sizes={`(min-width: 1680px) 32rem, (min-width: 1024px) 30vw, (min-width: 768px) 36rem, ${PHONE_WIDTH}`}
                />
              )}
            </div>
          </div>
        </div>
      </div>
    </li>
  );
}

/** Up/Down/Home/End move between accordion headers (WAI-ARIA accordion pattern). */
function onAccordionKey(e) {
  if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return;
  const target = e.target.closest?.('[data-accordion-button]');
  if (!target) return;
  const buttons = Array.from(e.currentTarget.querySelectorAll('[data-accordion-button]'));
  const i = buttons.indexOf(target);
  const next =
    e.key === 'Home' ? 0 : e.key === 'End' ? buttons.length - 1 : (i + (e.key === 'ArrowDown' ? 1 : -1) + buttons.length) % buttons.length;
  e.preventDefault();
  buttons[next]?.focus();
}

// The open row per history entry. Back/Forward to a /solutions entry without a
// #solution fragment brings back the row that was open, so the scroll position
// PageTransition restores shows what the visitor left (it was saved with that
// row open). Fragments keep deciding the open row, as before.
const openRows = new Map();

function SolutionIndex() {
  const { hash, key } = useLocation();
  const navigationType = useNavigationType();
  const fromHash = hash.slice(1);
  const linked = solutions.some((s) => s.id === fromHash);
  const [state, setState] = useState(() => ({
    open: navigationType === 'POP' && !linked && openRows.has(key) ? openRows.get(key) : linked ? fromHash : solutions[0].id,
    settleAbove: 0, // rows before this index close without a transition (set by desktop clicks)
    clicks: 0,
  }));
  const [lastHash, setLastHash] = useState(fromHash);
  // Follow deep links such as /solutions#iot while the page is mounted.
  if (fromHash !== lastHash) {
    setLastHash(fromHash);
    if (linked) setState((s) => ({ ...s, open: fromHash, settleAbove: 0 }));
  }

  const lenis = useLenis();
  const clicked = useRef(null); // { id, top } measured on click, before the state changes
  const release = useRef(null); // ends the hold on the last clicked header

  const toggle = (id, index, event) => {
    release.current?.();
    release.current = null;
    const desktop = window.matchMedia?.(DESKTOP).matches ?? false;
    clicked.current = null;
    if (desktop) {
      // The click stops a smooth scroll still under way (a wheel scroll's tail lasts
      // ~1.5 s). Lenis would otherwise write its own position back on the next frame,
      // undoing the compensation and the browser's scroll anchoring alike.
      if (isSmoothScrolling()) lenis?.reset();
      clicked.current = { id, top: event.currentTarget.getBoundingClientRect().top };
    }
    setState((s) => ({ open: s.open === id ? null : id, settleAbove: desktop ? index : 0, clicks: s.clicks + 1 }));
  };

  // Desktop click, before paint: the panels above have closed at once; scroll the
  // clicked header back to where it was clicked (or just clear of the edges).
  useLayoutEffect(() => {
    const click = clicked.current;
    clicked.current = null;
    if (!click) return;
    const button = document.getElementById(`solution-button-${click.id}`);
    const panel = document.getElementById(`solution-panel-${click.id}`);
    if (!button || !panel) return;
    const top = anchorTop(button, panel, click.top, state.open === click.id);
    scrollByImmediate(button.getBoundingClientRect().top - top);
    release.current = holdHeader(button, panel, top);
  }, [state.clicks, state.open]);

  useEffect(() => {
    openRows.set(key, state.open);
  }, [key, state.open]);

  // A followed deep link, or leaving the page, releases the clicked header.
  useEffect(() => () => release.current?.(), [fromHash]);

  return (
    <Section theme="light" orbs="light" className="py-section" aria-labelledby="solutions-index">
      <div className="shell">
        <div className="grid gap-y-6 lg:grid-cols-12 lg:gap-x-6">
          <Heading id="solutions-index" text={solutionsPage.index.title} className="md:max-w-[22ch] lg:col-span-7" />
          <Reveal className="lg:col-span-4 lg:col-start-9 lg:self-end">
            <p className="max-w-[30rem] text-small text-muted">{solutionsPage.note}</p>
          </Reveal>
        </div>
        {/* Keyboard handling is delegated from the list to its header buttons. */}
        <ol className="mt-14 border-t border-line-ink-strong md:mt-20" onKeyDown={onAccordionKey}>
          {solutions.map((item, index) => (
            <SolutionRow
              key={item.id}
              item={item}
              open={state.open === item.id}
              settle={index < state.settleAbove}
              onToggle={(event) => toggle(item.id, index, event)}
            />
          ))}
        </ol>
      </div>
    </Section>
  );
}

/**
 * Services by project phase: one column per phase (four on desktop, two on
 * tablets, one on phones), each service a row whose description opens below it.
 */
function Services() {
  return (
    <Section theme="dark" orbs="split" className="py-section" aria-labelledby="solutions-services">
      <div className="shell">
        <Heading id="solutions-services" text={solutionsPage.services.title} className="md:max-w-[24ch]" />
        <Reveal className="mt-12 grid gap-x-6 gap-y-12 sm:grid-cols-2 md:mt-16 lg:grid-cols-4">
          {lifecycle.map((phase) => (
            <div key={phase.id} data-phase={phase.id} className="border-t border-line-strong pt-6">
              <h3 className="type-heading text-heading-md">{phase.title}</h3>
              <p className="mt-2 max-w-[22rem] text-small text-slate-300">{phase.description}</p>
              <ul className="mt-6 border-t border-line">
                {services
                  .filter((x) => x.phase === phase.id)
                  .map((x) => (
                    <li key={x.id} id={`service-${x.id}`} className="border-b border-line">
                      <Disclosure
                        id={`service-${x.id}-details`}
                        heading="h4"
                        summary={x.title}
                        summaryClassName="text-[0.9375rem] font-semibold leading-snug text-paper transition-colors duration-300 group-hover:text-link"
                        buttonClassName="min-h-12 gap-4 py-3"
                        markClassName="size-3"
                      >
                        <p className="pb-4 pr-6 text-small text-slate-300">{x.description}</p>
                      </Disclosure>
                    </li>
                  ))}
              </ul>
            </div>
          ))}
        </Reveal>
      </div>
    </Section>
  );
}

export default function Solutions() {
  const h = solutionsPage.hero;
  return (
    <Page route="/solutions">
      <PageHero
        lines={h.lines}
        intro={h.intro}
        aside={
          // Above the fold on first paint, so it loads eagerly and is not wiped in;
          // kept to the four aside columns so the headline stays the lead.
          <Photo
            id={featurePhotos.solutionsHero}
            aspect="3/2"
            priority
            className="md:ml-auto md:max-w-[28rem] lg:aspect-[4/5] lg:max-w-none"
            // Desktop: a 4:5 frame (32rem / 30vw) shows the 3:2 photograph covered, 1.875 times the frame width.
            sizes={`(min-width: 1680px) 60rem, (min-width: 1024px) 56.25vw, (min-width: 768px) 28rem, ${PHONE_WIDTH}`}
          />
        }
      />
      <SolutionIndex />
      <Services />
      <ContactCTA />
    </Page>
  );
}
