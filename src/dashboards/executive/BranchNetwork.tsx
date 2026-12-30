
import { useEffect, useMemo, useState } from 'react'
import {
  Activity,
  ArrowLeft,
  ArrowUpRight,
  Boxes,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CircleDollarSign,
  ClipboardList,
  CreditCard,
  MapPin,
  Package,
  Plus,
  RefreshCw,
  Search,
  ShoppingCart,
  Truck,
  Users,
  Warehouse,
  X,
} from 'lucide-react'

import {
  createLocation,
  getLocations,
  type OrganizationalLocation,
} from '../../api/locations'
import BranchSales from './BranchSales'

const initialForm = {
  code: '',
  name: '',
  address: '',
  city: '',
  state: '',
  country: 'Nigeria',
}

type BranchModule = {
  title: string
  description: string
  icon: typeof Building2
}

const branchModules: BranchModule[] = [
  {
    title: 'Sales performance',
    description: 'Wholesale sales, completed transactions and sales trends.',
    icon: CircleDollarSign,
  },
  {
    title: 'Orders',
    description: 'Orders received, processing, fulfilment and outstanding orders.',
    icon: ShoppingCart,
  },
  {
    title: 'Products',
    description: 'Products handled and product sales performance.',
    icon: Package,
  },
  {
    title: 'Inventory',
    description: 'Stock balances, receipts, issues and inventory valuation.',
    icon: Boxes,
  },
  {
    title: 'Payments',
    description: 'Verified payments, pending transactions and reconciliation.',
    icon: CreditCard,
  },
  {
    title: 'Staff',
    description: 'Branch manager, assigned employees and staff records.',
    icon: Users,
  },
  {
    title: 'Deliveries',
    description: 'Branch fulfilment, delivery assignments and completed deliveries.',
    icon: Truck,
  },
  {
    title: 'Operations',
    description: 'Daily activities, exceptions, handovers and audit records.',
    icon: Activity,
  },
]

export default function BranchNetwork() {
  const [locations, setLocations] = useState<OrganizationalLocation[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [expanded, setExpanded] = useState<Record<string, boolean>>({})
  const [selectedParent, setSelectedParent] =
    useState<OrganizationalLocation | null>(null)
  const [selectedBranch, setSelectedBranch] =
    useState<OrganizationalLocation | null>(null)
  const [form, setForm] = useState(initialForm)

  async function loadLocations() {
    setLoading(true)
    setError('')

    try {
      const data = await getLocations()
      setLocations(data)
    } catch {
      setError(
        'Unable to retrieve organisational locations. Check your connection and access permissions.',
      )
    } finally {
      setLoading(false)
    }
  }

  // First load. Loading already starts as true, so nothing is set synchronously here.
  useEffect(() => {
    let cancelled = false

    getLocations()
      .then((data) => {
        if (!cancelled) setLocations(data)
      })
      .catch(() => {
        if (!cancelled) {
          setError(
            'Unable to retrieve organisational locations. Check your connection and access permissions.',
          )
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [])

  // Keep the selected branch synchronised with refreshed backend data.
  // Done during render, so no extra effect is needed.
  const [syncedLocations, setSyncedLocations] = useState(locations)

  if (locations !== syncedLocations) {
    setSyncedLocations(locations)

    const refreshedBranch = selectedBranch
      ? locations.find((location) => location.id === selectedBranch.id)
      : undefined

    if (refreshedBranch) {
      setSelectedBranch(refreshedBranch)
    }
  }

  const headOffices = useMemo(
    () => locations.filter((item) => item.location_type === 'HEAD_OFFICE'),
    [locations],
  )

  const branches = useMemo(
    () => locations.filter((item) => item.location_type === 'BRANCH'),
    [locations],
  )

  const activeBranches = branches.filter(
    (branch) => branch.status === 'ACTIVE',
  ).length

  const inactiveBranches = branches.filter(
    (branch) => branch.status !== 'ACTIVE',
  ).length

  const filteredBranches = useMemo(() => {
    const term = search.trim().toLowerCase()

    if (!term) return branches

    return branches.filter((branch) =>
      [
        branch.name,
        branch.code,
        branch.city,
        branch.state,
        branch.manager_name || '',
      ]
        .join(' ')
        .toLowerCase()
        .includes(term),
    )
  }, [branches, search])

  function childrenOf(parentId: string) {
    return filteredBranches.filter((branch) => branch.parent === parentId)
  }

  function openCreateForm(parent: OrganizationalLocation) {
    setSelectedParent(parent)
    setForm(initialForm)
    setError('')
    setSuccess('')
    setShowForm(true)
  }

  async function submitBranch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!selectedParent) {
      setError('Select a parent Head Office before creating a branch.')
      return
    }

    setSaving(true)
    setError('')
    setSuccess('')

    try {
      await createLocation({
        ...form,
        location_type: 'BRANCH',
        parent_id: selectedParent.id,
      })

      setShowForm(false)
      setForm(initialForm)
      setSuccess('Branch created successfully.')
      await loadLocations()
    } catch (err: unknown) {
      const response = (
        err as {
          response?: { data?: Record<string, unknown> }
        }
      ).response?.data

      const details = response
        ? Object.entries(response)
            .map(([key, value]) => {
              const message = Array.isArray(value)
                ? value.join(', ')
                : String(value)

              return `${key}: ${message}`
            })
            .join(' ')
        : 'Please try again.'

      setError(`Branch creation failed. ${details}`)
    } finally {
      setSaving(false)
    }
  }

  function openBranch(branch: OrganizationalLocation) {
    setSelectedBranch(branch)
    setError('')
    setSuccess('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function branchStatusClass(status: string) {
    if (status === 'ACTIVE') {
      return 'bg-emerald-50 text-emerald-700 ring-emerald-600/10'
    }

    if (status === 'CLOSED') {
      return 'bg-red-50 text-red-700 ring-red-600/10'
    }

    return 'bg-amber-50 text-amber-700 ring-amber-600/10'
  }

  function renderBranch(branch: OrganizationalLocation) {
    return (
      <button
        key={branch.id}
        type="button"
        onClick={() => openBranch(branch)}
        className="group w-full rounded-xl border border-slate-200 bg-white p-4 text-left transition hover:border-teal-700/40 hover:shadow-md"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#edf4f5] text-[#245568]">
              <Building2 size={20} />
            </div>

            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-[var(--surface-ink)]">
                {branch.name}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {branch.code}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span
              className={`rounded-full px-3 py-1 text-[10px] font-bold ring-1 ${branchStatusClass(branch.status)}`}
            >
              {branch.status}
            </span>

            <ArrowUpRight
              size={17}
              className="text-slate-300 transition group-hover:text-teal-700"
            />
          </div>
        </div>

        <div className="mt-4 grid gap-3 border-t border-slate-100 pt-3 text-xs text-slate-500 sm:grid-cols-2">
          <span className="flex items-center gap-2">
            <MapPin size={14} />
            {[branch.city, branch.state].filter(Boolean).join(', ') ||
              'Location not specified'}
          </span>

          <span className="flex items-center gap-2">
            <Users size={14} />
            {branch.manager_name || 'Manager not assigned'}
          </span>
        </div>

        <div className="mt-3 flex items-center justify-between">
          <span className="text-[10px] font-semibold text-slate-400">
            VIEW BRANCH DASHBOARD
          </span>
          <ChevronRight
            size={15}
            className="text-slate-300 group-hover:text-teal-700"
          />
        </div>
      </button>
    )
  }

  if (selectedBranch) {
    return (
      <BranchDetail
        branch={selectedBranch}
        parent={headOffices.find(
          (office) => office.id === selectedBranch.parent,
        )}
        onBack={() => setSelectedBranch(null)}
      />
    )
  }

  return (
    <div className="space-y-7">
      {/* Page heading */}
      <header className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
        <div>
          <p className="text-[10px] font-bold tracking-[0.2em] text-teal-700">
            EXECUTIVE MANAGEMENT / ORGANISATION
          </p>

          <h1 className="mt-2 text-2xl font-bold tracking-tight text-[var(--surface-ink)] sm:text-3xl">
            Branch Network
          </h1>

          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
            Organisation-wide visibility and management of Bofik branches
            and operating locations.
          </p>
        </div>

        <button
          type="button"
          disabled={headOffices.length === 0}
          onClick={() => openCreateForm(headOffices[0])}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--surface-primary)] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[var(--surface-primary-hover)] disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Plus size={17} />
          Create Branch
        </button>
      </header>

      {/* Alerts */}
      {error && <Alert message={error} type="error" />}
      {success && <Alert message={success} type="success" />}

      {/* Location statistics */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Metric
          label="Total branches"
          value={loading ? '—' : branches.length}
          description="Registered branch locations"
          icon={Building2}
        />

        <Metric
          label="Active branches"
          value={loading ? '—' : activeBranches}
          description="Currently active locations"
          icon={CheckCircle2}
        />

        <Metric
          label="Inactive / closed"
          value={loading ? '—' : inactiveBranches}
          description="Locations requiring attention"
          icon={Activity}
        />

        <Metric
          label="Head offices"
          value={loading ? '—' : headOffices.length}
          description="Registered parent locations"
          icon={Warehouse}
        />
      </section>

      {/* Head Office structure */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:p-6">
          <div>
            <h2 className="text-base font-bold text-[var(--surface-ink)]">
              Organisational structure
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Head Office and its associated branches.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative min-w-0 flex-1 sm:w-64">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search branches..."
                className="w-full rounded-lg border border-slate-200 py-2.5 pl-9 pr-3 text-xs outline-none transition focus:border-teal-700"
              />
            </div>

            <button
              type="button"
              onClick={() => void loadLocations()}
              disabled={loading}
              title="Refresh locations"
              className="rounded-lg border border-slate-200 p-2.5 text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw
                size={16}
                className={loading ? 'animate-spin' : ''}
              />
            </button>
          </div>
        </div>

        <div className="space-y-4 p-5 sm:p-6">
          {loading ? (
            <LoadingState message="Loading branch network..." />
          ) : headOffices.length === 0 ? (
            <EmptyState
              title="No Head Office found"
              description="A Head Office must be registered before branches can be created."
              icon={Building2}
            />
          ) : (
            headOffices.map((office) => {
              const children = childrenOf(office.id)
              const isExpanded = expanded[office.id] !== false

              return (
                <div key={office.id} className="space-y-3">
                  <div className="rounded-xl border border-[#dce7e9] bg-[#f5f9fa] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <button
                        type="button"
                        onClick={() =>
                          setExpanded((current) => ({
                            ...current,
                            [office.id]: !isExpanded,
                          }))
                        }
                        className="flex min-w-0 items-center gap-3 text-left"
                      >
                        {isExpanded ? (
                          <ChevronDown
                            size={18}
                            className="text-slate-500"
                          />
                        ) : (
                          <ChevronRight
                            size={18}
                            className="text-slate-500"
                          />
                        )}

                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--surface-primary)] text-white">
                          <Building2 size={21} />
                        </div>

                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-[var(--surface-ink)]">
                            {office.name}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            {office.code} · Head Office
                          </p>
                        </div>
                      </button>

                      <div className="flex items-center gap-3">
                        <span
                          className={`rounded-full px-3 py-1 text-[10px] font-bold ring-1 ${branchStatusClass(office.status)}`}
                        >
                          {office.status}
                        </span>

                        <button
                          type="button"
                          onClick={() => openCreateForm(office)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-[var(--surface-ink)] transition hover:border-teal-700 hover:text-teal-800"
                        >
                          <Plus size={14} />
                          Add branch
                        </button>
                      </div>
                    </div>

                    <div className="mt-3 border-t border-slate-200/70 pt-3 text-xs text-slate-500">
                      <MapPin size={13} className="mr-1 inline" />
                      {[office.address, office.city, office.state]
                        .filter(Boolean)
                        .join(', ')}
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="ml-3 space-y-3 border-l-2 border-slate-200 py-1 pl-4 sm:ml-7 sm:pl-6">
                      {children.length === 0 ? (
                        <p className="py-4 text-xs text-slate-500">
                          {search
                            ? 'No branches match your search.'
                            : 'No branches are linked to this Head Office yet.'}
                        </p>
                      ) : (
                        children.map(renderBranch)
                      )}
                    </div>
                  )}
                </div>
              )
            })
          )}
        </div>
      </section>

      {/* Complete branch directory */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-[10px] font-bold tracking-[0.18em] text-teal-700">
              LOCATION DIRECTORY
            </p>
            <h2 className="mt-1 text-lg font-bold text-[var(--surface-ink)]">
              All branches
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Select a branch to inspect its individual dashboard.
            </p>
          </div>

          <span className="text-xs font-medium text-slate-400">
            {filteredBranches.length} branch
            {filteredBranches.length === 1 ? '' : 'es'} displayed
          </span>
        </div>

        {loading ? (
          <LoadingState message="Loading branch directory..." />
        ) : filteredBranches.length === 0 ? (
          <EmptyState
            title="No branches to display"
            description={
              search
                ? 'Try another search term.'
                : 'Branches created under the Head Office will appear here.'
            }
            icon={Building2}
          />
        ) : (
          <div className="grid gap-4 xl:grid-cols-2">
            {filteredBranches.map((branch) => (
              <div key={branch.id}>{renderBranch(branch)}</div>
            ))}
          </div>
        )}
      </section>

      {/* Create branch modal */}
      {showForm && selectedParent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="my-auto w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 p-5 sm:p-6">
              <div>
                <h2 className="text-lg font-bold text-[var(--surface-ink)]">
                  Register new branch
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Parent location: {selectedParent.name}
                </p>
              </div>

              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close"
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={submitBranch} className="space-y-5 p-5 sm:p-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Branch name">
                  <input
                    required
                    value={form.name}
                    onChange={(event) =>
                      setForm({ ...form, name: event.target.value })
                    }
                    placeholder="e.g. Ikeja Branch"
                    className={inputClass}
                  />
                </Field>

                <Field label="Branch code">
                  <input
                    required
                    value={form.code}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        code: event.target.value.toUpperCase(),
                      })
                    }
                    placeholder="e.g. BR-002"
                    className={inputClass}
                  />
                </Field>

                <div className="sm:col-span-2">
                  <Field label="Street address">
                    <input
                      required
                      value={form.address}
                      onChange={(event) =>
                        setForm({ ...form, address: event.target.value })
                      }
                      placeholder="Full branch address"
                      className={inputClass}
                    />
                  </Field>
                </div>

                <Field label="City">
                  <input
                    required
                    value={form.city}
                    onChange={(event) =>
                      setForm({ ...form, city: event.target.value })
                    }
                    className={inputClass}
                  />
                </Field>

                <Field label="State">
                  <input
                    required
                    value={form.state}
                    onChange={(event) =>
                      setForm({ ...form, state: event.target.value })
                    }
                    className={inputClass}
                  />
                </Field>

                <Field label="Country">
                  <input
                    required
                    value={form.country}
                    onChange={(event) =>
                      setForm({ ...form, country: event.target.value })
                    }
                    className={inputClass}
                  />
                </Field>
              </div>

              <div className="rounded-xl bg-[#f5f9fa] p-4">
                <p className="text-xs font-bold text-[var(--surface-ink)]">
                  Branch hierarchy
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  This branch will be registered under {selectedParent.name}.
                </p>
              </div>

              <div className="flex flex-col-reverse justify-end gap-3 border-t border-slate-100 pt-5 sm:flex-row">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="rounded-lg border border-slate-200 px-5 py-3 text-xs font-semibold text-slate-600 transition hover:bg-slate-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-[var(--surface-primary)] px-5 py-3 text-xs font-semibold text-white transition hover:bg-[var(--surface-primary-hover)] disabled:opacity-50"
                >
                  {saving ? 'Registering branch...' : 'Register branch'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}

/* Individual branch dashboard */

function BranchDetail({
  branch,
  parent,
  onBack,
}: {
  branch: OrganizationalLocation
  parent?: OrganizationalLocation
  onBack: () => void
}) {
  const [activeSection, setActiveSection] = useState('Overview')

  const sections = [
    'Overview',
    'Sales',
    'Orders',
    'Products',
    'Inventory',
    'Payments',
    'Staff',
    'Deliveries',
    'Operations',
  ]

  const address = [
    branch.address,
    branch.city,
    branch.state,
    branch.country,
  ]
    .filter(Boolean)
    .join(', ')

  return (
    <div className="space-y-7">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 transition hover:text-teal-800"
      >
        <ArrowLeft size={16} />
        Back to Branch Network
      </button>

      {/* Branch identity */}
      <section className="bf-branch-head overflow-hidden rounded bg-[#123447] text-white">
        <div className="relative p-6 sm:p-8">
          <div className="pointer-events-none absolute -right-16 -top-24 h-64 w-64 rounded-full border border-white/10" />
          <div className="pointer-events-none absolute -right-5 -top-16 h-48 w-48 rounded-full border border-white/10" />

          <div className="relative flex flex-col justify-between gap-6 lg:flex-row lg:items-start">
            <div className="flex items-start gap-4">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-white/10 bg-white/10">
                <Building2 size={27} />
              </div>

              <div>
                <p className="text-[10px] font-bold tracking-[0.2em] text-teal-200">
                  INDIVIDUAL BRANCH DASHBOARD
                </p>

                <h1 className="mt-2 text-2xl font-bold sm:text-3xl">
                  {branch.name}
                </h1>

                <p className="mt-2 text-xs text-slate-300">
                  Branch code: {branch.code}
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-3 py-1 text-[10px] font-bold ${
                      branch.status === 'ACTIVE'
                        ? 'bg-emerald-400/15 text-emerald-200'
                        : 'bg-amber-400/15 text-amber-200'
                    }`}
                  >
                    {branch.status}
                  </span>

                  <span className="rounded-full border border-white/15 px-3 py-1 text-[10px] text-slate-200">
                    {branch.location_type}
                  </span>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-white/10 bg-white/[0.06] p-4 lg:min-w-[230px]">
              <p className="text-[9px] font-bold tracking-[0.16em] text-slate-400">
                PARENT LOCATION
              </p>
              <p className="mt-2 text-sm font-semibold">
                {parent?.name || branch.parent_name || 'Not available'}
              </p>
              <p className="mt-1 text-[10px] text-slate-400">
                {parent?.code || branch.parent_code || ''}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Branch profile */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <ProfileCard
          label="Branch manager"
          value={branch.manager_name || 'Not assigned'}
          icon={Users}
        />

        <ProfileCard
          label="Branch code"
          value={branch.code}
          icon={Building2}
        />

        <ProfileCard
          label="Location"
          value={[branch.city, branch.state].filter(Boolean).join(', ') || 'Not recorded'}
          icon={MapPin}
        />

        <ProfileCard
          label="Operational status"
          value={branch.status}
          icon={CheckCircle2}
        />
      </section>

      {/* Branch address */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#edf4f5] text-[#245568]">
            <MapPin size={19} />
          </div>
          <div>
            <h2 className="text-sm font-bold text-[var(--surface-ink)]">
              Branch information
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Registered branch identity and location details.
            </p>
          </div>
        </div>

        <div className="mt-5 grid gap-5 border-t border-slate-100 pt-5 sm:grid-cols-2 lg:grid-cols-3">
          <Detail label="Full address" value={address || 'Not recorded'} />
          <Detail
            label="Branch manager"
            value={branch.manager_name || 'Not assigned'}
          />
          <Detail
            label="Created"
            value={
              branch.created_at
                ? new Date(branch.created_at).toLocaleDateString('en-NG')
                : 'Not available'
            }
          />
          <Detail
            label="Parent Head Office"
            value={parent?.name || branch.parent_name || 'Not available'}
          />
          <Detail label="Branch code" value={branch.code} />
          <Detail label="Country" value={branch.country || 'Not recorded'} />
        </div>
      </section>

      {/* Branch navigation */}
      <section className="space-y-4">
        <div>
          <p className="text-[10px] font-bold tracking-[0.18em] text-teal-700">
            BRANCH MANAGEMENT
          </p>
          <h2 className="mt-1 text-lg font-bold text-[var(--surface-ink)]">
            Branch operations
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Select a business area to inspect this branch.
          </p>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-2">
          {sections.map((section) => (
            <button
              key={section}
              type="button"
              onClick={() => setActiveSection(section)}
              className={`shrink-0 rounded-lg px-4 py-2.5 text-xs font-semibold transition ${
                activeSection === section
                  ? 'bg-[var(--surface-primary)] text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:border-teal-700/40'
              }`}
            >
              {section}
            </button>
          ))}
        </div>

        {(activeSection === 'Overview' || activeSection === 'Sales') && (
          <BranchSales key={branch.id} branchId={branch.id} />
        )}

        {activeSection === 'Sales' ? null : activeSection === 'Overview' ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {branchModules.map((module) => {
              const Icon = module.icon

              return (
                <button
                  key={module.title}
                  type="button"
                  onClick={() => setActiveSection(
                    module.title === 'Sales performance'
                      ? 'Sales'
                      : module.title,
                  )}
                  className="group rounded-xl border border-slate-200 bg-white p-5 text-left transition hover:-translate-y-0.5 hover:border-teal-700/40 hover:shadow-md"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#edf4f5] text-[#245568]">
                      <Icon size={19} />
                    </div>
                    <ArrowUpRight
                      size={16}
                      className="text-slate-300 group-hover:text-teal-700"
                    />
                  </div>

                  <h3 className="mt-5 text-sm font-bold text-[var(--surface-ink)]">
                    {module.title}
                  </h3>

                  <p className="mt-2 min-h-[40px] text-xs leading-5 text-slate-500">
                    {module.description}
                  </p>


                </button>
              )
            })}
          </div>
        ) : (
          <section className="rounded-2xl border border-slate-200 bg-white p-7 sm:p-10">
            <div className="mx-auto flex max-w-lg flex-col items-center text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#edf4f5] text-[#245568]">
                <ClipboardList size={25} />
              </div>

              <h3 className="mt-5 text-base font-bold text-[var(--surface-ink)]">
                {activeSection} reporting
              </h3>

              <p className="mt-2 text-xs leading-6 text-slate-500">
                The {activeSection.toLowerCase()} reporting interface for
                {` ${branch.name}`} will display verified branch records
                when its reporting service is connected.
              </p>

              <span className="mt-5 rounded-full bg-amber-50 px-3 py-1.5 text-[9px] font-bold tracking-wide text-amber-700">
                AWAITING BACKEND DATA CONNECTION
              </span>
            </div>
          </section>
        )}
      </section>
    </div>
  )
}

/* Reusable interface components */

const inputClass =
  'w-full rounded-lg border border-slate-200 px-3 py-3 text-sm outline-none transition focus:border-teal-700 focus:ring-2 focus:ring-teal-700/10'

function Metric({
  label,
  value,
  description,
  icon: Icon,
}: {
  label: string
  value: number | string
  description: string
  icon: typeof Building2
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#edf4f5] text-[#245568]">
          <Icon size={19} />
        </div>
        <ArrowUpRight size={16} className="text-slate-300" />
      </div>

      <p className="mt-5 text-xs font-semibold text-slate-500">{label}</p>
      <p className="mt-1 text-3xl font-bold tracking-tight text-[var(--surface-ink)]">
        {value}
      </p>
      <p className="mt-2 text-[10px] text-slate-400">{description}</p>
    </div>
  )
}

function ProfileCard({
  label,
  value,
  icon: Icon,
}: {
  label: string
  value: string
  icon: typeof Building2
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="flex items-center gap-3">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#edf4f5] text-[#245568]">
          <Icon size={17} />
        </div>
        <div className="min-w-0">
          <p className="text-[10px] font-semibold text-slate-400">{label}</p>
          <p className="mt-1 truncate text-sm font-bold text-[var(--surface-ink)]">
            {value}
          </p>
        </div>
      </div>
    </div>
  )
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">
        {label}
      </p>
      <p className="mt-2 break-words text-sm font-semibold text-slate-700">
        {value}
      </p>
    </div>
  )
}

function Field({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <label className="block">
      <span className="mb-2 block text-xs font-semibold text-slate-700">
        {label} *
      </span>
      {children}
    </label>
  )
}

function Alert({
  message,
  type,
}: {
  message: string
  type: 'error' | 'success'
}) {
  return (
    <div
      className={`rounded-xl border px-4 py-3 text-xs ${
        type === 'error'
          ? 'border-red-200 bg-red-50 text-red-700'
          : 'border-emerald-200 bg-emerald-50 text-emerald-700'
      }`}
    >
      {message}
    </div>
  )
}

function LoadingState({ message }: { message: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-12 text-xs text-slate-500">
      <RefreshCw size={16} className="animate-spin" />
      {message}
    </div>
  )
}

function EmptyState({
  title,
  description,
  icon: Icon,
}: {
  title: string
  description: string
  icon: typeof Building2
}) {
  return (
    <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-5 py-10 text-center">
      <Icon size={30} className="mx-auto text-slate-300" />
      <h3 className="mt-4 text-sm font-bold text-[var(--surface-ink)]">{title}</h3>
      <p className="mt-2 text-xs text-slate-500">{description}</p>
    </div>
  )
}
