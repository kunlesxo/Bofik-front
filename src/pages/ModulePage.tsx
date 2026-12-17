import { Link, Navigate, useParams } from 'react-router-dom'

import {
  BUILD_STEPS,
  MODULES,
  isKnownModule,
} from '../dashboards/config/departments'
import { PageHeader, Panel } from '../dashboards/shared/ui'

export default function ModulePage() {
  const { moduleKey = '' } = useParams()

  if (!isKnownModule(moduleKey)) {
    return <Navigate to="/dashboard" replace />
  }

  const definition = MODULES[moduleKey]
  const stepName =
    definition.step === null ? null : BUILD_STEPS[definition.step]

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Not built yet"
        title={definition.title}
        description={definition.description}
        action={
          <Link
            to="/dashboard"
            className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            Back to overview
          </Link>
        }
      />

      <div className="grid gap-6 xl:grid-cols-2">
        <Panel
          title="What it needs"
          description="This page is in the navigation so the full structure is visible. It shows no data until the module is built."
        >
          <p className="text-sm leading-6 text-slate-700">
            {definition.needs}
          </p>
        </Panel>

        <Panel title="Build plan">
          {definition.step === null || stepName === null ? (
            <p className="text-sm leading-6 text-slate-700">
              Not yet scheduled. It is waiting on a decision recorded in the
              structure document.
            </p>
          ) : (
            <p className="text-sm leading-6 text-slate-700">
              Step {definition.step}: {stepName}
            </p>
          )}
        </Panel>
      </div>
    </div>
  )
}
