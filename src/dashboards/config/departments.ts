import type { LucideIcon } from 'lucide-react'
import {
  Activity,
  ArrowLeftRight,
  BarChart3,
  Bell,
  Boxes,
  Building2,
  Calculator,
  ClipboardCheck,
  ClipboardList,
  CreditCard,
  FileText,
  Headset,
  Layers,
  LayoutDashboard,
  Navigation,
  Package,
  PackageCheck,
  Receipt,
  Scale,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Store,
  Truck,
  Users,
  Wallet,
  Warehouse,
} from 'lucide-react'

import type { StaffProfile } from '../../api/profile'
import type { ProductUnitCode } from '../../api/products'
import {
  IN_TRANSIT_STATUSES,
  PENDING_TRANSFER_STATUSES,
  countActiveProducts,
  countActiveStaff,
  countLocations,
  countTransfers,
  formatQuantity,
  formatUnits,
  sumByUnit,
  unitMapFrom,
  type DepartmentData,
} from '../shared/metrics'

export type DataSource =
  | 'balances'
  | 'transfers'
  | 'products'
  | 'locations'
  | 'staff'

export type DepartmentKey =
  | 'general-management'
  | 'operations'
  | 'finance'
  | 'procurement'
  | 'inventory'
  | 'warehouse'
  | 'stock'
  | 'branch'
  | 'sales-management'
  | 'sales'
  | 'customer-service'
  | 'logistics'

export interface NavItem {
  label: string
  icon: LucideIcon
  path: string
}

export interface NavGroup {
  title: string
  items: NavItem[]
}

export type MetricValue = (data: Partial<DepartmentData>) => string

export interface MetricDefinition {
  label: string
  note: string
  needs?: DataSource[]
  dependsOn?: string
  value?: MetricValue
}

export interface DepartmentDefinition {
  key: DepartmentKey
  title: string
  summary: string
  metrics: MetricDefinition[]
  sources: DataSource[]
  nav: NavGroup[]
}

export interface ModuleDefinition {
  title: string
  description: string
  needs: string
  step: number | null
}

// ---------------------------------------------------------------- helpers

function uniqueSources(metrics: MetricDefinition[]): DataSource[] {
  const found: DataSource[] = []

  for (const metric of metrics) {
    for (const source of metric.needs ?? []) {
      if (!found.includes(source)) found.push(source)
    }
  }

  return found
}

function department(
  definition: Omit<DepartmentDefinition, 'sources'>,
): DepartmentDefinition {
  return { ...definition, sources: uniqueSources(definition.metrics) }
}

function unitsOnHand(unit: ProductUnitCode): MetricValue {
  return (data) =>
    formatUnits(
      sumByUnit(data.balances, unitMapFrom(data.products), 'quantity_on_hand'),
      unit,
    )
}

function unitsAvailable(unit: ProductUnitCode): MetricValue {
  return (data) =>
    formatUnits(
      sumByUnit(data.balances, unitMapFrom(data.products), 'available_quantity'),
      unit,
    )
}

function count(read: (data: Partial<DepartmentData>) => number): MetricValue {
  return (data) => formatQuantity(read(data))
}

const UNIT_NEEDS: DataSource[] = ['balances', 'products']

// ---------------------------------------------------------------- navigation

function page(label: string, icon: LucideIcon, path: string): NavItem {
  return { label, icon, path }
}

function moduleItem(key: string, label: string, icon: LucideIcon): NavItem {
  return { label, icon, path: `/dashboard/modules/${key}` }
}

const OVERVIEW = page('Overview', LayoutDashboard, '/dashboard')
const UNITS = page('Unit tracking', Layers, '/dashboard/units')
const PRODUCTS = page('Product catalogue', Package, '/dashboard/products')
const BRANCHES = page('Branches', Building2, '/dashboard/branches')
const STAFF = page('Staff & departments', ShieldCheck, '/dashboard/staff')
const SETTINGS = page('Settings', Settings, '/dashboard/settings')

const ACCOUNT_GROUP: NavGroup = { title: 'ACCOUNT', items: [SETTINGS] }

function workGroup(items: NavItem[]): NavGroup {
  return { title: 'WORK', items }
}

// ---------------------------------------------------------------- departments

const GENERAL_MANAGEMENT = department({
  key: 'general-management',
  title: 'Management',
  summary:
    'Company-wide stock, branches, people and approvals in one place.',
  metrics: [
    {
      label: 'Cartons on hand',
      note: 'Across every location you can see',
      needs: UNIT_NEEDS,
      value: unitsOnHand('CARTON'),
    },
    {
      label: 'Bags on hand',
      note: 'Across every location you can see',
      needs: UNIT_NEEDS,
      value: unitsOnHand('BAG'),
    },
    {
      label: 'Active branches',
      note: 'Branches currently trading',
      needs: ['locations'],
      value: count((data) => countLocations(data.locations, 'BRANCH')),
    },
    {
      label: 'Active staff',
      note: 'Staff with an active account',
      needs: ['staff'],
      value: count((data) => countActiveStaff(data.staff)),
    },
    {
      label: 'Transfers in progress',
      note: 'Dispatched or partly received',
      needs: ['transfers'],
      value: count((data) =>
        countTransfers(data.transfers, IN_TRANSIT_STATUSES),
      ),
    },
    {
      label: 'Transfer exceptions',
      note: 'Receipts with rejected or damaged goods',
      needs: ['transfers'],
      value: count((data) => countTransfers(data.transfers, ['EXCEPTION'])),
    },
    {
      label: 'Sales today',
      note: 'Not connected yet',
      dependsOn: 'Sales & orders',
    },
    {
      label: 'Outstanding payments',
      note: 'Not connected yet',
      dependsOn: 'Payments',
    },
  ],
  nav: [
    workGroup([
      OVERVIEW,
      UNITS,
      PRODUCTS,
      BRANCHES,
      STAFF,
      moduleItem('approvals', 'Approvals', ClipboardCheck),
      moduleItem('reports', 'Reports', BarChart3),
    ]),
    ACCOUNT_GROUP,
  ],
})

const OPERATIONS = department({
  key: 'operations',
  title: 'Operations',
  summary: 'Stock movement, branch and warehouse operations across locations.',
  metrics: [
    {
      label: 'Cartons on hand',
      note: 'Across the locations you can see',
      needs: UNIT_NEEDS,
      value: unitsOnHand('CARTON'),
    },
    {
      label: 'Bags on hand',
      note: 'Across the locations you can see',
      needs: UNIT_NEEDS,
      value: unitsOnHand('BAG'),
    },
    {
      label: 'Pending transfers',
      note: 'Draft, dispatched or partly received',
      needs: ['transfers'],
      value: count((data) =>
        countTransfers(data.transfers, PENDING_TRANSFER_STATUSES),
      ),
    },
    {
      label: 'Transfer exceptions',
      note: 'Open receipts with rejected or damaged goods',
      needs: ['transfers'],
      value: count((data) => countTransfers(data.transfers, ['EXCEPTION'])),
    },
    {
      label: 'Active branches',
      note: 'Branches currently trading',
      needs: ['locations'],
      value: count((data) => countLocations(data.locations, 'BRANCH')),
    },
    {
      label: 'Active warehouses',
      note: 'Warehouses currently operating',
      needs: ['locations'],
      value: count((data) => countLocations(data.locations, 'WAREHOUSE')),
    },
  ],
  nav: [
    workGroup([
      OVERVIEW,
      UNITS,
      moduleItem('stock-transfers', 'Stock transfers', ArrowLeftRight),
      BRANCHES,
      moduleItem('warehouses', 'Warehouses', Warehouse),
      PRODUCTS,
      moduleItem('reports', 'Reports', BarChart3),
    ]),
    ACCOUNT_GROUP,
  ],
})

const FINANCE = department({
  key: 'finance',
  title: 'Finance',
  summary:
    'Verified payments, receivables, payables and reconciliation. Shows real figures once the payment and accounting modules are connected.',
  metrics: [
    {
      label: 'Verified payments',
      note: 'Not connected yet',
      dependsOn: 'Payments',
    },
    {
      label: 'Pending payments',
      note: 'Not connected yet',
      dependsOn: 'Payments',
    },
    {
      label: 'Accounts receivable',
      note: 'Not connected yet',
      dependsOn: 'Accounting',
    },
    {
      label: 'Accounts payable',
      note: 'Not connected yet',
      dependsOn: 'Accounting',
    },
    {
      label: 'Outstanding invoices',
      note: 'Not connected yet',
      dependsOn: 'Invoices',
    },
    {
      label: 'Refunds',
      note: 'Not connected yet',
      dependsOn: 'Payments',
    },
  ],
  nav: [
    workGroup([
      OVERVIEW,
      moduleItem('payments', 'Payments', CreditCard),
      moduleItem('invoices', 'Invoices', FileText),
      moduleItem('receipts', 'Receipts', Receipt),
      moduleItem('accounting', 'Accounting', Wallet),
      moduleItem('reconciliation', 'Reconciliation', Scale),
      moduleItem('financial-reports', 'Financial reports', BarChart3),
    ]),
    ACCOUNT_GROUP,
  ],
})

const PROCUREMENT = department({
  key: 'procurement',
  title: 'Procurement',
  summary: 'Suppliers, requisitions, purchase orders and supplier invoices.',
  metrics: [
    {
      label: 'Active products',
      note: 'In the central catalogue',
      needs: ['products'],
      value: count((data) => countActiveProducts(data.products)),
    },
    {
      label: 'Pending requisitions',
      note: 'Not connected yet',
      dependsOn: 'Procurement',
    },
    {
      label: 'Approved purchase orders',
      note: 'Not connected yet',
      dependsOn: 'Procurement',
    },
    {
      label: 'Goods awaiting delivery',
      note: 'Not connected yet',
      dependsOn: 'Procurement',
    },
    {
      label: 'Invoices awaiting matching',
      note: 'Not connected yet',
      dependsOn: 'Procurement',
    },
  ],
  nav: [
    workGroup([
      OVERVIEW,
      moduleItem('suppliers', 'Suppliers', Truck),
      moduleItem('requisitions', 'Purchase requisitions', ClipboardList),
      moduleItem('purchase-orders', 'Purchase orders', FileText),
      moduleItem('supplier-invoices', 'Supplier invoices', Receipt),
      PRODUCTS,
      UNITS,
    ]),
    ACCOUNT_GROUP,
  ],
})

const INVENTORY = department({
  key: 'inventory',
  title: 'Inventory',
  summary:
    'Catalogue, stock balances, transfers, receiving and adjustments for Bofik stock.',
  metrics: [
    {
      label: 'Active products',
      note: 'In the central catalogue',
      needs: ['products'],
      value: count((data) => countActiveProducts(data.products)),
    },
    {
      label: 'Cartons on hand',
      note: 'All locations',
      needs: UNIT_NEEDS,
      value: unitsOnHand('CARTON'),
    },
    {
      label: 'Bags on hand',
      note: 'All locations',
      needs: UNIT_NEEDS,
      value: unitsOnHand('BAG'),
    },
    {
      label: 'Pending transfers',
      note: 'Draft, dispatched or partly received',
      needs: ['transfers'],
      value: count((data) =>
        countTransfers(data.transfers, PENDING_TRANSFER_STATUSES),
      ),
    },
    {
      label: 'Goods awaiting receipt',
      note: 'Dispatched but not yet fully received',
      needs: ['transfers'],
      value: count((data) =>
        countTransfers(data.transfers, IN_TRANSIT_STATUSES),
      ),
    },
    {
      label: 'Transfer exceptions',
      note: 'Open receipts with rejected or damaged goods',
      needs: ['transfers'],
      value: count((data) => countTransfers(data.transfers, ['EXCEPTION'])),
    },
    {
      label: 'Low-stock products',
      note: 'Not connected yet',
      dependsOn: 'Reorder levels',
    },
  ],
  nav: [
    workGroup([
      OVERVIEW,
      PRODUCTS,
      UNITS,
      page('Inventory', Boxes, '/dashboard/inventory'),
      moduleItem('stock-transfers', 'Stock transfers', ArrowLeftRight),
      moduleItem('goods-receiving', 'Goods receiving', PackageCheck),
      moduleItem('adjustments', 'Stock adjustments', Calculator),
      moduleItem('stocktaking', 'Stocktaking', ClipboardCheck),
      moduleItem('ledger', 'Inventory ledger', FileText),
    ]),
    ACCOUNT_GROUP,
  ],
})

const WAREHOUSE = department({
  key: 'warehouse',
  title: 'Warehouse',
  summary: 'Goods in, goods out and transfers for your warehouse.',
  metrics: [
    {
      label: 'Cartons on hand',
      note: 'Locations you can see',
      needs: UNIT_NEEDS,
      value: unitsOnHand('CARTON'),
    },
    {
      label: 'Bags on hand',
      note: 'Locations you can see',
      needs: UNIT_NEEDS,
      value: unitsOnHand('BAG'),
    },
    {
      label: 'Goods awaiting receipt',
      note: 'Dispatched but not yet fully received',
      needs: ['transfers'],
      value: count((data) =>
        countTransfers(data.transfers, IN_TRANSIT_STATUSES),
      ),
    },
    {
      label: 'Pending transfers',
      note: 'Draft, dispatched or partly received',
      needs: ['transfers'],
      value: count((data) =>
        countTransfers(data.transfers, PENDING_TRANSFER_STATUSES),
      ),
    },
    {
      label: 'Transfer exceptions',
      note: 'Open receipts with rejected or damaged goods',
      needs: ['transfers'],
      value: count((data) => countTransfers(data.transfers, ['EXCEPTION'])),
    },
    {
      label: 'Stock issued today',
      note: 'Not connected yet',
      dependsOn: 'Stock issuance',
    },
  ],
  nav: [
    workGroup([
      OVERVIEW,
      UNITS,
      moduleItem('goods-receiving', 'Goods receiving', PackageCheck),
      moduleItem('stock-transfers', 'Stock transfers', ArrowLeftRight),
      moduleItem('stock-issuance', 'Stock issuance', Truck),
      moduleItem('handovers', 'Handovers', Activity),
      moduleItem('reports', 'Reports', BarChart3),
    ]),
    ACCOUNT_GROUP,
  ],
})

const STOCK = department({
  key: 'stock',
  title: 'Stock',
  summary: 'Available stock at your location, incoming goods and transfers.',
  metrics: [
    {
      label: 'Cartons available',
      note: 'Available to issue at your locations',
      needs: UNIT_NEEDS,
      value: unitsAvailable('CARTON'),
    },
    {
      label: 'Bags available',
      note: 'Available to issue at your locations',
      needs: UNIT_NEEDS,
      value: unitsAvailable('BAG'),
    },
    {
      label: 'Goods awaiting receipt',
      note: 'Dispatched but not yet fully received',
      needs: ['transfers'],
      value: count((data) =>
        countTransfers(data.transfers, IN_TRANSIT_STATUSES),
      ),
    },
    {
      label: 'Pending transfers',
      note: 'Draft, dispatched or partly received',
      needs: ['transfers'],
      value: count((data) =>
        countTransfers(data.transfers, PENDING_TRANSFER_STATUSES),
      ),
    },
    {
      label: 'Transfer exceptions',
      note: 'Open receipts with rejected or damaged goods',
      needs: ['transfers'],
      value: count((data) => countTransfers(data.transfers, ['EXCEPTION'])),
    },
    {
      label: 'Stock issued',
      note: 'Not connected yet',
      dependsOn: 'Stock issuance',
    },
    {
      label: 'Outstanding handovers',
      note: 'Not connected yet',
      dependsOn: 'Handovers',
    },
  ],
  nav: [
    workGroup([
      OVERVIEW,
      UNITS,
      PRODUCTS,
      moduleItem('goods-receiving', 'Goods receiving', PackageCheck),
      moduleItem('stock-transfers', 'Stock transfers', ArrowLeftRight),
      moduleItem('stock-issuance', 'Stock issuance', Truck),
      moduleItem('stocktaking', 'Stocktaking', ClipboardCheck),
      moduleItem('handovers', 'Handovers', Activity),
    ]),
    ACCOUNT_GROUP,
  ],
})

const BRANCH = department({
  key: 'branch',
  title: 'Branch',
  summary: 'Stock, orders, payments and reconciliation for your branch.',
  metrics: [
    {
      label: 'Cartons on hand',
      note: 'At your branch',
      needs: UNIT_NEEDS,
      value: unitsOnHand('CARTON'),
    },
    {
      label: 'Bags on hand',
      note: 'At your branch',
      needs: UNIT_NEEDS,
      value: unitsOnHand('BAG'),
    },
    {
      label: 'Pending transfers',
      note: 'Draft, dispatched or partly received',
      needs: ['transfers'],
      value: count((data) =>
        countTransfers(data.transfers, PENDING_TRANSFER_STATUSES),
      ),
    },
    {
      label: 'Transfer exceptions',
      note: 'Open receipts with rejected or damaged goods',
      needs: ['transfers'],
      value: count((data) => countTransfers(data.transfers, ['EXCEPTION'])),
    },
    {
      label: 'Orders received',
      note: 'Not connected yet',
      dependsOn: 'Sales & orders',
    },
    {
      label: 'Payment status',
      note: 'Not connected yet',
      dependsOn: 'Payments',
    },
    {
      label: 'Daily reconciliation',
      note: 'Not connected yet',
      dependsOn: 'Reconciliation',
    },
  ],
  nav: [
    workGroup([
      OVERVIEW,
      UNITS,
      moduleItem('stock-transfers', 'Stock transfers', ArrowLeftRight),
      moduleItem('customers', 'Customers', Users),
      moduleItem('sales-orders', 'Customer orders', ShoppingCart),
      moduleItem('payments', 'Payments', CreditCard),
      moduleItem('reconciliation', 'Daily reconciliation', Scale),
      moduleItem('reports', 'Branch reports', BarChart3),
    ]),
    ACCOUNT_GROUP,
  ],
})

const SALES_MANAGEMENT = department({
  key: 'sales-management',
  title: 'Sales management',
  summary: 'Product availability for sales, and the team’s sales and orders.',
  metrics: [
    {
      label: 'Active products',
      note: 'Available to sell',
      needs: ['products'],
      value: count((data) => countActiveProducts(data.products)),
    },
    {
      label: 'Cartons available',
      note: 'Available to sell',
      needs: UNIT_NEEDS,
      value: unitsAvailable('CARTON'),
    },
    {
      label: 'Bags available',
      note: 'Available to sell',
      needs: UNIT_NEEDS,
      value: unitsAvailable('BAG'),
    },
    {
      label: 'Sales today',
      note: 'Not connected yet',
      dependsOn: 'Sales & orders',
    },
    {
      label: 'Customer orders',
      note: 'Not connected yet',
      dependsOn: 'Sales & orders',
    },
    {
      label: 'Pending payments',
      note: 'Not connected yet',
      dependsOn: 'Payments',
    },
  ],
  nav: [
    workGroup([
      OVERVIEW,
      page('Product availability', Layers, '/dashboard/units'),
      PRODUCTS,
      moduleItem('sales-transactions', 'Sales transactions', Receipt),
      moduleItem('sales-orders', 'Customer orders', ShoppingCart),
      moduleItem('reports', 'Sales reports', BarChart3),
    ]),
    ACCOUNT_GROUP,
  ],
})

const SALES = department({
  key: 'sales',
  title: 'Sales',
  summary: 'Your customers, orders and sales.',
  metrics: [
    {
      label: 'Active products',
      note: 'Available to sell',
      needs: ['products'],
      value: count((data) => countActiveProducts(data.products)),
    },
    {
      label: 'Personal sales',
      note: 'Not connected yet',
      dependsOn: 'Sales & orders',
    },
    {
      label: 'Customer orders',
      note: 'Not connected yet',
      dependsOn: 'Sales & orders',
    },
    {
      label: 'Pending customer payments',
      note: 'Not connected yet',
      dependsOn: 'Payments',
    },
    {
      label: 'Completed sales',
      note: 'Not connected yet',
      dependsOn: 'Sales & orders',
    },
  ],
  nav: [
    workGroup([
      OVERVIEW,
      PRODUCTS,
      moduleItem('customers', 'Customers', Users),
      moduleItem('create-order', 'Create order', ShoppingCart),
      moduleItem('sales-transactions', 'Sales transactions', Receipt),
      moduleItem('invoices', 'Invoices', FileText),
      moduleItem('receipts', 'Receipts', Receipt),
    ]),
    ACCOUNT_GROUP,
  ],
})

const CUSTOMER_SERVICE = department({
  key: 'customer-service',
  title: 'Customer service',
  summary: 'Customer records, complaints and account restrictions.',
  metrics: [
    {
      label: 'Customer records',
      note: 'Not connected yet',
      dependsOn: 'Customer management screens',
    },
    {
      label: 'Open complaints',
      note: 'Not connected yet',
      dependsOn: 'Complaints',
    },
    {
      label: 'Restricted accounts',
      note: 'Not connected yet',
      dependsOn: 'Customer management screens',
    },
  ],
  nav: [
    workGroup([
      OVERVIEW,
      moduleItem('customers', 'Customers', Headset),
      moduleItem('complaints', 'Complaints', Activity),
    ]),
    ACCOUNT_GROUP,
  ],
})

const LOGISTICS = department({
  key: 'logistics',
  title: 'Dispatch and delivery',
  summary: 'Your assigned deliveries, tracking and proof of delivery.',
  metrics: [
    {
      label: 'Assigned deliveries',
      note: 'Not connected yet',
      dependsOn: 'Dispatch and delivery',
    },
    {
      label: 'In transit',
      note: 'Not connected yet',
      dependsOn: 'Dispatch and delivery',
    },
    {
      label: 'Completed today',
      note: 'Not connected yet',
      dependsOn: 'Dispatch and delivery',
    },
    {
      label: 'Failed attempts',
      note: 'Not connected yet',
      dependsOn: 'Dispatch and delivery',
    },
  ],
  nav: [
    workGroup([
      OVERVIEW,
      moduleItem('deliveries', 'Assigned deliveries', Truck),
      moduleItem('delivery-tracking', 'Delivery tracking', Navigation),
      moduleItem('proof-of-delivery', 'Proof of delivery', PackageCheck),
    ]),
    ACCOUNT_GROUP,
  ],
})

export const DEPARTMENTS: Record<DepartmentKey, DepartmentDefinition> = {
  'general-management': GENERAL_MANAGEMENT,
  operations: OPERATIONS,
  finance: FINANCE,
  procurement: PROCUREMENT,
  inventory: INVENTORY,
  warehouse: WAREHOUSE,
  stock: STOCK,
  branch: BRANCH,
  'sales-management': SALES_MANAGEMENT,
  sales: SALES,
  'customer-service': CUSTOMER_SERVICE,
  logistics: LOGISTICS,
}

// Every staff role in the role catalogue except the Director, who uses the
// executive workspace instead.
export const ROLE_DEPARTMENTS: Record<string, DepartmentKey> = {
  'General Manager': 'general-management',
  'Operations Manager': 'operations',
  'Finance Manager': 'finance',
  Accountant: 'finance',
  'Procurement Officer': 'procurement',
  'Inventory Manager': 'inventory',
  'Warehouse Manager': 'warehouse',
  'Stock Officer': 'stock',
  'Branch Manager': 'branch',
  'Sales Manager': 'sales-management',
  'Sales Officer': 'sales',
  'Customer Service Manager': 'customer-service',
  'Customer Service Officer': 'customer-service',
  'Driver / Rider': 'logistics',
}

export function departmentFor(role: string): DepartmentDefinition | undefined {
  const key: DepartmentKey | undefined = ROLE_DEPARTMENTS[role]

  return key ? DEPARTMENTS[key] : undefined
}

// ---------------------------------------------------------------- executive

export const EXECUTIVE_NAVIGATION: NavGroup[] = [
  {
    title: 'EXECUTIVE',
    items: [
      page('Executive overview', LayoutDashboard, '/dashboard'),
      moduleItem('business-performance', 'Business performance', BarChart3),
    ],
  },
  {
    title: 'BUSINESS OPERATIONS',
    items: [
      moduleItem('sales-orders', 'Sales & orders', ShoppingCart),
      PRODUCTS,
      page('Inventory', Boxes, '/dashboard/inventory'),
      UNITS,
      moduleItem('warehouses', 'Warehouses', Warehouse),
      BRANCHES,
      moduleItem('merchants', 'Merchants', Store),
      moduleItem('procurement', 'Procurement', ClipboardList),
      moduleItem('deliveries', 'Deliveries', Truck),
    ],
  },
  {
    title: 'FINANCIAL CONTROL',
    items: [
      moduleItem('payments', 'Payments', CreditCard),
      moduleItem('accounting', 'Accounting', Wallet),
      moduleItem('financial-reports', 'Financial reports', FileText),
    ],
  },
  {
    title: 'PEOPLE & GOVERNANCE',
    items: [
      STAFF,
      moduleItem('handovers', 'Activity & handovers', Activity),
      moduleItem('notifications', 'Notifications', Bell),
      SETTINGS,
    ],
  },
]

const FALLBACK_NAVIGATION: NavGroup[] = [workGroup([OVERVIEW]), ACCOUNT_GROUP]

export function navigationFor(profile: StaffProfile): NavGroup[] {
  if (profile.primary_role === 'Owner / Director') {
    return EXECUTIVE_NAVIGATION
  }

  return departmentFor(profile.primary_role)?.nav ?? FALLBACK_NAVIGATION
}

export function isNavItemActive(pathname: string, path: string): boolean {
  if (path === '/dashboard') {
    return pathname === '/dashboard'
  }

  return pathname === path || pathname.startsWith(`${path}/`)
}

// ---------------------------------------------------------------- modules

// Pages that exist in the navigation but whose backend module is not built
// yet. Each shows what it is and what it depends on, rather than fake data.
export const MODULES: Record<string, ModuleDefinition> = {
  'business-performance': {
    title: 'Business performance',
    description:
      'Branch, sales and product movement across the whole company.',
    needs: 'Sales, inventory and payment data',
    step: 7,
  },
  'sales-orders': {
    title: 'Sales & orders',
    description: 'Customer orders from creation through to delivery.',
    needs: 'Sales order module',
    step: 4,
  },
  'sales-transactions': {
    title: 'Sales transactions',
    description: 'Every sale recorded as a transaction.',
    needs: 'Transaction record',
    step: 4,
  },
  'create-order': {
    title: 'Create order',
    description: 'Create a customer order and its invoice.',
    needs: 'Sales order module',
    step: 4,
  },
  customers: {
    title: 'Customers',
    description: 'Customer records, channels and restrictions.',
    needs: 'Customer management screens',
    step: 4,
  },
  complaints: {
    title: 'Complaints',
    description: 'Customer complaints and how they were resolved.',
    needs: 'Complaints module',
    step: 4,
  },
  warehouses: {
    title: 'Warehouses',
    description: 'Warehouse list, setup and staff assignments.',
    needs: 'Warehouse setup screens',
    step: 2,
  },
  merchants: {
    title: 'Merchants',
    description: 'Merchant applications, approvals and accounts.',
    needs: 'Merchant onboarding API and screens',
    step: 6,
  },
  procurement: {
    title: 'Procurement',
    description: 'Suppliers, requisitions, purchase orders and invoices.',
    needs: 'Procurement module',
    step: 4,
  },
  suppliers: {
    title: 'Suppliers',
    description: 'Supplier records and their catalogues.',
    needs: 'Procurement module',
    step: 4,
  },
  requisitions: {
    title: 'Purchase requisitions',
    description: 'Requests to buy, approved before orders are raised.',
    needs: 'Procurement module',
    step: 4,
  },
  'purchase-orders': {
    title: 'Purchase orders',
    description: 'Approved orders sent to suppliers.',
    needs: 'Procurement module',
    step: 4,
  },
  'supplier-invoices': {
    title: 'Supplier invoices',
    description: 'Supplier invoices matched to orders and goods receipts.',
    needs: 'Procurement and invoice modules',
    step: 4,
  },
  'goods-receiving': {
    title: 'Goods receiving',
    description:
      'Record goods received at a warehouse, including rejected and damaged lines.',
    needs: 'Goods receipt workflow',
    step: 2,
  },
  'stock-transfers': {
    title: 'Stock transfers',
    description: 'Create, approve, dispatch and receive transfers between locations.',
    needs: 'Transfer approval and receiving screens',
    step: 2,
  },
  adjustments: {
    title: 'Stock adjustments',
    description: 'Approved corrections to stock balances.',
    needs: 'Adjustment workflow',
    step: 2,
  },
  stocktaking: {
    title: 'Stocktaking',
    description: 'Physical counts and daily submissions by location.',
    needs: 'Count submission workflow',
    step: 2,
  },
  ledger: {
    title: 'Inventory ledger',
    description: 'The append-only record of every stock movement.',
    needs: 'Ledger view',
    step: 2,
  },
  'stock-issuance': {
    title: 'Stock issuance',
    description: 'Stock released to sales orders or dispatch.',
    needs: 'Issue workflow and sales orders',
    step: 4,
  },
  handovers: {
    title: 'Handovers',
    description:
      'Stock and responsibility handed over when staff leave or move.',
    needs: 'Handover API and screens',
    step: 3,
  },
  payments: {
    title: 'Payments',
    description: 'Incoming and outgoing payments, verified before they count.',
    needs: 'Payment module',
    step: 5,
  },
  receipts: {
    title: 'Receipts',
    description: 'Receipts issued only from verified payments.',
    needs: 'Receipt module',
    step: 5,
  },
  invoices: {
    title: 'Invoices',
    description: 'Customer and supplier invoices.',
    needs: 'Invoice module',
    step: 4,
  },
  accounting: {
    title: 'Accounting',
    description: 'General ledger, receivables and payables.',
    needs: 'Accounting module',
    step: 5,
  },
  reconciliation: {
    title: 'Reconciliation',
    description: 'Daily branch reconciliation and bank reconciliation.',
    needs: 'Accounting module',
    step: 5,
  },
  'financial-reports': {
    title: 'Financial reports',
    description: 'Reports built from accounting records.',
    needs: 'Accounting module',
    step: 5,
  },
  deliveries: {
    title: 'Assigned deliveries',
    description: 'Deliveries assigned to drivers and riders.',
    needs: 'Dispatch and delivery module',
    step: 7,
  },
  'delivery-tracking': {
    title: 'Delivery tracking',
    description: 'Live status of deliveries in transit.',
    needs: 'Dispatch and delivery module',
    step: 7,
  },
  'proof-of-delivery': {
    title: 'Proof of delivery',
    description: 'Recorded proof that goods reached the customer.',
    needs: 'Dispatch and delivery module',
    step: 7,
  },
  reports: {
    title: 'Reports',
    description: 'Management reports across branches and warehouses.',
    needs: 'Reporting module',
    step: 7,
  },
  approvals: {
    title: 'Approvals',
    description: 'Requests waiting for a decision.',
    needs: 'Approval workflow and limits (open item O5)',
    step: null,
  },
  notifications: {
    title: 'Notifications',
    description: 'Key events across departments, for Directors and managers.',
    needs: 'Event log',
    step: 1,
  },
}

// The build plan in the structure document (section 8), by step number.
export const BUILD_STEPS: Record<number, string> = {
  1: 'Foundation',
  2: 'Products and inventory',
  3: 'Internal dashboards',
  4: 'Commercial',
  5: 'Financial',
  6: 'Merchant Portal',
  7: 'Delivery and reporting',
}

export function isKnownModule(key: string): boolean {
  return Object.prototype.hasOwnProperty.call(MODULES, key)
}
