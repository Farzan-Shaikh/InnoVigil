import Reveal from '../motion/Reveal.jsx';
import { TransitionLink } from '../motion/PageTransition.jsx';
import Section from '../ui/Section.jsx';
import Heading from '../ui/Heading.jsx';
import TextLink from '../ui/TextLink.jsx';
import { sentenceCase } from '../ui/sentenceCase.js';
import { industries } from '../../content/industries.js';
import { home } from '../../content/pages.js';

/** The twelve sectors as an index of names; each opens its entry on the Industries page. */
export default function HomeIndustries() {
  const s = home.industries;
  return (
    <Section theme="ink" className="py-section" aria-labelledby="industries-title">
      <div className="shell">
        <div className="grid gap-y-6 lg:grid-cols-12 lg:gap-x-6">
          <Heading id="industries-title" text={s.title} className="lg:col-span-6" />
          <Reveal className="lg:col-span-5 lg:col-start-8 lg:self-end">
            <p className="max-w-[34rem] text-slate-300 text-pretty">{s.intro}</p>
          </Reveal>
        </div>

        <Reveal as="ul" className="mt-12 grid grid-cols-2 gap-x-4 border-t border-line sm:gap-x-6 md:mt-16 md:grid-cols-3 lg:grid-cols-4">
          {industries.map((item) => (
            <li key={item.id} className="border-b border-line">
              <TransitionLink to={`/industries#${item.id}`} className="group flex h-full min-h-14 items-center py-3.5 md:min-h-16">
                <span className="type-heading text-[1rem] leading-snug text-paper underline decoration-transparent decoration-1 underline-offset-[0.3em] transition-colors duration-300 group-hover:text-link group-hover:decoration-current group-focus-visible:text-link group-focus-visible:decoration-current sm:text-heading-sm">
                  {sentenceCase(item.title)}
                </span>
              </TransitionLink>
            </li>
          ))}
        </Reveal>

        <div className="mt-8 md:mt-10">
          <TextLink to={s.link.to}>{s.link.label}</TextLink>
        </div>
      </div>
    </Section>
  );
}
