import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import { useProcurement } from './ProcurementFrame'
import { BUTTON_SECONDARY, CARD, INPUT, RAISE_ROLES } from './shared'

export default function ProductsPage() {
  const { products, purchases, orders, suppliers, profile } = useProcurement()
  const [search, setSearch] = useState('')
  const [supplierId, setSupplierId] = useState('')
  const canRaise = RAISE_ROLES.includes(profile.primary_role)

  // Suppliers each product has been bought from or ordered from (cancelled orders excluded).
  const suppliersByProduct = useMemo(() => {
    const byProduct = new Map<string, Map<string, string>>()
    const add = (productId: string, supplier: { id: string; name: string }) => {
      const bySupplier = byProduct.get(productId) ?? new Map<string, string>()
      bySupplier.set(supplier.id, supplier.name)
      byProduct.set(productId, bySupplier)
    }
    for (const purchase of purchases) add(purchase.product.id, purchase.supplier)
    for (const order of orders) {
      if (order.status === 'CANCELLED') continue
      for (const line of order.lines) add(line.product_id, order.supplier)
    }
    return byProduct
  }, [purchases, orders])

  const selectedSupplier = suppliers.find((supplier) => supplier.id === supplierId) ?? null

  const visible = useMemo(() => {
    const query = search.trim().toLowerCase()
    return products
      .filter((product) => !supplierId || suppliersByProduct.get(product.id)?.has(supplierId))
      .filter((product) => {
        if (!query) return true
        return [product.name, product.sku, product.brand_name ?? '', product.category_name ?? ''].some((text) =>
          text.toLowerCase().includes(query),
        )
      })
      .sort((a, b) => a.name.localeCompare(b.name))
  }, [products, search, supplierId, suppliersByProduct])

  // Raise-order link that carries the product and/or supplier into the New order page.
  function raiseLink(productId?: string) {
    const params = new URLSearchParams()
    if (productId) params.set('product', productId)
    if (supplierId) params.set('supplier', supplierId)
    const query = params.toString()
    return `/dashboard/purchase-orders/new${query ? `?${query}` : ''}`
  }

  return (
    <section className={CARD}>
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-slate-200 px-5 py-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">Products</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Raise an order from any product. Filter by supplier to see what they have supplied.
          </p>
        </div>
        <p className="text-xs text-slate-500">
          {visible.length} of {products.length} {products.length === 1 ? 'product' : 'products'}
        </p>
      </div>

      <div className="grid gap-3 border-b border-slate-200 px-5 py-4 md:grid-cols-[1fr_16rem]">
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search by name, SKU, brand or category"
          aria-label="Search products"
          className={INPUT}
        />
        <select
          aria-label="Filter by supplier"
          value={supplierId}
          onChange={(event) => setSupplierId(event.target.value)}
          className={INPUT}
        >
          <option value="">All suppliers</option>
          {suppliers
            .filter((supplier) => supplier.is_active)
            .map((supplier) => (
              <option key={supplier.id} value={supplier.id}>
                {supplier.name}
              </option>
            ))}
        </select>
      </div>

      {selectedSupplier && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-5 py-3 text-sm text-slate-600">
          <p>
            <span className="font-medium text-slate-900">{visible.length}</span>{' '}
            {visible.length === 1 ? 'product' : 'products'} supplied by {selectedSupplier.name}
          </p>
          {canRaise && (
            <Link to={raiseLink()} className={BUTTON_SECONDARY}>
              Raise order from {selectedSupplier.name}
            </Link>
          )}
        </div>
      )}

      {products.length === 0 ? (
        <p className="px-5 py-12 text-center text-sm text-slate-500">No products in the catalogue yet.</p>
      ) : visible.length === 0 ? (
        <p className="px-5 py-12 text-center text-sm text-slate-500">
          {selectedSupplier
            ? `No products have been supplied by ${selectedSupplier.name} yet.`
            : 'No products match your search.'}
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[52rem] text-sm">
            <thead className="text-left text-xs text-slate-500">
              <tr>
                <th className="px-5 py-2.5 font-medium">Product</th>
                <th className="px-3 py-2.5 font-medium">Brand</th>
                <th className="px-3 py-2.5 font-medium">Category</th>
                <th className="px-3 py-2.5 font-medium">Base unit</th>
                <th className="px-3 py-2.5 font-medium">Suppliers</th>
                <th className="px-5 py-2.5 text-right font-medium">Order</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visible.map((product) => {
                const boughtFrom = Array.from(suppliersByProduct.get(product.id)?.values() ?? []).join(', ')
                return (
                  <tr key={product.id}>
                    <td className="px-5 py-3">
                      <p className="font-medium text-slate-900">{product.name}</p>
                      <p className="font-mono text-xs text-slate-500">{product.sku}</p>
                    </td>
                    <td className="px-3 py-3 text-slate-700">{product.brand_name ?? '—'}</td>
                    <td className="px-3 py-3 text-slate-700">{product.category_name ?? '—'}</td>
                    <td className="px-3 py-3 text-slate-700">{product.base_unit_name}</td>
                    <td className="px-3 py-3 text-slate-600">{boughtFrom || 'No orders or purchases yet'}</td>
                    <td className="px-5 py-3 text-right">
                      {canRaise &&
                        (product.status === 'ACTIVE' ? (
                          <Link to={raiseLink(product.id)} className="text-sm font-medium text-teal-700 hover:underline">
                            Raise order
                          </Link>
                        ) : (
                          <span className="text-xs text-slate-500">{product.status.toLowerCase()}</span>
                        ))}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}
