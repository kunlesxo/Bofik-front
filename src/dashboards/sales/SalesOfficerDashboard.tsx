import type { StaffProfile } from '../../api/profile'
import DashboardRenderer from '../shared/DashboardRenderer'
import { SALES_OFFICER } from '../shared/specs'

export default function SalesOfficerDashboard({
  profile,
}: {
  profile: StaffProfile
}) {
  return <DashboardRenderer profile={profile} spec={SALES_OFFICER} />
}
