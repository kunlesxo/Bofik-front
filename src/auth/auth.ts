
import axios from 'axios'

const api = axios.create({
  baseURL:
    import.meta.env.VITE_API_BASE_URL ||
    'http://127.0.0.1:8000/api/v1/',
  headers: {
    'Content-Type': 'application/json',
  },
})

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
  const storage = rememberMe ? localStorage : sessionStorage
  const otherStorage = rememberMe ? sessionStorage : localStorage

  otherStorage.removeItem('bofik_access')
  otherStorage.removeItem('bofik_refresh')
  otherStorage.removeItem('bofik_user')

  storage.setItem('bofik_access', tokens.access)
  storage.setItem('bofik_refresh', tokens.refresh)
  storage.setItem('bofik_user', JSON.stringify(tokens.user))
}

export function logout() {
  localStorage.removeItem('bofik_access')
  localStorage.removeItem('bofik_refresh')
  localStorage.removeItem('bofik_user')

  sessionStorage.removeItem('bofik_access')
  sessionStorage.removeItem('bofik_refresh')
  sessionStorage.removeItem('bofik_user')
}