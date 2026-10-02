import { useEffect, useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent, ReactNode } from 'react'
import { DANGER } from '@/theme/tokens'
import { Ic } from './icons'

interface SwipeRowProps {
  children: ReactNode
  canDelete: boolean
  onDelete: () => void
  /** 削除ボタンの aria-label（例:「2セット目を削除」）。 */
  deleteLabel?: string
  /** 親が削除マーク済みの行（折りたたみアニメーション表示中）。 */
  removing?: boolean
  /** スワイプ閾値を越えて削除したときだけ呼ぶ（操作ヒントの既読化用）。 */
  onSwipeDelete?: () => void
}

/** 背面の削除ボタンの幅。スワイプ時の Ic.del 表示位置（右 26px + アイコン 22px）を
 *  中央に含む幅で、キーボードフォーカス時はこの幅ぶん行をずらして露出させる。 */
const DELETE_W = 74

/** 左スワイプで削除（セットが2件以上のときのみ。FR-REC-07）。
 *  削除は即時に onDelete を呼び、親が state に削除マークを付ける（楽観的更新）。
 *  ここで遅延させると「見た目は消えたが state には残っている」時間窓ができ、
 *  その間の保存で消したはずのセットが記録されるバグになる。折りたたみ
 *  アニメーションは親制御の removing prop による見た目だけの演出。
 *  背面の削除は実 button（常時フォーカス可能）で、スワイプ露出に加えて
 *  キーボードフォーカスでも露出する（ポインタ専用経路の解消。A11Y）。 */
export function SwipeRow({
  children,
  canDelete,
  onDelete,
  deleteLabel,
  removing = false,
  onSwipeDelete,
}: SwipeRowProps) {
  const [tx, setTx] = useState(0)
  // キーボードで背面の削除ボタンにフォーカスしている間、行をずらして露出させる。
  const [kbReveal, setKbReveal] = useState(false)
  const st = useRef({
    x: 0,
    y: 0,
    tx: 0,
    drag: false,
    decided: false,
    active: false,
    suppressClick: false,
  })

  // 削除ボタンにフォーカスしたまま削除した場合も、取り消し後の行を露出位置に残さない。
  useEffect(() => {
    if (!removing) return
    setTx(0)
    setKbReveal(false)
    st.current.tx = 0
    st.current.drag = false
    st.current.active = false
  }, [removing])

  const down = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!canDelete || removing) return
    const control = (e.target as Element).closest(
      'button, a, input, select, textarea, [role="button"], [data-nodrag]',
    )
    // ステッパーのボタンは行の大部分を占める。タップ・長押しはそのまま
    // 受け取り、横移動が確定したときだけ行へポインタを移す。
    const stepperButton = control?.matches('.stepper button')
    if (control && !stepperButton) return
    st.current = {
      x: e.clientX,
      y: e.clientY,
      tx: 0,
      drag: false,
      decided: false,
      active: true,
      suppressClick: false,
    }
    if (!stepperButton) e.currentTarget.setPointerCapture?.(e.pointerId)
  }
  const move = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!canDelete || !st.current.active) return
    const dx = e.clientX - st.current.x
    const dy = e.clientY - st.current.y
    if (!st.current.decided) {
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return
      st.current.decided = true
      st.current.drag = Math.abs(dx) > Math.abs(dy)
      if (st.current.drag) {
        st.current.suppressClick = true
        e.currentTarget.setPointerCapture?.(e.pointerId)
      }
    }
    if (st.current.drag) {
      e.preventDefault()
      const nextTx = Math.max(-104, Math.min(0, dx))
      st.current.tx = nextTx
      setTx(nextTx)
    }
  }
  const up = (cancelled = false) => {
    if (!st.current.active) return
    st.current.active = false
    if (!cancelled && st.current.tx < -52) {
      // 取り消しで同じ行が復帰しても削除位置に残らないよう、内部位置を先に戻す。
      setTx(0)
      onSwipeDelete?.()
      onDelete()
    } else {
      setTx(0)
    }
    st.current.tx = 0
    st.current.drag = false
  }

  return (
    <div
      style={{
        position: 'relative',
        maxHeight: removing ? 0 : 220,
        opacity: removing ? 0 : 1,
        overflow: 'hidden',
        transition: 'max-height .2s ease, opacity .2s ease',
        marginBottom: removing ? 0 : 'var(--rowgap)',
      }}
    >
      <div
        style={{
          position: 'absolute',
          inset: 0,
          borderRadius: 0,
          background: DANGER,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'flex-end',
        }}
      >
        <button
          type="button"
          aria-label={deleteLabel ?? 'このセットを削除'}
          disabled={!canDelete || removing}
          onClick={onDelete}
          onFocus={() => setKbReveal(true)}
          onBlur={() => setKbReveal(false)}
          style={{
            width: DELETE_W,
            height: '100%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {Ic.del('#fff', 22)}
        </button>
      </div>
      <div
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={() => up()}
        onPointerCancel={() => up(true)}
        onClickCapture={(e) => {
          if (!st.current.suppressClick || e.detail === 0) return
          st.current.suppressClick = false
          e.preventDefault()
          e.stopPropagation()
        }}
        style={{
          position: 'relative',
          transform: `translateX(${tx !== 0 ? tx : kbReveal ? -DELETE_W : 0}px)`,
          transition: st.current.drag ? 'none' : 'transform .2s',
          touchAction: 'pan-y',
        }}
      >
        {children}
      </div>
    </div>
  )
}
