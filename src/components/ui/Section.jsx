/**
 * Page section with a theme contract shared by the header, the cursor and the
 * WebGL stage:
 *   theme 'dark'  transparent over the navy page, orbs visible
 *   theme 'light' frosted off-white surface, orbs show through as soft shapes
 *   theme 'ink'   opaque navy-900 band; pauses WebGL when it fills the viewport
 * `orbs` names the orb layout preset (src/three/orbPresets.js).
 */
export default function Section({ as: Tag = 'section', theme = 'dark', orbs, className = '', children, ...rest }) {
  const surface = theme === 'light' ? 'surface-light' : theme === 'ink' ? 'bg-navy-900' : '';
  return (
    <Tag
      data-theme={theme === 'light' ? 'light' : 'dark'}
      data-orbs={orbs}
      data-stage-cover={theme === 'ink' ? '' : undefined}
      className={`relative ${surface} ${className}`}
      {...rest}
    >
      {children}
    </Tag>
  );
}
