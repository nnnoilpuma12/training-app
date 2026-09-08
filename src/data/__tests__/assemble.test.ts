import { describe, it, expect } from 'vitest'
import { assembleExercises } from '../assemble'
import type { ExerciseRow, SessionRow } from '../types'

const exRow = (id: string, over: Partial<ExerciseRow> = {}): ExerciseRow => ({
  id,
  name: id,
  reading: id,
  type: '筋トレ',
  muscle: '胸',
  weightStep: 2.5,
  createdAt: 't',
  updatedAt: 't',
  deletedAt: null,
  ...over,
})

const sessRow = (
  id: string,
  exerciseId: string,
  date: string,
  over: Partial<SessionRow> = {},
): SessionRow => ({
  id,
  exerciseId,
  date,
  sets: [{ weight: 50, reps: 8 }],
  createdAt: 't',
  updatedAt: 't',
  deletedAt: null,
  ...over,
})

describe('assembleExercises (正規化 → ネスト再構成)', () => {
  it('history を date 昇順に整え、種目に紐付ける', () => {
    const out = assembleExercises(
      [exRow('a')],
      [
        sessRow('s3', 'a', '2026-06-05'),
        sessRow('s1', 'a', '2026-06-01'),
        sessRow('s2', 'a', '2026-06-03'),
      ],
    )
    expect(out).toHaveLength(1)
    expect(out[0]!.history.map((s) => s.id)).toEqual(['s1', 's2', 's3'])
  })

  it('同日の history を createdAt 昇順に整える', () => {
    const out = assembleExercises(
      [exRow('a')],
      [
        sessRow('late', 'a', '2026-06-01', { createdAt: '2026-06-01T11:00:00Z' }),
        sessRow('early', 'a', '2026-06-01', { createdAt: '2026-06-01T09:00:00Z' }),
      ],
    )

    expect(out[0]!.history.map((s) => s.id)).toEqual(['early', 'late'])
  })

  it('論理削除されたセッションを除外する', () => {
    const out = assembleExercises(
      [exRow('a')],
      [
        sessRow('s1', 'a', '2026-06-01'),
        sessRow('s2', 'a', '2026-06-03', { deletedAt: '2026-06-04T00:00:00Z' }),
      ],
    )
    expect(out[0]!.history.map((s) => s.id)).toEqual(['s1'])
  })

  it('論理削除された種目を除外する', () => {
    const out = assembleExercises(
      [exRow('a'), exRow('b', { deletedAt: '2026-06-04T00:00:00Z' })],
      [sessRow('s1', 'a', '2026-06-01'), sessRow('s2', 'b', '2026-06-02')],
    )
    expect(out.map((e) => e.id)).toEqual(['a'])
  })

  it('履歴の無い種目は空の history を持つ', () => {
    const out = assembleExercises([exRow('a')], [])
    expect(out[0]!.history).toEqual([])
  })

  it('有酸素種目: type と cardio を保持し、sets は空のまま通す（FR-CARDIO-02）', () => {
    const out = assembleExercises(
      [exRow('run', { type: '有酸素', muscle: undefined, weightStep: undefined })],
      [
        sessRow('c1', 'run', '2026-06-01', {
          sets: [],
          cardio: { durationSec: 1800, distanceKm: 5 },
        }),
      ],
    )
    expect(out[0]!.type).toBe('有酸素')
    expect(out[0]!.history[0]!.sets).toEqual([])
    expect(out[0]!.history[0]!.cardio).toEqual({ durationSec: 1800, distanceKm: 5 })
  })

  it('type 無しの旧データは 筋トレ にフォールバックする（DB upgrade 互換）', () => {
    const out = assembleExercises(
      [exRow('legacy', { type: undefined as unknown as ExerciseRow['type'] })],
      [],
    )
    expect(out[0]!.type).toBe('筋トレ')
  })

  it('ドメイン形に余計なメタ（exerciseId/updatedAt）を含めない', () => {
    const out = assembleExercises([exRow('a')], [sessRow('s1', 'a', '2026-06-01', { order: 2 })])
    expect(out[0]!.history[0]!).toEqual({
      id: 's1',
      date: '2026-06-01',
      sets: [{ weight: 50, reps: 8 }],
      order: 2,
      createdAt: 't',
    })
    // 余計なメタは持ち込まない。
    expect(out[0]!.history[0]!).not.toHaveProperty('exerciseId')
    expect(out[0]!.history[0]!).not.toHaveProperty('updatedAt')
  })
})
