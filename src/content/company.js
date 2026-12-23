// Company facts and corporate copy.
// Source: references/InnoVigil_Company_Profile.pdf (draft for verification).
// Everything here is pending client approval; see src/content/publication.js.
// Status of every business fact (published, hidden, withheld, not supplied):
// docs/BUSINESS_INFORMATION.md.

import { FOUNDER_NAMES } from './founders.js';

// Primary: profile §12. Secondary: the client marketing image described in the
// Phase-2 brief (the image file itself was not supplied). Both are proposed copy.
const taglines = {
  primary: 'Innovation Meets Vigilance.',
  secondary: 'Secure Today. Smarter Tomorrow.',
};

// Who the company is and where, in one sentence: the Home page introduction, and the
// opening of the company background.
const summary =
  'InnoVigil Technologies is an electronic security, surveillance and system integration company with its registered office in Mumbai.';

// Profile §1, sentence by sentence (see `introduction` and `introductionLead` below).
const introduction = [
  'InnoVigil Technologies is a technology-driven electronic security, surveillance and system integration company.',
  'It focuses on intelligent, reliable and scalable security solutions.',
  'Its offering combines AI, IoT and integrated security systems to protect people, premises, assets and infrastructure.',
  'The company works on every stage of a project, from consultation and design to installation, maintenance and technical support.',
];

export const company = {
  legalName: 'InnoVigil Technologies Private Limited',
  shortName: 'InnoVigil',
  displayName: 'InnoVigil Technologies',
  // `tagline` stays for existing consumers (SEO slogan, pages); it is the primary tagline.
  tagline: taglines.primary,
  taglines,
  positioning: ['Intelligent Security.', 'Integrated Solutions.', 'Smarter Protection.'],

  // Profile §1. Scope wording ("across India") and the "proposed" qualifier removed.
  introduction: introduction.join(' '),
  // The About page shows the first three sentences: the fourth (every stage of a project)
  // is the subject of the approach statement, set out further down the same page.
  introductionLead: introduction.slice(0, 3).join(' '),

  introductionShort:
    'InnoVigil designs, installs and supports integrated security systems, combining surveillance, AI and IoT to protect people, premises, assets and infrastructure.',

  summary,

  // Founders' experience is their personal experience, not company history.
  background: [
    `${summary} ` +
      'It brings surveillance, access control, fire and life safety, intrusion detection, networking and AI-based analytics together as one coordinated system.',
    `The company was founded by ${FOUNDER_NAMES.heena} and ${FOUNDER_NAMES.rahul}. ` +
      'Between them, their personal experience covers the electronic security and surveillance industry since 2009, as well as construction, finance and banking.',
  ],

  approachStatement:
    'InnoVigil provides a single point of contact from first consultation to long-term support. ' +
    'Risk assessment, system design, product supply, installation, commissioning and maintenance are coordinated through one accountable team. ' +
    'Organisations deal with one partner instead of coordinating several suppliers.',

  registeredOffice: {
    lines: ['205, Kalyan Bhuvan, Teli Gally', 'Opp. Madina Masjid, Andheri East', 'Mumbai 400069', 'Maharashtra, India'],
    city: 'Mumbai',
    region: 'Maharashtra',
    postalCode: '400069',
    country: 'IN',
    mapUrl:
      'https://www.google.com/maps/search/?api=1&query=' +
      encodeURIComponent('205 Kalyan Bhuvan, Teli Gally, Andheri East, Mumbai 400069'),
    verified: false,
  },

  // Hidden until publication.flags.showRegistrationParticulars is enabled.
  // `directors` is the registration record as written in the profile (§6), kept
  // for verification against the Certificate of Incorporation. It is never
  // rendered: pages name the directors with the display names in founders.js.
  registration: {
    cin: 'U80200MH2026PTC478350',
    incorporationDate: '2026-12-04',
    incorporationDateLabel: '4 December 2026',
    directors: ['Heena Asif Khan', 'Rahul Suresh Jadhav'],
    verified: false,
  },

  // "To be updated" in the profile. Never invent these.
  contact: { email: null, phone: null, website: null },

  // Profile §5, verbatim. Proposed copy.
  mission:
    'To protect people, assets and infrastructure by delivering innovative, reliable and intelligent security solutions through advanced technology, professional expertise and customer-centric services.',
  vision:
    'To become one of India’s most trusted technology-driven security and surveillance solution providers, transforming conventional security systems into intelligent, connected and proactive security ecosystems.',

  // Profile §5 value names. Descriptions written for the website.
  coreValues: [
    {
      id: 'innovation',
      title: 'Innovation',
      description: 'Applying AI, IoT and connected technologies where they make security systems more effective and easier to manage.',
    },
    {
      id: 'integrity',
      title: 'Integrity',
      description: 'Clear advice, honest specifications and transparent commercial terms at every stage of a project.',
    },
    {
      id: 'reliability',
      title: 'Reliability',
      description: 'Systems specified, installed and maintained to perform consistently over their full working life.',
    },
    {
      id: 'customer-commitment',
      title: 'Customer commitment',
      description: 'Solutions shaped around each site’s risks, operations and budget, with support that continues after handover.',
    },
    {
      id: 'safety',
      title: 'Safety',
      description: 'People come first, in the systems delivered and in how installation and maintenance work is carried out.',
    },
    {
      id: 'service-excellence',
      title: 'Service excellence',
      description: 'Responsive maintenance and technical support, with clear accountability from consultation through to long-term care.',
    },
  ],

  // Profile §11. Brands and authorisations deliberately not named.
  whyInnoVigil: [
    {
      id: 'end-to-end',
      title: 'End-to-end security solutions',
      description:
        'Consultation, design, supply, installation, commissioning and maintenance handled as one programme, so every part of the system is planned to work together.',
    },
    {
      id: 'multi-brand-integration',
      title: 'Multi-brand integration',
      description:
        'Systems built from more than one brand where the requirement calls for it, with equipment selected for each need and integrated to work as one system.',
    },
    {
      id: 'ai-iot',
      title: 'AI and IoT innovation',
      description:
        'Video analytics, smart sensors and connected devices that help conventional surveillance detect defined events and raise alerts as they happen.',
    },
    {
      id: 'customised-solutions',
      title: 'Customised enterprise solutions',
      description: 'Each system is scoped around the site, its risks, its operating hours and the people who use it.',
    },
    {
      id: 'single-point-of-contact',
      title: 'Single point of contact',
      description:
        'One accountable partner for products, installation and maintenance, so questions, changes and service requests go to one place.',
    },
    {
      id: 'long-term-relationships',
      title: 'Long-term customer relationships',
      description:
        'Support continues after handover through maintenance contracts, remote monitoring and planned upgrades as requirements change.',
    },
  ],
};
