import { useRef } from 'react';
import Emblem from '../brand/Emblem.jsx';
import { useStageAnchor } from '../../three/anchors.js';
import { useAppStore } from '../../lib/store.js';

/**
 * Square slot for the cinematic 3D emblem (shared WebGL stage). Shows the flat
 * emblem whenever the stage is not rendering (no WebGL, failure, still loading).
 */
// fill 0.71: the 3D crest's bounding box matches the flat emblem below (68 % of the slot height).
export default function EmblemSlot({ id, className = '', fill = 0.71 }) {
  const ref = useRef(null);
  const live = useAppStore((s) => s.stage === 'ready' && s.crest === 'ready');
  useStageAnchor(id, ref, { group: 'emblem', fill });
  return (
    <div ref={ref} aria-hidden="true" className={`relative aspect-square ${className}`}>
      <div
        className={`absolute inset-0 flex items-center justify-center transition-opacity duration-700 ${
          live ? 'opacity-0' : 'opacity-100'
        }`}
      >
        <Emblem className="h-[68%] w-auto text-paper" />
      </div>
    </div>
  );
}
