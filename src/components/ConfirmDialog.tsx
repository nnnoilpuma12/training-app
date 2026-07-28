import type { ReactNode } from 'react'
import type { Tokens } from '@/theme/tokens'
import { FS } from '@/theme/metrics'
import { BottomSheet } from './BottomSheet'
import { Button } from './Button'

interface ConfirmDialogProps {
  tk: Tokens
  /** ダイアログの aria-label（例「記録を削除」）。 */
  label: string
  /** 見出し（例「記録を削除しますか？」）。 */
  title: string
  /** 説明文。強調を含む場合があるので ReactNode で受ける。 */
  body: ReactNode
  /** 実行ボタンの文言（例「削除する」）。 */
  confirmLabel: string
  onConfirm: () => void
  onClose: () => void
}

/**
 * 取り消せない操作の確認ボトムシート（記録削除・種目削除・バックアップ読み込み）。
 * 各所にコピペされていた「見出し＋説明＋danger ボタン＋キャンセル」を集約する。
 * 最前面（zIndex 60）に出す前提で、閉じ操作・フォーカストラップは BottomSheet が担う。
 */
export function ConfirmDialog({
  tk,
  label,
  title,
  body,
  confirmLabel,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  return (
    <BottomSheet tk={tk} label={label} zIndex={60} onClose={onClose}>
      <div style={{ fontSize: FS.ui, fontWeight: 500, color: tk.ink, marginBottom: 8 }}>
        {title}
      </div>
      <div style={{ fontSize: FS.body, color: tk.inkSoft, lineHeight: 1.6, marginBottom: 24 }}>
        {body}
      </div>
      <Button tk={tk} variant="danger" onClick={onConfirm} style={{ marginBottom: 10 }}>
        {confirmLabel}
      </Button>
      <Button tk={tk} variant="secondary" onClick={onClose} style={{ fontSize: 15 }}>
        キャンセル
      </Button>
    </BottomSheet>
  )
}
