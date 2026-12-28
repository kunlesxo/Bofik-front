import { useEffect, useState, type FormEvent } from 'react'
import { isAxiosError } from 'axios'
import { Loader2, Minus, Plus, Printer, Search, Trash2 } from 'lucide-react'

import {
  addCartLine,
  checkoutCart,
  getSalesOrderReceipt,
  getUnitCodes,
  openCart,
  removeCartLine,
  type Cart,
  type CartLine,
  type PricingTier,
  type SalesOrder,
  type UnitCode,
} from '../api/unitcodes'
import { getCustomers, type CustomerSummary } from '../api/customers'
import { getMyStaffProfile } from '../api/profile'
import { EmptyNote, PageHeader, Panel } from '../ui/kit'
import { BankAccountCard } from '../ui/CheckoutSteps'

const GENERIC_ERROR = 'Something went wrong. Please try again.'
const PRIMARY =
  'rounded-lg bg-[var(--surface-primary)] px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-[var(--surface-primary-hover)] disabled:opacity-60'
const SECONDARY =
  'rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-[13px] font-semibold text-[var(--surface-ink)] hover:bg-slate-50 disabled:opacity-60'

const TIER_LABEL: Record<PricingTier, string> = { BASE: 'Base', RETAIL: 'Retail', WHOLESALE: 'Wholesale' }
const TIER_STYLE: Record<PricingTier, string> = {
  BASE: 'bg-slate-100 text-slate-600',
  RETAIL: 'bg-sky-50 text-sky-700',
  WHOLESALE: 'bg-emerald-50 text-emerald-700',
}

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
  const amount = Number(value)
  return `₦${amount.toLocaleString('en-NG', {
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  })}`
}

function customerLabel(c: CustomerSummary): string {
  const name = [c.first_name, c.last_name].filter(Boolean).join(' ')
  return name || c.email || c.phone_number || 'Customer'
}

export default function SalesTerminalPage() {
  const [locationId, setLocationId] = useState<string | null>(null)
  // One card per product: the unit on sale now at this branch.
  const [products, setProducts] = useState<UnitCode[]>([])
  const [search, setSearch] = useState('')
  const [customers, setCustomers] = useState<CustomerSummary[] | null>(null)
  const [customerMode, setCustomerMode] = useState<'walk-in' | 'account'>('walk-in')
  const [customerQuery, setCustomerQuery] = useState('')
  const [walkInName, setWalkInName] = useState('')
  const [chosenAccount, setChosenAccount] = useState<CustomerSummary | null>(null)
  const [cart, setCart] = useState<Cart | null>(null)
  const [order, setOrder] = useState<SalesOrder | null>(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const lineCount = cart?.lines.length ?? 0
  const itemCount = cart?.lines.reduce((sum, line) => sum + line.quantity, 0) ?? 0
  const total = Number(cart?.total_amount ?? 0)
  const hasProblem = cart?.lines.some((line) => line.problem) ?? false
  const customerLocked = lineCount > 0 && !order
  const saleOpen = cart !== null && !order
  const cartCustomer = cart
    ? cart.customer_name || (chosenAccount ? customerLabel(chosenAccount) : 'Customer account')
    : ''

  const query = search.trim().toLowerCase()
  const visibleProducts = products.filter(
    (p) => p.product.name.toLowerCase().includes(query) || p.code.toLowerCase().includes(query),
  )
  const accountQuery = customerQuery.trim().toLowerCase()
  const matchingAccounts = (customers ?? [])
    .filter((c) =>
      [c.first_name, c.last_name, c.email, c.phone_number].some((v) => (v ?? '').toLowerCase().includes(accountQuery)),
    )
    .slice(0, 6)

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const profile = await getMyStaffProfile()
        const locId = profile.workplace?.id
        if (!locId) throw new Error('No workplace assigned to your account.')
        if (cancelled) return
        setLocationId(locId)
        setProducts(await getUnitCodes({ location: locId, status: 'OPEN', live: '1' }))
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
    if (customerMode !== 'account' || customers !== null) return
    getCustomers()
      .then(setCustomers)
      .catch((err) => setError(errorText(err)))
  }, [customerMode, customers])

  async function refreshProducts() {
    if (!locationId) return
    setProducts(await getUnitCodes({ location: locationId, status: 'OPEN', live: '1' }))
  }

  async function startSale(customerId: string | undefined, name: string) {
    if (!locationId) return
    setBusy(true)
    setError(null)
    try {
      setCart(await openCart(locationId, name, customerId))
      setOrder(null)
    } catch (err) {
      setError(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  function canChangeCustomer(): boolean {
    if (!customerLocked) return true
    setError('Remove the items from this cart before changing the customer.')
    return false
  }

  function startWalkIn(e: FormEvent) {
    e.preventDefault()
    if (!walkInName.trim() || !canChangeCustomer()) return
    setChosenAccount(null)
    setCart(null)
    startSale(undefined, walkInName.trim())
  }

  function chooseAccount(customer: CustomerSummary) {
    if (!canChangeCustomer()) return
    setChosenAccount(customer)
    setCart(null)
    startSale(customer.id, '')
  }

  async function setQuantity(productId: string, quantity: number) {
    if (!cart) return
    setBusy(true)
    setError(null)
    try {
      setCart(
        quantity <= 0
          ? await removeCartLine(cart.id, productId)
          : await addCartLine(cart.id, productId, quantity),
      )
    } catch (err) {
      setError(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  function addProduct(product: UnitCode) {
    const existing = cart?.lines.find((line) => line.product_id === product.product.id)
    setQuantity(product.product.id, (existing?.quantity ?? 0) + 1)
  }

  async function completeSale() {
    if (!cart) return
    setBusy(true)
    setError(null)
    try {
      const sold = await checkoutCart(cart.id)
      setOrder(sold)
      setCart(null)
      await refreshProducts()
    } catch (err) {
      setError(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  async function printReceipt() {
    if (!order) return
    try {
      const blob = await getSalesOrderReceipt(order.reference)
      const url = URL.createObjectURL(blob)
      window.open(url, '_blank', 'noopener')
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
    } catch (err) {
      setError(errorText(err))
    }
  }

  function startNewSale() {
    setCart(null)
    setOrder(null)
    setChosenAccount(null)
    setWalkInName('')
    setCustomerQuery('')
    setError(null)
  }

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center text-[var(--surface-accent-strong)]">
        <Loader2 className="animate-spin" size={32} />
      </div>
    )
  }

  const statusLine = order
    ? `Order ${order.reference} placed for ${naira(order.total_amount)}.`
    : !cart
      ? 'Choose a customer to start the sale.'
      : lineCount === 0
        ? 'Add products from the cards to build the cart.'
        : `${itemCount} item${itemCount === 1 ? '' : 's'} ready. Stock is checked as each item is added.`

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Sales"
        title="New sale"
        subtitle="Add products from the cards, choose the customer, then complete the sale to issue a bank account."
      />

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] text-rose-700">{error}</div>
      )}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_440px]">
        <Panel title="Products on sale" subtitle={`${products.length} on sale at this branch`}>
          <div className="relative mb-4">
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search products or unit codes"
              aria-label="Search products"
              className="form-input"
              style={{ paddingLeft: '2.25rem' }}
            />
          </div>
          {products.length === 0 ? (
            <EmptyNote text="Nothing is on sale at this branch right now." />
          ) : visibleProducts.length === 0 ? (
            <EmptyNote text="No product matches that search." />
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
              {visibleProducts.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  disabled={!saleOpen || busy}
                  onAdd={() => addProduct(product)}
                />
              ))}
            </div>
          )}
        </Panel>

        <aside className="xl:sticky xl:top-6 xl:self-start">
          <Panel
            title="Current cart"
            subtitle={cart ? `${cart.location} · ${itemCount} item${itemCount === 1 ? '' : 's'}` : 'Start a sale to add products'}
          >
            <div className="space-y-4">
              <section aria-label="Customer" className="space-y-3 border-b border-slate-100 pb-4">
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={customerLocked}
                    onClick={() => setCustomerMode('account')}
                    className={customerMode === 'account' ? PRIMARY : SECONDARY}
                  >
                    Customer account
                  </button>
                  <button
                    type="button"
                    disabled={customerLocked}
                    onClick={() => setCustomerMode('walk-in')}
                    className={customerMode === 'walk-in' ? PRIMARY : SECONDARY}
                  >
                    Walk-in
                  </button>
                </div>

                {customerMode === 'walk-in' ? (
                  <form onSubmit={startWalkIn} className="flex gap-2">
                    <input
                      required
                      value={walkInName}
                      onChange={(e) => setWalkInName(e.target.value)}
                      placeholder="Customer name"
                      aria-label="Walk-in customer name"
                      disabled={customerLocked}
                      className="form-input"
                    />
                    <button type="submit" disabled={busy || customerLocked || !walkInName.trim()} className={SECONDARY}>
                      Start
                    </button>
                  </form>
                ) : (
                  <div className="space-y-2">
                    <input
                      value={customerQuery}
                      onChange={(e) => setCustomerQuery(e.target.value)}
                      placeholder="Search by name, email or phone"
                      aria-label="Search customer accounts"
                      disabled={customerLocked}
                      className="form-input"
                    />
                    {customers === null ? (
                      <p className="text-[12px] text-slate-400">Loading customers…</p>
                    ) : matchingAccounts.length === 0 ? (
                      <EmptyNote text="No customer account matches." />
                    ) : (
                      matchingAccounts.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          disabled={busy || customerLocked}
                          onClick={() => chooseAccount(c)}
                          className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 text-left text-[13px] ${
                            chosenAccount?.id === c.id
                              ? 'border-[var(--surface-primary)] bg-[var(--surface-soft)]'
                              : 'border-slate-200 bg-white hover:bg-slate-50'
                          }`}
                        >
                          <span className="font-semibold text-[var(--surface-ink)]">{customerLabel(c)}</span>
                          <span className="text-[11px] text-slate-400">{c.email}</span>
                        </button>
                      ))
                    )}
                  </div>
                )}

                {cart && (
                  <div className="flex items-center justify-between gap-3 rounded-lg bg-[var(--surface-soft)] px-3 py-2 text-[13px]">
                    <span className="font-semibold text-[var(--surface-ink)]">{cartCustomer}</span>
                    <span className="shrink-0 rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                      {cart.customer_id ? 'Account' : 'Walk-in'}
                    </span>
                  </div>
                )}
              </section>

              {order ? (
                <div className="space-y-4 text-[13px] text-slate-700">
                  <p>
                    Order <span className="font-semibold text-[var(--surface-ink)]">{order.reference}</span> placed for{' '}
                    <span className="font-semibold text-[var(--surface-ink)]">{naira(order.total_amount)}</span>.
                  </p>
                  {order.virtual_account ? (
                    <BankAccountCard
                      accountNumber={order.virtual_account.account_number}
                      bankName={order.virtual_account.bank_name}
                    />
                  ) : (
                    <p className="text-[12px] text-amber-700">No bank account has been issued yet. Finance must check this order.</p>
                  )}
                  <button type="button" onClick={startNewSale} className={`${PRIMARY} w-full`}>
                    Start new sale
                  </button>
                </div>
              ) : !cart ? (
                <EmptyNote text="Choose a customer to start the sale." />
              ) : (
                <div className="space-y-4">
                  {lineCount === 0 ? (
                    <EmptyNote text="Add products from the cards on the left." />
                  ) : (
                    <ul className="divide-y divide-slate-100">
                      {cart.lines.map((line) => (
                        <CartLineRow
                          key={line.product_id}
                          line={line}
                          disabled={busy}
                          onQuantity={(quantity) => setQuantity(line.product_id, quantity)}
                        />
                      ))}
                    </ul>
                  )}

                  <div className="space-y-2 rounded-lg bg-slate-50 px-4 py-3 text-[13px]">
                    <div className="flex justify-between">
                      <span className="text-slate-500">
                        Subtotal ({itemCount} item{itemCount === 1 ? '' : 's'})
                      </span>
                      <span className="font-semibold text-slate-800">{naira(total)}</span>
                    </div>
                    <div className="flex justify-between border-t border-slate-200 pt-2 text-[15px]">
                      <span className="font-semibold text-[var(--surface-ink)]">Total to pay</span>
                      <span className="font-bold text-[var(--surface-ink)]">{naira(total)}</span>
                    </div>
                  </div>

                  <p className="text-[12px] text-slate-500">
                    Completing the sale issues a bank account. The customer pays into it, and the goods are released once the
                    bank confirms.
                  </p>
                </div>
              )}
            </div>
          </Panel>
        </aside>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-5 py-4">
        <p className="text-[13px] text-slate-600">{statusLine}</p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={printReceipt}
            disabled={!order}
            className={`${SECONDARY} flex items-center gap-2`}
          >
            <Printer size={15} /> Print receipt
          </button>
          <button
            type="button"
            disabled={!cart || busy || lineCount === 0 || hasProblem}
            onClick={completeSale}
            className={`${PRIMARY} py-3`}
          >
            {busy ? 'Completing…' : 'Complete sale'}
          </button>
        </div>
      </div>
    </div>
  )
}

function ProductCard({ product, disabled, onAdd }: { product: UnitCode; disabled: boolean; onAdd: () => void }) {
  const soldOut = product.available_quantity <= 0
  const unit = product.unit_of_measure.code.toLowerCase()
  return (
    <div className="flex h-full flex-col rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex-1">
        {product.product.image_url ? (
          <img
            src={product.product.image_url}
            alt=""
            loading="lazy"
            className="mb-3 h-24 w-full rounded-lg bg-slate-50 object-contain"
          />
        ) : null}
        <p className="text-[14px] font-semibold text-[var(--surface-ink)]">{product.product.name}</p>
        <p className="font-mono text-[11px] text-slate-400">{product.code}</p>
        {product.product.pack_size ? <p className="text-[12px] text-slate-500">{product.product.pack_size}</p> : null}
        <p className="mt-3 text-lg font-bold text-[var(--surface-ink)]">{naira(product.price)}</p>
        <p className="text-[12px] text-slate-500">
          Stock {product.available_quantity}, {unit}
        </p>
        <div className="mt-1 space-y-0.5 text-[11px] text-slate-500">
          {product.retail_price && (
            <p>
              Retail {naira(product.retail_price)} at {product.retail_min_quantity}+
            </p>
          )}
          {product.wholesale_price && (
            <p>
              Wholesale {naira(product.wholesale_price)} at {product.wholesale_min_quantity}+
            </p>
          )}
        </div>
      </div>
      <button
        type="button"
        aria-label={`${soldOut ? 'Sold out' : 'Add to cart'}: ${product.product.name}`}
        disabled={disabled || soldOut}
        onClick={onAdd}
        className={`${SECONDARY} mt-4 w-full`}
      >
        {soldOut ? 'Sold out' : 'Add to cart'}
      </button>
    </div>
  )
}

function CartLineRow({
  line,
  disabled,
  onQuantity,
}: {
  line: CartLine
  disabled: boolean
  onQuantity: (quantity: number) => void
}) {
  const canAddMore = line.unit_code !== null && line.quantity < line.available
  return (
    <li className="py-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-[13px] font-semibold text-[var(--surface-ink)]">{line.product}</p>
          <p className="font-mono text-[11px] text-slate-400">{line.unit_code ?? 'Not on sale'}</p>
          {line.pricing_tier && line.unit_price && (
            <span
              className={`mt-1 inline-block rounded px-1.5 py-0.5 text-[10px] font-semibold ${TIER_STYLE[line.pricing_tier]}`}
            >
              {TIER_LABEL[line.pricing_tier]} · {naira(line.unit_price)} each
            </span>
          )}
          {line.problem && <p className="mt-1 text-[12px] text-rose-600">{line.problem}</p>}
        </div>
        <div className="shrink-0 text-right">
          <p className="text-[13px] font-semibold text-slate-800">{line.line_total ? naira(line.line_total) : '—'}</p>
          <div className="mt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              aria-label={`Fewer ${line.product}`}
              disabled={disabled}
              onClick={() => onQuantity(line.quantity - 1)}
              className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 hover:bg-slate-50"
            >
              <Minus size={13} />
            </button>
            <span className="w-8 text-center text-[13px] font-semibold">{line.quantity}</span>
            <button
              type="button"
              aria-label={`More ${line.product}`}
              disabled={disabled || !canAddMore}
              onClick={() => onQuantity(line.quantity + 1)}
              className="flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 hover:bg-slate-50 disabled:opacity-40"
            >
              <Plus size={13} />
            </button>
            <button
              type="button"
              aria-label={`Remove ${line.product}`}
              disabled={disabled}
              onClick={() => onQuantity(0)}
              className="ml-1 text-rose-500 hover:text-rose-700"
            >
              <Trash2 size={15} />
            </button>
          </div>
        </div>
      </div>
    </li>
  )
}
