import { useEffect, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Loader2, RefreshCw, Search, ShieldAlert } from 'lucide-react'
import { getUnitCodes, stopUnitSales, createUnitCode, countInUnitCode, type UnitCode } from '../api/unitcodes'
import { getPurchases, type Purchase } from '../api/purchases'
import { getOrders, type PurchaseOrderRecord } from '../api/procurement'
import { getLocations, type OrganizationalLocation } from '../api/locations'
import { getMyStaffProfile } from '../api/profile'
import { naira } from '../procurement/shared'
import { Badge, DataTable, EmptyNote, PageHeader, Panel, type Column } from '../ui/kit'
import type { Tone } from '../ui/tones'

// Purchase orders the tech room can act on: approved, then counted in part or in full.
const RECEIVING_STATUSES = ['APPROVED', 'PARTLY_RECEIVED', 'RECEIVED']
const ORDER_STATUS_TONE: Record<string, Tone> = { APPROVED: 'blue', PARTLY_RECEIVED: 'amber', RECEIVED: 'emerald' }
const ORDER_STATUS_LABEL: Record<string, string> = {
  APPROVED: 'Awaiting goods',
  PARTLY_RECEIVED: 'Part received',
  RECEIVED: 'Received',
}

export default function UnitCodesPage() {
  const [codes, setCodes] = useState<UnitCode[]>([])
  const [purchases, setPurchases] = useState<Purchase[]>([])
  const [orders, setOrders] = useState<PurchaseOrderRecord[]>([])
  const [ordersUnavailable, setOrdersUnavailable] = useState(false)
  const [locations, setLocations] = useState<OrganizationalLocation[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [role, setRole] = useState('')
  const [createForm, setCreateForm] = useState({ purchase_id: '', location_id: '', quantity: '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const navigate = useNavigate()

  async function loadData() {
    setLoading(true)
    try {
      const profile = await getMyStaffProfile()
      setRole(profile.primary_role)

      if (profile.primary_role === 'Technology Room' || profile.primary_role === 'Owner / Director') {
        const [purchasesData, locationsData, ordersData] = await Promise.all([
          getPurchases(),
          getLocations(),
          getOrders().catch(() => null),
        ])
        setPurchases(purchasesData)
        setLocations(locationsData)
        setOrders(ordersData ?? [])
        setOrdersUnavailable(ordersData === null)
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
    try {
      await countInUnitCode(code.id, qty, 'Counted at branch')
      loadData()
    } catch (err: any) {
      alert(err.response?.data?.detail || 'Count-in failed')
    }
  }

  const handleCreateCode = async (e: FormEvent) => {
    e.preventDefault()
    const purchase = purchases.find(p => p.id === createForm.purchase_id)
    if (!purchase || !purchase.active_price) return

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
  const openOrders = orders.filter(o => RECEIVING_STATUSES.includes(o.status))

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="animate-spin text-slate-400" size={28} />
      </div>
    )
  }

  const canCreate = role === 'Technology Room' || role === 'Owner / Director'

  const orderColumns: Column<PurchaseOrderRecord>[] = [
    { header: 'Reference', cell: (o) => <span className="font-mono text-[12px] text-slate-700">{o.reference}</span> },
    { header: 'Supplier', cell: (o) => o.supplier.name },
    { header: 'Location', cell: (o) => o.location.code },
    {
      header: 'Items',
      cell: (o) => (
        <span className="tabular-nums">
          {o.lines.reduce((sum, l) => sum + l.quantity_received, 0)} of {o.lines.reduce((sum, l) => sum + l.quantity_ordered, 0)} received
        </span>
      ),
    },
    { header: 'Status', cell: (o) => <Badge tone={ORDER_STATUS_TONE[o.status] ?? 'slate'}>{ORDER_STATUS_LABEL[o.status] ?? o.status}</Badge> },
    { header: 'Total', className: 'text-right', cell: (o) => <span className="font-semibold tabular-nums text-slate-800">{naira(o.total_amount)}</span> },
  ]

  const codeColumns: Column<UnitCode>[] = [
    { header: 'Product', cell: (c) => <span className="font-semibold text-[var(--surface-ink)]">{c.product.name}</span> },
    { header: 'Location', cell: (c) => c.location.code },
    { header: 'Price', cell: (c) => naira(c.price) },
    {
      header: 'Remaining',
      className: 'text-right',
      cell: (c) => <span className="tabular-nums">{c.quantity_remaining} / {c.quantity_received}</span>,
    },
    { header: 'Code', cell: (c) => <span className="font-mono text-[12px] text-slate-700">{c.code}</span> },
    {
      header: 'Actions',
      className: 'text-right',
      cell: (c) => (
        <div className="flex items-center justify-end gap-3 text-[12px] font-semibold">
          {!c.receipt_confirmed_at && (
            <button type="button" onClick={() => handleCountIn(c)} className="text-amber-700 hover:underline">
              Count in
            </button>
          )}
          <button
            type="button"
            onClick={() => navigate(`/dashboard/sales-terminal?code=${c.code}`)}
            disabled={!c.receipt_confirmed_at || c.available_quantity === 0 || c.status !== 'OPEN'}
            className="text-[var(--surface-primary)] hover:underline disabled:opacity-40"
          >
            Sell
          </button>
          <button
            type="button"
            onClick={() => handleStopSales(c.id)}
            disabled={c.status !== 'OPEN'}
            className="text-slate-400 hover:text-rose-600 disabled:opacity-30"
            title="Stop sales"
            aria-label="Stop sales"
          >
            <ShieldAlert size={15} />
          </button>
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        title="Unit codes"
        subtitle="Autogenerated codes that track each stock batch across branches."
        action={
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={15} />
              <input
                type="text"
                placeholder="Search product or code"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="form-input"
                style={{ paddingLeft: '2.25rem' }}
              />
            </div>
            <button
              type="button"
              onClick={loadData}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-[12px] font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw size={14} /> Refresh
            </button>
          </div>
        }
      />

      {error && <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-[12px] text-rose-700">{error}</p>}
      {notice && <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-[12px] text-emerald-700">{notice}</p>}

      <div className={`grid items-start gap-6 ${canCreate ? 'lg:grid-cols-3' : ''}`}>
        {canCreate && (
          <div className="lg:col-span-1">
            <Panel title="Generate unit code" subtitle="Creates a code from a funded purchase and sends the stock to a branch.">
              <form onSubmit={handleCreateCode} className="space-y-4">
                <div>
                  <label className="mb-1 block text-[12px] font-medium text-slate-600">Funded purchase</label>
                  <select
                    required
                    value={createForm.purchase_id}
                    onChange={e => setCreateForm({ ...createForm, purchase_id: e.target.value, quantity: '' })}
                    className="form-input"
                  >
                    <option value="">Choose a funded purchase</option>
                    {eligiblePurchases.map(p => (
                      <option key={p.id} value={p.id}>{p.reference} ({p.product.name}), {p.quantity_unallocated} free</option>
                    ))}
                  </select>
                  {eligiblePurchases.length === 0 && (
                    <p className="mt-1 text-[11px] text-amber-700">No approved purchases with free stock.</p>
                  )}
                </div>

                {selectedPurchase && (
                  <div className="space-y-0.5 rounded-lg bg-slate-50 px-3 py-2.5 text-[12px] text-slate-600">
                    <p className="tabular-nums">Cost: {naira(selectedPurchase.unit_cost)} per unit</p>
                    <p className="tabular-nums">Price: {naira(selectedPurchase.active_price!.selling_price)}</p>
                  </div>
                )}

                <div>
                  <label className="mb-1 block text-[12px] font-medium text-slate-600">Send to branch or warehouse</label>
                  <select
                    required
                    value={createForm.location_id}
                    onChange={e => setCreateForm({ ...createForm, location_id: e.target.value })}
                    className="form-input"
                  >
                    <option value="">Choose a location</option>
                    {locations.map(l => <option key={l.id} value={l.id}>{l.code} - {l.name}</option>)}
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-[12px] font-medium text-slate-600">
                    Quantity{selectedPurchase ? ` (max ${selectedPurchase.quantity_unallocated})` : ''}
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={selectedPurchase?.quantity_unallocated}
                    required
                    value={createForm.quantity}
                    onChange={e => setCreateForm({ ...createForm, quantity: e.target.value })}
                    className="form-input"
                    placeholder="e.g. 10"
                  />
                </div>

                <button
                  type="submit"
                  disabled={busy || !selectedPurchase}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--surface-primary)] px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-[var(--surface-primary-hover)] disabled:opacity-60"
                >
                  {busy ? <Loader2 className="animate-spin" size={16} /> : 'Generate code'}
                </button>
              </form>
            </Panel>
          </div>
        )}

        <div className={`min-w-0 space-y-6 ${canCreate ? 'lg:col-span-2' : ''}`}>
          {canCreate && (
            <Panel
              title="Purchase orders"
              subtitle="Approved orders from procurement. Count stock in when the goods arrive."
            >
              {ordersUnavailable ? (
                <EmptyNote text="Purchase orders are not available to this account yet." />
              ) : (
                <DataTable
                  columns={orderColumns}
                  rows={openOrders}
                  rowKey={(o) => o.id}
                  empty="No approved purchase orders yet."
                />
              )}
            </Panel>
          )}

          <Panel title="Unit codes">
            <DataTable
              columns={codeColumns}
              rows={filteredCodes}
              rowKey={(c) => c.id}
              empty="No unit codes found."
            />
          </Panel>
        </div>
      </div>
    </div>
  )
}
