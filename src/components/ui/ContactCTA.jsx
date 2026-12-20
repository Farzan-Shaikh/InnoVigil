import MaskLines from '../motion/MaskLines.jsx';
import Reveal from '../motion/Reveal.jsx';
import Section from './Section.jsx';
import Button from './Button.jsx';
import AccentText from './AccentText.jsx';
import { contactCta } from '../../content/pages.js';

/**
 * Closing call to action shared by the content pages: the display headline on
 * the left, the invitation and the button on the right (stacked on phones).
 * Sized so "what matters." (the longest line) stays on one line from 320 px up.
 */
export default function ContactCTA() {
  return (
    <Section theme="dark" orbs="finale" className="py-[clamp(4.5rem,2.75rem+6vw,9rem)]" aria-labelledby="cta-title">
      <div className="shell grid gap-y-10 lg:grid-cols-12 lg:items-end lg:gap-x-6">
        <MaskLines
          as="h2"
          id="cta-title"
          lines={contactCta.lines.map((line) => (
            <AccentText key={line} text={line} />
          ))}
          className="type-display text-[clamp(2.35rem,1.1rem+4.6vw,6.25rem)] leading-[1.02] lg:col-span-7"
          stagger={0.09}
        />
        <Reveal className="lg:col-span-4 lg:col-start-9 lg:pb-2" delay={0.1}>
          <p className="max-w-[30rem] text-lede text-slate-300 text-pretty">{contactCta.text}</p>
          <Button to={contactCta.cta.to} className="mt-8 min-w-[15rem]">
            {contactCta.cta.label}
          </Button>
        </Reveal>
      </div>
    </Section>
  );
}
