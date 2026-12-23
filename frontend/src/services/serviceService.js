// Application-level service layer for service discovery and provider service management.
// All methods are asynchronous so pages already use async/await.
//
// Currently backed by localStorage mock store in `src/mock/servicesMock.js`.
// When integrating the Spring Boot backend, replace these implementations with
// `apiClient` calls using `SERVICE_ENDPOINTS` / `PROVIDER_ENDPOINTS`.

import {
  getAllMockServices,
  getMockServiceById,
  getMockServicesByProvider,
  mockCreateService,
  mockSetServiceActiveStatus,
  mockUpdateService,
  SERVICE_CATEGORIES
} from '../mock/servicesMock'

export const serviceService = {
  async getCategories() {
    return [...SERVICE_CATEGORIES]
  },

  async getAllServices() {
    return getAllMockServices({ includeInactive: false })
  },

  async searchServices({ query = '', category = 'All' } = {}) {
    const normalizedQuery = query.trim().toLowerCase()
    const normalizedCategory =
      category && SERVICE_CATEGORIES.includes(category) ? category : 'All'

    return getAllMockServices({ includeInactive: false }).filter((service) => {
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
    return getMockServiceById(id)
  },

  async getServicesByProvider(providerId) {
    return getMockServicesByProvider(providerId)
  },

  async createService(payload) {
    return mockCreateService(payload)
  },

  async updateService(payload) {
    return mockUpdateService(payload)
  },

  async setServiceActiveStatus(payload) {
    return mockSetServiceActiveStatus(payload)
  }
}
