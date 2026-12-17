import api from './client'

export type TransferStatus =
  | 'DRAFT'
  | 'DISPATCHED'
  | 'PARTIALLY_RECEIVED'
  | 'RECEIVED'
  | 'EXCEPTION'
  | 'CANCELLED'

export interface TransferSummary {
  id: string
  transaction_id: string
  route: string
  status: TransferStatus
  source_location_id: string
  destination_location_id: string
  created_at: string
  updated_at: string
}

export async function getTransfers(): Promise<TransferSummary[]> {
  const response = await api.get<TransferSummary[]>('inventory/transfers/')

  return response.data
}
