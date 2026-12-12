// Project experience (Phase 2). Owner: Content & visual assets.
//
// DISABLED until the client supplies evidence and permission for each project.
// Do not add unverified projects here: this module ships in the public bundle.
// Previously identified references awaiting evidence are tracked outside the
// bundle in docs/pending/project-references.pending.json.
//
// A photograph of a building, or of a camera at a location, is not evidence of
// who installed its security system. Only client-supplied installation
// photographs with permission may be attached to a project.
//
// Entry shape:
// {
//   id: 'example-project',
//   organisation: 'Organisation name (as approved)',
//   title: 'Short project title',
//   location: 'City, State',
//   industry: 'banking-finance',              // id from industries.js
//   solutions: ['cctv', 'access-control'],    // ids from solutions.js
//   workPerformed: ['Site survey', 'Installation and commissioning'],
//   description: 'Two or three factual sentences.',
//   photos: [{ src, width, height, alt, credit }],   // actual installation photographs only
//   period: { start: '2027-01', end: '2027-03' },
//   attribution: 'innovigil' | 'founders-previous',  // whose experience this is
//   evidence: [{ type: 'work order' | 'completion certificate' | 'invoice', reference: '...' }],
//   permission: { granted: true, by: 'Organisation contact', date: '2027-04-02' },
//   approval: { status: 'approved', approvedBy: 'Client name', date: '2027-04-05' },
// }

export const ATTRIBUTION_LABELS = {
  innovigil: 'Delivered by InnoVigil',
  'founders-previous': 'From the founders’ previous professional experience',
};

export const projectExperience = {
  enabled: false,
  heading: 'Project experience',
  intro: 'Selected projects, published with each organisation’s permission.',
  entries: [],
};

/** Entries that may be shown publicly: section enabled, approved, permitted, evidenced and attributed. */
export function publishedProjects(collection = projectExperience) {
  if (!collection.enabled) return [];
  return collection.entries.filter(
    (e) =>
      e.approval?.status === 'approved' &&
      e.permission?.granted === true &&
      Array.isArray(e.evidence) &&
      e.evidence.length > 0 &&
      Boolean(ATTRIBUTION_LABELS[e.attribution]),
  );
}
