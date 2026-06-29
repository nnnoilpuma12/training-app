// @vitest-environment jsdom
import { describe, it, expect, afterEach, vi } from 'vitest'
import { render, screen, cleanup, fireEvent } from '@testing-library/react'
import { BottomSheet } from '../BottomSheet'
import { makeTokens } from '@/theme/tokens'

// 各シートの共通枠。children の描画と、背景タップ／Escape での onClose を担保する。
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

  it('背景タップで onClose を呼ぶ', () => {
    const onClose = vi.fn()
    render(
      <BottomSheet tk={tk} label="テスト" onClose={onClose}>
        <div>中身</div>
      </BottomSheet>,
    )
    // 背景（aria-hidden の暗転レイヤ）をクリック。
    const backdrop = document.querySelector('[aria-hidden="true"]')!
    fireEvent.click(backdrop)
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it('Escape キーで onClose を呼ぶ', () => {
    const onClose = vi.fn()
    render(
      <BottomSheet tk={tk} label="テスト" onClose={onClose}>
        <div>中身</div>
      </BottomSheet>,
    )
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})
