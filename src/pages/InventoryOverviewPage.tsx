import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Boxes, Layers, MapPin, Search } from 'lucide-react'

import { bars, isLoading, metric } from '../data/derive'
import { useSources } from '../data/useSources'
import { formatNumber } from '../ui/format'
import {
  BarRows,
  DataTable,
  EmptyNote,
  PageHeader,
  Panel,
  Skeleton,
  StatCard,
} from '../ui/kit'

interface Row {
  product: string
  name: string
  sku: string
  onHand: number
  available: number
  locations: number
}

export default function InventoryOverviewPage() {
  const snapshot = useSources(['balances', 'locations'])
  const [query, setQuery] = useState('')

  const loading = isLoading(snapshot, 'balances')

  const rows = useMemo<Row[]>(() => {
    if (snapshot.balances?.status !== 'ready') return []

    const byProduct = new Map<string, Row>()

    for (const b of snapshot.balances.data) {
      const key = String(b.product)
      const row = byProduct.get(key) ?? {
        product: key,
        name: b.product_name,
        sku: b.product_sku,
        onHand: 0,
        available: 0,
        locations: 0,
      }

      const onHand = Number(b.quantity_on_hand) || 0

      row.onHand += onHand
      row.available += Number(b.available_quantity) || 0
      if (onHand > 0) row.locations += 1

      byProduct.set(key, row)
    }

    const needle = query.trim().toLowerCase()

    return [...byProduct.values()]
      .filter(
        (r) =>
          !needle ||
          r.name.toLowerCase().includes(needle) ||
          r.sku.toLowerCase().includes(needle),
      )
      .sort((a, b) => b.onHand - a.onHand)
  }, [snapshot.balances, query])

  const locationsWithStock = useMemo(() => {
    if (snapshot.balances?.status !== 'ready') return null

    return new Set(
      snapshot.balances.data
        .filter((b) => Number(b.quantity_on_hand) > 0)
        .map((b) => b.location),
    ).size
  }, [snapshot.balances])

  const byLocation = bars('stockByLocation', snapshot)

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="INVENTORY"
        title="Inventory overview"
        subtitle="Every unit across the warehouses and branches you can see. Open a product to see where it is held."
        action={
          <Link
            to="/dashboard/transfers"
            className="bf-press group inline-flex items-center gap-2 rounded-xl bg-[var(--surface-sidebar)] px-4 py-2.5 text-[12px] font-bold text-white transition hover:bg-[var(--surface-primary-hover)]"
          >
            Stock transfers
            <ArrowRight
              size={14}
              className="transition group-hover:translate-x-1"
            />
          </Link>
        }
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          index={0}
          label="Stock lines"
          icon={Layers}
          tone="teal"
          loading={loading}
          value={metric('stockLines', snapshot)}
          hint="Products with stock"
        />
        <StatCard
          index={1}
          label="Units on hand"
          icon={Boxes}
          tone="blue"
          loading={loading}
          value={metric('unitsOnHand', snapshot)}
          hint="Cartons and bags"
        />
        <StatCard
          index={2}
          label="Locations holding stock"
          icon={MapPin}
          tone="amber"
          loading={loading}
          value={locationsWithStock}
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <Panel
          title="Products"
          subtitle="Total on hand across your locations"
          index={3}
          className="lg:col-span-2"
        >
          <div className="mb-4 flex h-10 max-w-sm items-center gap-3 rounded-lg border border-slate-200 bg-slate-50/60 px-3 transition focus-within:border-teal-500 focus-within:bg-white">
            <Search size={15} className="text-slate-400" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search by name or SKU"
              className="w-full bg-transparent text-[12px] outline-none placeholder:text-slate-400"
            />
          </div>

          {loading ? (
            <div className="space-y-3">
              {[0, 1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-10" />
              ))}
            </div>
          ) : snapshot.balances?.status !== 'ready' ? (
            <EmptyNote text="Inventory is not available for your role." />
          ) : (
            <DataTable
              rows={rows}
              rowKey={(r) => r.product}
              empty={
                query
                  ? 'No product matches your search.'
                  : 'No stock has been recorded at your locations yet. Stock appears here once it is received or transferred in.'
              }
              columns={[
                {
                  header: 'Product',
                  cell: (r) => (
                    <div>
                      <p className="font-semibold text-slate-800">
                        {r.name}
                      </p>
                      <p className="text-[10px] text-slate-400">{r.sku}</p>
                    </div>
                  ),
                },
                {
                  header: 'On hand',
                  className: 'text-right',
                  cell: (r) => formatNumber(r.onHand),
                },
                {
                  header: 'Available',
                  className: 'text-right',
                  cell: (r) => formatNumber(r.available),
                },
                {
                  header: 'Locations',
                  className: 'text-right',
                  cell: (r) => r.locations,
                },
                {
                  header: '',
                  className: 'text-right',
                  cell: (r) => (
                    <Link
                      to={`/dashboard/inventory/products/${r.product}`}
                      className="text-[11px] font-semibold text-teal-700 hover:text-teal-900"
                    >
                      Where is it?
                    </Link>
                  ),
                },
              ]}
            />
          )}
        </Panel>

        <Panel
          title="Stock by location"
          subtitle="Units on hand"
          index={4}
          className="h-fit"
        >
          {loading ? (
            <Skeleton className="h-40" />
          ) : (
            <BarRows
              rows={byLocation ?? []}
              tone="teal"
              empty="No stock has been recorded yet."
            />
          )}
        </Panel>
      </div>
    </div>
  )
}
