import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Tags, Search, Loader2, Package, ShieldAlert, RefreshCw, PlusCircle } from 'lucide-react'
import { getUnitCodes, stopUnitSales, createUnitCode, countInUnitCode, type UnitCode } from '../api/unitcodes'
import { getPurchases, type Purchase } from '../api/purchases'
import { getLocations, type OrganizationalLocation } from '../api/locations'
import { getMyStaffProfile } from '../api/profile'
import { naira } from '../procurement/shared'

// Operations prices a purchase while this page is open, so the list is re-read.
const PURCHASE_REFRESH_MS = 30_000

export default function UnitCodesPage() {
  const [codes, setCodes] = useState<UnitCode[]>([])
  const [purchases, setPurchases] = useState<Purchase[]>([])
  const [locations, setLocations] = useState<OrganizationalLocation[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [role, setRole] = useState('')
  const [createForm, setCreateForm] = useState({ purchase_id: '', location_id: '', quantity: '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const navigate = useNavigate()

  const refreshPurchases = useCallback(async () => {
    if (role !== 'Technology Room' && role !== 'Owner / Director') return
    try {
      setPurchases(await getPurchases())
    } catch {
      // Keep the list we have; the next refresh tries again.
    }
  }, [role])

  useEffect(() => {
    const timer = window.setInterval(() => void refreshPurchases(), PURCHASE_REFRESH_MS)
    window.addEventListener('focus', refreshPurchases)
    return () => {
      window.clearInterval(timer)
      window.removeEventListener('focus', refreshPurchases)
    }
  }, [refreshPurchases])

  async function loadData() {
    setLoading(true)
    try {
      const profile = await getMyStaffProfile()
      setRole(profile.primary_role)

      if (profile.primary_role === 'Technology Room' || profile.primary_role === 'Owner / Director') {
        const [purchasesData, locationsData] = await Promise.all([getPurchases(), getLocations()])
        setPurchases(purchasesData)
        setLocations(locationsData)
      }

      const filterLoc = profile.primary_role === 'Technology Room' ? undefined : (profile.workplace?.id || undefined)
      const codesData = await getUnitCodes(filterLoc ? { location: filterLoc } : undefined)
      setCodes(codesData)
    } catch (err: any) {
      setError('Failed to load data. Please refresh.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { loadData() }, [])

  const filteredCodes = codes.filter(c => c.code.toLowerCase().includes(search.toLowerCase()) || c.product.name.toLowerCase().includes(search.toLowerCase()))

  const handleStopSales = async (id: string) => {
    const reason = prompt('Why are you stopping sales for this code?')
    if (!reason) return
    try {
      await stopUnitSales(id, reason)
      loadData()
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Failed to stop sales')
    }
  }

  const handleCountIn = async (code: UnitCode) => {
    const counted = prompt(
      `Count the physical stock for ${code.code}.\nExpected: ${code.quantity_received} ${code.unit_of_measure.code}.`,
      String(code.quantity_received)
    )
    if (counted === null) return
    const qty = Number(counted)
    if (isNaN(qty) || qty < 0) {
      alert('Enter a valid number.')
      return
    }
    const driver = prompt(`Driver number for ${code.code}:`)
    if (!driver?.trim()) {
      alert('The driver number is required.')
      return
    }
    const plate = prompt(`Vehicle plate number for ${code.code}:`)
    if (!plate?.trim()) {
      alert('The plate number is required.')
      return
    }
    try {
      await countInUnitCode(code.id, qty, driver.trim(), plate.trim(), 'Counted at branch')
      loadData()
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Count-in failed')
    }
  }

  const handleCreateCode = async (e: FormEvent) => {
    e.preventDefault()
    const purchase = purchases.find(p => p.id === createForm.purchase_id)
    if (!purchase || !purchase.active_price) {
      setError('That purchase is not priced yet. Pick it again from the list.')
      void refreshPurchases()
      return
    }

    setBusy(true)
    setError(null)
    setNotice(null)

    try {
      await createUnitCode({
        purchase_id: purchase.id,
        price_submission_id: purchase.active_price.id,
        location_id: createForm.location_id,
        quantity: Number(createForm.quantity)
      })
      setNotice('Unit code generated and sent to the branch.')
      setCreateForm({ purchase_id: '', location_id: '', quantity: '' })
      loadData()
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Failed to create unit code.')
    } finally {
      setBusy(false)
    }
  }

  const eligiblePurchases = purchases.filter(p => p.active_price && p.quantity_unallocated > 0)
  const selectedPurchase = eligiblePurchases.find(p => p.id === createForm.purchase_id)
  // Delivered and invoiced, but not yet priced and approved, so no unit code can be made from it yet.
  const waitingForPrice = purchases.filter(p => !p.active_price && p.quantity_unallocated > 0)

  if (loading) return <div className="flex h-64 items-center justify-center"><Loader2 className="animate-spin text-teal-600" size={32} /></div>

  const canCreate = role === 'Technology Room' || role === 'Owner / Director'

  return (
    <div className="max-w-7xl mx-auto p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2"><Tags className="text-teal-600" />Unit Codes</h1>
          <p className="text-sm text-slate-500 mt-1">Autogenerated codes tracking specific stock batches across branches.</p>
        </div>
        <div className="flex items-center gap-3">
          <button onClick={loadData} className="flex items-center gap-2 h-10 px-3 rounded-lg border border-slate-200 bg-white text-sm font-semibold text-slate-700 hover:bg-slate-50"><RefreshCw size={16} /> Refresh</button>
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input type="text" placeholder="Search product or code..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-full h-10 pl-10 pr-4 rounded-lg border border-slate-300 bg-white text-sm focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 outline-none transition" />
          </div>
        </div>
      </div>

      {error && <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700 border border-red-200">{error}</div>}
      {notice && <div className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700 border border-emerald-200">{notice}</div>}

      {canCreate && waitingForPrice.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 p-4">
          <h3 className="font-bold text-slate-900 text-sm mb-2">Deliveries waiting for a price</h3>
          <ul className="divide-y divide-slate-100 text-sm">
            {waitingForPrice.map(p => (
              <li key={p.id} className="py-2 flex flex-wrap items-center justify-between gap-2">
                <span>
                  <span className="font-semibold text-slate-900">{p.product.name}</span>{' '}
                  <span className="text-xs text-slate-500">{p.reference} · {p.quantity_unallocated} {p.unit_of_measure.code}</span>
                </span>
                <span className="text-xs text-amber-700">
                  {p.pending_price
                    ? `Waiting for Operations approval at ${naira(p.pending_price.selling_price)}`
                    : 'Waiting for Finance to set the price'}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className={`grid gap-6 ${canCreate ? 'lg:grid-cols-3' : 'grid-cols-1'}`}>
        {canCreate && (
          <div className="lg:col-span-1 bg-white rounded-xl shadow-sm border border-slate-200 p-6 h-fit">
            <h3 className="font-bold text-slate-900 mb-4 flex items-center gap-2"><PlusCircle size={18} className="text-teal-600" />Generate Unit Code</h3>
            <form onSubmit={handleCreateCode} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">Select Purchase Batch</label>
                <select required value={createForm.purchase_id} onFocus={() => void refreshPurchases()} onChange={e => setCreateForm({...createForm, purchase_id: e.target.value, quantity: ''})} className="w-full h-10 px-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500/20 text-sm">
                  <option value="">Choose a funded purchase...</option>
                  {eligiblePurchases.map(p => <option key={p.id} value={p.id}>{p.reference} ({p.product.name}) - {p.quantity_unallocated} free</option>)}
                </select>
                {eligiblePurchases.length === 0 && <p className="text-[11px] text-amber-600 mt-1">No approved purchases with free stock.</p>}
              </div>
              {selectedPurchase && (
                <div className="bg-slate-50 p-3 rounded-lg text-xs text-slate-600 border border-slate-100">
                  <p>Cost: ₦{Number(selectedPurchase.unit_cost).toLocaleString()} / unit</p>
                  <p>Price: ₦{Number(selectedPurchase.active_price!.selling_price).toLocaleString()}</p>
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">Assign to Location (Branch/Warehouse)</label>
                <select required value={createForm.location_id} onChange={e => setCreateForm({...createForm, location_id: e.target.value})} className="w-full h-10 px-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500/20 text-sm">
                  <option value="">Choose location...</option>
                  {locations.map(l => <option key={l.id} value={l.id}>{l.code} - {l.name}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">Quantity {selectedPurchase && `(Max ${selectedPurchase.quantity_unallocated})`}</label>
                <input type="number" min={1} max={selectedPurchase?.quantity_unallocated} required value={createForm.quantity} onChange={e => setCreateForm({...createForm, quantity: e.target.value})} className="w-full h-10 px-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-teal-500/20 text-sm" placeholder="e.g. 10" />
              </div>
              <button type="submit" disabled={busy || !selectedPurchase} className="w-full h-10 bg-teal-600 hover:bg-teal-700 text-white font-semibold rounded-lg flex items-center justify-center gap-2 disabled:opacity-50 text-sm">
                {busy ? <Loader2 className="animate-spin" size={16} /> : 'Generate Code'}
              </button>
            </form>
          </div>
        )}

        <div className={`bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden ${canCreate ? 'lg:col-span-2' : ''}`}>
          <table className="w-full text-left text-sm text-slate-600">
            <thead className="bg-slate-50 text-xs uppercase text-slate-500 font-semibold border-b border-slate-200">
              <tr>
                <th className="px-6 py-4">Product</th>
                <th className="px-6 py-4">Location</th>
                <th className="px-6 py-4">Price</th>
                <th className="px-6 py-4 text-center">Qty</th>
                <th className="px-6 py-4">Code</th>
                <th className="px-6 py-4">Purchase order</th>
                <th className="px-6 py-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredCodes.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50 transition">
                  <td className="px-6 py-4 font-medium text-slate-900">{item.product.name}</td>
                  <td className="px-6 py-4 text-xs">{item.location.code}</td>
                  <td className="px-6 py-4 font-semibold text-teal-700">₦{Number(item.price).toLocaleString()}</td>
                  <td className="px-6 py-4 text-center">
                    <span className="inline-flex items-center justify-center px-2 py-1 rounded bg-slate-100 font-semibold text-slate-700 text-xs">{item.quantity_remaining} / {item.quantity_received}</span>
                  </td>
                  <td className="px-6 py-4">
                    <span className="font-mono text-xs font-semibold bg-teal-50 text-teal-800 px-2 py-1 rounded border border-teal-100">{item.code}</span>
                  </td>
                  <td className="px-6 py-4 font-mono text-xs text-slate-700">{item.purchase?.reference ?? '—'}</td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-3">
                      {!item.receipt_confirmed_at && (
                        <button onClick={() => handleCountIn(item)} className="text-xs font-bold text-amber-600 hover:text-amber-800">Count In</button>
                      )}
                      <button
                        onClick={() => navigate(`/dashboard/sales-terminal?code=${item.code}`)}

                        disabled={!item.receipt_confirmed_at || item.available_quantity === 0 || item.status !== 'OPEN'}
                        className="text-xs font-bold text-teal-600 hover:text-teal-800 disabled:opacity-50"
                      >
                        Sell
                      </button>
                      <button onClick={() => handleStopSales(item.id)} disabled={item.status !== 'OPEN'} className="text-slate-400 hover:text-red-600 disabled:opacity-30" title="Stop Sales"><ShieldAlert size={16} /></button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredCodes.length === 0 && (
                <tr><td colSpan={7} className="px-6 py-12 text-center text-slate-400"><Package size={32} className="mx-auto mb-2 opacity-50" />No unit codes found.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}