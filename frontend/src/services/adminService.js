// Application-level service layer for admin platform monitoring and approvals.
// All methods are asynchronous so pages already use async/await.
//
// Currently backed by `src/mock/adminMock.js`.
// When integrating the Spring Boot backend, replace with `apiClient` calls
// using `ADMIN_ENDPOINTS`:
//   - getOverview     -> apiClient.get(ADMIN_ENDPOINTS.overview)
//   - getUsers        -> apiClient.get(ADMIN_ENDPOINTS.users)
//   - getProviders    -> apiClient.get(ADMIN_ENDPOINTS.providers)
//   - approveProvider -> apiClient.post(ADMIN_ENDPOINTS.approveProvider(id))
//   - rejectProvider  -> apiClient.post(ADMIN_ENDPOINTS.rejectProvider(id), { reason })
//   - getServices     -> apiClient.get(ADMIN_ENDPOINTS.services)
//   - getBookings     -> apiClient.get(ADMIN_ENDPOINTS.bookings)

import {
  mockApproveProvider,
  mockGetAdminActivity,
  mockGetAdminBookings,
  mockGetAdminOverview,
  mockGetAdminProviders,
  mockGetAdminServices,
  mockGetAdminUsers,
  mockRejectProvider
} from '../mock/adminMock'

export const adminService = {
  async getOverview(actor) {
    return mockGetAdminOverview(actor)
  },

  async getUsers(actor) {
    return mockGetAdminUsers(actor)
  },

  async getProviders(actor) {
    return mockGetAdminProviders(actor)
  },

  async approveProvider({ actor, providerId }) {
    return mockApproveProvider({ actor, providerId })
  },

  async rejectProvider({ actor, providerId, reason }) {
    return mockRejectProvider({ actor, providerId, reason })
  },

  async getServices(actor) {
    return mockGetAdminServices(actor)
  },

  async getBookings(actor) {
    return mockGetAdminBookings(actor)
  },

  async getRecentActivity(actor, options) {
    return mockGetAdminActivity(actor, options)
  }
}
