// Services, from profile §3, in lifecycle order.
// The profile's "proposed pan-India" coverage qualifier is omitted.

export const lifecycle = [
  {
    id: 'consult',
    index: '01',
    title: 'Consult',
    description: 'Understand the site, its risks and its operations before any equipment is specified.',
  },
  {
    id: 'design',
    index: '02',
    title: 'Design',
    description: 'Specify an integrated system matched to the risk assessment, the site and the budget.',
  },
  {
    id: 'deliver',
    index: '03',
    title: 'Deliver',
    description: 'Supply, install, integrate and commission the system, ending with a documented handover.',
  },
  {
    id: 'support',
    index: '04',
    title: 'Support',
    description: 'Maintain, monitor and upgrade the system through maintenance contracts and technical support.',
  },
];

export const services = [
  {
    id: 'consultation-risk-assessment',
    index: '01',
    title: 'Security consultation & risk assessment',
    description:
      'A site survey and review of risks, operations and existing systems to define what needs protecting and why.',
    phase: 'consult',
  },
  {
    id: 'system-design',
    index: '02',
    title: 'System design',
    description:
      'Layouts, specifications and equipment schedules for an integrated system, matched to the site, its risks and its budget.',
    phase: 'design',
  },
  {
    id: 'product-supply',
    index: '03',
    title: 'Product supply',
    description: 'Supply of the cameras, access control, alarm, cabling and network equipment specified in the approved design.',
    phase: 'deliver',
  },
  {
    id: 'installation-commissioning',
    index: '04',
    title: 'Installation & commissioning',
    description: 'Installation, configuration and testing on site, followed by commissioning and a documented handover.',
    phase: 'deliver',
  },
  {
    id: 'enterprise-integration',
    index: '05',
    title: 'Enterprise integration',
    description:
      'Connecting surveillance, access control, alarms and analytics so they share information and can be managed as one system.',
    phase: 'deliver',
  },
  {
    id: 'amc-cmc',
    index: '06',
    title: 'Maintenance contracts (AMC & CMC)',
    description:
      'Annual maintenance contracts (AMC) and comprehensive maintenance contracts (CMC) for scheduled servicing, preventive checks and fault response.',
    phase: 'support',
  },
  {
    id: 'remote-monitoring',
    index: '07',
    title: 'Remote monitoring',
    description: 'Remote oversight of system health and alerts, so faults and events can be identified and acted on.',
    phase: 'support',
  },
  {
    id: 'ai-iot-solutions',
    index: '08',
    title: 'Customised AI & IoT solutions',
    description:
      'AI analytics and IoT integrations configured for specific operational needs, on new projects or added to existing installations.',
    phase: 'support',
  },
  {
    id: 'infrastructure-upgrades',
    index: '09',
    title: 'Infrastructure upgrades',
    description:
      'Phased upgrades of cameras, recorders, cabling and networks, retaining what still performs and replacing what has reached end of life.',
    phase: 'support',
  },
  {
    id: 'technical-support',
    index: '10',
    title: 'Technical support',
    description:
      'Ongoing technical assistance for troubleshooting, configuration changes and user queries throughout the life of the system.',
    phase: 'support',
  },
];
