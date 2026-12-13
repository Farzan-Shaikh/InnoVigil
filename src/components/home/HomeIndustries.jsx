import Reveal from '../motion/Reveal.jsx';
import { TransitionLink } from '../motion/PageTransition.jsx';
import Section from '../ui/Section.jsx';
import Heading from '../ui/Heading.jsx';
import ArrowLink, { Arrow } from '../ui/ArrowLink.jsx';
import { sentenceCase } from '../ui/sentenceCase.js';
import { industries } from '../../content/industries.js';
import { home } from '../../content/pages.js';

/** The twelve sectors the solutions are designed for (not clients), each with its typical application. */
export default function HomeIndustries() {
  const s = home.industries;
  return (
    <Section theme="ink" className="py-section" aria-labelledby="industries-title">
      <div className="shell">
        <div className="grid gap-y-8 lg:grid-cols-12 lg:gap-x-6">
          <Heading id="industries-title" text={s.title} className="lg:col-span-6" />
          <Reveal className="lg:col-span-5 lg:col-start-8 lg:self-end">
            <p className="max-w-[34rem] text-slate-300 text-pretty">{s.intro}</p>
          </Reveal>
        </div>

        <Reveal as="ul" className="mt-14 grid border-t border-line sm:grid-cols-2 sm:gap-x-6 md:mt-20 lg:grid-cols-3">
          {industries.map((item) => (
            <li key={item.id} className="border-b border-line">
              <TransitionLink to={`/industries#${item.id}`} className="group flex h-full items-start justify-between gap-4 py-5 md:py-6">
                <span>
                  <span className="type-heading block text-heading-sm text-paper transition-colors duration-300 group-hover:text-link">
                    {sentenceCase(item.title)}
                  </span>
                  <span className="mt-1.5 block text-small text-slate-300">{item.applications}</span>
                </span>
                <Arrow className="mt-2 h-3 shrink-0 opacity-50 transition-[opacity,transform] duration-500 ease-[var(--ease-out-expo)] group-hover:translate-x-1 group-hover:opacity-100" />
              </TransitionLink>
            </li>
          ))}
        </Reveal>

        <div className="mt-10 md:mt-12">
          <ArrowLink to={s.link.to}>{s.link.label}</ArrowLink>
        </div>
      </div>
    </Section>
  );
}
