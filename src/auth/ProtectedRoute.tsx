import { Navigate, Outlet } from 'react-router-dom'

export default function ProtectedRoute() {
  const accessToken =
    localStorage.getItem('bofik_access') ||
    sessionStorage.getItem('bofik_access')

  return accessToken
    ? <Outlet />
    : <Navigate to="/login" replace />
}