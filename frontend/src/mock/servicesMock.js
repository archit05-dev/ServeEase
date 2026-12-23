// Mock provider and service catalog store backed by localStorage.
// Only service layers and `src/mock/bookingMock.js` should import this file.
//
// Schedule model:
// - Each provider has a 7-day schedule with uniform workingHours across all working days.
// - `daysOff` lists weekday indices (0 = Sunday ... 6 = Saturday).
// - Initially providers work every day unless specific days off are selected.

const PROVIDERS_KEY = 'serveease_providers'
const SERVICES_KEY = 'serveease_services'

export const SERVICE_CATEGORIES = [
  'All',
  'Plumbing',
  'Electrical',
  'Cleaning',
  'Other'
]

export const SERVICE_CATEGORY_CODES = {
  PLUMBING: 'Plumbing',
  ELECTRICAL: 'Electrical',
  CLEANING: 'Cleaning',
  OTHER: 'Other'
}

export const CATEGORY_TO_CODE = {
  Plumbing: 'PLUMBING',
  Electrical: 'ELECTRICAL',
  Cleaning: 'CLEANING',
  Other: 'OTHER'
}

export const CATEGORY_IMAGES = {
  Plumbing: '/plumbing.png',
  Electrical: '/electrical.png',
  Cleaning: '/cleaning.png',
  Other: '/other-services.png'
}

export const WEEKDAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday'
]

const SEED_PROVIDERS = {
  'prov-clearflow': {
    id: 'prov-clearflow',
    ownerUserId: null,
    name: 'ClearFlow Plumbing Co.',
    bio: 'Licensed residential plumbers specializing in leak detection, pipe replacements, and pressure diagnostics.',
    city: 'Bengaluru',
    serviceAreas: 'Indiranagar, Koramangala, Whitefield',
    experienceYears: 8,
    experience: '8 years experience',
    rating: 4.8,
    approvalStatus: 'APPROVED',
    workingHours: { start: '09:00', end: '18:00' },
    daysOff: []
  },
  'prov-aquafix': {
    id: 'prov-aquafix',
    ownerUserId: null,
    name: 'AquaFix Home Solutions',
    bio: 'Reliable plumbing team focused on rapid drain clearing, trap servicing, and kitchen fixture care.',
    city: 'Pune',
    serviceAreas: 'Kothrud, Baner, Wakad',
    experienceYears: 6,
    experience: '6 years experience',
    rating: 4.6,
    approvalStatus: 'APPROVED',
    workingHours: { start: '09:00', end: '17:30' },
    daysOff: [0]
  },
  'prov-brightgrid': {
    id: 'prov-brightgrid',
    ownerUserId: null,
    name: 'BrightGrid Electricals',
    bio: 'Certified electricians delivering neat, code-compliant home wiring, fixture installation, and safety checks.',
    city: 'Bengaluru',
    serviceAreas: 'HSR Layout, Jayanagar, Electronic City',
    experienceYears: 9,
    experience: '9 years experience',
    rating: 4.9,
    approvalStatus: 'APPROVED',
    workingHours: { start: '08:30', end: '18:30' },
    daysOff: []
  },
  'prov-voltcare': {
    id: 'prov-voltcare',
    ownerUserId: null,
    name: 'VoltCare Services',
    bio: 'Local electrical specialists focused on fault troubleshooting, earthing safety, and modular switch upgrades.',
    city: 'Chennai',
    serviceAreas: 'Adyar, Velachery, Anna Nagar',
    experienceYears: 7,
    experience: '7 years experience',
    rating: 4.7,
    approvalStatus: 'APPROVED',
    workingHours: { start: '09:30', end: '18:00' },
    daysOff: []
  },
  'prov-freshnest': {
    id: 'prov-freshnest',
    ownerUserId: null,
    name: 'FreshNest Cleaning Crew',
    bio: 'Trained, background-verified home cleaning professionals using eco-friendly, surface-safe products.',
    city: 'Bengaluru',
    serviceAreas: 'Koramangala, Bellandur, Marathahalli',
    experienceYears: 5,
    experience: '5 years experience',
    rating: 4.8,
    approvalStatus: 'APPROVED',
    workingHours: { start: '08:00', end: '19:00' },
    daysOff: []
  },
  'prov-purespace': {
    id: 'prov-purespace',
    ownerUserId: null,
    name: 'PureSpace Home Care',
    bio: 'Detail-oriented cleaning specialists focused on kitchens, upholstery, and move-in deep cleans.',
    city: 'Pune',
    serviceAreas: 'Viman Nagar, Kharadi, Aundh',
    experienceYears: 6,
    experience: '6 years experience',
    rating: 4.7,
    approvalStatus: 'APPROVED',
    workingHours: { start: '09:00', end: '18:00' },
    daysOff: [2]
  },
  'prov-handycraft': {
    id: 'prov-handycraft',
    ownerUserId: null,
    name: 'HandyCraft Home Pros',
    bio: 'Multi-skilled carpenters and handymen offering neat installations, repairs, and custom assembly.',
    city: 'Hyderabad',
    serviceAreas: 'Gachibowli, Madhapur, Banjara Hills',
    experienceYears: 10,
    experience: '10 years experience',
    rating: 4.8,
    approvalStatus: 'APPROVED',
    workingHours: { start: '09:00', end: '18:00' },
    daysOff: []
  }
}

const SEED_SERVICES = [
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

export function formatDurationLabel(totalMinutes) {
  const mins = Number(totalMinutes) || 0
  if (mins < 60) {
    return `${mins} ${mins === 1 ? 'min' : 'mins'}`
  }
  const hours = Math.floor(mins / 60)
  const remainder = mins % 60
  if (remainder === 0) {
    return `${hours} ${hours === 1 ? 'hour' : 'hours'}`
  }
  return `${hours}h ${remainder}m`
}

function readProvidersMap() {
  try {
    const raw = localStorage.getItem(PROVIDERS_KEY)
    if (!raw) {
      return { ...SEED_PROVIDERS }
    }
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? parsed : { ...SEED_PROVIDERS }
  } catch {
    return { ...SEED_PROVIDERS }
  }
}

function writeProvidersMap(providersMap) {
  localStorage.setItem(PROVIDERS_KEY, JSON.stringify(providersMap))
}

function readRawServices() {
  try {
    const raw = localStorage.getItem(SERVICES_KEY)
    if (!raw) {
      return [...SEED_SERVICES]
    }
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : [...SEED_SERVICES]
  } catch {
    return [...SEED_SERVICES]
  }
}

function writeRawServices(services) {
  localStorage.setItem(SERVICES_KEY, JSON.stringify(services))
}

function enrichService(rawService, providersMap) {
  const provider = providersMap[rawService.providerId] || {}

  return {
    ...rawService,
    providerName: provider.name || 'Service Provider',
    providerBio: provider.bio || '',
    providerExperience:
      provider.experience ||
      (provider.experienceYears
        ? `${provider.experienceYears} years experience`
        : 'New provider'),
    providerRating: provider.rating ?? 5.0,
    providerWorkingHours: provider.workingHours || {
      start: '09:00',
      end: '18:00'
    },
    providerDaysOff: Array.isArray(provider.daysOff) ? provider.daysOff : [],
    providerApprovalStatus: provider.approvalStatus || 'APPROVED'
  }
}

export function getAllMockProviders() {
  return Object.values(readProvidersMap())
}

export function getMockProviderById(providerId) {
  if (!providerId) return null
  const providers = readProvidersMap()
  return providers[providerId] || null
}

export function getOrCreateMockProviderForUser(user) {
  if (!user || !user.id) {
    return null
  }
  const providers = readProvidersMap()
  const existing = Object.values(providers).find(
    (provider) => provider.ownerUserId === user.id
  )
  if (existing) {
    return existing
  }

  const newProvider = {
    id: `prov-${user.id}`,
    ownerUserId: user.id,
    name: `${user.name}'s Services`,
    bio: '',
    city: '',
    serviceAreas: '',
    experienceYears: 1,
    experience: '1 year experience',
    rating: null,
    approvalStatus: 'PENDING',
    workingHours: { start: '09:00', end: '18:00' },
    daysOff: []
  }

  providers[newProvider.id] = newProvider
  writeProvidersMap(providers)
  return newProvider
}

export function saveMockProvider(updatedProvider) {
  const providers = readProvidersMap()
  providers[updatedProvider.id] = updatedProvider
  writeProvidersMap(providers)
  return updatedProvider
}

export function getAllMockServices({ includeInactive = false } = {}) {
  const providers = readProvidersMap()
  const raw = readRawServices()
  const enriched = raw.map((service) => enrichService(service, providers))
  if (includeInactive) {
    return enriched
  }
  return enriched.filter((service) => service.isActive !== false)
}

export function getMockServiceById(serviceId) {
  if (!serviceId) return null
  const providers = readProvidersMap()
  const found = readRawServices().find((service) => service.id === serviceId)
  return found ? enrichService(found, providers) : null
}

export function getMockServicesByProvider(providerId) {
  if (!providerId) return []
  const providers = readProvidersMap()
  return readRawServices()
    .filter((service) => service.providerId === providerId)
    .map((service) => enrichService(service, providers))
}

function validateServiceInput({
  name,
  category,
  description,
  price,
  hours,
  minutes
}) {
  const trimmedName = typeof name === 'string' ? name.trim() : ''
  if (!trimmedName) {
    return { ok: false, error: 'Service name is required.' }
  }

  const categoryLabel =
    SERVICE_CATEGORY_CODES[category] ||
    (CATEGORY_TO_CODE[category] ? category : null)
  if (!categoryLabel) {
    return {
      ok: false,
      error: 'Please select a valid category (Plumbing, Electrical, Cleaning, or Other).'
    }
  }

  const trimmedDescription =
    typeof description === 'string' ? description.trim() : ''
  if (!trimmedDescription) {
    return { ok: false, error: 'Service description is required.' }
  }

  const numericPrice = Number(price)
  if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
    return { ok: false, error: 'Price must be greater than zero.' }
  }

  const parsedHours = Number(hours)
  const parsedMinutes = Number(minutes)
  if (!Number.isInteger(parsedHours) || parsedHours < 0) {
    return { ok: false, error: 'Hours must be a whole number (0 or greater).' }
  }
  if (
    !Number.isInteger(parsedMinutes) ||
    parsedMinutes < 0 ||
    parsedMinutes > 59
  ) {
    return {
      ok: false,
      error: 'Minutes must be a whole number between 0 and 59.'
    }
  }

  const durationMinutes = parsedHours * 60 + parsedMinutes
  if (durationMinutes <= 0) {
    return { ok: false, error: 'Total duration must be greater than zero.' }
  }

  return {
    ok: true,
    value: {
      name: trimmedName,
      category: categoryLabel,
      description: trimmedDescription,
      price: Math.round(numericPrice),
      durationMinutes,
      duration: formatDurationLabel(durationMinutes)
    }
  }
}

export function mockCreateService({
  providerId,
  name,
  category,
  description,
  price,
  hours,
  minutes,
  isActive = false
}) {
  const provider = getMockProviderById(providerId)
  if (!provider) {
    return { ok: false, error: 'Provider profile not found.' }
  }

  const validation = validateServiceInput({
    name,
    category,
    description,
    price,
    hours,
    minutes
  })
  if (!validation.ok) {
    return validation
  }

  const activeFlag = Boolean(isActive)
  if (activeFlag && provider.approvalStatus !== 'APPROVED') {
    return {
      ok: false,
      code: 'PROVIDER_NOT_APPROVED',
      error:
        'Only approved providers can publish or activate services. Save as inactive until approved.'
    }
  }

  const data = validation.value
  const shortDesc =
    data.description.length > 110
      ? `${data.description.slice(0, 107).trim()}...`
      : data.description

  const newService = {
    id: `srv-${Date.now().toString(36)}-${Math.floor(Math.random() * 900 + 100)}`,
    providerId: provider.id,
    name: data.name,
    category: data.category,
    price: data.price,
    durationMinutes: data.durationMinutes,
    duration: data.duration,
    location: provider.city || 'Local area',
    isActive: activeFlag,
    shortDescription: shortDesc,
    description: data.description,
    highlights: [],
    image: CATEGORY_IMAGES[data.category] || '/other-services.png'
  }

  const services = readRawServices()
  writeRawServices([newService, ...services])

  return {
    ok: true,
    service: enrichService(newService, readProvidersMap())
  }
}

export function mockUpdateService({
  providerId,
  serviceId,
  name,
  category,
  description,
  price,
  hours,
  minutes,
  isActive
}) {
  const provider = getMockProviderById(providerId)
  if (!provider) {
    return { ok: false, error: 'Provider profile not found.' }
  }

  const services = readRawServices()
  const index = services.findIndex((item) => item.id === serviceId)
  if (index === -1) {
    return { ok: false, code: 'NOT_FOUND', error: 'Service not found.' }
  }

  const existing = services[index]
  if (existing.providerId !== providerId) {
    return {
      ok: false,
      code: 'FORBIDDEN',
      error: 'You do not have permission to edit this service.'
    }
  }

  const validation = validateServiceInput({
    name,
    category,
    description,
    price,
    hours,
    minutes
  })
  if (!validation.ok) {
    return validation
  }

  const activeFlag =
    typeof isActive === 'boolean' ? isActive : existing.isActive
  if (activeFlag && provider.approvalStatus !== 'APPROVED') {
    return {
      ok: false,
      code: 'PROVIDER_NOT_APPROVED',
      error: 'Only approved providers can publish or activate services.'
    }
  }

  const data = validation.value
  const shortDesc =
    data.description.length > 110
      ? `${data.description.slice(0, 107).trim()}...`
      : data.description

  const updated = {
    ...existing,
    name: data.name,
    category: data.category,
    price: data.price,
    durationMinutes: data.durationMinutes,
    duration: data.duration,
    location: provider.city || existing.location,
    isActive: activeFlag,
    shortDescription: shortDesc,
    description: data.description,
    image: CATEGORY_IMAGES[data.category] || existing.image
  }

  const nextServices = [...services]
  nextServices[index] = updated
  writeRawServices(nextServices)

  return {
    ok: true,
    service: enrichService(updated, readProvidersMap())
  }
}

export function mockSetServiceActiveStatus({ providerId, serviceId, isActive }) {
  const provider = getMockProviderById(providerId)
  if (!provider) {
    return { ok: false, error: 'Provider profile not found.' }
  }

  const services = readRawServices()
  const index = services.findIndex((item) => item.id === serviceId)
  if (index === -1) {
    return { ok: false, code: 'NOT_FOUND', error: 'Service not found.' }
  }

  const existing = services[index]
  if (existing.providerId !== providerId) {
    return {
      ok: false,
      code: 'FORBIDDEN',
      error: 'You do not have permission to update this service.'
    }
  }

  const activeFlag = Boolean(isActive)
  if (activeFlag && provider.approvalStatus !== 'APPROVED') {
    return {
      ok: false,
      code: 'PROVIDER_NOT_APPROVED',
      error: 'Only approved providers can activate or publish services.'
    }
  }

  const updated = {
    ...existing,
    isActive: activeFlag
  }

  const nextServices = [...services]
  nextServices[index] = updated
  writeRawServices(nextServices)

  return {
    ok: true,
    service: enrichService(updated, readProvidersMap())
  }
}
