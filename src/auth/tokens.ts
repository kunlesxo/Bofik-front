// Single place that knows where Bofik tokens live.
//
// "Remember me" stores tokens in localStorage; otherwise they live in
// sessionStorage. Everything else (API client, route guard, logout) goes
// through these helpers so the two storages never drift apart.

export type Portal = 'executive' | 'staff'

const ACCESS_KEY = 'bofik_access'
const REFRESH_KEY = 'bofik_refresh'
const USER_KEY = 'bofik_user'
const LAST_PORTAL_KEY = 'bofik_last_portal'

export function getAccessToken(): string | null {
  return (
    localStorage.getItem(ACCESS_KEY) ||
    sessionStorage.getItem(ACCESS_KEY)
  )
}

export function getRefreshToken(): string | null {
  return (
    localStorage.getItem(REFRESH_KEY) ||
    sessionStorage.getItem(REFRESH_KEY)
  )
}

// The storage that currently holds the session, so a refreshed token
// is written back to the same place the user chose at login.
function activeStorage(): Storage {
  return localStorage.getItem(REFRESH_KEY)
    ? localStorage
    : sessionStorage
}

export function storeSession(
  access: string,
  refresh: string,
  user: unknown,
  rememberMe: boolean,
  portal: Portal,
) {
  const storage = rememberMe ? localStorage : sessionStorage
  const other = rememberMe ? sessionStorage : localStorage

  other.removeItem(ACCESS_KEY)
  other.removeItem(REFRESH_KEY)
  other.removeItem(USER_KEY)

  storage.setItem(ACCESS_KEY, access)
  storage.setItem(REFRESH_KEY, refresh)
  storage.setItem(USER_KEY, JSON.stringify(user))

  localStorage.setItem(LAST_PORTAL_KEY, portal)
}

// Used after a silent refresh. The backend rotates refresh tokens,
// so the new refresh token must replace the old one.
export function storeRefreshedTokens(access: string, refresh?: string) {
  const storage = activeStorage()

  storage.setItem(ACCESS_KEY, access)

  if (refresh) {
    storage.setItem(REFRESH_KEY, refresh)
  }
}

export function clearTokens() {
  for (const storage of [localStorage, sessionStorage]) {
    storage.removeItem(ACCESS_KEY)
    storage.removeItem(REFRESH_KEY)
    storage.removeItem(USER_KEY)
  }
}

// Survives logout on purpose, so an expired session sends executives
// back to the executive portal instead of the staff one.
export function getLastPortal(): Portal {
  return localStorage.getItem(LAST_PORTAL_KEY) === 'executive'
    ? 'executive'
    : 'staff'
}

export function getLoginPath(): string {
  return getLastPortal() === 'executive'
    ? '/executive/login'
    : '/staff/login'
}