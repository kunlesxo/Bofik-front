
import api from './client'
import { requestConfig, toRequestBody } from './formData'

export type StaffStatus = 'ACTIVE' | 'SUSPENDED' | 'TERMINATED'

export interface StaffMember {
  id: string
  employee_number: string
  email: string
  first_name: string
  last_name: string
  phone_number: string | null
  department: string
  job_title: string
  status: StaffStatus
  date_joined: string
  primary_role: string | null
  roles: string[]
  photo?: string | null
  created_at: string
}

export interface StaffRole {
  id: number
  name: string
  department: string
  job_title: string
  display_order: number
}

export interface CreateStaffPayload {
  email: string
  password: string
  first_name: string
  last_name: string
  phone_number?: string
  employee_number: string
  role_id: number
  date_joined?: string
  /** Only set when a photo is chosen. */
  photo?: File
}

export interface StaffAuditEntry {
  id: string
  action: string
  details: Record<string, unknown>
  performed_by_email: string
  created_at: string
}

type Paginated<T> = {
  results: T[]
}

function unwrap<T>(data: T[] | Paginated<T>): T[] {
  return Array.isArray(data) ? data : data.results
}

export async function getStaff(): Promise<StaffMember[]> {
  const response = await api.get<StaffMember[] | Paginated<StaffMember>>(
    'accounts/staff/',
  )
  return unwrap(response.data)
}

export async function getStaffRoles(): Promise<StaffRole[]> {
  const response = await api.get<StaffRole[]>('accounts/staff/roles/')
  return response.data.sort((a, b) => a.display_order - b.display_order)
}

export async function createStaff(
  payload: CreateStaffPayload,
): Promise<StaffMember> {
  const body = toRequestBody(payload)
  const response = await api.post<StaffMember>(
    'accounts/staff/',
    body,
    requestConfig(body),
  )
  return response.data
}

export async function getStaffMember(id: string): Promise<StaffMember> {
  const response = await api.get<StaffMember>(
    `accounts/staff/${id}/`,
  )
  return response.data
}

export async function updateStaff(
  id: string,
  payload: Partial<Pick<StaffMember, 'department' | 'job_title' | 'date_joined'>>,
): Promise<StaffMember> {
  const response = await api.patch<StaffMember>(
    `accounts/staff/${id}/`,
    payload,
  )
  return response.data
}

export async function assignStaffRole(
  id: string,
  role_id: number,
): Promise<void> {
  await api.put(`accounts/staff/${id}/roles/`, { role_id })
}

export async function updateStaffStatus(
  id: string,
  action: 'SUSPEND' | 'REACTIVATE' | 'TERMINATE',
): Promise<StaffMember> {
  const response = await api.post<StaffMember>(
    `accounts/staff/${id}/status/`,
    { action },
  )
  return response.data
}

export async function getStaffAudit(
  id: string,
): Promise<StaffAuditEntry[]> {
  const response = await api.get<
    StaffAuditEntry[] | Paginated<StaffAuditEntry>
  >(`accounts/staff/${id}/audit/`)
  return unwrap(response.data)
}