import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { createHoldRepeatController } from '../holdRepeatController'

describe('createHoldRepeatController', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('start() で action が即座に1回呼ばれる', () => {
    const action = vi.fn()
    createHoldRepeatController(action).start()
    expect(action).toHaveBeenCalledTimes(1)
  })

  it('initialDelay 後に repeatInterval ごとに呼ばれる', () => {
    const action = vi.fn()
    createHoldRepeatController(action).start()
    vi.advanceTimersByTime(379)
    expect(action).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(71)
    expect(action).toHaveBeenCalledTimes(2)
    vi.advanceTimersByTime(70)
    expect(action).toHaveBeenCalledTimes(3)
  })

  it('delay 中でも interval 開始後でも stop() すると repeat が止まり、複数回呼べる', () => {
    const action = vi.fn()
    const ctrl = createHoldRepeatController(action)
    ctrl.start()
    vi.advanceTimersByTime(200)
    ctrl.stop()
    vi.advanceTimersByTime(1000)
    expect(action).toHaveBeenCalledTimes(1)

    const repeatingAction = vi.fn()
    const repeating = createHoldRepeatController(repeatingAction)
    repeating.start()
    vi.advanceTimersByTime(380 + 70 * 3)
    repeating.stop()
    vi.advanceTimersByTime(70 * 10)
    expect(repeatingAction).toHaveBeenCalledTimes(4)
    expect(() => repeating.stop()).not.toThrow()
  })

  it('カスタム delay/interval オプションが反映される', () => {
    const action = vi.fn()
    createHoldRepeatController(action, { initialDelay: 100, repeatInterval: 20 }).start()
    vi.advanceTimersByTime(100 + 20 * 4)
    expect(action).toHaveBeenCalledTimes(5) // 即時1 + repeat 4
  })
})
