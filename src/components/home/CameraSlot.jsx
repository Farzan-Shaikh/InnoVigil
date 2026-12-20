import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router';
import { useStageAnchor } from '../../three/anchors.js';
import { bindCameraDrag } from '../../three/cameraInput.js';
import { CAMERA_STILLS, STILL_FADE_MS, stillSrcSet, stillUrl } from '../../three/cameraStills.js';
import { useAppStore } from '../../lib/store.js';

const ASPECTS = { square: 'aspect-square', '3/2': 'aspect-[3/2]' };

/**
 * DOM slot that frames the supplied 3D camera model. The WebGL stage reads this
 * box every frame; without WebGL it shows a pre-rendered still of the same model.
 *
 * Props: `id` (anchor id), `options` (anchor options, src/three/cameraPoses.js),
 * `aspect` ('square' | '3/2') and `className` for the figure. The anchor box
 * carries `data-camera-slot={id}` for tests and tools.
 *
 * The anchor is registered with the route it belongs to, so the stage draws the
 * camera only while this page is the current route (src/three/CCTVCamera.jsx).
 *
 * Touch screens: a horizontal drag on the slot turns the live camera
 * (src/three/cameraInput.js). `touch-action: pan-y pinch-zoom` leaves vertical
 * swipes (page scrolling) and pinch zoom to the browser. The slot covers only
 * the camera's own box, never text or buttons.
 *
 * The still (src/three/cameraStills.js, `npm run render:fallback`) is rendered
 * at this slot's framing and the camera's hand-over pose. It stays until the
 * live model has actually been drawn in place (cameraModel: 'drawn', set by
 * src/three/CCTVCamera.jsx after its first frames on screen), then cross-fades
 * to it: both show the same picture.
 */
export default function CameraSlot({ id, options, aspect = 'square', className = '', slotClassName = '' }) {
  const ref = useRef(null);
  const { pathname } = useLocation();
  const stage = useAppStore((s) => s.stage);
  const model = useAppStore((s) => s.cameraModel);
  // The still shows whenever the live model is not on screen: no WebGL, a
  // failure, or while the stage and model are loading or not yet drawn.
  const permanent = stage === 'unsupported' || stage === 'failed' || model === 'failed';
  const hidden = stage === 'ready' && model === 'drawn' && !permanent;
  useStageAnchor(id, ref, { group: 'camera', route: pathname, ...options });
  const still = CAMERA_STILLS[id] || CAMERA_STILLS['home-hero'];
  const main = still.default;

  useEffect(() => {
    const el = ref.current;
    return el ? bindCameraDrag(el) : undefined;
  }, []);

  return (
    <figure className={`relative m-0 ${className}`}>
      <div
        ref={ref}
        data-camera-slot={id}
        data-interactive={hidden ? 'drag' : undefined}
        className={`relative w-full select-none [-webkit-touch-callout:none] ${ASPECTS[aspect] || ASPECTS.square} ${slotClassName}`}
        style={{ touchAction: 'pan-y pinch-zoom' }}
      >
        <picture>
          {(still.sources || []).map((s) => (
            <source key={s.media} media={s.media} type="image/webp" srcSet={stillSrcSet(s)} sizes={s.sizes} width={s.width} height={s.height} />
          ))}
          <img
            src={stillUrl(main.files[main.files.length - 1].file)}
            srcSet={stillSrcSet(main)}
            sizes={main.sizes}
            width={main.width}
            height={main.height}
            alt={hidden ? '' : 'CCTV security camera'}
            decoding="async"
            draggable={false}
            loading={still.priority ? 'eager' : 'lazy'}
            fetchPriority={still.priority ? 'high' : 'auto'}
            // Fades only on the way out (the live model is already drawn behind it);
            // it returns at once if the live model goes away.
            className={`pointer-events-none absolute inset-0 h-full w-full object-contain ${hidden ? 'opacity-0 transition-opacity ease-out' : 'opacity-100'}`}
            style={hidden ? { transitionDuration: `${STILL_FADE_MS}ms` } : undefined}
          />
        </picture>
      </div>
    </figure>
  );
}
