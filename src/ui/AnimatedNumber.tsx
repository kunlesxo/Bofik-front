import { useEffect, useState } from 'react'

import { formatNumber } from './format'

interface AnimatedNumberProps {
  value: number
  duration?: number
  format?: (value: number) => string
}

// Counts up from zero with an ease-out curve. Respects the user's
// reduced-motion setting by jumping straight to the final value.
export default function AnimatedNumber({
  value,
  duration = 1100,
  format = formatNumber,
}: AnimatedNumberProps) {
  const [display, setDisplay] = useState(0)

  useEffect(() => {
    const reduce = window.matchMedia?.(
      '(prefers-reduced-motion: reduce)',
    ).matches

    let frame = 0

    if (reduce) {
      frame = requestAnimationFrame(() => setDisplay(value))

      return () => cancelAnimationFrame(frame)
    }

    const start = performance.now()

    function tick(now: number) {
      const progress = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - progress, 3)

      setDisplay(value * eased)

      if (progress < 1) {
        frame = requestAnimationFrame(tick)
      }
    }

    frame = requestAnimationFrame(tick)

    return () => cancelAnimationFrame(frame)
  }, [value, duration])

  return <span>{format(display)}</span>
}
