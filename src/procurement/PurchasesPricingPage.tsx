import { useState, type FormEvent } from 'react'

import { recordPurchase, submitPrice, withdrawPrice, type Purchase } from '../api/purchases'
import { useProcurement } from './ProcurementFrame'
import { BUTTON_PRIMARY, BUTTON_SECONDARY, CARD, errorText, INPUT, naira, PRICE_ROLES, RAISE_ROLES } from './shared'

function todayISO() {
  return new Date().toLocaleDateString('en-CA')
}

function emptyDraft() {
  return {
    supplier_id: '',
    product_id: '',
    unit_of_measure_id: '',
    quantity: '',
    total_cost: '',
    purchase_date: todayISO(),
  }
}

export default function PurchasesPricingPage() {
  const { purchases, suppliers, products, units, profile, reload } = useProcurement()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [recording, setRecording] = useState(false)
  const [draft, setDraft] = useState(emptyDraft)
  const [price, setPrice] = useState('')
  const [priceNote, setPriceNote] = useState('')
  const [withdrawReason, setWithdrawReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const selected: Purchase | null = purchases.find((p) => p.id === selectedId) ?? null
  const canPrice = PRICE_ROLES.includes(profile.primary_role)
  const canRecord = RAISE_ROLES.includes(profile.primary_role)

  async function run(action: () => Promise<unknown>, message: string, after?: () => void) {
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      await action()
      await reload()
      after?.()
      setNotice(message)
    } catch (err) {
      setError(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  function openPurchase(purchase: Purchase) {
    setSelectedId(purchase.id)
    setRecording(false)
    setPrice('')
    setPriceNote('')
    setWithdrawReason('')
    setError(null)
    setNotice(null)
  }

  async function submitRecord(event: FormEvent) {
    event.preventDefault()
    setError(null)
    if (!draft.supplier_id || !draft.product_id || !draft.unit_of_measure_id) {
      setError('Choose the supplier, product and unit.')
      return
    }
    if (Number(draft.quantity) <= 0 || Number(draft.total_cost) <= 0) {
      setError('Quantity and total cost must be greater than zero.')
      return
    }
    setBusy(true)
    try {
      const created = await recordPurchase({
        supplier_id: draft.supplier_id,
        product_id: draft.product_id,
        unit_of_measure_id: Number(draft.unit_of_measure_id),
        quantity: Number(draft.quantity),
        total_cost: draft.total_cost,
        purchase_date: draft.purchase_date,
      })
      await reload()
      setDraft(emptyDraft())
      setRecording(false)
      setSelectedId(created.id)
      setNotice('Purchase recorded.')
    } catch (err) {
      setError(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <section className={`${CARD} lg:col-span-2`}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">Purchases and selling prices</h2>
            <p className="mt-0.5 text-xs text-slate-500">Finance sets the selling price for each purchase.</p>
          </div>
          {canRecord && (
            <button
              type="button"
              onClick={() => {
                setRecording(true)
                setSelectedId(null)
                setError(null)
                setNotice(null)
              }}
              className={BUTTON_SECONDARY}
            >
              Record purchase
            </button>
          )}
        </div>

        {purchases.length === 0 ? (
          <p className="px-5 py-12 text-center text-sm text-slate-500">No purchases recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[46rem] text-sm">
              <thead className="text-left text-xs text-slate-500">
                <tr>
                  <th className="px-5 py-2.5 font-medium">Reference</th>
                  <th className="px-3 py-2.5 font-medium">Product</th>
                  <th className="px-3 py-2.5 font-medium">Supplier</th>
                  <th className="px-3 py-2.5 text-right font-medium">Unallocated</th>
                  <th className="px-3 py-2.5 text-right font-medium">Unit cost</th>
                  <th className="px-5 py-2.5 text-right font-medium">Selling price</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {purchases.map((purchase) => (
                  <tr
                    key={purchase.id}
                    onClick={() => openPurchase(purchase)}
                    aria-selected={selectedId === purchase.id}
                    className={`cursor-pointer ${selectedId === purchase.id ? 'bg-teal-50/60' : 'hover:bg-slate-50'}`}
                  >
                    <td className="px-5 py-3 font-mono text-xs font-medium text-slate-900">{purchase.reference}</td>
                    <td className="px-3 py-3 text-slate-800">{purchase.product.name}</td>
                    <td className="px-3 py-3 text-slate-600">{purchase.supplier.name}</td>
                    <td className="px-3 py-3 text-right tabular-nums text-slate-700">
                      {purchase.quantity_unallocated} of {purchase.quantity}
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums">{naira(purchase.unit_cost)}</td>
                    <td className="px-5 py-3 text-right tabular-nums">
                      {purchase.active_price ? (
                        <span className="font-medium text-slate-900">{naira(purchase.active_price.selling_price)}</span>
                      ) : (
                        <span className="text-xs font-medium text-amber-700">Not set</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <aside className="space-y-4">
        {error && <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
        {notice && <div className="rounded-lg border border-teal-200 bg-teal-50 px-4 py-3 text-sm text-teal-800">{notice}</div>}

        {recording && (
          <form onSubmit={submitRecord} className={`${CARD} space-y-4 p-5`}>
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Record a purchase</h2>
              <p className="mt-1 text-xs text-slate-500">The branch is assigned later, when unit codes are generated.</p>
            </div>
            <label className="block text-xs font-medium text-slate-600">
              Supplier
              <select value={draft.supplier_id} onChange={(e) => setDraft({ ...draft, supplier_id: e.target.value })} className={`${INPUT} mt-1`}>
                <option value="">Choose a supplier</option>
                {suppliers.filter((s) => s.is_active).map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </label>
            <label className="block text-xs font-medium text-slate-600">
              Product
              <select value={draft.product_id} onChange={(e) => setDraft({ ...draft, product_id: e.target.value })} className={`${INPUT} mt-1`}>
                <option value="">Choose a product</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}{p.brand_name ? ` · ${p.brand_name}` : ''}</option>
                ))}
              </select>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-xs font-medium text-slate-600">
                Unit
                <select value={draft.unit_of_measure_id} onChange={(e) => setDraft({ ...draft, unit_of_measure_id: e.target.value })} className={`${INPUT} mt-1`}>
                  <option value="">Unit</option>
                  {units.filter((u) => u.is_active).map((u) => (
                    <option key={u.id} value={u.id}>{u.name}</option>
                  ))}
                </select>
              </label>
              <label className="block text-xs font-medium text-slate-600">
                Quantity
                <input type="number" min={1} value={draft.quantity} onChange={(e) => setDraft({ ...draft, quantity: e.target.value })} className={`${INPUT} mt-1`} />
              </label>
            </div>
            <label className="block text-xs font-medium text-slate-600">
              Total cost (₦)
              <input type="number" min={0} step="0.01" value={draft.total_cost} onChange={(e) => setDraft({ ...draft, total_cost: e.target.value })} className={`${INPUT} mt-1`} />
            </label>
            <label className="block text-xs font-medium text-slate-600">
              Purchase date
              <input type="date" value={draft.purchase_date} onChange={(e) => setDraft({ ...draft, purchase_date: e.target.value })} className={`${INPUT} mt-1`} />
            </label>
            <div className="flex gap-2">
              <button type="button" onClick={() => setRecording(false)} className={`${BUTTON_SECONDARY} flex-1`}>Cancel</button>
              <button type="submit" disabled={busy} className={`${BUTTON_PRIMARY} flex-1`}>Record purchase</button>
            </div>
          </form>
        )}

        {!recording && selected && (
          <section className={`${CARD} space-y-5 p-5`}>
            <div>
              <p className="font-mono text-xs text-slate-500">{selected.reference}</p>
              <h2 className="mt-1 text-base font-semibold text-slate-900">{selected.product.name}</h2>
              <p className="mt-1 text-sm text-slate-600">
                {selected.supplier.name} · {selected.purchase_date}
              </p>
            </div>

            <dl className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <dt className="text-xs text-slate-500">Quantity</dt>
                <dd className="mt-0.5 font-medium tabular-nums text-slate-900">{selected.quantity}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Allocated to codes</dt>
                <dd className="mt-0.5 font-medium tabular-nums text-slate-900">{selected.quantity_allocated}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Unit cost</dt>
                <dd className="mt-0.5 font-medium tabular-nums text-slate-900">{naira(selected.unit_cost)}</dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Selling price</dt>
                <dd className="mt-0.5 font-medium tabular-nums text-slate-900">
                  {selected.active_price ? naira(selected.active_price.selling_price) : 'Not set'}
                </dd>
              </div>
            </dl>

            {canPrice ? (
              <div className="space-y-4 border-t border-slate-200 pt-4">
                <form
                  onSubmit={(event) => {
                    event.preventDefault()
                    void run(() => submitPrice(selected.id, price, priceNote), 'Price submitted.', () => {
                      setPrice('')
                      setPriceNote('')
                    })
                  }}
                  className="space-y-3"
                >
                  <h3 className="text-sm font-semibold text-slate-900">
                    {selected.active_price ? 'Submit a new selling price' : 'Submit the selling price'}
                  </h3>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    aria-label="Selling price"
                    placeholder="Selling price (₦)"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className={INPUT}
                  />
                  <input
                    aria-label="Note"
                    placeholder="Note (optional)"
                    value={priceNote}
                    onChange={(e) => setPriceNote(e.target.value)}
                    className={INPUT}
                  />
                  <button type="submit" disabled={busy || !price} className={`${BUTTON_PRIMARY} w-full`}>
                    Submit price
                  </button>
                </form>

                {selected.active_price && (
                  <div className="space-y-3">
                    <h3 className="text-sm font-semibold text-slate-900">Withdraw the current price</h3>
                    <input
                      aria-label="Reason for withdrawing"
                      placeholder="Reason"
                      value={withdrawReason}
                      onChange={(e) => setWithdrawReason(e.target.value)}
                      className={INPUT}
                    />
                    <button
                      type="button"
                      disabled={busy || !withdrawReason.trim()}
                      onClick={() =>
                        run(
                          () => withdrawPrice(selected.active_price!.id, withdrawReason.trim()),
                          'Price withdrawn.',
                          () => setWithdrawReason(''),
                        )
                      }
                      className="w-full rounded-md border border-rose-200 px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                    >
                      Withdraw price
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <p className="border-t border-slate-200 pt-4 text-xs text-slate-500">
                Finance sets the selling price for this purchase.
              </p>
            )}
          </section>
        )}

        {!recording && !selected && (
          <section className={`${CARD} p-5 text-sm text-slate-500`}>
            Select a purchase to see its price and set a new one.
          </section>
        )}
      </aside>
    </div>
  )
}
