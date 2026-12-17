import type { ReactNode } from 'react'
import { useLocation, useOutletContext } from 'react-router-dom'

import type { StaffProfile } from '../api/profile'
import NotAvailable from './NotAvailable'
import { canAccess } from './registry'

// Wraps a page so it only renders for roles that have it in their
// sidenav. The backend still enforces the real permissions.
export default function AccessGate({ children }: { children: ReactNode }) {
  const profile = useOutletContext<StaffProfile>()
  const { pathname } = useLocation()

  return canAccess(profile.primary_role, pathname, profile.workplace) ? (
    <>{children}</>
  ) : (
    <NotAvailable />
  )
}
