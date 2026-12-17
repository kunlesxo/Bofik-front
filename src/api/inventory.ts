import api from './client'

export type TransferStatus =
  | 'DRAFT'
  | 'DISPATCHED'
  | 'PARTIALLY_RECEIVED'
  | 'RECEIVED'
  | 'EXCEPTION'
  | 'CANCELLED'

export interface InventoryBalance {
  id: string
  product: string | number
  product_name: string
  product_sku: string
  location: string
  location_name: string
  location_code: string
  location_type: 'WAREHOUSE' | 'BRANCH' | 'HEAD_OFFICE'
  quantity_on_hand: string | number
  reserved_quantity: string | number
  available_quantity: string | number
}

export interface TransferSummary {
  id: string
  transaction_id: string
  route: 'WAREHOUSE_TO_BRANCH' | 'BRANCH_TO_BRANCH'
  status: TransferStatus
  source_location_id: string
  destination_location_id: string
  created_at: string
  updated_at: string
}

function results<T>(data: T[] | { results: T[] }): T[] {
  return Array.isArray(data) ? data : data.results ?? []
}

export async function getBalances(): Promise<InventoryBalance[]> {
  const response = await api.get<
    InventoryBalance[] | { results: InventoryBalance[] }
  >('inventory/balances/')

  return results(response.data)
}

export async function getTransfers(): Promise<TransferSummary[]> {
  const response = await api.get<
    TransferSummary[] | { results: TransferSummary[] }
  >('inventory/transfers/')

  return results(response.data)
}
