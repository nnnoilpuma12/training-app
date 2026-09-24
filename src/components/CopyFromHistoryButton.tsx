import type { CSSProperties } from 'react'
import type { Tokens } from '@/theme/tokens'
import { FS, RADIUS } from '@/theme/metrics'
import { Ic } from './icons'

interface CopyFromHistoryButtonProps {
  tk: Tokens
  onClick: () => void
  /** 余白などの局所差分。 */
  style?: CSSProperties
}

/** 記録画面（筋トレ/回数・有酸素）で HistoryCopySheet を開く輪郭ピル。 */
export function CopyFromHistoryButton({ tk, onClick, style }: CopyFromHistoryButtonProps) {
  return (
    <button
      data-nodrag
      onClick={onClick}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 6,
        padding: '7px 14px',
        borderRadius: RADIUS.control,
        border: `1px solid ${tk.line}`,
        background: 'transparent',
        color: tk.inkSoft,
        fontSize: FS.note,
        fontWeight: 500,
        ...style,
      }}
    >
      {Ic.cal(tk.inkSoft, 14)} 過去の記録からコピー
    </button>
  )
}
