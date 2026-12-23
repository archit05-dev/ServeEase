// Application-level service layer for customer service discovery.
// All methods are asynchronous so pages already use async/await.
//
// Currently backed by mock data in `src/mock/servicesMock.js`.
// When integrating the Spring Boot backend, replace these implementations with
// `apiClient` calls using `SERVICE_ENDPOINTS`:
//   - getAllServices  -> apiClient.get(SERVICE_ENDPOINTS.list)
//   - searchServices  -> apiClient.get(`${SERVICE_ENDPOINTS.list}?q=...&category=...`)
//   - getServiceById  -> apiClient.get(SERVICE_ENDPOINTS.detail(id))

import { MOCK_SERVICES, SERVICE_CATEGORIES } from '../mock/servicesMock'

export const serviceService = {
  async getCategories() {
    return [...SERVICE_CATEGORIES]
  },

  async getAllServices() {
    return [...MOCK_SERVICES]
  },

  async searchServices({ query = '', category = 'All' } = {}) {
    const normalizedQuery = query.trim().toLowerCase()
    const normalizedCategory =
      category && SERVICE_CATEGORIES.includes(category) ? category : 'All'

    return MOCK_SERVICES.filter((service) => {
      const matchesCategory =
        normalizedCategory === 'All' || service.category === normalizedCategory

      if (!matchesCategory) {
        return false
      }

      if (!normalizedQuery) {
        return true
      }

      return (
        service.name.toLowerCase().includes(normalizedQuery) ||
        service.providerName.toLowerCase().includes(normalizedQuery)
      )
    })
  },

  async getServiceById(id) {
    if (!id) {
      return null
    }
    return MOCK_SERVICES.find((service) => service.id === id) || null
  }
}
