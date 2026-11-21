import { useOutletContext } from 'react-router-dom'
import ExecutiveDashboard from '../dashboards/executive/ExecutiveDashboard'
import type { StaffProfile } from '../api/profile'

export default function Dashboard() {
  const profile = useOutletContext<StaffProfile>()

  if (profile.primary_role === 'Owner / Director') {
    return <ExecutiveDashboard profile={profile} />
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
      <p className="text-[10px] font-bold tracking-[0.18em] text-teal-700">
        BOFIK STAFF WORKSPACE
      </p>
      <h1 className="mt-3 text-2xl font-bold text-[#173447]">
        {profile.job_title}
      </h1>
      <p className="mt-2 max-w-xl text-sm leading-6 text-slate-500">
        Your authenticated staff profile has been verified. The dedicated
        {` ${profile.department} `}dashboard will be configured with its own
        departmental overview and permissions.
      </p>
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl bg-slate-50 p-4">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
            Staff name
          </p>
          <p className="mt-2 text-sm font-semibold text-slate-800">
            {profile.full_name}
          </p>
        </div>
        <div className="rounded-xl bg-slate-50 p-4">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
            Email address
          </p>
          <p className="mt-2 break-all text-sm font-semibold text-slate-800">
            {profile.email}
          </p>
        </div>
        <div className="rounded-xl bg-slate-50 p-4">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
            Department
          </p>
          <p className="mt-2 text-sm font-semibold text-slate-800">
            {profile.department}
          </p>
        </div>
        <div className="rounded-xl bg-slate-50 p-4">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
            Employee number
          </p>
          <p className="mt-2 text-sm font-semibold text-slate-800">
            {profile.employee_number}
          </p>
        </div>
      </div>
    </div>
  )
}
