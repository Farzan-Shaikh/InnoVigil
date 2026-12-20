import BinaryReveal from '../motion/BinaryReveal.jsx';
import Reveal from '../motion/Reveal.jsx';
import Section from '../ui/Section.jsx';
import Button from '../ui/Button.jsx';
import TextLink from '../ui/TextLink.jsx';
import CameraSlot from './CameraSlot.jsx';
import { home } from '../../content/pages.js';
import { HERO_CAMERA } from '../../three/cameraPoses.js';
import { usePageLive } from '../../hooks/usePageLive.js';

/*
 * Home hero.
 *   Phones and tablets: the camera in a 3:2 slot above the copy (at most a third
 *   of the viewport height), then the headline, lede and calls to action. The
 *   height follows the content, so there is no empty first screen.
 *   Desktop (≥ 1024 px): one compact group on the left (headline, lede, actions)
 *   and the camera on the right, centred together in the space below the header.
 *   The headline scales with the viewport width and height, so short laptops
 *   (1366 × 768, 1536 × 776) show everything without scrolling.
 *   `short:` = phone landscape: the camera moves beside the headline.
 * The slot contract (3:2 box, positions) is documented in src/three/cameraPoses.js.
 */
export default function HomeHero() {
  const live = usePageLive();
  const h = home.hero;

  return (
    <Section theme="dark" orbs="hero" className="flex flex-col lg:min-h-[100svh]" aria-labelledby="hero-title">
      <div className="shell flex flex-1 flex-col pb-12 pt-[calc(var(--header-safe)+0.25rem)] md:pb-16 md:pt-[calc(var(--header-safe)+1rem)] lg:grid lg:grid-cols-12 lg:items-center lg:gap-x-6 lg:pb-8 lg:pt-[calc(var(--header-safe)+2rem)] short:grid short:grid-cols-[minmax(0,1fr)_auto] short:items-center short:gap-x-8 short:pb-8 short:pt-[calc(var(--header-safe)+0.5rem)]">
        {/* Phones: upper right, from 18 % of the viewport width to its right edge (the slot bleeds through
            the gutter; the framing keeps every angle of the camera inside it), at most 31 % of the viewport
            height, so the silhouette sits right of centre with the lens facing the headline below it.
            Tablets: right-aligned above the copy. Desktop: right half. */}
        <div className="-mr-[var(--spacing-gutter)] ml-auto w-[min(82vw,46.5svh)] md:mr-0 md:w-[min(100%,51svh)] lg:col-span-6 lg:col-start-7 lg:row-start-1 lg:ml-0 lg:w-full short:col-start-2 short:row-start-1 short:mr-0 short:ml-0 short:w-[min(40vw,66svh)]">
          <CameraSlot id="home-hero" aspect="3/2" options={HERO_CAMERA} />
        </div>

        <div className="mt-3 lg:col-span-6 lg:col-start-1 lg:row-start-1 lg:mt-0 lg:pr-4 xl:pr-10 short:col-start-1 short:row-start-1 short:mt-0">
          {/* Sizes keep "surveillance." (about 6.2 em in Manrope) inside the column at every width. */}
          <h1 id="hero-title" className="overflow-x-clip">
            <BinaryReveal
              lines={h.lines}
              trigger="manual"
              play={live}
              stagger={30}
              scramble={380}
              className="type-display text-[clamp(2.25rem,10.4vw,3.5rem)] leading-[1.02] md:text-[clamp(3.25rem,8vw,4.5rem)] lg:text-[clamp(3.25rem,min(5.4vw,9.6svh),5.75rem)] lg:leading-[1] short:text-[clamp(1.75rem,8svh,2.75rem)]!"
              accentClassName="text-accent"
            />
          </h1>
          <Reveal className="mt-5 md:mt-6 lg:mt-7" delay={live ? 0.4 : 0} y={14} fade={false}>
            <p className="max-w-[36rem] text-lede text-slate-300 text-pretty short:text-base">{h.lede}</p>
          </Reveal>
          <Reveal className="mt-7 flex flex-wrap items-center gap-x-8 gap-y-2 lg:mt-9 short:mt-5" delay={live ? 0.6 : 0} y={18}>
            <Button to={h.ctaPrimary.to} data-cta="primary">
              {h.ctaPrimary.label}
            </Button>
            <TextLink to={h.ctaSecondary.to} data-cta="secondary">
              {h.ctaSecondary.label}
            </TextLink>
          </Reveal>
        </div>
      </div>
    </Section>
  );
}
