/*
 * String SVG builders for the static brand files (scripts/build-brand.mjs) and
 * research sheets. They serialise the same scenes the React components render
 * (src/brand/scene.js), so the files cannot drift from the components.
 */
import { crestScene } from './scene.js';

const escapeAttr = (v) => String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const escapeText = (v) => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;');

/** Serialise scene nodes to SVG markup. */
export function renderNodes(nodes) {
  return nodes
    .map((node) => {
      const attrs = Object.entries(node.attrs ?? {})
        .filter(([, v]) => v !== undefined && v !== null)
        .map(([k, v]) => ` ${k}="${escapeAttr(v)}"`)
        .join('');
      if (node.text !== undefined) return `<${node.tag}${attrs}>${escapeText(node.text)}</${node.tag}>`;
      if (!node.children?.length) return `<${node.tag}${attrs}/>`;
      return `<${node.tag}${attrs}>${renderNodes(node.children)}</${node.tag}>`;
    })
    .join('');
}

const fmt = (v) => String(Math.round(v * 1000) / 1000);

/** Wrap a scene in an <svg> document. height (px) sets width/height attributes; otherwise viewBox units. */
export function sceneSvg(scene, { title, height, xmlns = true } = {}) {
  const v = scene.viewBox;
  const w = height ? (height * v.width) / v.height : v.width;
  const h = height ?? v.height;
  const a11y = title ? ` role="img" aria-label="${escapeAttr(title)}"` : ' aria-hidden="true"';
  return (
    `<svg${xmlns ? ' xmlns="http://www.w3.org/2000/svg"' : ''} viewBox="${fmt(v.x ?? 0)} ${fmt(v.y ?? 0)} ${fmt(v.width)} ${fmt(v.height)}" width="${fmt(w)}" height="${fmt(h)}"${a11y}>` +
    (title ? `<title>${escapeText(title)}</title>` : '') +
    (scene.defs.length ? `<defs>${renderNodes(scene.defs)}</defs>` : '') +
    renderNodes(scene.body) +
    `</svg>`
  );
}

export const crestSvg = (opts = {}) => sceneSvg(crestScene(opts), opts);
