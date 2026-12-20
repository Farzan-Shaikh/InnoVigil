import { TransitionLink } from '../motion/PageTransition.jsx';

/*
 * Rectangular call to action: centred label, balanced padding, 48 px tall.
 *   primary    gold fill, navy text, champagne hover
 *   secondary  outline: paper on dark sections, ink on light ones
 * Disabled (`disabled` or `aria-disabled`) keeps readable text on a muted fill.
 * Renders a route link (to), an anchor (href) or a button.
 */
const LOOKS = {
  primary:
    'bg-gold-500 text-navy-950 hover:bg-gold-300 ' +
    'disabled:bg-navy-800 disabled:text-slate-300 aria-disabled:bg-navy-800 aria-disabled:text-slate-300 aria-disabled:hover:bg-navy-800 ' +
    'light:disabled:bg-paper-200 light:disabled:text-slate-600 light:aria-disabled:bg-paper-200 light:aria-disabled:text-slate-600 light:aria-disabled:hover:bg-paper-200',
  secondary:
    'border border-paper/50 text-paper hover:border-paper hover:bg-paper/[0.06] ' +
    'light:border-ink/45 light:text-ink light:hover:border-ink light:hover:bg-ink/[0.04] ' +
    'disabled:opacity-60 aria-disabled:opacity-60',
};
export default function Button({ to, href, variant = 'primary', children, className = '', disabled, ...rest }) {
  const look = LOOKS[variant] || LOOKS.primary;
  const cls =
    'inline-flex min-h-12 items-center justify-center px-7 py-3 text-center text-[0.9375rem] font-semibold leading-tight ' +
    'transition-colors duration-300 disabled:cursor-not-allowed aria-disabled:cursor-not-allowed ' +
    `${look} ${className}`;
  if (to) {
    return (
      <TransitionLink to={to} className={cls} {...rest}>
        {children}
      </TransitionLink>
    );
  }
  if (href) {
    return (
      <a href={href} className={cls} {...rest}>
        {children}
      </a>
    );
  }
  return (
    <button type="button" className={cls} disabled={disabled} {...rest}>
      {children}
    </button>
  );
}
