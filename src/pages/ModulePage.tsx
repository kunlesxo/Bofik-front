import { useMemo } from 'react'
import { useOutletContext, useParams } from 'react-router-dom'
import { Compass } from 'lucide-react'

import type { StaffProfile } from '../api/profile'
import { collectNeeds } from '../dashboards/shared/needs'
import { WidgetGrid } from '../dashboards/shared/DashboardRenderer'
import { useSources } from '../data/useSources'
import { MODULE_PAGES, type ModulePageSpec } from '../modules/specs'
import { canAccess } from '../roles/registry'
import { PageHeader } from '../ui/kit'
import NotAvailable from '../roles/NotAvailable'

function ModuleView({ page }: { page: ModulePageSpec }) {
  const needs = useMemo(() => collectNeeds(page.widgets), [page])
  const snapshot = useSources(needs)

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={page.eyebrow}
        title={page.title}
        subtitle={page.subtitle}
      />

      <WidgetGrid widgets={page.widgets} snapshot={snapshot} />
    </div>
  )
}

export default function ModulePage() {
  const { module } = useParams()
  const profile = useOutletContext<StaffProfile>()

  const page = module ? MODULE_PAGES[module] : undefined

  if (!page) {
    return (
      <div className="bf-pop mx-auto mt-16 max-w-md rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
        <Compass size={28} className="mx-auto text-slate-300" />
        <h1 className="mt-4 text-lg font-bold text-slate-900">
          Page not found
        </h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          This page does not exist. Use the sidebar to find what you need.
        </p>
      </div>
    )
  }

  if (!canAccess(profile.primary_role, `/dashboard/${module}`, profile.workplace)) {
    return <NotAvailable />
  }

  return <ModuleView key={module} page={page} />
}
