// Application-level service layer for provider profile and schedule management.
// All methods are asynchronous so pages already use async/await.
//
// Currently backed by `src/mock/providerMock.js`.
// When integrating the Spring Boot backend, replace with `apiClient` calls
// using `PROVIDER_ENDPOINTS`:
//   - getProviderProfile     -> apiClient.get(PROVIDER_ENDPOINTS.profile)
//   - updateProviderProfile  -> apiClient.put(PROVIDER_ENDPOINTS.profile, payload)
//   - updateProviderSchedule -> apiClient.put(PROVIDER_ENDPOINTS.schedule, payload)

import {
  mockGetProviderProfileForUser,
  mockUpdateProviderProfile,
  mockUpdateProviderSchedule
} from '../mock/providerMock'

export const providerService = {
  async getProviderProfile(user) {
    return mockGetProviderProfileForUser(user)
  },

  async updateProviderProfile(payload) {
    return mockUpdateProviderProfile(payload)
  },

  async updateProviderSchedule(payload) {
    return mockUpdateProviderSchedule(payload)
  }
}
