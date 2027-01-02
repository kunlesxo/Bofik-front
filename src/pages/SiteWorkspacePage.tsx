import { useEffect, useMemo, useState } from 'react'
import { isAxiosError } from 'axios'
import { Link } from 'react-router-dom'

import { getAssignments, type StaffAssignment } from '../api/assignments'
import { getLocations, type OrganizationalLocation } from '../api/locations'
import { getMyStaffProfile, type StaffProfile } from '../api/profile'
import {
  addCartLine,
  checkoutCart,
  getUnitCodes,
  moveUnitStock,
  openCart,
  removeCartLine,
  type Cart,
  type SalesOrder,
  type UnitCode,
} from '../api/unitcodes'
import { countIn, getAwaitingCount, getSiteSummary, type SiteSummary } from '../api/stock'
import { DataTable, EmptyNote, PageHeader, Panel, type Column } from '../ui/kit'

type Kind = 'BRANCH' | 'WAREHOUSE'

const TABS: Record<Kind, Array<{ key: string; label: string }>> = {
  BRANCH: [
    { key: 'receive', label: 'Receiving' },
    { key: 'sell', label: 'Sell' },
    { key: 'stock', label: 'Stock' },
    { key: 'team', label: 'Team' },
  ],
  WAREHOUSE: [
    { key: 'receive', label: 'Receiving' },
    { key: 'dispatch', label: 'Dispatch' },
    { key: 'stock', label: 'Stock' },
    { key: 'team', label: 'Team' },
  ],
}

function errorText(error: unknown): string {
  if (isAxiosError(error)) {
    const detail = error.response?.data?.detail
    if (typeof detail === 'string') return detail
    if (detail && typeof detail === 'object') return Object.values(detail as Record<string, unknown>).flat().map(String).join(' ')
    const lines = error.response?.data?.lines
    if (Array.isArray(lines)) return lines.join(' ')
  }
  return 'Something went wrong. Please try again.'
}

function naira(value: string | number): string {
  return `₦${Number(value).toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

export default function SiteWorkspacePage({ kind }: { kind: Kind }) {
  const [profile, setProfile] = useState<StaffProfile | null>(null)
  const [tab, setTab] = useState('sell')
  const [codes, setCodes] = useState<UnitCode[]>([])
  const [summary, setSummary] = useState<SiteSummary | null>(null)
  const [team, setTeam] = useState<StaffAssignment[]>([])
  const [locations, setLocations] = useState<OrganizationalLocation[]>([])
  const [awaiting, setAwaiting] = useState<UnitCode[]>([])
  const [wanted, setWanted] = useState<Record<string, string>>({})
  const [counts, setCounts] = useState<Record<string, string>>({})
  const [receipts, setReceipts] = useState<Record<string, { driver: string; plate: string }>>({})
  const [customer, setCustomer] = useState('')
  const [cart, setCart] = useState<Cart | null>(null)
  const [placed, setPlaced] = useState<SalesOrder | null>(null)
  const [moveForm, setMoveForm] = useState({ code_id: '', quantity: '', to_location_id: '', reason: '' })
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const site = profile?.workplace ?? null
  const siteId = site?.id ?? ''
  const matches = site?.location_type === kind
  const cartTotal = useMemo(() => Number(cart?.total_amount ?? 0), [cart])

  async function loadSite(id: string) {
    const [c, s, t, a] = await Promise.all([
      getUnitCodes({ location: id, status: 'OPEN' }).catch(() => [] as UnitCode[]),
      getSiteSummary(id).catch(() => null),
      getAssignments({ location: id, status: 'ACTIVE' }).catch(() => [] as StaffAssignment[]),
      getAwaitingCount().catch(() => [] as UnitCode[]),
    ])
    setCodes(c)
    setSummary(s)
    setTeam(t)
    setAwaiting(a.filter((x) => x.location.id === id))
  }

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const p = await getMyStaffProfile()
        if (cancelled) return
        setProfile(p)
        if (p.workplace) {
          const locs = await getLocations().catch(() => [] as OrganizationalLocation[])
          if (!cancelled) setLocations(locs)
          await loadSite(p.workplace.id)
        }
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

  async function run(action: () => Promise<unknown>, message: string) {
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      await action()
      await loadSite(siteId)
      setNotice(message)
    } catch (err) {
      setError(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  async function startBill() {
    setBusy(true)
    setError(null)
    try {
      setCart(await openCart(siteId, customer.trim()))
      setPlaced(null)
    } catch (err) {
      setError(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  async function addToBill(code: UnitCode) {
    const quantity = Number(wanted[code.id] || 0)
    if (quantity <= 0) return
    if (!cart) {
      setError('Enter the customer name and start the bill first.')
      return
    }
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

  async function dropFromBill(productId: string) {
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
      setCart(null)
      setCustomer('')
      await loadSite(siteId)
    } catch (err) {
      setError(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  if (loading) return <EmptyNote text="Loading your workspace…" />

  if (!site) {
    return (
      <Panel title="No site yet">
        <p className="text-[13px] text-slate-600">You are not assigned to a site yet. Ask Operations to assign you.</p>
        <Link to="/dashboard" className="mt-3 inline-block text-[12px] font-semibold text-teal-700 hover:underline">Go to dashboard</Link>
      </Panel>
    )
  }

  if (!matches) {
    return (
      <Panel title="Wrong workspace">
        <p className="text-[13px] text-slate-600">This workspace is for {kind === 'BRANCH' ? 'branch' : 'warehouse'} staff. Your site is {site.code}.</p>
        <Link to="/dashboard" className="mt-3 inline-block text-[12px] font-semibold text-teal-700 hover:underline">Go to dashboard</Link>
      </Panel>
    )
  }

  // Only a Stock Officer counts goods in at a branch. Warehouses use the same rule.
  const canCount = profile?.primary_role === 'Stock Officer' || profile?.primary_role === 'Warehouse Manager'
  const tabs = TABS[kind].filter((t) => t.key !== 'receive' || canCount)
  const title = kind === 'BRANCH' ? 'Branch workspace' : 'Warehouse workspace'

  const productColumns: Column<UnitCode>[] = [
    { header: 'Product', cell: (c) => <div><p className="font-semibold text-slate-800">{c.product.name}</p><p className="text-[11px] text-slate-400">{c.code}</p></div> },
    { header: 'Price', cell: (c) => naira(c.price) },
    { header: 'Available', cell: (c) => `${c.available_quantity.toLocaleString()} ${c.unit_of_measure.code.toLowerCase()}` },
    {
      header: 'Qty',
      cell: (c) => (
        <div className="flex gap-2">
          <input type="number" min={1} max={c.available_quantity} className="form-input w-20"
            value={wanted[c.id] ?? ''} onChange={(e) => setWanted({ ...wanted, [c.id]: e.target.value })} />
          <button type="button" disabled={busy || !wanted[c.id]} onClick={() => addToBill(c)}
            className="rounded-md bg-[var(--surface-primary)] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[var(--surface-primary-hover)] disabled:opacity-40">
            Add
          </button>
        </div>
      ),
    },
  ]

  const awaitingColumns: Column<UnitCode>[] = [
    { header: 'Code', cell: (c) => <div><p className="font-semibold">{c.code}</p><p className="text-[11px] text-slate-400">{c.product.name}</p></div> },
    { header: 'Purchase order', cell: (c) => c.purchase?.reference ?? '—' },
    { header: 'Expected', cell: (c) => c.quantity_received.toLocaleString() },
    {
      header: 'Count in',
      cell: (c) => {
        const receipt = receipts[c.id] ?? { driver: '', plate: '' }
        const ready = Boolean(counts[c.id]) && receipt.driver.trim() !== '' && receipt.plate.trim() !== ''
        const updateReceipt = (patch: Partial<{ driver: string; plate: string }>) =>
          setReceipts({ ...receipts, [c.id]: { ...receipt, ...patch } })
        return (
          <div className="flex flex-col gap-1.5">
            <div className="flex flex-wrap gap-2">
              <input type="number" min={0} className="form-input w-24" placeholder="Counted"
                aria-label={`Counted for ${c.code}`} value={counts[c.id] ?? ''}
                onChange={(e) => setCounts({ ...counts, [c.id]: e.target.value })} />
              <input className="form-input w-36" placeholder="Driver number" aria-label={`Driver number for ${c.code}`}
                value={receipt.driver} onChange={(e) => updateReceipt({ driver: e.target.value })} />
              <input className="form-input w-28" placeholder="Plate number" aria-label={`Plate number for ${c.code}`}
                value={receipt.plate} onChange={(e) => updateReceipt({ plate: e.target.value })} />
            </div>
            <button type="button" disabled={busy || !ready}
              onClick={() => run(
                () => countIn(c.id, Number(counts[c.id]), receipt.driver.trim(), receipt.plate.trim()),
                `${c.code} counted in.`,
              )}
              className="self-start rounded-md bg-[var(--surface-primary)] px-2.5 py-1 text-[11px] font-semibold text-white disabled:opacity-40">
              Confirm
            </button>
          </div>
        )
      },
    },
  ]

  const teamColumns: Column<StaffAssignment>[] = [
    { header: 'Staff', cell: (a) => <div><p className="font-semibold text-slate-800">{a.staff?.employee_number}</p><p className="text-[11px] text-slate-400">{a.staff?.email}</p></div> },
    { header: 'Role', cell: (a) => a.staff?.job_title ?? '—' },
    { header: 'Department', cell: (a) => a.staff?.department ?? '—' },
    { header: 'Since', cell: (a) => a.start_date },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={`${site.code} · ${site.name}`}
        title={title}
        subtitle={`${profile?.email ?? ''} · ${profile?.primary_role ?? ''}`}
      />

      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button key={t.key} type="button" onClick={() => setTab(t.key)}
            className={`rounded-lg px-4 py-2 text-[13px] font-semibold ${tab === t.key ? 'bg-[var(--surface-sidebar)] text-white' : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {error && <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] text-rose-700">{error}</div>}
      {notice && <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] text-emerald-700">{notice}</div>}

      {placed && tab === 'sell' && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-[13px] text-emerald-800">
          <p className="font-semibold">Order {placed.reference} placed for {naira(placed.total_amount)}.</p>
          {placed.virtual_account
            ? <p className="mt-2">Customer pays into <span className="font-semibold">{placed.virtual_account.account_number}</span> ({placed.virtual_account.bank_name}). Goods are released once payment is confirmed.</p>
            : <p className="mt-2">No bank account issued yet. Finance will check this order.</p>}
        </div>
      )}

      {tab === 'sell' && (
        <div className="grid gap-6 xl:grid-cols-[1fr_400px]">
          <Panel title="Products on sale" subtitle="Everything open for sale at this branch">
            <DataTable columns={productColumns} rows={codes} rowKey={(c) => c.id} empty="No products are open for sale here." />
          </Panel>

          <Panel title="Bill" subtitle={cart ? `For ${cart.customer_name}` : 'Enter the customer to start a bill'}>
            {!cart ? (
              <div className="space-y-3">
                <input className="form-input" placeholder="Customer name" value={customer} onChange={(e) => setCustomer(e.target.value)} />
                <button type="button" disabled={busy || !customer.trim()} onClick={startBill}
                  className="w-full rounded-lg bg-[var(--surface-primary)] px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-[var(--surface-primary-hover)] disabled:opacity-60">
                  Start bill
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {cart.lines.length === 0 && <EmptyNote text="Add products from the list on the left." />}
                {cart.lines.map((line) => (
                  <div key={line.product_id} className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-[12px]">
                    <div>
                      <p className="font-semibold text-slate-800">{line.product}</p>
                      <p className="text-[11px] text-slate-400">
                        {line.problem ?? `${line.quantity} × ${line.unit_price ? naira(line.unit_price) : '—'}`}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-semibold">{line.line_total ? naira(line.line_total) : '—'}</span>
                      <button type="button" onClick={() => dropFromBill(line.product_id)} className="text-[11px] text-rose-600 hover:underline">Remove</button>
                    </div>
                  </div>
                ))}
                <div className="flex items-center justify-between rounded-lg bg-slate-50 px-4 py-3 text-[13px]">
                  <span className="text-slate-500">Total</span>
                  <span className="font-semibold text-slate-800">{naira(cartTotal)}</span>
                </div>
                <button type="button" disabled={busy || cart.lines.length === 0} onClick={checkout}
                  className="w-full rounded-lg bg-[var(--surface-primary)] px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-[var(--surface-primary-hover)] disabled:opacity-60">
                  Check out and issue bank account
                </button>
              </div>
            )}
          </Panel>
        </div>
      )}

      {tab === 'stock' && summary && (
        <Panel title="Site totals" subtitle="From unit codes at this site">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {[
              ['Units on hand', summary.units_on_hand],
              ['Available to sell', summary.units_available],
              ['Reserved', summary.units_reserved],
              ['Awaiting count-in', summary.codes_awaiting_count],
              ['Awaiting payment', summary.orders_awaiting_payment],
              ['Ready to release', summary.orders_ready_to_release],
              ['Adjustments to approve', summary.adjustments_pending],
              ['Open codes', summary.codes_open],
            ].map(([label, value]) => (
              <div key={String(label)} className="rounded-lg border border-slate-200 px-3 py-3">
                <p className="text-[10px] uppercase tracking-wide text-slate-400">{label}</p>
                <p className="mt-1 text-lg font-semibold text-slate-800">{Number(value).toLocaleString()}</p>
              </div>
            ))}
          </div>
        </Panel>
      )}

      {tab === 'receive' && (
        <Panel title="Waiting to be counted in" subtitle="Count what arrived. Nothing here can be sold until it is counted.">
          <DataTable columns={awaitingColumns} rows={awaiting} rowKey={(c) => c.id} empty="Nothing waiting to be counted." />
        </Panel>
      )}

      {tab === 'dispatch' && (
        <div className="grid gap-6 xl:grid-cols-[1fr_400px]">
          <Panel title="Stock at this warehouse" subtitle="Open unit codes you can send on">
            <DataTable columns={productColumns.slice(0, 3)} rows={codes} rowKey={(c) => c.id} empty="No open stock here." />
          </Panel>
          <Panel title="Send stock" subtitle="Creates a new code at the destination, linked to this one">
            <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); run(() => moveUnitStock(moveForm.code_id, Number(moveForm.quantity), moveForm.to_location_id, moveForm.reason), 'Stock sent. The destination counts it in on arrival.') }}>
              <select required className="form-input" value={moveForm.code_id} onChange={(e) => setMoveForm({ ...moveForm, code_id: e.target.value })}>
                <option value="">Choose unit code…</option>
                {codes.map((c) => <option key={c.id} value={c.id}>{c.code} · {c.product.name} · {c.available_quantity} free</option>)}
              </select>
              <input type="number" min={1} required className="form-input" placeholder="Quantity" value={moveForm.quantity} onChange={(e) => setMoveForm({ ...moveForm, quantity: e.target.value })} />
              <select required className="form-input" value={moveForm.to_location_id} onChange={(e) => setMoveForm({ ...moveForm, to_location_id: e.target.value })}>
                <option value="">Destination…</option>
                {locations.filter((l) => l.id !== siteId).map((l) => <option key={l.id} value={l.id}>{l.code} · {l.name}</option>)}
              </select>
              <input className="form-input" placeholder="Reason" value={moveForm.reason} onChange={(e) => setMoveForm({ ...moveForm, reason: e.target.value })} />
              <button type="submit" disabled={busy} className="w-full rounded-lg bg-[var(--surface-primary)] px-4 py-2.5 text-[13px] font-semibold text-white disabled:opacity-60">Send stock</button>
            </form>
          </Panel>
        </div>
      )}

      {tab === 'team' && (
        <Panel title="Staff at this site" subtitle="People assigned here by Operations">
          <DataTable columns={teamColumns} rows={team} rowKey={(a) => a.id} empty="No one is assigned here yet." />
        </Panel>
      )}
    </div>
  )
}
