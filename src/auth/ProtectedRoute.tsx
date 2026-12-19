import { Navigate, Outlet } from 'react-router-dom'

import { getAccessToken, getLoginPath } from './tokens'

export default function ProtectedRoute() {
  return getAccessToken()
    ? <Outlet />
    : <Navigate to={getLoginPath()} replace />
}
