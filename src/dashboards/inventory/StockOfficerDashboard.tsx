import type { StaffProfile } from '../../api/profile'
import DashboardRenderer from '../shared/DashboardRenderer'
import { STOCK_OFFICER } from '../shared/specs'

export default function StockOfficerDashboard({
  profile,
}: {
  profile: StaffProfile
}) {
  return <DashboardRenderer profile={profile} spec={STOCK_OFFICER} />
}
