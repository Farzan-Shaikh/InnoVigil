import BinaryReveal from '../motion/BinaryReveal.jsx';
import Reveal from '../motion/Reveal.jsx';
import Section from './Section.jsx';
import { usePageLive } from '../../hooks/usePageLive.js';

/**
 * Interior page hero. The headline decodes once the page is visible. `aside`
 * fills the right-hand columns on desktop (and sits below the intro on mobile);
 * each page supplies its own so the heroes do not repeat one template.
 * `compact`: no minimum height, for pages whose content (a form) should start
 * on the first screen.
 */
export default function PageHero({ lines, intro, aside, orbs = 'hero', size = 'xl', id = 'page-title', compact = false }) {
  const live = usePageLive();
  const type = size === '2xl' ? 'text-display-2xl' : 'text-display-xl';
  return (
    // Height follows the content on phones (no empty first screen); on larger
    // screens a modest editorial proportion with content at the foot, so the
    // next section starts within the first screen.
    <Section
      theme="dark"
      orbs={orbs}
      className={`flex flex-col ${compact ? '' : 'md:min-h-[50svh] lg:min-h-[56svh]'}`}
      aria-labelledby={id}
    >
      <div
        className={`shell flex flex-1 flex-col pt-[calc(var(--header-safe)+2.5rem)] md:pt-[calc(var(--header-safe)+4rem)] ${
          compact ? 'pb-10 md:pb-14' : 'pb-12 md:pb-16'
        }`}
      >
        <div className="grid flex-1 grid-cols-1 content-end gap-y-10 lg:grid-cols-12 lg:gap-x-6">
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
              <Reveal className="mt-6 max-w-[38rem] md:mt-10" delay={live ? 0.25 : 0} y={14} fade={false}>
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
