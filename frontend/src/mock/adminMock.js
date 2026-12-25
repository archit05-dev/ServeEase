// Mock admin operations backed by the existing mock stores.
// Only `src/services/adminService.js` should import this file.
// Note: These are frontend-only role checks. Real authorization will be enforced by Spring Boot.

import { mockGetAllUsers } from './authMock.js'
import {
  getAllMockProviders,
  getAllMockServices,
  getMockProviderById,
  saveMockProvider
} from './servicesMock.js'
import { BOOKING_STATUS, mockGetAllBookings } from './bookingMock.js'

const MAX_REJECTION_REASON_LENGTH = 250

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

function buildProviderMap(providers) {
  const map = new Map()
  for (const provider of providers) {
    map.set(provider.id, provider)
    if (provider.ownerUserId) {
      map.set(`user:${provider.ownerUserId}`, provider)
    }
  }
  return map
}

export function mockGetAdminOverview(actor) {
  const auth = assertAdmin(actor)
  if (!auth.ok) return auth

  const users = mockGetAllUsers()
  const providers = getAllMockProviders()
  const services = getAllMockServices({ includeInactive: true })
  const bookings = mockGetAllBookings()

  const bookingCounts = {
    [BOOKING_STATUS.REQUESTED]: 0,
    [BOOKING_STATUS.ACCEPTED]: 0,
    [BOOKING_STATUS.IN_PROGRESS]: 0,
    [BOOKING_STATUS.COMPLETED]: 0,
    [BOOKING_STATUS.REJECTED]: 0,
    [BOOKING_STATUS.CANCELLED]: 0
  }

  for (const booking of bookings) {
    if (booking.status in bookingCounts) {
      bookingCounts[booking.status] += 1
    }
  }

  const customersCount = users.filter((u) => u.accountType === 'CUSTOMER').length
  const providerUsersCount = users.filter((u) => u.accountType === 'PROVIDER').length

  const pendingProviders = providers.filter(
    (p) => (p.approvalStatus || 'APPROVED') === 'PENDING'
  ).length
  const approvedProviders = providers.filter(
    (p) => (p.approvalStatus || 'APPROVED') === 'APPROVED'
  ).length
  const rejectedProviders = providers.filter(
    (p) => (p.approvalStatus || 'APPROVED') === 'REJECTED'
  ).length

  return {
    ok: true,
    stats: {
      totalUsers: users.length,
      totalCustomers: customersCount,
      totalProviders: Math.max(providers.length, providerUsersCount),
      pendingProviderApprovals: pendingProviders,
      approvedProviders,
      rejectedProviders,
      totalServices: services.length,
      activeServices: services.filter((s) => s.isActive !== false).length,
      inactiveServices: services.filter((s) => s.isActive === false).length,
      totalBookings: bookings.length,
      bookingCounts
    }
  }
}

export function mockGetAdminUsers(actor) {
  const auth = assertAdmin(actor)
  if (!auth.ok) return auth

  const users = mockGetAllUsers()
  const providers = getAllMockProviders()
  const providerMap = buildProviderMap(providers)

  const enrichedUsers = users.map((user) => {
    const linkedProvider =
      user.accountType === 'PROVIDER'
        ? providerMap.get(`user:${user.id}`) || null
        : null

    return {
      ...user,
      providerBusinessName: linkedProvider?.name || null,
      providerApprovalStatus: linkedProvider?.approvalStatus || null
    }
  })

  return { ok: true, users: enrichedUsers }
}

export function mockGetAdminProviders(actor) {
  const auth = assertAdmin(actor)
  if (!auth.ok) return auth

  const providers = getAllMockProviders()
  const users = mockGetAllUsers()
  const userById = new Map(users.map((u) => [u.id, u]))
  const services = getAllMockServices({ includeInactive: true })

  const serviceCounts = new Map()
  for (const service of services) {
    serviceCounts.set(
      service.providerId,
      (serviceCounts.get(service.providerId) || 0) + 1
    )
  }

  const enrichedProviders = providers
    .map((provider) => {
      const owner = provider.ownerUserId
        ? userById.get(provider.ownerUserId) || null
        : null

      return {
        ...provider,
        approvalStatus: provider.approvalStatus || 'APPROVED',
        ownerName: owner?.name || null,
        ownerEmail: owner?.email || null,
        ownerPhone: owner?.phone || null,
        serviceCount: serviceCounts.get(provider.id) || 0
      }
    })
    .sort((a, b) => {
      const order = { PENDING: 0, APPROVED: 1, REJECTED: 2 }
      const diff =
        (order[a.approvalStatus] ?? 3) - (order[b.approvalStatus] ?? 3)
      if (diff !== 0) return diff
      return (a.name || '').localeCompare(b.name || '')
    })

  return { ok: true, providers: enrichedProviders }
}

export function mockApproveProvider({ actor, providerId, now = new Date() }) {
  const auth = assertAdmin(actor)
  if (!auth.ok) return auth

  const existing = getMockProviderById(providerId)
  if (!existing) {
    return {
      ok: false,
      code: 'NOT_FOUND',
      error: 'Provider profile not found.'
    }
  }

  const currentStatus = existing.approvalStatus || 'APPROVED'
  if (currentStatus !== 'PENDING') {
    return {
      ok: false,
      code: 'INVALID_TRANSITION',
      error: `Only PENDING providers can be approved (current status: ${currentStatus}).`
    }
  }

  const updated = {
    ...existing,
    approvalStatus: 'APPROVED',
    rejectionReason: '',
    reviewedAt: now.toISOString(),
    reviewedBy: actor.id
  }

  saveMockProvider(updated)
  return { ok: true, provider: updated }
}

export function mockRejectProvider({
  actor,
  providerId,
  reason = '',
  now = new Date()
}) {
  const auth = assertAdmin(actor)
  if (!auth.ok) return auth

  const existing = getMockProviderById(providerId)
  if (!existing) {
    return {
      ok: false,
      code: 'NOT_FOUND',
      error: 'Provider profile not found.'
    }
  }

  const currentStatus = existing.approvalStatus || 'APPROVED'
  if (currentStatus !== 'PENDING') {
    return {
      ok: false,
      code: 'INVALID_TRANSITION',
      error: `Only PENDING providers can be rejected (current status: ${currentStatus}).`
    }
  }

  const cleanReason =
    typeof reason === 'string'
      ? reason.trim().slice(0, MAX_REJECTION_REASON_LENGTH)
      : ''

  if (!cleanReason) {
    return {
      ok: false,
      code: 'REASON_REQUIRED',
      error: 'A reason is required when rejecting a provider application.'
    }
  }

  const updated = {
    ...existing,
    approvalStatus: 'REJECTED',
    rejectionReason: cleanReason,
    reviewedAt: now.toISOString(),
    reviewedBy: actor.id
  }

  saveMockProvider(updated)
  return { ok: true, provider: updated }
}

export function mockGetAdminServices(actor) {
  const auth = assertAdmin(actor)
  if (!auth.ok) return auth

  const services = getAllMockServices({ includeInactive: true })
  return { ok: true, services }
}

export function mockGetAdminBookings(actor) {
  const auth = assertAdmin(actor)
  if (!auth.ok) return auth

  const bookings = mockGetAllBookings()
  return { ok: true, bookings }
}

export function mockGetAdminActivity(actor, { limit = 10 } = {}) {
  const auth = assertAdmin(actor)
  if (!auth.ok) return auth

  const events = []

  for (const user of mockGetAllUsers()) {
    if (user.createdAt) {
      events.push({
        id: `user-${user.id}`,
        type: 'USER_REGISTERED',
        title: `New ${user.accountType.toLowerCase()} registered`,
        detail: `${user.name} (${user.email})`,
        timestamp: user.createdAt
      })
    }
  }

  for (const provider of getAllMockProviders()) {
    if (provider.reviewedAt) {
      events.push({
        id: `provider-review-${provider.id}-${provider.reviewedAt}`,
        type:
          provider.approvalStatus === 'APPROVED'
            ? 'PROVIDER_APPROVED'
            : 'PROVIDER_REJECTED',
        title:
          provider.approvalStatus === 'APPROVED'
            ? 'Provider approved'
            : 'Provider rejected',
        detail: provider.name,
        timestamp: provider.reviewedAt
      })
    }
  }

  for (const booking of mockGetAllBookings()) {
    if (booking.createdAt) {
      events.push({
        id: `booking-created-${booking.id}`,
        type: 'BOOKING_CREATED',
        title: 'New booking requested',
        detail: `${booking.id} · ${booking.serviceName} (${booking.customerName})`,
        timestamp: booking.createdAt
      })
    }
  }

  events.sort((a, b) => b.timestamp.localeCompare(a.timestamp))
  return { ok: true, events: events.slice(0, limit) }
}
