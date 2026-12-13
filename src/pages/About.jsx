import Page from "../components/layout/Page.jsx";
import PageHero from "../components/ui/PageHero.jsx";
import Section from "../components/ui/Section.jsx";
import Heading from "../components/ui/Heading.jsx";
import { NoBreakHyphens } from "../components/ui/AccentText.jsx";
import EmblemSlot from "../components/ui/EmblemSlot.jsx";
import ContactCTA from "../components/ui/ContactCTA.jsx";
import ArrowLink from "../components/ui/ArrowLink.jsx";
import Photo from "../components/ui/Photo.jsx";
import Reveal from "../components/motion/Reveal.jsx";
import HomeWhy from "../components/home/HomeWhy.jsx";
import { about } from "../content/pages.js";
import { company } from "../content/company.js";
import { publication } from "../content/publication.js";
import { featurePhotos } from "../content/photography.js";

// Five of the twelve columns on desktop (max 40rem inside the 1680 px shell); 36rem on tablets;
// on phones the shell width, 100vw less two gutters of 0.8rem + 2.2vw.
const FIVE_COLUMNS =
  "(min-width: 1680px) 40rem, (min-width: 1024px) 38vw, (min-width: 768px) 36rem, calc(95.6vw - 1.6rem)";

/**
 * Editorial split: the heading on the left with the city photograph below it,
 * the company introduction on the right. Phones read heading, text, photograph.
 */
function Background() {
  const s = about.background;
  return (
    <Section
      theme="light"
      orbs="light"
      className="py-section"
      aria-labelledby="about-background"
    >
      <div className="shell grid gap-y-10 lg:grid-cols-12 lg:gap-x-6 lg:gap-y-12">
        <div className="lg:col-span-6">
          <Heading
            id="about-background"
            text={s.title}
            className="md:max-w-[20ch]"
          />
        </div>
        <div className="space-y-6 lg:col-span-5 lg:col-start-8 lg:row-span-2 lg:pt-3">
          <Reveal>
            <p className="max-w-[38rem] text-lede text-ink text-pretty">
              {company.introduction}
            </p>
          </Reveal>
          {/* background[0] restates the introduction above; the founding paragraph follows it. */}
          {company.background.slice(1).map((p, i) => (
            <Reveal key={i} delay={0.06 * (i + 1)}>
              <p className="max-w-[38rem] text-muted text-pretty">{p}</p>
            </Reveal>
          ))}
          <Reveal delay={0.18}>
            <ArrowLink to={s.link.to}>{s.link.label}</ArrowLink>
          </Reveal>
        </div>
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

/** Mission and vision side by side, divided by a single gold hairline on desktop. */
function MissionVision() {
  const rows = [
    { key: "mission", title: about.mission.title, text: company.mission },
    { key: "vision", title: about.vision.title, text: company.vision },
  ];
  return (
    <Section
      theme="dark"
      orbs="statement"
      className="py-section"
      aria-label="Mission and vision"
    >
      <div className="shell grid gap-y-14 lg:grid-cols-2 lg:gap-x-0">
        {rows.map((row, i) => (
          <Reveal
            as="article"
            key={row.key}
            delay={0.08 * i}
            aria-labelledby={`about-${row.key}`}
            className={`border-t border-line pt-6 lg:border-t-0 lg:pt-0 ${i === 0 ? "lg:pr-14" : "lg:border-l lg:border-gold-500/55 lg:pl-14"}`}
          >
            <h2 id={`about-${row.key}`} className="type-kicker text-slate-300">
              {row.title}
            </h2>
            <p className="mt-6 max-w-[34rem] text-[clamp(1.35rem,1.05rem+1.25vw,2.2rem)] font-[450] leading-[1.28] tracking-[-0.012em] text-paper text-pretty">
              <NoBreakHyphens text={row.text} />
            </p>
          </Reveal>
        ))}
      </div>
    </Section>
  );
}

/** Core values: a two-column definition grid, no numbering. */
function Values() {
  const s = about.values;
  return (
    <Section
      theme="light"
      orbs="light"
      className="py-section"
      aria-labelledby="about-values"
    >
      <div className="shell grid gap-y-12 lg:grid-cols-12 lg:gap-x-6">
        <div className="lg:col-span-4">
          <Heading
            id="about-values"
            text={s.title}
            className="md:max-w-[12ch]"
          />
        </div>
        <ul className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:col-span-7 lg:col-start-6 lg:gap-y-12">
          {company.coreValues.map((v, i) => (
            <Reveal
              as="li"
              key={v.id}
              delay={0.05 * (i % 2)}
              className="border-t border-line-ink-strong pt-5"
            >
              <h3 className="type-heading text-heading-sm text-ink">
                {v.title}
              </h3>
              <p className="mt-2.5 max-w-[30rem] text-small text-muted">
                {v.description}
              </p>
            </Reveal>
          ))}
        </ul>
      </div>
    </Section>
  );
}

/**
 * Business approach: the single-partner model in words, then the activities
 * one team coordinates, as a sequence that wraps on narrow screens. (The Home
 * page shows the four phases; this shows what the accountability covers.)
 * Desktop: words and sequence on the left, a portrait photograph on the right.
 * Phones keep the sequence with the statement and show the photograph last.
 */
function Approach() {
  const s = about.approach;
  return (
    <Section
      theme="dark"
      orbs="split"
      className="py-section"
      aria-labelledby="about-approach"
    >
      <div className="shell grid gap-y-10 lg:grid-cols-12 lg:gap-x-6">
        <div className="lg:col-span-6">
          <Heading
            id="about-approach"
            text={s.title}
            className="md:max-w-[20ch]"
          />
        </div>
        <Reveal className="lg:col-span-6 lg:row-start-2">
          <p className="max-w-[38rem] text-lede text-slate-300 text-pretty">
            {company.approachStatement}
          </p>
          <ArrowLink to={s.link.to} className="mt-8">
            {s.link.label}
          </ArrowLink>
        </Reveal>
        {/* The connector sits before each step, so a wrapped row never ends on a dangling line. */}
        <Reveal
          as="ol"
          aria-label="Coordinated by one team"
          className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-3 md:mt-10 lg:col-span-7 lg:row-start-3 lg:mt-6 lg:self-end"
        >
          {s.steps.map((step, i) => (
            <li key={step} className="flex items-center gap-3">
              {i > 0 ? (
                <span
                  aria-hidden="true"
                  className="block h-px w-4 bg-slate-400 md:w-8"
                />
              ) : null}
              <span className="inline-flex min-h-11 items-center border border-line-strong px-4 text-[0.9375rem] font-medium text-paper md:min-h-12 md:px-5 md:text-base">
                {step}
              </span>
            </li>
          ))}
        </Reveal>
        <Photo
          id={featurePhotos.aboutApproach}
          aspect="3/2"
          className="mt-4 md:mt-10 md:max-w-[36rem] lg:col-span-5 lg:col-start-8 lg:row-span-3 lg:row-start-1 lg:mt-0 lg:aspect-[4/5] lg:max-w-none lg:self-start"
          sizes={FIVE_COLUMNS}
        />
      </div>
    </Section>
  );
}

function CompanyInformation() {
  const s = about.registration;
  const showParticulars =
    publication.flags.showRegistrationParticulars &&
    company.registration.verified;
  const rows = [
    ["Registered name", company.legalName],
    ["Registered office", company.registeredOffice.lines.join(", ")],
    ["Directors", company.registration.directors.join(" and ")],
    ...(showParticulars
      ? [
          ["CIN", company.registration.cin],
          ["Incorporated", company.registration.incorporationDateLabel],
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
              <div
                key={k}
                className="grid gap-1.5 border-b border-line py-5 sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-6"
              >
                <dt className="type-kicker pt-0.5 text-slate-300">{k}</dt>
                <dd className="m-0 text-paper">{v}</dd>
              </div>
            ))}
          </dl>
          {!showParticulars ? (
            <p className="mt-5 text-small text-muted">{s.pending}</p>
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
      <Background />
      <MissionVision />
      <Values />
      <Approach />
      <HomeWhy title={about.why.title} theme="light" orbs="light" />
      <CompanyInformation />
      <ContactCTA />
    </Page>
  );
}
