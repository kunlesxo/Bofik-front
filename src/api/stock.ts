import api from './client'
import type { UnitCode } from './unitcodes'

export interface SiteSummary {
  location: { id: string; code: string; name: string }
  units_on_hand: number
  units_reserved: number
  units_available: number
  codes_open: number
  codes_awaiting_count: number
  orders_awaiting_payment: number
  orders_ready_to_release: number
  adjustments_pending: number
  opening_stock_pending: number
}

export interface Adjustment {
  id: string
  unit_code: { id: string; code: string }
  quantity_change: number
  reason: string
  status: 'PENDING' | 'APPROVED' | 'REJECTED'
  requested_by: string
  decided_by: string | null
  decision_notes: string
  requested_at: string
  decided_at: string | null
}

export interface OpeningStock {
  id: string
  purchase: { id: string; reference: string }
  location: { id: string; code: string }
  quantity: number
  status: 'PENDING' | 'APPROVED' | 'REJECTED'
  reason: string
  requested_by: string
  decision_notes: string
  requested_at: string
  decided_at: string | null
}

export async function getSiteSummary(locationId: string): Promise<SiteSummary> {
  return (await api.get<SiteSummary>('unitcodes/stock/site-summary/', { params: { location: locationId } })).data
}

export async function getAwaitingCount(): Promise<UnitCode[]> {
  return (await api.get<UnitCode[]>('unitcodes/stock/awaiting-count/')).data
}

export async function countIn(
  codeId: string,
  counted: number,
  driverNumber: string,
  plateNumber: string,
  notes = '',
): Promise<UnitCode> {
  return (await api.post<UnitCode>(`unitcodes/codes/${codeId}/count/`, {
    counted_quantity: counted, driver_number: driverNumber, plate_number: plateNumber, notes,
  })).data
}

export async function getAdjustments(): Promise<Adjustment[]> {
  return (await api.get<Adjustment[]>('unitcodes/adjustments/')).data
}

export async function requestAdjustment(codeId: string, change: number, reason: string): Promise<Adjustment> {
  return (await api.post<Adjustment>(`unitcodes/codes/${codeId}/adjustments/`, { quantity_change: change, reason })).data
}

export async function decideAdjustment(id: string, approve: boolean, notes = ''): Promise<Adjustment> {
  return (await api.post<Adjustment>(`unitcodes/adjustments/${id}/decide/`, { approve, notes })).data
}

export async function getOpeningStock(): Promise<OpeningStock[]> {
  return (await api.get<OpeningStock[]>('unitcodes/opening-stock/')).data
}

export async function requestOpeningStock(payload: {
  purchase_id: string
  location_id: string
  quantity: number
  reason: string
}): Promise<OpeningStock> {
  return (await api.post<OpeningStock>('unitcodes/opening-stock/', payload)).data
}

export async function decideOpeningStock(id: string, approve: boolean, notes = ''): Promise<OpeningStock> {
  return (await api.post<OpeningStock>(`unitcodes/opening-stock/${id}/decide/`, { approve, notes })).data
}
