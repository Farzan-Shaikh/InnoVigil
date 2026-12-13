import { Fragment } from 'react';
import { parseMarkup } from '../../lib/binary.js';

// Hyphenated compounds ("long-term", "AI-based") stay on one line in headings.
const HYPHENATED = /(\S+-\S+)/;

/** Plain text in which hyphenated compounds never break across lines. */
export function NoBreakHyphens({ text }) {
  const parts = String(text ?? '').split(HYPHENATED);
  if (parts.length === 1) return parts[0];
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <span key={i} className="whitespace-nowrap">
        {part}
      </span>
    ) : (
      <Fragment key={i}>{part}</Fragment>
    ),
  );
}

/**
 * Renders display copy that marks an accent with `*word*` (the same markup as
 * BinaryReveal), for headings that are revealed without binary decoding.
 */
export default function AccentText({ text, accentClassName = 'text-accent' }) {
  return parseMarkup(text).map((seg, i) =>
    seg.accent ? (
      <span key={i} className={accentClassName}>
        <NoBreakHyphens text={seg.text} />
      </span>
    ) : (
      <NoBreakHyphens key={i} text={seg.text} />
    ),
  );
}
