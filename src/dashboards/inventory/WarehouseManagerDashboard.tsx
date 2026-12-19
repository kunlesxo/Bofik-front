import type { StaffProfile } from '../../api/profile'
import DashboardRenderer from '../shared/DashboardRenderer'
import { WAREHOUSE_MANAGER } from '../shared/specs'

export default function WarehouseManagerDashboard({
  profile,
}: {
  profile: StaffProfile
}) {
  return <DashboardRenderer profile={profile} spec={WAREHOUSE_MANAGER} />
}
