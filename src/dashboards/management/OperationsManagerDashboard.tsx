import { Link } from 'react-router-dom'
import { ArrowRightLeft } from 'lucide-react'
import type { StaffProfile } from '../../api/profile'
import PendingPriceApprovals from '../../components/PendingPriceApprovals'
import StaffCheckIn from '../../components/StaffCheckIn'
import DashboardRenderer from '../shared/DashboardRenderer'
import { OPERATIONS_MANAGER } from '../shared/specs'

export default function OperationsManagerDashboard({
  profile,
}: {
  profile: StaffProfile
}) {
  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Link
          to="/dashboard/assignments"
          className="inline-flex items-center gap-2 rounded-lg bg-[var(--surface-sidebar)] px-4 py-2 text-[13px] font-semibold text-white"
        >
          <ArrowRightLeft size={16} />
          Assign staff to a location
        </Link>
      </div>
      <PendingPriceApprovals />
      <StaffCheckIn />
      <DashboardRenderer profile={profile} spec={OPERATIONS_MANAGER} />
    </div>
  )
}
