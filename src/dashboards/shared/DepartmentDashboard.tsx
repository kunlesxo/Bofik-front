import { Link } from 'react-router-dom'
import { ArrowRight, RefreshCw } from 'lucide-react'

import type { StaffProfile } from '../../api/profile'
import type { TransferSummary } from '../../api/transfers'
import type {
  DataSource,
  DepartmentDefinition,
  MetricDefinition,
  NavItem,
} from '../config/departments'
import { formatDateTime, type DepartmentData } from './metrics'
import {
  useDepartmentData,
  type SourceStatus,
  type SourceStatuses,
} from './useDepartmentData'
import {
  MetricCard,
  NoticeBanner,
  PageHeader,
  Panel,
  TransferStatusBadge,
  type MetricState,
} from './ui'

interface DepartmentDashboardProps {
  profile: StaffProfile
  department: DepartmentDefinition
}

const SOURCE_LABELS: Record<DataSource, string> = {
  balances: 'stock balances',
  transfers: 'stock transfers',
  products: 'the product catalogue',
  locations: 'locations',
  staff: 'staff records',
}

function stateFor(
  metric: MetricDefinition,
  data: Partial<DepartmentData>,
  statuses: SourceStatuses,
): MetricState {
  if (metric.dependsOn) return { kind: 'locked' }

  const needs = metric.needs ?? []

  if (needs.some((source) => statuses[source] === 'denied')) {
    return { kind: 'denied' }
  }

  if (needs.some((source) => statuses[source] === 'failed')) {
    return { kind: 'failed' }
  }

  if (needs.some((source) => statuses[source] === undefined)) {
    return { kind: 'pending' }
  }

  return { kind: 'value', value: metric.value ? metric.value(data) : '—' }
}

function noteFor(metric: MetricDefinition, state: MetricState): string {
  if (state.kind === 'locked') {
    return `Needs the ${metric.dependsOn} module`
  }

  if (state.kind === 'denied') {
    return 'Your role cannot see this figure'
  }

  if (state.kind === 'failed') {
    return 'Could not be loaded. Use Refresh to try again.'
  }

  return metric.note
}

function RecentTransfers({
  status,
  transfers,
}: {
  status: SourceStatus | undefined
  transfers: TransferSummary[] | undefined
}) {
  if (status === undefined) {
    return <p className="text-sm text-slate-500">Loading transfers…</p>
  }

  if (status === 'denied') {
    return (
      <p className="text-sm text-slate-500">
        Your role cannot see stock transfers.
      </p>
    )
  }

  if (status === 'failed') {
    return (
      <p className="text-sm text-slate-500">
        Transfers could not be loaded. Use Refresh to try again.
      </p>
    )
  }

  const recent = [...(transfers ?? [])]
    .sort((a, b) => b.updated_at.localeCompare(a.updated_at))
    .slice(0, 6)

  if (recent.length === 0) {
    return <p className="text-sm text-slate-500">No stock transfers yet.</p>
  }

  return (
    <ul className="divide-y divide-slate-100">
      {recent.map((transfer) => (
        <li
          key={transfer.id}
          className="flex items-center justify-between gap-4 py-3"
        >
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-slate-800">
              {transfer.route}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              Updated {formatDateTime(transfer.updated_at)}
            </p>
          </div>

          <TransferStatusBadge status={transfer.status} />
        </li>
      ))}
    </ul>
  )
}

export default function DepartmentDashboard({
  profile,
  department,
}: DepartmentDashboardProps) {
  const { data, statuses, reload } = useDepartmentData(department.sources)

  const cards = department.metrics.map((metric) => {
    const state = stateFor(metric, data, statuses)

    return { metric, state, note: noteFor(metric, state) }
  })

  const liveCount = cards.filter((card) => card.state.kind === 'value').length

  const loading = department.sources.some(
    (source) => statuses[source] === undefined,
  )

  const unavailable = department.sources.filter(
    (source) => statuses[source] === 'denied' || statuses[source] === 'failed',
  )

  const showTransfers = department.sources.includes('transfers')

  const workItems: NavItem[] = department.nav
    .filter((group) => group.title === 'WORK')
    .flatMap((group) => group.items)
    .filter((item) => item.path !== '/dashboard')

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={profile.primary_role}
        title={department.title}
        description={department.summary}
        action={
          <button
            type="button"
            onClick={reload}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
            Refresh
          </button>
        }
      />

      {unavailable.length > 0 && (
        <NoticeBanner tone="warn">
          Some figures are unavailable right now:{' '}
          {unavailable.map((source) => SOURCE_LABELS[source]).join(', ')}.
          Figures that depend on them are marked below.
        </NoticeBanner>
      )}

      <section
        aria-label="Key figures"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {cards.map(({ metric, state, note }) => (
          <MetricCard
            key={metric.label}
            label={metric.label}
            note={note}
            state={state}
          />
        ))}
      </section>

      <p className="text-xs text-slate-500">
        {liveCount} of {cards.length} figures are live. The rest depend on
        modules that are not built yet and are marked “Not connected yet”.
      </p>

      <div className="grid gap-6 xl:grid-cols-3">
        {showTransfers && (
          <Panel
            title="Recent stock transfers"
            description="The six most recently updated transfers you can see."
            className="xl:col-span-2"
          >
            <RecentTransfers
              status={statuses.transfers}
              transfers={data.transfers}
            />
          </Panel>
        )}

        <Panel
          title="Your work"
          description="Pages for your role. Modules that are not built yet open a status page."
          className={showTransfers ? '' : 'xl:col-span-3'}
        >
          <ul className="divide-y divide-slate-100">
            {workItems.map((item) => {
              const Icon = item.icon

              return (
                <li key={item.path}>
                  <Link
                    to={item.path}
                    className="group flex items-center gap-3 py-3 text-sm font-medium text-slate-700 hover:text-[#173447]"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500 group-hover:bg-teal-50 group-hover:text-teal-700">
                      <Icon size={16} />
                    </span>

                    <span className="flex-1">{item.label}</span>

                    <ArrowRight
                      size={14}
                      className="text-slate-300 group-hover:text-teal-700"
                    />
                  </Link>
                </li>
              )
            })}
          </ul>
        </Panel>
      </div>
    </div>
  )
}
