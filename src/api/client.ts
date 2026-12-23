import axios, {
  AxiosError,
  type InternalAxiosRequestConfig,
} from 'axios'

import {
  clearTokens,
  getAccessToken,
  getLoginPath,
  getRefreshToken,
  storeRefreshedTokens,
} from '../auth/tokens'

const LOCAL_API_URL = 'http://127.0.0.1:8000/api/v1/'

// Dev Tunnels: the frontend is served at <tunnel>-5173.<region>.devtunnels.ms
// and the backend at <tunnel>-8000.<region>.devtunnels.ms. Deriving the backend
// from the page's own host means a new tunnel needs no code change.
const FRONTEND_TUNNEL_HOST =
  /^([a-z0-9-]+)-5173\.([a-z0-9]+)\.devtunnels\.ms$/i

function resolveBaseURL(): string {
  const explicit = import.meta.env.VITE_API_BASE_URL

  if (explicit) {
    return explicit
  }

  const match = window.location.hostname.match(FRONTEND_TUNNEL_HOST)

  if (match) {
    const [, tunnelName, region] = match

    return `https://${tunnelName}-8000.${region}.devtunnels.ms/api/v1/`
  }

  return LOCAL_API_URL
}

const baseURL = resolveBaseURL()

const api = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
})

// A bare client with no interceptors, used only for the refresh
// and logout calls so they can never trigger a refresh loop.
export const plainClient = axios.create({
  baseURL,
  headers: {
    'Content-Type': 'application/json',
  },
})

const LOGIN_URL = 'accounts/token/'
const REFRESH_URL = 'accounts/token/refresh/'

function isAuthEndpoint(url?: string) {
  return Boolean(
    url &&
      (url.includes(LOGIN_URL) || url.includes(REFRESH_URL)),
  )
}

api.interceptors.request.use((config) => {
  // Never attach a (possibly stale) bearer token to login/refresh.
  if (isAuthEndpoint(config.url)) {
    return config
  }

  const accessToken = getAccessToken()

  if (accessToken) {
    config.headers.Authorization = `Bearer ${accessToken}`
  }

  return config
})

interface RefreshResponse {
  access: string
  refresh?: string
}

// One refresh at a time: if five requests fail together, they all
// wait for the same refresh instead of each burning the (rotating,
// single-use) refresh token.
let refreshInFlight: Promise<string> | null = null

function refreshAccessToken(): Promise<string> {
  if (!refreshInFlight) {
    const refresh = getRefreshToken()

    if (!refresh) {
      return Promise.reject(new Error('No refresh token.'))
    }

    refreshInFlight = plainClient
      .post<RefreshResponse>(REFRESH_URL, { refresh })
      .then((response) => {
        storeRefreshedTokens(
          response.data.access,
          response.data.refresh,
        )

        return response.data.access
      })
      .finally(() => {
        refreshInFlight = null
      })
  }

  return refreshInFlight
}

function endSession() {
  const loginPath = getLoginPath()

  clearTokens()

  if (window.location.pathname !== loginPath) {
    window.location.assign(loginPath)
  }
}

type RetriableConfig = InternalAxiosRequestConfig & {
  _retried?: boolean
}

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const original = error.config as RetriableConfig | undefined

    if (
      error.response?.status !== 401 ||
      !original ||
      original._retried ||
      isAuthEndpoint(original.url)
    ) {
      return Promise.reject(error)
    }

    original._retried = true

    try {
      const accessToken = await refreshAccessToken()

      original.headers.Authorization = `Bearer ${accessToken}`

      return api(original)
    } catch {
      endSession()

      return Promise.reject(error)
    }
  },
)

export default api
