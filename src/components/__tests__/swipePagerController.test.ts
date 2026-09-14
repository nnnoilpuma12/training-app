import { describe, it, expect } from 'vitest'
import { commitDirection, dragOffset } from '../swipePagerController'

// 左右スワイプでページを送るジェスチャの計算部（FR-HOME-09）。
// 符号の約束（dx > 0 = 前へ / dx < 0 = 次へ）、しきい値・フリック・
// 進めない方向の抵抗という判断そのものを担保する。
// 実際のポインタ配線と演出は useSwipePager 側・画面側の責務なのでここでは見ない。

const both = { canPrev: true, canNext: true }
const noNext = { canPrev: true, canNext: false }
const W = 400 // しきい値 = max(56, 100) = 100px

describe('dragOffset', () => {
  it('方向・画面幅・移動可否から追従量を決める', () => {
    const cases: [number, number, typeof both, number][] = [
      [60, W, both, 60],
      [-60, W, both, -60],
      [900, W, both, W],
      [-900, W, both, -W],
      [900, 0, both, 900],
      [-1000, W, noNext, -48],
      [100, W, noNext, 100],
    ]
    for (const [dx, width, availability, expected] of cases) {
      expect(dragOffset(dx, width, availability)).toBe(expected)
    }
    expect(dragOffset(-100, W, noNext)).toBeCloseTo(-30)
  })
})

describe('commitDirection', () => {
  it('距離・速度・移動可否から確定方向を決める', () => {
    const cases: [number, number, number, typeof both, number][] = [
      [120, 800, W, both, -1],
      [-120, 800, W, both, 1],
      [80, 800, W, both, 0],
      [-80, 800, W, both, 0],
      [30, 120, W, both, -1],
      [20, 120, W, both, 0],
      [-300, 100, W, noNext, 0],
      [300, 100, W, noNext, -1],
      [60, 800, 0, both, -1],
      [50, 800, 0, both, 0],
      [0, 50, W, both, 0],
    ]
    for (const [dx, elapsed, width, availability, expected] of cases) {
      expect(commitDirection(dx, elapsed, width, availability)).toBe(expected)
    }
  })
})
