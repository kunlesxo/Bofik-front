import type { StaffProfile } from '../../api/profile'
import DashboardRenderer from '../shared/DashboardRenderer'
import { FINANCE_MANAGER } from '../shared/specs'

export default function FinanceManagerDashboard({
  profile,
}: {
  profile: StaffProfile
}) {
  return <DashboardRenderer profile={profile} spec={FINANCE_MANAGER} />
}
