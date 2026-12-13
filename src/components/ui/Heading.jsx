import MaskLines from '../motion/MaskLines.jsx';
import AccentText from './AccentText.jsx';

const SIZES = {
  xl: 'text-heading-xl',
  lg: 'text-heading-lg',
  md: 'text-heading-md',
  sm: 'text-heading-sm',
};

/**
 * Sentence-case section heading (`.type-heading`, balanced line breaks).
 * The text slides up from behind a mask when it enters the viewport; the
 * browser chooses the line breaks, so nothing is forced on narrow screens.
 * Pass `lines` only where a deliberate break matters on every width.
 */
export default function Heading({ as = 'h2', text, lines, size = 'lg', className = '', ...rest }) {
  const content = (lines || [text]).map((line, i) => <AccentText key={i} text={line} />);
  return <MaskLines as={as} lines={content} className={`type-heading ${SIZES[size] || size} ${className}`} {...rest} />;
}
