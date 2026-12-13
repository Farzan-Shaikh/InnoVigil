import { describe, expect, it } from 'vitest';
import { CREST_LAYERS, CREST_VIEWBOX, crestParts } from '../brand/crest.js';
import { buildCrestRelief, pathToShapes } from './crestGeometry.js';

const relief = buildCrestRelief();
const byPart = Object.fromEntries(relief.parts.map((p) => [p.part, p]));

function zRange(part) {
  const pos = byPart[part].geometry.attributes.position.array;
  let min = Infinity;
  let max = -Infinity;
  for (let i = 2; i < pos.length; i += 3) {
    min = Math.min(min, pos[i]);
    max = Math.max(max, pos[i]);
  }
  return { min, max };
}

describe('3D crest relief (src/three/crestGeometry.js)', () => {
  it('builds every painted layer of the logo, plus the depth-only gap volume', () => {
    for (const { part } of CREST_LAYERS) expect(byPart[part], part).toBeTruthy();
    expect(byPart.orbitGap.material).toBe('occluder');
    // The gap volume is drawn after the ring's back face and before the shield.
    expect(byPart.orbitBack.renderOrder).toBeLessThan(byPart.orbitGap.renderOrder);
    expect(byPart.orbitGap.renderOrder).toBeLessThan(byPart.shieldBorder.renderOrder);
  });

  it('produces finite geometry with normals and vertex colours', () => {
    for (const p of relief.parts) {
      const { position, normal, color } = p.geometry.attributes;
      expect(position.count, p.part).toBeGreaterThan(0);
      expect(position.array.every(Number.isFinite), p.part).toBe(true);
      if (p.material === 'occluder') continue;
      expect(normal, p.part).toBeTruthy();
      expect(color, p.part).toBeTruthy();
    }
  });

  it('keeps the flat logo silhouette: the x and y extent is the crest viewBox', () => {
    const { min, max } = relief.bounds;
    // The viewBox is the drawing's bounds plus a 1-unit margin on each side.
    expect(Math.abs(max.x - min.x - (CREST_VIEWBOX.width - 2))).toBeLessThan(1.5);
    expect(Math.abs(max.y - min.y - (CREST_VIEWBOX.height - 2))).toBeLessThan(1.5);
  });

  it('stacks the relief in the logo layer order', () => {
    const z = (part) => zRange(part);
    expect(z('orbitBack').max).toBeLessThan(z('shieldBorder').min); // the ring's back face passes behind the shield
    expect(z('facetLeft').max).toBeLessThan(z('shieldBorder').max); // enamel recessed inside the gold border
    expect(z('letterV').max).toBeGreaterThan(z('shieldBorder').max);
    expect(z('letterI').max).toBeGreaterThan(z('shieldBorder').max);
    expect(z('cameraHood').max).toBeGreaterThan(z('cameraBody').max);
    // The lens is set into the bezel: above the hood, below the bezel's face.
    expect(z('cameraLens').max).toBeGreaterThan(z('cameraHood').max);
    expect(z('cameraLens').max).toBeLessThan(z('cameraLensRing').max);
    // The tilted ring's near side stands in front of everything on the shield face.
    expect(z('orbitFront').max).toBeGreaterThan(z('cameraLensRing').max);
  });

  it('turns the logo holes into holes (border band, iris ring)', () => {
    expect(pathToShapes(crestParts.shieldBorder)[0].holes).toHaveLength(1);
    expect(pathToShapes(crestParts.cameraIris)[0].holes).toHaveLength(1);
    expect(pathToShapes(crestParts.letterV)[0].holes).toHaveLength(0);
  });
});
