import axios from 'axios'

import api from './client'

export type InvitationStatus =
  | 'PENDING'
  | 'ACCEPTED'
  | 'REVOKED'
  | 'EXPIRED'

export interface DirectorInvitation {
  id: string
  email: string
  status: InvitationStatus
  expires_at: string
  created_by_email: string
  accepted_at: string | null
  revoked_at: string | null
  created_at: string
}

export interface VerifiedInvitation {
  email: string
  expires_at: string
}

export interface AcceptInvitationPayload {
  token: string
  password: string
  first_name: string
  last_name: string
  phone_number?: string
}

export interface FormError {
  message: string
  fields: Record<string, string>
}

// Turns an API error into one message plus per-field messages.
export function toFormError(
  error: unknown,
  fallback: string,
): FormError {
  if (!axios.isAxiosError(error) || !error.response) {
    return { message: fallback, fields: {} }
  }

  const data = error.response.data as
    | Record<string, unknown>
    | undefined

  if (error.response.status === 429) {
    return {
      message: 'Too many attempts. Please wait a while and try again.',
      fields: {},
    }
  }

  if (!data || typeof data !== 'object') {
    return { message: fallback, fields: {} }
  }

  const fields: Record<string, string> = {}

  for (const [key, value] of Object.entries(data)) {
    if (key === 'detail') continue

    if (Array.isArray(value) && value.length > 0) {
      fields[key] = String(value[0])
    }
  }

  const detail =
    typeof data.detail === 'string' ? data.detail : undefined

  return { message: detail || fallback, fields }
}

export async function verifyInvitation(
  token: string,
): Promise<VerifiedInvitation> {
  const response = await api.post<VerifiedInvitation>(
    'accounts/director/invitations/verify/',
    { token },
  )

  return response.data
}

export async function acceptInvitation(
  payload: AcceptInvitationPayload,
): Promise<{ email: string; message: string }> {
  const response = await api.post<{ email: string; message: string }>(
    'accounts/director/invitations/accept/',
    payload,
  )

  return response.data
}

export async function listInvitations(): Promise<DirectorInvitation[]> {
  const response = await api.get<DirectorInvitation[]>(
    'accounts/director/invitations/',
  )

  return response.data
}

export async function createInvitation(
  email: string,
): Promise<DirectorInvitation> {
  const response = await api.post<DirectorInvitation>(
    'accounts/director/invitations/',
    { email },
  )

  return response.data
}

export async function revokeInvitation(
  id: string,
): Promise<DirectorInvitation> {
  const response = await api.post<DirectorInvitation>(
    `accounts/director/invitations/${id}/revoke/`,
  )

  return response.data
}
