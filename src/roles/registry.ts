import {
  Activity,
  BarChart3,
  Bell,
  Boxes,
  Building2,
  ClipboardCheck,
  ClipboardList,
  CreditCard,
  Eye,
  FileText,
  Handshake,
  KeyRound,
  LayoutDashboard,
  MessagesSquare,
  Navigation,
  Package,
  Route,
  Scale,
  ShieldCheck,
  ShoppingCart,
  Tags,
  Truck,
  Users,
  Wallet,
  Warehouse,
  type LucideIcon,
  ArrowRightLeft,
} from 'lucide-react'

export interface NavItem {
  key: string
  label: string
  icon: LucideIcon
  path: string
}

export interface NavGroup {
  title: string
  items: NavItem[]
  // Collapsed by default; opens on its own while one of its screens is showing.
  collapsible?: boolean
}

const item = (
  key: string,
  label: string,
  icon: LucideIcon,
  path: string,
): NavItem => ({ key, label, icon, path })

// Every screen in the app, by key. Roles below pick from this list.
export const ITEMS: Record<string, NavItem> = {
  dashboard: item('dashboard', 'Dashboard', LayoutDashboard, '/dashboard'),
  overview: item('overview', 'Overview', Eye, '/dashboard/overview'),
  performance: item('performance', 'Business performance', BarChart3, '/dashboard/performance'),
  sales: item('sales', 'Sales & orders', ShoppingCart, '/dashboard/sales'),
  orders: item('orders', 'Orders', ShoppingCart, '/dashboard/orders'),
  transactions: item('transactions', 'Transactions', Scale, '/dashboard/transactions'),
  customers: item('customers', 'Customers', Users, '/dashboard/customers'),
  products: item('products', 'Product catalogue', Package, '/dashboard/products'),
  brands: item('brands', 'Goods & brands', Tags, '/dashboard/brands'),
  priceList: item('priceList', 'Price list', Tags, '/dashboard/price-list'),
  inventory: item('inventory', 'Inventory', Boxes, '/dashboard/inventory'),
  transfers: item('transfers', 'Stock transfers', Truck, '/dashboard/transfers'),
  dailyReport: item('dailyReport', 'Daily report', ClipboardCheck, '/dashboard/daily-report'),
  operations: item('operations', 'Operations', Route, '/dashboard/operations'),
  assignments: item('assignments', 'Staff assignments', ArrowRightLeft, '/dashboard/assignments'),
  unitCodes: item('unitCodes', 'Unit codes', Tags, '/dashboard/unit-codes'),
  salesOrders: item('salesOrders', 'Sales orders', ShoppingCart, '/dashboard/sales-orders'),
  stockIntake: item('stockIntake', 'Stock intake', Warehouse, '/dashboard/stock-intake'),
  warehouses: item('warehouses', 'Warehouses', Warehouse, '/dashboard/warehouses'),
  branches: item('branches', 'Branches', Building2, '/dashboard/branches'),
  merchants: item('merchants', 'Merchants', Handshake, '/dashboard/merchants'),
  procurement: item('procurement', 'Procurement', ClipboardList, '/dashboard/procurement'),
  purchaseOrders: item('purchaseOrders', 'Purchase orders', ClipboardList, '/dashboard/purchase-orders'),
  deliveries: item('deliveries', 'Deliveries', Truck, '/dashboard/deliveries'),
  payments: item('payments', 'Payments', CreditCard, '/dashboard/payments'),
  accounting: item('accounting', 'Accounting', Wallet, '/dashboard/accounting'),
  reconciliation: item('reconciliation', 'Reconciliation', Scale, '/dashboard/reconciliation'),
  reports: item('reports', 'Financial reports', FileText, '/dashboard/reports'),
  staff: item('staff', 'Staff & departments', ShieldCheck, '/dashboard/staff'),
  directors: item('directors', 'Director access', KeyRound, '/dashboard/directors'),
  handovers: item('handovers', 'Activity & handovers', Activity, '/dashboard/handovers'),
  complaints: item('complaints', 'Complaints & cases', MessagesSquare, '/dashboard/complaints'),
  myOrders: item('myOrders', 'My orders', ShoppingCart, '/dashboard/my-orders'),
  salesTerminal: item('salesTerminal', 'Sales terminal', ShoppingCart, '/dashboard/sales-terminal'),
  myDeliveries: item('myDeliveries', 'My deliveries', Navigation, '/dashboard/my-deliveries'),
  notifications: item('notifications', 'Notifications', Bell, '/dashboard/notifications'),
}

const group = (title: string, keys: string[], collapsible = false): NavGroup => ({
  title,
  items: keys.map((key) => ITEMS[key]),
  ...(collapsible ? { collapsible: true } : {}),
})

export const ROLE_NAV: Record<string, NavGroup[]> = {
  'Owner / Director': [
    group('OVERVIEW', ['dashboard', 'overview', 'performance']),
    group('SALES & STOCK', ['unitCodes', 'sales', 'inventory', 'brands', 'branches']),
    group('FINANCE', ['payments', 'transactions', 'reports']),
    group('PEOPLE', ['staff', 'handovers', 'notifications']),
    group(
      'MORE',
      [
        'warehouses', 'operations', 'products', 'merchants', 'procurement',
        'deliveries', 'accounting', 'directors',
      ],
      true,
    ),
  ],
  'General Manager': [
    group('COMPANY', ['dashboard', 'overview', 'performance']),
    group('OPERATIONS', [
      'operations', 'warehouses', 'inventory', 'transfers', 'deliveries',
    ]),
    group('COMMERCIAL', ['sales', 'orders', 'customers', 'products', 'brands']),
    group('FINANCE', ['reports']),
    group('PEOPLE', ['staff', 'handovers', 'notifications']),
  ],
  'Technology Room': [
    group('TECHNOLOGY', ['dashboard', 'overview', 'unitCodes', 'procurement', 'products', 'brands']),
    group('UPDATES', ['notifications']),
  ],
  'Operations Manager': [
    group('OPERATIONS', [
      'dashboard', 'overview', 'operations', 'assignments', 'unitCodes', 'warehouses', 'transfers',
      'inventory', 'deliveries',
    ]),
    group('CATALOGUE', ['products', 'brands']),
    group('TEAM', ['handovers', 'notifications']),
  ],
  'Warehouse Manager': [
    group('WAREHOUSE', ['dashboard', 'overview', 'inventory', 'transfers', 'dailyReport']),
    group('CATALOGUE', ['products']),
    group('TEAM', ['handovers', 'notifications']),
  ],
  'Inventory Manager': [
    group('INVENTORY', [
      'dashboard', 'overview', 'inventory', 'transfers', 'dailyReport', 'warehouses',
    ]),
    group('CATALOGUE', ['products', 'brands']),
    group('TEAM', ['handovers', 'notifications']),
  ],
  'Stock Officer': [
    group('STOCK DESK', ['dashboard', 'overview', 'stockIntake', 'purchaseOrders', 'unitCodes', 'salesOrders', 'inventory', 'transfers', 'dailyReport']),
    group('CATALOGUE', ['products']),
    group('UPDATES', ['notifications']),
  ],
  'Finance Manager': [
    group('FINANCE', [
      'dashboard', 'overview', 'reconciliation', 'payments', 'procurement', 'purchaseOrders', 'accounting', 'reports',
    ]),
    group('COMMERCIAL', ['sales']),
    group('UPDATES', ['notifications']),
  ],
  Accountant: [
    group('ACCOUNTS WORKBENCH', [
      'dashboard', 'overview', 'reconciliation', 'payments', 'accounting',
    ]),
    group('UPDATES', ['notifications']),
  ],
  'Branch Manager': [
    group('BRANCH', [
      'dashboard', 'overview', 'sales', 'salesOrders', 'unitCodes', 'inventory', 'transfers', 'customers', 'dailyReport',
    ]),
    group('TEAM', ['handovers', 'notifications']),
  ],
  'Sales Manager': [
    group('SALES', ['dashboard', 'overview', 'sales', 'salesOrders', 'unitCodes', 'orders', 'customers', 'priceList']),
    group('CATALOGUE', ['products', 'brands']),
    group('UPDATES', ['notifications']),
  ],
  'Sales Officer': [
    group('MY SALES', ['dashboard', 'overview', 'salesOrders', 'salesTerminal', 'unitCodes', 'myOrders', 'customers', 'priceList']),
    group('UPDATES', ['notifications']),
  ],
  'Customer Service Manager': [
    group('CUSTOMER CARE', ['dashboard', 'overview', 'customers', 'complaints']),
    group('UPDATES', ['notifications']),
  ],
  'Customer Service Officer': [
    group('SUPPORT DESK', ['dashboard', 'overview', 'customers', 'complaints']),
    group('UPDATES', ['notifications']),
  ],
  'Procurement Officer': [
    group('PROCUREMENT', ['dashboard', 'overview', 'purchaseOrders', 'procurement', 'products', 'brands']),
    group('UPDATES', ['notifications']),
  ],
  'Driver / Rider': [
    group('RIDER DESK', ['dashboard', 'overview', 'myDeliveries']),
    group('UPDATES', ['notifications']),
  ],
}

const FALLBACK: NavGroup[] = [
  group('WORKSPACE', ['dashboard', 'overview', 'notifications']),
]

export interface Workplace {
  location_type: 'HEAD_OFFICE' | 'WAREHOUSE' | 'BRANCH'
}

// Screens that only make sense company-wide. Warehouse and branch staff don't see them.
const HEAD_OFFICE_ONLY = new Set([
  'operations', 'warehouses', 'procurement', 'accounting', 'reconciliation', 'reports',
])

// Screens that only make sense at a site. Head office staff don't see them.
const SITE_ONLY = new Set(['dailyReport', 'myOrders'])

function visibleAt(key: string, workplace?: Workplace | null): boolean {
  if (!workplace) return true
  if (workplace.location_type === 'HEAD_OFFICE') return !SITE_ONLY.has(key)
  return !HEAD_OFFICE_ONLY.has(key)
}

export function navFor(role: string | null | undefined, workplace?: Workplace | null): NavGroup[] {
  const base = (role && ROLE_NAV[role]) || FALLBACK
  return base
    .map((g) => ({ ...g, items: g.items.filter((i) => visibleAt(i.key, workplace)) }))
    .filter((g) => g.items.length > 0)
}

// Where a staff member lands after logging in: their site's workspace, or the dashboard.
export function landingPath(profile: { workplace?: { location_type: string } | null } | null | undefined): string {
  const type = profile?.workplace?.location_type
  if (type === 'BRANCH') return '/workspace/branch'
  if (type === 'WAREHOUSE') return '/workspace/warehouse'
  return '/dashboard'
}

export function flatNav(role: string | null | undefined, workplace?: Workplace | null): NavItem[] {
  return navFor(role, workplace).flatMap((g) => g.items)
}

// A user may open anything in their own sidenav. The backend still
// decides what data they actually receive.
export function canAccess(
  role: string | null | undefined,
  pathname: string,
  workplace?: Workplace | null,
): boolean {
  if (pathname === '/dashboard') return true

  return flatNav(role, workplace).some((entry) => {
    // "/dashboard" is every role's overview. It must match only itself,
    // otherwise it would unlock every other dashboard page.
    if (entry.path === '/dashboard') return false

    return (
      pathname === entry.path || pathname.startsWith(`${entry.path}/`)
    )
  })
}

export function titleFor(pathname: string): string {
  const matches = Object.values(ITEMS)
    .filter(
      (entry) =>
        entry.path !== '/dashboard' &&
        (pathname === entry.path || pathname.startsWith(`${entry.path}/`)),
    )
    .sort((a, b) => b.path.length - a.path.length)

  if (matches[0]) return matches[0].label

  return 'Workspace'
}
