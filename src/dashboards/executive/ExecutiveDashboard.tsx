
import {
  Activity,
  ArrowUpRight,
  BarChart3,
  Boxes,
  Building2,
  CheckCircle2,
  CircleDollarSign,
  ClipboardList,
  CreditCard,
  FileText,
  ShoppingCart,
  Truck,
  Users,
  Wallet,
  Warehouse,
  type LucideIcon,
} from 'lucide-react'
import { Link } from 'react-router-dom'
import type { StaffProfile } from '../../api/profile'

interface ExecutiveDashboardProps {
  profile: StaffProfile
}

type Metric = {
  label: string
  description: string
  icon: LucideIcon
  section: string
}

type OverviewSection = {
  id: string
  title: string
  description: string
  icon: LucideIcon
  items: string[]
}

const metrics: Metric[] = [
  {
    label: 'Sales performance',
    description: 'Revenue, sales volume and trends',
    icon: CircleDollarSign,
    section: 'sales-orders',
  },
  {
    label: 'Order position',
    description: 'Orders received and fulfilment status',
    icon: ShoppingCart,
    section: 'sales-orders',
  },
  {
    label: 'Inventory position',
    description: 'Stock levels and inventory valuation',
    icon: Boxes,
    section: 'inventory',
  },
  {
    label: 'Branch network',
    description: 'Branch and warehouse management',
    icon: Building2,
    section: 'branches',
  },
]

const overviewSections: OverviewSection[] = [
  {
    id: 'business-performance',
    title: 'Business performance',
    description:
      'A consolidated view of business performance across the organisation.',
    icon: BarChart3,
    items: [
      'Revenue and sales performance',
      'Order volume and fulfilment',
      'Business growth and performance trends',
      'Departmental performance comparison',
    ],
  },
  {
    id: 'accounting',
    title: 'Financial management',
    description:
      'Financial position, cash control and accounting oversight.',
    icon: Wallet,
    items: [
      'Income and expenditure',
      'Cash and bank position',
      'Accounts receivable and payable',
      'Financial statements and reconciliation',
    ],
  },
  {
    id: 'inventory',
    title: 'Inventory & stock control',
    description:
      'Visibility over stock held across warehouses and branches.',
    icon: Boxes,
    items: [
      'Total stock position',
      'Inventory valuation',
      'Stock receipts and issues',
      'Transfers, adjustments and stock alerts',
    ],
  },
  {
    id: 'branches',
    title: 'Branches & warehouses',
    description:
      'Organisation-wide visibility of physical operating locations.',
    icon: Warehouse,
    items: [
      'Registered branches',
      'Warehouse stock position',
      'Branch activity and performance',
      'Location-level operational exceptions',
    ],
  },
  {
    id: 'sales-orders',
    title: 'Sales & order management',
    description:
      'Commercial activity from order creation through fulfilment.',
    icon: ShoppingCart,
    items: [
      'Sales performance',
      'Orders awaiting processing',
      'Completed and cancelled orders',
      'Customer purchasing activity',
    ],
  },
  {
    id: 'procurement',
    title: 'Procurement & suppliers',
    description:
      'Oversight of purchasing activity and supply commitments.',
    icon: ClipboardList,
    items: [
      'Purchase requests',
      'Purchase orders',
      'Supplier performance',
      'Goods received and outstanding deliveries',
    ],
  },
  {
    id: 'deliveries',
    title: 'Delivery operations',
    description:
      'Visibility of delivery assignments and fulfilment performance.',
    icon: Truck,
    items: [
      'Pending delivery assignments',
      'Active deliveries',
      'Completed deliveries',
      'Delivery exceptions and proof of delivery',
    ],
  },
  {
    id: 'staff',
    title: 'People & departments',
    description:
      'Staff structure, departmental activity and accountability.',
    icon: Users,
    items: [
      'Staff strength by department',
      'Departmental responsibilities',
      'Staff account status',
      'Management activity and handovers',
    ],
  },
]

function DataPending({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`flex items-center gap-2 ${compact ? '' : 'mt-5'}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
      <span className="text-[10px] font-semibold tracking-wide text-slate-400">
        AWAITING LIVE DATA CONNECTION
      </span>
    </div>
  )
}

function SectionCard({ section }: { section: OverviewSection }) {
  const Icon = section.icon
  const isBranchSection = section.id === 'branches'

  const content = (
    <>
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 items-start gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#edf4f5] text-[#245568]">
            <Icon size={19} strokeWidth={1.8} />
          </div>

          <div className="min-w-0">
            <h3 className="text-[14px] font-bold text-[#183548]">
              {section.title}
            </h3>
            <p className="mt-1 text-[11px] leading-5 text-slate-500">
              {section.description}
            </p>
          </div>
        </div>

        <span className="shrink-0 rounded-md border border-amber-100 bg-amber-50 px-2 py-1 text-[9px] font-bold tracking-wide text-amber-700">
          PENDING
        </span>
      </div>

      <div className="my-5 h-px bg-slate-100" />

      <div className="grid gap-x-5 gap-y-3 sm:grid-cols-2">
        {section.items.map((item) => (
          <div key={item} className="flex items-start gap-2.5">
            <CheckCircle2
              size={14}
              className="mt-0.5 shrink-0 text-slate-300"
              strokeWidth={1.8}
            />
            <span className="text-[11px] leading-5 text-slate-600">
              {item}
            </span>
          </div>
        ))}
      </div>

      <DataPending />

      {isBranchSection && (
        <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
          <span className="text-[11px] font-semibold text-teal-800">
            Open Branch Network
          </span>
          <ArrowUpRight size={16} className="text-teal-700" />
        </div>
      )}
    </>
  )

  if (isBranchSection) {
    return (
      <Link
        to="/dashboard/branches"
        className="block rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_2px_12px_rgba(15,35,50,0.025)] transition hover:border-teal-700/30 hover:shadow-md sm:p-6"
      >
        {content}
      </Link>
    )
  }

  return (
    <section
      id={section.id}
      className="scroll-mt-28 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_2px_12px_rgba(15,35,50,0.025)] sm:p-6"
    >
      {content}
    </section>
  )
}

export default function ExecutiveDashboard({
  profile,
}: ExecutiveDashboardProps) {
  const firstName = profile.first_name || 'Director'

  const today = new Intl.DateTimeFormat('en-NG', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date())

  return (
    <div className="space-y-8">
      {/* Executive welcome */}
      <section
        id="executive-overview"
        className="scroll-mt-28 overflow-hidden rounded-2xl bg-[#123447] text-white shadow-[0_12px_32px_rgba(16,43,59,0.12)]"
      >
        <div className="relative px-6 py-7 sm:px-8 sm:py-9">
          <div className="pointer-events-none absolute -right-16 -top-36 h-[360px] w-[360px] rounded-full border border-white/[0.07]" />
          <div className="pointer-events-none absolute -right-4 -top-24 h-[260px] w-[260px] rounded-full border border-white/[0.07]" />
          <div className="pointer-events-none absolute bottom-[-130px] right-[22%] h-[220px] w-[220px] rounded-full bg-teal-400/[0.06] blur-2xl" />

          <div className="relative flex flex-col justify-between gap-7 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <div className="mb-4 flex items-center gap-2">
                <span className="h-1.5 w-1.5 rounded-full bg-teal-300" />
                <span className="text-[10px] font-bold tracking-[0.2em] text-teal-200">
                  OFFICE OF THE EXECUTIVE DIRECTOR
                </span>
              </div>

              <h1 className="text-[27px] font-semibold tracking-tight sm:text-[34px]">
                Good day, {firstName}.
              </h1>

              <p className="mt-3 max-w-xl text-[12px] leading-6 text-slate-300 sm:text-[13px]">
                Your organisation-wide command centre for business
                performance, financial oversight and operational visibility
                across Bofik.
              </p>
            </div>

            <div className="relative shrink-0 rounded-xl border border-white/10 bg-white/[0.06] px-4 py-3 backdrop-blur-sm">
              <p className="text-[9px] font-bold tracking-[0.16em] text-slate-400">
                TODAY
              </p>
              <p className="mt-1.5 text-[12px] font-semibold text-white">
                {today}
              </p>
              <p className="mt-1 text-[10px] text-slate-400">
                Executive overview
              </p>
            </div>
          </div>

          <div className="relative mt-7 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-white/10 pt-5">
            <div className="flex items-center gap-2 text-[10px] text-slate-300">
              <span className="text-teal-300">◆</span>
              Authenticated executive session
            </div>

            <div className="flex items-center gap-2 text-[10px] text-slate-300">
              <span className="h-1.5 w-1.5 rounded-full bg-teal-300" />
              {profile.status === 'ACTIVE' ? 'Account active' : profile.status}
            </div>

            <div className="text-[10px] text-slate-400">
              Employee ID: {profile.employee_number}
            </div>
          </div>
        </div>
      </section>

      {/* Performance indicators */}
      <section
        id="business-performance"
        className="scroll-mt-28 space-y-4"
      >
        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <p className="text-[9px] font-bold tracking-[0.18em] text-teal-700">
              ORGANISATION AT A GLANCE
            </p>
            <h2 className="mt-1.5 text-[18px] font-bold tracking-tight text-[#173447]">
              Executive performance indicators
            </h2>
            <p className="mt-1 text-[11px] text-slate-500">
              Key measures requiring consolidated business data.
            </p>
          </div>

          <span className="text-[10px] text-slate-400">
            Live reporting connection pending
          </span>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-4">
          {metrics.map((metric) => {
            const Icon = metric.icon
            const destination =
              metric.section === 'branches'
                ? '/dashboard/branches'
                : `/dashboard#${metric.section}`

            return (
              <Link
                key={metric.label}
                to={destination}
                className="group rounded-xl border border-slate-200/80 bg-white p-5 shadow-[0_2px_12px_rgba(15,35,50,0.025)] transition hover:-translate-y-0.5 hover:border-teal-700/30 hover:shadow-md"
              >
                <div className="flex items-start justify-between">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#edf4f5] text-[#245568]">
                    <Icon size={18} strokeWidth={1.8} />
                  </div>

                  <ArrowUpRight
                    size={16}
                    className="text-slate-300 transition group-hover:text-teal-700"
                  />
                </div>

                <p className="mt-5 text-[12px] font-bold text-slate-800">
                  {metric.label}
                </p>

                <p className="mt-1 text-[10px] leading-5 text-slate-500">
                  {metric.description}
                </p>

                <div className="mt-4 border-t border-slate-100 pt-3">
                  <DataPending compact />
                </div>
              </Link>
            )
          })}
        </div>
      </section>

      {/* Commercial and management overview */}
      <section className="grid gap-5 xl:grid-cols-5">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_2px_12px_rgba(15,35,50,0.025)] sm:p-6 xl:col-span-3">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-[9px] font-bold tracking-[0.17em] text-teal-700">
                COMMERCIAL OVERVIEW
              </p>
              <h2 className="mt-1.5 text-[16px] font-bold text-[#173447]">
                Sales & financial trends
              </h2>
              <p className="mt-1 text-[11px] text-slate-500">
                Revenue, sales activity and financial movement.
              </p>
            </div>

            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#edf4f5] text-[#245568]">
              <BarChart3 size={18} />
            </div>
          </div>

          <div className="mt-6 flex min-h-[210px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-[#fafcfd] px-5 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-slate-400 shadow-sm">
              <BarChart3 size={21} />
            </div>

            <p className="mt-4 text-[12px] font-semibold text-slate-700">
              Business reporting will appear here
            </p>

            <p className="mt-1 max-w-sm text-[10px] leading-5 text-slate-400">
              Sales and accounting data will populate this area when the
              corresponding backend reporting services are connected.
            </p>

            <DataPending />
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-[0_2px_12px_rgba(15,35,50,0.025)] sm:p-6 xl:col-span-2">
          <p className="text-[9px] font-bold tracking-[0.17em] text-teal-700">
            MANAGEMENT ATTENTION
          </p>

          <h2 className="mt-1.5 text-[16px] font-bold text-[#173447]">
            Items requiring attention
          </h2>

          <p className="mt-1 text-[11px] text-slate-500">
            Exceptions, escalations and pending management decisions.
          </p>

          <div className="mt-6 flex min-h-[210px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-[#fafcfd] px-5 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-white text-slate-400 shadow-sm">
              <ClipboardList size={21} />
            </div>

            <p className="mt-4 text-[12px] font-semibold text-slate-700">
              Management activity is not connected yet
            </p>

            <p className="mt-1 text-[10px] leading-5 text-slate-400">
              Approved alerts, escalations and pending decisions will be
              displayed here.
            </p>

            <DataPending />
          </div>
        </div>
      </section>

      {/* Organisational oversight */}
      <section className="space-y-4">
        <div>
          <p className="text-[9px] font-bold tracking-[0.18em] text-teal-700">
            ORGANISATIONAL OVERSIGHT
          </p>

          <h2 className="mt-1.5 text-[18px] font-bold tracking-tight text-[#173447]">
            Department & business operations
          </h2>

          <p className="mt-1 text-[11px] text-slate-500">
            A structured overview of the areas under executive supervision.
          </p>
        </div>

        <div className="grid gap-4 xl:grid-cols-2">
          {overviewSections.map((section) => (
            <SectionCard key={section.id} section={section} />
          ))}
        </div>
      </section>

      {/* Additional business control areas */}
      <section
        id="products"
        className="scroll-mt-28 grid gap-4 lg:grid-cols-2"
      >
        <div
          id="merchants"
          className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#edf4f5] text-[#245568]">
              <Users size={19} />
            </div>

            <div>
              <h3 className="text-[13px] font-bold text-[#173447]">
                Merchant network
              </h3>
              <p className="mt-1 text-[10px] text-slate-500">
                Connected merchant relationships and activity.
              </p>
            </div>
          </div>

          <DataPending />
        </div>

        <div
          id="payments"
          className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#edf4f5] text-[#245568]">
              <CreditCard size={19} />
            </div>

            <div>
              <h3 className="text-[13px] font-bold text-[#173447]">
                Payment control
              </h3>
              <p className="mt-1 text-[10px] text-slate-500">
                Verified payments, reconciliation and exceptions.
              </p>
            </div>
          </div>

          <DataPending />
        </div>

        <div
          id="financial-reports"
          className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#edf4f5] text-[#245568]">
              <FileText size={19} />
            </div>

            <div>
              <h3 className="text-[13px] font-bold text-[#173447]">
                Executive reports
              </h3>
              <p className="mt-1 text-[10px] text-slate-500">
                Consolidated business and financial reporting.
              </p>
            </div>
          </div>

          <DataPending />
        </div>

        <div
          id="activity"
          className="rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#edf4f5] text-[#245568]">
              <Activity size={19} />
            </div>

            <div>
              <h3 className="text-[13px] font-bold text-[#173447]">
                Activity & handovers
              </h3>
              <p className="mt-1 text-[10px] text-slate-500">
                Operational records, handovers and audit activity.
              </p>
            </div>
          </div>

          <DataPending />
        </div>
      </section>

      {/* Notifications */}
      <section
        id="notifications"
        className="scroll-mt-28 rounded-2xl border border-slate-200/80 bg-white p-5 sm:p-6"
      >
        <div className="flex items-center justify-between gap-4">
          <div>
            <p className="text-[9px] font-bold tracking-[0.17em] text-teal-700">
              EXECUTIVE COMMUNICATION
            </p>

            <h2 className="mt-1.5 text-[16px] font-bold text-[#173447]">
              Notifications & system messages
            </h2>

            <p className="mt-1 text-[11px] text-slate-500">
              Important notices, approvals and messages from the organisation.
            </p>
          </div>

          <div className="hidden h-10 w-10 items-center justify-center rounded-xl bg-[#edf4f5] text-[#245568] sm:flex">
            <Activity size={19} />
          </div>
        </div>

        <div className="mt-5 rounded-xl border border-dashed border-slate-200 bg-[#fafcfd] px-5 py-8 text-center">
          <p className="text-[12px] font-semibold text-slate-700">
            No notification feed connected
          </p>

          <p className="mt-1 text-[10px] text-slate-400">
            Organisational notifications will appear here when the notification
            service is implemented.
          </p>

          <DataPending />
        </div>
      </section>

      <footer className="flex flex-col justify-between gap-2 border-t border-slate-200 pt-5 text-[10px] text-slate-400 sm:flex-row sm:items-center">
        <p>Bofik Business Control · Executive workspace</p>
        <p>Authorised access · {profile.employee_number}</p>
      </footer>
    </div>
  )
}