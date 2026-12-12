import Logo from '../brand/Logo.jsx';
import { TransitionLink } from '../motion/PageTransition.jsx';
import ArrowLink from '../ui/ArrowLink.jsx';
import { footerNav } from '../../content/navigation.js';
import { company } from '../../content/company.js';
import { WORDMARK_VIEWBOX, wordmarkPaths } from '../../brand/emblem.js';
import { scrollToTop } from '../motion/SmoothScroll.jsx';

/** Editorial footer: index columns, registered office, oversized wordmark. */
export default function Footer() {
  const year = new Date().getFullYear();
  return (
    <footer data-theme="dark" data-stage-cover="" className="relative z-[1] overflow-hidden bg-ink-950 text-paper">
      <div className="shell pt-20 md:pt-28">
        <div className="grid grid-cols-2 gap-x-6 gap-y-12 border-t border-line pt-10 md:grid-cols-12 md:pt-14">
          <div className="col-span-2 md:col-span-4">
            <Logo variant="flat" className="h-7 w-auto" />
            <p className="type-label mt-6 text-fog">{company.tagline}</p>
            <p className="mt-6 max-w-xs text-small text-fog">
              Electronic security, surveillance and system integration. Consultation, design, installation and long-term support.
            </p>
          </div>

          {footerNav.map((group) => (
            <nav key={group.id} aria-label={group.title} className="md:col-span-2">
              <h2 className="type-label text-steel">{group.title}</h2>
              <ul className="mt-5 space-y-1">
                {group.links.map((l) => (
                  <li key={l.to}>
                    <TransitionLink
                      to={l.to}
                      className="type-nav inline-flex min-h-10 items-center text-paper/85 transition-colors hover:text-signal-ui"
                    >
                      {l.label}
                    </TransitionLink>
                  </li>
                ))}
              </ul>
            </nav>
          ))}

          <div className="col-span-2 md:col-span-4">
            <h2 className="type-label text-steel">Registered office</h2>
            <address className="mt-5 text-small not-italic leading-relaxed text-paper/85">
              {company.legalName}
              <br />
              {company.registeredOffice.lines.map((line) => (
                <span key={line} className="block">
                  {line}
                </span>
              ))}
            </address>
            <ArrowLink href={company.registeredOffice.mapUrl} external className="mt-4 text-paper">
              Open in Maps
            </ArrowLink>
          </div>
        </div>

        <div className="mt-20 md:mt-28" aria-hidden="true">
          <svg
            viewBox={`0 0 ${WORDMARK_VIEWBOX.width} ${WORDMARK_VIEWBOX.height}`}
            className="h-auto w-full text-graphite"
            fill="currentColor"
            focusable="false"
          >
            {wordmarkPaths.map((d) => (
              <path key={d} d={d} />
            ))}
          </svg>
        </div>

        <div className="flex flex-col gap-4 border-t border-line py-8 md:flex-row md:items-center md:justify-between">
          <p className="type-label text-steel">
            © {year} {company.legalName}
          </p>
          <p className="type-label text-steel">3D camera model shown for illustration only</p>
          <button
            type="button"
            onClick={() => scrollToTop({ immediate: false })}
            className="type-label inline-flex min-h-11 items-center gap-2 self-start text-fog transition-colors hover:text-signal-ui md:self-auto"
          >
            Back to top <span aria-hidden="true">↑</span>
          </button>
        </div>
      </div>
    </footer>
  );
}
