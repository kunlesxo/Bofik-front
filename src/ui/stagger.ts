import type { CSSProperties } from 'react'

// Sets the stagger index read by the .bf-* animation classes.
export function stagger(index: number): CSSProperties {
  return { '--i': index } as CSSProperties
}
