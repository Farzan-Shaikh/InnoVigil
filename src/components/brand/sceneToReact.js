import { createElement } from 'react';

// SVG attribute names used by src/brand/scene.js that React spells in camelCase.
const REACT_ATTRS = {
  'stop-color': 'stopColor',
  'clip-path': 'clipPath',
  'clip-rule': 'clipRule',
  'fill-rule': 'fillRule',
};

/** Convert scene nodes (src/brand/scene.js) to React elements. */
export function sceneToReact(nodes, keyPrefix = 'n') {
  return nodes.map((node, i) => {
    const props = { key: `${keyPrefix}${i}` };
    for (const [k, v] of Object.entries(node.attrs ?? {})) props[REACT_ATTRS[k] ?? k] = v;
    const children = node.text !== undefined ? node.text : node.children?.length ? sceneToReact(node.children, `${keyPrefix}${i}-`) : undefined;
    return createElement(node.tag, props, children);
  });
}

/** A short, CSS- and url()-safe id from React's useId value. */
export const safeId = (raw) => `iv${String(raw).replace(/[^a-zA-Z0-9_-]/g, '')}`;
