import api from './client'

export interface CustomerSummary {
  id: string
  first_name?: string
  last_name?: string
  email?: string
  phone_number?: string
  city?: string
  created_at?: string
  [key: string]: unknown
}

export async function getCustomers(): Promise<CustomerSummary[]> {
  const response = await api.get<
    CustomerSummary[] | { results: CustomerSummary[] }
  >('customers/')

  return Array.isArray(response.data)
    ? response.data
    : response.data.results ?? []
}
