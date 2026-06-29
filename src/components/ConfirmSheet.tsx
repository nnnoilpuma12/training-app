import type { Exercise, Session } from '@/domain/types'
import { mdLabel } from '@/domain'
import type { Tokens } from '@/theme/tokens'
import { useDismissOnEscape } from './useDismissOnEscape'

interface ConfirmSheetProps {
  data: { ex: Exercise; sess: Session } | null
  tk: Tokens
  onConfirm: () => void
  onClose: () => void
}

export function ConfirmSheet({ data, tk, onConfirm, onClose }: ConfirmSheetProps) {
  useDismissOnEscape(!!data, onClose)
  if (!data) return null
  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        zIndex: 60,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'flex-end',
      }}
    >
      <div
        onClick={onClose}
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          background: 'rgba(0,0,0,0.4)',
          animation: 'fadeUp .18s',
        }}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="記録を削除"
        style={{
          position: 'relative',
          background: tk.card,
          padding: '22px 18px calc(28px + var(--safe-bottom))',
          borderTop: `1px solid ${tk.line}`,
          animation: 'fadeUp .22s',
        }}
      >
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
            background: '#d30005',
            color: '#fff',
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
      </div>
    </div>
  )
}
