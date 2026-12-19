import axios from 'axios'

import api, { plainClient } from '../api/client'
import {
  clearTokens,
  getAccessToken,
  getRefreshToken,
  storeSession,
} from './tokens'

export interface LoginCredentials {
  email: string
  password: string
  portal: 'executive' | 'staff'
}

export interface AuthUser {
  email: string
  role: string
  portal: 'executive' | 'staff'
}

export interface AuthTokens {
  access: string
  refresh: string
  user: AuthUser
}

interface LoginErrorResponse {
  detail?: string
  non_field_errors?: string[]
  email?: string[]
  password?: string[]
  portal?: string[]
}

export async function login(
  credentials: LoginCredentials,
): Promise<AuthTokens> {
  try {
    const response = await api.post<AuthTokens>(
      'accounts/token/',
      credentials,
    )

    return response.data
  } catch (error) {
    if (axios.isAxiosError<LoginErrorResponse>(error)) {
      const data = error.response?.data

      throw new Error(
        data?.detail ||
        data?.non_field_errors?.[0] ||
        data?.email?.[0] ||
        data?.password?.[0] ||
        data?.portal?.[0] ||
        'Unable to sign in. Check your email and password.',
      )
    }

    throw new Error('An unexpected error occurred.')
  }
}

export function saveTokens(tokens: AuthTokens, rememberMe: boolean) {
  storeSession(
    tokens.access,
    tokens.refresh,
    tokens.user,
    rememberMe,
    tokens.user.portal,
  )
}

// Clears the session on this device immediately, then tells the
// server to revoke the refresh token (best effort: the user is
// already signed out locally even if this call fails).
export function logout() {
  const access = getAccessToken()
  const refresh = getRefreshToken()

  clearTokens()

  if (access && refresh) {
    void plainClient
      .post(
        'accounts/logout/',
        { refresh },
        { headers: { Authorization: `Bearer ${access}` } },
      )
      .catch(() => undefined)
  }
}
