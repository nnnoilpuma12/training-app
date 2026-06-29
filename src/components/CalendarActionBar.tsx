import type { Tokens } from '@/theme/tokens'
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
        borderTop: `1px solid ${tk.line}`,
        background: tk.bg,
        padding: '10px 18px 12px',
      }}
    >
      {showAdd && (
        <button
          onClick={onAdd}
          style={{
            width: '100%',
            height: 48,
            borderRadius: 9999,
            border: 'none',
            background: tk.accentForBtn,
            color: tk.onAccentBtn,
            fontSize: 15,
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
          }}
        >
          {Ic.plus(tk.onAccentBtn, 16)} この日に種目を追加
        </button>
      )}
      {showCopy && (
        <button
          onClick={onCopy}
          style={{
            marginTop: showAdd ? 8 : 0,
            width: '100%',
            height: 44,
            borderRadius: 9999,
            border: `1px solid ${tk.line}`,
            background: 'transparent',
            color: tk.ink,
            fontSize: 15,
            fontWeight: 500,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 6,
          }}
        >
          {Ic.copy(tk.ink, 16)} この日の記録を別の日へコピー
        </button>
      )}
    </div>
  )
}
