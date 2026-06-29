import type { Exercise, Session } from '@/domain/types'
import { mdLabel } from '@/domain'
import type { Tokens } from '@/theme/tokens'
import { BottomSheet } from './BottomSheet'

interface ConfirmSheetProps {
  data: { ex: Exercise; sess: Session } | null
  tk: Tokens
  onConfirm: () => void
  onClose: () => void
}

export function ConfirmSheet({ data, tk, onConfirm, onClose }: ConfirmSheetProps) {
  if (!data) return null
  return (
    <BottomSheet tk={tk} label="記録を削除" zIndex={60} onClose={onClose}>
      <div style={{ fontSize: 16, fontWeight: 500, color: tk.ink, marginBottom: 8 }}>
        記録を削除しますか？
      </div>
      <div style={{ fontSize: 14, color: tk.inkSoft, lineHeight: 1.6, marginBottom: 24 }}>
        {data.ex.name}（{mdLabel(data.sess.date)}）の記録を削除します。この操作は取り消せません。
      </div>
      <button
        onClick={onConfirm}
        style={{
          width: '100%',
          height: 48,
          borderRadius: 9999,
          background: tk.danger,
          color: tk.onDanger,
          fontSize: 16,
          fontWeight: 500,
          marginBottom: 10,
        }}
      >
        削除する
      </button>
      <button
        onClick={onClose}
        style={{
          width: '100%',
          height: 48,
          borderRadius: 9999,
          background: tk.cardSoft,
          color: tk.ink,
          fontSize: 15,
          fontWeight: 500,
        }}
      >
        キャンセル
      </button>
    </BottomSheet>
  )
}
