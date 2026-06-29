import type { ExerciseType, Session } from '@/domain/types'
import { cardioLabel } from '@/domain'
import type { Tokens } from '@/theme/tokens'

interface SessionChipsProps {
  /** 種目タイプで表示軸を分岐する（有酸素=時間/距離/ペース、回数=回数、筋トレ=重さ×回数）。 */
  type: ExerciseType
  sess: Session
  tk: Tokens
  /** チップの大きさ。'md'（既定, 13px / 4px12px）と 'sm'（12px / 4px10px）。 */
  size?: 'md' | 'sm'
  /** 重さ単位 kg を淡色にするか（既定 true）。カレンダーは false。 */
  dimUnit?: boolean
}

/**
 * セッションの内容チップ（FR-CARDIO-03 / FR-REPS-01）。TodayLog / Detail / Calendar で
 * 重複していた表示ロジックを集約。各画面の既存見た目を保つため size / dimUnit で差を吸収する。
 */
export function SessionChips({ type, sess, tk, size = 'md', dimUnit = true }: SessionChipsProps) {
  const chipStyle = {
    fontSize: size === 'sm' ? 12 : 13,
    fontWeight: 500,
    color: tk.inkSoft,
    background: tk.cardSoft,
    padding: size === 'sm' ? '4px 10px' : '4px 12px',
    borderRadius: 9999,
  } as const

  if (type === '有酸素' && sess.cardio) {
    return <span style={{ ...chipStyle, display: 'inline-block' }}>{cardioLabel(sess.cardio)}</span>
  }

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
      {sess.sets.map((s, j) => (
        <span key={j} style={chipStyle}>
          {type === '回数' ? (
            `${s.reps}回`
          ) : dimUnit ? (
            <>
              {s.weight}
              <span style={{ opacity: 0.6 }}>kg</span> × {s.reps}
            </>
          ) : (
            `${s.weight}kg × ${s.reps}`
          )}
        </span>
      ))}
    </div>
  )
}
