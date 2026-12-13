/*
 * Logo scenes: a small, framework-free description of the SVG elements that
 * make up the crest and the lockups. src/brand/svg.js serialises a scene to an
 * SVG string (static files, research sheets); src/components/brand/*.jsx turn
 * the same scene into React elements. Both therefore draw identical artwork.
 *
 * A node is { tag, attrs, children? } with SVG attribute names (kebab-case).
 * Ids for gradients and clip paths are derived from the `id` prefix, so
 * several logos on one page never share an id.
 */
import { CREST_VIEWBOX, crestParts } from './crest.js';
import { lockupLayout } from './lockup.js';
import { BRAND_COLORS, CREST_PAINT, WORDMARK_COLORS } from './palette.js';
import { subtitleParts, wordmarkParts } from './wordmark.js';

const n = (v) => String(Math.round(v * 1000) / 1000);

function gradientNode(id, paint) {
  const attrs = { id, x1: n(paint.x1), y1: n(paint.y1), x2: n(paint.x2), y2: n(paint.y2) };
  attrs.gradientUnits = paint.units === 'user' ? 'userSpaceOnUse' : 'objectBoundingBox';
  return {
    tag: 'linearGradient',
    attrs,
    children: paint.stops.map(([offset, color]) => ({ tag: 'stop', attrs: { offset: n(offset), 'stop-color': color } })),
  };
}

/** Resolve paint roles to fill values, collecting gradient defs. */
function painter(prefix, paints) {
  const defs = [];
  const used = new Map();
  const fill = (role) => {
    const p = paints[role];
    if (typeof p === 'string') return p;
    if (!used.has(role)) {
      const id = `${prefix}-${role}`;
      used.set(role, `url(#${id})`);
      defs.push(gradientNode(id, p));
    }
    return used.get(role);
  };
  return { fill, defs };
}

const path = (d, attrs = {}) => ({ tag: 'path', attrs: { d, ...attrs } });

/**
 * Crest scene in crest viewBox units.
 * paint: 'full' (gradients), 'flat' (solid colours) or 'mono' (one colour, structure by knock-outs).
 */
export function crestScene({ paint = 'full', color = BRAND_COLORS.paper, id = 'iv', parts = crestParts, viewBox = CREST_VIEWBOX } = {}) {
  const { width: W, height: H } = viewBox;
  const clipId = `${id}-ring-gap`;
  // Everything except the gap between the ring and the shield.
  const clip = {
    tag: 'clipPath',
    attrs: { id: clipId },
    children: [path(`M 0 0 L ${n(W)} 0 L ${n(W)} ${n(H)} L 0 ${n(H)} Z ${parts.orbitGap}`, { 'clip-rule': 'evenodd' })],
  };
  const body = [];

  if (paint === 'mono') {
    const f = color;
    if (parts.orbitBack) body.push(path(parts.orbitBack, { fill: f }));
    body.push({ tag: 'g', attrs: { 'clip-path': `url(#${clipId})` }, children: [path(parts.shieldBorder, { fill: f, 'fill-rule': 'nonzero' })] });
    body.push(path(parts.letterI, { fill: f }), path(parts.letterV, { fill: f }));
    for (const k of ['cameraMount', 'cameraArm', 'cameraBody', 'cameraHood']) if (parts[k]) body.push(path(parts[k], { fill: f }));
    // Lens ring with the glass knocked out, and the glint inside it.
    body.push(path(`${parts.cameraLensRing} ${parts.cameraLensHole ?? parts.cameraLens}`, { fill: f, 'fill-rule': 'evenodd' }));
    if (parts.cameraIris) body.push(path(parts.cameraIris, { fill: f }));
    if (parts.cameraGlint) body.push(path(parts.cameraGlint, { fill: f }));
    if (parts.orbitEdge) body.push(path(parts.orbitEdge, { fill: f }));
    body.push(path(parts.orbitFront, { fill: f }));
    return { viewBox, defs: [clip], body };
  }

  const { fill, defs } = painter(id, CREST_PAINT[paint === 'flat' ? 'flat' : 'full']);
  if (parts.orbitBack) body.push(path(parts.orbitBack, { fill: fill('ringBlue') }));
  // Gold under the whole shield, then the panel in the left facet colour and the
  // right facet on top: shared edges never show a hairline seam.
  body.push({
    tag: 'g',
    attrs: { 'clip-path': `url(#${clipId})` },
    children: [
      path(parts.shieldOuter, { fill: fill('gold') }),
      path(parts.shieldInner, { fill: fill('facetLeft') }),
      path(parts.facetRight, { fill: fill('facetRight') }),
    ],
  });
  body.push(path(parts.letterI, { fill: fill('silver') }), path(parts.letterV, { fill: fill('gold') }));
  if (parts.cameraMount) body.push(path(parts.cameraMount, { fill: fill('cameraShade') }));
  if (parts.cameraArm) body.push(path(parts.cameraArm, { fill: fill('cameraShade') }));
  body.push(path(parts.cameraBody, { fill: fill('cameraBody') }));
  body.push(path(parts.cameraHood, { fill: fill('cameraHood') }));
  body.push(path(parts.cameraLensRing, { fill: fill('cameraHood') }));
  body.push(path(parts.cameraLens, { fill: fill('lens') }));
  if (parts.cameraIris) body.push(path(parts.cameraIris, { fill: fill('iris') }));
  if (parts.cameraGlint) body.push(path(parts.cameraGlint, { fill: fill('glint') }));
  if (parts.orbitEdge) body.push(path(parts.orbitEdge, { fill: fill('ringNavy') }));
  body.push(path(parts.orbitFront, { fill: fill('ringGold') }));
  return { viewBox, defs: [...defs, clip], body };
}

/** Wordmark (and optional subtitle) nodes in wordmark units. */
export function wordmarkNodes({ colors, subtitle = true }) {
  const nodes = [
    path(wordmarkParts.inno, { fill: colors.inno }),
    path(wordmarkParts.vigil, { fill: colors.vigil }),
    path(wordmarkParts.lAccent, { fill: colors.accent }),
  ];
  if (subtitle) {
    nodes.push(
      path(subtitleParts.ruleLeft, { fill: colors.rule }),
      path(subtitleParts.text, { fill: colors.subtitle }),
      path(subtitleParts.ruleRight, { fill: colors.rule }),
    );
  }
  return nodes;
}

/** Colour scheme names accepted by lockupScene. */
export const LOCKUP_SCHEMES = ['on-light', 'on-dark', 'mono-light', 'mono-dark'];

/**
 * Horizontal lockup scene. scheme: 'on-light' | 'on-dark' | 'mono-light' | 'mono-dark'.
 * subtitle: true for the primary lockup, false for the compact navigation lockup.
 */
export function lockupScene({ scheme = 'on-light', subtitle = true, id = 'iv', crestPaint } = {}) {
  const L = lockupLayout({ subtitle });
  const colors = WORDMARK_COLORS[scheme] ?? WORDMARK_COLORS['on-light'];
  const mono = scheme.startsWith('mono');
  const crest = crestScene({ paint: crestPaint ?? (mono ? 'mono' : 'full'), color: colors.inno, id });
  const W = L.wordmark;
  const body = [
    { tag: 'g', attrs: { transform: `translate(${n(L.crest.x)} ${n(L.crest.y)})` }, children: crest.body },
    { tag: 'rect', attrs: { x: n(L.divider.x), y: n(L.divider.y), width: n(L.divider.width), height: n(L.divider.height), fill: colors.divider } },
    {
      tag: 'g',
      attrs: { transform: `translate(${n(W.x)} ${n(W.y)})${W.scale !== 1 ? ` scale(${n(W.scale)})` : ''}` },
      children: wordmarkNodes({ colors, subtitle }),
    },
  ];
  return { viewBox: L.viewBox, defs: crest.defs, body, layout: L };
}
