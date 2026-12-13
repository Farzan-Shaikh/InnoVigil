import Page from '../components/layout/Page.jsx';
import PageHero from '../components/ui/PageHero.jsx';
import Section from '../components/ui/Section.jsx';
import Heading from '../components/ui/Heading.jsx';
import Portrait from '../components/ui/Portrait.jsx';
import ContactCTA from '../components/ui/ContactCTA.jsx';
import Reveal from '../components/motion/Reveal.jsx';
import { TransitionLink } from '../components/motion/PageTransition.jsx';
import { Arrow } from '../components/ui/ArrowLink.jsx';
import { leadershipPage } from '../content/pages.js';
import { leaders } from '../content/leadership.js';

const L = leadershipPage.labels;

/**
 * One founder as an editorial split: portrait (sticky on desktop) and the
 * name, designation, responsibilities and biography. Both founders share the
 * same surface, portrait size and crop treatment. Phones stack portrait,
 * name, designation and biography in that order.
 */
function Founder({ leader }) {
  return (
    <article id={leader.id} aria-labelledby={`${leader.id}-name`} className="grid gap-y-8 lg:grid-cols-12 lg:gap-x-6">
      <div className="lg:col-span-5">
        <div className="lg:sticky lg:top-[calc(var(--header-safe)+2rem)]">
          <Portrait
            portrait={leader.portrait}
            sizes="(min-width: 1024px) 36vw, (min-width: 640px) 30rem, 100vw"
            className="w-full max-w-[30rem] lg:max-w-none"
          />
        </div>
      </div>

      <div className="lg:col-span-6 lg:col-start-7 lg:pt-1">
        <Heading id={`${leader.id}-name`} text={leader.name} size="xl" className="text-ink" />
        <dl className="mt-5">
          <dt className="sr-only">{L.designation}</dt>
          <dd className="m-0 text-lede font-semibold text-ink">{leader.role}</dd>
          <dt className="sr-only">{L.responsibilities}</dt>
          <dd className="m-0 mt-1 text-muted">{leader.department}</dd>
        </dl>

        <div className="mt-10 border-t border-line-ink-strong pt-8">
          <Reveal>
            <p className="max-w-[40rem] text-lede text-ink text-pretty">{leader.bio[0]}</p>
          </Reveal>
          <div className="mt-6 space-y-5">
            {leader.bio.slice(1).map((p, i) => (
              <Reveal key={i} delay={0.05 * i}>
                <p className="max-w-[40rem] text-muted text-pretty">{p}</p>
              </Reveal>
            ))}
          </div>
        </div>

        <Reveal className="mt-10">
          <p className="type-kicker text-ink">{L.focus}</p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {leader.focus.map((f) => (
              <li key={f} className="border border-line-ink-strong px-3 py-1.5 text-small text-ink">
                {f}
              </li>
            ))}
          </ul>
          <p className="mt-5 text-small text-muted">{leader.experienceNote}</p>
        </Reveal>
      </div>
    </article>
  );
}

export default function Leadership() {
  const h = leadershipPage.hero;
  return (
    <Page route="/leadership">
      <PageHero
        lines={h.lines}
        intro={h.intro}
        orbs="statement"
        aside={
          <ul className="border-t border-line" aria-label="Founders">
            {leaders.map((l) => (
              <li key={l.id} className="border-b border-line">
                <TransitionLink to={`/leadership#${l.id}`} className="group flex items-center gap-6 py-4">
                  <span className="flex-1">
                    <span className="block text-[1.0625rem] font-semibold leading-snug transition-colors group-hover:text-link">{l.name}</span>
                    <span className="mt-0.5 block text-small text-slate-300">{l.department}</span>
                  </span>
                  <Arrow className="h-3 rotate-90 opacity-50 transition-transform duration-500 group-hover:translate-y-0.5" />
                </TransitionLink>
              </li>
            ))}
          </ul>
        }
      />
      <Section theme="light" orbs="light" className="py-section" aria-label="Founders and directors">
        <div className="shell">
          {leaders.map((leader, i) => (
            <div key={leader.id} className={i > 0 ? 'mt-section border-t border-line-ink-strong pt-section' : ''}>
              <Founder leader={leader} />
            </div>
          ))}
        </div>
      </Section>
      <ContactCTA />
    </Page>
  );
}
