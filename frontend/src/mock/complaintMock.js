// Mock booking-linked complaint store backed by localStorage.
// Only `src/services/complaintService.js` should import this file.
// Note: These are frontend-only checks. Real authorization will be enforced by Spring Boot.

import { BOOKING_STATUS, mockGetBookingById } from './bookingMock.js'

const COMPLAINTS_KEY = 'serveease_complaints'

export const MAX_COMPLAINT_SUBJECT_LENGTH = 120
export const MAX_COMPLAINT_DESCRIPTION_LENGTH = 1000
export const MAX_ADMIN_RESPONSE_LENGTH = 600

export const COMPLAINT_STATUS = {
  OPEN: 'OPEN',
  UNDER_REVIEW: 'UNDER_REVIEW',
  RESOLVED: 'RESOLVED',
  REJECTED: 'REJECTED'
}

export const COMPLAINT_CATEGORIES = [
  { code: 'SERVICE_QUALITY', label: 'Service Quality' },
  { code: 'PROVIDER_BEHAVIOUR', label: 'Provider Behaviour' },
  { code: 'PROVIDER_DID_NOT_ARRIVE', label: 'Provider Did Not Arrive' },
  { code: 'BOOKING_ISSUE', label: 'Booking Issue' },
  { code: 'PAYMENT_ISSUE', label: 'Payment Issue' },
  { code: 'OTHER', label: 'Other' }
]

const VALID_CATEGORY_CODES = new Set(COMPLAINT_CATEGORIES.map((c) => c.code))

export const ELIGIBLE_BOOKING_STATUSES = new Set([
  BOOKING_STATUS.COMPLETED,
  BOOKING_STATUS.CANCELLED,
  BOOKING_STATUS.REJECTED
])

export const COMPLAINT_ALLOWED_TRANSITIONS = {
  [COMPLAINT_STATUS.OPEN]: [
    COMPLAINT_STATUS.UNDER_REVIEW,
    COMPLAINT_STATUS.RESOLVED,
    COMPLAINT_STATUS.REJECTED
  ],
  [COMPLAINT_STATUS.UNDER_REVIEW]: [
    COMPLAINT_STATUS.RESOLVED,
    COMPLAINT_STATUS.REJECTED
  ],
  [COMPLAINT_STATUS.RESOLVED]: [],
  [COMPLAINT_STATUS.REJECTED]: []
}

function readComplaints() {
  try {
    const raw = localStorage.getItem(COMPLAINTS_KEY)
    const parsed = raw ? JSON.parse(raw) : []
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function writeComplaints(complaints) {
  localStorage.setItem(COMPLAINTS_KEY, JSON.stringify(complaints))
}

function assertAuthenticatedCustomer(actor) {
  if (!actor || !actor.id) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      error: 'Please log in to manage complaints.'
    }
  }
  if (actor.accountType !== 'CUSTOMER') {
    return {
      ok: false,
      code: 'FORBIDDEN',
      error: 'Only customers can access customer complaints.'
    }
  }
  return { ok: true }
}

function assertAdmin(actor) {
  if (!actor || !actor.id) {
    return {
      ok: false,
      code: 'UNAUTHENTICATED',
      error: 'Please log in as an administrator.'
    }
  }
  if (actor.accountType !== 'ADMIN') {
    return {
      ok: false,
      code: 'FORBIDDEN',
      error: 'Administrator access is required for this action.'
    }
  }
  return { ok: true }
}

function enrichComplaint(complaint) {
  const booking = mockGetBookingById(complaint.bookingId)

  return {
    ...complaint,
    bookingStatus: booking?.status || null,
    bookingDate: booking?.date || '',
    bookingStartTime: booking?.startTime || '',
    bookingEndTime: booking?.endTime || '',
    bookingPriceSnapshot: booking?.priceSnapshot ?? null,
    serviceId: booking?.serviceId || null,
    serviceName: booking?.serviceName || 'Service',
    location: booking?.location || '',
    customerName: booking?.customerName || 'Customer',
    providerName: booking?.providerName || 'Service Provider'
  }
}

export function getComplaintCategoryLabel(code) {
  return (
    COMPLAINT_CATEGORIES.find((item) => item.code === code)?.label || code || 'Other'
  )
}

export function mockCreateComplaint({
  actor,
  bookingId,
  category,
  subject,
  description,
  now = new Date()
}) {
  const auth = assertAuthenticatedCustomer(actor)
  if (!auth.ok) return auth

  if (!bookingId) {
    return {
      ok: false,
      code: 'INVALID_BOOKING',
      error: 'A valid booking ID is required to submit a complaint.'
    }
  }

  const booking = mockGetBookingById(bookingId)
  if (!booking) {
    return {
      ok: false,
      code: 'NOT_FOUND',
      error: 'The referenced booking could not be found.'
    }
  }

  // Ownership is strictly verified against the authenticated actor.
  if (booking.customerId !== actor.id) {
    return {
      ok: false,
      code: 'FORBIDDEN',
      error: 'You can only submit a complaint for your own bookings.'
    }
  }

  if (!ELIGIBLE_BOOKING_STATUSES.has(booking.status)) {
    return {
      ok: false,
      code: 'INELIGIBLE_BOOKING',
      error: `Complaints can only be submitted for COMPLETED, CANCELLED, or REJECTED bookings (current status: ${booking.status}).`
    }
  }

  const complaints = readComplaints()
  const alreadyExists = complaints.some((item) => item.bookingId === bookingId)
  if (alreadyExists) {
    return {
      ok: false,
      code: 'DUPLICATE_COMPLAINT',
      error: 'A complaint has already been submitted for this booking.'
    }
  }

  if (!VALID_CATEGORY_CODES.has(category)) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      error: 'Please select a valid complaint category.'
    }
  }

  const cleanSubject = typeof subject === 'string' ? subject.trim() : ''
  if (!cleanSubject) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      error: 'Complaint subject is required.'
    }
  }
  if (cleanSubject.length > MAX_COMPLAINT_SUBJECT_LENGTH) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      error: `Subject must be ${MAX_COMPLAINT_SUBJECT_LENGTH} characters or fewer.`
    }
  }

  const cleanDescription =
    typeof description === 'string' ? description.trim() : ''
  if (!cleanDescription) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      error: 'Complaint description is required.'
    }
  }
  if (cleanDescription.length > MAX_COMPLAINT_DESCRIPTION_LENGTH) {
    return {
      ok: false,
      code: 'VALIDATION_ERROR',
      error: `Description must be ${MAX_COMPLAINT_DESCRIPTION_LENGTH} characters or fewer.`
    }
  }

  const timestamp = now.toISOString()
  const newComplaint = {
    id: `CMP-${Date.now().toString(36).toUpperCase()}-${Math.floor(Math.random() * 900 + 100)}`,
    bookingId: booking.id,
    customerId: actor.id,
    providerId: booking.providerId,
    category,
    subject: cleanSubject,
    description: cleanDescription,
    status: COMPLAINT_STATUS.OPEN,
    adminResponse: '',
    createdAt: timestamp,
    updatedAt: timestamp,
    history: [
      {
        event: 'COMPLAINT_SUBMITTED',
        status: COMPLAINT_STATUS.OPEN,
        actorId: actor.id,
        actorName: actor.name || 'Customer',
        actorRole: actor.accountType,
        note: 'Complaint submitted by customer.',
        timestamp
      }
    ]
  }

  writeComplaints([newComplaint, ...complaints])

  return {
    ok: true,
    complaint: enrichComplaint(newComplaint)
  }
}

export function mockGetComplaintsForCustomer(actor) {
  const auth = assertAuthenticatedCustomer(actor)
  if (!auth.ok) return auth

  const list = readComplaints()
    .filter((item) => item.customerId === actor.id)
    .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
    .map(enrichComplaint)

  return { ok: true, complaints: list }
}

export function mockGetComplaintByIdForCustomer({ actor, complaintId }) {
  const auth = assertAuthenticatedCustomer(actor)
  if (!auth.ok) return auth

  const found = readComplaints().find((item) => item.id === complaintId)
  if (!found) {
    return {
      ok: false,
      code: 'NOT_FOUND',
      error: 'Complaint not found.'
    }
  }

  if (found.customerId !== actor.id) {
    return {
      ok: false,
      code: 'FORBIDDEN',
      error: 'You do not have permission to view this complaint.'
    }
  }

  return { ok: true, complaint: enrichComplaint(found) }
}

export function mockGetComplaintByBookingForCustomer({ actor, bookingId }) {
  const auth = assertAuthenticatedCustomer(actor)
  if (!auth.ok) return auth

  const booking = mockGetBookingById(bookingId)
  if (!booking) {
    return {
      ok: false,
      code: 'NOT_FOUND',
      error: 'Booking not found.'
    }
  }

  if (booking.customerId !== actor.id) {
    return {
      ok: false,
      code: 'FORBIDDEN',
      error: 'You do not have permission to access complaints for this booking.'
    }
  }

  const found = readComplaints().find((item) => item.bookingId === bookingId)
  return {
    ok: true,
    complaint: found ? enrichComplaint(found) : null
  }
}

export function mockGetAllComplaintsForAdmin(actor) {
  const auth = assertAdmin(actor)
  if (!auth.ok) return auth

  const complaints = readComplaints()
    .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''))
    .map(enrichComplaint)

  return { ok: true, complaints }
}

export function mockGetComplaintSummaryForAdmin(actor) {
  const auth = assertAdmin(actor)
  if (!auth.ok) return auth

  const complaints = readComplaints()
  return {
    ok: true,
    summary: {
      total: complaints.length,
      open: complaints.filter((c) => c.status === COMPLAINT_STATUS.OPEN).length,
      underReview: complaints.filter(
        (c) => c.status === COMPLAINT_STATUS.UNDER_REVIEW
      ).length,
      resolved: complaints.filter((c) => c.status === COMPLAINT_STATUS.RESOLVED)
        .length,
      rejected: complaints.filter((c) => c.status === COMPLAINT_STATUS.REJECTED)
        .length
    }
  }
}

export function mockUpdateComplaintStatusByAdmin({
  actor,
  complaintId,
  nextStatus,
  adminResponse = '',
  now = new Date()
}) {
  const auth = assertAdmin(actor)
  if (!auth.ok) return auth

  const complaints = readComplaints()
  const index = complaints.findIndex((item) => item.id === complaintId)
  if (index === -1) {
    return {
      ok: false,
      code: 'NOT_FOUND',
      error: 'Complaint not found.'
    }
  }

  const existing = complaints[index]
  const allowed = COMPLAINT_ALLOWED_TRANSITIONS[existing.status] || []
  if (!allowed.includes(nextStatus)) {
    return {
      ok: false,
      code: 'INVALID_TRANSITION',
      error: `Cannot transition complaint from ${existing.status} to ${nextStatus}.`
    }
  }

  const cleanResponse =
    typeof adminResponse === 'string'
      ? adminResponse.trim().slice(0, MAX_ADMIN_RESPONSE_LENGTH)
      : ''

  if (
    (nextStatus === COMPLAINT_STATUS.RESOLVED ||
      nextStatus === COMPLAINT_STATUS.REJECTED) &&
    !cleanResponse
  ) {
    return {
      ok: false,
      code: 'RESPONSE_REQUIRED',
      error: `A written administrative response is required to mark a complaint as ${nextStatus}.`
    }
  }

  const timestamp = now.toISOString()
  const eventMap = {
    [COMPLAINT_STATUS.UNDER_REVIEW]: 'MOVED_UNDER_REVIEW',
    [COMPLAINT_STATUS.RESOLVED]: 'COMPLAINT_RESOLVED',
    [COMPLAINT_STATUS.REJECTED]: 'COMPLAINT_REJECTED'
  }

  const historyEntry = {
    event: eventMap[nextStatus] || 'STATUS_UPDATED',
    status: nextStatus,
    actorId: actor.id,
    actorName: actor.name || 'Administrator',
    actorRole: actor.accountType,
    note:
      cleanResponse ||
      (nextStatus === COMPLAINT_STATUS.UNDER_REVIEW
        ? 'Complaint moved under administrative review.'
        : `Status updated to ${nextStatus}.`),
    timestamp
  }

  const updated = {
    ...existing,
    status: nextStatus,
    adminResponse: cleanResponse || existing.adminResponse,
    updatedAt: timestamp,
    history: [...(Array.isArray(existing.history) ? existing.history : []), historyEntry]
  }

  const nextComplaints = [...complaints]
  nextComplaints[index] = updated
  writeComplaints(nextComplaints)

  return {
    ok: true,
    complaint: enrichComplaint(updated)
  }
}
