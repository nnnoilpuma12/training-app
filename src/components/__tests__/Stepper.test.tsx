// @vitest-environment jsdom
import { describe, it, expect, afterEach, beforeAll, vi } from 'vitest'
import { render, screen, cleanup, fireEvent } from '@testing-library/react'
import { Stepper } from '../Stepper'
import { makeTokens } from '@/theme/tokens'

// 重量/回数入力の増減コンポーネント。+/- タップで step 刻みに増減すること、
// min を下回らないようクランプされること、表示（数値・単位・前回値）を担保する。
const tk = makeTokens({ dark: false })

// useHoldRepeat は onPointerDown で e.currentTarget.setPointerCapture を呼ぶが、
// jsdom には実装が無く未定義のため、テストでは no-op を生やしておく（実ブラウザでは常に存在）。
beforeAll(() => {
  if (!HTMLElement.prototype.setPointerCapture) {
    HTMLElement.prototype.setPointerCapture = () => {}
  }
})

afterEach(cleanup)

// クリック1回ぶんの操作（長押しリピートは holdRepeatController 側でテスト済み）。
// pointerDown で即時1回 action が呼ばれ、pointerUp でタイマーを止める。
function tap(el: HTMLElement) {
  fireEvent.pointerDown(el, { pointerId: 1 })
  fireEvent.pointerUp(el, { pointerId: 1 })
}

describe('Stepper', () => {
  it('+ タップで step ぶん増加した値を onChange に渡す', () => {
    const onChange = vi.fn()
    render(<Stepper value={60} step={2.5} onChange={onChange} tk={tk} />)
    tap(screen.getByLabelText('増やす'))
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledWith(62.5)
  })

  it('- タップで step ぶん減少した値を onChange に渡す', () => {
    const onChange = vi.fn()
    render(<Stepper value={60} step={2.5} onChange={onChange} tk={tk} />)
    tap(screen.getByLabelText('減らす'))
    expect(onChange).toHaveBeenCalledTimes(1)
    expect(onChange).toHaveBeenCalledWith(57.5)
  })

  it('min を下回るタップは min にクランプされる（既定 min=0）', () => {
    const onChange = vi.fn()
    render(<Stepper value={1} step={2.5} onChange={onChange} tk={tk} />)
    tap(screen.getByLabelText('減らす'))
    expect(onChange).toHaveBeenCalledWith(0)
  })

  it('min を明示指定した場合もその値でクランプされる', () => {
    const onChange = vi.fn()
    render(<Stepper value={1} step={1} min={1} onChange={onChange} tk={tk} />)
    tap(screen.getByLabelText('減らす'))
    expect(onChange).toHaveBeenCalledWith(1)
  })

  it('数値と単位を表示する', () => {
    render(<Stepper value={62.5} unit="kg" onChange={() => {}} tk={tk} />)
    expect(screen.getByText('62.5')).toBeTruthy()
    expect(screen.getByText('kg')).toBeTruthy()
  })

  it('prev を渡すと「前回 n」を表示する', () => {
    render(<Stepper value={60} prev={55} onChange={() => {}} tk={tk} />)
    expect(screen.getByText('前回 55')).toBeTruthy()
  })

  it('prev が null/未指定なら「前回」を表示しない', () => {
    render(<Stepper value={60} onChange={() => {}} tk={tk} />)
    expect(screen.queryByText(/前回/)).toBeNull()
  })

  it('スワイプにポインタを譲ったら長押し連続入力を止める', () => {
    vi.useFakeTimers()
    try {
      const onChange = vi.fn()
      render(<Stepper value={60} onChange={onChange} tk={tk} />)
      const increase = screen.getByLabelText('増やす')
      fireEvent.pointerDown(increase, { pointerId: 1 })
      fireEvent.lostPointerCapture(increase, { pointerId: 1 })
      vi.advanceTimersByTime(1000)
      expect(onChange).toHaveBeenCalledTimes(1)
    } finally {
      vi.useRealTimers()
    }
  })

  it('onTapNumber を渡すと数値部分がタップ可能になり呼び出される', () => {
    const onTapNumber = vi.fn()
    render(<Stepper value={60} onChange={() => {}} tk={tk} onTapNumber={onTapNumber} />)
    fireEvent.click(screen.getByLabelText('数値を編集'))
    expect(onTapNumber).toHaveBeenCalledTimes(1)
  })
})
