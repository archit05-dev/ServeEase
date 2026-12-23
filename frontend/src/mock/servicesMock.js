// Mock provider and service catalog data for frontend development.
// Only `src/services/serviceService.js` and `src/mock/bookingMock.js` should import this file.
//
// Schedule model:
// - Each provider has a 7-day schedule with uniform workingHours across all working days.
// - `daysOff` lists weekday indices (0 = Sunday ... 6 = Saturday).
// - Initially providers work every day unless specific days off are selected.

export const SERVICE_CATEGORIES = [
  'All',
  'Plumbing',
  'Electrical',
  'Cleaning',
  'Other'
]

export const WEEKDAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday'
]

export const MOCK_PROVIDERS = {
  'prov-clearflow': {
    id: 'prov-clearflow',
    name: 'ClearFlow Plumbing Co.',
    bio: 'Licensed residential plumbers specializing in leak detection, pipe replacements, and pressure diagnostics.',
    experience: '8 years experience',
    rating: 4.8,
    workingHours: { start: '09:00', end: '18:00' },
    daysOff: []
  },
  'prov-aquafix': {
    id: 'prov-aquafix',
    name: 'AquaFix Home Solutions',
    bio: 'Reliable plumbing team focused on rapid drain clearing, trap servicing, and kitchen fixture care.',
    experience: '6 years experience',
    rating: 4.6,
    workingHours: { start: '09:00', end: '17:30' },
    daysOff: [0] // Sunday off (useful for testing day-off handling)
  },
  'prov-brightgrid': {
    id: 'prov-brightgrid',
    name: 'BrightGrid Electricals',
    bio: 'Certified electricians delivering neat, code-compliant home wiring, fixture installation, and safety checks.',
    experience: '9 years experience',
    rating: 4.9,
    workingHours: { start: '08:30', end: '18:30' },
    daysOff: []
  },
  'prov-voltcare': {
    id: 'prov-voltcare',
    name: 'VoltCare Services',
    bio: 'Local electrical specialists focused on fault troubleshooting, earthing safety, and modular switch upgrades.',
    experience: '7 years experience',
    rating: 4.7,
    workingHours: { start: '09:30', end: '18:00' },
    daysOff: []
  },
  'prov-freshnest': {
    id: 'prov-freshnest',
    name: 'FreshNest Cleaning Crew',
    bio: 'Trained, background-verified home cleaning professionals using eco-friendly, surface-safe products.',
    experience: '5 years experience',
    rating: 4.8,
    workingHours: { start: '08:00', end: '19:00' },
    daysOff: []
  },
  'prov-purespace': {
    id: 'prov-purespace',
    name: 'PureSpace Home Care',
    bio: 'Detail-oriented cleaning specialists focused on kitchens, upholstery, and move-in deep cleans.',
    experience: '6 years experience',
    rating: 4.7,
    workingHours: { start: '09:00', end: '18:00' },
    daysOff: [2] // Tuesday off
  },
  'prov-handycraft': {
    id: 'prov-handycraft',
    name: 'HandyCraft Home Pros',
    bio: 'Multi-skilled carpenters and handymen offering neat installations, repairs, and custom assembly.',
    experience: '10 years experience',
    rating: 4.8,
    workingHours: { start: '09:00', end: '18:00' },
    daysOff: []
  }
}

const RAW_SERVICES = [
  {
    id: 'srv-plumb-leak',
    providerId: 'prov-clearflow',
    name: 'Pipe Leak Inspection & Repair',
    category: 'Plumbing',
    price: 599,
    durationMinutes: 60,
    duration: '60 mins',
    location: 'Bengaluru',
    isActive: true,
    shortDescription:
      'Fast detection and durable repair of leaking kitchen, bathroom, or concealed pipes.',
    description:
      'Our technicians perform a thorough inspection of visible joints, valves, and supply lines to pinpoint the source of leaks. Minor seal replacements, tightening, and joint repairs are completed on-site with clean finishing and a leak test before wrap-up.',
    highlights: [
      'Complete leak source inspection',
      'Joint sealing and washer replacement',
      'Water pressure check after repair',
      '30-day workmanship assurance'
    ],
    image: '/plumbing.png'
  },
  {
    id: 'srv-plumb-drain',
    providerId: 'prov-aquafix',
    name: 'Drain & Sink Unclogging',
    category: 'Plumbing',
    price: 449,
    durationMinutes: 45,
    duration: '45 mins',
    location: 'Pune',
    isActive: true,
    shortDescription:
      'Safe mechanical clearing for slow or blocked kitchen sinks, washbasins, and bathroom drains.',
    description:
      'Remove stubborn grease, hair, and mineral buildup without harsh chemicals that damage your plumbing. We clear the blockage, flush the trap thoroughly, and share simple preventive tips to keep water flowing smoothly.',
    highlights: [
      'Mechanical blockage removal (chemical-free)',
      'P-trap cleaning and re-sealing',
      'Flow test across connected drains',
      'Work area left clean and dry'
    ],
    image: '/plumbing.png'
  },
  {
    id: 'srv-plumb-faucet',
    providerId: 'prov-clearflow',
    name: 'Faucet & Shower Fixture Installation',
    category: 'Plumbing',
    price: 499,
    durationMinutes: 60,
    duration: '60 mins',
    location: 'Hyderabad',
    isActive: true,
    shortDescription:
      'Precision installation of mixer taps, handheld showers, and wall-mounted bathroom fittings.',
    description:
      'Upgrade your kitchen or bathroom fixtures with accurate alignment and watertight sealing. We carefully remove the old fitting, prepare the inlet thread, install your new fixture, and test hot/cold pressure for drips.',
    highlights: [
      'Removal of existing faucet or shower head',
      'Watertight Teflon sealing and mounting',
      'Hot and cold flow balancing check',
      'Basic guidance on fixture maintenance'
    ],
    image: '/plumbing.png'
  },
  {
    id: 'srv-elec-fan',
    providerId: 'prov-brightgrid',
    name: 'Ceiling Fan & Lighting Setup',
    category: 'Electrical',
    price: 499,
    durationMinutes: 60,
    duration: '60 mins',
    location: 'Bengaluru',
    isActive: true,
    shortDescription:
      'Safe mounting and wiring for ceiling fans, pendant lamps, LED battens, and wall sconces.',
    description:
      'Whether you are furnishing a new room or replacing worn-out fittings, our electricians handle secure ceiling mounting, balanced blade assembly, and tidy concealed wiring with full load and switch testing.',
    highlights: [
      'Secure ceiling or wall bracket mounting',
      'Wiring inspection and insulated connections',
      'Switchboard and regulator operation check',
      'Final balance and flicker test'
    ],
    image: '/electrical.png'
  },
  {
    id: 'srv-elec-switch',
    providerId: 'prov-voltcare',
    name: 'Switchboard & Socket Diagnostics',
    category: 'Electrical',
    price: 549,
    durationMinutes: 45,
    duration: '45 mins',
    location: 'Chennai',
    isActive: true,
    shortDescription:
      'Troubleshooting for loose sockets, tripping breakers, burnt switches, and unstable power points.',
    description:
      'Prevent short circuits and appliance damage with a focused electrical diagnostic visit. We test voltage stability, inspect internal terminal wiring, tighten loose contacts, and advise on safe component replacements if needed.',
    highlights: [
      'Voltage and earthing safety test',
      'Internal terminal and MCB check',
      'Minor switch or socket tightening',
      'Clear repair estimate before major parts'
    ],
    image: '/electrical.png'
  },
  {
    id: 'srv-elec-safety',
    providerId: 'prov-brightgrid',
    name: 'Home Electrical Safety Audit',
    category: 'Electrical',
    price: 899,
    durationMinutes: 90,
    duration: '90 mins',
    location: 'Mumbai',
    isActive: true,
    shortDescription:
      'Comprehensive check of distribution board, earthing, heavy-appliance lines, and surge risks.',
    description:
      'Ideal before moving into a new home or after adding high-load appliances like ACs and geysers. You receive a clear checklist covering circuit balance, earthing resistance, and prioritized safety recommendations.',
    highlights: [
      'DB box and breaker rating review',
      'Earthing continuity and leakage test',
      'Heavy-load socket thermal inspection',
      'Written summary of findings'
    ],
    image: '/electrical.png'
  },
  {
    id: 'srv-clean-home',
    providerId: 'prov-freshnest',
    name: 'Full Home Deep Cleaning',
    category: 'Cleaning',
    price: 1899,
    durationMinutes: 240,
    duration: '4 hours',
    location: 'Bengaluru',
    isActive: true,
    shortDescription:
      'Top-to-bottom dusting, scrubbing, and sanitization for apartments and independent homes.',
    description:
      'Give every room a thorough reset with our multi-person cleaning team. We cover floors, bathrooms, kitchen counters, switchboards, fans, skirting boards, and window tracks using gentle, low-odor cleaning solutions.',
    highlights: [
      'Room-by-room dusting and wet mopping',
      'Bathroom descaling and tile scrubbing',
      'Kitchen exterior and countertop degreasing',
      'Window sill and balcony washdown'
    ],
    image: '/cleaning.png'
  },
  {
    id: 'srv-clean-kitchen',
    providerId: 'prov-purespace',
    name: 'Kitchen Degreasing & Sanitizing',
    category: 'Cleaning',
    price: 1199,
    durationMinutes: 150,
    duration: '2.5 hours',
    location: 'Pune',
    isActive: true,
    shortDescription:
      'Intensive removal of stubborn cooking oil, grime, and buildup from tiles, chimney exterior, and cabinets.',
    description:
      'Restore freshness to your kitchen without damaging laminates or stainless steel. Our specialists carefully degrease backsplash tiles, stove tops, sink drains, exhaust hoods, and accessible cabinet exteriors.',
    highlights: [
      'Backsplash and tile grease removal',
      'Stove, burner, and sink polishing',
      'Cabinet exterior and handle sanitization',
      'Chimney outer hood wipe-down'
    ],
    image: '/cleaning.png'
  },
  {
    id: 'srv-clean-sofa',
    providerId: 'prov-freshnest',
    name: 'Sofa & Upholstery Shampooing',
    category: 'Cleaning',
    price: 799,
    durationMinutes: 90,
    duration: '90 mins',
    location: 'Delhi',
    isActive: true,
    shortDescription:
      'Deep vacuuming, fabric-safe foaming, and stain extraction for 5-seater fabric sofas and cushions.',
    description:
      'Lift embedded dust, pet hair, and everyday spills from your seating. We pre-treat tough spots, apply gentle foam shampoo, extract excess moisture with a commercial wet vacuum, and leave fabrics fresh with short drying time.',
    highlights: [
      'High-suction dry vacuuming',
      'Targeted spot and odor pre-treatment',
      'Fabric-safe foam shampoo extraction',
      'Quick-dry finish (3–4 hours)'
    ],
    image: '/cleaning.png'
  },
  {
    id: 'srv-other-furniture',
    providerId: 'prov-handycraft',
    name: 'Furniture Assembly & Mounting',
    category: 'Other',
    price: 699,
    durationMinutes: 90,
    duration: '90 mins',
    location: 'Hyderabad',
    isActive: true,
    shortDescription:
      'Sturdy assembly for wardrobes, desks, bookshelves, beds, and wall-mounted storage units.',
    description:
      'Save hours of sorting screws and alignment guesswork. Our technician brings the right drills, levels, and fasteners to assemble flat-pack or modular furniture securely and clean up packaging debris afterward.',
    highlights: [
      'Assembly of flat-pack beds, desks, or racks',
      'Laser-level alignment for wall shelves',
      'Sturdy anchor check for safety',
      'Neat cleanup of work area'
    ],
    image: '/other-services.png'
  },
  {
    id: 'srv-other-appliance',
    providerId: 'prov-handycraft',
    name: 'Minor Door, Lock & Hinge Repair',
    category: 'Other',
    price: 399,
    durationMinutes: 45,
    duration: '45 mins',
    location: 'Mumbai',
    isActive: true,
    shortDescription:
      'Quick adjustments for jammed doors, loose cabinet hinges, squeaky locks, and curtain rods.',
    description:
      'Take care of the small household fixes that keep piling up. Our handyman aligns sagging doors, tightens or swaps cabinet hinges, lubricates latches, and handles minor hardware mounting in a single visit.',
    highlights: [
      'Door alignment and latch adjustment',
      'Cabinet hinge tightening or replacement',
      'Handle, stopper, and bolt servicing',
      'Clear quote if new hardware is required'
    ],
    image: '/other-services.png'
  }
]

function enrichService(rawService) {
  const provider = MOCK_PROVIDERS[rawService.providerId]

  return {
    ...rawService,
    providerName: provider.name,
    providerBio: provider.bio,
    providerExperience: provider.experience,
    providerRating: provider.rating,
    providerWorkingHours: provider.workingHours,
    providerDaysOff: provider.daysOff
  }
}

export const MOCK_SERVICES = RAW_SERVICES.map(enrichService)

export function getMockProviderById(providerId) {
  return MOCK_PROVIDERS[providerId] || null
}

export function getMockServiceById(serviceId) {
  return MOCK_SERVICES.find((service) => service.id === serviceId) || null
}
