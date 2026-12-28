import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { ArrowRightLeft, CheckCircle2, RotateCcw, XCircle } from 'lucide-react'
import { isAxiosError } from 'axios'

import {
  approveAssignment,
  getAssignmentOptions,
  getAssignments,
  rejectAssignment,
  requestAssignment,
  revokeAssignment,
  type AssignmentOptions,
  type AssignmentStatus,
  type AssignmentType,
  type StaffAssignment,
} from '../api/assignments'
import { getMyStaffProfile, type StaffProfile } from '../api/profile'
import { Badge, DataTable, EmptyNote, PageHeader, Panel, type Column } from '../ui/kit'
import type { Tone } from '../ui/tones'

type Filter = 'ALL' | 'PENDING' | 'APPROVED' | 'ACTIVE' | 'CLOSED'

const FILTERS: Array<{ key: Filter; label: string }> = [
  { key: 'ALL', label: 'All' },
  { key: 'PENDING', label: 'Awaiting approval' },
  { key: 'APPROVED', label: 'Scheduled' },
  { key: 'ACTIVE', label: 'Active' },
  { key: 'CLOSED', label: 'Closed' },
]

const STATUS_TONE: Record<AssignmentStatus, Tone> = {
  PENDING: 'amber',
  APPROVED: 'blue',
  ACTIVE: 'emerald',
  REVOKED: 'rose',
  EXPIRED: 'slate',
  REJECTED: 'rose',
}

const STATUS_LABEL: Record<AssignmentStatus, string> = {
  PENDING: 'Awaiting approval',
  APPROVED: 'Scheduled',
  ACTIVE: 'Active',
  REVOKED: 'Revoked',
  EXPIRED: 'Expired',
  REJECTED: 'Rejected',
}

const TYPE_LABEL: Record<AssignmentType, string> = {
  PRIMARY: 'Primary',
  ADDITIONAL: 'Additional',
  TEMPORARY: 'Temporary',
}

const CLOSED: AssignmentStatus[] = ['REVOKED', 'EXPIRED', 'REJECTED']

function today(): string {
  return new Date().toISOString().slice(0, 10)
}

function errorText(error: unknown): string {
  if (isAxiosError(error)) {
    const detail = error.response?.data?.detail
    if (typeof detail === 'string') return detail
    if (detail && typeof detail === 'object') {
      return Object.values(detail as Record<string, unknown>)
        .flat()
        .map(String)
        .join(' ')
    }
  }
  return 'Something went wrong. Please try again.'
}

export default function AssignmentsPage() {
  const [options, setOptions] = useState<AssignmentOptions | null>(null)
  const [assignments, setAssignments] = useState<StaffAssignment[]>([])
  const [me, setMe] = useState<StaffProfile | null>(null)
  const [filter, setFilter] = useState<Filter>('ALL')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [decisionReason, setDecisionReason] = useState('')

  const [form, setForm] = useState({
    staff_id: '',
    location_id: '',
    assignment_type: 'PRIMARY' as AssignmentType,
    start_date: today(),
    end_date: '',
    reason: '',
  })

  async function reload() {
    // Approvers without the request permission are refused the form options (403).
    // They still need the list, so only the request form is left out for them.
    const [list, opts] = await Promise.all([
      getAssignments(),
      getAssignmentOptions().catch((err: unknown) => {
        if (isAxiosError(err) && err.response?.status === 403) return null
        throw err
      }),
    ])
    setAssignments(list)
    setOptions(opts)
  }

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const [, profile] = await Promise.all([reload(), getMyStaffProfile()])
        if (!cancelled) setMe(profile)
      } catch (err) {
        if (!cancelled) setError(errorText(err))
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [])

  const visible = useMemo(() => {
    return assignments.filter((a) => {
      if (filter === 'ALL') return true
      if (filter === 'CLOSED') return CLOSED.includes(a.status)
      return a.status === filter
    })
  }, [assignments, filter])

  const selected = assignments.find((a) => a.id === selectedId) ?? null
  const isMine = (a: StaffAssignment) =>
    !!me && !!a.assigned_by && a.assigned_by.id === me.user_id

  async function run(action: () => Promise<unknown>, success: string) {
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      await action()
      await reload()
      setNotice(success)
      setDecisionReason('')
    } catch (err) {
      setError(errorText(err))
    } finally {
      setBusy(false)
    }
  }

  function submitRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!form.staff_id || !form.location_id) {
      setError('Choose a staff member and a location.')
      return
    }
    run(
      () =>
        requestAssignment({
          staff_id: form.staff_id,
          location_id: form.location_id,
          assignment_type: form.assignment_type,
          start_date: form.start_date,
          end_date: form.end_date || null,
          reason: form.reason,
        }),
      'Assignment requested. A different manager must approve it.',
    )
    setForm((f) => ({ ...f, reason: '', end_date: '' }))
  }

  const columns: Column<StaffAssignment>[] = [
    {
      header: 'Staff',
      cell: (a) => (
        <div>
          <p className="font-semibold text-slate-800">{a.staff?.employee_number ?? '—'}</p>
          <p className="text-[11px] text-slate-400">{a.staff?.job_title}</p>
        </div>
      ),
    },
    {
      header: 'Location',
      cell: (a) => (
        <div>
          <p className="font-medium text-slate-700">{a.location.name}</p>
          <p className="text-[11px] text-slate-400">{a.location.code}</p>
        </div>
      ),
    },
    { header: 'Type', cell: (a) => TYPE_LABEL[a.assignment_type] },
    {
      header: 'Period',
      cell: (a) => (
        <span className="text-[11px] text-slate-500">
          {a.start_date}
          {a.end_date ? ` → ${a.end_date}` : ' → open'}
        </span>
      ),
    },
    {
      header: 'Status',
      cell: (a) => <Badge tone={STATUS_TONE[a.status]}>{STATUS_LABEL[a.status]}</Badge>,
    },
    {
      header: '',
      className: 'text-right',
      cell: (a) => (
        <button
          type="button"
          onClick={() => setSelectedId(a.id)}
          className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
            selectedId === a.id
              ? 'bg-teal-600 text-white'
              : 'border border-slate-200 text-slate-600 hover:bg-slate-50'
          }`}
        >
          Review
        </button>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Operations"
        title="Staff assignments"
        subtitle="Place staff at branches and warehouses. Transfers take effect on the date you choose, and the old branch stays open until then."
      />

      {error && (
        <div className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] text-rose-700">
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] text-emerald-700">
          {notice}
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <Panel
          title="Assignments"
          subtitle="Select a row to review or decide"
          action={
            <div className="flex flex-wrap gap-1.5">
              {FILTERS.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setFilter(f.key)}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition ${
                    filter === f.key
                      ? 'bg-[var(--surface-sidebar)] text-white'
                      : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          }
        >
          {loading ? (
            <EmptyNote text="Loading assignments…" />
          ) : (
            <DataTable
                columns={columns}
                rows={visible}
                rowKey={(a) => a.id}
                empty="No assignments in this view yet."
              />
          )}
        </Panel>

        <div className="space-y-6">
          {options && (
            <Panel title="Request an assignment" subtitle="A different manager must approve before it takes effect">
              <form onSubmit={submitRequest} className="space-y-3">
                <label className="block text-[11px] font-semibold text-slate-500">
                  Staff member
                  <select
                    className="form-input mt-1"
                    value={form.staff_id}
                    onChange={(e) => setForm({ ...form, staff_id: e.target.value })}
                  >
                    <option value="">Choose staff…</option>
                    {options?.staff
                      .filter((s) => s.user_id !== me?.user_id)
                      .map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.employee_number} · {s.job_title}
                        </option>
                      ))}
                  </select>
                </label>

                <label className="block text-[11px] font-semibold text-slate-500">
                  Location
                  <select
                    className="form-input mt-1"
                    value={form.location_id}
                    onChange={(e) => setForm({ ...form, location_id: e.target.value })}
                  >
                    <option value="">Choose location…</option>
                    {options?.locations.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.code} · {l.name}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="grid grid-cols-2 gap-3">
                  <label className="block text-[11px] font-semibold text-slate-500">
                    Type
                    <select
                      className="form-input mt-1"
                      value={form.assignment_type}
                      onChange={(e) =>
                        setForm({ ...form, assignment_type: e.target.value as AssignmentType })
                      }
                    >
                      <option value="PRIMARY">Primary (transfer)</option>
                      <option value="ADDITIONAL">Additional</option>
                      <option value="TEMPORARY">Temporary</option>
                    </select>
                  </label>
                  <label className="block text-[11px] font-semibold text-slate-500">
                    Start date
                    <input
                      type="date"
                      className="form-input mt-1"
                      min={today()}
                      value={form.start_date}
                      onChange={(e) => setForm({ ...form, start_date: e.target.value })}
                    />
                  </label>
                </div>

                <label className="block text-[11px] font-semibold text-slate-500">
                  End date <span className="font-normal text-slate-400">(optional)</span>
                  <input
                    type="date"
                    className="form-input mt-1"
                    min={form.start_date}
                    value={form.end_date}
                    onChange={(e) => setForm({ ...form, end_date: e.target.value })}
                  />
                </label>

                <label className="block text-[11px] font-semibold text-slate-500">
                  Reason
                  <textarea
                    className="form-input mt-1 min-h-[72px]"
                    value={form.reason}
                    onChange={(e) => setForm({ ...form, reason: e.target.value })}
                    placeholder="Why is this change needed?"
                  />
                </label>

                <button
                  type="submit"
                  disabled={busy}
                  className="w-full rounded-lg bg-[var(--surface-primary)] px-4 py-2.5 text-[13px] font-semibold text-white transition hover:bg-[var(--surface-primary-hover)] disabled:opacity-60"
                >
                  Submit for approval
                </button>
              </form>
            </Panel>
          )}

          {selected && (
            <Panel
              title={`${selected.staff?.employee_number ?? 'Assignment'} → ${selected.location.code}`}
              subtitle={`${TYPE_LABEL[selected.assignment_type]} · ${selected.start_date}${selected.end_date ? ` to ${selected.end_date}` : ''}`}
            >
              <div className="space-y-3 text-[12px] text-slate-600">
                <p>
                  <span className="font-semibold text-slate-700">Status: </span>
                  <Badge tone={STATUS_TONE[selected.status]}>{STATUS_LABEL[selected.status]}</Badge>
                </p>
                <p>
                  <span className="font-semibold text-slate-700">Requested by: </span>
                  {selected.assigned_by?.email ?? '—'}
                </p>
                {selected.reason && (
                  <p>
                    <span className="font-semibold text-slate-700">Reason: </span>
                    {selected.reason}
                  </p>
                )}
                {selected.decision_notes && (
                  <p>
                    <span className="font-semibold text-slate-700">Decision note: </span>
                    {selected.decision_notes}
                  </p>
                )}

                {selected.status === 'PENDING' && isMine(selected) && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      run(
                        () => rejectAssignment(selected.id, 'Withdrawn by requester'),
                        'Request withdrawn.',
                      )
                    }
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-[12px] font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-60"
                  >
                    <RotateCcw className="h-4 w-4" /> Withdraw request
                  </button>
                )}

                {selected.status === 'PENDING' && !isMine(selected) && (
                  <div className="space-y-2 border-t border-slate-100 pt-3">
                    <p className="text-[11px] text-slate-400">
                      Approval needs the General Manager or a Director.
                    </p>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => run(() => approveAssignment(selected.id), 'Assignment approved.')}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-3 py-2 text-[12px] font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                    >
                      <CheckCircle2 className="h-4 w-4" /> Approve
                    </button>
                    <input
                      className="form-input"
                      placeholder="Reason for rejecting"
                      value={decisionReason}
                      onChange={(e) => setDecisionReason(e.target.value)}
                    />
                    <button
                      type="button"
                      disabled={busy || !decisionReason.trim()}
                      onClick={() =>
                        run(() => rejectAssignment(selected.id, decisionReason.trim()), 'Assignment rejected.')
                      }
                      className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-rose-200 px-3 py-2 text-[12px] font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-60"
                    >
                      <XCircle className="h-4 w-4" /> Reject
                    </button>
                  </div>
                )}

                {(selected.status === 'ACTIVE' || selected.status === 'APPROVED') && (
                  <div className="space-y-2 border-t border-slate-100 pt-3">
                    <input
                      className="form-input"
                      placeholder="Reason for revoking"
                      value={decisionReason}
                      onChange={(e) => setDecisionReason(e.target.value)}
                    />
                    <button
                      type="button"
                      disabled={busy || !decisionReason.trim()}
                      onClick={() =>
                        run(() => revokeAssignment(selected.id, decisionReason.trim()), 'Assignment revoked.')
                      }
                      className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-rose-200 px-3 py-2 text-[12px] font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-60"
                    >
                      <ArrowRightLeft className="h-4 w-4" /> Revoke assignment
                    </button>
                  </div>
                )}
              </div>
            </Panel>
          )}
        </div>
      </div>
    </div>
  )
}
