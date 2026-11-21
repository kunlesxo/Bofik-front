import { Link, Navigate, useOutletContext } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import type { StaffProfile } from '../api/profile'
import BranchNetwork from '../dashboards/executive/BranchNetwork'

export default function BranchNetworkPage() {
  const profile = useOutletContext<StaffProfile>()

  if (profile.primary_role !== 'Owner / Director') {
    return <Navigate to="/dashboard" replace />
  }

  return (
    <div className="space-y-6">
      <Link
        to="/dashboard"
        className="inline-flex items-center gap-2 text-sm font-semibold text-slate-500 transition hover:text-teal-700"
      >
        <ArrowLeft size={16} />
        Back to Executive Overview
      </Link>

      <BranchNetwork />
    </div>
  )
}