
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  AlertCircle,
  ArrowDownRight,
  ArrowLeft,
  ArrowUpRight,
  Boxes,
  Building2,
  History,
  Package,
  RefreshCw,
  Search,
  Warehouse,
} from 'lucide-react'

import { getProducts, type Product } from '../api/products'

// ------------------------------------------------------
// TYPES
// ------------------------------------------------------

type LocationType = 'WAREHOUSE' | 'BRANCH' | 'HEAD_OFFICE'

type InventoryBalance = {
  id: string
  product: string | number
  product_name: string
  product_sku: string
  location: string
  location_name: string
  location_code: string
  location_type: LocationType
  quantity_on_hand: string | number
  reserved_quantity: string | number
  available_quantity: string | number
  average_unit_cost?: string | number
}

type LocationTab =
  | 'ALL'
  | 'WAREHOUSE'
  | 'BRANCH'
  | 'HEAD_OFFICE'

type InventoryTotals = {
  onHand: number
  reserved: number
  available: number
}

type ApiErrorResponse = {
  detail?: string
  message?: string
  error?: string
}

// ------------------------------------------------------
// API CONFIGURATION
// ------------------------------------------------------

const API_BASE = (
  import.meta.env.VITE_API_BASE_URL ||
  'http://127.0.0.1:8000/api/v1/'
).replace(/\/?$/, '/')

function getAccessToken(): string | null {
  return (
    localStorage.getItem('bofik_access') ||
    sessionStorage.getItem('bofik_access')
  )
}

async function getProductBalances(
  productId: string,
): Promise<InventoryBalance[]> {
  const token = getAccessToken()

  if (!token) {
    throw new Error(
      'Your session has expired. Please sign in again.',
    )
  }

  const url = new URL('inventory/balances/', API_BASE)
  url.searchParams.set('product', productId)

  const response = await fetch(url.toString(), {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/json',
    },
  })

  if (response.status === 401) {
    throw new Error(
      'Your session has expired. Please sign in again.',
    )
  }

  if (response.status === 403) {
    throw new Error(
      'You do not have permission to view inventory balances.',
    )
  }

  if (!response.ok) {
    let message = 'Unable to load product inventory.'

    try {
      const body = (await response.json()) as ApiErrorResponse
      message = body.detail || body.message || body.error || message
    } catch {
      // Keep the default error message.
    }

    throw new Error(message)
  }

  const data: unknown = await response.json()

  if (Array.isArray(data)) {
    return data as InventoryBalance[]
  }

  if (
    data &&
    typeof data === 'object' &&
    'results' in data &&
    Array.isArray(data.results)
  ) {
    return data.results as InventoryBalance[]
  }

  return []
}

// ------------------------------------------------------
// HELPERS
// ------------------------------------------------------

function quantity(value: string | number | undefined): number {
  const parsed = Number(value ?? 0)

  return Number.isFinite(parsed) ? parsed : 0
}

function formatQuantity(value: number): string {
  return value.toLocaleString('en-NG', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 3,
  })
}

function getLocationLabel(type: LocationType): string {
  switch (type) {
    case 'WAREHOUSE':
      return 'Warehouse'
    case 'BRANCH':
      return 'Branch'
    case 'HEAD_OFFICE':
      return 'Head Office'
    default:
      return type
  }
}

// ------------------------------------------------------
// REUSABLE COMPONENTS
// ------------------------------------------------------

function MetricCard({
  label,
  value,
  description,
  icon: Icon,
}: {
  label: string
  value: string
  description: string
  icon: typeof Package
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-medium text-slate-500">
          {label}
        </p>

        <div className="rounded-lg bg-teal-50 p-2 text-teal-700">
          <Icon size={18} />
        </div>
      </div>

      <p className="mt-3 text-2xl font-bold tracking-tight text-slate-900">
        {value}
      </p>

      <p className="mt-1 text-[11px] leading-5 text-slate-400">
        {description}
      </p>
    </div>
  )
}

function EmptyState({
  title,
  description,
  icon: Icon = Boxes,
}: {
  title: string
  description: string
  icon?: typeof Package
}) {
  return (
    <div className="px-6 py-16 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
        <Icon size={27} />
      </div>

      <h3 className="mt-4 text-sm font-bold text-slate-800">
        {title}
      </h3>

      <p className="mx-auto mt-2 max-w-md text-xs leading-6 text-slate-500">
        {description}
      </p>
    </div>
  )
}

// ------------------------------------------------------
// MAIN PAGE
// ------------------------------------------------------

export default function ProductInventoryDetailsPage() {
  const { productId } = useParams<{ productId: string }>()

  const [product, setProduct] = useState<Product | null>(null)
  const [balances, setBalances] = useState<InventoryBalance[]>([])

  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')

  const [search, setSearch] = useState('')
  const [activeTab, setActiveTab] =
    useState<LocationTab>('ALL')

  // ----------------------------------------------------
  // LOAD PRODUCT AND INVENTORY
  // ----------------------------------------------------

  const loadData = useCallback(
    async (isRefresh = false) => {
      if (!productId) {
        setError('No product was selected.')
        setLoading(false)
        return
      }

      try {
        if (isRefresh) {
          setRefreshing(true)
        } else {
          setLoading(true)
        }

        setError('')

        const [products, stockBalances] = await Promise.all([
          getProducts(),
          getProductBalances(productId),
        ])

        const selectedProduct = products.find(
          (item) => String(item.id) === productId,
        )

        if (!selectedProduct) {
          setProduct(null)
          setBalances([])
          setError(
            'The selected product could not be found in the product catalogue.',
          )
          return
        }

        setProduct(selectedProduct)
        setBalances(stockBalances)
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'An unexpected error occurred while loading inventory.',
        )
      } finally {
        setLoading(false)
        setRefreshing(false)
      }
    },
    [productId],
  )

  useEffect(() => {
    void loadData()
  }, [loadData])

  // ----------------------------------------------------
  // CONSOLIDATED INVENTORY TOTALS
  // ----------------------------------------------------

  const totals = useMemo<InventoryTotals>(() => {
    return balances.reduce(
      (result, item) => ({
        onHand:
          result.onHand + quantity(item.quantity_on_hand),

        reserved:
          result.reserved + quantity(item.reserved_quantity),

        available:
          result.available + quantity(item.available_quantity),
      }),
      {
        onHand: 0,
        reserved: 0,
        available: 0,
      },
    )
  }, [balances])

  // ----------------------------------------------------
  // LOCATION FILTERING AND SEARCH
  // ----------------------------------------------------

  const filteredBalances = useMemo(() => {
    const term = search.trim().toLowerCase()

    return balances.filter((item) => {
      const matchesTab =
        activeTab === 'ALL' ||
        item.location_type === activeTab

      const matchesSearch =
        !term ||
        item.location_name.toLowerCase().includes(term) ||
        item.location_code.toLowerCase().includes(term)

      return matchesTab && matchesSearch
    })
  }, [balances, activeTab, search])

  const locationCounts = useMemo(() => {
    return {
      all: balances.length,

      warehouses: balances.filter(
        (item) => item.location_type === 'WAREHOUSE',
      ).length,

      branches: balances.filter(
        (item) => item.location_type === 'BRANCH',
      ).length,

      headOffice: balances.filter(
        (item) => item.location_type === 'HEAD_OFFICE',
      ).length,
    }
  }, [balances])

  // ----------------------------------------------------
  // LOADING STATE
  // ----------------------------------------------------

  if (loading) {
    return (
      <div className="flex min-h-80 items-center justify-center">
        <div className="text-center">
          <RefreshCw
            size={25}
            className="mx-auto animate-spin text-teal-700"
          />

          <p className="mt-3 text-xs font-medium text-slate-500">
            Loading product inventory...
          </p>
        </div>
      </div>
    )
  }

  // ----------------------------------------------------
  // PRODUCT NOT FOUND
  // ----------------------------------------------------

  if (!product) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-8 text-center">
        <AlertCircle
          size={32}
          className="mx-auto text-amber-600"
        />

        <h2 className="mt-3 font-bold text-slate-900">
          Product unavailable
        </h2>

        <p className="mt-2 text-sm text-slate-500">
          {error || 'The requested product could not be loaded.'}
        </p>

        <Link
          to="/dashboard/products"
          className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-teal-700 hover:text-teal-800"
        >
          <ArrowLeft size={15} />
          Return to Product Catalogue
        </Link>
      </div>
    )
  }

  // ----------------------------------------------------
  // PAGE
  // ----------------------------------------------------

  return (
    <div className="space-y-7">

      {/* PAGE HEADER */}

      <div>
        <Link
          to="/dashboard/products"
          className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 transition hover:text-teal-700"
        >
          <ArrowLeft size={15} />
          Product Catalogue
        </Link>

        <div className="mt-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="mb-2 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-teal-700">
              <Package size={14} />
              Inventory Department
            </div>

            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Product Inventory
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              View stock position and distribution across Bofik locations.
            </p>
          </div>

          <button
            type="button"
            onClick={() => void loadData(true)}
            disabled={refreshing}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw
              size={14}
              className={refreshing ? 'animate-spin' : ''}
            />
            {refreshing ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>
      </div>

      {/* ERROR MESSAGE */}

      {error && (
        <div className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle
            size={17}
            className="mt-0.5 shrink-0"
          />

          <div>
            <p className="font-semibold">
              Unable to complete the request
            </p>

            <p className="mt-1 text-xs leading-5">
              {error}
            </p>
          </div>
        </div>
      )}

      {/* PRODUCT INFORMATION */}

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
              <Package size={27} />
            </div>

            <div>
              <h2 className="text-lg font-bold text-slate-900">
                {product.name}
              </h2>

              <p className="mt-1 font-mono text-xs text-slate-500">
                SKU: {product.sku}
              </p>

              <p className="mt-1 text-xs text-slate-400">
                {product.barcode || 'No barcode registered'}
              </p>
            </div>
          </div>

          <span className="w-fit rounded-full bg-emerald-50 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wide text-emerald-700">
            {product.status}
          </span>
        </div>
      </section>

      {/* INVENTORY SUMMARY */}

      <section>
        <div className="mb-4 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-sm font-bold text-slate-900">
            Consolidated stock position
          </h2>

          <p className="text-[11px] text-slate-400">
            Based on locations accessible to your account
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <MetricCard
            label="Quantity on hand"
            value={formatQuantity(totals.onHand)}
            description="Physical stock recorded across accessible locations"
            icon={Boxes}
          />

          <MetricCard
            label="Reserved quantity"
            value={formatQuantity(totals.reserved)}
            description="Stock committed to outstanding requirements"
            icon={ArrowUpRight}
          />

          <MetricCard
            label="Available quantity"
            value={formatQuantity(totals.available)}
            description="Quantity on hand less reserved quantity"
            icon={ArrowDownRight}
          />
        </div>
      </section>

      {/* LOCATION STOCK DISTRIBUTION */}

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">

        <div className="border-b border-slate-100 p-5">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Stock by location
              </h2>

              <p className="mt-1 text-xs text-slate-500">
                Each warehouse and branch maintains its own stock balance.
              </p>
            </div>

            <div className="relative w-full lg:max-w-xs">
              <Search
                size={15}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />

              <input
                type="text"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search location..."
                className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-xs text-slate-700 outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-2 focus:ring-teal-100"
              />
            </div>
          </div>

          {/* LOCATION TABS */}

          <div className="mt-5 flex flex-wrap gap-2">
            {(
              [
                ['ALL', 'All locations', locationCounts.all],
                ['WAREHOUSE', 'Warehouses', locationCounts.warehouses],
                ['BRANCH', 'Branches', locationCounts.branches],
                ['HEAD_OFFICE', 'Head Office', locationCounts.headOffice],
              ] as const
            ).map(([value, label, count]) => (
              <button
                key={value}
                type="button"
                onClick={() => setActiveTab(value)}
                className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition ${
                  activeTab === value
                    ? 'bg-[#123447] text-white'
                    : 'border border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {label}

                <span
                  className={`rounded-md px-1.5 py-0.5 text-[10px] ${
                    activeTab === value
                      ? 'bg-white/15 text-white'
                      : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {count}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* NO BALANCE RECORDS */}

        {balances.length === 0 ? (
          <EmptyState
            title="No inventory recorded"
            description="No stock balance records exist for this product yet. Bofik can enter opening stock after physical stocktaking and verification have been completed."
          />
        ) : filteredBalances.length === 0 ? (
          <EmptyState
            title="No matching locations"
            description="There are no location balances matching your current search or selected location filter."
            icon={Search}
          />
        ) : (

          /* LOCATION TABLE */

          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left">
              <thead className="bg-slate-50">
                <tr className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="px-5 py-3">
                    Location
                  </th>

                  <th className="px-5 py-3">
                    Type
                  </th>

                  <th className="px-5 py-3 text-right">
                    On hand
                  </th>

                  <th className="px-5 py-3 text-right">
                    Reserved
                  </th>

                  <th className="px-5 py-3 text-right">
                    Available
                  </th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {filteredBalances.map((balance) => (
                  <tr
                    key={balance.id}
                    className="transition hover:bg-slate-50/70"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="rounded-lg bg-slate-100 p-2 text-slate-600">
                          {balance.location_type === 'WAREHOUSE' ? (
                            <Warehouse size={17} />
                          ) : (
                            <Building2 size={17} />
                          )}
                        </div>

                        <div>
                          <p className="text-xs font-semibold text-slate-800">
                            {balance.location_name}
                          </p>

                          <p className="mt-1 font-mono text-[10px] text-slate-400">
                            {balance.location_code}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4 text-xs text-slate-600">
                      {getLocationLabel(balance.location_type)}
                    </td>

                    <td className="px-5 py-4 text-right text-xs font-semibold tabular-nums text-slate-700">
                      {formatQuantity(
                        quantity(balance.quantity_on_hand),
                      )}
                    </td>

                    <td className="px-5 py-4 text-right text-xs tabular-nums text-slate-600">
                      {formatQuantity(
                        quantity(balance.reserved_quantity),
                      )}
                    </td>

                    <td className="px-5 py-4 text-right text-xs font-bold tabular-nums text-teal-700">
                      {formatQuantity(
                        quantity(balance.available_quantity),
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* TABLE FOOTER */}

        <div className="border-t border-slate-100 px-5 py-3">
          <p className="text-[10px] text-slate-400">
            Showing {filteredBalances.length} of {balances.length} location balances
          </p>
        </div>
      </section>

      {/* INVENTORY MOVEMENT HISTORY */}

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center gap-3 border-b border-slate-100 p-5">
          <div className="rounded-lg bg-slate-100 p-2 text-slate-600">
            <History size={18} />
          </div>

          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Inventory movement history
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              Permanent record of posted inventory transactions.
            </p>
          </div>
        </div>

        <EmptyState
          title="Movement history is not connected yet"
          description="The inventory ledger is designed to preserve every posted stock movement, including receipts, transfers, sales issues, returns and approved adjustments. This section will display those records when the read-only ledger API is connected."
          icon={History}
        />
      </section>

      {/* INVENTORY PREPARATION NOTICE */}

      {balances.length === 0 && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
          <AlertCircle
            size={18}
            className="mt-0.5 shrink-0 text-amber-700"
          />

          <div>
            <p className="text-xs font-bold text-amber-900">
              Opening inventory has not been entered
            </p>

            <p className="mt-1 text-[11px] leading-5 text-amber-800">
              Bofik is still preparing for physical stocktaking. No opening
              quantities are assumed or generated by this page. Inventory
              balances will appear after verified opening stock transactions
              are posted.
            </p>
          </div>
        </div>
      )}

    </div>
  )
}
