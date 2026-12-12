import { useEffect, useRef, useState } from 'react';
import Page from '../components/layout/Page.jsx';
import PageHero from '../components/ui/PageHero.jsx';
import Section from '../components/ui/Section.jsx';
import Label from '../components/ui/Label.jsx';
import ContactCTA from '../components/ui/ContactCTA.jsx';
import Reveal from '../components/motion/Reveal.jsx';
import BinaryReveal from '../components/motion/BinaryReveal.jsx';
import { TransitionLink } from '../components/motion/PageTransition.jsx';
import { industriesPage } from '../content/pages.js';
import { industries } from '../content/industries.js';
import { solutions } from '../content/solutions.js';

const solutionTitle = Object.fromEntries(solutions.map((s) => [s.id, s.title]));

/**
 * Sector list with a sticky counter (desktop) that decodes to the index of the
 * sector nearest the reading line.
 */
function SectorList() {
  const [active, setActive] = useState(0);
  const listRef = useRef(null);

  useEffect(() => {
    const rows = Array.from(listRef.current?.querySelectorAll('[data-sector]') || []);
    if (!rows.length || typeof IntersectionObserver !== 'function') return undefined;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(Number(e.target.dataset.sector));
      },
      { rootMargin: '-45% 0px -50% 0px' },
    );
    rows.forEach((r) => io.observe(r));
    return () => io.disconnect();
  }, []);

  const current = industries[active];
  return (
    <Section theme="light" orbs="light" className="py-section" aria-labelledby="industries-list">
      <div className="shell grid gap-y-12 lg:grid-cols-12 lg:gap-x-6">
        <div className="lg:col-span-4">
          <div className="lg:sticky lg:top-[calc(var(--header-h)+3rem)]">
            <Label index="01">
              <span id="industries-list">{industriesPage.list.label}</span>
            </Label>
            <div aria-hidden="true" className="mt-10 hidden lg:block">
              <BinaryReveal
                key={current.id}
                as="p"
                text={current.index}
                trigger="mount"
                stagger={40}
                scramble={220}
                className="type-display text-[clamp(7rem,13vw,13rem)] leading-[0.8] tabular-nums"
              />
              <p className="type-label mt-6 text-steel">
                {current.index} / {String(industries.length).padStart(2, '0')} · {current.title}
              </p>
            </div>
          </div>
        </div>

        <ol ref={listRef} className="border-t border-line-ink-strong lg:col-span-8">
          {industries.map((item, i) => (
            <li key={item.id} id={item.id} data-sector={i} className="border-b border-line-ink-strong py-10 md:py-14">
              <Reveal className="grid gap-y-6 md:grid-cols-8 md:gap-x-6">
                {/* Title spans the row so long single words never collide with the text column. */}
                <div className="md:col-span-8">
                  <p className={`type-label tabular-nums transition-colors duration-500 ${active === i ? 'text-signal' : 'text-steel'}`}>
                    Sector {item.index}
                  </p>
                  <h2 className="type-display mt-4 text-display-md">{item.title}</h2>
                </div>
                <div className="md:col-span-3">
                  <p className="type-label text-ink-950/75">{item.applications}</p>
                </div>
                <div className="md:col-span-5">
                  <p className="max-w-[34rem] text-small text-ink-950/75 text-pretty">{item.description}</p>
                  <p className="type-label mt-6 text-steel">Relevant solutions</p>
                  <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1">
                    {item.relevantSolutions.map((id) => (
                      <li key={id}>
                        <TransitionLink
                          to={`/solutions#${id}`}
                          className="inline-flex min-h-9 items-center text-small text-ink-950 underline decoration-ink-950/25 underline-offset-4 transition-colors hover:text-signal-ui hover:decoration-signal"
                        >
                          {solutionTitle[id]}
                        </TransitionLink>
                      </li>
                    ))}
                  </ul>
                </div>
              </Reveal>
            </li>
          ))}
        </ol>
      </div>
    </Section>
  );
}

export default function Industries() {
  const h = industriesPage.hero;
  return (
    <Page route="/industries">
      <PageHero
        index="00"
        label={h.label}
        lines={h.lines}
        intro={h.intro}
        orbs="statement"
        aside={
          <ul className="hidden border-t border-line lg:block" aria-label="Sectors">
            {industries.map((item) => (
              <li key={item.id} className="border-b border-line">
                <TransitionLink
                  to={`/industries#${item.id}`}
                  className="group flex min-h-10 items-center justify-between gap-4 py-1.5 transition-colors hover:text-signal-ui"
                >
                  <span className="type-label tabular-nums text-steel group-hover:text-signal-ui">{item.index}</span>
                  <span className="type-nav flex-1">{item.title}</span>
                </TransitionLink>
              </li>
            ))}
          </ul>
        }
      />
      <SectorList />
      <ContactCTA index="02" />
    </Page>
  );
}
