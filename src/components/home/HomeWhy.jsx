import BinaryReveal from '../motion/BinaryReveal.jsx';
import Reveal from '../motion/Reveal.jsx';
import Section from '../ui/Section.jsx';
import Label from '../ui/Label.jsx';
import { company } from '../../content/company.js';

/** Six reasons, set as a hairline Swiss grid. */
export default function HomeWhy({ index = '06', label, lines, theme = 'dark', orbs = 'quiet' }) {
  return (
    <Section theme={theme} orbs={orbs} className="py-section" aria-labelledby={`why-${index}`}>
      <div className="shell">
        <Label index={index}>{label}</Label>
        <h2 id={`why-${index}`} className="mt-8 max-w-5xl">
          <BinaryReveal lines={lines} className="type-display text-display-lg" accentClassName="text-signal" />
        </h2>
        <ol className="mt-16 grid border-l border-t border-line sm:grid-cols-2 md:mt-24 lg:grid-cols-3 light:border-line-ink-strong">
          {company.whyInnoVigil.map((item, i) => (
            <Reveal
              as="li"
              key={item.id}
              delay={(i % 3) * 0.08}
              className="group relative border-b border-r border-line p-6 transition-colors duration-500 hover:bg-paper/[0.03] md:p-8 lg:min-h-[19rem] light:border-line-ink-strong light:hover:bg-ink-950/[0.03]"
            >
              <span className="type-label text-signal tabular-nums">{String(i + 1).padStart(2, '0')}</span>
              <h3 className="type-display mt-10 text-display-sm md:mt-16">{item.title}</h3>
              <p className="mt-4 text-small text-current/70">{item.description}</p>
              <span
                aria-hidden="true"
                className="absolute left-0 top-0 h-px w-full origin-left scale-x-0 bg-signal transition-transform duration-700 ease-[var(--ease-out-expo)] group-hover:scale-x-100"
              />
            </Reveal>
          ))}
        </ol>
      </div>
    </Section>
  );
}
