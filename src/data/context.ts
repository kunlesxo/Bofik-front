import { createContext } from 'react'

import type { Snapshot } from './sources'

// Lets a test (or a story) supply ready-made data instead of calling
// the API. In the running app it is never provided.
export const SnapshotContext = createContext<Snapshot | null>(null)
