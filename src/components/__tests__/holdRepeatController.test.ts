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

  it('initialDelay 前は repeat しない', () => {
    const action = vi.fn()
    createHoldRepeatController(action).start()
    vi.advanceTimersByTime(379)
    expect(action).toHaveBeenCalledTimes(1)
  })

  it('initialDelay 後に repeatInterval ごとに呼ばれる', () => {
    const action = vi.fn()
    createHoldRepeatController(action).start()
    vi.advanceTimersByTime(380)
    vi.advanceTimersByTime(70)
    expect(action).toHaveBeenCalledTimes(2)
    vi.advanceTimersByTime(70)
    expect(action).toHaveBeenCalledTimes(3)
  })

  it('delay 中に stop() するとタイムアウトがキャンセルされ repeat しない', () => {
    const action = vi.fn()
    const ctrl = createHoldRepeatController(action)
    ctrl.start()
    vi.advanceTimersByTime(200)
    ctrl.stop()
    vi.advanceTimersByTime(1000)
    expect(action).toHaveBeenCalledTimes(1)
  })

  it('interval 開始後に stop() するとインターバルが止まる', () => {
    const action = vi.fn()
    const ctrl = createHoldRepeatController(action)
    ctrl.start()
    vi.advanceTimersByTime(380 + 70 * 3)
    ctrl.stop()
    vi.advanceTimersByTime(70 * 10)
    expect(action).toHaveBeenCalledTimes(4) // 即時1回 + repeat 3回
  })

  it('stop() を複数回呼んでも安全', () => {
    const ctrl = createHoldRepeatController(vi.fn())
    ctrl.start()
    ctrl.stop()
    expect(() => ctrl.stop()).not.toThrow()
  })

  it('カスタム delay/interval オプションが反映される', () => {
    const action = vi.fn()
    createHoldRepeatController(action, { initialDelay: 100, repeatInterval: 20 }).start()
    vi.advanceTimersByTime(100 + 20 * 4)
    expect(action).toHaveBeenCalledTimes(5) // 即時1 + repeat 4
  })
})
