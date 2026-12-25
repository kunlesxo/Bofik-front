import { preloadSources, refreshSources } from '../data/useSources'
import { useEffect, useState } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  ChevronRight,
  CircleHelp,
  LogOut,
  Menu,
  ShieldCheck,
  X,
} from 'lucide-react'

import { logout } from '../auth/auth'
import { getMyStaffProfile, type StaffProfile } from '../api/profile'
import { canAccess, flatNav, navFor, titleFor } from '../roles/registry'
import ProfileMenu from './ProfileMenu'
import NavSearch from './NavSearch'
import NotificationBell from './NotificationBell'

export default function DashboardLayout() {
  const [profile, setProfile] = useState<StaffProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    let active = true

    async function loadProfile() {
      try {
        setLoading(true)
        setError('')

        const result = await getMyStaffProfile()

        // Never show one person's figures to the next one who signs in.
        refreshSources()
        // A role that may not read a source gets an instant refusal, not a wait.
        await preloadSources(['locations', 'products', 'balances', 'salesOrders', 'dailySales', 'notifications'])

        if (active) setProfile(result)
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to retrieve your staff profile.',
          )
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    void loadProfile()

    return () => {
      active = false
    }
  }, [])

  function handleLogout() {
    logout()

    navigate(
      profile?.portal === 'executive'
        ? '/executive/login'
        : '/staff/login',
      { replace: true },
    )
  }

  if (loading) {
    return (
      <div className="bf-splash" role="status">
        <div className="bf-splash-logo">
          <img src="/bnl.png" alt="BNL" />
        </div>
        <p>Preparing your Bofik workspace</p>
      </div>
    )
  }

  if (error || !profile) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f4f6f8] p-6">
        <div className="bf-pop w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-700">
            <ShieldCheck size={24} />
          </div>

          <h1 className="text-xl font-bold text-slate-900">
            Workspace unavailable
          </h1>

          <p className="mt-2 text-sm leading-6 text-slate-500">
            {error || 'Your staff profile could not be retrieved.'}
          </p>

          <div className="mt-6 flex gap-3">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="rounded-lg bg-[#123447] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#19485d]"
            >
              Try again
            </button>

            <button
              type="button"
              onClick={() => {
                logout()
                navigate('/staff/login', { replace: true })
              }}
              className="rounded-lg border border-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            >
              Sign out
            </button>
          </div>
        </div>
      </div>
    )
  }

  const isDirector = profile.primary_role === 'Owner / Director'
  const groups = navFor(profile.primary_role, profile.workplace)
  const pageTitle =
    location.pathname === '/dashboard'
      ? 'Overview'
      : titleFor(location.pathname)

  // Running index across groups, used to stagger the entrance.
  const groupStarts = groups.map((_, i) =>
    groups.slice(0, i).reduce((total, g) => total + g.items.length, 0),
  )

  return (
    <div className="bf-workspace min-h-screen bg-[#f4f6f8] text-slate-800">
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setSidebarOpen(false)}
          className="bf-fade fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-[2px] lg:hidden"
        />
      )}

      <aside
        className={`bf-sidebar fixed inset-y-0 left-0 z-50 flex w-[232px] flex-col bg-[#102b3b] text-white shadow-2xl shadow-slate-950/10 transition-transform duration-300 lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-[60px] shrink-0 items-center justify-between border-b border-white/[0.08] px-6">
          <div className="flex items-center gap-3">
            <img src="/bnl.png" alt="BNL" className="h-10 w-10 rounded-full bg-white p-0.5" />

            <div>
              <p className="text-[21px] font-extrabold tracking-[0.16em] text-white">
                BOFIK
              </p>
              <p className="mt-0.5 text-[9px] font-bold tracking-[0.32em] text-teal-300">
                BUSINESS CONTROL
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close sidebar"
            className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden"
          >
            <X size={19} />
          </button>
        </div>

        <div className="shrink-0 border-b border-white/[0.08] p-4">
          <p className="mb-2 px-1 text-[9px] font-bold tracking-[0.18em] text-slate-500">
            ACTIVE ORGANISATION
          </p>

          <div className="flex w-full items-center gap-3 p-1">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-[11px] font-black tracking-wide text-[#102b3b]">
              BD
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate text-[12px] font-semibold text-white">
                Bofik Distribution
              </p>
              <p className="mt-0.5 text-[10px] text-slate-400">
                {profile.department}
              </p>
            </div>

          </div>
        </div>

        {canAccess(profile.primary_role, '/dashboard/sales-terminal') && (
          <Link to="/dashboard/sales-terminal" className="bf-new-sale">+ New sale</Link>
        )}

        <nav className="min-h-0 flex-1 overflow-y-auto px-4 py-5">
          {groups.map((group, groupIndex) => (
            <div key={group.title} className="mb-7">
              <p className="mb-2.5 px-3 text-[9px] font-bold tracking-[0.2em] text-slate-500">
                {group.title}
              </p>

              <div className="space-y-1">
                {group.items.map((entry, itemIndex) => {
                  const Icon = entry.icon
                  const isActive =
                    entry.path === '/dashboard'
                      ? location.pathname === '/dashboard'
                      : location.pathname === entry.path ||
                        location.pathname.startsWith(`${entry.path}/`)

                  const navIndex = groupStarts[groupIndex] + itemIndex + 1

                  return (
                    <Link
                      key={entry.key}
                      to={entry.path}
                      data-active={isActive}
                      style={
                        { '--i': navIndex } as React.CSSProperties
                      }
                      onClick={() => setSidebarOpen(false)}
                      className={`bf-nav-link bf-slide-in group flex items-center gap-3 rounded-lg px-3 py-[10px] text-[12px] font-medium ${
                        isActive
                          ? 'bg-teal-400/10 text-white'
                          : 'text-slate-300 hover:bg-white/[0.07] hover:text-white'
                      }`}
                    >
                      <Icon
                        size={16}
                        strokeWidth={1.8}
                        className={`shrink-0 transition ${
                          isActive
                            ? 'text-teal-300'
                            : 'text-slate-400 group-hover:text-teal-300'
                        }`}
                      />

                      <span className="flex-1">{entry.label}</span>

                      <ChevronRight
                        size={13}
                        className={`transition group-hover:translate-x-0.5 ${
                          isActive
                            ? 'text-teal-300'
                            : 'text-transparent group-hover:text-slate-500'
                        }`}
                      />
                    </Link>
                  )
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="shrink-0 border-t border-white/[0.08] p-4">
          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-[12px] font-medium text-slate-400 transition hover:bg-red-400/10 hover:text-red-200"
          >
            <LogOut size={16} />
            Sign out
          </button>
        </div>
      </aside>

      <div className="min-h-screen lg:pl-[232px]">
        <header className="bf-topbar sticky top-0 z-30 flex h-[60px] items-center justify-between border-b border-slate-200/80 bg-white/95 px-5 backdrop-blur-xl sm:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation"
              className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 lg:hidden"
            >
              <Menu size={19} />
            </button>

            <div className="min-w-0">
              <p className="hidden text-[10px] font-medium tracking-wide text-slate-400 sm:block">
                BOFIK ECOSYSTEM
                <span className="mx-1.5 text-slate-300">/</span>
                {isDirector
                  ? 'EXECUTIVE OFFICE'
                  : profile.department.toUpperCase()}
              </p>

              <p
                key={pageTitle}
                className="bf-slide-in truncate text-[15px] font-bold text-[#173447]"
              >
                {pageTitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 sm:gap-5">
            <NavSearch items={flatNav(profile.primary_role, profile.workplace)} />

            <button
              type="button"
              aria-label="Help"
              className="hidden rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 sm:block"
            >
              <CircleHelp size={18} />
            </button>

            <NotificationBell />

            <div className="hidden h-8 w-px bg-slate-200 sm:block" />

            <ProfileMenu profile={profile} />
          </div>
        </header>

        <main className="bf-workspace-main mx-auto min-h-[calc(100vh-60px)] max-w-[1800px] px-5 py-7 sm:px-8 sm:py-9 xl:px-10">
          {/* keyed by path so every page change eases in */}
          <div key={location.pathname} className="bf-page">
            <Outlet context={profile} />
          </div>
        </main>
      </div>
    </div>
  )
}
