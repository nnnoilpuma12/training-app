// @vitest-environment jsdom
import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest'
import { render, screen, cleanup, fireEvent } from '@testing-library/react'
import { TabRoutes } from '../TabRoutes'
import { useAppStore } from '@/store/appStore'
import { makeTokens } from '@/theme/tokens'
import type { DisplayMode } from '@/lib/displayMode'

// ナビの出し分け（FR-NAV-03）。表示モードの判定そのものは displayMode.test.ts に任せ、
// ここでは「browser なら下部ナビを出さずハンバーガー」「standalone なら従来どおり」
// という分岐と、メニュー経由の遷移・戻る経路を担保する。

let mode: DisplayMode = 'standalone'
vi.mock('@/lib/displayMode', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/displayMode')>()),
  useDisplayMode: () => mode,
}))

const tk = makeTokens({ dark: false })

beforeEach(() => {
  useAppStore.setState({ exercises: [], tab: 'home', view: null, menuOpen: false })
})

afterEach(cleanup)

/** シートの退場アニメ完了を待たずに閉じ切る（BottomSheet は animationend で onClose）。 */
function finishClose() {
  fireEvent.animationEnd(screen.getByRole('dialog').parentElement!)
}

describe('TabRoutes のナビ切り替え', () => {
  it('standalone（インストール済み PWA）では下部ナビを出し、メニューは出さない', () => {
    mode = 'standalone'
    render(<TabRoutes tk={tk} />)
    expect(screen.getByRole('button', { name: 'カレンダー' })).toBeTruthy()
    expect(screen.queryByRole('button', { name: 'メニュー' })).toBeNull()
    // ホームのヘッダーは従来どおり設定アイコンを持つ。
    expect(screen.getByRole('button', { name: '設定' })).toBeTruthy()
  })

  it('browser（ブラウザのタブ）では下部ナビを出さず、ハンバーガーだけを出す', () => {
    mode = 'browser'
    render(<TabRoutes tk={tk} />)
    expect(screen.getByRole('button', { name: 'メニュー' })).toBeTruthy()
    // 下部ナビのタブ（ホーム/推移/カレンダー）は無い。
    expect(screen.queryByRole('button', { name: 'カレンダー' })).toBeNull()
    // 設定はメニュー側へ移すので、ヘッダーの歯車は重複させない。
    expect(screen.queryByRole('button', { name: '設定' })).toBeNull()
  })

  it('ハンバーガーからタブを切り替えるとメニューが閉じ、その画面へ移る', () => {
    mode = 'browser'
    render(<TabRoutes tk={tk} />)
    fireEvent.click(screen.getByRole('button', { name: 'メニュー' }))
    expect(screen.getByRole('dialog', { name: 'メニュー' })).toBeTruthy()
    fireEvent.click(screen.getByRole('button', { name: 'カレンダー' }))
    expect(useAppStore.getState().tab).toBe('calendar')
    expect(useAppStore.getState().menuOpen).toBe(false)
    expect(screen.queryByRole('dialog', { name: 'メニュー' })).toBeNull()
  })

  it('メニューの設定から設定画面を開く', () => {
    mode = 'browser'
    render(<TabRoutes tk={tk} />)
    fireEvent.click(screen.getByRole('button', { name: 'メニュー' }))
    fireEvent.click(screen.getByRole('button', { name: '設定' }))
    expect(useAppStore.getState().view?.screen).toBe('settings')
    expect(useAppStore.getState().menuOpen).toBe(false)
  })

  it('Escape でメニューを閉じる', () => {
    mode = 'browser'
    render(<TabRoutes tk={tk} />)
    fireEvent.click(screen.getByRole('button', { name: 'メニュー' }))
    fireEvent.keyDown(document, { key: 'Escape' })
    finishClose()
    expect(useAppStore.getState().menuOpen).toBe(false)
  })
})

describe('メニューの戻る経路（src/back.ts が参照する appStore）', () => {
  it('メニューが開いていれば戻り先ありと判定し、goBack で閉じる', () => {
    useAppStore.getState().openMenu()
    expect(useAppStore.getState().hasBackTarget()).toBe(true)
    useAppStore.getState().goBack()
    expect(useAppStore.getState().menuOpen).toBe(false)
    // タブ最上位に戻ったので、次の戻るは終了フローへ渡る。
    expect(useAppStore.getState().hasBackTarget()).toBe(false)
  })
})
