import type { StaffProfile } from '../../api/profile'
import DashboardRenderer from '../shared/DashboardRenderer'
import { PROCUREMENT_OFFICER } from '../shared/specs'

export default function ProcurementOfficerDashboard({
  profile,
}: {
  profile: StaffProfile
}) {
  return <DashboardRenderer profile={profile} spec={PROCUREMENT_OFFICER} />
}
