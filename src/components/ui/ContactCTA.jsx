import BinaryReveal from '../motion/BinaryReveal.jsx';
import Reveal from '../motion/Reveal.jsx';
import Section from './Section.jsx';
import Label from './Label.jsx';
import Button from './Button.jsx';
import { contactCta } from '../../content/pages.js';
import { company } from '../../content/company.js';

/** Closing call to action shared by the content pages. */
export default function ContactCTA({ index }) {
  return (
    <Section theme="dark" orbs="finale" className="py-section" aria-labelledby="cta-title">
      <div className="shell">
        <Label index={index} dot>
          {contactCta.label}
        </Label>
        <h2 id="cta-title" className="mt-10">
          <BinaryReveal
            lines={contactCta.lines}
            className="type-display text-display-2xl"
            accentClassName="text-signal"
            stagger={34}
            scramble={360}
          />
        </h2>
        <div className="mt-12 grid gap-8 md:mt-16 md:grid-cols-12 md:items-end md:gap-6">
          <Reveal className="md:col-span-5">
            <p className="text-lede text-paper/75 text-pretty">{contactCta.text}</p>
          </Reveal>
          <Reveal className="md:col-span-4 md:col-start-9 md:justify-self-end" delay={0.1}>
            <Button to={contactCta.cta.to} className="min-w-[16rem]">
              {contactCta.cta.label}
            </Button>
            <p className="type-label mt-4 text-steel">
              {company.registeredOffice.city}, {company.registeredOffice.region}
            </p>
          </Reveal>
        </div>
      </div>
    </Section>
  );
}
