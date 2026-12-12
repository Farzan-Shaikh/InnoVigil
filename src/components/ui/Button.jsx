import { TransitionLink } from '../motion/PageTransition.jsx';
import { Arrow } from './ArrowLink.jsx';

/**
 * Rectangular call-to-action. variant 'signal' (red fill) | 'outline'.
 * Renders a route link (to), an anchor (href) or a button.
 */
export default function Button({ to, href, variant = 'signal', children, className = '', disabled, ...rest }) {
  const look =
    variant === 'signal'
      ? // signal-strong (#D1061C) keeps paper text at ≥ 5:1; #E50920 is 4.4:1 at this size.
        'bg-signal-strong text-paper hover:bg-signal-deep disabled:bg-graphite disabled:text-fog'
      : 'border border-current/40 hover:border-current disabled:opacity-50';
  const cls = `group type-nav inline-flex min-h-12 items-center justify-between gap-6 px-5 py-3 transition-colors duration-300 disabled:cursor-not-allowed ${look} ${className}`;
  const inner = (
    <>
      <span>{children}</span>
      <Arrow className="transition-transform duration-500 ease-[var(--ease-out-expo)] group-hover:translate-x-1 group-disabled:translate-x-0" />
    </>
  );
  if (to) {
    return (
      <TransitionLink to={to} className={cls} {...rest}>
        {inner}
      </TransitionLink>
    );
  }
  if (href) {
    return (
      <a href={href} className={cls} {...rest}>
        {inner}
      </a>
    );
  }
  return (
    <button type="button" className={cls} disabled={disabled} {...rest}>
      {inner}
    </button>
  );
}
