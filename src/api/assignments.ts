import api from './client'

export type AssignmentType = 'PRIMARY' | 'ADDITIONAL' | 'TEMPORARY'

export type AssignmentStatus =
  | 'PENDING'
  | 'APPROVED'
  | 'ACTIVE'
  | 'REVOKED'
  | 'EXPIRED'
  | 'REJECTED'

export interface AssignmentStaff {
  id: string
  employee_number: string
  email: string
  department: string
  job_title: string
}

export interface AssignmentUser {
  id: string
  email: string
  employee_number: string | null
}

export interface AssignmentLocation {
  id: string
  code: string
  name: string
  location_type: string
}

export interface StaffAssignment {
  id: string
  staff: AssignmentStaff | null
  location: AssignmentLocation
  assignment_type: AssignmentType
  status: AssignmentStatus
  start_date: string
  end_date: string | null
  reason: string
  assigned_by: AssignmentUser | null
  approved_by: AssignmentUser | null
  approved_at: string | null
  rejected_by: AssignmentUser | null
  rejected_at: string | null
  revoked_by: AssignmentUser | null
  revoked_at: string | null
  decision_notes: string
  created_at: string
}

export interface AssignmentOptions {
  staff: Array<{
    id: string
    user_id: string
    employee_number: string
    name?: string
    email: string
    department: string
    job_title: string
  }>
  locations: AssignmentLocation[]
}

export interface AssignmentRequestPayload {
  staff_id: string
  location_id: string
  assignment_type: AssignmentType
  start_date: string
  end_date: string | null
  reason: string
}

const BASE = 'locations/assignments/'

export async function getAssignments(params?: { location?: string; status?: string }): Promise<StaffAssignment[]> {
  const response = await api.get<StaffAssignment[]>(BASE, { params })
  return response.data
}

export async function getAssignmentOptions(): Promise<AssignmentOptions> {
  const response = await api.get<AssignmentOptions>(`${BASE}options/`)
  return response.data
}

export async function requestAssignment(
  payload: AssignmentRequestPayload,
): Promise<StaffAssignment> {
  const response = await api.post<StaffAssignment>(BASE, payload)
  return response.data
}

export async function approveAssignment(id: string, notes = ''): Promise<StaffAssignment> {
  const response = await api.post<StaffAssignment>(`${BASE}${id}/approve/`, { notes })
  return response.data
}

export async function rejectAssignment(id: string, reason: string): Promise<StaffAssignment> {
  const response = await api.post<StaffAssignment>(`${BASE}${id}/reject/`, { reason })
  return response.data
}

export async function revokeAssignment(id: string, reason: string): Promise<StaffAssignment> {
  const response = await api.post<StaffAssignment>(`${BASE}${id}/revoke/`, { reason })
  return response.data
}
