// Application-level service layer for customer and provider bookings and availability.
// All methods are asynchronous so pages already use async/await.
//
// Currently backed by localStorage mock logic in `src/mock/bookingMock.js`.
// When integrating the Spring Boot backend, replace these implementations with
// `apiClient` calls using `BOOKING_ENDPOINTS` / `PROVIDER_ENDPOINTS`.

import {
  CUSTOMER_CANCELLABLE_STATUSES,
  formatDateKey,
  formatTimeDisplay,
  mockCancelBookingByCustomer,
  mockCreateBooking,
  mockGetAvailableSlots,
  mockGetBookingById,
  mockGetBookingByIdForCustomer,
  mockGetBookingsForCustomer,
  mockGetBookingsForProvider,
  mockUpdateBookingStatusByProvider,
  PROVIDER_ALLOWED_TRANSITIONS
} from '../mock/bookingMock'

export const bookingService = {
  getTodayDateKey() {
    return formatDateKey()
  },

  formatTime(timeStr) {
    return formatTimeDisplay(timeStr)
  },

  canCustomerCancel(status) {
    return CUSTOMER_CANCELLABLE_STATUSES.has(status)
  },

  getAllowedProviderTransitions(status) {
    return PROVIDER_ALLOWED_TRANSITIONS[status] || []
  },

  async getAvailableSlots({ serviceId, date }) {
    return mockGetAvailableSlots({ serviceId, date })
  },

  async createBooking(payload) {
    return mockCreateBooking(payload)
  },

  async getBookingById(bookingId) {
    return mockGetBookingById(bookingId)
  },

  async getBookingByIdForCustomer({ bookingId, customerId }) {
    return mockGetBookingByIdForCustomer({ bookingId, customerId })
  },

  async getBookingsForCustomer(customerId) {
    return mockGetBookingsForCustomer(customerId)
  },

  async cancelBookingByCustomer({ bookingId, customerId, reason = '' }) {
    return mockCancelBookingByCustomer({ bookingId, customerId, reason })
  },

  async getBookingsForProvider(providerId) {
    return mockGetBookingsForProvider(providerId)
  },

  async updateBookingStatusByProvider({
    bookingId,
    providerId,
    nextStatus,
    reason = ''
  }) {
    return mockUpdateBookingStatusByProvider({
      bookingId,
      providerId,
      nextStatus,
      reason
    })
  }
}
