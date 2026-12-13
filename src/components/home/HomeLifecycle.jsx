import { useRef } from 'react';
import Reveal from '../motion/Reveal.jsx';
import Section from '../ui/Section.jsx';
import Heading from '../ui/Heading.jsx';
import { gsap, ScrollTrigger, useGSAP } from '../../lib/motion.js';
import { useReducedMotion } from '../../hooks/useReducedMotion.js';
import { lifecycle, services } from '../../content/services.js';
import { home } from '../../content/pages.js';

/*
 * The four project phases in order. A gold progress line draws along the
 * track with scroll (horizontal on desktop, vertical on phones) and each
 * phase marker turns gold as it is reached. Colours live in CSS: the markers
 * only receive an `is-active` class.
 */
export default function HomeLifecycle() {
  const s = home.lifecycle;
  const root = useRef(null);
  const reduced = useReducedMotion();

  useGSAP(
    () => {
      if (reduced) return;
      gsap.fromTo(
        '[data-progress-line]',
        { scaleX: 0, scaleY: 0 },
        {
          scaleX: 1,
          scaleY: 1,
          ease: 'none',
          scrollTrigger: { trigger: '[data-phases]', start: 'top 75%', end: 'bottom 55%', scrub: 0.6 },
        },
      );
      gsap.utils.toArray('[data-phase]').forEach((el) => {
        ScrollTrigger.create({
          trigger: el,
          start: 'top 70%',
          toggleClass: { targets: el.querySelector('[data-phase-marker]'), className: 'is-active' },
        });
      });
    },
    { scope: root, dependencies: [reduced] },
  );

  return (
    <Section theme="dark" orbs="split" className="py-section" aria-labelledby="lifecycle-title">
      <div ref={root} className="shell">
        <div className="grid gap-y-8 lg:grid-cols-12 lg:gap-x-6">
          <Heading id="lifecycle-title" text={s.title} className="md:max-w-[18ch] lg:col-span-6" />
          <Reveal className="lg:col-span-5 lg:col-start-8 lg:self-end">
            <p className="max-w-[34rem] text-lede text-slate-300 text-pretty">{s.intro}</p>
          </Reveal>
        </div>

        <ol data-phases className="relative mt-14 grid gap-12 md:mt-20 lg:grid-cols-4 lg:gap-6">
          {/* Track and progress line: horizontal on desktop, vertical on phones. */}
          <span aria-hidden="true" className="absolute bottom-0 left-[3px] top-0 w-px bg-line-strong lg:bottom-auto lg:left-0 lg:right-0 lg:top-[3px] lg:h-px lg:w-auto" />
          <span
            aria-hidden="true"
            data-progress-line
            className="absolute bottom-0 left-[3px] top-0 w-px origin-top bg-gold-500 lg:bottom-auto lg:left-0 lg:right-0 lg:top-[3px] lg:h-px lg:w-auto lg:origin-left"
          />
          {lifecycle.map((phase) => (
            <li key={phase.id} data-phase className="relative pl-9 lg:pl-0 lg:pt-11">
              <span
                data-phase-marker
                aria-hidden="true"
                className="absolute left-0 top-2.5 size-[7px] bg-slate-400 transition-colors duration-500 motion-reduce:bg-gold-500 lg:top-0 [&.is-active]:bg-gold-500"
              />
              <h3 className="type-heading text-heading-md">{phase.title}</h3>
              <p className="mt-3 max-w-xs text-small text-slate-300">{phase.description}</p>
              <ul className="mt-6 space-y-2.5 border-t border-line pt-5">
                {services
                  .filter((x) => x.phase === phase.id)
                  .map((x) => (
                    <li key={x.id} className="text-small text-paper">
                      {x.title}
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
