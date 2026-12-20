import Reveal from '../motion/Reveal.jsx';
import Section from '../ui/Section.jsx';
import Heading from '../ui/Heading.jsx';
import TextLink from '../ui/TextLink.jsx';
import CameraSlot from './CameraSlot.jsx';
import { home } from '../../content/pages.js';
import { company } from '../../content/company.js';
import { STATEMENT_CAMERA } from '../../three/cameraPoses.js';

/**
 * The company in one statement and one sentence (who and where; the hero has
 * already named the systems, the About page has the full introduction). On
 * desktop the camera travels here and turns toward the text.
 */
export default function HomeStatement() {
  const s = home.statement;
  return (
    <Section theme="dark" orbs="statement" className="py-section" aria-labelledby="statement-title">
      <div className="shell grid grid-cols-1 gap-y-8 lg:grid-cols-12 lg:items-center lg:gap-x-6">
        <div className="hidden lg:col-span-4 lg:block">
          <CameraSlot id="home-statement" options={STATEMENT_CAMERA} />
        </div>
        <div className="lg:col-span-7 lg:col-start-6">
          <Heading id="statement-title" text={s.title} size="lg" className="md:max-w-[22ch]" />
          <Reveal className="mt-8 max-w-[36rem] md:mt-10">
            <p className="text-lede text-slate-300 text-pretty">{company.summary}</p>
            <TextLink to={s.link.to} className="mt-6">
              {s.link.label}
            </TextLink>
          </Reveal>
        </div>
      </div>
    </Section>
  );
}
