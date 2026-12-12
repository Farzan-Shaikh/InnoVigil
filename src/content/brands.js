// Technology brand portfolio (Phase 2). Owner: Content & visual assets.
//
// DISABLED until the client confirms each relationship and logo permission.
// Do not add unverified names here: this module ships in the public bundle.
// Candidate brands awaiting confirmation are tracked outside the bundle in
// docs/pending/brand-portfolio.pending.json.
//
// Entry shape:
// {
//   id: 'example-brand',
//   name: 'Example Brand',
//   relationship: 'authorised-partner' | 'distributor' | 'system-integrator' | 'products-supplied' | 'technology-used',
//   relationshipLabel: 'Authorised partner',   // exact wording approved by the client
//   categories: ['CCTV surveillance'],          // product categories
//   description: 'Optional one-line description approved by the client.',
//   logo: { src: '/images/brands/example.svg', width: 160, height: 48 } | null,
//   logoPermission: { granted: true, source: 'Email from brand, 2027-01-10' },
//   approval: { status: 'approved', approvedBy: 'Client name', date: '2027-01-12' },
// }

export const RELATIONSHIP_LABELS = {
  'authorised-partner': 'Authorised partner',
  distributor: 'Distributor',
  'system-integrator': 'System integrator',
  'products-supplied': 'Products supplied and installed',
  'technology-used': 'Technology used in our systems',
};

export const brandPortfolio = {
  enabled: false,
  heading: 'Technology we work with',
  intro: 'Brands are listed with their permission and with the relationship each has confirmed.',
  entries: [],
};

/** Entries that may be shown publicly: section enabled, relationship approved. */
export function publishedBrands(portfolio = brandPortfolio) {
  if (!portfolio.enabled) return [];
  return portfolio.entries.filter((e) => e.approval?.status === 'approved' && e.relationship && e.name);
}

/** A third-party logo may only be drawn when its use has been permitted. */
export function canShowLogo(entry) {
  return Boolean(entry?.logo?.src && entry.logoPermission?.granted === true);
}
