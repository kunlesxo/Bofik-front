import type { StaffProfile } from '../../api/profile'
import DashboardRenderer from '../shared/DashboardRenderer'
import { EXECUTIVE } from '../shared/specs'

export default function ExecutiveDashboard({
  profile,
}: {
  profile: StaffProfile
}) {
  return <DashboardRenderer profile={profile} spec={EXECUTIVE} />
}
