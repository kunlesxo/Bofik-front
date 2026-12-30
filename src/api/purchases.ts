import api from './client'

export interface Supplier {
  id: string
  code: string
  name: string
  phone: string
  email: string
  is_active: boolean
  created_at: string
}

export interface Purchase {
  id: string
  reference: string
  supplier: { id: string; name: string }
  product: { id: string; name: string }
  unit_of_measure: { id: number; code: string }
  quantity: number
  quantity_allocated: number
  quantity_unallocated: number
  total_cost: string
  unit_cost: string
  purchase_date: string
  recorded_by: string
  active_price: { id: string; selling_price: string } | null
  pending_price: PendingPrice | null
  created_at: string
}

export interface PendingPrice {
  id: string
  selling_price: string
  retail_price: string | null
  wholesale_price: string | null
  submitted_by: string
  submitted_at: string
  note: string
}

export async function getSuppliers(): Promise<Supplier[]> {
  const res = await api.get<Supplier[]>('purchases/suppliers/')
  return res.data
}

export async function createSupplier(payload: {
  name: string
  code: string
  phone?: string
  email?: string
}): Promise<Supplier> {
  const res = await api.post<Supplier>('purchases/suppliers/', payload)
  return res.data
}

export async function getPurchases(): Promise<Purchase[]> {
  const res = await api.get<Purchase[]>('purchases/purchases/')
  return res.data
}

export async function recordPurchase(payload: {
  supplier_id: string
  product_id: string
  unit_of_measure_id: number
  quantity: number
  total_cost: string
  purchase_date?: string
}): Promise<Purchase> {
  const res = await api.post<Purchase>('purchases/purchases/', payload)
  return res.data
}

export async function submitPrice(purchaseId: string, selling_price: string, note: string = ''): Promise<any> {
  const res = await api.post(`purchases/purchases/${purchaseId}/prices/`, { selling_price, note })
  return res.data
}

export async function withdrawPrice(priceId: string, reason: string): Promise<any> {
  const res = await api.post(`purchases/prices/${priceId}/withdraw/`, { reason })
  return res.data
}

export async function approvePrice(priceId: string): Promise<unknown> {
  const res = await api.post(`purchases/prices/${priceId}/approve/`)
  return res.data
}

export async function rejectPrice(priceId: string, reason: string): Promise<unknown> {
  const res = await api.post(`purchases/prices/${priceId}/reject/`, { reason })
  return res.data
}