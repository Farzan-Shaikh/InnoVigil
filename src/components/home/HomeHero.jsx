import BinaryReveal from '../motion/BinaryReveal.jsx';
import Reveal from '../motion/Reveal.jsx';
import Section from '../ui/Section.jsx';
import Label from '../ui/Label.jsx';
import Button from '../ui/Button.jsx';
import ArrowLink from '../ui/ArrowLink.jsx';
import CameraSlot from './CameraSlot.jsx';
import { home } from '../../content/pages.js';
import { company } from '../../content/company.js';
import { usePageLive } from '../../hooks/usePageLive.js';

export default function HomeHero() {
  const live = usePageLive();
  const h = home.hero;

  return (
    <Section theme="dark" orbs="hero" className="flex min-h-[100svh] flex-col" aria-labelledby="hero-title">
      {/* `short:` = phone landscape: camera moves beside the headline so the headline starts in the first screen. */}
      <div className="shell flex flex-1 flex-col pb-8 pt-[calc(4rem+1.25rem)] md:pt-[calc(var(--header-h)+1.75rem)] lg:grid lg:grid-cols-12 lg:grid-rows-[auto_1fr_auto] lg:gap-x-6 lg:pb-10 short:grid short:grid-cols-[minmax(0,1fr)_auto] short:content-start short:gap-x-8 short:pt-[calc(4rem+0.75rem)]">
        <div className="flex items-start justify-between gap-6 lg:col-span-12 short:col-span-2">
          <Label index="01">
            <span className="sm:hidden">{h.labelShort}</span>
            <span className="hidden sm:inline">{h.label}</span>
          </Label>
          <p className="type-label hidden text-right text-fog sm:block">
            {company.registeredOffice.city} · {company.registeredOffice.region} · IN
          </p>
        </div>

        {/* Mobile: the camera sits centred above the headline. Desktop: right column. */}
        <div className="mx-auto mt-6 w-[min(84vw,36svh,24rem)] lg:col-span-5 lg:col-start-8 lg:row-start-2 lg:mt-0 lg:w-full lg:max-w-[40rem] lg:self-center lg:justify-self-end short:col-start-2 short:row-span-2 short:row-start-2 short:mx-0 short:mt-4 short:w-[min(36vw,58svh)]">
          <CameraSlot
            id="home-hero"
            options={{ yaw: -2.55, pitch: -0.16, fill: 1.08, light: 0.2, mobile: { yaw: -2.75, pitch: -0.12, fill: 1 } }}
            viewfinder
            caption={h.caption}
          />
        </div>

        <h1
          id="hero-title"
          className="mt-8 lg:col-span-8 lg:col-start-1 lg:row-start-2 lg:mt-0 lg:self-center short:col-start-1 short:row-start-2 short:mt-5"
        >
          <BinaryReveal
            lines={h.lines}
            trigger="manual"
            play={live}
            stagger={30}
            scramble={380}
            className="type-display text-[clamp(2.3rem,12.2vw,4.75rem)] leading-[0.9] md:text-[clamp(4.5rem,9.4vw,7rem)] lg:text-[clamp(4.6rem,7.1vw,9.25rem)] short:text-[clamp(1.9rem,9.5svh,3.4rem)]!"
            accentClassName="text-signal"
            lineClassName="[&:nth-child(n+3)]:text-fog"
          />
        </h1>

        <div className="mt-8 flex flex-col gap-8 lg:col-span-12 lg:row-start-3 lg:mt-6 lg:grid lg:grid-cols-12 lg:items-end lg:gap-6 short:col-start-1 short:row-start-3 short:mt-6 short:gap-6">

          <Reveal className="lg:col-span-5" delay={live ? 0.4 : 0} y={14} fade={false}>
            <p className="max-w-[34rem] text-lede text-paper/80 text-pretty">{company.introductionShort}</p>
          </Reveal>
          <Reveal className="flex flex-wrap items-center gap-x-8 gap-y-3 lg:col-span-4 lg:col-start-6" delay={live ? 0.65 : 0} y={18}>
            <Button to={h.ctaPrimary.to}>{h.ctaPrimary.label}</Button>
            <ArrowLink to={h.ctaSecondary.to}>{h.ctaSecondary.label}</ArrowLink>
          </Reveal>
          <div className="hidden items-end justify-end gap-4 lg:col-span-3 lg:flex" aria-hidden="true">
            <span className="type-label text-fog">Scroll</span>
            <span className="relative block h-14 w-px overflow-hidden bg-line">
              <span className="iv-scroll-line absolute inset-0 bg-signal" />
            </span>
          </div>
        </div>
      </div>
    </Section>
  );
}
