import { describe, it, expect } from 'vitest'
import {
  est1RM,
  sessionTop1RM,
  sessionBest,
  lastSession,
  exercisePB,
} from '../calculations'
import type { Exercise } from '../types'

describe('est1RM (BL-01: Epley, 小数第1位丸め)', () => {
  it('50kg×8 → 63.3', () => {
    expect(est1RM(50, 8)).toBe(63.3)
  })
  it('60kg×10 → ちょうど 80', () => {
    expect(est1RM(60, 10)).toBe(80)
  })
  it('100kg×1 → 103.3', () => {
    expect(est1RM(100, 1)).toBe(103.3)
  })
  it('weight×1 は丸め後ほぼ weight', () => {
    expect(est1RM(40, 1)).toBe(41.3)
  })
})

describe('sessionTop1RM (BL-02)', () => {
  it('全セット中の最大推定1RM', () => {
    expect(sessionTop1RM([{ weight: 60, reps: 8 }, { weight: 60, reps: 6 }])).toBe(76)
  })
})

describe('sessionBest (BL-03)', () => {
  it('推定1RM が最大のセットを返す', () => {
    const best = sessionBest([
      { weight: 50, reps: 8 },
      { weight: 55, reps: 8 },
      { weight: 52.5, reps: 8 },
    ])
    expect(best).toEqual({ weight: 55, reps: 8 })
  })
})

const exFixture = (): Exercise => ({
  id: 'x',
  name: 'ベンチプレス',
  reading: 'ベンチプレス',
  muscle: '胸',
  weightStep: 2.5,
  history: [
    { id: 's1', date: '2026-06-01', sets: [{ weight: 50, reps: 8 }] },
    { id: 's2', date: '2026-06-03', sets: [{ weight: 55, reps: 8 }] },
    { id: 's3', date: '2026-06-05', sets: [{ weight: 52.5, reps: 8 }] },
  ],
})

describe('lastSession', () => {
  it('最新（末尾）を返す', () => {
    expect(lastSession(exFixture())?.id).toBe('s3')
  })
  it('履歴が空なら null', () => {
    expect(lastSession({ ...exFixture(), history: [] })).toBeNull()
  })
})

describe('exercisePB (BL-04)', () => {
  it('全履歴で推定1RM 最大のセット', () => {
    const pb = exercisePB(exFixture())
    expect(pb).toEqual({ weight: 55, reps: 8, oneRM: 69.7 })
  })
  it('履歴が空なら null', () => {
    expect(exercisePB({ ...exFixture(), history: [] })).toBeNull()
  })
})
