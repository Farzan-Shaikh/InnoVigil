// Photography manifest (Phase 2). Owner: Content & visual assets.
//
// Every photograph here is an illustrative stock photograph. None shows an
// InnoVigil project, installation, office or employee, and the alt text only
// describes what is in the frame. Client-supplied photographs, once provided
// with permission, get `illustrative: false` and `source: 'Client'`.
// Licence and attribution details: docs/PHOTO_CREDITS.md.
//
// Masters: assets/photography/<id>.jpg (sRGB, long side 2400 px; full-bleed
// photographs up to 3200 px with `wideWidths`).
// Files: `${base}-${w}.avif` and `${base}-${w}.webp` for each w in photoWidths
// (plus the entry's `wideWidths`) that does not exceed the master width
// (`npm run photos`, scripts/optimize-photos.mjs).
//
// Shape of an entry:
// {
//   base: '/images/photos/<id>',
//   width, height,                 // master dimensions after crop
//   alt: 'Describes the image, not a claim about InnoVigil',
//   focal: '50% 50%',              // CSS object-position for crops
//   credit: { name, url },         // photographer / author
//   source: 'Unsplash' | 'Wikimedia Commons' | 'Openverse' | 'Client',
//   sourceUrl,                     // page the image was taken from
//   licence, licenceUrl,           // e.g. 'Unsplash License'
//   attributionRequired: boolean,  // true → credit must be shown on the site
//   illustrative: true,
// }

export const photoWidths = [640, 1024, 1600, 2200];

const UNSPLASH = {
  source: 'Unsplash',
  licence: 'Unsplash License',
  licenceUrl: 'https://unsplash.com/license',
  attributionRequired: false,
  illustrative: true,
};

export const photos = {
  // Solutions
  'bullet-cameras-dark-facade': {
    base: '/images/photos/bullet-cameras-dark-facade',
    width: 2400,
    height: 1565,
    alt: 'Two bullet security cameras on a wall bracket against a dark tiled facade',
    focal: '50% 58%',
    credit: { name: 'Matthias Heil', url: 'https://unsplash.com/@matthias_heil' },
    sourceUrl: 'https://unsplash.com/photos/znkIL3MQnvY',
    ...UNSPLASH,
  },
  'card-reader-corridor': {
    base: '/images/photos/card-reader-corridor',
    width: 2400,
    height: 1600,
    alt: 'Card reader mounted on a concrete wall in a corridor that leads to a dark door',
    focal: '52% 45%',
    credit: { name: 'Jakub Żerdzicki', url: 'https://unsplash.com/@jakubzerdzicki' },
    sourceUrl: 'https://unsplash.com/photos/pLD-QID7x3k',
    ...UNSPLASH,
  },
  'smoke-detector-ceiling': {
    base: '/images/photos/smoke-detector-ceiling',
    width: 2400,
    height: 1600,
    alt: 'Smoke detector fixed to a concrete ceiling',
    focal: '55% 50%',
    credit: { name: 'Yosuke Ota', url: 'https://unsplash.com/@yosuke_ota' },
    sourceUrl: 'https://unsplash.com/photos/2uyCMNGYhnM',
    ...UNSPLASH,
  },
  'perimeter-fence-barbed-wire': {
    base: '/images/photos/perimeter-fence-barbed-wire',
    width: 2400,
    height: 1600,
    alt: 'Tall wire-mesh perimeter fence topped with barbed wire beside a coastal road',
    focal: '62% 55%',
    credit: { name: 'Ricardo Resende', url: 'https://unsplash.com/@rresenden' },
    sourceUrl: 'https://unsplash.com/photos/WT_vgqZ-nEA',
    ...UNSPLASH,
  },
  'network-patch-cables': {
    base: '/images/photos/network-patch-cables',
    width: 2400,
    height: 1599,
    alt: 'Blue network patch cables plugged into a patch panel, with lit status lights',
    focal: '50% 40%',
    credit: { name: 'Scott Rodgerson', url: 'https://unsplash.com/@scottrodgerson' },
    sourceUrl: 'https://unsplash.com/photos/PSpf_XgOM5w',
    ...UNSPLASH,
  },
  'door-entry-intercom': {
    base: '/images/photos/door-entry-intercom',
    width: 2400,
    height: 1600,
    alt: 'Door-entry intercom panel with call buttons and a speaker grille set into a stone wall, in black and white',
    focal: '60% 55%',
    credit: { name: 'Elimende Inagella', url: 'https://unsplash.com/@elimendeinagella' },
    sourceUrl: 'https://unsplash.com/photos/BSIjLZa-PUY',
    ...UNSPLASH,
  },
  'escalator-dome-camera': {
    base: '/images/photos/escalator-dome-camera',
    width: 2400,
    height: 1603,
    alt: 'A person rides an escalator past a dome camera hanging from the ceiling',
    focal: '4% 45%',
    credit: { name: 'Caesar Aldhela', url: 'https://unsplash.com/@caldhela' },
    sourceUrl: 'https://unsplash.com/photos/xAkb7RuKmTw',
    ...UNSPLASH,
  },
  'connected-home-devices': {
    base: '/images/photos/connected-home-devices',
    width: 2400,
    height: 1601,
    alt: 'A pan-and-tilt camera, smart plug, motion sensor, smart bulb and other connected devices on a white surface',
    focal: '50% 60%',
    credit: { name: 'Jakub Żerdzicki', url: 'https://unsplash.com/@jakubzerdzicki' },
    sourceUrl: 'https://unsplash.com/photos/uxYLtGRyGKQ',
    ...UNSPLASH,
  },
  'control-room-video-wall': {
    base: '/images/photos/control-room-video-wall',
    width: 2400,
    height: 1800,
    alt: 'Operator, seen from behind, facing a wall of monitors that show camera feeds and system diagrams',
    focal: '45% 60%',
    credit: { name: 'Tasha Kostyuk', url: 'https://unsplash.com/@tashakostyuk' },
    sourceUrl: 'https://unsplash.com/photos/TtMKq3lJm-U',
    ...UNSPLASH,
  },
  'server-racks-cabling': {
    base: '/images/photos/server-racks-cabling',
    width: 2400,
    height: 1347,
    alt: 'Server racks with patch cabling and status lights in a darkened room',
    focal: '40% 50%',
    credit: { name: 'Taylor Vick', url: 'https://unsplash.com/@tvick' },
    sourceUrl: 'https://unsplash.com/photos/M5tzZtFCOfs',
    ...UNSPLASH,
  },

  // Industries
  'office-glass-corridor': {
    base: '/images/photos/office-glass-corridor',
    width: 2301,
    height: 1536,
    alt: 'Office corridor lined with glass-walled rooms and black steel door frames',
    focal: '55% 50%',
    credit: { name: 'Nastuh Abootalebi', url: 'https://unsplash.com/@sunday_digital' },
    sourceUrl: 'https://unsplash.com/photos/yWwob8kwOCk',
    ...UNSPLASH,
  },
  'bank-vault-door': {
    base: '/images/photos/bank-vault-door',
    width: 2400,
    height: 1600,
    alt: 'Circular steel bank vault door with its locking mechanism on show',
    focal: '45% 50%',
    credit: { name: 'Alex Duffy', url: 'https://unsplash.com/@some_random_guy' },
    sourceUrl: 'https://unsplash.com/photos/1AucbckEJWk',
    ...UNSPLASH,
  },
  'civic-building-columns': {
    base: '/images/photos/civic-building-columns',
    width: 2400,
    height: 1600,
    alt: 'Fluted stone columns and tall windows on the facade of a neoclassical building',
    focal: '45% 50%',
    credit: { name: 'Joel Durkee', url: 'https://unsplash.com/@joeldurkee' },
    sourceUrl: 'https://unsplash.com/photos/1Hx3VqgApkI',
    ...UNSPLASH,
  },
  'tower-cranes-dusk': {
    base: '/images/photos/tower-cranes-dusk',
    width: 2400,
    height: 1593,
    alt: 'Tower cranes silhouetted against a dusk sky',
    focal: '60% 50%',
    credit: { name: 'Artem Labunsky', url: 'https://unsplash.com/@labunsky' },
    sourceUrl: 'https://unsplash.com/photos/c9p30E94OUU',
    ...UNSPLASH,
  },
  'apartment-towers-evening': {
    base: '/images/photos/apartment-towers-evening',
    width: 2400,
    height: 1600,
    alt: 'High-rise apartment towers and rooftops in evening light',
    focal: '55% 45%',
    credit: { name: 'Lhordy Prepuse', url: 'https://unsplash.com/@bulalords3' },
    sourceUrl: 'https://unsplash.com/photos/Df2XV_6QWO8',
    ...UNSPLASH,
  },
  'factory-production-line': {
    base: '/images/photos/factory-production-line',
    width: 2400,
    height: 1601,
    alt: 'Automated production machinery beside a marked aisle in a factory hall',
    focal: '55% 55%',
    credit: { name: 'Homa Appliances', url: 'https://unsplash.com/@homaappliances' },
    sourceUrl: 'https://unsplash.com/photos/pWUyHVJgLhg',
    ...UNSPLASH,
  },
  'shopping-mall-atrium': {
    base: '/images/photos/shopping-mall-atrium',
    width: 2400,
    height: 1800,
    alt: 'Balconies around the atrium of a multi-storey shopping centre',
    focal: '50% 45%',
    credit: { name: 'Neddi Macintosh', url: 'https://unsplash.com/@nedwardo' },
    sourceUrl: 'https://unsplash.com/photos/KQWSMsnOgXc',
    ...UNSPLASH,
  },
  'lecture-hall-seating': {
    base: '/images/photos/lecture-hall-seating',
    width: 2400,
    height: 1600,
    alt: 'Rows of empty wooden seats in a large lecture hall',
    focal: '50% 55%',
    credit: { name: 'Nathan Dumlao', url: 'https://unsplash.com/@nate_dumlao' },
    sourceUrl: 'https://unsplash.com/photos/ewGMqs2tmJI',
    ...UNSPLASH,
  },
  'bright-corridor-seating': {
    base: '/images/photos/bright-corridor-seating',
    width: 2400,
    height: 1600,
    alt: 'Bright corridor with floor-to-ceiling glazing and armchairs along one wall',
    focal: '65% 55%',
    credit: { name: 'Arturo Esparza', url: 'https://unsplash.com/@arturoeg_foto' },
    sourceUrl: 'https://unsplash.com/photos/ruHzyEwwZgo',
    ...UNSPLASH,
  },
  'hotel-lobby-lounge': {
    base: '/images/photos/hotel-lobby-lounge',
    width: 2400,
    height: 1600,
    alt: 'Hotel lobby lounge with sofas, armchairs and timber-slatted walls',
    focal: '50% 55%',
    credit: { name: 'Frames For Your Heart', url: 'https://unsplash.com/@framesforyourheart' },
    sourceUrl: 'https://unsplash.com/photos/zSG-kd-L6vw',
    ...UNSPLASH,
  },
  'warehouse-loading-docks': {
    base: '/images/photos/warehouse-loading-docks',
    width: 2400,
    height: 1600,
    alt: 'Row of loading dock doors with yellow and black bumpers at a warehouse',
    focal: '50% 45%',
    credit: { name: 'Hannes Egler', url: 'https://unsplash.com/@egla' },
    sourceUrl: 'https://unsplash.com/photos/nT4k2JDtwTQ',
    ...UNSPLASH,
  },
  'office-building-facade': {
    base: '/images/photos/office-building-facade',
    width: 2400,
    height: 1800,
    alt: 'Glass and aluminium facade of a large modern office building against a cloudy sky',
    focal: '60% 50%',
    credit: { name: 'the blowup', url: 'https://unsplash.com/@theblowup' },
    sourceUrl: 'https://unsplash.com/photos/4gSvcvqCbls',
    ...UNSPLASH,
  },

  // Page features
  'box-camera-brick-corner': {
    base: '/images/photos/box-camera-brick-corner',
    width: 2400,
    height: 1600,
    alt: 'Box security camera on a ceiling mount in the corner of a white brick wall',
    focal: '48% 45%',
    credit: { name: 'Turquo Cabbit', url: 'https://unsplash.com/@turquocabbit' },
    sourceUrl: 'https://unsplash.com/photos/RWo6JqzzhDU',
    ...UNSPLASH,
  },
  'mumbai-skyline-sunset': {
    base: '/images/photos/mumbai-skyline-sunset',
    width: 2400,
    height: 1599,
    alt: 'Mumbai skyline across the water at sunset, with concrete tetrapods along the shore',
    focal: '50% 45%',
    credit: { name: 'Palak Pitroda', url: 'https://unsplash.com/@palak_pitroda' },
    sourceUrl: 'https://unsplash.com/photos/h1Za5BjJNHU',
    ...UNSPLASH,
  },
  'technician-ceiling-access': {
    base: '/images/photos/technician-ceiling-access',
    width: 2400,
    height: 1600,
    alt: 'Technician on a stepladder working through an open ceiling access panel',
    focal: '50% 45%',
    credit: { name: 'Adhitya Sibikumar', url: 'https://unsplash.com/@adhitya_2505' },
    sourceUrl: 'https://unsplash.com/photos/fAcfdibroFc',
    ...UNSPLASH,
  },
  'ptz-cameras-pole': {
    base: '/images/photos/ptz-cameras-pole',
    width: 2400,
    height: 1600,
    alt: 'Two PTZ dome cameras and a bullet camera on a pole against a cloudy sky',
    focal: '50% 40%',
    credit: { name: 'Jakub Żerdzicki', url: 'https://unsplash.com/@jakubzerdzicki' },
    sourceUrl: 'https://unsplash.com/photos/8fLnkZ8Y0eM',
    ...UNSPLASH,
  },
  'high-rise-towers': {
    base: '/images/photos/high-rise-towers',
    width: 3200,
    height: 2133,
    // Full-bleed band: up to ~2900 device px wide on a 2× laptop screen.
    wideWidths: [2880, 3200],
    alt: 'Low-angle view of high-rise towers against an overcast sky',
    focal: '70% 40%',
    credit: { name: 'Declan Sun', url: 'https://unsplash.com/@declansun' },
    sourceUrl: 'https://unsplash.com/photos/v38pHarq5_4',
    ...UNSPLASH,
  },
  'marine-drive-dusk': {
    base: '/images/photos/marine-drive-dusk',
    width: 2400,
    height: 1800,
    alt: 'Lights along the curve of Marine Drive, Mumbai, at dusk',
    focal: '45% 55%',
    credit: { name: 'Nishith Parikh', url: 'https://unsplash.com/@nishithparikh90' },
    sourceUrl: 'https://unsplash.com/photos/nsunJX3Q9lg',
    ...UNSPLASH,
  },
};

/** Photograph per solution id (src/content/solutions.js). */
export const solutionPhotos = {
  cctv: 'bullet-cameras-dark-facade',
  'access-control': 'card-reader-corridor',
  'fire-life-safety': 'smoke-detector-ceiling',
  'intrusion-detection': 'perimeter-fence-barbed-wire',
  'structured-cabling': 'network-patch-cables',
  // Weak match: an audio door-entry panel. No unbranded video door station was found.
  'video-door-phones': 'door-entry-intercom',
  'ai-video-analytics': 'escalator-dome-camera',
  iot: 'connected-home-devices',
  'command-control': 'control-room-video-wall',
  'video-management': 'server-racks-cabling',
};

/** Photograph per industry id (src/content/industries.js). */
export const industryPhotos = {
  'corporate-it': 'office-glass-corridor',
  'banking-finance': 'bank-vault-door',
  'government-defence': 'civic-building-columns',
  'real-estate-construction': 'tower-cranes-dusk',
  residential: 'apartment-towers-evening',
  manufacturing: 'factory-production-line',
  'retail-malls': 'shopping-mall-atrium',
  education: 'lecture-hall-seating',
  healthcare: 'bright-corridor-seating',
  hospitality: 'hotel-lobby-lounge',
  'logistics-warehousing': 'warehouse-loading-docks',
  infrastructure: 'office-building-facade',
};

/** Feature photographs used by page sections. */
export const featurePhotos = {
  homeIntro: 'box-camera-brick-corner',
  aboutOverview: 'mumbai-skyline-sunset',
  aboutApproach: 'technician-ceiling-access',
  solutionsHero: 'ptz-cameras-pole',
  industriesHero: 'high-rise-towers',
  contact: 'marine-drive-dusk',
};

/** The manifest entry for an id, or null. */
export function getPhoto(id) {
  return (id && photos[id]) || null;
}

/** Derivative widths of a photograph: the contract widths up to the master width, then its wide widths. */
export function widthsFor(photo) {
  const fitting = photoWidths.filter((w) => w <= photo.width);
  const base = fitting.length ? fitting : [Math.min(...photoWidths)];
  const wide = (photo.wideWidths || []).filter((w) => w <= photo.width && w > base[base.length - 1]);
  return [...base, ...wide];
}
