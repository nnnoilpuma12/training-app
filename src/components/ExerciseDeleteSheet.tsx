import type { Exercise } from '@/domain/types'
import type { Tokens } from '@/theme/tokens'
import { ConfirmDialog } from './ConfirmDialog'

interface ExerciseDeleteSheetProps {
  /** 削除対象（null なら非表示）。 */
  ex: Exercise | null
  tk: Tokens
  /** 削除の実行。呼び出し後の画面遷移は呼び出し側が決める（FUT-03）。 */
  onConfirm: (id: string) => void
  onClose: () => void
}

/**
 * 種目の削除確認シート（種目詳細・種目選択の編集モードから開く）。
 * 論理削除なので記録自体は残る（DM-06）— その旨の説明文をここで一元管理する。
 */
export function ExerciseDeleteSheet({ ex, tk, onConfirm, onClose }: ExerciseDeleteSheetProps) {
  if (!ex) return null
  return (
    <ConfirmDialog
      tk={tk}
      label="種目を削除"
      title="種目を削除しますか？"
      body={
        <>
          「{ex.name}」を一覧から削除します。
          {ex.history.length > 0 &&
            `この種目の記録 ${ex.history.length} 件は残りますが、一覧・推移には表示されなくなります。`}
        </>
      }
      confirmLabel="削除する"
      onConfirm={() => {
        onClose()
        onConfirm(ex.id)
      }}
      onClose={onClose}
    />
  )
}
