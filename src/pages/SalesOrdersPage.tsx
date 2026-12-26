import DailySheet from '../components/DailySheet'
import ConfirmPayment from '../components/ConfirmPayment'
import { useEffect, useMemo, useState } from 'react'
import { isAxiosError } from 'axios'

import {
  addCartLine,
  cancelSalesOrder,
  checkoutCart,
  getSalesOrders,
  getUnitCodes,
  openCart,
  releaseSalesOrder,
  removeCartLine,
  type Cart,
  type SalesOrder,
  type UnitCode,
} from '../api/unitcodes'
import { getLocations, type OrganizationalLocation } from '../api/locations'
import { getMyStaffProfile } from '../api/profile'
import { Badge, DataTable, EmptyNote, PageHeader, Panel, type Column } from '../ui/kit'
import type { Tone } from '../ui/tones'

const STATUS_TONE: Record<string, Tone> = { PENDING: 'amber', RELEASED: 'emerald', CANCELLED: 'slate' }
const STATUS_LABEL: Record<string, string> = { PENDING: 'Awaiting release', RELEASED: 'Released', CANCELLED: 'Cancelled' }
const PAYMENT_TONE: Record<string, Tone> = { UNPAID: 'rose', PARTIAL: 'amber', PAID: 'emerald' }
const PAYMENT_LABEL: Record<string, string> = { UNPAID: 'Unpaid', PARTIAL: 'Part paid', PAID: 'Paid' }
const STOCK_ROLES = ['Stock Officer', 'Warehouse Manager']

function errorText(error: unknown): string {
  if (isAxiosError(error)) {
    const detail = error.response?.data?.detail
    if (typeof detail === 'string') return detail
    if (detail && typeof detail === 'object') {
      return Object.values(detail as Record<string, unknown>).flat().map(String).join(' ')
    }
    const lines = error.response?.data?.lines
    if (Array.isArray(lines)) return lines.join(' ')
  }
  return 'Something went wrong. Please try again.'
}

function naira(value: string | number): string {
  return `₦${Number(value).toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

export default function SalesOrdersPage() {
  const [role, setRole] = useState('')
  const [orders, setOrders] = useState<SalesOrder[]>([])
  const [find, setFind] = useState('')
  const [locations, setLocations] = useState<OrganizationalLocation[]>([])
  const [branchId, setBranchId] = useState('')
  const [customer, setCustomer] = useState('')
  const [branchCodes, setBranchCodes] = useState<{ branchId: string; codes: UnitCode[] }>({ branchId: '', codes: [] })
  const [wanted, setWanted] = useState<Record<string, string>>({})
  const [cart, setCart] = useState<Cart | null>(null)
  const [placed, setPlaced] = useState<SalesOrder | null>(null)
  const [selectedRef, setSelectedRef] = useState<string | null>(null)
  const [cancelReason, setCancelReason] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const isStock = STOCK_ROLES.includes(role)
  const visibleCodes = branchCodes.branchId === branchId ? branchCodes.codes : []
  const selected = orders.find((o) => o.reference === selectedRef) ?? null
  const cartTotal = useMemo(() => Number(cart?.total_amount ?? 0), [cart])

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const [profile, list, locs] = await Promise.all([
          getMyStaffProfile(),
          getSalesOrders(),
          getLocations().catch(() => [] as OrganizationalLocation[]),
        ])
        if (cancelled) return
        setRole(profile.primary_role)
        setOrders(list)
        setLocations(locs)
        if (locs.length === 1) setBranchId(locs[0].id)
      } catch (err) {
        if (!cancelled) setError(errorText(err))
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!branchId) return
    let cancelled = false
    getUnitCodes({ location: branchId, status: 'OPEN' })
      .then((codes) => { if (!cancelled) setBranchCodes({ branchId, codes }) })
      .catch((err) => { if (!cancelled) setError(errorText(err)) })
    return () => {
      cancelled = true
    }
  }, [branchId])

  async function run(action: () => Promise<unknown>, message: string) {
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      await action()
      setOrders(await getSalesOrders())
      setNotice(message)
    } catch (err) {
      setError(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  async function startCart() {
    setBusy(true)
    setError(null)
    try {
      const created = await openCart(branchId, customer.trim())
      setCart(created)
      setPlaced(null)
      setWanted({})
    } catch (err) {
      setError(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  async function addToCart(code: UnitCode) {
    if (!cart) return
    const quantity = Number(wanted[code.id] || 0)
    if (quantity <= 0) return
    setBusy(true)
    setError(null)
    try {
      setCart(await addCartLine(cart.id, code.product.id, quantity))
      setWanted({ ...wanted, [code.id]: '' })
    } catch (err) {
      setError(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  async function removeFromCart(unitCode: string) {
    if (!cart) return
    const code = visibleCodes.find((c) => c.code === unitCode)
    if (!code) return
    setBusy(true)
    try {
      setCart(await removeCartLine(cart.id, code.product.id))
    } catch (err) {
      setError(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  async function checkout() {
    if (!cart) return
    setBusy(true)
    setError(null)
    try {
      const order = await checkoutCart(cart.id)
      setPlaced(order)
      setCart(null)
      setCustomer('')
      setBranchCodes({ branchId: '', codes: [] })
      setBranchCodes({ branchId, codes: await getUnitCodes({ location: branchId, status: 'OPEN' }) })
      setOrders(await getSalesOrders())
    } catch (err) {
      setError(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  const orderColumns: Column<SalesOrder>[] = [
    {
      header: 'Reference',
      cell: (o) => (
        <div>
          <p className="font-semibold text-slate-800">{o.reference}</p>
          <p className="text-[11px] text-slate-400">{o.customer_name} · {o.location}</p>
        </div>
      ),
    },
    { header: 'Items', cell: (o) => o.lines.map((l) => `${l.quantity} × ${l.unit_code}`).join(', ') },
    { header: 'Total', cell: (o) => naira(o.total_amount) },
    { header: 'Payment', cell: (o) => (
      <>
        <Badge tone={PAYMENT_TONE[o.payment_status]}>{PAYMENT_LABEL[o.payment_status]}</Badge>
        {o.status !== 'CANCELLED' && <a href={`/receipt/${o.reference}`} className="ml-2 text-xs font-semibold text-teal-700 underline">Receipt</a>}
        {!isStock && o.status === 'PENDING' && o.payment_status !== 'PAID' && <ConfirmPayment reference={o.reference} />}
      </>
    ) },
    { header: 'Status', cell: (o) => <Badge tone={STATUS_TONE[o.status]}>{STATUS_LABEL[o.status]}</Badge> },
    {
      header: '',
      className: 'text-right',
      cell: (o) => (
        <button type="button" onClick={() => setSelectedRef(o.reference)}
          className={`rounded-md px-2.5 py-1 text-[11px] font-semibold ${
            selectedRef === o.reference ? 'bg-teal-600 text-white' : 'border border-slate-200 text-slate-600 hover:bg-slate-50'
          }`}>
          Open
        </button>
      ),
    },
  ]

  const codeColumns: Column<UnitCode>[] = [
    { header: 'Unit code', cell: (c) => <span className="font-semibold">{c.code}</span> },
    { header: 'Product', cell: (c) => c.product.name },
    { header: 'Price', cell: (c) => naira(c.price) },
    { header: 'Available', cell: (c) => `${c.available_quantity.toLocaleString()} ${c.unit_of_measure.code.toLowerCase()}` },
    {
      header: 'Quantity',
      cell: (c) => (
        <div className="flex gap-2">
          <input type="number" min={1} max={c.available_quantity} className="form-input w-20"
            value={wanted[c.id] ?? ''} onChange={(e) => setWanted({ ...wanted, [c.id]: e.target.value })} />
          <button type="button" disabled={busy || !cart || !wanted[c.id]}
            onClick={() => addToCart(c)}
            className="rounded-md bg-[#123447] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[#19485d] disabled:opacity-40">
            Add
          </button>
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Sales"
        title="Sales orders"
        subtitle="Build a cart with any products at your branch. Checkout gives the customer a bank account to pay into. Stock is released once payment is verified."
      />

      {error && <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] text-rose-700">{error}</div>}
      {notice && <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] text-emerald-700">{notice}</div>}

      {placed && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-[13px] text-emerald-800">
          <p className="font-semibold">Order {placed.reference} placed for {naira(placed.total_amount)}.</p>
          <ConfirmPayment key={placed.reference} reference={placed.reference} />
          {placed.virtual_account ? (
            <p className="mt-2">
              Ask the customer to pay into <span className="font-semibold">{placed.virtual_account.account_number}</span> ({placed.virtual_account.bank_name}).
              The goods are released once the bank confirms the payment.
            </p>
          ) : (
            <p className="mt-2">No bank account has been issued yet. Finance must check this order.</p>
          )}
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[1fr_420px]">
        <Panel title="Orders" subtitle={isStock ? 'Release goods once payment is verified' : 'Orders you have placed at your branches'}>
          {loading ? <EmptyNote text="Loading orders…" /> : (
            <>
            <div className="mb-3 flex flex-wrap gap-2">
              <input value={find} onChange={(e) => setFind(e.target.value)} placeholder="Reference code or customer" aria-label="Find an order" className="form-input !w-64" />
              <DailySheet orders={orders} />
            </div>
            <DataTable columns={orderColumns} rows={orders.filter((o) => `${o.reference} ${o.customer_name}`.toLowerCase().includes(find.trim().toLowerCase()))} rowKey={(o) => o.reference} empty="No matching orders." />
            </>
          )}
        </Panel>

        <div className="space-y-6">
          {!isStock && !cart && (
            <Panel title="Start a sale" subtitle="Choose the branch and the customer">
              <div className="space-y-3">
                <select className="form-input" value={branchId} onChange={(e) => setBranchId(e.target.value)}>
                  <option value="">Choose branch…</option>
                  {locations.map((l) => <option key={l.id} value={l.id}>{l.code} · {l.name}</option>)}
                </select>
                <input className="form-input" placeholder="Customer name" value={customer} onChange={(e) => setCustomer(e.target.value)} />
                <button type="button" disabled={busy || !branchId || !customer.trim()} onClick={startCart}
                  className="w-full rounded-lg bg-[#123447] px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-[#19485d] disabled:opacity-60">
                  Open cart
                </button>
              </div>
            </Panel>
          )}

          {!isStock && cart && (
            <>
              <Panel title={`Cart for ${cart.customer_name}`} subtitle={`${cart.lines.length} product${cart.lines.length === 1 ? '' : 's'} · ${cart.location}`}>
                <div className="space-y-3">
                  {cart.lines.length === 0 && <EmptyNote text="Add products from the list below." />}
                  {cart.lines.map((line) => (
                    <div key={line.unit_code} className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-[12px]">
                      <div>
                        <p className="font-semibold text-slate-800">{line.product}</p>
                        <p className="text-[11px] text-slate-400">{line.quantity} {line.unit.toLowerCase()} × {naira(line.unit_price)} · {line.unit_code}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-semibold">{naira(line.line_total)}</span>
                        <button type="button" onClick={() => removeFromCart(line.unit_code)} className="text-[11px] text-rose-600 hover:underline">Remove</button>
                      </div>
                    </div>
                  ))}
                  <div className="flex items-center justify-between rounded-lg bg-slate-50 px-4 py-3 text-[13px]">
                    <span className="text-slate-500">Total</span>
                    <span className="font-semibold text-slate-800">{naira(cartTotal)}</span>
                  </div>
                  <button type="button" disabled={busy || cart.lines.length === 0} onClick={checkout}
                    className="w-full rounded-lg bg-[#123447] px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-[#19485d] disabled:opacity-60">
                    Check out and issue bank account
                  </button>
                </div>
              </Panel>
              <Panel title="Add products" subtitle="Pick the unit codes and quantities to sell">
                <DataTable columns={codeColumns} rows={visibleCodes} rowKey={(c) => c.id} empty="No open unit codes at this branch." />
              </Panel>
            </>
          )}

          {selected && (
            <Panel title={selected.reference} subtitle={`${selected.customer_name} · ${selected.location}`}>
              <div className="space-y-3 text-[12px] text-slate-600">
                <div className="flex gap-2">
                  <Badge tone={STATUS_TONE[selected.status]}>{STATUS_LABEL[selected.status]}</Badge>
                  <Badge tone={PAYMENT_TONE[selected.payment_status]}>{PAYMENT_LABEL[selected.payment_status]}</Badge>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div><p className="text-[10px] uppercase text-slate-400">Total</p><p className="font-semibold">{naira(selected.total_amount)}</p></div>
                  <div><p className="text-[10px] uppercase text-slate-400">Paid so far</p><p className="font-semibold">{naira(selected.amount_paid)}</p></div>
                </div>
                {Number(selected.overpaid) > 0 && <p className="text-amber-700">Overpaid by {naira(selected.overpaid)}. Finance to refund or credit.</p>}
                {selected.virtual_account && selected.status === 'PENDING' && (
                  <p>Bank account: <span className="font-semibold">{selected.virtual_account.account_number}</span> ({selected.virtual_account.bank_name})</p>
                )}
                <ul className="space-y-1 border-t border-slate-100 pt-3">
                  {selected.lines.map((l) => (
                    <li key={l.unit_code} className="flex justify-between">
                      <span>{l.quantity} × {l.unit_code} @ {naira(l.unit_price)}</span>
                      <span className="font-semibold">{naira(l.line_total)}</span>
                    </li>
                  ))}
                </ul>
                {selected.status === 'PENDING' && isStock && (
                  <button type="button" disabled={busy || selected.payment_status !== 'PAID'}
                    onClick={() => run(() => releaseSalesOrder(selected.reference), 'Goods released. Stock updated.')}
                    className="w-full rounded-lg bg-emerald-600 px-3 py-2 font-semibold text-white hover:bg-emerald-700 disabled:opacity-50">
                    {selected.payment_status === 'PAID' ? 'Release goods' : 'Waiting for payment'}
                  </button>
                )}
                {selected.status === 'PENDING' && !isStock && selected.amount_paid === '0.00' && (
                  <div className="space-y-2 border-t border-slate-100 pt-3">
                    <input className="form-input" placeholder="Reason to cancel" value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} />
                    <button type="button" disabled={busy || !cancelReason.trim()}
                      onClick={() => run(() => cancelSalesOrder(selected.reference, cancelReason.trim()), 'Order cancelled. Stock returned to the code.')}
                      className="w-full rounded-lg border border-rose-200 px-3 py-2 font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-60">
                      Cancel order
                    </button>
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
