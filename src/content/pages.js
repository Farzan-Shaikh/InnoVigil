// Page headlines and display copy (orchestrator-owned).
// Line arrays are deliberate line breaks for the display typography; `*word*`
// marks an accent in industrial red. Red accents are reserved for page
// headlines (h1), the closing call to action and the 404 page; section
// headings stay monochrome so the red keeps its meaning.
// Facts come from company.js and friends, never from here.

export const home = {
  hero: {
    label: 'Electronic security · Surveillance · System integration',
    labelShort: 'Surveillance · Integration',
    lines: ['Intelligent', 'security.', '*Smarter*', 'protection.'],
    ctaPrimary: { to: '/contact', label: 'Discuss a project' },
    ctaSecondary: { to: '/solutions', label: 'Explore solutions' },
    caption: 'Fig. 01 — Illustrative 3D model',
  },
  statement: {
    tag: 'Innovation meets vigilance',
    lines: ['Security that works', 'as one system,', 'from first survey', 'to long-term support.'],
    link: { to: '/about', label: 'About InnoVigil' },
  },
  solutions: {
    label: 'Solutions',
    lines: ['Ten disciplines.', 'Designed to connect.'],
    intro:
      'Surveillance, access, safety, networks and analytics are designed to share information, so the people responsible for a site see one picture instead of ten.',
    link: { to: '/solutions', label: 'All solutions & services' },
  },
  lifecycle: {
    label: 'Approach',
    lines: ['One partner,', 'every stage.'],
    intro: 'From the first site survey to ongoing maintenance, one team remains accountable for the system.',
  },
  industries: {
    label: 'Industries',
    lines: ['Designed around', 'how each environment', 'operates.'],
    link: { to: '/industries', label: 'Explore industries' },
  },
  leadership: {
    label: 'Leadership',
    lines: ['Founded on', 'experience.'],
    link: { to: '/leadership', label: 'Meet the founders' },
  },
};

export const contactCta = {
  label: 'Start a conversation',
  lines: ['Let’s secure', '*what matters*.'],
  text: 'Tell us about your site and what needs protecting. We will help you scope the right system.',
  cta: { to: '/contact', label: 'Contact InnoVigil' },
};

export const about = {
  hero: { label: 'About', lines: ['Innovation', 'meets *vigilance*.'] },
  background: { label: 'Background', lines: ['A security partner', 'built for integration.'] },
  mission: { label: 'Mission' },
  vision: { label: 'Vision' },
  values: { label: 'Core values', lines: ['What we', 'stand for.'] },
  approach: { label: 'Business approach', lines: ['How a project', 'runs.'], link: { to: '/solutions', label: 'Services in detail' } },
  why: { label: 'Why InnoVigil', lines: ['Why', 'InnoVigil.'] },
  registration: { label: 'Company', title: 'Company information' },
};

export const solutionsPage = {
  hero: {
    label: 'Solutions & Services',
    lines: ['Designed,', 'installed,', '*supported*.'],
    intro:
      'Ten solution categories and the services that carry them from consultation to long-term support. Each system is scoped to the site, then integrated so the parts work together.',
    figures: ['cctv', 'access-control', 'ai-video-analytics', 'command-control'],
  },
  index: { label: 'Solution index', lines: ['What we', 'integrate.'] },
  services: { label: 'Services', lines: ['From survey', 'to support.'] },
  note: 'Product ranges and brands are specified per project after a site assessment.',
};

export const industriesPage = {
  hero: {
    label: 'Industries',
    lines: ['Every site', 'has its own', '*risks*.'],
    intro:
      'Every environment carries different risks, routines and people. These are the sectors InnoVigil designs for, and the security considerations that shape each system.',
  },
  list: { label: 'Twelve sectors' },
};

export const leadershipPage = {
  hero: {
    label: 'Leadership',
    lines: ['Led by its', '*founders*.'],
    intro: 'InnoVigil Technologies is led by its two founders and directors.',
  },
};

export const contactPage = {
  hero: {
    label: 'Contact',
    lines: ['Contact', '*InnoVigil*.'],
    intro: 'For security consultation, system design, installation or maintenance enquiries.',
  },
  office: { label: 'Registered office' },
  channels: {
    label: 'Email & telephone',
    pending: 'Official email and telephone details will be published here once confirmed.',
  },
  form: {
    label: 'Business enquiry',
    title: 'Tell us about your project',
    notConfigured:
      'Online enquiries are not connected yet, so this form cannot send messages. The registered office address is listed on this page.',
    sending: 'Sending…',
    sent: 'Thank you. Your enquiry has been received.',
    failed: 'Your enquiry could not be sent. Please try again later.',
  },
};

export const notFound = {
  lines: ['Signal', '*lost*.'],
  text: 'The page you were looking for could not be found or may have moved.',
};
