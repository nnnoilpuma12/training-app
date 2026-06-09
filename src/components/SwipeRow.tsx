import { useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent, ReactNode } from 'react'
import type { Tokens } from '@/theme/tokens'
import { Ic } from './icons'

interface SwipeRowProps {
  children: ReactNode
  canDelete: boolean
  onDelete: () => void
  tk: Tokens
}

/** 左スワイプで削除（セットが2件以上のときのみ。FR-REC-07）。
 *  削除は即時に onDelete を呼ぶ。遅延（setTimeout）させると「見た目は消えたが
 *  state には残っている」時間窓ができ、その間の保存で消したはずのセットが
 *  記録されるバグになるため、視覚と state を常に一致させる。 */
export function SwipeRow({ children, canDelete, onDelete, tk }: SwipeRowProps) {
  const [tx, setTx] = useState(0)
  const st = useRef({ x: 0, y: 0, drag: false, decided: false })

  const down = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!canDelete) return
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
        overflow: 'hidden',
        marginBottom: 'var(--rowgap)',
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
