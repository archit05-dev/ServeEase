// Application-level service layer for customer bookings and availability.
// All methods are asynchronous so pages already use async/await.
//
// Currently backed by localStorage mock logic in `src/mock/bookingMock.js`.
// When integrating the Spring Boot backend, replace these implementations with
// `apiClient` calls using `BOOKING_ENDPOINTS`:
//   - getAvailableSlots      -> apiClient.get(`${BOOKING_ENDPOINTS.availability(serviceId)}?date=...`)
//   - createBooking          -> apiClient.post(BOOKING_ENDPOINTS.create, payload)
//   - getBookingById         -> apiClient.get(BOOKING_ENDPOINTS.detail(bookingId))
//   - getBookingsForCustomer -> apiClient.get(BOOKING_ENDPOINTS.myBookings)

import {
  formatDateKey,
  formatTimeDisplay,
  mockCreateBooking,
  mockGetAvailableSlots,
  mockGetBookingById,
  mockGetBookingsForCustomer
} from '../mock/bookingMock'

export const bookingService = {
  getTodayDateKey() {
    return formatDateKey()
  },

  formatTime(timeStr) {
    return formatTimeDisplay(timeStr)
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

  async getBookingsForCustomer(customerId) {
    return mockGetBookingsForCustomer(customerId)
  }
}
