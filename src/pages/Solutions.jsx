import { useState } from 'react';
import { useLocation } from 'react-router';
import Page from '../components/layout/Page.jsx';
import PageHero from '../components/ui/PageHero.jsx';
import Section from '../components/ui/Section.jsx';
import Heading from '../components/ui/Heading.jsx';
import Photo from '../components/ui/Photo.jsx';
import ContactCTA from '../components/ui/ContactCTA.jsx';
import { sentenceCase } from '../components/ui/sentenceCase.js';
import Reveal from '../components/motion/Reveal.jsx';
import { solutionsPage } from '../content/pages.js';
import { solutions } from '../content/solutions.js';
import { lifecycle, services } from '../content/services.js';
import { featurePhotos, solutionPhotos } from '../content/photography.js';

const labels = solutionsPage.labels;
// Phones: photographs span the shell, 100vw less two gutters of 0.8rem + 2.2vw.
const PHONE_WIDTH = 'calc(95.6vw - 1.6rem)';

function SolutionRow({ item, open, onToggle }) {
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
          <span className="type-heading text-heading-md transition-transform duration-700 ease-[var(--ease-out-expo)] pointer-fine:group-hover:translate-x-1.5">
            {sentenceCase(item.title)}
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
        className={`grid transition-[grid-template-rows] duration-700 ease-[var(--ease-out-expo)] ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}
      >
        <div className="overflow-hidden">
          <div
            className={`grid gap-8 pb-10 transition-opacity duration-500 lg:grid-cols-12 lg:gap-x-6 lg:pb-14 ${open ? 'opacity-100' : 'opacity-0'}`}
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

function SolutionIndex() {
  const { hash } = useLocation();
  const fromHash = hash.slice(1);
  const [open, setOpen] = useState(() => (solutions.some((s) => s.id === fromHash) ? fromHash : solutions[0].id));
  const [lastHash, setLastHash] = useState(fromHash);
  // Follow deep links such as /solutions#iot while the page is mounted.
  if (fromHash !== lastHash) {
    setLastHash(fromHash);
    if (solutions.some((s) => s.id === fromHash)) setOpen(fromHash);
  }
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
          {solutions.map((item) => (
            <SolutionRow key={item.id} item={item} open={open === item.id} onToggle={() => setOpen(open === item.id ? null : item.id)} />
          ))}
        </ol>
      </div>
    </Section>
  );
}

/** Services grouped by project phase, in order. */
function Services() {
  return (
    <Section theme="dark" orbs="split" className="py-section" aria-labelledby="solutions-services">
      <div className="shell">
        <Heading id="solutions-services" text={solutionsPage.services.title} className="md:max-w-[24ch]" />
        <div className="mt-14 md:mt-20">
          {lifecycle.map((phase) => (
            <div key={phase.id} className="grid gap-y-7 border-t border-line py-10 md:py-12 lg:grid-cols-12 lg:gap-x-6">
              <div className="lg:col-span-4">
                <h3 className="type-heading text-heading-md">{phase.title}</h3>
                <p className="mt-3 max-w-xs text-small text-slate-300">{phase.description}</p>
              </div>
              <ul className="grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:col-span-7 lg:col-start-6">
                {services
                  .filter((x) => x.phase === phase.id)
                  .map((x, i) => (
                    <Reveal as="li" key={x.id} delay={0.05 * i} className="border-l border-line-strong pl-5">
                      <h4 className="text-base font-semibold leading-snug text-paper">{x.title}</h4>
                      <p className="mt-2 text-small text-slate-300">{x.description}</p>
                    </Reveal>
                  ))}
              </ul>
            </div>
          ))}
        </div>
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
            sizes={`(min-width: 1680px) 32rem, (min-width: 1024px) 30vw, (min-width: 768px) 28rem, ${PHONE_WIDTH}`}
          />
        }
      />
      <SolutionIndex />
      <Services />
      <ContactCTA />
    </Page>
  );
}
