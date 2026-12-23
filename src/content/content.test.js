import { describe, it, expect } from 'vitest';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { company } from './company.js';
import { solutions } from './solutions.js';
import { services, lifecycle } from './services.js';
import { industries } from './industries.js';
import { founderNamesText, leaderAnchorAliases, leaders, portraitWidths } from './leadership.js';
import { FOUNDER_NAMES } from './founders.js';
import { primaryNav, footerNav } from './navigation.js';
import { seo, organizationJsonLd } from './seo.js';
import { publication } from './publication.js';
import { photos, photoWidths, solutionPhotos, industryPhotos, featurePhotos, getPhoto, widthsFor } from './photography.js';
import { brandPortfolio, publishedBrands, RELATIONSHIP_LABELS } from './brands.js';
import { projectExperience, publishedProjects, ATTRIBUTION_LABELS } from './projects.js';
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
  photography: { photos, solutionPhotos, industryPhotos, featurePhotos },
  brandPortfolio,
  RELATIONSHIP_LABELS,
  projectExperience,
  ATTRIBUTION_LABELS,
};

const repoFile = (relative) => fileURLToPath(new URL(`../../${relative}`, import.meta.url));
const readRepoFile = (relative) => readFileSync(repoFile(relative), 'utf8');
const MARKETING_IMAGE = 'client marketing image (described in the Phase-2 brief; image file not supplied to the workspace)';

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

  it('keeps the primary tagline as `tagline` and adds the secondary tagline', () => {
    expect(company.taglines).toEqual({
      primary: 'Innovation Meets Vigilance.',
      secondary: 'Secure Today. Smarter Tomorrow.',
    });
    expect(company.tagline).toBe(company.taglines.primary);
    expect(organizationJsonLd().slogan).toBe(company.taglines.primary);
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

  it('uses sentence case for solution and industry titles', () => {
    const acronyms = new Set(['CCTV', 'AI', 'IoT', 'IT', 'VMS', 'PPE']);
    const notSentenceCase = [...solutions, ...industries]
      .map(({ title }) => title)
      .filter((title) => {
        const [first, ...rest] = title.split(' ');
        return first[0] !== first[0].toUpperCase() || rest.some((word) => word !== word.toLowerCase() && !acronyms.has(word));
      });
    expect(notSentenceCase).toEqual([]);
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
    expect(leaders.map((l) => l.id)).toEqual(['heena-khan', 'rahul-jadhav']);
    for (const leader of leaders) {
      expect(leader.mappingConfirmed).toBe(false);
      expect(leader.bio).toHaveLength(4);
      expect(leader.focus).toHaveLength(4);
      expect(leader.nameLines.join(' ')).toBe(leader.name);
    }
  });

  it('uses exactly the corrected display names, with roles kept separate', () => {
    expect(FOUNDER_NAMES).toEqual({ heena: 'Heena Khan', rahul: 'Rahul Jadhav' });
    expect(leaders.map((l) => l.name)).toEqual(['Heena Khan', 'Rahul Jadhav']);
    expect(founderNamesText).toBe('Heena Khan and Rahul Jadhav');
    for (const leader of leaders) {
      // No middle names, titles or honorifics in the name field.
      expect(leader.name, leader.id).toMatch(/^[A-Z][a-z]+ [A-Z][a-z]+$/);
      expect(leader.name, leader.id).not.toMatch(/\b(?:Mr|Mrs|Ms|Miss|Dr|Shri|Smt)\b/);
      expect(leader.nameLines, leader.id).toEqual([leader.name]);
      expect(leader.portrait.alt, leader.id).toBe(`Portrait of ${leader.name}, Founder and Director of InnoVigil Technologies`);
      expect(leader.role).toBe('Founder & Director');
      expect(leader.department.length).toBeGreaterThan(0);
    }
    expect(company.background[1]).toContain('founded by Heena Khan and Rahul Jadhav.');
    expect(seo.routes['/leadership'].description).toContain('Heena Khan and Rahul Jadhav');
  });

  it('never publishes the earlier spellings, outside the unrendered registration record', () => {
    const old = /\b(?:hina|asif|suresh)\b/i;
    // Excepted: the registration record and the old fragment ids kept as link aliases
    // (neither is rendered; tests/e2e/founders.spec.js checks the pages themselves).
    const hits = strings
      .filter(({ path }) => !path.startsWith('content.company.registration.') && !/\.legacyIds\[\d+\]$/.test(path))
      .filter(({ value }) => old.test(value))
      .map(({ path }) => path);
    expect(hits).toEqual([]);
    // The registration record keeps the profile's spelling for verification only.
    expect(company.registration.directors).toHaveLength(2);
  });

  it('keeps old founder anchors working through aliases', () => {
    expect(leaderAnchorAliases).toEqual({ 'hina-khan': 'heena-khan', 'heena-asif-khan': 'heena-khan', 'rahul-suresh-jadhav': 'rahul-jadhav' });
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
    expect(ld.founder.map((f) => f.name)).toEqual(['Heena Khan', 'Rahul Jadhav']);
    expect(ld.founder.every((f) => f['@type'] === 'Person')).toBe(true);
    expect(ld).not.toHaveProperty('telephone');
    expect(ld).not.toHaveProperty('email');
    if (seo.siteUrl) expect(ld.url).toBe(seo.siteUrl);
    else expect(ld).not.toHaveProperty('url');
  });
});

describe('publication', () => {
  const ids = publication.checklist.map((c) => c.id);

  it('keeps gated content off and every checklist item in a known state', () => {
    expect(publication.flags.showRegistrationParticulars).toBe(false);
    expect(publication.flags.portraitTreatment).toBe('colour');
    expect(new Set(ids).size).toBe(ids.length);
    for (const entry of publication.checklist) {
      expect(['pending', 'approved', 'rejected'], entry.id).toContain(entry.status);
      expect(entry.area && entry.item && entry.source, entry.id).toBeTruthy();
    }
    for (const required of [
      'portrait-mapping',
      'camera-model-licence',
      'enquiry-service',
      'site-domain',
      'legal-name',
      'secondary-tagline',
      'managed-services',
      'stock-photography',
      'marketing-image',
      'brand-portfolio',
      'project-references',
      'certifications',
    ]) {
      expect(ids).toContain(required);
    }
  });

  it('cites the marketing image the same way wherever it is the source', () => {
    for (const id of ['secondary-tagline', 'managed-services', 'marketing-image', 'service-capabilities']) {
      expect(publication.checklist.find((c) => c.id === id).source, id).toContain(MARKETING_IMAGE);
    }
  });

  it('is mirrored in docs/PUBLICATION_CHECKLIST.md and docs/BUSINESS_INFORMATION.md', () => {
    const checklistDoc = readRepoFile('docs/PUBLICATION_CHECKLIST.md');
    const registerDoc = readRepoFile('docs/BUSINESS_INFORMATION.md');
    expect(ids.filter((id) => !checklistDoc.includes(`\`${id}\``))).toEqual([]);
    expect(ids.filter((id) => !registerDoc.includes(`\`${id}\``))).toEqual([]);
    // Table cells may be padded by a formatter, so allow any spacing around the pipe.
    expect(checklistDoc).toMatch(new RegExp(`\`portraitTreatment\`\\s*\\|\\s*\`'${publication.flags.portraitTreatment}'\``));
  });
});

describe('photography', () => {
  const entries = Object.entries(photos);

  it('uses the contract widths', () => {
    expect(photoWidths).toEqual([640, 1024, 1600, 2200]);
  });

  it('gives every solution, industry and page feature a manifest photograph', () => {
    expect(Object.keys(solutionPhotos).sort()).toEqual(solutions.map((s) => s.id).sort());
    expect(Object.keys(industryPhotos).sort()).toEqual(industries.map((i) => i.id).sort());
    expect(Object.keys(featurePhotos).sort()).toEqual(
      ['homeIntro', 'aboutOverview', 'aboutApproach', 'solutionsHero', 'industriesHero', 'contact'].sort(),
    );
    const used = [...Object.values(solutionPhotos), ...Object.values(industryPhotos), ...Object.values(featurePhotos)];
    expect(used.filter((id) => getPhoto(id) === null)).toEqual([]);
    // No manifest entry without a place on the site.
    expect(Object.keys(photos).filter((id) => !used.includes(id))).toEqual([]);
    expect(getPhoto(undefined)).toBeNull();
  });

  it('describes each photograph without claiming it shows InnoVigil work', () => {
    for (const [id, photo] of entries) {
      expect(id).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
      expect(photo.base, id).toBe(`/images/photos/${id}`);
      expect(photo.alt.length, id).toBeGreaterThanOrEqual(20);
      expect(photo.alt.length, id).toBeLessThanOrEqual(125);
      expect(photo.alt, id).not.toMatch(/innovigil|\bour\b|\bwe\b|\binstalled by\b|\bproject\b|\bclient\b/i);
      expect(photo.alt, id).not.toMatch(/^(image|photo|picture) of/i);
      expect(photo.focal, id).toMatch(/^(?:100|\d{1,2})% (?:100|\d{1,2})%$/);
      if (photo.source !== 'Client') expect(photo.illustrative, id).toBe(true);
    }
  });

  it('records source, licence and credit for each photograph', () => {
    for (const [id, photo] of entries) {
      expect(['Unsplash', 'Wikimedia Commons', 'Openverse', 'Client'], id).toContain(photo.source);
      expect(photo.sourceUrl, id).toMatch(/^https:\/\//);
      expect(photo.licenceUrl, id).toMatch(/^https:\/\//);
      expect(photo.licence, id).toBeTruthy();
      expect(photo.credit.name, id).toBeTruthy();
      expect(photo.credit.url, id).toMatch(/^https:\/\//);
      expect(typeof photo.attributionRequired, id).toBe('boolean');
      if (photo.source === 'Unsplash') {
        expect(photo.sourceUrl, id).toMatch(/^https:\/\/unsplash\.com\/photos\/[A-Za-z0-9_-]+$/);
        expect(photo.credit.url, id).toMatch(/^https:\/\/unsplash\.com\/@[\w.-]+$/);
        expect(photo.licence, id).toBe('Unsplash License');
        expect(photo.licenceUrl, id).toBe('https://unsplash.com/license');
        expect(photo.attributionRequired, id).toBe(false);
      }
    }
    // Each source photograph is used once.
    const sources = entries.map(([, photo]) => photo.sourceUrl);
    expect(new Set(sources).size).toBe(sources.length);
  });

  it('has a master of 2200 to 2400 px (3200 px for wide photographs) and every derivative on disk', () => {
    const problems = [];
    for (const [id, photo] of entries) {
      const longSide = Math.max(photo.width, photo.height);
      const max = photo.wideWidths?.length ? Math.max(...photo.wideWidths) : 2400;
      if (longSide < 2200 || longSide > max) problems.push(`${id}: long side ${longSide}`);
      if (photo.wideWidths?.some((w) => w > photo.width)) problems.push(`${id}: a wide width exceeds the master`);
      if (!existsSync(repoFile(`assets/photography/${id}.jpg`))) problems.push(`${id}: master missing`);
      for (const w of widthsFor(photo)) {
        for (const ext of ['avif', 'webp']) {
          const file = `public${photo.base}-${w}.${ext}`;
          if (!existsSync(repoFile(file))) problems.push(`${id}: ${file} missing`);
        }
      }
    }
    expect(problems).toEqual([]);
  });

  it('keeps every 1600 px AVIF within the 300 KB budget', () => {
    const over = entries
      .map(([id, photo]) => [id, repoFile(`public${photo.base}-1600.avif`)])
      .filter(([, file]) => existsSync(file) && statSync(file).size > 300 * 1024)
      .map(([id]) => id);
    expect(over).toEqual([]);
  });

  it('credits every photograph in docs/PHOTO_CREDITS.md', () => {
    const doc = readRepoFile('docs/PHOTO_CREDITS.md');
    const missing = entries
      .filter(([id, photo]) => !doc.includes(`\`${id}\``) || !doc.includes(photo.sourceUrl) || !doc.includes(photo.credit.url))
      .map(([id]) => id);
    expect(missing).toEqual([]);
  });
});

describe('credibility sections', () => {
  it('stay disabled and empty until evidence and permission exist', () => {
    expect(brandPortfolio.enabled).toBe(false);
    expect(brandPortfolio.entries).toEqual([]);
    expect(publishedBrands()).toEqual([]);
    expect(projectExperience.enabled).toBe(false);
    expect(projectExperience.entries).toEqual([]);
    expect(publishedProjects()).toEqual([]);
  });

  it('keep candidate brands and projects in docs/pending, outside the bundle', () => {
    for (const name of ['brand-portfolio.pending.json', 'project-references.pending.json']) {
      const data = JSON.parse(readRepoFile(`docs/pending/${name}`));
      expect(data.status, name).toBe('withheld');
      expect(data.entries.length, name).toBeGreaterThan(0);
      for (const entry of data.entries) expect(entry.approval.status, `${name}: ${entry.id}`).toBe('pending');
    }
    const srcDir = repoFile('src');
    const importsPending = readdirSync(srcDir, { recursive: true })
      .filter((file) => /\.(?:js|jsx)$/.test(file))
      .filter((file) => /(?:from\s+|import\s*\(\s*)['"][^'"]*pending/.test(readFileSync(path.join(srcDir, file), 'utf8')));
    expect(importsPending).toEqual([]);
  });
});
