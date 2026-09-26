import type { Tokens } from '@/theme/tokens'
import { FS, HIT, RADIUS, SP } from '@/theme/metrics'
import { Ic } from './icons'

interface CalendarActionBarProps {
  tk: Tokens
  /** 「この日に種目を追加」を表示するか（未来日では false）。 */
  showAdd: boolean
  /** 「別の日へコピー」を表示するか（記録が無い日では false）。FUT 日コピー導線。 */
  showCopy: boolean
  onAdd: () => void
  onCopy: () => void
}

/**
 * カレンダー画面のアクションを常時ボトムタブ直上に固定するバー。
 * スクロール位置に関わらず導線を可視化するため、スクロール領域の外（App のタブレイアウト）に置く。
 */
export function CalendarActionBar({
  tk,
  showAdd,
  showCopy,
  onAdd,
  onCopy,
}: CalendarActionBarProps) {
  if (!showAdd && !showCopy) return null
  return (
    <div
      style={{
        flexShrink: 0,
        borderTop: `1px solid ${tk.lineSoft}`,
        background: tk.bg,
        padding: `${SP.sm}px ${SP.lg}px ${SP.md}px`,
        display: 'flex',
        gap: SP.sm,
      }}
    >
      {showAdd && (
        <button
          type="button"
          aria-label="この日に種目を追加"
          onClick={onAdd}
          style={{
            flex: 1,
            minHeight: HIT,
            borderRadius: RADIUS.control,
            border: 'none',
            background: tk.accent,
            color: tk.onAccent,
            fontSize: FS.body,
            fontWeight: 500,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: SP.sm,
          }}
        >
          {Ic.plus(tk.onAccent, 16)} 種目を追加
        </button>
      )}
      {showCopy && (
        <button
          type="button"
          aria-label="この日の記録を別の日へコピー"
          onClick={onCopy}
          style={{
            minHeight: HIT,
            padding: `0 ${SP.md}px`,
            borderRadius: RADIUS.control,
            border: `1px solid ${tk.lineSoft}`,
            background: 'transparent',
            color: tk.inkSoft,
            fontSize: FS.body,
            fontWeight: 500,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: SP.sm,
          }}
        >
          {Ic.copy(tk.inkSoft, 16)} コピー
        </button>
      )}
    </div>
  )
}
