import MaskLines from '../motion/MaskLines.jsx';
import Reveal from '../motion/Reveal.jsx';
import Section from './Section.jsx';
import Button from './Button.jsx';
import AccentText from './AccentText.jsx';
import { contactCta } from '../../content/pages.js';

/** Closing call to action shared by the content pages (uppercase display, revealed from a mask). */
export default function ContactCTA() {
  return (
    <Section theme="dark" orbs="finale" className="py-section" aria-labelledby="cta-title">
      <div className="shell">
        <MaskLines
          as="h2"
          id="cta-title"
          lines={contactCta.lines.map((line) => (
            <AccentText key={line} text={line} />
          ))}
          // Sized so "WHAT MATTERS." (the longest line) fits the shell at every width: two lines everywhere.
          className="type-display text-[clamp(2.2rem,11vw_-_0.25rem,11.5rem)] leading-[0.9]"
          stagger={0.09}
        />
        <div className="mt-12 grid gap-8 md:mt-16 md:grid-cols-12 md:items-end md:gap-6">
          <Reveal className="md:col-span-6">
            <p className="max-w-[34rem] text-lede text-slate-300 text-pretty">{contactCta.text}</p>
          </Reveal>
          <Reveal className="md:col-span-5 md:col-start-8 md:justify-self-end" delay={0.1}>
            <Button to={contactCta.cta.to} className="min-w-[16rem]">
              {contactCta.cta.label}
            </Button>
          </Reveal>
        </div>
      </div>
    </Section>
  );
}
