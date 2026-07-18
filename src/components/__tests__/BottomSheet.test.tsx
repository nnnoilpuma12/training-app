// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, screen, cleanup, fireEvent } from '@testing-library/react'
import { BottomSheet } from '../BottomSheet'
import { makeTokens } from '@/theme/tokens'

// 各シートの共通枠。children の描画と、背景タップ／Escape での閉じ経路
// （退場アニメ完了 = animationend 後に onClose）を担保する。
const tk = makeTokens({ dark: false })

afterEach(cleanup)

describe('BottomSheet', () => {
  it('children を dialog として描画する', () => {
    render(
      <BottomSheet tk={tk} label="テスト" onClose={() => {}}>
        <div>中身</div>
      </BottomSheet>,
    )
    expect(screen.getByRole('dialog', { name: 'テスト' })).toBeTruthy()
    expect(screen.getByText('中身')).toBeTruthy()
  })

  it('背景タップで退場アニメ完了後に onClose を呼ぶ', () => {
    const onClose = vi.fn()
    render(
      <BottomSheet tk={tk} label="テスト" onClose={onClose}>
        <div>中身</div>
      </BottomSheet>,
    )
    // 背景（aria-hidden の暗転レイヤ）をクリック → 即時には閉じない（退場アニメ再生中）。
    const backdrop = document.querySelector('[aria-hidden="true"]')!
    fireEvent.click(backdrop)
    expect(onClose).not.toHaveBeenCalled()
    // 外枠の退場アニメ完了で閉じる。
    fireEvent.animationEnd(screen.getByRole('dialog').parentElement!)
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('Escape キーで退場アニメ完了後に onClose を呼ぶ', () => {
    const onClose = vi.fn()
    render(
      <BottomSheet tk={tk} label="テスト" onClose={onClose}>
        <div>中身</div>
      </BottomSheet>,
    )
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onClose).not.toHaveBeenCalled()
    fireEvent.animationEnd(screen.getByRole('dialog').parentElement!)
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('内側の animationend では閉じない（退場アニメを担う外枠のイベントに限る）', () => {
    const onClose = vi.fn()
    render(
      <BottomSheet tk={tk} label="テスト" onClose={onClose}>
        <div>中身</div>
      </BottomSheet>,
    )
    fireEvent.keyDown(document, { key: 'Escape' })
    // children 側の animationend がバブリングしても誤って閉じない。
    fireEvent.animationEnd(screen.getByText('中身'))
    expect(onClose).not.toHaveBeenCalled()
    fireEvent.animationEnd(screen.getByRole('dialog').parentElement!)
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('閉じ操作なしの登場アニメ完了では onClose を呼ばない', () => {
    const onClose = vi.fn()
    render(
      <BottomSheet tk={tk} label="テスト" onClose={onClose}>
        <div>中身</div>
      </BottomSheet>,
    )
    // 登場 fadeUp の animationend では閉じない。
    fireEvent.animationEnd(screen.getByRole('dialog').parentElement!)
    expect(onClose).not.toHaveBeenCalled()
  })

  // フォーカストラップ（useFocusTrap）。aria-modal="true" の宣言どおり
  // 「背面は存在しない」振る舞いをキーボードにも保証する。
  it('マウント時にパネル内の最初のフォーカス可能要素へフォーカスし、Tab が端で循環する', () => {
    render(
      <BottomSheet tk={tk} label="トラップ" onClose={() => {}}>
        <button>A</button>
        <button>B</button>
      </BottomSheet>,
    )
    const a = screen.getByRole('button', { name: 'A' })
    const b = screen.getByRole('button', { name: 'B' })
    expect(document.activeElement).toBe(a)
    // 先頭から Shift+Tab → 末尾へ循環
    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true })
    expect(document.activeElement).toBe(b)
    // 末尾から Tab → 先頭へ循環
    fireEvent.keyDown(document, { key: 'Tab' })
    expect(document.activeElement).toBe(a)
  })

  it('閉じる（アンマウント）と開く前の要素へフォーカスを戻す', () => {
    const outside = document.createElement('button')
    document.body.appendChild(outside)
    outside.focus()
    const { unmount } = render(
      <BottomSheet tk={tk} label="トラップ" onClose={() => {}}>
        <button>A</button>
      </BottomSheet>,
    )
    expect(document.activeElement).not.toBe(outside)
    unmount()
    expect(document.activeElement).toBe(outside)
    outside.remove()
  })

  it('フォーカス可能要素が無ければパネル自体（tabIndex=-1）へフォーカスする', () => {
    render(
      <BottomSheet tk={tk} label="トラップ" onClose={() => {}}>
        <div>テキストのみ</div>
      </BottomSheet>,
    )
    expect(document.activeElement).toBe(screen.getByRole('dialog', { name: 'トラップ' }))
  })
})
