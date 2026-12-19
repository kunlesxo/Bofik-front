import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CornerDownLeft, Search } from 'lucide-react'

import type { NavItem } from '../roles/registry'

// Jump to any page in your own sidenav. Press "/" to focus it.
export default function NavSearch({ items }: { items: NavItem[] }) {
  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const navigate = useNavigate()

  const results = useMemo(() => {
    const needle = query.trim().toLowerCase()

    if (!needle) return []

    return items
      .filter((entry) => entry.label.toLowerCase().includes(needle))
      .slice(0, 6)
  }, [items, query])

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null
      const typing =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.isContentEditable

      if (event.key === '/' && !typing) {
        event.preventDefault()
        inputRef.current?.focus()
      }
    }

    window.addEventListener('keydown', onKey)

    return () => window.removeEventListener('keydown', onKey)
  }, [])

  function go(path: string) {
    navigate(path)
    setQuery('')
    setOpen(false)
    inputRef.current?.blur()
  }

  return (
    <div className="relative hidden w-[240px] xl:block">
      <div className="flex h-9 items-center gap-2.5 rounded-lg border border-slate-200 bg-slate-50/70 px-3 transition focus-within:border-teal-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-teal-500/10">
        <Search size={15} className="text-slate-400" />

        <input
          ref={inputRef}
          value={query}
          placeholder="Search the workspace"
          onChange={(event) => {
            setQuery(event.target.value)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && results[0]) go(results[0].path)
            if (event.key === 'Escape') {
              setQuery('')
              inputRef.current?.blur()
            }
          }}
          className="w-full bg-transparent text-[11px] text-slate-700 outline-none placeholder:text-slate-400"
        />

        <span className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[9px] text-slate-400">
          /
        </span>
      </div>

      {open && query.trim() && (
        <div className="bf-pop absolute left-0 right-0 top-11 z-50 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl shadow-slate-900/10">
          {results.length === 0 ? (
            <p className="px-4 py-3 text-[11px] text-slate-400">
              Nothing matches “{query.trim()}”.
            </p>
          ) : (
            results.map((entry, index) => {
              const Icon = entry.icon

              return (
                <button
                  key={entry.key}
                  type="button"
                  // mouse-down so it fires before the input loses focus
                  onMouseDown={(event) => {
                    event.preventDefault()
                    go(entry.path)
                  }}
                  className="flex w-full items-center gap-3 px-4 py-2.5 text-left text-[12px] text-slate-700 transition hover:bg-teal-50"
                >
                  <Icon size={15} className="text-teal-700" />
                  <span className="flex-1 font-medium">{entry.label}</span>
                  {index === 0 && (
                    <CornerDownLeft size={12} className="text-slate-300" />
                  )}
                </button>
              )
            })
          )}
        </div>
      )}
    </div>
  )
}
