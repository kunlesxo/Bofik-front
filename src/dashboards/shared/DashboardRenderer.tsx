import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { CheckCircle2, Lock } from 'lucide-react'

import { navFor } from '../../roles/registry'

import type { StaffProfile } from '../../api/profile'
import {
  bars,
  BAR_SOURCE,
  isLoading,
  metric,
  METRIC_SOURCE,
  ring,
  RING_SOURCE,
  STATUS_LABEL,
  TYPE_LABEL,
} from '../../data/derive'
import type { Snapshot, SourceKey } from '../../data/sources'
import { useSources } from '../../data/useSources'
import { formatNaira, greeting, timeAgo } from '../../ui/format'
import {
  Awaiting,
  Badge,
  BarRows,
  Checklist,
  DataTable,
  EmptyNote,
  Feed,
  HeroBanner,
  LinkGrid,
  Panel,
  Pipeline,
  Ring,
  Skeleton,
  StatCard,
  type FeedItem,
} from '../../ui/kit'
import { formatNumber } from '../../ui/format'
import { collectNeeds, SCOPE_SOURCES, TABLE_SOURCES } from './needs'
import SiteTotals from './SiteTotals'
import type { DashboardSpec, Placed } from './spec'

const SPAN: Record<number, string> = {
  1: '',
  2: 'lg:col-span-2',
  3: 'lg:col-span-3',
}

const NOT_AVAILABLE = 'This is not available for your role.'

function SkeletonRows() {
  return (
    <div className="space-y-4">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="space-y-2">
          <Skeleton className="h-3 w-1/3" />
          <Skeleton className="h-2 w-full" />
        </div>
      ))}
    </div>
  )
}

function ViewAll({ to, label }: { to: string; label: string }) {
  return (
    <Link
      to={to}
      className="shrink-0 text-[11px] font-semibold text-teal-700 transition hover:text-teal-900"
    >
      {label}
    </Link>
  )
}

// ------------------------------------------------------------
// Tables
// ------------------------------------------------------------

function TableWidget({
  widget,
  snapshot,
}: {
  widget: Extract<Placed, { type: 'table' }>
  snapshot: Snapshot
}) {
  const limit = widget.limit ?? 8
  const sources = TABLE_SOURCES[widget.table]

  if (sources.some((key) => isLoading(snapshot, key))) {
    return <SkeletonRows />
  }

  if (widget.table === 'openSales' || widget.table === 'recentSales') {
    const state = snapshot.salesOrders
    const places = snapshot.locations

    if (state?.status !== 'ready') return <EmptyNote text={NOT_AVAILABLE} />

    const open = widget.table === 'openSales'
    const names = new Map<string, string>()

    // Sales orders carry the branch code, not its id.
    if (places?.status === 'ready') {
      places.data.forEach((l) => names.set(l.code, l.name))
    }

    // Open sales are the ones not yet released; recent sales keep every status.
    const rows = state.data
      .filter((o) => !open || o.status === 'PENDING')
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .slice(0, limit)

    return (
      <DataTable
        rows={rows}
        rowKey={(o) => o.reference}
        empty={open ? 'No open orders.' : 'No orders yet.'}
        columns={[
          {
            header: 'Order',
            cell: (o) => <span className="font-mono text-xs">{o.reference}</span>,
          },
          { header: 'Customer', cell: (o) => o.customer_name },
          { header: 'Branch', cell: (o) => names.get(o.location) ?? o.location },
          {
            header: 'Amount',
            className: 'text-right',
            cell: (o) => formatNaira(o.total_amount),
          },
          open
            ? {
                header: 'Payment',
                cell: (o) => (
                  <Badge tone={o.payment_status === 'PAID' ? 'emerald' : 'amber'}>
                    {o.payment_status.toLowerCase()}
                  </Badge>
                ),
              }
            : {
                header: 'Status',
                cell: (o) =>
                  o.status === 'CANCELLED' ? (
                    <Badge tone="rose">cancelled</Badge>
                  ) : o.status === 'RELEASED' ? (
                    <Badge tone="emerald">released</Badge>
                  ) : o.payment_status === 'PAID' ? (
                    <Badge tone="blue">ready to release</Badge>
                  ) : (
                    <Badge tone="amber">awaiting payment</Badge>
                  ),
              },
        ]}
      />
    )
  }

  if (widget.table === 'customers') {
    const state = snapshot.customers

    if (state?.status !== 'ready') return <EmptyNote text={NOT_AVAILABLE} />

    return (
      <DataTable
        rows={state.data.slice(0, limit)}
        rowKey={(c) => c.id}
        empty="No customers yet."
        columns={[
          {
            header: 'Customer',
            cell: (c) =>
              [c.first_name, c.last_name].filter(Boolean).join(' ') || 'Unnamed',
          },
          { header: 'Phone', cell: (c) => c.phone_number || '—' },
          { header: 'City', cell: (c) => c.city || '—' },
          {
            header: 'Joined',
            className: 'text-right',
            cell: (c) =>
              c.created_at
                ? new Date(c.created_at).toLocaleDateString('en-NG', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  })
                : '—',
          },
        ]}
      />
    )
  }

  if (widget.table === 'purchaseOrders') {
    const state = snapshot.purchaseOrders

    if (state?.status !== 'ready') return <EmptyNote text={NOT_AVAILABLE} />

    const tone = (status: string) =>
      status === 'RECEIVED'
        ? 'emerald'
        : status === 'AWAITING_APPROVAL'
          ? 'amber'
          : 'slate'

    return (
      <DataTable
        rows={state.data
          .filter((po) => po.status !== 'CANCELLED')
          .slice(0, limit)}
        rowKey={(po) => po.id}
        empty="No purchase orders yet."
        columns={[
          {
            header: 'Reference',
            cell: (po) => <span className="font-mono text-xs">{po.reference}</span>,
          },
          { header: 'Supplier', cell: (po) => po.supplier.name },
          { header: 'Branch', cell: (po) => po.location.name },
          {
            header: 'Amount',
            className: 'text-right',
            cell: (po) => formatNaira(po.total_amount),
          },
          {
            header: 'Status',
            cell: (po) => (
              <Badge tone={tone(po.status)}>
                {po.status.replace(/_/g, ' ').toLowerCase()}
              </Badge>
            ),
          },
        ]}
      />
    )
  }

  if (widget.table === 'unmatchedPayments') {
    const state = snapshot.unmatchedPayments

    if (state?.status !== 'ready') return <EmptyNote text={NOT_AVAILABLE} />

    return (
      <DataTable
        rows={state.data.slice(0, limit)}
        rowKey={(p) => p.id}
        empty="No payments waiting to be matched."
        columns={[
          {
            header: 'Reference',
            cell: (p) => (
              <span className="font-mono text-xs">{p.provider_reference}</span>
            ),
          },
          {
            header: 'Account',
            cell: (p) => (
              <span className="font-mono text-xs">{p.account_number}</span>
            ),
          },
          {
            header: 'Amount',
            className: 'text-right',
            cell: (p) => formatNaira(p.amount),
          },
          {
            header: 'Received',
            cell: (p) =>
              new Date(p.received_at).toLocaleString('en-NG', {
                day: 'numeric',
                month: 'short',
                hour: '2-digit',
                minute: '2-digit',
              }),
          },
        ]}
      />
    )
  }

  if (widget.table === 'supplierPerformance') {
    const state = snapshot.purchaseOrders

    if (state?.status !== 'ready') return <EmptyNote text={NOT_AVAILABLE} />

    // Units received against units ordered, per supplier. Lead times are
    // not recorded yet, so this is the fill rate only.
    const bySupplier = new Map<
      string,
      { name: string; orders: number; ordered: number; received: number }
    >()

    for (const po of state.data) {
      if (po.status === 'CANCELLED') continue

      const row = bySupplier.get(po.supplier.id) ?? {
        name: po.supplier.name,
        orders: 0,
        ordered: 0,
        received: 0,
      }

      row.orders += 1

      for (const line of po.lines) {
        row.ordered += line.quantity_ordered
        row.received += line.quantity_received
      }

      bySupplier.set(po.supplier.id, row)
    }

    const rows = [...bySupplier.values()]
      .sort((a, b) => b.orders - a.orders)
      .slice(0, limit)
      .map((row) => ({
        ...row,
        fill: row.ordered ? Math.round((row.received / row.ordered) * 100) : 0,
      }))

    return (
      <DataTable
        rows={rows}
        rowKey={(row) => row.name}
        empty="No supplier orders yet."
        columns={[
          { header: 'Supplier', cell: (row) => row.name },
          {
            header: 'Orders',
            className: 'text-right',
            cell: (row) => row.orders,
          },
          {
            header: 'Units received',
            className: 'text-right',
            cell: (row) => `${row.received} of ${row.ordered}`,
          },
          {
            header: 'Fill rate',
            className: 'text-right',
            cell: (row) => (
              <Badge
                tone={row.fill >= 95 ? 'emerald' : row.fill >= 80 ? 'amber' : 'rose'}
              >
                {row.fill}%
              </Badge>
            ),
          },
        ]}
      />
    )
  }

  if (widget.table === 'priceList') {
    const state = snapshot.products

    if (state?.status !== 'ready') return <EmptyNote text={NOT_AVAILABLE} />

    const rows = state.data
      .filter((p) => p.status === 'ACTIVE')
      .sort((a, b) => a.name.localeCompare(b.name))
      .slice(0, limit)

    return (
      <DataTable
        rows={rows}
        rowKey={(p) => p.id}
        empty="No active products yet."
        columns={[
          {
            header: 'Product',
            cell: (p) => (
              <div>
                <p className="font-semibold text-slate-800">{p.name}</p>
                <p className="text-[12px] text-slate-500">{p.sku}</p>
              </div>
            ),
          },
          { header: 'Brand', cell: (p) => p.brand_name ?? '—' },
          { header: 'Unit', cell: (p) => p.base_unit_name },
          {
            header: 'Wholesale',
            className: 'text-right',
            cell: (p) => formatNaira(p.wholesale_price),
          },
          {
            header: 'Retail',
            className: 'text-right',
            cell: (p) => formatNaira(p.retail_price),
          },
        ]}
      />
    )
  }

  if (widget.table === 'locations') {
    const state = snapshot.locations

    if (state?.status !== 'ready') return <EmptyNote text={NOT_AVAILABLE} />

    return (
      <DataTable
        rows={state.data
          .filter(
            (l) =>
              !widget.locationType ||
              l.location_type === widget.locationType,
          )
          .slice(0, limit)}
        rowKey={(l) => l.id}
        empty="No locations yet."
        columns={[
          {
            header: 'Location',
            cell: (l) => (
              <div>
                <p className="font-semibold text-slate-800">{l.name}</p>
                <p className="text-[12px] text-slate-500">{l.code}</p>
              </div>
            ),
          },
          {
            header: 'Type',
            cell: (l) => TYPE_LABEL[l.location_type] ?? l.location_type,
          },
          { header: 'City', cell: (l) => l.city || '—' },
          { header: 'Manager', cell: (l) => l.manager_name ?? 'Unassigned' },
          {
            header: 'Status',
            cell: (l) => (
              <Badge tone={l.status === 'ACTIVE' ? 'emerald' : 'slate'}>
                {l.status.toLowerCase()}
              </Badge>
            ),
          },
        ]}
      />
    )
  }

  if (widget.table === 'transfers') {
    const state = snapshot.transfers
    const places = snapshot.locations

    if (state?.status !== 'ready') return <EmptyNote text={NOT_AVAILABLE} />

    const names = new Map<string, string>()

    if (places?.status === 'ready') {
      places.data.forEach((l) => names.set(l.id, l.name))
    }

    const tone = (status: string) =>
      status === 'RECEIVED'
        ? 'emerald'
        : status === 'EXCEPTION'
          ? 'rose'
          : status === 'CANCELLED'
            ? 'slate'
            : 'amber'

    return (
      <DataTable
        rows={state.data.slice(0, limit)}
        rowKey={(t) => t.id}
        empty="No stock transfers yet."
        columns={[
          {
            header: 'Route',
            cell: (t) => (
              <span className="font-semibold text-slate-800">
                {names.get(t.source_location_id) ?? 'Location'}
                <span className="mx-1.5 text-slate-300">→</span>
                {names.get(t.destination_location_id) ?? 'Location'}
              </span>
            ),
          },
          {
            header: 'Status',
            cell: (t) => (
              <Badge tone={tone(t.status)}>
                {STATUS_LABEL[t.status] ?? t.status}
              </Badge>
            ),
          },
          { header: 'Started', cell: (t) => timeAgo(t.created_at) },
        ]}
      />
    )
  }

  if (widget.table === 'unitCodes') {
    const state = snapshot.unitCodes

    if (state?.status !== 'ready') return <EmptyNote text={NOT_AVAILABLE} />

    // Live codes only; sold-out codes are in the brand and unit code pages. Grouped by product, then code.
    const rows = state.data
      .filter((u) => u.status === 'OPEN')
      .sort((a, b) => a.product.name.localeCompare(b.product.name) || a.code.localeCompare(b.code))
      .slice(0, limit)

    return (
      <DataTable
        rows={rows}
        rowKey={(u) => u.id}
        empty="No open unit codes."
        columns={[
          {
            header: 'Unit code',
            cell: (u) => (
              <Link
                to={`/dashboard/unit-codes/${u.id}`}
                className="font-mono text-xs font-semibold text-teal-700 hover:underline"
              >
                {u.code}
              </Link>
            ),
          },
          { header: 'Product', cell: (u) => u.product.name },
          { header: 'Purchase order', cell: (u) => u.purchase?.reference ?? '—' },
          { header: 'Branch', cell: (u) => u.location.name },
          {
            header: 'Available',
            className: 'text-right tabular-nums',
            cell: (u) => formatNumber(u.available_quantity),
          },
          {
            header: 'Price',
            className: 'text-right tabular-nums',
            cell: (u) => formatNaira(u.price),
          },
        ]}
      />
    )
  }

  if (widget.table === 'stockByProduct') {
    const state = snapshot.balances

    if (state?.status !== 'ready') return <EmptyNote text={NOT_AVAILABLE} />

    const byProduct = new Map<
      string,
      { id: string; name: string; sku: string; onHand: number; places: number }
    >()

    for (const b of state.data) {
      const key = String(b.product)
      const row = byProduct.get(key) ?? {
        id: key,
        name: b.product_name,
        sku: b.product_sku,
        onHand: 0,
        places: 0,
      }
      const qty = Number(b.quantity_on_hand) || 0

      row.onHand += qty
      if (qty > 0) row.places += 1
      byProduct.set(key, row)
    }

    const rows = [...byProduct.values()]
      .sort((a, b) => b.onHand - a.onHand)
      .slice(0, limit)

    return (
      <DataTable
        rows={rows}
        rowKey={(r) => r.id}
        empty="No stock has been recorded yet."
        columns={[
          {
            header: 'Product',
            cell: (r) => (
              <div>
                <p className="font-semibold text-slate-800">{r.name}</p>
                <p className="text-[12px] text-slate-500">{r.sku}</p>
              </div>
            ),
          },
          {
            header: 'Units on hand',
            className: 'text-right',
            cell: (r) => formatNumber(r.onHand),
          },
          {
            header: 'Held in',
            className: 'text-right',
            cell: (r) =>
              `${r.places} ${r.places === 1 ? 'location' : 'locations'}`,
          },
          {
            header: '',
            className: 'text-right',
            cell: (r) => (
              <Link
                to={`/dashboard/inventory/products/${r.id}`}
                className="text-[11px] font-semibold text-teal-700 hover:text-teal-900"
              >
                Where is it?
              </Link>
            ),
          },
        ]}
      />
    )
  }

  const state = snapshot.staff

  if (state?.status !== 'ready') return <EmptyNote text={NOT_AVAILABLE} />

  return (
    <DataTable
      rows={state.data.slice(0, limit)}
      rowKey={(m) => m.id}
      empty="No staff yet."
      columns={[
        {
          header: 'Name',
          cell: (m) => (
            <div>
              <p className="font-semibold text-slate-800">
                {`${m.first_name} ${m.last_name}`.trim() || m.email}
              </p>
              <p className="text-[12px] text-slate-500">
                {m.employee_number}
              </p>
            </div>
          ),
        },
        { header: 'Role', cell: (m) => m.primary_role ?? m.job_title },
        { header: 'Department', cell: (m) => m.department },
        {
          header: 'Status',
          cell: (m) => (
            <Badge tone={m.status === 'ACTIVE' ? 'emerald' : 'rose'}>
              {m.status.toLowerCase()}
            </Badge>
          ),
        },
      ]}
    />
  )
}

// ------------------------------------------------------------
// "What you can see": the role's workspace and data access
// ------------------------------------------------------------

const SCOPE_LABEL: Record<string, string> = {
  staff: 'Staff records',
  locations: 'Locations',
  products: 'Products and prices',
  balances: 'Stock balances',
  transfers: 'Stock transfers',
  customers: 'Customers',
}

function ScopePanel({
  role,
  snapshot,
  index,
}: {
  role: string
  snapshot: Snapshot
  index: number
}) {
  const groups = navFor(role)

  return (
    <Panel
      title="What you can see"
      subtitle={`Your workspace as ${role}: the areas in your menu and the data your role may read.`}
      index={index}
    >
      <div className="grid gap-5 lg:grid-cols-2">
        <div>
          <p className="mb-2.5 text-[12px] font-medium text-slate-500">
            Your workspace
          </p>

          <div className="space-y-3">
            {groups.map((group) => (
              <div key={group.title}>
                <p className="mb-1.5 text-[12px] font-medium text-slate-500">
                  {group.title}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {group.items.map((entry) => (
                    <Link
                      key={entry.key}
                      to={entry.path}
                      className="rounded-md border border-slate-200 bg-white px-2 py-1 text-[12px] font-medium text-slate-600 transition-colors hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800"
                    >
                      {entry.label}
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-2.5 text-[12px] font-medium text-slate-500">
            Data your role can read
          </p>

          <ul className="space-y-2">
            {SCOPE_SOURCES.map((key: SourceKey, i) => {
              const state = snapshot[key]
              const loading = state === undefined || state.status === 'loading'
              const live = state?.status === 'ready'

              return (
                <li
                  key={key}
                  style={{ '--i': i } as React.CSSProperties}
                  className="bf-slide-in flex items-center justify-between rounded-lg border border-slate-100 bg-slate-50/60 px-3 py-2.5"
                >
                  <span className="text-[12px] font-medium text-slate-700">
                    {SCOPE_LABEL[key]}
                  </span>

                  {loading ? (
                    <Skeleton className="h-4 w-16" />
                  ) : live ? (
                    <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-emerald-700">
                      <CheckCircle2 size={13} />
                      Live
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-slate-500">
                      <Lock size={12} />
                      Not in your role
                    </span>
                  )}
                </li>
              )
            })}
          </ul>
        </div>
      </div>
    </Panel>
  )
}

// ------------------------------------------------------------
// One widget
// ------------------------------------------------------------

function WidgetView({
  widget,
  snapshot,
  index,
  role,
}: {
  widget: Placed
  snapshot: Snapshot
  index: number
  role?: string
}) {
  switch (widget.type) {
    case 'scope':
      return (
        <ScopePanel
          role={role ?? ''}
          snapshot={snapshot}
          index={index}
        />
      )

    case 'kpis':
      return (
        <div
          className={`grid gap-3 sm:grid-cols-2 ${
            widget.items.length > 4 ? 'xl:grid-cols-5' : 'xl:grid-cols-4'
          }`}
        >
          {widget.items.map((item, i) => {
            const source = item.metric ? METRIC_SOURCE[item.metric] : null

            return (
              <StatCard
                key={item.label}
                index={index + i}
                label={item.label}
                icon={item.icon}
                tone={item.tone}
                hint={item.hint}
                awaiting={item.awaiting}
                format={item.format === 'naira' ? formatNaira : undefined}
                loading={source ? isLoading(snapshot, source) : false}
                value={item.metric ? metric(item.metric, snapshot) : null}
              />
            )
          })}
        </div>
      )

    case 'bars': {
      const loading = isLoading(snapshot, BAR_SOURCE[widget.bars])
      const rows = bars(widget.bars, snapshot)

      return (
        <Panel
          title={widget.title}
          subtitle={widget.subtitle}
          index={index}
          className="h-full"
        >
          {loading ? (
            <SkeletonRows />
          ) : rows === null ? (
            <EmptyNote text={NOT_AVAILABLE} />
          ) : (
            <BarRows
              rows={rows}
              tone={widget.tone}
              empty={widget.empty}
              format={widget.format === 'naira' ? formatNaira : formatNumber}
            />
          )}
        </Panel>
      )
    }

    case 'ring': {
      const loading = isLoading(snapshot, RING_SOURCE[widget.ring])
      const data = ring(widget.ring, snapshot)

      return (
        <Panel
          title={widget.title}
          subtitle={widget.subtitle}
          index={index}
          className="h-full"
        >
          {loading ? (
            <div className="flex justify-center py-4">
              <Skeleton className="h-28 w-28 rounded-full" />
            </div>
          ) : data === null ? (
            <EmptyNote text={NOT_AVAILABLE} />
          ) : (
            <div className="flex justify-center py-2">
              <Ring
                percent={data.percent}
                label={data.label}
                sublabel={data.sublabel}
                tone={widget.tone}
                size={132}
              />
            </div>
          )}
        </Panel>
      )
    }

    case 'feed': {
      const state = snapshot.notifications
      const loading = isLoading(snapshot, 'notifications')

      const items: FeedItem[] =
        state?.status === 'ready'
          ? state.data.results
              .filter(
                (n) =>
                  !widget.categories ||
                  widget.categories.includes(n.category),
              )
              .map((n) => ({
                id: n.id,
                title: n.title,
                message: n.message,
                severity: n.severity,
                category: n.category,
                created_at: n.created_at,
                is_read: n.is_read,
              }))
          : []

      return (
        <Panel
          title={widget.title}
          subtitle={widget.subtitle}
          index={index}
          className="h-full"
          action={
            <ViewAll to="/dashboard/notifications" label="View all" />
          }
        >
          <Feed items={items} loading={loading} />
        </Panel>
      )
    }

    case 'pipeline':
      return (
        <Panel title={widget.title} subtitle={widget.subtitle} index={index}>
          <Pipeline
            steps={widget.steps.map((step) => ({
              label: step.label,
              detail: step.detail,
              awaiting: step.awaiting,
              value: step.metric ? metric(step.metric, snapshot) : null,
            }))}
          />
        </Panel>
      )

    case 'awaiting':
      return (
        <Awaiting
          title={widget.title}
          subtitle={widget.subtitle}
          module={widget.module}
          shape={widget.shape}
          index={index}
        />
      )

    case 'table':
      return (
        <Panel
          title={widget.title}
          subtitle={widget.subtitle}
          index={index}
          className="h-full"
          action={
            widget.link ? (
              <ViewAll to={widget.link.path} label={widget.link.label} />
            ) : undefined
          }
        >
          <TableWidget widget={widget} snapshot={snapshot} />
        </Panel>
      )

    case 'checklist':
      return (
        <Panel
          title={widget.title}
          subtitle={widget.subtitle}
          index={index}
          className="h-full"
        >
          <Checklist items={widget.items} />
        </Panel>
      )

    case 'links':
      return (
        <Panel title={widget.title} subtitle={widget.subtitle} index={index}>
          <LinkGrid items={widget.items} />
        </Panel>
      )
  }
}

// ------------------------------------------------------------
// Renderer
// ------------------------------------------------------------

export function WidgetGrid({
  widgets,
  snapshot,
  startIndex = 0,
  role,
}: {
  widgets: Placed[]
  snapshot: Snapshot
  startIndex?: number
  role?: string
}) {
  return (
    <div className="bf-role-widget-grid grid gap-4 lg:grid-cols-3">
      {widgets.map((widget, i) => {
        const span =
          widget.type === 'kpis' || widget.type === 'scope'
            ? 3
            : (widget.span ?? 1)

        return (
          <div
            key={`${widget.type}-${i}`}
            className={`min-w-0 ${SPAN[span]}`}
          >
            <WidgetView
              widget={widget}
              snapshot={snapshot}
              index={startIndex + i + 1}
              role={role}
            />
          </div>
        )
      })}
    </div>
  )
}

export default function DashboardRenderer({
  profile,
  spec,
}: {
  profile: StaffProfile
  spec: DashboardSpec
}) {
  const active = scopeOf(spec, profile.workplace)
  const needs = useMemo(() => collectNeeds(active.widgets), [active])
  const snapshot = useSources(needs)

  const firstName =
    profile.first_name || profile.full_name.split(' ')[0] || 'there'

  return (
    <div className="bf-role-dashboard space-y-5" data-dashboard={active.hero.eyebrow}>
      <HeroBanner
        eyebrow={active.hero.eyebrow}
        title={active.hero.title ?? `${greeting()}, ${firstName}`}
        subtitle={active.hero.subtitle}
        icon={active.hero.icon}
        chips={active.hero.chips}
        actions={active.hero.actions}
      />

      {profile.workplace && profile.workplace.location_type !== 'HEAD_OFFICE' && (
        <div className="mb-6">
          <SiteTotals locationId={profile.workplace.id} />
        </div>
      )}

      <WidgetGrid widgets={active.widgets} snapshot={snapshot} />
    </div>
  )
}

// Branch and warehouse staff see the site version of a dashboard when there is one.
function scopeOf(
  spec: DashboardSpec,
  workplace: StaffProfile['workplace'],
): Pick<DashboardSpec, 'hero' | 'widgets'> {
  if (workplace && workplace.location_type !== 'HEAD_OFFICE' && spec.site) {
    return spec.site
  }
  return spec
}
