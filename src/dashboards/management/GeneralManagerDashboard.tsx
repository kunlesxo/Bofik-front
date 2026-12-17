import type { StaffProfile } from '../../api/profile'
import DashboardRenderer from '../shared/DashboardRenderer'
import { GENERAL_MANAGER } from '../shared/specs'

export default function GeneralManagerDashboard({
  profile,
}: {
  profile: StaffProfile
}) {
  return <DashboardRenderer profile={profile} spec={GENERAL_MANAGER} />
}
