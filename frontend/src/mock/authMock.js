const USERS_KEY = 'serveease_users'
const CURRENT_USER_KEY = 'serveease_current_user'

function readUsers() {
  try {
    const raw = localStorage.getItem(USERS_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function sanitizeUser(user) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone,
    accountType: user.accountType,
    createdAt: user.createdAt
  }
}

const PUBLIC_ACCOUNT_TYPES = new Set(['CUSTOMER', 'PROVIDER'])

export function mockRegisterUser({ name, email, phone, accountType, password }) {
  if (!PUBLIC_ACCOUNT_TYPES.has(accountType)) {
    return {
      ok: false,
      code: 'FORBIDDEN_ROLE',
      error: 'Selected account type is not available for public registration.'
    }
  }

  const users = readUsers()
  const normalizedEmail = email.trim().toLowerCase()

  const exists = users.some((user) => user.email === normalizedEmail)
  if (exists) {
    return {
      ok: false,
      error: 'An account with this email already exists.'
    }
  }

  const newUser = {
    id: `mock-${Date.now()}-${Math.floor(Math.random() * 900 + 100)}`,
    name: name.trim(),
    email: normalizedEmail,
    phone: phone.trim(),
    accountType,
    password,
    createdAt: new Date().toISOString()
  }

  localStorage.setItem(USERS_KEY, JSON.stringify([...users, newUser]))

  return {
    ok: true,
    user: sanitizeUser(newUser)
  }
}

export function mockLoginUser({ email, password, remember }) {
  const users = readUsers()
  const normalizedEmail = email.trim().toLowerCase()

  const matchedUser = users.find((user) => user.email === normalizedEmail)

  if (!matchedUser) {
    return {
      ok: false,
      error: 'No account found for this email. Please register first.'
    }
  }

  if (matchedUser.password !== password) {
    return {
      ok: false,
      error: 'Incorrect password. Please try again.'
    }
  }

  const sessionUser = {
    ...sanitizeUser(matchedUser),
    remember: Boolean(remember),
    loggedInAt: new Date().toISOString()
  }

  localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(sessionUser))

  return {
    ok: true,
    user: sessionUser
  }
}

export function mockGetCurrentUser() {
  try {
    const raw = localStorage.getItem(CURRENT_USER_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function mockLogoutUser() {
  localStorage.removeItem(CURRENT_USER_KEY)
}

export function mockGetUserById(userId) {
  if (!userId) {
    return null
  }
  const matched = readUsers().find((user) => user.id === userId)
  return matched ? sanitizeUser(matched) : null
}

export function mockGetAllUsers() {
  return readUsers().map(sanitizeUser)
}
