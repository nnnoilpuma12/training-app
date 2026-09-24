import { describe, expect, it } from 'vitest'
import type { Exercise, Session } from '../types'
import {
  contributionLevel,
  contributionsByDate,
  contributionSummary,
  contributionWeeks,
} from '../contributions'

const session = (id: string, date = '2026-09-24'): Session => ({
  id,
  date,
  sets: [{ weight: 0, reps: 8 }],
})
const exercise = (id: string, history: Session[], type: Exercise['type'] = '筋トレ'): Exercise => ({
  id,
  name: id,
  reading: id,
  type,
  history,
})

describe('トレーニングのコミット', () => {
  it('同じ日・種目は1件。セット追加・重複履歴・再保存でも増えない', () => {
    const a = session('a')
    a.sets.push({ weight: 50, reps: 10 })
    const days = contributionsByDate(
      [
        exercise('bench', [a, session('b')]),
        exercise('squat', [session('c')]),
        exercise(
          'run',
          [{ ...session('d'), sets: [], cardio: { durationSec: 1200, distanceKm: 0 } }],
          '有酸素',
        ),
      ],
      '2026-09-24',
    )
    expect([...days]).toEqual([['2026-09-24', 3]])
    expect(contributionSummary(days, '2026-09-01', '2026-09-30')).toEqual({
      activeDays: 1,
      commits: 3,
    })
  })

  it('無効・空・削除済み・未来日の履歴を除外し、日跨ぎで未来の実績が加わる', () => {
    const history = [
      { ...session('empty'), sets: [] },
      { ...session('zero'), sets: [{ weight: 20, reps: 0 }] },
      { ...session('invalid'), sets: [{ weight: 20, reps: NaN }] },
      { ...session('deleted'), deletedAt: '2026-09-24T12:00:00Z' },
      session('future', '2026-09-25'),
    ]
    const exercises = [
      exercise('a', history),
      { ...exercise('deleted', [session('x')]), deletedAt: '2026-09-24' },
      exercise(
        'cardio',
        [{ ...session('c'), sets: [], cardio: { durationSec: 0, distanceKm: 0 } }],
        '有酸素',
      ),
    ]
    expect(contributionsByDate(exercises, '2026-09-24').size).toBe(0)
    expect([...contributionsByDate(exercises, '2026-09-25')]).toEqual([['2026-09-25', 1]])
  })

  it('回数種目・距離だけの有酸素を数え、createdAtではなく実施日を使う', () => {
    const exercises = [
      exercise(
        'reps',
        [{ ...session('a', '2024-02-29'), createdAt: '2026-09-24T23:00:00Z' }],
        '回数',
      ),
      exercise(
        'run',
        [{ ...session('b', '2024-02-29'), sets: [], cardio: { durationSec: 0, distanceKm: 3 } }],
        '有酸素',
      ),
    ]
    const days = contributionsByDate(exercises, '2026-09-24')
    expect(days.get('2024-02-29')).toBe(2)
    expect(contributionSummary(days, '2026-01-01', '2026-12-31')).toEqual({
      activeDays: 0,
      commits: 0,
    })
  })

  it('最後の有効履歴を削除したときだけその種目の草が減る', () => {
    const ex = exercise('bench', [session('a'), session('b')])
    ex.history[0]!.deletedAt = 'deleted'
    expect(contributionsByDate([ex], '2026-09-24').get('2026-09-24')).toBe(1)
    ex.history[1]!.deletedAt = 'deleted'
    expect(contributionsByDate([ex], '2026-09-24').size).toBe(0)
    ex.history[1]!.deletedAt = null
    expect(contributionsByDate([ex], '2026-09-24').get('2026-09-24')).toBe(1)
  })

  it('4件以上でも実件数を保ち、色だけを4段階で打ち止めにする', () => {
    expect(contributionLevel(0)).toBe(0)
    expect(contributionLevel(3)).toBe(3)
    expect(contributionLevel(12)).toBe(4)
    expect(contributionSummary(new Map([['2026-09-24', 12]]), '2026-09-24', '2026-09-24')).toEqual({
      activeDays: 1,
      commits: 12,
    })
  })
})

describe('活動マップの日付配置', () => {
  it('年末の1日を切り落とさず、54列になる年も扱う', () => {
    const weeks = contributionWeeks('2000-01-01', '2000-12-31')
    expect(weeks).toHaveLength(54)
    expect(weeks.flat()).toContain('2000-02-29')
    expect(weeks.at(-1)?.[0]).toBe('2000-12-31')
    expect(new Set(weeks.flat()).size).toBe(54 * 7)
  })

  it('13週間・年跨ぎ・DST前後でも日付を連続させる', () => {
    expect(contributionWeeks('2025-12-28', '2026-03-28')).toHaveLength(13)
    expect(contributionWeeks('2026-03-07', '2026-03-10').flat()).toEqual([
      '2026-03-01',
      '2026-03-02',
      '2026-03-03',
      '2026-03-04',
      '2026-03-05',
      '2026-03-06',
      '2026-03-07',
      '2026-03-08',
      '2026-03-09',
      '2026-03-10',
      '2026-03-11',
      '2026-03-12',
      '2026-03-13',
      '2026-03-14',
    ])
  })
})
