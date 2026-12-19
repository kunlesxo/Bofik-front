import type { BarRow } from '../ui/kit'
import type { Snapshot, SourceKey } from './sources'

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

export type BarMetric =
  | 'stockByLocation'
  | 'staffByDepartment'
  | 'productsByBrand'
  | 'transfersByStatus'
  | 'locationsByType'

export type RingMetric =
  | 'transferCompletion'
  | 'staffActive'
  | 'productsActive'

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
}

export const BAR_SOURCE: Record<BarMetric, SourceKey> = {
  stockByLocation: 'balances',
  staffByDepartment: 'staff',
  productsByBrand: 'products',
  transfersByStatus: 'transfers',
  locationsByType: 'locations',
}

export const RING_SOURCE: Record<RingMetric, SourceKey> = {
  transferCompletion: 'transfers',
  staffActive: 'staff',
  productsActive: 'products',
}

const OPEN_TRANSFER = ['DRAFT', 'DISPATCHED', 'PARTIALLY_RECEIVED']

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
  }
}

export { STATUS_LABEL, TYPE_LABEL }
