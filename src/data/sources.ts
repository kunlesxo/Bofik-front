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
import { getAssignments, type StaffAssignment } from '../api/assignments'
import { getBrands, getProducts, type Brand, type Product } from '../api/products'
import { getStaff, type StaffMember } from '../api/staff'
import { getSuppliers, type Supplier } from '../api/purchases'
import { getDailySalesReport, type DailySalesReport } from '../api/activity'
import {
  getInvoices,
  getOrders,
  type InvoiceRecord,
  type PurchaseOrderRecord,
} from '../api/procurement'
import { getUnmatchedPayments, type BankPayment } from '../api/payments'
import { getSalesOrders, getUnitCodes, type SalesOrder, type UnitCode } from '../api/unitcodes'

// The viewer's local calendar day, as YYYY-MM-DD.
export function localToday(): string {
  return new Date().toLocaleDateString('en-CA')
}

export interface SourceData {
  staff: StaffMember[]
  locations: OrganizationalLocation[]
  products: Product[]
  brands: Brand[]
  balances: InventoryBalance[]
  transfers: TransferSummary[]
  customers: CustomerSummary[]
  notifications: NotificationList
  salesOrders: SalesOrder[]
  unitCodes: UnitCode[]
  dailySales: DailySalesReport
  purchaseOrders: PurchaseOrderRecord[]
  invoices: InvoiceRecord[]
  unmatchedPayments: BankPayment[]
  suppliers: Supplier[]
  assignments: StaffAssignment[]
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
  salesOrders: () => getSalesOrders(),
  unitCodes: () => getUnitCodes(),
  dailySales: () => getDailySalesReport({ date: localToday() }),
  purchaseOrders: () => getOrders(),
  invoices: () => getInvoices(),
  unmatchedPayments: () => getUnmatchedPayments(),
  suppliers: () => getSuppliers(),
  assignments: () => getAssignments(),
}
