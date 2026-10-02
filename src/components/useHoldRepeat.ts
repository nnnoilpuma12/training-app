import { useCallback, useEffect, useRef } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import { createHoldRepeatController } from './holdRepeatController'

/** 長押しで連続実行（初回約380ms後に約70ms間隔。FR-REC-03 / NFR-02）。 */
export function useHoldRepeat(action: () => void) {
  const actionRef = useRef(action)
  actionRef.current = action

  const ctrl = useRef(createHoldRepeatController(() => actionRef.current()))

  useEffect(() => () => ctrl.current.stop(), [])

  const start = useCallback((e: ReactPointerEvent<Element>) => {
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    ctrl.current.start()
  }, [])

  const stop = useCallback(() => ctrl.current.stop(), [])

  // 親の SwipeRow が横スワイプを確定して capture を引き継いだ場合も連続入力を止める。
  return {
    onPointerDown: start,
    onPointerUp: stop,
    onPointerLeave: stop,
    onPointerCancel: stop,
    onLostPointerCapture: stop,
  }
}
