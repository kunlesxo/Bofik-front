import {
  Boxes,
  Building2,
  CreditCard,
  FileText,
  Handshake,
  Layers,
  MapPin,
  MessagesSquare,
  Navigation,
  Package,
  ShieldCheck,
  ShoppingCart,
  Tags,
  Truck,
  Users,
  Wallet,
  Warehouse,
} from 'lucide-react'

import type { LinkSpec } from '../dashboards/shared/spec'
import type { ModulePageSpec } from './specs'

const RECON = [
  { label: 'Sales reps report', detail: 'Daily sales and supporting transactions.', awaiting: 'Sales' },
  { label: 'Branch manager verifies', detail: 'The branch confirms its own figures.', awaiting: 'Sales' },
  { label: 'Accountant checks the bank', detail: 'Deposits matched independently.', awaiting: 'Payments' },
  { label: 'Finance manager reviews', detail: 'Open differences investigated.', awaiting: 'Finance' },
]

const BUYING = [
  { label: 'Requisition', detail: 'A department asks for goods.', awaiting: 'Procurement' },
  { label: 'Approval', detail: 'Management approves the purchase.', awaiting: 'Procurement' },
  { label: 'Purchase order', detail: 'An order goes to the supplier.', awaiting: 'Procurement' },
  { label: 'Goods receipt', detail: 'The warehouse verifies delivery.', awaiting: 'Procurement' },
]

const GM_LINKS: LinkSpec[] = [
  { label: 'Operations', path: '/dashboard/operations', icon: MapPin, hint: 'Locations, transfers, exceptions' },
  { label: 'Warehouses', path: '/dashboard/warehouses', icon: Warehouse, hint: 'Bulk storage sites' },
  { label: 'Inventory', path: '/dashboard/inventory', icon: Boxes, hint: 'Units across all locations' },
  { label: 'Stock transfers', path: '/dashboard/transfers', icon: Truck, hint: 'Movements between locations' },
  { label: 'Sales & orders', path: '/dashboard/sales', icon: ShoppingCart, hint: 'Commercial performance' },
  { label: 'Customers', path: '/dashboard/customers', icon: Users, hint: 'Wholesale accounts' },
  { label: 'Goods & brands', path: '/dashboard/brands', icon: Tags, hint: 'What Bofik supplies' },
  { label: 'Financial reports', path: '/dashboard/reports', icon: FileText, hint: 'Company results' },
  { label: 'Staff & departments', path: '/dashboard/staff', icon: ShieldCheck, hint: 'People and roles' },
]

export const OVERVIEWS: Record<string, ModulePageSpec> = {
  // ------------------------------------------------------------
  'Owner / Director': {
    eyebrow: 'EXECUTIVE OVERVIEW',
    title: 'The whole company at a glance',
    subtitle:
      'Inventory, products and branches across every location, with orders, payments and transactions beside them.',
    widgets: [
      { type: 'scope' },
      {
        type: 'kpis',
        items: [
          { label: 'Units across the company', icon: Boxes, tone: 'teal', metric: 'unitsOnHand', hint: 'Every warehouse and branch' },
          { label: 'Products', icon: Package, tone: 'amber', metric: 'products' },
          { label: 'Branches', icon: Building2, tone: 'blue', metric: 'branches' },
          { label: 'Stock lines', icon: Layers, tone: 'violet', metric: 'stockLines', hint: 'Products with stock' },
        ],
      },
      { type: 'bars', title: 'Inventory overview', subtitle: 'Units on hand in every warehouse and branch', bars: 'stockByLocation', tone: 'teal', span: 2, empty: 'No stock has been recorded yet.' },
      { type: 'ring', title: 'Product overview', subtitle: 'Share of the catalogue in use', ring: 'productsActive', tone: 'amber' },
      { type: 'table', title: 'Every product, across every location', subtitle: 'Total units and where they are held', table: 'stockByProduct', limit: 10, span: 3, link: { label: 'Full inventory', path: '/dashboard/inventory' } },
      { type: 'table', title: 'Branch overview', subtitle: 'Each branch and who runs it', table: 'locations', locationType: 'BRANCH', limit: 8, span: 2, link: { label: 'Manage branches', path: '/dashboard/branches' } },
      { type: 'bars', title: 'Products by brand', bars: 'productsByBrand', tone: 'violet' },
      { type: 'awaiting', title: 'Orders', subtitle: 'Walk-in and online, all branches', module: 'Orders', shape: 'rows' },
      { type: 'awaiting', title: 'Payments', subtitle: 'Verified against the bank', module: 'Payments', shape: 'ring' },
      { type: 'awaiting', title: 'Transactions', subtitle: 'Money in and out', module: 'Accounting', shape: 'line' },
    ],
  },

  // ------------------------------------------------------------
  'General Manager': {
    eyebrow: 'GENERAL MANAGER OVERVIEW',
    title: 'Everything within your remit',
    subtitle:
      'The departments you oversee, the locations and people inside them, and exactly what your role is allowed to read.',
    widgets: [
      { type: 'scope' },
      {
        type: 'kpis',
        items: [
          { label: 'Locations', icon: MapPin, tone: 'teal', metric: 'locations' },
          { label: 'Active staff', icon: Users, tone: 'violet', metric: 'staffActive' },
          { label: 'Open transfers', icon: Truck, tone: 'amber', metric: 'transfersOpen' },
          { label: 'Customers', icon: Handshake, tone: 'blue', metric: 'customers' },
        ],
      },
      { type: 'links', title: 'Your departments', subtitle: 'Everything you can open from here.', items: GM_LINKS, span: 3 },
      { type: 'table', title: 'Locations you oversee', table: 'locations', limit: 6, span: 2, link: { label: 'Operations', path: '/dashboard/operations' } },
      { type: 'bars', title: 'People by department', bars: 'staffByDepartment', tone: 'violet' },
      { type: 'table', title: 'People', subtitle: 'Staff across the company', table: 'staff', limit: 6, span: 2, link: { label: 'All staff', path: '/dashboard/staff' } },
      { type: 'ring', title: 'Workforce active', ring: 'staffActive', tone: 'violet' },
      { type: 'awaiting', title: 'Company sales', subtitle: 'All branches combined', module: 'Sales', shape: 'columns', span: 3 },
    ],
  },

  // ------------------------------------------------------------
  'Operations Manager': {
    eyebrow: 'OPERATIONS OVERVIEW',
    title: 'Locations and inventory',
    subtitle:
      'Every location in the network and the stock each one holds, side by side.',
    widgets: [
      { type: 'scope' },
      {
        type: 'kpis',
        items: [
          { label: 'Warehouses', icon: Warehouse, tone: 'blue', metric: 'warehouses' },
          { label: 'Branches', icon: Building2, tone: 'teal', metric: 'branches' },
          { label: 'Stock lines', icon: Layers, tone: 'violet', metric: 'stockLines' },
          { label: 'Units on hand', icon: Boxes, tone: 'amber', metric: 'unitsOnHand' },
        ],
      },
      { type: 'table', title: 'The network', subtitle: 'Head office, warehouses and branches', table: 'locations', limit: 12, span: 2 },
      { type: 'bars', title: 'Locations by type', bars: 'locationsByType', tone: 'blue' },
      { type: 'bars', title: 'Stock held at each location', subtitle: 'Units on hand', bars: 'stockByLocation', tone: 'teal', span: 2, empty: 'No stock has been recorded yet.' },
      { type: 'ring', title: 'Transfers completed', ring: 'transferCompletion', tone: 'emerald' },
      { type: 'table', title: 'Inventory by product', table: 'stockByProduct', limit: 10, span: 3, link: { label: 'Inventory', path: '/dashboard/inventory' } },
    ],
  },

  // ------------------------------------------------------------
  'Warehouse Manager': {
    eyebrow: 'WAREHOUSE OVERVIEW',
    title: 'Your stock position',
    subtitle: 'What your warehouse holds, and what is moving in and out.',
    widgets: [
      { type: 'scope' },
      {
        type: 'kpis',
        items: [
          { label: 'Stock lines', icon: Layers, tone: 'teal', metric: 'stockLines' },
          { label: 'Units on hand', icon: Boxes, tone: 'blue', metric: 'unitsOnHand' },
          { label: 'Open transfers', icon: Truck, tone: 'amber', metric: 'transfersOpen' },
          { label: 'Needs review', icon: ShieldCheck, tone: 'rose', metric: 'transfersAttention' },
        ],
      },
      { type: 'table', title: 'Warehouses you can see', table: 'locations', locationType: 'WAREHOUSE', limit: 6, span: 2 },
      { type: 'bars', title: 'Stock by location', bars: 'stockByLocation', tone: 'teal' },
      { type: 'table', title: 'Stock by product', table: 'stockByProduct', limit: 12, span: 3, link: { label: 'Inventory', path: '/dashboard/inventory' } },
      { type: 'table', title: 'Transfers in and out', table: 'transfers', limit: 6, span: 3, link: { label: 'All transfers', path: '/dashboard/transfers' } },
    ],
  },

  // ------------------------------------------------------------
  'Inventory Manager': {
    eyebrow: 'INVENTORY OVERVIEW',
    title: 'Every unit, everywhere',
    subtitle:
      'The full stock picture across warehouses and branches, by product, brand and location.',
    widgets: [
      { type: 'scope' },
      {
        type: 'kpis',
        items: [
          { label: 'Units on hand', icon: Boxes, tone: 'teal', metric: 'unitsOnHand' },
          { label: 'Stock lines', icon: Layers, tone: 'blue', metric: 'stockLines' },
          { label: 'Products', icon: Package, tone: 'amber', metric: 'products' },
          { label: 'Brands', icon: Tags, tone: 'violet', metric: 'brands' },
        ],
      },
      { type: 'table', title: 'Stock by product', subtitle: 'Total units and where they sit', table: 'stockByProduct', limit: 15, span: 2, link: { label: 'Inventory', path: '/dashboard/inventory' } },
      { type: 'bars', title: 'Stock by location', bars: 'stockByLocation', tone: 'teal', empty: 'No stock has been recorded yet.' },
      { type: 'bars', title: 'Products by brand', bars: 'productsByBrand', tone: 'violet' },
      { type: 'bars', title: 'Locations by type', bars: 'locationsByType', tone: 'blue' },
      { type: 'ring', title: 'Catalogue in use', ring: 'productsActive', tone: 'amber' },
    ],
  },

  // ------------------------------------------------------------
  'Stock Officer': {
    eyebrow: 'STOCK OVERVIEW',
    title: 'What is on your shelves',
    subtitle: 'The products you hold and the transfers waiting for you.',
    widgets: [
      { type: 'scope' },
      {
        type: 'kpis',
        items: [
          { label: 'Units on hand', icon: Boxes, tone: 'teal', metric: 'unitsOnHand' },
          { label: 'Stock lines', icon: Layers, tone: 'blue', metric: 'stockLines' },
          { label: 'Open transfers', icon: Truck, tone: 'amber', metric: 'transfersOpen' },
        ],
      },
      { type: 'table', title: 'Your stock, product by product', table: 'stockByProduct', limit: 10, span: 2, link: { label: 'Inventory', path: '/dashboard/inventory' } },
      { type: 'bars', title: 'Where your stock sits', bars: 'stockByLocation', tone: 'teal' },
      { type: 'table', title: 'Transfers to handle', table: 'transfers', limit: 6, span: 3, link: { label: 'All transfers', path: '/dashboard/transfers' } },
    ],
  },

  // ------------------------------------------------------------
  'Finance Manager': {
    eyebrow: 'FINANCE OVERVIEW',
    title: 'The money picture',
    subtitle:
      'Revenue, collections, what the company owes and how well each day reconciles.',
    widgets: [
      { type: 'scope' },
      {
        type: 'kpis',
        items: [
          { label: 'Revenue', icon: Wallet, tone: 'emerald', awaiting: 'Accounting' },
          { label: 'Collections', icon: CreditCard, tone: 'teal', awaiting: 'Payments' },
          { label: 'Receivables', icon: FileText, tone: 'amber', awaiting: 'Accounting' },
          { label: 'Payables', icon: Handshake, tone: 'violet', awaiting: 'Procurement' },
        ],
      },
      { type: 'awaiting', title: 'Revenue by branch', module: 'Accounting', shape: 'columns', span: 2 },
      { type: 'awaiting', title: 'Collection rate', module: 'Payments', shape: 'ring' },
      { type: 'pipeline', title: 'How each day is verified', steps: RECON, span: 3 },
      { type: 'awaiting', title: 'Supplier payables', module: 'Procurement', shape: 'rows', span: 2 },
      { type: 'feed', title: 'Price changes affecting invoices', categories: ['PRODUCTS'] },
    ],
  },

  // ------------------------------------------------------------
  Accountant: {
    eyebrow: 'ACCOUNTS OVERVIEW',
    title: 'Ledger and reconciliation status',
    subtitle: 'Where today’s entries and matches stand.',
    widgets: [
      { type: 'scope' },
      {
        type: 'kpis',
        items: [
          { label: 'Entries posted', icon: Wallet, tone: 'emerald', awaiting: 'Accounting' },
          { label: 'Payments matched', icon: CreditCard, tone: 'teal', awaiting: 'Payments' },
          { label: 'Open differences', icon: ShieldCheck, tone: 'rose', awaiting: 'Finance' },
        ],
      },
      { type: 'pipeline', title: 'Reconciliation steps', steps: RECON, span: 3 },
      { type: 'awaiting', title: 'The day’s ledger', module: 'Accounting', shape: 'rows', span: 2 },
      { type: 'awaiting', title: 'Matched vs open', module: 'Finance', shape: 'ring' },
    ],
  },

  // ------------------------------------------------------------
  'Branch Manager': {
    eyebrow: 'BRANCH OVERVIEW',
    title: 'Your branch position',
    subtitle: 'Sales, stock and incoming goods for the branch you run.',
    widgets: [
      { type: 'scope' },
      {
        type: 'kpis',
        items: [
          { label: 'Units on hand', icon: Boxes, tone: 'teal', metric: 'unitsOnHand' },
          { label: 'Stock lines', icon: Layers, tone: 'blue', metric: 'stockLines' },
          { label: 'Incoming transfers', icon: Truck, tone: 'amber', metric: 'transfersOpen' },
          { label: 'Customers', icon: Users, tone: 'violet', metric: 'customers' },
        ],
      },
      { type: 'table', title: 'Your branch', table: 'locations', locationType: 'BRANCH', limit: 4, span: 2 },
      { type: 'bars', title: 'Stock by location', bars: 'stockByLocation', tone: 'teal' },
      { type: 'table', title: 'Stock by product', table: 'stockByProduct', limit: 10, span: 2, link: { label: 'Inventory', path: '/dashboard/inventory' } },
      { type: 'ring', title: 'Transfers received', ring: 'transferCompletion', tone: 'emerald' },
      { type: 'awaiting', title: 'Branch sales', module: 'Sales', shape: 'columns', span: 3 },
    ],
  },

  // ------------------------------------------------------------
  'Sales Manager': {
    eyebrow: 'SALES OVERVIEW',
    title: 'Customers, catalogue and pricing',
    subtitle: 'What the team can sell, to whom, and at what price.',
    widgets: [
      { type: 'scope' },
      {
        type: 'kpis',
        items: [
          { label: 'Customers', icon: Users, tone: 'violet', metric: 'customers' },
          { label: 'Active products', icon: Package, tone: 'amber', metric: 'productsActive' },
          { label: 'Brands', icon: Tags, tone: 'teal', metric: 'brands' },
          { label: 'Sales value', icon: Wallet, tone: 'emerald', awaiting: 'Sales' },
        ],
      },
      { type: 'table', title: 'Wholesale price list', table: 'priceList', limit: 10, span: 2, link: { label: 'Full price list', path: '/dashboard/price-list' } },
      { type: 'bars', title: 'Products by brand', bars: 'productsByBrand', tone: 'violet' },
      { type: 'awaiting', title: 'Sales by rep', module: 'Sales', shape: 'rows', span: 2 },
      { type: 'awaiting', title: 'Orders by status', module: 'Orders', shape: 'ring' },
    ],
  },

  // ------------------------------------------------------------
  'Sales Officer': {
    eyebrow: 'MY SALES OVERVIEW',
    title: 'What you can sell',
    subtitle: 'Current prices and brands, so every quote is right.',
    widgets: [
      { type: 'scope' },
      {
        type: 'kpis',
        items: [
          { label: 'Products available', icon: Package, tone: 'amber', metric: 'productsActive' },
          { label: 'Brands', icon: Tags, tone: 'teal', metric: 'brands' },
          { label: 'Customers', icon: Users, tone: 'violet', metric: 'customers' },
          { label: 'My orders', icon: ShoppingCart, tone: 'emerald', awaiting: 'Orders' },
        ],
      },
      { type: 'table', title: 'Wholesale and retail prices', table: 'priceList', limit: 12, span: 2, link: { label: 'Full price list', path: '/dashboard/price-list' } },
      { type: 'bars', title: 'Brands you carry', bars: 'productsByBrand', tone: 'violet' },
      { type: 'feed', title: 'Recent price changes', categories: ['PRODUCTS'], span: 3 },
    ],
  },

  // ------------------------------------------------------------
  'Customer Service Manager': {
    eyebrow: 'CUSTOMER CARE OVERVIEW',
    title: 'Customers and service quality',
    subtitle: 'The accounts you look after and how well they are served.',
    widgets: [
      { type: 'scope' },
      {
        type: 'kpis',
        items: [
          { label: 'Customers', icon: Users, tone: 'violet', metric: 'customers' },
          { label: 'Open cases', icon: MessagesSquare, tone: 'rose', awaiting: 'Support' },
          { label: 'Satisfaction', icon: ShieldCheck, tone: 'emerald', awaiting: 'Support' },
        ],
      },
      { type: 'awaiting', title: 'Cases over time', module: 'Support', shape: 'line', span: 2 },
      { type: 'awaiting', title: 'Case types', module: 'Support', shape: 'ring' },
      { type: 'feed', title: 'Company changes to brief the team on', span: 3 },
    ],
  },

  // ------------------------------------------------------------
  'Customer Service Officer': {
    eyebrow: 'SUPPORT OVERVIEW',
    title: 'Your customers and cases',
    subtitle: 'Who you are helping and what is waiting on you.',
    widgets: [
      { type: 'scope' },
      {
        type: 'kpis',
        items: [
          { label: 'Customers', icon: Users, tone: 'violet', metric: 'customers' },
          { label: 'My cases', icon: MessagesSquare, tone: 'rose', awaiting: 'Support' },
          { label: 'Waiting for reply', icon: ShieldCheck, tone: 'amber', awaiting: 'Support' },
        ],
      },
      { type: 'awaiting', title: 'My case history', module: 'Support', shape: 'rows', span: 3 },
    ],
  },

  // ------------------------------------------------------------
  'Procurement Officer': {
    eyebrow: 'PROCUREMENT OVERVIEW',
    title: 'Catalogue, brands and the buying cycle',
    subtitle: 'What Bofik carries, where stock sits, and how purchases flow.',
    widgets: [
      { type: 'scope' },
      {
        type: 'kpis',
        items: [
          { label: 'Active products', icon: Package, tone: 'amber', metric: 'productsActive' },
          { label: 'Brands', icon: Tags, tone: 'violet', metric: 'brands' },
          { label: 'Units on hand', icon: Boxes, tone: 'teal', metric: 'unitsOnHand' },
          { label: 'Open purchase orders', icon: FileText, tone: 'blue', awaiting: 'Procurement' },
        ],
      },
      { type: 'pipeline', title: 'The buying cycle', steps: BUYING, span: 3 },
      { type: 'table', title: 'Catalogue and prices', table: 'priceList', limit: 8, span: 2, link: { label: 'Catalogue', path: '/dashboard/products' } },
      { type: 'bars', title: 'Where stock sits', bars: 'stockByLocation', tone: 'teal', empty: 'No stock has been recorded yet.' },
      { type: 'awaiting', title: 'Spend by supplier', module: 'Procurement', shape: 'ring', span: 3 },
    ],
  },

  // ------------------------------------------------------------
  'Driver / Rider': {
    eyebrow: 'RIDER OVERVIEW',
    title: 'Your jobs and earnings',
    subtitle: 'Deliveries completed, what you have earned and how you are rated.',
    widgets: [
      { type: 'scope' },
      {
        type: 'kpis',
        items: [
          { label: 'Deliveries this week', icon: Navigation, tone: 'blue', awaiting: 'Delivery' },
          { label: 'Earnings this week', icon: Wallet, tone: 'amber', awaiting: 'Delivery' },
          { label: 'Rating', icon: ShieldCheck, tone: 'emerald', awaiting: 'Delivery' },
        ],
      },
      { type: 'awaiting', title: 'Delivery history', module: 'Delivery', shape: 'rows', span: 2 },
      { type: 'awaiting', title: 'Earnings', module: 'Delivery', shape: 'line' },
    ],
  },
}
