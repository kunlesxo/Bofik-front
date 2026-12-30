import api from './client'

export type UnitCodeStatus = 'OPEN' | 'STOPPED' | 'CLOSED'
export type SalesOrderStatus = 'PENDING' | 'RELEASED' | 'CANCELLED'
export type LossKind = 'SHORTAGE' | 'DAMAGE'

export interface UnitCodeRef {
  id: string
  name?: string
  code?: string
}

export interface UnitCode {
  id: string
  code: string
  product: { id: string; name: string; pack_size?: string; image_url?: string | null }
  location: { id: string; code: string; name: string }
  unit_of_measure: { id: number; code: string }
  origin: string
  source_code: string | null
  purchase?: { id: string; reference: string } | null
  quantity_received: number
  quantity_remaining: number
  quantity_reserved: number
  available_quantity: number
  price: string
  retail_price: string | null
  wholesale_price: string | null
  retail_min_quantity: number
  wholesale_min_quantity: number
  status: UnitCodeStatus
  received_on: string
  stop_reason: string
  stopped_at: string | null
  restart_requested_at: string | null
  restart_approved_at: string | null
  closed_at: string | null
  created_at: string
  receipt_confirmed_at: string | null // Added to fix TS error
  events?: UnitCodeEvent[]
}

export interface UnitCodeEvent {
  id: number
  event_type: string
  quantity_change: number
  remaining_after: number
  reserved_after: number
  old_value: string
  new_value: string
  reference: string
  reason: string
  actor: string
  created_at: string
}

export interface SalesOrderLine {
  unit_code: string
  quantity: number
  unit_price: string
  line_total: string
}

export interface SalesOrder {
  reference: string
  location: string
  customer_name: string
  status: SalesOrderStatus
  total_amount: string
  payment_status: 'UNPAID' | 'PARTIAL' | 'PAID'
  amount_paid: string
  paid_at: string | null
  overpaid: string
  virtual_account: { account_number: string; bank_name: string } | null
  lines: SalesOrderLine[]
  released_at: string | null
  cancelled_at: string | null
  cancel_reason: string
  created_at: string
}

export interface CreateUnitCodePayload {
  purchase_id: string
  price_submission_id: string
  location_id: string
  quantity: number
}

export type PricingTier = 'BASE' | 'RETAIL' | 'WHOLESALE'

// One product in the cart. It sells from the unit on sale for that product (unit_code),
// so unit_code, unit_price and line_total are null when nothing is on sale right now.
export interface CartLine {
  product_id: string
  product: string
  unit_code: string | null
  unit: string | null
  quantity: number
  available: number
  pricing_tier: PricingTier | null
  unit_price: string | null
  line_total: string | null
  problem: string | null
}

export interface Cart {
  id: string
  status: 'OPEN' | 'CHECKED_OUT' | 'ABANDONED'
  location: string
  customer_id: string | null
  customer_name: string
  lines: CartLine[]
  total_amount: string
}

export interface SalesOrderPayload {
  location_id: string
  customer_name: string
  lines: Array<{ unit_code_id: string; quantity: number }>
}

const BASE = 'unitcodes/'

export async function getUnitCodes(params?: { location?: string; status?: string; live?: '1' }): Promise<UnitCode[]> {
  const response = await api.get<UnitCode[]>(`${BASE}codes/`, { params })
  return response.data
}

export async function getUnitCode(id: string): Promise<UnitCode> {
  const response = await api.get<UnitCode>(`${BASE}codes/${id}/`)
  return response.data
}

export async function createUnitCode(payload: CreateUnitCodePayload): Promise<UnitCode> {
  const response = await api.post<UnitCode>(`${BASE}codes/`, payload)
  return response.data
}

export async function countInUnitCode(
  id: string,
  counted_quantity: number,
  driver_number: string,
  plate_number: string,
  notes: string = '',
): Promise<UnitCode> {
  const response = await api.post<UnitCode>(`${BASE}codes/${id}/count/`, {
    counted_quantity, driver_number, plate_number, notes,
  })
  return response.data
}

export async function setUnitPrice(id: string, price: string, reason: string): Promise<UnitCode> {
  const response = await api.post<UnitCode>(`${BASE}codes/${id}/price/`, { price, reason })
  return response.data
}

export async function stopUnitSales(id: string, reason: string): Promise<UnitCode> {
  const response = await api.post<UnitCode>(`${BASE}codes/${id}/stop/`, { reason })
  return response.data
}

export async function requestUnitRestart(id: string, reason: string): Promise<UnitCode> {
  const response = await api.post<UnitCode>(`${BASE}codes/${id}/request-restart/`, { reason })
  return response.data
}

export async function approveUnitRestart(id: string): Promise<UnitCode> {
  const response = await api.post<UnitCode>(`${BASE}codes/${id}/approve-restart/`)
  return response.data
}

export async function moveUnitStock(
  id: string,
  quantity: number,
  toLocationId: string,
  reason: string,
): Promise<UnitCode> {
  const response = await api.post<UnitCode>(`${BASE}codes/${id}/move/`, {
    quantity,
    to_location_id: toLocationId,
    reason,
  })
  return response.data
}

export async function reportUnitLoss(
  id: string,
  quantity: number,
  kind: LossKind,
  reason: string,
): Promise<UnitCode> {
  const response = await api.post<UnitCode>(`${BASE}codes/${id}/loss/`, { quantity, kind, reason })
  return response.data
}

export async function getSalesOrders(): Promise<SalesOrder[]> {
  const response = await api.get<SalesOrder[]>(`${BASE}sales-orders/`)
  return response.data
}

export async function createSalesOrder(payload: SalesOrderPayload): Promise<SalesOrder> {
  const response = await api.post<SalesOrder>(`${BASE}sales-orders/`, payload)
  return response.data
}

export async function releaseSalesOrder(reference: string): Promise<SalesOrder> {
  const response = await api.post<SalesOrder>(`${BASE}sales-orders/${reference}/release/`)
  return response.data
}

// Sales officer confirms a successful transaction with the confirmation code.
// Dev mode until the bank provider is live; the code is checked by the server only.
export async function confirmSalesPayment(reference: string, confirmationCode: string): Promise<SalesOrder> {
  const response = await api.post<SalesOrder>(`${BASE}sales-orders/${reference}/confirm-payment/`, {
    confirmation_code: confirmationCode,
  })
  return response.data
}

export async function cancelSalesOrder(reference: string, reason: string): Promise<SalesOrder> {
  const response = await api.post<SalesOrder>(`${BASE}sales-orders/${reference}/cancel/`, { reason })
  return response.data
}

// A registered customer passes customerId; a walk-in passes only the name.
export async function openCart(locationId: string, customerName: string, customerId?: string): Promise<Cart> {
  return (
    await api.post<Cart>(`${BASE}carts/`, {
      location_id: locationId,
      customer_name: customerName,
      customer_id: customerId ?? null,
    })
  ).data
}

export async function getCart(id: string): Promise<Cart> {
  return (await api.get<Cart>(`${BASE}carts/${id}/`)).data
}

// Sets the quantity of a product in the cart. Adding again replaces the quantity.
export async function addCartLine(id: string, productId: string, quantity: number): Promise<Cart> {
  return (await api.post<Cart>(`${BASE}carts/${id}/lines/`, { product_id: productId, quantity })).data
}

export async function removeCartLine(id: string, productId: string): Promise<Cart> {
  return (await api.post<Cart>(`${BASE}carts/${id}/remove/`, { product_id: productId })).data
}

// The printable receipt (PDF) for a sales order. Opened in a new tab by the caller.
export async function getSalesOrderReceipt(reference: string): Promise<Blob> {
  const response = await api.get<Blob>(`${BASE}sales-orders/${reference}/receipt/`, { responseType: 'blob' })
  return response.data
}

export async function checkoutCart(id: string): Promise<SalesOrder> {
  return (await api.post<SalesOrder>(`${BASE}carts/${id}/checkout/`)).data
}