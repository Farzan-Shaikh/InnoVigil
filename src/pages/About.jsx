import Page from '../components/layout/Page.jsx';
import PageHero from '../components/ui/PageHero.jsx';
import Section from '../components/ui/Section.jsx';
import Heading from '../components/ui/Heading.jsx';
import { NoBreakHyphens } from '../components/ui/AccentText.jsx';
import EmblemSlot from '../components/ui/EmblemSlot.jsx';
import ContactCTA from '../components/ui/ContactCTA.jsx';
import TextLink from '../components/ui/TextLink.jsx';
import Photo from '../components/ui/Photo.jsx';
import Disclosure from '../components/ui/Disclosure.jsx';
import Reveal from '../components/motion/Reveal.jsx';
import { about } from '../content/pages.js';
import { company } from '../content/company.js';
import { founderNamesText } from '../content/leadership.js';
import { publication } from '../content/publication.js';
import { featurePhotos } from '../content/photography.js';

/*
 * About, in five steps: who the company is (with its founders), what it aims
 * for and stands for, how it works, why work with it, and the company record.
 * Each section carries one message; supporting detail (the reasons) opens on demand.
 */

// Five of the twelve columns on desktop (max 40rem inside the 1680 px shell); 36rem on tablets;
// on phones the shell width, 100vw less two gutters of 0.8rem + 2.2vw.
const FIVE_COLUMNS = '(min-width: 1680px) 40rem, (min-width: 1024px) 38vw, (min-width: 768px) 36rem, calc(95.6vw - 1.6rem)';
// The approach photograph is a 4:5 frame on desktop: the 3:2 photograph is covered at 1.875 times the frame width.
const FIVE_COLUMNS_PORTRAIT = '(min-width: 1680px) 75rem, (min-width: 1024px) 71.25vw, (min-width: 768px) 36rem, calc(95.6vw - 1.6rem)';

/** Editorial split: heading and city photograph on the left, the introduction and the founders on the right. */
function Overview() {
  const s = about.background;
  return (
    <Section theme="light" orbs="light" className="py-section" aria-labelledby="about-background">
      <div className="shell grid gap-y-10 lg:grid-cols-12 lg:gap-x-6 lg:gap-y-12">
        <div className="lg:col-span-6">
          <Heading id="about-background" text={s.title} className="md:max-w-[20ch]" />
        </div>
        <Reveal className="space-y-5 lg:col-span-5 lg:col-start-8 lg:row-span-2 lg:pt-3">
          <p className="max-w-[38rem] text-lede text-ink text-pretty">{company.introductionLead}</p>
          {/* background[0] restates the introduction; the founding paragraph follows it. */}
          <p className="max-w-[38rem] text-muted text-pretty">{company.background[1]}</p>
          <TextLink to={s.link.to}>{s.link.label}</TextLink>
        </Reveal>
        <Photo
          id={featurePhotos.aboutOverview}
          aspect="3/2"
          className="md:max-w-[36rem] lg:col-span-5 lg:row-start-2 lg:max-w-none lg:self-end"
          sizes={FIVE_COLUMNS}
        />
      </div>
    </Section>
  );
}

/** Mission and vision side by side (a gold hairline between them on desktop), the six values below. */
function Principles() {
  const rows = [
    { key: 'mission', title: about.mission.title, text: company.mission },
    { key: 'vision', title: about.vision.title, text: company.vision },
  ];
  return (
    <Section theme="dark" orbs="statement" className="py-section" aria-label="Mission, vision and values">
      <div className="shell">
        <Reveal className="grid gap-y-12 lg:grid-cols-2 lg:gap-x-0">
          {rows.map((row, i) => (
            <article
              key={row.key}
              aria-labelledby={`about-${row.key}`}
              className={`border-t border-line pt-6 lg:border-t-0 lg:pt-0 ${i === 0 ? 'lg:pr-14' : 'lg:border-l lg:border-gold-500/55 lg:pl-14'}`}
            >
              <h2 id={`about-${row.key}`} className="type-kicker text-slate-300">
                {row.title}
              </h2>
              <p className="mt-5 max-w-[36rem] text-[clamp(1.2rem,1rem+0.62vw,1.625rem)] leading-[1.45] tracking-[-0.008em] text-paper text-pretty">
                <NoBreakHyphens text={row.text} />
              </p>
            </article>
          ))}
        </Reveal>

        <div className="mt-16 border-t border-line pt-10 md:mt-20 lg:grid lg:grid-cols-12 lg:gap-x-6">
          <Heading id="about-values" text={about.values.title} size="md" className="md:max-w-[16ch] lg:col-span-3" />
          <Reveal as="ul" className="mt-8 grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:col-span-8 lg:col-start-5 lg:mt-0 lg:grid-cols-3 lg:gap-y-10">
            {company.coreValues.map((v) => (
              <li key={v.id}>
                <h3 className="type-heading text-heading-sm text-paper">{v.title}</h3>
                <p className="mt-2 max-w-[22rem] text-small text-slate-300">{v.description}</p>
              </li>
            ))}
          </Reveal>
        </div>
      </div>
    </Section>
  );
}

/**
 * How InnoVigil works: the single-partner model in words, the activities one
 * team coordinates as a sequence that wraps on narrow screens, and a photograph
 * (beside the text on desktop, after it on phones).
 */
function Approach() {
  const s = about.approach;
  return (
    <Section theme="light" orbs="light" className="py-section" aria-labelledby="about-approach">
      <div className="shell grid gap-y-10 lg:grid-cols-12 lg:items-center lg:gap-x-6">
        <div className="lg:col-span-6">
          <Heading id="about-approach" text={s.title} className="md:max-w-[20ch]" />
          <Reveal className="mt-8">
            <p className="max-w-[38rem] text-lede text-ink text-pretty">{company.approachStatement}</p>
            {/* In project order; the list reads as a sequence without connectors, so wrapping never leaves a loose line. */}
            <ol aria-label="Coordinated by one team" className="mt-8 flex flex-wrap gap-2">
              {s.steps.map((step) => (
                <li key={step} className="inline-flex min-h-11 items-center border border-line-ink-strong px-4 text-[0.9375rem] font-medium text-ink">
                  {step}
                </li>
              ))}
            </ol>
            <TextLink to={s.link.to} className="mt-8">
              {s.link.label}
            </TextLink>
          </Reveal>
        </div>
        <Photo
          id={featurePhotos.aboutApproach}
          aspect="3/2"
          className="md:max-w-[36rem] lg:col-span-5 lg:col-start-8 lg:aspect-[4/5] lg:max-w-none"
          sizes={FIVE_COLUMNS_PORTRAIT}
        />
      </div>
    </Section>
  );
}

/** Six reasons as rows: the reason is the button, its explanation opens below it. */
function Why() {
  return (
    <Section theme="dark" orbs="quiet" className="py-section" aria-labelledby="about-why">
      <div className="shell grid gap-y-10 lg:grid-cols-12 lg:gap-x-6">
        <div className="lg:col-span-4">
          <Heading id="about-why" text={about.why.title} className="md:max-w-[14ch]" />
        </div>
        <Reveal as="ul" className="border-t border-line lg:col-span-7 lg:col-start-6">
          {company.whyInnoVigil.map((item) => (
            <li key={item.id} className="border-b border-line">
              <Disclosure
                id={`why-${item.id}`}
                heading="h3"
                summary={<NoBreakHyphens text={item.title} />}
                summaryClassName="type-heading text-heading-sm transition-colors duration-300 group-hover:text-link"
                buttonClassName="min-h-16 py-4 md:py-5"
              >
                <p className="max-w-[36rem] pb-6 text-small text-slate-300 md:pb-7">{item.description}</p>
              </Disclosure>
            </li>
          ))}
        </Reveal>
      </div>
    </Section>
  );
}

function CompanyInformation() {
  const s = about.registration;
  const showParticulars = publication.flags.showRegistrationParticulars && company.registration.verified;
  const rows = [
    ['Registered name', company.legalName],
    ['Registered office', company.registeredOffice.lines.join(', ')],
    // Display names (src/content/founders.js), not the registration record's spelling.
    ['Directors', founderNamesText],
    ...(showParticulars
      ? [
          ['CIN', company.registration.cin],
          ['Incorporated', company.registration.incorporationDateLabel],
        ]
      : []),
  ];
  return (
    <Section theme="ink" className="py-section" aria-labelledby="about-company">
      <div className="shell grid gap-y-10 lg:grid-cols-12 lg:gap-x-6">
        <div className="lg:col-span-5">
          <Heading id="about-company" text={s.title} size="md" />
        </div>
        <Reveal className="lg:col-span-6 lg:col-start-7">
          <dl className="border-t border-line">
            {rows.map(([k, v]) => (
              <div key={k} className="grid gap-1.5 border-b border-line py-4 sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-6 md:py-5">
                <dt className="type-kicker pt-0.5 text-slate-300">{k}</dt>
                <dd className="m-0 text-paper">{v}</dd>
              </div>
            ))}
          </dl>
        </Reveal>
      </div>
    </Section>
  );
}

export default function About() {
  return (
    <Page route="/about">
      <PageHero
        lines={about.hero.lines}
        intro={about.hero.intro}
        aside={
          <div className="mx-auto w-[min(62vw,19rem)] lg:mx-0 lg:ml-auto lg:w-full lg:max-w-[22rem]">
            <EmblemSlot id="about-emblem" />
            <ul className="mt-5 space-y-1 text-center text-small text-slate-300">
              {company.positioning.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          </div>
        }
      />
      <Overview />
      <Principles />
      <Approach />
      <Why />
      <CompanyInformation />
      <ContactCTA />
    </Page>
  );
}
