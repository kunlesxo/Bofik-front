import { useEffect, useState } from 'react'

import { getUnitCode, type UnitCode } from '../../api/unitcodes'
import { formatNaira, formatNumber } from '../../ui/format'

function humanize(value: string) {
  const text = value.replace(/_/g, ' ').toLowerCase()
  return text.charAt(0).toUpperCase() + text.slice(1)
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="mt-0.5 font-medium text-slate-900">{value}</dd>
    </div>
  )
}

export default function UnitTrace({
  unitCodeId,
  onClose,
}: {
  unitCodeId: string
  onClose: () => void
}) {
  const [unit, setUnit] = useState<UnitCode | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    setUnit(null)
    setError('')
    getUnitCode(unitCodeId)
      .then((data) => {
        if (!cancelled) setUnit(data)
      })
      .catch(() => {
        if (!cancelled) setError('This unit code could not be loaded.')
      })
    return () => {
      cancelled = true
    }
  }, [unitCodeId])

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/30"
      onClick={onClose}
    >
      <aside
        role="dialog"
        aria-label="Unit code history"
        className="flex h-full w-full max-w-md flex-col overflow-y-auto bg-white shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between border-b border-slate-200 px-5 py-4">
          <div>
            <p className="text-xs uppercase tracking-wide text-slate-500">Unit code</p>
            <h2 className="font-mono text-lg font-semibold text-slate-900">
              {unit?.code ?? '…'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md px-2 py-1 text-sm text-slate-600 hover:bg-slate-100"
          >
            Close
          </button>
        </div>

        {error && <p className="px-5 py-4 text-sm text-slate-600">{error}</p>}

        {unit && (
          <>
            <dl className="grid grid-cols-2 gap-x-6 gap-y-4 border-b border-slate-200 px-5 py-4 text-sm">
              <Fact label="Product" value={unit.product.name} />
              <Fact label="Branch" value={`${unit.location.code} · ${unit.location.name}`} />
              <Fact label="Status" value={humanize(unit.status)} />
              <Fact label="Price" value={formatNaira(unit.price)} />
              <Fact label="Remaining" value={formatNumber(unit.quantity_remaining)} />
              <Fact label="Reserved" value={formatNumber(unit.quantity_reserved)} />
            </dl>

            <h3 className="px-5 pb-2 pt-4 text-xs font-semibold uppercase tracking-wide text-slate-500">
              History, newest first
            </h3>
            <ol className="divide-y divide-slate-100 px-5 pb-6">
              {[...(unit.events ?? [])].reverse().map((event, index) => (
                <li key={`${event.created_at}-${index}`} className="py-3 text-sm">
                  <div className="flex justify-between gap-3">
                    <span className="font-medium text-slate-800">
                      {humanize(event.event_type)}
                    </span>
                    <time className="shrink-0 text-xs tabular-nums text-slate-500">
                      {new Date(event.created_at).toLocaleString('en-NG', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })}
                    </time>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-600">
                    {event.quantity_change !== 0 &&
                      `${event.quantity_change > 0 ? '+' : ''}${event.quantity_change} units · `}
                    {formatNumber(event.remaining_after)} left
                    {event.reference ? ` · ${event.reference}` : ''}
                  </p>
                  {event.reason && (
                    <p className="mt-0.5 text-xs text-slate-500">{event.reason}</p>
                  )}
                  <p className="mt-0.5 text-xs text-slate-400">{event.actor}</p>
                </li>
              ))}
            </ol>
          </>
        )}
      </aside>
    </div>
  )
}
