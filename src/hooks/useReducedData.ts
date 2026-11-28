import { useSyncExternalStore } from 'react'

const QUERY = '(prefers-reduced-motion: reduce)'

function subscribe(onChange: () => void) {
  const mq = window.matchMedia?.(QUERY)
  mq?.addEventListener('change', onChange)
  return () => mq?.removeEventListener('change', onChange)
}

/**
 * True when the visitor asked for less motion, or for less data (Save-Data /
 * "Lite data"-modus). Used to show a still image instead of autoplaying video.
 */
export function usePrefersStill(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => {
      const reduce = window.matchMedia?.(QUERY).matches ?? false
      const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData ?? false
      return reduce || saveData
    },
    () => false,
  )
}
