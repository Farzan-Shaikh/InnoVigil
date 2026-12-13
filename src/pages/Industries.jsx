import Page from '../components/layout/Page.jsx';
import PageHero from '../components/ui/PageHero.jsx';
import Section from '../components/ui/Section.jsx';
import Heading from '../components/ui/Heading.jsx';
import Photo from '../components/ui/Photo.jsx';
import ContactCTA from '../components/ui/ContactCTA.jsx';
import { Arrow } from '../components/ui/ArrowLink.jsx';
import { sentenceCase } from '../components/ui/sentenceCase.js';
import Reveal from '../components/motion/Reveal.jsx';
import MaskLines from '../components/motion/MaskLines.jsx';
import { TransitionLink } from '../components/motion/PageTransition.jsx';
import { industriesPage } from '../content/pages.js';
import { industries } from '../content/industries.js';
import { solutions } from '../content/solutions.js';
import { featurePhotos, industryPhotos } from '../content/photography.js';

const solutionTitle = Object.fromEntries(solutions.map((s) => [s.id, sentenceCase(s.title)]));
const SPLIT = Math.ceil(industries.length / 2);

/** Name, what security there is mostly about, why, and the solutions that apply. */
function SectorText({ item }) {
  return (
    <>
      <h3 id={`${item.id}-title`} className="type-heading text-heading-md text-ink">
        {sentenceCase(item.title)}
      </h3>
      <p className="mt-3 text-[1.0625rem] font-medium leading-snug text-ink">{item.applications}</p>
      {/* clear: on phones the description starts below the small photograph of a SectorCard. */}
      <p className="clear-both mt-3 max-w-[34rem] text-muted text-pretty">{item.description}</p>
      <p className="type-kicker mt-6 text-ink">{industriesPage.labels.solutions}</p>
      <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-0.5">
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
    </>
  );
}

/**
 * First group: photograph and text side by side, alternating sides from row to row.
 * Phones: the photograph spans the shell, 100vw less two gutters of 0.8rem + 2.2vw.
 */
function SectorRow({ item, flip }) {
  return (
    <article id={item.id} aria-labelledby={`${item.id}-title`} className="grid gap-y-6 md:grid-cols-12 md:gap-x-6">
      <div className={flip ? 'md:col-span-6 md:col-start-7' : 'md:col-span-6'}>
        <Photo id={industryPhotos[item.id]} aspect="3/2" sizes="(min-width: 1680px) 48rem, (min-width: 768px) 46vw, calc(95.6vw - 1.6rem)" />
      </div>
      <Reveal
        className={`border-t border-line-ink-strong pt-6 md:col-span-6 md:row-start-1 md:self-center lg:col-span-5 ${
          flip ? 'md:col-start-1' : 'md:col-start-7 lg:col-start-8'
        }`}
      >
        <SectorText item={item} />
      </Reveal>
    </article>
  );
}

/**
 * Second group: a tighter grid with the photograph above the text. On phones
 * the photograph becomes a small 4:3 picture beside the name, so this half of
 * the list reads differently from the large rows above it.
 */
function SectorCard({ item, index }) {
  return (
    <article id={item.id} aria-labelledby={`${item.id}-title`} className="flow-root border-t border-line-ink-strong pt-6 sm:border-t-0 sm:pt-0">
      <Photo
        id={industryPhotos[item.id]}
        aspect="4/3"
        className="float-right mb-3 ml-4 w-24 xs:w-28 sm:float-none sm:mb-0 sm:ml-0 sm:aspect-[3/2] sm:w-auto"
        sizes="(min-width: 1680px) 32rem, (min-width: 1024px) 30vw, (min-width: 640px) 45vw, (min-width: 360px) 7rem, 6rem"
      />
      <Reveal delay={0.05 * (index % 3)} className="sm:pt-6">
        <SectorText item={item} />
      </Reveal>
    </article>
  );
}

export default function Industries() {
  const h = industriesPage.hero;
  const s = industriesPage.list;
  return (
    <Page route="/industries">
      <PageHero
        lines={h.lines}
        intro={h.intro}
        orbs="statement"
        aside={
          <nav aria-label="Sectors" className="hidden lg:block">
            <ul className="border-t border-line">
              {industries.map((item) => (
                <li key={item.id} className="border-b border-line">
                  <TransitionLink
                    to={`/industries#${item.id}`}
                    className="group flex min-h-10 items-center justify-between gap-4 py-1 text-small font-medium transition-colors hover:text-link"
                  >
                    {sentenceCase(item.title)}
                    <Arrow className="h-2.5 rotate-90 opacity-40 transition-opacity group-hover:opacity-100" />
                  </TransitionLink>
                </li>
              ))}
            </ul>
          </nav>
        }
      />

      {/* Full-bleed band below the hero; on phones it is part of the first screen, hence priority. */}
      <Photo id={featurePhotos.industriesHero} aspect="16/9" priority sizes="100vw" />

      <Section theme="light" orbs="light" className="pb-[clamp(4rem,2.5rem+5vw,8rem)] pt-section" aria-labelledby="industries-list">
        <div className="shell">
          <div className="grid gap-y-6 lg:grid-cols-12 lg:gap-x-6">
            <Heading id="industries-list" text={s.title} className="md:max-w-[22ch] lg:col-span-7" />
            <Reveal className="lg:col-span-4 lg:col-start-9 lg:self-end">
              <p className="max-w-[30rem] text-muted text-pretty">{s.intro}</p>
            </Reveal>
          </div>
          <div className="mt-14 space-y-16 md:mt-20 md:space-y-24">
            {industries.slice(0, SPLIT).map((item, i) => (
              <SectorRow key={item.id} item={item} flip={i % 2 === 1} />
            ))}
          </div>
        </div>
      </Section>

      {/* A dark interlude halves the long list and restates how each design starts. */}
      <Section as="div" theme="ink" className="py-[clamp(4rem,2.5rem+5vw,8rem)]">
        <div className="shell">
          <MaskLines
            as="p"
            lines={[industriesPage.interlude.title]}
            className="type-heading text-heading-lg text-paper md:max-w-[26ch]"
          />
        </div>
      </Section>

      <Section theme="light" orbs="light" className="pb-section pt-[clamp(4rem,2.5rem+5vw,8rem)]" aria-label="More sectors">
        <div className="shell grid gap-x-6 gap-y-14 sm:grid-cols-2 lg:grid-cols-3 lg:gap-y-20">
          {industries.slice(SPLIT).map((item, i) => (
            <SectorCard key={item.id} item={item} index={i} />
          ))}
        </div>
      </Section>

      <ContactCTA />
    </Page>
  );
}
