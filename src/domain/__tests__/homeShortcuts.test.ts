import { describe, expect, it } from 'vitest'
import {
  normalizeHomeShortcutsPreference,
  rankHomeShortcuts,
  resolveHomeShortcutIds,
} from '../homeShortcuts'
import type { Exercise, Session } from '../types'

function exercise(id: string, dates: string[]): Exercise {
  return {
    id,
    name: id,
    reading: id,
    type: '筋トレ',
    muscle: '胸',
    weightStep: 2.5,
    history: dates.map((date, index): Session => ({
      id: `${id}-${index}`,
      date,
      sets: [{ weight: 40, reps: 8 }],
    })),
  }
}

describe('rankHomeShortcuts', () => {
  it('直近90日の実施日数を優先し、同日の重複は1日と数える', () => {
    const a = exercise('a', ['2026-09-20', '2026-09-20', '2026-09-21'])
    const b = exercise('b', ['2026-09-18', '2026-09-19', '2026-09-22'])

    expect(rankHomeShortcuts([a, b], '2026-09-25')).toEqual(['b', 'a'])
  })

  it('90日以内の頻度が同じなら最終実施日の新しい種目を優先し、未来日は除く', () => {
    const a = exercise('a', ['2026-06-01', '2026-09-24'])
    const b = exercise('b', ['2026-09-20', '2026-10-01'])

    expect(rankHomeShortcuts([a, b], '2026-09-25')).toEqual(['a', 'b'])
  })

  it('履歴がある種目だけを最大4件返す', () => {
    const exercises = ['a', 'b', 'c', 'd', 'e'].map((id, index) =>
      exercise(id, [`2026-09-${String(20 - index).padStart(2, '0')}`]),
    )
    exercises.push(exercise('empty', []))

    expect(rankHomeShortcuts(exercises, '2026-09-25')).toHaveLength(4)
    expect(rankHomeShortcuts(exercises, '2026-09-25')).not.toContain('empty')
  })
})

describe('ホーム種目設定', () => {
  it('manualは重複・不明IDを除き、明示的な空配列を維持する', () => {
    const exercises = [exercise('a', []), exercise('b', [])]
    expect(
      resolveHomeShortcutIds(
        exercises,
        { mode: 'manual', exerciseIds: ['b', 'gone', 'b', 'a'] },
        '2026-09-25',
      ),
    ).toEqual(['b', 'a'])
    expect(
      resolveHomeShortcutIds(exercises, { mode: 'manual', exerciseIds: [] }, '2026-09-25'),
    ).toEqual([])
  })

  it('不正な設定はautoへ戻し、manualは4件までに正規化する', () => {
    expect(normalizeHomeShortcutsPreference({ mode: 'manual', exerciseIds: 'bad' })).toEqual({
      mode: 'auto',
    })
    expect(
      normalizeHomeShortcutsPreference({
        mode: 'manual',
        exerciseIds: ['a', 'a', 'b', 'c', 'd', 'e'],
      }),
    ).toEqual({ mode: 'manual', exerciseIds: ['a', 'b', 'c', 'd'] })
  })
})
