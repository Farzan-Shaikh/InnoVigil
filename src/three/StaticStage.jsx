/*
 * Static fallback for devices without hardware WebGL (or after a context
 * failure): soft graphite spheres drawn with CSS gradients. They stay still:
 * this mode exists for weak devices, where animating large painted layers
 * behind frosted sections is costly. The hero uses a pre-rendered still of the
 * supplied camera model (see CameraSlot).
 */
const ORBS = [
  { left: '58%', top: '8%', size: 'min(46vw, 62vh)' },
  { left: '-8%', top: '62%', size: 'min(28vw, 38vh)' },
  { left: '82%', top: '70%', size: 'min(20vw, 28vh)' },
];

export default function StaticStage() {
  return (
    <div
      aria-hidden="true"
      data-stage="static"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      style={{ height: '100lvh' }}
    >
      {ORBS.map((o, i) => (
        <span
          key={i}
          className="absolute rounded-full"
          style={{
            left: o.left,
            top: o.top,
            width: o.size,
            height: o.size,
            background:
              'radial-gradient(circle at 34% 28%, rgb(110 110 108 / 0.55) 0%, rgb(46 47 44 / 0.9) 22%, #1a1b19 48%, #121311 70%, rgb(18 19 17 / 0) 72%)',
          }}
        />
      ))}

    </div>
  );
}
