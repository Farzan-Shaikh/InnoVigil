import { TransitionLink } from '../motion/PageTransition.jsx';

export function Arrow({ className = '' }) {
  return (
    <svg viewBox="0 0 20 12" aria-hidden="true" className={`h-[0.7em] w-auto ${className}`} fill="none" stroke="currentColor" strokeWidth="1.4">
      <path d="M0 6h18M13 1l5 5-5 5" />
    </svg>
  );
}

/**
 * Restrained text link with an arrow and an underline that draws on hover.
 * Hover and keyboard focus switch to the themed link colour (blue).
 * External links (href) open natively; internal links (to) use route transitions.
 */
export default function ArrowLink({ to, href, children, className = '', external = false, ...rest }) {
  const inner = (
    <>
      <span className="relative">
        {children}
        <span
          aria-hidden="true"
          className="absolute -bottom-1 left-0 h-px w-full origin-left scale-x-[0.35] bg-current transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:scale-x-100 group-focus-visible:scale-x-100"
        />
      </span>
      <Arrow className="shrink-0 transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:translate-x-1" />
    </>
  );
  const cls = `group inline-flex min-h-11 items-center gap-3 text-[0.9375rem] font-semibold tracking-[0.005em] transition-colors duration-300 hover:text-link focus-visible:text-link ${className}`;
  if (href) {
    return (
      <a href={href} className={cls} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})} {...rest}>
        {inner}
        {external ? <span className="sr-only"> (opens in a new tab)</span> : null}
      </a>
    );
  }
  return (
    <TransitionLink to={to} className={cls} {...rest}>
      {inner}
    </TransitionLink>
  );
}
