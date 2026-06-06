import { useCallback, useEffect, useRef } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'

/** 長押しで連続実行（初回約380ms後に約70ms間隔。FR-REC-03 / NFR-02）。 */
export function useHoldRepeat(action: () => void) {
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null)
  const interval = useRef<ReturnType<typeof setInterval> | null>(null)

  const start = useCallback(
    (e: ReactPointerEvent) => {
      e.preventDefault()
      action()
      timeout.current = setTimeout(() => {
        interval.current = setInterval(action, 70)
      }, 380)
    },
    [action],
  )
  const stop = useCallback(() => {
    if (timeout.current) clearTimeout(timeout.current)
    if (interval.current) clearInterval(interval.current)
  }, [])

  useEffect(() => stop, [stop])

  return { onPointerDown: start, onPointerUp: stop, onPointerLeave: stop, onPointerCancel: stop }
}
