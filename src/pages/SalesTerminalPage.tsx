import ConfirmPayment from '../components/ConfirmPayment'
import { useEffect, useState, type FormEvent } from 'react'
import { ShoppingCart, Plus, Loader2, CheckCircle2, Trash2 } from 'lucide-react'
import { openCart, addCartLine, removeCartLine, checkoutCart, getUnitCodes, type Cart, type UnitCode } from '../api/unitcodes'
import { getMyStaffProfile } from '../api/profile'

export default function SalesTerminalPage() {
  const [customerName, setCustomerName] = useState('')
  const [cart, setCart] = useState<Cart | null>(null)
  const [codes, setCodes] = useState<UnitCode[]>([])
  const [locationId, setLocationId] = useState<string | null>(null)
  const [quantity, setQuantity] = useState(1)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [search, setSearch] = useState('')
  const [channel, setChannel] = useState('WALK_IN')
  const [paidRef, setPaidRef] = useState('')
  const [done, setDone] = useState('')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function load() {
      try {
        const profile = await getMyStaffProfile()
        const locId = profile.workplace?.id
        if (!locId) throw new Error('No workplace assigned to your account.')
        setLocationId(locId)
        const data = await getUnitCodes({ location: locId, status: 'OPEN' })
        setCodes(data)
      } catch (err: any) {
        setError(err.message || 'Failed to load data.')
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [])

  async function handleStartCart(e: FormEvent) {
    e.preventDefault()
    if (!locationId || !customerName) return
    setBusy(true)
    setError(null)
    try {
      const newCart = await openCart(locationId, customerName, channel)
      setCart(newCart)
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to open cart.')
    } finally {
      setBusy(false)
    }
  }

  async function addCode(codeId: string) {
    if (!cart || busy) return
    setBusy(true)
    setError(null)
    try {
      setCart(await addCartLine(cart.id, codeId, quantity))
      setQuantity(1)
      setSearch('')
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to add to cart.')
    } finally {
      setBusy(false)
    }
  }

  const term = search.trim().toLowerCase()
  const shown = codes.filter(
    (c) => c.available_quantity > 0 && `${c.code} ${c.product.name}`.toLowerCase().includes(term),
  )

  // Enter in the search box: a scanned code, or the only match, goes straight in.
  function handleScan(e: FormEvent) {
    e.preventDefault()
    const hit = shown.find((c) => c.code.toLowerCase() === term) ?? (shown.length === 1 ? shown[0] : null)
    if (hit) addCode(hit.id)
  }

  async function handleRemoveLine(codeId: string) {
    if (!cart) return
    setBusy(true)
    try {
      const updated = await removeCartLine(cart.id, codeId)
      setCart(updated)
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to remove line.')
    } finally {
      setBusy(false)
    }
  }

  async function handleCheckout() {
    if (!cart) return
    setBusy(true)
    setError(null)
    try {
      setPaidRef((await checkoutCart(cart.id)).reference)
      setDone(`Sale to ${cart.customer_name} completed: ₦${Number(cart.total_amount).toLocaleString()}`)
      setCart(null)
      setCustomerName('')
      if (locationId) {
        const data = await getUnitCodes({ location: locationId, status: 'OPEN' })
        setCodes(data)
      }
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Checkout failed.')
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <div className="flex h-64 items-center justify-center"><Loader2 className="animate-spin text-teal-600" size={32} /></div>

  if (!cart) {
    return (
      <div className="max-w-md mx-auto mt-16 bg-white rounded-xl shadow-sm border border-slate-200 p-8">
        <div className="text-center mb-6">
          <div className="mx-auto w-12 h-12 bg-teal-50 text-teal-600 rounded-full flex items-center justify-center mb-4"><ShoppingCart size={24} /></div>
          <h2 className="text-xl font-bold text-slate-900">New Sale</h2>
          <p className="text-sm text-slate-500 mt-1">{done || 'Enter the customer name to start.'}</p>
          {paidRef && <ConfirmPayment key={paidRef} reference={paidRef} />}
        </div>
        <form onSubmit={handleStartCart} className="space-y-4">
          <input required value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="Customer name" className="w-full h-11 px-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none" />
          <select value={channel} onChange={(e) => setChannel(e.target.value)} aria-label="Sales channel" className="form-input">
            <option value="WALK_IN">Walk-in</option>
            <option value="ONLINE">Online</option>
            <option value="CREDIT">Credit</option>
          </select>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button type="submit" disabled={busy || !customerName} className="w-full h-11 bg-teal-600 hover:bg-teal-700 text-white font-semibold rounded-lg disabled:opacity-50">{busy ? 'Opening...' : 'Start Cart'}</button>
        </form>
      </div>
    )
  }

  const naira = (v: string | number) => `₦${Number(v).toLocaleString()}`

  return (
    <div className="grid gap-3 lg:grid-cols-5">
      <section className="bf-panel rounded border border-slate-200 bg-white p-3 lg:col-span-2">
        <form onSubmit={handleScan} className="flex gap-2">
          <input autoFocus value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Scan or search product" aria-label="Scan or search product" className="form-input flex-1" />
          <input type="number" min={1} value={quantity} onChange={(e) => setQuantity(Math.max(1, Number(e.target.value)))} aria-label="Quantity to add" className="form-input !w-20 text-center" />
        </form>
        {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
        <ul className="mt-2 max-h-72 divide-y divide-slate-100 overflow-y-auto lg:max-h-[calc(100vh-16rem)]">
          {shown.map((c) => (
            <li key={c.id}>
              <button type="button" disabled={busy} onClick={() => addCode(c.id)} className="flex w-full items-center justify-between gap-3 px-2 py-3 text-left hover:bg-teal-50 disabled:opacity-50">
                <span>
                  <span className="block text-sm font-semibold text-slate-900">{c.product.name}</span>
                  <span className="text-xs text-slate-500">{c.code}, {c.available_quantity} left</span>
                </span>
                <Plus size={18} className="shrink-0 text-teal-700" />
              </button>
            </li>
          ))}
          {shown.length === 0 && <li className="py-8 text-center text-sm text-slate-500">No matching stock at this location.</li>}
        </ul>
      </section>

      <section className="bf-panel flex flex-col rounded border border-slate-200 bg-white p-3 lg:col-span-3">
        <h2>Cart for {cart.customer_name}</h2>
        <div className="flex-1 overflow-x-auto">
          <table className="bf-data-table w-full text-sm">
            <thead>
              <tr>
                <th className="px-2 text-left">Item</th>
                <th className="px-2 text-right">Qty</th>
                <th className="px-2 text-right">Price</th>
                <th className="px-2 text-right">Amount</th>
                <th><span className="sr-only">Remove</span></th>
              </tr>
            </thead>
            <tbody>
              {cart.lines.map((line, idx) => {
                const codeId = codes.find((c) => c.code === line.unit_code)?.id
                return (
                  <tr key={idx} className="border-b border-slate-100">
                    <td className="px-2"><span className="block font-semibold">{line.product}</span><span className="text-xs text-slate-500">{line.unit_code}</span></td>
                    <td className="px-2 text-right">{line.quantity}</td>
                    <td className="px-2 text-right">{naira(line.unit_price)}</td>
                    <td className="px-2 text-right font-semibold">{naira(line.line_total)}</td>
                    <td className="text-right"><button type="button" disabled={busy} aria-label={`Remove ${line.product}`} onClick={() => codeId && handleRemoveLine(codeId)} className="p-2 text-red-700"><Trash2 size={16} /></button></td>
                  </tr>
                )
              })}
              {cart.lines.length === 0 && <tr><td colSpan={5} className="py-10 text-center text-slate-500">Tap a product to add it.</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="mt-3 flex items-end justify-between border-t-2 border-slate-900 pt-3">
          <span className="text-sm text-slate-500">Total to pay</span>
          <span className="text-3xl font-semibold text-slate-900">{naira(cart.total_amount)}</span>
        </div>
        <button type="button" onClick={handleCheckout} disabled={busy || cart.lines.length === 0} className="mt-3 flex h-12 w-full items-center justify-center gap-2 rounded bg-teal-700 text-lg font-semibold text-white hover:bg-teal-800 disabled:opacity-50">
          {busy ? <Loader2 className="animate-spin" size={20} /> : <><CheckCircle2 size={20} /> Complete sale</>}
        </button>
      </section>
    </div>
  )
}
