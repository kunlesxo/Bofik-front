import api from './client'

export interface StaffProfile {
  id: string
  user_id: string
  email: string
  full_name: string
  first_name: string
  last_name: string
  phone_number: string | null
  employee_number: string
  department: string
  job_title: string
  workplace?: {
    id: string
    code: string
    name: string
    location_type: 'HEAD_OFFICE' | 'WAREHOUSE' | 'BRANCH'
  } | null
  status: 'ACTIVE' | 'SUSPENDED' | 'TERMINATED'
  date_joined: string
  primary_role: string
  roles: string[]
  portal: 'executive' | 'staff'
}

export async function getMyStaffProfile(): Promise<StaffProfile> {
  const response = await api.get<StaffProfile>('accounts/staff/me/')
  return response.data
}