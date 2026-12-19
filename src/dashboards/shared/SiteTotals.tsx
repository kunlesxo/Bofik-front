import { useEffect, useState } from 'react'

import { getSiteSummary, type SiteSummary } from '../../api/stock'

// Totals for the site a person works at, from unit codes. Hidden if they can't see the site's totals.
export default function SiteTotals({ locationId }: { locationId: string }) {
  const [summary, setSummary] = useState<SiteSummary | null>(null)

  useEffect(() => {
    let cancelled = false
    getSiteSummary(locationId)
      .then((s) => { if (!cancelled) setSummary(s) })
      .catch(() => { if (!cancelled) setSummary(null) })
    return () => {
      cancelled = true
    }
  }, [locationId])

  if (!summary) return null

  const tiles: Array<[string, number]> = [
    ['Units on hand', summary.units_on_hand],
    ['Available to sell', summary.units_available],
    ['Awaiting count-in', summary.codes_awaiting_count],
    ['Ready to release', summary.orders_ready_to_release],
    ['Awaiting payment', summary.orders_awaiting_payment],
    ['Adjustments to approve', summary.adjustments_pending],
  ]

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgb(15_23_42/4%)]">
      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-teal-700">
        {summary.location.code} · {summary.location.name}
      </p>
      <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-3">
        {tiles.map(([label, value]) => (
          <div key={label} className="rounded-lg border border-slate-200 px-3 py-3">
            <p className="text-[10px] uppercase tracking-wide text-slate-400">{label}</p>
            <p className="mt-1 text-lg font-semibold text-slate-800">{value.toLocaleString()}</p>
          </div>
        ))}
      </div>
    </section>
  )
}
