import { TransitionLink } from '../motion/PageTransition.jsx';

/**
 * Secondary text link: the label over a short, crisp underline that extends to
 * the full label width on hover and keyboard focus, where the text also takes
 * the themed link colour (blue). No icon. At least 44 px tall.
 * External links (href + external) open in a new tab and say so to screen
 * readers; internal links (to) use the route transition.
 */
export default function TextLink({ to, href, children, className = '', external = false, ...rest }) {
  const inner = (
    <span className="relative inline-block pb-1.5">
      {children}
      <span
        aria-hidden="true"
        data-underline=""
        className="absolute bottom-0 left-0 h-px w-full origin-left scale-x-[0.35] bg-current transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:scale-x-100 group-focus-visible:scale-x-100 motion-reduce:transition-none"
      />
    </span>
  );
  const cls = `group inline-flex min-h-11 items-center text-[0.9375rem] font-semibold transition-colors duration-300 hover:text-link focus-visible:text-link ${className}`;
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
