import { useId, useState } from 'react';

/** The site's plus/minus mark (as on the Solutions rows): the vertical stroke folds away when open. */
export function PlusMinus({ open, className = '' }) {
  return (
    <span aria-hidden="true" data-plus-minus="" className={`relative block size-3.5 shrink-0 ${className}`}>
      <span className="absolute left-0 top-1/2 h-px w-full bg-current" />
      <span
        className={`absolute left-1/2 top-0 h-full w-px bg-current transition-transform duration-500 ease-[var(--ease-out-expo)] ${open ? 'scale-y-0' : 'scale-y-100'}`}
      />
    </span>
  );
}

/**
 * Progressive disclosure for supporting detail: a button (the summary and the
 * plus/minus mark) toggles the panel below it. The panel stays in the document
 * (inert while closed, so it is neither focusable nor read out) and opens with
 * a height transition (grid rows 0fr → 1fr). It opens downwards from a button
 * the visitor has just used, so the new content starts in view.
 *
 * Controlled with `open` + `onToggle`, otherwise uncontrolled (`defaultOpen`).
 */
export default function Disclosure({
  summary,
  children,
  open: controlled,
  defaultOpen = false,
  onToggle,
  id,
  heading: HeadingTag,
  className = '',
  buttonClassName = '',
  summaryClassName = '',
  panelClassName = '',
  markClassName = '',
}) {
  const auto = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const base = id || `disclosure-${auto}`;
  const [own, setOwn] = useState(defaultOpen);
  const open = controlled ?? own;
  const toggle = () => {
    if (controlled === undefined) setOwn(!open);
    onToggle?.(!open);
  };
  const button = (
    <button
      type="button"
      id={`${base}-button`}
      aria-expanded={open}
      aria-controls={`${base}-panel`}
      onClick={toggle}
      className={`group flex w-full items-center justify-between gap-6 text-left ${buttonClassName}`}
    >
      <span className={`min-w-0 ${summaryClassName}`}>{summary}</span>
      <PlusMinus open={open} className={markClassName} />
    </button>
  );
  return (
    <div className={className} data-disclosure="" data-open={open ? 'true' : 'false'}>
      {/* `heading` (e.g. 'h3') wraps the button, as in the WAI-ARIA accordion pattern. */}
      {HeadingTag ? <HeadingTag>{button}</HeadingTag> : button}
      <div
        id={`${base}-panel`}
        inert={!open}
        className={`grid transition-[grid-template-rows] duration-500 ease-[var(--ease-out-expo)] ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}
      >
        <div className="overflow-hidden">
          <div className={`transition-opacity duration-300 ${open ? 'opacity-100' : 'opacity-0'} ${panelClassName}`}>{children}</div>
        </div>
      </div>
    </div>
  );
}
