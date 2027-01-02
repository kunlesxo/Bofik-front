import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRightLeft, ClipboardList, FileText, type LucideIcon } from 'lucide-react'
import { getAssignments, type StaffAssignment } from '../../api/assignments'
import { getInvoices, getOrders, type InvoiceRecord, type PurchaseOrderRecord } from '../../api/procurement'
import { Badge, EmptyNote, Panel } from '../../ui/kit'

interface Item {
  id: string
  label: string
  to: string
}

interface Section {
  key: string
  title: string
  icon: LucideIcon
  count: number | null
  items: Item[]
  all: string
}

// A null list means the account can't read that data, so it shows as unavailable, not zero.
function buildSections(
  orders: PurchaseOrderRecord[] | null,
  assignments: StaffAssignment[] | null,
  invoices: InvoiceRecord[] | null,
): Section[] {
  const waitingOrders = orders?.filter((order) => order.status === 'AWAITING_APPROVAL') ?? []
  const pendingStaff = assignments?.filter((assignment) => assignment.status === 'PENDING') ?? []
  const matchedInvoices = invoices?.filter((invoice) => invoice.status === 'MATCHED') ?? []

  return [
    {
      key: 'orders',
      title: 'Purchase orders',
      icon: ClipboardList,
      count: orders ? waitingOrders.length : null,
      items: waitingOrders.slice(0, 5).map((order) => ({
        id: order.id,
        label: `${order.reference} · ${order.supplier.name} · ${order.location.code}`,
        to: `/dashboard/purchase-orders/${order.id}`,
      })),
      all: '/dashboard/purchase-orders',
    },
    {
      key: 'staff',
      title: 'Staff assignments',
      icon: ArrowRightLeft,
      count: assignments ? pendingStaff.length : null,
      items: [],
      all: '/dashboard/assignments',
    },
    {
      key: 'invoices',
      title: 'Supplier invoices',
      icon: FileText,
      count: invoices ? matchedInvoices.length : null,
      items: matchedInvoices.slice(0, 5).map((invoice) => ({
        id: invoice.id,
        label: `Invoice ${invoice.invoice_number}`,
        to: '/dashboard/purchase-orders/invoices',
      })),
      all: '/dashboard/purchase-orders/invoices',
    },
  ]
}

function SectionCard({ section }: { section: Section }) {
  const Icon = section.icon

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          <Icon size={16} className="text-slate-500" />
          {section.title}
        </p>
        {section.count === null ? (
          <Badge tone="slate">Not available</Badge>
        ) : (
          <Badge tone={section.count > 0 ? 'amber' : 'slate'}>{section.count} waiting</Badge>
        )}
      </div>

      {section.count === null && (
        <p className="mt-3 text-sm text-slate-500">Not available to this account yet.</p>
      )}
      {section.count === 0 && <EmptyNote text="Nothing is waiting for you." />}
      {section.count !== null && section.count > 0 && section.items.length > 0 && (
        <ul className="mt-3 divide-y divide-slate-100">
          {section.items.map((item) => (
            <li key={item.id}>
              <Link to={item.to} className="block py-2 text-sm text-slate-700 hover:text-slate-900">
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      )}

      <Link to={section.all} className="mt-3 inline-block text-sm font-medium text-teal-700 hover:underline">
        Open {section.title.toLowerCase()}
      </Link>
    </div>
  )
}

export default function ApprovalsPanel() {
  const [sections, setSections] = useState<Section[] | null>(null)

  useEffect(() => {
    let cancelled = false

    Promise.allSettled([
      getOrders(),
      getAssignments({ status: 'PENDING' }),
      getInvoices(),
    ]).then(([orders, assignments, invoices]) => {
      if (cancelled) return
      setSections(
        buildSections(
          orders.status === 'fulfilled' ? orders.value : null,
          assignments.status === 'fulfilled' ? assignments.value : null,
          invoices.status === 'fulfilled' ? invoices.value : null,
        ),
      )
    })

    return () => {
      cancelled = true
    }
  }, [])

  return (
    <Panel title="Needs your approval" subtitle="Requests waiting for a decision from you.">
      {sections === null ? (
        <p className="text-sm text-slate-500">Loading approvals…</p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-3">
          {sections.map((section) => (
            <SectionCard key={section.key} section={section} />
          ))}
        </div>
      )}
    </Panel>
  )
}
