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
import CheckoutSteps, { BankAccountCard, type FlowStep } from '../ui/CheckoutSteps'
import type { Tone } from '../ui/tones'

const STATUS_TONE: Record<string, Tone> = { PENDING: 'amber', RELEASED: 'emerald', CANCELLED: 'slate' }
const STATUS_LABEL: Record<string, string> = { PENDING: 'Awaiting release', RELEASED: 'Released', CANCELLED: 'Cancelled' }
const PAYMENT_TONE: Record<string, Tone> = { UNPAID: 'rose', PARTIAL: 'amber', PAID: 'emerald' }
const PAYMENT_LABEL: Record<string, string> = { UNPAID: 'Unpaid', PARTIAL: 'Part paid', PAID: 'Paid' }
const STOCK_ROLES = ['Stock Officer', 'Warehouse Manager']

// The sale is a four-box flow: 0 customer, 1 products, 2 review and pay, 3 receipt.
const LAST_STEP = 3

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
  const [locations, setLocations] = useState<OrganizationalLocation[]>([])
  const [branchId, setBranchId] = useState('')
  const [customer, setCustomer] = useState('')
  const [branchCodes, setBranchCodes] = useState<{ branchId: string; codes: UnitCode[] }>({ branchId: '', codes: [] })
  const [wanted, setWanted] = useState<Record<string, string>>({})
  const [cart, setCart] = useState<Cart | null>(null)
  const [placed, setPlaced] = useState<SalesOrder | null>(null)
  const [step, setStep] = useState(0)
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
  const cartCount = cart?.lines.length ?? 0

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
      setStep(1)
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

  async function removeFromCart(productId: string) {
    if (!cart) return
    setBusy(true)
    try {
      setCart(await removeCartLine(cart.id, productId))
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
      setStep(LAST_STEP)
      setBranchCodes({ branchId: '', codes: [] })
      setBranchCodes({ branchId, codes: await getUnitCodes({ location: branchId, status: 'OPEN' }) })
      setOrders(await getSalesOrders())
    } catch (err) {
      setError(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  // Clears the finished sale and returns to the first box. The branch stays chosen.
  function startAnotherSale() {
    setCart(null)
    setPlaced(null)
    setCustomer('')
    setWanted({})
    setError(null)
    setStep(0)
  }

  const flow: FlowStep[] = [
    {
      key: 'customer',
      title: 'Customer and branch',
      summary: cart ? `${cart.customer_name} · ${cart.location}` : null,
      body: (
        <div className="space-y-3">
          <select className="form-input" value={branchId} onChange={(e) => setBranchId(e.target.value)}>
            <option value="">Choose branch…</option>
            {locations.map((l) => <option key={l.id} value={l.id}>{l.code} · {l.name}</option>)}
          </select>
          <input className="form-input" placeholder="Customer name" value={customer} onChange={(e) => setCustomer(e.target.value)} />
          <button type="button" disabled={busy || !branchId || !customer.trim()} onClick={startCart}
            className="w-full rounded-lg bg-[var(--surface-primary)] px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-[var(--surface-primary-hover)] disabled:opacity-60">
            Open cart
          </button>
        </div>
      ),
    },
    {
      key: 'products',
      title: 'Add products',
      summary: cart ? `${cartCount} product${cartCount === 1 ? '' : 's'} · ${naira(cartTotal)}` : null,
      body: cart && (
        <div className="space-y-4">
          {visibleCodes.length === 0 ? (
            <EmptyNote text="No open unit codes at this branch." />
          ) : (
            <ul className="divide-y divide-slate-100">
              {visibleCodes.map((c) => (
                <li key={c.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-semibold text-slate-800">{c.product.name}</p>
                    <p className="text-[11px] text-slate-400">
                      <span className="font-semibold text-slate-500">{c.code}</span> · {naira(c.price)} · {c.available_quantity.toLocaleString()} {c.unit_of_measure.code.toLowerCase()} available
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <input type="number" min={1} max={c.available_quantity} aria-label={`Quantity of ${c.product.name}`}
                      className="form-input w-20" value={wanted[c.id] ?? ''}
                      onChange={(e) => setWanted({ ...wanted, [c.id]: e.target.value })} />
                    <button type="button" disabled={busy || !wanted[c.id]} onClick={() => addToCart(c)}
                      className="rounded-md bg-[var(--surface-primary)] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[var(--surface-primary-hover)] disabled:opacity-40">
                      Add
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <div className="flex items-center justify-between gap-3 rounded-lg bg-slate-50 px-3 py-2.5 text-[12px]">
            <span className="text-slate-500">{cartCount} in cart</span>
            <button type="button" disabled={busy || cartCount === 0} onClick={() => setStep(2)}
              className="rounded-md bg-[var(--surface-primary)] px-3 py-1.5 text-[12px] font-semibold text-white hover:bg-[var(--surface-primary-hover)] disabled:opacity-40">
              Review order
            </button>
          </div>
        </div>
      ),
    },
    {
      key: 'review',
      title: 'Review and pay',
      summary: placed ? `Order ${placed.reference} · ${naira(placed.total_amount)}` : null,
      body: cart && (
        <div className="space-y-4">
          <div className="flex items-baseline justify-between gap-3 text-[12px] text-slate-500">
            <span className="min-w-0 truncate">{cart.customer_name} · {cart.location}</span>
            <span className="shrink-0">{cartCount} product{cartCount === 1 ? '' : 's'}</span>
          </div>
          {cart.lines.length === 0 && <EmptyNote text="The cart is empty. Add products first." />}
          {cart.lines.length > 0 && (
            <ul className="divide-y divide-slate-100 border-y border-slate-100">
              {cart.lines.map((line) => (
                <li key={line.product_id} className="flex items-start justify-between gap-4 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-semibold text-[var(--surface-ink)]">{line.product}</p>
                    <p className="mt-0.5 font-mono text-[11px] text-slate-400">{line.unit_code ?? 'No live unit'}</p>
                    <p className="mt-0.5 text-[12px] tabular-nums text-slate-500">
                      {line.quantity} × {naira(line.unit_price ?? 0)}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1.5">
                    <span className="text-[13px] font-semibold tabular-nums text-slate-800">{naira(line.line_total ?? 0)}</span>
                    <button type="button" onClick={() => removeFromCart(line.product_id)} className="text-[11px] font-semibold text-rose-600 hover:underline">Remove</button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <div className="flex items-end justify-between gap-3 rounded-xl bg-slate-50 px-4 py-3">
            <span className="text-[12px] text-slate-500">Total due</span>
            <span className="text-[20px] font-semibold tabular-nums tracking-tight text-[var(--surface-ink)]">{naira(cartTotal)}</span>
          </div>
          <button type="button" disabled={busy || cart.lines.length === 0} onClick={checkout}
            className="w-full rounded-lg bg-[var(--surface-primary)] px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-[var(--surface-primary-hover)] disabled:opacity-60">
            Check out and issue bank account
          </button>
          <button type="button" onClick={() => setStep(1)}
            className="w-full text-[12px] font-semibold text-slate-500 hover:text-[var(--surface-ink)]">
            Back to products
          </button>
        </div>
      ),
    },
    {
      key: 'receipt',
      title: 'Receipt and bank account',
      body: placed && (
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[12px] text-slate-500">Order reference</p>
                <p className="mt-0.5 font-mono text-[15px] font-semibold text-[var(--surface-ink)]">{placed.reference}</p>
              </div>
              <Badge tone={placed.virtual_account ? 'amber' : 'rose'}>
                {placed.virtual_account ? 'Awaiting payment' : 'Finance check needed'}
              </Badge>
            </div>
            <div className="mt-4 flex items-end justify-between border-t border-slate-100 pt-4">
              <span className="text-[12px] text-slate-500">Amount to pay</span>
              <span className="text-[22px] font-semibold tabular-nums tracking-tight text-[var(--surface-ink)]">{naira(placed.total_amount)}</span>
            </div>
          </div>
          {placed.virtual_account ? (
            <>
              <p className="text-[12px] leading-5 text-slate-500">
                Ask the customer to pay into this account. The goods are released once the bank confirms the payment.
              </p>
              <BankAccountCard accountNumber={placed.virtual_account.account_number} bankName={placed.virtual_account.bank_name} />
            </>
          ) : (
            <p className="rounded-lg bg-amber-50 px-3 py-2 text-[12px] text-amber-700">No bank account has been issued yet. Finance must check this order.</p>
          )}
          <button type="button" onClick={startAnotherSale}
            className="w-full rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-[13px] font-semibold text-[var(--surface-ink)] hover:bg-slate-50">
            Start another sale
          </button>
        </div>
      ),
    },
  ]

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
    { header: 'Payment', cell: (o) => <Badge tone={PAYMENT_TONE[o.payment_status]}>{PAYMENT_LABEL[o.payment_status]}</Badge> },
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

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Sales"
        title="Sales orders"
        subtitle="Build a cart with any products at your branch. Checkout gives the customer a bank account to pay into. Stock is released once payment is verified."
      />

      {error && <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] text-rose-700">{error}</div>}
      {notice && <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] text-emerald-700">{notice}</div>}

      <div className="grid gap-6 xl:grid-cols-[1fr_520px]">
        <Panel title="Orders" subtitle={isStock ? 'Release goods once payment is verified' : 'Orders you have placed at your branches'}>
          {loading ? <EmptyNote text="Loading orders…" /> : (
            <DataTable columns={orderColumns} rows={orders} rowKey={(o) => o.reference} empty="No orders yet." />
          )}
        </Panel>

        <div className="space-y-6">
          {!isStock && (
            <section aria-label="New sale">
              <div className="mb-3 flex items-baseline justify-between gap-3">
                <h2 className="text-[15px] font-semibold text-[var(--surface-ink)]">New sale</h2>
                <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
                  Step {step + 1} of {flow.length}
                </span>
              </div>
              <CheckoutSteps steps={flow} active={step} />
            </section>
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
