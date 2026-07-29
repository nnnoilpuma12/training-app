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
  it('送れる方向は指に等倍で追従する', () => {
    expect(dragOffset(60, W, both)).toBe(60)
    expect(dragOffset(-60, W, both)).toBe(-60)
  })

  it('画面幅を超えては動かさない', () => {
    expect(dragOffset(900, W, both)).toBe(W)
    expect(dragOffset(-900, W, both)).toBe(-W)
  })

  it('幅が取れない環境（レイアウト未計算）ではクランプせず素通しする', () => {
    expect(dragOffset(900, 0, both)).toBe(900)
  })

  it('送れない方向は抵抗をかけ、48px で頭打ちにする', () => {
    expect(dragOffset(-100, W, noNext)).toBeCloseTo(-30)
    expect(dragOffset(-1000, W, noNext)).toBe(-48)
    // 逆方向（前日側）は制限がないので等倍のまま。
    expect(dragOffset(100, W, noNext)).toBe(100)
  })
})

describe('commitDirection', () => {
  it('しきい値を超えてゆっくり離すと確定する', () => {
    expect(commitDirection(120, 800, W, both)).toBe(-1)
    expect(commitDirection(-120, 800, W, both)).toBe(1)
  })

  it('しきい値未満をゆっくり離すと元に戻る', () => {
    expect(commitDirection(80, 800, W, both)).toBe(0)
    expect(commitDirection(-80, 800, W, both)).toBe(0)
  })

  it('短距離でも素早いフリックなら確定する', () => {
    expect(commitDirection(30, 120, W, both)).toBe(-1)
    // 24px 未満はフリックとみなさない（誤爆防止）。
    expect(commitDirection(20, 120, W, both)).toBe(0)
  })

  it('送れない方向へは確定しない', () => {
    expect(commitDirection(-300, 100, W, noNext)).toBe(0)
    expect(commitDirection(300, 100, W, noNext)).toBe(-1)
  })

  it('幅が取れなくても 56px のしきい値で判定できる', () => {
    expect(commitDirection(60, 800, 0, both)).toBe(-1)
    expect(commitDirection(50, 800, 0, both)).toBe(0)
  })

  it('まったく動いていなければ確定しない', () => {
    expect(commitDirection(0, 50, W, both)).toBe(0)
  })
})
