import Reveal from '../motion/Reveal.jsx';
import Section from '../ui/Section.jsx';
import Heading from '../ui/Heading.jsx';
import ArrowLink from '../ui/ArrowLink.jsx';
import CameraSlot from './CameraSlot.jsx';
import { home } from '../../content/pages.js';
import { company } from '../../content/company.js';

/** What the company does, in plain words. On desktop the camera travels here and turns toward the text. */
export default function HomeStatement() {
  const s = home.statement;
  return (
    <Section theme="dark" orbs="statement" className="py-section" aria-labelledby="statement-title">
      <div className="shell grid grid-cols-1 gap-y-10 lg:grid-cols-12 lg:gap-x-6">
        <div className="hidden lg:col-span-4 lg:block">
          <CameraSlot id="home-statement" options={{ yaw: -0.75, pitch: -0.08, fill: 0.88, light: 0.85 }} className="mt-10" />
        </div>
        <div className="lg:col-span-7 lg:col-start-6">
          <Heading id="statement-title" text={s.title} size="lg" className="md:max-w-[22ch]" />
          <Reveal className="mt-10 max-w-[40rem] md:mt-12">
            {/* What the company is and what it brings together, in two sentences (the About page has the full introduction). */}
            <p className="text-lede text-slate-300 text-pretty">{company.background[0]}</p>
            <ArrowLink to={s.link.to} className="mt-8">
              {s.link.label}
            </ArrowLink>
          </Reveal>
        </div>
      </div>
    </Section>
  );
}
