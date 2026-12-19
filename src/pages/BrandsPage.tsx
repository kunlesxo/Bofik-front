import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Package, Search, Tags } from 'lucide-react'

import { useSources } from '../data/useSources'
import AnimatedNumber from '../ui/AnimatedNumber'
import { formatNaira } from '../ui/format'
import {
  Badge,
  BarRows,
  EmptyNote,
  PageHeader,
  Panel,
  Skeleton,
} from '../ui/kit'
import { stagger } from '../ui/stagger'

const PALETTE = [
  'from-teal-500 to-emerald-600',
  'from-sky-500 to-blue-600',
  'from-amber-500 to-orange-600',
  'from-violet-500 to-purple-600',
  'from-rose-500 to-pink-600',
  'from-cyan-500 to-teal-600',
]

function colourFor(name: string) {
  let hash = 0

  for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) >>> 0

  return PALETTE[hash % PALETTE.length]
}

export default function BrandsPage() {
  const snapshot = useSources(['brands', 'products'])
  const [query, setQuery] = useState('')

  const brands = snapshot.brands
  const products = snapshot.products
  const loading =
    brands === undefined ||
    products === undefined ||
    brands.status === 'loading' ||
    products.status === 'loading'

  const cards = useMemo(() => {
    if (brands?.status !== 'ready') return []

    const list = products?.status === 'ready' ? products.data : []
    const needle = query.trim().toLowerCase()

    return brands.data
      .filter(
        (b) =>
          !needle ||
          b.name.toLowerCase().includes(needle) ||
          b.code.toLowerCase().includes(needle),
      )
      .map((brand) => {
        const own = list.filter((p) => p.brand === brand.id)
        const prices = own
          .map((p) => Number(p.wholesale_price))
          .filter((n) => Number.isFinite(n) && n > 0)

        return {
          brand,
          products: own,
          from: prices.length ? Math.min(...prices) : null,
        }
      })
      .sort((a, b) => b.products.length - a.products.length)
  }, [brands, products, query])

  const barRows = cards
    .filter((c) => c.products.length > 0)
    .slice(0, 8)
    .map((c) => ({ label: c.brand.name, value: c.products.length }))

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="CATALOGUE"
        title="Goods & brands"
        subtitle="The brands Bofik supplies and the products under each one."
        action={
          <Link
            to="/dashboard/products"
            className="bf-press group inline-flex items-center gap-2 rounded-xl bg-[var(--surface-sidebar)] px-4 py-2.5 text-[12px] font-bold text-white transition hover:bg-[var(--surface-primary-hover)]"
          >
            Manage catalogue
            <ArrowRight
              size={14}
              className="transition group-hover:translate-x-1"
            />
          </Link>
        }
      />

      <div className="bf-rise flex h-11 max-w-md items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 transition focus-within:border-teal-500 focus-within:ring-2 focus-within:ring-teal-500/10">
        <Search size={16} className="text-slate-400" />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search brands"
          className="w-full bg-transparent text-[13px] outline-none placeholder:text-slate-400"
        />
      </div>

      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-52 rounded-2xl" />
          ))}
        </div>
      ) : brands?.status !== 'ready' ? (
        <EmptyNote text="Brands are not available for your role." />
      ) : cards.length === 0 ? (
        <EmptyNote
          text={
            query
              ? 'No brand matches your search.'
              : 'No brands yet. Add the first brand in the product catalogue.'
          }
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="grid gap-5 sm:grid-cols-2 lg:col-span-2">
            {cards.map(({ brand, products: own, from }, index) => (
              <article
                key={brand.id}
                style={stagger(index)}
                className="bf-rise bf-lift overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm"
              >
                <div
                  className={`relative bg-gradient-to-br ${colourFor(brand.name)} p-5 text-white`}
                >
                  <div className="bf-drift pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-white/15 blur-xl" />

                  <div className="relative flex items-start justify-between">
                    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/20 text-lg font-black backdrop-blur">
                      {brand.name.charAt(0).toUpperCase()}
                    </span>

                    <Badge tone={brand.is_active ? 'emerald' : 'slate'}>
                      {brand.is_active ? 'Active' : 'Inactive'}
                    </Badge>
                  </div>

                  <h2 className="relative mt-4 text-lg font-extrabold tracking-tight">
                    {brand.name}
                  </h2>
                  <p className="relative text-[11px] text-white/75">
                    {brand.code}
                  </p>
                </div>

                <div className="p-5">
                  <div className="flex items-end justify-between">
                    <div>
                      <p className="text-3xl font-extrabold text-[var(--surface-ink)]">
                        <AnimatedNumber value={own.length} />
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {own.length === 1 ? 'product' : 'products'}
                      </p>
                    </div>

                    {from !== null && (
                      <div className="text-right">
                        <p className="text-[10px] uppercase tracking-wide text-slate-400">
                          From
                        </p>
                        <p className="text-[13px] font-bold text-slate-700">
                          {formatNaira(from)}
                        </p>
                      </div>
                    )}
                  </div>

                  {own.length > 0 && (
                    <ul className="mt-4 space-y-1.5 border-t border-slate-100 pt-4">
                      {own.slice(0, 3).map((product) => (
                        <li
                          key={product.id}
                          className="flex items-center gap-2 text-[11px] text-slate-500"
                        >
                          <Package size={12} className="shrink-0 text-slate-300" />
                          <span className="truncate">{product.name}</span>
                        </li>
                      ))}
                      {own.length > 3 && (
                        <li className="pl-5 text-[10px] text-slate-400">
                          and {own.length - 3} more
                        </li>
                      )}
                    </ul>
                  )}
                </div>
              </article>
            ))}
          </div>

          <Panel
            title="Products by brand"
            subtitle="Which brands carry the most lines"
            className="h-fit"
          >
            <BarRows
              rows={barRows}
              tone="violet"
              empty="Products appear here once they are added to a brand."
            />

            <div className="mt-5 flex items-center gap-2 rounded-xl bg-slate-50 px-3.5 py-3 text-[11px] text-slate-500">
              <Tags size={14} className="text-teal-700" />
              {brands.data.length} brands in the catalogue
            </div>
          </Panel>
        </div>
      )}
    </div>
  )
}
