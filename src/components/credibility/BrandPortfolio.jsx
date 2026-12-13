import Reveal from '../motion/Reveal.jsx';
import Section from '../ui/Section.jsx';
import Heading from '../ui/Heading.jsx';
import { brandPortfolio, canShowLogo, publishedBrands, RELATIONSHIP_LABELS } from '../../content/brands.js';

/**
 * Technology brands, each with the relationship the client has confirmed.
 * A logo is drawn only when its use is permitted (canShowLogo); otherwise the
 * name is set in text. Renders nothing until an entry is published
 * (src/content/brands.js), so production shows no empty section.
 */
export default function BrandPortfolio({ portfolio = brandPortfolio, theme = 'light', orbs = 'light', id = 'brand-portfolio-title' }) {
  const entries = publishedBrands(portfolio);
  if (!entries.length) return null;
  return (
    <Section theme={theme} orbs={orbs} className="py-section" aria-labelledby={id} data-section="brand-portfolio">
      <div className="shell">
        <div className="grid gap-y-6 lg:grid-cols-12 lg:gap-x-6">
          <Heading id={id} text={portfolio.heading} className="md:max-w-[20ch] lg:col-span-6" />
          {portfolio.intro ? (
            <Reveal className="lg:col-span-5 lg:col-start-8 lg:self-end">
              <p className="max-w-[34rem] text-muted text-pretty">{portfolio.intro}</p>
            </Reveal>
          ) : null}
        </div>

        <ul className="mt-14 grid gap-x-6 sm:grid-cols-2 md:mt-16 lg:grid-cols-4">
          {entries.map((entry) => {
            const label = entry.relationshipLabel || RELATIONSHIP_LABELS[entry.relationship];
            const logo = canShowLogo(entry);
            return (
              <Reveal as="li" key={entry.id} className="flex flex-col border-t border-line-ink-strong pb-10 pt-6 light:border-line-ink-strong">
                <div className="flex min-h-16 items-center">
                  {logo ? (
                    <img
                      src={entry.logo.src}
                      width={entry.logo.width}
                      height={entry.logo.height}
                      alt={entry.name}
                      loading="lazy"
                      decoding="async"
                      className="h-auto max-h-12 w-auto max-w-[11rem] object-contain"
                    />
                  ) : (
                    <p className="type-heading text-heading-sm">{entry.name}</p>
                  )}
                </div>
                {label ? <p className="mt-5 text-small font-semibold">{label}</p> : null}
                {entry.categories?.length ? <p className="mt-1 text-small text-muted">{entry.categories.join(', ')}</p> : null}
                {entry.description ? <p className="mt-3 max-w-[22rem] text-small text-muted">{entry.description}</p> : null}
              </Reveal>
            );
          })}
        </ul>
      </div>
    </Section>
  );
}
