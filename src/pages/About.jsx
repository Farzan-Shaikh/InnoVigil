import Page from '../components/layout/Page.jsx';
import PageHero from '../components/ui/PageHero.jsx';
import Section from '../components/ui/Section.jsx';
import Label from '../components/ui/Label.jsx';
import EmblemSlot from '../components/ui/EmblemSlot.jsx';
import ContactCTA from '../components/ui/ContactCTA.jsx';
import ArrowLink from '../components/ui/ArrowLink.jsx';
import BinaryReveal from '../components/motion/BinaryReveal.jsx';
import Reveal from '../components/motion/Reveal.jsx';
import MaskLines from '../components/motion/MaskLines.jsx';
import HomeWhy from '../components/home/HomeWhy.jsx';
import { about } from '../content/pages.js';
import { company } from '../content/company.js';
import { lifecycle, services } from '../content/services.js';
import { publication } from '../content/publication.js';

function Background() {
  const s = about.background;
  return (
    <Section theme="light" orbs="light" className="py-section" aria-labelledby="about-background">
      <div className="shell grid gap-y-12 lg:grid-cols-12 lg:gap-x-6">
        <div className="lg:col-span-7">
          <Label index="01">{s.label}</Label>
          <h2 id="about-background" className="mt-8">
            <BinaryReveal lines={s.lines} className="type-display text-display-lg" accentClassName="text-signal" />
          </h2>
        </div>
        <div className="space-y-6 lg:col-span-5 lg:col-start-8 lg:pt-16">
          <Reveal>
            <p className="text-lede text-ink-950 text-pretty">{company.introduction}</p>
          </Reveal>
          {company.background.map((p, i) => (
            <Reveal key={i} delay={0.08 * (i + 1)}>
              <p className="text-ink-950/70 text-pretty">{p}</p>
            </Reveal>
          ))}
          <Reveal delay={0.24}>
            <ArrowLink to="/leadership" className="mt-2">
              Meet the founders
            </ArrowLink>
          </Reveal>
        </div>
      </div>
    </Section>
  );
}

/** Mission and vision as two large typographic statements. */
function MissionVision() {
  const rows = [
    { key: 'mission', index: '02', label: about.mission.label, text: company.mission },
    { key: 'vision', index: '03', label: about.vision.label, text: company.vision },
  ];
  return (
    <Section theme="dark" orbs="statement" className="py-section" aria-label="Mission and vision">
      <div className="shell">
        {rows.map((row, i) => (
          <article
            key={row.key}
            className={`grid gap-y-8 border-t border-line pt-8 md:pt-10 lg:grid-cols-12 lg:gap-x-6 ${i > 0 ? 'mt-20 md:mt-32' : ''}`}
            aria-labelledby={`about-${row.key}`}
          >
            <div className="lg:col-span-3">
              <Label index={row.index}>
                <span id={`about-${row.key}`}>{row.label}</span>
              </Label>
            </div>
            <Reveal className="lg:col-span-9">
              <p className="text-[clamp(1.5rem,1.05rem+2vw,3.1rem)] font-[460] leading-[1.14] tracking-[-0.015em] text-paper text-pretty">
                {row.text}
              </p>
            </Reveal>
          </article>
        ))}
      </div>
    </Section>
  );
}

/** Core values: six hairline rows, title left, description right. */
function Values() {
  const s = about.values;
  return (
    <Section theme="light" orbs="light" className="py-section" aria-labelledby="about-values">
      <div className="shell">
        <div className="grid gap-y-10 lg:grid-cols-12 lg:gap-x-6">
          <div className="lg:col-span-5">
            <Label index="04">{s.label}</Label>
            <h2 id="about-values" className="mt-8">
              <BinaryReveal lines={s.lines} className="type-display text-display-lg" accentClassName="text-signal" />
            </h2>
          </div>
        </div>
        <ol className="mt-16 border-t border-line-ink-strong md:mt-24">
          {company.coreValues.map((v, i) => (
            <li key={v.id} className="group border-b border-line-ink-strong">
              <Reveal className="grid grid-cols-[2.75rem_1fr] gap-x-4 gap-y-3 py-7 md:grid-cols-12 md:gap-x-6 md:py-9" delay={0.04 * i}>
                <span className="type-label pt-[0.55em] tabular-nums text-signal md:col-span-1">{String(i + 1).padStart(2, '0')}</span>
                <h3 className="type-display text-display-md transition-transform duration-700 ease-[var(--ease-out-expo)] md:col-span-6 pointer-fine:group-hover:translate-x-3">
                  {v.title}
                </h3>
                <p className="col-start-2 max-w-md text-ink-950/70 md:col-span-4 md:col-start-9 md:pt-[0.4em]">{v.description}</p>
              </Reveal>
            </li>
          ))}
        </ol>
      </div>
    </Section>
  );
}

/** Business approach: sticky statement, phases scroll past on the right. */
function Approach() {
  const s = about.approach;
  return (
    <Section theme="dark" orbs="split" className="py-section" aria-labelledby="about-approach">
      <div className="shell grid gap-y-14 lg:grid-cols-12 lg:gap-x-6">
        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-[calc(var(--header-h)+3rem)]">
            <Label index="05">{s.label}</Label>
            <h2 id="about-approach" className="mt-8">
              <BinaryReveal lines={s.lines} className="type-display text-display-lg" accentClassName="text-signal" />
            </h2>
            <Reveal className="mt-10 max-w-md">
              <p className="text-paper/75 text-pretty">{company.approachStatement}</p>
              <ArrowLink to={s.link.to} className="mt-8">
                {s.link.label}
              </ArrowLink>
            </Reveal>
          </div>
        </div>
        {/* Phase names only: the individual services are listed on the Solutions page. */}
        <ol className="lg:col-span-6 lg:col-start-7">
          {lifecycle.map((phase) => {
            const count = services.filter((x) => x.phase === phase.id).length;
            return (
              <li key={phase.id} className="border-t border-line py-10 first:pt-8 md:py-14">
                <Reveal>
                  <div className="flex items-baseline justify-between gap-6">
                    <MaskLines lines={[phase.title]} className="type-display text-display-xl" />
                    <span className="type-label tabular-nums text-signal">{phase.index} / 04</span>
                  </div>
                  <p className="mt-6 max-w-md text-lede text-paper/75">{phase.description}</p>
                  <p className="type-label mt-6 text-steel">
                    {count} {count === 1 ? 'service' : 'services'}
                  </p>
                </Reveal>
              </li>
            );
          })}
        </ol>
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
    ['Directors', company.registration.directors.join(' and ')],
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
          <Label index="07">{s.label}</Label>
          <h2 id="about-company" className="type-display mt-8 text-display-md">
            {s.title}
          </h2>
        </div>
        <Reveal className="lg:col-span-6 lg:col-start-7">
          <dl className="border-t border-line">
            {rows.map(([k, v]) => (
              <div key={k} className="grid gap-2 border-b border-line py-5 sm:grid-cols-[12rem_1fr] sm:gap-6">
                <dt className="type-label text-fog">{k}</dt>
                <dd className="m-0 text-paper/90">{v}</dd>
              </div>
            ))}
          </dl>
          {!showParticulars ? (
            <p className="type-label mt-6 text-steel">Further registration particulars will be published once verified.</p>
          ) : null}
        </Reveal>
      </div>
    </Section>
  );
}

export default function About() {
  return (
    <Page route="/about">
      <PageHero
        index="00"
        label={about.hero.label}
        lines={about.hero.lines}
        meta={company.legalName}
        aside={
          <div className="mx-auto w-[min(62vw,20rem)] lg:w-full lg:max-w-[24rem]">
            <EmblemSlot id="about-emblem" />
            <p className="type-label mt-4 text-center text-steel">{company.positioning.join(' ')}</p>
          </div>
        }
      />
      <Background />
      <MissionVision />
      <Values />
      <Approach />
      <HomeWhy index="06" label={about.why.label} lines={about.why.lines} theme="light" orbs="light" />
      <CompanyInformation />
      <ContactCTA index="08" />
    </Page>
  );
}
