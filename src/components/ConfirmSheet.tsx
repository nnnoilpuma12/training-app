import type { Exercise, Session } from '@/domain/types'
import { mdLabel } from '@/domain'
import type { Tokens } from '@/theme/tokens'

interface ConfirmSheetProps {
  data: { ex: Exercise; sess: Session } | null
  tk: Tokens
  onConfirm: () => void
  onClose: () => void
}

/** 削除確認シート（取り消し不可を明示。FR-DEL-01）。 */
export function ConfirmSheet({ data, tk, onConfirm, onClose }: ConfirmSheetProps) {
  if (!data) return null
  return (
    <div
      style={{ position: 'absolute', inset: 0, zIndex: 60, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}
    >
      <div
        onClick={onClose}
        style={{ position: 'absolute', inset: 0, background: 'rgba(20,20,18,0.34)', animation: 'fadeUp .18s' }}
      />
      <div
        style={{
          position: 'relative',
          background: tk.card,
          borderTopLeftRadius: 22,
          borderTopRightRadius: 22,
          padding: '20px 18px 22px',
          boxShadow: '0 -10px 40px rgba(0,0,0,0.2)',
          animation: 'fadeUp .22s',
        }}
      >
        <div style={{ fontSize: 18, fontWeight: 900, color: tk.ink, marginBottom: 8 }}>記録を削除しますか？</div>
        <div style={{ fontSize: 14, color: tk.inkSoft, lineHeight: 1.6, marginBottom: 20 }}>
          {data.ex.name}（{mdLabel(data.sess.date)}）の記録を削除します。この操作は取り消せません。
        </div>
        <button
          onClick={onConfirm}
          style={{
            width: '100%',
            height: 52,
            borderRadius: 14,
            background: '#c4453a',
            color: '#fff',
            fontSize: 16,
            fontWeight: 800,
            marginBottom: 10,
          }}
        >
          削除する
        </button>
        <button
          onClick={onClose}
          style={{ width: '100%', height: 50, borderRadius: 14, background: tk.cardSoft, color: tk.ink, fontSize: 15, fontWeight: 700 }}
        >
          キャンセル
        </button>
      </div>
    </div>
  )
}
