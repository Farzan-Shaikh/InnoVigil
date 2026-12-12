/**
 * Page section with a theme contract shared by the header, the cursor and the
 * WebGL stage:
 *   theme 'dark'  transparent over the charcoal page, orbs visible
 *   theme 'light' frosted paper surface, orbs show through as soft shapes
 *   theme 'ink'   opaque deep surface; pauses WebGL when it fills the viewport
 * `orbs` names the orb layout preset (src/three/orbPresets.js).
 */
export default function Section({
  as: Tag = 'section',
  theme = 'dark',
  orbs,
  guides = false,
  className = '',
  children,
  ...rest
}) {
  const surface = theme === 'light' ? 'surface-light' : theme === 'ink' ? 'surface-ink' : '';
  return (
    <Tag
      data-theme={theme === 'light' ? 'light' : 'dark'}
      data-orbs={orbs}
      data-stage-cover={theme === 'ink' ? '' : undefined}
      className={`relative ${surface} ${guides ? 'grid-guides' : ''} ${className}`}
      {...rest}
    >
      {children}
    </Tag>
  );
}
