import Logo from '../brand/Logo.jsx';
import { TransitionLink } from '../motion/PageTransition.jsx';
import TextLink from '../ui/TextLink.jsx';
import { footerNav } from '../../content/navigation.js';
import { company } from '../../content/company.js';
import { footer as copy } from '../../content/pages.js';
import { photos } from '../../content/photography.js';
import { scrollToTop } from '../motion/SmoothScroll.jsx';

// Photographs whose licence requires a visible credit (src/content/photography.js).
// None does today (Unsplash License); the line appears automatically when one is added.
const credits = Object.entries(photos)
  .filter(([, p]) => p?.attributionRequired === true)
  .map(([id, p]) => ({ id, ...p }));

function ExternalLink({ href, children }) {
  if (!href) return children;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="underline decoration-current/40 underline-offset-2 transition-colors hover:text-link">
      {children}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}

/**
 * Footer in three groups (the company, the pages, the registered office) over a
 * single legal line. Phones stack them in that order.
 */
export default function Footer() {
  const year = new Date().getFullYear();
  const tagline = company.taglines?.secondary || company.tagline;
  const office = company.registeredOffice;
  return (
    <footer data-theme="dark" data-stage-cover="" className="relative z-[1] bg-navy-975 text-paper">
      <div className="shell pt-14 md:pt-20">
        <div className="grid gap-y-10 md:grid-cols-12 md:gap-x-6">
          <div className="md:col-span-12 lg:col-span-5">
            <Logo variant="on-dark" className="h-11 w-auto" title={company.displayName} />
            <p className="mt-6 font-medium text-paper">{tagline}</p>
            <p className="mt-2 max-w-[26rem] text-small text-slate-300">{copy.summary}</p>
          </div>

          {footerNav.map((group) => (
            <nav key={group.id} aria-label={group.title} className="md:col-span-5 lg:col-span-3">
              <h2 className="type-kicker text-slate-300">{group.title}</h2>
              <ul className="mt-3 grid grid-cols-2 gap-x-6 md:grid-cols-1">
                {group.links.map((l) => (
                  <li key={l.to}>
                    <TransitionLink to={l.to} className="inline-flex min-h-10 items-center text-[0.9375rem] text-paper transition-colors duration-300 hover:text-link">
                      {l.label}
                    </TransitionLink>
                  </li>
                ))}
              </ul>
            </nav>
          ))}

          <div className="md:col-span-7 lg:col-span-4">
            <h2 className="type-kicker text-slate-300">{copy.office}</h2>
            <address className="mt-4 text-small not-italic leading-relaxed text-slate-300">
              {office.lines.map((line) => (
                <span key={line} className="block">
                  {line}
                </span>
              ))}
            </address>
            <TextLink href={office.mapUrl} external className="mt-3">
              {copy.map}
            </TextLink>
          </div>
        </div>

        <div className="mt-12 flex flex-wrap items-center justify-between gap-x-8 gap-y-3 border-t border-line py-6 md:mt-16">
          <p className="text-small text-muted">
            © {year} {company.legalName}
          </p>
          {credits.length ? (
            <p className="text-small text-muted">
              Photographs:{' '}
              {credits.map((p, i) => (
                <span key={p.id}>
                  {i > 0 ? '; ' : null}
                  <ExternalLink href={p.credit?.url || p.sourceUrl}>{p.credit?.name || p.source}</ExternalLink>
                  {p.source ? `, ${p.source}` : null}
                  {p.licence ? (
                    <>
                      {' ('}
                      <ExternalLink href={p.licenceUrl}>{p.licence}</ExternalLink>
                      {')'}
                    </>
                  ) : null}
                </span>
              ))}
            </p>
          ) : null}
          <button
            type="button"
            onClick={() => scrollToTop({ immediate: false })}
            className="inline-flex min-h-11 items-center whitespace-nowrap text-small font-semibold text-paper underline decoration-paper/40 underline-offset-4 transition-colors duration-300 hover:text-link hover:decoration-current"
          >
            {copy.top}
          </button>
        </div>
      </div>
    </footer>
  );
}
