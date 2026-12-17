import type { StaffProfile } from '../../api/profile'
import DashboardRenderer from '../shared/DashboardRenderer'
import { CUSTOMER_SERVICE_MANAGER } from '../shared/specs'

export default function CustomerServiceManagerDashboard({
  profile,
}: {
  profile: StaffProfile
}) {
  return <DashboardRenderer profile={profile} spec={CUSTOMER_SERVICE_MANAGER} />
}
