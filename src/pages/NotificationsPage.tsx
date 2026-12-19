import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Activity,
  Boxes,
  CheckCheck,
  MapPin,
  Package,
  ShieldAlert,
  Users,
  type LucideIcon,
} from 'lucide-react'

import {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  type AppNotification,
  type NotificationCategory,
} from '../api/notifications'
import { timeAgo } from '../ui/format'
import { EmptyNote, PageHeader, Skeleton } from '../ui/kit'
import { stagger } from '../ui/stagger'

const PAGE_SIZE = 20
const POLL_MS = 30_000

type Filter = 'ALL' | NotificationCategory

const CATEGORY: Record<
  NotificationCategory,
  { label: string; icon: LucideIcon; chip: string }
> = {
  PRODUCTS: { label: 'Products', icon: Package, chip: 'bg-amber-50 text-amber-700' },
  STAFF: { label: 'Staff', icon: Users, chip: 'bg-violet-50 text-violet-700' },
  LOCATIONS: { label: 'Locations', icon: MapPin, chip: 'bg-sky-50 text-sky-700' },
  INVENTORY: { label: 'Inventory', icon: Boxes, chip: 'bg-teal-50 text-teal-700' },
  SECURITY: { label: 'Security', icon: ShieldAlert, chip: 'bg-rose-50 text-rose-700' },
}

const SEVERITY_BAR = {
  INFO: 'bg-sky-400',
  IMPORTANT: 'bg-amber-400',
  CRITICAL: 'bg-rose-500',
}

const FILTERS: Filter[] = [
  'ALL',
  'PRODUCTS',
  'STAFF',
  'LOCATIONS',
  'INVENTORY',
  'SECURITY',
]

export default function NotificationsPage() {
  const [filter, setFilter] = useState<Filter>('ALL')
  const [unreadOnly, setUnreadOnly] = useState(false)
  const [items, setItems] = useState<AppNotification[]>([])
  const [total, setTotal] = useState(0)
  const [unread, setUnread] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  // The poller reads the latest filters without re-subscribing.
  const latest = useRef({ filter, unreadOnly })

  useEffect(() => {
    latest.current = { filter, unreadOnly }
  }, [filter, unreadOnly])

  const fetchPage = useCallback(
    async (
      next: { filter: Filter; unreadOnly: boolean },
      offset: number,
    ) => {
      try {
        const data = await listNotifications({
          category: next.filter === 'ALL' ? undefined : next.filter,
          unread: next.unreadOnly,
          limit: PAGE_SIZE,
          offset,
        })

        setItems((current) =>
          offset === 0 ? data.results : [...current, ...data.results],
        )
        setTotal(data.count)
        setUnread(data.unread_count)
        setError('')
      } catch {
        setError('Unable to load notifications.')
      } finally {
        setLoading(false)
        setBusy(false)
      }
    },
    [],
  )

  useEffect(() => {
    // first load on the next tick, then a quiet refresh every 30s
    const first = window.setTimeout(() => {
      void fetchPage({ filter: 'ALL', unreadOnly: false }, 0)
    }, 0)

    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void fetchPage(latest.current, 0)
      }
    }, POLL_MS)

    return () => {
      window.clearTimeout(first)
      window.clearInterval(timer)
    }
  }, [fetchPage])

  function change(next: { filter: Filter; unreadOnly: boolean }) {
    setFilter(next.filter)
    setUnreadOnly(next.unreadOnly)
    setLoading(true)
    void fetchPage(next, 0)
  }

  async function open(note: AppNotification) {
    if (note.is_read) return

    // optimistic: it reads as read straight away
    setItems((current) =>
      current.map((n) =>
        n.id === note.id ? { ...n, is_read: true } : n,
      ),
    )
    setUnread((value) => Math.max(0, value - 1))

    try {
      await markNotificationRead(note.id)
    } catch {
      void fetchPage({ filter, unreadOnly }, 0)
    }
  }

  async function readAll() {
    setBusy(true)

    try {
      await markAllNotificationsRead(
        filter === 'ALL' ? undefined : filter,
      )
    } finally {
      await fetchPage({ filter, unreadOnly }, 0)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="PEOPLE & GOVERNANCE"
        title="Notifications"
        subtitle="Changes made anywhere in Bofik that need your eyes: price changes, staff actions, stock transfers and security events."
        action={
          <button
            type="button"
            onClick={readAll}
            disabled={busy || unread === 0}
            className="bf-press inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-[12px] font-semibold text-slate-700 transition hover:border-teal-300 hover:text-teal-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <CheckCheck size={15} />
            Mark all read
          </button>
        }
      />

      <div className="bf-rise flex flex-wrap items-center gap-2">
        {FILTERS.map((entry) => {
          const active = filter === entry

          return (
            <button
              key={entry}
              type="button"
              onClick={() => change({ filter: entry, unreadOnly })}
              className={`bf-press rounded-full border px-3.5 py-1.5 text-[11px] font-semibold transition ${
                active
                  ? 'border-[var(--surface-sidebar)] bg-[var(--surface-sidebar)] text-white'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-teal-300'
              }`}
            >
              {entry === 'ALL' ? 'All' : CATEGORY[entry].label}
            </button>
          )
        })}

        <label className="ml-auto flex cursor-pointer items-center gap-2 text-[11px] font-medium text-slate-500">
          <input
            type="checkbox"
            checked={unreadOnly}
            onChange={(event) =>
              change({ filter, unreadOnly: event.target.checked })
            }
            className="h-3.5 w-3.5 accent-teal-600"
          />
          Unread only
          {unread > 0 && (
            <span className="rounded-full bg-rose-500 px-1.5 py-0.5 text-[9px] font-bold text-white">
              {unread}
            </span>
          )}
        </label>
      </div>

      {error && (
        <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {loading ? (
        <div className="space-y-3">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-[84px] w-full rounded-2xl" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyNote
          text={
            unreadOnly
              ? 'You are all caught up. Nothing unread.'
              : 'No notifications yet. Actions across Bofik will appear here as they happen.'
          }
        />
      ) : (
        <ul className="space-y-3">
          {items.map((note, index) => {
            const meta = CATEGORY[note.category]
            const Icon = meta?.icon ?? Activity

            return (
              <li
                key={note.id}
                style={stagger(Math.min(index, 10))}
                className="bf-rise"
              >
                <button
                  type="button"
                  onClick={() => open(note)}
                  className={`bf-lift group relative flex w-full items-start gap-4 overflow-hidden rounded-2xl border bg-white p-4 pl-5 text-left shadow-sm ${
                    note.is_read
                      ? 'border-slate-200/80'
                      : 'border-teal-200/70'
                  }`}
                >
                  <span
                    className={`absolute inset-y-0 left-0 w-1 ${SEVERITY_BAR[note.severity]} ${
                      note.is_read ? 'opacity-30' : ''
                    }`}
                  />

                  <span
                    className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      meta?.chip ?? 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    <Icon size={18} strokeWidth={1.8} />
                  </span>

                  <span className="min-w-0 flex-1">
                    <span className="flex items-start justify-between gap-3">
                      <span
                        className={`text-[13px] ${
                          note.is_read
                            ? 'font-medium text-slate-500'
                            : 'font-bold text-[var(--surface-ink)]'
                        }`}
                      >
                        {note.title}
                      </span>

                      <span className="flex shrink-0 items-center gap-2 text-[10px] text-slate-400">
                        {!note.is_read && (
                          <span className="bf-live-dot h-2 w-2 rounded-full bg-teal-500" />
                        )}
                        {timeAgo(note.created_at)}
                      </span>
                    </span>

                    <span className="mt-1 block text-[12px] leading-5 text-slate-500">
                      {note.message}
                    </span>

                    <span className="mt-2 flex flex-wrap items-center gap-2 text-[10px] text-slate-400">
                      <span
                        className={`rounded-full px-2 py-0.5 font-semibold ${
                          meta?.chip ?? 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {meta?.label ?? note.category}
                      </span>
                      {note.severity !== 'INFO' && (
                        <span className="font-semibold uppercase tracking-wide">
                          {note.severity.toLowerCase()}
                        </span>
                      )}
                      {note.actor_name && <span>by {note.actor_name}</span>}
                    </span>
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}

      {!loading && items.length < total && (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => {
              setBusy(true)
              void fetchPage({ filter, unreadOnly }, items.length)
            }}
            disabled={busy}
            className="bf-press rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-[12px] font-semibold text-slate-700 transition hover:border-teal-300 disabled:opacity-60"
          >
            {busy ? 'Loading...' : `Load more (${total - items.length} left)`}
          </button>
        </div>
      )}
    </div>
  )
}
