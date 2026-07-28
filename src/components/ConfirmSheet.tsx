import type { Exercise, Session } from '@/domain/types'
import { mdLabel } from '@/domain'
import type { Tokens } from '@/theme/tokens'
import { ConfirmDialog } from './ConfirmDialog'

interface ConfirmSheetProps {
  data: { ex: Exercise; sess: Session } | null
  tk: Tokens
  onConfirm: () => void
  onClose: () => void
}

/** その日の記録（セッション）1件の削除確認（FR-DEL-01）。論理削除なので復元余地は残る。 */
export function ConfirmSheet({ data, tk, onConfirm, onClose }: ConfirmSheetProps) {
  if (!data) return null
  return (
    <ConfirmDialog
      tk={tk}
      label="記録を削除"
      title="記録を削除しますか？"
      body={`${data.ex.name}（${mdLabel(data.sess.date)}）の記録を削除します。この操作は取り消せません。`}
      confirmLabel="削除する"
      onConfirm={onConfirm}
      onClose={onClose}
    />
  )
}
