import BinaryReveal from '../motion/BinaryReveal.jsx';
import Reveal from '../motion/Reveal.jsx';
import Section from './Section.jsx';
import { usePageLive } from '../../hooks/usePageLive.js';

/**
 * Interior page hero. The headline decodes once the page is visible. `aside`
 * fills the right-hand columns on desktop (and sits below the intro on mobile);
 * each page supplies its own so the heroes do not repeat one template.
 */
export default function PageHero({ lines, intro, aside, orbs = 'hero', size = 'xl', id = 'page-title' }) {
  const live = usePageLive();
  const type = size === '2xl' ? 'text-display-2xl' : 'text-display-xl';
  return (
    // Height follows the content on phones (no empty first screen); on larger
    // screens the hero keeps an editorial proportion with content at the foot.
    <Section theme="dark" orbs={orbs} className="flex flex-col md:min-h-[64svh] lg:min-h-[76svh]" aria-labelledby={id}>
      <div className="shell flex flex-1 flex-col pb-14 pt-[calc(var(--header-safe)+3rem)] md:pb-20 md:pt-[calc(var(--header-safe)+5rem)]">
        <div className="grid flex-1 grid-cols-1 content-end gap-y-12 lg:grid-cols-12 lg:gap-x-6">
          <div className={aside ? 'lg:col-span-8 lg:self-end' : 'lg:col-span-12'}>
            {/* overflow-x: clip contains a WebKit quirk: after the window narrows, a decoded
                headline line can keep its previous width as scrollable overflow. Sizes are
                chosen so nothing visible is ever clipped (tests/e2e/responsive.spec.js). */}
            <h1 id={id} className="overflow-x-clip">
              <BinaryReveal
                lines={lines}
                trigger="manual"
                play={live}
                stagger={32}
                scramble={380}
                className={`type-display ${type}`}
                accentClassName="text-accent"
              />
            </h1>
            {intro ? (
              <Reveal className="mt-8 max-w-[38rem] md:mt-12" delay={live ? 0.3 : 0} y={14} fade={false}>
                <p className="text-lede text-slate-300 text-pretty">{intro}</p>
              </Reveal>
            ) : null}
          </div>
          {aside ? <div className="lg:col-span-4 lg:self-end">{aside}</div> : null}
        </div>
      </div>
    </Section>
  );
}
