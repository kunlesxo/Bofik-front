import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { isAxiosError } from 'axios'

import { getUnitCode, type UnitCode } from '../api/unitcodes'
import { Badge, DataTable, EmptyNote, PageHeader, Panel, type Column } from '../ui/kit'
import type { Tone } from '../ui/tones'

type UnitCodeRecord = UnitCode & {
  purchase: { reference: string; supplier: string; purchase_date: string; total_cost: string; unit_cost: string } | null
  price_submission: { selling_price: string; submitted_by: string; submitted_at: string } | null
  count: { counted_quantity: number; confirmed_at: string; confirmed_by: string | null; driver_number: string; plate_number: string } | null
  source_code: { id: string; code: string; location: string } | null
  sent_on: Array<{ id: string; code: string; location: string; quantity_received: number; created_at: string }>
  sales: Array<{ order: string; customer: string; quantity: number; unit_price: string; line_total: string; order_status: string; payment_status: string; released_at: string | null; payments?: Array<{ reference: string }>; other_items?: Array<{ product: string; quantity: number }> }>
  transactions: Array<{ reference: string; order: string; customer: string; amount: string; received_at: string; source: 'dev_confirmation' | 'bank'; matched_by: string | null }>
  adjustments: Array<{ quantity_change: number; reason: string; status: string; requested_by: string; decided_by: string | null; requested_at: string }>
  events: Array<{ id: number; event_type: string; quantity_change: number; remaining_after: number; reason: string; reference: string; actor: string; created_at: string }>
  cost_per_unit: string | null
  total_cost: string | null
  price: string
  quantity_reserved: number
  available_quantity: number
  quantity_remaining: number
  quantity_received: number
  received_on: string
  origin: string
  closed_at: string | null
  product: { id: string; name: string }
  location: { id: string; code: string; name: string; location_type: string }
  unit_of_measure: { id: number; code: string }
  status: 'OPEN' | 'STOPPED' | 'CLOSED'
}

const STATUS_TONE: Record<string, Tone> = { OPEN: 'emerald', STOPPED: 'rose', CLOSED: 'slate' }

function naira(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === '') return '—'
  return `₦${Number(value).toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
}

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <p className="text-[10px] uppercase tracking-wide text-slate-400">{label}</p>
      <p className="mt-0.5 text-[13px] font-medium text-slate-800">{value ?? '—'}</p>
    </div>
  )
}

// Where this code sits in its life: bought, counted in, on sale, sold out.
function Lifecycle({ record }: { record: UnitCodeRecord }) {
  const stages = [
    { label: 'Purchased', detail: record.purchase?.reference ?? 'No purchase linked', done: Boolean(record.purchase) },
    {
      label: 'Counted in',
      detail: record.count ? `${record.count.counted_quantity.toLocaleString()} counted` : 'Waiting for count',
      done: Boolean(record.count),
    },
    {
      label: record.status === 'STOPPED' ? 'Sales stopped' : 'On sale',
      detail: `${record.available_quantity.toLocaleString()} available`,
      done: Boolean(record.count) && record.status !== 'CLOSED',
    },
    {
      label: 'Sold out',
      detail: record.closed_at ? new Date(record.closed_at).toLocaleDateString('en-NG') : `${record.quantity_remaining.toLocaleString()} left`,
      done: record.status === 'CLOSED',
    },
  ]
  const current = stages.reduce((last, stage, index) => (stage.done ? index : last), -1)

  return (
    <ol className="grid gap-px overflow-hidden rounded-xl border border-slate-200 bg-slate-200 sm:grid-cols-4">
      {stages.map((stage, index) => {
        const isCurrent = index === current
        return (
          <li key={stage.label} className="bg-white px-4 py-3" aria-current={isCurrent ? 'step' : undefined}>
            <div className="flex items-center gap-2">
              <span
                className={`h-2.5 w-2.5 rounded-full ${
                  stage.done ? 'bg-teal-600' : 'border border-slate-300 bg-white'
                } ${isCurrent ? 'ring-4 ring-teal-600/15' : ''}`}
              />
              <span className={`text-[13px] font-semibold ${stage.done ? 'text-slate-900' : 'text-slate-400'}`}>{stage.label}</span>
            </div>
            <p className="mt-1 pl-[18px] text-[12px] text-slate-500">{stage.detail}</p>
          </li>
        )
      })}
    </ol>
  )
}

export default function UnitCodeRecordPage() {
  const { id } = useParams()
  const [record, setRecord] = useState<UnitCodeRecord | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    if (!id) return
    getUnitCode(id)
      .then((r) => { if (!cancelled) setRecord(r as UnitCodeRecord) })
      .catch((err) => {
        if (cancelled) return
        setError(isAxiosError(err) && err.response?.status === 403
          ? 'You can only see unit codes at your own site.'
          : 'This unit code could not be loaded.')
      })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [id])

  if (loading) return <EmptyNote text="Loading unit code…" />
  if (error || !record) {
    return (
      <Panel title="Unit code">
        <p className="text-[13px] text-slate-600">{error ?? 'Not found.'}</p>
        <Link to="/dashboard/unit-codes" className="mt-3 inline-block text-[12px] font-semibold text-teal-700 hover:underline">Back to unit codes</Link>
      </Panel>
    )
  }

  const salesColumns: Column<UnitCodeRecord['sales'][number]>[] = [
    { header: 'Order', cell: (s) => <span className="font-semibold">{s.order}</span> },
    { header: 'Customer', cell: (s) => s.customer },
    { header: 'Qty', cell: (s) => s.quantity.toLocaleString() },
    { header: 'Price', cell: (s) => naira(s.unit_price) },
    { header: 'Total', cell: (s) => naira(s.line_total) },
    { header: 'Payment', cell: (s) => s.payment_status.toLowerCase().replace('_', ' ') },
    { header: 'Payment reference', cell: (s) => <span className="font-mono text-[11px]">{s.payments?.map((p) => p.reference).join(', ') || '—'}</span> },
    { header: 'Also on this order', cell: (s) => <span className="text-[11px] text-slate-600">{s.other_items?.map((i) => `${i.quantity} × ${i.product}`).join(', ') || '—'}</span> },
    { header: 'Released', cell: (s) => s.released_at ? new Date(s.released_at).toLocaleDateString('en-NG') : '—' },
  ]

  const transactionColumns: Column<UnitCodeRecord['transactions'][number]>[] = [
    { header: 'Reference', cell: (t) => <span className="font-mono text-[11px]">{t.reference}</span> },
    { header: 'Order', cell: (t) => t.order },
    { header: 'Customer', cell: (t) => t.customer },
    { header: 'Amount', cell: (t) => naira(t.amount) },
    {
      header: 'Confirmed',
      cell: (t) => (
        <span className="text-[12px] text-slate-600">
          {t.source === 'dev_confirmation' ? 'Dev code' : 'Bank'}
          {t.matched_by ? ` · ${t.matched_by}` : ''}
        </span>
      ),
    },
    { header: 'When', cell: (t) => <span className="text-[11px] text-slate-500">{new Date(t.received_at).toLocaleString('en-NG')}</span> },
  ]

  const eventColumns: Column<UnitCodeRecord['events'][number]>[] = [
    { header: 'When', cell: (e) => <span className="text-[11px] text-slate-500">{new Date(e.created_at).toLocaleString('en-NG')}</span> },
    { header: 'What happened', cell: (e) => e.event_type.replace(/_/g, ' ').toLowerCase() },
    { header: 'Change', cell: (e) => (e.quantity_change ? `${e.quantity_change > 0 ? '+' : ''}${e.quantity_change}` : '—') },
    { header: 'Left', cell: (e) => e.remaining_after.toLocaleString() },
    { header: 'By / reference', cell: (e) => <span className="text-[11px] text-slate-500">{e.actor}{e.reference ? ` · ${e.reference}` : ''}{e.reason ? ` · ${e.reason}` : ''}</span> },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={record.product.name}
        title={record.code}
        subtitle={`${record.location.code} · ${record.location.name}`}
      />
      <div className="flex flex-wrap items-center gap-3 text-[12px]">
        <Badge tone={STATUS_TONE[record.status]}>{record.status === 'OPEN' ? 'Open for sale' : record.status === 'STOPPED' ? 'Sales stopped' : 'Sold out'}</Badge>
        <Link to="/dashboard/unit-codes" className="font-semibold text-teal-700 hover:underline">Back to unit codes</Link>
      </div>

      <Lifecycle record={record} />

      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="Product and location">
          <div className="grid grid-cols-2 gap-4">
            <Field label="Product" value={record.product.name} />
            <Field label="Unit" value={record.unit_of_measure.code} />
            <Field label="Site" value={`${record.location.code} · ${record.location.name}`} />
            <Field label="Came from" value={record.origin.replace(/_/g, ' ').toLowerCase()} />
            <Field label="Received on" value={record.received_on} />
            <Field label="Closed" value={record.closed_at ? new Date(record.closed_at).toLocaleDateString('en-NG') : 'Still open'} />
          </div>
          {record.source_code && <p className="mt-4 text-[12px] text-slate-600">Moved in from <span className="font-semibold">{record.source_code.code}</span> at {record.source_code.location}.</p>}
          {record.sent_on.length > 0 && (
            <div className="mt-4 space-y-1 text-[12px] text-slate-600">
              <p className="font-semibold text-slate-700">Moved on to</p>
              {record.sent_on.map((c) => <p key={c.id}>{c.quantity_received.toLocaleString()} to {c.location} as <span className="font-semibold">{c.code}</span></p>)}
            </div>
          )}
        </Panel>

        <Panel title="Purchase and price">
          <div className="grid grid-cols-2 gap-4">
            <Field label="Purchase" value={record.purchase?.reference} />
            <Field label="Supplier" value={record.purchase?.supplier} />
            <Field label="Purchase date" value={record.purchase?.purchase_date} />
            <Field label="Total purchase cost" value={naira(record.purchase?.total_cost)} />
            <Field label="Cost per unit" value={naira(record.cost_per_unit)} />
            <Field label="This code's cost" value={naira(record.total_cost)} />
            <Field label="Selling price" value={naira(record.price)} />
            <Field label="Price set by" value={record.price_submission?.submitted_by} />
          </div>
        </Panel>

        <Panel title="Count-in">
          {record.count ? (
            <div className="grid grid-cols-2 gap-4">
              <Field label="Expected" value={record.quantity_received.toLocaleString()} />
              <Field label="Counted" value={record.count.counted_quantity.toLocaleString()} />
              <Field label="Counted by" value={record.count.confirmed_by} />
              <Field label="Counted at" value={new Date(record.count.confirmed_at).toLocaleString('en-NG')} />
              <Field label="Driver number" value={record.count.driver_number} />
              <Field label="Plate number" value={record.count.plate_number} />
            </div>
          ) : (
            <p className="text-[13px] text-amber-700">Not counted in yet.</p>
          )}
        </Panel>

        <Panel title="Stock now">
          <div className="grid grid-cols-2 gap-4">
            <Field label="Received" value={record.quantity_received.toLocaleString()} />
            <Field label="Remaining" value={record.quantity_remaining.toLocaleString()} />
            <Field label="Reserved for orders" value={record.quantity_reserved.toLocaleString()} />
            <Field label="Available to sell" value={record.available_quantity.toLocaleString()} />
          </div>
        </Panel>

        <Panel title="Sales from this code">
          <DataTable columns={salesColumns} rows={record.sales} rowKey={(s) => `${s.order}-${s.quantity}`} empty="No sales from this code yet." />
        </Panel>

        <Panel title="Successful transactions">
          <DataTable
            columns={transactionColumns}
            rows={record.transactions ?? []}
            rowKey={(t) => t.reference}
            empty="No successful transactions yet."
          />
        </Panel>

        <Panel title="Adjustments">
          {record.adjustments.length === 0 ? <EmptyNote text="No adjustments." /> : (
            <div className="space-y-2 text-[12px]">
              {record.adjustments.map((a, i) => (
                <div key={i} className="flex justify-between rounded-lg border border-slate-200 px-3 py-2">
                  <span>{a.quantity_change > 0 ? '+' : ''}{a.quantity_change} · {a.reason}</span>
                  <span className="text-slate-500">{a.status.toLowerCase()} · {a.requested_by}</span>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>

      <Panel title="History">
        <DataTable columns={eventColumns} rows={record.events} rowKey={(e) => String(e.id)} empty="No history yet." />
      </Panel>
    </div>
  )
}
