// Target industries, in profile §4 order.
// These are sectors the solutions apply to. They are not customer references.
// Titles are sentence case (Phase 2); ids and `index` are stable. Photographs:
// `industryPhotos` in photography.js (illustrative, not customer sites).

export const industries = [
  {
    id: 'corporate-it',
    index: '01',
    title: 'Corporate & IT',
    applications: 'Workplace security and access management',
    description:
      'Offices hold people, data and equipment behind shared entrances, so access zoning and visitor control matter as much as cameras.',
    relevantSolutions: ['access-control', 'cctv', 'structured-cabling', 'video-management'],
  },
  {
    id: 'banking-finance',
    index: '02',
    title: 'Banking & finance',
    applications: 'Branch, ATM and asset protection',
    description:
      'Branches and ATMs need continuous recording, after-hours intrusion alerts and controlled access to cash, records and server areas.',
    relevantSolutions: ['cctv', 'intrusion-detection', 'access-control', 'command-control'],
  },
  {
    id: 'government-defence',
    index: '03',
    title: 'Government & defence',
    applications: 'Critical infrastructure and premises security',
    description:
      'Sensitive premises call for layered perimeter protection, strict access control and centralised monitoring with clear audit trails.',
    relevantSolutions: ['intrusion-detection', 'access-control', 'command-control', 'cctv'],
  },
  {
    id: 'real-estate-construction',
    index: '04',
    title: 'Real estate & construction',
    applications: 'Site surveillance and construction safety',
    description:
      'Active sites change daily and are often unattended at night, so coverage must be flexible, remotely viewable and easy to relocate.',
    relevantSolutions: ['cctv', 'ai-video-analytics', 'intrusion-detection', 'iot'],
  },
  {
    id: 'residential',
    index: '05',
    title: 'Residential',
    applications: 'Housing societies, apartments and smart homes',
    description:
      'Residents expect safe common areas and controlled entry without inconvenience, balancing visitor management with privacy.',
    relevantSolutions: ['video-door-phones', 'cctv', 'access-control', 'fire-life-safety'],
  },
  {
    id: 'manufacturing',
    index: '06',
    title: 'Manufacturing',
    applications: 'Factory surveillance and industrial safety',
    description:
      'Plants combine valuable equipment, hazardous processes and large perimeters, so security and worker safety must be planned together.',
    relevantSolutions: ['cctv', 'ai-video-analytics', 'fire-life-safety', 'intrusion-detection'],
  },
  {
    id: 'retail-malls',
    index: '07',
    title: 'Retail & malls',
    applications: 'Loss prevention and customer analytics',
    description:
      'Open floors, high footfall and stockrooms require visible deterrence, accurate recording and insight into how people move through the space.',
    relevantSolutions: ['cctv', 'ai-video-analytics', 'video-management', 'intrusion-detection'],
  },
  {
    id: 'education',
    index: '08',
    title: 'Education',
    applications: 'Schools, universities and campus safety',
    description:
      'Campuses must stay open to students and staff while managing visitor access, protecting young people and planning for emergencies.',
    relevantSolutions: ['access-control', 'cctv', 'fire-life-safety', 'video-door-phones'],
  },
  {
    id: 'healthcare',
    index: '09',
    title: 'Healthcare',
    applications: 'Hospitals, laboratories and patient safety',
    description:
      'Hospitals run around the clock, with public areas next to restricted wards, pharmacies and laboratories that need tightly controlled access.',
    relevantSolutions: ['access-control', 'cctv', 'fire-life-safety', 'command-control'],
  },
  {
    id: 'hospitality',
    index: '10',
    title: 'Hospitality',
    applications: 'Hotels, restaurants and guest security',
    description:
      'Guests expect discreet security, so systems must protect rooms, entrances and back-of-house areas without affecting the guest experience.',
    relevantSolutions: ['cctv', 'access-control', 'fire-life-safety', 'video-management'],
  },
  {
    id: 'logistics-warehousing',
    index: '11',
    title: 'Logistics & warehousing',
    applications: 'Inventory and perimeter protection',
    description:
      'Large yards, loading bays and high-value stock need perimeter detection, dock and vehicle coverage, and monitoring outside working hours.',
    relevantSolutions: ['intrusion-detection', 'cctv', 'iot', 'ai-video-analytics'],
  },
  {
    id: 'infrastructure',
    index: '12',
    title: 'Infrastructure',
    applications: 'Commercial buildings and large-scale projects',
    description:
      'Large buildings and projects bring many systems and stakeholders together, so integration and central monitoring become essential.',
    relevantSolutions: ['command-control', 'structured-cabling', 'video-management', 'fire-life-safety'],
  },
];
