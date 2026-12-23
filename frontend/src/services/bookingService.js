// Application-level service layer for customer bookings and availability.
// All methods are asynchronous so pages already use async/await.
//
// Currently backed by localStorage mock logic in `src/mock/bookingMock.js`.
// When integrating the Spring Boot backend, replace these implementations with
// `apiClient` calls using `BOOKING_ENDPOINTS`:
//   - getAvailableSlots         -> apiClient.get(`${BOOKING_ENDPOINTS.availability(serviceId)}?date=...`)
//   - createBooking             -> apiClient.post(BOOKING_ENDPOINTS.create, payload)
//   - getBookingById            -> apiClient.get(BOOKING_ENDPOINTS.detail(bookingId))
//   - getBookingByIdForCustomer -> apiClient.get(BOOKING_ENDPOINTS.detail(bookingId))
//   - getBookingsForCustomer    -> apiClient.get(BOOKING_ENDPOINTS.myBookings)
//   - cancelBookingByCustomer   -> apiClient.post(BOOKING_ENDPOINTS.cancel(bookingId), { reason })

import {
  CUSTOMER_CANCELLABLE_STATUSES,
  formatDateKey,
  formatTimeDisplay,
  mockCancelBookingByCustomer,
  mockCreateBooking,
  mockGetAvailableSlots,
  mockGetBookingById,
  mockGetBookingByIdForCustomer,
  mockGetBookingsForCustomer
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
  }
}
