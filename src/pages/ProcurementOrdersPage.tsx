import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { isAxiosError } from 'axios'

import {
  approveInvoice,
  approveOrder,
  createOrder,
  getInvoices,
  getOrders,
  receiveGoods,
  recordInvoice,
  type InvoiceRecord,
  type PurchaseOrderRecord,
} from '../api/procurement'
import { getSuppliers, type Supplier } from '../api/purchases'
import { getProducts, getProductUnits, type Product, type ProductUnit } from '../api/products'
import { getLocations, type OrganizationalLocation } from '../api/locations'
import { getMyStaffProfile, type StaffProfile } from '../api/profile'
import { Badge, DataTable, EmptyNote, PageHeader, Panel, type Column } from '../ui/kit'
import type { Tone } from '../ui/tones'

const RAISE_ROLES = ['Procurement Officer', 'Owner / Director']
const APPROVE_ROLES = ['Finance Manager', 'General Manager', 'Owner / Director']
const RECEIVE_ROLES = ['Stock Officer', 'Warehouse Manager', 'Owner / Director']
const INVOICE_ROLES = ['Procurement Officer', 'Owner / Director']
const INVOICE_APPROVE_ROLES = ['Finance Manager', 'Owner / Director']

const STATUS_TONE: Record<string, Tone> = {
  AWAITING_APPROVAL: 'amber', APPROVED: 'blue', PARTLY_RECEIVED: 'amber', RECEIVED: 'emerald', CANCELLED: 'slate',
  MATCHED: 'emerald', DISPUTED: 'rose', INVOICED: 'blue',
}
const STATUS_LABEL: Record<string, string> = {
  AWAITING_APPROVAL: 'Awaiting approval', APPROVED: 'Approved', PARTLY_RECEIVED: 'Part received',
  RECEIVED: 'Received', CANCELLED: 'Cancelled', MATCHED: 'Matches', DISPUTED: 'Disputed', APPROVED_INVOICE: 'Approved',
}

type DraftLine = { product_id: string; unit_of_measure_id: string; quantity: string; unit_price: string }
const EMPTY_LINE: DraftLine = { product_id: '', unit_of_measure_id: '', quantity: '', unit_price: '' }

function naira(value: string | number): string {
  return `₦${Number(value).toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

function errorText(error: unknown): string {
  if (isAxiosError(error)) {
    const detail = error.response?.data?.detail
    if (typeof detail === 'string') return detail
    if (detail && typeof detail === 'object') return Object.values(detail as Record<string, unknown>).flat().map(String).join(' ')
  }
  return 'Something went wrong. Please try again.'
}

type Tab = 'raise' | 'orders' | 'invoices'

export default function ProcurementOrdersPage() {
  const [profile, setProfile] = useState<StaffProfile | null>(null)
  const [orders, setOrders] = useState<PurchaseOrderRecord[]>([])
  const [invoices, setInvoices] = useState<InvoiceRecord[]>([])
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [units, setUnits] = useState<ProductUnit[]>([])
  const [locations, setLocations] = useState<OrganizationalLocation[]>([])
  const [tab, setTab] = useState<Tab>('orders')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [draft, setDraft] = useState({ supplier_id: '', location_id: '' })
  const [lines, setLines] = useState<DraftLine[]>([EMPTY_LINE])
  const [counts, setCounts] = useState<Record<string, string>>({})
  const [invoiceForm, setInvoiceForm] = useState({ invoice_number: '' })
  const [invoiceLines, setInvoiceLines] = useState<Record<string, { qty: string; price: string }>>({})
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [loadProblems, setLoadProblems] = useState<string[]>([])
  const [reloadKey, setReloadKey] = useState(0)

  const role = profile?.primary_role ?? ''
  const selected = orders.find((o) => o.id === selectedId) ?? null
  const isMine = (o: { created_by: string }) => profile !== null && o.created_by === profile.email
  const draftTotal = useMemo(
    () => lines.reduce((sum, l) => sum + Number(l.quantity || 0) * Number(l.unit_price || 0), 0),
    [lines],
  )

  async function reload() {
    const [o, i] = await Promise.all([
      getOrders().catch(() => [] as PurchaseOrderRecord[]),
      getInvoices().catch(() => [] as InvoiceRecord[]),
    ])
    setOrders(o)
    setInvoices(i)
  }

  useEffect(() => {
    let cancelled = false
    async function load() {
      const problems: string[] = []
      async function list<T>(name: string, call: () => Promise<T>, fallback: T): Promise<T> {
        try {
          return await call()
        } catch (err) {
          problems.push(`${name}: ${errorText(err)}`)
          return fallback
        }
      }
      try {
        const [p, sups, prods, units2, locs] = await Promise.all([
          getMyStaffProfile(),
          list('Suppliers', getSuppliers, [] as Supplier[]),
          list('Products', getProducts, [] as Product[]),
          list('Units', getProductUnits, [] as ProductUnit[]),
          list('Sites (deliver to)', getLocations, [] as OrganizationalLocation[]),
        ])
        if (cancelled) return
        setProfile(p)
        setSuppliers(sups)
        setProducts(prods)
        setUnits(units2)
        setLocations(locs)
        setLoadProblems(problems)
        await reload()
        setTab(RAISE_ROLES.includes(p.primary_role) ? 'raise' : 'orders')
      } catch (err) {
        if (!cancelled) setError(errorText(err))
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [reloadKey])

  async function run(action: () => Promise<unknown>, message: string, after?: () => void) {
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      await action()
      await reload()
      setNotice(message)
      after?.()
    } catch (err) {
      setError(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  function updateLine(index: number, patch: Partial<DraftLine>) {
    setLines(lines.map((line, i) => (i === index ? { ...line, ...patch } : line)))
  }

  function submitOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    run(
      () => createOrder({
        supplier_id: draft.supplier_id,
        location_id: draft.location_id,
        lines: lines.map((l) => ({
          product_id: l.product_id,
          unit_of_measure_id: Number(l.unit_of_measure_id),
          quantity: Number(l.quantity),
          unit_price: l.unit_price,
        })),
      }),
      'Purchase order raised.',
      () => {
        setDraft({ supplier_id: '', location_id: '' })
        setLines([EMPTY_LINE])
      },
    )
  }

  const orderColumns: Column<PurchaseOrderRecord>[] = [
    { header: 'Order', cell: (o) => <div><p className="font-semibold text-slate-800">{o.reference}</p><p className="text-[11px] text-slate-400">{o.supplier.name} · {o.location.code}</p></div> },
    { header: 'Total', cell: (o) => naira(o.total_amount) },
    { header: 'Received', cell: (o) => `${o.lines.reduce((s, l) => s + l.quantity_received, 0)} of ${o.lines.reduce((s, l) => s + l.quantity_ordered, 0)}` },
    { header: 'Status', cell: (o) => <Badge tone={STATUS_TONE[o.status]}>{STATUS_LABEL[o.status]}</Badge> },
    {
      header: '',
      className: 'text-right',
      cell: (o) => (
        <button type="button" onClick={() => setSelectedId(o.id)}
          className={`rounded-md px-2.5 py-1 text-[11px] font-semibold ${selectedId === o.id ? 'bg-teal-600 text-white' : 'border border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
          Open
        </button>
      ),
    },
  ]

  const invoiceColumns: Column<InvoiceRecord>[] = [
    { header: 'Invoice', cell: (i) => <div><p className="font-semibold text-slate-800">{i.invoice_number}</p><p className="text-[11px] text-slate-400">{i.supplier} · {i.order}</p></div> },
    { header: 'Total', cell: (i) => naira(i.total_amount) },
    { header: 'Match', cell: (i) => <span className="text-[12px] text-slate-600">{i.match_notes || 'Matches goods received and the order'}</span> },
    { header: 'Status', cell: (i) => <Badge tone={STATUS_TONE[i.status]}>{i.status === 'APPROVED' ? 'Approved' : i.status === 'MATCHED' ? 'Matches' : 'Disputed'}</Badge> },
    {
      header: 'Decide',
      cell: (i) => {
        if (i.status !== 'MATCHED' || !INVOICE_APPROVE_ROLES.includes(role) || i.recorded_by === profile?.email) {
          return <span className="text-[11px] text-slate-400">{i.status === 'DISPUTED' ? 'Needs a decision' : '—'}</span>
        }
        return (
          <button type="button" disabled={busy} onClick={() => run(() => approveInvoice(i.id), 'Invoice approved. Purchase record created.')}
            className="rounded-md bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white disabled:opacity-40">Approve</button>
        )
      },
    },
  ]

  const tabs: Array<{ key: Tab; label: string }> = [
    ...(RAISE_ROLES.includes(role) ? [{ key: 'raise' as Tab, label: 'Raise an order' }] : []),
    { key: 'orders', label: 'Orders' },
    ...(INVOICE_ROLES.includes(role) || INVOICE_APPROVE_ROLES.includes(role) ? [{ key: 'invoices' as Tab, label: 'Invoices' }] : []),
  ]

  const canApprove = selected && selected.status === 'AWAITING_APPROVAL' && APPROVE_ROLES.includes(role) && !isMine(selected)
  const canReceive = selected && (selected.status === 'APPROVED' || selected.status === 'PARTLY_RECEIVED') && RECEIVE_ROLES.includes(role)
  const canInvoice = selected && INVOICE_ROLES.includes(role) && selected.status !== 'AWAITING_APPROVAL' && selected.status !== 'CANCELLED'
  const activeSuppliers = suppliers.filter((s) => s.is_active)

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Procurement"
        title="Purchase orders"
        subtitle="Raise an order, count goods in at the site, and match the supplier's invoice before it is paid for."
      />

      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button key={t.key} type="button" onClick={() => setTab(t.key)}
            className={`rounded-lg px-4 py-2 text-[13px] font-semibold ${tab === t.key ? 'bg-[var(--surface-sidebar)] text-white' : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50'}`}>
            {t.label}
          </button>
        ))}
      </div>

      {error && <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] text-rose-700">{error}</div>}
      {notice && <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] text-emerald-700">{notice}</div>}

      {loadProblems.length > 0 && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-[13px] text-amber-800">
          <p className="font-semibold">Some lists could not load, so their dropdowns are empty:</p>
          <ul className="mt-1 list-disc pl-5">
            {loadProblems.map((problem) => <li key={problem}>{problem}</li>)}
          </ul>
          <button type="button" onClick={() => { setLoading(true); setLoadProblems([]); setReloadKey((k) => k + 1) }}
            className="mt-2 font-semibold text-amber-900 underline">Try again</button>
        </div>
      )}

      {loading ? <EmptyNote text="Loading…" /> : null}

      {!loading && tab === 'raise' && (
        <Panel title="Raise a purchase order" subtitle="Choose the supplier and where it is delivered, then add the products">
          <form onSubmit={submitOrder} className="space-y-4">
            <div className="grid gap-3 md:grid-cols-2">
              <div>
                <select required className="form-input w-full" value={draft.supplier_id} onChange={(e) => setDraft({ ...draft, supplier_id: e.target.value })}>
                  <option value="">Choose supplier…</option>
                  {activeSuppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                </select>
                {activeSuppliers.length === 0 && (
                  <span className="mt-2 block text-[11px] text-amber-700">
                    No supplier is registered yet. Register one on the Purchases and pricing screen first.
                  </span>
                )}
              </div>
              <div>
                <select required className="form-input w-full" value={draft.location_id} onChange={(e) => setDraft({ ...draft, location_id: e.target.value })}>
                  <option value="">Choose where it is delivered…</option>
                  {locations.map((l) => <option key={l.id} value={l.id}>{l.code} · {l.name}</option>)}
                </select>
                {locations.length === 0 && (
                  <span className="mt-2 block text-[11px] text-amber-700">
                    No warehouse or branch is available to you yet. Ask an administrator to add one.
                  </span>
                )}
              </div>
            </div>

            <div className="space-y-2">
              {products.length === 0 && (
                <span className="block text-[11px] text-amber-700">
                  No products exist yet. Create them on the Products screen first.
                </span>
              )}
              {lines.map((l, i) => (
                <div key={i} className="grid gap-2 md:grid-cols-[2fr_1fr_1fr_1fr_auto]">
                  <select required className="form-input" value={l.product_id} onChange={(e) => updateLine(i, { product_id: e.target.value })}>
                    <option value="">Product…</option>
                    {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
                  </select>
                  <select required className="form-input" value={l.unit_of_measure_id} onChange={(e) => updateLine(i, { unit_of_measure_id: e.target.value })}>
                    <option value="">Unit…</option>
                    {units.map((u) => <option key={u.id} value={u.id}>{u.name}</option>)}
                  </select>
                  <input type="number" min={1} required className="form-input" placeholder="Quantity" value={l.quantity}
                    onChange={(e) => updateLine(i, { quantity: e.target.value })} />
                  <input type="number" min={0.01} step="0.01" required className="form-input" placeholder="Unit price (₦)" value={l.unit_price}
                    onChange={(e) => updateLine(i, { unit_price: e.target.value })} />
                  <button type="button" onClick={() => setLines(lines.filter((_, j) => j !== i))} disabled={lines.length === 1}
                    className="rounded-lg border border-slate-200 px-3 text-[12px] text-slate-500 disabled:opacity-40">Remove</button>
                </div>
              ))}
              <button type="button" onClick={() => setLines([...lines, EMPTY_LINE])}
                className="text-[12px] font-semibold text-teal-700 hover:underline">+ Add a product</button>
            </div>

            <div className="flex items-center justify-between rounded-lg bg-slate-50 px-4 py-3 text-[13px]">
              <span className="text-slate-500">Order total</span>
              <span className="font-semibold text-slate-800">{naira(draftTotal)}</span>
            </div>
            <button type="submit" disabled={busy} className="w-full rounded-lg bg-[var(--surface-primary)] px-4 py-2.5 text-[13px] font-semibold text-white hover:bg-[var(--surface-primary-hover)] disabled:opacity-60">
              Raise purchase order
            </button>
          </form>
        </Panel>
      )}

      {!loading && tab === 'orders' && (
        <div className="grid gap-6 xl:grid-cols-[1fr_420px]">
          <Panel title="Orders" subtitle="Open an order to approve, receive or invoice it">
            <DataTable columns={orderColumns} rows={orders} rowKey={(o) => o.id} empty="No purchase orders yet." />
          </Panel>

          {selected && (
            <Panel title={selected.reference} subtitle={`${selected.supplier.name} · delivers to ${selected.location.code}`}>
              <div className="space-y-4 text-[12px] text-slate-600">
                <Badge tone={STATUS_TONE[selected.status]}>{STATUS_LABEL[selected.status]}</Badge>
                <ul className="space-y-1">
                  {selected.lines.map((l) => (
                    <li key={l.id} className="flex justify-between">
                      <span>{l.product} · {l.quantity_received}/{l.quantity_ordered} {l.unit.toLowerCase()} @ {naira(l.unit_price)}</span>
                      <span className="font-semibold">{naira(l.line_total)}</span>
                    </li>
                  ))}
                </ul>

                {canApprove && (
                  <button type="button" disabled={busy} onClick={() => run(() => approveOrder(selected.id), 'Order approved.')}
                    className="w-full rounded-lg bg-emerald-600 px-3 py-2 font-semibold text-white disabled:opacity-40">Approve order</button>
                )}
                {selected.status === 'AWAITING_APPROVAL' && isMine(selected) && (
                  <p className="text-[11px] text-slate-400">Waiting for someone other than you to approve it.</p>
                )}

                {canReceive && (
                  <div className="space-y-2 border-t border-slate-100 pt-3">
                    <p className="font-semibold text-slate-700">Count goods in</p>
                    {selected.lines.map((l) => (
                      <div key={l.id} className="flex items-center gap-2">
                        <span className="flex-1">{l.product}</span>
                        <input type="number" min={0} max={l.quantity_ordered - l.quantity_received} className="form-input w-24"
                          value={counts[l.id] ?? ''} onChange={(e) => setCounts({ ...counts, [l.id]: e.target.value })} />
                      </div>
                    ))}
                    <button type="button" disabled={busy}
                      onClick={() => run(() => receiveGoods(selected.id, selected.lines.filter((l) => counts[l.id]).map((l) => ({ order_line_id: l.id, quantity_received: Number(counts[l.id]) }))), 'Goods counted in.', () => setCounts({}))}
                      className="w-full rounded-lg bg-[var(--surface-primary)] px-3 py-2 font-semibold text-white disabled:opacity-40">Record receipt</button>
                  </div>
                )}

                {canInvoice && (
                  <div className="space-y-2 border-t border-slate-100 pt-3">
                    <p className="font-semibold text-slate-700">Record the supplier's invoice</p>
                    <input className="form-input" placeholder="Supplier's invoice number" value={invoiceForm.invoice_number}
                      onChange={(e) => setInvoiceForm({ invoice_number: e.target.value })} />
                    {selected.lines.map((l) => (
                      <div key={l.id} className="grid grid-cols-[1fr_80px_100px] items-center gap-2">
                        <span>{l.product}</span>
                        <input type="number" min={0} className="form-input" placeholder="Qty" value={invoiceLines[l.id]?.qty ?? ''}
                          onChange={(e) => setInvoiceLines({ ...invoiceLines, [l.id]: { qty: e.target.value, price: invoiceLines[l.id]?.price ?? l.unit_price } })} />
                        <input type="number" min={0.01} step="0.01" className="form-input" placeholder="Price" value={invoiceLines[l.id]?.price ?? l.unit_price}
                          onChange={(e) => setInvoiceLines({ ...invoiceLines, [l.id]: { qty: invoiceLines[l.id]?.qty ?? String(l.quantity_received), price: e.target.value } })} />
                      </div>
                    ))}
                    <button type="button" disabled={busy || !invoiceForm.invoice_number.trim()}
                      onClick={() => run(() => recordInvoice(selected.id, invoiceForm.invoice_number.trim(), selected.lines.map((l) => ({
                        order_line_id: l.id,
                        quantity_invoiced: Number(invoiceLines[l.id]?.qty ?? l.quantity_received),
                        unit_price: invoiceLines[l.id]?.price ?? l.unit_price,
                      }))), 'Invoice recorded and matched. See the Invoices tab.', () => { setInvoiceForm({ invoice_number: '' }); setInvoiceLines({}) })}
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 font-semibold hover:bg-slate-50 disabled:opacity-40">Match invoice</button>
                  </div>
                )}
              </div>
            </Panel>
          )}
        </div>
      )}

      {!loading && tab === 'invoices' && (
        <Panel title="Supplier invoices" subtitle="Matched invoices can be approved. Disputed ones need a decision first.">
          <DataTable columns={invoiceColumns} rows={invoices} rowKey={(i) => i.id} empty="No invoices recorded." />
        </Panel>
      )}
    </div>
  )
}