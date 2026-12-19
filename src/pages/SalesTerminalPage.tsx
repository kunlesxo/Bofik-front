import { useEffect, useState, type FormEvent } from 'react'
import { ShoppingCart, Plus, Loader2, ScanBarcode, CheckCircle2, Trash2 } from 'lucide-react'
import { openCart, addCartLine, removeCartLine, checkoutCart, getUnitCodes, type Cart, type UnitCode } from '../api/unitcodes'
import { getMyStaffProfile } from '../api/profile'

export default function SalesTerminalPage() {
  const [customerName, setCustomerName] = useState('')
  const [cart, setCart] = useState<Cart | null>(null)
  const [codes, setCodes] = useState<UnitCode[]>([])
  const [locationId, setLocationId] = useState<string | null>(null)
  const [selectedCode, setSelectedCode] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function load() {
      try {
        const profile = await getMyStaffProfile()
        const locId = profile.workplace?.id
        if (!locId) throw new Error('No workplace assigned to your account.')
        setLocationId(locId)
        const data = await getUnitCodes({ location: locId, status: 'OPEN' })
        setCodes(data.filter((c) => c.available_quantity > 0))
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
      const newCart = await openCart(locationId, customerName)
      setCart(newCart)
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to open cart.')
    } finally {
      setBusy(false)
    }
  }

  async function handleAddLine(e: FormEvent) {
    e.preventDefault()
    if (!cart || !selectedCode) return
    setBusy(true)
    setError(null)
    try {
      const updated = await addCartLine(cart.id, selectedCode, quantity)
      setCart(updated)
      setSelectedCode('')
      setQuantity(1)
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to add to cart.')
    } finally {
      setBusy(false)
    }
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
      await checkoutCart(cart.id)
      alert('Sale complete!')
      setCart(null)
      setCustomerName('')
      if (locationId) {
        const data = await getUnitCodes({ location: locationId, status: 'OPEN' })
        setCodes(data.filter((c) => c.available_quantity > 0))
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
          <p className="text-sm text-slate-500 mt-1">Start a cart to begin scanning unit codes.</p>
        </div>
        <form onSubmit={handleStartCart} className="space-y-4">
          <input required value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="Customer name" className="w-full h-11 px-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none" />
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button type="submit" disabled={busy || !customerName} className="w-full h-11 bg-teal-600 hover:bg-teal-700 text-white font-semibold rounded-lg disabled:opacity-50">{busy ? 'Opening...' : 'Start Cart'}</button>
        </form>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto p-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-1 bg-white p-6 rounded-xl shadow-sm border border-slate-200 h-fit">
        <h3 className="font-bold text-slate-900 mb-4 flex items-center gap-2"><ScanBarcode size={18} className="text-teal-600" />Add Unit Code</h3>
        <form onSubmit={handleAddLine} className="space-y-3">
          <select required value={selectedCode} onChange={(e) => setSelectedCode(e.target.value)} className="w-full h-11 px-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500/20">
            <option value="">-- Choose code --</option>
            {codes.map((c) => <option key={c.id} value={c.id}>{c.code} · {c.product.name} ({c.available_quantity} left)</option>)}
          </select>
          <input type="number" min={1} value={quantity} onChange={(e) => setQuantity(Number(e.target.value))} className="w-full h-11 px-3 border border-slate-300 rounded-lg" />
          <button type="submit" disabled={busy || !selectedCode} className="w-full h-11 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-lg flex items-center justify-center gap-2">{busy ? <Loader2 className="animate-spin" size={18} /> : <><Plus size={18} /> Add to Cart</>}</button>
        </form>
        {error && <p className="mt-3 text-sm text-red-600">{error}</p>}
      </div>

      <div className="lg:col-span-2 bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden flex flex-col h-[calc(100vh-8rem)]">
        <div className="p-6 border-b border-slate-200 bg-slate-50 flex justify-between items-center">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Cart for {cart.customer_name}</h2>
            <p className="text-sm text-slate-500">Location: {cart.location}</p>
          </div>
          <div className="text-right">
            <p className="text-sm text-slate-500">Total</p>
            <p className="text-2xl font-bold text-teal-700">₦{Number(cart.total_amount).toLocaleString()}</p>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-white text-xs uppercase text-slate-400 border-b border-slate-100 sticky top-0">
              <tr>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Product</th>
                <th className="px-4 py-3">Qty</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3">Total</th>
                <th></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {cart.lines.map((line, idx) => {
                const codeId = codes.find((c) => c.code === line.unit_code)?.id
                return (
                  <tr key={idx}>
                    <td className="px-4 py-3 font-mono text-xs">{line.unit_code}</td>
                    <td className="px-4 py-3">{line.product}</td>
                    <td className="px-4 py-3 font-semibold">{line.quantity}</td>
                    <td className="px-4 py-3">₦{Number(line.unit_price).toLocaleString()}</td>
                    <td className="px-4 py-3 font-semibold">₦{Number(line.line_total).toLocaleString()}</td>
                    <td className="px-4 py-3"><button onClick={() => codeId && handleRemoveLine(codeId)} className="text-rose-500 hover:text-rose-700"><Trash2 size={16} /></button></td>
                  </tr>
                )
              })}
              {cart.lines.length === 0 && <tr><td colSpan={6} className="px-4 py-8 text-center text-slate-400">Cart is empty.</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="p-6 border-t border-slate-200">
          <button onClick={handleCheckout} disabled={busy || cart.lines.length === 0} className="w-full h-12 bg-teal-600 hover:bg-teal-700 text-white font-bold text-lg rounded-lg flex items-center justify-center gap-2 disabled:opacity-50">{busy ? <Loader2 className="animate-spin" size={20} /> : <><CheckCircle2 size={20} /> Complete Sale</>}</button>
        </div>
      </div>
    </div>
  )
}