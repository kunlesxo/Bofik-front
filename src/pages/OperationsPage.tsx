import { Link, useOutletContext } from 'react-router-dom'
import { Building2, MapPin, Warehouse } from 'lucide-react'

import StaffCheckIn from '../components/StaffCheckIn'
import type { StaffProfile } from '../api/profile'
import type { OrganizationalLocation } from '../api/locations'
import { WidgetGrid } from '../dashboards/shared/DashboardRenderer'
import { collectNeeds } from '../dashboards/shared/needs'
import type { Placed } from '../dashboards/shared/spec'
import { TYPE_LABEL } from '../data/derive'
import type { Snapshot } from '../data/sources'
import { useSources } from '../data/useSources'
import { canAccess } from '../roles/registry'
import NotAvailable from '../roles/NotAvailable'
import AnimatedNumber from '../ui/AnimatedNumber'
import { Badge, EmptyNote, PageHeader, Panel, Skeleton } from '../ui/kit'
import { stagger } from '../ui/stagger'

const WIDGETS: Placed[] = [
  {
    type: 'kpis',
    items: [
      { label: 'Warehouses', icon: Warehouse, tone: 'blue', metric: 'warehouses' },
      { label: 'Branches', icon: Building2, tone: 'teal', metric: 'branches' },
      { label: 'Open transfers', icon: MapPin, tone: 'amber', metric: 'transfersOpen' },
      { label: 'Needs review', icon: MapPin, tone: 'rose', metric: 'transfersAttention' },
    ],
  },
  { type: 'table', title: 'Latest transfers', table: 'transfers', limit: 8, span: 2, link: { label: 'All transfers', path: '/dashboard/transfers' } },
  { type: 'ring', title: 'Transfer completion', ring: 'transferCompletion', tone: 'emerald' },
  { type: 'bars', title: 'Transfers by status', bars: 'transfersByStatus', tone: 'blue' },
  { type: 'feed', title: 'Operations activity', categories: ['INVENTORY', 'LOCATIONS'], span: 2 },
]

const NEEDS = [...collectNeeds(WIDGETS), 'locations' as const, 'balances' as const]

function stockByLocationId(snapshot: Snapshot) {
  const totals = new Map<string, number>()

  if (snapshot.balances?.status === 'ready') {
    for (const b of snapshot.balances.data) {
      totals.set(
        b.location,
        (totals.get(b.location) ?? 0) + (Number(b.quantity_on_hand) || 0),
      )
    }
  }

  return totals
}

function LocationCard({
  location,
  units,
  index,
}: {
  location: OrganizationalLocation
  units: number | null
  index: number
}) {
  return (
    <li
      style={stagger(index)}
      className="bf-rise bf-lift rounded-xl border border-slate-200 bg-white p-4"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-[13px] font-bold text-[var(--surface-ink)]">
            {location.name}
          </p>
          <p className="text-[10px] text-slate-400">
            {location.code}
            {location.city ? ` · ${location.city}` : ''}
          </p>
        </div>

        <Badge tone={location.status === 'ACTIVE' ? 'emerald' : 'slate'}>
          {location.status.toLowerCase()}
        </Badge>
      </div>

      <div className="mt-3 flex items-end justify-between border-t border-slate-100 pt-3">
        <div>
          <p className="text-[10px] uppercase tracking-wide text-slate-400">
            Manager
          </p>
          <p className="text-[12px] font-medium text-slate-700">
            {location.manager_name ?? 'Unassigned'}
          </p>
        </div>

        {units !== null && (
          <div className="text-right">
            <p className="text-[10px] uppercase tracking-wide text-slate-400">
              Units
            </p>
            <p className="text-[14px] font-extrabold text-[var(--surface-ink)]">
              <AnimatedNumber value={units} />
            </p>
          </div>
        )}
      </div>
    </li>
  )
}

export default function OperationsPage() {
  const profile = useOutletContext<StaffProfile>()
  const snapshot = useSources(NEEDS)

  if (!canAccess(profile.primary_role, '/dashboard/operations', profile.workplace)) {
    return <NotAvailable />
  }

  const locations = snapshot.locations
  const stock = stockByLocationId(snapshot)
  const hasStock = snapshot.balances?.status === 'ready'

  const groups: { type: OrganizationalLocation['location_type'] }[] = [
    { type: 'HEAD_OFFICE' },
    { type: 'WAREHOUSE' },
    { type: 'BRANCH' },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="OPERATIONS"
        title="Operations management"
        subtitle="The whole network in one place: head office, warehouses and branches, with the stock held at each and the transfers moving between them."
        action={
          profile.primary_role === 'Owner / Director' ? (
            <Link
              to="/dashboard/branches"
              className="bf-press rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-[12px] font-semibold text-slate-700 transition hover:border-teal-300"
            >
              Manage network
            </Link>
          ) : undefined
        }
      />

      <StaffCheckIn />

      <WidgetGrid widgets={[WIDGETS[0]]} snapshot={snapshot} />

      <Panel
        title="Network"
        subtitle="Every location you can see, and who runs it"
        index={5}
      >
        {locations === undefined || locations.status === 'loading' ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-28 rounded-xl" />
            ))}
          </div>
        ) : locations.status !== 'ready' ? (
          <EmptyNote text="The network is not available for your role." />
        ) : locations.data.length === 0 ? (
          <EmptyNote text="No locations are visible to you yet." />
        ) : (
          <div className="space-y-6">
            {groups.map(({ type }) => {
              const list = locations.data.filter(
                (l) => l.location_type === type,
              )

              if (list.length === 0) return null

              return (
                <section key={type}>
                  <h3 className="mb-3 text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">
                    {TYPE_LABEL[type]} · {list.length}
                  </h3>

                  <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {list.map((location, index) => (
                      <LocationCard
                        key={location.id}
                        location={location}
                        units={hasStock ? (stock.get(location.id) ?? 0) : null}
                        index={index}
                      />
                    ))}
                  </ul>
                </section>
              )
            })}
          </div>
        )}
      </Panel>

      <WidgetGrid
        widgets={WIDGETS.slice(1)}
        snapshot={snapshot}
        startIndex={6}
      />
    </div>
  )
}
