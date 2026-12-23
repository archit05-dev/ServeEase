// Mock provider profile and schedule operations backed by `servicesMock.js`.
// Only `src/services/providerService.js` should import this file.

import {
  getMockProviderById,
  getOrCreateMockProviderForUser,
  saveMockProvider
} from './servicesMock.js'

function timeToMinutes(timeStr) {
  if (!/^\d{2}:\d{2}$/.test(timeStr || '')) {
    return null
  }
  const [hours, minutes] = timeStr.split(':').map(Number)
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
    return null
  }
  return hours * 60 + minutes
}

export function mockGetProviderProfileForUser(user) {
  if (!user || !user.id) {
    return { ok: false, code: 'UNAUTHENTICATED', error: 'Please log in first.' }
  }
  if (user.accountType !== 'PROVIDER') {
    return {
      ok: false,
      code: 'FORBIDDEN',
      error: 'Provider account required.'
    }
  }

  const provider = getOrCreateMockProviderForUser(user)
  return { ok: true, provider }
}

export function mockUpdateProviderProfile({
  providerId,
  name,
  bio,
  city,
  serviceAreas,
  experienceYears
}) {
  const existing = getMockProviderById(providerId)
  if (!existing) {
    return { ok: false, code: 'NOT_FOUND', error: 'Provider profile not found.' }
  }

  const trimmedName = typeof name === 'string' ? name.trim() : ''
  if (!trimmedName) {
    return { ok: false, error: 'Business name is required.' }
  }

  const trimmedCity = typeof city === 'string' ? city.trim() : ''
  if (!trimmedCity) {
    return { ok: false, error: 'City is required.' }
  }

  const expNum = Number(experienceYears)
  if (!Number.isInteger(expNum) || expNum < 0 || expNum > 80) {
    return {
      ok: false,
      error: 'Experience must be a whole number of years (0–80).'
    }
  }

  // Note: approvalStatus is intentionally NOT editable by providers.
  const updated = {
    ...existing,
    name: trimmedName,
    bio: typeof bio === 'string' ? bio.trim() : '',
    city: trimmedCity,
    serviceAreas: typeof serviceAreas === 'string' ? serviceAreas.trim() : '',
    experienceYears: expNum,
    experience: `${expNum} ${expNum === 1 ? 'year' : 'years'} experience`
  }

  saveMockProvider(updated)
  return { ok: true, provider: updated }
}

export function mockUpdateProviderSchedule({
  providerId,
  workingHours,
  daysOff
}) {
  const existing = getMockProviderById(providerId)
  if (!existing) {
    return { ok: false, code: 'NOT_FOUND', error: 'Provider profile not found.' }
  }

  const startMins = timeToMinutes(workingHours?.start)
  const endMins = timeToMinutes(workingHours?.end)

  if (startMins === null || endMins === null) {
    return { ok: false, error: 'Please enter valid start and end times.' }
  }

  if (endMins <= startMins) {
    return { ok: false, error: 'End time must be after start time.' }
  }

  const uniqueDaysOff = Array.isArray(daysOff)
    ? [...new Set(daysOff.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))].sort()
    : []

  if (uniqueDaysOff.length >= 7) {
    return {
      ok: false,
      error: 'Please keep at least one working day active.'
    }
  }

  const updated = {
    ...existing,
    workingHours: {
      start: workingHours.start,
      end: workingHours.end
    },
    daysOff: uniqueDaysOff
  }

  saveMockProvider(updated)
  return { ok: true, provider: updated }
}
