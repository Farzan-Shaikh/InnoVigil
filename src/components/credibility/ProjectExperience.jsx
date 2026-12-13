import Reveal from '../motion/Reveal.jsx';
import Section from '../ui/Section.jsx';
import Heading from '../ui/Heading.jsx';
import { sentenceCase } from '../ui/sentenceCase.js';
import { ATTRIBUTION_LABELS, projectExperience, publishedProjects } from '../../content/projects.js';
import { industries } from '../../content/industries.js';
import { solutions } from '../../content/solutions.js';

const industryTitle = Object.fromEntries(industries.map((i) => [i.id, sentenceCase(i.title)]));
const solutionTitle = Object.fromEntries(solutions.map((s) => [s.id, sentenceCase(s.title)]));
const monthYear = new Intl.DateTimeFormat('en-IN', { month: 'short', year: 'numeric', timeZone: 'UTC' });

function formatMonth(value) {
  if (!value) return null;
  const [y, m] = String(value).split('-').map(Number);
  if (!y) return null;
  return monthYear.format(new Date(Date.UTC(y, (m || 1) - 1, 1)));
}

function period(p) {
  const start = formatMonth(p?.start);
  const end = formatMonth(p?.end);
  if (start && end) return start === end ? start : `${start} to ${end}`;
  return start || end || null;
}

/** One project. The attribution line says whose experience it is before anything else. */
function Project({ entry }) {
  const attribution = ATTRIBUTION_LABELS[entry.attribution];
  const previous = entry.attribution === 'founders-previous';
  const meta = [entry.organisation, entry.location, period(entry.period)].filter(Boolean);
  const rows = [
    ['Sector', industryTitle[entry.industry]],
    ['Solutions', (entry.solutions || []).map((id) => solutionTitle[id]).filter(Boolean).join(', ')],
    ['Work performed', (entry.workPerformed || []).join(', ')],
  ].filter(([, v]) => v);
  const photos = Array.isArray(entry.photos) ? entry.photos.filter((p) => p?.src) : [];

  return (
    <Reveal as="article" aria-labelledby={`project-${entry.id}`} className="grid gap-y-8 border-t border-line pt-8 lg:grid-cols-12 lg:gap-x-6 light:border-line-ink-strong">
      <div className="lg:col-span-6">
        <p
          className={`inline-flex items-center border px-3 py-1.5 text-small font-semibold ${
            previous ? 'border-line-strong text-slate-300 light:border-line-ink-strong light:text-muted' : 'border-gold-500 text-paper light:border-gold-600 light:text-ink'
          }`}
        >
          {attribution}
        </p>
        <h3 id={`project-${entry.id}`} className="type-heading mt-5 text-heading-md">
          {entry.title}
        </h3>
        {meta.length ? <p className="mt-2 text-small text-muted">{meta.join(' · ')}</p> : null}
        {entry.description ? <p className="mt-5 max-w-[38rem] text-pretty">{entry.description}</p> : null}
        {rows.length ? (
          <dl className="mt-6 grid gap-y-3">
            {rows.map(([k, v]) => (
              <div key={k} className="grid gap-1 sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-4">
                <dt className="type-kicker pt-0.5 text-muted">{k}</dt>
                <dd className="m-0 text-small">{v}</dd>
              </div>
            ))}
          </dl>
        ) : null}
      </div>
      {photos.length ? (
        <div className={`grid gap-4 lg:col-span-5 lg:col-start-8 ${photos.length > 1 ? 'sm:grid-cols-2' : ''}`}>
          {photos.map((photo) => (
            <figure key={photo.src} className="m-0">
              <img
                src={photo.src}
                width={photo.width}
                height={photo.height}
                alt={photo.alt || ''}
                loading="lazy"
                decoding="async"
                className="aspect-[4/3] h-auto w-full object-cover"
              />
              {photo.credit ? <figcaption className="mt-2 text-small text-muted">Photo: {photo.credit}</figcaption> : null}
            </figure>
          ))}
        </div>
      ) : null}
    </Reveal>
  );
}

/**
 * Project experience, published only with evidence and each organisation's
 * permission (publishedProjects). Every entry states whether the work was
 * delivered by InnoVigil or comes from the founders' previous experience.
 * Photographs come only from the entry itself. Renders nothing until an entry
 * is published, so production shows no empty section.
 */
export default function ProjectExperience({ collection = projectExperience, theme = 'dark', orbs = 'quiet', id = 'project-experience-title' }) {
  const entries = publishedProjects(collection);
  if (!entries.length) return null;
  return (
    <Section theme={theme} orbs={orbs} className="py-section" aria-labelledby={id} data-section="project-experience">
      <div className="shell">
        <div className="grid gap-y-6 lg:grid-cols-12 lg:gap-x-6">
          <Heading id={id} text={collection.heading} className="md:max-w-[20ch] lg:col-span-6" />
          {collection.intro ? (
            <Reveal className="lg:col-span-5 lg:col-start-8 lg:self-end">
              <p className="max-w-[34rem] text-muted text-pretty">{collection.intro}</p>
            </Reveal>
          ) : null}
        </div>
        <div className="mt-14 space-y-14 md:mt-16 md:space-y-20">
          {entries.map((entry) => (
            <Project key={entry.id} entry={entry} />
          ))}
        </div>
      </div>
    </Section>
  );
}
