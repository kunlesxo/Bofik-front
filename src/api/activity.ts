import api from './client'

export interface ActivityEvent {
  id: string
  created_at: string
  event_type: string
  event_label: string
  quantity_change: number
  remaining_after: number
  reference: string
  reason: string
  actor: string
  unit_code: { id: string; code: string; product: string }
  location: { id: string; code: string; name: string }
}

export interface DailySale {
  sold_at: string
  status: 'PENDING' | 'RELEASED'
  released_at: string | null
  reference: string
  customer: string
  location: { code: string; name: string }
  unit_code: string
  unit_code_id: string
  product: string
  quantity: number
  unit_price: string
  line_total: string
  released_by: string | null
}

export interface BranchTotal {
  code: string
  name: string
  units: number
  value: string
}

export interface ProductTotal {
  product: string
  units: number
  value: string
}

export interface DailySalesReport {
  date: string
  totals: { units: number; value: string }
  by_branch: BranchTotal[]
  by_channel?: { channel: string; units: number; value: string }[]
  by_product: ProductTotal[]
  sales: DailySale[]
}

export async function getActivityFeed(
  params: { location?: string; since?: string; limit?: number } = {},
): Promise<ActivityEvent[]> {
  const response = await api.get<ActivityEvent[]>('unitcodes/activity/', { params })
  return response.data
}

export async function getDailySalesReport(
  params: { date?: string; location?: string } = {},
): Promise<DailySalesReport> {
  const response = await api.get<DailySalesReport>('unitcodes/reports/daily-sales/', { params })
  return response.data
}
