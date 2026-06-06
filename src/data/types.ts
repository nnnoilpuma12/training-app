import type { DateKey, Muscle, SetEntry, WeightStep } from '@/domain/types'

/**
 * 永続化行（正規化・DM-04）。表示用のネスト構造（domain/types）とは分離し、
 * UUID(DM-05) / updatedAt・論理削除(DM-06) のメタを持つ。
 */
export interface ExerciseRow {
  id: string
  name: string
  reading: string
  muscle: Muscle
  weightStep: WeightStep
  createdAt: string
  updatedAt: string
  deletedAt: string | null
}

export interface SessionRow {
  id: string
  exerciseId: string
  date: DateKey
  sets: SetEntry[]
  createdAt: string
  updatedAt: string
  deletedAt: string | null
}
