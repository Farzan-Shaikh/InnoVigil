import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import Photo from './Photo.jsx';
import { photos } from '../../content/photography.js';

const publicFile = (path) => fileURLToPath(new URL(`../../../public${path}`, import.meta.url));

describe('<Photo> with the real manifest (src/content/photography.js)', () => {
  it('only references image files that exist in public/', () => {
    const missing = [];
    for (const id of Object.keys(photos)) {
      const html = renderToStaticMarkup(h(Photo, { id, sizes: '100vw' }));
      expect(html, id).toContain('<picture>');
      const urls = new Set();
      for (const m of html.matchAll(/(?:srcSet|srcset|src)="([^"]+)"/g)) {
        for (const part of m[1].split(',')) urls.add(part.trim().split(/\s+/)[0]);
      }
      for (const url of urls) if (!existsSync(publicFile(url))) missing.push(`${id}: ${url}`);
    }
    expect(missing).toEqual([]);
  });
});
