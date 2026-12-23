// Mock booking storage and availability engine using localStorage.
// Strictly for frontend development until the Spring Boot API is integrated.
// Only `src/services/bookingService.js` should import this file.

import { getMockProviderById, getMockServiceById, WEEKDAY_NAMES } from './servicesMock.js'

const BOOKINGS_KEY = 'serveease_bookings'
const SLOT_STEP_MINUTES = 30
const MAX_NOTE_LENGTH = 300

export const BOOKING_STATUS = {
  REQUESTED: 'REQUESTED',
  ACCEPTED: 'ACCEPTED',
  IN_PROGRESS: 'IN_PROGRESS',
  COMPLETED: 'COMPLETED',
  REJECTED: 'REJECTED',
  CANCELLED: 'CANCELLED'
}

export const BLOCKING_STATUSES = new Set([
  BOOKING_STATUS.REQUESTED,
  BOOKING_STATUS.ACCEPTED,
  BOOKING_STATUS.IN_PROGRESS
])

export function formatDateKey(date = new Date()) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function parseDateKey(dateStr) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr || '')) {
    return null
  }
  const [year, month, day] = dateStr.split('-').map(Number)
  const parsed = new Date(year, month - 1, day)
  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    return null
  }
  return parsed
}

export function timeToMinutes(timeStr) {
  if (!/^\d{2}:\d{2}$/.test(timeStr || '')) {
    return null
  }
  const [hours, minutes] = timeStr.split(':').map(Number)
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
    return null
  }
  return hours * 60 + minutes
}

export function minutesToTime(totalMinutes) {
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`
}

export function formatTimeDisplay(timeStr) {
  const totalMinutes = timeToMinutes(timeStr)
  if (totalMinutes === null) {
    return timeStr
  }
  const hours24 = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  const period = hours24 >= 12 ? 'PM' : 'AM'
  const hours12 = hours24 % 12 || 12
  return `${hours12}:${String(minutes).padStart(2, '0')} ${period}`
}

export function rangesOverlap(existingStart, existingEnd, newStart, newEnd) {
  return existingStart < newEnd && existingEnd > newStart
}

function readBookings() {
  try {
    const raw = localStorage.getItem(BOOKINGS_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function writeBookings(bookings) {
  localStorage.setItem(BOOKINGS_KEY, JSON.stringify(bookings))
}

function getCurrentMinutes(now = new Date()) {
  return now.getHours() * 60 + now.getMinutes()
}

function getBlockingBookingsForProviderDate(providerId, date) {
  return readBookings().filter(
    (booking) =>
      booking.providerId === providerId &&
      booking.date === date &&
      BLOCKING_STATUSES.has(booking.status)
  )
}

function hasOverlap(providerId, date, newStartMinutes, newEndMinutes) {
  const activeBookings = getBlockingBookingsForProviderDate(providerId, date)

  return activeBookings.some((booking) => {
    const existingStart = timeToMinutes(booking.startTime)
    const existingEnd = timeToMinutes(booking.endTime)
    if (existingStart === null || existingEnd === null) {
      return false
    }
    return rangesOverlap(
      existingStart,
      existingEnd,
      newStartMinutes,
      newEndMinutes
    )
  })
}

export function mockGetAvailableSlots({ serviceId, date, now = new Date() }) {
  const service = getMockServiceById(serviceId)
  if (!service) {
    return { ok: false, error: 'Service not found.' }
  }

  if (!service.isActive) {
    return { ok: false, error: 'This service is currently inactive.' }
  }

  const provider = getMockProviderById(service.providerId)
  if (!provider) {
    return { ok: false, error: 'Provider schedule is unavailable.' }
  }

  const parsedDate = parseDateKey(date)
  if (!parsedDate) {
    return { ok: false, error: 'Please select a valid booking date.' }
  }

  const todayKey = formatDateKey(now)
  if (date < todayKey) {
    return { ok: false, error: 'Bookings cannot be made for a past date.' }
  }

  const weekday = parsedDate.getDay()
  if (provider.daysOff.includes(weekday)) {
    return {
      ok: true,
      isDayOff: true,
      dayName: WEEKDAY_NAMES[weekday],
      workingHours: provider.workingHours,
      slots: []
    }
  }

  const workStart = timeToMinutes(provider.workingHours.start)
  const workEnd = timeToMinutes(provider.workingHours.end)
  const duration = service.durationMinutes
  const isToday = date === todayKey
  const nowMinutes = getCurrentMinutes(now)

  const slots = []
  for (
    let start = workStart;
    start + duration <= workEnd;
    start += SLOT_STEP_MINUTES
  ) {
    const end = start + duration

    // Do not allow booking a start time in the past.
    if (isToday && start <= nowMinutes) {
      continue
    }

    // Do not show slots overlapping active blocking bookings.
    if (hasOverlap(provider.id, date, start, end)) {
      continue
    }

    const startTime = minutesToTime(start)
    const endTime = minutesToTime(end)

    slots.push({
      startTime,
      endTime,
      label: `${formatTimeDisplay(startTime)} – ${formatTimeDisplay(endTime)}`,
      shortLabel: formatTimeDisplay(startTime)
    })
  }

  return {
    ok: true,
    isDayOff: false,
    dayName: WEEKDAY_NAMES[weekday],
    workingHours: provider.workingHours,
    slots
  }
}

export function mockCreateBooking({
  customerId,
  serviceId,
  date,
  startTime,
  note = '',
  now = new Date()
}) {
  if (!customerId) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      error: 'Please log in before confirming your booking.'
    }
  }

  const service = getMockServiceById(serviceId)
  if (!service) {
    return { ok: false, error: 'The selected service could not be found.' }
  }

  if (!service.isActive) {
    return {
      ok: false,
      error: 'This service is currently inactive and cannot be booked.'
    }
  }

  const provider = getMockProviderById(service.providerId)
  if (!provider) {
    return { ok: false, error: 'Provider schedule is unavailable.' }
  }

  const parsedDate = parseDateKey(date)
  if (!parsedDate) {
    return { ok: false, error: 'Please select a valid booking date.' }
  }

  const todayKey = formatDateKey(now)
  if (date < todayKey) {
    return { ok: false, error: 'Bookings cannot be made for a past date.' }
  }

  const weekday = parsedDate.getDay()
  if (provider.daysOff.includes(weekday)) {
    return {
      ok: false,
      error: `${provider.name} is not available on ${WEEKDAY_NAMES[weekday]}s.`
    }
  }

  const startMinutes = timeToMinutes(startTime)
  if (startMinutes === null) {
    return { ok: false, error: 'Please select a valid time slot.' }
  }

  const endMinutes = startMinutes + service.durationMinutes
  const workStart = timeToMinutes(provider.workingHours.start)
  const workEnd = timeToMinutes(provider.workingHours.end)

  if (startMinutes < workStart || endMinutes > workEnd) {
    return {
      ok: false,
      error: `Selected slot must fit within provider working hours (${formatTimeDisplay(provider.workingHours.start)} – ${formatTimeDisplay(provider.workingHours.end)}).`
    }
  }

  if (date === todayKey && startMinutes <= getCurrentMinutes(now)) {
    return {
      ok: false,
      error: 'Selected time slot has already passed. Please choose a future time.'
    }
  }

  if (hasOverlap(provider.id, date, startMinutes, endMinutes)) {
    return {
      ok: false,
      error:
        'That time slot overlaps with an existing booking. Please choose another available slot.'
    }
  }

  const cleanNote = typeof note === 'string' ? note.trim().slice(0, MAX_NOTE_LENGTH) : ''

  const newBooking = {
    id: `BK-${Date.now().toString(36).toUpperCase()}-${Math.floor(Math.random() * 900 + 100)}`,
    customerId,
    serviceId: service.id,
    providerId: provider.id,
    date,
    startTime: minutesToTime(startMinutes),
    endTime: minutesToTime(endMinutes),
    priceSnapshot: service.price,
    note: cleanNote,
    status: BOOKING_STATUS.REQUESTED,
    createdAt: now.toISOString()
  }

  const bookings = readBookings()
  writeBookings([...bookings, newBooking])

  return {
    ok: true,
    booking: {
      ...newBooking,
      serviceName: service.name,
      providerName: provider.name,
      duration: service.duration,
      durationMinutes: service.durationMinutes,
      location: service.location
    }
  }
}

export function mockGetBookingById(bookingId) {
  if (!bookingId) {
    return null
  }
  const booking = readBookings().find((item) => item.id === bookingId)
  return booking || null
}

export function mockGetBookingsForCustomer(customerId) {
  if (!customerId) {
    return []
  }
  return readBookings().filter((booking) => booking.customerId === customerId)
}
