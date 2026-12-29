import {
  ArrowRightLeft,
  Activity,
  BarChart3,
  Boxes,
  Building2,
  ClipboardCheck,
  ClipboardList,
  Crown,
  CreditCard,
  FileText,
  Handshake,
  Headset,
  KeyRound,
  Layers,
  LayoutDashboard,
  MapPin,
  MessagesSquare,
  Navigation,
  Package,
  PackageCheck,
  Receipt,
  Route,
  Scale,
  ShieldCheck,
  ShoppingCart,
  Store,
  Tags,
  Truck,
  Users,
  Wallet,
  Warehouse,
} from 'lucide-react'

import type { DashboardSpec, LinkSpec } from './spec'

// ------------------------------------------------------------
// Shared pieces
// ------------------------------------------------------------

const ROUND_TRIP_STEPS = [
  {
    label: 'Sales reps report',
    detail: 'Daily sales and supporting transactions are submitted.',
    awaiting: 'Sales',
  },
  {
    label: 'Branch manager verifies',
    detail: 'The branch confirms its own figures and records.',
    awaiting: 'Sales',
  },
  {
    label: 'Accountant checks the bank',
    detail: 'Deposits and payments are matched independently.',
    awaiting: 'Payments',
  },
  {
    label: 'Finance manager reviews',
    detail: 'Open differences are investigated and closed.',
    awaiting: 'Finance',
  },
]

const ALL_MODULES: LinkSpec[] = [
  { label: 'Business performance', path: '/dashboard/performance', icon: BarChart3, hint: 'Branches, sales and fast movers' },
  { label: 'Sales & orders', path: '/dashboard/sales', icon: ShoppingCart, hint: 'Every branch, live' },
  { label: 'Goods & brands', path: '/dashboard/brands', icon: Tags, hint: 'Brands and what we supply' },
  { label: 'Inventory', path: '/dashboard/inventory', icon: Boxes, hint: 'Units across all locations' },
  { label: 'Operations', path: '/dashboard/operations', icon: Route, hint: 'Network, transfers, exceptions' },
  { label: 'Procurement', path: '/dashboard/procurement', icon: ClipboardList, hint: 'Suppliers and purchasing' },
  { label: 'Payments', path: '/dashboard/payments', icon: CreditCard, hint: 'Verified transactions' },
  { label: 'Accounting', path: '/dashboard/accounting', icon: Wallet, hint: 'Money in and out' },
  { label: 'Financial reports', path: '/dashboard/reports', icon: FileText, hint: 'Across all branches' },
  { label: 'Staff & departments', path: '/dashboard/staff', icon: Users, hint: 'Profiles and roles' },
  { label: 'Handovers', path: '/dashboard/handovers', icon: Activity, hint: 'Location handover records' },
  { label: 'Director access', path: '/dashboard/directors', icon: KeyRound, hint: 'Invite and manage Directors' },
]

// ------------------------------------------------------------
// Executive: Owner / Director
// ------------------------------------------------------------

export const EXECUTIVE: DashboardSpec = {
  hero: {
    eyebrow: 'EXECUTIVE OFFICE',
    subtitle:
      'Every branch, warehouse, shipment and approval across Bofik, in one view. Changes made anywhere in the company appear in your pulse as they happen.',
    icon: Crown,
    chips: ['Two Directors, equal authority', 'Live across all locations'],
    actions: [
      { label: 'Business performance', path: '/dashboard/performance' },
      { label: 'Open notifications', path: '/dashboard/notifications' },
    ],
  },
  widgets: [
    {
      type: 'kpis',
      items: [
        { label: 'Branches', icon: Building2, tone: 'teal', metric: 'branches', hint: 'Active sales locations' },
        { label: 'Warehouses', icon: Warehouse, tone: 'blue', metric: 'warehouses', hint: 'Bulk storage sites' },
        { label: 'Active staff', icon: Users, tone: 'violet', metric: 'staffActive', hint: 'Across all departments' },
        { label: 'Products', icon: Package, tone: 'amber', metric: 'products', hint: 'In the catalogue' },
      ],
    },
    {
      type: 'kpis',
      items: [
        { label: 'Sales today', icon: ShoppingCart, tone: 'emerald', metric: 'salesValueToday', format: 'naira' },
        { label: 'Payments verified', icon: CreditCard, tone: 'teal', metric: 'paymentsVerifiedToday' },
        { label: 'Open transfers', icon: Truck, tone: 'blue', metric: 'transfersOpen', hint: 'Stock on the move' },
        { label: 'Unread alerts', icon: Activity, tone: 'rose', metric: 'unread', hint: 'Needs your attention' },
      ],
    },
    {
      type: 'bars',
      title: 'Business performance',
      subtitle: 'Sales by branch, updating as each sale is recorded.',
      bars: 'salesByBranch',
      format: 'naira',
      tone: 'teal',
      span: 2,
    },
    {
      type: 'ring',
      title: 'Stock movement completion',
      subtitle: 'Transfers fully received',
      ring: 'transferCompletion',
      tone: 'teal',
    },
    {
      type: 'feed',
      title: 'Operations pulse',
      subtitle: 'Price changes, staff actions, transfers and security events.',
      span: 2,
    },
    {
      type: 'bars',
      title: 'Fast-moving products',
      subtitle: 'What is selling quickest across branches.',
      bars: 'productsSold',
      tone: 'emerald',
    },
    {
      type: 'bars',
      title: 'Stock by location',
      subtitle: 'Units on hand',
      bars: 'stockByLocation',
      tone: 'teal',
      empty: 'No stock has been recorded yet.',
    },
    {
      type: 'table',
      title: 'Warehouse activity',
      subtitle: 'Latest stock transfers between locations',
      table: 'transfers',
      limit: 6,
      span: 2,
      link: { label: 'Open operations', path: '/dashboard/operations' },
    },
    {
      type: 'bars',
      title: 'People by department',
      subtitle: 'Active staff',
      bars: 'staffByDepartment',
      tone: 'violet',
    },
    {
      type: 'pipeline',
      title: 'Daily financial control',
      subtitle: 'Sales are verified at the branch, then independently at Head Office.',
      steps: ROUND_TRIP_STEPS,
      span: 3,
    },
    {
      type: 'links',
      title: 'Go to a department',
      subtitle: 'Jump straight to any part of the business.',
      items: ALL_MODULES,
      span: 3,
    },
  ],
}

// ------------------------------------------------------------
// Management: General Manager
// ------------------------------------------------------------

export const GENERAL_MANAGER: DashboardSpec = {
  hero: {
    eyebrow: 'GENERAL MANAGEMENT',
    subtitle:
      'Run the company day to day. See how every location is performing, what needs a decision, and what changed overnight.',
    icon: LayoutDashboard,
    chips: ['Company-wide view'],
    actions: [
      { label: 'Operations', path: '/dashboard/operations' },
      { label: 'Staff assignments', path: '/dashboard/assignments' },
      { label: 'Notifications', path: '/dashboard/notifications' },
    ],
  },
  widgets: [
    {
      type: 'kpis',
      items: [
        { label: 'Active locations', icon: MapPin, tone: 'teal', metric: 'locations', hint: 'Branches, warehouses, head office' },
        { label: 'Active staff', icon: Users, tone: 'violet', metric: 'staffActive' },
        { label: 'Open transfers', icon: Truck, tone: 'blue', metric: 'transfersOpen' },
        { label: 'Needs review', icon: ShieldCheck, tone: 'rose', metric: 'transfersAttention', hint: 'Transfers with problems' },
        { label: 'Assignments to approve', icon: ArrowRightLeft, tone: 'amber', metric: 'assignmentsAwaitingApproval', hint: 'Staff requests waiting for a decision' },
      ],
    },
    {
      type: 'bars',
      title: 'Sales by branch',
      subtitle: 'Compare branch performance as sales come in.',
      bars: 'salesByBranch',
      format: 'naira',
      tone: 'teal',
      span: 2,
    },
    {
      type: 'ring',
      title: 'Workforce active',
      subtitle: 'Staff able to sign in',
      ring: 'staffActive',
      tone: 'violet',
    },
    {
      type: 'table',
      title: 'Branch and warehouse network',
      subtitle: 'Every location and who runs it',
      table: 'locations',
      limit: 6,
      span: 2,
      link: { label: 'Open operations', path: '/dashboard/operations' },
    },
    {
      type: 'bars',
      title: 'Transfers by status',
      subtitle: 'Where stock movements stand',
      bars: 'transfersByStatus',
      tone: 'blue',
    },
    {
      type: 'feed',
      title: 'What changed',
      subtitle: 'Recent activity across the company',
      span: 2,
    },
    {
      type: 'checklist',
      title: 'Daily management routine',
      items: [
        'Review overnight alerts',
        'Check transfers that need review',
        'Confirm price changes are approved',
        'Review branch performance',
        'Sign off the daily operations report',
      ],
    },
  ],
}

// ------------------------------------------------------------
// Operations: Operations Manager
// ------------------------------------------------------------

export const OPERATIONS_MANAGER: DashboardSpec = {
  hero: {
    eyebrow: 'OPERATIONS COMMAND',
    subtitle:
      'Control the physical journey of goods: receiving, storage, transfers and delivery across all six warehouses and every branch.',
    icon: Route,
    chips: ['Warehouses + branches', 'Stock in motion'],
    actions: [
      { label: 'Operations management', path: '/dashboard/operations' },
      { label: 'Stock transfers', path: '/dashboard/transfers' },
    ],
  },
  widgets: [
    {
      type: 'kpis',
      items: [
        { label: 'Warehouses', icon: Warehouse, tone: 'blue', metric: 'warehouses' },
        { label: 'Branches', icon: Building2, tone: 'teal', metric: 'branches' },
        { label: 'Open transfers', icon: Truck, tone: 'amber', metric: 'transfersOpen' },
        { label: 'Needs review', icon: ShieldCheck, tone: 'rose', metric: 'transfersAttention' },
      ],
    },
    {
      type: 'pipeline',
      title: 'The journey of goods',
      subtitle: 'From supplier to delivered, with live counts where available.',
      steps: [
        { label: 'Receive', detail: 'Goods arrive and are verified at a warehouse.', metric: 'purchaseOrdersAwaitingReceipt' },
        { label: 'Store', detail: 'Stock lines held across locations.', metric: 'stockLines' },
        { label: 'Dispatch', detail: 'Transfers still moving between locations.', metric: 'transfersOpen' },
        { label: 'Delivered', detail: 'Transfers fully received.', metric: 'transfersCompleted' },
      ],
      span: 3,
    },
    {
      type: 'bars',
      title: 'Stock by location',
      subtitle: 'Units on hand',
      bars: 'stockByLocation',
      tone: 'teal',
      span: 2,
      empty: 'No stock has been recorded yet.',
    },
    {
      type: 'ring',
      title: 'Transfer completion',
      subtitle: 'Fully received transfers',
      ring: 'transferCompletion',
      tone: 'emerald',
    },
    {
      type: 'table',
      title: 'Latest transfers',
      table: 'transfers',
      limit: 6,
      span: 2,
      link: { label: 'All transfers', path: '/dashboard/transfers' },
    },
    {
      type: 'checklist',
      title: 'Operations round',
      items: [
        'Review transfers that need attention',
        'Confirm every warehouse submitted its daily report',
        'Check branches for stock shortages',
        'Follow up pending deliveries',
      ],
    },
  ],
}

// ------------------------------------------------------------
// Warehouse Manager
// ------------------------------------------------------------

export const WAREHOUSE_MANAGER: DashboardSpec = {
  hero: {
    eyebrow: 'WAREHOUSE CONTROL',
    subtitle:
      'Receive, store and release goods with a clear record of every movement. Nothing leaves or enters without being counted.',
    icon: Warehouse,
    chips: ['Bulk storage', 'Receiving and dispatch'],
    actions: [
      { label: 'Stock transfers', path: '/dashboard/transfers' },
      { label: 'Daily report', path: '/dashboard/daily-report' },
    ],
  },
  widgets: [
    {
      type: 'kpis',
      items: [
        { label: 'Stock lines', icon: Layers, tone: 'teal', metric: 'stockLines', hint: 'Products with stock' },
        { label: 'Units on hand', icon: Boxes, tone: 'blue', metric: 'unitsOnHand', hint: 'Cartons and bags' },
        { label: 'Open transfers', icon: Truck, tone: 'amber', metric: 'transfersOpen' },
        { label: 'Needs review', icon: ShieldCheck, tone: 'rose', metric: 'transfersAttention' },
      ],
    },
    {
      type: 'pipeline',
      title: 'Goods receiving',
      subtitle: 'Every delivery follows the same steps.',
      steps: [
        { label: 'Arrival', detail: 'Goods reach the warehouse with their documents.', metric: 'purchaseOrdersAwaitingReceipt' },
        { label: 'Verification', detail: 'Quantities and products are checked.', awaiting: 'Procurement' },
        { label: 'Acceptance', detail: 'Damaged or wrong goods are recorded.', awaiting: 'Procurement' },
        { label: 'Storage', detail: 'Accepted stock lines on the shelves.', metric: 'stockLines' },
      ],
      span: 3,
    },
    {
      type: 'table',
      title: 'Transfers in and out',
      table: 'transfers',
      limit: 6,
      span: 2,
      link: { label: 'All transfers', path: '/dashboard/transfers' },
    },
    {
      type: 'bars',
      title: 'Stock by location',
      bars: 'stockByLocation',
      tone: 'teal',
      empty: 'No stock has been recorded yet.',
    },
    {
      type: 'checklist',
      title: 'Warehouse daily checklist',
      items: [
        'Count and verify arrivals',
        'Record damaged or rejected goods',
        'Check outgoing quantities before release',
        'Reconcile counts against the system',
        'Submit the daily report',
      ],
    },
    {
      type: 'feed',
      title: 'Inventory activity',
      categories: ['INVENTORY'],
      span: 2,
    },
  ],
}

// ------------------------------------------------------------
// Inventory: manager and stock officer
// ------------------------------------------------------------

export const INVENTORY_MANAGER: DashboardSpec = {
  hero: {
    eyebrow: 'INVENTORY CONTROL',
    subtitle:
      'Know every unit across every warehouse and branch. Oversee stock accuracy, transfers and the daily inventory submissions.',
    icon: Boxes,
    chips: ['All locations', 'Daily submission'],
    actions: [
      { label: 'Inventory overview', path: '/dashboard/inventory' },
      { label: 'Goods & brands', path: '/dashboard/brands' },
    ],
  },
  widgets: [
    {
      type: 'kpis',
      items: [
        { label: 'Stock lines', icon: Layers, tone: 'teal', metric: 'stockLines' },
        { label: 'Units on hand', icon: Boxes, tone: 'blue', metric: 'unitsOnHand' },
        { label: 'Active products', icon: Package, tone: 'amber', metric: 'productsActive' },
        { label: 'Brands', icon: Tags, tone: 'violet', metric: 'brands' },
      ],
    },
    {
      type: 'bars',
      title: 'Stock by location',
      subtitle: 'Units on hand across warehouses and branches',
      bars: 'stockByLocation',
      tone: 'teal',
      span: 2,
      empty: 'No stock has been recorded yet.',
    },
    {
      type: 'ring',
      title: 'Active products',
      subtitle: 'Share of catalogue in use',
      ring: 'productsActive',
      tone: 'amber',
    },
    {
      type: 'bars',
      title: 'Products by brand',
      bars: 'productsByBrand',
      tone: 'violet',
    },
    {
      type: 'table',
      title: 'Latest transfers',
      table: 'transfers',
      limit: 6,
      span: 2,
      link: { label: 'All transfers', path: '/dashboard/transfers' },
    },
    {
      type: 'feed',
      title: 'Inventory activity',
      categories: ['INVENTORY', 'PRODUCTS'],
      span: 2,
    },
    {
      type: 'checklist',
      title: 'Inventory routine',
      items: [
        'Review transfers needing attention',
        'Confirm each location submitted its daily inventory',
        'Investigate stock differences',
        'Schedule the next physical count',
      ],
    },
  ],
}

export const STOCK_OFFICER: DashboardSpec = {
  hero: {
    eyebrow: 'STOCK DESK',
    subtitle:
      'Record what comes in and goes out, accurately. Your counts keep the whole company honest.',
    icon: PackageCheck,
    chips: ['Receive', 'Count', 'Submit'],
    actions: [
      { label: 'Stock transfers', path: '/dashboard/transfers' },
      { label: 'Submit daily report', path: '/dashboard/daily-report' },
    ],
  },
  widgets: [
    {
      type: 'kpis',
      items: [
        { label: 'Open transfers', icon: Truck, tone: 'amber', metric: 'transfersOpen', hint: 'Waiting on action' },
        { label: 'Needs review', icon: ShieldCheck, tone: 'rose', metric: 'transfersAttention' },
        { label: 'Stock lines', icon: Layers, tone: 'teal', metric: 'stockLines' },
        { label: 'Units on hand', icon: Boxes, tone: 'blue', metric: 'unitsOnHand' },
      ],
    },
    {
      type: 'checklist',
      title: "Today's stock tasks",
      subtitle: 'Tick each one as you finish it.',
      items: [
        'Receive and count incoming goods',
        'Record any damaged or rejected quantities',
        'Check outgoing goods against the transfer',
        'Update the stock sheet',
        'Submit the daily inventory report',
      ],
      span: 2,
    },
    {
      type: 'ring',
      title: 'Transfers completed',
      ring: 'transferCompletion',
      tone: 'emerald',
    },
    {
      type: 'table',
      title: 'Transfers to handle',
      table: 'transfers',
      limit: 6,
      span: 2,
      link: { label: 'Open transfers', path: '/dashboard/transfers' },
    },
    {
      type: 'feed',
      title: 'Inventory activity',
      categories: ['INVENTORY'],
    },
  ],
}

// ------------------------------------------------------------
// Finance: manager and accountant
// ------------------------------------------------------------

export const FINANCE_MANAGER: DashboardSpec = {
  hero: {
    eyebrow: 'FINANCE CONTROL',
    subtitle:
      'Protect the company’s money. Every sale is verified twice before it is trusted: at the branch, then independently here.',
    icon: Wallet,
    chips: ['Independent verification', 'Electronic payments only'],
    actions: [
      { label: 'Reconciliation', path: '/dashboard/reconciliation' },
      { label: 'Financial reports', path: '/dashboard/reports' },
    ],
  },
  widgets: [
    {
      type: 'kpis',
      items: [
        { label: 'Received today', icon: CreditCard, tone: 'emerald', metric: 'salesValueToday', format: 'naira' },
        { label: 'Pending verification', icon: Receipt, tone: 'amber', metric: 'unmatchedPayments' },
        { label: 'Branches reconciled', icon: Scale, tone: 'teal', awaiting: 'Finance' },
        { label: 'Approved invoices', icon: Handshake, tone: 'violet', metric: 'approvedInvoiceValue', format: 'naira' },
      ],
    },
    {
      type: 'pipeline',
      title: 'Daily branch reconciliation',
      subtitle: 'The four checks every branch passes each day.',
      steps: ROUND_TRIP_STEPS,
      span: 3,
    },
    {
      type: 'awaiting',
      title: 'Money in and out',
      subtitle: 'Receipts against expenses over time.',
      module: 'Accounting',
      shape: 'line',
      span: 2,
    },
    {
      type: 'awaiting',
      title: 'Reconciliation rate',
      subtitle: 'Branches matched to the bank',
      module: 'Finance',
      shape: 'ring',
    },
    {
      type: 'awaiting',
      title: 'Discrepancies to review',
      subtitle: 'Differences the accountant could not clear.',
      module: 'Finance',
      shape: 'rows',
      span: 2,
    },
    {
      type: 'feed',
      title: 'Price and control alerts',
      subtitle: 'Price changes and security events',
      categories: ['PRODUCTS', 'SECURITY'],
    },
  ],
}

export const ACCOUNTANT: DashboardSpec = {
  hero: {
    eyebrow: 'ACCOUNTS WORKBENCH',
    subtitle:
      'Match deposits to reported sales, post the day’s entries and flag anything that does not add up.',
    icon: Receipt,
    chips: ['Verify', 'Match', 'Flag'],
    actions: [
      { label: 'Reconciliation', path: '/dashboard/reconciliation' },
      { label: 'Payments', path: '/dashboard/payments' },
    ],
  },
  widgets: [
    {
      type: 'kpis',
      items: [
        { label: 'Payments to match', icon: CreditCard, tone: 'amber', metric: 'unmatchedPayments' },
        { label: 'Branch reports to check', icon: ClipboardCheck, tone: 'teal', awaiting: 'Sales' },
        { label: 'Entries posted today', icon: Wallet, tone: 'emerald', awaiting: 'Accounting' },
        { label: 'Open discrepancies', icon: Scale, tone: 'rose', awaiting: 'Finance' },
      ],
    },
    {
      type: 'checklist',
      title: 'Daily reconciliation',
      subtitle: 'Work through these in order.',
      items: [
        'Check bank deposits against each branch’s reported sales',
        'Match payment references and look for duplicates',
        'Flag differences for investigation',
        'Pass unresolved items to the Finance Manager',
        'Close the day’s ledger',
      ],
      span: 2,
    },
    {
      type: 'awaiting',
      title: 'Reconciled today',
      module: 'Finance',
      shape: 'ring',
    },
    {
      type: 'awaiting',
      title: 'Transactions in and out',
      subtitle: 'The day’s ledger, branch by branch.',
      module: 'Accounting',
      shape: 'rows',
      span: 2,
    },
    {
      type: 'feed',
      title: 'Price changes',
      subtitle: 'Prices that affect today’s invoices',
      categories: ['PRODUCTS'],
    },
  ],
}

// ------------------------------------------------------------
// Branch Manager
// ------------------------------------------------------------

export const BRANCH_MANAGER: DashboardSpec = {
  hero: {
    eyebrow: 'BRANCH OPERATIONS',
    subtitle:
      'Your branch at a glance: sales, stock, incoming goods and your team. Verify the day before it goes to Head Office.',
    icon: Store,
    chips: ['Sales', 'Stock', 'Team'],
    actions: [
      { label: 'Branch stock', path: '/dashboard/inventory' },
      { label: 'Daily report', path: '/dashboard/daily-report' },
    ],
  },
  widgets: [
    {
      type: 'kpis',
      items: [
        { label: 'Sales today', icon: ShoppingCart, tone: 'emerald', metric: 'salesValueToday', format: 'naira' },
        { label: 'Stock lines', icon: Layers, tone: 'teal', metric: 'stockLines' },
        { label: 'Incoming transfers', icon: Truck, tone: 'amber', metric: 'transfersOpen' },
        { label: 'Needs review', icon: ShieldCheck, tone: 'rose', metric: 'transfersAttention' },
      ],
    },
    {
      type: 'bars',
      title: 'Sales this week',
      subtitle: 'Daily sales for your branch.',
      bars: 'salesByDay',
      format: 'naira',
      tone: 'teal',
      span: 2,
    },
    {
      type: 'ring',
      title: 'Transfers received',
      ring: 'transferCompletion',
      tone: 'emerald',
    },
    {
      type: 'table',
      title: 'Incoming and outgoing stock',
      table: 'transfers',
      limit: 6,
      span: 2,
      link: { label: 'All transfers', path: '/dashboard/transfers' },
    },
    {
      type: 'checklist',
      title: 'Branch close-out',
      items: [
        'Verify the reps’ sales figures',
        'Count stock against the system',
        'Confirm incoming goods were received',
        'Escalate any discrepancy',
        'Submit the daily report',
      ],
    },
    {
      type: 'feed',
      title: 'Branch activity',
      span: 3,
    },
  ],
}

// ------------------------------------------------------------
// Sales: manager and officer (rep)
// ------------------------------------------------------------

export const SALES_MANAGER: DashboardSpec = {
  hero: {
    eyebrow: 'SALES COMMAND',
    subtitle:
      'Lead the wholesale team: customers, orders, pricing and targets across every branch.',
    icon: ShoppingCart,
    chips: ['Wholesalers and retailers', 'Online and walk-in'],
    actions: [
      { label: 'Sales & orders', path: '/dashboard/sales' },
      { label: 'Price list', path: '/dashboard/price-list' },
    ],
  },
  widgets: [
    {
      type: 'kpis',
      items: [
        { label: 'Orders today', icon: ShoppingCart, tone: 'emerald', metric: 'salesOrdersToday' },
        { label: 'Sales value', icon: Wallet, tone: 'teal', metric: 'salesValueToday', format: 'naira' },
        { label: 'Customers', icon: Users, tone: 'violet', metric: 'customers', hint: 'Registered accounts' },
        { label: 'Active products', icon: Package, tone: 'amber', metric: 'productsActive' },
      ],
    },
    {
      type: 'bars',
      title: 'Sales trend',
      subtitle: 'Revenue across branches over time.',
      bars: 'salesByDay',
      format: 'naira',
      tone: 'teal',
      span: 2,
    },
    {
      type: 'bars',
      title: 'Brands we carry',
      subtitle: 'Products per brand',
      bars: 'productsByBrand',
      tone: 'violet',
    },
    {
      type: 'table',
      title: 'Wholesale price list',
      table: 'priceList',
      limit: 6,
      span: 2,
      link: { label: 'Full price list', path: '/dashboard/price-list' },
    },
    {
      type: 'awaiting',
      title: 'Top sales reps',
      subtitle: 'Ranked by value sold.',
      module: 'Sales',
      shape: 'rows',
    },
    {
      type: 'feed',
      title: 'Price changes',
      subtitle: 'Changes that affect quotes',
      categories: ['PRODUCTS'],
      span: 3,
    },
  ],
}

export const SALES_OFFICER: DashboardSpec = {
  hero: {
    eyebrow: 'MY SALES DESK',
    subtitle:
      'Your orders, your customers and the current wholesale prices, all in one place.',
    icon: Handshake,
    chips: ['Quote with confidence'],
    actions: [
      { label: 'Price list', path: '/dashboard/price-list' },
      { label: 'Customers', path: '/dashboard/customers' },
    ],
  },
  widgets: [
    {
      type: 'kpis',
      items: [
        { label: 'Branch orders today', icon: ShoppingCart, tone: 'emerald', metric: 'salesOrdersToday' },
        { label: 'Branch sales value', icon: Wallet, tone: 'teal', metric: 'salesValueToday', format: 'naira' },
        { label: 'Customers', icon: Users, tone: 'violet', metric: 'customers' },
        { label: 'Products available', icon: Package, tone: 'amber', metric: 'productsActive' },
      ],
    },
    {
      type: 'table',
      title: 'Wholesale price list',
      subtitle: 'Current prices, straight from the catalogue',
      table: 'priceList',
      limit: 7,
      span: 2,
      link: { label: 'Full price list', path: '/dashboard/price-list' },
    },
    {
      type: 'checklist',
      title: 'My day',
      items: [
        'Check for price changes',
        'Follow up open quotes',
        'Record every sale as it happens',
        'Submit today’s sales record',
      ],
    },
    {
      type: 'table',
      title: 'My open orders',
      subtitle: 'Orders waiting on payment or dispatch.',
      table: 'openSales',
      span: 2,
    },
    {
      type: 'feed',
      title: 'Price changes',
      categories: ['PRODUCTS'],
    },
  ],
}

// ------------------------------------------------------------
// Customer service: manager and officer
// ------------------------------------------------------------

export const CUSTOMER_SERVICE_MANAGER: DashboardSpec = {
  hero: {
    eyebrow: 'CUSTOMER CARE',
    subtitle:
      'Keep wholesale customers confident. Track complaints, response times and the accounts that need extra care.',
    icon: Headset,
    chips: ['Complaints', 'Escalations'],
    actions: [
      { label: 'Customers', path: '/dashboard/customers' },
      { label: 'Complaints', path: '/dashboard/complaints' },
    ],
  },
  widgets: [
    {
      type: 'kpis',
      items: [
        { label: 'Customers', icon: Users, tone: 'violet', metric: 'customers' },
        { label: 'Open complaints', icon: MessagesSquare, tone: 'rose', awaiting: 'Support' },
        { label: 'Average response', icon: Activity, tone: 'amber', awaiting: 'Support' },
        { label: 'Resolved today', icon: ClipboardCheck, tone: 'emerald', awaiting: 'Support' },
      ],
    },
    {
      type: 'awaiting',
      title: 'Complaints by type',
      module: 'Support',
      shape: 'columns',
      span: 2,
    },
    {
      type: 'awaiting',
      title: 'Escalations',
      subtitle: 'Cases waiting on you.',
      module: 'Support',
      shape: 'rows',
    },
    {
      type: 'checklist',
      title: 'Service routine',
      items: [
        'Review overnight complaints',
        'Check cases past their response time',
        'Follow up escalations',
        'Brief the team on price or stock changes',
      ],
    },
    {
      type: 'feed',
      title: 'Company activity',
      span: 2,
    },
  ],
}

export const CUSTOMER_SERVICE_OFFICER: DashboardSpec = {
  hero: {
    eyebrow: 'SUPPORT DESK',
    subtitle:
      'Look up a customer, log what they need and see it through to resolution.',
    icon: MessagesSquare,
    chips: ['Listen', 'Log', 'Resolve'],
    actions: [
      { label: 'Customers', path: '/dashboard/customers' },
      { label: 'My cases', path: '/dashboard/complaints' },
    ],
  },
  widgets: [
    {
      type: 'kpis',
      items: [
        { label: 'Customers', icon: Users, tone: 'violet', metric: 'customers' },
        { label: 'My open cases', icon: MessagesSquare, tone: 'rose', awaiting: 'Support' },
        { label: 'Waiting for reply', icon: Activity, tone: 'amber', awaiting: 'Support' },
        { label: 'Resolved today', icon: ClipboardCheck, tone: 'emerald', awaiting: 'Support' },
      ],
    },
    {
      type: 'checklist',
      title: 'Support routine',
      items: [
        'Open and read new cases',
        'Reply within the agreed time',
        'Record every call and note',
        'Escalate what you cannot resolve',
      ],
      span: 2,
    },
    {
      type: 'awaiting',
      title: 'My cases',
      module: 'Support',
      shape: 'rows',
    },
    {
      type: 'feed',
      title: 'Company activity',
      span: 3,
    },
  ],
}

// ------------------------------------------------------------
// Procurement Officer
// ------------------------------------------------------------

export const PROCUREMENT_OFFICER: DashboardSpec = {
  hero: {
    eyebrow: 'PROCUREMENT',
    subtitle:
      'Source goods from approved suppliers. You raise the order; the warehouse confirms what arrives and Finance pays.',
    icon: ClipboardList,
    chips: ['Suppliers', 'Purchase orders'],
    actions: [
      { label: 'Procurement', path: '/dashboard/procurement' },
      { label: 'Goods & brands', path: '/dashboard/brands' },
    ],
  },
  widgets: [
    {
      type: 'kpis',
      items: [
        { label: 'Active products', icon: Package, tone: 'amber', metric: 'productsActive' },
        { label: 'Brands', icon: Tags, tone: 'violet', metric: 'brands' },
        { label: 'Open requisitions', icon: ClipboardList, tone: 'teal', awaiting: 'Procurement' },
        { label: 'Purchase orders', icon: FileText, tone: 'blue', metric: 'purchaseOrders' },
      ],
    },
    {
      type: 'pipeline',
      title: 'Procure to pay',
      subtitle: 'Purchasing, receiving and payment stay with different people.',
      steps: [
        { label: 'Requisition', detail: 'A department asks for goods.', awaiting: 'Procurement' },
        { label: 'Approval', detail: 'Management approves the purchase.', metric: 'purchaseOrdersAwaitingApproval' },
        { label: 'Purchase order', detail: 'An official order goes to the supplier.', metric: 'purchaseOrders' },
        { label: 'Goods receipt', detail: 'The warehouse verifies what arrived.', metric: 'purchaseOrdersAwaitingReceipt' },
      ],
      span: 3,
    },
    {
      type: 'bars',
      title: 'Products by brand',
      bars: 'productsByBrand',
      tone: 'violet',
    },
    {
      type: 'table',
      title: 'Catalogue and prices',
      table: 'priceList',
      limit: 6,
      span: 2,
      link: { label: 'Open catalogue', path: '/dashboard/products' },
    },
    {
      type: 'table',
      title: 'Supplier performance',
      subtitle: 'Units received against units ordered.',
      table: 'supplierPerformance',
    },
    {
      type: 'checklist',
      title: 'Reorder review',
      items: [
        'Check which products are running low',
        'Compare supplier prices',
        'Raise requisitions for approval',
        'Follow up late deliveries',
      ],
      span: 2,
    },
  ],
}

// ------------------------------------------------------------
// Driver / Rider
// ------------------------------------------------------------

export const DRIVER: DashboardSpec = {
  hero: {
    eyebrow: 'RIDER DESK',
    subtitle:
      'Accept jobs, deliver safely and capture proof of delivery. Everything you need, one tap away.',
    icon: Navigation,
    chips: ['On-demand deliveries'],
    actions: [{ label: 'My deliveries', path: '/dashboard/my-deliveries' }],
  },
  widgets: [
    {
      type: 'kpis',
      items: [
        { label: 'Assigned today', icon: Truck, tone: 'blue', awaiting: 'Delivery' },
        { label: 'Completed', icon: PackageCheck, tone: 'emerald', awaiting: 'Delivery' },
        { label: 'Earnings today', icon: Wallet, tone: 'amber', awaiting: 'Delivery' },
        { label: 'On-time rate', icon: Activity, tone: 'teal', awaiting: 'Delivery' },
      ],
    },
    {
      type: 'pipeline',
      title: 'Current delivery',
      subtitle: 'Each job moves through four steps.',
      steps: [
        { label: 'Accept', detail: 'Take the job or pass it on.', awaiting: 'Delivery' },
        { label: 'Pick up', detail: 'Collect and confirm the goods.', awaiting: 'Delivery' },
        { label: 'On the way', detail: 'Follow the route to the customer.', awaiting: 'Delivery' },
        { label: 'Delivered', detail: 'Capture proof of delivery.', awaiting: 'Delivery' },
      ],
      span: 3,
    },
    {
      type: 'awaiting',
      title: 'Today’s route',
      subtitle: 'Your stops in order.',
      module: 'Delivery',
      shape: 'line',
      span: 2,
    },
    {
      type: 'checklist',
      title: 'Before you ride',
      items: [
        'Vehicle and fuel checked',
        'Phone charged and data on',
        'Parcels secured and counted',
        'Proof of delivery ready',
      ],
    },
  ],
}


// ------------------------------------------------------------
// Site versions: what a branch or warehouse operations person sees.
// Built from links and checklists only, so no head-office totals
// are shown as if they belonged to one site.
// ------------------------------------------------------------

OPERATIONS_MANAGER.site = {
  hero: {
    eyebrow: 'SITE OPERATIONS',
    subtitle:
      'Your site’s stock, transfers and sales. Company-wide figures are at head office.',
    icon: OPERATIONS_MANAGER.hero.icon,
    actions: [
      { label: 'Unit codes', path: '/dashboard/unit-codes' },
      { label: 'Stock transfers', path: '/dashboard/transfers' },
    ],
  },
  widgets: [
    {
      type: 'checklist',
      title: 'Start of day',
      subtitle: 'Check these at your site before the first sale',
      items: [
        'Count stock against each open unit code',
        'Confirm incoming transfers have arrived and been received',
        'Report any shortage or damage on the code it affects',
      ],
    },
    {
      type: 'links',
      title: 'Site work',
      items: [
        { label: 'Unit codes at this site', path: '/dashboard/unit-codes', icon: Warehouse, hint: 'Stock held here, by unit code' },
        { label: 'Sales orders', path: '/dashboard/sales-orders', icon: Warehouse, hint: 'Carts, payments and releases' },
        { label: 'Stock transfers', path: '/dashboard/transfers', icon: Truck, hint: 'Goods moving in and out' },
      ],
    },
    {
      type: 'scope',
      title: 'What you can see',
      subtitle: 'Your site only. Company-wide stock and figures are at head office.',
    },
  ],
}
