import { Fragment, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import type { InventoryBalance, InventoryLocationType } from '../api/inventory'
import type { ProductUnitCode } from '../api/products'
import {
  formatQuantity,
  sumByUnit,
  toNumber,
  unitMapFrom,
} from '../dashboards/shared/metrics'
import {
  useDepartmentData,
  type SourceStatus,
} from '../dashboards/shared/useDepartmentData'
import {
  MetricCard,
  NoticeBanner,
  PageHeader,
  type MetricState,
  Panel,
} from '../dashboards/shared/ui'

type UnitFilter = 'ALL' | ProductUnitCode

const UNIT_FILTERS: { value: UnitFilter; label: string }[] = [
  { value: 'ALL', label: 'All units' },
  { value: 'CARTON', label: 'Cartons' },
  { value: 'BAG', label: 'Bags' },
]

const UNIT_NAMES: Record<ProductUnitCode, string> = {
  CARTON: 'Carton',
  BAG: 'Bag',
}

const LOCATION_TYPES: Record<InventoryLocationType, string> = {
  HEAD_OFFICE: 'Head office',
  WAREHOUSE: 'Warehouse',
  BRANCH: 'Branch',
}

interface ProductGroup {
  productId: string
  name: string
  sku: string
  unit: ProductUnitCode | null
  lines: InventoryBalance[]
  onHand: number
  reserved: number
  available: number
}

// Totals are only meaningful when every source they depend on has loaded.
function combineStatus(
  ...statuses: (SourceStatus | undefined)[]
): SourceStatus | undefined {
  if (statuses.includes('denied')) return 'denied'
  if (statuses.includes('failed')) return 'failed'
  if (statuses.every((status) => status === 'ready')) return 'ready'

  return undefined
}

function tileState(status: SourceStatus | undefined, value: string): MetricState {
  if (status === 'ready') return { kind: 'value', value }
  if (status === 'denied') return { kind: 'denied' }
  if (status === 'failed') return { kind: 'failed' }

  return { kind: 'pending' }
}

function StockTable({ groups }: { groups: ProductGroup[] }) {
  return (
    <div className="overflow-x-auto">
      <table className="min-w-full divide-y divide-slate-200 text-sm">
        <thead className="bg-slate-50 text-left text-[11px] font-semibold uppercase tracking-wide text-slate-500">
          <tr>
            <th scope="col" className="px-4 py-3">
              Product
            </th>
            <th scope="col" className="px-4 py-3">
              Location
            </th>
            <th scope="col" className="px-4 py-3 text-right">
              On hand
            </th>
            <th scope="col" className="px-4 py-3 text-right">
              Reserved
            </th>
            <th scope="col" className="px-4 py-3 text-right">
              Available
            </th>
          </tr>
        </thead>

        <tbody className="divide-y divide-slate-100">
          {groups.map((group) => (
            <Fragment key={group.productId}>
              <tr className="bg-slate-50/70">
                <td className="px-4 py-3">
                  <Link
                    to={`/dashboard/inventory/products/${group.productId}`}
                    className="font-semibold text-[#173447] hover:text-teal-700"
                  >
                    {group.name}
                  </Link>
                  <span className="ml-2 text-xs text-slate-500">
                    {group.sku}
                  </span>
                </td>

                <td className="px-4 py-3 text-xs text-slate-500">
                  {group.lines.length}{' '}
                  {group.lines.length === 1 ? 'location' : 'locations'} ·{' '}
                  {group.unit ? UNIT_NAMES[group.unit] : 'Unit not set'}
                </td>

                <td className="px-4 py-3 text-right font-semibold tabular-nums text-[#173447]">
                  {formatQuantity(group.onHand)}
                </td>

                <td className="px-4 py-3 text-right tabular-nums text-slate-600">
                  {formatQuantity(group.reserved)}
                </td>

                <td className="px-4 py-3 text-right font-semibold tabular-nums text-teal-800">
                  {formatQuantity(group.available)}
                </td>
              </tr>

              {group.lines.map((line) => (
                <tr key={line.id}>
                  <td className="px-4 py-2.5" />

                  <td className="px-4 py-2.5 text-slate-700">
                    {line.location_name}{' '}
                    <span className="text-xs text-slate-400">
                      ({line.location_code})
                    </span>
                    <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
                      {LOCATION_TYPES[line.location_type]}
                    </span>
                  </td>

                  <td className="px-4 py-2.5 text-right tabular-nums text-slate-700">
                    {formatQuantity(toNumber(line.quantity_on_hand))}
                  </td>

                  <td className="px-4 py-2.5 text-right tabular-nums text-slate-500">
                    {formatQuantity(toNumber(line.reserved_quantity))}
                  </td>

                  <td className="px-4 py-2.5 text-right tabular-nums text-teal-800">
                    {formatQuantity(toNumber(line.available_quantity))}
                  </td>
                </tr>
              ))}
            </Fragment>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// A search matches the start of a word in the name or SKU, or part of the
// SKU. Plain substring matching would make "old" match "Gold".
function matchesSearch(line: InventoryBalance, query: string): boolean {
  const words = `${line.product_name} ${line.product_sku}`
    .toLowerCase()
    .split(/[\s-]+/)
    .filter(Boolean)
  const sku = line.product_sku.toLowerCase()

  return query
    .split(/\s+/)
    .filter(Boolean)
    .every(
      (part) =>
        sku.includes(part) || words.some((word) => word.startsWith(part)),
    )
}

function StockBody({
  status,
  balanceCount,
  groups,
}: {
  status: SourceStatus | undefined
  balanceCount: number
  groups: ProductGroup[]
}) {
  if (status === undefined) {
    return <p className="text-sm text-slate-500">Loading stock…</p>
  }

  if (status === 'denied') {
    return (
      <NoticeBanner tone="warn">
        Your role cannot view stock balances.
      </NoticeBanner>
    )
  }

  if (status === 'failed') {
    return (
      <NoticeBanner tone="warn">
        Stock could not be loaded. Use Refresh to try again.
      </NoticeBanner>
    )
  }

  if (groups.length === 0) {
    return (
      <p className="text-sm text-slate-500">
        {balanceCount === 0
          ? 'No stock balances exist yet. They appear here once stock is recorded.'
          : 'No stock matches these filters.'}
      </p>
    )
  }

  return <StockTable groups={groups} />
}

export default function UnitTrackingPage() {
  const { data, statuses, reload } = useDepartmentData([
    'balances',
    'products',
  ])

  const [unitFilter, setUnitFilter] = useState<UnitFilter>('ALL')
  const [locationFilter, setLocationFilter] = useState('ALL')
  const [search, setSearch] = useState('')

  const units = useMemo(() => unitMapFrom(data.products), [data.products])

  const locations = useMemo(() => {
    const labels = new Map<string, string>()

    for (const line of data.balances ?? []) {
      if (!labels.has(line.location)) {
        labels.set(
          line.location,
          `${line.location_name} (${line.location_code})`,
        )
      }
    }

    return [...labels.entries()].sort((a, b) => a[1].localeCompare(b[1]))
  }, [data.balances])

  const lines = useMemo(() => {
    const query = search.trim().toLowerCase()

    return (data.balances ?? []).filter((line) => {
      if (unitFilter !== 'ALL' && units.get(line.product) !== unitFilter) {
        return false
      }

      if (locationFilter !== 'ALL' && line.location !== locationFilter) {
        return false
      }

      if (query && !matchesSearch(line, query)) {
        return false
      }

      return true
    })
  }, [data.balances, units, unitFilter, locationFilter, search])

  const onHand = useMemo(
    () => sumByUnit(lines, units, 'quantity_on_hand'),
    [lines, units],
  )

  const available = useMemo(
    () => sumByUnit(lines, units, 'available_quantity'),
    [lines, units],
  )

  const groups = useMemo(() => {
    const byProduct = new Map<string, ProductGroup>()

    for (const line of lines) {
      let group = byProduct.get(line.product)

      if (!group) {
        group = {
          productId: line.product,
          name: line.product_name,
          sku: line.product_sku,
          unit: units.get(line.product) ?? null,
          lines: [],
          onHand: 0,
          reserved: 0,
          available: 0,
        }

        byProduct.set(line.product, group)
      }

      group.lines.push(line)
      group.onHand += toNumber(line.quantity_on_hand)
      group.reserved += toNumber(line.reserved_quantity)
      group.available += toNumber(line.available_quantity)
    }

    return [...byProduct.values()].sort((a, b) => a.name.localeCompare(b.name))
  }, [lines, units])

  const tileStatus = combineStatus(statuses.balances, statuses.products)

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Inventory"
        title="Unit tracking"
        description="Stock counted in cartons and bags, by product and location. Only locations your role can access appear here."
        action={
          <button
            type="button"
            onClick={reload}
            className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            Refresh
          </button>
        }
      />

      {statuses.products !== undefined && statuses.products !== 'ready' && (
        <NoticeBanner tone="warn">
          Product units could not be loaded, so cartons and bags cannot be
          separated reliably.
        </NoticeBanner>
      )}

      <section
        aria-label="Totals"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        <MetricCard
          label="Cartons on hand"
          note="Matches the filters below"
          state={tileState(tileStatus, formatQuantity(onHand.CARTON))}
        />
        <MetricCard
          label="Bags on hand"
          note="Matches the filters below"
          state={tileState(tileStatus, formatQuantity(onHand.BAG))}
        />
        <MetricCard
          label="Cartons available"
          note="On hand less reserved stock"
          state={tileState(tileStatus, formatQuantity(available.CARTON))}
        />
        <MetricCard
          label="Bags available"
          note="On hand less reserved stock"
          state={tileState(tileStatus, formatQuantity(available.BAG))}
        />
      </section>

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div
          role="group"
          aria-label="Unit"
          className="inline-flex w-fit rounded-lg border border-slate-200 bg-white p-1 shadow-sm"
        >
          {UNIT_FILTERS.map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={unitFilter === option.value}
              onClick={() => setUnitFilter(option.value)}
              className={`rounded-md px-3.5 py-1.5 text-sm font-medium transition ${
                unitFilter === option.value
                  ? 'bg-[#173447] text-white'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <select
            aria-label="Location"
            value={locationFilter}
            onChange={(event) => setLocationFilter(event.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 shadow-sm"
          >
            <option value="ALL">All locations</option>
            {locations.map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>

          <input
            type="search"
            aria-label="Search products"
            placeholder="Search by name or SKU"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 shadow-sm outline-none focus:border-teal-600 sm:w-64"
          />
        </div>
      </div>

      <Panel
        title="Stock by product and location"
        description="Each product is counted in one base unit, either carton or bag. Cartons and bags are never added together, and conversion between them is not modelled yet."
      >
        <StockBody
          status={statuses.balances}
          balanceCount={(data.balances ?? []).length}
          groups={groups}
        />
      </Panel>
    </div>
  )
}
