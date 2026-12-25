import { useContext, useEffect, useMemo, useState } from 'react'

import { SnapshotContext } from './context'
import {
  loaders,
  type Snapshot,
  type SourceData,
  type SourceKey,
} from './sources'

const TTL_MS = 20_000

const cache = new Map<
  SourceKey,
  { at: number; promise: Promise<unknown> }
>()

// Last answer per source, so a screen can paint at once and refresh behind.
const ready = new Map<SourceKey, unknown>()

// One request per source per 20 seconds, however many widgets ask.
function load<K extends SourceKey>(key: K): Promise<SourceData[K]> {
  const hit = cache.get(key)

  if (hit && Date.now() - hit.at < TTL_MS) {
    return hit.promise as Promise<SourceData[K]>
  }

  const promise = loaders[key]()

  cache.set(key, { at: Date.now(), promise })

  // A failed request must not be cached.
  promise.then((data) => ready.set(key, data)).catch(() => {
    if (cache.get(key)?.promise === promise) cache.delete(key)
  })

  return promise
}

export function refreshSources() {
  cache.clear()
  ready.clear()
}

// Fetch together, and never hold the person at the door longer than `waitMs`.
export function preloadSources(keys: SourceKey[], waitMs = 4000) {
  return Promise.race([
    Promise.allSettled(keys.map((key) => load(key))),
    new Promise((resolve) => setTimeout(resolve, waitMs)),
  ])
}

export function useSources(keys: SourceKey[]): Snapshot {
  const injected = useContext(SnapshotContext)
  const keyString = [...new Set(keys)].sort().join(',')

  const list = useMemo(
    () => keyString.split(',').filter(Boolean) as SourceKey[],
    [keyString],
  )

  const [state, setState] = useState<Snapshot>(() =>
    Object.fromEntries(
      keyString
        .split(',')
        .filter((key) => ready.has(key as SourceKey))
        .map((key) => [key, { status: 'ready', data: ready.get(key as SourceKey) }]),
    ) as Snapshot,
  )

  useEffect(() => {
    if (injected) return

    let alive = true

    function pull() {
    for (const key of list) {
      load(key)
        .then((data) => {
          if (alive) {
            setState((current) => ({
              ...current,
              [key]: { status: 'ready', data },
            }))
          }
        })
        .catch(() => {
          if (alive) {
            setState((current) => ({
              ...current,
              [key]: { status: 'unavailable' },
            }))
          }
        })
    }
    }

    pull()
    // Keep open screens in step with sales and receipts made elsewhere.
    const timer = setInterval(pull, 30_000)

    return () => {
      alive = false
      clearInterval(timer)
    }
  }, [list, injected])

  return injected ?? state
}
