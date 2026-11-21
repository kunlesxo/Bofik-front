
import { useEffect, useState } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  Activity,
  BarChart3,
  Bell,
  Boxes,
  Building2,
  Package,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  ClipboardList,
  CreditCard,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Search,
  ShieldCheck,
  ShoppingCart,
  Truck,
  Users,
  Wallet,
  Warehouse,
  X,
  type LucideIcon,
} from 'lucide-react'

import { logout } from '../auth/auth'
import { getMyStaffProfile, type StaffProfile } from '../api/profile'

type NavigationItem = {
  label: string
  icon: LucideIcon
  section: string
  path?: string
}

type NavigationGroup = {
  title: string
  items: NavigationItem[]
}

const executiveNavigation: NavigationGroup[] = [
  {
    title: 'EXECUTIVE',
    items: [
      {
        label: 'Executive overview',
        icon: LayoutDashboard,
        section: 'executive-overview',
        path: '/dashboard',
      },
      {
        label: 'Business performance',
        icon: BarChart3,
        section: 'business-performance',
      },
    ],
  },
  {
    title: 'BUSINESS OPERATIONS',
    items: [
      {
        label: 'Sales & orders',
        icon: ShoppingCart,
        section: 'sales-orders',
      },
      {
        label: 'Products',
        icon: Package,
        section: 'products',
        path: '/dashboard/products',
      },
      {
        label: 'Inventory',
        icon: Boxes,
        section: 'inventory',
        path: '/dashboard/inventory',
      },
      {
        label: 'Warehouses',
        icon: Warehouse,
        section: 'warehouses',
      },
      {
        label: 'Branches',
        icon: Building2,
        section: 'branches',
        path: '/dashboard/branches',
      },
      {
        label: 'Merchants',
        icon: Users,
        section: 'merchants',
      },
      {
        label: 'Procurement',
        icon: ClipboardList,
        section: 'procurement',
      },
      {
        label: 'Deliveries',
        icon: Truck,
        section: 'deliveries',
      },
    ],
  },
  {
    title: 'FINANCIAL CONTROL',
    items: [
      {
        label: 'Payments',
        icon: CreditCard,
        section: 'payments',
      },
      {
        label: 'Accounting',
        icon: Wallet,
        section: 'accounting',
      },
      {
        label: 'Financial reports',
        icon: FileText,
        section: 'financial-reports',
      },
    ],
  },
  {
    title: 'PEOPLE & GOVERNANCE',
    items: [
      {
        label: 'Staff & departments',
        icon: ShieldCheck,
        section: 'staff',
        path: '/dashboard/staff',
      },
      {
        label: 'Activity & handovers',
        icon: Activity,
        section: 'activity',
      },
      {
        label: 'Notifications',
        icon: Bell,
        section: 'notifications',
      },
    ],
  },
]

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean)

  if (parts.length === 0) return 'BO'

  return parts
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('')
}

function getPageTitle(pathname: string, isDirector: boolean) {
  if (pathname.startsWith('/dashboard/inventory')) {
    return 'Inventory Management'
  }

  if (pathname === '/dashboard/staff') {
    return 'Staff Management'
  }

  if (pathname === '/dashboard/branches') {
    return 'Branch Network'
  }

  if (pathname === '/dashboard/products') {
    return 'Product Catalogue'
  }

  if (pathname === '/dashboard') {
    return isDirector ? 'Executive workspace' : 'Bofik workspace'
  }

  return isDirector ? 'Executive workspace' : 'Bofik workspace'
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

        if (active) {
          setProfile(result)
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : 'Unable to retrieve your staff profile.',
          )
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    void loadProfile()

    return () => {
      active = false
    }
  }, [])

  function handleLogout() {
    logout()

    const loginPath =
      profile?.portal === 'executive'
        ? '/executive/login'
        : '/staff/login'

    navigate(loginPath, { replace: true })
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f4f6f8]">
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
      <div className="flex min-h-screen items-center justify-center bg-[#f4f6f8] p-6">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-700">
            <ShieldCheck size={24} />
          </div>

          <h1 className="text-xl font-bold text-slate-900">
            Workspace unavailable
          </h1>

          <p className="mt-2 text-sm leading-6 text-slate-500">
            {error || 'Your staff profile could not be retrieved.'}
          </p>

          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-6 rounded-lg bg-[#123447] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#19485d]"
          >
            Try again
          </button>
        </div>
      </div>
    )
  }

  const isDirector = profile.primary_role === 'Owner / Director'
  const displayName = profile.full_name || profile.email
  const initials = getInitials(displayName)
  const pageTitle = getPageTitle(location.pathname, isDirector)

  return (
    <div className="min-h-screen bg-[#f4f6f8] text-slate-800">
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-[2px] lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[286px] flex-col bg-[#102b3b] text-white shadow-2xl shadow-slate-950/10 transition-transform duration-300 lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-[82px] shrink-0 items-center justify-between border-b border-white/[0.08] px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-teal-300/20 bg-teal-400/10 text-sm font-black tracking-tight text-teal-300">
              B
            </div>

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

          <button
            type="button"
            onClick={() => setBrandMenuOpen((open) => !open)}
            className="flex w-full items-center gap-3 rounded-xl border border-white/10 bg-white/[0.06] p-3 text-left transition hover:bg-white/[0.1]"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-[11px] font-black tracking-wide text-[#102b3b]">
              BD
            </div>

            <div className="min-w-0 flex-1">
              <p className="truncate text-[12px] font-semibold text-white">
                Bofik Distribution
              </p>
              <p className="mt-0.5 text-[10px] text-slate-400">
                Main organisation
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
            <div className="mt-2 rounded-lg border border-white/10 bg-[#17394b] p-3">
              <p className="text-[11px] font-semibold text-white">
                Bofik Distribution
              </p>
              <p className="mt-1 text-[10px] leading-5 text-slate-400">
                This workspace is currently connected to the Bofik Distribution
                organisation. Additional organisation workspaces can be added
                when they are configured.
              </p>
            </div>
          )}
        </div>

        <nav className="min-h-0 flex-1 overflow-y-auto px-4 py-5">
          {executiveNavigation.map((group) => (
            <div key={group.title} className="mb-7">
              <p className="mb-2.5 px-3 text-[9px] font-bold tracking-[0.2em] text-slate-500">
                {group.title}
              </p>

              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon

                  const destination =
                    item.path || `/dashboard#${item.section}`

                  const isActive =
                    item.path === '/dashboard'
                      ? location.pathname === '/dashboard'
                      : item.path
                        ? location.pathname === item.path ||
                          location.pathname.startsWith(`${item.path}/`)
                        : location.hash === `#${item.section}`

                  return (
                    <Link
                      key={item.section}
                      to={destination}
                      onClick={() => setSidebarOpen(false)}
                      className={`group flex items-center gap-3 rounded-lg px-3 py-[10px] text-[12px] font-medium transition ${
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

                      <span className="flex-1">{item.label}</span>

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
        <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between border-b border-slate-200/80 bg-white/95 px-5 backdrop-blur-xl sm:px-8">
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
                {isDirector ? 'EXECUTIVE OFFICE' : 'STAFF WORKSPACE'}
              </p>

              <p className="truncate text-[15px] font-bold text-[#173447]">
                {pageTitle}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 sm:gap-5">
            <div className="hidden h-9 w-[230px] items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50/70 px-3 xl:flex">
              <Search size={15} className="text-slate-400" />
              <input
                placeholder="Search the workspace"
                className="w-full bg-transparent text-[11px] text-slate-700 outline-none placeholder:text-slate-400"
              />
              <span className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[9px] text-slate-400">
                /
              </span>
            </div>

            <button
              type="button"
              aria-label="Help"
              className="hidden rounded-lg p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 sm:block"
            >
              <CircleHelp size={18} />
            </button>

            <button
              type="button"
              aria-label="Notifications"
              onClick={() => {
                document.getElementById('notifications')?.scrollIntoView({
                  behavior: 'smooth',
                  block: 'start',
                })
              }}
              className="relative rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
            >
              <Bell size={18} />
            </button>

            <div className="hidden h-8 w-px bg-slate-200 sm:block" />

            <div className="flex min-w-0 items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-teal-700/10 bg-[#e7f2f0] text-[11px] font-bold text-[#126b65]">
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

              <ChevronDown size={14} className="hidden text-slate-400 md:block" />
            </div>
          </div>
        </header>

        <main className="mx-auto min-h-[calc(100vh-76px)] max-w-[1800px] px-5 py-7 sm:px-8 sm:py-9 xl:px-10">
          <Outlet context={profile} />
        </main>
      </div>
    </div>
  )
}
