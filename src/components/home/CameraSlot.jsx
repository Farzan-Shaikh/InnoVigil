import { useRef } from 'react';
import { useStageAnchor } from '../../three/anchors.js';
import { useAppStore } from '../../lib/store.js';

// Pre-rendered still of the supplied model (npm run render:fallback).
const FALLBACK = {
  src: '/images/camera-fallback.webp',
  srcSet: '/images/camera-fallback-600.webp 600w, /images/camera-fallback.webp 1200w',
  width: 1200,
  height: 1200,
};

/**
 * DOM slot that frames the supplied 3D camera model. The WebGL stage reads this
 * box every frame; without WebGL it shows a pre-rendered still of the same model.
 */
export default function CameraSlot({ id, options, className = '' }) {
  const ref = useRef(null);
  const stage = useAppStore((s) => s.stage);
  const model = useAppStore((s) => s.cameraModel);
  // The still shows whenever the live model is not on screen: no WebGL, a
  // failure, or while the stage and model are still loading. It fades out once
  // the 3D camera is ready to draw.
  const live = stage === 'ready' && model === 'ready';
  const permanent = stage === 'unsupported' || stage === 'failed' || model === 'failed';
  useStageAnchor(id, ref, { group: 'camera', ...options });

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
      </div>
    </figure>
  );
}
