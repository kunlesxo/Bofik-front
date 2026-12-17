import type { InventoryBalance } from '../../api/inventory'
import type { OrganizationalLocation, LocationType } from '../../api/locations'
import type { Product, ProductUnitCode } from '../../api/products'
import type { StaffMember } from '../../api/staff'
import type { TransferStatus, TransferSummary } from '../../api/transfers'

export interface DepartmentData {
  balances: InventoryBalance[]
  transfers: TransferSummary[]
  products: Product[]
  locations: OrganizationalLocation[]
  staff: StaffMember[]
}

export type UnitTotals = Record<ProductUnitCode, number>

export const PENDING_TRANSFER_STATUSES: TransferStatus[] = [
  'DRAFT',
  'DISPATCHED',
  'PARTIALLY_RECEIVED',
]

export const IN_TRANSIT_STATUSES: TransferStatus[] = [
  'DISPATCHED',
  'PARTIALLY_RECEIVED',
]

export function toNumber(value: string | number | null | undefined): number {
  const parsed = typeof value === 'number' ? value : Number(value)

  return Number.isFinite(parsed) ? parsed : 0
}

export function formatQuantity(value: number): string {
  return new Intl.NumberFormat('en-NG', {
    maximumFractionDigits: 3,
  }).format(value)
}

export function unitMapFrom(
  products: Product[] | undefined,
): Map<string, ProductUnitCode> {
  const map = new Map<string, ProductUnitCode>()

  for (const product of products ?? []) {
    map.set(product.id, product.base_unit_code)
  }

  return map
}

type BalanceField =
  | 'quantity_on_hand'
  | 'reserved_quantity'
  | 'available_quantity'

export function sumByUnit(
  balances: InventoryBalance[] | undefined,
  units: Map<string, ProductUnitCode>,
  field: BalanceField,
): UnitTotals {
  const totals: UnitTotals = { CARTON: 0, BAG: 0 }

  for (const balance of balances ?? []) {
    const unit = units.get(balance.product)

    if (unit) {
      totals[unit] += toNumber(balance[field])
    }
  }

  return totals
}

export function countTransfers(
  transfers: TransferSummary[] | undefined,
  statuses: TransferStatus[],
): number {
  return (transfers ?? []).filter((transfer) =>
    statuses.includes(transfer.status),
  ).length
}

export function countActiveProducts(products: Product[] | undefined): number {
  return (products ?? []).filter((product) => product.status === 'ACTIVE')
    .length
}

export function countLocations(
  locations: OrganizationalLocation[] | undefined,
  type?: LocationType,
): number {
  return (locations ?? []).filter(
    (location) =>
      location.status === 'ACTIVE' &&
      (type === undefined || location.location_type === type),
  ).length
}

export function countActiveStaff(staff: StaffMember[] | undefined): number {
  return (staff ?? []).filter((member) => member.status === 'ACTIVE').length
}

export function formatUnits(totals: UnitTotals, unit: ProductUnitCode): string {
  return formatQuantity(totals[unit])
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return '—'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return '—'

  return date.toLocaleDateString('en-NG', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export function formatDateTime(value: string | null | undefined): string {
  if (!value) return '—'

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) return '—'

  return date.toLocaleString('en-NG', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}
