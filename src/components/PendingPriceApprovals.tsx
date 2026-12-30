import { useCallback, useEffect, useState } from 'react'

import { approvePrice, getPurchases, rejectPrice, type Purchase } from '../api/purchases'
import { BUTTON_PRIMARY, BUTTON_SECONDARY, errorText, naira } from '../procurement/shared'
import { Panel } from '../ui/kit'

// Operations Manager: approve or reject the selling prices Finance has submitted.
// An approved price makes the purchase ready for the Technology Room to create its unit code.
export default function PendingPriceApprovals() {
  const [rows, setRows] = useState<Purchase[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  const load = useCallback(() => {
    getPurchases()
      .then((all) => setRows(all.filter((p) => p.pending_price !== null)))
      .catch((err) => setError(errorText(err)))
      .finally(() => setLoading(false))
  }, [])

  useEffect(load, [load])

  async function act(purchaseId: string, action: () => Promise<unknown>) {
    setBusyId(purchaseId)
    setError(null)
    try {
      await action()
      load()
    } catch (err) {
      setError(errorText(err))
    } finally {
      setBusyId(null)
    }
  }

  function reject(purchaseId: string, priceId: string) {
    const reason = window.prompt('Why is this price being rejected? Finance will see this.')
    if (!reason?.trim()) return
    void act(purchaseId, () => rejectPrice(priceId, reason.trim()))
  }

  return (
    <Panel title="Prices waiting for your approval" subtitle="Finance has set these selling prices. Approve to make them live.">
      {error && <p role="alert" className="mb-3 text-sm text-red-700">{error}</p>}
      {!loading && rows.length === 0 && (
        <p className="py-4 text-center text-sm text-slate-500">No prices are waiting for approval.</p>
      )}
      <ul className="divide-y divide-slate-100">
        {rows.map((p) => {
          const price = p.pending_price
          if (!price) return null
          const busy = busyId === p.id
          return (
            <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
              <div>
                <p className="font-semibold text-slate-900">{p.product.name}</p>
                <p className="text-xs text-slate-500">
                  {p.reference} · {p.supplier.name} · {p.quantity_unallocated} {p.unit_of_measure.code} · cost {naira(p.unit_cost)} each
                </p>
                <p className="text-xs text-amber-800">
                  Base {naira(price.selling_price)} · Retail {naira(price.retail_price)} · Wholesale {naira(price.wholesale_price)} · set by {price.submitted_by}
                </p>
              </div>
              <div className="flex gap-2">
                <button type="button" disabled={busy} onClick={() => void act(p.id, () => approvePrice(price.id))} className={BUTTON_PRIMARY}>
                  Approve
                </button>
                <button type="button" disabled={busy} onClick={() => reject(p.id, price.id)} className={BUTTON_SECONDARY}>
                  Reject
                </button>
              </div>
            </li>
          )
        })}
      </ul>
    </Panel>
  )
}
