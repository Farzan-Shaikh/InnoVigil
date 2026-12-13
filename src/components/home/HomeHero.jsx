import BinaryReveal from '../motion/BinaryReveal.jsx';
import Reveal from '../motion/Reveal.jsx';
import Section from '../ui/Section.jsx';
import Button from '../ui/Button.jsx';
import ArrowLink from '../ui/ArrowLink.jsx';
import CameraSlot from './CameraSlot.jsx';
import { home } from '../../content/pages.js';
import { usePageLive } from '../../hooks/usePageLive.js';

/*
 * Home hero. Phones: camera, headline, lede and calls to action stacked, the
 * height following the content (no empty first screen). Desktop: headline
 * left, camera right, lede and actions along the foot of a full-height band.
 * `short:` = phone landscape: the camera moves beside the headline.
 */
export default function HomeHero() {
  const live = usePageLive();
  const h = home.hero;

  return (
    <Section theme="dark" orbs="hero" className="flex flex-col lg:min-h-[100svh]" aria-labelledby="hero-title">
      <div className="shell flex flex-1 flex-col pb-14 pt-[calc(var(--header-safe)+0.75rem)] md:pb-20 md:pt-[calc(var(--header-safe)+1.5rem)] lg:grid lg:grid-cols-12 lg:grid-rows-[minmax(0,1fr)_auto] lg:gap-x-6 lg:pb-12 lg:pt-[calc(var(--header-safe)+1rem)] short:grid short:grid-cols-[minmax(0,1fr)_auto] short:content-start short:gap-x-8 short:pb-10 short:pt-[calc(var(--header-safe)+0.75rem)]">
        {/* Mobile: the camera sits centred above the headline. Desktop: right column. */}
        <div className="mx-auto w-[min(84vw,36svh,24rem)] lg:col-span-5 lg:col-start-8 lg:row-start-1 lg:w-full lg:max-w-[40rem] lg:self-center lg:justify-self-end short:col-start-2 short:row-span-2 short:row-start-1 short:mx-0 short:w-[min(36vw,58svh)] short:self-center">
          <CameraSlot
            id="home-hero"
            options={{ yaw: -2.55, pitch: -0.16, fill: 1.08, light: 0.2, mobile: { yaw: -2.75, pitch: -0.12, fill: 1 } }}
          />
        </div>

        {/* Sizes keep "SURVEILLANCE." (7.6em on phones, 8.1em from md) inside its column at every width. */}
        <h1 id="hero-title" className="mt-6 overflow-x-clip lg:col-span-7 lg:col-start-1 lg:row-start-1 lg:mt-0 lg:self-end lg:pb-2 short:col-start-1 short:row-start-1 short:mt-1">
          <BinaryReveal
            lines={h.lines}
            trigger="manual"
            play={live}
            stagger={30}
            scramble={380}
            className="type-display text-[clamp(2.1rem,10.9vw,4.4rem)] leading-[0.92] md:text-[clamp(4rem,10.2vw,6.6rem)] lg:text-[clamp(3.9rem,6.3vw,6.9rem)] short:text-[clamp(1.75rem,8.6svh,3.1rem)]!"
            accentClassName="text-accent"
          />
        </h1>

        <div className="mt-6 flex flex-col gap-7 md:mt-8 lg:col-span-12 lg:row-start-2 lg:mt-10 lg:grid lg:grid-cols-12 lg:items-end lg:gap-6 short:col-start-1 short:row-start-2 short:mt-4 short:gap-5">
          <Reveal className="lg:col-span-5" delay={live ? 0.4 : 0} y={14} fade={false}>
            <p className="max-w-[34rem] text-lede text-slate-300 text-pretty short:text-base">{h.lede}</p>
          </Reveal>
          <Reveal className="flex flex-wrap items-center gap-x-8 gap-y-3 lg:col-span-6 lg:col-start-7 lg:justify-end" delay={live ? 0.6 : 0} y={18}>
            <Button to={h.ctaPrimary.to} data-cta="primary">
              {h.ctaPrimary.label}
            </Button>
            <ArrowLink to={h.ctaSecondary.to}>{h.ctaSecondary.label}</ArrowLink>
          </Reveal>
        </div>
      </div>
    </Section>
  );
}
