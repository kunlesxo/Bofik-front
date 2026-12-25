import {
  BAR_SOURCE,
  METRIC_SOURCE,
  RING_SOURCE,
} from '../../data/derive'
import type { SourceKey } from '../../data/sources'
import type { Placed, TableKind } from './spec'

export const TABLE_SOURCES: Record<TableKind, SourceKey[]> = {
  priceList: ['products'],
  locations: ['locations'],
  transfers: ['transfers', 'locations'],
  staff: ['staff'],
  stockByProduct: ['balances'],
  openSales: ['salesOrders', 'locations'],
  recentSales: ['salesOrders', 'locations'],
  unitCodes: ['unitCodes'],
  purchaseOrders: ['purchaseOrders'],
  unmatchedPayments: ['unmatchedPayments'],
  supplierPerformance: ['purchaseOrders'],
  customers: ['customers'],
}

export const SCOPE_SOURCES: SourceKey[] = [
  'staff',
  'locations',
  'products',
  'balances',
  'transfers',
  'customers',
]

export function collectNeeds(widgets: Placed[]): SourceKey[] {
  const needs = new Set<SourceKey>()

  for (const widget of widgets) {
    switch (widget.type) {
      case 'kpis':
        widget.items.forEach((item) => {
          if (item.metric) needs.add(METRIC_SOURCE[item.metric])
        })
        break
      case 'pipeline':
        widget.steps.forEach((step) => {
          if (step.metric) needs.add(METRIC_SOURCE[step.metric])
        })
        break
      case 'bars':
        needs.add(BAR_SOURCE[widget.bars])
        break
      case 'ring':
        needs.add(RING_SOURCE[widget.ring])
        break
      case 'feed':
        needs.add('notifications')
        break
      case 'scope':
        SCOPE_SOURCES.forEach((key) => needs.add(key))
        break
      case 'table':
        TABLE_SOURCES[widget.table].forEach((key) => needs.add(key))
        break
    }
  }

  return [...needs]
}