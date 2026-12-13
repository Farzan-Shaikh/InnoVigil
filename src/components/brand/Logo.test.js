import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it } from 'vitest';
import { brandConfig } from '../../brand/config.js';
import { subtitleParts, wordmarkParts } from '../../brand/wordmark.js';
import { PHASE1_REDS } from '../../brand/testing.js';
import Emblem from './Emblem.jsx';
import Logo from './Logo.jsx';

const render = (el) => renderToStaticMarkup(el);
const RASTER = '/brand/original/innovigil-original-logo.jpeg';
const LOCKUPS = ['primary', 'on-light', 'on-dark', 'mono-light', 'mono-dark'];
const ALL = [...LOCKUPS, 'crest', 'original', 'flat', 'monogram'];
// React's useId values differ per render; compare markup without ids.
const noIds = (html) => html.replace(/iv[^"#)\s]*?-/g, 'ID-');

const snapshot = { ...brandConfig };
afterEach(() => {
  for (const k of Object.keys(brandConfig)) delete brandConfig[k];
  Object.assign(brandConfig, snapshot);
});

describe('<Logo>', () => {
  it.each(LOCKUPS)('%s renders a labelled SVG lockup', (variant) => {
    const html = render(h(Logo, { variant, className: 'h-10 w-auto' }));
    expect(html.startsWith('<svg')).toBe(true);
    expect(html).toContain('role="img"');
    expect(html).toContain('aria-label="InnoVigil Technologies"');
    expect(html).toContain('<title>InnoVigil Technologies</title>');
    expect(html).toContain('class="h-10 w-auto"');
    expect(html).toContain(wordmarkParts.inno);
    expect(html).not.toContain(subtitleParts.text);
  });

  it('adds the subtitle and its rules on request', () => {
    const html = render(h(Logo, { variant: 'primary', subtitle: true }));
    expect(html).toContain(subtitleParts.text);
    expect(html).toContain(subtitleParts.ruleLeft);
    expect(html).toContain(subtitleParts.ruleRight);
  });

  it('uses the variant colours', () => {
    expect(render(h(Logo, { variant: 'primary' }))).toContain('fill="#03113E"');
    const dark = render(h(Logo, { variant: 'on-dark' }));
    expect(dark).toContain('fill="#F7F8FC"');
    expect(dark).toContain('fill="#5AA2EA"');
    const monoLight = render(h(Logo, { variant: 'mono-light', subtitle: true }));
    expect(monoLight).not.toContain('<linearGradient');
    expect(new Set(monoLight.match(/fill="#[0-9A-F]{6}"/g))).toEqual(new Set(['fill="#F7F8FC"']));
    const monoDark = render(h(Logo, { variant: 'mono-dark' }));
    expect(new Set(monoDark.match(/fill="#[0-9A-F]{6}"/g))).toEqual(new Set(['fill="#101B2E"']));
  });

  it('renders the crest and the untouched original', () => {
    const crest = render(h(Logo, { variant: 'crest' }));
    expect(crest).toContain('aria-label="InnoVigil Technologies"');
    expect(crest).not.toContain(wordmarkParts.inno);
    const img = render(h(Logo, { variant: 'original', className: 'h-8 w-auto' }));
    expect(img).toContain(`src="${RASTER}"`);
    expect(img).toContain('alt="InnoVigil Technologies"');
  });

  it('keeps the Phase-1 aliases: flat = on-dark, monogram = crest', () => {
    expect(noIds(render(h(Logo, { variant: 'flat' })))).toBe(noIds(render(h(Logo, { variant: 'on-dark' }))));
    expect(noIds(render(h(Logo, { variant: 'monogram' })))).toBe(noIds(render(h(Logo, { variant: 'crest' }))));
  });

  it('is decorative with an empty title', () => {
    const html = render(h(Logo, { variant: 'primary', title: '' }));
    expect(html).toContain('aria-hidden="true"');
    expect(html).not.toContain('role="img"');
    expect(html).not.toContain('<title>');
  });

  it('gives every instance its own gradient and clip ids', () => {
    const html = render(h('div', null, h(Logo, { variant: 'primary' }), h(Logo, { variant: 'on-dark' }), h(Emblem, null)));
    const ids = [...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
    expect(ids.length).toBeGreaterThan(6);
    expect(new Set(ids).size).toBe(ids.length);
    for (const [, ref] of html.matchAll(/url\(#([^)]+)\)/g)) expect(ids).toContain(ref);
  });

  it.each(ALL)("switches %s to the original raster when brandConfig.source is 'original'", (variant) => {
    brandConfig.source = 'original';
    const html = render(h(Logo, { variant }));
    expect(html).toContain(RASTER);
    expect(html).not.toContain(wordmarkParts.inno);
  });

  it('honours the Phase-1 useRedesign: false switch', () => {
    brandConfig.useRedesign = false;
    for (const variant of ALL) expect(render(h(Logo, { variant }))).toContain(RASTER);
    expect(render(h(Emblem, { title: 'InnoVigil' }))).toContain(RASTER);
  });

  it('never uses the Phase-1 reds', () => {
    const html = [...ALL.map((variant) => render(h(Logo, { variant, subtitle: true }))), render(h(Emblem, { tone: 'flat', small: true }))].join('');
    for (const red of PHASE1_REDS) expect(html.toUpperCase()).not.toContain(red);
  });
});

describe('<Emblem>', () => {
  it('is decorative without a title and labelled with one', () => {
    const plain = render(h(Emblem, { className: 'h-8 w-auto' }));
    expect(plain).toContain('aria-hidden="true"');
    expect(plain).not.toContain('<title>');
    expect(plain).toContain('class="h-8 w-auto"');
    const named = render(h(Emblem, { title: 'InnoVigil' }));
    expect(named).toContain('role="img"');
    expect(named).toContain('aria-label="InnoVigil"');
    expect(named).toContain('<title>InnoVigil</title>');
  });

  it('supports full, flat, mono and the small master', () => {
    expect(render(h(Emblem, {}))).toContain('<linearGradient');
    expect(render(h(Emblem, { tone: 'flat' }))).not.toContain('<linearGradient');
    const mono = render(h(Emblem, { tone: 'mono' }));
    expect(mono).toContain('fill="currentColor"');
    expect(mono).not.toContain('<linearGradient');
    expect(render(h(Emblem, { tone: 'mono', color: '#101B2E' }))).toContain('fill="#101B2E"');
    expect(render(h(Emblem, { small: true }))).not.toBe(render(h(Emblem, {})));
    // Phase-1 tone names still render
    expect(render(h(Emblem, { tone: 'signal' }))).toContain('<linearGradient');
  });

  it('switches to the original raster crop', () => {
    brandConfig.source = 'original';
    const html = render(h(Emblem, { title: 'InnoVigil' }));
    expect(html).toContain(RASTER);
    expect(html).toContain('viewBox="35 117');
  });
});
