import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';

// A fictional manifest entry: the real manifest (src/content/photography.js) may be empty.
vi.mock('../../content/photography.js', () => {
  const photos = {
    'sample-site': {
      base: '/images/photos/sample-site',
      width: 1800,
      height: 1200,
      alt: 'Sample alt text',
      focal: '30% 60%',
      attributionRequired: false,
      illustrative: true,
    },
  };
  return { photoWidths: [640, 1024, 1600, 2200], photos, getPhoto: (id) => (id && photos[id]) || null };
});

const { default: Photo } = await import('./Photo.jsx');
const render = (props) => renderToStaticMarkup(h(Photo, props));

describe('<Photo>', () => {
  it('renders nothing for a missing id, so no empty frame is left behind', () => {
    expect(render({ id: 'does-not-exist' })).toBe('');
    expect(render({ id: undefined })).toBe('');
  });

  it('offers AVIF and WebP for every manifest width up to the master width', () => {
    const html = render({ id: 'sample-site', sizes: '50vw' });
    expect(html).toContain('type="image/avif"');
    expect(html).toContain('type="image/webp"');
    expect(html).toContain('/images/photos/sample-site-640.avif 640w');
    expect(html).toContain('/images/photos/sample-site-1600.webp 1600w');
    expect(html).not.toContain('2200w'); // wider than the 1800 px master
    expect(html).toContain('sizes="50vw"');
    expect(html).toContain('src="/images/photos/sample-site-1024.webp"');
  });

  it('crops from the focal point, is lazy by default and eager with priority', () => {
    const lazy = render({ id: 'sample-site' });
    expect(lazy).toContain('object-position:30% 60%');
    expect(lazy).toContain('loading="lazy"');
    expect(lazy).toContain('alt="Sample alt text"');
    expect(lazy).toContain('aspect-[3/2]');
    const eager = render({ id: 'sample-site', priority: true, aspect: '4/5', alt: '' });
    expect(eager).toContain('loading="eager"');
    expect(eager).toContain('fetchPriority="high"');
    expect(eager).toContain('aspect-[4/5]');
    expect(eager).toContain('alt=""');
  });

  it('supports the natural ratio of the master', () => {
    expect(render({ id: 'sample-site', aspect: 'natural' })).toContain('aspect-ratio:1800 / 1200');
  });
});
