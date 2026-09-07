import type { Exercise } from '@/domain/types'
import type { ExerciseRow, SessionRow } from './types'

/**
 * 正規化行 → ドメインのネスト構造（Exercise{history}）へ再構成（ARC-15）。
 * 論理削除済みを除外し、history を date / createdAt 昇順（古い→新しい）に整える。
 * 純粋関数なので IndexedDB なしで単体テストできる。
 */
export function assembleExercises(exRows: ExerciseRow[], sessRows: SessionRow[]): Exercise[] {
  const byExercise = new Map<string, SessionRow[]>()
  for (const s of sessRows) {
    if (s.deletedAt) continue
    const arr = byExercise.get(s.exerciseId)
    if (arr) arr.push(s)
    else byExercise.set(s.exerciseId, [s])
  }

  const result: Exercise[] = []
  for (const ex of exRows) {
    if (ex.deletedAt) continue
    const history = (byExercise.get(ex.id) ?? [])
      .slice()
      .sort((a, b) => {
        if (a.date !== b.date) return a.date < b.date ? -1 : 1
        return a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : 0
      })
      .map((s) => ({
        id: s.id,
        date: s.date,
        sets: s.sets,
        cardio: s.cardio,
        order: s.order,
        createdAt: s.createdAt,
      }))
    result.push({
      id: ex.id,
      name: ex.name,
      reading: ex.reading,
      // 旧データ（type 無し）は念のため '筋トレ' とみなす（DB upgrade のフォールバック）。
      type: ex.type ?? '筋トレ',
      muscle: ex.muscle,
      weightStep: ex.weightStep,
      history,
    })
  }
  return result
}
