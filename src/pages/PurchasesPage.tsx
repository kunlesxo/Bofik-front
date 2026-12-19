import { useEffect, useState, type FormEvent } from 'react'
import { isAxiosError } from 'axios'

import {
  createSupplier,
  getPurchases,
  getSuppliers,
  recordPurchase,
  submitPrice,
  withdrawPrice,
  type Purchase,
  type Supplier,
} from '../api/purchases'

import {
  getBrands,
  getProducts,
  getProductUnits,
  type Brand,
  type Product,
  type ProductUnit,
} from '../api/products'

import { getMyStaffProfile } from '../api/profile'
import { Badge, DataTable, EmptyNote, PageHeader, Panel, type Column } from '../ui/kit'

const PROCUREMENT_ROLES = ['Procurement Officer', 'Owner / Director']
const PRICING_ROLES = ['Finance Manager', 'Owner / Director']

function errorText(error: unknown): string {
  if (isAxiosError(error)) {
    const detail = error.response?.data?.detail
    if (typeof detail === 'string') return detail
    if (detail && typeof detail === 'object') {
      return Object.values(detail as Record<string, unknown>).flat().map(String).join(' ')
    }
    if (error.response?.data) return JSON.stringify(error.response.data)
    return error.message
  }
  return error instanceof Error ? error.message : 'Something went wrong. Please try again.'
}

function naira(value: string | number): string {
  return `₦${Number(value).toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

export default function PurchasesPage() {
  const [role, setRole] = useState('')
  const [purchases, setPurchases] = useState<Purchase[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)

  const [brands, setBrands] = useState<Brand[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [units, setUnits] = useState<ProductUnit[]>([])
  const [suppliers, setSuppliers] = useState<Supplier[]>([])

  const [supplierForm, setSupplierForm] = useState({ name: '', code: '', phone: '', email: '' })
  
  const [purchaseForm, setPurchaseForm] = useState({
    supplier_id: '', // <-- Added supplier_id
    brand_id: '',
    product_id: '',
    unit_of_measure_id: '',
    quantity: '',
    total_cost: '',
  })

  const [selectedBrand, setSelectedBrand] = useState('')
  const [priceForm, setPriceForm] = useState({ price: '', note: '' })
  const [withdrawReason, setWithdrawReason] = useState('')

  const [loading, setLoading] = useState(true)
  const [loadingProducts, setLoadingProducts] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const canRecord = PROCUREMENT_ROLES.includes(role)
  const canPrice = PRICING_ROLES.includes(role)
  const selected = purchases.find((p) => p.id === selectedId) ?? null

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      setError(null)
      const results = await Promise.allSettled([
        getMyStaffProfile(),
        getPurchases(),
        getSuppliers(),
        getBrands(true),
        getProductUnits(),
      ])

      if (cancelled) return
      const errors: string[] = []

      if (results[0].status === 'fulfilled') setRole(results[0].value.primary_role)
      else errors.push(`Staff profile: ${errorText(results[0].reason)}`)

      if (results[1].status === 'fulfilled') setPurchases(results[1].value)
      else errors.push(`Purchases: ${errorText(results[1].reason)}`)

      if (results[2].status === 'fulfilled') setSuppliers(results[2].value)
      else errors.push(`Suppliers: ${errorText(results[2].reason)}`)

      if (results[3].status === 'fulfilled') setBrands(results[3].value.filter((b) => b.is_active))
      else errors.push(`Brands: ${errorText(results[3].reason)}`)

      if (results[4].status === 'fulfilled') setUnits(results[4].value.filter((u) => u.is_active))
      else errors.push(`Product units: ${errorText(results[4].reason)}`)

      if (errors.length > 0) setError(errors.join(' | '))
      setLoading(false)
    }
    load()
    return () => { cancelled = true }
  }, [])

  async function handleBrandChange(brandId: string) {
    setSelectedBrand(brandId)
    setPurchaseForm((prev) => ({ ...prev, brand_id: brandId, product_id: '', unit_of_measure_id: '' }))
    setProducts([])
    setError(null)
    if (!brandId) return
    setLoadingProducts(true)
    try {
      const productList = await getProducts(Number(brandId))
      setProducts(productList.filter((p) => p.status === 'ACTIVE'))
    } catch (err) {
      setError(`Unable to load products. ${errorText(err)}`)
    } finally {
      setLoadingProducts(false)
    }
  }

  async function run(action: () => Promise<unknown>, message: string, after?: () => void) {
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      await action()
      const updated = await getPurchases()
      setPurchases(updated)
      try { setSuppliers(await getSuppliers()) } catch {}
      setNotice(message)
      after?.()
    } catch (err) {
      setError(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  function submitPurchase(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!purchaseForm.supplier_id) return setError('Please select a supplier.')
    if (!purchaseForm.brand_id) return setError('Please select a brand.')
    if (!purchaseForm.product_id) return setError('Please select a product.')
    if (!purchaseForm.unit_of_measure_id) return setError('Please select a unit of measure.')
    if (Number(purchaseForm.quantity) <= 0 || Number(purchaseForm.total_cost) <= 0) {
      return setError('Quantity and total cost must be greater than zero.')
    }

    const payload = {
      supplier_id: purchaseForm.supplier_id,
      product_id: purchaseForm.product_id,
      unit_of_measure_id: Number(purchaseForm.unit_of_measure_id),
      quantity: Number(purchaseForm.quantity),
      total_cost: purchaseForm.total_cost,
    }

    run(
      () => recordPurchase(payload),
      'Purchase recorded successfully.',
      () => {
        setPurchaseForm({ supplier_id: '', brand_id: '', product_id: '', unit_of_measure_id: '', quantity: '', total_cost: '' })
        setSelectedBrand('')
        setProducts([])
      },
    )
  }

  function submitSupplier(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    run(
      () => createSupplier(supplierForm),
      'Supplier registered successfully.',
      () => setSupplierForm({ name: '', code: '', phone: '', email: '' }),
    )
  }

  const columns: Column<Purchase>[] = [
    {
      header: 'Purchase',
      cell: (p) => (
        <div>
          <p className="font-semibold text-slate-800">{p.reference}</p>
          <p className="text-[11px] text-slate-400">{p.supplier.name} · {p.purchase_date}</p>
        </div>
      ),
    },
    { header: 'Product', cell: (p) => p.product.name },
    { header: 'Quantity', cell: (p) => (<span className="text-[12px]">{p.quantity_unallocated.toLocaleString()} free of {p.quantity.toLocaleString()} {p.unit_of_measure.code.toLowerCase()}</span>) },
    { header: 'Unit cost', cell: (p) => naira(p.unit_cost) },
    {
      header: 'Selling price',
      cell: (p) => p.active_price ? <Badge tone="emerald">{naira(p.active_price.selling_price)}</Badge> : <Badge tone="amber">Awaiting Finance</Badge>,
    },
    {
      header: '',
      className: 'text-right',
      cell: (p) => (
        <button type="button" onClick={() => setSelectedId(p.id)} className={`rounded-md px-2.5 py-1 text-[11px] font-semibold ${selectedId === p.id ? 'bg-teal-600 text-white' : 'border border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
          Open
        </button>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader eyebrow="Procurement" title="Purchases and pricing" subtitle="Select a brand, choose its product, record the purchase, and Finance manages selling prices." />

      {error && <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] text-rose-700">{error}</div>}
      {notice && <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] text-emerald-700">{notice}</div>}

      <div className="grid gap-6 xl:grid-cols-[1fr_400px]">
        <Panel title="Purchases" subtitle="Open a purchase to see or set its price">
          {loading ? <EmptyNote text="Loading purchases…" /> : <DataTable columns={columns} rows={purchases} rowKey={(p) => p.id} empty="No purchases recorded yet." />}
        </Panel>

        <div className="space-y-6">
          {canRecord && (
            <Panel title="Record a purchase" subtitle="Select a brand and product, enter the purchase details. Location is assigned when Unit Codes are generated.">
              <form onSubmit={submitPurchase} className="space-y-3">
                
                <label className="block text-[11px] font-semibold text-slate-500">
                  Supplier
                  <select required className="form-input mt-1" value={purchaseForm.supplier_id} onChange={(e) => setPurchaseForm({ ...purchaseForm, supplier_id: e.target.value })}>
                    <option value="">Choose supplier...</option>
                    {suppliers.filter((s) => s.is_active).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </label>

                <label className="block text-[11px] font-semibold text-slate-500">
                  Brand
                  <select required className="form-input mt-1" value={selectedBrand} onChange={(e) => handleBrandChange(e.target.value)}>
                    <option value="">Choose brand...</option>
                    {brands.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                  </select>
                </label>

                <label className="block text-[11px] font-semibold text-slate-500">
                  Product
                  <select required disabled={!selectedBrand || loadingProducts} className="form-input mt-1" value={purchaseForm.product_id} onChange={(e) => setPurchaseForm({ ...purchaseForm, product_id: e.target.value, unit_of_measure_id: '' })}>
                    <option value="">{loadingProducts ? 'Loading products...' : 'Choose product...'}</option>
                    {products.map((p) => <option key={p.id} value={p.id}>{p.name} {p.sku ? `(${p.sku})` : ''}</option>)}
                  </select>
                </label>

                <div className="grid grid-cols-2 gap-3">
                  <label className="block text-[11px] font-semibold text-slate-500">
                    Unit of measure
                    <select required className="form-input mt-1" value={purchaseForm.unit_of_measure_id} onChange={(e) => setPurchaseForm({ ...purchaseForm, unit_of_measure_id: e.target.value })}>
                      <option value="">Choose unit...</option>
                      {units.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
                    </select>
                  </label>
                  <label className="block text-[11px] font-semibold text-slate-500">
                    Quantity
                    <input type="number" min="1" step="1" required className="form-input mt-1" placeholder="Enter quantity" value={purchaseForm.quantity} onChange={(e) => setPurchaseForm({ ...purchaseForm, quantity: e.target.value })} />
                  </label>
                </div>

                <label className="block text-[11px] font-semibold text-slate-500">
                  Total purchase cost (₦)
                  <input type="number" min="0.01" step="0.01" required className="form-input mt-1" placeholder="Enter total cost" value={purchaseForm.total_cost} onChange={(e) => setPurchaseForm({ ...purchaseForm, total_cost: e.target.value })} />
                </label>

                <button type="submit" disabled={busy || loadingProducts || brands.length === 0 || units.length === 0 || suppliers.length === 0} className="w-full rounded-lg bg-[var(--surface-primary)] px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-[var(--surface-primary-hover)] disabled:cursor-not-allowed disabled:opacity-60">
                  {busy ? 'Processing...' : 'Record purchase'}
                </button>
              </form>
            </Panel>
          )}

          {canRecord && (
            <Panel title="Register a supplier">
              <form onSubmit={submitSupplier} className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <input required className="form-input" placeholder="Supplier name" value={supplierForm.name} onChange={(e) => setSupplierForm({ ...supplierForm, name: e.target.value })} />
                  <input required className="form-input" placeholder="Supplier code" value={supplierForm.code} onChange={(e) => setSupplierForm({ ...supplierForm, code: e.target.value })} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <input className="form-input" placeholder="Phone" value={supplierForm.phone} onChange={(e) => setSupplierForm({ ...supplierForm, phone: e.target.value })} />
                  <input className="form-input" placeholder="Email" value={supplierForm.email} onChange={(e) => setSupplierForm({ ...supplierForm, email: e.target.value })} />
                </div>
                <button type="submit" disabled={busy} className="w-full rounded-lg border border-slate-200 px-3 py-2 font-semibold hover:bg-slate-50 disabled:opacity-60">Register supplier</button>
              </form>
            </Panel>
          )}

          {selected && (
            <Panel title={selected.reference} subtitle={`${selected.product.name} · ${selected.supplier.name}`}>
              <div className="space-y-3 text-[12px] text-slate-600">
                <div className="grid grid-cols-2 gap-3">
                  <div><p className="text-[10px] uppercase text-slate-400">Total cost</p><p className="font-semibold">{naira(selected.total_cost)}</p></div>
                  <div><p className="text-[10px] uppercase text-slate-400">Cost per unit</p><p className="font-semibold">{naira(selected.unit_cost)}</p></div>
                  <div><p className="text-[10px] uppercase text-slate-400">Allocated to codes</p><p className="font-semibold">{selected.quantity_allocated.toLocaleString()}</p></div>
                  <div><p className="text-[10px] uppercase text-slate-400">Free to allocate</p><p className="font-semibold">{selected.quantity_unallocated.toLocaleString()}</p></div>
                </div>
                {selected.active_price && <p>Active selling price: <span className="font-semibold">{naira(selected.active_price.selling_price)}</span></p>}

                {canPrice && (
                  <form className="space-y-2 border-t border-slate-100 pt-3" onSubmit={(e) => { e.preventDefault(); run(() => submitPrice(selected.id, priceForm.price, priceForm.note), 'Price submitted.', () => setPriceForm({ price: '', note: '' })) }}>
                    <p className="font-semibold text-slate-700">{selected.active_price ? 'Submit a new price' : 'Submit the selling price'}</p>
                    <input type="number" min="0.01" step="0.01" required className="form-input" placeholder="Selling price (₦)" value={priceForm.price} onChange={(e) => setPriceForm({ ...priceForm, price: e.target.value })} />
                    <input className="form-input" placeholder="Note (optional)" value={priceForm.note} onChange={(e) => setPriceForm({ ...priceForm, note: e.target.value })} />
                    <button type="submit" disabled={busy || Boolean(selected.active_price)} className="w-full rounded-lg bg-[var(--surface-primary)] px-3 py-2 font-semibold text-white hover:bg-[var(--surface-primary-hover)] disabled:opacity-60">Submit price</button>
                    {selected.active_price && <p className="text-[11px] text-slate-400">Withdraw the current price first to submit a new one.</p>}
                  </form>
                )}

                {canPrice && selected.active_price && (
                  <div className="space-y-2 border-t border-slate-100 pt-3">
                    <input className="form-input" placeholder="Reason for withdrawing" value={withdrawReason} onChange={(e) => setWithdrawReason(e.target.value)} />
                    <button type="button" disabled={busy || !withdrawReason.trim()} onClick={() => run(() => withdrawPrice(selected.active_price!.id, withdrawReason.trim()), 'Price withdrawn.', () => setWithdrawReason(''))} className="w-full rounded-lg border border-rose-200 px-3 py-2 font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-60">Withdraw price</button>
                  </div>
                )}
              </div>
            </Panel>
          )}
        </div>
      </div>
    </div>
  )
}