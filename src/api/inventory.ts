import api from './client'

export type InventoryLocationType = 'HEAD_OFFICE' | 'WAREHOUSE' | 'BRANCH'

export interface InventoryBalance {
  id: string
  product: string
  product_name: string
  product_sku: string
  location: string
  location_name: string
  location_code: string
  location_type: InventoryLocationType
  quantity_on_hand: string
  reserved_quantity: string
  available_quantity: string
  average_unit_cost: string | null
}

export interface InventoryBalanceFilters {
  location?: string
  product?: string
  search?: string
}

export async function getInventoryBalances(
  filters: InventoryBalanceFilters = {},
): Promise<InventoryBalance[]> {
  const response = await api.get<InventoryBalance[]>('inventory/balances/', {
    params: filters,
  })

  return response.data
}
