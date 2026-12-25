// Application-level service layer for booking-linked complaints.
// All methods are asynchronous so pages already use async/await.
//
// Currently backed by `src/mock/complaintMock.js`.
// When integrating the Spring Boot backend, replace with `apiClient` calls
// using `COMPLAINT_ENDPOINTS`.

import {
  COMPLAINT_ALLOWED_TRANSITIONS,
  COMPLAINT_CATEGORIES,
  ELIGIBLE_BOOKING_STATUSES,
  getComplaintCategoryLabel,
  MAX_ADMIN_RESPONSE_LENGTH,
  MAX_COMPLAINT_DESCRIPTION_LENGTH,
  MAX_COMPLAINT_SUBJECT_LENGTH,
  mockCreateComplaint,
  mockGetAllComplaintsForAdmin,
  mockGetComplaintByBookingForCustomer,
  mockGetComplaintByIdForCustomer,
  mockGetComplaintsForCustomer,
  mockGetComplaintSummaryForAdmin,
  mockUpdateComplaintStatusByAdmin
} from '../mock/complaintMock'

export const complaintService = {
  getCategories() {
    return [...COMPLAINT_CATEGORIES]
  },

  getCategoryLabel(code) {
    return getComplaintCategoryLabel(code)
  },

  getLimits() {
    return {
      subject: MAX_COMPLAINT_SUBJECT_LENGTH,
      description: MAX_COMPLAINT_DESCRIPTION_LENGTH,
      adminResponse: MAX_ADMIN_RESPONSE_LENGTH
    }
  },

  isBookingEligible(status) {
    return ELIGIBLE_BOOKING_STATUSES.has(status)
  },

  getAllowedAdminTransitions(status) {
    return COMPLAINT_ALLOWED_TRANSITIONS[status] || []
  },

  async createComplaint(payload) {
    return mockCreateComplaint(payload)
  },

  async getComplaintsForCustomer(actor) {
    return mockGetComplaintsForCustomer(actor)
  },

  async getComplaintByIdForCustomer({ actor, complaintId }) {
    return mockGetComplaintByIdForCustomer({ actor, complaintId })
  },

  async getComplaintByBookingForCustomer({ actor, bookingId }) {
    return mockGetComplaintByBookingForCustomer({ actor, bookingId })
  },

  async getAllComplaintsForAdmin(actor) {
    return mockGetAllComplaintsForAdmin(actor)
  },

  async getComplaintSummaryForAdmin(actor) {
    return mockGetComplaintSummaryForAdmin(actor)
  },

  async updateComplaintStatusByAdmin(payload) {
    return mockUpdateComplaintStatusByAdmin(payload)
  }
}
