// Site navigation. Footer groups reuse the primary labels so they stay in sync.

export const primaryNav = [
  { to: '/about', label: 'About', index: '01' },
  { to: '/solutions', label: 'Solutions', index: '02' },
  { to: '/industries', label: 'Industries', index: '03' },
  { to: '/leadership', label: 'Leadership', index: '04' },
  { to: '/contact', label: 'Contact', index: '05' },
];

const link = (to) => {
  const item = primaryNav.find((entry) => entry.to === to);
  return { to: item.to, label: item.label };
};

export const footerNav = [
  { id: 'company', title: 'Company', links: [link('/about'), link('/leadership'), link('/contact')] },
  { id: 'expertise', title: 'Expertise', links: [link('/solutions'), link('/industries')] },
];
