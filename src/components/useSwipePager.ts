import { useCallback, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'
import { commitDirection, dragOffset } from './swipePagerController'
import type { PagerLimits } from './swipePagerController'

/** 横ドラッグか縦スクロールかを決めるまでの不感帯 px（SwipeRow と同値）。 */
const SLOP = 6

interface SwipePagerOptions {
  /** 確定時に呼ばれる。-1 = 前のページ / +1 = 次のページ。 */
  onCommit: (dir: -1 | 1) => void
  limits: PagerLimits
  /** false の間はジェスチャを受け付けない（他のドラッグ操作と競合させたくないとき）。 */
  enabled?: boolean
}

interface SwipePager {
  /** 対象要素へそのまま展開するポインタハンドラ。 */
  handlers: {
    onPointerDown: (e: ReactPointerEvent<Element>) => void
    onPointerMove: (e: ReactPointerEvent<Element>) => void
    onPointerUp: () => void
    onPointerCancel: () => void
  }
  /** 中身をずらす量 px（追従表示用）。 */
  dx: number
  /** 横ドラッグ中か（追従中は transition を切る）。 */
  dragging: boolean
}

/**
 * 左右スワイプでページを送るジェスチャ（縦スクロールの中に同居させる前提）。
 * 6px の不感帯を過ぎた時点で一度だけ横/縦を決め、横のときだけスクロールを奪う。
 * 呼び出し側は要素に `touchAction: 'pan-y'` を付けること。
 *
 * 確定判定に使う値はすべて ref に置く（state を読むと 1 フレーム古い値で判定してしまう）。
 */
export function useSwipePager({ onCommit, limits, enabled = true }: SwipePagerOptions): SwipePager {
  const [dx, setDx] = useState(0)
  const [dragging, setDragging] = useState(false)
  // ハンドラの同一性を保ちつつ最新値を見るための鏡。
  const commitRef = useRef(onCommit)
  commitRef.current = onCommit
  const limitsRef = useRef(limits)
  limitsRef.current = limits
  const enabledRef = useRef(enabled)
  enabledRef.current = enabled

  const st = useRef({ x: 0, y: 0, t: 0, w: 0, dx: 0, drag: false, decided: false, active: false })

  const down = useCallback((e: ReactPointerEvent<Element>) => {
    if (!enabledRef.current) return
    // ボタン上で親がcaptureするとclickの宛先が親へ変わり、通常のタップを奪う。
    if (
      (e.target as Element).closest(
        'button, a, input, select, textarea, [role="button"], [data-nodrag]',
      )
    )
      return
    st.current = {
      x: e.clientX,
      y: e.clientY,
      t: Date.now(),
      w: e.currentTarget.clientWidth,
      dx: 0,
      drag: false,
      decided: false,
      active: true,
    }
    e.currentTarget.setPointerCapture?.(e.pointerId)
  }, [])

  const move = useCallback((e: ReactPointerEvent<Element>) => {
    const s = st.current
    if (!s.active) return
    const mx = e.clientX - s.x
    const my = e.clientY - s.y
    if (!s.decided) {
      if (Math.abs(mx) < SLOP && Math.abs(my) < SLOP) return
      s.decided = true
      s.drag = Math.abs(mx) > Math.abs(my)
      if (s.drag) setDragging(true)
    }
    if (!s.drag) return
    e.preventDefault()
    s.dx = mx
    setDx(dragOffset(mx, s.w, limitsRef.current))
  }, [])

  const up = useCallback(() => {
    const s = st.current
    if (!s.active) return
    const wasDrag = s.drag
    const { dx: moved, t, w } = s
    s.active = false
    s.drag = false
    s.decided = false
    setDragging(false)
    setDx(0)
    if (!wasDrag) return
    const dir = commitDirection(moved, Date.now() - t, w, limitsRef.current)
    if (dir !== 0) commitRef.current(dir)
  }, [])

  return {
    handlers: { onPointerDown: down, onPointerMove: move, onPointerUp: up, onPointerCancel: up },
    dx,
    dragging,
  }
}
