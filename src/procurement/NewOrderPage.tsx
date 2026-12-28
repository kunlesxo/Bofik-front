import { useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'

import { createOrder } from '../api/procurement'
import { useProcurement } from './ProcurementFrame'
import { BUTTON_PRIMARY, BUTTON_SECONDARY, CARD, errorText, INPUT, naira, RAISE_ROLES } from './shared'

type Line = { product_id: string; unit_of_measure_id: string; quantity: string; unit_price: string }

const EMPTY_LINE: Line = { product_id: '', unit_of_measure_id: '', quantity: '', unit_price: '' }

function isComplete(line: Line): boolean {
  return (
    line.product_id !== '' &&
    line.unit_of_measure_id !== '' &&
    Number(line.quantity) > 0 &&
    Number(line.unit_price) > 0
  )
}

export default function NewOrderPage() {
  const { profile, suppliers, products, units, locations, reload } = useProcurement()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  // Opened from the Products tab: start with that product and/or supplier.
  const presetSupplierId = searchParams.get('supplier')
  const presetProduct = products.find((product) => product.id === searchParams.get('product'))

  const [supplierId, setSupplierId] = useState(() =>
    suppliers.some((supplier) => supplier.id === presetSupplierId) && presetSupplierId ? presetSupplierId : '',
  )
  const [locationId, setLocationId] = useState('')
  const [lines, setLines] = useState<Line[]>(() =>
    presetProduct
      ? [
          {
            product_id: presetProduct.id,
            unit_of_measure_id: String(presetProduct.base_unit),
            quantity: '',
            unit_price: '',
          },
        ]
      : [EMPTY_LINE],
  )
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const total = useMemo(
    () => lines.reduce((sum, line) => sum + Number(line.quantity || 0) * Number(line.unit_price || 0), 0),
    [lines],
  )

  if (!RAISE_ROLES.includes(profile.primary_role)) {
    return (
      <div className={`${CARD} px-6 py-12 text-center`}>
        <p className="text-sm text-slate-600">Only procurement officers can raise purchase orders.</p>
        <Link to="/dashboard/purchase-orders" className="mt-3 inline-block text-sm font-medium text-teal-700">
          Back to orders
        </Link>
      </div>
    )
  }

  function updateLine(index: number, patch: Partial<Line>) {
    setLines((current) => current.map((line, i) => (i === index ? { ...line, ...patch } : line)))
  }

  function removeLine(index: number) {
    setLines((current) => current.filter((_, i) => i !== index))
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    setError(null)
    if (!supplierId) return setError('Choose the supplier.')
    if (!locationId) return setError('Choose where the goods will be delivered.')
    if (!lines.every(isComplete)) {
      return setError('Every line needs a product, unit, quantity and unit price.')
    }
    setBusy(true)
    try {
      const created = await createOrder({
        supplier_id: supplierId,
        location_id: locationId,
        lines: lines.map((line) => ({
          product_id: line.product_id,
          unit_of_measure_id: Number(line.unit_of_measure_id),
          quantity: Number(line.quantity),
          unit_price: line.unit_price,
        })),
      })
      await reload()
      navigate(`/dashboard/purchase-orders/${created.id}`)
    } catch (err) {
      setError(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link to="/dashboard/purchase-orders" className="text-sm text-slate-500 hover:text-slate-800">
            ← All orders
          </Link>
          <h2 className="mt-2 text-xl font-semibold text-slate-900">New purchase order</h2>
          <p className="mt-1 text-sm text-slate-600">The order goes to approval once it is raised.</p>
        </div>
      </div>

      <section className={`${CARD} grid gap-4 p-5 md:grid-cols-2`}>
        <label className="block text-xs font-medium text-slate-600">
          Supplier
          <select value={supplierId} onChange={(event) => setSupplierId(event.target.value)} className={`${INPUT} mt-1`}>
            <option value="">Choose a supplier</option>
            {suppliers
              .filter((supplier) => supplier.is_active)
              .map((supplier) => (
                <option key={supplier.id} value={supplier.id}>
                  {supplier.name}
                </option>
              ))}
          </select>
        </label>
        <label className="block text-xs font-medium text-slate-600">
          Deliver to
          <select value={locationId} onChange={(event) => setLocationId(event.target.value)} className={`${INPUT} mt-1`}>
            <option value="">Choose a location</option>
            {locations
              .filter((location) => location.status === 'ACTIVE')
              .map((location) => (
                <option key={location.id} value={location.id}>
                  {location.code} · {location.name}
                </option>
              ))}
          </select>
        </label>
      </section>

      <section className={CARD}>
        <div className="flex items-baseline justify-between border-b border-slate-200 px-5 py-3">
          <h3 className="text-sm font-semibold text-slate-900">Products</h3>
          <p className="text-xs text-slate-500">
            {lines.length} {lines.length === 1 ? 'line' : 'lines'}
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[52rem] text-sm">
            <thead className="text-left text-xs text-slate-500">
              <tr>
                <th className="px-5 py-2.5 font-medium">Product</th>
                <th className="px-3 py-2.5 font-medium">Unit</th>
                <th className="px-3 py-2.5 font-medium">Quantity</th>
                <th className="px-3 py-2.5 font-medium">Unit price (₦)</th>
                <th className="px-3 py-2.5 text-right font-medium">Line total</th>
                <th className="px-5 py-2.5" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {lines.map((line, index) => (
                <tr key={index} className="align-top">
                  <td className="px-5 py-3">
                    <select
                      aria-label={`Product for line ${index + 1}`}
                      value={line.product_id}
                      onChange={(event) => updateLine(index, { product_id: event.target.value })}
                      className={INPUT}
                    >
                      <option value="">Choose a product</option>
                      {products.map((product) => (
                        <option key={product.id} value={product.id}>
                          {product.name}
                          {product.brand_name ? ` · ${product.brand_name}` : ''}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-3 py-3">
                    <select
                      aria-label={`Unit for line ${index + 1}`}
                      value={line.unit_of_measure_id}
                      onChange={(event) => updateLine(index, { unit_of_measure_id: event.target.value })}
                      className={INPUT}
                    >
                      <option value="">Unit</option>
                      {units.filter((unit) => unit.is_active).map((unit) => (
                        <option key={unit.id} value={unit.id}>
                          {unit.name}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-3 py-3">
                    <input
                      type="number"
                      min={1}
                      aria-label={`Quantity for line ${index + 1}`}
                      value={line.quantity}
                      onChange={(event) => updateLine(index, { quantity: event.target.value })}
                      className={INPUT}
                    />
                  </td>
                  <td className="px-3 py-3">
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      aria-label={`Unit price for line ${index + 1}`}
                      value={line.unit_price}
                      onChange={(event) => updateLine(index, { unit_price: event.target.value })}
                      className={INPUT}
                    />
                  </td>
                  <td className="px-3 py-3 pt-5 text-right tabular-nums font-medium text-slate-900">
                    {naira(Number(line.quantity || 0) * Number(line.unit_price || 0))}
                  </td>
                  <td className="px-5 py-3 pt-4 text-right">
                    <button
                      type="button"
                      onClick={() => removeLine(index)}
                      disabled={lines.length === 1}
                      className="text-xs font-medium text-slate-500 hover:text-rose-700 disabled:opacity-30"
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-5 py-3">
          <button
            type="button"
            onClick={() => setLines((current) => [...current, EMPTY_LINE])}
            className="text-sm font-medium text-teal-700 hover:underline"
          >
            + Add line
          </button>
          <p className="text-sm text-slate-600">
            Order total <span className="ml-2 text-lg font-semibold tabular-nums text-slate-900">{naira(total)}</span>
          </p>
        </div>
      </section>

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>
      )}

      <div className="flex flex-wrap justify-end gap-3">
        <Link to="/dashboard/purchase-orders" className={BUTTON_SECONDARY}>
          Cancel
        </Link>
        <button type="submit" disabled={busy} className={BUTTON_PRIMARY}>
          {busy ? 'Raising order…' : 'Raise order'}
        </button>
      </div>
    </form>
  )
}
