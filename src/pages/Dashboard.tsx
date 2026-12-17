import { useOutletContext } from 'react-router-dom'

import type { StaffProfile } from '../api/profile'
import { DASHBOARDS } from '../roles/dashboards'
import { PageHeader } from '../ui/kit'

export default function Dashboard() {
  const profile = useOutletContext<StaffProfile>()
  const Role = DASHBOARDS[profile.primary_role]

  if (Role) {
    return <Role profile={profile} />
  }

  // A role without its own dashboard yet (for example one added later).
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="BOFIK STAFF WORKSPACE"
        title={profile.job_title}
        subtitle={`Your profile is verified. A dedicated ${profile.department} dashboard has not been set up for your role yet.`}
      />

      <div className="bf-rise grid gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-2">
        {[
          ['Staff name', profile.full_name],
          ['Email address', profile.email],
          ['Department', profile.department],
          ['Employee number', profile.employee_number],
        ].map(([label, value]) => (
          <div key={label} className="rounded-xl bg-slate-50 p-4">
            <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
              {label}
            </p>
            <p className="mt-2 break-all text-sm font-semibold text-slate-800">
              {value}
            </p>
          </div>
        ))}
      </div>
    </div>
  )
}
