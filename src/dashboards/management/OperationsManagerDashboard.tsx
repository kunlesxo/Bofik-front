import type { StaffProfile } from '../../api/profile'
import { DEPARTMENTS } from '../config/departments'
import DepartmentDashboard from '../shared/DepartmentDashboard'

export default function OperationsManagerDashboard({
  profile,
}: {
  profile: StaffProfile
}) {
  return (
    <DepartmentDashboard
      profile={profile}
      department={DEPARTMENTS['operations']}
    />
  )
}
