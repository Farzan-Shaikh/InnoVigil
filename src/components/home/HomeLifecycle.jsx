import { useRef } from 'react';
import BinaryReveal from '../motion/BinaryReveal.jsx';
import Reveal from '../motion/Reveal.jsx';
import Section from '../ui/Section.jsx';
import Label from '../ui/Label.jsx';
import { gsap, useGSAP } from '../../lib/motion.js';
import { useReducedMotion } from '../../hooks/useReducedMotion.js';
import { lifecycle, services } from '../../content/services.js';
import { home } from '../../content/pages.js';

/** Four-phase lifecycle. A red signal line draws across the phases with scroll. */
export default function HomeLifecycle() {
  const s = home.lifecycle;
  const root = useRef(null);
  const reduced = useReducedMotion();

  useGSAP(
    () => {
      if (reduced) return;
      gsap.fromTo(
        '[data-signal-line]',
        { scaleX: 0, scaleY: 0 },
        {
          scaleX: 1,
          scaleY: 1,
          ease: 'none',
          scrollTrigger: { trigger: '[data-phases]', start: 'top 75%', end: 'bottom 55%', scrub: 0.6 },
        },
      );
      gsap.utils.toArray('[data-phase]').forEach((el) => {
        gsap.fromTo(
          el.querySelector('[data-phase-dot]'),
          { backgroundColor: 'rgba(245,245,242,0.25)' },
          {
            backgroundColor: '#e50920',
            scrollTrigger: { trigger: el, start: 'top 70%', toggleActions: 'play none none reverse' },
            duration: 0.3,
          },
        );
      });
    },
    { scope: root, dependencies: [reduced] },
  );

  return (
    <Section theme="dark" orbs="split" className="py-section" aria-labelledby="lifecycle-title">
      <div ref={root} className="shell">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-x-6">
          <div className="lg:col-span-6">
            <Label index="03">{s.label}</Label>
            <h2 id="lifecycle-title" className="mt-8">
              <BinaryReveal lines={s.lines} className="type-display text-display-lg" accentClassName="text-signal" />
            </h2>
          </div>
          <Reveal className="lg:col-span-5 lg:col-start-8 lg:self-end">
            <p className="text-lede text-paper/75 text-pretty">{s.intro}</p>
          </Reveal>
        </div>

        <ol data-phases className="relative mt-16 grid gap-12 md:mt-24 lg:grid-cols-4 lg:gap-6">
          {/* Track and signal line: horizontal on desktop, vertical on mobile. */}
          <span aria-hidden="true" className="absolute bottom-0 left-[3px] top-0 w-px bg-line lg:bottom-auto lg:left-0 lg:right-0 lg:top-[3px] lg:h-px lg:w-auto" />
          <span
            aria-hidden="true"
            data-signal-line
            className="absolute bottom-0 left-[3px] top-0 w-px origin-top bg-signal lg:bottom-auto lg:left-0 lg:right-0 lg:top-[3px] lg:h-px lg:w-auto lg:origin-left"
          />
          {lifecycle.map((phase) => (
            <li key={phase.id} data-phase className="relative pl-8 lg:pl-0 lg:pt-10">
              <span data-phase-dot aria-hidden="true" className="absolute left-0 top-1 size-[7px] bg-paper/25 lg:top-0" />
              <p className="type-label text-fog">Phase {phase.index}</p>
              <h3 className="type-display mt-4 text-display-md">{phase.title}</h3>
              <p className="mt-4 max-w-xs text-small text-paper/65">{phase.description}</p>
              <ul className="mt-6 space-y-2 border-t border-line pt-5">
                {services
                  .filter((x) => x.phase === phase.id)
                  .map((x) => (
                    <li key={x.id} className="type-label flex gap-3 text-paper/80">
                      <span className="text-steel tabular-nums">{x.index}</span>
                      <span>{x.title}</span>
                    </li>
                  ))}
              </ul>
            </li>
          ))}
        </ol>
      </div>
    </Section>
  );
}
