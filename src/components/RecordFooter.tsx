import type { Tokens } from '@/theme/tokens'
import { Button } from './Button'

interface RecordFooterProps {
  tk: Tokens
  /** 編集中は「更新する」。 */
  isEdit: boolean
  /** 書込中（連打による同日重複登録を防ぐ。FR-REC-09 / FR-CARDIO-02）。 */
  busy: boolean
  /** 筋トレ・回数種目で保存対象のセット数を表示する。有酸素では未指定。 */
  setCount?: number
  disabled?: boolean
  onSave: () => void
}

/**
 * 記録画面（筋トレ/回数・有酸素）下端の保存バー。
 * busy 中は無効化 + ラベル差し替え + 3ドットパルス（Button が担う）。
 * 幅・高さは常時固定でレイアウトジャンプを起こさない。
 */
export function RecordFooter({ tk, isEdit, busy, setCount, disabled, onSave }: RecordFooterProps) {
  const action = isEdit ? '更新' : '保存'
  const label = setCount === undefined ? `${action}する` : `${setCount}セットを${action}`

  return (
    <div
      style={{
        flexShrink: 0,
        padding: '12px 18px calc(14px + var(--safe-bottom))',
        background: tk.bg,
        borderTop: `1px solid ${tk.line}`,
      }}
    >
      <Button
        tk={tk}
        data-nodrag
        onClick={onSave}
        busy={busy}
        aria-busy={busy || undefined}
        disabled={disabled}
        style={{ letterSpacing: '0.01em' }}
      >
        {label}
      </Button>
    </div>
  )
}
