import {
  Activity,
  Boxes,
  Building2,
  ClipboardList,
  CreditCard,
  FileText,
  Handshake,
  Layers,
  MessagesSquare,
  Navigation,
  Package,
  Scale,
  ShieldCheck,
  ShoppingCart,
  Truck,
  Users,
  Wallet,
  Warehouse,
} from 'lucide-react'

import type { Placed } from '../dashboards/shared/spec'

export interface ModulePageSpec {
  eyebrow: string
  title: string
  subtitle?: string
  widgets: Placed[]
}

const RECON_STEPS = [
  { label: 'Sales reps report', detail: 'Daily sales and supporting transactions.', awaiting: 'Sales' },
  { label: 'Branch manager verifies', detail: 'The branch confirms its own figures.', awaiting: 'Sales' },
  { label: 'Accountant checks the bank', detail: 'Deposits matched independently.', awaiting: 'Payments' },
  { label: 'Finance manager reviews', detail: 'Open differences investigated.', awaiting: 'Finance' },
]

export const MODULE_PAGES: Record<string, ModulePageSpec> = {
  performance: {
    eyebrow: 'EXECUTIVE',
    title: 'Business performance',
    subtitle:
      'Compare branches, follow sales as they happen and see which products move fastest.',
    widgets: [
      {
        type: 'kpis',
        items: [
          { label: 'Branches', icon: Building2, tone: 'teal', metric: 'branches' },
          { label: 'Warehouses', icon: Warehouse, tone: 'blue', metric: 'warehouses' },
          { label: 'Customers', icon: Users, tone: 'violet', metric: 'customers' },
          { label: 'Sales today', icon: ShoppingCart, tone: 'emerald', metric: 'salesValueToday', format: 'naira' },
        ],
      },
      { type: 'bars', title: 'Sales by branch', subtitle: 'Paid sales today in each branch.', bars: 'salesByBranch', tone: 'teal', span: 2, format: 'naira' },
      { type: 'bars', title: 'Fast-moving products', subtitle: 'Units sold today, across all branches.', bars: 'productsSold', tone: 'amber' },
      { type: 'bars', title: 'Revenue trend', subtitle: 'Paid sales over the last seven days.', bars: 'salesByDay', tone: 'emerald', span: 2, format: 'naira' },
      { type: 'bars', title: 'Stock by location', bars: 'stockByLocation', tone: 'teal' },
    ],
  },

  sales: {
    eyebrow: 'COMMERCIAL',
    title: 'Sales & orders',
    subtitle:
      'The running total of sales, orders and issues across every branch.',
    widgets: [
      {
        type: 'kpis',
        items: [
          { label: 'Orders today', icon: ShoppingCart, tone: 'emerald', metric: 'salesOrdersToday' },
          { label: 'Sales value', icon: Wallet, tone: 'teal', metric: 'salesValueToday', format: 'naira' },
          { label: 'Customers', icon: Users, tone: 'violet', metric: 'customers' },
          { label: 'Active products', icon: Package, tone: 'amber', metric: 'productsActive' },
        ],
      },
      { type: 'bars', title: 'Sales as they happen', subtitle: 'Paid sales over the last seven days.', bars: 'salesByDay', tone: 'teal', span: 2, format: 'naira' },
      { type: 'ring', title: 'Order status', subtitle: 'Released out of all live orders.', ring: 'ordersReleased', tone: 'emerald' },
      { type: 'table', title: 'Recent orders', subtitle: 'Walk-in and online orders from every branch.', table: 'recentSales', limit: 8, span: 2 },
      { type: 'table', title: 'Price list', table: 'priceList', limit: 5, link: { label: 'Full price list', path: '/dashboard/price-list' } },
    ],
  },

  customers: {
    eyebrow: 'COMMERCIAL',
    title: 'Customers',
    subtitle:
      'Wholesalers and retailers Bofik supplies, with their accounts and history.',
    widgets: [
      {
        type: 'kpis',
        items: [
          { label: 'Customers', icon: Users, tone: 'violet', metric: 'customers' },
          { label: 'Walk-in', icon: Building2, tone: 'teal', awaiting: 'Customers' },
          { label: 'Online', icon: ShoppingCart, tone: 'blue', awaiting: 'Customers' },
          { label: 'On credit', icon: Wallet, tone: 'amber', awaiting: 'Customers' },
        ],
      },
      { type: 'table', title: 'Customer directory', subtitle: 'Wholesalers and retailers with their contact details.', table: 'customers', limit: 25, span: 2 },
      { type: 'awaiting', title: 'Customers by channel', module: 'Customers', shape: 'ring' },
    ],
  },

  warehouses: {
    eyebrow: 'OPERATIONS',
    title: 'Warehouses',
    subtitle: 'Bulk storage across all warehouses and what each one holds.',
    widgets: [
      {
        type: 'kpis',
        items: [
          { label: 'Warehouses', icon: Warehouse, tone: 'blue', metric: 'warehouses' },
          { label: 'Stock lines', icon: Layers, tone: 'teal', metric: 'stockLines' },
          { label: 'Units on hand', icon: Boxes, tone: 'amber', metric: 'unitsOnHand' },
          { label: 'Open transfers', icon: Truck, tone: 'violet', metric: 'transfersOpen' },
        ],
      },
      { type: 'table', title: 'All warehouses', table: 'locations', locationType: 'WAREHOUSE', limit: 20, span: 2 },
      { type: 'bars', title: 'Stock by location', bars: 'stockByLocation', tone: 'teal' },
      { type: 'feed', title: 'Warehouse activity', categories: ['INVENTORY', 'LOCATIONS'], span: 3 },
    ],
  },

  transfers: {
    eyebrow: 'INVENTORY',
    title: 'Stock transfers',
    subtitle:
      'Every movement between warehouses and branches, from dispatch to receipt.',
    widgets: [
      {
        type: 'kpis',
        items: [
          { label: 'Open', icon: Truck, tone: 'amber', metric: 'transfersOpen' },
          { label: 'Received', icon: Boxes, tone: 'emerald', metric: 'transfersCompleted' },
          { label: 'Needs review', icon: ShieldCheck, tone: 'rose', metric: 'transfersAttention' },
          { label: 'Stock lines', icon: Layers, tone: 'teal', metric: 'stockLines' },
        ],
      },
      { type: 'table', title: 'All transfers', table: 'transfers', limit: 30, span: 2 },
      { type: 'ring', title: 'Completion', ring: 'transferCompletion', tone: 'emerald' },
      { type: 'bars', title: 'By status', bars: 'transfersByStatus', tone: 'blue' },
      { type: 'feed', title: 'Transfer activity', categories: ['INVENTORY'], span: 2 },
    ],
  },

  'daily-report': {
    eyebrow: 'INVENTORY',
    title: 'Daily inventory report',
    subtitle:
      'Each location submits receipts, issues, transfers, returns and closing balances every day.',
    widgets: [
      {
        type: 'checklist',
        title: 'What goes in the daily report',
        items: [
          'Goods received today',
          'Goods issued or sold today',
          'Transfers sent and received',
          'Returns and damaged goods',
          'Closing balance for every product',
          'Any difference found in the count',
        ],
        span: 2,
      },
      { type: 'bars', title: 'Closing stock by location', bars: 'stockByLocation', tone: 'teal' },
      { type: 'awaiting', title: 'Submissions today', subtitle: 'Which locations have submitted.', module: 'Inventory reports', shape: 'rows', span: 3 },
    ],
  },

  'price-list': {
    eyebrow: 'COMMERCIAL',
    title: 'Wholesale price list',
    subtitle: 'Current wholesale and retail prices for every active product.',
    widgets: [
      { type: 'table', title: 'Active products', table: 'priceList', limit: 200, span: 3 },
      { type: 'feed', title: 'Recent price changes', categories: ['PRODUCTS'], span: 3 },
    ],
  },

  orders: {
    eyebrow: 'COMMERCIAL',
    title: 'Orders',
    subtitle:
      'Walk-in and online orders from every branch, from first request to delivery.',
    widgets: [
      {
        type: 'kpis',
        items: [
          { label: 'New today', icon: ShoppingCart, tone: 'emerald', metric: 'salesOrdersToday' },
          { label: 'Awaiting payment', icon: CreditCard, tone: 'amber', metric: 'salesOrdersAwaitingPayment' },
          { label: 'Ready to dispatch', icon: Truck, tone: 'blue', metric: 'salesOrdersAwaitingRelease' },
          { label: 'Delivered', icon: Boxes, tone: 'teal', awaiting: 'Delivery' },
        ],
      },
      { type: 'bars', title: 'Order flow', subtitle: 'Orders recorded each day over the last seven days.', bars: 'ordersByDay', tone: 'blue', span: 2 },
      { type: 'ring', title: 'Orders by status', subtitle: 'Released out of all live orders.', ring: 'ordersReleased', tone: 'emerald' },
      { type: 'table', title: 'Latest orders', subtitle: 'Newest first, with payment and release status.', table: 'recentSales', limit: 10, span: 3 },
    ],
  },

  transactions: {
    eyebrow: 'FINANCE',
    title: 'Transactions',
    subtitle:
      'Every transaction across all branches: sales, payments, refunds and supplier payments.',
    widgets: [
      {
        type: 'kpis',
        items: [
          { label: 'Sales', icon: ShoppingCart, tone: 'emerald', metric: 'salesValueToday', format: 'naira', hint: 'Paid today' },
          { label: 'Payments received', icon: CreditCard, tone: 'teal', awaiting: 'Payments' },
          { label: 'Refunds', icon: Wallet, tone: 'rose', awaiting: 'Payments' },
          { label: 'Supplier payments', icon: Handshake, tone: 'violet', awaiting: 'Procurement' },
        ],
      },
      { type: 'awaiting', title: 'Transactions over time', module: 'Accounting', shape: 'line', span: 2 },
      { type: 'awaiting', title: 'By type', module: 'Accounting', shape: 'ring' },
      { type: 'awaiting', title: 'Transaction log', subtitle: 'Every entry, newest first.', module: 'Accounting', shape: 'rows', span: 3 },
    ],
  },

  merchants: {
    eyebrow: 'COMMERCIAL',
    title: 'Merchants',
    subtitle:
      'Merchants who buy from Bofik and resell to households through the marketplace.',
    widgets: [
      {
        type: 'kpis',
        items: [
          { label: 'Approved merchants', icon: Handshake, tone: 'emerald', awaiting: 'Merchants' },
          { label: 'Applications', icon: ClipboardList, tone: 'amber', awaiting: 'Merchants' },
          { label: 'Active this month', icon: Activity, tone: 'teal', awaiting: 'Merchants' },
          { label: 'Outstanding balance', icon: Wallet, tone: 'rose', awaiting: 'Merchants' },
        ],
      },
      { type: 'awaiting', title: 'Merchant applications', subtitle: 'Review and approve new merchants.', module: 'Merchants', shape: 'rows', span: 2 },
      { type: 'awaiting', title: 'Merchants by region', module: 'Merchants', shape: 'ring' },
    ],
  },

  procurement: {
    eyebrow: 'OPERATIONS',
    title: 'Procurement',
    subtitle:
      'Suppliers, requisitions and purchase orders, from need to approved purchase.',
    widgets: [
      {
        type: 'kpis',
        items: [
          { label: 'Suppliers', icon: Handshake, tone: 'violet', metric: 'suppliers', hint: 'Active' },
          { label: 'Open requisitions', icon: ClipboardList, tone: 'amber', awaiting: 'Procurement' },
          { label: 'Purchase orders', icon: FileText, tone: 'blue', metric: 'purchaseOrders' },
          { label: 'Awaiting receipt', icon: Truck, tone: 'teal', metric: 'purchaseOrdersAwaitingReceipt' },
        ],
      },
      {
        type: 'pipeline',
        title: 'Procure to pay',
        steps: [
          { label: 'Requisition', detail: 'A department asks for goods.', awaiting: 'Procurement' },
          { label: 'Approval', detail: 'Management approves.', metric: 'purchaseOrdersAwaitingApproval' },
          { label: 'Purchase order', detail: 'An official order is issued.', metric: 'purchaseOrders' },
          { label: 'Goods receipt', detail: 'The warehouse verifies.', metric: 'purchaseOrdersAwaitingReceipt' },
        ],
        span: 3,
      },
      { type: 'table', title: 'Purchase orders', subtitle: 'Every order raised, with its status.', table: 'purchaseOrders', limit: 10, span: 2 },
      { type: 'bars', title: 'Spend by supplier', subtitle: 'Value of purchase orders raised.', bars: 'spendBySupplier', tone: 'violet', format: 'naira' },
    ],
  },

  deliveries: {
    eyebrow: 'OPERATIONS',
    title: 'Deliveries',
    subtitle:
      'One integrated delivery service using registered on-demand drivers and riders.',
    widgets: [
      {
        type: 'kpis',
        items: [
          { label: 'In progress', icon: Truck, tone: 'blue', awaiting: 'Delivery' },
          { label: 'Waiting for a driver', icon: Navigation, tone: 'amber', awaiting: 'Delivery' },
          { label: 'Delivered today', icon: Boxes, tone: 'emerald', awaiting: 'Delivery' },
          { label: 'Available drivers', icon: Users, tone: 'violet', awaiting: 'Delivery' },
        ],
      },
      { type: 'awaiting', title: 'Live deliveries', subtitle: 'Assignment, acceptance and tracking.', module: 'Delivery', shape: 'rows', span: 2 },
      { type: 'awaiting', title: 'On-time rate', module: 'Delivery', shape: 'ring' },
    ],
  },

  payments: {
    eyebrow: 'FINANCE',
    title: 'Payments',
    subtitle:
      'Every payment is verified with the bank. A transfer screenshot is never enough.',
    widgets: [
      {
        type: 'kpis',
        items: [
          { label: 'Verified today', icon: CreditCard, tone: 'emerald', metric: 'paymentsVerifiedToday' },
          { label: 'Pending', icon: Activity, tone: 'amber', metric: 'unmatchedPayments', hint: 'Waiting to be matched' },
          { label: 'Failed', icon: ShieldCheck, tone: 'rose', awaiting: 'Payments' },
          { label: 'Refunds', icon: Wallet, tone: 'violet', awaiting: 'Payments' },
        ],
      },
      { type: 'table', title: 'Payments to match', subtitle: 'Bank transfers received but not yet matched to a sale.', table: 'unmatchedPayments', limit: 10, span: 2 },
      { type: 'awaiting', title: 'Payments by channel', module: 'Payments', shape: 'ring' },
    ],
  },

  accounting: {
    eyebrow: 'FINANCE',
    title: 'Accounting',
    subtitle: 'The day’s money in and out, across every branch.',
    widgets: [
      {
        type: 'kpis',
        items: [
          { label: 'Money in', icon: Wallet, tone: 'emerald', metric: 'salesValueToday', format: 'naira', hint: 'Paid sales today' },
          { label: 'Money out', icon: CreditCard, tone: 'rose', awaiting: 'Accounting' },
          { label: 'Receivables', icon: FileText, tone: 'amber', awaiting: 'Accounting' },
          { label: 'Payables', icon: Handshake, tone: 'violet', metric: 'approvedInvoiceValue', format: 'naira', hint: 'Approved supplier invoices' },
        ],
      },
      { type: 'awaiting', title: 'Money in and out', module: 'Accounting', shape: 'line', span: 2 },
      { type: 'awaiting', title: 'Expense mix', module: 'Accounting', shape: 'ring' },
      { type: 'awaiting', title: 'Ledger', subtitle: 'Posted entries, newest first.', module: 'Accounting', shape: 'rows', span: 3 },
    ],
  },

  reconciliation: {
    eyebrow: 'FINANCE',
    title: 'Reconciliation',
    subtitle:
      'Each branch’s reported sales checked against the bank, one day at a time.',
    widgets: [
      { type: 'pipeline', title: 'Daily branch reconciliation', steps: RECON_STEPS, span: 3 },
      { type: 'awaiting', title: 'Branches by status', module: 'Finance', shape: 'columns', span: 2 },
      { type: 'awaiting', title: 'Reconciled', module: 'Finance', shape: 'ring' },
      { type: 'awaiting', title: 'Differences to investigate', module: 'Finance', shape: 'rows', span: 3 },
    ],
  },

  reports: {
    eyebrow: 'FINANCE',
    title: 'Financial reports',
    subtitle: 'Reports across all branches and the accounting department.',
    widgets: [
      {
        type: 'kpis',
        items: [
          { label: 'Revenue', icon: Wallet, tone: 'emerald', awaiting: 'Accounting' },
          { label: 'Gross margin', icon: Scale, tone: 'teal', awaiting: 'Accounting' },
          { label: 'Outstanding balances', icon: FileText, tone: 'amber', awaiting: 'Accounting' },
          { label: 'Supplier liabilities', icon: Handshake, tone: 'violet', awaiting: 'Accounting' },
        ],
      },
      { type: 'awaiting', title: 'Profit by branch', module: 'Accounting', shape: 'columns', span: 2 },
      { type: 'awaiting', title: 'Reports', subtitle: 'Profit and loss, balance sheet, branch profitability.', module: 'Accounting', shape: 'rows' },
    ],
  },

  handovers: {
    eyebrow: 'PEOPLE & GOVERNANCE',
    title: 'Activity & handovers',
    subtitle:
      'When a staff member leaves or moves, stock and duties are counted and accepted by the person taking over.',
    widgets: [
      {
        type: 'pipeline',
        title: 'How a handover works',
        steps: [
          { label: 'Initiated', detail: 'A handover is opened for the outgoing person.', awaiting: 'Handover' },
          { label: 'Counted', detail: 'Stock and items are counted together.', awaiting: 'Handover' },
          { label: 'Accepted', detail: 'The incoming person accepts the count.', awaiting: 'Handover' },
          { label: 'Reviewed', detail: 'A manager reviews any discrepancy.', awaiting: 'Handover' },
        ],
        span: 3,
      },
      { type: 'awaiting', title: 'Open handovers', module: 'Handover', shape: 'rows', span: 2 },
      { type: 'feed', title: 'Staff and location activity', categories: ['STAFF', 'LOCATIONS'] },
    ],
  },

  complaints: {
    eyebrow: 'CUSTOMER CARE',
    title: 'Complaints & cases',
    subtitle: 'Every customer issue, from first contact to resolution.',
    widgets: [
      {
        type: 'kpis',
        items: [
          { label: 'Open', icon: MessagesSquare, tone: 'rose', awaiting: 'Support' },
          { label: 'Waiting for reply', icon: Activity, tone: 'amber', awaiting: 'Support' },
          { label: 'Resolved today', icon: ShieldCheck, tone: 'emerald', awaiting: 'Support' },
          { label: 'Escalated', icon: Users, tone: 'violet', awaiting: 'Support' },
        ],
      },
      { type: 'awaiting', title: 'Case queue', module: 'Support', shape: 'rows', span: 2 },
      { type: 'awaiting', title: 'By type', module: 'Support', shape: 'ring' },
    ],
  },

  'my-orders': {
    eyebrow: 'MY SALES',
    title: 'My orders',
    subtitle: 'Orders you recorded, and where each one stands.',
    widgets: [
      {
        type: 'kpis',
        items: [
          { label: 'Today', icon: ShoppingCart, tone: 'emerald', metric: 'salesOrdersToday' },
          { label: 'Awaiting payment', icon: CreditCard, tone: 'amber', metric: 'salesOrdersAwaitingPayment' },
          { label: 'Ready to dispatch', icon: Truck, tone: 'blue', metric: 'salesOrdersAwaitingRelease' },
          { label: 'Value', icon: Wallet, tone: 'teal', awaiting: 'Sales' },
        ],
      },
      { type: 'table', title: 'My orders', subtitle: 'Newest first, with payment and release status.', table: 'recentSales', limit: 10, span: 2 },
      { type: 'table', title: 'Price list', table: 'priceList', limit: 5, link: { label: 'Full price list', path: '/dashboard/price-list' } },
    ],
  },

  'my-deliveries': {
    eyebrow: 'RIDER DESK',
    title: 'My deliveries',
    subtitle: 'Jobs assigned to you, with pick-up, route and proof of delivery.',
    widgets: [
      {
        type: 'pipeline',
        title: 'Current job',
        steps: [
          { label: 'Accept', detail: 'Take the job or pass it on.', awaiting: 'Delivery' },
          { label: 'Pick up', detail: 'Collect and confirm the goods.', awaiting: 'Delivery' },
          { label: 'On the way', detail: 'Follow the route.', awaiting: 'Delivery' },
          { label: 'Delivered', detail: 'Capture proof of delivery.', awaiting: 'Delivery' },
        ],
        span: 3,
      },
      { type: 'awaiting', title: 'Today’s jobs', module: 'Delivery', shape: 'rows', span: 2 },
      { type: 'awaiting', title: 'Route', module: 'Delivery', shape: 'line' },
    ],
  },
}
