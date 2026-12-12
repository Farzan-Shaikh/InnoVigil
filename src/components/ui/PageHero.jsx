import BinaryReveal from '../motion/BinaryReveal.jsx';
import Reveal from '../motion/Reveal.jsx';
import Section from './Section.jsx';
import Label from './Label.jsx';
import { usePageLive } from '../../hooks/usePageLive.js';

/**
 * Interior page hero. The headline decodes once the page is visible. `aside`
 * fills the right-hand columns on desktop (and sits below the intro on mobile);
 * each page supplies its own so the heroes do not repeat one template.
 */
export default function PageHero({ index = '00', label, lines, intro, aside, meta, orbs = 'hero', size = 'xl', id = 'page-title' }) {
  const live = usePageLive();
  const type = size === '2xl' ? 'text-display-2xl' : 'text-display-xl';
  return (
    // Height follows the content on phones (no empty first screen); on larger
    // screens the hero keeps an editorial proportion with content at the foot.
    <Section theme="dark" orbs={orbs} className="flex flex-col md:min-h-[76svh] lg:min-h-[84svh]" aria-labelledby={id}>
      <div className="shell flex flex-1 flex-col pb-16 pt-[calc(4rem+1.25rem)] md:pb-20 md:pt-[calc(var(--header-h)+1.75rem)]">
        <div className="flex items-start justify-between gap-6">
          <Label index={index}>{label}</Label>
          {meta ? <p className="type-label hidden text-right text-fog sm:block">{meta}</p> : null}
        </div>
        <div className="grid flex-1 grid-cols-1 content-end gap-y-12 pt-12 md:pt-16 lg:grid-cols-12 lg:gap-x-6">
          <div className={aside ? 'lg:col-span-8 lg:self-end' : 'lg:col-span-12'}>
            <h1 id={id}>
              <BinaryReveal
                lines={lines}
                trigger="manual"
                play={live}
                stagger={32}
                scramble={380}
                className={`type-display ${type}`}
                accentClassName="text-signal"
              />
            </h1>
            {intro ? (
              <Reveal className="mt-10 max-w-[38rem] md:mt-14" delay={live ? 0.3 : 0} y={14} fade={false}>
                <p className="text-lede text-paper/75 text-pretty">{intro}</p>
              </Reveal>
            ) : null}
          </div>
          {aside ? <div className="lg:col-span-4 lg:self-end">{aside}</div> : null}
        </div>
      </div>
    </Section>
  );
}
