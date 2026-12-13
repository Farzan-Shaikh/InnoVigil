import Reveal from '../motion/Reveal.jsx';
import Section from '../ui/Section.jsx';
import Heading from '../ui/Heading.jsx';
import { NoBreakHyphens } from '../ui/AccentText.jsx';
import { company } from '../../content/company.js';

/** Six reasons as hairline rows: the reason on the left, its explanation on the right. */
export default function HomeWhy({ title, id = 'why-title', theme = 'dark', orbs = 'quiet' }) {
  return (
    <Section theme={theme} orbs={orbs} className="py-section" aria-labelledby={id}>
      <div className="shell grid gap-y-12 lg:grid-cols-12 lg:gap-x-6">
        <div className="lg:col-span-4">
          <Heading id={id} text={title} className="md:max-w-[14ch] lg:sticky lg:top-[calc(var(--header-safe)+3rem)]" />
        </div>
        <ul className="border-t border-line lg:col-span-7 lg:col-start-6 light:border-line-ink-strong">
          {company.whyInnoVigil.map((item, i) => (
            <Reveal
              as="li"
              key={item.id}
              delay={0.04 * (i % 3)}
              className="grid gap-y-2 border-b border-line py-6 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:gap-x-8 md:py-8 light:border-line-ink-strong"
            >
              <h3 className="type-heading text-heading-sm">
                <NoBreakHyphens text={item.title} />
              </h3>
              <p className="max-w-[34rem] text-small text-muted md:pt-1">{item.description}</p>
            </Reveal>
          ))}
        </ul>
      </div>
    </Section>
  );
}
