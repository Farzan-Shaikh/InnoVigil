import Logo from '../brand/Logo.jsx';
import { TransitionLink } from '../motion/PageTransition.jsx';
import ArrowLink, { Arrow } from '../ui/ArrowLink.jsx';
import { footerNav } from '../../content/navigation.js';
import { company } from '../../content/company.js';
import { footer as copy } from '../../content/pages.js';
import { photos } from '../../content/photography.js';
import { scrollToTop } from '../motion/SmoothScroll.jsx';

// Photographs whose licence requires a visible credit (src/content/photography.js).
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

/** Footer: logo and tagline, link groups, registered office, legal line and disclaimer. */
export default function Footer() {
  const year = new Date().getFullYear();
  const tagline = company.taglines?.secondary || company.tagline;
  return (
    <footer data-theme="dark" data-stage-cover="" className="relative z-[1] bg-navy-975 text-paper">
      <div className="shell pt-16 md:pt-24">
        <div className="grid grid-cols-2 gap-x-6 gap-y-12 md:grid-cols-12">
          <div className="col-span-2 md:col-span-12 lg:col-span-4">
            {/* The subtitle lockup needs about 120 px of height to stay legible (docs/BRAND.md). */}
            <Logo variant="on-dark" subtitle className="h-auto w-full max-w-[23rem]" title={company.displayName} />
            <p className="mt-7 text-lede font-medium text-paper">{tagline}</p>
            <p className="mt-3 max-w-[22rem] text-small text-slate-300">{copy.summary}</p>
          </div>

          {footerNav.map((group) => (
            <nav key={group.id} aria-label={group.title} className="md:col-span-3 lg:col-span-2 lg:col-start-auto">
              <h2 className="type-kicker text-slate-300">{group.title}</h2>
              <ul className="mt-4 space-y-0.5">
                {group.links.map((l) => (
                  <li key={l.to}>
                    <TransitionLink to={l.to} className="inline-flex min-h-10 items-center text-[0.9375rem] text-paper transition-colors hover:text-link">
                      {l.label}
                    </TransitionLink>
                  </li>
                ))}
              </ul>
            </nav>
          ))}

          <div className="col-span-2 md:col-span-6 lg:col-span-4">
            <h2 className="type-kicker text-slate-300">Registered office</h2>
            <address className="mt-4 text-small not-italic leading-relaxed text-paper">
              <span className="block font-semibold">{company.legalName}</span>
              {company.registeredOffice.lines.map((line) => (
                <span key={line} className="block text-slate-300">
                  {line}
                </span>
              ))}
            </address>
            <ArrowLink href={company.registeredOffice.mapUrl} external className="mt-3">
              Open in Google Maps
            </ArrowLink>
          </div>
        </div>

        <div className="mt-16 grid gap-6 border-t border-line py-8 md:mt-20 md:grid-cols-12 md:items-start md:gap-x-6">
          <p className="text-small text-muted md:col-span-4">
            © {year} {company.legalName}
          </p>
          <div className="text-small text-muted md:col-span-6">
            <p className="max-w-[34rem]">{copy.disclaimer}</p>
            {credits.length ? (
              <p className="mt-2 max-w-[40rem]">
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
          </div>
          <button
            type="button"
            onClick={() => scrollToTop({ immediate: false })}
            className="inline-flex min-h-11 items-center gap-2 justify-self-start whitespace-nowrap text-small font-semibold text-paper transition-colors hover:text-link md:col-span-2 md:justify-self-end md:-mt-3"
          >
            Back to top
            <Arrow className="-rotate-90" />
          </button>
        </div>
      </div>
    </footer>
  );
}
