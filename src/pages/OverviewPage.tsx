import { useMemo } from 'react'
import { useOutletContext } from 'react-router-dom'

import type { StaffProfile } from '../api/profile'
import { WidgetGrid } from '../dashboards/shared/DashboardRenderer'
import { collectNeeds } from '../dashboards/shared/needs'
import { useSources } from '../data/useSources'
import { OVERVIEWS } from '../modules/overviews'
import type { ModulePageSpec } from '../modules/specs'
import { PageHeader } from '../ui/kit'

const GENERIC: ModulePageSpec = {
  eyebrow: 'OVERVIEW',
  title: 'What you can see',
  subtitle: 'Your workspace and the data your role may read.',
  widgets: [{ type: 'scope' }],
}

function OverviewView({
  spec,
  role,
}: {
  spec: ModulePageSpec
  role: string
}) {
  const needs = useMemo(() => collectNeeds(spec.widgets), [spec])
  const snapshot = useSources(needs)

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={spec.eyebrow}
        title={spec.title}
        subtitle={spec.subtitle}
      />

      <WidgetGrid widgets={spec.widgets} snapshot={snapshot} role={role} />
    </div>
  )
}

// Each role has its own overview: the full picture of what that role
// can see, as opposed to the dashboard, which is the day's work.
export default function OverviewPage() {
  const profile = useOutletContext<StaffProfile>()

  return (
    <OverviewView
      key={profile.primary_role}
      spec={OVERVIEWS[profile.primary_role] ?? GENERIC}
      role={profile.primary_role}
    />
  )
}
