import type { StaffProfile } from '../../api/profile'
import DashboardRenderer from '../shared/DashboardRenderer'
import { OPERATIONS_MANAGER } from '../shared/specs'

export default function OperationsManagerDashboard({
  profile,
}: {
  profile: StaffProfile
}) {
  return <DashboardRenderer profile={profile} spec={OPERATIONS_MANAGER} />
}
