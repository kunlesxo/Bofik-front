import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import { approveInvoice, type InvoiceRecord } from '../api/procurement'
import { useProcurement } from './ProcurementFrame'
import { ResolveDispute } from './ResolveDispute'
import { BUTTON_SECONDARY, CARD, errorText, INPUT, INVOICE_APPROVE_ROLES, InvoiceStatusPill, naira } from './shared'

type Filter = 'all' | InvoiceRecord['status']

const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'MATCHED', label: 'Ready to approve' },
  { key: 'DISPUTED', label: 'Disputed' },
  { key: 'APPROVED', label: 'Approved' },
]

export default function InvoicesPage() {
  const { invoices, orders, profile, reload } = useProcurement()
  const [filter, setFilter] = useState<Filter>('all')
  const [query, setQuery] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const canApprove = INVOICE_APPROVE_ROLES.includes(profile.primary_role)

  const rows = useMemo(
    () =>
      invoices.map((invoice) => ({
        invoice,
        order: orders.find((o) => o.invoices.some((i) => i.id === invoice.id)) ?? null,
      })),
    [invoices, orders],
  )

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase()
    return rows.filter(
      ({ invoice, order }) =>
        (filter === 'all' || invoice.status === filter) &&
        (q === '' ||
          invoice.invoice_number.toLowerCase().includes(q) ||
          invoice.supplier.toLowerCase().includes(q) ||
          (order?.reference ?? '').toLowerCase().includes(q)),
    )
  }, [rows, filter, query])

  async function approve(invoice: InvoiceRecord) {
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      await approveInvoice(invoice.id)
      await reload()
      setNotice(`Invoice ${invoice.invoice_number} approved.`)
    } catch (err) {
      setError(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-4">
      {error && <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
      {notice && <div className="rounded-lg border border-teal-200 bg-teal-50 px-4 py-3 text-sm text-teal-800">{notice}</div>}

      <section className={CARD}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
          <div className="flex flex-wrap gap-1" role="group" aria-label="Filter invoices">
            {FILTERS.map((f) => {
              const count = f.key === 'all' ? invoices.length : invoices.filter((i) => i.status === f.key).length
              return (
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
                  <span className={`ml-2 tabular-nums ${filter === f.key ? 'text-slate-300' : 'text-slate-400'}`}>{count}</span>
                </button>
              )
            })}
          </div>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search invoice, supplier or order"
            className={`${INPUT} max-w-xs`}
          />
        </div>

        {shown.length === 0 ? (
          <p className="px-4 py-12 text-center text-sm text-slate-500">
            {invoices.length === 0 ? 'No supplier invoices have been recorded yet.' : 'No invoices match this view.'}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[52rem] text-sm">
              <thead className="border-b border-slate-200 text-left text-xs text-slate-500">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Invoice</th>
                  <th className="px-4 py-2.5 font-medium">Order</th>
                  <th className="px-4 py-2.5 font-medium">Supplier</th>
                  <th className="px-4 py-2.5 font-medium">Recorded by</th>
                  <th className="px-4 py-2.5 text-right font-medium">Total</th>
                  <th className="px-4 py-2.5 font-medium">Status</th>
                  <th className="px-4 py-2.5" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {shown.map(({ invoice, order }) => (
                  <tr key={invoice.id} className="align-top">
                    <td className="px-4 py-3">
                      <p className="font-mono text-xs font-medium text-slate-900">{invoice.invoice_number}</p>
                      {invoice.status === 'DISPUTED' && invoice.match_notes && (
                        <p className="mt-1 max-w-sm text-xs text-rose-700">{invoice.match_notes}</p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {order ? (
                        <Link
                          to={`/dashboard/purchase-orders/${order.id}`}
                          className="font-mono text-xs text-teal-700 hover:underline"
                        >
                          {order.reference}
                        </Link>
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-800">{invoice.supplier}</td>
                    <td className="px-4 py-3 text-xs text-slate-500">{invoice.recorded_by}</td>
                    <td className="px-4 py-3 text-right tabular-nums text-slate-900">{naira(invoice.total_amount)}</td>
                    <td className="px-4 py-3">
                      <InvoiceStatusPill status={invoice.status} />
                    </td>
                    <td className="px-4 py-3 text-right">
                      {invoice.status === 'MATCHED' && canApprove && (
                        <button type="button" disabled={busy} onClick={() => approve(invoice)} className={BUTTON_SECONDARY}>
                          Approve
                        </button>
                      )}
                      {invoice.status === 'DISPUTED' && canApprove && (
                        <ResolveDispute
                          invoice={invoice}
                          onResolved={async (message) => {
                            await reload()
                            setNotice(message)
                          }}
                        />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}
