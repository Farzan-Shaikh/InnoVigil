// Page headlines and display copy (frontend-owned).
//
// Page h1s (and the closing call to action) are line arrays for the uppercase
// display type: each entry is a deliberate line break and `*word*` marks the
// one accent word. Section headings are plain sentence-case strings; the
// browser balances their line breaks, so nothing is forced on narrow screens.
// Facts come from company.js and friends, never from here.

export const home = {
  hero: {
    lines: ['*Integrated*', 'security and', 'surveillance.'],
    lede: 'InnoVigil Technologies designs, installs and maintains electronic security systems: CCTV surveillance, access control, fire and intrusion alarms, and AI video analytics.',
    ctaPrimary: { to: '/contact', label: 'Discuss a project' },
    ctaSecondary: { to: '/solutions', label: 'Explore solutions' },
  },
  statement: {
    title: 'Protecting people, premises and assets with security systems that work as one.',
    link: { to: '/about', label: 'About InnoVigil' },
  },
  solutions: {
    title: 'Ten security solutions, designed to work together',
    intro:
      'Surveillance, access, safety, networks and analytics are designed to share information, so the people responsible for a site see one picture instead of ten.',
    // Shown with photographs on the Home page (the systems named in the hero); the other four are listed below them.
    featured: ['cctv', 'access-control', 'fire-life-safety', 'intrusion-detection', 'ai-video-analytics', 'command-control'],
    more: 'Also',
    link: { to: '/solutions', label: 'All solutions and services' },
  },
  lifecycle: {
    title: 'One accountable partner at every stage',
    intro: 'From the first site survey to ongoing maintenance, one team remains accountable for the system.',
  },
  industries: {
    title: 'Sectors InnoVigil designs for',
    intro: 'Offices, banks, factories, hospitals and housing societies each have their own risks and routines.',
    link: { to: '/industries', label: 'How each sector is approached' },
  },
};

export const contactCta = {
  lines: ['Let’s secure', '*what matters*.'],
  text: 'Tell us about your site and what needs protecting. We will help you scope the right system.',
  cta: { to: '/contact', label: 'Contact InnoVigil' },
};

export const about = {
  hero: {
    lines: ['Innovation', 'meets *vigilance*.'],
    intro: 'An electronic security, surveillance and system integration company with its registered office in Mumbai.',
  },
  background: { title: 'An electronic security company built around integration', link: { to: '/leadership', label: 'Meet the founders' } },
  mission: { title: 'Mission' },
  vision: { title: 'Vision' },
  values: { title: 'What InnoVigil stands for' },
  approach: {
    title: 'One accountable team, from first consultation to long-term support',
    // The activities named in company.approachStatement, in project order.
    steps: ['Risk assessment', 'System design', 'Product supply', 'Installation', 'Commissioning', 'Maintenance'],
    link: { to: '/solutions', label: 'Services in detail' },
  },
  why: { title: 'Why work with InnoVigil' },
  // CIN and incorporation date are added to these rows once verified (publication.flags).
  registration: { title: 'Company information' },
};

export const solutionsPage = {
  hero: {
    lines: ['Designed,', 'installed,', '*supported*.'],
    intro: 'Ten solution categories, and the services that carry each one from consultation to long-term support.',
    figures: ['cctv', 'access-control', 'ai-video-analytics', 'command-control'],
  },
  index: { title: 'Ten solutions, integrated into one system' },
  services: { title: 'Services from the first survey to long-term support' },
  labels: { offerings: 'Offerings', applications: 'Typical applications' },
  note: 'Product ranges and brands are specified per project after a site assessment.',
};

export const industriesPage = {
  hero: {
    lines: ['Every site', 'has its own', '*risks*.'],
    intro: 'The sectors InnoVigil designs for, and what shapes the security of each one.',
  },
  list: { title: 'Twelve sectors and what shapes their security' },
  // Display grouping of the twelve sectors (ids from src/content/industries.js; each appears once).
  groups: [
    { id: 'business', title: 'Business and commerce', industries: ['corporate-it', 'banking-finance', 'retail-malls', 'hospitality'] },
    {
      id: 'industry',
      title: 'Industry and infrastructure',
      industries: ['manufacturing', 'logistics-warehousing', 'real-estate-construction', 'infrastructure'],
    },
    { id: 'public', title: 'Public services and homes', industries: ['government-defence', 'education', 'healthcare', 'residential'] },
  ],
  labels: { details: 'What shapes security', solutions: 'Relevant solutions' },
};

export const leadershipPage = {
  hero: {
    lines: ['Led by its', '*founders*.'],
    intro: 'InnoVigil Technologies is led by its two founders and directors.',
  },
  labels: { designation: 'Designation', responsibilities: 'Responsibilities', focus: 'Focus areas', biography: 'Full biography' },
};

export const contactPage = {
  hero: {
    lines: ['Contact', '*InnoVigil*.'],
    intro: 'For security consultation, system design, installation or maintenance enquiries.',
  },
  office: { title: 'Registered office', mapLabel: 'Open in Google Maps' },
  channels: {
    title: 'Email and telephone',
    pending: 'Official email and telephone details will be published here once confirmed.',
  },
  form: {
    title: 'Tell us about your project',
    intro: 'A few details about the site and what needs protecting are enough to start.',
    sectorPlaceholder: 'Select a sector',
    interestsLegend: 'Areas of interest',
    sending: 'Sending…',
    sentTitle: 'Enquiry received.',
    sentText: 'Thank you for reaching out to InnoVigil. Our team will get back to you shortly.',
    sendAnother: 'Send another enquiry',
    failed: 'We couldn’t submit your enquiry. Please try again.',
    limited: 'Several enquiries were sent in a short time. Please try again in a few minutes.',
  },
};

export const notFound = {
  lines: ['Page not', '*found*.'],
  text: 'The page you were looking for could not be found or may have moved.',
  cta: { to: '/', label: 'Return home' },
};

export const footer = {
  summary: 'Electronic security, surveillance and system integration: consultation, design, installation and long-term support.',
  office: 'Registered office',
  map: 'Open in Google Maps',
  top: 'Back to top',
};
