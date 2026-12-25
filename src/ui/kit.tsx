import {
  useEffect,
  useId,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Check,
  CircleDashed,
  Inbox,
  type LucideIcon,
} from 'lucide-react'

import AnimatedNumber from './AnimatedNumber'
import { formatNumber, timeAgo } from './format'
import { stagger } from './stagger'
import { TONES, type Tone } from './tones'

// ------------------------------------------------------------
// Panel
// ------------------------------------------------------------

interface PanelProps {
  title?: string
  subtitle?: string
  action?: ReactNode
  children: ReactNode
  index?: number
  className?: string
}

export function Panel({
  title,
  subtitle,
  action,
  children,
  index = 0,
  className = '',
}: PanelProps) {
  return (
    <section
      style={stagger(index)}
      className={`bf-panel bf-rise rounded-xl border border-slate-200 bg-white p-5 shadow-[0_1px_2px_rgb(15_23_42/4%)] transition-shadow duration-200 hover:shadow-[0_4px_16px_rgb(15_23_42/6%)] ${className}`}
    >
      {(title || action) && (
        <div className="mb-4 flex items-start justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="min-w-0">
            {title && (
              <h2 className="text-[14px] font-semibold tracking-tight text-[#102b3b]">
                {title}
              </h2>
            )}
            {subtitle && (
              <p className="mt-0.5 text-[11px] leading-5 text-slate-400">
                {subtitle}
              </p>
            )}
          </div>
          {action}
        </div>
      )}

      {children}
    </section>
  )
}

// ------------------------------------------------------------
// Badge
// ------------------------------------------------------------

export function Badge({
  tone = 'slate',
  children,
}: {
  tone?: Tone
  children: ReactNode
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-semibold ring-1 ring-inset ring-black/5 ${TONES[tone].chip}`}
    >
      {children}
    </span>
  )
}

// ------------------------------------------------------------
// Skeleton
// ------------------------------------------------------------

export function Skeleton({
  className = '',
  style,
}: {
  className?: string
  style?: CSSProperties
}) {
  return <div style={style} className={`bf-skeleton ${className}`} />
}

// ------------------------------------------------------------
// Stat card
// ------------------------------------------------------------

interface StatCardProps {
  label: string
  value: number | null
  icon: LucideIcon
  tone?: Tone
  hint?: string
  awaiting?: string
  loading?: boolean
  format?: (value: number) => string
  index?: number
  // Real values, oldest first. The wave is drawn from them. Without them it is decoration only.
  trend?: number[]
}

const WAVE_W = 240
const WAVE_H = 56
const DECORATIVE_WAVE = 'M0 38 C30 18 60 18 90 34 S150 50 180 30 S220 14 240 26'

// One smooth line through the points: a cubic curve between each pair.
function wavePath(values: number[]): string {
  const min = Math.min(...values)
  const max = Math.max(...values)
  const span = max - min || 1
  const points = values.map((value, i) => ({
    x: (i / (values.length - 1)) * WAVE_W,
    y: WAVE_H - 6 - ((value - min) / span) * (WAVE_H - 12),
  }))

  let d = `M${points[0].x} ${points[0].y}`
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1]
    const cur = points[i]
    const mid = (prev.x + cur.x) / 2
    d += ` C${mid} ${prev.y} ${mid} ${cur.y} ${cur.x} ${cur.y}`
  }
  return d
}

export function StatCard({
  label,
  value,
  icon: Icon,
  tone = 'teal',
  hint,
  awaiting,
  loading,
  format,
  index = 0,
  trend,
}: StatCardProps) {
  const style = TONES[tone]
  const gradientId = useId()
  const line = trend && trend.length > 1 ? wavePath(trend) : DECORATIVE_WAVE
  const area = `${line} L${WAVE_W} ${WAVE_H} L0 ${WAVE_H} Z`

  return (
    <div
      style={stagger(index)}
      className="bf-stat-card bf-rise flex min-h-[104px] flex-col justify-between overflow-hidden rounded-xl border border-slate-200 bg-white p-4 sm:p-5"
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-[13px] font-medium text-slate-500">{label}</p>

        <span
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${style.chip}`}
        >
          <Icon size={16} strokeWidth={1.9} />
        </span>
      </div>

      <div className="mt-3">
        {loading ? (
          <Skeleton className="h-7 w-24" />
        ) : value === null ? (
          <p className="text-2xl font-semibold text-slate-300">—</p>
        ) : (
          <p className="text-2xl font-semibold tabular-nums tracking-tight text-[var(--surface-ink)]">
            <AnimatedNumber value={value} format={format} />
          </p>
        )}

        <p className="mt-1 text-[12px] leading-5 text-slate-500">
          {awaiting && value === null ? `Awaiting ${awaiting} module` : hint}
        </p>
      </div>

      <svg
        aria-hidden="true"
        viewBox={`0 0 ${WAVE_W} ${WAVE_H}`}
        preserveAspectRatio="none"
        className="pointer-events-none mt-3 block h-12 w-full"
      >
        <defs>
          <linearGradient id={gradientId} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor={style.stroke} stopOpacity="0.16" />
            <stop offset="100%" stopColor={style.stroke} stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={area} fill={`url(#${gradientId})`} />
        <path
          d={line}
          fill="none"
          stroke={style.stroke}
          strokeWidth="2"
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </div>
  )
}

// ------------------------------------------------------------
// Ring gauge
// ------------------------------------------------------------

export function Ring({
  percent,
  tone = 'teal',
  size = 96,
  label,
  sublabel,
}: {
  percent: number
  tone?: Tone
  size?: number
  label: string
  sublabel?: string
}) {
  const [filled, setFilled] = useState(false)

  useEffect(() => {
    const frame = requestAnimationFrame(() => setFilled(true))

    return () => cancelAnimationFrame(frame)
  }, [])

  const stroke = 10
  const radius = (size - stroke) / 2
  const circumference = 2 * Math.PI * radius
  const clamped = Math.max(0, Math.min(100, percent))
  const offset = filled
    ? circumference * (1 - clamped / 100)
    : circumference

  return (
    <div className="flex flex-col items-center">
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="#eef2f6"
            strokeWidth={stroke}
          />
          <circle
            className="bf-ring-arc"
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={TONES[tone].stroke}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={offset}
          />
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xl font-extrabold text-[#102b3b]">
            {label}
          </span>
          {sublabel && (
            <span className="text-[10px] text-slate-400">{sublabel}</span>
          )}
        </div>
      </div>
    </div>
  )
}

// ------------------------------------------------------------
// Horizontal bars
// ------------------------------------------------------------

export interface BarRow {
  label: string
  value: number
  hint?: string
}

export function BarRows({
  rows,
  tone = 'teal',
  format = formatNumber,
  empty = 'Nothing to show yet.',
}: {
  rows: BarRow[]
  tone?: Tone
  format?: (value: number) => string
  empty?: string
}) {
  if (rows.length === 0) {
    return <EmptyNote text={empty} />
  }

  const max = Math.max(...rows.map((row) => row.value), 1)

  // Short labels (days of the week) read best as a compact column chart.
  if (rows.length <= 8 && rows.every((row) => row.label.length <= 3)) {
    const total = rows.reduce((sum, row) => sum + row.value, 0)
    const best = rows.reduce((a, b) => (b.value > a.value ? b : a))
    return (
      <div>
        <p className="text-xl font-semibold text-slate-900">{format(total)}</p>
        <p className="text-xs text-slate-500">{total > 0 ? `Best day ${best.label}: ${format(best.value)}` : 'No activity in this period'}</p>
        <div className="mt-3 flex h-28 items-end gap-2">
          {rows.map((row) => (
            <div key={row.label} title={`${row.label}: ${format(row.value)}`} className="flex h-full flex-1 flex-col items-center justify-end">
              <div className={`w-full max-w-9 rounded-t ${TONES[tone].solid}`} style={{ height: `${Math.max(2, (row.value / max) * 82)}%` }} />
              <span className="mt-1 text-[11px] text-slate-500">{row.label}</span>
            </div>
          ))}
        </div>
      </div>
    )
  }

  return (
    <ul className="space-y-2.5">
      {rows.map((row, index) => (
        <li key={row.label} style={stagger(index)} className="bf-fade">
          <div className="mb-1.5 flex items-baseline justify-between gap-3">
            <span className="truncate text-[12px] font-semibold text-slate-700">
              {row.label}
            </span>
            <span className="shrink-0 text-[12px] font-bold text-[#102b3b]">
              {format(row.value)}
            </span>
          </div>

          <div className="h-2 overflow-hidden rounded-full bg-slate-100">
            <div
              style={{
                ...stagger(index),
                width: `${Math.max(3, (row.value / max) * 100)}%`,
              }}
              className={`bf-bar h-full rounded-full ${TONES[tone].solid}`}
            />
          </div>

          {row.hint && (
            <p className="mt-1 text-[10px] text-slate-400">{row.hint}</p>
          )}
        </li>
      ))}
    </ul>
  )
}

// ------------------------------------------------------------
// Empty note and "awaiting module" placeholder
// ------------------------------------------------------------

export function EmptyNote({ text }: { text: string }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/60 px-4 py-8 text-center">
      <Inbox size={22} className="text-slate-300" />
      <p className="mt-2 max-w-xs text-[12px] leading-5 text-slate-400">
        {text}
      </p>
    </div>
  )
}

type AwaitingShape = 'columns' | 'line' | 'rows' | 'ring'

const COLUMN_HEIGHTS = [38, 62, 48, 80, 56, 92, 70]

export function Awaiting({
  title,
  subtitle,
  module,
  shape = 'columns',
  index = 0,
}: {
  title: string
  subtitle?: string
  module: string
  shape?: AwaitingShape
  index?: number
}) {
  return (
    <Panel title={title} subtitle={subtitle} index={index}>
      <div className="relative">
        <div className="pointer-events-none select-none opacity-70">
          {shape === 'columns' && (
            <div className="flex h-32 items-end gap-2.5">
              {COLUMN_HEIGHTS.map((height, i) => (
                <div
                  key={i}
                  style={{ ...stagger(i), height: `${height}%` }}
                  className="bf-column bf-skeleton flex-1 rounded-t-md"
                />
              ))}
            </div>
          )}

          {shape === 'line' && (
            <svg viewBox="0 0 300 100" className="h-32 w-full">
              <path
                className="bf-flow"
                d="M0 78 C 30 70, 50 40, 80 48 S 130 80, 160 56 S 220 14, 300 30"
                fill="none"
                stroke="#cbd5e1"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            </svg>
          )}

          {shape === 'rows' && (
            <div className="space-y-3">
              {[92, 74, 84, 58].map((width, i) => (
                <Skeleton
                  key={i}
                  className="h-4"
                  style={{ width: `${width}%` }}
                />
              ))}
            </div>
          )}

          {shape === 'ring' && (
            <div className="flex h-32 items-center justify-center">
              <div className="bf-skeleton h-24 w-24 rounded-full" />
            </div>
          )}
        </div>

        <div className="absolute inset-0 flex items-center justify-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white/95 px-3.5 py-1.5 text-[11px] font-semibold text-slate-500 shadow-sm">
            <CircleDashed size={13} className="text-teal-600" />
            Goes live with the {module} module
          </span>
        </div>
      </div>
    </Panel>
  )
}

// ------------------------------------------------------------
// Hero banner
// ------------------------------------------------------------

export function HeroBanner({
  eyebrow,
  title,
  subtitle,
  icon: Icon,
  actions,
  chips,
}: {
  eyebrow: string
  title: string
  subtitle: string
  icon: LucideIcon
  actions?: { label: string; path: string }[]
  chips?: string[]
}) {
  return (
    <section className="bf-hero bf-pop relative overflow-hidden rounded-3xl p-7 text-white shadow-xl shadow-slate-900/10 sm:p-9">
      <div className="bf-drift pointer-events-none absolute -right-10 -top-14 h-56 w-56 rounded-full bg-teal-300/10 blur-3xl" />
      <div className="bf-float pointer-events-none absolute bottom-6 right-8 hidden text-white/10 sm:block">
        <Icon size={120} strokeWidth={1} />
      </div>

      <div className="relative max-w-2xl">
        <p className="bf-slide-in text-[10px] font-bold tracking-[0.28em] text-teal-300">
          {eyebrow}
        </p>

        <h1
          style={stagger(1)}
          className="bf-rise mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl"
        >
          {title}
        </h1>

        <p
          style={stagger(2)}
          className="bf-rise mt-3 max-w-xl text-[13px] leading-6 text-slate-300"
        >
          {subtitle}
        </p>

        {chips && chips.length > 0 && (
          <div
            style={stagger(3)}
            className="bf-rise mt-4 flex flex-wrap gap-2"
          >
            {chips.map((chip) => (
              <span
                key={chip}
                className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-[10px] font-semibold text-slate-100 backdrop-blur"
              >
                {chip}
              </span>
            ))}
          </div>
        )}

        {actions && actions.length > 0 && (
          <div
            style={stagger(4)}
            className="bf-rise mt-6 flex flex-wrap gap-3"
          >
            {actions.map((action) => (
              <Link
                key={action.path}
                to={action.path}
                className="bf-press group inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-[12px] font-bold text-[#102b3b] transition hover:bg-teal-50"
              >
                {action.label}
                <ArrowRight
                  size={14}
                  className="transition group-hover:translate-x-1"
                />
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

// ------------------------------------------------------------
// Page header (used by module pages)
// ------------------------------------------------------------

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  action,
}: {
  eyebrow?: string
  title: string
  subtitle?: string
  action?: ReactNode
}) {
  return (
    <div className="bf-page-header bf-rise flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-5">
      <div>
        {eyebrow && (
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-teal-700">
            {eyebrow}
          </p>
        )}
        <h1 className="mt-1 text-[22px] font-semibold tracking-tight text-[#102b3b]">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-1.5 max-w-2xl text-[13px] leading-6 text-slate-500">
            {subtitle}
          </p>
        )}
      </div>

      {action}
    </div>
  )
}

// ------------------------------------------------------------
// Pipeline (process steps with live counts)
// ------------------------------------------------------------

export interface PipelineStep {
  label: string
  detail: string
  value: number | null
  awaiting?: string
}

export function Pipeline({ steps }: { steps: PipelineStep[] }) {
  return (
    <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {steps.map((step, index) => (
        <li
          key={step.label}
          style={stagger(index)}
          className="bf-rise relative rounded-xl border border-slate-200 bg-slate-50/60 p-4"
        >
          <div className="flex items-center gap-2">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#102b3b] text-[10px] font-bold text-white">
              {index + 1}
            </span>
            <p className="text-[12px] font-bold text-[#173447]">
              {step.label}
            </p>
          </div>

          <p className="mt-2 text-[11px] leading-5 text-slate-400">
            {step.detail}
          </p>

          <p className="mt-3 text-2xl font-extrabold text-[#102b3b]">
            {step.value === null ? (
              <span className="text-slate-300">—</span>
            ) : (
              <AnimatedNumber value={step.value} />
            )}
          </p>

          {step.value === null && step.awaiting && (
            <p className="mt-0.5 text-[10px] text-slate-400">
              Awaiting {step.awaiting} module
            </p>
          )}

          {index < steps.length - 1 && (
            <ArrowRight
              size={16}
              className="absolute -right-3 top-1/2 hidden -translate-y-1/2 text-slate-300 lg:block"
            />
          )}
        </li>
      ))}
    </ol>
  )
}

// ------------------------------------------------------------
// Checklist
// ------------------------------------------------------------

export function Checklist({ items }: { items: string[] }) {
  const [done, setDone] = useState<Set<number>>(new Set())

  function toggle(index: number) {
    setDone((current) => {
      const next = new Set(current)

      if (next.has(index)) next.delete(index)
      else next.add(index)

      return next
    })
  }

  return (
    <div>
      <ul className="space-y-2">
        {items.map((item, index) => {
          const checked = done.has(index)

          return (
            <li key={item} style={stagger(index)} className="bf-slide-in">
              <button
                type="button"
                onClick={() => toggle(index)}
                className="bf-press flex w-full items-center gap-3 rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-left transition hover:border-teal-300 hover:bg-teal-50/40"
              >
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-all duration-300 ${
                    checked
                      ? 'scale-110 border-teal-500 bg-teal-500 text-white'
                      : 'border-slate-300 bg-white text-transparent'
                  }`}
                >
                  <Check size={13} strokeWidth={3} />
                </span>

                <span
                  className={`text-[12px] font-medium transition-all duration-300 ${
                    checked
                      ? 'text-slate-400 line-through'
                      : 'text-slate-700'
                  }`}
                >
                  {item}
                </span>
              </button>
            </li>
          )
        })}
      </ul>

      <p className="mt-3 text-[11px] text-slate-400">
        {done.size} of {items.length} done
      </p>
    </div>
  )
}

// ------------------------------------------------------------
// Link grid
// ------------------------------------------------------------

export function LinkGrid({
  items,
}: {
  items: { label: string; path: string; icon: LucideIcon; hint: string }[]
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {items.map((item, index) => {
        const Icon = item.icon

        return (
          <Link
            key={item.path + item.label}
            to={item.path}
            style={stagger(index)}
            className="bf-rise bf-lift group flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3.5"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700 transition group-hover:bg-teal-600 group-hover:text-white">
              <Icon size={18} strokeWidth={1.8} />
            </span>

            <span className="min-w-0 flex-1">
              <span className="block truncate text-[12px] font-bold text-[#173447]">
                {item.label}
              </span>
              <span className="block truncate text-[10px] text-slate-400">
                {item.hint}
              </span>
            </span>

            <ArrowRight
              size={14}
              className="shrink-0 text-slate-300 transition group-hover:translate-x-1 group-hover:text-teal-600"
            />
          </Link>
        )
      })}
    </div>
  )
}

// ------------------------------------------------------------
// Data table
// ------------------------------------------------------------

export interface Column<T> {
  header: string
  cell: (row: T) => ReactNode
  className?: string
}

export function DataTable<T>({
  columns,
  rows,
  rowKey,
  empty = 'Nothing to show yet.',
}: {
  columns: Column<T>[]
  rows: T[]
  rowKey: (row: T) => string
  empty?: string
}) {
  if (rows.length === 0) {
    return <EmptyNote text={empty} />
  }

  return (
    <div className="bf-data-table -mx-1 overflow-x-auto">
      <table className="w-full text-left text-[12px]">
        <thead>
          <tr className="border-b border-slate-200 bg-slate-50/80 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
            {columns.map((column) => (
              <th
                key={column.header}
                className={`px-1 py-2.5 font-semibold ${column.className ?? ''}`}
              >
                {column.header}
              </th>
            ))}
          </tr>
        </thead>

        <tbody>
          {rows.map((row, index) => (
            <tr
              key={rowKey(row)}
              style={stagger(Math.min(index, 12))}
              className="bf-fade border-b border-slate-100 transition-colors last:border-0 hover:bg-teal-50/40"
            >
              {columns.map((column) => (
                <td
                  key={column.header}
                  className={`px-1 py-3 text-slate-600 ${column.className ?? ''}`}
                >
                  {column.cell(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// ------------------------------------------------------------
// Activity feed (notifications)
// ------------------------------------------------------------

export interface FeedItem {
  id: string
  title: string
  message: string
  severity: 'INFO' | 'IMPORTANT' | 'CRITICAL'
  category: string
  created_at: string
  is_read: boolean
}

const SEVERITY_DOT: Record<FeedItem['severity'], string> = {
  INFO: 'bg-sky-400',
  IMPORTANT: 'bg-amber-400',
  CRITICAL: 'bg-rose-500',
}

export function Feed({
  items,
  loading,
  empty = 'No activity yet. Actions across Bofik appear here as they happen.',
}: {
  items: FeedItem[]
  loading?: boolean
  empty?: string
}) {
  if (loading) {
    return (
      <div className="space-y-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex gap-3">
            <Skeleton className="mt-1 h-2.5 w-2.5 rounded-full" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-3 w-2/5" />
              <Skeleton className="h-3 w-4/5" />
            </div>
          </div>
        ))}
      </div>
    )
  }

  if (items.length === 0) {
    return <EmptyNote text={empty} />
  }

  return (
    <ul className="relative space-y-4">
      <span className="absolute bottom-2 left-[5px] top-2 w-px bg-slate-100" />

      {items.map((item, index) => (
        <li
          key={item.id}
          style={stagger(index)}
          className="bf-slide-in relative flex gap-3"
        >
          <span
            className={`relative z-10 mt-1.5 h-[11px] w-[11px] shrink-0 rounded-full ring-4 ring-white ${
              SEVERITY_DOT[item.severity]
            } ${item.is_read ? 'opacity-40' : 'bf-live-dot'}`}
          />

          <div className="min-w-0 flex-1">
            <div className="flex items-baseline justify-between gap-3">
              <p
                className={`truncate text-[12px] ${
                  item.is_read
                    ? 'font-medium text-slate-500'
                    : 'font-bold text-[#173447]'
                }`}
              >
                {item.title}
              </p>
              <span className="shrink-0 text-[10px] text-slate-400">
                {timeAgo(item.created_at)}
              </span>
            </div>

            <p className="mt-0.5 line-clamp-2 text-[11px] leading-5 text-slate-500">
              {item.message}
            </p>
          </div>
        </li>
      ))}
    </ul>
  )
}
