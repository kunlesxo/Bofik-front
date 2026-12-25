import type { LucideIcon } from 'lucide-react'

import type { NotificationCategory } from '../../api/notifications'
import type {
  BarMetric,
  MetricKey,
  RingMetric,
} from '../../data/derive'
import type { Tone } from '../../ui/tones'

export interface KpiSpec {
  label: string
  icon: LucideIcon
  tone?: Tone
  metric?: MetricKey
  hint?: string
  // Names the module that will supply this number. Shown when the
  // metric is not available yet.
  awaiting?: string
  // Shows the value as naira. Defaults to a plain number.
  format?: 'naira'
}

export type TableKind =
  | 'priceList'
  | 'locations'
  | 'transfers'
  | 'staff'
  | 'stockByProduct'
  | 'openSales'
  | 'recentSales'
  | 'unitCodes'
  | 'purchaseOrders'
  | 'unmatchedPayments'
  | 'supplierPerformance'
  | 'customers'

export interface LinkSpec {
  label: string
  path: string
  icon: LucideIcon
  hint: string
}

export type Widget =
  | { type: 'kpis'; items: KpiSpec[] }
  | {
      type: 'bars'
      title: string
      subtitle?: string
      bars: BarMetric
      tone?: Tone
      empty?: string
      // Shows each value as naira. Defaults to a plain number.
      format?: 'naira'
    }
  | {
      type: 'ring'
      title: string
      subtitle?: string
      ring: RingMetric
      tone?: Tone
    }
  | {
      type: 'feed'
      title: string
      subtitle?: string
      categories?: NotificationCategory[]
    }
  | {
      type: 'pipeline'
      title: string
      subtitle?: string
      steps: {
        label: string
        detail: string
        metric?: MetricKey
        awaiting?: string
      }[]
    }
  | {
      type: 'awaiting'
      title: string
      subtitle?: string
      module: string
      shape?: 'columns' | 'line' | 'rows' | 'ring'
    }
  | {
      type: 'table'
      title: string
      subtitle?: string
      table: TableKind
      // Only for the locations table.
      locationType?: 'WAREHOUSE' | 'BRANCH' | 'HEAD_OFFICE'
      limit?: number
      link?: { label: string; path: string }
    }
  | { type: 'scope'; title?: string; subtitle?: string }
  | { type: 'checklist'; title: string; subtitle?: string; items: string[] }
  | { type: 'links'; title: string; subtitle?: string; items: LinkSpec[] }

// span: how many of the three desktop columns the widget takes.
export type Placed = Widget & { span?: 1 | 2 | 3 }

export interface DashboardSpec {
  hero: {
    eyebrow: string
    // Defaults to "Good morning, <first name>".
    title?: string
    subtitle: string
    icon: LucideIcon
    chips?: string[]
    actions?: { label: string; path: string }[]
  }
  widgets: Placed[]
  // Shown instead of the default to warehouse and branch staff. Head office sees the default.
  site?: { hero: DashboardSpec['hero']; widgets: Placed[] }
}
