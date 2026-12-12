import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';
import { brandConfig } from '../../brand/config.js';
import Emblem from './Emblem.jsx';
import Logo from './Logo.jsx';

const render = (el) => renderToStaticMarkup(el);
const count = (html, re) => (html.match(re) ?? []).length;

describe('<Emblem>', () => {
  it('is decorative without a title', () => {
    const html = render(h(Emblem, { className: 'h-8 w-auto' }));
    expect(html).toContain('aria-hidden="true"');
    expect(html).not.toContain('<title>');
    expect(html).toContain('fill="#E50920"');
    expect(html).toContain('class="h-8 w-auto"');
  });

  it('is labelled when a title is given and supports tones', () => {
    const html = render(h(Emblem, { title: 'InnoVigil', tone: 'gold' }));
    expect(html).toContain('role="img"');
    expect(html).toContain('aria-label="InnoVigil"');
    expect(html).toContain('<title>InnoVigil</title>');
    expect(html).toContain('fill="#CBA44D"');
    expect(render(h(Emblem, { tone: 'mono' }))).toContain('<circle cx');
    expect(render(h(Emblem, { tone: 'mono' }))).not.toContain('#E50920');
  });
});

describe('<Logo>', () => {
  const original = brandConfig.useRedesign;
  afterEach(() => {
    brandConfig.useRedesign = original;
  });

  it('renders the flat lockup with a red lens in currentColor', () => {
    const html = render(h(Logo, { className: 'h-8 w-auto' }));
    expect(html).toContain('aria-label="InnoVigil Technologies"');
    expect(html).toContain('fill="currentColor"');
    expect(html).toContain('fill="#E50920"');
    expect(count(html, /<path /g)).toBe(3 + 9);
    expect(html).not.toContain('<text');
  });

  it('renders mono variants in fixed colours', () => {
    const light = render(h(Logo, { variant: 'mono-light' }));
    expect(light).toContain('fill="#F5F5F2"');
    expect(light).not.toContain('#E50920');
    const dark = render(h(Logo, { variant: 'mono-dark' }));
    expect(dark).toContain('fill="#111210"');
  });

  it('renders the descriptor as live mono text', () => {
    const html = render(h(Logo, { descriptor: true }));
    expect(html).toContain('>TECHNOLOGIES</text>');
    expect(html).toContain('var(--font-mono)');
  });

  it('renders the monogram and the untouched original', () => {
    expect(render(h(Logo, { variant: 'monogram' }))).toContain('role="img"');
    const img = render(h(Logo, { variant: 'original', className: 'h-8 w-auto' }));
    expect(img).toContain('src="/brand/original/innovigil-original-logo.jpeg"');
    expect(img).toContain('alt="InnoVigil Technologies"');
  });

  it('falls back to the original logo everywhere when the redesign is switched off', () => {
    brandConfig.useRedesign = false;
    // Every variant, including the compact monogram, so the two marks never mix on a page.
    for (const variant of ['flat', 'mono-light', 'mono-dark', 'monogram', 'original']) {
      expect(render(h(Logo, { variant }))).toContain('<img');
    }
  });
});
