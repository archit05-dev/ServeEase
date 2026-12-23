// Application-level authentication service used by pages and components.
// All methods are asynchronous so pages already use async/await.
//
// Currently delegates to the localStorage mock implementation.
// When integrating the Spring Boot backend, replace each delegation with
// `apiClient` calls using `AUTH_ENDPOINTS`:
//   - registerUser   -> apiClient.post(AUTH_ENDPOINTS.register, payload)
//   - loginUser      -> apiClient.post(AUTH_ENDPOINTS.login, payload)
//   - getCurrentUser -> apiClient.get(AUTH_ENDPOINTS.me)
//   - logoutUser     -> apiClient.post(AUTH_ENDPOINTS.logout)
//   - refreshSession -> apiClient.post(AUTH_ENDPOINTS.refresh)

import {
  mockGetCurrentUser,
  mockLoginUser,
  mockLogoutUser,
  mockRegisterUser
} from '../mock/authMock'

export const authService = {
  async registerUser(payload) {
    return mockRegisterUser(payload)
  },

  async loginUser(payload) {
    return mockLoginUser(payload)
  },

  async getCurrentUser() {
    return mockGetCurrentUser()
  },

  async logoutUser() {
    return mockLogoutUser()
  }
}
