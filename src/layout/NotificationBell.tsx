import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Bell } from 'lucide-react'

import { getUnreadCount } from '../api/notifications'

const POLL_MS = 30_000

// Unread count in the header. Refreshes every 30 seconds and whenever
// you move to another page (so it clears after you read things).
export default function NotificationBell() {
  const [count, setCount] = useState(0)
  const { pathname } = useLocation()

  useEffect(() => {
    let alive = true

    function refresh() {
      getUnreadCount()
        .then((value) => {
          if (alive) setCount(value)
        })
        .catch(() => undefined)
    }

    refresh()

    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') refresh()
    }, POLL_MS)

    return () => {
      alive = false
      window.clearInterval(timer)
    }
  }, [pathname])

  return (
    <Link
      to="/dashboard/notifications"
      aria-label={
        count > 0 ? `Notifications, ${count} unread` : 'Notifications'
      }
      className="bf-press relative rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800"
    >
      <Bell size={18} />

      {count > 0 && (
        <span
          key={count}
          className="bf-pop absolute -right-0.5 -top-0.5 flex h-[17px] min-w-[17px] items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white ring-2 ring-white"
        >
          {count > 99 ? '99+' : count}
        </span>
      )}
    </Link>
  )
}
