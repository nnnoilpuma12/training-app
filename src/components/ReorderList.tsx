import { useRef, useState } from 'react'
import type { PointerEvent as ReactPointerEvent, ReactNode } from 'react'
import type { Tokens } from '@/theme/tokens'
import { Ic } from './icons'

interface ReorderListProps<T> {
  items: T[]
  keyOf: (item: T) => string
  renderContent: (item: T) => ReactNode
  /** ドロップ確定時に、新しい並び順のキー配列を返す。 */
  onReorder: (orderedKeys: string[]) => void
  tk: Tokens
}

/**
 * ポインタ操作で行をドラッグ並び替えするリスト（タッチ対応・依存ライブラリ無し）。
 * 行の高さが可変でも追従するよう、translate は常に (clientY - grabY) で算出し、
 * 並びが入れ替わるたびに grabY を通過した行の高さぶん補正して見た目を連続させる。
 */
export function ReorderList<T>({
  items,
  keyOf,
  renderContent,
  onReorder,
  tk,
}: ReorderListProps<T>) {
  const [order, setOrder] = useState<T[]>(items)
  const [dragKey, setDragKey] = useState<string | null>(null)
  const [dy, setDy] = useState(0)
  const orderRef = useRef(order)
  orderRef.current = order
  const rows = useRef(new Map<string, HTMLDivElement>())
  const drag = useRef<{ key: string; grabY: number; index: number; moved: boolean } | null>(null)

  const setRef = (key: string) => (el: HTMLDivElement | null) => {
    if (el) rows.current.set(key, el)
    else rows.current.delete(key)
  }

  const down = (key: string) => (e: ReactPointerEvent<HTMLDivElement>) => {
    const index = orderRef.current.findIndex((it) => keyOf(it) === key)
    if (index < 0) return
    drag.current = { key, grabY: e.clientY, index, moved: false }
    setDragKey(key)
    setDy(0)
    e.currentTarget.setPointerCapture?.(e.pointerId)
  }

  const move = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current
    if (!d) return
    e.preventDefault()
    const cur = orderRef.current
    const draggedEl = rows.current.get(d.key)
    if (!draggedEl) return
    const t = e.clientY - d.grabY
    const dragCenter = draggedEl.offsetTop + draggedEl.offsetHeight / 2 + t

    // 1ティックにつき隣と1回だけ入れ替える。
    if (d.index < cur.length - 1) {
      const below = rows.current.get(keyOf(cur[d.index + 1]!))
      if (below && dragCenter > below.offsetTop + below.offsetHeight / 2) {
        const next = cur.slice()
        ;[next[d.index], next[d.index + 1]] = [next[d.index + 1]!, next[d.index]!]
        d.grabY += below.offsetHeight
        d.index += 1
        d.moved = true
        setOrder(next)
      }
    }
    if (d.index > 0) {
      const above = rows.current.get(keyOf(cur[d.index - 1]!))
      if (above && dragCenter < above.offsetTop + above.offsetHeight / 2) {
        const next = cur.slice()
        ;[next[d.index], next[d.index - 1]] = [next[d.index - 1]!, next[d.index]!]
        d.grabY -= above.offsetHeight
        d.index -= 1
        d.moved = true
        setOrder(next)
      }
    }
    setDy(e.clientY - d.grabY)
  }

  const up = () => {
    if (!drag.current) return
    const moved = drag.current.moved
    drag.current = null
    setDragKey(null)
    setDy(0)
    // 実際に並びが変わったときだけ保存（タップしただけで DB 書込しない）。
    if (moved) onReorder(orderRef.current.map(keyOf))
  }

  return (
    <div style={{ position: 'relative', borderTop: `1px solid ${tk.line}` }}>
      {order.map((item) => {
        const key = keyOf(item)
        const dragging = key === dragKey
        return (
          <div
            key={key}
            ref={setRef(key)}
            style={{
              position: 'relative',
              display: 'flex',
              alignItems: 'center',
              gap: 4,
              background: tk.card,
              borderBottom: `1px solid ${tk.line}`,
              transform: dragging ? `translateY(${dy}px)` : undefined,
              transition: dragging ? 'none' : 'transform .18s ease',
              zIndex: dragging ? 2 : 1,
              // フラット設計（影なし）: 持ち上げは transform + 1px ボーダーで表現。
              // outline はレイアウトに影響しないため行高が動かない。
              outline: dragging ? `1px solid ${tk.line}` : undefined,
            }}
          >
            <div
              onPointerDown={down(key)}
              onPointerMove={move}
              onPointerUp={up}
              onPointerCancel={up}
              aria-label="ドラッグして並び替え"
              style={{
                flexShrink: 0,
                width: 44,
                alignSelf: 'stretch',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'grab',
                touchAction: 'none',
              }}
            >
              {Ic.grip(tk.inkFaint, 20)}
            </div>
            <div style={{ flex: 1, minWidth: 0, padding: '14px 0' }}>{renderContent(item)}</div>
          </div>
        )
      })}
    </div>
  )
}
