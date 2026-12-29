import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api from '../api/client'
import { getAssignmentOptions, getAssignments, type AssignmentOptions, type StaffAssignment } from '../api/assignments'
import { Panel } from '../ui/kit'

// Who has no posting yet, and who is signed in right now.
export default function StaffCheckIn() {
  const [staff, setStaff] = useState<AssignmentOptions['staff'] | null>(null)
  const [assignments, setAssignments] = useState<StaffAssignment[]>([])
  const [online, setOnline] = useState<Set<string>>(new Set())
  const [problem, setProblem] = useState('')

  useEffect(() => {
    Promise.all([getAssignmentOptions(), getAssignments()])
      .then(([options, list]) => { setStaff(options.staff); setAssignments(list) })
      .catch((err) => {
        const status = err?.response?.status
        setProblem(status === 403
          ? 'This account may not manage staff assignments (403). Sign in as Operations Manager, or re-run the role setup.'
          : `Could not load staff (${status ?? 'server not reached'}). Check the backend is running.`)
      })
    const check = () => api.get<{ id: string }[]>('accounts/staff/online/')
      .then((r) => setOnline(new Set(r.data.map((p) => String(p.id))))).catch(() => {})
    check()
    const timer = setInterval(check, 30000)
    return () => clearInterval(timer)
  }, [])

  if (problem || !staff) {
    return (
      <Panel title="Staff waiting for assignment">
        <p role="status" className="text-sm text-slate-600">{problem || 'Loading staff…'}</p>
      </Panel>
    )
  }

  const stateOf = (id: string) => {
    const mine = assignments.filter((a) => a.staff?.id === id)
    if (mine.some((a) => a.status === 'APPROVED')) return 'assigned'
    return mine.some((a) => a.status === 'PENDING') ? 'waiting' : 'none'
  }
  const waiting = staff
    .filter((s) => stateOf(s.id) !== 'assigned')
    .sort((a, b) => Number(online.has(String(b.user_id))) - Number(online.has(String(a.user_id))))

  return (
    <Panel title="Staff waiting for assignment" subtitle={`${waiting.length} of ${staff.length} have no approved posting`}>
      <ul className="divide-y divide-slate-100">
        {waiting.map((s) => (
          <li key={s.id} className="flex items-center gap-3 py-2">
            <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${online.has(String(s.user_id)) ? 'bg-green-500' : 'bg-slate-300'}`} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold text-slate-900">{s.name || s.email}</span>
              <span className="text-xs text-slate-500">{[s.employee_number, s.job_title || s.department, online.has(String(s.user_id)) ? 'Checked in' : 'Offline'].filter(Boolean).join(' · ')}</span>
            </span>
            {stateOf(s.id) === 'waiting'
              ? <Link to="/dashboard/assignments" className="text-xs font-semibold text-amber-700">Awaiting approval</Link>
              : <Link to={`/dashboard/assignments?staff=${s.id}`} className="rounded-lg bg-teal-700 px-3 py-1.5 text-sm font-semibold text-white">Assign</Link>}
          </li>
        ))}
        {waiting.length === 0 && <li className="py-4 text-center text-sm text-slate-500">Everyone has a posting.</li>}
      </ul>
    </Panel>
  )
}
