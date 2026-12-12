import { useState } from 'react';
import BinaryReveal from '../motion/BinaryReveal.jsx';
import Reveal from '../motion/Reveal.jsx';
import { TransitionLink } from '../motion/PageTransition.jsx';
import Section from '../ui/Section.jsx';
import Label from '../ui/Label.jsx';
import ArrowLink from '../ui/ArrowLink.jsx';
import { industries } from '../../content/industries.js';
import { home } from '../../content/pages.js';

/** Editorial run-on index of sectors; hover or focus reveals the application. */
export default function HomeIndustries() {
  const s = home.industries;
  const [active, setActive] = useState(null);
  const current = industries.find((x) => x.id === active);

  return (
    <Section theme="ink" className="overflow-hidden py-section" aria-labelledby="industries-title">
      <div className="shell">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-x-6">
          <div className="lg:col-span-7">
            <Label index="04">{s.label}</Label>
            <h2 id="industries-title" className="mt-8">
              <BinaryReveal lines={s.lines} className="type-display text-display-md" accentClassName="text-signal" />
            </h2>
          </div>
          {/* Visual preview only: each link already names its sector, so this is hidden from assistive tech. */}
          <div className="lg:col-span-4 lg:col-start-9 lg:self-end" aria-hidden="true">
            <div className="min-h-[7.5rem] border-l border-signal pl-5">
              <p className="type-label text-fog">{current ? `Sector ${current.index}` : 'Hover a sector'}</p>
              <p className="mt-3 text-lede text-paper">{current ? current.applications : 'Twelve environments, each with its own risks and routines.'}</p>
            </div>
          </div>
        </div>

        <Reveal as="ul" className="mt-16 md:mt-24" onMouseLeave={() => setActive(null)}>
          {industries.map((item, i) => (
            <li key={item.id} className="inline">
              <TransitionLink
                to={`/industries#${item.id}`}
                onMouseEnter={() => setActive(item.id)}
                onFocus={() => setActive(item.id)}
                className={`type-display inline text-[clamp(1.7rem,4.6vw,4.4rem)] leading-[1.08] transition-colors duration-300 ${
                  active === item.id ? 'text-paper' : active ? 'text-paper/25' : 'text-paper/60'
                } hover:text-paper focus-visible:text-paper`}
              >
                <sup className="type-label mr-1 align-super text-[0.65rem] text-signal">{item.index}</sup>
                {item.title}
              </TransitionLink>
              {i < industries.length - 1 ? (
                <span aria-hidden="true" className="type-display mx-[0.3em] text-[clamp(1.7rem,4.6vw,4.4rem)] text-steel/60">
                  /
                </span>
              ) : null}
            </li>
          ))}
        </Reveal>

        <div className="mt-14">
          <ArrowLink to={s.link.to}>{s.link.label}</ArrowLink>
        </div>
      </div>
    </Section>
  );
}
