import { useState } from 'react';
import BinaryReveal from '../motion/BinaryReveal.jsx';
import Reveal from '../motion/Reveal.jsx';
import { TransitionLink } from '../motion/PageTransition.jsx';
import Section from '../ui/Section.jsx';
import Label from '../ui/Label.jsx';
import ArrowLink, { Arrow } from '../ui/ArrowLink.jsx';
import Schematic from '../ui/Schematic.jsx';
import { home } from '../../content/pages.js';
import { solutions } from '../../content/solutions.js';

/** Typographic index of the ten solutions with a sticky schematic preview (desktop). */
export default function HomeSolutions() {
  const s = home.solutions;
  const [active, setActive] = useState(solutions[0].id);
  const current = solutions.find((x) => x.id === active) || solutions[0];

  return (
    <Section theme="light" orbs="light" guides className="py-section" aria-labelledby="solutions-title">
      <div className="shell">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-x-6">
          <div className="lg:col-span-7">
            <Label index="02">{s.label}</Label>
            <h2 id="solutions-title" className="mt-8">
              <BinaryReveal lines={s.lines} className="type-display text-display-lg" accentClassName="text-signal" digitClassName="text-signal" />
            </h2>
          </div>
          <Reveal className="lg:col-span-4 lg:col-start-9 lg:self-end">
            <p className="text-ink-950/70 text-pretty">{s.intro}</p>
            <ArrowLink to={s.link.to} className="mt-6">
              {s.link.label}
            </ArrowLink>
          </Reveal>
        </div>

        <div className="mt-16 grid gap-10 md:mt-24 lg:grid-cols-12 lg:gap-x-6">
          <ol className="border-t border-line-ink-strong lg:col-span-8">
            {solutions.map((item) => {
              const on = item.id === active;
              return (
                <li key={item.id} className="border-b border-line-ink-strong">
                  <TransitionLink
                    to={`/solutions#${item.id}`}
                    onMouseEnter={() => setActive(item.id)}
                    onFocus={() => setActive(item.id)}
                    className="group grid grid-cols-[2.5rem_minmax(0,1fr)_auto] items-baseline gap-x-3 py-5 sm:gap-x-4 md:grid-cols-[4rem_minmax(0,1fr)_15rem_auto] md:py-6"
                  >
                    <span className={`type-label tabular-nums transition-colors ${on ? 'text-signal' : 'text-steel'}`}>{item.index}</span>
                    <span className="type-display text-display-sm transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:translate-x-2">
                      {item.title}
                    </span>
                    <span className="hidden text-small text-ink-950/70 md:block">{item.offerings.slice(0, 3).join(' · ')}</span>
                    <Arrow
                      className={`h-3 transition-all duration-500 ease-[var(--ease-out-expo)] ${
                        on ? 'translate-x-0 text-signal opacity-100' : '-translate-x-2 opacity-30'
                      } group-hover:translate-x-0 group-hover:opacity-100`}
                    />
                  </TransitionLink>
                </li>
              );
            })}
          </ol>

          <aside aria-hidden="true" className="hidden lg:col-span-4 lg:block">
            <div className="sticky top-[calc(var(--header-h)+2rem)]">
              <div className="relative aspect-square border border-line-ink-strong bg-paper/40">
                <Schematic key={current.id} id={current.schematic} className="iv-fade-in absolute inset-0 h-full w-full p-6 text-ink-950" />
                <span className="type-label absolute left-4 top-4 text-steel">Fig. {current.index}</span>
              </div>
              <p className="type-label mt-5 text-steel">{current.title}</p>
              <p className="mt-3 text-small text-ink-950/70">{current.summary}</p>
            </div>
          </aside>
        </div>
      </div>
    </Section>
  );
}
