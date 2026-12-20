import Page from '../components/layout/Page.jsx';
import PageHero from '../components/ui/PageHero.jsx';
import Section from '../components/ui/Section.jsx';
import Portrait from '../components/ui/Portrait.jsx';
import Disclosure from '../components/ui/Disclosure.jsx';
import ContactCTA from '../components/ui/ContactCTA.jsx';
import Reveal from '../components/motion/Reveal.jsx';
import { leadershipPage } from '../content/pages.js';
import { leaders } from '../content/leadership.js';

const L = leadershipPage.labels;

/**
 * One founder: the portrait beside the name, designation, responsibilities and
 * experience; below them the focus areas, the opening paragraph of the
 * biography, and the rest of it (verbatim) on demand. Both founders share the
 * same layout, portrait size and crop, side by side from 1024 px and stacked
 * below that.
 */
function Founder({ leader }) {
  const [lede, ...rest] = leader.bio;
  return (
    <article id={leader.id} aria-labelledby={`${leader.id}-name`} className="grid grid-cols-[minmax(0,5fr)_minmax(0,7fr)] content-start gap-x-5 gap-y-8 md:gap-x-8">
      <Portrait
        portrait={leader.portrait}
        sizes="(min-width: 1680px) 18rem, (min-width: 1024px) 17vw, 38vw"
        className="self-start"
      />
      {/* Top-aligned: the department and experience lines wrap differently per founder,
          and bottom alignment then left the two names up to 24 px apart. */}
      <div className="self-start pt-1 md:pt-3 lg:pt-6">
        <h2 id={`${leader.id}-name`} className="type-heading text-heading-md text-ink lg:text-heading-lg">
          {leader.name}
        </h2>
        <dl className="mt-3">
          <dt className="sr-only">{L.designation}</dt>
          <dd className="m-0 font-semibold text-ink">{leader.role}</dd>
          <dt className="sr-only">{L.responsibilities}</dt>
          <dd className="m-0 mt-1 text-small text-muted">{leader.department}</dd>
        </dl>
        <p className="mt-4 hidden text-small text-muted sm:block">{leader.experienceNote}</p>
      </div>

      <Reveal className="col-span-2 border-t border-line-ink-strong pt-6">
        <p className="type-kicker text-ink">{L.focus}</p>
        <ul className="mt-3 flex flex-wrap gap-2">
          {leader.focus.map((f) => (
            <li key={f} className="border border-line-ink-strong px-3 py-1.5 text-small text-ink">
              {f}
            </li>
          ))}
        </ul>
        {/* About 60–70 characters per line at the desktop sizes. */}
        <p className="mt-6 max-w-[36rem] text-ink text-pretty">{lede}</p>
        <Disclosure
          id={`${leader.id}-biography`}
          summary={
            <>
              {L.biography}
              <span className="sr-only"> of {leader.name}</span>
            </>
          }
          summaryClassName="text-small font-semibold text-ink transition-colors duration-300 group-hover:text-link"
          buttonClassName="mt-4 min-h-11 max-w-[36rem] border-y border-line-ink py-2"
          markClassName="size-3"
        >
          <div className="max-w-[36rem] space-y-4 pb-2 pt-5">
            {rest.map((p, i) => (
              <p key={i} className="text-muted text-pretty">
                {p}
              </p>
            ))}
          </div>
        </Disclosure>
      </Reveal>
    </article>
  );
}

export default function Leadership() {
  const h = leadershipPage.hero;
  return (
    <Page route="/leadership">
      <PageHero lines={h.lines} intro={h.intro} orbs="statement" />
      <Section theme="light" orbs="light" className="py-section" aria-label="Founders and directors">
        <div className="shell grid gap-y-16 lg:grid-cols-2">
          {leaders.map((leader, i) => (
            // Equal padding on both sides of the divider, so both portraits get the same size.
            // The first column carries a matching transparent 1 px border, so the divider does not make the second portrait 1 px narrower.
            <div
              key={leader.id}
              className={
                i > 0
                  ? 'border-t border-line-ink-strong pt-16 lg:border-l lg:border-t-0 lg:pl-12 lg:pt-0 xl:pl-20'
                  : 'lg:border-r lg:border-r-transparent lg:pr-12 xl:pr-20'
              }
            >
              <Founder leader={leader} />
            </div>
          ))}
        </div>
      </Section>
      <ContactCTA />
    </Page>
  );
}
