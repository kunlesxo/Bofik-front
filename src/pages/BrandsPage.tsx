import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronDown, Package } from 'lucide-react'

import type { Product } from '../api/products'
import type { UnitCode } from '../api/unitcodes'
import { useSources } from '../data/useSources'
import { formatNaira, formatNumber } from '../ui/format'
import { Badge, EmptyNote, PageHeader, Skeleton } from '../ui/kit'

type Tone = 'emerald' | 'amber' | 'slate'

const PLACE_TYPE: Record<string, string> = {
  HEAD_OFFICE: 'Head office',
  WAREHOUSE: 'Warehouse',
  BRANCH: 'Branch',
}

const STATUS: Record<string, { label: string; tone: Tone }> = {
  OPEN: { label: 'Open', tone: 'emerald' },
  STOPPED: { label: 'Sales stopped', tone: 'amber' },
  CLOSED: { label: 'Sold out', tone: 'slate' },
}

const byPlaceThenCode = (a: UnitCode, b: UnitCode) =>
  a.location.name.localeCompare(b.location.name) || a.code.localeCompare(b.code)

function initialsOf(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join('')
}

// A logo or product photo when one exists; otherwise a plain tile, never a decorative gradient.
function Thumb({ src, label, icon }: { src?: string | null; label: string; icon?: 'package' }) {
  if (src) {
    return <img src={src} alt="" className="h-10 w-10 shrink-0 rounded-lg border border-slate-200 bg-white object-contain" />
  }
  return (
    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg border border-slate-200 bg-slate-100 text-xs font-bold text-slate-600">
      {icon === 'package' ? <Package size={16} className="text-slate-400" /> : initialsOf(label)}
    </span>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="px-5 py-4">
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="mt-1 text-xl font-semibold tabular-nums text-slate-900">{value}</dd>
    </div>
  )
}

function CodeTable({ codes, placeType }: { codes: UnitCode[]; placeType: Map<string, string> }) {
  if (codes.length === 0) {
    return <p className="mt-2 text-xs text-slate-500">No unit codes yet.</p>
  }

  return (
    <div className="mt-2 overflow-x-auto rounded-lg border border-slate-200 bg-white">
      <table className="w-full min-w-[640px] text-left text-[13px]">
        <thead className="bg-slate-50 text-xs text-slate-500">
          <tr>
            <th className="px-3 py-2 font-medium">Unit code</th>
            <th className="px-3 py-2 font-medium">Purchase order</th>
            <th className="px-3 py-2 font-medium">Where</th>
            <th className="px-3 py-2 font-medium">Status</th>
            <th className="px-3 py-2 text-right font-medium">Received</th>
            <th className="px-3 py-2 text-right font-medium">Sold</th>
            <th className="px-3 py-2 text-right font-medium">Available</th>
            <th className="px-3 py-2 text-right font-medium">Price</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {codes.map((c) => {
            const status = STATUS[c.status] ?? { label: c.status, tone: 'slate' as Tone }
            const sold = c.quantity_received - c.quantity_remaining
            return (
              <tr key={c.id} className="hover:bg-slate-50/70">
                <td className="px-3 py-2.5">
                  <Link to={`/dashboard/unit-codes/${c.id}`} className="font-mono text-xs font-semibold text-teal-700 hover:underline">
                    {c.code}
                  </Link>
                </td>
                <td className="px-3 py-2.5 font-mono text-xs text-slate-700">{c.purchase?.reference ?? '—'}</td>
                <td className="px-3 py-2.5 text-slate-700">
                  {c.location.name}
                  <span className="ml-2 text-xs text-slate-400">{placeType.get(String(c.location.id)) ?? ''}</span>
                </td>
                <td className="px-3 py-2.5">
                  <Badge tone={status.tone}>{status.label}</Badge>
                </td>
                <td className="px-3 py-2.5 text-right tabular-nums">{formatNumber(c.quantity_received)}</td>
                <td className="px-3 py-2.5 text-right tabular-nums">{formatNumber(sold)}</td>
                <td className="px-3 py-2.5 text-right font-semibold tabular-nums text-slate-900">
                  {formatNumber(c.available_quantity)}
                </td>
                <td className="px-3 py-2.5 text-right tabular-nums">{formatNaira(c.price)}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

export default function BrandsPage() {
  const snapshot = useSources(['brands', 'products', 'unitCodes', 'locations'])
  const [query, setQuery] = useState('')
  const [openBrandId, setOpenBrandId] = useState<number | null>(null)

  const brands = snapshot.brands
  const products = snapshot.products
  const codes = snapshot.unitCodes
  const places = snapshot.locations

  const loading = [brands, products, codes, places].some((s) => s === undefined || s.status === 'loading')

  const placeType = useMemo(() => {
    const map = new Map<string, string>()
    if (places?.status === 'ready') {
      places.data.forEach((l) => map.set(String(l.id), PLACE_TYPE[l.location_type] ?? l.location_type))
    }
    return map
  }, [places])

  const totals = useMemo(() => {
    const list = codes?.status === 'ready' ? codes.data : []
    const open = list.filter((c) => c.status === 'OPEN')
    return {
      brands: brands?.status === 'ready' ? brands.data.length : 0,
      products: products?.status === 'ready' ? products.data.length : 0,
      openCodes: open.length,
      available: open.reduce((sum, c) => sum + c.available_quantity, 0),
    }
  }, [brands, products, codes])

  const rows = useMemo(() => {
    if (brands?.status !== 'ready') return []

    const productList = products?.status === 'ready' ? products.data : []
    const codeList = codes?.status === 'ready' ? codes.data : []
    const needle = query.trim().toLowerCase()

    const codesByProduct = new Map<string, UnitCode[]>()
    for (const c of codeList) {
      const list = codesByProduct.get(c.product.id) ?? []
      list.push(c)
      codesByProduct.set(c.product.id, list)
    }

    return brands.data
      .map((brand) => {
        const lines = productList
          .filter((p: Product) => p.brand === brand.id)
          .sort((a, b) => a.name.localeCompare(b.name))
          .map((product) => ({
            product,
            codes: [...(codesByProduct.get(product.id) ?? [])].sort(byPlaceThenCode),
          }))

        const all = lines.flatMap((line) => line.codes)
        const open = all.filter((c) => c.status === 'OPEN')

        return {
          brand,
          lines,
          openCount: open.length,
          available: open.reduce((sum, c) => sum + c.available_quantity, 0),
          placeCount: new Set(open.map((c) => String(c.location.id))).size,
        }
      })
      .filter(
        (row) =>
          !needle ||
          row.brand.name.toLowerCase().includes(needle) ||
          row.brand.code.toLowerCase().includes(needle) ||
          row.lines.some((line) => line.product.name.toLowerCase().includes(needle)),
      )
      .sort((a, b) => a.brand.name.localeCompare(b.brand.name))
  }, [brands, products, codes, query])

  return (
    <div className="space-y-6">
      <PageHeader title="Goods & brands" />

      <dl className="grid grid-cols-2 divide-x divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white md:grid-cols-4 md:divide-y-0">
        <Stat label="Brands" value={formatNumber(totals.brands)} />
        <Stat label="Products" value={formatNumber(totals.products)} />
        <Stat label="Open unit codes" value={formatNumber(totals.openCodes)} />
        <Stat label="Units available" value={formatNumber(totals.available)} />
      </dl>

      <label className="flex h-11 max-w-md items-center rounded-xl border border-slate-200 bg-white px-4 focus-within:border-teal-600 focus-within:ring-2 focus-within:ring-teal-600/15">
        <span className="sr-only">Search brands and products</span>
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search brands or products"
          className="w-full bg-transparent text-[13px] outline-none placeholder:text-slate-400"
        />
      </label>

      {loading ? (
        <div className="space-y-2">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-16 rounded-xl" />
          ))}
        </div>
      ) : brands?.status !== 'ready' ? (
        <EmptyNote text="Brands are not available for your role." />
      ) : rows.length === 0 ? (
        <EmptyNote text={query ? 'No brand or product matches your search.' : 'No brands yet.'} />
      ) : (
        <ul className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 bg-white">
          {rows.map((row) => {
            const open = openBrandId === row.brand.id
            return (
              <li key={row.brand.id}>
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => setOpenBrandId(open ? null : row.brand.id)}
                  className="flex w-full items-center gap-4 px-5 py-3.5 text-left transition-colors hover:bg-slate-50"
                >
                  <Thumb src={row.brand.logo} label={row.brand.name} />

                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="truncate font-semibold text-slate-900">{row.brand.name}</span>
                      {!row.brand.is_active && <Badge tone="slate">Inactive</Badge>}
                    </span>
                    <span className="mt-0.5 block text-xs text-slate-500">
                      <span className="font-mono">{row.brand.code}</span>
                      <span className="sm:hidden">
                        {' · '}
                        {formatNumber(row.lines.length)} products · {formatNumber(row.openCount)} open codes
                      </span>
                    </span>
                  </span>

                  <span className="hidden shrink-0 items-center gap-8 text-right tabular-nums sm:flex">
                    <span>
                      <span className="block text-sm font-semibold text-slate-900">{formatNumber(row.lines.length)}</span>
                      <span className="text-xs text-slate-500">Products</span>
                    </span>
                    <span>
                      <span className="block text-sm font-semibold text-slate-900">{formatNumber(row.openCount)}</span>
                      <span className="text-xs text-slate-500">Open codes</span>
                    </span>
                    <span>
                      <span className="block text-sm font-semibold text-slate-900">{formatNumber(row.available)}</span>
                      <span className="text-xs text-slate-500">Available</span>
                    </span>
                    <span>
                      <span className="block text-sm font-semibold text-slate-900">{formatNumber(row.placeCount)}</span>
                      <span className="text-xs text-slate-500">Locations</span>
                    </span>
                  </span>

                  <ChevronDown size={16} className={`shrink-0 text-slate-400 transition ${open ? 'rotate-180' : ''}`} />
                </button>

                {open && (
                  <div className="space-y-6 border-t border-slate-200 bg-slate-50/60 px-5 py-5">
                    {row.lines.length === 0 ? (
                      <p className="text-sm text-slate-500">No products under this brand yet.</p>
                    ) : (
                      row.lines.map(({ product, codes: productCodes }) => (
                        <section key={product.id}>
                          <div className="flex items-center gap-3">
                            <Thumb src={product.image} label={product.name} icon="package" />
                            <div className="min-w-0 flex-1">
                              <p className="truncate font-semibold text-slate-900">{product.name}</p>
                              <p className="text-xs text-slate-500">
                                <span className="font-mono">{product.sku}</span>
                                {product.wholesale_price && <> · Wholesale {formatNaira(product.wholesale_price)}</>}
                              </p>
                            </div>
                          </div>
                          <CodeTable codes={productCodes} placeType={placeType} />
                        </section>
                      ))
                    )}
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
