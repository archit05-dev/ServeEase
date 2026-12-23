// Mock service catalog data for frontend development.
// Only `src/services/serviceService.js` should import this file.

export const SERVICE_CATEGORIES = [
  'All',
  'Plumbing',
  'Electrical',
  'Cleaning',
  'Other'
]

export const MOCK_SERVICES = [
  {
    id: 'srv-plumb-leak',
    name: 'Pipe Leak Inspection & Repair',
    providerName: 'ClearFlow Plumbing Co.',
    providerBio:
      'Licensed residential plumbers specializing in leak detection, pipe replacements, and pressure diagnostics.',
    providerExperience: '8 years experience',
    providerRating: 4.8,
    category: 'Plumbing',
    price: 599,
    duration: '60 mins',
    location: 'Bengaluru',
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
    name: 'Drain & Sink Unclogging',
    providerName: 'AquaFix Home Solutions',
    providerBio:
      'Reliable plumbing team focused on rapid drain clearing, trap servicing, and kitchen fixture care.',
    providerExperience: '6 years experience',
    providerRating: 4.6,
    category: 'Plumbing',
    price: 449,
    duration: '45 mins',
    location: 'Pune',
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
    name: 'Faucet & Shower Fixture Installation',
    providerName: 'ClearFlow Plumbing Co.',
    providerBio:
      'Licensed residential plumbers specializing in leak detection, pipe replacements, and pressure diagnostics.',
    providerExperience: '8 years experience',
    providerRating: 4.8,
    category: 'Plumbing',
    price: 499,
    duration: '60 mins',
    location: 'Hyderabad',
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
    name: 'Ceiling Fan & Lighting Setup',
    providerName: 'BrightGrid Electricals',
    providerBio:
      'Certified electricians delivering neat, code-compliant home wiring, fixture installation, and safety checks.',
    providerExperience: '9 years experience',
    providerRating: 4.9,
    category: 'Electrical',
    price: 499,
    duration: '60 mins',
    location: 'Bengaluru',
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
    name: 'Switchboard & Socket Diagnostics',
    providerName: 'VoltCare Services',
    providerBio:
      'Local electrical specialists focused on fault troubleshooting, earthing safety, and modular switch upgrades.',
    providerExperience: '7 years experience',
    providerRating: 4.7,
    category: 'Electrical',
    price: 549,
    duration: '45 mins',
    location: 'Chennai',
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
    name: 'Home Electrical Safety Audit',
    providerName: 'BrightGrid Electricals',
    providerBio:
      'Certified electricians delivering neat, code-compliant home wiring, fixture installation, and safety checks.',
    providerExperience: '9 years experience',
    providerRating: 4.9,
    category: 'Electrical',
    price: 899,
    duration: '90 mins',
    location: 'Mumbai',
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
    name: 'Full Home Deep Cleaning',
    providerName: 'FreshNest Cleaning Crew',
    providerBio:
      'Trained, background-verified home cleaning professionals using eco-friendly, surface-safe products.',
    providerExperience: '5 years experience',
    providerRating: 4.8,
    category: 'Cleaning',
    price: 1899,
    duration: '4 hours',
    location: 'Bengaluru',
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
    name: 'Kitchen Degreasing & Sanitizing',
    providerName: 'PureSpace Home Care',
    providerBio:
      'Detail-oriented cleaning specialists focused on kitchens, upholstery, and move-in deep cleans.',
    providerExperience: '6 years experience',
    providerRating: 4.7,
    category: 'Cleaning',
    price: 1199,
    duration: '2.5 hours',
    location: 'Pune',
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
    name: 'Sofa & Upholstery Shampooing',
    providerName: 'FreshNest Cleaning Crew',
    providerBio:
      'Trained, background-verified home cleaning professionals using eco-friendly, surface-safe products.',
    providerExperience: '5 years experience',
    providerRating: 4.8,
    category: 'Cleaning',
    price: 799,
    duration: '90 mins',
    location: 'Delhi',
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
    name: 'Furniture Assembly & Mounting',
    providerName: 'HandyCraft Home Pros',
    providerBio:
      'Multi-skilled carpenters and handymen offering neat installations, repairs, and custom assembly.',
    providerExperience: '10 years experience',
    providerRating: 4.8,
    category: 'Other',
    price: 699,
    duration: '90 mins',
    location: 'Hyderabad',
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
    name: 'Minor Door, Lock & Hinge Repair',
    providerName: 'HandyCraft Home Pros',
    providerBio:
      'Multi-skilled carpenters and handymen offering neat installations, repairs, and custom assembly.',
    providerExperience: '10 years experience',
    providerRating: 4.8,
    category: 'Other',
    price: 399,
    duration: '45 mins',
    location: 'Mumbai',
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
