import { useEffect, useState, type FormEvent } from 'react'
import { isAxiosError } from 'axios'

import {
  countIn,
  decideAdjustment,
  decideOpeningStock,
  getAdjustments,
  getAwaitingCount,
  getOpeningStock,
  getSiteSummary,
  requestAdjustment,
  requestOpeningStock,
  type Adjustment,
  type OpeningStock,
  type SiteSummary,
} from '../api/stock'
import { getPurchases, type Purchase } from '../api/purchases'
import { getLocations, type OrganizationalLocation } from '../api/locations'
import { getUnitCodes, type UnitCode } from '../api/unitcodes'
import { getMyStaffProfile, type StaffProfile } from '../api/profile'
import { Badge, DataTable, EmptyNote, PageHeader, Panel, type Column } from '../ui/kit'
import type { Tone } from '../ui/tones'

const APPROVER_ROLES = ['General Manager', 'Owner / Director', 'Operations Manager']
const COUNTER_ROLES = ['Stock Officer', 'Warehouse Manager']

const STATUS_TONE: Record<string, Tone> = { PENDING: 'amber', APPROVED: 'emerald', REJECTED: 'rose' }
const STATUS_LABEL: Record<string, string> = { PENDING: 'Awaiting approval', APPROVED: 'Approved', REJECTED: 'Rejected' }

function errorText(error: unknown): string {
  if (isAxiosError(error)) {
    const detail = error.response?.data?.detail
    if (typeof detail === 'string') return detail
    if (detail && typeof detail === 'object') {
      return Object.values(detail as Record<string, unknown>).flat().map(String).join(' ')
    }
    const counted = error.response?.data?.counted_quantity
    if (Array.isArray(counted)) return counted.join(' ')
  }
  return 'Something went wrong. Please try again.'
}

export default function StockIntakePage() {
  const [profile, setProfile] = useState<StaffProfile | null>(null)
  const [locations, setLocations] = useState<OrganizationalLocation[]>([])
  const [locationId, setLocationId] = useState('')
  const [summary, setSummary] = useState<SiteSummary | null>(null)
  const [awaiting, setAwaiting] = useState<UnitCode[]>([])
  const [codes, setCodes] = useState<UnitCode[]>([])
  const [adjustments, setAdjustments] = useState<Adjustment[]>([])
  const [openings, setOpenings] = useState<OpeningStock[]>([])
  const [purchases, setPurchases] = useState<Purchase[]>([])
  const [counts, setCounts] = useState<Record<string, string>>({})
  const [receipts, setReceipts] = useState<Record<string, { driver: string; plate: string }>>({})
  const [adjForm, setAdjForm] = useState({ code_id: '', change: '', reason: '' })
  const [openForm, setOpenForm] = useState({ purchase_id: '', quantity: '', reason: '' })
  const [decisionNotes, setDecisionNotes] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const role = profile?.primary_role ?? ''
  const isApprover = APPROVER_ROLES.includes(role)
  const isCounter = COUNTER_ROLES.includes(role)
  const isOwnerDirector = role === 'Owner / Director' || role === 'General Manager'
  const activeLocation = locationId || profile?.workplace?.id || ''

  async function reload(loc: string) {
    const [a, adj, open] = await Promise.all([
      getAwaitingCount().catch(() => [] as UnitCode[]),
      getAdjustments().catch(() => [] as Adjustment[]),
      getOpeningStock().catch(() => [] as OpeningStock[]),
    ])
    setAwaiting(a)
    setAdjustments(adj)
    setOpenings(open)
    if (loc) {
      setSummary(await getSiteSummary(loc).catch(() => null))
      setCodes(await getUnitCodes({ location: loc }).catch(() => [] as UnitCode[]))
    }
  }

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const [p, locs, purch] = await Promise.all([
          getMyStaffProfile(),
          getLocations().catch(() => [] as OrganizationalLocation[]),
          getPurchases().catch(() => [] as Purchase[]),
        ])
        if (cancelled) return
        setProfile(p)
        setLocations(locs)
        setPurchases(purch)
        await reload(p.workplace?.id ?? '')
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
    if (!locationId) return
    let cancelled = false
    Promise.all([
      getSiteSummary(locationId).catch(() => null),
      getUnitCodes({ location: locationId }).catch(() => [] as UnitCode[]),
    ]).then(([s, c]) => {
      if (!cancelled) {
        setSummary(s)
        setCodes(c)
      }
    })
    return () => {
      cancelled = true
    }
  }, [locationId])

  async function run(action: () => Promise<unknown>, message: string, after?: () => void) {
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      await action()
      await reload(activeLocation)
      setNotice(message)
      after?.()
    } catch (err) {
      setError(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  function submitAdjustment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    run(
      () => requestAdjustment(adjForm.code_id, Number(adjForm.change), adjForm.reason.trim()),
      'Adjustment requested. A second person must approve it.',
      () => setAdjForm({ code_id: '', change: '', reason: '' }),
    )
  }

  function submitOpening(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    run(
      () => requestOpeningStock({
        purchase_id: openForm.purchase_id,
        location_id: activeLocation,
        quantity: Number(openForm.quantity),
        reason: openForm.reason.trim(),
      }),
      'Opening stock requested. It counts once someone approves it.',
      () => setOpenForm({ purchase_id: '', quantity: '', reason: '' }),
    )
  }

  const awaitingColumns: Column<UnitCode>[] = [
    { header: 'Code', cell: (c) => <div><p className="font-semibold text-slate-800">{c.code}</p><p className="text-[11px] text-slate-400">{c.product.name}</p></div> },
    { header: 'Purchase order', cell: (c) => c.purchase?.reference ?? '—' },
    { header: 'Expected', cell: (c) => `${c.quantity_received.toLocaleString()} ${c.unit_of_measure.code.toLowerCase()}` },
    {
      header: 'Count in',
      cell: (c) => {
        const receipt = receipts[c.id] ?? { driver: '', plate: '' }
        const ready = counts[c.id] !== undefined && counts[c.id] !== ''
          && receipt.driver.trim() !== '' && receipt.plate.trim() !== ''
        const updateReceipt = (patch: Partial<{ driver: string; plate: string }>) =>
          setReceipts({ ...receipts, [c.id]: { ...receipt, ...patch } })
        return (
          <div className="flex flex-col gap-1.5">
            <div className="flex flex-wrap gap-2">
              <input type="number" min={0} max={c.quantity_received} className="form-input w-24" placeholder="Counted"
                aria-label={`Counted for ${c.code}`}
                value={counts[c.id] ?? ''} onChange={(e) => setCounts({ ...counts, [c.id]: e.target.value })} />
              <input className="form-input w-36" placeholder="Driver number" aria-label={`Driver number for ${c.code}`}
                value={receipt.driver} onChange={(e) => updateReceipt({ driver: e.target.value })} />
              <input className="form-input w-28" placeholder="Plate number" aria-label={`Plate number for ${c.code}`}
                value={receipt.plate} onChange={(e) => updateReceipt({ plate: e.target.value })} />
            </div>
            <button type="button" disabled={busy || !ready}
              onClick={() => run(
                () => countIn(c.id, Number(counts[c.id]), receipt.driver.trim(), receipt.plate.trim()),
                `${c.code} counted in.`,
                () => {
                  setCounts({ ...counts, [c.id]: '' })
                  setReceipts({ ...receipts, [c.id]: { driver: '', plate: '' } })
                },
              )}
              className="self-start rounded-md bg-[var(--surface-primary)] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-[var(--surface-primary-hover)] disabled:opacity-40">
              Confirm
            </button>
          </div>
        )
      },
    },
  ]

  const adjustmentColumns: Column<Adjustment>[] = [
    { header: 'Code', cell: (a) => a.unit_code.code },
    { header: 'Change', cell: (a) => <span className={a.quantity_change < 0 ? 'text-rose-600' : 'text-emerald-600'}>{a.quantity_change > 0 ? '+' : ''}{a.quantity_change}</span> },
    { header: 'Reason', cell: (a) => <span className="text-[12px] text-slate-600">{a.reason}</span> },
    { header: 'Requested by', cell: (a) => <span className="text-[11px] text-slate-500">{a.requested_by}</span> },
    { header: 'Status', cell: (a) => <Badge tone={STATUS_TONE[a.status]}>{STATUS_LABEL[a.status]}</Badge> },
    {
      header: 'Decide',
      cell: (a) => {
        const mine = profile !== null && a.requested_by === profile.email
        if (a.status !== 'PENDING' || !isApprover || mine) return <span className="text-[11px] text-slate-400">{mine ? 'Yours' : '—'}</span>
        return (
          <div className="flex flex-col gap-1">
            <input className="form-input text-[11px]" placeholder="Note" value={decisionNotes[a.id] ?? ''}
              onChange={(e) => setDecisionNotes({ ...decisionNotes, [a.id]: e.target.value })} />
            <div className="flex gap-1">
              <button type="button" disabled={busy} onClick={() => run(() => decideAdjustment(a.id, true, decisionNotes[a.id] ?? ''), 'Adjustment approved.')}
                className="rounded-md bg-emerald-600 px-2 py-1 text-[11px] font-semibold text-white disabled:opacity-40">Approve</button>
              <button type="button" disabled={busy} onClick={() => run(() => decideAdjustment(a.id, false, decisionNotes[a.id] ?? ''), 'Adjustment rejected.')}
                className="rounded-md border border-rose-200 px-2 py-1 text-[11px] font-semibold text-rose-600 disabled:opacity-40">Reject</button>
            </div>
          </div>
        )
      },
    },
  ]

  const openingColumns: Column<OpeningStock>[] = [
    { header: 'Purchase', cell: (o) => o.purchase.reference },
    { header: 'Location', cell: (o) => o.location.code },
    { header: 'Quantity', cell: (o) => o.quantity.toLocaleString() },
    { header: 'Requested by', cell: (o) => <span className="text-[11px] text-slate-500">{o.requested_by}</span> },
    { header: 'Status', cell: (o) => <Badge tone={STATUS_TONE[o.status]}>{STATUS_LABEL[o.status]}</Badge> },
    {
      header: 'Decide',
      cell: (o) => {
        const mine = profile !== null && o.requested_by === profile.email
        if (o.status !== 'PENDING' || !isApprover || mine) return <span className="text-[11px] text-slate-400">{mine ? 'Yours' : '—'}</span>
        return (
          <div className="flex gap-1">
            <button type="button" disabled={busy} onClick={() => run(() => decideOpeningStock(o.id, true), 'Opening stock approved and counted in.')}
              className="rounded-md bg-emerald-600 px-2 py-1 text-[11px] font-semibold text-white disabled:opacity-40">Approve</button>
            <button type="button" disabled={busy} onClick={() => run(() => decideOpeningStock(o.id, false), 'Opening stock rejected.')}
              className="rounded-md border border-rose-200 px-2 py-1 text-[11px] font-semibold text-rose-600 disabled:opacity-40">Reject</button>
          </div>
        )
      },
    },
  ]

  const tiles: Array<[string, number | undefined]> = summary ? [
    ['Units on hand', summary.units_on_hand],
    ['Reserved for orders', summary.units_reserved],
    ['Available to sell', summary.units_available],
    ['Codes awaiting count', summary.codes_awaiting_count],
    ['Orders awaiting payment', summary.orders_awaiting_payment],
    ['Ready to release', summary.orders_ready_to_release],
    ['Adjustments to approve', summary.adjustments_pending],
    ['Opening stock to approve', summary.opening_stock_pending],
  ] : []

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Stock intake"
        title="Counting goods in"
        subtitle="Count what arrives, request adjustments, approve other people's changes, and bring in stock that was already on the shelf."
      />

      {error && <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] text-rose-700">{error}</div>}
      {notice && <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] text-emerald-700">{notice}</div>}

      {isOwnerDirector || role === 'Operations Manager' ? (
        <Panel title="Site" subtitle="Choose a location to see its totals">
          <select className="form-input max-w-sm" value={activeLocation} onChange={(e) => setLocationId(e.target.value)}>
            <option value="">Choose location…</option>
            {locations.map((l) => <option key={l.id} value={l.id}>{l.code} · {l.name}</option>)}
          </select>
        </Panel>
      ) : null}

      {summary && (
        <Panel title={`${summary.location.code} · ${summary.location.name}`} subtitle="Totals for this site, from unit codes">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {tiles.map(([label, value]) => (
              <div key={label} className="rounded-lg border border-slate-200 px-3 py-3">
                <p className="text-[10px] uppercase tracking-wide text-slate-400">{label}</p>
                <p className="mt-1 text-lg font-semibold text-slate-800">{(value ?? 0).toLocaleString()}</p>
              </div>
            ))}
          </div>
        </Panel>
      )}

      {loading ? <EmptyNote text="Loading…" /> : (
        <div className="grid gap-6 xl:grid-cols-2">
          {isCounter && (
            <Panel title="Waiting to be counted in" subtitle="Goods that arrived and need a count before they can be sold">
              <DataTable columns={awaitingColumns} rows={awaiting} rowKey={(c) => c.id} empty="Nothing waiting to be counted." />
            </Panel>
          )}

          {isCounter && (
            <Panel title="Request a stock adjustment" subtitle="Someone else must approve every change">
              <form onSubmit={submitAdjustment} className="space-y-3">
                <select required className="form-input" value={adjForm.code_id} onChange={(e) => setAdjForm({ ...adjForm, code_id: e.target.value })}>
                  <option value="">Choose unit code…</option>
                  {codes.filter((c) => c.status !== 'CLOSED').map((c) => (
                    <option key={c.id} value={c.id}>{c.code} · {c.product.name} · {c.available_quantity} available</option>
                  ))}
                </select>
                <div className="grid grid-cols-2 gap-3">
                  <input type="number" required className="form-input" placeholder="Change (− to take off)" value={adjForm.change}
                    onChange={(e) => setAdjForm({ ...adjForm, change: e.target.value })} />
                  <input required className="form-input" placeholder="Reason" value={adjForm.reason}
                    onChange={(e) => setAdjForm({ ...adjForm, reason: e.target.value })} />
                </div>
                <button type="submit" disabled={busy || !adjForm.code_id || !adjForm.change} className="w-full rounded-lg border border-slate-200 px-3 py-2 font-semibold hover:bg-slate-50 disabled:opacity-60">
                  Request adjustment
                </button>
              </form>
            </Panel>
          )}

          {isCounter && (
            <Panel title="Request opening stock" subtitle="Stock already on the shelf when this site started. Counts once approved.">
              <form onSubmit={submitOpening} className="space-y-3">
                <select required className="form-input" value={openForm.purchase_id} onChange={(e) => setOpenForm({ ...openForm, purchase_id: e.target.value })}>
                  <option value="">Purchase it came from…</option>
                  {purchases.filter((p) => p.quantity_unallocated > 0).map((p) => (
                    <option key={p.id} value={p.id}>{p.reference} · {p.product.name} · {p.quantity_unallocated} free</option>
                  ))}
                </select>
                <div className="grid grid-cols-2 gap-3">
                  <input type="number" min={1} required className="form-input" placeholder="Quantity counted" value={openForm.quantity}
                    onChange={(e) => setOpenForm({ ...openForm, quantity: e.target.value })} />
                  <input required className="form-input" placeholder="Where the count came from" value={openForm.reason}
                    onChange={(e) => setOpenForm({ ...openForm, reason: e.target.value })} />
                </div>
                <button type="submit" disabled={busy || !openForm.purchase_id || !activeLocation} className="w-full rounded-lg border border-slate-200 px-3 py-2 font-semibold hover:bg-slate-50 disabled:opacity-60">
                  Request opening stock
                </button>
              </form>
            </Panel>
          )}

          <Panel title="Adjustments" subtitle={isApprover ? 'Approve or reject changes others have asked for' : 'Changes you and your site have asked for'}>
            <DataTable columns={adjustmentColumns} rows={adjustments} rowKey={(a) => a.id} empty="No adjustments yet." />
          </Panel>

          <Panel title="Opening stock" subtitle="Requests to bring in stock already on the shelf">
            <DataTable columns={openingColumns} rows={openings} rowKey={(o) => o.id} empty="No opening stock requests." />
          </Panel>
        </div>
      )}
    </div>
  )
}
