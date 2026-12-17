import { useOutletContext } from 'react-router-dom'

import type { StaffProfile } from '../api/profile'
import { formatDate } from '../dashboards/shared/metrics'
import { NoticeBanner, PageHeader, Panel } from '../dashboards/shared/ui'

const STATUS_LABELS: Record<StaffProfile['status'], string> = {
  ACTIVE: 'Active',
  SUSPENDED: 'Suspended',
  TERMINATED: 'Terminated',
}

function Field({
  label,
  value,
}: {
  label: string
  value: string | null | undefined
}) {
  return (
    <div className="rounded-xl bg-slate-50 p-4">
      <dt className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
        {label}
      </dt>
      <dd className="mt-2 break-words text-sm font-semibold text-slate-800">
        {value || '—'}
      </dd>
    </div>
  )
}

export default function SettingsPage() {
  const profile = useOutletContext<StaffProfile>()

  const otherRoles = profile.roles.filter(
    (role) => role !== profile.primary_role,
  )

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Account"
        title="Settings and profile"
        description="Your staff details as recorded by Bofik. An administrator makes changes to these."
      />

      {profile.status !== 'ACTIVE' && (
        <NoticeBanner tone="warn">
          Your account is {STATUS_LABELS[profile.status].toLowerCase()}. Contact
          an administrator.
        </NoticeBanner>
      )}

      <div className="grid gap-6 xl:grid-cols-3">
        <Panel
          title="Profile"
          description="Read-only. Your name, email and employee number are set when your account is created."
          className="xl:col-span-2"
        >
          <dl className="grid gap-3 sm:grid-cols-2">
            <Field label="Full name" value={profile.full_name} />
            <Field label="Email address" value={profile.email} />
            <Field label="Phone number" value={profile.phone_number} />
            <Field label="Employee number" value={profile.employee_number} />
            <Field label="Department" value={profile.department} />
            <Field label="Job title" value={profile.job_title} />
            <Field label="Date joined" value={formatDate(profile.date_joined)} />
            <Field
              label="Account status"
              value={STATUS_LABELS[profile.status]}
            />
          </dl>
        </Panel>

        <Panel
          title="Roles"
          description="Your primary role decides which dashboard you see. Permissions are not listed here yet, because the profile does not return them."
        >
          <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
            Primary role
          </p>
          <p className="mt-2 text-sm font-semibold text-slate-800">
            {profile.primary_role || '—'}
          </p>

          {otherRoles.length > 0 && (
            <>
              <p className="mt-5 text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                Other roles
              </p>
              <ul className="mt-2 space-y-1.5">
                {otherRoles.map((role) => (
                  <li key={role} className="text-sm text-slate-700">
                    {role}
                  </li>
                ))}
              </ul>
            </>
          )}
        </Panel>
      </div>

      <Panel title="Security and notifications">
        <ul className="divide-y divide-slate-100">
          <li className="flex items-center justify-between gap-4 py-3">
            <div className="min-w-0">
              <p className="text-sm font-medium text-slate-800">Password</p>
              <p className="mt-0.5 text-xs text-slate-500">
                Changing your password from here needs a backend endpoint,
                which is not built yet.
              </p>
            </div>
            <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
              Not connected yet
            </span>
          </li>

          <li className="flex items-center justify-between gap-4 py-3">
            <div className="min-w-0">
              <p className="text-sm font-medium text-slate-800">
                Notification preferences
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                Choose which events reach you. This follows the event log and
                notification feed.
              </p>
            </div>
            <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
              Not connected yet
            </span>
          </li>
        </ul>
      </Panel>
    </div>
  )
}
