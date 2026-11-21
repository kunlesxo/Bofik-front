
import api from './client'

export type LocationType = 'BRANCH' | 'WAREHOUSE' | 'HEAD_OFFICE'

export type LocationStatus = 'ACTIVE' | 'INACTIVE' | 'CLOSED'

export interface OrganizationalLocation {
  id: string
  code: string
  name: string
  location_type: LocationType
  parent: string | null
  parent_code: string | null
  parent_name: string | null
  manager: string | null
  manager_name: string | null
  address: string
  city: string
  state: string
  country: string
  status: LocationStatus
  created_by_email: string | null
  created_at: string
  updated_at: string
}

export interface CreateLocationPayload {
  code: string
  name: string
  location_type: LocationType
  address: string
  city: string
  state: string
  country: string
  parent_id?: string | null
  manager_id?: string | null
}

interface PaginatedResponse<T> {
  results: T[]
}

function extractLocations(
  data: OrganizationalLocation[] | PaginatedResponse<OrganizationalLocation>,
): OrganizationalLocation[] {
  return Array.isArray(data) ? data : data.results
}

export async function getLocations(
  type?: LocationType,
): Promise<OrganizationalLocation[]> {
  const response = await api.get<
    OrganizationalLocation[] | PaginatedResponse<OrganizationalLocation>
  >('locations/')

  const locations = extractLocations(response.data)

  return type
    ? locations.filter((location) => location.location_type === type)
    : locations
}

export async function createLocation(
  payload: CreateLocationPayload,
): Promise<OrganizationalLocation> {
  const response = await api.post<OrganizationalLocation>(
    'locations/',
    payload,
  )

  return response.data
}

export async function updateLocation(
  id: string,
  payload: Partial<CreateLocationPayload>,
): Promise<OrganizationalLocation> {
  const response = await api.patch<OrganizationalLocation>(
    `locations/${id}/`,
    payload,
  )

  return response.data
}

export async function deactivateLocation(id: string): Promise<void> {
  await api.post(`locations/${id}/deactivate/`)
}