import { useEffect, useState } from 'react'
import { getDailySalesReport, type DailySalesReport } from '../../api/activity'

const naira = (v: string | number) => `₦${Number(v).toLocaleString()}`
const iso = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10)

// Seven days of paid sales for one branch, refreshed every 30 seconds.
export default function BranchSales({ branchId }: { branchId: string }) {
  const [days, setDays] = useState<DailySalesReport[] | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let live = true
    setDays(null)
    async function load() {
      try {
        const dates = Array.from({ length: 7 }, (_, i) => iso(new Date(Date.now() - (6 - i) * 86400000)))
        const reports = await Promise.all(dates.map((date) => getDailySalesReport({ date, location: branchId })))
        if (live) { setDays(reports); setFailed(false) }
      } catch {
        if (live) setFailed(true)
      }
    }
    load()
    const timer = setInterval(load, 30000)
    return () => { live = false; clearInterval(timer) }
  }, [branchId])

  if (!days) {
    return <p className="bf-panel rounded border bg-white p-4 text-sm text-slate-600">{failed ? 'Could not load sales. Check that the server is running and your role can view reports.' : 'Loading sales…'}</p>
  }

  const today = days[days.length - 1]
  const max = Math.max(1, ...days.map((d) => Number(d.totals.value)))

  return (
    <div className="grid gap-3 lg:grid-cols-2">
      <section className="bf-panel rounded border border-slate-200 bg-white p-4">
        <p className="text-sm font-semibold text-slate-900">Sales, last 7 days</p>
        <p className="text-2xl font-semibold text-slate-900">{naira(today.totals.value)} <span className="text-sm font-normal text-slate-500">today, {today.totals.units} units</span></p>
        {failed && <p className="text-xs text-amber-700">Refresh failed. Showing the last figures.</p>}
        <dl className="mt-2 flex flex-wrap gap-x-5 text-sm">
          {[['WALK_IN', 'Walk-in'], ['ONLINE', 'Online'], ['CREDIT', 'Credit'], ['', 'Not recorded']].map(([key, label]) => (
            <div key={label} className="flex gap-1.5">
              <dt className="text-slate-500">{label}</dt>
              <dd className="font-semibold text-slate-900">{naira(today.by_channel?.find((c) => c.channel === key)?.value ?? 0)}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-3 flex h-40 items-end gap-2">
          {days.map((d) => (
            <div key={d.date} title={`${d.date}: ${naira(d.totals.value)}`} className="flex h-full flex-1 flex-col justify-end text-center">
              <div className="rounded-t bg-teal-700" style={{ height: `${(Number(d.totals.value) / max) * 85}%` }} />
              <span className="mt-1 text-xs text-slate-500">{new Date(`${d.date}T12:00`).toLocaleDateString('en-NG', { weekday: 'short' })}</span>
            </div>
          ))}
        </div>
      </section>
      <section className="bf-panel overflow-x-auto rounded border border-slate-200 bg-white p-4">
        <p className="mb-2 text-sm font-semibold text-slate-900">Sold today by product</p>
        <table className="bf-data-table w-full text-sm">
          <thead><tr><th className="px-2 text-left">Product</th><th className="px-2 text-right">Units</th><th className="px-2 text-right">Value</th></tr></thead>
          <tbody>
            {today.by_product.map((p) => (
              <tr key={p.product} className="border-b border-slate-100"><td className="px-2">{p.product}</td><td className="px-2 text-right">{p.units}</td><td className="px-2 text-right font-semibold">{naira(p.value)}</td></tr>
            ))}
            {today.by_product.length === 0 && <tr><td colSpan={3} className="py-8 text-center text-slate-500">No paid sales yet today.</td></tr>}
          </tbody>
        </table>
      </section>
    </div>
  )
}
