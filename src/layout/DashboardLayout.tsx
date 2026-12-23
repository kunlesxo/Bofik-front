import { useEffect, useState } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  ChevronDown,
  ChevronRight,
  CircleHelp,
  LogOut,
  Menu,
  ShieldCheck,
  X,
} from 'lucide-react'

import { logout } from '../auth/auth'
import { getMyStaffProfile, type StaffProfile } from '../api/profile'
import { flatNav, navFor, titleFor } from '../roles/registry'
import { surfaceFor } from '../ui/surfaces'
import NavSearch from './NavSearch'
import NotificationBell from './NotificationBell'

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)

  if (parts.length === 0) return 'BO'

  return parts
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')
}

export default function DashboardLayout() {
  const [profile, setProfile] = useState<StaffProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [brandMenuOpen, setBrandMenuOpen] = useState(false)

  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    let active = true

    async function loadProfile() {
      try {
        setLoading(true)
        setError('')

        const result = await getMyStaffProfile()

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
      <div className="flex min-h-screen items-center justify-center bg-[var(--surface-bg)]">
        <div className="text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-2 border-slate-200 border-t-teal-700" />
          <p className="mt-4 text-sm font-medium text-slate-500">
            Preparing your Bofik workspace...
          </p>
        </div>
      </div>
    )
  }

  if (error || !profile) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--surface-bg)] p-6">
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
              className="rounded-lg bg-[var(--surface-primary)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[var(--surface-primary-hover)]"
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
  const displayName = profile.full_name || profile.email
  const initials = getInitials(displayName)
  const groups = navFor(profile.primary_role, profile.workplace)
  const surface = surfaceFor(profile.primary_role)
  const pageTitle =
    location.pathname === '/dashboard'
      ? 'Overview'
      : titleFor(location.pathname)

  // Running index across groups, used to stagger the entrance.
  const groupStarts = groups.map((_, i) =>
    groups.slice(0, i).reduce((total, g) => total + g.items.length, 0),
  )

  return (
    <div data-surface={surface} className="bf-workspace min-h-screen bg-[var(--surface-bg)] text-slate-800">

      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setSidebarOpen(false)}
          className="bf-fade fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-[2px] lg:hidden"
        />
      )}

      <aside
        className={`bf-sidebar fixed inset-y-0 left-0 z-50 flex w-[286px] flex-col bg-[var(--surface-sidebar)] text-white shadow-2xl shadow-slate-950/10 transition-transform duration-300 lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-[82px] shrink-0 items-center justify-between border-b border-white/[0.08] px-6">
          <div className="flex items-center gap-3">
            <div className="bf-live-dot flex h-10 w-10 items-center justify-center rounded-xl border border-teal-300/20 bg-teal-400/10 text-sm font-black tracking-tight text-[var(--surface-accent)]">
              B
            </div>

            <div>
              <p className="text-[21px] font-extrabold tracking-[0.16em] text-white">
                BOFIK
              </p>
              <p className="mt-0.5 text-[9px] font-bold tracking-[0.32em] text-[var(--surface-accent)]">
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

          <button
            type="button"
            onClick={() => setBrandMenuOpen((open) => !open)}
            className="flex w-full items-center gap-3 rounded-xl border border-white/10 bg-white/[0.06] p-3 text-left transition hover:bg-white/[0.1]"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-[11px] font-black tracking-wide text-[var(--surface-ink)]">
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

            <ChevronDown
              size={15}
              className={`shrink-0 text-slate-400 transition ${
                brandMenuOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {brandMenuOpen && (
            <div className="bf-pop mt-2 rounded-lg border border-white/10 bg-[#17394b] p-3">
              <p className="text-[11px] font-semibold text-white">
                Bofik Distribution
              </p>
              <p className="mt-1 text-[10px] leading-5 text-slate-400">
                This workspace is connected to the Bofik Distribution
                organisation. Additional organisation workspaces can be
                added when they are configured.
              </p>
            </div>
          )}
        </div>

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
                            ? 'text-[var(--surface-accent)]'
                            : 'text-slate-400 group-hover:text-[var(--surface-accent)]'
                        }`}
                      />

                      <span className="flex-1">{entry.label}</span>

                      <ChevronRight
                        size={13}
                        className={`transition group-hover:translate-x-0.5 ${
                          isActive
                            ? 'text-[var(--surface-accent)]'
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
          <div className="mb-3 flex items-center gap-3 rounded-xl bg-white/[0.05] p-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-teal-300/20 bg-teal-400/10 text-[11px] font-bold text-teal-200">
              {initials}
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate text-[11px] font-semibold text-white">
                {displayName}
              </p>
              <p className="truncate text-[10px] text-slate-400">
                {profile.primary_role || profile.job_title}
              </p>
            </div>
          </div>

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

      <div className="min-h-screen lg:pl-[286px]">
        <header className="bf-topbar sticky top-0 z-30 flex h-[76px] items-center justify-between border-b border-slate-200/80 bg-white/95 px-5 backdrop-blur-xl sm:px-8">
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
                className="bf-slide-in truncate text-[15px] font-bold text-[var(--surface-ink)]"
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

            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-teal-700/10 bg-[var(--surface-soft)] text-[11px] font-bold text-[var(--surface-accent-strong)]">
                {initials}
              </div>

              <div className="hidden min-w-0 md:block">
                <p className="max-w-[170px] truncate text-[11px] font-semibold text-slate-800">
                  {displayName}
                </p>
                <p className="max-w-[170px] truncate text-[10px] text-slate-400">
                  {profile.email}
                </p>
              </div>
            </div>
          </div>
        </header>

        <main className="bf-workspace-main mx-auto min-h-[calc(100vh-76px)] max-w-[1800px] px-5 py-7 sm:px-8 sm:py-9 xl:px-10">
          {/* keyed by path so every page change eases in */}
          <div key={location.pathname} className="bf-page">
            <Outlet context={profile} />
          </div>
        </main>
      </div>
    </div>
  )
}
