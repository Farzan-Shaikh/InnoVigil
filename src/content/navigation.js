// Site navigation. Footer groups reuse the primary labels so they stay in sync.

// `icon` names an outline icon in src/components/ui/Icon.jsx (header and mobile menu).
export const homeNav = { to: '/', label: 'Home', icon: 'home' };

export const primaryNav = [
  { to: '/about', label: 'About', index: '01', icon: 'about' },
  { to: '/solutions', label: 'Solutions', index: '02', icon: 'solutions' },
  { to: '/industries', label: 'Industries', index: '03', icon: 'industries' },
  { to: '/leadership', label: 'Leadership', index: '04', icon: 'leadership' },
  { to: '/contact', label: 'Contact', index: '05', icon: 'contact' },
];

/** Header navigation and the mobile menu: Home once, first, then the primary routes. */
export const menuNav = [homeNav, ...primaryNav.map(({ to, label, icon }) => ({ to, label, icon }))];

/** Footer: one list of the primary routes, in menu order. */
export const footerNav = [{ id: 'site', title: 'Explore', links: primaryNav.map(({ to, label }) => ({ to, label })) }];
