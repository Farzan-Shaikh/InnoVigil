// SEO metadata and structured data.
// Route titles are passed through `titleTemplate`. Descriptions are 140–160 characters.
// `siteUrl` stays null until the production domain is confirmed; canonical URLs,
// og:url, JSON-LD `url` and the sitemap depend on it.

import { company } from './company.js';
import { leaders } from './leadership.js';

export const seo = {
  siteName: 'InnoVigil Technologies',
  siteUrl: import.meta.env.VITE_SITE_URL || null,
  titleTemplate: '%s — InnoVigil Technologies',
  defaultTitle: 'InnoVigil Technologies — Innovation Meets Vigilance',
  defaultDescription:
    'InnoVigil Technologies designs, installs and supports integrated security systems: CCTV, access control, fire and life safety, AI video analytics and IoT.',
  ogImage: '/brand/og-image.png',
  locale: 'en_IN',
  routes: {
    '/': {
      title: 'Electronic security and system integration',
      description:
        'Electronic security, surveillance and system integration: CCTV, access control, fire safety, AI analytics and IoT, from consultation to long-term support.',
    },
    '/about': {
      title: 'About',
      description:
        'About InnoVigil Technologies, an electronic security and system integration company in Mumbai. Its mission, vision, core values and approach to projects.',
    },
    '/solutions': {
      title: 'Security solutions',
      description:
        'CCTV surveillance, access control, fire and life safety, intrusion detection, structured cabling, AI video analytics, IoT, command and control, and VMS.',
    },
    '/industries': {
      title: 'Industries',
      description:
        'How integrated security applies to offices, banking, government, construction, housing, factories, retail, campuses, hospitals, hotels and warehouses.',
    },
    '/leadership': {
      title: 'Leadership',
      description:
        'Meet the founders and directors of InnoVigil Technologies, Heena Asif Khan and Rahul Suresh Jadhav, and the experience each of them brings to the company.',
    },
    '/contact': {
      title: 'Contact',
      description:
        'Contact InnoVigil Technologies about security consultation, system design, installation or maintenance. Registered office in Andheri East, Mumbai.',
    },
    '*': {
      title: 'Page not found',
      description:
        'The page you were looking for could not be found or may have moved. Return to the home page to explore InnoVigil security solutions and services.',
    },
  },
};

// schema.org Organization. Only verified-safe fields: no phone or email (not
// yet supplied), no logo, and `url` only once the domain is known.
export function organizationJsonLd() {
  const office = company.registeredOffice;
  const data = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: company.displayName,
    legalName: company.legalName,
    slogan: company.tagline,
    description: company.introduction,
    address: {
      '@type': 'PostalAddress',
      streetAddress: office.lines.slice(0, 2).join(', '),
      addressLocality: office.city,
      addressRegion: office.region,
      postalCode: office.postalCode,
      addressCountry: office.country,
    },
    founder: leaders.map((leader) => ({ '@type': 'Person', name: leader.name })),
  };
  if (seo.siteUrl) data.url = seo.siteUrl;
  return data;
}
