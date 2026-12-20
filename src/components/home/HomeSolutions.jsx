import Reveal from '../motion/Reveal.jsx';
import { TransitionLink } from '../motion/PageTransition.jsx';
import Section from '../ui/Section.jsx';
import Heading from '../ui/Heading.jsx';
import TextLink from '../ui/TextLink.jsx';
import Photo from '../ui/Photo.jsx';
import { sentenceCase } from '../ui/sentenceCase.js';
import { home } from '../../content/pages.js';
import { solutions } from '../../content/solutions.js';
import { solutionPhotos } from '../../content/photography.js';

/**
 * A selection, not the catalogue: six solutions with a photograph each (three
 * columns on desktop, two on tablets and phones), the other four as plain links
 * below, and the way to the full Solutions page. Every item opens its row there.
 */
export default function HomeSolutions() {
  const s = home.solutions;
  const featured = s.featured.map((id) => solutions.find((x) => x.id === id)).filter(Boolean);
  const more = solutions.filter((x) => !s.featured.includes(x.id));

  return (
    <Section theme="light" orbs="light" className="py-section" aria-labelledby="solutions-title">
      <div className="shell">
        <div className="grid gap-y-6 lg:grid-cols-12 lg:gap-x-6">
          <Heading id="solutions-title" text={s.title} className="md:max-w-[20ch] lg:col-span-7" />
          <Reveal className="lg:col-span-4 lg:col-start-9 lg:self-end">
            <p className="max-w-[34rem] text-muted text-pretty">{s.intro}</p>
          </Reveal>
        </div>

        <ul className="mt-12 grid grid-cols-2 gap-x-4 gap-y-9 sm:gap-x-6 md:mt-16 lg:grid-cols-3 lg:gap-y-12">
          {featured.map((item) => (
            <li key={item.id}>
              <TransitionLink to={`/solutions#${item.id}`} className="group block" data-solution-card={item.id}>
                {/* Decorative here: the title names the solution, so the photograph stays out of the link name. */}
                <span aria-hidden="true" className="block overflow-hidden">
                  <Photo
                    id={solutionPhotos[item.id]}
                    aspect="3/2"
                    imgClassName="transition-transform duration-700 ease-[var(--ease-out-expo)] pointer-fine:group-hover:scale-[1.03]"
                    sizes="(min-width: 1680px) 34rem, (min-width: 1024px) 30vw, calc(47.8vw - 1.8rem)"
                  />
                </span>
                <span className="mt-4 block type-heading text-[1.0625rem] leading-snug underline decoration-transparent decoration-1 underline-offset-[0.25em] transition-[color,text-decoration-color] duration-300 group-hover:text-link group-hover:decoration-current group-focus-visible:text-link group-focus-visible:decoration-current sm:text-heading-sm">
                  {sentenceCase(item.title)}
                </span>
                <span className="mt-1.5 hidden text-small text-muted sm:block">{item.offerings.slice(0, 3).join(', ')}</span>
              </TransitionLink>
            </li>
          ))}
        </ul>

        <div className="mt-12 grid gap-y-5 border-t border-line-ink-strong pt-6 md:mt-16 lg:grid-cols-12 lg:items-center lg:gap-x-6">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 lg:col-span-9">
            <span className="text-small font-semibold text-ink">{s.more}</span>
            <ul className="contents">
              {more.map((item) => (
                <li key={item.id}>
                  <TransitionLink
                    to={`/solutions#${item.id}`}
                    className="inline-flex min-h-10 items-center text-small text-ink underline decoration-ink/30 underline-offset-4 transition-colors hover:text-link hover:decoration-current"
                  >
                    {sentenceCase(item.title)}
                  </TransitionLink>
                </li>
              ))}
            </ul>
          </div>
          <div className="lg:col-span-3 lg:justify-self-end">
            <TextLink to={s.link.to}>{s.link.label}</TextLink>
          </div>
        </div>
      </div>
    </Section>
  );
}
