import { describe, it, expect } from 'vitest';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { company } from './company.js';
import { solutions } from './solutions.js';
import { services, lifecycle } from './services.js';
import { industries } from './industries.js';
import { leaders, portraitWidths } from './leadership.js';
import { primaryNav, footerNav } from './navigation.js';
import { seo, organizationJsonLd } from './seo.js';
import { publication } from './publication.js';
import * as pages from './pages.js';

const allContent = {
  pages,
  company,
  solutions,
  services,
  lifecycle,
  industries,
  leaders,
  primaryNav,
  footerNav,
  seo,
  organizationJsonLd: organizationJsonLd(),
  publication,
};

function collectStrings(value, path, out = []) {
  if (typeof value === 'string') out.push({ path, value });
  else if (Array.isArray(value)) value.forEach((item, i) => collectStrings(item, `${path}[${i}]`, out));
  else if (value && typeof value === 'object') {
    for (const [key, item] of Object.entries(value)) collectStrings(item, `${path}.${key}`, out);
  }
  return out;
}

const strings = collectStrings(allContent, 'content');

const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Case-insensitive. Must start at a word boundary (so "Ravel" does not match
// "travel"); spaces and hyphens in a term match any run of spaces or dashes.
const termPattern = (term) =>
  new RegExp(
    `(?<![\\p{L}\\p{N}])${term
      .split(/[\s-]+/)
      .map(escapeRegExp)
      .join('[\\s\\u00a0\\u2010-\\u2015-]*')}`,
    'iu',
  );

function findTerms(terms) {
  const hits = [];
  for (const term of terms) {
    const pattern = termPattern(term);
    for (const { path, value } of strings) if (pattern.test(value)) hits.push(`${term} → ${path}`);
  }
  return hits;
}

const words = (text) => text.trim().split(/\s+/).length;
const expectedIndex = (i) => String(i + 1).padStart(2, '0');

function expectSequentialCollection(collection) {
  const ids = collection.map((item) => item.id);
  expect(new Set(ids).size).toBe(ids.length);
  collection.forEach((item, i) => expect(item.index, item.id).toBe(expectedIndex(i)));
}

describe('content safety', () => {
  it('contains no withheld client, brand, certification or scope terms', () => {
    const forbidden = [
      'Zicom',
      'Infinova',
      'Matrix',
      'Sparsh',
      'Honeywell',
      'AT&T',
      'Ravel',
      'Securitron',
      'Dahua',
      'Creative Newtech',
      'Grihum',
      'Indian Navy',
      'Mahindra',
      'Agnelo',
      'Presidential University',
      'ISO 9001',
      'ISO 27001',
      'pan-india',
      'pan india',
      'testimonial',
      'trusted by',
    ];
    expect(findTerms(forbidden)).toEqual([]);
  });

  it('the term matcher catches variants and ignores look-alike words', () => {
    expect(termPattern('pan-india').test('Pan India coverage')).toBe(true);
    expect(termPattern('pan india').test('PAN‑INDIA')).toBe(true);
    expect(termPattern('testimonial').test('Testimonials')).toBe(true);
    expect(termPattern('Ravel').test('business travel')).toBe(false);
  });

  it('avoids hype vocabulary, national scope wording and customer framing', () => {
    const discouraged = [
      'cutting-edge',
      'world-class',
      'leverage',
      'robust',
      'seamless',
      'revolutionary',
      'state-of-the-art',
      'across India',
      'our clients',
      'we serve',
    ];
    expect(findTerms(discouraged)).toEqual([]);
  });

  it('uses typographic apostrophes and no em-dash chains', () => {
    const straightQuotes = strings.filter(({ value }) => /['"]/.test(value)).map(({ path }) => path);
    const emDashChains = strings.filter(({ value }) => (value.match(/—/g) || []).length > 1).map(({ path }) => path);
    expect(straightQuotes).toEqual([]);
    expect(emDashChains).toEqual([]);
  });
});

describe('company', () => {
  it('never invents contact details', () => {
    expect(company.contact.email).toBeNull();
    expect(company.contact.phone).toBeNull();
    expect(company.contact.website).toBeNull();
  });

  it('keeps registration and address unverified', () => {
    expect(company.registration.verified).toBe(false);
    expect(company.registeredOffice.verified).toBe(false);
    expect(company.registeredOffice.mapUrl).toMatch(/^https:\/\/www\.google\.com\/maps\/search\/\?api=1&query=/);
  });

  it('has six core values and six reasons, within word limits', () => {
    expect(company.coreValues.map((v) => v.id)).toEqual([
      'innovation',
      'integrity',
      'reliability',
      'customer-commitment',
      'safety',
      'service-excellence',
    ]);
    expect(company.whyInnoVigil).toHaveLength(6);
    for (const v of company.coreValues) expect(words(v.description), v.id).toBeLessThanOrEqual(20);
    for (const w of company.whyInnoVigil) expect(words(w.description), w.id).toBeLessThanOrEqual(28);
    expect(words(company.introductionShort)).toBeLessThanOrEqual(30);
    expect(company.background).toHaveLength(2);
  });
});

describe('solutions, services and industries', () => {
  it('has the ten solutions in profile order', () => {
    expect(solutions.map((s) => s.id)).toEqual([
      'cctv',
      'access-control',
      'fire-life-safety',
      'intrusion-detection',
      'structured-cabling',
      'video-door-phones',
      'ai-video-analytics',
      'iot',
      'command-control',
      'video-management',
    ]);
    expectSequentialCollection(solutions);
    for (const s of solutions) {
      expect(words(s.summary), s.id).toBeLessThanOrEqual(32);
      expect(s.offerings.length, s.id).toBeGreaterThan(0);
      expect(s.applications, s.id).toHaveLength(3);
      expect(typeof s.schematic).toBe('string');
    }
  });

  it('has ten services in lifecycle order with valid phases', () => {
    expect(services).toHaveLength(10);
    expectSequentialCollection(services);
    expectSequentialCollection(lifecycle);
    const phases = lifecycle.map((p) => p.id);
    expect(phases).toEqual(['consult', 'design', 'deliver', 'support']);
    let last = 0;
    for (const s of services) {
      const position = phases.indexOf(s.phase);
      expect(position, s.id).toBeGreaterThanOrEqual(last);
      last = position;
      expect(words(s.description), s.id).toBeLessThanOrEqual(26);
    }
    for (const p of lifecycle) expect(words(p.description), p.id).toBeLessThanOrEqual(18);
  });

  it('has the twelve industries in profile order, linked to real solutions', () => {
    expect(industries.map((i) => i.id)).toEqual([
      'corporate-it',
      'banking-finance',
      'government-defence',
      'real-estate-construction',
      'residential',
      'manufacturing',
      'retail-malls',
      'education',
      'healthcare',
      'hospitality',
      'logistics-warehousing',
      'infrastructure',
    ]);
    expectSequentialCollection(industries);
    const solutionIds = new Set(solutions.map((s) => s.id));
    for (const industry of industries) {
      expect(industry.relevantSolutions.length, industry.id).toBeGreaterThanOrEqual(3);
      expect(industry.relevantSolutions.length, industry.id).toBeLessThanOrEqual(4);
      for (const id of industry.relevantSolutions) expect(solutionIds.has(id), `${industry.id} → ${id}`).toBe(true);
      expect(words(industry.description), industry.id).toBeLessThanOrEqual(26);
    }
  });
});

describe('leadership', () => {
  it('lists Heena first, then Rahul, with unconfirmed portrait mapping', () => {
    expect(leaders.map((l) => l.id)).toEqual(['heena-asif-khan', 'rahul-suresh-jadhav']);
    for (const leader of leaders) {
      expect(leader.mappingConfirmed).toBe(false);
      expect(leader.bio).toHaveLength(4);
      expect(leader.focus).toHaveLength(4);
      expect(leader.nameLines.join(' ')).toBe(leader.name);
    }
  });

  it('has every generated portrait derivative on disk', () => {
    const missing = [];
    for (const { portrait } of leaders) {
      const files = [
        ...portraitWidths.flatMap((w) => [`${portrait.base}-${w}.avif`, `${portrait.base}-${w}.webp`]),
        `${portrait.base}-placeholder.webp`,
      ];
      for (const file of files) {
        if (!existsSync(fileURLToPath(new URL(`../../public${file}`, import.meta.url)))) missing.push(file);
      }
    }
    expect(missing).toEqual([]);
  });
});

describe('navigation', () => {
  it('footer links all point at primary routes', () => {
    const routes = new Set(primaryNav.map((n) => n.to));
    for (const group of footerNav) for (const link of group.links) expect(routes.has(link.to), link.to).toBe(true);
    primaryNav.forEach((item, i) => expect(item.index).toBe(expectedIndex(i)));
  });
});

describe('seo', () => {
  it('has a title and a 140–160 character description for every route', () => {
    const routes = ['/', '/about', '/solutions', '/industries', '/leadership', '/contact', '*'];
    expect(Object.keys(seo.routes)).toEqual(routes);
    for (const route of routes) {
      const { title, description } = seo.routes[route];
      expect(title, route).toBeTruthy();
      expect(description.length, route).toBeGreaterThanOrEqual(140);
      expect(description.length, route).toBeLessThanOrEqual(160);
    }
    expect(seo.defaultDescription.length).toBeGreaterThanOrEqual(140);
    expect(seo.defaultDescription.length).toBeLessThanOrEqual(160);
    expect(seo.titleTemplate).toContain('%s');
  });

  it('builds Organization JSON-LD without unsupplied contact fields', () => {
    const ld = organizationJsonLd();
    expect(ld['@type']).toBe('Organization');
    expect(ld.legalName).toBe(company.legalName);
    expect(ld.address['@type']).toBe('PostalAddress');
    expect(ld.address.postalCode).toBe('400069');
    expect(ld.founder.map((f) => f.name)).toEqual(['Heena Asif Khan', 'Rahul Suresh Jadhav']);
    expect(ld).not.toHaveProperty('telephone');
    expect(ld).not.toHaveProperty('email');
    if (seo.siteUrl) expect(ld.url).toBe(seo.siteUrl);
    else expect(ld).not.toHaveProperty('url');
  });
});

describe('publication', () => {
  it('keeps gated content off and every checklist item in a known state', () => {
    expect(publication.flags.showRegistrationParticulars).toBe(false);
    expect(publication.flags.portraitTreatment).toBe('mono');
    const ids = publication.checklist.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const entry of publication.checklist) {
      expect(['pending', 'approved', 'rejected'], entry.id).toContain(entry.status);
      expect(entry.area && entry.item && entry.source, entry.id).toBeTruthy();
    }
    for (const required of ['portrait-mapping', 'camera-model-licence', 'enquiry-service', 'site-domain']) {
      expect(ids).toContain(required);
    }
  });
});
