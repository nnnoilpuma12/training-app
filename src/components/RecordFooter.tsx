import type { Tokens } from '@/theme/tokens'
import { Button } from './Button'

interface RecordFooterProps {
  tk: Tokens
  /** 編集中は「更新する」。 */
  isEdit: boolean
  /** 書込中（連打による同日重複登録を防ぐ。FR-REC-09 / FR-CARDIO-02）。 */
  busy: boolean
  disabled?: boolean
  completedCount?: number
  onSave: () => void
}

/**
 * 記録画面（筋トレ/回数・有酸素）下端の保存バー。
 * busy 中は無効化 + ラベル差し替え + 3ドットパルス（Button が担う）。
 * 幅・高さは常時固定でレイアウトジャンプを起こさない。
 */
export function RecordFooter({
  tk,
  isEdit,
  busy,
  disabled,
  completedCount,
  onSave,
}: RecordFooterProps) {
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
        disabled={disabled}
        style={{ letterSpacing: '0.01em' }}
      >
        {completedCount == null
          ? isEdit
            ? '更新する'
            : '保存する'
          : disabled
            ? '完了したセットを選択'
            : isEdit
              ? `完了 ${completedCount}セットを更新`
              : `完了 ${completedCount}セットを保存`}
      </Button>
    </div>
  )
}
