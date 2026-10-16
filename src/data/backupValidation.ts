import type { ExerciseRow, SessionRow } from './types'

function object(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function text(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

export function isTimestamp(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    /^\d{4}-\d{2}-\d{2}T/.test(value) &&
    Number.isFinite(Date.parse(value))
  )
}

function metadata(row: Record<string, unknown>): boolean {
  return (
    text(row.id) &&
    isTimestamp(row.createdAt) &&
    isTimestamp(row.updatedAt) &&
    (row.deletedAt === null || isTimestamp(row.deletedAt))
  )
}

function nonnegative(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0
}

function dateKey(value: unknown): boolean {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T00:00:00.000Z`)
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
}

/** v1のtype欠落だけは旧形式として許可する。数値・メタ情報は黙って補正しない。 */
export function isBackupExercise(row: unknown, version: number): row is ExerciseRow {
  return (
    object(row) &&
    metadata(row) &&
    text(row.name) &&
    typeof row.reading === 'string' &&
    (['筋トレ', '回数', '有酸素'].includes(row.type as string) ||
      (version === 1 && row.type == null)) &&
    (row.muscle === undefined ||
      ['胸', '背中', '脚', '肩', '腕', '腹'].includes(row.muscle as string)) &&
    (row.weightStep === undefined || [1.25, 2.5, 5].includes(row.weightStep as number))
  )
}

export function isBackupSession(row: unknown): row is SessionRow {
  if (
    !object(row) ||
    !metadata(row) ||
    !text(row.exerciseId) ||
    !dateKey(row.date) ||
    !Array.isArray(row.sets)
  )
    return false
  if (
    !row.sets.every(
      (set) =>
        object(set) &&
        nonnegative(set.weight) &&
        nonnegative(set.reps) &&
        Number.isSafeInteger(set.reps),
    )
  )
    return false
  if (row.order !== undefined && (typeof row.order !== 'number' || !Number.isFinite(row.order)))
    return false
  return (
    row.cardio === undefined ||
    (object(row.cardio) &&
      nonnegative(row.cardio.durationSec) &&
      nonnegative(row.cardio.distanceKm))
  )
}

/** 重複ID・存在しない種目への参照は、置換前に拒否する。論理削除分の参照は有効。 */
export function hasValidBackupReferences(
  exercises: ExerciseRow[],
  sessions: SessionRow[],
): boolean {
  const ids = new Set(exercises.map((row) => row.id))
  return (
    ids.size === exercises.length &&
    new Set(sessions.map((row) => row.id)).size === sessions.length &&
    sessions.every((row) => ids.has(row.exerciseId))
  )
}
