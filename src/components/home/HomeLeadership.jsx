import BinaryReveal from '../motion/BinaryReveal.jsx';
import Reveal from '../motion/Reveal.jsx';
import Section from '../ui/Section.jsx';
import Label from '../ui/Label.jsx';
import ArrowLink from '../ui/ArrowLink.jsx';
import Portrait from '../ui/Portrait.jsx';
import { leaders } from '../../content/leadership.js';
import { home } from '../../content/pages.js';
import { company } from '../../content/company.js';

/** Founders introduction: asymmetric editorial pairing of the two portraits. */
export default function HomeLeadership() {
  const s = home.leadership;
  const [first, second] = leaders;
  return (
    <Section theme="light" orbs="light" className="py-section" aria-labelledby="leadership-title">
      <div className="shell grid gap-y-14 lg:grid-cols-12 lg:gap-x-6">
        <div className="lg:col-span-5">
          <Label index="05">{s.label}</Label>
          <h2 id="leadership-title" className="mt-8">
            {/* Sized to the 5-column measure: "EXPERIENCE." is a long single word. */}
            <BinaryReveal
              lines={s.lines}
              className="type-display text-display-lg lg:text-[clamp(2.4rem,4.1vw,4.8rem)]"
              accentClassName="text-signal"
            />
          </h2>
          <Reveal className="mt-10 max-w-md">
            <p className="text-ink-950/75 text-pretty">{company.background[1]}</p>
            <ArrowLink to={s.link.to} className="mt-8">
              {s.link.label}
            </ArrowLink>
          </Reveal>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:col-span-7">
          {[first, second].map((leader, i) => (
            <figure key={leader.id} className={`m-0 ${i === 1 ? 'mt-16 sm:mt-28' : ''}`}>
              <Portrait portrait={leader.portrait} sizes="(min-width: 1024px) 28vw, 50vw" />
              <figcaption className="mt-5 border-t border-line-ink-strong pt-4">
                <p className="type-display text-[clamp(1.05rem,1.6vw,1.6rem)] leading-tight">{leader.name}</p>
                <p className="type-label mt-2 text-steel">{leader.role}</p>
                <p className="type-label mt-1 text-steel">{leader.department}</p>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </Section>
  );
}
