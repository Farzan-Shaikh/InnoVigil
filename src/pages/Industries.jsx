import { useState } from 'react';
import { useLocation } from 'react-router';
import Page from '../components/layout/Page.jsx';
import PageHero from '../components/ui/PageHero.jsx';
import Section from '../components/ui/Section.jsx';
import Heading from '../components/ui/Heading.jsx';
import Photo from '../components/ui/Photo.jsx';
import Disclosure from '../components/ui/Disclosure.jsx';
import ContactCTA from '../components/ui/ContactCTA.jsx';
import { sentenceCase } from '../components/ui/sentenceCase.js';
import Reveal from '../components/motion/Reveal.jsx';
import { TransitionLink } from '../components/motion/PageTransition.jsx';
import { industriesPage } from '../content/pages.js';
import { industries } from '../content/industries.js';
import { solutions } from '../content/solutions.js';
import { featurePhotos, industryPhotos } from '../content/photography.js';

const solutionTitle = Object.fromEntries(solutions.map((s) => [s.id, sentenceCase(s.title)]));
const byId = Object.fromEntries(industries.map((i) => [i.id, i]));
const L = industriesPage.labels;

/*
 * The twelve sectors in three groups of four. Each sector is a compact card:
 * photograph, name and its focus in one line; what shapes its security and the
 * relevant solutions open on demand. Desktop: four cards per row. Tablets: two.
 * Phones: a list with a small photograph beside the name.
 * A link to /industries#<sector> opens that sector's card.
 */
function SectorCard({ item, open, onToggle }) {
  return (
    <article id={item.id} aria-labelledby={`${item.id}-title`} className="grid grid-cols-[6rem_minmax(0,1fr)] gap-x-4 sm:flex sm:flex-col">
      <Photo
        id={industryPhotos[item.id]}
        aspect="4/3"
        className="self-start"
        sizes="(min-width: 1680px) 23rem, (min-width: 1024px) 21vw, (min-width: 640px) 44vw, 6rem"
      />
      {/* Grows on tablets and desktop, so every card's details row lines up along the grid row. */}
      <div className="sm:mt-4 sm:flex-1">
        <h4 id={`${item.id}-title`} className="type-heading text-heading-sm text-ink">
          {sentenceCase(item.title)}
        </h4>
        <p className="mt-1 text-small text-muted">{item.applications}</p>
      </div>
      <Disclosure
        id={`${item.id}-details`}
        open={open}
        onToggle={onToggle}
        summary={
          <>
            {L.details}
            <span className="sr-only">: {sentenceCase(item.title)}</span>
          </>
        }
        summaryClassName="text-small font-semibold text-ink transition-colors duration-300 group-hover:text-link"
        buttonClassName="mt-2 min-h-11 border-b border-line-ink py-2"
        markClassName="size-3"
        className="col-span-2 mt-1 sm:mt-2"
      >
        <p className="pt-3 text-small text-ink text-pretty">{item.description}</p>
        <p className="type-kicker mt-4 text-ink">{L.solutions}</p>
        <ul className="mt-1 flex flex-wrap gap-x-4 pb-2">
          {item.relevantSolutions.map((id) => (
            <li key={id}>
              <TransitionLink
                to={`/solutions#${id}`}
                className="inline-flex min-h-10 items-center text-small text-ink underline decoration-ink/30 underline-offset-4 transition-colors hover:text-link hover:decoration-current"
              >
                {solutionTitle[id]}
              </TransitionLink>
            </li>
          ))}
        </ul>
      </Disclosure>
    </article>
  );
}

export default function Industries() {
  const h = industriesPage.hero;
  const { hash } = useLocation();
  const fromHash = hash.slice(1);
  // The sector a fragment points to starts open (and follows later fragments, e.g. links from Home).
  const [open, setOpen] = useState(() => new Set(byId[fromHash] ? [fromHash] : []));
  const [lastHash, setLastHash] = useState(fromHash);
  if (fromHash !== lastHash) {
    setLastHash(fromHash);
    if (byId[fromHash] && !open.has(fromHash)) setOpen(new Set(open).add(fromHash));
  }
  const toggle = (id) => (next) =>
    setOpen((prev) => {
      const s = new Set(prev);
      if (next) s.add(id);
      else s.delete(id);
      return s;
    });

  return (
    <Page route="/industries">
      <PageHero lines={h.lines} intro={h.intro} orbs="statement" />

      {/* Full-bleed band below the hero; on phones it is part of the first screen, hence priority.
          A wider 21:9 crop on desktop keeps the band from taking a whole screen. */}
      <Photo id={featurePhotos.industriesHero} aspect="16/9" priority sizes="100vw" className="lg:aspect-[21/9]" />

      <Section theme="light" orbs="light" className="py-section" aria-labelledby="industries-list">
        <div className="shell">
          <Heading id="industries-list" text={industriesPage.list.title} className="md:max-w-[22ch]" />
          <div className="mt-12 space-y-14 md:mt-16 md:space-y-20">
            {industriesPage.groups.map((group) => (
              <section key={group.id} aria-labelledby={`group-${group.id}`} data-industry-group={group.id}>
                <h3 id={`group-${group.id}`} className="type-kicker border-t border-line-ink-strong pt-4 text-ink">
                  {group.title}
                </h3>
                <Reveal as="div" className="mt-6 grid gap-y-8 sm:grid-cols-2 sm:gap-x-6 sm:gap-y-12 lg:grid-cols-4">
                  {group.industries.map((id) => (
                    <SectorCard key={id} item={byId[id]} open={open.has(id)} onToggle={toggle(id)} />
                  ))}
                </Reveal>
              </section>
            ))}
          </div>
        </div>
      </Section>

      <ContactCTA />
    </Page>
  );
}
