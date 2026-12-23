import { useCallback, useEffect, useState } from 'react'

import {
  getActivityFeed,
  getDailySalesReport,
  type ActivityEvent,
  type DailySalesReport,
} from '../../api/activity'
import { getLocations, type OrganizationalLocation } from '../../api/locations'
import type { StaffProfile } from '../../api/profile'
import { formatNaira, formatNumber } from '../../ui/format'
import UnitTrace from './UnitTrace'

const FEED_POLL_MS = 5000
const REPORT_REFRESH_MS = 30000
const FEED_LIMIT = 40

function todayISO() {
  // en-CA formats the local date as YYYY-MM-DD.
  return new Date().toLocaleDateString('en-CA')
}

function clock(iso: string) {
  return new Date(iso).toLocaleTimeString('en-NG', { hour: '2-digit', minute: '2-digit' })
}

export default function ExecutiveDashboard({ profile }: { profile: StaffProfile }) {
  const [day, setDay] = useState(todayISO)
  const [branch, setBranch] = useState('')
  const [branches, setBranches] = useState<OrganizationalLocation[]>([])
  const [report, setReport] = useState<DailySalesReport | null>(null)
  const [feed, setFeed] = useState<ActivityEvent[]>([])
  const [checkedAt, setCheckedAt] = useState<Date | null>(null)
  const [error, setError] = useState('')
  const [traceId, setTraceId] = useState<string | null>(null)

  useEffect(() => {
    getLocations('BRANCH')
      .then(setBranches)
      .catch(() => setBranches([]))
  }, [])

  const loadReport = useCallback(async () => {
    try {
      setReport(await getDailySalesReport({ date: day, location: branch || undefined }))
      setError('')
    } catch {
      setError('The sales report could not be loaded. It will retry shortly.')
    }
  }, [day, branch])

  useEffect(() => {
    void loadReport()
    const timer = window.setInterval(() => void loadReport(), REPORT_REFRESH_MS)
    return () => window.clearInterval(timer)
  }, [loadReport])

  useEffect(() => {
    let cancelled = false
    let newest: string | null = null
    setFeed([])

    async function poll() {
      if (cancelled) return

      try {
        const events = await getActivityFeed({
          location: branch || undefined,
          since: newest ?? undefined,
          limit: FEED_LIMIT,
        })
        if (cancelled) return
        if (events.length > 0) {
          newest = events[0].created_at
          setFeed((previous) => [...events, ...previous].slice(0, FEED_LIMIT))
          // A new release changes the day's totals, so refresh the report now.
          if (events.some((event) => event.event_type === 'SALE_RELEASED')) {
            void loadReport()
          }
        }
        setCheckedAt(new Date())
        // A full batch means more events are waiting: read the next one now.
        if (events.length === FEED_LIMIT) void poll()
      } catch {
        // Keep the last good feed on screen; the next poll retries.
      }
    }

    void poll()
    const timer = window.setInterval(() => void poll(), FEED_POLL_MS)
    return () => {
      cancelled = true
      window.clearInterval(timer)
    }
  }, [branch, loadReport])

  const orderCount = report ? new Set(report.sales.map((sale) => sale.reference)).size : 0
  const networkValue = report ? Number(report.totals.value) : 0

  return (
    <div className="bf-executive-dashboard space-y-6">
      <header className="bf-executive-header flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
            {profile.primary_role}
          </p>
          <h1 className="text-2xl font-semibold text-slate-900">Network sales</h1>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-sm text-slate-600">
          <label className="flex items-center gap-2">
            Day
            <input
              type="date"
              value={day}
              onChange={(event) => setDay(event.target.value)}
              className="rounded-md border border-slate-300 bg-white px-2 py-1.5"
            />
          </label>
          <label className="flex items-center gap-2">
            Branch
            <select
              value={branch}
              onChange={(event) => setBranch(event.target.value)}
              className="rounded-md border border-slate-300 bg-white px-2 py-1.5"
            >
              <option value="">All branches</option>
              {branches.map((location) => (
                <option key={location.id} value={location.id}>
                  {location.code} · {location.name}
                </option>
              ))}
            </select>
          </label>
          <span className="inline-flex items-center gap-2 text-xs text-slate-500">
            <span className="h-2 w-2 animate-pulse rounded-full bg-teal-600" />
            Live
            {checkedAt && ` · checked ${checkedAt.toLocaleTimeString('en-NG', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`}
          </span>
        </div>
      </header>

      {error && (
        <p className="rounded-md border border-slate-300 bg-slate-50 px-4 py-2 text-sm text-slate-700">
          {error}
        </p>
      )}

      <section className="bf-executive-kpis grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-slate-200 bg-slate-200 sm:grid-cols-3">
        <Figure label="Units sold" value={formatNumber(report?.totals.units ?? 0)} />
        <Figure label="Sales value" value={formatNaira(networkValue)} />
        <Figure label="Orders paid" value={formatNumber(orderCount)} />
      </section>

      <div className="bf-executive-grid grid gap-6 lg:grid-cols-5">
        <section className="bf-executive-surface rounded-2xl border border-slate-200 bg-white lg:col-span-3">
          <SectionHeader title="By branch" note={`${report?.by_branch.length ?? 0} selling`} />
          {report && report.by_branch.length > 0 ? (
            <table className="w-full text-sm">
              <thead className="text-left text-xs text-slate-500">
                <tr>
                  <th className="px-4 py-2 font-medium">Branch</th>
                  <th className="px-4 py-2 text-right font-medium">Units</th>
                  <th className="px-4 py-2 text-right font-medium">Value</th>
                  <th className="w-40 px-4 py-2 font-medium">Share</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {report.by_branch.map((row) => {
                  const share = networkValue > 0 ? (Number(row.value) / networkValue) * 100 : 0
                  return (
                    <tr key={row.code}>
                      <td className="px-4 py-2.5">
                        <span className="font-medium text-slate-900">{row.name}</span>
                        <span className="ml-2 text-xs text-slate-500">{row.code}</span>
                      </td>
                      <td className="px-4 py-2.5 text-right tabular-nums">{formatNumber(row.units)}</td>
                      <td className="px-4 py-2.5 text-right tabular-nums">{formatNaira(row.value)}</td>
                      <td className="px-4 py-2.5">
                        <div className="h-1.5 rounded-full bg-slate-100">
                          <div
                            className="h-1.5 rounded-full bg-teal-600"
                            style={{ width: `${Math.min(100, share)}%` }}
                          />
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          ) : (
            <EmptyNote text="No released sales for this day yet." />
          )}

          {report && report.by_product.length > 0 && (
            <div className="border-t border-slate-200">
              <SectionHeader title="By product" note={`${report.by_product.length} products`} />
              <ul className="divide-y divide-slate-100 pb-2">
                {report.by_product.map((row) => (
                  <li key={row.product} className="flex justify-between px-4 py-2 text-sm">
                    <span className="text-slate-800">{row.product}</span>
                    <span className="tabular-nums text-slate-600">
                      {formatNumber(row.units)} units · {formatNaira(row.value)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        <section className="bf-executive-surface rounded-2xl border border-slate-200 bg-white lg:col-span-2">
          <SectionHeader title="Live activity" note="Every unit movement, as it happens" />
          {feed.length > 0 ? (
            <ol className="max-h-[32rem] divide-y divide-slate-100 overflow-y-auto">
              {feed.map((event) => (
                <li key={event.id} className="px-4 py-2.5">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="text-sm font-medium text-slate-800">{event.event_label}</span>
                    <time className="shrink-0 text-xs tabular-nums text-slate-500">
                      {clock(event.created_at)}
                    </time>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-600">
                    {event.location.code} · {event.unit_code.product} · {event.unit_code.code}
                    {event.quantity_change !== 0 &&
                      ` · ${event.quantity_change > 0 ? '+' : ''}${event.quantity_change}`}
                  </p>
                  <p className="text-xs text-slate-400">{event.actor}</p>
                </li>
              ))}
            </ol>
          ) : (
            <EmptyNote text="Nothing has moved yet. New events appear here." />
          )}
        </section>
      </div>

      <section className="bf-executive-surface rounded-2xl border border-slate-200 bg-white">
        <SectionHeader
          title="Units sold"
          note={`${report?.sales.length ?? 0} sales · ${formatNumber(report?.totals.units ?? 0)} units · ${day === todayISO() ? 'today' : day}`}
        />
        {report && report.sales.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[56rem] text-sm">
              <thead className="text-left text-xs text-slate-500">
                <tr>
                  <th className="px-4 py-2 font-medium">Time</th>
                  <th className="px-4 py-2 font-medium">Order</th>
                  <th className="px-4 py-2 font-medium">Branch</th>
                  <th className="px-4 py-2 font-medium">Unit code</th>
                  <th className="px-4 py-2 font-medium">Product</th>
                  <th className="px-4 py-2 text-right font-medium">Qty</th>
                  <th className="px-4 py-2 text-right font-medium">Unit price</th>
                  <th className="px-4 py-2 text-right font-medium">Total</th>
                  <th className="px-4 py-2 font-medium">Released by</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {report.sales.map((sale, index) => (
                  <tr key={`${sale.reference}-${sale.unit_code_id}-${index}`}>
                    <td className="px-4 py-2.5 tabular-nums text-slate-600">{clock(sale.sold_at)}</td>
                    <td className="px-4 py-2.5 font-mono text-xs text-slate-700">{sale.reference}</td>
                    <td className="px-4 py-2.5 text-slate-700">{sale.location.code}</td>
                    <td className="px-4 py-2.5">
                      <button
                        type="button"
                        onClick={() => setTraceId(sale.unit_code_id)}
                        className="font-mono text-xs text-teal-700 underline-offset-2 hover:underline"
                      >
                        {sale.unit_code}
                      </button>
                    </td>
                    <td className="px-4 py-2.5 text-slate-800">{sale.product}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums">{formatNumber(sale.quantity)}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums">{formatNaira(sale.unit_price)}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums font-medium">{formatNaira(sale.line_total)}</td>
                    <td className="px-4 py-2.5 text-xs text-slate-500">{sale.released_by ?? 'Awaiting release'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyNote text="No units have been released for this day." />
        )}
      </section>

      {traceId && <UnitTrace unitCodeId={traceId} onClose={() => setTraceId(null)} />}
    </div>
  )
}

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-white px-5 py-4">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-1 text-2xl font-semibold tabular-nums text-slate-900">{value}</p>
    </div>
  )
}

function SectionHeader({ title, note }: { title: string; note: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-slate-200 px-4 py-3">
      <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
      <p className="text-xs text-slate-500">{note}</p>
    </div>
  )
}

function EmptyNote({ text }: { text: string }) {
  return <p className="px-4 py-6 text-sm text-slate-500">{text}</p>
}
