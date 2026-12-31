import type { BarRow } from '../ui/kit'
import { localToday, type Snapshot, type SourceKey } from './sources'

export type MetricKey =
  | 'branches'
  | 'warehouses'
  | 'locations'
  | 'staffActive'
  | 'staffTotal'
  | 'products'
  | 'productsActive'
  | 'brands'
  | 'stockLines'
  | 'unitsOnHand'
  | 'transfersOpen'
  | 'transfersAttention'
  | 'transfersCompleted'
  | 'unread'
  | 'customers'
  | 'salesOrdersToday'
  | 'salesValueToday'
  | 'paymentsVerifiedToday'
  | 'purchaseOrders'
  | 'purchaseOrdersAwaitingApproval'
  | 'purchaseOrdersAwaitingReceipt'
  | 'approvedInvoiceValue'
  | 'unmatchedPayments'
  | 'salesOrdersAwaitingPayment'
  | 'salesOrdersAwaitingRelease'
  | 'purchaseOrdersOpen'
  | 'suppliers'
  | 'assignmentsAwaitingApproval'

export type BarMetric =
  | 'stockByLocation'
  | 'staffByDepartment'
  | 'productsByBrand'
  | 'transfersByStatus'
  | 'locationsByType'
  | 'salesByBranch'
  | 'salesByDay'
  | 'productsSold'
  | 'ordersByDay'
  | 'spendBySupplier'

export type RingMetric =
  | 'transferCompletion'
  | 'staffActive'
  | 'productsActive'
  | 'ordersReleased'

export const METRIC_SOURCE: Record<MetricKey, SourceKey> = {
  branches: 'locations',
  warehouses: 'locations',
  locations: 'locations',
  staffActive: 'staff',
  staffTotal: 'staff',
  products: 'products',
  productsActive: 'products',
  brands: 'brands',
  stockLines: 'balances',
  unitsOnHand: 'balances',
  transfersOpen: 'transfers',
  transfersAttention: 'transfers',
  transfersCompleted: 'transfers',
  unread: 'notifications',
  customers: 'customers',
  salesOrdersToday: 'salesOrders',
  salesValueToday: 'dailySales',
  paymentsVerifiedToday: 'dailySales',
  purchaseOrders: 'purchaseOrders',
  purchaseOrdersAwaitingApproval: 'purchaseOrders',
  purchaseOrdersAwaitingReceipt: 'purchaseOrders',
  approvedInvoiceValue: 'invoices',
  unmatchedPayments: 'unmatchedPayments',
  salesOrdersAwaitingPayment: 'salesOrders',
  salesOrdersAwaitingRelease: 'salesOrders',
  purchaseOrdersOpen: 'purchaseOrders',
  suppliers: 'suppliers',
  assignmentsAwaitingApproval: 'assignments',
}

export const BAR_SOURCE: Record<BarMetric, SourceKey> = {
  stockByLocation: 'balances',
  staffByDepartment: 'staff',
  productsByBrand: 'products',
  transfersByStatus: 'transfers',
  locationsByType: 'locations',
  salesByBranch: 'dailySales',
  salesByDay: 'salesOrders',
  productsSold: 'dailySales',
  ordersByDay: 'salesOrders',
  spendBySupplier: 'purchaseOrders',
}

export const RING_SOURCE: Record<RingMetric, SourceKey> = {
  transferCompletion: 'transfers',
  staffActive: 'staff',
  productsActive: 'products',
  ordersReleased: 'salesOrders',
}

const OPEN_TRANSFER = ['DRAFT', 'DISPATCHED', 'PARTIALLY_RECEIVED']
const OPEN_PURCHASE = ['AWAITING_APPROVAL', 'APPROVED', 'PARTLY_RECEIVED']

// The viewer's local calendar day (YYYY-MM-DD) of an ISO timestamp.
function localDay(iso: string | null): string | null {
  return iso ? new Date(iso).toLocaleDateString('en-CA') : null
}

// The last seven local days, oldest first, as YYYY-MM-DD.
function lastSevenDays(): string[] {
  const days: string[] = []

  for (let back = 6; back >= 0; back--) {
    const day = new Date()

    day.setDate(day.getDate() - back)
    days.push(day.toLocaleDateString('en-CA'))
  }

  return days
}

function weekdayLabel(day: string): string {
  return new Date(`${day}T12:00:00`).toLocaleDateString('en-NG', {
    weekday: 'short',
  })
}

export function isLoading(snapshot: Snapshot, key: SourceKey): boolean {
  const state = snapshot[key]

  return state === undefined || state.status === 'loading'
}

function num(value: string | number): number {
  const parsed = Number(value)

  return Number.isFinite(parsed) ? parsed : 0
}

// null means "not available to show" (role cannot see it, or failed).
export function metric(key: MetricKey, s: Snapshot): number | null {
  switch (key) {
    case 'branches':
      return s.locations?.status === 'ready'
        ? s.locations.data.filter(
            (l) => l.location_type === 'BRANCH' && l.status === 'ACTIVE',
          ).length
        : null
    case 'warehouses':
      return s.locations?.status === 'ready'
        ? s.locations.data.filter(
            (l) => l.location_type === 'WAREHOUSE' && l.status === 'ACTIVE',
          ).length
        : null
    case 'locations':
      return s.locations?.status === 'ready'
        ? s.locations.data.filter((l) => l.status === 'ACTIVE').length
        : null
    case 'staffActive':
      return s.staff?.status === 'ready'
        ? s.staff.data.filter((m) => m.status === 'ACTIVE').length
        : null
    case 'staffTotal':
      return s.staff?.status === 'ready' ? s.staff.data.length : null
    case 'products':
      return s.products?.status === 'ready' ? s.products.data.length : null
    case 'productsActive':
      return s.products?.status === 'ready'
        ? s.products.data.filter((p) => p.status === 'ACTIVE').length
        : null
    case 'brands':
      return s.brands?.status === 'ready' ? s.brands.data.length : null
    case 'stockLines':
      return s.balances?.status === 'ready'
        ? s.balances.data.filter((b) => num(b.quantity_on_hand) > 0).length
        : null
    case 'unitsOnHand':
      return s.balances?.status === 'ready'
        ? s.balances.data.reduce(
            (sum, b) => sum + num(b.quantity_on_hand),
            0,
          )
        : null
    case 'transfersOpen':
      return s.transfers?.status === 'ready'
        ? s.transfers.data.filter((t) => OPEN_TRANSFER.includes(t.status))
            .length
        : null
    case 'transfersAttention':
      return s.transfers?.status === 'ready'
        ? s.transfers.data.filter((t) => t.status === 'EXCEPTION').length
        : null
    case 'transfersCompleted':
      return s.transfers?.status === 'ready'
        ? s.transfers.data.filter((t) => t.status === 'RECEIVED').length
        : null
    case 'unread':
      return s.notifications?.status === 'ready'
        ? s.notifications.data.unread_count
        : null
    case 'customers':
      return s.customers?.status === 'ready' ? s.customers.data.length : null
    case 'salesOrdersToday':
      return s.salesOrders?.status === 'ready'
        ? s.salesOrders.data.filter(
            (o) =>
              o.status !== 'CANCELLED' &&
              localDay(o.created_at) === localToday(),
          ).length
        : null
    case 'salesValueToday':
      return s.dailySales?.status === 'ready'
        ? num(s.dailySales.data.totals.value)
        : null
    case 'paymentsVerifiedToday':
      return s.dailySales?.status === 'ready'
        ? new Set(s.dailySales.data.sales.map((sale) => sale.reference)).size
        : null
    case 'purchaseOrders':
      return s.purchaseOrders?.status === 'ready'
        ? s.purchaseOrders.data.filter((po) => po.status !== 'CANCELLED')
            .length
        : null
    case 'purchaseOrdersAwaitingApproval':
      return s.purchaseOrders?.status === 'ready'
        ? s.purchaseOrders.data.filter(
            (po) => po.status === 'AWAITING_APPROVAL',
          ).length
        : null
    case 'purchaseOrdersAwaitingReceipt':
      return s.purchaseOrders?.status === 'ready'
        ? s.purchaseOrders.data.filter(
            (po) =>
              po.status === 'APPROVED' || po.status === 'PARTLY_RECEIVED',
          ).length
        : null
    case 'approvedInvoiceValue':
      // The invoice list has no "paid" status, so this is the value of
      // approved invoices, not what is still owed.
      return s.invoices?.status === 'ready'
        ? s.invoices.data
            .filter((invoice) => invoice.status === 'APPROVED')
            .reduce((sum, invoice) => sum + num(invoice.total_amount), 0)
        : null
    case 'unmatchedPayments':
      return s.unmatchedPayments?.status === 'ready'
        ? s.unmatchedPayments.data.length
        : null
    case 'salesOrdersAwaitingPayment':
      return s.salesOrders?.status === 'ready'
        ? s.salesOrders.data.filter(
            (o) => o.status === 'PENDING' && o.payment_status !== 'PAID',
          ).length
        : null
    case 'salesOrdersAwaitingRelease':
      return s.salesOrders?.status === 'ready'
        ? s.salesOrders.data.filter(
            (o) => o.status === 'PENDING' && o.payment_status === 'PAID',
          ).length
        : null
    case 'purchaseOrdersOpen':
      return s.purchaseOrders?.status === 'ready'
        ? s.purchaseOrders.data.filter((po) =>
            OPEN_PURCHASE.includes(po.status),
          ).length
        : null
    case 'suppliers':
      return s.suppliers?.status === 'ready'
        ? s.suppliers.data.filter((supplier) => supplier.is_active).length
        : null
    case 'assignmentsAwaitingApproval':
      return s.assignments?.status === 'ready'
        ? s.assignments.data.filter((a) => a.status === 'PENDING').length
        : null
  }
}

function tally(values: string[], limit = 8): BarRow[] {
  const counts = new Map<string, number>()

  for (const value of values) {
    counts.set(value, (counts.get(value) ?? 0) + 1)
  }

  return [...counts.entries()]
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, limit)
}

const TYPE_LABEL: Record<string, string> = {
  HEAD_OFFICE: 'Head office',
  WAREHOUSE: 'Warehouses',
  BRANCH: 'Branches',
}

const STATUS_LABEL: Record<string, string> = {
  DRAFT: 'Draft',
  DISPATCHED: 'In transit',
  PARTIALLY_RECEIVED: 'Partly received',
  RECEIVED: 'Received',
  EXCEPTION: 'Needs review',
  CANCELLED: 'Cancelled',
}

export function bars(key: BarMetric, s: Snapshot): BarRow[] | null {
  switch (key) {
    case 'stockByLocation': {
      if (s.balances?.status !== 'ready') return null

      const totals = new Map<string, number>()

      for (const b of s.balances.data) {
        totals.set(
          b.location_name,
          (totals.get(b.location_name) ?? 0) + num(b.quantity_on_hand),
        )
      }

      return [...totals.entries()]
        .map(([label, value]) => ({ label, value }))
        .filter((row) => row.value > 0)
        .sort((a, b) => b.value - a.value)
        .slice(0, 8)
    }
    case 'staffByDepartment':
      return s.staff?.status === 'ready'
        ? tally(
            s.staff.data
              .filter((m) => m.status === 'ACTIVE')
              .map((m) => m.department || 'Unassigned'),
          )
        : null
    case 'productsByBrand':
      return s.products?.status === 'ready'
        ? tally(s.products.data.map((p) => p.brand_name || 'Unbranded'))
        : null
    case 'transfersByStatus':
      return s.transfers?.status === 'ready'
        ? tally(
            s.transfers.data.map((t) => STATUS_LABEL[t.status] ?? t.status),
          )
        : null
    case 'locationsByType':
      return s.locations?.status === 'ready'
        ? tally(
            s.locations.data
              .filter((l) => l.status === 'ACTIVE')
              .map((l) => TYPE_LABEL[l.location_type] ?? l.location_type),
          )
        : null
    case 'salesByBranch':
      return s.dailySales?.status === 'ready'
        ? s.dailySales.data.by_branch
            .filter((b) => num(b.value) > 0)
            .map((b) => ({ label: b.name, value: num(b.value) }))
            .sort((a, b) => b.value - a.value)
        : null
    case 'productsSold':
      return s.dailySales?.status === 'ready'
        ? s.dailySales.data.by_product
            .filter((p) => p.units > 0)
            .map((p) => ({ label: p.product, value: p.units }))
            .sort((a, b) => b.value - a.value)
            .slice(0, 8)
        : null
    case 'salesByDay': {
      if (s.salesOrders?.status !== 'ready') return null

      // Paid sales by the day they were paid.
      const days = lastSevenDays()
      const totals = new Map(days.map((day) => [day, 0]))

      for (const order of s.salesOrders.data) {
        if (order.payment_status !== 'PAID' || order.status === 'CANCELLED') {
          continue
        }

        const day = localDay(order.paid_at)

        if (day && totals.has(day)) {
          totals.set(day, (totals.get(day) ?? 0) + num(order.total_amount))
        }
      }

      return days.map((day) => ({
        label: weekdayLabel(day),
        value: totals.get(day) ?? 0,
      }))
    }
    case 'ordersByDay': {
      if (s.salesOrders?.status !== 'ready') return null

      // Orders recorded each day, cancelled ones left out.
      const days = lastSevenDays()
      const counts = new Map(days.map((day) => [day, 0]))

      for (const order of s.salesOrders.data) {
        if (order.status === 'CANCELLED') continue

        const day = localDay(order.created_at)

        if (day && counts.has(day)) {
          counts.set(day, (counts.get(day) ?? 0) + 1)
        }
      }

      return days.map((day) => ({
        label: weekdayLabel(day),
        value: counts.get(day) ?? 0,
      }))
    }
    case 'spendBySupplier': {
      if (s.purchaseOrders?.status !== 'ready') return null

      // Value of purchase orders raised, not what has been paid.
      const totals = new Map<string, number>()

      for (const po of s.purchaseOrders.data) {
        if (po.status === 'CANCELLED') continue

        totals.set(
          po.supplier.name,
          (totals.get(po.supplier.name) ?? 0) + num(po.total_amount),
        )
      }

      return [...totals.entries()]
        .map(([label, value]) => ({ label, value }))
        .filter((row) => row.value > 0)
        .sort((a, b) => b.value - a.value)
        .slice(0, 8)
    }
  }
}

export function ring(
  key: RingMetric,
  s: Snapshot,
): { percent: number; label: string; sublabel: string } | null {
  switch (key) {
    case 'transferCompletion': {
      if (s.transfers?.status !== 'ready') return null

      const live = s.transfers.data.filter((t) => t.status !== 'CANCELLED')
      const done = live.filter((t) => t.status === 'RECEIVED').length
      const percent = live.length ? (done / live.length) * 100 : 0

      return {
        percent,
        label: `${Math.round(percent)}%`,
        sublabel: `${done} of ${live.length}`,
      }
    }
    case 'staffActive': {
      if (s.staff?.status !== 'ready') return null

      const active = s.staff.data.filter((m) => m.status === 'ACTIVE').length
      const total = s.staff.data.length
      const percent = total ? (active / total) * 100 : 0

      return {
        percent,
        label: `${Math.round(percent)}%`,
        sublabel: `${active} of ${total}`,
      }
    }
    case 'productsActive': {
      if (s.products?.status !== 'ready') return null

      const active = s.products.data.filter(
        (p) => p.status === 'ACTIVE',
      ).length
      const total = s.products.data.length
      const percent = total ? (active / total) * 100 : 0

      return {
        percent,
        label: `${Math.round(percent)}%`,
        sublabel: `${active} of ${total}`,
      }
    }
    case 'ordersReleased': {
      if (s.salesOrders?.status !== 'ready') return null

      // Cancelled orders are left out of both counts.
      const live = s.salesOrders.data.filter((o) => o.status !== 'CANCELLED')
      const released = live.filter((o) => o.status === 'RELEASED').length
      const percent = live.length ? (released / live.length) * 100 : 0

      return {
        percent,
        label: `${Math.round(percent)}%`,
        sublabel: `${released} of ${live.length} released`,
      }
    }
  }
}

export { STATUS_LABEL, TYPE_LABEL }
