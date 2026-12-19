import type { StaffProfile } from '../../api/profile'
import DashboardRenderer from '../shared/DashboardRenderer'
import { CUSTOMER_SERVICE_OFFICER } from '../shared/specs'

export default function CustomerServiceOfficerDashboard({
  profile,
}: {
  profile: StaffProfile
}) {
  return <DashboardRenderer profile={profile} spec={CUSTOMER_SERVICE_OFFICER} />
}
