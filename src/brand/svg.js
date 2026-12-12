/*
 * String SVG builders for static brand files (scripts/build-brand.mjs) and
 * research contact sheets. The React components render the same geometry and
 * layout as JSX.
 */
import { EMBLEM_SMALL_VIEWBOX, EMBLEM_VIEWBOX, emblemParts, emblemPartsSmall, wordmarkPaths } from './emblem.js';
import { lockupLayout } from './lockup.js';
import { BRAND_COLORS } from './palette.js';

const n = (v) => String(Math.round(v * 1000) / 1000);

/** Emblem group markup in emblem viewBox units. */
export function emblemGroup({ color, lens, parts = emblemParts }) {
  const { cx, cy, r } = parts.lens;
  return (
    `<path fill="${color}" d="${parts.shield}"/>` +
    `<path fill="${color}" d="${parts.letterI}"/>` +
    `<path fill="${color}" d="${parts.letterV}"/>` +
    `<circle fill="${lens}" cx="${n(cx)}" cy="${n(cy)}" r="${n(r)}"/>`
  );
}

export function emblemSvg({ color = BRAND_COLORS.paper, lens = BRAND_COLORS.signal, title = 'InnoVigil', size } = {}) {
  const { width: w, height: h } = EMBLEM_VIEWBOX;
  const dims = size ? ` width="${n((size * w) / h)}" height="${n(size)}"` : ` width="${n(w)}" height="${n(h)}"`;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n(w)} ${n(h)}"${dims} role="img" aria-label="${title}">` +
    `<title>${title}</title>${emblemGroup({ color, lens })}</svg>`
  );
}

/** Lockup group markup (no <svg> wrapper) plus its viewBox. */
export function lockupGroup({ color, lens, descriptor = false, descriptorColor, paths = wordmarkPaths }) {
  const L = lockupLayout({ descriptor });
  let body =
    `<g transform="translate(${n(L.emblem.x)} ${n(L.emblem.y)}) scale(${n(L.emblem.scale)})">${emblemGroup({ color, lens })}</g>` +
    `<g fill="${color}" transform="translate(${n(L.wordmark.x)} ${n(L.wordmark.y)})">${paths.map((d) => `<path d="${d}"/>`).join('')}</g>`;
  if (L.descriptor) {
    const D = L.descriptor;
    body += `<text x="${n(D.x)}" y="${n(D.y)}" font-family="'IBM Plex Mono', ui-monospace, monospace" font-size="${n(D.fontSize)}" font-weight="500" letter-spacing="${n(D.letterSpacing)}" fill="${descriptorColor ?? color}">${D.text}</text>`;
  }
  return { body, viewBox: L.viewBox };
}

export function lockupSvg({ color, lens, title = 'InnoVigil Technologies', descriptor = false, height } = {}) {
  const { body, viewBox: v } = lockupGroup({ color, lens, descriptor });
  const dims = height
    ? ` width="${n((height * v.width) / v.height)}" height="${n(height)}"`
    : ` width="${n(v.width)}" height="${n(v.height)}"`;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${n(v.x)} ${n(v.y)} ${n(v.width)} ${n(v.height)}"${dims} role="img" aria-label="${title}">` +
    `<title>${title}</title>${body}</svg>`
  );
}

/**
 * App icon / favicon: emblem on a charcoal tile.
 * radius = corner radius as a fraction of the tile (0 = full bleed square).
 * fill = emblem height as a fraction of the tile.
 */
export function tileSvg({
  size = 64,
  radius = 0.2,
  fill = 0.84,
  bg = BRAND_COLORS.charcoal,
  color = BRAND_COLORS.paper,
  lens = BRAND_COLORS.signal,
  parts = emblemParts,
  viewBox = EMBLEM_VIEWBOX,
  px,
} = {}) {
  const { width: w, height: h } = viewBox;
  const s = (size * fill) / h;
  const x = (size - w * s) / 2;
  // Optical centring: the tip is light, so nudge the shield down slightly.
  const y = (size - h * s) / 2 + size * 0.01;
  const dims = px ? ` width="${px}" height="${px}"` : '';
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}"${dims}>` +
    `<rect width="${size}" height="${size}" rx="${n(size * radius)}" fill="${bg}"/>` +
    `<g transform="translate(${n(x)} ${n(y)}) scale(${n(s)})">${emblemGroup({ color, lens, parts })}</g></svg>`
  );
}

/** Browser favicon: small-size emblem master on a rounded charcoal tile. */
export function faviconSvg({ px } = {}) {
  return tileSvg({ size: 64, radius: 0.18, fill: 0.9, parts: emblemPartsSmall, viewBox: EMBLEM_SMALL_VIEWBOX, px });
}
