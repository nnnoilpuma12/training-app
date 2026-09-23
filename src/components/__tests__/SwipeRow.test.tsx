// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, screen, cleanup, fireEvent } from '@testing-library/react'
import { SwipeRow } from '../SwipeRow'

// スワイプ（ポインタ専用）に加えて、キーボードでもセット削除できることを担保する（A11Y）。
afterEach(cleanup)

describe('SwipeRow', () => {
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
