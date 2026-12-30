import type { StaffProfile } from '../../api/profile'
import DashboardRenderer from '../shared/DashboardRenderer'
import { GENERAL_MANAGER } from '../shared/specs'
import ApprovalsPanel from './ApprovalsPanel'

export default function GeneralManagerDashboard({
  profile,
}: {
  profile: StaffProfile
}) {
  return (
    <div className="space-y-4">
      <DashboardRenderer profile={profile} spec={GENERAL_MANAGER} />
      <ApprovalsPanel />
    </div>
  )
}
