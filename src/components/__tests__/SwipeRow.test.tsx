// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, screen, cleanup, fireEvent } from '@testing-library/react'
import { SwipeRow } from '../SwipeRow'

// スワイプ（ポインタ専用）に加えて、キーボードでもセット削除できることを担保する（A11Y）。
afterEach(cleanup)

describe('SwipeRow', () => {
  it('数値入力ボタンのタップをキャプチャせず、ボタン上の移動で削除しない', () => {
    const onDelete = vi.fn()
    const { container } = render(
      <SwipeRow canDelete onDelete={onDelete}>
        <button>数値を編集</button>
      </SwipeRow>,
    )
    const draggable = container.querySelector('[style*="touch-action"]') as HTMLElement
    const capture = vi.fn()
    draggable.setPointerCapture = capture
    const button = screen.getByRole('button', { name: '数値を編集' })
    fireEvent.pointerDown(button, { pointerId: 1, clientX: 100, clientY: 10 })
    fireEvent.pointerMove(button, { pointerId: 1, clientX: 20, clientY: 10 })
    fireEvent.pointerUp(button)
    expect(capture).not.toHaveBeenCalled()
    expect(onDelete).not.toHaveBeenCalled()
  })
  it('削除ボタンがフォーカス可能で、クリック（Enter 相当）で onDelete を呼ぶ', () => {
    const onDelete = vi.fn()
    render(
      <SwipeRow canDelete onDelete={onDelete} deleteLabel="2セット目を削除">
        <div>行の中身</div>
      </SwipeRow>,
    )
    const btn = screen.getByRole('button', { name: '2セット目を削除' })
    btn.focus()
    expect(document.activeElement).toBe(btn)
    fireEvent.click(btn)
    expect(onDelete).toHaveBeenCalledTimes(1)
  })

  it('canDelete=false のとき削除ボタンは disabled でフォーカスできない', () => {
    render(
      <SwipeRow canDelete={false} onDelete={() => {}}>
        <div>行の中身</div>
      </SwipeRow>,
    )
    const btn = screen.getByRole('button', { name: 'このセットを削除' })
    expect((btn as HTMLButtonElement).disabled).toBe(true)
  })

  it('左スワイプで削除した場合だけスワイプ完了を通知する', () => {
    const onDelete = vi.fn()
    const onSwipeDelete = vi.fn()
    const { container } = render(
      <SwipeRow canDelete onDelete={onDelete} onSwipeDelete={onSwipeDelete}>
        <div>行の中身</div>
      </SwipeRow>,
    )
    const draggable = container.querySelector('[style*="touch-action"]') as HTMLElement

    fireEvent.pointerDown(draggable, { pointerId: 1, clientX: 100, clientY: 10 })
    fireEvent.pointerMove(draggable, { pointerId: 1, clientX: 30, clientY: 12 })
    fireEvent.pointerUp(draggable, { pointerId: 1, clientX: 30, clientY: 12 })

    expect(onSwipeDelete).toHaveBeenCalledOnce()
    expect(onDelete).toHaveBeenCalledOnce()
  })

  it('数値ボタンからの左スワイプでも削除し、タップでは数値を編集できる', () => {
    const onDelete = vi.fn()
    const onEdit = vi.fn()
    const { container } = render(
      <SwipeRow canDelete onDelete={onDelete}>
        <div className="stepper">
          <button className="stepper-number" onClick={onEdit}>
            <span>20</span>
          </button>
        </div>
      </SwipeRow>,
    )
    const draggable = container.querySelector('[style*="touch-action"]') as HTMLElement
    const capture = vi.fn()
    draggable.setPointerCapture = capture
    const number = screen.getByRole('button', { name: '20' })

    fireEvent.pointerDown(number, { pointerId: 1, clientX: 100, clientY: 10 })
    expect(capture).not.toHaveBeenCalled()
    fireEvent.pointerUp(number, { pointerId: 1, clientX: 100, clientY: 10 })
    fireEvent.click(number, { detail: 1 })
    expect(onEdit).toHaveBeenCalledOnce()
    expect(onDelete).not.toHaveBeenCalled()

    fireEvent.pointerDown(number, { pointerId: 2, clientX: 100, clientY: 10 })
    fireEvent.pointerMove(number, { pointerId: 2, clientX: 30, clientY: 12 })
    expect(capture).toHaveBeenCalledWith(2)
    fireEvent.pointerUp(draggable, { pointerId: 2, clientX: 30, clientY: 12 })
    fireEvent.click(number, { detail: 1 })
    expect(onEdit).toHaveBeenCalledOnce()
    expect(onDelete).toHaveBeenCalledOnce()
  })

  it('ポインタがキャンセルされた場合は削除しない', () => {
    const onDelete = vi.fn()
    const { container } = render(
      <SwipeRow canDelete onDelete={onDelete}>
        <div>行の中身</div>
      </SwipeRow>,
    )
    const draggable = container.querySelector('[style*="touch-action"]') as HTMLElement
    fireEvent.pointerDown(draggable, { pointerId: 1, clientX: 100, clientY: 10 })
    fireEvent.pointerMove(draggable, { pointerId: 1, clientX: 30, clientY: 12 })
    fireEvent.pointerCancel(draggable, { pointerId: 1 })
    expect(onDelete).not.toHaveBeenCalled()
  })

  it('削除ボタン経由ではスワイプ完了を通知しない', () => {
    const onSwipeDelete = vi.fn()
    render(
      <SwipeRow canDelete onDelete={() => {}} onSwipeDelete={onSwipeDelete}>
        <div>行の中身</div>
      </SwipeRow>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'このセットを削除' }))

    expect(onSwipeDelete).not.toHaveBeenCalled()
  })
})
