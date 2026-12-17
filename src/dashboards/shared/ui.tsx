import type { ReactNode } from 'react'
import { Lock } from 'lucide-react'

import type { TransferStatus } from '../../api/transfers'

export function PageHeader({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string
  title: string
  description?: string
  action?: ReactNode
}) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && (
          <p className="text-[10px] font-bold tracking-[0.18em] text-teal-700">
            {eyebrow.toUpperCase()}
          </p>
        )}

        <h1 className="mt-2 text-2xl font-bold text-[#173447]">{title}</h1>

        {description && (
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
            {description}
          </p>
        )}
      </div>

      {action && <div className="shrink-0">{action}</div>}
    </div>
  )
}

export function Panel({
  title,
  description,
  action,
  className = '',
  children,
}: {
  title: string
  description?: string
  action?: ReactNode
  className?: string
  children: ReactNode
}) {
  return (
    <section
      className={`rounded-2xl border border-slate-200 bg-white p-6 shadow-sm ${className}`}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-[#173447]">{title}</h2>

          {description && (
            <p className="mt-1 text-xs leading-5 text-slate-500">
              {description}
            </p>
          )}
        </div>

        {action}
      </div>

      <div className="mt-5">{children}</div>
    </section>
  )
}

export type MetricState =
  | { kind: 'value'; value: string }
  | { kind: 'pending' }
  | { kind: 'locked' }
  | { kind: 'denied' }
  | { kind: 'failed' }

export function MetricCard({
  label,
  note,
  state,
}: {
  label: string
  note: string
  state: MetricState
}) {
  return (
    <article className="flex min-h-[9.5rem] flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
        {label}
      </p>

      <div className="mt-3 flex-1">
        <MetricValue state={state} />
      </div>

      <p className="mt-3 text-xs leading-5 text-slate-500">{note}</p>
    </article>
  )
}

function MetricValue({ state }: { state: MetricState }) {
  if (state.kind === 'value') {
    return (
      <p className="text-2xl font-bold tabular-nums text-[#173447]">
        {state.value}
      </p>
    )
  }

  if (state.kind === 'pending') {
    return (
      <div
        role="status"
        aria-label="Loading"
        className="h-8 w-28 animate-pulse rounded-md bg-slate-100"
      />
    )
  }

  if (state.kind === 'locked') {
    return (
      <Tag tone="muted" icon={<Lock size={12} />}>
        Not connected yet
      </Tag>
    )
  }

  if (state.kind === 'denied') {
    return <Tag tone="muted">No access</Tag>
  }

  return <Tag tone="danger">Could not load</Tag>
}

function Tag({
  tone,
  icon,
  children,
}: {
  tone: 'muted' | 'danger'
  icon?: ReactNode
  children: ReactNode
}) {
  const tones = {
    muted: 'bg-slate-100 text-slate-600',
    danger: 'bg-red-50 text-red-700',
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${tones[tone]}`}
    >
      {icon}
      {children}
    </span>
  )
}

export function NoticeBanner({
  tone,
  children,
}: {
  tone: 'info' | 'warn'
  children: ReactNode
}) {
  const classes =
    tone === 'warn'
      ? 'border-amber-200 bg-amber-50 text-amber-900'
      : 'border-teal-200 bg-teal-50 text-teal-900'

  return (
    <div
      role="status"
      className={`rounded-xl border px-4 py-3 text-sm leading-6 ${classes}`}
    >
      {children}
    </div>
  )
}

const TRANSFER_STATUS: Record<
  TransferStatus,
  { label: string; className: string }
> = {
  DRAFT: { label: 'Draft', className: 'bg-slate-100 text-slate-700' },
  DISPATCHED: { label: 'Dispatched', className: 'bg-sky-50 text-sky-800' },
  PARTIALLY_RECEIVED: {
    label: 'Partly received',
    className: 'bg-amber-50 text-amber-800',
  },
  RECEIVED: { label: 'Received', className: 'bg-emerald-50 text-emerald-800' },
  EXCEPTION: { label: 'Exception', className: 'bg-red-50 text-red-700' },
  CANCELLED: { label: 'Cancelled', className: 'bg-slate-100 text-slate-500' },
}

export function TransferStatusBadge({ status }: { status: TransferStatus }) {
  const meta = TRANSFER_STATUS[status] ?? {
    label: status,
    className: 'bg-slate-100 text-slate-700',
  }

  return (
    <span
      className={`inline-flex shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${meta.className}`}
    >
      {meta.label}
    </span>
  )
}
