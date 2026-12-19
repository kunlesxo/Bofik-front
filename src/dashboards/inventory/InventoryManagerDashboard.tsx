import type { StaffProfile } from '../../api/profile'
import DashboardRenderer from '../shared/DashboardRenderer'
import { INVENTORY_MANAGER } from '../shared/specs'

export default function InventoryManagerDashboard({
  profile,
}: {
  profile: StaffProfile
}) {
  return <DashboardRenderer profile={profile} spec={INVENTORY_MANAGER} />
}
