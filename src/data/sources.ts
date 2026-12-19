import { getCustomers, type CustomerSummary } from '../api/customers'
import {
  getBalances,
  getTransfers,
  type InventoryBalance,
  type TransferSummary,
} from '../api/inventory'
import {
  getLocations,
  type OrganizationalLocation,
} from '../api/locations'
import {
  listNotifications,
  type NotificationList,
} from '../api/notifications'
import { getBrands, getProducts, type Brand, type Product } from '../api/products'
import { getStaff, type StaffMember } from '../api/staff'

export interface SourceData {
  staff: StaffMember[]
  locations: OrganizationalLocation[]
  products: Product[]
  brands: Brand[]
  balances: InventoryBalance[]
  transfers: TransferSummary[]
  customers: CustomerSummary[]
  notifications: NotificationList
}

export type SourceKey = keyof SourceData

// 'unavailable' covers both "your role cannot see this" (403) and a
// failed request; dashboards show an empty state either way.
export type SourceState<K extends SourceKey> =
  | { status: 'loading' }
  | { status: 'unavailable' }
  | { status: 'ready'; data: SourceData[K] }

export type Snapshot = { [K in SourceKey]?: SourceState<K> }

export const loaders: { [K in SourceKey]: () => Promise<SourceData[K]> } = {
  staff: () => getStaff(),
  locations: () => getLocations(),
  products: () => getProducts(),
  brands: () => getBrands(),
  balances: () => getBalances(),
  transfers: () => getTransfers(),
  customers: () => getCustomers(),
  notifications: () => listNotifications({ limit: 8 }),
}
