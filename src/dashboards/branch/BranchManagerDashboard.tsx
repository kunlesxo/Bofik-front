import type { StaffProfile } from '../../api/profile'
import DashboardRenderer from '../shared/DashboardRenderer'
import { BRANCH_MANAGER } from '../shared/specs'

export default function BranchManagerDashboard({
  profile,
}: {
  profile: StaffProfile
}) {
  return <DashboardRenderer profile={profile} spec={BRANCH_MANAGER} />
}
