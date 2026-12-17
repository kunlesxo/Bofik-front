import { useEffect, useState } from 'react'
import axios from 'axios'

import { getInventoryBalances } from '../../api/inventory'
import { getLocations } from '../../api/locations'
import { getProducts } from '../../api/products'
import { getStaff } from '../../api/staff'
import { getTransfers } from '../../api/transfers'
import type { DataSource } from '../config/departments'
import type { DepartmentData } from './metrics'

// A source with no entry yet is still loading.
export type SourceStatus = 'ready' | 'denied' | 'failed'

export type SourceStatuses = Partial<Record<DataSource, SourceStatus>>

export interface DepartmentDataState {
  data: Partial<DepartmentData>
  statuses: SourceStatuses
  reload: () => void
}

// Each source is requested on its own, so one endpoint the role cannot use,
// or one that fails, does not blank the rest of the dashboard.
const LOADERS: { [K in DataSource]: () => Promise<Pick<DepartmentData, K>> } = {
  balances: async () => ({ balances: await getInventoryBalances() }),
  transfers: async () => ({ transfers: await getTransfers() }),
  products: async () => ({ products: await getProducts() }),
  locations: async () => ({ locations: await getLocations() }),
  staff: async () => ({ staff: await getStaff() }),
}

function loadSource(source: DataSource): Promise<Partial<DepartmentData>> {
  return LOADERS[source]()
}

function isAccessDenied(error: unknown): boolean {
  return (
    axios.isAxiosError(error) &&
    (error.response?.status === 401 || error.response?.status === 403)
  )
}

export function useDepartmentData(
  sources: readonly DataSource[],
): DepartmentDataState {
  const [data, setData] = useState<Partial<DepartmentData>>({})
  const [statuses, setStatuses] = useState<SourceStatuses>({})
  const [version, setVersion] = useState(0)

  // A stable key, so the effect reruns only when the set of sources changes.
  const key = [...new Set(sources)].sort().join(',')

  useEffect(() => {
    let active = true

    const wanted = key === '' ? [] : (key.split(',') as DataSource[])

    for (const source of wanted) {
      loadSource(source)
        .then((part) => {
          if (!active) return

          setData((current) => ({ ...current, ...part }))
          setStatuses((current) => ({ ...current, [source]: 'ready' }))
        })
        .catch((error: unknown) => {
          if (!active) return

          setStatuses((current) => ({
            ...current,
            [source]: isAccessDenied(error) ? 'denied' : 'failed',
          }))
        })
    }

    return () => {
      active = false
    }
  }, [key, version])

  return {
    data,
    statuses,
    reload: () => setVersion((current) => current + 1),
  }
}
