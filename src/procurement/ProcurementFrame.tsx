import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { Link, useLocation } from 'react-router-dom'

import { getLocations, type OrganizationalLocation } from '../api/locations'
import { getInvoices, getOrders, type InvoiceRecord, type PurchaseOrderRecord } from '../api/procurement'
import { getProducts, getProductUnits, type Product, type ProductUnit } from '../api/products'
import { getMyStaffProfile, type StaffProfile } from '../api/profile'
import { getSuppliers, getPurchases, type Purchase, type Supplier } from '../api/purchases'
import { errorText, RAISE_ROLES } from './shared'

export interface ProcurementData {
  profile: StaffProfile
  orders: PurchaseOrderRecord[]
  invoices: InvoiceRecord[]
  suppliers: Supplier[]
  purchases: Purchase[]
  products: Product[]
  units: ProductUnit[]
  locations: OrganizationalLocation[]
  reload: () => Promise<void>
}

const ProcurementContext = createContext<ProcurementData | null>(null)

export function useProcurement(): ProcurementData {
  const value = useContext(ProcurementContext)
  if (!value) throw new Error('useProcurement must be used inside ProcurementFrame.')
  return value
}

const TABS = [
  { label: 'Orders', path: '/dashboard/purchase-orders' },
  { label: 'Invoices', path: '/dashboard/purchase-orders/invoices' },
  { label: 'Products', path: '/dashboard/procurement/products' },
  { label: 'Purchases & prices', path: '/dashboard/procurement' },
  { label: 'Suppliers', path: '/dashboard/procurement/suppliers' },
]

type Loaded = Omit<ProcurementData, 'reload'>

function Metric({ label, value, emphasis }: { label: string; value: number; emphasis: boolean }) {
  return (
    <div className="bg-white px-5 py-4">
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className={`mt-1 text-xl font-semibold tabular-nums ${emphasis && value > 0 ? 'text-amber-700' : 'text-slate-900'}`}>
        {value}
      </dd>
    </div>
  )
}

export function ProcurementFrame({ children }: { children: ReactNode }) {
  const [loaded, setLoaded] = useState<Loaded | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [problems, setProblems] = useState<string[]>([])
  const location = useLocation()

  const reload = useCallback(async () => {
    const [orders, invoices, suppliers, purchases] = await Promise.all([
      getOrders().catch(() => [] as PurchaseOrderRecord[]),
      getInvoices().catch(() => [] as InvoiceRecord[]),
      getSuppliers().catch(() => [] as Supplier[]),
      getPurchases().catch(() => [] as Purchase[]),
    ])
    setLoaded((previous) => (previous ? { ...previous, orders, invoices, suppliers, purchases } : previous))
  }, [])

  useEffect(() => {
    let cancelled = false

    async function start() {
      const found: string[] = []

      async function list<T>(name: string, call: () => Promise<T>, fallback: T): Promise<T> {
        try {
          return await call()
        } catch (err) {
          found.push(`${name}: ${errorText(err)}`)
          return fallback
        }
      }

      try {
        const [profile, orders, invoices, suppliers, purchases, products, units, locations] = await Promise.all([
          getMyStaffProfile(),
          list('Orders', getOrders, [] as PurchaseOrderRecord[]),
          list('Invoices', getInvoices, [] as InvoiceRecord[]),
          list('Suppliers', getSuppliers, [] as Supplier[]),
          list('Purchases', getPurchases, [] as Purchase[]),
          list('Products', getProducts, [] as Product[]),
          list('Units', getProductUnits, [] as ProductUnit[]),
          list('Locations', getLocations, [] as OrganizationalLocation[]),
        ])
        if (cancelled) return
        setLoaded({ profile, orders, invoices, suppliers, purchases, products, units, locations })
        setProblems(found)
      } catch (err) {
        if (!cancelled) setError(errorText(err))
      }
    }

    void start()
    return () => {
      cancelled = true
    }
  }, [])

  if (error) {
    return <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>
  }
  if (!loaded) {
    return <div className="py-16 text-center text-sm text-slate-500">Loading procurement…</div>
  }

  const canRaise = RAISE_ROLES.includes(loaded.profile.primary_role)
  const summary = {
    awaitingApproval: loaded.orders.filter((o) => o.status === 'AWAITING_APPROVAL').length,
    awaitingReceipt: loaded.orders.filter((o) => o.status === 'APPROVED' || o.status === 'PARTLY_RECEIVED').length,
    invoicesToApprove: loaded.invoices.filter((i) => i.status === 'MATCHED').length,
    disputed: loaded.invoices.filter((i) => i.status === 'DISPUTED').length,
  }

  const path = location.pathname
  const activeTab = TABS.filter((t) => path === t.path || path.startsWith(`${t.path}/`)).sort(
    (a, b) => b.path.length - a.path.length,
  )[0]

  return (
    <ProcurementContext.Provider value={{ ...loaded, reload }}>
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Procurement</p>
            <h1 className="mt-1 text-2xl font-semibold text-slate-900">Purchasing</h1>
          </div>
          {canRaise && (
            <Link
              to="/dashboard/purchase-orders/new"
              className="rounded-md bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800"
            >
              New purchase order
            </Link>
          )}
        </header>

        {problems.length > 0 && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
            Some information could not be loaded. {problems.join(' · ')}
          </div>
        )}

        <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-slate-200 bg-slate-200 md:grid-cols-4">
          <Metric label="Awaiting approval" value={summary.awaitingApproval} emphasis />
          <Metric label="Awaiting receipt" value={summary.awaitingReceipt} emphasis={false} />
          <Metric label="Invoices to approve" value={summary.invoicesToApprove} emphasis />
          <Metric label="Disputed invoices" value={summary.disputed} emphasis />
        </dl>

        <nav className="flex gap-6 overflow-x-auto border-b border-slate-200" aria-label="Procurement sections">
          {TABS.map((tab) => {
            const active = tab === activeTab
            return (
              <Link
                key={tab.path}
                to={tab.path}
                aria-current={active ? 'page' : undefined}
                className={`-mb-px whitespace-nowrap border-b-2 pb-3 text-sm font-medium ${
                  active ? 'border-teal-700 text-slate-900' : 'border-transparent text-slate-500 hover:text-slate-800'
                }`}
              >
                {tab.label}
              </Link>
            )
          })}
        </nav>

        {children}
      </div>
    </ProcurementContext.Provider>
  )
}
