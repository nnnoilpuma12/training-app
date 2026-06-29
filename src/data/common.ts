import type { Table, UpdateSpec } from 'dexie'
import type {
  CardioEntry,
  DateKey,
  ExerciseType,
  Muscle,
  SetEntry,
  WeightStep,
} from '@/domain/types'
import type { SessionRow } from './types'

/** 永続化行の共通ヘルパー。repository の書込関数から重複を集約し、単体テスト可能にする。 */

export function uuid(): string {
  return crypto.randomUUID()
}

export function nowISO(): string {
  return new Date().toISOString()
}

/** 永続化対象は {weight,reps} のみ（DM-03）。UI 都合の派生値を落とす。 */
export function cleanSets(sets: SetEntry[]): SetEntry[] {
  return sets.map((s) => ({ weight: s.weight, reps: s.reps }))
}

/** 有酸素は {durationSec, distanceKm} のみ（DM-03）。ペースなど派生は保存しない。 */
export function cleanCardio(c: CardioEntry): CardioEntry {
  return { durationSec: c.durationSec, distanceKm: c.distanceKm }
}

/**
 * 種目フィールドをタイプ別に正規化する。
 * muscle は筋トレ・回数のみ、weightStep は筋トレのみ持つ（有酸素は両方未設定）。
 * add/update で同一の分岐になるためここに集約する。
 */
export function normalizeExerciseFields(input: {
  type: ExerciseType
  muscle?: Muscle
  weightStep?: WeightStep
}): { muscle: Muscle | undefined; weightStep: WeightStep | undefined } {
  const isCardio = input.type === '有酸素'
  const isStrength = input.type === '筋トレ'
  return {
    muscle: isCardio ? undefined : input.muscle,
    weightStep: isStrength ? input.weightStep : undefined,
  }
}

/**
 * セッション行を組み立てる。筋トレ/回数は sets、有酸素は sets=[] + cardio。
 * 日コピーは createdAt をずらして相対順序を保つため ts を渡せる。
 */
export function buildSessionRow(input: {
  exerciseId: string
  date: DateKey
  sets: SetEntry[]
  cardio?: CardioEntry
  ts?: string
}): SessionRow {
  const ts = input.ts ?? nowISO()
  return {
    id: uuid(),
    exerciseId: input.exerciseId,
    date: input.date,
    sets: cleanSets(input.sets),
    ...(input.cardio ? { cardio: cleanCardio(input.cardio) } : {}),
    createdAt: ts,
    updatedAt: ts,
    deletedAt: null,
  }
}

/** 論理削除（DM-06）。deletedAt と updatedAt に同一タイムスタンプを打つ。物理削除はしない。 */
export async function softDelete<T extends { deletedAt: string | null; updatedAt: string }>(
  table: Table<T, string>,
  id: string,
): Promise<void> {
  const ts = nowISO()
  await table.update(id, { deletedAt: ts, updatedAt: ts } as unknown as UpdateSpec<T>)
}
