import CssOrbs from './CssOrbs.jsx';

/*
 * Static fallback for devices without hardware WebGL (or after a context
 * failure): navy-metal spheres drawn with CSS gradients at the positions of
 * the WebGL hero layout. They stay still: this mode exists for weak devices,
 * where animating large painted layers behind frosted sections is costly. The
 * hero uses a pre-rendered still of the supplied camera model (see CameraSlot).
 */
export default function StaticStage() {
  return (
    <div aria-hidden="true" data-stage="static" className="pointer-events-none fixed inset-0 z-0 overflow-hidden" style={{ height: '100lvh' }}>
      <CssOrbs preset="hero" />
    </div>
  );
}
