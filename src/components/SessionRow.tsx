import type { Exercise, Session } from '@/domain/types'
import type { Tokens } from '@/theme/tokens'
import { Ic } from './icons'
import { IconButton } from './IconButton'
import { PBBadge } from './PBBadge'
import { SessionChips } from './SessionChips'

interface SessionRowProps {
  ex: Exercise
  sess: Session
  /** その記録が自己ベストか（判定は domain の sessionSetPB。BL-06）。 */
  pb: boolean
  tk: Tokens
  /** 行タップ＝その記録の編集（FR-REC-09）。 */
  onEdit: () => void
  onDelete: () => void
  /** 省スペース版（カレンダーの日別一覧。文字と余白を一段小さく、地色を敷かない）。 */
  dense?: boolean
}

/**
 * ある日の記録1件を表す行（ホームのその日の記録一覧・カレンダーの日別一覧）。
 * 「タップで編集」＋右端の削除、種目名・自己ベスト・計測値チップという構成は共通で、
 * 一覧の密度だけが違うため dense で切り替える。
 */
export function SessionRow({ ex, sess, pb, tk, onEdit, onDelete, dense = false }: SessionRowProps) {
  return (
    <div style={{ display: 'flex', alignItems: 'stretch', borderBottom: `1px solid ${tk.line}` }}>
      <button
        onClick={onEdit}
        style={{
          flex: 1,
          minWidth: 0,
          textAlign: 'left',
          background: dense ? 'transparent' : tk.card,
          border: 'none',
          borderRadius: 0,
          padding: dense ? '14px 0' : '16px 0',
          display: 'block',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: dense ? undefined : 'space-between',
            gap: dense ? 6 : 8,
            marginBottom: 8,
          }}
        >
          <span style={{ fontSize: dense ? 15 : 16, fontWeight: 500, color: tk.ink }}>
            {ex.name}
          </span>
          {pb && <PBBadge tk={tk} label={dense ? 'ベスト' : undefined} dense={dense} />}
        </div>
        <SessionChips
          type={ex.type}
          sess={sess}
          tk={tk}
          size={dense ? 'sm' : undefined}
          dimUnit={dense ? false : undefined}
        />
      </button>
      <IconButton
        label="削除"
        onClick={onDelete}
        // 行の高さいっぱいに伸ばす（行内の縦中央にアイコンを置く）。
        style={{ width: 48, height: 'auto', flexShrink: 0 }}
      >
        {Ic.del(tk.inkFaint, 18)}
      </IconButton>
    </div>
  )
}
