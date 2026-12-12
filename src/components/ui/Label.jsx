/**
 * Technical mono label, e.g. "[ 02 ] Solutions". The index is optional.
 * tone: 'muted' (fog/steel) | 'signal' (red) | 'inherit'
 */
export default function Label({
  as: Tag = "p",
  index,
  children,
  tone = "muted",
  dot = false,
  className = "",
}) {
  const color =
    tone === "signal"
      ? "text-signal"
      : tone === "inherit"
        ? ""
        : "text-fog light:text-steel";
  return (
    <Tag className={`type-label flex items-center gap-3 ${color} ${className}`}>
      {dot ? (
        <span
          aria-hidden="true"
          className="inline-block size-1.5 shrink-0 bg-signal"
        />
      ) : null}
      {index ? (
        <span
          aria-hidden="true"
          className="shrink-0 whitespace-nowrap tabular-nums"
        >
          [ {index} ]
        </span>
      ) : null}
      <span>{children}</span>
    </Tag>
  );
}
