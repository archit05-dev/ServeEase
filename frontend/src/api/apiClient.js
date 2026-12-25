// Centralized HTTP client for future Spring Boot backend integration.
// No backend requests are made while mock services are active.

const DEFAULT_BASE_ORIGIN = 'http://localhost:8080'

function normalizeBaseOrigin(rawUrl) {
  const trimmed = (rawUrl || DEFAULT_BASE_ORIGIN).trim().replace(/\/+$/, '')
  // Strip a trailing /api so callers using /api/... paths never duplicate the prefix.
  return trimmed.replace(/\/api$/i, '')
}

export const API_BASE_URL = normalizeBaseOrigin(
  import.meta.env.VITE_API_BASE_URL
)

export const AUTH_ENDPOINTS = {
  register: '/api/auth/register',
  login: '/api/auth/login',
  refresh: '/api/auth/refresh',
  logout: '/api/auth/logout',
  me: '/api/auth/me'
}

export const SERVICE_ENDPOINTS = {
  list: '/api/services',
  detail: (id) => `/api/services/${encodeURIComponent(id)}`,
  create: '/api/provider/services',
  update: (id) => `/api/provider/services/${encodeURIComponent(id)}`,
  status: (id) => `/api/provider/services/${encodeURIComponent(id)}/status`
}

export const PROVIDER_ENDPOINTS = {
  profile: '/api/provider/profile',
  schedule: '/api/provider/schedule',
  services: '/api/provider/services',
  bookings: '/api/provider/bookings',
  bookingStatus: (id) => `/api/provider/bookings/${encodeURIComponent(id)}/status`
}

export const BOOKING_ENDPOINTS = {
  availability: (serviceId) =>
    `/api/services/${encodeURIComponent(serviceId)}/availability`,
  create: '/api/bookings',
  detail: (id) => `/api/bookings/${encodeURIComponent(id)}`,
  myBookings: '/api/bookings/me',
  cancel: (id) => `/api/bookings/${encodeURIComponent(id)}/cancel`
}

export const ADMIN_ENDPOINTS = {
  overview: '/api/admin/overview',
  users: '/api/admin/users',
  providers: '/api/admin/providers',
  approveProvider: (id) =>
    `/api/admin/providers/${encodeURIComponent(id)}/approve`,
  rejectProvider: (id) =>
    `/api/admin/providers/${encodeURIComponent(id)}/reject`,
  services: '/api/admin/services',
  bookings: '/api/admin/bookings'
}

export const COMPLAINT_ENDPOINTS = {
  create: '/api/complaints',
  myComplaints: '/api/complaints/me',
  detail: (id) => `/api/complaints/${encodeURIComponent(id)}`,
  byBooking: (bookingId) =>
    `/api/bookings/${encodeURIComponent(bookingId)}/complaint`,
  adminList: '/api/admin/complaints',
  adminStatus: (id) =>
    `/api/admin/complaints/${encodeURIComponent(id)}/status`
}

export class ApiError extends Error {
  constructor(message, { status = 0, data = null } = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.data = data
  }
}

async function parseResponseBody(response) {
  if (response.status === 204) {
    return null
  }

  const contentType = response.headers.get('content-type') || ''
  if (contentType.includes('application/json')) {
    return response.json()
  }

  const text = await response.text()
  return text || null
}

/**
 * Sends a JSON HTTP request to the configured Spring Boot backend API.
 * Defaults to `credentials: 'include'` to support HttpOnly refresh-token cookies.
 *
 * @param {string} path - API path relative to API_BASE_URL (e.g. '/api/auth/login').
 * @param {object} [options] - Request options.
 * @param {string} [options.method='GET'] - HTTP method.
 * @param {object} [options.body] - JSON request payload.
 * @param {object} [options.headers] - Additional request headers.
 * @param {string} [options.token] - Optional Bearer access token.
 * @param {RequestCredentials} [options.credentials='include'] - Fetch credentials mode.
 */
export async function apiRequest(
  path,
  {
    method = 'GET',
    body,
    headers = {},
    token,
    credentials = 'include'
  } = {}
) {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  const url = `${API_BASE_URL}${normalizedPath}`

  const requestHeaders = {
    Accept: 'application/json',
    ...headers
  }

  if (body !== undefined) {
    requestHeaders['Content-Type'] = 'application/json'
  }

  if (token) {
    requestHeaders.Authorization = `Bearer ${token}`
  }

  let response
  try {
    response = await fetch(url, {
      method,
      headers: requestHeaders,
      credentials,
      body: body !== undefined ? JSON.stringify(body) : undefined
    })
  } catch {
    throw new ApiError('Unable to reach the server. Please try again later.')
  }

  const data = await parseResponseBody(response)

  if (!response.ok) {
    const message =
      (data && typeof data === 'object' && data.message) ||
      `Request failed with status ${response.status}`
    throw new ApiError(message, { status: response.status, data })
  }

  return data
}

export const apiClient = {
  get: (path, options) => apiRequest(path, { ...options, method: 'GET' }),
  post: (path, body, options) =>
    apiRequest(path, { ...options, method: 'POST', body }),
  put: (path, body, options) =>
    apiRequest(path, { ...options, method: 'PUT', body }),
  patch: (path, body, options) =>
    apiRequest(path, { ...options, method: 'PATCH', body }),
  delete: (path, options) => apiRequest(path, { ...options, method: 'DELETE' })
}
