import { useEffect, useRef } from 'react';
import { useStageAnchor } from '../../three/anchors.js';
import { useAppStore } from '../../lib/store.js';

// Pre-rendered still of the supplied model (npm run render:fallback).
const FALLBACK = {
  src: '/images/camera-fallback.webp',
  srcSet: '/images/camera-fallback-600.webp 600w, /images/camera-fallback.webp 1200w',
  width: 1200,
  height: 1200,
};

function pad(n) {
  return String(n).padStart(2, '0');
}

/**
 * DOM slot that frames the supplied 3D camera model. The WebGL stage reads this
 * box every frame; without WebGL it shows a pre-rendered still of the same model.
 * `viewfinder` draws surveillance-style corner marks and a live clock.
 */
export default function CameraSlot({ id, options, viewfinder = false, caption, className = '' }) {
  const ref = useRef(null);
  const clock = useRef(null);
  const stage = useAppStore((s) => s.stage);
  const model = useAppStore((s) => s.cameraModel);
  const intro = useAppStore((s) => s.intro);
  // The still shows whenever the live model is not on screen: no WebGL, a
  // failure, or while the stage and model are still loading. It fades out once
  // the 3D camera is ready to draw.
  const live = stage === 'ready' && model === 'ready';
  const permanent = stage === 'unsupported' || stage === 'failed' || model === 'failed';
  useStageAnchor(id, ref, { group: 'camera', ...options });

  useEffect(() => {
    if (!viewfinder) return undefined;
    const tick = () => {
      const d = new Date();
      if (clock.current) clock.current.textContent = `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
    };
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [viewfinder]);

  return (
    <figure className={`relative m-0 ${className}`}>
      <div ref={ref} className="relative aspect-square w-full">
        <img
          src={FALLBACK.src}
          srcSet={FALLBACK.srcSet}
          sizes="(min-width: 1024px) 40vw, 90vw"
          width={FALLBACK.width}
          height={FALLBACK.height}
          alt={live && !permanent ? '' : 'Illustrative 3D model of a CCTV camera'}
          decoding="async"
          fetchPriority="high"
          className={`absolute inset-0 h-full w-full object-contain transition-opacity duration-700 ${
            live && !permanent ? 'opacity-0 delay-300' : 'opacity-100'
          }`}
        />
        {viewfinder ? (
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-[4%] transition-opacity duration-1000 ${intro === 'done' ? 'opacity-100' : 'opacity-0'}`}
          >
            {['left-0 top-0 border-l border-t', 'right-0 top-0 border-r border-t', 'bottom-0 left-0 border-b border-l', 'bottom-0 right-0 border-b border-r'].map(
              (pos) => (
                <span key={pos} className={`absolute size-5 border-paper/35 md:size-7 ${pos}`} />
              ),
            )}
            <span className="type-label absolute left-3 top-3 flex items-center gap-2 text-paper/70 md:left-4 md:top-4">
              <span className="iv-rec size-1.5 rounded-full bg-signal" />
              Rec
            </span>
            <span className="type-label absolute right-3 top-3 text-paper/45 md:right-4 md:top-4">Cam 01</span>
            <span ref={clock} className="type-label absolute bottom-3 right-3 tabular-nums text-paper/45 md:bottom-4 md:right-4" />
            <span className="absolute left-1/2 top-1/2 h-3 w-px -translate-x-1/2 -translate-y-1/2 bg-paper/25" />
            <span className="absolute left-1/2 top-1/2 h-px w-3 -translate-x-1/2 -translate-y-1/2 bg-paper/25" />
          </div>
        ) : null}
      </div>
      {caption ? <figcaption className="type-label mt-3 text-steel">{caption}</figcaption> : null}
    </figure>
  );
}
