import api from './client'

export interface CustomerSummary {
  id: string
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
