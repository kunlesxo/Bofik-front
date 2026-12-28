import { useEffect, useState, type FormEvent } from 'react'
import { isAxiosError } from 'axios'
import { Loader2, Trash2 } from 'lucide-react'

import {
  addCartLine,
  checkoutCart,
  getUnitCodes,
  openCart,
  removeCartLine,
  type Cart,
  type SalesOrder,
  type UnitCode,
} from '../api/unitcodes'
import { getMyStaffProfile } from '../api/profile'
import { DataTable, PageHeader, Panel, type Column } from '../ui/kit'
import CheckoutSteps, { BankAccountCard, type FlowStep } from '../ui/CheckoutSteps'

type CartLine = Cart['lines'][number]

const GENERIC_ERROR = 'Something went wrong. Please try again.'
const PRIMARY =
  'rounded-lg bg-[var(--surface-primary)] px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-[var(--surface-primary-hover)] disabled:opacity-60'
const SECONDARY =
  'rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-[13px] font-semibold text-[var(--surface-ink)] hover:bg-slate-50 disabled:opacity-60'
// The terminal sale is four boxes: 0 customer, 1 items, 2 complete sale, 3 receipt.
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
    return GENERIC_ERROR
  }
  if (error instanceof Error && error.message) return error.message
  return GENERIC_ERROR
}

function naira(value: string | number): string {
  return `₦${Number(value).toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

export default function SalesTerminalPage() {
  const [customerName, setCustomerName] = useState('')
  const [cart, setCart] = useState<Cart | null>(null)
  const [order, setOrder] = useState<SalesOrder | null>(null)
  // Every open code at the workplace. Sold-out codes stay here so their cart lines can still be removed.
  const [codes, setCodes] = useState<UnitCode[]>([])
  const [locationId, setLocationId] = useState<string | null>(null)
  const [selectedCode, setSelectedCode] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [step, setStep] = useState(0)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const sellable = codes.filter((c) => c.available_quantity > 0)
  const lineCount = cart?.lines.length ?? 0
  const cartTotal = Number(cart?.total_amount ?? 0)
  const editable = step === 1

  useEffect(() => {
    async function load() {
      try {
        const profile = await getMyStaffProfile()
        const locId = profile.workplace?.id
        if (!locId) throw new Error('No workplace assigned to your account.')
        setLocationId(locId)
        setCodes(await getUnitCodes({ location: locId, status: 'OPEN' }))
      } catch (err) {
        setError(errorText(err))
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  async function handleStartCart(e: FormEvent) {
    e.preventDefault()
    if (!locationId || !customerName.trim()) return
    setBusy(true)
    setError(null)
    try {
      setCart(await openCart(locationId, customerName.trim()))
      setOrder(null)
      setStep(1)
    } catch (err) {
      setError(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  async function handleAddLine(e: FormEvent) {
    e.preventDefault()
    if (!cart || !selectedCode || quantity < 1) return
    const code = codes.find((c) => c.id === selectedCode)
    if (!code) return
    setBusy(true)
    setError(null)
    try {
      setCart(await addCartLine(cart.id, code.product.id, quantity))
      setSelectedCode('')
      setQuantity(1)
    } catch (err) {
      setError(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  async function handleRemoveLine(productId: string) {
    if (!cart) return
    setBusy(true)
    setError(null)
    try {
      setCart(await removeCartLine(cart.id, productId))
    } catch (err) {
      setError(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  async function handleCheckout() {
    if (!cart) return
    setBusy(true)
    setError(null)
    try {
      const sold = await checkoutCart(cart.id)
      setOrder(sold)
      setStep(LAST_STEP)
      if (locationId) setCodes(await getUnitCodes({ location: locationId, status: 'OPEN' }))
    } catch (err) {
      setError(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  function startNewSale() {
    setCart(null)
    setOrder(null)
    setCustomerName('')
    setSelectedCode('')
    setQuantity(1)
    setError(null)
    setStep(0)
  }

  const flow: FlowStep[] = [
    {
      key: 'customer',
      title: 'Customer',
      summary: cart ? cart.customer_name : null,
      body: (
        <form onSubmit={handleStartCart} className="space-y-3">
          <input
            required
            value={customerName}
            onChange={(e) => setCustomerName(e.target.value)}
            placeholder="Customer name"
            className="form-input"
          />
          <button type="submit" disabled={busy || !locationId || !customerName.trim()} className={`${PRIMARY} w-full`}>
            {busy ? 'Opening…' : 'Start cart'}
          </button>
        </form>
      ),
    },
    {
      key: 'items',
      title: 'Add unit codes',
      summary: cart ? `${lineCount} item${lineCount === 1 ? '' : 's'} · ${naira(cartTotal)}` : null,
      body: cart && (
        <div className="space-y-4">
          <form onSubmit={handleAddLine} className="space-y-3">
            <select required value={selectedCode} onChange={(e) => setSelectedCode(e.target.value)} className="form-input">
              <option value="">Choose unit code…</option>
              {sellable.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.code} · {c.product.name} ({c.available_quantity} left)
                </option>
              ))}
            </select>
            <div className="flex gap-2">
              <input
                type="number"
                min={1}
                aria-label="Quantity"
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value))}
                className="form-input w-24"
              />
              <button type="submit" disabled={busy || !selectedCode || quantity < 1} className={`${SECONDARY} flex-1`}>
                Add to cart
              </button>
            </div>
          </form>
          <button type="button" disabled={busy || lineCount === 0} onClick={() => setStep(2)} className={`${PRIMARY} w-full`}>
            Continue to payment
          </button>
        </div>
      ),
    },
    {
      key: 'pay',
      title: 'Complete sale',
      summary: order ? `Order ${order.reference} · ${naira(order.total_amount)}` : null,
      body: cart && (
        <div className="space-y-3">
          <p className="text-[12px] text-slate-500">
            Completing the sale issues a bank account. The customer pays into it, and the goods are released once the bank confirms.
          </p>
          <div className="flex items-center justify-between rounded-lg bg-slate-50 px-4 py-3 text-[13px]">
            <span className="text-slate-500">Total</span>
            <span className="font-semibold text-slate-800">{naira(cartTotal)}</span>
          </div>
          <button type="button" disabled={busy || lineCount === 0} onClick={handleCheckout} className={`${PRIMARY} w-full`}>
            {busy ? 'Completing…' : 'Complete sale'}
          </button>
          <button
            type="button"
            onClick={() => setStep(1)}
            className="w-full text-[12px] font-semibold text-slate-500 hover:text-[var(--surface-ink)]"
          >
            Back to items
          </button>
        </div>
      ),
    },
    {
      key: 'receipt',
      title: 'Receipt',
      body: order && (
        <div className="space-y-3 text-[13px] text-slate-700">
          <p>
            Order <span className="font-semibold text-[var(--surface-ink)]">{order.reference}</span> placed for{' '}
            <span className="font-semibold text-[var(--surface-ink)]">{naira(order.total_amount)}</span>.
          </p>
          {order.virtual_account ? (
            <BankAccountCard accountNumber={order.virtual_account.account_number} bankName={order.virtual_account.bank_name} />
          ) : (
            <p className="text-[12px] text-amber-700">No bank account has been issued yet. Finance must check this order.</p>
          )}
          <button type="button" onClick={startNewSale} className={`${SECONDARY} w-full`}>
            Start new sale
          </button>
        </div>
      ),
    },
  ]

  const cartColumns: Column<CartLine>[] = [
    { header: 'Code', cell: (l) => <span className="font-mono text-[11px]">{l.unit_code ?? '—'}</span> },
    {
      header: 'Product',
      cell: (l) => (
        <>
          {l.product}
          {l.problem ? <span className="block text-[11px] text-rose-600">{l.problem}</span> : null}
        </>
      ),
    },
    { header: 'Qty', cell: (l) => l.quantity },
    { header: 'Price', cell: (l) => (l.unit_price == null ? '—' : naira(l.unit_price)) },
    { header: 'Total', cell: (l) => <span className="font-semibold">{l.line_total == null ? '—' : naira(l.line_total)}</span> },
    {
      header: '',
      className: 'text-right',
      cell: (l) =>
        editable ? (
          <button
            type="button"
            onClick={() => handleRemoveLine(l.product_id)}
            aria-label={`Remove ${l.product}`}
            className="text-rose-500 hover:text-rose-700"
          >
            <Trash2 size={16} />
          </button>
        ) : null,
    },
  ]

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center text-[var(--surface-accent-strong)]">
        <Loader2 className="animate-spin" size={32} />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Sales"
        title="Sales terminal"
        subtitle="Open a cart for a customer, add unit codes, then complete the sale to issue a bank account."
      />

      {error && <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] text-rose-700">{error}</div>}

      <div className="grid gap-6 xl:grid-cols-[440px_minmax(0,1fr)]">
        <section aria-label="Sale steps">
          <div className="mb-3 flex items-baseline justify-between gap-3">
            <h2 className="text-[15px] font-semibold text-[var(--surface-ink)]">New sale</h2>
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400">
              Step {step + 1} of {flow.length}
            </span>
          </div>
          <CheckoutSteps steps={flow} active={step} />
        </section>

        <Panel
          title={cart ? `Cart for ${cart.customer_name}` : 'Cart'}
          subtitle={cart ? `${cart.location} · ${editable ? 'Add or remove items' : 'Locked for payment'}` : 'Start a sale to add items'}
        >
          <DataTable columns={cartColumns} rows={cart?.lines ?? []} rowKey={(l) => l.product_id} empty="Cart is empty." />
          <div className="mt-4 flex items-center justify-between rounded-lg bg-[var(--surface-soft)] px-4 py-3">
            <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--surface-accent-strong)]">Total</span>
            <span className="text-xl font-bold text-[var(--surface-ink)]">{naira(cartTotal)}</span>
          </div>
        </Panel>
      </div>
    </div>
  )
}
