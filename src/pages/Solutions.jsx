import { useState } from 'react';
import { useLocation } from 'react-router';
import Page from '../components/layout/Page.jsx';
import PageHero from '../components/ui/PageHero.jsx';
import Section from '../components/ui/Section.jsx';
import Label from '../components/ui/Label.jsx';
import Schematic from '../components/ui/Schematic.jsx';
import ContactCTA from '../components/ui/ContactCTA.jsx';
import { TransitionLink } from '../components/motion/PageTransition.jsx';
import BinaryReveal from '../components/motion/BinaryReveal.jsx';
import Reveal from '../components/motion/Reveal.jsx';
import { solutionsPage } from '../content/pages.js';
import { solutions } from '../content/solutions.js';
import { lifecycle, services } from '../content/services.js';

function SolutionRow({ item, open, onToggle }) {
  const panelId = `solution-panel-${item.id}`;
  const buttonId = `solution-button-${item.id}`;
  return (
    <li id={item.id} className="border-b border-line-ink-strong">
      <h3>
        <button
          id={buttonId}
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={onToggle}
          className="group grid w-full grid-cols-[2rem_minmax(0,1fr)_auto] items-center gap-x-3 py-6 text-left sm:grid-cols-[2.75rem_minmax(0,1fr)_auto] sm:gap-x-4 md:grid-cols-[5rem_minmax(0,1fr)_14rem_auto] md:py-8"
        >
          <span className={`type-label tabular-nums transition-colors ${open ? 'text-signal' : 'text-steel'}`}>{item.index}</span>
          <span className="type-display text-[clamp(1.3rem,0.6rem+3.6vw,4rem)] leading-[0.96] transition-transform duration-700 ease-[var(--ease-out-expo)] pointer-fine:group-hover:translate-x-2">
            {item.title}
          </span>
          <span className="type-label hidden text-steel md:block">{item.offerings.length} offerings</span>
          <span aria-hidden="true" className="relative block size-5">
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
            className={`grid gap-8 pb-10 transition-opacity duration-500 md:grid-cols-[5rem_minmax(0,1fr)] md:gap-x-4 lg:grid-cols-12 lg:gap-x-6 lg:pb-14 ${
              open ? 'opacity-100' : 'opacity-0'
            }`}
          >
            <div className="hidden md:block lg:col-span-1" />
            <div className="lg:col-span-5">
              <p className="text-lede text-ink-950 text-pretty">{item.summary}</p>
              <div className="mt-8 grid gap-8 sm:grid-cols-2">
                <div>
                  <p className="type-label text-steel">Offerings</p>
                  <ul className="mt-4 space-y-2">
                    {item.offerings.map((o) => (
                      <li key={o} className="flex gap-3 text-small text-ink-950/80">
                        <span aria-hidden="true" className="mt-[0.6em] size-1 shrink-0 bg-signal" />
                        {o}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="type-label text-steel">Typical applications</p>
                  <ul className="mt-4 space-y-2">
                    {item.applications.map((a) => (
                      <li key={a} className="text-small text-ink-950/80">
                        {a}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
            <div className="lg:col-span-4 lg:col-start-9">
              <div className="relative aspect-[4/3] border border-line-ink-strong bg-paper/50 lg:aspect-square">
                <Schematic id={item.schematic} className="absolute inset-0 h-full w-full p-6 text-ink-950" />
                <span className="type-label absolute left-4 top-4 text-steel">Fig. {item.index}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </li>
  );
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
  const s = solutionsPage.index;
  return (
    <Section theme="light" orbs="light" className="py-section" aria-labelledby="solutions-index">
      <div className="shell">
        <div className="grid gap-y-8 lg:grid-cols-12 lg:gap-x-6">
          <div className="lg:col-span-6">
            <Label index="01">{s.label}</Label>
            <h2 id="solutions-index" className="mt-8">
              <BinaryReveal lines={s.lines} className="type-display text-display-lg" accentClassName="text-signal" />
            </h2>
          </div>
          <Reveal className="lg:col-span-4 lg:col-start-9 lg:self-end">
            <p className="type-label text-steel">{solutionsPage.note}</p>
          </Reveal>
        </div>
        <ol className="mt-16 border-t border-line-ink-strong md:mt-24">
          {solutions.map((item) => (
            <SolutionRow key={item.id} item={item} open={open === item.id} onToggle={() => setOpen(open === item.id ? null : item.id)} />
          ))}
        </ol>
      </div>
    </Section>
  );
}

/** Services grouped by lifecycle phase. */
function Services() {
  const s = solutionsPage.services;
  return (
    <Section theme="dark" orbs="split" className="py-section" aria-labelledby="solutions-services">
      <div className="shell">
        <Label index="02">{s.label}</Label>
        <h2 id="solutions-services" className="mt-8">
          <BinaryReveal lines={s.lines} className="type-display text-display-lg" accentClassName="text-signal" />
        </h2>
        <div className="mt-16 md:mt-24">
          {lifecycle.map((phase) => (
            <div key={phase.id} className="grid gap-y-6 border-t border-line py-10 md:py-14 lg:grid-cols-12 lg:gap-x-6">
              <div className="lg:col-span-4">
                <p className="type-label text-signal">Phase {phase.index}</p>
                <h3 className="type-display mt-4 text-display-md">{phase.title}</h3>
                <p className="mt-4 max-w-xs text-small text-paper/60">{phase.description}</p>
              </div>
              <ul className="grid border-l border-t border-line sm:grid-cols-2 lg:col-span-8">
                {services
                  .filter((x) => x.phase === phase.id)
                  .map((x, i) => (
                    <Reveal as="li" key={x.id} delay={0.05 * i} className="border-b border-r border-line bg-charcoal/55 p-6 md:p-8">
                      <span className="type-label tabular-nums text-steel">{x.index}</span>
                      <h4 className="type-display mt-6 text-[clamp(1.1rem,0.95rem+0.6vw,1.45rem)] leading-tight">{x.title}</h4>
                      <p className="mt-3 text-small text-paper/65">{x.description}</p>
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
        index="00"
        label={h.label}
        lines={h.lines}
        intro={h.intro}
        meta="10 solutions · 10 services"
        aside={
          // Four of the ten line drawings as a technical plate; each opens its row below.
          <ul className="grid grid-cols-2 border-l border-t border-line" aria-label="Featured solutions">
            {h.figures.map((id) => {
              const item = solutions.find((s) => s.id === id);
              return (
                <li key={id} className="border-b border-r border-line">
                  <TransitionLink to={`/solutions#${id}`} className="group relative block aspect-square text-paper">
                    <Schematic id={item.schematic} grid={false} className="absolute inset-0 h-full w-full p-[18%] opacity-80 transition-opacity group-hover:opacity-100" />
                    <span className="type-label absolute left-3 top-3 tabular-nums text-steel">{item.index}</span>
                    <span className="type-label absolute bottom-3 left-3 right-3 text-paper/85 group-hover:text-signal-ui">{item.title}</span>
                  </TransitionLink>
                </li>
              );
            })}
          </ul>
        }
      />
      <SolutionIndex />
      <Services />
      <ContactCTA index="03" />
    </Page>
  );
}
