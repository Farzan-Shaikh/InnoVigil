import Page from '../../components/layout/Page.jsx';
import Section from '../../components/ui/Section.jsx';
import BrandPortfolio from '../../components/credibility/BrandPortfolio.jsx';
import ProjectExperience from '../../components/credibility/ProjectExperience.jsx';
import { colors } from '../../design/tokens.js';

/*
 * DEVELOPMENT ONLY: /__preview/credibility (registered in App.jsx behind
 * import.meta.env.DEV, so neither the route nor these fixtures reach a
 * production build). Every name below is deliberately fictional and marked
 * as a sample; none of it is publishable content.
 */

const svg = (label, w = 160, h = 48) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" fill="none" stroke="${colors.slate600}"/><text x="${w / 2}" y="${h / 2 + 5}" text-anchor="middle" font-family="Arial, sans-serif" font-size="14" fill="${colors.slate600}">${label}</text></svg>`,
  )}`;

const approved = { status: 'approved', approvedBy: 'Fixture reviewer', date: '2027-01-01' };

const brandFixture = {
  enabled: true,
  heading: 'Technology we work with',
  intro: 'Fixture data for design review. Brands are listed with their permission and with the relationship each has confirmed.',
  entries: [
    {
      id: 'sample-optics',
      name: 'Sample Optics (fixture)',
      relationship: 'authorised-partner',
      relationshipLabel: 'Authorised partner',
      categories: ['CCTV surveillance'],
      logo: { src: svg('SAMPLE OPTICS'), width: 160, height: 48 },
      logoPermission: { granted: true, source: 'Fixture' },
      approval: approved,
    },
    {
      id: 'example-access',
      name: 'Example Access Co. (fixture)',
      relationship: 'products-supplied',
      categories: ['Access control', 'Video door phones'],
      logo: null,
      approval: approved,
    },
    {
      id: 'placeholder-networks',
      name: 'Placeholder Networks (fixture)',
      relationship: 'technology-used',
      categories: ['Structured cabling'],
      // A logo without permission must fall back to the name in text.
      logo: { src: svg('PLACEHOLDER'), width: 160, height: 48 },
      logoPermission: { granted: false },
      approval: approved,
    },
    {
      id: 'demo-alarm',
      name: 'Demo Alarm Systems (fixture)',
      relationship: 'distributor',
      relationshipLabel: 'Distributor',
      categories: ['Fire & life safety', 'Intrusion detection'],
      description: 'One-line description approved by the client would appear here.',
      logo: { src: svg('DEMO ALARM'), width: 160, height: 48 },
      logoPermission: { granted: true, source: 'Fixture' },
      approval: approved,
    },
    {
      id: 'unapproved',
      name: 'Unapproved Brand (fixture, must not render)',
      relationship: 'distributor',
      approval: { status: 'pending' },
    },
  ],
};

const projectFixture = {
  enabled: true,
  heading: 'Project experience',
  intro: 'Fixture data for design review. Selected projects, published with each organisation’s permission.',
  entries: [
    {
      id: 'fixture-residential',
      organisation: 'Example Housing Society (fixture)',
      title: 'Surveillance and visitor entry for a residential complex',
      location: 'Sample City',
      industry: 'residential',
      solutions: ['cctv', 'video-door-phones', 'access-control'],
      workPerformed: ['Site survey', 'System design', 'Installation and commissioning'],
      description: 'Fixture text: two or three factual sentences about the scope of work would appear here once approved.',
      photos: [
        { src: svg('FIXTURE PHOTO', 800, 600), width: 800, height: 600, alt: 'Fixture placeholder for a client-supplied installation photograph', credit: 'Fixture' },
      ],
      period: { start: '2027-01', end: '2027-03' },
      attribution: 'innovigil',
      evidence: [{ type: 'work order', reference: 'FIXTURE-001' }],
      permission: { granted: true, by: 'Fixture contact', date: '2027-04-02' },
      approval: approved,
    },
    {
      id: 'fixture-branches',
      organisation: 'Sample Finance Branch Network (fixture)',
      title: 'Branch recording and after-hours alarms',
      location: 'Sample Region',
      industry: 'banking-finance',
      solutions: ['cctv', 'intrusion-detection'],
      workPerformed: ['Maintenance', 'Upgrades'],
      description: 'Fixture text for work from the founders’ previous professional experience, which must never read as company history.',
      photos: [],
      period: { start: '2019-06', end: '2021-12' },
      attribution: 'founders-previous',
      evidence: [{ type: 'completion certificate', reference: 'FIXTURE-002' }],
      permission: { granted: true, by: 'Fixture contact', date: '2027-04-02' },
      approval: approved,
    },
    {
      id: 'fixture-unpermitted',
      organisation: 'Unpermitted Org (fixture, must not render)',
      title: 'Must not render',
      attribution: 'innovigil',
      evidence: [],
      permission: { granted: false },
      approval: approved,
    },
  ],
};

export default function CredibilityPreview() {
  return (
    <Page route="*">
      <Section theme="dark" orbs="quiet" className="pb-12 pt-[calc(var(--header-safe)+4rem)]" aria-labelledby="preview-title">
        <div className="shell">
          <p className="type-kicker text-slate-300">Development preview · fixture data only</p>
          <h1 id="preview-title" className="type-heading mt-4 text-heading-xl">
            Credibility sections
          </h1>
          <p className="mt-6 max-w-[38rem] text-slate-300">
            Both sections render nothing in production until the client approves real entries in src/content/brands.js and
            src/content/projects.js. Each is shown here on both surfaces.
          </p>
        </div>
      </Section>
      <BrandPortfolio portfolio={brandFixture} id="preview-brands-light" />
      <ProjectExperience collection={projectFixture} id="preview-projects-dark" />
      <BrandPortfolio portfolio={brandFixture} theme="dark" orbs="quiet" id="preview-brands-dark" />
      <ProjectExperience collection={projectFixture} theme="light" orbs="light" id="preview-projects-light" />
    </Page>
  );
}
