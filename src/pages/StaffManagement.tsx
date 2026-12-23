
import { useEffect, useMemo, useState } from 'react'
import ImageUpload from '../components/ImageUpload'
import {
  Activity,
  AlertCircle,
  ArrowUpRight,
  BriefcaseBusiness,
  CheckCircle2,
  ChevronRight,
  CircleUserRound,
  Clock3,
  LoaderCircle,
  Plus,
  Search,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react'
import {
  assignStaffRole,
  createStaff,
  getStaff,
  getStaffAudit,
  getStaffRoles,
  updateStaffStatus,
  type CreateStaffPayload,
  type StaffAuditEntry,
  type StaffMember,
  type StaffRole,
  type StaffStatus,
} from '../api/staff'

type StatusFilter = 'ALL' | StaffStatus

const emptyForm = {
  email: '',
  password: '',
  first_name: '',
  last_name: '',
  phone_number: '',
  employee_number: '',
  role_id: '',
  date_joined: new Date().toISOString().slice(0, 10),
}

function statusLabel(status: StaffStatus) {
  return {
    ACTIVE: 'Active',
    SUSPENDED: 'Suspended',
    TERMINATED: 'Terminated',
  }[status]
}

function formatDate(value: string) {
  if (!value) return '—'
  return new Intl.DateTimeFormat('en-NG', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(value))
}

function getInitials(staff: StaffMember) {
  return `${staff.first_name?.[0] ?? ''}${staff.last_name?.[0] ?? ''}`.toUpperCase()
}

function errorMessage(error: unknown): string {
  const candidate = error as {
    response?: { data?: Record<string, unknown> }
    message?: string
  }

  const data = candidate?.response?.data
  if (data) {
    const first = Object.values(data)[0]
    if (Array.isArray(first)) return String(first[0])
    if (typeof first === 'string') return first
    if (first && typeof first === 'object') {
      return JSON.stringify(first)
    }
  }

  return candidate?.message || 'Something went wrong. Please try again.'
}

function MetricCard({
  label,
  value,
  detail,
  icon: Icon,
  accent,
}: {
  label: string
  value: number
  detail: string
  icon: typeof Users
  accent: string
}) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_2px_8px_rgba(15,23,42,0.03)]">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">{label}</p>
          <p className="mt-3 text-3xl font-semibold tracking-tight text-[var(--surface-ink)]">
            {value.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-slate-400">{detail}</p>
        </div>
        <div className={`rounded-xl p-3 ${accent}`}>
          <Icon size={19} />
        </div>
      </div>
    </div>
  )
}

function StatusBadge({ status }: { status: StaffStatus }) {
  const styles: Record<StaffStatus, string> = {
    ACTIVE: 'bg-emerald-50 text-emerald-700 ring-emerald-600/15',
    SUSPENDED: 'bg-amber-50 text-amber-700 ring-amber-600/15',
    TERMINATED: 'bg-slate-100 text-slate-600 ring-slate-500/15',
  }

  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${styles[status]}`}>
      {statusLabel(status)}
    </span>
  )
}

export default function StaffManagement() {
  const [staff, setStaff] = useState<StaffMember[]>([])
  const [roles, setRoles] = useState<StaffRole[]>([])
  const [selected, setSelected] = useState<StaffMember | null>(null)
  const [audit, setAudit] = useState<StaffAuditEntry[]>([])
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL')
  const [departmentFilter, setDepartmentFilter] = useState('ALL')
  const [showCreate, setShowCreate] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [photoFile, setPhotoFile] = useState<File | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [detailLoading, setDetailLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  async function loadData() {
    setLoading(true)
    setError('')
    try {
      const [staffData, roleData] = await Promise.all([
        getStaff(),
        getStaffRoles(),
      ])
      setStaff(staffData)
      setRoles(roleData)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadData()
  }, [])

  const departments = useMemo(
    () => [...new Set(staff.map((person) => person.department).filter(Boolean))].sort(),
    [staff],
  )

  const metrics = useMemo(
    () => ({
      total: staff.length,
      active: staff.filter((person) => person.status === 'ACTIVE').length,
      suspended: staff.filter((person) => person.status === 'SUSPENDED').length,
      terminated: staff.filter((person) => person.status === 'TERMINATED').length,
    }),
    [staff],
  )

  const filteredStaff = useMemo(() => {
    const term = search.trim().toLowerCase()

    return staff.filter((person) => {
      const matchesSearch =
        !term ||
        [
          person.first_name,
          person.last_name,
          person.email,
          person.employee_number,
          person.department,
          person.job_title,
          person.primary_role ?? '',
        ].some((value) => value.toLowerCase().includes(term))

      const matchesStatus =
        statusFilter === 'ALL' || person.status === statusFilter

      const matchesDepartment =
        departmentFilter === 'ALL' ||
        person.department === departmentFilter

      return matchesSearch && matchesStatus && matchesDepartment
    })
  }, [staff, search, statusFilter, departmentFilter])

  async function openProfile(person: StaffMember) {
    setSelected(person)
    setDetailLoading(true)
    setAudit([])
    try {
      const history = await getStaffAudit(person.id)
      setAudit(history)
    } catch {
      setAudit([])
    } finally {
      setDetailLoading(false)
    }
  }

  async function handleCreate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaving(true)
    setError('')
    setSuccess('')

    const payload: CreateStaffPayload = {
      email: form.email.trim(),
      password: form.password,
      first_name: form.first_name.trim(),
      last_name: form.last_name.trim(),
      phone_number: form.phone_number.trim() || undefined,
      employee_number: form.employee_number.trim(),
      role_id: Number(form.role_id),
      date_joined: form.date_joined,
    }

    if (photoFile) payload.photo = photoFile

    try {
      await createStaff(payload)
      setShowCreate(false)
      setForm(emptyForm)
      setPhotoFile(null)
      setSuccess('Staff account created successfully.')
      await loadData()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  async function handleStatusChange(
    person: StaffMember,
    action: 'SUSPEND' | 'REACTIVATE' | 'TERMINATE',
  ) {
    const confirmation = {
      SUSPEND: `Suspend ${person.first_name} ${person.last_name}'s account?`,
      REACTIVATE: `Reactivate ${person.first_name} ${person.last_name}'s account?`,
      TERMINATE: `Terminate ${person.first_name} ${person.last_name}'s account? This action prevents them from logging in.`,
    }[action]

    if (!window.confirm(confirmation)) return

    setError('')
    setSuccess('')
    try {
      const updated = await updateStaffStatus(person.id, action)
      setStaff((current) =>
        current.map((item) => item.id === updated.id ? updated : item),
      )
      setSelected(updated)
      setSuccess('Staff account status updated.')
      const history = await getStaffAudit(person.id)
      setAudit(history)
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  async function handleRoleChange(person: StaffMember, roleId: number) {
    if (!window.confirm(`Assign ${roles.find((role) => role.id === roleId)?.name} to ${person.first_name} ${person.last_name}?`)) {
      return
    }

    setError('')
    try {
      await assignStaffRole(person.id, roleId)
      await loadData()
      const refreshed = await getStaff()
      const updated = refreshed.find((item) => item.id === person.id)
      if (updated) setSelected(updated)
      setStaff(refreshed)
      setSuccess('Primary role updated successfully.')
      setAudit(await getStaffAudit(person.id))
    } catch (err) {
      setError(errorMessage(err))
    }
  }

  return (
    <div className="min-h-full space-y-7">
      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-teal-700">
            <BriefcaseBusiness size={14} />
            Human resources
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--surface-ink)] sm:text-3xl">
            Staff Management
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">
            Manage employee records, organisational roles and account status across Bofik.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setError('')
            setShowCreate(true)
          }}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#173f50] px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#20566a]"
        >
          <Plus size={17} />
          Add staff member
        </button>
      </div>

      {error && (
        <div className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          <span>{error}</span>
          <button type="button" onClick={() => setError('')} className="ml-auto">
            <X size={16} />
          </button>
        </div>
      )}

      {success && (
        <div className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          <CheckCircle2 size={18} />
          {success}
          <button type="button" onClick={() => setSuccess('')} className="ml-auto">
            <X size={16} />
          </button>
        </div>
      )}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard label="Total staff" value={metrics.total} detail="All registered employees" icon={Users} accent="bg-sky-50 text-sky-700" />
        <MetricCard label="Active staff" value={metrics.active} detail="Currently eligible to log in" icon={CheckCircle2} accent="bg-emerald-50 text-emerald-700" />
        <MetricCard label="Suspended" value={metrics.suspended} detail="Temporarily restricted accounts" icon={ShieldCheck} accent="bg-amber-50 text-amber-700" />
        <MetricCard label="Terminated" value={metrics.terminated} detail="Employment records retained" icon={Activity} accent="bg-slate-100 text-slate-600" />
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_2px_8px_rgba(15,23,42,0.03)]">
        <div className="border-b border-slate-100 p-5">
          <div className="flex flex-col justify-between gap-4 xl:flex-row xl:items-center">
            <div>
              <h2 className="text-base font-semibold text-[var(--surface-ink)]">Staff directory</h2>
              <p className="mt-1 text-xs text-slate-400">
                {filteredStaff.length} of {staff.length} employee records
              </p>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <div className="relative min-w-0 sm:w-64">
                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search staff..."
                  className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm outline-none transition focus:border-teal-600 focus:bg-white"
                />
              </div>

              <select
                value={departmentFilter}
                onChange={(event) => setDepartmentFilter(event.target.value)}
                className="h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-600 outline-none focus:border-teal-600"
              >
                <option value="ALL">All departments</option>
                {departments.map((department) => (
                  <option key={department} value={department}>{department}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {(['ALL', 'ACTIVE', 'SUSPENDED', 'TERMINATED'] as StatusFilter[]).map((filter) => (
              <button
                key={filter}
                type="button"
                onClick={() => setStatusFilter(filter)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  statusFilter === filter
                    ? 'bg-[#173f50] text-white'
                    : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                }`}
              >
                {filter === 'ALL' ? 'All staff' : statusLabel(filter)}
              </button>
            ))}
          </div>
        </div>

        {loading ? (
          <div className="flex min-h-64 items-center justify-center gap-3 text-sm text-slate-500">
            <LoaderCircle className="animate-spin" size={19} />
            Loading staff records...
          </div>
        ) : filteredStaff.length === 0 ? (
          <div className="flex min-h-64 flex-col items-center justify-center px-6 text-center">
            <div className="rounded-2xl bg-slate-100 p-4 text-slate-400">
              <Users size={25} />
            </div>
            <p className="mt-4 text-sm font-semibold text-slate-700">No staff records found</p>
            <p className="mt-1 text-xs text-slate-400">Try changing your search or filters.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left">
              <thead className="bg-slate-50/80">
                <tr className="text-[10px] font-semibold uppercase tracking-[0.12em] text-slate-400">
                  <th className="px-5 py-3">Employee</th>
                  <th className="px-5 py-3">Role / department</th>
                  <th className="px-5 py-3">Contact</th>
                  <th className="px-5 py-3">Date joined</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Profile</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredStaff.map((person) => (
                  <tr key={person.id} className="transition hover:bg-slate-50/70">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#eaf1f4] text-xs font-bold text-[#24566a]">
                          {getInitials(person)}
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-slate-800">
                            {person.first_name} {person.last_name}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-400">
                            {person.employee_number}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <p className="text-sm font-medium text-slate-700">{person.primary_role || person.job_title}</p>
                      <p className="mt-0.5 text-xs text-slate-400">{person.department}</p>
                    </td>
                    <td className="px-5 py-4">
                      <p className="text-xs text-slate-600">{person.email}</p>
                      <p className="mt-1 text-xs text-slate-400">{person.phone_number || 'No phone number'}</p>
                    </td>
                    <td className="px-5 py-4 text-xs text-slate-500">{formatDate(person.date_joined)}</td>
                    <td className="px-5 py-4"><StatusBadge status={person.status} /></td>
                    <td className="px-5 py-4 text-right">
                      <button
                        type="button"
                        onClick={() => void openProfile(person)}
                        className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-xs font-semibold text-teal-800 transition hover:bg-teal-50"
                      >
                        View <ChevronRight size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className="flex items-center gap-2 text-xs text-slate-400">
        <Clock3 size={14} />
        Staff information is retrieved from the Bofik accounts service.
        <span className="ml-auto inline-flex items-center gap-1">
          <ArrowUpRight size={13} /> Live API data
        </span>
      </div>

      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/45 p-4 backdrop-blur-[2px]">
          <div className="my-auto w-full max-w-2xl overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
              <div>
                <h2 className="text-lg font-semibold text-[var(--surface-ink)]">Register staff member</h2>
                <p className="mt-1 text-xs text-slate-400">Create an employee account and assign a primary role.</p>
              </div>
              <button type="button" onClick={() => setShowCreate(false)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100">
                <X size={19} />
              </button>
            </div>

            <form onSubmit={handleCreate} className="space-y-5 p-6">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-1.5 text-xs font-semibold text-slate-600">
                  First name
                  <input required value={form.first_name} onChange={(e) => setForm({ ...form, first_name: e.target.value })} className="form-input" />
                </label>
                <label className="space-y-1.5 text-xs font-semibold text-slate-600">
                  Last name
                  <input required value={form.last_name} onChange={(e) => setForm({ ...form, last_name: e.target.value })} className="form-input" />
                </label>
                <label className="space-y-1.5 text-xs font-semibold text-slate-600">
                  Email address
                  <input required type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="form-input" />
                </label>
                <label className="space-y-1.5 text-xs font-semibold text-slate-600">
                  Phone number
                  <input value={form.phone_number} onChange={(e) => setForm({ ...form, phone_number: e.target.value })} className="form-input" />
                </label>
                <label className="space-y-1.5 text-xs font-semibold text-slate-600">
                  Employee number
                  <input required value={form.employee_number} onChange={(e) => setForm({ ...form, employee_number: e.target.value })} className="form-input" />
                </label>
                <label className="space-y-1.5 text-xs font-semibold text-slate-600">
                  Date joined
                  <input required type="date" value={form.date_joined} onChange={(e) => setForm({ ...form, date_joined: e.target.value })} className="form-input" />
                </label>
                <label className="space-y-1.5 text-xs font-semibold text-slate-600 sm:col-span-2">
                  Temporary password
                  <input required minLength={10} type="password" autoComplete="new-password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="form-input" />
                  <span className="block font-normal text-slate-400">At least 10 characters. Share credentials securely with the employee.</span>
                </label>
                <label className="space-y-1.5 text-xs font-semibold text-slate-600 sm:col-span-2">
                  Primary staff role
                  <select required value={form.role_id} onChange={(e) => setForm({ ...form, role_id: e.target.value })} className="form-input">
                    <option value="">Select a role</option>
                    {roles.map((role) => (
                      <option key={role.id} value={role.id}>
                        {role.name} — {role.department}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="pt-1">
                <ImageUpload
                  label="Profile photo (optional)"
                  shape="round"
                  onChange={setPhotoFile}
                  disabled={saving}
                  helper="A clear face photo helps the team recognise them."
                />
              </div>

              <div className="flex justify-end gap-3 border-t border-slate-100 pt-5">
                <button type="button" onClick={() => setShowCreate(false)} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50">
                  Cancel
                </button>
                <button disabled={saving} type="submit" className="inline-flex items-center gap-2 rounded-xl bg-[#173f50] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#20566a] disabled:opacity-60">
                  {saving && <LoaderCircle size={16} className="animate-spin" />}
                  Create staff account
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selected && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/40 backdrop-blur-[2px]">
          <aside className="flex h-full w-full max-w-xl flex-col overflow-y-auto bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 px-6 py-5">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-teal-700">Employee record</p>
                <h2 className="mt-1 text-lg font-semibold text-[var(--surface-ink)]">Staff profile</h2>
              </div>
              <button type="button" onClick={() => setSelected(null)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100">
                <X size={19} />
              </button>
            </div>

            <div className="space-y-6 p-6">
              <div className="flex items-center gap-4">
                <div className="flex size-14 items-center justify-center rounded-2xl bg-[#eaf1f4] text-lg font-bold text-[#24566a]">
                  {getInitials(selected)}
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="text-lg font-semibold text-slate-800">{selected.first_name} {selected.last_name}</h3>
                  <p className="mt-0.5 text-xs text-slate-400">{selected.employee_number}</p>
                  <div className="mt-2"><StatusBadge status={selected.status} /></div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                {[
                  ['Email', selected.email],
                  ['Phone', selected.phone_number || 'Not provided'],
                  ['Department', selected.department],
                  ['Job title', selected.job_title],
                  ['Date joined', formatDate(selected.date_joined)],
                  ['Primary role', selected.primary_role || 'Not assigned'],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                    <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">{label}</p>
                    <p className="mt-1.5 break-words text-sm font-medium text-slate-700">{value}</p>
                  </div>
                ))}
              </div>

              <section>
                <div className="mb-3 flex items-center gap-2">
                  <ShieldCheck size={16} className="text-teal-700" />
                  <h4 className="text-sm font-semibold text-slate-800">Role management</h4>
                </div>
                <select
                  value={roles.find((role) => role.name === selected.primary_role)?.id ?? ''}
                  onChange={(event) => {
                    if (event.target.value) {
                      void handleRoleChange(selected, Number(event.target.value))
                    }
                  }}
                  disabled={selected.status === 'TERMINATED'}
                  className="form-input"
                >
                  <option value="">Select primary role</option>
                  {roles.map((role) => (
                    <option key={role.id} value={role.id}>{role.name}</option>
                  ))}
                </select>
                <p className="mt-2 text-xs leading-5 text-slate-400">
                  Assigning a new primary role replaces the previous Bofik role and updates the employee's department and job title.
                </p>
              </section>

              <section>
                <div className="mb-3 flex items-center gap-2">
                  <Activity size={16} className="text-teal-700" />
                  <h4 className="text-sm font-semibold text-slate-800">Account controls</h4>
                </div>
                <div className="flex flex-wrap gap-2">
                  {selected.status === 'ACTIVE' && (
                    <button type="button" onClick={() => void handleStatusChange(selected, 'SUSPEND')} className="rounded-lg border border-amber-200 px-3 py-2 text-xs font-semibold text-amber-700 hover:bg-amber-50">
                      Suspend account
                    </button>
                  )}
                  {selected.status === 'SUSPENDED' && (
                    <button type="button" onClick={() => void handleStatusChange(selected, 'REACTIVATE')} className="rounded-lg border border-emerald-200 px-3 py-2 text-xs font-semibold text-emerald-700 hover:bg-emerald-50">
                      Reactivate account
                    </button>
                  )}
                  {selected.status !== 'TERMINATED' && (
                    <button type="button" onClick={() => void handleStatusChange(selected, 'TERMINATE')} className="rounded-lg border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50">
                      Terminate employment
                    </button>
                  )}
                </div>
              </section>

              <section>
                <div className="mb-3 flex items-center gap-2">
                  <Clock3 size={16} className="text-teal-700" />
                  <h4 className="text-sm font-semibold text-slate-800">Staff activity history</h4>
                </div>
                {detailLoading ? (
                  <div className="flex items-center gap-2 py-5 text-xs text-slate-400">
                    <LoaderCircle size={15} className="animate-spin" /> Loading audit history...
                  </div>
                ) : audit.length === 0 ? (
                  <p className="rounded-xl bg-slate-50 p-4 text-xs text-slate-400">No audit entries available.</p>
                ) : (
                  <div className="space-y-3">
                    {audit.map((entry) => (
                      <div key={entry.id} className="border-l-2 border-teal-200 py-1 pl-4">
                        <p className="text-xs font-semibold text-slate-700">{entry.action.replaceAll('_', ' ')}</p>
                        <p className="mt-1 text-[11px] text-slate-400">
                          {entry.performed_by_email} · {formatDate(entry.created_at)}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <div className="rounded-xl border border-dashed border-slate-200 p-4">
                <div className="flex items-center gap-2 text-slate-500">
                  <CircleUserRound size={16} />
                  <p className="text-xs font-semibold">Staff location assignments</p>
                </div>
                <p className="mt-2 text-xs leading-5 text-slate-400">
                  Location assignments will appear here when the staff assignment API is connected. This profile does not infer an employee's physical location.
                </p>
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  )
}