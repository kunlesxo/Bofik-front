import { isAxiosError } from 'axios'

import type { InvoiceRecord, PurchaseOrderRecord } from '../api/procurement'

export const RAISE_ROLES = ['Procurement Officer', 'Owner / Director']
export const APPROVE_ROLES = ['Finance Manager', 'General Manager', 'Owner / Director']
export const RECEIVE_ROLES = ['Stock Officer', 'Warehouse Manager', 'Owner / Director']
export const INVOICE_ROLES = ['Procurement Officer', 'Owner / Director']
export const INVOICE_APPROVE_ROLES = ['Finance Manager', 'Owner / Director']
export const PRICE_ROLES = ['Finance Manager', 'Owner / Director']

export const ORDER_STATUS: Record<PurchaseOrderRecord['status'], { label: string; dot: string; text: string }> = {
  AWAITING_APPROVAL: { label: 'Awaiting approval', dot: 'bg-amber-500', text: 'text-amber-800' },
  APPROVED: { label: 'Approved', dot: 'bg-sky-600', text: 'text-sky-800' },
  PARTLY_RECEIVED: { label: 'Part received', dot: 'bg-sky-600', text: 'text-sky-800' },
  RECEIVED: { label: 'Received', dot: 'bg-teal-600', text: 'text-teal-800' },
  CANCELLED: { label: 'Cancelled', dot: 'bg-slate-400', text: 'text-slate-600' },
}

export const INVOICE_STATUS: Record<InvoiceRecord['status'], { label: string; dot: string; text: string }> = {
  MATCHED: { label: 'Ready to approve', dot: 'bg-amber-500', text: 'text-amber-800' },
  DISPUTED: { label: 'Disputed', dot: 'bg-rose-600', text: 'text-rose-700' },
  APPROVED: { label: 'Approved', dot: 'bg-teal-600', text: 'text-teal-800' },
}

export function naira(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === '') return '—'
  return `₦${Number(value).toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

export function errorText(error: unknown): string {
  if (isAxiosError(error)) {
    const detail = error.response?.data?.detail
    if (typeof detail === 'string') return detail
    if (Array.isArray(detail)) return detail.map(String).join(' ')
    if (detail && typeof detail === 'object') {
      return Object.values(detail as Record<string, unknown>).flat().map(String).join(' ')
    }
  }
  return 'Something went wrong. Please try again.'
}

export function orderedUnits(order: PurchaseOrderRecord): number {
  return order.lines.reduce((sum, line) => sum + line.quantity_ordered, 0)
}

export function receivedUnits(order: PurchaseOrderRecord): number {
  return order.lines.reduce((sum, line) => sum + line.quantity_received, 0)
}

export function StatusPill({ dot, text, label }: { dot: string; text: string; label: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap text-xs font-medium ${text}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
      {label}
    </span>
  )
}

export function OrderStatusPill({ status }: { status: PurchaseOrderRecord['status'] }) {
  const style = ORDER_STATUS[status]
  return <StatusPill dot={style.dot} text={style.text} label={style.label} />
}

export function InvoiceStatusPill({ status }: { status: InvoiceRecord['status'] }) {
  const style = INVOICE_STATUS[status]
  return <StatusPill dot={style.dot} text={style.text} label={style.label} />
}

export const INPUT =
  'w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15 disabled:bg-slate-50 disabled:text-slate-400'

export const BUTTON_PRIMARY =
  'rounded-md bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-50'

export const BUTTON_SECONDARY =
  'rounded-md border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50'

export const CARD = 'rounded-lg border border-slate-200 bg-white'
