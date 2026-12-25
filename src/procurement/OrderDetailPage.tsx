import { useState, type FormEvent, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'

import { approveInvoice, approveOrder, receiveGoods, recordInvoice, type PurchaseOrderRecord } from '../api/procurement'
import { useProcurement } from './ProcurementFrame'
import { ResolveDispute } from './ResolveDispute'
import {
  APPROVE_ROLES,
  BUTTON_PRIMARY,
  BUTTON_SECONDARY,
  CARD,
  errorText,
  INPUT,
  INVOICE_APPROVE_ROLES,
  INVOICE_ROLES,
  InvoiceStatusPill,
  naira,
  OrderStatusPill,
  orderedUnits,
  RECEIVE_ROLES,
  receivedUnits,
} from './shared'

const STAGES = ['Raised', 'Approved', 'Received', 'Invoice approved']

function stageFlags(order: PurchaseOrderRecord): boolean[] {
  return [
    true,
    order.status !== 'AWAITING_APPROVAL' && order.status !== 'CANCELLED',
    order.status === 'RECEIVED',
    order.invoices.some((invoice) => invoice.status === 'APPROVED'),
  ]
}

function Stepper({ order }: { order: PurchaseOrderRecord }) {
  const flags = stageFlags(order)
  const current = flags.findIndex((done) => !done)
  return (
    <ol className="grid grid-cols-4 gap-3" aria-label="Order progress">
      {STAGES.map((label, index) => {
        const done = flags[index]
        const isCurrent = index === current
        return (
          <li key={label} className="space-y-2">
            <div
              className={`h-1.5 rounded-full ${done ? 'bg-teal-600' : isCurrent ? 'bg-amber-400' : 'bg-slate-200'}`}
            />
            <p
              className={`text-xs ${
                done ? 'font-medium text-slate-900' : isCurrent ? 'font-medium text-amber-800' : 'text-slate-400'
              }`}
            >
              {label}
            </p>
          </li>
        )
      })}
    </ol>
  )
}

function Notice({ tone, children }: { tone: 'ok' | 'error'; children: ReactNode }) {
  const style = tone === 'ok' ? 'border-teal-200 bg-teal-50 text-teal-800' : 'border-rose-200 bg-rose-50 text-rose-700'
  return <div className={`rounded-lg border px-4 py-3 text-sm ${style}`}>{children}</div>
}

function SectionTitle({ title, note }: { title: string; note: string }) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200 px-5 py-3">
      <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
      <p className="text-xs text-slate-500">{note}</p>
    </div>
  )
}

export default function OrderDetailPage() {
  const { id } = useParams()
  const { orders, profile, reload } = useProcurement()
  const order = orders.find((candidate) => candidate.id === id) ?? null

  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [receiveQty, setReceiveQty] = useState<Record<string, string>>({})
  const [invoiceNumber, setInvoiceNumber] = useState('')
  const [invoiceQty, setInvoiceQty] = useState<Record<string, string>>({})
  const [invoicePrice, setInvoicePrice] = useState<Record<string, string>>({})

  if (!order) {
    return (
      <div className={`${CARD} px-6 py-12 text-center`}>
        <p className="text-sm text-slate-600">This order could not be found.</p>
        <Link to="/dashboard/purchase-orders" className="mt-3 inline-block text-sm font-medium text-teal-700">
          Back to orders
        </Link>
      </div>
    )
  }

  const role = profile.primary_role
  const isMine = order.created_by === profile.email
  const received = receivedUnits(order)
  const ordered = orderedUnits(order)
  const dueLines = order.lines.filter((line) => line.quantity_received < line.quantity_ordered)
  const invoicedLines = order.lines.filter((line) => line.quantity_received > 0)

  const canApprove = order.status === 'AWAITING_APPROVAL' && APPROVE_ROLES.includes(role)
  const canReceive =
    (order.status === 'APPROVED' || order.status === 'PARTLY_RECEIVED') && RECEIVE_ROLES.includes(role)
  const canInvoice = received > 0 && order.status !== 'CANCELLED' && INVOICE_ROLES.includes(role)
  const canApproveInvoices = INVOICE_APPROVE_ROLES.includes(role)

  async function run(action: () => Promise<unknown>, message: string) {
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      await action()
      await reload()
      setNotice(message)
    } catch (err) {
      setError(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  function submitReceipt(event: FormEvent) {
    event.preventDefault()
    const over = order!.lines.find(
      (line) => Number(receiveQty[line.id] || 0) > line.quantity_ordered - line.quantity_received,
    )
    if (over) {
      setError(`${over.product}: you can receive at most ${over.quantity_ordered - over.quantity_received} more.`)
      return
    }
    const lines = Object.entries(receiveQty)
      .map(([lineId, quantity]) => ({ order_line_id: lineId, quantity_received: Number(quantity) }))
      .filter((line) => line.quantity_received > 0)
    if (lines.length === 0) {
      setError('Enter the quantity received for at least one line.')
      return
    }
    void run(async () => {
      await receiveGoods(order!.id, lines)
      setReceiveQty({})
    }, 'Receipt recorded.')
  }

  function useReceivedQuantities() {
    const quantities: Record<string, string> = {}
    const prices: Record<string, string> = {}
    for (const line of invoicedLines) {
      quantities[line.id] = String(line.quantity_received)
      prices[line.id] = line.unit_price
    }
    setInvoiceQty(quantities)
    setInvoicePrice(prices)
  }

  function submitInvoice(event: FormEvent) {
    event.preventDefault()
    if (!invoiceNumber.trim()) {
      setError("Enter the invoice number from the supplier's document.")
      return
    }
    const lines = order!.lines
      .filter((line) => Number(invoiceQty[line.id] || 0) > 0)
      .map((line) => ({
        order_line_id: line.id,
        quantity_invoiced: Number(invoiceQty[line.id]),
        unit_price: invoicePrice[line.id] || line.unit_price,
      }))
    if (lines.length === 0) {
      setError('Enter the quantity invoiced for at least one line.')
      return
    }
    void run(async () => {
      await recordInvoice(order!.id, invoiceNumber.trim(), lines)
      setInvoiceNumber('')
      setInvoiceQty({})
      setInvoicePrice({})
    }, 'Invoice recorded and checked against the order.')
  }

  return (
    <div className="space-y-6">
      <Link to="/dashboard/purchase-orders" className="text-sm text-slate-500 hover:text-slate-800">
        ← All orders
      </Link>

      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="font-mono text-xs text-slate-500">{order.reference}</p>
          <h2 className="mt-1 text-xl font-semibold text-slate-900">{order.supplier.name}</h2>
          <p className="mt-1 text-sm text-slate-600">
            Delivers to {order.location.name} · raised by {order.created_by}
            {order.approved_by ? ` · approved by ${order.approved_by}` : ''}
          </p>
        </div>
        <div className="text-right">
          <OrderStatusPill status={order.status} />
          <p className="mt-2 text-2xl font-semibold tabular-nums text-slate-900">{naira(order.total_amount)}</p>
        </div>
      </header>

      <section className={`${CARD} p-5`}>
        <Stepper order={order} />
      </section>

      {error && <Notice tone="error">{error}</Notice>}
      {notice && <Notice tone="ok">{notice}</Notice>}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <section className={CARD}>
            <SectionTitle title="Lines" note={`${received} of ${ordered} units received`} />
            <div className="overflow-x-auto">
              <table className="w-full min-w-[40rem] text-sm">
                <thead className="text-left text-xs text-slate-500">
                  <tr>
                    <th className="px-5 py-2.5 font-medium">Product</th>
                    <th className="px-3 py-2.5 font-medium">Unit</th>
                    <th className="px-3 py-2.5 text-right font-medium">Ordered</th>
                    <th className="px-3 py-2.5 text-right font-medium">Received</th>
                    <th className="px-3 py-2.5 text-right font-medium">Due</th>
                    <th className="px-3 py-2.5 text-right font-medium">Unit price</th>
                    <th className="px-5 py-2.5 text-right font-medium">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {order.lines.map((line) => (
                    <tr key={line.id}>
                      <td className="px-5 py-3 font-medium text-slate-900">{line.product}</td>
                      <td className="px-3 py-3 text-slate-600">{line.unit}</td>
                      <td className="px-3 py-3 text-right tabular-nums">{line.quantity_ordered}</td>
                      <td className="px-3 py-3 text-right tabular-nums">{line.quantity_received}</td>
                      <td className="px-3 py-3 text-right tabular-nums text-slate-600">
                        {line.quantity_ordered - line.quantity_received}
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums">{naira(line.unit_price)}</td>
                      <td className="px-5 py-3 text-right tabular-nums font-medium">{naira(line.line_total)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section className={CARD}>
            <SectionTitle
              title="Supplier invoices"
              note={order.invoices.length === 0 ? 'None recorded' : `${order.invoices.length} recorded`}
            />
            {order.invoices.length === 0 ? (
              <p className="px-5 py-6 text-sm text-slate-500">
                Invoices appear here once the supplier's invoice has been recorded against this order.
              </p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {order.invoices.map((invoice) => (
                  <li key={invoice.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                    <div>
                      <p className="font-mono text-xs font-medium text-slate-900">{invoice.invoice_number}</p>
                      {invoice.match_notes && (
                        <p className="mt-0.5 text-xs text-rose-700">{invoice.match_notes}</p>
                      )}
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="tabular-nums text-sm text-slate-900">{naira(invoice.total_amount)}</span>
                      <InvoiceStatusPill status={invoice.status as 'MATCHED' | 'DISPUTED' | 'APPROVED'} />
                      {invoice.status === 'MATCHED' && canApproveInvoices && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => run(() => approveInvoice(invoice.id), 'Invoice approved.')}
                          className={BUTTON_SECONDARY}
                        >
                          Approve
                        </button>
                      )}
                      {invoice.status === 'DISPUTED' && canApproveInvoices && (
                        <ResolveDispute
                          invoice={invoice}
                          onResolved={async (message) => {
                            await reload()
                            setNotice(message)
                          }}
                        />
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="space-y-6">
          {canApprove && (
            <section className={`${CARD} space-y-3 p-5`}>
              <h2 className="text-sm font-semibold text-slate-900">Approve this order</h2>
              <p className="text-sm text-slate-600">Check the lines and total, then approve.</p>
              {isMine && (
                <p className="text-xs text-amber-700">You raised this order, so another approver must approve it.</p>
              )}
              <button
                type="button"
                disabled={busy || isMine}
                onClick={() => run(() => approveOrder(order.id), 'Order approved.')}
                className={`${BUTTON_PRIMARY} w-full`}
              >
                Approve order
              </button>
            </section>
          )}

          {canReceive && (
            <form onSubmit={submitReceipt} className={`${CARD} space-y-4 p-5`}>
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Record receipt</h2>
                <p className="mt-1 text-sm text-slate-600">Enter what was counted at the door. Leave a line empty if nothing arrived.</p>
              </div>
              <ul className="space-y-3">
                {dueLines.map((line) => {
                  const due = line.quantity_ordered - line.quantity_received
                  return (
                    <li key={line.id}>
                      <label className="block text-xs text-slate-600">
                        <span className="font-medium text-slate-900">{line.product}</span>
                        <span className="ml-1 text-slate-500">· {due} still due</span>
                        <input
                          type="number"
                          min={0}
                          max={due}
                          value={receiveQty[line.id] ?? ''}
                          onChange={(event) => setReceiveQty({ ...receiveQty, [line.id]: event.target.value })}
                          className={`${INPUT} mt-1`}
                        />
                      </label>
                    </li>
                  )
                })}
              </ul>
              <button type="submit" disabled={busy} className={`${BUTTON_PRIMARY} w-full`}>
                Record receipt
              </button>
            </form>
          )}

          {canInvoice && (
            <form onSubmit={submitInvoice} className={`${CARD} space-y-4 p-5`}>
              <div>
                <h2 className="text-sm font-semibold text-slate-900">Record supplier invoice</h2>
                <p className="mt-1 text-sm text-slate-600">Copy the supplier's figures exactly. Finance checks them against the order.</p>
              </div>
              <label className="block text-xs text-slate-600">
                Invoice number
                <input
                  value={invoiceNumber}
                  onChange={(event) => setInvoiceNumber(event.target.value)}
                  className={`${INPUT} mt-1`}
                />
              </label>
              <div className="flex items-center justify-between">
                <p className="text-xs text-slate-500">Quantity and unit price per line</p>
                <button type="button" onClick={useReceivedQuantities} className="text-xs font-medium text-teal-700 hover:underline">
                  Use received quantities
                </button>
              </div>
              <ul className="space-y-3">
                {invoicedLines.map((line) => (
                  <li key={line.id} className="space-y-1.5">
                    <p className="text-xs font-medium text-slate-900">{line.product}</p>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="number"
                        min={0}
                        aria-label={`Quantity invoiced for ${line.product}`}
                        placeholder={`Received ${line.quantity_received}`}
                        value={invoiceQty[line.id] ?? ''}
                        onChange={(event) => setInvoiceQty({ ...invoiceQty, [line.id]: event.target.value })}
                        className={INPUT}
                      />
                      <input
                        type="number"
                        min={0}
                        step="0.01"
                        aria-label={`Unit price invoiced for ${line.product}`}
                        placeholder={line.unit_price}
                        value={invoicePrice[line.id] ?? ''}
                        onChange={(event) => setInvoicePrice({ ...invoicePrice, [line.id]: event.target.value })}
                        className={INPUT}
                      />
                    </div>
                  </li>
                ))}
              </ul>
              <button type="submit" disabled={busy} className={`${BUTTON_PRIMARY} w-full`}>
                Record invoice
              </button>
            </form>
          )}

          {!canApprove && !canReceive && !canInvoice && (
            <section className={`${CARD} p-5 text-sm text-slate-500`}>
              Nothing is needed from your role on this order right now.
            </section>
          )}
        </aside>
      </div>
    </div>
  )
}
