import Page from '../components/layout/Page.jsx';
import PageHero from '../components/ui/PageHero.jsx';
import Section from '../components/ui/Section.jsx';
import Label from '../components/ui/Label.jsx';
import Portrait from '../components/ui/Portrait.jsx';
import ContactCTA from '../components/ui/ContactCTA.jsx';
import Reveal from '../components/motion/Reveal.jsx';
import MaskLines from '../components/motion/MaskLines.jsx';
import { TransitionLink } from '../components/motion/PageTransition.jsx';
import { Arrow } from '../components/ui/ArrowLink.jsx';
import { leadershipPage } from '../content/pages.js';
import { leaders } from '../content/leadership.js';

/**
 * One founder: large editorial split. Desktop keeps the portrait sticky while
 * the biography scrolls; the second founder mirrors the first. Mobile stacks
 * portrait, name, designation and biography.
 */
function Founder({ leader, index, mirrored }) {
  const light = mirrored;
  const muted = light ? 'text-ink-950/70' : 'text-paper/75';
  const rule = light ? 'border-line-ink-strong' : 'border-line';
  return (
    <Section
      as="article"
      id={leader.id}
      theme={light ? 'light' : 'dark'}
      orbs={light ? 'light' : 'split'}
      className="py-section"
      aria-labelledby={`${leader.id}-name`}
    >
      <div className="shell grid gap-y-10 lg:grid-cols-12 lg:gap-x-6">
        <div className={`lg:col-span-5 ${mirrored ? 'lg:order-2 lg:col-start-8' : ''}`}>
          <div className="lg:sticky lg:top-[calc(var(--header-h)+2rem)]">
            <Portrait
              portrait={leader.portrait}
              sizes="(min-width: 1024px) 38vw, (min-width: 640px) 70vw, 100vw"
              className="mx-auto max-w-[34rem] lg:max-w-none"
            />
            <p className="type-label mt-4 text-steel">
              Fig. {String(index + 1).padStart(2, '0')} — {leader.name}
            </p>
          </div>
        </div>

        <div className={`lg:col-span-6 ${mirrored ? 'lg:order-1 lg:col-start-1' : 'lg:col-start-7'} lg:pt-8`}>
          <Label index={`F${index + 1}`} tone="signal">
            Founder & Director
          </Label>
          <h2 id={`${leader.id}-name`} className="mt-8">
            <MaskLines lines={leader.nameLines} className="type-display text-display-lg" stagger={0.1} />
          </h2>

          <dl className={`mt-10 grid gap-px border-y ${rule} sm:grid-cols-2`}>
            <div className="py-5 sm:pr-6">
              <dt className="type-label text-steel">Designation</dt>
              <dd className="m-0 mt-2 font-[560]">{leader.role}</dd>
            </div>
            <div className={`border-t py-5 sm:border-l sm:border-t-0 sm:pl-6 ${rule}`}>
              <dt className="type-label text-steel">Responsibilities</dt>
              <dd className="m-0 mt-2 font-[560]">{leader.department}</dd>
            </div>
          </dl>

          <Reveal className="mt-10">
            <p className={`text-lede text-pretty ${light ? 'text-ink-950' : 'text-paper'}`}>{leader.bio[0]}</p>
          </Reveal>
          <div className="mt-8 space-y-6">
            {leader.bio.slice(1).map((p, i) => (
              <Reveal key={i} delay={0.06 * i}>
                <p className={`max-w-[40rem] text-pretty ${muted}`}>{p}</p>
              </Reveal>
            ))}
          </div>

          <Reveal className={`mt-12 border-t pt-6 ${rule}`}>
            <p className="type-label text-steel">Focus areas</p>
            <ul className="mt-4 flex flex-wrap gap-2">
              {leader.focus.map((f) => (
                <li key={f} className={`type-label border px-3 py-2 ${light ? 'border-line-ink-strong text-ink-950/80' : 'border-line-strong text-paper/80'}`}>
                  {f}
                </li>
              ))}
            </ul>
            <p className="type-label mt-6 text-steel">{leader.experienceNote}</p>
          </Reveal>
        </div>
      </div>
    </Section>
  );
}

export default function Leadership() {
  const h = leadershipPage.hero;
  return (
    <Page route="/leadership">
      <PageHero
        index="00"
        label={h.label}
        lines={h.lines}
        intro={h.intro}
        orbs="statement"
        aside={
          <ol className="border-t border-line" aria-label="Founders">
            {leaders.map((l, i) => (
              <li key={l.id} className="border-b border-line">
                <TransitionLink to={`/leadership#${l.id}`} className="group flex items-baseline gap-6 py-4">
                  <span className="type-label tabular-nums text-signal">F{i + 1}</span>
                  <span className="flex-1">
                    <span className="type-nav block transition-colors group-hover:text-signal-ui">{l.name}</span>
                    <span className="type-label mt-1 block text-steel">{l.department}</span>
                  </span>
                  <Arrow className="h-3 self-center opacity-50 transition-transform duration-500 group-hover:translate-y-0.5 rotate-90" />
                </TransitionLink>
              </li>
            ))}
          </ol>
        }
      />
      {leaders.map((leader, i) => (
        <Founder key={leader.id} leader={leader} index={i} mirrored={i % 2 === 1} />
      ))}
      <ContactCTA index="03" />
    </Page>
  );
}
