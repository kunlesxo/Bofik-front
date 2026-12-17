import type { StaffProfile } from '../../api/profile'
import { DEPARTMENTS } from '../config/departments'
import DepartmentDashboard from '../shared/DepartmentDashboard'

export default function FinanceManagerDashboard({
  profile,
}: {
  profile: StaffProfile
}) {
  return (
    <DepartmentDashboard profile={profile} department={DEPARTMENTS['finance']} />
  )
}
