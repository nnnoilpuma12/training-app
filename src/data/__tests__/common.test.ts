import { describe, expect, it } from 'vitest'
import { buildSessionRow, cleanCardio, cleanSets, normalizeExerciseFields } from '../common'

describe('normalizeExerciseFields', () => {
  it('筋トレは muscle と weightStep を保持する', () => {
    expect(normalizeExerciseFields({ type: '筋トレ', muscle: '胸', weightStep: 2.5 })).toEqual({
      muscle: '胸',
      weightStep: 2.5,
    })
  })

  it('回数は muscle を保持し weightStep を落とす', () => {
    expect(normalizeExerciseFields({ type: '回数', muscle: '背中', weightStep: 2.5 })).toEqual({
      muscle: '背中',
      weightStep: undefined,
    })
  })

  it('有酸素は muscle・weightStep の両方を落とす', () => {
    expect(normalizeExerciseFields({ type: '有酸素', muscle: '脚', weightStep: 5 })).toEqual({
      muscle: undefined,
      weightStep: undefined,
    })
  })
})

describe('cleanSets / cleanCardio', () => {
  it('セットは weight/reps 以外の派生値を落とす', () => {
    const dirty = [{ weight: 60, reps: 5, oneRM: 70 } as never]
    expect(cleanSets(dirty)).toEqual([{ weight: 60, reps: 5 }])
  })

  it('有酸素は durationSec/distanceKm のみ残す', () => {
    const dirty = { durationSec: 1800, distanceKm: 5, pace: 6 } as never
    expect(cleanCardio(dirty)).toEqual({ durationSec: 1800, distanceKm: 5 })
  })
})

describe('buildSessionRow', () => {
  it('筋トレ行は cardio を持たず sets をクリーンする', () => {
    const row = buildSessionRow({
      exerciseId: 'ex1',
      date: '2026-06-29',
      sets: [{ weight: 50, reps: 8 }],
    })
    expect(row.exerciseId).toBe('ex1')
    expect(row.date).toBe('2026-06-29')
    expect(row.sets).toEqual([{ weight: 50, reps: 8 }])
    expect(row.cardio).toBeUndefined()
    expect(row.deletedAt).toBeNull()
    expect(row.createdAt).toBe(row.updatedAt)
    expect(typeof row.id).toBe('string')
  })

  it('有酸素行は sets=[] で cardio を持つ', () => {
    const row = buildSessionRow({
      exerciseId: 'ex2',
      date: '2026-06-29',
      sets: [],
      cardio: { durationSec: 1200, distanceKm: 3 },
    })
    expect(row.sets).toEqual([])
    expect(row.cardio).toEqual({ durationSec: 1200, distanceKm: 3 })
  })

  it('ts を渡すと createdAt/updatedAt に反映される（日コピーの相対順序）', () => {
    const ts = '2026-01-01T00:00:00.000Z'
    const row = buildSessionRow({ exerciseId: 'ex3', date: '2026-01-01', sets: [], ts })
    expect(row.createdAt).toBe(ts)
    expect(row.updatedAt).toBe(ts)
  })
})
