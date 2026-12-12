/*
 * Original technical line drawings, one per solution. Pure SVG, drawn on a
 * 200 × 200 grid with hairline strokes in currentColor and a single red signal
 * element, so they sit with the editorial typography instead of looking like
 * stock icons. Decorative: always aria-hidden.
 */

const S = { fill: 'none', stroke: 'currentColor', strokeWidth: 1, vectorEffect: 'non-scaling-stroke' };
const Red = ({ children }) => (
  <g fill="var(--color-signal)" stroke="var(--color-signal)">
    {children}
  </g>
);

function Grid() {
  const lines = [];
  for (let i = 20; i < 200; i += 20) {
    lines.push(<line key={`v${i}`} x1={i} y1="0" x2={i} y2="200" />);
    lines.push(<line key={`h${i}`} x1="0" y1={i} x2="200" y2={i} />);
  }
  return (
    <g {...S} opacity="0.14">
      {lines}
    </g>
  );
}

const drawings = {
  cctv: (
    <>
      <g {...S}>
        <rect x="22" y="38" width="46" height="20" />
        <line x1="45" y1="58" x2="45" y2="72" />
        <line x1="30" y1="72" x2="60" y2="72" />
        <path d="M68 44 L184 100 M68 52 L150 184" />
        <path d="M108 63 A 48 48 0 0 1 96 101" opacity="0.6" />
        <path d="M140 79 A 82 82 0 0 1 117 140" opacity="0.45" />
        <path d="M172 94 A 116 116 0 0 1 138 178" opacity="0.3" />
      </g>
      <Red>
        <circle cx="68" cy="48" r="3" />
      </Red>
    </>
  ),
  'access-control': (
    <>
      <g {...S}>
        <rect x="36" y="24" width="72" height="152" />
        <line x1="96" y1="100" x2="104" y2="100" />
        <rect x="128" y="64" width="40" height="64" />
        {[0, 1, 2].map((c) =>
          [0, 1, 2, 3].map((r) => <circle key={`${c}${r}`} cx={138 + c * 10} cy={88 + r * 9} r="1.6" />),
        )}
        <path d="M136 76 h24" />
      </g>
      <Red>
        <rect x="145" y="68" width="6" height="3" />
      </Red>
    </>
  ),
  'fire-life-safety': (
    <>
      <g {...S}>
        <circle cx="100" cy="64" r="34" />
        <circle cx="100" cy="64" r="22" />
        <circle cx="100" cy="64" r="10" />
        <path d="M60 176 C 70 150, 50 140, 64 116" opacity="0.6" />
        <path d="M100 180 C 112 152, 88 140, 102 112" opacity="0.6" />
        <path d="M140 176 C 150 150, 130 140, 144 116" opacity="0.6" />
        <line x1="20" y1="20" x2="180" y2="20" />
      </g>
      <Red>
        <circle cx="100" cy="64" r="3.5" />
      </Red>
    </>
  ),
  'intrusion-detection': (
    <>
      <g {...S}>
        <rect x="24" y="24" width="152" height="152" strokeDasharray="4 5" />
        {[52, 76, 100, 124, 148].map((y) => (
          <line key={y} x1="24" y1={y} x2={y === 100 ? 108 : 176} y2={y} opacity={y === 100 ? 1 : 0.5} />
        ))}
        <line x1="124" y1="100" x2="176" y2="100" />
      </g>
      <Red>
        <circle cx="116" cy="100" r="4" />
        <line x1="108" y1="92" x2="124" y2="108" strokeWidth="1" />
        <line x1="124" y1="92" x2="108" y2="108" strokeWidth="1" />
      </Red>
    </>
  ),
  'structured-cabling': (
    <>
      <g {...S}>
        {[0, 1, 2, 3, 4].map((i) => (
          <path key={i} d={`M20 ${44 + i * 10} C 80 ${44 + i * 10}, 90 ${96 + i * 8}, 122 ${96 + i * 8}`} />
        ))}
        <rect x="122" y="40" width="58" height="124" />
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <line key={i} x1="128" y1={56 + i * 18} x2="174" y2={56 + i * 18} opacity="0.6" />
        ))}
      </g>
      <Red>
        <rect x="166" y="94" width="5" height="5" />
      </Red>
    </>
  ),
  'video-door-phones': (
    <>
      <g {...S}>
        <rect x="64" y="20" width="72" height="160" />
        <circle cx="100" cy="48" r="10" />
        <circle cx="100" cy="48" r="4" />
        <rect x="76" y="72" width="48" height="36" />
        {[0, 1, 2, 3].map((i) => (
          <line key={i} x1="86" y1={128 + i * 6} x2="114" y2={128 + i * 6} />
        ))}
        <circle cx="100" cy="162" r="7" />
      </g>
      <Red>
        <circle cx="122" cy="32" r="2.5" />
      </Red>
    </>
  ),
  'ai-video-analytics': (
    <>
      <g {...S}>
        <rect x="16" y="28" width="168" height="144" opacity="0.5" />
        <path d="M44 64 h10 M44 64 v10 M96 64 h-10 M96 64 v10 M44 156 h10 M44 156 v-10 M96 156 h-10 M96 156 v-10" />
        <circle cx="70" cy="84" r="9" />
        <path d="M56 156 V118 Q70 104 84 118 V156" />
        <line x1="100" y1="100" x2="184" y2="100" strokeDasharray="2 4" opacity="0.6" />
      </g>
      <Red>
        <g fill="none" strokeWidth="1">
          <rect x="116" y="76" width="44" height="64" />
        </g>
        <rect x="116" y="68" width="18" height="5" />
      </Red>
    </>
  ),
  iot: (
    <>
      <g {...S}>
        {[
          [40, 48],
          [160, 40],
          [168, 140],
          [44, 160],
          [104, 176],
          [26, 104],
        ].map(([x, y]) => (
          <g key={`${x}${y}`}>
            <line x1="100" y1="100" x2={x} y2={y} opacity="0.55" />
            <circle cx={x} cy={y} r="5" fill="var(--color-paper, #fff)" fillOpacity="0" />
          </g>
        ))}
        <circle cx="100" cy="100" r="14" />
        <circle cx="100" cy="100" r="26" opacity="0.4" />
      </g>
      <Red>
        <circle cx="160" cy="40" r="4" />
      </Red>
    </>
  ),
  'command-control': (
    <>
      <g {...S}>
        {[0, 1, 2].map((c) =>
          [0, 1].map((r) => <rect key={`${c}${r}`} x={22 + c * 54} y={30 + r * 40} width="48" height="34" />),
        )}
        <line x1="20" y1="140" x2="180" y2="140" />
        <path d="M40 140 L52 176 M160 140 L148 176" />
        <rect x="84" y="124" width="32" height="16" />
      </g>
      <Red>
        <rect x="80" y="74" width="40" height="26" fill="none" strokeWidth="1" />
        <circle cx="86" cy="80" r="1.8" />
      </Red>
    </>
  ),
  'video-management': (
    <>
      <g {...S}>
        {[0, 1, 2, 3].map((i) => (
          <rect key={i} x={20 + i * 42} y="40" width="36" height="26" />
        ))}
        <line x1="20" y1="120" x2="180" y2="120" />
        {[20, 52, 70, 118, 140, 168].map((x, i) => (
          <rect key={x} x={x} y="112" width={[24, 10, 36, 14, 20, 12][i]} height="16" opacity="0.45" />
        ))}
        {Array.from({ length: 17 }, (_, i) => (
          <line key={i} x1={20 + i * 10} y1="140" x2={20 + i * 10} y2={i % 4 === 0 ? 150 : 145} opacity="0.6" />
        ))}
      </g>
      <Red>
        <line x1="112" y1="96" x2="112" y2="156" strokeWidth="1.5" />
        <path d="M106 92 h12 l-6 6 z" />
      </Red>
    </>
  ),
};

export default function Schematic({ id, className = '', grid = true }) {
  const art = drawings[id] || drawings.cctv;
  return (
    <svg viewBox="0 0 200 200" aria-hidden="true" focusable="false" className={className} preserveAspectRatio="xMidYMid meet">
      {grid ? <Grid /> : null}
      {art}
    </svg>
  );
}
