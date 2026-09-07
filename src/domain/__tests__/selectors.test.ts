import { describe, it, expect } from 'vitest'
import {
  prevSessionBefore,
  sessionOnDate,
  initialSetsForDate,
  sessionSetPB,
  logForDate,
  workoutDates,
} from '../selectors'
import type { Exercise } from '../types'

const ex = (): Exercise => ({
  id: 'x',
  name: 'ベンチプレス',
  reading: 'ベンチプレス',
  type: '筋トレ',
  muscle: '胸',
  weightStep: 2.5,
  history: [
    { id: 's1', date: '2026-06-01', sets: [{ weight: 50, reps: 8 }] },
    { id: 's2', date: '2026-06-03', sets: [{ weight: 55, reps: 8 }] },
    { id: 's3', date: '2026-06-05', sets: [{ weight: 52.5, reps: 8 }] },
  ],
})

const emptyEx = (weightStep: 1.25 | 2.5 | 5): Exercise => ({
  id: 'e',
  name: 'new',
  reading: 'new',
  type: '筋トレ',
  muscle: '胸',
  weightStep,
  history: [],
})

describe('prevSessionBefore (BL-07)', () => {
  it('指定日より前で最も新しいセッション', () => {
    expect(prevSessionBefore(ex(), '2026-06-05')?.id).toBe('s2')
    expect(prevSessionBefore(ex(), '2026-06-03')?.id).toBe('s1')
  })
  it('前が無ければ null', () => {
    expect(prevSessionBefore(ex(), '2026-06-01')).toBeNull()
  })
  it('excludeId で編集中の自分自身を除外', () => {
    // 06-04 の直前は通常 s2(06-03)。s2 を除外すると s1(06-01)。
    expect(prevSessionBefore(ex(), '2026-06-04', 's2')?.id).toBe('s1')
  })
})

describe('sessionOnDate (追加導線の重複防止)', () => {
  it('該当日のセッションを返す', () => {
    expect(sessionOnDate(ex(), '2026-06-03')?.id).toBe('s2')
  })
  it('記録の無い日は null', () => {
    expect(sessionOnDate(ex(), '2026-06-02')).toBeNull()
  })
  it('同日複数は createdAt 最大（最新）を返す', () => {
    const e: Exercise = {
      ...emptyEx(2.5),
      history: [
        {
          id: 'old',
          date: '2026-06-10',
          sets: [{ weight: 1, reps: 1 }],
          createdAt: '2026-06-10T09:00:00Z',
        },
        {
          id: 'new',
          date: '2026-06-10',
          sets: [{ weight: 2, reps: 2 }],
          createdAt: '2026-06-10T11:00:00Z',
        },
      ],
    }
    expect(sessionOnDate(e, '2026-06-10')?.id).toBe('new')
  })
})

describe('initialSetsForDate (FR-REC-01 / 鉄則1)', () => {
  it('編集中はそのセッションのセットを複製', () => {
    const edit = { id: 's2', date: '2026-06-03', sets: [{ weight: 55, reps: 8 }] }
    const got = initialSetsForDate(ex(), '2026-06-03', edit)
    expect(got).toEqual([{ weight: 55, reps: 8 }])
    expect(got).not.toBe(edit.sets) // コピーであること
  })
  it('新規は前回値をプリセット', () => {
    expect(initialSetsForDate(ex(), '2026-06-04')).toEqual([{ weight: 55, reps: 8 }])
  })
  it('履歴なし: 刻み 5 → 40kg×10×3', () => {
    expect(initialSetsForDate(emptyEx(5), '2026-06-04')).toEqual([
      { weight: 40, reps: 10 },
      { weight: 40, reps: 10 },
      { weight: 40, reps: 10 },
    ])
  })
  it('履歴なし: 刻み 2.5 → 20kg', () => {
    expect(initialSetsForDate(emptyEx(2.5), '2026-06-04')[0]).toEqual({ weight: 20, reps: 10 })
  })
  it('履歴なし: 刻み 1.25 → 10kg', () => {
    expect(initialSetsForDate(emptyEx(1.25), '2026-06-04')[0]).toEqual({ weight: 10, reps: 10 })
  })
})

describe('sessionSetPB (BL-06: 記録時点PB)', () => {
  it('過去最高を上回るセッションは true', () => {
    const e = ex()
    const s2 = e.history[1]! // 55×8 = 69.7、prior は s1 の 63.3
    expect(sessionSetPB(e, s2)).toBe(true)
  })
  it('過去最高を下回るセッションは false', () => {
    const e = ex()
    const s3 = e.history[2]! // 52.5×8 = 66.5、prior は s2 の 69.7
    expect(sessionSetPB(e, s3)).toBe(false)
  })
  it('同日の先行セッションも過去最高に含める', () => {
    const e: Exercise = {
      ...emptyEx(2.5),
      history: [
        {
          id: 'same-day-high',
          date: '2026-06-10',
          sets: [{ weight: 60, reps: 8 }],
          createdAt: '2026-06-10T09:00:00Z',
        },
        {
          id: 'same-day-low',
          date: '2026-06-10',
          sets: [{ weight: 50, reps: 8 }],
          createdAt: '2026-06-10T10:00:00Z',
        },
      ],
    }

    expect(sessionSetPB(e, e.history[1]!)).toBe(false)
  })
})

describe('logForDate / workoutDates', () => {
  it('指定日の {ex,sess} を返す', () => {
    const log = logForDate([ex()], '2026-06-03')
    expect(log).toHaveLength(1)
    expect(log[0]!.sess.id).toBe('s2')
  })
  it('記録の無い日は空', () => {
    expect(logForDate([ex()], '2026-06-02')).toHaveLength(0)
  })
  it('全実施日の集合', () => {
    const dates = workoutDates([ex()])
    expect(dates).toEqual(new Set(['2026-06-01', '2026-06-03', '2026-06-05']))
  })

  it('同一日は手動並び順(order)昇順で並ぶ', () => {
    const a: Exercise = {
      ...emptyEx(2.5),
      id: 'a',
      history: [{ id: 'sa', date: '2026-06-10', sets: [{ weight: 1, reps: 1 }], order: 2 }],
    }
    const b: Exercise = {
      ...emptyEx(2.5),
      id: 'b',
      history: [{ id: 'sb', date: '2026-06-10', sets: [{ weight: 1, reps: 1 }], order: 0 }],
    }
    const c: Exercise = {
      ...emptyEx(2.5),
      id: 'c',
      history: [{ id: 'sc', date: '2026-06-10', sets: [{ weight: 1, reps: 1 }], order: 1 }],
    }
    const log = logForDate([a, b, c], '2026-06-10')
    expect(log.map((r) => r.sess.id)).toEqual(['sb', 'sc', 'sa'])
  })

  it('order 未設定は createdAt(記録順)で並び、order 付きより後ろ', () => {
    const a: Exercise = {
      ...emptyEx(2.5),
      id: 'a',
      // createdAt 降順だが記録順(昇順)で並ぶべき
      history: [
        {
          id: 'sa',
          date: '2026-06-10',
          sets: [{ weight: 1, reps: 1 }],
          createdAt: '2026-06-10T10:00:00Z',
        },
      ],
    }
    const b: Exercise = {
      ...emptyEx(2.5),
      id: 'b',
      history: [
        {
          id: 'sb',
          date: '2026-06-10',
          sets: [{ weight: 1, reps: 1 }],
          createdAt: '2026-06-10T09:00:00Z',
        },
      ],
    }
    const pinned: Exercise = {
      ...emptyEx(2.5),
      id: 'p',
      history: [
        {
          id: 'sp',
          date: '2026-06-10',
          sets: [{ weight: 1, reps: 1 }],
          order: 0,
          createdAt: '2026-06-10T11:00:00Z',
        },
      ],
    }
    const log = logForDate([a, b, pinned], '2026-06-10')
    // order 付き(sp)が先頭、残りは createdAt 昇順(sb→sa)。
    expect(log.map((r) => r.sess.id)).toEqual(['sp', 'sb', 'sa'])
  })
})
