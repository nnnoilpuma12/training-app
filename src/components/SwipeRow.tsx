import { useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent, ReactNode } from 'react'
import type { Tokens } from '@/theme/tokens'
import { Ic } from './icons'

interface SwipeRowProps {
  children: ReactNode
  canDelete: boolean
  onDelete: () => void
  /** 親が削除マーク済みの行（折りたたみアニメーション表示中）。 */
  removing?: boolean
  tk: Tokens
}

/** 左スワイプで削除（セットが2件以上のときのみ。FR-REC-07）。
 *  削除は即時に onDelete を呼び、親が state に削除マークを付ける（楽観的更新）。
 *  ここで遅延させると「見た目は消えたが state には残っている」時間窓ができ、
 *  その間の保存で消したはずのセットが記録されるバグになる。折りたたみ
 *  アニメーションは親制御の removing prop による見た目だけの演出。 */
export function SwipeRow({ children, canDelete, onDelete, removing = false, tk }: SwipeRowProps) {
  const [tx, setTx] = useState(0)
  const st = useRef({ x: 0, y: 0, drag: false, decided: false })

  const down = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!canDelete || removing) return
    if ((e.target as HTMLElement).closest('[data-nodrag]')) return
    st.current = { x: e.clientX, y: e.clientY, drag: false, decided: false }
    e.currentTarget.setPointerCapture?.(e.pointerId)
  }
  const move = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!canDelete) return
    const dx = e.clientX - st.current.x
    const dy = e.clientY - st.current.y
    if (!st.current.decided) {
      if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return
      st.current.decided = true
      st.current.drag = Math.abs(dx) > Math.abs(dy)
    }
    if (st.current.drag) {
      e.preventDefault()
      setTx(Math.max(-104, Math.min(0, dx)))
    }
  }
  const up = () => {
    if (tx < -52) onDelete()
    else setTx(0)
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
          background: '#d30005',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'flex-end',
          paddingRight: 26,
        }}
      >
        {Ic.del('#fff', 22)}
      </div>
      <div
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        style={{
          position: 'relative',
          transform: `translateX(${tx}px)`,
          transition: st.current.drag ? 'none' : 'transform .2s',
          touchAction: 'pan-y',
        }}
      >
        {children}
      </div>
    </div>
  )
}
