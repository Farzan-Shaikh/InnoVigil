import BinaryReveal from '../motion/BinaryReveal.jsx';
import Reveal from '../motion/Reveal.jsx';
import Section from '../ui/Section.jsx';
import Label from '../ui/Label.jsx';
import ArrowLink from '../ui/ArrowLink.jsx';
import CameraSlot from './CameraSlot.jsx';
import { home } from '../../content/pages.js';
import { company } from '../../content/company.js';

/** Company statement. On desktop the camera travels here and turns toward the text. */
export default function HomeStatement() {
  const s = home.statement;
  return (
    <Section theme="dark" orbs="statement" className="py-section" aria-labelledby="statement-title">
      <div className="shell grid grid-cols-1 gap-y-10 lg:grid-cols-12 lg:gap-x-6">
        <div className="hidden lg:col-span-4 lg:block">
          <CameraSlot id="home-statement" options={{ yaw: -0.75, pitch: -0.08, fill: 0.88, light: 0.85 }} className="mt-10" />
        </div>
        <div className="lg:col-span-8 lg:col-start-5">
          <Label tone="signal">{s.tag}</Label>
          <h2 id="statement-title" className="mt-8">
            <BinaryReveal
              lines={s.lines}
              className="type-display text-display-lg"
              accentClassName="text-signal"
              stagger={18}
              scramble={300}
            />
          </h2>
          <div className="mt-12 grid gap-8 md:grid-cols-8 md:gap-6">
            <Reveal className="md:col-span-5 md:col-start-4">
              <p className="text-lede text-paper/75 text-pretty">{company.introduction}</p>
              <ArrowLink to={s.link.to} className="mt-8">
                {s.link.label}
              </ArrowLink>
            </Reveal>
          </div>
        </div>
      </div>
    </Section>
  );
}
