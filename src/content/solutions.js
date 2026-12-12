// Products and solutions, in profile §2 order.
// Offerings split from the profile's "product offerings" column. Applications are
// generic typical uses, not project references.

export const solutions = [
  {
    id: 'cctv',
    index: '01',
    title: 'CCTV Surveillance',
    summary:
      'Camera systems for continuous visual coverage of entrances, perimeters and interiors, with recording for review and evidence.',
    offerings: ['IP cameras', 'Dome cameras', 'Bullet cameras', 'PTZ cameras', 'NVRs', 'DVRs'],
    applications: ['Entrance and perimeter coverage', 'Car parks and loading areas', 'Retail floors and public spaces'],
    schematic: 'cctv',
  },
  {
    id: 'access-control',
    index: '02',
    title: 'Access Control',
    summary:
      'Managing who can enter which areas and when, using biometric, facial or card credentials with a record of every entry.',
    offerings: ['Biometrics', 'Facial recognition', 'RFID', 'Smart cards'],
    applications: ['Office and server room entry', 'Staff and visitor zoning', 'Time and attendance records'],
    schematic: 'access-control',
  },
  {
    id: 'fire-life-safety',
    index: '03',
    title: 'Fire & Life Safety',
    summary: 'Early detection of smoke and fire, with alarms that alert occupants and support safe, orderly evacuation.',
    offerings: ['Fire alarms', 'Smoke detectors', 'Detection systems'],
    applications: ['Offices and commercial floors', 'Plant rooms and storage areas', 'Residential buildings'],
    schematic: 'fire-life-safety',
  },
  {
    id: 'intrusion-detection',
    index: '04',
    title: 'Intrusion Detection',
    summary: 'Sensors and alarms that detect unauthorised entry to buildings and perimeters, especially outside working hours.',
    offerings: ['Intrusion alarms', 'Motion sensors', 'Perimeter protection'],
    applications: ['After-hours premises protection', 'Perimeter fences and boundaries', 'Restricted rooms and stores'],
    schematic: 'intrusion-detection',
  },
  {
    id: 'structured-cabling',
    index: '05',
    title: 'Structured Cabling',
    summary:
      'The cabling and network infrastructure that security systems depend on, planned for capacity, resilience and future expansion.',
    offerings: ['Networking cables', 'Fibre optics', 'Network infrastructure'],
    applications: ['Camera and access control networks', 'Building backbone and riser links', 'Server and network racks'],
    schematic: 'structured-cabling',
  },
  {
    id: 'video-door-phones',
    index: '06',
    title: 'Video Door Phones',
    summary:
      'Audio and video communication at the door, so residents and reception staff can identify visitors before granting entry.',
    offerings: ['Smart door communication', 'Visitor management'],
    applications: ['Apartment and villa entrances', 'Office reception areas', 'Gated community entry points'],
    schematic: 'video-door-phones',
  },
  {
    id: 'ai-video-analytics',
    index: '07',
    title: 'AI Video Analytics',
    summary:
      'Analytics that interpret camera footage in real time, detecting defined events and alerting operators instead of relying on constant manual viewing.',
    offerings: ['People counting', 'Intrusion detection', 'PPE compliance'],
    applications: ['Occupancy and footfall monitoring', 'Restricted zone alerts', 'Site safety compliance checks'],
    schematic: 'ai-video-analytics',
  },
  {
    id: 'iot',
    index: '08',
    title: 'IoT Solutions',
    summary:
      'Connected sensors and devices that report site conditions remotely, bringing equipment status and environmental data into one view.',
    offerings: ['Smart sensors', 'Remote monitoring', 'Connected devices'],
    applications: ['Unattended sites and equipment', 'Environmental and condition alerts', 'Smart building monitoring'],
    schematic: 'iot',
  },
  {
    id: 'command-control',
    index: '09',
    title: 'Command & Control',
    summary:
      'A central point for monitoring surveillance, alarms and connected systems together, so operators see and respond to events from one place.',
    offerings: ['Centralised surveillance', 'Integrated monitoring'],
    applications: ['Security control rooms', 'Multi-site monitoring', 'Incident coordination'],
    schematic: 'command-control',
  },
  {
    id: 'video-management',
    index: '10',
    title: 'Video Management',
    summary: 'Software for viewing, recording, searching and managing camera footage across sites from a single enterprise platform.',
    offerings: ['Video management software (VMS)', 'Enterprise surveillance platforms'],
    applications: ['Multi-camera recording and playback', 'Footage search and export', 'User access and permissions'],
    schematic: 'video-management',
  },
];
