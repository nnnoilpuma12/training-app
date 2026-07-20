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
})
