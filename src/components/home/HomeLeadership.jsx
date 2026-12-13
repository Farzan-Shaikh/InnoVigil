import Reveal from '../motion/Reveal.jsx';
import Section from '../ui/Section.jsx';
import Heading from '../ui/Heading.jsx';
import ArrowLink from '../ui/ArrowLink.jsx';
import Portrait from '../ui/Portrait.jsx';
import { leaders } from '../../content/leadership.js';
import { home } from '../../content/pages.js';
import { company } from '../../content/company.js';

/** The two founders, given equal weight: same portrait size, name, designation and responsibilities. */
export default function HomeLeadership() {
  const s = home.leadership;
  return (
    <Section theme="light" orbs="light" className="py-section" aria-labelledby="leadership-title">
      <div className="shell grid gap-y-12 lg:grid-cols-12 lg:gap-x-6">
        <div className="lg:col-span-5">
          <Heading id="leadership-title" text={s.title} className="md:max-w-[20ch]" />
          <Reveal className="mt-8 max-w-[34rem]">
            <p className="text-ink text-pretty">{company.background[1]}</p>
            <ArrowLink to={s.link.to} className="mt-6">
              {s.link.label}
            </ArrowLink>
          </Reveal>
        </div>

        <div className="grid grid-cols-2 gap-4 sm:gap-6 lg:col-span-6 lg:col-start-7">
          {leaders.map((leader) => (
            <figure key={leader.id} className="m-0">
              <Portrait portrait={leader.portrait} sizes="(min-width: 1024px) 24vw, 50vw" />
              <figcaption className="mt-4 border-t border-line-ink-strong pt-4">
                <p className="type-heading text-[1.0625rem] leading-snug text-ink sm:text-heading-sm">{leader.name}</p>
                <p className="mt-1.5 text-small font-semibold text-ink">{leader.role}</p>
                <p className="mt-0.5 text-small text-muted">{leader.department}</p>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </Section>
  );
}
