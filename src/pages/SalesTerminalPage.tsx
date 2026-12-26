import { useEffect, useState, type FormEvent } from 'react'
import { Minus, Plus, Trash2 } from 'lucide-react'
import api from '../api/client'
import { getCustomers, type CustomerSummary } from '../api/customers'
import { getProducts, type Product } from '../api/products'
import { getMyStaffProfile } from '../api/profile'
import { addCartLine, checkoutCart, getUnitCodes, openCart, removeCartLine, type Cart, type SalesOrder, type UnitCode } from '../api/unitcodes'
import ConfirmPayment from '../components/ConfirmPayment'

const naira = (v: string | number | null) => `₦${Number(v ?? 0).toLocaleString('en-NG', { minimumFractionDigits: 2 })}`
const image = (path: string) => new URL(new URL(path, window.location.origin).pathname, new URL(api.defaults.baseURL ?? '/', window.location.origin)).href
const TIER = { BASE: 'Base price', RETAIL: 'Retail price', WHOLESALE: 'Wholesale price' }
const GREEN = 'rounded-lg bg-emerald-700 font-semibold text-white hover:bg-emerald-800 disabled:opacity-50'

function message(err: unknown) {
  const data = (err as { response?: { data?: unknown } }).response?.data
  return data && typeof data === 'object' ? Object.values(data).flat().map(String).join(' ') : 'Could not reach the server.'
}

export default function SalesTerminalPage() {
  const [branch, setBranch] = useState<{ id: string; name: string } | null>(null)
  const [codes, setCodes] = useState<UnitCode[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [customers, setCustomers] = useState<CustomerSummary[]>([])
  const [search, setSearch] = useState('')
  const [name, setName] = useState('')
  const [customerId, setCustomerId] = useState('')
  const [channel, setChannel] = useState('WALK_IN')
  const [cart, setCart] = useState<Cart | null>(null)
  const [order, setOrder] = useState<SalesOrder | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  // live=1: one unit per product, the one on sale at this branch.
  const loadCodes = (location: string) => getUnitCodes({ location, live: 1 }).then(setCodes)

  useEffect(() => {
    getMyStaffProfile()
      .then((profile) => {
        if (!profile.workplace) return setError('No branch is assigned to your account.')
        setBranch(profile.workplace)
        return loadCodes(profile.workplace.id)
      })
      .catch((err) => setError(message(err)))
    getProducts().then(setProducts).catch(() => {})
    getCustomers().then(setCustomers).catch(() => {})
  }, [])

  async function run(action: () => Promise<void>) {
    setBusy(true)
    setError('')
    try { await action() } catch (err) { setError(message(err)) } finally { setBusy(false) }
  }

  // The cart opens with the first item, so the counter needs no extra step.
  async function currentCart() {
    if (cart) return cart
    const opened = await openCart(branch!.id, name.trim(), channel, customerId)
    setCart(opened)
    return opened
  }

  const add = (productId: string) => run(async () => {
    const open = await currentCart()
    setOrder(null)
    setCart(await addCartLine(open.id, productId, 1))
  })

  const setQuantity = (productId: string, quantity: number) => run(async () => {
    const removed = await removeCartLine(cart!.id, productId)
    setCart(removed)
    if (quantity > 0) setCart(await addCartLine(cart!.id, productId, quantity))
  })

  const complete = () => run(async () => {
    setOrder(await checkoutCart(cart!.id))
    setCart(null)
    setName('')
    setCustomerId('')
    await loadCodes(branch!.id)
  })

  function scan(event: FormEvent) {
    event.preventDefault()
    if (shown.length === 1 && ready) add(shown[0].product.id)
  }

  const find = search.trim().toLowerCase()
  const shown = codes.filter((c) => `${c.product.name} ${c.code}`.toLowerCase().includes(find))
  const ready = !!branch && !busy && (!!cart || !!name.trim() || !!customerId)
  const picture = (id: string) => products.find((p) => String(p.id) === String(id))?.image
  const locked = !!cart

  return (
    <div className="space-y-3">
      <div>
        <h1 className="text-xl font-semibold text-slate-900">New sale</h1>
        <p className="text-sm text-slate-500">{branch ? `Selling at ${branch.name}` : 'Loading branch…'}</p>
      </div>
      {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}

      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_360px]">
        <section className="bf-panel rounded-xl border border-slate-200 bg-white p-3">
          <form onSubmit={scan}>
            <input autoFocus value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search product or scan unit code" aria-label="Search product or scan unit code" className="form-input w-full" />
          </form>
          {!ready && !busy && branch && <p className="mt-2 text-xs text-amber-700">Enter the customer first, then add items.</p>}
          <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-4">
            {shown.map((c) => (
              <li key={c.id} className="flex flex-col rounded-lg border border-slate-200 p-2">
                <div className="flex h-24 items-center justify-center rounded bg-slate-50 text-2xl font-semibold text-slate-300">
                  {picture(c.product.id) ? <img src={image(picture(c.product.id)!)} alt="" className="h-full w-full object-contain" /> : c.product.name.charAt(0)}
                </div>
                <p className="mt-2 text-sm font-semibold text-slate-900">{c.product.name}</p>
                <p className="text-xs text-slate-500" title={c.code}>Unit {c.code.slice(0, 8)}</p>
                <p className="text-base font-bold text-emerald-700">{naira(c.price)}</p>
                <p className="mb-2 text-xs text-slate-500">Stock: {c.available_quantity} {c.unit_of_measure.code}</p>
                <button type="button" disabled={!ready || c.available_quantity < 1} onClick={() => add(c.product.id)} className={`${GREEN} mt-auto py-2 text-sm`}>Add</button>
              </li>
            ))}
          </ul>
          {shown.length === 0 && <p className="py-10 text-center text-sm text-slate-500">No product is on sale that matches.</p>}
        </section>

        <aside className="bf-panel self-start overflow-hidden rounded-xl border border-slate-200 bg-white">
          <p className="bg-[#0f2a3a] px-4 py-3 font-semibold text-white">Current cart ({cart?.lines.length ?? 0})</p>
          <div className="space-y-2 p-3">
            <select disabled={locked} value={customerId} onChange={(e) => setCustomerId(e.target.value)} aria-label="Customer account" className="form-input w-full">
              <option value="">Walk-in customer</option>
              {customers.map((c) => <option key={c.id} value={c.id}>{[c.first_name, c.last_name].filter(Boolean).join(' ') || c.email} {c.phone_number}</option>)}
            </select>
            {!customerId && <input disabled={locked} value={name} onChange={(e) => setName(e.target.value)} placeholder="Walk-in customer name" aria-label="Walk-in customer name" className="form-input w-full" />}
            <select disabled={locked} value={channel} onChange={(e) => setChannel(e.target.value)} aria-label="Sales channel" className="form-input w-full">
              <option value="WALK_IN">Walk-in</option>
              <option value="ONLINE">Online</option>
              <option value="CREDIT">Credit</option>
            </select>

            <ul className="divide-y divide-slate-100">
              {cart?.lines.map((line) => (
                <li key={line.product_id} className="py-2">
                  <div className="flex justify-between gap-2 text-sm"><span className="font-semibold">{line.product}</span><span className="font-semibold">{naira(line.line_total)}</span></div>
                  <p className="text-xs text-slate-500">{naira(line.unit_price)} each{line.pricing_tier ? `, ${TIER[line.pricing_tier].toLowerCase()}` : ''}</p>
                  <div className="mt-1 flex items-center gap-2">
                    <button type="button" disabled={busy} aria-label="One less" onClick={() => setQuantity(line.product_id, line.quantity - 1)} className="rounded border p-1.5"><Minus size={14} /></button>
                    <input key={line.quantity} type="number" min={1} defaultValue={line.quantity} disabled={busy} aria-label={`Quantity of ${line.product}`} onBlur={(e) => { const q = Math.floor(Number(e.target.value)); if (q > 0 && q !== line.quantity) setQuantity(line.product_id, q) }} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} className="w-16 rounded border px-2 py-1 text-center text-sm" />
                    <button type="button" disabled={busy} aria-label="One more" onClick={() => add(line.product_id)} className="rounded border p-1.5"><Plus size={14} /></button>
                    <button type="button" disabled={busy} aria-label={`Remove ${line.product}`} onClick={() => setQuantity(line.product_id, 0)} className="ml-auto p-1.5 text-red-700"><Trash2 size={16} /></button>
                  </div>
                </li>
              ))}
            </ul>

            <div className="flex items-end justify-between rounded-lg bg-emerald-50 px-3 py-2">
              <span className="font-semibold">Total</span>
              <span className="text-2xl font-bold text-emerald-800">{naira(cart?.total_amount ?? 0)}</span>
            </div>
            <button type="button" disabled={busy || !cart?.lines.length} onClick={complete} className={`${GREEN} h-12 w-full text-lg`}>Complete sale</button>

            {order && (
              <div role="status" className="rounded-lg border border-emerald-200 p-3 text-sm">
                <p>Reference for the stock officer</p>
                <p className="font-mono text-2xl font-bold">{order.reference}</p>
                {order.virtual_account && <p>Pay to {order.virtual_account.bank_name}, {order.virtual_account.account_number}</p>}
                <ConfirmPayment key={order.reference} reference={order.reference} />
                <a href={`/receipt/${order.reference}`} className="mt-2 inline-block font-semibold text-emerald-700 underline">Print receipt</a>
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  )
}
