// Technology partners shown on the homepage, in the client's order.
// Names and the "Our Technology Partners" heading were confirmed by the client
// (December 2026). Logo files are the brands' own artwork; where each came from
// is recorded in docs/PARTNER_LOGOS.md. The `-on-dark` files are for the navy glass
// cards: brand colours kept, black lettering turned white.
//
// `width` and `height` are the file's intrinsic size. `displayWidth` is the
// drawn width in pixels on desktop (phones scale it down), chosen per logo so
// wide wordmarks and stacked marks carry the same visual weight.

const dir = '/images/partners';

export const technologyPartners = {
  heading: 'Our Technology Partners',
  brands: [
    { id: 'creative-newtech', name: 'Creative Newtech Limited', logo: { src: `${dir}/creative-newtech-on-dark.png`, width: 276, height: 200, displayWidth: 88 } },
    { id: 'zicom', name: 'Zicom', logo: { src: `${dir}/zicom-on-dark.png`, width: 120, height: 83, displayWidth: 92 } },
    { id: 'infinova', name: 'Infinova', logo: { src: `${dir}/infinova-on-dark.png`, width: 480, height: 82, displayWidth: 142 } },
    { id: 'matrix', name: 'Matrix', logo: { src: `${dir}/matrix-on-dark.png`, width: 480, height: 180, displayWidth: 134 } },
    { id: 'sparsh', name: 'Sparsh', logo: { src: `${dir}/sparsh-on-dark.png`, width: 406, height: 200, displayWidth: 124 } },
    { id: 'att', name: 'AT&T', logo: { src: `${dir}/att.svg`, width: 74, height: 25, displayWidth: 126 } },
    { id: 'honeywell', name: 'Honeywell', logo: { src: `${dir}/honeywell.svg`, width: 376, height: 82, displayWidth: 150 } },
    { id: 'ravel', name: 'Ravel', logo: { src: `${dir}/ravel-on-dark.png`, width: 480, height: 190, displayWidth: 130 } },
    { id: 'securitron', name: 'Securitron', logo: { src: `${dir}/securitron-on-dark.png`, width: 480, height: 197, displayWidth: 134 } },
    { id: 'dahua', name: 'Dahua', logo: { src: `${dir}/dahua-on-dark.png`, width: 480, height: 144, displayWidth: 142 } },
  ],
};
