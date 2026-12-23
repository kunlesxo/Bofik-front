import api from './client'
import { requestConfig } from './formData'

export interface VerifiedStaffInvitation {
  email: string
  role_name: string
  expires_at: string
}

export interface StaffInvitation {
  id: string
  email: string
  role_name: string
  status: 'PENDING' | 'ACCEPTED' | 'REVOKED' | 'EXPIRED'
  expires_at: string
  created_at: string
}

export interface CreatedStaffInvitation extends StaffInvitation {
  /** The one-time code. Returned only once, when the invitation is created. */
  token: string
}

export async function verifyStaffInvitation(
  token: string,
): Promise<VerifiedStaffInvitation> {
  const response = await api.post<VerifiedStaffInvitation>(
    'accounts/staff/invitations/verify/',
    { token },
  )

  return response.data
}

/** Sends multipart form data so an optional profile photo can go with it. */
export async function acceptStaffInvitation(
  form: FormData,
): Promise<{ email: string; message: string }> {
  const response = await api.post<{ email: string; message: string }>(
    'accounts/staff/invitations/accept/',
    form,
    requestConfig(form),
  )

  return response.data
}

export async function listStaffInvitations(): Promise<StaffInvitation[]> {
  const response = await api.get<StaffInvitation[]>(
    'accounts/staff/invitations/',
  )

  return response.data
}

export async function createStaffInvitation(payload: {
  email: string
  role_id: number
}): Promise<CreatedStaffInvitation> {
  const response = await api.post<CreatedStaffInvitation>(
    'accounts/staff/invitations/',
    payload,
  )

  return response.data
}

export async function revokeStaffInvitation(
  id: string,
): Promise<StaffInvitation> {
  const response = await api.post<StaffInvitation>(
    `accounts/staff/invitations/${id}/revoke/`,
  )

  return response.data
}
