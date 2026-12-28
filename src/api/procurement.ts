import api from './client'

export interface POLine {
  id: string
  product: string
  product_id: string
  unit: string
  quantity_ordered: number
  quantity_received: number
  unit_price: string
  line_total: string
}

export interface PurchaseOrderRecord {
  id: string
  reference: string
  status: 'AWAITING_APPROVAL' | 'APPROVED' | 'PARTLY_RECEIVED' | 'RECEIVED' | 'CANCELLED'
  supplier: { id: string; name: string }
  location: { id: string; code: string; name: string }
  total_amount: string
  created_by: string
  approved_by: string | null
  lines: POLine[]
  invoices: Array<{ id: string; invoice_number: string; status: string; total_amount: string; match_notes: string }>
}

export interface InvoiceRecord {
  id: string
  invoice_number: string
  supplier: string
  order: string
  status: 'MATCHED' | 'DISPUTED' | 'APPROVED'
  total_amount: string
  match_notes: string
  recorded_by: string
  approved_by: string | null
}

export async function getOrders(): Promise<PurchaseOrderRecord[]> {
  return (await api.get<PurchaseOrderRecord[]>('purchases/orders/')).data
}

export async function createOrder(payload: {
  supplier_id: string
  location_id: string
  lines: Array<{ product_id: string; unit_of_measure_id: number; quantity: number; unit_price: string }>
}): Promise<PurchaseOrderRecord> {
  return (await api.post<PurchaseOrderRecord>('purchases/orders/', payload)).data
}

export async function approveOrder(id: string): Promise<PurchaseOrderRecord> {
  return (await api.post<PurchaseOrderRecord>(`purchases/orders/${id}/approve/`)).data
}

export async function receiveGoods(
  id: string,
  lines: Array<{ order_line_id: string; quantity_received: number }>,
): Promise<PurchaseOrderRecord> {
  return (await api.post<PurchaseOrderRecord>(`purchases/orders/${id}/receive/`, { lines })).data
}

export async function recordInvoice(
  id: string,
  invoice_number: string,
  lines: Array<{ order_line_id: string; quantity_invoiced: number; unit_price: string }>,
): Promise<InvoiceRecord> {
  return (await api.post<InvoiceRecord>(`purchases/orders/${id}/invoices/`, { invoice_number, lines })).data
}

export async function getInvoices(): Promise<InvoiceRecord[]> {
  return (await api.get<InvoiceRecord[]>('purchases/invoices/')).data
}

// Finance accepts a disputed invoice with a stated reason. The invoice becomes matched and can then be approved.
export async function resolveInvoice(id: string, resolution_note: string): Promise<InvoiceRecord> {
  return (await api.post<InvoiceRecord>(`purchases/invoices/${id}/resolve/`, { resolution_note })).data
}

export async function approveInvoice(id: string): Promise<InvoiceRecord> {
  return (await api.post<InvoiceRecord>(`purchases/invoices/${id}/approve/`)).data
}
