import { describe, it, expect } from 'vitest'
import {
  est1RM,
  sessionTop1RM,
  sessionBest,
  lastSession,
  exercisePB,
  sessionTotalReps,
  exerciseRepsPB,
  sessionMetric,
  evaluatePB,
  durationLabel,
  distanceLabel,
  paceLabel,
  cardioLabel,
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
    expect(
      sessionTop1RM([
        { weight: 60, reps: 8 },
        { weight: 60, reps: 6 },
      ]),
    ).toBe(76)
  })
  it('空セット（有酸素セッション等）は 0（-Infinity を漏らさない）', () => {
    expect(sessionTop1RM([])).toBe(0)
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
  it('空セット（有酸素セッション等）は null', () => {
    expect(sessionBest([])).toBeNull()
  })
})

const exFixture = (): Exercise => ({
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

describe('evaluatePB (BL-05: 新規セットの自己ベスト判定)', () => {
  it('筋トレ: 既存PB(69.7)を超えるセットは {weight,reps} を返す', () => {
    expect(evaluatePB(exFixture(), [{ weight: 60, reps: 8 }])).toEqual({ weight: 60, reps: 8 })
  })
  it('筋トレ: 既存PB以下のセットは null', () => {
    expect(evaluatePB(exFixture(), [{ weight: 50, reps: 8 }])).toBeNull()
  })
  it('筋トレ: 履歴が空でも有効なセットなら PB になる', () => {
    expect(evaluatePB({ ...exFixture(), history: [] }, [{ weight: 40, reps: 5 }])).toEqual({
      weight: 40,
      reps: 5,
    })
  })
  it('回数: 既存PB(24)を超える合計回数は {weight:0,reps:合計}', () => {
    expect(
      evaluatePB(repsExFixture(), [
        { weight: 0, reps: 10 },
        { weight: 0, reps: 10 },
        { weight: 0, reps: 10 },
      ]),
    ).toEqual({ weight: 0, reps: 30 })
  })
  it('回数: 既存PB以下の合計回数は null', () => {
    expect(
      evaluatePB(repsExFixture(), [
        { weight: 0, reps: 10 },
        { weight: 0, reps: 5 },
      ]),
    ).toBeNull()
  })
  it('空セットは null', () => {
    expect(evaluatePB(exFixture(), [])).toBeNull()
    expect(evaluatePB(repsExFixture(), [])).toBeNull()
  })
})

const repsExFixture = (): Exercise => ({
  id: 'r',
  name: '懸垂',
  reading: 'けんすい',
  type: '回数',
  muscle: '背中',
  history: [
    {
      id: 'r1',
      date: '2026-06-01',
      sets: [
        { weight: 0, reps: 8 },
        { weight: 0, reps: 6 },
      ],
    },
    {
      id: 'r2',
      date: '2026-06-03',
      sets: [
        { weight: 0, reps: 10 },
        { weight: 0, reps: 8 },
        { weight: 0, reps: 6 },
      ],
    },
    {
      id: 'r3',
      date: '2026-06-05',
      sets: [
        { weight: 0, reps: 9 },
        { weight: 0, reps: 7 },
      ],
    },
  ],
})

describe('回数のみ種目 (FR-REPS-01)', () => {
  it('sessionTotalReps: 全セットの reps 合計', () => {
    expect(
      sessionTotalReps([
        { weight: 0, reps: 8 },
        { weight: 0, reps: 6 },
      ]),
    ).toBe(14)
    expect(sessionTotalReps([])).toBe(0)
  })
  it('exerciseRepsPB: 履歴中で合計回数が最大のセッションの合計回数', () => {
    expect(exerciseRepsPB(repsExFixture())).toBe(24)
  })
  it('exerciseRepsPB: 履歴が空なら null', () => {
    expect(exerciseRepsPB({ ...repsExFixture(), history: [] })).toBeNull()
  })
  it('sessionMetric: 回数は合計回数、筋トレはトップ1RM', () => {
    const sets = [
      { weight: 60, reps: 8 },
      { weight: 60, reps: 6 },
    ]
    expect(sessionMetric('回数', sets)).toBe(14)
    expect(sessionMetric('筋トレ', sets)).toBe(76)
  })
})

describe('有酸素の表示ヘルパー (FR-CARDIO-03)', () => {
  it('durationLabel: 1時間未満は m:ss', () => {
    expect(durationLabel(0)).toBe('0:00')
    expect(durationLabel(65)).toBe('1:05')
    expect(durationLabel(1800)).toBe('30:00')
  })
  it('durationLabel: 1時間以上は h:mm:ss', () => {
    expect(durationLabel(3665)).toBe('1:01:05')
  })
  it('distanceLabel: 整数はそのまま、端数は小数1位', () => {
    expect(distanceLabel(5)).toBe('5km')
    expect(distanceLabel(5.25)).toBe('5.3km')
  })
  it('paceLabel: 距離0なら null、それ以外は分\'秒"/km', () => {
    expect(paceLabel({ durationSec: 1800, distanceKm: 0 })).toBeNull()
    expect(paceLabel({ durationSec: 1800, distanceKm: 5 })).toBe('6\'00"/km')
  })
  it('cardioLabel: 時間・距離・ペースを · で連結', () => {
    expect(cardioLabel({ durationSec: 1800, distanceKm: 5 })).toBe('30:00 · 5km · 6\'00"/km')
  })
})
