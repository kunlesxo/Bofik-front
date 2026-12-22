import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import type { PurchaseOrderRecord } from '../api/procurement'
import { useProcurement } from './ProcurementFrame'
import { CARD, INPUT, naira, orderedUnits, OrderStatusPill, receivedUnits } from './shared'

type Filter = 'all' | 'AWAITING_APPROVAL' | 'OPEN' | 'RECEIVED' | 'CANCELLED'

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'AWAITING_APPROVAL', label: 'Awaiting approval' },
  { key: 'OPEN', label: 'Open' },
  { key: 'RECEIVED', label: 'Received' },
  { key: 'CANCELLED', label: 'Cancelled' },
]

function matchesFilter(order: PurchaseOrderRecord, filter: Filter): boolean {
  if (filter === 'all') return true
  if (filter === 'OPEN') return order.status === 'APPROVED' || order.status === 'PARTLY_RECEIVED'
  return order.status === filter
}

export default function OrdersPage() {
  const { orders } = useProcurement()
  const navigate = useNavigate()
  const [filter, setFilter] = useState<Filter>('all')
  const [query, setQuery] = useState('')

  const counts = useMemo(
    () => Object.fromEntries(FILTERS.map((f) => [f.key, orders.filter((o) => matchesFilter(o, f.key)).length])),
    [orders],
  )

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase()
    return orders.filter(
      (o) =>
        matchesFilter(o, filter) &&
        (q === '' ||
          o.reference.toLowerCase().includes(q) ||
          o.supplier.name.toLowerCase().includes(q) ||
          o.location.code.toLowerCase().includes(q)),
    )
  }, [orders, filter, query])

  return (
    <section className={CARD}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
        <div className="flex flex-wrap gap-1" role="group" aria-label="Filter orders">
          {FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              onClick={() => setFilter(f.key)}
              aria-pressed={filter === f.key}
              className={`rounded-md px-3 py-1.5 text-sm font-medium ${
                filter === f.key ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {f.label}
              <span className={`ml-2 tabular-nums ${filter === f.key ? 'text-slate-300' : 'text-slate-400'}`}>
                {counts[f.key] ?? 0}
              </span>
            </button>
          ))}
        </div>
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search reference, supplier or branch"
          className={`${INPUT} max-w-xs`}
        />
      </div>

      {shown.length === 0 ? (
        <p className="px-4 py-12 text-center text-sm text-slate-500">
          {orders.length === 0 ? 'No purchase orders yet.' : 'No orders match this view.'}
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[48rem] text-sm">
            <thead className="border-b border-slate-200 text-left text-xs text-slate-500">
              <tr>
                <th className="px-4 py-2.5 font-medium">Reference</th>
                <th className="px-4 py-2.5 font-medium">Supplier</th>
                <th className="px-4 py-2.5 font-medium">Delivers to</th>
                <th className="px-4 py-2.5 font-medium">Received</th>
                <th className="px-4 py-2.5 text-right font-medium">Total</th>
                <th className="px-4 py-2.5 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {shown.map((order) => {
                const ordered = orderedUnits(order)
                const received = receivedUnits(order)
                return (
                  <tr
                    key={order.id}
                    onClick={() => navigate(`/dashboard/purchase-orders/${order.id}`)}
                    className="cursor-pointer hover:bg-slate-50"
                  >
                    <td className="px-4 py-3 font-mono text-xs font-medium text-slate-900">{order.reference}</td>
                    <td className="px-4 py-3 text-slate-800">{order.supplier.name}</td>
                    <td className="px-4 py-3 text-slate-600">{order.location.code}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="h-1.5 w-20 rounded-full bg-slate-100">
                          <div
                            className="h-1.5 rounded-full bg-teal-600"
                            style={{ width: `${ordered > 0 ? Math.min(100, (received / ordered) * 100) : 0}%` }}
                          />
                        </div>
                        <span className="text-xs tabular-nums text-slate-600">
                          {received} of {ordered}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums text-slate-900">{naira(order.total_amount)}</td>
                    <td className="px-4 py-3">
                      <OrderStatusPill status={order.status} />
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
